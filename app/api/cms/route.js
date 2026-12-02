import {identity} from '../../../lib/http';
import {catalog,check,origin,saveTracking} from '../../../lib/store';
import {editorIndex,editorRead,editorWrite} from '../../../lib/cms';
import {imageKey,productImages} from '../../../lib/product-images';
import bundledMedia from '../../../content/media-library.json';

const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
async function ownerAction(fn){
 try{
  check(await identity('admin'),'Sign in as an administrator.',403);
  return reply(await fn());
 }catch(error){return reply({error:error.status?error.message:'The request could not be completed.'},error.status||500);}
}
export async function GET(request){
 return ownerAction(async()=>{
  const params=new URL(request.url).searchParams;
  if(params.get('list')==='pages')return editorIndex(await catalog());
  if(params.get('list')==='media'){
   const cursor=params.get('cursor')||undefined;
   const page=await productImages()?.list({prefix:'products/',limit:100,cursor});
   const urls=page?.objects.map(o=>o.key.slice(9)).filter(k=>imageKey.test(k)).map(k=>'/api/product-images/'+k)||[];
   return {urls:[...cursor?[]:bundledMedia,...urls],cursor:page?.truncated?page.cursor:null};
  }
  return editorRead(params.get('key'));
 });
}
export async function POST(request){
 return ownerAction(async()=>{
  check(request.headers.get('origin')===origin(request.url),'Request rejected.',403);
  const raw=await request.text();
  check(raw.length<=160000,'Content exceeds the size limit.',413);
  let data;
  try{data=JSON.parse(raw);}catch{check(false,'Send valid JSON.');}
  check(data && typeof data==='object','Invalid request.');
  if(data.operation==='tracking'){await saveTracking(data.id,data.url);return {ok:true};}
  return editorWrite(data);
 });
}
