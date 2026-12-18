CREATE TABLE bengalina.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department text NOT NULL CHECK (department IN ('Men', 'Women', 'Accessories')),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (btrim(name) <> ''),
  UNIQUE (department, slug)
);
CREATE TABLE bengalina.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id uuid NOT NULL REFERENCES bengalina.categories(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (btrim(name) <> ''),
  description text NOT NULL,
  material text NOT NULL,
  fit text NOT NULL,
  care text NOT NULL,
  published boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);
CREATE INDEX products_category_idx ON bengalina.products(category_id);
CREATE INDEX products_published_slug_idx ON bengalina.products(slug) WHERE published;
CREATE TABLE bengalina.collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (btrim(name) <> '')
);
CREATE TABLE bengalina.product_collections (
  product_id uuid NOT NULL REFERENCES bengalina.products(id) ON DELETE RESTRICT,
  collection_id uuid NOT NULL REFERENCES bengalina.collections(id) ON DELETE RESTRICT,
  rank integer NOT NULL DEFAULT 0 CHECK (rank >= 0),
  PRIMARY KEY (product_id, collection_id)
);
CREATE INDEX product_collections_browse_idx ON bengalina.product_collections(collection_id, rank, product_id);
CREATE TABLE bengalina.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES bengalina.products(id) ON DELETE RESTRICT,
  sku text NOT NULL UNIQUE CHECK (sku = upper(btrim(sku)) AND sku ~ '^[A-Z0-9][A-Z0-9 -]*$'),
  color text NOT NULL CHECK (btrim(color) <> ''),
  color_hex text NOT NULL CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  size text NOT NULL CHECK (btrim(size) <> ''),
  price_minor bigint NOT NULL CHECK (price_minor >= 0),
  cost_minor bigint NOT NULL CHECK (cost_minor >= 0),
  sale_price_minor bigint CHECK (sale_price_minor >= 0 AND sale_price_minor < price_minor),
  active boolean NOT NULL DEFAULT true,
  UNIQUE (id, product_id)
);
CREATE UNIQUE INDEX product_variant_combination_uq ON bengalina.product_variants(product_id, lower(btrim(color)), lower(btrim(size)));
CREATE TABLE bengalina.product_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES bengalina.products(id) ON DELETE RESTRICT,
  variant_id uuid,
  object_key text NOT NULL UNIQUE CHECK (object_key ~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*[.](webp|avif|jpg|jpeg|png)$'),
  alt_text text NOT NULL CHECK (btrim(alt_text) <> ''),
  ordinal integer NOT NULL CHECK (ordinal >= 0),
  width_px integer,
  height_px integer,
  CHECK ((width_px IS NULL AND height_px IS NULL) OR (width_px IS NOT NULL AND height_px IS NOT NULL AND width_px > 0 AND height_px > 0)),
  UNIQUE (product_id, ordinal),
  FOREIGN KEY (variant_id, product_id) REFERENCES bengalina.product_variants(id, product_id) ON DELETE RESTRICT
);
CREATE INDEX product_media_variant_idx ON bengalina.product_media(variant_id, product_id) WHERE variant_id IS NOT NULL;
CREATE TABLE bengalina.inventory_balances (
  variant_id uuid PRIMARY KEY REFERENCES bengalina.product_variants(id) ON DELETE RESTRICT,
  on_hand integer NOT NULL DEFAULT 0 CHECK (on_hand >= 0),
  version integer NOT NULL DEFAULT 0 CHECK (version >= 0)
);
CREATE TABLE bengalina.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_key text NOT NULL UNIQUE CHECK (btrim(operation_key) <> ''),
  variant_id uuid NOT NULL REFERENCES bengalina.product_variants(id) ON DELETE RESTRICT,
  delta integer NOT NULL CHECK (delta <> 0),
  actor text NOT NULL CHECK (btrim(actor) <> ''),
  reason text NOT NULL CHECK (btrim(reason) <> ''),
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX inventory_movement_history_idx ON bengalina.inventory_movements(variant_id, occurred_at, id);
--> statement-breakpoint
CREATE FUNCTION bengalina.create_variant_balance() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  INSERT INTO bengalina.inventory_balances (variant_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;
CREATE TRIGGER create_variant_balance AFTER INSERT ON bengalina.product_variants
FOR EACH ROW EXECUTE FUNCTION bengalina.create_variant_balance();

CREATE FUNCTION bengalina.apply_inventory_movement() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  UPDATE bengalina.inventory_balances
     SET on_hand = on_hand + NEW.delta, version = version + 1
   WHERE variant_id = NEW.variant_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Stock balance is missing' USING ERRCODE = '23503';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER apply_inventory_movement AFTER INSERT ON bengalina.inventory_movements
FOR EACH ROW EXECUTE FUNCTION bengalina.apply_inventory_movement();

CREATE FUNCTION bengalina.reject_movement_rewrite() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  RAISE EXCEPTION 'Inventory movements are immutable' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER reject_movement_rewrite BEFORE UPDATE OR DELETE OR TRUNCATE ON bengalina.inventory_movements
FOR EACH STATEMENT EXECUTE FUNCTION bengalina.reject_movement_rewrite();
--> statement-breakpoint
REVOKE ALL ON ALL TABLES IN SCHEMA bengalina FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bengalina FROM PUBLIC;
GRANT SELECT ON bengalina.categories, bengalina.products, bengalina.collections, bengalina.product_collections, bengalina.product_media, bengalina.inventory_balances TO bengalina_runtime;
GRANT SELECT (id, product_id, sku, color, color_hex, size, price_minor, sale_price_minor, active) ON bengalina.product_variants TO bengalina_runtime;
GRANT SELECT ON ALL TABLES IN SCHEMA bengalina TO bengalina_backup;
