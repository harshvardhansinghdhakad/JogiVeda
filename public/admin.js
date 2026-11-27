var adminFormsFilled=false;
const ORDER_STATUSES=['New','Confirm','Packed','Shipped','Delivered','COD Collected'];
function refreshAdmin(){
 renderAdmin();
 const table=byId('admProductsTable');
 const rows=Array.from(table.rows);if(rows.length)rows[0].insertAdjacentHTML('beforeend','<th>Image URL / Ingredients</th>');
 rows.slice(1).forEach((row,i)=>{const p=state.products[i];row.insertAdjacentHTML('beforeend','<td><input type="text" aria-label="Image URL" placeholder="https://…" data-prod="'+i+'" data-field="img" value="'+esc(p.img||'')+'"><textarea aria-label="Ingredients" data-prod="'+i+'" data-field="ingredients">'+esc(p.ingredients||'')+'</textarea></td>');});
 if(state.imageUploads) rows.slice(1).forEach((row, index) => {
  const label = document.createElement('label');
  label.textContent = 'Photo upload (JPG, PNG, WebP · 5 MB)';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/jpeg,image/png,image/webp';
  input.dataset.uploadIndex = index;
  label.append(input);
  row.lastElementChild.append(label);
 });
 if(!state.settings.content.headline)byId('cntHeadline').value=byId('dashHeadline').textContent;
 if(!state.settings.content.announce)byId('cntAnnounce').value=byId('announceBar').textContent;
}
function syncAdminKpis(){
 const orders=getOrders(),products=getProducts(),t=todayStr();
 const todayCount=orders.filter(o=>o.date===t&&o.status!=='Payment pending').length;
 const sales=orders.filter(o=>o.status!=='Payment pending').reduce((sum,o)=>sum+(parseInt(o.amount,10)||0),0);
 const pending=orders.filter(o=>o.status==='New'||o.status==='Confirm').length;
 const stock=products.length?(parseInt(products[0].stock,10)||0):0;
 if(byId('kpiTodayOrders'))byId('kpiTodayOrders').textContent=todayCount;
 if(byId('kpiTotalSales'))byId('kpiTotalSales').textContent='₹'+sales;
 if(byId('kpiPending'))byId('kpiPending').textContent=pending;
 if(byId('kpiLowStock'))byId('kpiLowStock').innerHTML=stock+(stock<20?' <span class="demo-tag">LOW STOCK</span>':'');
}
async function adminUpdate(action,body,keepProducts=false){
 const result=await api(action,body);Object.assign(state,result);
 if(keepProducts)syncAdminKpis();else refreshAdmin();
 showToast('Save ho gaya.');
}
function startAdmin(){
 refreshAdmin();let mode=state.settings.razorpay.mode;
 for(const button of document.querySelectorAll('[data-adm-tab]'))button.addEventListener('click',()=>switchAdminTab(button.dataset.admTab));
 document.addEventListener('click',e=>{const row=e.target.closest('tr.adm-row');if(!row||e.target.closest('select'))return;const detail=row.nextElementSibling;detail.style.display=detail.style.display==='table-row'?'none':'table-row';});
 document.addEventListener('change',async e=>{
  const el=e.target;
  try{
   if(el.matches('[data-upload-index]') && el.files[0]){
    const file = el.files[0], product = state.products[Number(el.dataset.uploadIndex)];
    if(file.size > 5*1024*1024) throw Error('Photo 5 MB se chhoti honi chahiye.');
    el.disabled = true;
    const response = await fetch('/api/product-images/'+product.id, { method:'POST',body:file });
    if(!response.ok) throw Error('Photo upload nahi hua. JPG, PNG ya WebP photo dobara chunein.');
    product.img = (await response.json()).url;
    refreshAdmin();
    showToast('Photo save ho gaya.');
    return;
   }
   if(el.matches('.adm-status'))await adminUpdate('status',{id:Number(el.dataset.oid.slice(2)),status:el.value});
   if(el.matches('[data-prod]')){
    const idx=Number(el.dataset.prod);
    await adminUpdate('product',{id:state.products[idx].id,field:el.dataset.field,value:el.value},true);
    if(el.dataset.field==='img'){const row=el.closest('tr');const img=state.products[idx]?.img;if(row?.cells[0])row.cells[0].innerHTML=img?'<img class="adm-thumb" src="'+esc(img)+'" alt="" />':'<span class="adm-thumb-ph">Photo [FILL]</span>';}
   }
   const flags={setGoogleLogin:'googleLogin',setEmailLogin:'emailLogin',setMobileMandatory:'mobileMandatory',setCod:'cod',setFreeDelivery:'freeDelivery'};
   if(flags[el.id])await adminUpdate('settings',{key:flags[el.id],value:el.checked});
  }catch(err){adminFormsFilled=false;refreshAdmin();showToast(err.message);}
 });
 bind('adminLogoutBtn','click',async()=>{await api('owner-logout');location.reload();});
 bind('admAddProduct','click',()=>adminUpdate('add-product',{}));
 bind('cntSaveBtn','click',async()=>{await adminUpdate('settings',{key:'content',value:{headline:value('cntHeadline'),announce:value('cntAnnounce')}});byId('dashHeadline').textContent=value('cntHeadline');byId('announceBar').textContent=value('cntAnnounce');});
 for(const [id,val] of [['rzModeTest','test'],['rzModeLive','live']])byId(id).addEventListener('click',()=>{mode=val;byId('rzModeTest').classList.toggle('sel',val==='test');byId('rzModeLive').classList.toggle('sel',val==='live');});
 bind('rzSaveBtn','click',()=>adminUpdate('settings',{key:'razorpay',value:{mode,keyId:value('rzKeyId'),methods:Object.fromEntries(['Upi','Card','Netbanking','Wallet','Cod'].map(name=>[name.toLowerCase(),byId('rzm'+name).checked]))}}));
 const webhook=document.querySelector('.webhook-box');if(webhook)webhook.textContent=location.origin+'/webhooks/razorpay';
 for(const [id,path] of Object.entries({Robots:'/robots.txt',Sitemap:'/sitemap.xml',Llms:'/llms.txt',LlmsFull:'/llms-full.txt'}))fetch(path).then(r=>r.text()).then(t=>{byId('admAi'+id).textContent=t;}).catch(()=>{byId('admAi'+id).textContent='File refresh karein.';});
}

