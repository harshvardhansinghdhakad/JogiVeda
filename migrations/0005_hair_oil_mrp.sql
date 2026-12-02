-- The product price is the MRP per bottle. Pack discounts remain owner-editable.
UPDATE products SET price=999 WHERE id=1;
INSERT INTO product_discounts(product_id,pack,bps) VALUES
(1,1,5005),
(1,2,5501),
(1,3,5666),
(1,4,5748),
(1,5,5998),
(1,6,6164),
(1,7,6283),
(1,8,6373),
(1,9,6442),
(1,10,6497)
ON CONFLICT(product_id,pack) DO UPDATE SET bps=excluded.bps;
