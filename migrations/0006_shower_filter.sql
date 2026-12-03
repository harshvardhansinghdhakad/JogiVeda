CREATE TABLE IF NOT EXISTS filter_orders (
  id INTEGER PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id), nonce TEXT NOT NULL,
  pack TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount > 0), delivery TEXT NOT NULL,
  created INTEGER NOT NULL, paid_at INTEGER, gateway TEXT UNIQUE, payment_id TEXT UNIQUE,
  state TEXT NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK(state IN ('PENDING_PAYMENT','PAID')),
  fulfillment TEXT NOT NULL DEFAULT 'New', tracking TEXT NOT NULL DEFAULT '',
  reminder INTEGER NOT NULL DEFAULT 0, analytics INTEGER NOT NULL DEFAULT 0,
  user_agent TEXT NOT NULL DEFAULT '', UNIQUE(uid,nonce)
);
CREATE TABLE IF NOT EXISTS filter_jobs (
  order_id INTEGER NOT NULL REFERENCES filter_orders(id), kind TEXT NOT NULL,
  due INTEGER NOT NULL, delivered INTEGER, PRIMARY KEY(order_id,kind)
);
CREATE INDEX IF NOT EXISTS filter_jobs_due ON filter_jobs(due) WHERE delivered IS NULL;
CREATE TRIGGER IF NOT EXISTS filter_pending_message AFTER INSERT ON filter_orders
WHEN NEW.reminder=1 BEGIN
  INSERT INTO filter_jobs(order_id,kind,due) VALUES(NEW.id,'reminder',NEW.created+900000);
END;
CREATE TRIGGER IF NOT EXISTS filter_paid_messages AFTER UPDATE OF state ON filter_orders
WHEN OLD.state='PENDING_PAYMENT' AND NEW.state='PAID' BEGIN
  DELETE FROM filter_jobs WHERE order_id=NEW.id AND kind='reminder' AND delivered IS NULL;
  INSERT INTO filter_jobs(order_id,kind,due) VALUES(NEW.id,'confirmation',NEW.paid_at);
  INSERT INTO filter_jobs(order_id,kind,due) SELECT NEW.id,'purchase',NEW.paid_at WHERE NEW.analytics=1;
END;
