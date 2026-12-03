DROP TRIGGER IF EXISTS reserve_order_stock;
CREATE TRIGGER reserve_order_stock
AFTER INSERT ON orders
BEGIN
  SELECT CASE WHEN (SELECT SUM(json_extract(value,'$.qty') * json_extract(value,'$.pack')) FROM json_each(NEW.items)) > 10
    THEN RAISE(ABORT,'jogi_order_limit') END;
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM json_each(NEW.items) AS item
    LEFT JOIN pack_offers AS o ON o.product_id=json_extract(item.value,'$.id') AND o.pack=json_extract(item.value,'$.pack')
    WHERE (json_extract(item.value,'$.id') IS NOT 'shower-filter' AND
           (o.status IS NOT 'Live' OR o.sale IS NOT json_extract(item.value,'$.price')))
       OR (json_extract(item.value,'$.id')='shower-filter' AND
           (NEW.payment='COD' OR json_extract(item.value,'$.price') <= 0 OR json_extract(item.value,'$.pack') NOT IN (1,2)))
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
