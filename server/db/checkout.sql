-- Run as the isolated cluster operator after the Phase 1 bootstrap and migration.
BEGIN;
DO $$
BEGIN
  IF current_database() NOT IN ('bengalina_p1_local','bengalina_p1_test')
     OR inet_server_addr() IS DISTINCT FROM '127.0.0.1'::inet THEN
    RAISE EXCEPTION 'Checkout bootstrap requires an isolated Phase 1 loopback database';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'bengalina_checkout') THEN
    CREATE ROLE bengalina_checkout LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF EXISTS (SELECT FROM pg_roles r WHERE rolname = 'bengalina_checkout'
    AND (NOT rolcanlogin OR rolinherit OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls
      OR EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid))) THEN
    RAISE EXCEPTION 'Unexpected checkout role privileges';
  END IF;
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO bengalina_checkout', current_database());
END;
$$;
GRANT USAGE ON SCHEMA foundation_guard TO bengalina_checkout;
GRANT SELECT ON foundation_guard.target_identity TO bengalina_checkout;
SET LOCAL ROLE bengalina_owner;

CREATE SCHEMA IF NOT EXISTS bengalina_checkout;
REVOKE ALL ON SCHEMA bengalina_checkout FROM PUBLIC;
CREATE TABLE IF NOT EXISTS bengalina_checkout.orders (
  reference text PRIMARY KEY CHECK (reference ~ '^BG-[0-9A-F]{24}$'),
  access_digest text NOT NULL UNIQUE CHECK (access_digest ~ '^[a-f0-9]{64}$'),
  request_digest text NOT NULL CHECK (request_digest ~ '^[a-f0-9]{64}$'),
  customer jsonb NOT NULL CHECK (jsonb_typeof(customer) = 'object'),
  delivery text NOT NULL CHECK (delivery IN ('Standard','Express')),
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Confirmed','Shipped','Delivered','Expired')),
  subtotal_minor bigint NOT NULL CHECK (subtotal_minor >= 0),
  fee_minor integer NOT NULL CHECK (fee_minor >= 0),
  total_minor bigint GENERATED ALWAYS AS (subtotal_minor + fee_minor) STORED,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  expires_at timestamptz NOT NULL DEFAULT (clock_timestamp() + interval '30 minutes'),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS checkout_pending_expiry ON bengalina_checkout.orders(expires_at) WHERE status = 'Pending';
CREATE TABLE IF NOT EXISTS bengalina_checkout.items (
  reference text NOT NULL REFERENCES bengalina_checkout.orders(reference),
  variant_id uuid NOT NULL REFERENCES bengalina.product_variants(id),
  product_slug text NOT NULL,
  name text NOT NULL,
  sku text NOT NULL,
  color text NOT NULL,
  size text NOT NULL,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  price_minor bigint NOT NULL CHECK (price_minor BETWEEN 0 AND 1000000000),
  image text NOT NULL,
  PRIMARY KEY (reference, variant_id)
);

CREATE OR REPLACE TRIGGER checkout_item_immutable
BEFORE UPDATE OR DELETE OR TRUNCATE ON bengalina_checkout.items
FOR EACH STATEMENT EXECUTE FUNCTION bengalina.reject_movement_rewrite();

CREATE OR REPLACE FUNCTION bengalina_checkout.expire_orders() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE expired record;
BEGIN
  PERFORM pg_advisory_xact_lock(489723905);
  FOR expired IN
    UPDATE bengalina_checkout.orders SET status = 'Expired', updated_at = clock_timestamp()
      WHERE status = 'Pending' AND expires_at <= clock_timestamp() RETURNING reference
  LOOP
    INSERT INTO bengalina.inventory_movements(operation_key, variant_id, delta, actor, reason)
    SELECT 'checkout:release:' || reference || ':' || variant_id, variant_id, quantity, 'guest-checkout', 'reservation expiry'
    FROM bengalina_checkout.items WHERE reference = expired.reference ORDER BY variant_id;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION bengalina_checkout.place_order(
  ref text, token_digest text, payload_digest text, details jsonb, shipping text, lines jsonb
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  prior record;
  item record;
  subtotal bigint := 0;
  fee integer;
  requested integer;
  matched integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(489723905);
  SELECT reference, request_digest INTO prior FROM bengalina_checkout.orders WHERE access_digest = token_digest;
  IF FOUND THEN
    IF prior.request_digest IS DISTINCT FROM payload_digest THEN RAISE EXCEPTION 'Checkout request changed' USING ERRCODE = 'P2003'; END IF;
    RETURN prior.reference;
  END IF;
  IF jsonb_typeof(lines) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid bag' USING ERRCODE = 'P2001'; END IF;
  requested := jsonb_array_length(lines);
  IF requested NOT BETWEEN 1 AND 20 OR EXISTS (
    SELECT FROM jsonb_to_recordset(lines) AS l(variant_id uuid, quantity integer)
    WHERE l.variant_id IS NULL OR l.quantity IS NULL OR l.quantity NOT BETWEEN 1 AND 20
  ) OR (SELECT count(DISTINCT l.variant_id) FROM jsonb_to_recordset(lines) AS l(variant_id uuid)) <> requested
  THEN RAISE EXCEPTION 'Invalid bag' USING ERRCODE = 'P2001'; END IF;

  PERFORM bengalina_checkout.expire_orders();
  -- Lock authoritative catalogue and stock rows before snapshotting or reserving.
  FOR item IN
    SELECT v.id, l.quantity, coalesce(v.sale_price_minor,v.price_minor) AS price, b.on_hand
    FROM jsonb_to_recordset(lines) AS l(variant_id uuid, product_slug text, quantity integer)
    JOIN bengalina.product_variants v ON v.id = l.variant_id AND v.active
    JOIN bengalina.products p ON p.id = v.product_id AND p.published AND p.slug = l.product_slug
    JOIN bengalina.inventory_balances b ON b.variant_id = v.id
    ORDER BY v.id FOR UPDATE OF b FOR SHARE OF p,v
  LOOP
    IF item.on_hand < item.quantity THEN RAISE EXCEPTION 'Insufficient stock' USING ERRCODE = 'P2002'; END IF;
    IF item.price > 1000000000 THEN RAISE EXCEPTION 'Invalid price' USING ERRCODE = 'P2001'; END IF;
    subtotal := subtotal + item.price * item.quantity;
    matched := matched + 1;
  END LOOP;
  IF matched <> requested THEN RAISE EXCEPTION 'Unavailable product' USING ERRCODE = 'P2001'; END IF;
  fee := CASE WHEN shipping = 'Express' THEN 15000 WHEN subtotal >= 300000 THEN 0
    WHEN lower(details->>'district') = 'dhaka' THEN 8000 ELSE 12000 END;
  INSERT INTO bengalina_checkout.orders(reference,access_digest,request_digest,customer,delivery,subtotal_minor,fee_minor)
  VALUES(ref,token_digest,payload_digest,details,shipping,subtotal,fee);
  INSERT INTO bengalina_checkout.items(reference,variant_id,product_slug,name,sku,color,size,quantity,price_minor,image)
  SELECT ref,v.id,p.slug,p.name,v.sku,v.color,v.size,l.quantity,coalesce(v.sale_price_minor,v.price_minor),
    coalesce((SELECT '/' || m.object_key FROM bengalina.product_media m WHERE m.product_id=p.id ORDER BY m.ordinal LIMIT 1),'')
  FROM jsonb_to_recordset(lines) AS l(variant_id uuid, quantity integer)
  JOIN bengalina.product_variants v ON v.id=l.variant_id JOIN bengalina.products p ON p.id=v.product_id;
  INSERT INTO bengalina.inventory_movements(operation_key,variant_id,delta,actor,reason)
  SELECT 'checkout:reserve:' || reference || ':' || variant_id,variant_id,-quantity,'guest-checkout','COD reservation'
  FROM bengalina_checkout.items WHERE reference=ref ORDER BY variant_id;
  RETURN ref;
END;
$$;

CREATE OR REPLACE FUNCTION bengalina_checkout.receipt(ref text, token_digest text) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT jsonb_build_object(
    'reference',o.reference,'status',CASE WHEN o.status='Pending' AND o.expires_at<=clock_timestamp() THEN 'Expired' ELSE o.status END,
    'createdAt',o.created_at,'expiresAt',o.expires_at,'updatedAt',o.updated_at,'subtotal',o.subtotal_minor/100.0,
    'fee',o.fee_minor/100.0,'total',o.total_minor/100.0,'delivery',o.delivery,
    'items',(SELECT jsonb_agg(jsonb_build_object('name',i.name,'color',i.color,'size',i.size,'quantity',i.quantity,
      'price',i.price_minor/100.0,'image',i.image) ORDER BY i.variant_id) FROM bengalina_checkout.items i WHERE i.reference=o.reference)
  )
  FROM bengalina_checkout.orders o WHERE o.reference=ref AND o.access_digest=token_digest
$$;

REVOKE ALL ON ALL TABLES IN SCHEMA bengalina_checkout FROM PUBLIC, bengalina_checkout;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bengalina_checkout FROM PUBLIC, bengalina_checkout;
GRANT USAGE ON SCHEMA bengalina_checkout TO bengalina_checkout;
GRANT EXECUTE ON FUNCTION bengalina_checkout.place_order(text,text,text,jsonb,text,jsonb),
  bengalina_checkout.receipt(text,text) TO bengalina_checkout;
COMMIT;
