import {createHmac} from 'node:crypto';
import {same} from './store';
export function validOtp(secret,code,now=Date.now()){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
 let bits='';for(const c of secret.toUpperCase().replace(/[\s=]/g,'')){const n=alphabet.indexOf(c);if(n<0)return false;bits+=n.toString(2).padStart(5,'0');}
 const key=Buffer.from((bits.match(/.{8}/g)||[]).map(b=>parseInt(b,2)));
 if(key.length<16||!/^\d{6}$/.test(String(code)))return false;
 return [-1,0,1].some(skew=>{
   const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(now/30000)+skew));
   const mac=createHmac('sha1',key).update(counter).digest();const offset=mac[mac.length-1]&15;
   const expected=((mac.readUInt32BE(offset)&0x7fffffff)%1000000).toString().padStart(6,'0');
   return same(expected,code);
 });
}

