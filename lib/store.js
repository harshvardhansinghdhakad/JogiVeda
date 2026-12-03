import oilListingPhotos from '../content/oil-listing-photos.json' with { type: 'json' };
import {filterName, filterPacks} from './shower-filter.js';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { randomBytes, createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const statuses = ['New', 'Confirm', 'Packed', 'Shipped', 'Delivered', 'COD Collected'];

export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}

export const hash = value => createHash('sha256').update(String(value)).digest('hex');
export function same(a, b) {
  return timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
}

export function password(value, salt = randomBytes(16).toString('hex')) {
  return salt + '.' + scryptSync(value, salt, 64).toString('hex');
}

export function origin(requestUrl) {
  const previewSuffix = process.env.JOGI_PREVIEW_SUFFIX;
  if (requestUrl && process.env.JOGI_PREVIEW === '1' && previewSuffix?.endsWith('.workers.dev')) {
    const url = new URL(requestUrl);
    const label = url.hostname.slice(0, -(previewSuffix.length + 1));
    if (url.protocol === 'https:' && !url.port && url.hostname.endsWith('.' + previewSuffix) &&
        /^(?:[a-z0-9-]+-)?jogiveda(?:-preview)?$/.test(label)) return url.origin;
  }
  if (requestUrl && process.env.SITE_ALIASES) {
    const requestedOrigin = new URL(requestUrl).origin;
    const aliases = process.env.SITE_ALIASES.split(',').map(value => value.trim());
    if (aliases.includes(requestedOrigin)) return requestedOrigin;
  }
  return new URL(process.env.SITE_URL || 'http://localhost:3000').origin;
}

export function db() {
  if (globalThis.jogiDb) return globalThis.jogiDb;
  // Node's SQLite implementation is used only by the local Node.js server.
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const dir = path.resolve(process.env.DATA_DIR || 'data');
  mkdirSync(dir, { recursive: true });
  const connection = new DatabaseSync(path.join(dir, 'jogiveda.sqlite'));
  try {
    connection.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
    connection.exec('BEGIN IMMEDIATE');
    connection.exec('CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)');
    for (const migration of ['0001_init.sql', '0002_order_stock.sql', '0003_pack_prices.sql', '0004_pack_discounts.sql','0005_hair_oil_mrp.sql','0006_shower_filter.sql','0007_filter_cart.sql']) {
      if (connection.prepare('SELECT 1 FROM local_migrations WHERE name=?').get(migration)) continue;
      connection.exec(readFileSync(path.join(process.cwd(), 'migrations', migration), 'utf8'));
      connection.prepare('INSERT INTO local_migrations VALUES(?)').run(migration);
    }
    connection.exec('COMMIT');
  } catch (error) {
    connection.close();
    throw error;
  }
  globalThis.jogiDb = connection;
  return connection;
}

function cloudDb() {
  // OpenNext sets the request context before invoking application code in workerd.
  if (globalThis.navigator?.userAgent !== 'Cloudflare-Workers') return null;
  const { env } = getCloudflareContext();
  check(env.DB, 'Cloudflare D1 binding DB is missing.', 503);
  return env.DB;
}

function statement(sql, ...params) { return { sql, params }; }
function prepared(binding, sql, params) {
  const query = binding.prepare(sql);
  return params.length ? query.bind(...params) : query;
}

export async function first(sql, ...params) {
  const binding = cloudDb();
  return binding ? prepared(binding, sql, params).first() : db().prepare(sql).get(...params);
}

export async function all(sql, ...params) {
  const binding = cloudDb();
  return binding ? (await prepared(binding, sql, params).all()).results : db().prepare(sql).all(...params);
}

export async function run(sql, ...params) {
  const binding = cloudDb();
  return binding ? (await prepared(binding, sql, params).run()).meta : db().prepare(sql).run(...params);
}

