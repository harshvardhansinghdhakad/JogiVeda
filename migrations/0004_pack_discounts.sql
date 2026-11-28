CREATE TABLE IF NOT EXISTS product_discounts (
  product_id INTEGER NOT NULL REFERENCES products(id),
  pack INTEGER NOT NULL CHECK (pack BETWEEN 0 AND 10),
  bps INTEGER NOT NULL CHECK (bps BETWEEN 0 AND 9999),
  PRIMARY KEY (product_id,pack)
);
INSERT OR IGNORE INTO product_discounts VALUES (1,2,992),(1,3,989);

CREATE VIEW IF NOT EXISTS pack_offers AS
WITH sizes(pack) AS (VALUES(1),(2),(3),(4),(5),(6),(7),(8),(9),(10)),
rates AS (
  SELECT p.id AS product_id,p.status,s.pack,p.price*s.pack AS original,
         COALESCE(d.bps,g.bps,0) AS bps, d.bps AS override_bps
  FROM products AS p CROSS JOIN sizes AS s
  LEFT JOIN product_discounts AS d ON d.product_id=p.id AND d.pack=s.pack
  LEFT JOIN product_discounts AS g ON g.product_id=p.id AND g.pack=0
)
SELECT rates.*, CASE WHEN original>0 THEN MAX(1,(original*(10000-bps)+5000)/10000) ELSE 0 END AS sale FROM rates;

DROP TRIGGER IF EXISTS reserve_order_stock;
CREATE TRIGGER reserve_order_stock
AFTER INSERT ON orders
BEGIN
  SELECT CASE WHEN (SELECT SUM(json_extract(value,'$.qty') * json_extract(value,'$.pack')) FROM json_each(NEW.items)) > 10
    THEN RAISE(ABORT,'jogi_order_limit') END;
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM json_each(NEW.items) AS item
    LEFT JOIN pack_offers AS o ON o.product_id=json_extract(item.value,'$.id') AND o.pack=json_extract(item.value,'$.pack')
    WHERE o.status IS NOT 'Live' OR o.sale IS NOT json_extract(item.value,'$.price')
       OR json_type(item.value,'$.price') IS NOT 'integer'
       OR json_type(item.value, '$.qty') IS NOT 'integer' OR json_extract(item.value, '$.qty') NOT BETWEEN 1 AND 99
  ) THEN RAISE(ABORT, 'jogi_product_changed') END;

  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM json_each(NEW.items) AS item
    JOIN products AS p ON p.id = json_extract(item.value, '$.id')
    GROUP BY p.id, p.stock
    HAVING SUM(json_extract(item.value, '$.qty') * json_extract(item.value, '$.pack')) > p.stock
  ) THEN RAISE(ABORT, 'jogi_stock_unavailable') END;

  UPDATE products SET stock = stock - (
    SELECT SUM(json_extract(item.value, '$.qty') * json_extract(item.value, '$.pack'))
    FROM json_each(NEW.items) AS item WHERE json_extract(item.value, '$.id') = products.id
  ) WHERE id IN (SELECT json_extract(value, '$.id') FROM json_each(NEW.items));
END;
