async function cmsRequest(query,body){
 const response=await fetch('/api/cms'+query,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'The request could not be completed.');
 return result;
}
function startCms(){
 const page=byId('cmsPage'),fields=byId('cmsFields'),status=byId('cmsStatus'),editor=byId('cmsEditor');
 const names={title:'SEO title',description:'Meta description',shareImage:'Social sharing image',address:'Address',phone:'Phone',email:'Email',instagram:'Instagram',facebook:'Facebook',youtube:'YouTube'};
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
  if(dirty){status.textContent='Save your changes as a draft.';const title=current.values.title?.trim().toLowerCase();if(title&&index.some(p=>p.key!==key&&p.title?.trim().toLowerCase()===title))status.textContent+=' Another page uses this SEO title.';}
 }
 function drawList(group,items){
  const sec=document.createElement('section');fields.append(sec);
  const heading=document.createElement('h3');heading.textContent=group==='images'?'Gallery order':'Questions and answers';sec.append(heading);
  function redraw(){dirty=true;draw();controls();}
  items.forEach((row,i)=>{
   const block=document.createElement('div');block.className='cms-list-row';sec.append(block);
   if(group==='images'){field(block,'Image',row.url,v=>row.url=v,'image');field(block,'Alternative text',row.alt,v=>row.alt=v);}
   else{field(block,'Question',row.question,v=>row.question=v);field(block,'Answer',row.answer,v=>row.answer=v,'long');field(block,'Also show on the hair oil product page',row.product,v=>row.product=v,'checkbox');}
   const actions=document.createElement('div');actions.className='cms-actions';block.append(actions);
   for(const [n,label] of [[-1,'Move up'],[1,'Move down']]){
    const b=button(label,()=>{[items[i],items[i+n]]=[items[i+n],items[i]];redraw();});b.disabled=!items[i+n];actions.append(b);
   }
   actions.append(button('Remove',()=>{items.splice(i,1);redraw();}));
  });
  sec.append(button(group==='images'?'Add image':'Add question',()=>{items.push(group==='images'?{url:'',alt:''}:{question:'',answer:'',product:false});redraw();}));
 }
 function fieldLabel(k){
  return names[k]||(current.labels?.[k]||k)+' '+k.replace('text','');
 }
 function reviewText(field,value){
  if(value===null)return 'No entry';
  if(field==='images')return value.url+'\nAlternative text: '+value.alt;
  if(field==='questions')return value.question+'\n'+value.answer+'\nOn the product page: '+(value.product?'Yes':'No');
  return value||'Use the default';
 }
 const review=byId('cmsReview');
 function reviewDraft(){
  if(busy||dirty||!current?.hasDraft)return;
  const comparison=byId('cmsComparison');
  comparison.replaceChildren();
  byId('cmsReviewPage').textContent=page.selectedOptions[0].textContent+' · '+current.url;
  for(const change of current.changes){
   const section=document.createElement('section'),heading=document.createElement('h3');
   heading.textContent=change.position?(change.field==='images'?'Image ':'FAQ ')+change.position:fieldLabel(change.field);
   section.append(heading);
   const columns=document.createElement('dl');
   for(const [label,value] of [['Live now',change.before],['Saved draft',change.after]]){
    const column=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');
    term.textContent=label;detail.textContent=reviewText(change.field,value);
    column.append(term,detail);columns.append(column);
   }
   section.append(columns);comparison.append(section);
  }
  if(current.priceReference){
   const prices=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('ul');
   summary.textContent='Current pack prices · '+current.priceReference.name;
   for(const offer of current.priceReference.offers){
    const item=document.createElement('li');item.textContent='Pack of '+offer.pack+' — ₹'+offer.price;list.append(item);
   }
   prices.append(summary,list);comparison.append(prices);
  }
  const editorial=key.startsWith('/') && current.changes.some(c=>c.field!=='shareImage');
  byId('cmsReviewNote').textContent=editorial?'Check that the title matches the page and that any product claims and prices are accurate.':'';
  byId('cmsConfirmPublish').disabled=!current.changes.length;
  if(!current.changes.length)byId('cmsReviewNote').textContent='This draft already matches the live content.';
  review.showModal();byId('cmsReviewTitle').focus();
 }
 byId('cmsReviewBack').onclick=()=>review.close();
 byId('cmsConfirmPublish').onclick=()=>{review.close();save('publish');};
 function draw(){
  fields.replaceChildren();
  for(const [k,v] of Object.entries(current.values)){
   if(Array.isArray(v)){drawList(k,v);continue;}
   const label=fieldLabel(k);
   field(fields,label,v,value=>current.values[k]=value,k==='shareImage'?'image':k==='description'||k.startsWith('text')?'long':'text');
  }
 }
 async function openPage(selected){
  const request=++sequence;current=null;dirty=false;key=selected;fields.replaceChildren();controls();status.textContent='Loading page…';
  try{
   const data=await cmsRequest('?key='+encodeURIComponent(key));if(request!==sequence)return;
   current=data;draw();status.textContent=data.hasDraft?'Viewing saved draft.':'Viewing published version.';controls();
  }catch(error){if(request===sequence)status.textContent=error.message;}
 }
 async function save(operation){
  if(busy||!current)return;
  if(operation==='restore'&&!confirm('Restore the previous published version and discard the current draft?'))return;
  busy=true;controls();
  try{
   current=await cmsRequest('',{key,version:current.version,operation,...(operation==='draft'?{values:current.values}:{})});
   dirty=false;draw();status.textContent={draft:current.hasDraft?'Draft saved.':'The content matches the live version. There are no changes to publish.',publish:'Changes published.',restore:'Previous version restored.'}[operation];
   if(operation!=='draft'&&current.values.title){const item=index.find(p=>p.key===key);if(item)item.title=current.values.title;}
  }catch(error){status.textContent=error.message;showToast(error.message);}
  finally{busy=false;controls();}
 }
 page.onchange=()=>{if(dirty&&!confirm('Discard unsaved changes and open another page?')){page.value=key;return;}openPage(page.value);};
 byId('cmsPublish').onclick=reviewDraft;
 for(const [id,op] of [['cmsSave','draft'],['cmsRestore','restore']])byId(id).onclick=()=>save(op);
 async function media(more=false){
  if(mediaPending||(!more&&mediaLoaded))return;
  mediaPending=true;
  try{
   const data=await cmsRequest('?list=media'+(more&&nextCursor?'&cursor='+encodeURIComponent(nextCursor):''));
   if(!more){byId('cmsAssets').replaceChildren();assets.replaceChildren();}
   for(const url of data.urls){
    const option=document.createElement('option');option.value=url;assets.append(option);
    const b=button('Copy link',async()=>{try{await navigator.clipboard.writeText(url);byId('mediaStatus').textContent='Image link copied.';}catch{byId('mediaStatus').textContent=url;}});
    const img=document.createElement('img');img.src=url;img.loading='lazy';img.alt=url.split('/').pop();b.prepend(img);byId('cmsAssets').append(b);
   }
   mediaLoaded=true;nextCursor=data.cursor;byId('moreMedia').hidden=!nextCursor;
  }catch(error){byId('mediaStatus').textContent=error.message;}
  finally{mediaPending=false;}
 }
 window.loadCmsMedia=()=>media();byId('moreMedia').onclick=()=>media(true);
 fields.addEventListener('focusin',e=>{if(e.target.hasAttribute('list'))media();});
 const upload=byId('cmsUpload');upload.disabled=!state.imageUploads;
 if(upload.disabled)byId('mediaStatus').textContent='Image uploads are unavailable in this environment.';
 upload.onchange=async()=>{
  const file=upload.files[0];if(!file)return;upload.disabled=true;
  try{
   if(file.size>5*1024*1024)throw Error('Choose a file of 5 MB or less.');
   const r=await fetch('/api/product-images/library',{method:'POST',body:file});
   if(!r.ok)throw Error('Upload failed. Choose a JPG, PNG or WebP image and try again.');
   const {url}=await r.json();byId('mediaStatus').textContent='Image saved. '+url;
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
