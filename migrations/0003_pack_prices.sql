CREATE VIEW IF NOT EXISTS products_with_packs AS
SELECT products.*,
       CASE WHEN id = 1 THEN 899 END AS pack2_price,
       CASE WHEN id = 1 THEN 1349 END AS pack3_price
FROM products;

DROP TRIGGER IF EXISTS reserve_order_stock;
CREATE TRIGGER reserve_order_stock
AFTER INSERT ON orders
BEGIN
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM json_each(NEW.items) AS item
    LEFT JOIN products_with_packs AS p ON p.id = json_extract(item.value, '$.id')
    WHERE p.id IS NULL OR p.status <> 'Live'
       OR json_type(item.value, '$.price') IS NOT 'integer'
       OR json_extract(item.value, '$.price') IS NOT CASE json_extract(item.value, '$.pack')
            WHEN 1 THEN p.price WHEN 2 THEN p.pack2_price WHEN 3 THEN p.pack3_price END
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
