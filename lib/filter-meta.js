import {filterPath} from './shower-filter.js';
export async function sendMeta(env,event,id,user,value,time=Date.now()) {
  if (!env.META_PIXEL_ID || !env.META_CAPI_TOKEN || !env.META_GRAPH_VERSION) return false;
  const response=await fetch('https://graph.facebook.com/'+env.META_GRAPH_VERSION+'/'+env.META_PIXEL_ID+'/events',{
    method:'POST',headers:{Authorization:'Bearer '+env.META_CAPI_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({data:[{event_name:event,event_id:id,event_time:Math.floor(time/1000),action_source:'website',
      event_source_url:env.SITE_URL+filterPath,user_data:user,custom_data:{content_ids:['jv-shower-filter'],content_type:'product',...(value?{value,currency:'INR'}:{})}}]})
  });
  return response.ok;
}
