async function cmsRequest(query,body){
 const response=await fetch('/api/cms'+query,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'अनुरोध पूरा नहीं हुआ।');
 return result;
}
function startCms(){
 const page=byId('cmsPage'),fields=byId('cmsFields'),status=byId('cmsStatus'),editor=byId('cmsEditor');
 const names={title:'SEO शीर्षक',description:'मेटा विवरण',shareImage:'सोशल शेयर की तस्वीर',address:'पता',phone:'फ़ोन',email:'ईमेल',instagram:'Instagram',facebook:'Facebook',youtube:'YouTube'};
 let current=null,key='',dirty=false,busy=false,sequence=0,index=[],nextCursor=null,mediaLoaded=false,mediaPending=false;
 const assets=document.createElement('datalist');assets.id='cmsAssetOptions';document.body.append(assets);
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.className='btn btn-ghost btn-sm';b.onclick=fn;return b;}
 function field(parent,label,v,onChange,kind){
  const l=document.createElement('label');l.textContent=label;
  const el=document.createElement(kind==='long'?'textarea':'input');
  if(kind==='checkbox'){el.type='checkbox';el.checked=v;}else{el.value=v;if(kind==='long')el.rows=3;if(kind==='image')el.setAttribute('list',assets.id);}
  el.oninput=()=>{onChange(kind==='checkbox'?el.checked:el.value);dirty=true;controls();};
  l.append(el);parent.append(l);
 }
 function controls(){
  editor.disabled=!current||busy;page.disabled=busy;
  byId('cmsPublish').disabled=busy||dirty||!current?.hasDraft;
  byId('cmsRestore').disabled=busy||!current?.canRestore;
  const preview=byId('cmsPreview');preview.removeAttribute('href');
  if(current&&!dirty&&current.hasDraft){
   const url=new URL(current.url,location.origin);url.searchParams.set('cmsPreview',key);preview.href=url.pathname+url.search+url.hash;
  }
  preview.setAttribute('aria-disabled',String(!preview.hasAttribute('href')));
  if(dirty){status.textContent='बदलाव ड्राफ्ट में सहेजें।';const title=current.values.title?.trim().toLowerCase();if(title&&index.some(p=>p.key!==key&&p.label.trim().toLowerCase()===title))status.textContent+=' यही SEO शीर्षक दूसरे पेज पर भी है।';}
 }
 function drawList(group,items){
  const sec=document.createElement('section');fields.append(sec);
  const heading=document.createElement('h3');heading.textContent=group==='images'?'गैलरी का क्रम':'सवाल और जवाब';sec.append(heading);
  function redraw(){dirty=true;draw();controls();}
  items.forEach((row,i)=>{
   const block=document.createElement('div');block.className='cms-list-row';sec.append(block);
   if(group==='images'){field(block,'तस्वीर',row.url,v=>row.url=v,'image');field(block,'तस्वीर का विवरण (alt)',row.alt,v=>row.alt=v);}
   else{field(block,'सवाल',row.question,v=>row.question=v);field(block,'जवाब',row.answer,v=>row.answer=v,'long');field(block,'हेयर ऑयल के पेज पर भी दिखाएँ',row.product,v=>row.product=v,'checkbox');}
   const actions=document.createElement('div');actions.className='cms-actions';block.append(actions);
   for(const [n,label] of [[-1,'ऊपर'],[1,'नीचे']]){
    const b=button(label,()=>{[items[i],items[i+n]]=[items[i+n],items[i]];redraw();});b.disabled=!items[i+n];actions.append(b);
   }
   actions.append(button('हटाएँ',()=>{items.splice(i,1);redraw();}));
  });
  sec.append(button(group==='images'?'तस्वीर जोड़ें':'सवाल जोड़ें',()=>{items.push(group==='images'?{url:'',alt:''}:{question:'',answer:'',product:false});redraw();}));
 }
 function draw(){
  fields.replaceChildren();
  for(const [k,v] of Object.entries(current.values)){
   if(Array.isArray(v)){drawList(k,v);continue;}
   const label=names[k]||(current.labels?.[k]||k)+' '+k.replace('text','');
   field(fields,label,v,value=>current.values[k]=value,k==='shareImage'?'image':k==='description'||k.startsWith('text')?'long':'text');
  }
 }
 async function openPage(selected){
  const request=++sequence;current=null;dirty=false;key=selected;fields.replaceChildren();controls();status.textContent='पेज खुल रहा है…';
  try{
   const data=await cmsRequest('?key='+encodeURIComponent(key));if(request!==sequence)return;
   current=data;draw();status.textContent=data.hasDraft?'सहेजा हुआ ड्राफ्ट खुला है।':'प्रकाशित संस्करण खुला है।';controls();
  }catch(error){if(request===sequence)status.textContent=error.message;}
 }
 async function save(operation){
  if(busy||!current)return;
  if(operation==='restore'&&!confirm('पिछला प्रकाशित संस्करण बहाल करें? मौजूदा ड्राफ्ट हट जाएगा।'))return;
  busy=true;controls();
  try{
   current=await cmsRequest('',{key,version:current.version,operation,...(operation==='draft'?{values:current.values}:{})});
   dirty=false;draw();status.textContent={draft:'ड्राफ्ट सहेजा गया।',publish:'बदलाव वेबसाइट पर प्रकाशित हुए।',restore:'पिछला संस्करण बहाल हुआ।'}[operation];
   if(operation!=='draft'&&current.values.title){const item=index.find(p=>p.key===key);if(item)item.label=current.values.title;page.selectedOptions[0].textContent=current.values.title;}
  }catch(error){status.textContent=error.message;showToast(error.message);}
  finally{busy=false;controls();}
 }
 page.onchange=()=>{if(dirty&&!confirm('बिना सहेजे दूसरा पेज खोलें?')){page.value=key;return;}openPage(page.value);};
 for(const [id,op] of [['cmsSave','draft'],['cmsPublish','publish'],['cmsRestore','restore']])byId(id).onclick=()=>save(op);
 async function media(more=false){
  if(mediaPending||(!more&&mediaLoaded))return;
  mediaPending=true;
  try{
   const data=await cmsRequest('?list=media'+(more&&nextCursor?'&cursor='+encodeURIComponent(nextCursor):''));
   if(!more){byId('cmsAssets').replaceChildren();assets.replaceChildren();}
   for(const url of data.urls){
    const option=document.createElement('option');option.value=url;assets.append(option);
    const b=button('लिंक कॉपी करें',async()=>{try{await navigator.clipboard.writeText(url);byId('mediaStatus').textContent='तस्वीर का लिंक कॉपी हुआ।';}catch{byId('mediaStatus').textContent=url;}});
    const img=document.createElement('img');img.src=url;img.loading='lazy';img.alt=url.split('/').pop();b.prepend(img);byId('cmsAssets').append(b);
   }
   mediaLoaded=true;nextCursor=data.cursor;byId('moreMedia').hidden=!nextCursor;
  }catch(error){byId('mediaStatus').textContent=error.message;}
  finally{mediaPending=false;}
 }
 window.loadCmsMedia=()=>media();byId('moreMedia').onclick=()=>media(true);
 fields.addEventListener('focusin',e=>{if(e.target.hasAttribute('list'))media();});
 const upload=byId('cmsUpload');upload.disabled=!state.imageUploads;
 if(upload.disabled)byId('mediaStatus').textContent='इस वातावरण में R2 अपलोड उपलब्ध नहीं है।';
 upload.onchange=async()=>{
  const file=upload.files[0];if(!file)return;upload.disabled=true;
  try{
   if(file.size>5*1024*1024)throw Error('अधिकतम आकार 5 MB है।');
   const r=await fetch('/api/product-images/library',{method:'POST',body:file});
   if(!r.ok)throw Error('अपलोड पूरा नहीं हुआ। JPG, PNG या WebP चुनें।');
   const {url}=await r.json();byId('mediaStatus').textContent='तस्वीर सहेजी गई। '+url;
   mediaLoaded=false;await media();
  }catch(error){byId('mediaStatus').textContent=error.message;}
  finally{upload.disabled=false;upload.value='';}
 };
 cmsRequest('?list=pages').then(result=>{
  index=result.pages;
  for(const item of index){const option=new Option(item.label,item.key);page.add(option);}
  page.value='/';return openPage(page.value);
 }).catch(error=>{status.textContent=error.message;});
}
