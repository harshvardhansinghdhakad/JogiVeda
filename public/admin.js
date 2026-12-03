var adminFormsFilled=false;
const ORDER_STATUSES=['New','Confirm','Packed','Shipped','Delivered','COD Collected'];
function showDiscountProduct(){
 const product=state.products.find(p=>p.id===Number(byId('discountProduct').value));
 if(!product)return;
 byId('defaultDiscount').value=product.defaultBps/100;
 byId('discountRows').innerHTML=product.offers.map(o=>'<tr><td>'+o.pack+'</td><td>₹'+o.original+'</td><td><input aria-label="Pack '+o.pack+' discount percent" data-discount-pack="'+o.pack+'" type="number" min="0" max="99.99" step="0.01" placeholder="Product discount" value="'+(o.override===null?'':o.override/100)+'"></td><td data-discount-preview></td></tr>').join('');
 previewDiscounts();
}
function previewDiscounts(){
 const product=state.products.find(p=>p.id===Number(byId('discountProduct').value));
 for(const input of document.querySelectorAll('[data-discount-pack]')){
  const rate=input.value===''?byId('defaultDiscount'):input;
  const base=product.price*Number(input.dataset.discountPack);
  const bps=Math.round(rate.valueAsNumber*100);
  const price=base?Math.max(1,Math.floor((base*(10000-bps)+5000)/10000)):0;
  input.closest('tr').querySelector('[data-discount-preview]').textContent=rate.validity.valid?'₹'+price:'—';
 }
}
function showGuideProduct(){
 const form=byId('guideForm');
 const guide=state.products.find(p=>p.id===Number(byId('guideProduct').value))?.guide || {};
 for(const field of form.querySelectorAll('textarea[name]'))field.value=guide[field.name] || '';
 form.elements.category.value=guide.category || (Number(byId('guideProduct').value)===1?'ayurvedic-hair-care':'');
 byId('legacyReview').hidden=!guide.reviewText;
 form.elements.consent.checked=Boolean(guide.reviewText);
}
function showReviews(id,reviews){
 if(byId('reviewProduct').value!==id)return;
 byId('publishedReviews').innerHTML=reviews.map(r=>'<blockquote><p>'+esc(r.text)+'</p><cite>'+esc(r.name)+'</cite> <button type="button" class="btn btn-ghost btn-sm" data-remove-review="'+esc(r.id)+'">Unpublish</button></blockquote>').join('');
}
async function loadReviews(){
 const id=byId('reviewProduct').value;
 byId('publishedReviews').textContent='';
 try {showReviews(id,(await api('list-reviews',{id})).reviews);}
 catch(err){showToast(err.message);}
}
function refreshAdmin(){
 renderAdmin();
 const selector=byId('discountProduct'),selected=selector.value;
 selector.innerHTML=state.products.map(p=>'<option value="'+p.id+'">'+esc(p.name||'Product #'+p.id)+'</option>').join('');
 if(state.products.some(p=>String(p.id)===selected))selector.value=selected;
 showDiscountProduct();
 const guideSelector=byId('guideProduct'),previous=guideSelector.value;
 const reviewSelector=byId('reviewProduct'),reviewSelection=reviewSelector.value;
 reviewSelector.innerHTML=selector.innerHTML;
 if(state.products.some(p=>String(p.id)===reviewSelection))reviewSelector.value=reviewSelection;
 loadReviews();
 guideSelector.innerHTML=selector.innerHTML;
 if(state.products.some(p=>String(p.id)===previous))guideSelector.value=previous;
 showGuideProduct();
 filterStock();
 const table=byId('admProductsTable');
 const rows=Array.from(table.rows);if(rows.length)rows[0].insertAdjacentHTML('beforeend','<th>Image URL / Ingredients</th>');
 rows.slice(1).forEach((row,i)=>{const p=state.products[i];row.insertAdjacentHTML('beforeend','<td><input type="text" aria-label="Image URL" placeholder="https://…" data-prod="'+i+'" data-field="img" value="'+esc(p.img||'')+'"><textarea aria-label="Ingredients" data-prod="'+i+'" data-field="ingredients">'+esc(p.ingredients||'')+'</textarea></td>');});
 rows.slice(1).forEach((row, index) => {
  const product = state.products[index];
  const form = document.createElement('form');
  form.dataset.galleryId = product.id;
  form.dataset.version = product.galleryVersion;
  form.innerHTML = '<label>Additional listing photos <textarea name="photos" rows="3" placeholder="One image link per line"></textarea></label>'+
    '<small>The cover appears first. Add media library links in display order.</small>'+
    (state.imageUploads ? '<label>Upload gallery photos <input type="file" name="files" accept="image/jpeg,image/png,image/webp" multiple></label>' : '')+
    '<button type="submit" class="btn btn-ghost btn-sm">Save listing photos</button><p role="status"></p>';
  form.elements.photos.value = product.gallery.join('\n');
  row.lastElementChild.append(form);
 });
 if(state.imageUploads) rows.slice(1).forEach((row, index) => {
  const label = document.createElement('label');
  label.textContent = 'Cover photo upload (JPG, PNG, WebP · 5 MB)';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/jpeg,image/png,image/webp';
  input.dataset.uploadIndex = index;
  label.append(input);
  row.lastElementChild.append(label);
 });
}
function orderMatches(order,filter){
 switch(filter){
  case 'today':return order.date===todayStr()&&order.status!=='Payment pending';
  case 'pending':return ['New','Confirm','Packed'].includes(order.status);
  case 'paid':return order.status==='COD Collected'||(order.payment!=='COD'&&order.status!=='Payment pending');
  case 'cod':return order.payment==='COD'&&order.status!=='COD Collected'&&order.status!=='Payment pending';
  default:return true;
 }
}
function filteredOrders(){
 const query=byId('orderQuery').value.trim().toLowerCase();
 return getOrders().filter(o=>orderMatches(o,byId('orderFilter').value)&&[o.id,o.name,o.mobile,o.email,o.status].join(' ').toLowerCase().includes(query));
}
function filterCustomers(){
 const q=byId('customerQuery').value.trim().toLowerCase();
 for(const row of Array.from(byId('admCustomersTable').rows).slice(1))row.hidden=!row.textContent.toLowerCase().includes(q);
}
function filterStock(){
 const only=byId('lowOnly').checked;
 Array.from(byId('admProductsTable').rows).slice(1).forEach((row,i)=>{const p=state.products[i];row.hidden=only&&!(p.status==='Live'&&p.stock<20);});
}
function syncAdminKpis(){
 const orders=getOrders();
 for(const [key,id] of [['today','kpiTodayOrders'],['pending','kpiPending'],['paid','kpiTotalSales'],['cod','kpiCod']]){
  const matches=orders.filter(o=>orderMatches(o,key));
  byId(id).textContent=['paid','cod'].includes(key)?'₹'+matches.reduce((sum,o)=>sum+Number(o.amount),0).toLocaleString('en-IN'):matches.length;
 }
 byId('kpiLowStock').textContent=getProducts().filter(p=>p.status==='Live'&&p.stock<20).length;
 filterStock();
}
function setAdminMenu(open){
 byId('adminApp').classList.toggle('sidebar-hidden',!open);
 byId('cmsMenu').setAttribute('aria-expanded',String(open));
}
async function adminUpdate(action,body,keepProducts=false){
 const result=await api(action,body);Object.assign(state,result);
 if(keepProducts)syncAdminKpis();else refreshAdmin();
 showToast('Changes saved.');
}
function startAdmin(){
 refreshAdmin();
 setAdminMenu(!matchMedia('(max-width: 760px)').matches);
 byId('cmsMenu').onclick=()=>setAdminMenu(byId('cmsMenu').getAttribute('aria-expanded')!=='true');
 const renderOrders=()=>{byId('admOrdersTable').innerHTML=ordersTableHtml(filteredOrders(),true);};
 byId('orderQuery').oninput=renderOrders;
 byId('orderFilter').onchange=renderOrders;
 byId('customerQuery').oninput=filterCustomers;
 byId('lowOnly').onchange=filterStock;
 document.addEventListener('click',async e=>{
  const filter=e.target.closest('[data-filter]')?.dataset.filter;
  if(filter==='stock'){switchAdminTab('products');byId('lowOnly').checked=true;filterStock();}
  else if(filter){switchAdminTab('orders');byId('orderQuery').value='';byId('orderFilter').value=filter;renderOrders();}
  const copy=e.target.closest('[data-copy]');if(copy)copyUrl(copy.dataset.copy);
  const track=e.target.closest('[data-track]');
  if(track){
   const url=track.parentElement.querySelector('input').value.trim();
   try{await cmsRequest('',{operation:'tracking',id:track.dataset.track,url});getOrders().find(o=>o.id===track.dataset.track).tracking=url;showToast('Tracking link saved.');}
   catch(error){showToast(error.message);}
  }
 });
 byId('guideProduct').addEventListener('change',showGuideProduct);
 const reviewForm=byId('reviewsForm'),reviewSelector=byId('reviewProduct');
 let reviewToken=crypto.randomUUID();
 reviewSelector.addEventListener('change',()=>{
   reviewForm.elements.namedItem('name').value='';
   reviewForm.elements.text.value='';
   reviewForm.elements.consent.checked=false;
   loadReviews();
 });
 reviewForm.addEventListener('input',event=>{
   reviewToken=crypto.randomUUID();
   if(event.target.name!=='consent')reviewForm.elements.consent.checked=false;
 });
 bind('reviewsForm','submit',async()=>{
   const id=reviewSelector.value;
   const token=reviewToken;
   const result=await api('publish-review',{id,token,name:reviewForm.elements.namedItem('name').value,text:reviewForm.elements.text.value,consent:reviewForm.elements.consent.checked});
   if(id===reviewSelector.value && token===reviewToken){
     reviewForm.elements.namedItem('name').value='';
     reviewForm.elements.text.value='';
     reviewForm.elements.consent.checked=false;
     reviewToken=crypto.randomUUID();
   }
   showReviews(id,result.reviews);
   showToast('Testimonial published.');
 });
 byId('publishedReviews').addEventListener('click',async event=>{
   const button=event.target.closest('[data-remove-review]');
   if(!button || !confirm('Remove this testimonial from the product page?'))return;
   const id=reviewSelector.value;
   try { showReviews(id,(await api('unpublish-review',{id,token:button.dataset.removeReview})).reviews); }
   catch(err){showToast(err.message);}
 });
 const guideForm=byId('guideForm');
 guideForm.addEventListener('input',event=>{
   if(['reviewName','reviewText'].includes(event.target.name))guideForm.elements.consent.checked=false;
 });
 bind('guideForm','submit',async()=>{
   const guide=Object.fromEntries(Array.from(guideForm.querySelectorAll('textarea[name]'),el=>[el.name,el.value]));
   guide.category=guideForm.elements.category.value;
   await adminUpdate('product-guide',{id:Number(byId('guideProduct').value),guide,consent:guideForm.elements.consent.checked});
 });
 byId('discountProduct').addEventListener('change',showDiscountProduct);
 byId('packDiscountForm').addEventListener('input',previewDiscounts);
 bind('packDiscountForm','submit',async()=>{
  const overrides=Array.from(document.querySelectorAll('[data-discount-pack]'),input=>input.value===''?null:Math.round(input.valueAsNumber*100));
  await adminUpdate('discounts',{id:Number(byId('discountProduct').value),defaultBps:Math.round(byId('defaultDiscount').valueAsNumber*100),overrides});
 });
 let mode=state.settings.razorpay.mode;
 for(const button of document.querySelectorAll('[data-adm-tab]'))button.addEventListener('click',()=>switchAdminTab(button.dataset.admTab));
 document.addEventListener('click',e=>{const row=e.target.closest('tr.adm-row');if(!row||e.target.closest('select'))return;const detail=row.nextElementSibling;detail.style.display=detail.style.display==='table-row'?'none':'table-row';});
 byId('admProductsTable').addEventListener('submit',async event=>{
  const form=event.target.closest('[data-gallery-id]');
  if(!form)return;
  event.preventDefault();
  const save=form.querySelector('button'), status=form.querySelector('[role="status"]');
  if(save.disabled)return;
  save.disabled=true;
  const picker=form.elements.files, field=form.elements.photos;
  field.readOnly=true;
  if(picker)picker.disabled=true;
  try {
   const urls=field.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
   for(const file of Array.from(picker?.files || [])){
    status.textContent='Uploading '+file.name+'…';
    const response=await fetch('/api/product-images/library',{method:'POST',body:file});
    if(!response.ok)throw Error('Could not upload '+file.name+'. Choose a JPG, PNG or WebP up to 5 MB.');
    const {url}=await response.json();
    if(!urls.includes(url))urls.push(url);
   }
   field.value=urls.join('\n');
   if(picker)picker.value='';
   const result=await api('listing-gallery',{id:Number(form.dataset.galleryId),version:Number(form.dataset.version),photos:urls});
   const updated=result.products.find(product=>product.id===Number(form.dataset.galleryId));
   state.products=result.products;
   form.dataset.version=updated.galleryVersion;
   field.value=updated.gallery.join('\n');
   status.textContent='Listing photos saved.';
  }catch(error){status.textContent=error.message;}
  finally{save.disabled=false;field.readOnly=false;if(picker)picker.disabled=false;}
 });
 document.addEventListener('change',async e=>{
  const el=e.target;
  try{
   if(el.matches('[data-upload-index]') && el.files[0]){
    const file = el.files[0], product = state.products[Number(el.dataset.uploadIndex)];
    if(file.size > 5*1024*1024) throw Error('Choose a photo of 5 MB or less.');
    el.disabled = true;
    const response = await fetch('/api/product-images/'+product.id, { method:'POST',body:file });
    if(!response.ok) throw Error('Upload failed. Choose a JPG, PNG or WebP photo and try again.');
    product.img = (await response.json()).url;
    refreshAdmin();
    showToast('Photo saved.');
    return;
   }
   if(el.matches('.adm-status'))await adminUpdate('status',{id:el.dataset.oid.startsWith('JVF')?el.dataset.oid:Number(el.dataset.oid.slice(2)),status:el.value});
   if(el.matches('[data-prod]')){
    const idx=Number(el.dataset.prod);
    await adminUpdate('product',{id:state.products[idx].id,field:el.dataset.field,value:el.value},true);
    if(el.dataset.field==='price'||el.dataset.field==='name')refreshAdmin();
    if(el.dataset.field==='img'){const row=el.closest('tr');const img=state.products[idx]?.img;if(row?.cells[0])row.cells[0].innerHTML=img?'<img class="adm-thumb" src="'+esc(img)+'" alt="" />':'<span class="adm-thumb-ph">No photo</span>';}
   }
   const flags={setGoogleLogin:'googleLogin',setEmailLogin:'emailLogin',setMobileMandatory:'mobileMandatory',setCod:'cod',setFreeDelivery:'freeDelivery'};
   if(flags[el.id])await adminUpdate('settings',{key:flags[el.id],value:el.checked});
  }catch(err){adminFormsFilled=false;refreshAdmin();showToast(err.message);}
 });
 bind('adminLogoutBtn','click',async()=>{await api('owner-logout');location.reload();});
 bind('admAddProduct','click',()=>adminUpdate('add-product',{}));
 bind('cntSaveBtn','click',async()=>{await adminUpdate('settings',{key:'content',value:{headline:state.settings.content.headline||'',announce:value('cntAnnounce')}});});
 for(const [id,val] of [['rzModeTest','test'],['rzModeLive','live']])byId(id).addEventListener('click',()=>{mode=val;byId('rzModeTest').classList.toggle('sel',val==='test');byId('rzModeLive').classList.toggle('sel',val==='live');});
 bind('rzSaveBtn','click',()=>adminUpdate('settings',{key:'razorpay',value:{mode,keyId:value('rzKeyId'),methods:Object.fromEntries(['Upi','Card','Netbanking','Wallet','Cod'].map(name=>[name.toLowerCase(),byId('rzm'+name).checked]))}}));
 const webhook=document.querySelector('.webhook-box');if(webhook)webhook.textContent=location.origin+'/webhooks/razorpay';
 for(const [id,path] of Object.entries({Robots:'/robots.txt',Sitemap:'/sitemap.xml',Llms:'/llms.txt',LlmsFull:'/llms-full.txt'}))fetch(path).then(r=>r.text()).then(t=>{byId('admAi'+id).textContent=t;}).catch(()=>{byId('admAi'+id).textContent='Reload to try again.';});
}

