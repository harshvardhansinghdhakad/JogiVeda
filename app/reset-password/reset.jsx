'use client';
import {useState} from 'react';
export default function Reset(){
 const [message,set]=useState('');
 async function submit(e){e.preventDefault();const form=e.currentTarget;try{const r=await fetch('/api/store/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:location.hash.slice(1),pass:new FormData(form).get('pass')})});const data=await r.json();set(data.error||'Password badal gaya. Ab login karein.');if(r.ok){form.reset();history.replaceState(null,'','/reset-password');}}catch{set('Dobara koshish karein.');}}
 return <form onSubmit={submit}><label className="auth-field">Naya password<input name="pass" required minLength={8} type="password" autoComplete="new-password"/></label><button className="btn btn-green">Save</button><p role="status">{message}</p><a href="/account">Mera Account</a></form>;
}
