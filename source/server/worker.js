const headers = { 'Cache-Control': 'no-store' };
const json = (value, status = 200) => Response.json(value, { status, headers });

async function initialize(db) {
  const commands = schema.split(';').map(sql => sql.trim()).filter(Boolean);
  const statements = commands.map(sql => db.prepare(sql));
  for (const product of seed) {
    statements.push(db.prepare(
      'INSERT OR IGNORE INTO products (id, name, category, details, price) VALUES (?, ?, ?, ?, ?)'
    ).bind(product.id, product.name, product.category, product.details, product.price));
  }
  await db.batch(statements);
}

async function status(db) {
  const query = 'SELECT (SELECT COUNT(*) FROM products) AS products, (SELECT COUNT(*) FROM orders) AS orders';
  try {
    return await db.prepare(query).first();
  } catch (error) {
    if (!String(error).includes('no such table')) throw error;
    await initialize(db);
    return db.prepare(query).first();
  }
}

async function placeOrder(request, db) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return json({error: 'Ожидается JSON.'}, 415);
  }
  const invalid = () => json({error: 'Проверьте состав заказа и контакты.'}, 400);
  const data = await request.json().catch(() => null);
  const items = data?.items;
  const pickup = data?.pickup;
  if (!Array.isArray(items) || !items.length || items.length > 24) return invalid();
  if (typeof pickup?.customer !== 'string' || typeof pickup.phone !== 'string') return invalid();
  if (!pickup.customer.trim() || pickup.customer.length > 60 || pickup.phone.length > 24) return invalid();
  if (!/^\+?[0-9 ()-]+$/.test(pickup.phone) || !/^\d{10,15}$/.test(pickup.phone.replace(/\D/g,''))) return invalid();
  const {results} = await db.prepare('SELECT id,price FROM products').all();
  const prices = new Map(results.map(row => [row.id, row.price]));
  const seen = new Set();
  let total = 0;
  for (const item of items) {
    if (!prices.has(item?.id) || seen.has(item.id)) return invalid();
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) return invalid();
    seen.add(item.id);
    total += prices.get(item.id) * item.quantity;
    if (!Number.isSafeInteger(total)) return invalid();
  }
  const key = crypto.randomUUID();
  const statements = [db.prepare('INSERT INTO orders (request_key,total) VALUES (?,?) RETURNING id')
    .bind(key,total)];
  for (const item of items) {
    statements.push(db.prepare('INSERT INTO order_items (order_id,product_id,quantity,unit_price) SELECT id,?,?,? FROM orders WHERE request_key=?')
      .bind(item.id,item.quantity,prices.get(item.id),key));
  }
  statements.push(db.prepare('INSERT INTO pickup (order_id,customer,phone) SELECT id,?,? FROM orders WHERE request_key=?')
    .bind(pickup.customer.trim(), pickup.phone.trim(), key));
  const [order] = await db.batch(statements);
  return json({id: order.results[0].id,total},201);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const asset = assets[path === '/' ? '/index.html' : path];
    if (asset && request.method === 'GET') {
      const body = asset.type === 'image/webp' ? Uint8Array.from(atob(asset.body), c => c.charCodeAt(0)) : asset.body;
      return new Response(body, {headers: {'Content-Type':asset.type, 'Cache-Control':'no-cache'}});
    }
    if (!env.DB) return json({error:'Подключите базу D1 под именем DB.'},503);
    try {
      const db = env.DB;
      const counts = await status(db);
      if (request.method === 'POST' && path === '/api/orders') return await placeOrder(request,db);
      if (request.method !== 'GET') return json({error:'Метод недоступен'},405);
      if (path === '/api/health') return json({status:'ok',database:'D1',...counts});
      if (path === '/api/products') return json((await db.prepare('SELECT * FROM products ORDER BY rowid').all()).results);
      if (['/backend','/backend/','/api','/api/orders'].includes(path)) {
        const {results} = await db.prepare(`SELECT o.id,o.created_at,o.total,SUM(i.quantity) AS quantity
          FROM orders o JOIN order_items i ON i.order_id=o.id GROUP BY o.id ORDER BY o.id DESC LIMIT 20`).all();
        if (path === '/api/orders') return json(results);
        return new Response(dashboard(counts, results), {headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
      }
      return json({error:'Не найдено'},404);
    } catch (error) {
      console.error(error.message);
      return json({error:'Ошибка базы D1. Проверьте подключение DB.'},503);
    }
  }
};
