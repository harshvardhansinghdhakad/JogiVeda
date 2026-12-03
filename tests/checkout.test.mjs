import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {db,reserve,catalog,saveDiscounts,listOrders,newSession,session,hash,saveAddress,delivery,userInfo} from '../lib/store.js';
const dir=mkdtempSync(path.join(tmpdir(),'jogiveda-test-'));
process.env.DATA_DIR=dir;
after(()=>{db().close();rmSync(dir,{recursive:true,force:true});});
test('A session is limited to its owner role and expiry',async()=>{
 const token=await newSession(5,'user');
 assert.equal(await session(token,'user'),5);
 assert.equal(await session(token,'admin'),undefined);
 db().prepare('UPDATE sessions SET expires=0 WHERE token=?').run(hash(token));
 assert.equal(await session(token,'user'),undefined);
});
test('hair oil pack offers use the bottle MRP and approved decreasing unit prices',async()=>{
 const [oil]=await catalog();
 assert.deepEqual(oil.offers.map(o=>o.price),[499,899,1299,1699,1999,2299,2599,2899,3199,3499]);
 oil.offers.forEach((o,i)=>{assert.equal(o.original,999*o.pack);if(i)assert.ok(o.price/o.pack<oil.offers[i-1].price/i);});
});
test('COD orders use catalog prices, reserve once on retry, and roll back on an invalid item',async()=>{
 const uid=Number(db().prepare('INSERT INTO users(email,name) VALUES(?,?)').run('buyer@example.test','Buyer').lastInsertRowid);
 const b={nonce:'a'.repeat(28),method:'COD',delivery:{name:'Buyer',addr:'Example lane',city:'Indore',pin:'452010',mob:'9876501234'},items:[{id:1,qty:2,price:499,pack:1}]};
 const stock=(await catalog())[0].stock;
 const order=await reserve(uid,b);
 assert.equal(order.amount,998);
 assert.equal((await reserve(uid,b)).id,order.id);
 assert.equal((await catalog())[0].stock,stock-2);
 await assert.rejects(reserve(uid,{...b,nonce:'b'.repeat(28),items:[...b.items,{id:1,qty:1,price:0,pack:2}]}));
 assert.equal((await catalog())[0].stock,stock-2);
 await assert.rejects(reserve(uid,{...b,nonce:'c'.repeat(28),items:[{id:1,qty:1,price:1,pack:1}]}));
 await saveAddress(uid,delivery({name:'Buyer',addr:'Second lane',city:'Indore',pin:'452010',mob:''},false));
 assert.equal((await userInfo(uid)).mobile,'9876501234');
});

test('mixed packs charge per pack, reserve bottles once, and reject insufficient stock',async()=>{
 const uid=Number(db().prepare('INSERT INTO users(email,name) VALUES(?,?)').run('packs@example.test','Pack buyer').lastInsertRowid);
 const checkout={nonce:'mixed-packs-checkout-001',method:'COD',
  delivery:{name:'Buyer',addr:'Example lane',city:'Indore',pin:'452010',mob:'9876501234'},
  items:[{id:1,pack:1,qty:1,price:499},{id:1,pack:2,qty:2,price:899},{id:1,pack:3,qty:1,price:1299}]};
 const stock=(await catalog())[0].stock;
 const order=await reserve(uid,checkout);
 assert.equal(order.amount,3596);
 assert.equal((await reserve(uid,checkout)).id,order.id);
 assert.equal((await catalog())[0].stock,stock-8);
 await assert.rejects(reserve(uid,{...checkout,nonce:'invalid-pack-price-001',items:[{id:1,pack:3,qty:1,price:499}]}));
 await assert.rejects(reserve(uid,{...checkout,nonce:'insufficient-bottles-001',items:[{id:1,pack:3,qty:99,price:1299}]}));
 assert.equal((await catalog())[0].stock,stock-8);
});


