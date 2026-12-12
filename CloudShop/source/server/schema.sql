
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  details TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0)
);

CREATE TABLE IF NOT EXISTS orders (
  request_key TEXT UNIQUE NOT NULL,
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total INTEGER NOT NULL CHECK (total > 0)
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id INTEGER REFERENCES orders(id) NOT NULL,
  product_id TEXT REFERENCES products(id) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price > 0),
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE IF NOT EXISTS pickup (
  order_id INTEGER PRIMARY KEY REFERENCES orders(id),
  customer TEXT NOT NULL,
  phone TEXT NOT NULL
);