// D1 batch and the local transaction both roll back on the first failed statement.
async function batch(operations) {
  const binding = cloudDb();
  if (binding) {
    const results = await binding.batch(operations.map(op => prepared(binding, op.sql, op.params)));
    return results.map(result => result.meta);
  }
  const sql = db();
  sql.exec('BEGIN IMMEDIATE');
  try {
    const results = operations.map(op => sql.prepare(op.sql).run(...op.params));
    sql.exec('COMMIT');
    return results;
  } catch (error) {
    sql.exec('ROLLBACK');
    throw error;
  }
}

export async function settings() {
  const defaults = {
    cod: true, mobileMandatory: true, freeDelivery: true, emailLogin: true, googleLogin: true, content: {},
    razorpay: { mode: 'test', keyId: '', methods: { upi: true, card: true, wallet: true, netbanking: true, cod: true } },
  };
  for (const { k, value } of await all("SELECT k,value FROM settings WHERE k NOT GLOB 'cms:*' AND k NOT GLOB 'tracking:*' AND k NOT LIKE 'productGuide:%' AND k NOT LIKE 'productReview:%'")) defaults[k] = JSON.parse(value);
  return defaults;
}

export async function cmsRecords(keys) {
  if (!keys.length) return {};
  if(keys.length>80){const groups=[];for(let i=0;i<keys.length;i+=80)groups.push(await cmsRecords(keys.slice(i,i+80)));return Object.assign({},...groups);}
  const rows=await all('SELECT k,value FROM settings WHERE k IN ('+keys.map(()=>'?').join(',')+')',...keys.map(k=>'cms:'+k));
  return Object.fromEntries(rows.map(r=>[r.k.slice(4),JSON.parse(r.value)]));
}

export async function writeCmsRecord(key,version,record) {
  const result=await run(`INSERT INTO settings(k,value) SELECT ?,? WHERE ?=0 OR EXISTS(SELECT 1 FROM settings WHERE k=?)
    ON CONFLICT(k) DO UPDATE SET value=excluded.value WHERE json_extract(settings.value,'$.version')=?`,
    'cms:'+key,JSON.stringify(record),version,'cms:'+key,version);
  check(result.changes===1,'Another editor saved changes. Reopen this page.',409);
}

export async function saveTracking(id,url) {
  check(/^JVF?[1-9]\d*$/.test(id),'Select an order.');
  check(typeof url==='string' && url.length<=1600 && (!url || (URL.canParse(url) && new URL(url).protocol==='https:')), 'Enter an HTTPS tracking link.');
  if (id.startsWith('JVF')) {
    const updated = await run('UPDATE filter_orders SET tracking=? WHERE id=?',url,Number(id.slice(3)));
    check(updated.changes,'Order unavailable.',404);
    return;
  }
  const number=Number(id.slice(2));
  const result=await run("INSERT OR REPLACE INTO settings(k,value) SELECT ?,? FROM orders WHERE id=?", 'tracking:'+number,JSON.stringify(url),number);
  check(result.changes===1,'Order unavailable.',404);
}
export function saveSetting(key, value) {
  return run('INSERT OR REPLACE INTO settings VALUES(?,?)', key, JSON.stringify(value));
}
export async function productReviews(id) {
  const prefix = 'productReview:'+id+':';
  const rows = await all('SELECT k,value FROM settings WHERE k GLOB ? ORDER BY rowid DESC', prefix+'*');
  return rows.map(({k,value})=>({id:k.slice(prefix.length),...JSON.parse(value)}));
}

export function publishProductReview(id, token, name, text) {
  return run('INSERT OR IGNORE INTO settings(k,value) VALUES (?,?)',
    'productReview:'+id+':'+token, JSON.stringify({name,text}));
}

export function unpublishProductReview(id, token) {
  return run('DELETE FROM settings WHERE k=?', 'productReview:'+id+':'+token);
}