test('new products inherit product discounts, support overrides, and limit the whole order to ten units',async()=>{
 const uid=Number(db().prepare('INSERT INTO users(email,name) VALUES(?,?)').run('discount@example.test','Buyer').lastInsertRowid);
 const product=Number(db().prepare("INSERT INTO products(name,pack,img,ingredients,price,stock,status) VALUES('New oil','100 ml','','',100,25,'Live')").run().lastInsertRowid);
 const overrides=Array(10).fill(null);
 overrides[2]=1500;
 await saveDiscounts(product,1000,overrides);
 const p=(await catalog()).find(row=>row.id===product);
 assert.equal(p.offers.length,10);
 assert.deepEqual(p.offers[2],{pack:3,original:300,bps:1500,override:1500,price:255});
 assert.equal(p.offers[9].price,900);
 const checkout={nonce:'discount-order-boundary',method:'COD',delivery:{name:'Buyer',addr:'Example lane',city:'Indore',pin:'452010',mob:'9876501234'},items:[{id:product,qty:1,pack:10,price:900}]};
 await assert.rejects(reserve(uid,{...checkout,items:[...checkout.items,{id:1,qty:1,pack:1,price:499}]}),/10 units/);
 const order=await reserve(uid,checkout);
 assert.equal(order.amount,900);
 assert.equal((await catalog()).find(row=>row.id===product).stock,15);
 await saveDiscounts(product,2000,Array(10).fill(null));
 await assert.rejects(reserve(uid,{...checkout,nonce:'different-order-after-price-change'}),/Price badal/);
 assert.equal((await listOrders(uid))[0].amount,900);
 assert.equal((await catalog()).find(row=>row.id===product).offers[2].price,240);
 await assert.rejects(saveDiscounts(product,10000,overrides));
});
test('Owner sessions follow the active email and password, including legacy hashes',async t=>{
 const keys=['ADMIN_EMAIL','ADMIN_PASSWORD','ADMIN_PASSWORD_HASH','ADMIN_TOTP_SECRET'];
 const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 t.after(()=>{for(const k of keys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}});
 process.env.ADMIN_EMAIL='owner@example.test';
 delete process.env.ADMIN_PASSWORD;
 delete process.env.ADMIN_TOTP_SECRET;
 process.env.ADMIN_PASSWORD_HASH='fixture-old-verifier';
 const old=await newSession(1,'admin');
 assert.equal(await session(old,'admin'),1);
 process.env.ADMIN_PASSWORD='fixture-new-password';
 assert.equal(await session(old,'admin'),undefined);
 const active=await newSession(1,'admin');
 process.env.ADMIN_PASSWORD_HASH='fixture-unused-verifier';
 assert.equal(await session(active,'admin'),1);
 process.env.ADMIN_EMAIL='new@example.test';
 assert.equal(await session(active,'admin'),undefined);
 const changed=await newSession(1,'admin');
 process.env.ADMIN_PASSWORD='fixture-rotated-password';
 assert.equal(await session(changed,'admin'),undefined);
 const withNewPassword=await newSession(1,'admin');
 process.env.ADMIN_TOTP_SECRET='fixture-new-authenticator';
 assert.equal(await session(withNewPassword,'admin'),undefined);
});

