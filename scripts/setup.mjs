import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
const rl=createInterface({input:process.stdin,output:process.stdout});
try{
 if(existsSync('.env.local'))throw Error('.env.local already exists. Existing settings were preserved.');
 const email=(await rl.question('Owner email: ')).trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||/["#\\$]/.test(email))throw Error('Enter a valid owner email.');
 const pass=randomBytes(18).toString('base64url'),salt=randomBytes(16).toString('hex'),hash=scryptSync(pass,salt,64).toString('hex');
 writeFileSync('.env.local','SITE_URL=http://localhost:3000\nADMIN_EMAIL='+email+'\nADMIN_PASSWORD_HASH='+salt+'.'+hash+'\n',{flag:'wx',mode:0o600});
 console.log('Admin password (save now): '+pass+'\nAdmin: http://localhost:3000/admin');
}catch(e){console.error(e.message);process.exitCode=1;}finally{rl.close();}

