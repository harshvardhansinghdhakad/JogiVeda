import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {db,reserve,catalog,newSession,session,hash,saveAddress,delivery,userInfo} from '../lib/store.js';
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

