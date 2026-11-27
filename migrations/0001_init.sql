CREATE TABLE IF NOT EXISTS settings (
  k TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  pack TEXT,
  img TEXT,
  ingredients TEXT,
  price INTEGER,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  pass TEXT,
  google TEXT UNIQUE,
  mobile TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  uid INTEGER NOT NULL,
  role TEXT NOT NULL,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid INTEGER NOT NULL REFERENCES users(id),
  text TEXT,
  city TEXT,
  pin TEXT,
  mob TEXT,
  UNIQUE(uid, text, city, pin, mob)
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid INTEGER NOT NULL REFERENCES users(id),
  nonce TEXT NOT NULL,
  date TEXT NOT NULL,
  delivery TEXT,
  items TEXT,
  amount INTEGER,
  payment TEXT,
  status TEXT,
  gateway TEXT UNIQUE,
  paymentId TEXT UNIQUE,
  UNIQUE(uid, nonce)
);

CREATE TABLE IF NOT EXISTS reset (
  token TEXT PRIMARY KEY,
  uid INTEGER REFERENCES users(id),
  expires INTEGER
);

CREATE TABLE IF NOT EXISTS attempts (
  key TEXT PRIMARY KEY,
  count INTEGER,
  expires INTEGER
);

INSERT OR IGNORE INTO products(id,name,pack,img,ingredients,price,stock,status)
VALUES (1,'Jogi Veda Natural Hair Oil — 100 ml','100 ml • Pack of 1','/media/988ac77651637a75.webp','',499,120,'Live');

INSERT OR IGNORE INTO products(id,name,pack,img,ingredients,price,stock,status)
VALUES (2,'Naya Product — Coming Soon','—','','',NULL,0,'Coming Soon'),
       (3,'Naya Product — Coming Soon','—','','',NULL,0,'Coming Soon'),
       (4,'Naya Product — Coming Soon','—','','',NULL,0,'Coming Soon');