test('filter lead precedes payment, survives a retry and settles once for the selected amount',async()=>{
  const {captureFilterLead,ownedFilterOrder,markFilterPaid}=await import('../lib/filter-orders.js');
  const uid=Number(db().prepare('INSERT INTO users(email,name) VALUES(?,?)').run('filter@example.test','Buyer').lastInsertRowid);
  const form={nonce:'filter-checkout-retry-001',pack:'value',amount:1,analytics:true,reminder:true,
    delivery:{name:'Buyer',addr:'Test lane',city:'Indore',pin:'452010',mob:'9876501234'}};
  const request=new Request('https://example.test');
  const lead=await captureFilterLead(uid,form,request);
  assert.equal(lead.amount,1399);
  assert.deepEqual(await captureFilterLead(uid,form,request),lead);
  await assert.rejects(captureFilterLead(uid,{...form,pack:'family'},request));
  await assert.rejects(captureFilterLead(uid,{...form,delivery:{...form.delivery,pin:'123'}},request));
  await assert.rejects(ownedFilterOrder(uid+1000,lead.orderId));
  const row=await ownedFilterOrder(uid,lead.orderId);
  const jobs=()=>db().prepare('SELECT kind,due FROM filter_jobs WHERE order_id=? ORDER BY kind').all(row.id);
  assert.equal(row.state,'PENDING_PAYMENT');
  assert.equal(jobs()[0].due,row.created+900000);
  db().prepare('UPDATE filter_orders SET gateway=? WHERE id=?').run('order_testfilter',row.id);
  await assert.rejects(markFilterPaid('order_testfilter','pay_testfilter',99900));
  assert.ok(await markFilterPaid('order_testfilter','pay_testfilter',139900));
  assert.ok(await markFilterPaid('order_testfilter','pay_testfilter',139900));
  await assert.rejects(markFilterPaid('order_testfilter','pay_mismatch',139900));
  assert.deepEqual(jobs().map(j=>j.kind),['confirmation','purchase']);
  assert.equal((await listOrders(uid)).find(o=>o.id===lead.orderId).payment,'Razorpay Paid');
});

test('prepaid carts combine filter variants with catalogue items at the selected prices',async t=>{
 const uid=Number(db().prepare('INSERT INTO users(email,name) VALUES(?,?)').run('filter-cart@example.test','Buyer').lastInsertRowid);
 const keys=['RAZORPAY_KEY_ID','RAZORPAY_TEST_SECRET','RAZORPAY_ENVIRONMENT'];
 const previous=keys.map(k=>process.env[k]);
 t.after(()=>keys.forEach((k,i)=>{if(previous[i]===undefined)delete process.env[k];else process.env[k]=previous[i];}));
 process.env.RAZORPAY_KEY_ID='rzp_test_fixture';
 process.env.RAZORPAY_TEST_SECRET='fixture';
 delete process.env.RAZORPAY_ENVIRONMENT;
 const family={id:'shower-filter',pack:'family',qty:1,price:1799};
 const order={method:'upi',delivery:{name:'Buyer',addr:'Example lane',city:'Indore',pin:'452010',mob:'9876501234'},
   items:[family,{id:1,pack:1,qty:1,price:499}]};
 const stock=(await catalog())[0].stock;
 const checkout={...order,nonce:'mixed-filter-cart-order-1'};
 assert.equal((await reserve(uid,checkout)).amount,2298);
 assert.equal((await reserve(uid,checkout)).amount,2298);
 assert.equal((await catalog())[0].stock,stock-1);
 const filterOnly={...order,nonce:'filter-only-cart-order-2',items:[{...family,pack:'starter',price:999}]};
 assert.equal((await reserve(uid,filterOnly)).amount,999);
 await assert.rejects(reserve(uid,{...order,nonce:'mixed-filter-cod-invalid',method:'COD'}),/prepaid/);
 await assert.rejects(reserve(uid,{...order,nonce:'wrong-filter-price-order',items:[{...family,price:1}]}),/price/);
 await assert.rejects(reserve(uid,{...order,nonce:'invalid-filter-pack-order',items:[{...family,pack:'wrong'}]}),/valid/);
 await assert.rejects(reserve(uid,{...order,nonce:'filter-order-unit-limit',items:[{...family,qty:6}]}),/10 units/);
});

test('new admin listing galleries keep photo order and reject stale edits',async()=>{
 const {addProduct,saveListingGallery}=await import('../lib/store.js');
 await addProduct();
 const product=(await catalog()).at(-1);
 assert.deepEqual(product.gallery,[]);
 await saveListingGallery(product.id,0,['/media/side.webp','/media/back.webp','/media/side.webp']);
 const saved=(await catalog()).at(-1);
 assert.equal(saved.galleryVersion,1);
 assert.deepEqual(saved.gallery,['/media/side.webp','/media/back.webp']);
 await assert.rejects(saveListingGallery(product.id,0,[]),/editor/);
 await saveListingGallery(product.id,1,[]);
 assert.deepEqual((await catalog()).at(-1).gallery,[]);
});
