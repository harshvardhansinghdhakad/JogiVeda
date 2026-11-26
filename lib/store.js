import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
export const statuses = ['New','Confirm','Packed','Shipped','Delivered','COD Collected'];
export function check(ok,message,status=400){if(!ok) throw Object.assign(new Error(message),{status});}
export const hash = value => createHash('sha256').update(String(value)).digest('hex');
export function same(a,b){return timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)));}
export function password(value,salt=randomBytes(16).toString('hex')){
  return salt+'.'+scryptSync(value,salt,64).toString('hex');
}
export const origin = () => new URL(process.env.SITE_URL || 'http://localhost:3000').origin;
export function db(){
  if(globalThis.jogiDb) return globalThis.jogiDb;
  const dir=path.resolve(process.env.DATA_DIR||'data');
  mkdirSync(dir,{recursive:true});
  const sql=new DatabaseSync(path.join(dir,'jogiveda.sqlite'));
  sql.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
  sql.exec([
    'CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY,value TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY,name TEXT,pack TEXT,img TEXT,ingredients TEXT,price INTEGER,stock INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,pass TEXT,google TEXT UNIQUE,mobile TEXT DEFAULT "")'.replace('DEFAULT ""',"DEFAULT ''"),
    'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,uid INTEGER NOT NULL,role TEXT NOT NULL,expires INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS addresses (id INTEGER PRIMARY KEY,uid INTEGER NOT NULL REFERENCES users(id),text TEXT,city TEXT,pin TEXT,mob TEXT)',
    'CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY,uid INTEGER NOT NULL REFERENCES users(id),nonce TEXT NOT NULL,date TEXT NOT NULL,delivery TEXT,items TEXT,amount INTEGER,payment TEXT,status TEXT,gateway TEXT UNIQUE,paymentId TEXT UNIQUE,UNIQUE(uid,nonce))',
    'CREATE TABLE IF NOT EXISTS reset (token TEXT PRIMARY KEY,uid INTEGER REFERENCES users(id),expires INTEGER)',
    'CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY,count INTEGER,expires INTEGER)'
  ].join(';'));
  if(!sql.prepare('SELECT id FROM products LIMIT 1').get()){
    sql.exec('BEGIN IMMEDIATE');
    try{
      const add=sql.prepare('INSERT OR IGNORE INTO products(id,name,pack,img,ingredients,price,stock,status) VALUES(?,?,?,?,?,?,?,?)');
      add.run(1,'Jogi Veda Natural Hair Oil — 100 ml','100 ml • Pack of 1','/media/988ac77651637a75.webp','',499,120,'Live');
      for(let n=2;n<=4;n++)add.run(n,'Naya Product — Coming Soon','—','','',null,0,'Coming Soon');
      sql.exec('COMMIT');
    } catch(e){sql.exec('ROLLBACK');throw e;}
  }
  globalThis.jogiDb=sql;
  return sql;
}
export function atomic(fn){
  const sql=db();sql.exec('BEGIN IMMEDIATE');
  try{const result=fn(sql);sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}
}
export function settings(){
  const base={cod:true,mobileMandatory:true,freeDelivery:true,emailLogin:true,googleLogin:true,content:{},razorpay:{mode:'test',keyId:'',methods:{upi:true,card:true,wallet:true,netbanking:true,cod:true}}};
  for(const {k,value} of db().prepare('SELECT * FROM settings').all())base[k]=JSON.parse(value);
  return base;
}
export function saveSetting(k,v){db().prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(k,JSON.stringify(v));}
export const catalog=()=>db().prepare('SELECT * FROM products ORDER BY id').all();
export function paymentKeys(s=settings()){
  const key=s.razorpay.keyId||process.env.RAZORPAY_KEY_ID||'';
  const secret=process.env[s.razorpay.mode==='live'?'RAZORPAY_LIVE_SECRET':'RAZORPAY_TEST_SECRET'];
  return key.startsWith('rzp_'+s.razorpay.mode+'_')&&secret?{key,secret}:null;
}
export function rate(key,max=12){
 const now=Date.now(); const sql=db();sql.prepare('DELETE FROM attempts WHERE expires < ?').run(now);
 const row=sql.prepare('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').get(hash(key),now+600000);
 check(row.count<=max,'Kuch der baad dobara koshish karein.',429);
}
export function session(token,role){return token && db().prepare('SELECT uid FROM sessions WHERE token=? AND role=? AND expires>?').get(hash(token),role,Date.now())?.uid;}
export function newSession(uid,role){
 const token=randomBytes(32).toString('hex');db().prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
 db().prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(token),uid,role,Date.now()+7*86400000);return token;
}
export function userInfo(uid){
 if(!uid)return null;
 const user=db().prepare('SELECT id,name,email,mobile,google FROM users WHERE id=?').get(uid);
 if(!user)return null;
 const addresses=db().prepare('SELECT id,text,city,pin,mob FROM addresses WHERE uid=? ORDER BY id').all(uid);
 return {id:uid,name:user.name,email:user.email,mobile:user.mobile,method:user.google?'Google':'Email',addresses};
}
export function listOrders(uid=null){
 const rows=uid===null?db().prepare('SELECT o.*,u.email FROM orders o JOIN users u ON u.id=o.uid ORDER BY o.id DESC').all():db().prepare('SELECT o.*,u.email FROM orders o JOIN users u ON u.id=o.uid WHERE uid=? ORDER BY o.id DESC').all(uid);
 return rows.map(r=>{const d=JSON.parse(r.delivery);return {id:'JV'+r.id,date:r.date,name:d.name,mobile:d.mob,address:d.addr,city:d.city,pin:d.pin,email:r.email,amount:r.amount,status:r.status,payment:r.payment,product:JSON.parse(r.items).map(i=>i.name+' × '+i.qty).join(', ')};});
}
export function delivery(data,requireMobile=true){
 const clean={};for(const [k,n] of Object.entries({name:120,mob:10,addr:600,city:100,pin:6})){clean[k]=String(data?.[k]||'').trim();check(clean[k].length<=n,'Delivery details check karein.');}
 check(clean.name&&clean.addr&&clean.city&&/^\d{6}$/.test(clean.pin)&&((!requireMobile&&!clean.mob)||/^[6-9]\d{9}$/.test(clean.mob)),'Naam, address, city, PIN aur mobile check karein.');return clean;
}
export function saveAddress(uid,d){
 const sql=db();if(d.mob)sql.prepare('UPDATE users SET mobile=? WHERE id=?').run(d.mob,uid);
 if(!sql.prepare('SELECT id FROM addresses WHERE uid=? AND text=? AND city=? AND pin=? AND mob=?').get(uid,d.addr,d.city,d.pin,d.mob))sql.prepare('INSERT INTO addresses(uid,text,city,pin,mob) VALUES(?,?,?,?,?)').run(uid,d.addr,d.city,d.pin,d.mob);
}
export function reserve(uid,b){
 const s=settings();const d=delivery(b.delivery,s.mobileMandatory);
 check(typeof b.nonce==='string'&&/^[a-zA-Z0-9-]{20,80}$/.test(b.nonce),'Checkout dobara kholein.');
 return atomic(sql=>{
   const existing=sql.prepare('SELECT * FROM orders WHERE uid=? AND nonce=?').get(uid,b.nonce);
   if(existing)return existing;
   const cod=b.method==='COD';const m=String(b.method).toLowerCase();
   check(cod?s.cod&&s.razorpay.methods.cod:paymentKeys(s)&&['upi','card','netbanking','wallet'].includes(m)&&s.razorpay.methods[m],'Payment method abhi available nahi hai.');
   check(s.freeDelivery,'Delivery charge confirm karne ke liye store se sampark karein.');
   check(Array.isArray(b.items)&&b.items.length>0&&b.items.length<=40,'Cart check karein.');
   const items=b.items.map(i=>{
     const p=sql.prepare('SELECT * FROM products WHERE id=?').get(Number(i.id));
     check(p&&p.status==='Live'&&p.price>0&&Number.isInteger(i.qty)&&i.qty>=1&&i.qty<=99,'Product ya quantity available nahi hai.');
     check(Number(i.pack)===1,'Combo ki price abhi confirm nahi hai. Single bottle chunein.');
     check(Number(i.price)===p.price,'Price update hui hai. Page reload karke cart check karein.',409);
     const r=sql.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?').run(i.qty,p.id,i.qty);
     check(r.changes===1,'Itna stock available nahi hai.',409);
     return {id:p.id,name:p.name,price:p.price,qty:i.qty,pack:1};
   });
   const total=items.reduce((n,i)=>n+i.price*i.qty,0);
   const id=sql.prepare('INSERT INTO orders(uid,nonce,date,delivery,items,amount,payment,status) VALUES(?,?,?,?,?,?,?,?)').run(uid,b.nonce,new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}),JSON.stringify(d),JSON.stringify(items),total,cod?'COD':'Awaiting payment',cod?'New':'Payment pending').lastInsertRowid;
   saveAddress(uid,d);return sql.prepare('SELECT * FROM orders WHERE id=?').get(id);
 });
}
export function markPaid(gateway,payment,amount){
 return atomic(sql=>{
  const row=sql.prepare('SELECT * FROM orders WHERE gateway=?').get(gateway);
  check(row&&row.amount*100===amount,'Payment amount does not match.',409);
  if(row.paymentId){check(row.paymentId===payment,'Payment mismatch.',409);return;}
  check(row.status==='Payment pending','Payment needs review.',409);
  sql.prepare("UPDATE orders SET paymentId=?,payment='Razorpay Paid',status='New' WHERE id=?").run(payment,row.id);
 });
}