export async function catalog() {
  const rows = await all(`SELECT p.*, g.value AS guideData, gallery.value AS listingGallery, COALESCE(d.bps,0) AS defaultBps,
    (SELECT json_group_array(json_object('pack',pack,'original',original,'bps',bps,'override',override_bps,'price',sale))
     FROM (SELECT * FROM pack_offers WHERE product_id=p.id ORDER BY pack)) AS offers
    FROM products p LEFT JOIN settings g ON g.k='productGuide:' || p.id
    LEFT JOIN settings gallery ON gallery.k='cms:listing-gallery:' || p.id
    LEFT JOIN product_discounts d ON d.product_id=p.id AND d.pack=0 ORDER BY p.id`);
  return rows.map(({guideData, listingGallery, ...row}) => {
    const saved = JSON.parse(listingGallery || '{}');
    const gallery = saved.photos ?? (row.id === 1 ? oilListingPhotos.slice(1).map(photo => photo.url) : []);
    return {...row, gallery, galleryVersion:saved.version || 0, offers: JSON.parse(row.offers), guide: JSON.parse(guideData || '{}')};
  });
}

export async function saveListingGallery(id, version, photos) {
  check(Number.isSafeInteger(id) && await productById(id), 'Product not found.', 404);
  check(Number.isSafeInteger(version) && version >= 0, 'Reload the product gallery.');
  const validPhoto = url => typeof url === 'string' && url.length <= 2000 &&
    (/^https:\/\/[^\s"<>]+$/.test(url) && URL.canParse(url) ||
     /^\/media\/(?:[\w-]+\/)*[\w.-]+$/.test(url) || /^\/api\/product-images\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(url));
  check(Array.isArray(photos) && photos.every(validPhoto), 'Enter an HTTPS image URL or a media library link on each line.');
  await writeCmsRecord('listing-gallery:'+id, version, {version:version+1, photos:[...new Set(photos)]});
}

export async function saveDiscounts(id, defaultBps, overrides) {
  const valid = n => Number.isInteger(n) && n >= 0 && n <= 9999;
  check(valid(defaultBps) && Array.isArray(overrides) && overrides.length === 10 &&
    overrides.every(n => n === null || valid(n)), 'Enter a discount between 0 and 99.99%.');
  check(await productById(id), 'Product not found.', 404);
  const changes = [statement('DELETE FROM product_discounts WHERE product_id=?', id)];
  [defaultBps, ...overrides].forEach((bps, pack) => {
    if (bps !== null) changes.push(statement('INSERT INTO product_discounts VALUES(?,?,?)', id, pack, bps));
  });
  await batch(changes);
}

export async function paymentKeys(configuration) {
  const { razorpay } = configuration || await settings();
  const environment = process.env.RAZORPAY_ENVIRONMENT;
  if (environment && (environment !== razorpay.mode || !razorpayWebhookSecret())) return null;
  const key = process.env.RAZORPAY_KEY_ID || razorpay.keyId || '';
  const secret = process.env[razorpay.mode === 'live' ? 'RAZORPAY_LIVE_SECRET' : 'RAZORPAY_TEST_SECRET'];
  return key.startsWith('rzp_' + razorpay.mode + '_') && secret && !secret.startsWith('JV_UNCONFIGURED_') ? { key, secret } : null;
}

export function razorpayWebhookSecret() {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  return secret && !secret.startsWith('JV_UNCONFIGURED_') ? secret : null;
}

export async function rate(key, max = 12) {
  const now = Date.now();
  await run('DELETE FROM attempts WHERE expires <= ?', now);
  const row = await first(
    'INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count',
    hash(key), now + 600000,
  );
  check(row.count <= max, 'Kuch der baad dobara koshish karein.', 429);
}

export function ownerCredentials() {
  const env = globalThis.navigator?.userAgent === 'Cloudflare-Workers' ? getCloudflareContext().env : process.env;
  return {
    email: env.ADMIN_EMAIL?.trim().toLowerCase(),
    secret: env.ADMIN_PASSWORD,
    passwordHash: env.ADMIN_PASSWORD_HASH,
    otpSecret: env.ADMIN_TOTP_SECRET,
  };
}

function sessionKey(token, role) {
  if (role !== 'admin') return hash(token);
  const {email, secret, passwordHash, otpSecret} = ownerCredentials();
  const key = secret || passwordHash;
  if (!key || !email) return null;
  return createHmac('sha256', key).update(JSON.stringify(['owner-session', email, otpSecret || '', token])).digest('hex');
}

export async function session(token, role) {
  const key = token && sessionKey(token, role);
  if (!key) return undefined;
  return (await first('SELECT uid FROM sessions WHERE token=? AND role=? AND expires>?', key, role, Date.now()))?.uid;
}
export async function newSession(uid, role) {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  await batch([
    statement('DELETE FROM sessions WHERE expires <= ?', now),
    statement('INSERT INTO sessions VALUES(?,?,?,?)', sessionKey(token, role), uid, role, now + 7 * 86400000),
  ]);
  return token;
}
export async function deleteSession(token, role) {
  if (token) await run('DELETE FROM sessions WHERE token=? AND role=?', sessionKey(token, role), role);
}

export async function userInfo(uid) {
  if (!uid) return null;
  const user = await first('SELECT id,name,email,mobile,google FROM users WHERE id=?', uid);
  if (!user) return null;
  const addresses = await all('SELECT id,text,city,pin,mob FROM addresses WHERE uid=? ORDER BY id', uid);
  return { id: uid, name: user.name, email: user.email, mobile: user.mobile, method: user.google ? 'Google' : 'Email', addresses };
}

export async function listOrders(uid = null) {
  const select = 'SELECT o.*,u.email,json_extract(t.value,\'$\') AS tracking FROM orders o JOIN users u ON u.id=o.uid LEFT JOIN settings t ON t.k=\'tracking:\'||o.id';
  const rows = uid === null ? await all(select + ' ORDER BY o.id DESC') : await all(select + ' WHERE o.uid=? ORDER BY o.id DESC', uid);
  const filterRows = await all('SELECT f.*,u.email FROM filter_orders f JOIN users u ON u.id=f.uid' + (uid===null ? '' : ' WHERE f.uid=?'), ...(uid===null ? [] : [uid]));
  const accessories = filterRows.map(row => {
    const a = JSON.parse(row.delivery);
    return {id:'JVF'+row.id,date:new Date(row.created).toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}),
      name:a.name,mobile:a.mob,address:a.addr,city:a.city,pin:a.pin,email:row.email.startsWith('guest:')?'':row.email,
      amount:row.amount,status:row.state==='PAID'?row.fulfillment:'Payment pending',tracking:row.tracking,
      payment:row.state==='PAID'?'Razorpay Paid':'Awaiting payment',product:filterName+' · '+row.pack+' pack'};
  });
  return rows.map(order => {
    const address = JSON.parse(order.delivery);
    return {
      id: 'JV' + order.id, date: order.date, name: address.name, mobile: address.mob, address: address.addr,
      city: address.city, pin: address.pin, email: order.email.startsWith('guest:')?'':order.email, amount: order.amount, status: order.status,
      tracking:order.tracking || '', payment: order.payment, product: JSON.parse(order.items).map(item =>
        item.name + (item.id !== 'shower-filter' && item.pack > 1 ? ' (Pack of ' + item.pack + ')' : '') + ' × ' + item.qty +
        (item.bps && item.original > item.price ? ' [₹' + item.original + ' → ₹' + item.price + ', ' + item.bps / 100 + '% off]' : '')).join(', '),
    };
  }).concat(accessories.reverse()).sort((a,b)=>b.date.localeCompare(a.date));
}

