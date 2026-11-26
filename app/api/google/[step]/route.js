import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { db, origin, settings, check, same } from '../../../../lib/store';
import { login } from '../../../../lib/http';
export async function GET(req,{params}){
 const {step}=await params,base=origin(),jar=await cookies();
 try{
  const id=process.env.GOOGLE_CLIENT_ID,secret=process.env.GOOGLE_CLIENT_SECRET;
  check(settings().googleLogin&&id&&secret,'Google login abhi configure nahi hai.');
  const redirect_uri=base+'/api/google/callback';
  if(step==='start'){
   const state=randomBytes(32).toString('hex');
   jar.set('jv_oauth',state,{httpOnly:true,secure:base.startsWith('https:'),sameSite:'lax',maxAge:600,path:'/api/google'});
   const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');url.search=new URLSearchParams({client_id:id,redirect_uri,response_type:'code',scope:'openid email profile',state}).toString();return Response.redirect(url);
  }
  const q=new URL(req.url).searchParams;const state=jar.get('jv_oauth')?.value;jar.delete({name:'jv_oauth',path:'/api/google'});
  check(step==='callback'&&state&&same(state,q.get('state'))&&q.get('code'),'Google login dobara karein.');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({code:q.get('code'),client_id:id,client_secret:secret,redirect_uri,grant_type:'authorization_code'})});
  check(r.ok,'Google login dobara karein.');const token=await r.json();
  const info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token.access_token},cache:'no-store'});
  const u=await info.json();check(info.ok&&u.email_verified===true&&u.email&&u.sub,'Verified Google account chahiye.');
  const sql=db();let row=sql.prepare('SELECT id FROM users WHERE google=?').get(u.sub);
  if(!row){const result=sql.prepare('INSERT OR IGNORE INTO users(email,name,google) VALUES(?,?,?)').run(u.email.toLowerCase(),u.name||u.email,u.sub);check(result.changes,'Is email ka account pehle se hai. Email + Password se login karein.');row={id:Number(result.lastInsertRowid)};}
  await login(row.id,'user');return Response.redirect(base+'/account?google=success');
 }catch(e){return Response.redirect(base+'/account?message='+encodeURIComponent(e.status?e.message:'Google login complete nahi hua.'));}
}

