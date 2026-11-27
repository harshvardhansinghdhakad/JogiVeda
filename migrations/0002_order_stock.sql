-- These checks and the stock deduction share the transaction that creates the order.
CREATE TRIGGER IF NOT EXISTS reserve_order_stock
AFTER INSERT ON orders
BEGIN
  SELECT CASE WHEN EXISTS (
    SELECT 1
    FROM json_each(NEW.items) AS item
    LEFT JOIN products AS p ON p.id = json_extract(item.value, '$.id')
    WHERE p.id IS NULL OR p.status <> 'Live' OR p.price IS NOT json_extract(item.value, '$.price')
  ) THEN RAISE(ABORT, 'jogi_product_changed') END;

  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM json_each(NEW.items) AS item
    JOIN products AS p ON p.id = json_extract(item.value, '$.id')
    GROUP BY p.id, p.stock
    HAVING SUM(json_extract(item.value, '$.qty')) > p.stock
  ) THEN RAISE(ABORT, 'jogi_stock_unavailable') END;

  UPDATE products SET stock = stock - (
    SELECT SUM(json_extract(item.value, '$.qty'))
    FROM json_each(NEW.items) AS item WHERE json_extract(item.value, '$.id') = products.id
  )
  WHERE id IN (SELECT json_extract(value, '$.id') FROM json_each(NEW.items));
END;
