'use client';
import {priceLabel} from '../lib/pricing';
import {useEffect} from 'react';
import {googleIdToken} from './google-signin';
export default function Client({admin}){
 useEffect(()=>{
   if(window.jogiStarted)return;
   window.jogiStarted=true;
   window.jogiPriceLabel=priceLabel;
   window.jogiGoogleIdToken=googleIdToken;
   async function start(){
    for(const src of ['/store.js','/ui.js',...(admin?['/admin-ui.js','/admin.js']:[])]){
      await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.body.append(s);});
    }
    window.startStore();
   }
   start().catch(()=>{const t=document.getElementById('toast');t.textContent='Page reload karke dobara koshish karein.';t.classList.add('show');});
 },[admin]);return null;
}

