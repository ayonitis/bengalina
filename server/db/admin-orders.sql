-- Apply after checkout.sql and the colocated owner-session schema, on loopback only.
BEGIN;
DO $$
BEGIN
  IF current_database() NOT IN ('bengalina_p1_local','bengalina_p1_test')
     OR inet_server_addr() IS DISTINCT FROM '127.0.0.1'::inet THEN
    RAISE EXCEPTION 'Order operations require an isolated loopback database';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'bengalina_order_operator') THEN
    CREATE ROLE bengalina_order_operator LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF EXISTS (SELECT FROM pg_roles r WHERE rolname = 'bengalina_order_operator'
    AND (NOT rolcanlogin OR rolinherit OR rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls
      OR EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid))) THEN
    RAISE EXCEPTION 'Unexpected order operator role privileges';
  END IF;
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO bengalina_order_operator', current_database());
END;
$$;
GRANT USAGE ON SCHEMA foundation_guard TO bengalina_order_operator;
GRANT SELECT ON foundation_guard.target_identity TO bengalina_order_operator;
SET LOCAL ROLE bengalina_owner;

ALTER TABLE bengalina_checkout.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE bengalina_checkout.orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('Pending','Confirmed','Processing','Shipped','Delivered','Cancelled','Expired'));

CREATE TABLE IF NOT EXISTS bengalina_checkout.transition_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL REFERENCES bengalina_checkout.orders(reference),
  owner_id uuid NOT NULL,
  previous_status text NOT NULL,
  next_status text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
REVOKE ALL ON bengalina_checkout.transition_audit FROM PUBLIC, bengalina_order_operator;

CREATE OR REPLACE FUNCTION bengalina_checkout.admin_order_list() RETURNS TABLE(
  reference text, status text, created_at timestamptz, total_minor bigint
) LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT o.reference, CASE WHEN o.status='Pending' AND o.expires_at<=clock_timestamp() THEN 'Expired' ELSE o.status END,
    o.created_at,o.total_minor FROM bengalina_checkout.orders o ORDER BY o.created_at DESC,o.reference LIMIT 100
$$;

CREATE OR REPLACE FUNCTION bengalina_checkout.admin_transition(
  ref text, target text, digest text, actor_id uuid, expected_issuer text, expected_epoch integer,
  session_id uuid, factor uuid, started bigint, challenged bigint, evidence_until bigint
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE current_order record;
        bound record;
        now_ms bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(489723905);
  SELECT o.status,o.expires_at INTO current_order FROM bengalina_checkout.orders o WHERE o.reference=ref FOR UPDATE;
  SELECT s.revoked_at,s.idle_expires_at,s.absolute_expires_at,s.expires_at,s.last_active_at
    INTO bound
    FROM bengalina_auth.owner a JOIN bengalina_auth.owner_session s ON s.owner_id=a.id
    WHERE a.id=actor_id AND a.issuer=expected_issuer AND a.enabled AND a.epoch=expected_epoch
      AND s.handle_digest=digest AND s.epoch=expected_epoch AND s.provider_session_id=session_id
      AND s.factor_id=factor AND s.started_at=started AND s.mfa_at=challenged
    FOR SHARE OF a,s;
  now_ms := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
  IF NOT FOUND OR bound.revoked_at IS NOT NULL OR evidence_until IS NULL OR now_ms >= evidence_until
     OR now_ms >= least(bound.idle_expires_at,bound.absolute_expires_at,bound.expires_at,challenged+600000)
     OR now_ms < greatest(started,challenged,bound.last_active_at)
  THEN RAISE EXCEPTION 'Authorization changed' USING ERRCODE='P2004'; END IF;

  IF current_order.status IS NULL THEN RAISE EXCEPTION 'Unknown order' USING ERRCODE='P2005'; END IF;
  IF current_order.status='Pending' AND current_order.expires_at<=clock_timestamp()
     OR NOT coalesce(
       (target='Confirmed' AND current_order.status='Pending')
       OR (target='Processing' AND current_order.status='Confirmed')
       OR (target='Shipped' AND current_order.status='Processing')
       OR (target='Delivered' AND current_order.status='Shipped')
       OR (target='Cancelled' AND current_order.status IN ('Pending','Confirmed','Processing')),false)
  THEN RAISE EXCEPTION 'Order transition unavailable' USING ERRCODE='P2006'; END IF;

  UPDATE bengalina_checkout.orders SET status=target,updated_at=clock_timestamp() WHERE reference=ref;
  IF target='Cancelled' THEN
    INSERT INTO bengalina.inventory_movements(operation_key,variant_id,delta,actor,reason)
    SELECT 'checkout:release:' || reference || ':' || variant_id,variant_id,quantity,'owner-order','reservation cancellation'
    FROM bengalina_checkout.items WHERE reference=ref ORDER BY variant_id;
  END IF;
  INSERT INTO bengalina_checkout.transition_audit(reference,owner_id,previous_status,next_status)
    VALUES(ref,actor_id,current_order.status,target);
  RETURN target;
END;
$$;

GRANT USAGE ON SCHEMA bengalina_checkout TO bengalina_order_operator;
REVOKE ALL ON FUNCTION bengalina_checkout.admin_order_list(),
  bengalina_checkout.admin_transition(text,text,text,uuid,text,integer,uuid,uuid,bigint,bigint,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION bengalina_checkout.admin_order_list(),
  bengalina_checkout.admin_transition(text,text,text,uuid,text,integer,uuid,uuid,bigint,bigint,bigint) TO bengalina_order_operator;
COMMIT;
