import { cookies } from 'next/headers';
import { session, origin, newSession, hash, db } from './store';
export async function identity(role){return session((await cookies()).get('jv_'+role)?.value,role);}
export async function login(uid,role){(await cookies()).set('jv_'+role,newSession(uid,role),{httpOnly:true,sameSite:'lax',secure:origin().startsWith('https:'),path:'/',maxAge:604800});}
export async function logout(role){const jar=await cookies();db().prepare('DELETE FROM sessions WHERE token=?').run(hash(jar.get('jv_'+role)?.value||''));jar.delete('jv_'+role);}