export function delivery(data, requireMobile = true) {
  const clean = {};
  for (const [key, max] of Object.entries({ name: 120, mob: 10, addr: 600, city: 100, pin: 6 })) {
    clean[key] = String(data?.[key] || '').trim();
    check(clean[key].length <= max, 'Check the length of your delivery details.');
  }
  check(clean.name && clean.addr && clean.city && /^\d{6}$/.test(clean.pin) &&
    ((!requireMobile && !clean.mob) || /^[6-9]\d{9}$/.test(clean.mob)), 'Enter your name, street address, city, six-digit PIN and a valid mobile number.');
  return clean;
}

function addressStatements(uid, address) {
  const values = [uid, address.addr, address.city, address.pin, address.mob];
  const statements = [statement(
    'INSERT INTO addresses(uid,text,city,pin,mob) SELECT ?,?,?,?,? WHERE NOT EXISTS ' +
    '(SELECT 1 FROM addresses WHERE uid=? AND text=? AND city=? AND pin=? AND mob=?)', ...values, ...values,
  )];
  if (address.mob) statements.push(statement('UPDATE users SET mobile=? WHERE id=?', address.mob, uid));
  return statements;
}

export const saveAddress = (uid, address) => batch(addressStatements(uid, address));
export const removeAddress = (uid, id) => run('DELETE FROM addresses WHERE uid=? AND id=?', uid, id);
export const adminUsers = () => all("SELECT name,email,mobile FROM users WHERE email NOT LIKE 'guest:%' ORDER BY id");
export const findEmailUser = email => first('SELECT id,pass FROM users WHERE email=?', email);
export const createEmailUser = (email, name, pass) => first('INSERT INTO users(email,name,pass) VALUES(?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id', email, name, pass);
export const findGoogleUser = sub => first('SELECT id FROM users WHERE google=?', sub);
export const createGoogleUser = (email, name, sub) => first('INSERT INTO users(email,name,google) VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING id', email, name, sub);
export const addReset = (token, uid, expires) => run('INSERT INTO reset VALUES(?,?,?)', token, uid, expires);

