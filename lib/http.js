import { cookies } from 'next/headers';
import { session, origin, newSession, deleteSession } from './store';
export async function identity(role){return session((await cookies()).get('jv_'+role)?.value,role);}
export async function login(uid,role,requestUrl){
 const token=await newSession(uid,role);
 (await cookies()).set('jv_'+role,token,{httpOnly:true,sameSite:'lax',secure:origin(requestUrl).startsWith('https:'),path:'/',maxAge:604800});
}
export async function logout(role){
 const jar=await cookies();
 await deleteSession(jar.get('jv_'+role)?.value,role);
 jar.delete('jv_'+role);
}