export async function resetPassword(hashedToken, pass) {
  const now = Date.now();
  const validOwner = '(SELECT uid FROM reset WHERE token=? AND expires>?)';
  const [update] = await batch([
    statement('UPDATE users SET pass=? WHERE id=' + validOwner, pass, hashedToken, now),
    statement("DELETE FROM sessions WHERE role='user' AND uid=" + validOwner, hashedToken, now),
    statement('DELETE FROM reset WHERE uid=' + validOwner, hashedToken, now),
  ]);
  check(update.changes === 1, 'Reset link expire ho gaya hai.');
}

export const orderByGateway = (uid, gateway) => first('SELECT * FROM orders WHERE uid=? AND gateway=?', uid, gateway);
export async function saveOrderGateway(id, gateway) {
  await run('UPDATE orders SET gateway=? WHERE id=? AND gateway IS NULL', gateway, id);
  return first('SELECT * FROM orders WHERE id=?', id);
}
export const updateOrderStatus = (id, status) => run(
  "UPDATE orders SET status=? WHERE id=? AND status NOT IN ('Payment pending','Cancelled') AND (payment='COD' OR ?<>'COD Collected')",
  status, id, status,
);
export const addProduct = () => run("INSERT INTO products(name,pack,img,ingredients,stock,status) VALUES('','','','',0,'Coming Soon')");
export const productById = id => first('SELECT * FROM products WHERE id=?', id);
export function updateProductField(id, field, value) {
  check(['name', 'pack', 'price', 'stock', 'status', 'img', 'ingredients'].includes(field), 'Unknown product field.');
  return run('UPDATE products SET ' + field + '=? WHERE id=?', value, id);
}

export async function reserve(uid, checkout) {
  const config = await settings();
  const containsFilter = Array.isArray(checkout.items) && checkout.items.some(item=>item?.id==='shower-filter');
  const address = delivery(checkout.delivery, config.mobileMandatory || containsFilter);
  check(typeof checkout.nonce === 'string' && /^[a-zA-Z0-9-]{20,80}$/.test(checkout.nonce), 'Checkout dobara kholein.');
  const findOrder = () => first('SELECT * FROM orders WHERE uid=? AND nonce=?', uid, checkout.nonce);
  const existing = await findOrder();
  if (existing) return existing;

  const cod = checkout.method === 'COD';
  check(!cod || !containsFilter, 'Shower filter packs require prepaid checkout.');
  const method = String(checkout.method).toLowerCase();
  const allowed = cod ? config.cod && config.razorpay.methods.cod :
    (await paymentKeys(config)) && ['upi', 'card', 'netbanking', 'wallet'].includes(method) && config.razorpay.methods[method];
  check(allowed, 'Payment method abhi available nahi hai.');
  check(config.freeDelivery, 'Delivery charge confirm karne ke liye store se sampark karein.');
  check(Array.isArray(checkout.items) && checkout.items.length > 0 && checkout.items.length <= 40, 'Cart check karein.');
  const ids = checkout.items.filter(item=>item?.id!=='shower-filter').map(item => Number(item?.id));
  check(ids.every(id => Number.isSafeInteger(id) && id > 0), 'Product ya quantity available nahi hai.');
  const offers = ids.length ? await all('SELECT o.*,p.name FROM pack_offers o JOIN products p ON p.id=o.product_id WHERE o.product_id IN (' + ids.map(() => '?').join(',') + ')', ...ids) : [];
  const items = checkout.items.map(item => {
    if(item.id==='shower-filter'){
      const offer=filterPacks.find(option=>option.id===item.pack);
      check(offer && Number.isSafeInteger(item.qty) && item.qty>=1, 'Choose a valid shower filter pack and quantity.');
      check(item.price===offer.price, 'The pack price changed. Reload your cart.',409);
      return {id:'shower-filter', variant:offer.id, pack:offer.units, qty:item.qty, price:offer.price, name:filterName+' — '+offer.name};
    }
    const pack = Number(item.pack), id = Number(item.id);
    const offer = offers.find(o => o.product_id === id && o.pack === pack);
    check(offer?.status === 'Live' && offer.sale > 0 && Number.isInteger(item.qty) && item.qty >= 1, 'Product ya pack available nahi hai.');
    check(Number(item.price) === offer.sale, 'Price badal gayi hai. Page reload karke cart check karein.', 409);
    return {id, name:offer.name, price:offer.sale, original:offer.original, bps:offer.bps, qty:item.qty, pack};
  });
  check(items.reduce((sum,item)=>sum+item.qty*item.pack,0)<=10,'Ek order mein adhiktam 10 units le sakte hain.');

  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  try {
    await batch([
      statement('INSERT INTO orders(uid,nonce,date,delivery,items,amount,payment,status) VALUES(?,?,?,?,?,?,?,?)',
        uid, checkout.nonce, date, JSON.stringify(address), JSON.stringify(items), total,
        cod ? 'COD' : 'Awaiting payment', cod ? 'New' : 'Payment pending'),
      ...addressStatements(uid, address),
    ]);
  } catch (error) {
    // Another checkout with the same nonce may have committed after our first read.
    const concurrent = await findOrder();
    if (concurrent) return concurrent;
    const reason = [error?.message, error?.cause?.message].join(' ');
    if (reason.includes('jogi_stock_unavailable')) check(false, 'Itna stock available nahi hai.', 409);
    if (reason.includes('jogi_product_changed')) check(false, 'Product badal gaya hai. Cart dobara check karein.', 409);
    throw error;
  }
  return findOrder();
}

export async function markPaid(gateway, payment, amount) {
  const result = await run(
    "UPDATE orders SET paymentId=?,payment='Razorpay Paid',status='New' WHERE gateway=? AND amount*100=? AND status='Payment pending' AND paymentId IS NULL",
    payment, gateway, amount,
  );
  if (result.changes === 1) return;
  const row = await first('SELECT amount,paymentId FROM orders WHERE gateway=?', gateway);
  check(row && row.amount * 100 === amount, 'Payment amount does not match.', 409);
  check(row.paymentId && row.paymentId === payment, 'Payment needs review.', 409);
}
