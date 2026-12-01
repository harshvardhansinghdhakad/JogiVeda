function showToast(msg){
  var t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  setTimeout(function(){ t.classList.remove("show"); }, 3400);
}
function updateSticky(){
  var show = (currentView === "product" || currentView === "home" || isLandingView(currentView)) && window.innerWidth < 900;
  document.getElementById("stickyCta").classList.toggle("show", show);
  if (currentView === "product") document.querySelector("#stickyCta .btn").textContent = "Add to Cart";
  else document.querySelector("#stickyCta .btn").textContent = "Order Now — COD";
}
function selectedPack(){
  const picker=document.querySelector('#buyBox [data-pack-product]');
  return picker ? 'item-'+picker.dataset.packProduct+':pack-'+picker.querySelector('select').value : '1 Bottle — 100 ml';
}
function openCart(){ document.getElementById("cartDrawer").classList.add("open"); }
function closeCart(){ document.getElementById("cartDrawer").classList.remove("open"); }
function waMsg(){ window.open("https://wa.me/919893658240?text=Namaste%2C%20mujhe%20Jogi%20Veda%20Hair%20Oil%20ke%20baare%20me%20jaanna%20hai.", "_blank", "noopener"); }
function isLandingView(v){ return v.indexOf("landing-") === 0; }
/* Global click delegation for nav + actions */
document.addEventListener("click", function(e){
  if (e.target.closest(".lp-cart-btn")){ openCart(); return; }
  if (e.target.closest(".lp-wa-btn")){ waMsg(); return; }
  if (e.target.closest(".lp-login-btn")){ handleAuthHeaderClick(); return; }
  var nav = e.target.closest("[data-nav]");
  if (nav && nav.tagName !== "A"){ e.preventDefault(); closeCart(); navigate(nav.getAttribute("data-nav")); return; }
  const remove=e.target.closest('[data-remove-pack]');
  if(remove){const i=cart.indexOf(remove.dataset.removePack);if(i>=0)cart.splice(i,1);renderCart();return;}
  const addPack=e.target.closest('[data-add-pack]');
  if(addPack){const picker=addPack.closest('[data-pack-product]');queueAdd('item-'+picker.dataset.packProduct+':pack-'+picker.querySelector('select').value,1);return;}
  var add = e.target.closest("[data-addcart]");
  if (add){ var al = add.getAttribute("data-addcart"); var aTxt = (add.textContent||""); if (aTxt.indexOf("Order Now") >= 0){ buyNowFlow(al, 1); } else { queueAdd(al,1); } return; }
  var buy = e.target.closest("[data-buynow]");
  if (buy){ var bl = buy.getAttribute("data-buynow"); buyNowFlow(bl, 1); return; }
  var atab = e.target.closest("[data-auth-tab]");
  if (atab){ openAuth(atab.getAttribute("data-auth-tab")); return; }
  var cp = e.target.closest("[data-copy]");
  if (cp){ copyUrl(cp.getAttribute("data-copy")); return; }
  var wa = e.target.closest("[data-wa]");
  if (wa){ waMsg(); return; }
});
document.getElementById("burgerBtn")?.addEventListener("click", function(){
  document.getElementById("mobileMenu").classList.toggle("open");
});
document.getElementById("cartBtn")?.addEventListener("click", openCart);
document.getElementById("cartClose")?.addEventListener("click", closeCart);
document.getElementById("cartScrim")?.addEventListener("click", closeCart);
document.getElementById("clearCart")?.addEventListener("click", function(){ cart = []; renderCart(); });
document.getElementById("checkoutBtn")?.addEventListener("click", function(){
  proceedToCheckout();
});
document.getElementById("waFloat")?.addEventListener("click", waMsg);
document.getElementById("waHeaderBtn")?.addEventListener("click", waMsg);
document.getElementById("mainAddCart")?.addEventListener("click", function(){ var p = selectedPack(), q = qty; queueAdd(p,q); });
document.getElementById("buyNowBtn")?.addEventListener("click", function(){ var p = selectedPack(), q = qty; buyNowFlow(p, q); });
document.getElementById("stickyAdd")?.addEventListener("click", function(){
  var sTxt = (document.getElementById("stickyAdd").textContent||"");
  if (currentView === "product"){ var p2 = selectedPack(), q2 = qty; if (sTxt.indexOf("Order Now") >= 0) buyNowFlow(p2, q2); else queueAdd(p2,q2); }
  else buyNowFlow("1 Bottle — 100 ml", 1);
});
document.getElementById("qtyMinus")?.addEventListener("click", function(){ qty = Math.max(1, qty-1); document.getElementById("qtyVal").textContent = qty; });
document.getElementById("qtyPlus")?.addEventListener("click", function(){ qty = Math.min(Math.floor(10/packSize(selectedPack())), qty+1); document.getElementById("qtyVal").textContent = qty; });
document.getElementById("pinCheck")?.addEventListener("click", function(){
  var v = document.getElementById("pincode").value.trim();
  var r = document.getElementById("pinResult");
  r.style.display = "block";
  if (!/^\d{6}$/.test(v)){ r.textContent = "Sahi 6-digit pincode daalo."; return; }
  r.innerHTML = "Pincode " + esc(v) + " — is pincode par delivery 7 din me ho jayegi. Free Delivery — koi shipping charge nahi. COD aur UPI dono available hain.";
});
/* Gallery */
document.getElementById("thumbs")?.addEventListener("click", function(e){
  var b = e.target.closest("button");
  if (!b) return;
  var btns = document.querySelectorAll("#thumbs button");
  for (var i=0;i<btns.length;i++) btns[i].classList.remove("active");
  b.classList.add("active");
  if (b.getAttribute("data-ph")){ showToast("Ye photo abhi placeholder hai — real photo aate hi gallery me lagegi."); return; }
  var main = document.getElementById("galleryMain");
  main.src = b.getAttribute("data-src");
  main.alt = b.getAttribute("data-alt") || main.alt;
});
document.addEventListener('change', function(e){
  if(!e.target.matches('[data-pack-select]'))return;
  const picker=e.target.closest('[data-pack-product]');
  const product=state.products.find(p=>p.id===Number(picker.dataset.packProduct));
  const offer=product.offers.find(o=>o.pack===Number(e.target.value));
  const price=window.jogiPriceLabel(offer,true);
  picker.querySelector('output').innerHTML=price;
  if(currentView==='product'||currentView==='item'){
    const url=new URL(window.location.href);
    if(offer.pack===1)url.searchParams.delete('pack'); else url.searchParams.set('pack',String(offer.pack));
    window.history.replaceState(window.history.state,'',url);
  }
  if(picker.closest('#buyBox')){
    byId('prodPrice1').innerHTML=price;
    byId('stickyPackPrice').innerHTML=price;
    byId('stickyPack').textContent='Pack of '+offer.pack;
    qty=Math.min(qty,Math.floor(10/offer.pack));byId('qtyVal').textContent=qty;
  }
});
/* Landing pages: har page ki headline fixed hai — UTM sirf tracking ke liye hai, headline nahi badalta. */
window.addEventListener("resize", updateSticky);

/* Product card image carousel: har 5 second me right-to-left auto-scroll, loop, swipe, pause on touch/hover */
(function(){
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cards = document.querySelectorAll("[data-pcard-carousel]");
  cards.forEach(function(media){
    var track = media.querySelector(".pcard-track");
    if (!track) return;
    var slides = track.querySelectorAll("img");
    var dots = media.querySelectorAll(".pcard-dots span");
    var idx = 0, paused = false, resumeTimer = null;
    function setDots(i){
      idx = i;
      for (var d = 0; d < dots.length; d++) dots[d].classList.toggle("on", d === i);
    }
    function goTo(i){
      setDots(((i % slides.length) + slides.length) % slides.length);
      track.scrollTo({left: idx * track.clientWidth, behavior: "smooth"});
    }
    track.addEventListener("scroll", function(){
      if (track.clientWidth > 0) setDots(Math.round(track.scrollLeft / track.clientWidth));
    }, {passive: true});
    media.addEventListener("pointerdown", function(){ paused = true; if (resumeTimer) clearTimeout(resumeTimer); });
    media.addEventListener("touchstart", function(){ paused = true; if (resumeTimer) clearTimeout(resumeTimer); }, {passive: true});
    media.addEventListener("mouseenter", function(){ paused = true; });
    media.addEventListener("mouseleave", function(){ paused = false; });
    media.addEventListener("pointerup", function(){ resumeTimer = setTimeout(function(){ paused = false; }, 2500); });
    media.addEventListener("touchend", function(){ resumeTimer = setTimeout(function(){ paused = false; }, 2500); }, {passive: true});
    if (!reduceMotion){
      setInterval(function(){
        if (paused) return;
        var view = media.closest(".view");
        if (view && !view.classList.contains("active")) return;
        goTo(idx + 1);
      }, 5000);
    }
  });
})();

/* WhatsApp logo: har [data-wa] button ke text se pehle user wala PNG logo */
(function(){
  var btns = document.querySelectorAll("[data-wa]");
  for (var i = 0; i < btns.length; i++){
    if (btns[i].querySelector(".wa-inline")) continue;
    var img = document.createElement("img");
    img.className = "wa-inline";
    img.src = "/media/814b9a87947be111.webp";
    img.alt = "";
    btns[i].insertBefore(img, btns[i].firstChild);
  }
})();

function cleanMobile(v){ v = (v||"").replace(/\D/g,""); if (v.length===12 && v.indexOf("91")===0) v = v.slice(2); if (v.length===11 && v.charAt(0)==="0") v = v.slice(1); return v; }
function isValidMobile(v){ return /^[6-9]\d{9}$/.test(cleanMobile(v)); }
function isValidEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v||"").trim()); }
function showErr(id, msg){ var el = document.getElementById(id); if (!el) return; el.textContent = msg; el.classList.add("show"); }
function hideErr(id){ var el = document.getElementById(id); if (el) el.classList.remove("show"); }
function todayStr(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function fmtDate(iso){ if(!iso) return "—"; var p=iso.split("-"); if(p.length!==3) return iso; var months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; return p[2]+" "+months[parseInt(p[1],10)-1]+" "+p[0]; }
function switchAuthTab(tab){
  var s = getSettings();
  var tabs = ["google","email"];
  tabs.forEach(function(t){ var el = document.getElementById("tab-"+t); if (el) el.style.display = (t===tab)?"block":"none"; });
  var btns = document.querySelectorAll("[data-tab-btn]");
  for (var i=0;i<btns.length;i++){
    var b = btns[i], bt = b.getAttribute("data-tab-btn");
    b.classList.toggle("sel", bt===tab);
    if (bt==="google") b.style.display = s.googleLogin ? "" : "none";
    if (bt==="email") b.style.display = s.emailLogin ? "" : "none";
  }
}
function openAuth(tab){
  var s = getSettings();
  var googleReady = !!(s.googleLogin && (typeof state === "undefined" || state.google));
  var want = tab || (googleReady ? "google" : (s.emailLogin ? "email" : "google"));
  if (want==="google" && !googleReady && s.emailLogin) want = "email";
  if (want==="email" && !s.emailLogin && s.googleLogin) want = "google";
  if (want==="mobile") want = googleReady ? "google" : "email";
  document.getElementById("authModal").classList.add("open");
  document.getElementById("authModal").setAttribute("aria-hidden","false");
  switchAuthTab(want);
  var pm = document.getElementById("authPendingMsg");
  if (pendingAfterLogin){ pm.style.display="block"; pm.textContent="Kharidari ke liye pehle login / signup karo — guest checkout nahi hai. Login hote hi Delivery Details wala step apne aap khulega (mobile number + address wahan mandatory hai, bina OTP ke). Login sirf Google ya Email se hoga."; }
  else pm.style.display="none";
}
function closeAuth(){ document.getElementById("authModal").classList.remove("open"); document.getElementById("authModal").setAttribute("aria-hidden","true"); }
function requireLogin(fn, kind){
  if (getUser()){ fn(); return; }
  pendingAfterLogin = fn;
  openAuth("google");
  showToast("Pehle login / signup karo (Google ya Email) — guest checkout nahi hai. Login ke baad Delivery Details khulega, jahan mobile number + address mandatory hai (bina OTP ke).");
}
function handleAuthHeaderClick(){ if (getUser()) navigate("account"); else openAuth("google"); }
/* ---------- CHECKOUT ---------- */
function buyNowFlow(label, n){ pendingIntent={label,n:n||1,checkout:true}; requireLogin(function(){ if(addToCart(label, n || 1))openDeliveryCheckout(); }, "order"); }
function proceedToCheckout(){
  if (!cart.length){ showToast("Cart khaali hai — pehle product cart me daalo."); return; }
  pendingIntent={checkout:true}; requireLogin(function(){ openDeliveryCheckout(); }, "checkout");
}
function openDeliveryCheckout(){
  if(cartUnits()>10){showToast("Ek order mein adhiktam 10 units le sakte hain.");openCart();return;}
  var u = getUser();
  if (!u){ openAuth("google"); return; }
  if (!cart.length){ showToast("Cart khaali hai — pehle product cart me daalo."); return; }
  closeCart();
  document.getElementById("checkoutFormWrap").style.display = "block";
  document.getElementById("checkoutPayWrap").style.display = "none";
  document.getElementById("checkoutDone").style.display = "none";
  document.getElementById("checkoutSummary").innerHTML = cartSummaryHtml();
  var saved = (u.addresses && u.addresses.length) ? u.addresses[u.addresses.length - 1] : null;
  var lastOrderMobile = "";
  if (!u.mobile){ var ords = getOrders(); for (var i=0;i<ords.length;i++){ if (u.email && ords[i].email===u.email){ lastOrderMobile = ords[i].mobile; break; } } }
  document.getElementById("coName").value = u.name || "";
  document.getElementById("coMobile").value = saved?.mob || u.mobile || lastOrderMobile || "";
  document.getElementById("coAddress").value = saved ? (saved.text || "") : "";
  document.getElementById("coPin").value = saved ? (saved.pin || "") : "";
  document.getElementById("coCity").value = saved ? (saved.city || "") : "";
  hideErr("coErr");
  validateDelivery();
  document.getElementById("checkoutModal").classList.add("open");
  document.getElementById("checkoutModal").setAttribute("aria-hidden","false");
}
function closeDeliveryCheckout(){ document.getElementById("checkoutModal").classList.remove("open"); document.getElementById("checkoutModal").setAttribute("aria-hidden","true"); }
function deliveryErrors(){
  var s = getSettings();
  var errs = [];
  var name = document.getElementById("coName").value.trim();
  var mob = document.getElementById("coMobile").value;
  var addr = document.getElementById("coAddress").value.trim();
  var pin = document.getElementById("coPin").value.trim();
  var city = document.getElementById("coCity").value.trim();
  if (!name) errs.push("Full Name likho");
  if (s.mobileMandatory){
    if (!mob || !mob.trim()) errs.push("Mobile Number MANDATORY hai — khaali nahi chalega");
    else if (!isValidMobile(mob)) errs.push("Mobile Number sahi 10-digit Indian number hona chahiye (6/7/8/9 se shuru, +91 ke baad)");
  } else if (mob && mob.trim() && !isValidMobile(mob)) errs.push("Mobile Number sahi 10-digit ka hona chahiye");
  if (!addr) errs.push("Full Address MANDATORY hai — khaali nahi chalega");
  if (!/^\d{6}$/.test(pin)) errs.push("Pincode sahi 6-digit ka hona chahiye");
  if (!city) errs.push("City / Sheher likho");
  return errs;
}
function validateDelivery(){
  var errs = deliveryErrors();
  var btn = document.getElementById("coConfirmBtn");
  var hint = document.getElementById("coHint");
  var ok = errs.length === 0;
  btn.disabled = !ok;
  if (ok){ hint.textContent = "✓ Mobile Number aur Address sahi bhare hain — ab Payment par jao."; hint.style.color = "var(--green-primary)"; }
  else { hint.textContent = "Payment tabhi khulega jab ye sab sahi bhara hoga: " + errs.join(" • "); hint.style.color = "var(--red-soft)"; }
  return ok;
}
function renderPayMethods(){
  var s = getSettings(); var m = {...s.razorpay.methods}; if (!state.online) for (const k of ["upi","card","netbanking","wallet"]) m[k]=false;
  var total = cartTotal();
  var opts = [];
  if (m.upi) opts.push({v:"Razorpay (UPI)", n:"UPI — Razorpay", d:"Google Pay / PhonePe / Paytm UPI — turant payment"});
  if (m.card) opts.push({v:"Razorpay (Card)", n:"Card — Razorpay", d:"Credit / Debit card se payment"});
  if (m.netbanking) opts.push({v:"Razorpay (NetBanking)", n:"NetBanking — Razorpay", d:"Bank account se seedha payment"});
  if (m.wallet) opts.push({v:"Razorpay (Wallet)", n:"Wallet — Razorpay", d:"Paytm / Mobikwik jaise wallets"});
  if (s.cod && m.cod) opts.push({v:"COD", n:"Cash on Delivery (COD)", d:"Paisa delivery ke time — cash ya UPI"});
  var box = document.getElementById("payMethods");
  if (!opts.length){ box.innerHTML = '<p class="small">Abhi koi payment method ON nahi hai — Admin → Payments me method ON karo.</p>'; }
  else {
    var html = "";
    opts.forEach(function(o, i){
      html += '<label class="pay-opt' + (i===0 ? " sel" : "") + '"><input type="radio" name="paymethod" value="' + esc(o.v) + '"' + (i===0 ? " checked" : "") + ' /><span><span class="po-name">' + esc(o.n) + '</span><br /><span class="po-sub">' + esc(o.d) + (total ? (" • ₹" + total) : "") + '</span></span></label>';
    });
    box.innerHTML = html;
    var radios = box.querySelectorAll("input[name='paymethod']");
    radios.forEach(function(r){ r.addEventListener("change", function(){ var ls = box.querySelectorAll(".pay-opt"); ls.forEach(function(l){ l.classList.remove("sel"); }); r.closest(".pay-opt").classList.add("sel"); }); });
  }
  document.getElementById("paySummary").innerHTML = cartSummaryHtml() + (pendingDelivery ? ("<br /><br /><strong>Delivery:</strong> " + esc(pendingDelivery.name) + (pendingDelivery.mob ? (" • +91 " + esc(pendingDelivery.mob)) : "") + "<br />" + esc(pendingDelivery.addr) + ", " + esc(pendingDelivery.city) + " — " + esc(pendingDelivery.pin)) : "");
  var cb = document.getElementById("payConfirmBtn");
  cb.textContent = total ? ("Order Confirm Karo — ₹" + total + " • Free Delivery") : "Order Confirm Karo";
}
function updateAuthUI(){
  var u = getUser();
  var loginBtn = document.getElementById("loginBtnHeader");
  var wrap = document.getElementById("userWrap");
  if (u){
    if (loginBtn) loginBtn.style.display="none";
    if (wrap) wrap.style.display="inline-block";
    if (document.getElementById("userAvatar")) document.getElementById("userAvatar").textContent = (u.name||"J").trim().charAt(0).toUpperCase();
    if (document.getElementById("userNameLabel")) document.getElementById("userNameLabel").textContent = (u.name||"Account").split(" ")[0];
    var ml = document.getElementById("mobileLoginBtn"); if (ml) ml.style.display="none";
    var ma = document.getElementById("mobileAccountBtn"); if (ma) ma.style.display="block";
  } else {
    if (loginBtn) loginBtn.style.display="";
    if (wrap) wrap.style.display="none";
    var ml2 = document.getElementById("mobileLoginBtn"); if (ml2) ml2.style.display="block";
    var ma2 = document.getElementById("mobileAccountBtn"); if (ma2) ma2.style.display="none";
  }
  var lpBtns = document.querySelectorAll(".lp-login-btn");
  for (var i=0;i<lpBtns.length;i++) lpBtns[i].textContent = u ? ((u.name||"Account").split(" ")[0]) : "Login";
}
function userOrders(u){
  if (!u) return [];
  return getOrders().filter(function(o){ return (u.mobile && o.mobile===u.mobile) || (u.email && o.email===u.email); });
}
function renderAccount(){
  var u = getUser();
  var out = document.getElementById("accountLoggedOut");
  var inn = document.getElementById("accountLoggedIn");
  if (!out || !inn) return;
  if (!u){ out.style.display="block"; inn.style.display="none"; return; }
  out.style.display="none"; inn.style.display="block";
  document.getElementById("acctAvatar").textContent = (u.name||"J").trim().charAt(0).toUpperCase();
  document.getElementById("acctName").textContent = u.name || "—";
  document.getElementById("acctMobile").textContent = u.mobile ? ("+91 " + u.mobile) : "Abhi nahi diya gaya — Delivery Details (address) bharte time mandatory roop se manga jayega. Us par koi OTP / verification nahi hoti.";
  document.getElementById("acctEmail").textContent = u.email || "—";
  document.getElementById("acctMethod").textContent = u.method || "Email";
  var am = document.getElementById("addrMobile"); if (am && !am.value) am.value = u.mobile || "";
  var list = document.getElementById("ordersList"); var empty = document.getElementById("ordersEmpty");
  if (list){
    var ords = userOrders(u);
    if (ords.length){
      if (empty) empty.style.display = "none";
      var html = "";
      ords.forEach(function(o){
        const delivered=['Delivered','COD Collected'].includes(o.status);
        const review=delivered ? '<br><a href="https://wa.me/919893658240?text='+encodeURIComponent('नमस्ते, मैं अपने जोगी वेदा ऑर्डर '+o.id+' का अनुभव साझा करना चाहता हूँ।')+'" target="_blank" rel="noopener">WhatsApp पर अपना अनुभव साझा करें</a>' : '';
        html += '<div class="card" style="padding:14px 16px;margin-bottom:10px"><strong>Order ' + esc(o.id) + '</strong> • ' + fmtDate(o.date) + ' <span class="status-pill">' + esc(o.status) + '</span><br /><span class="small">' + esc(o.product) + '<br />Amount: ' + (o.amount ? ("₹" + o.amount) : "—") + ' • Payment: ' + esc(o.payment) + ' • Free Delivery • 7 din me delivery</span>'+review+'</div>'; });
      list.innerHTML = html;
    } else { list.innerHTML = ""; if (empty) empty.style.display = "block"; }
  }
  renderAddresses();
}
function renderAddresses(){
  var u = getUser(); var box = document.getElementById("addressList"); if (!box) return;
  var addrs = (u && u.addresses) ? u.addresses : [];
  if (!addrs.length){ box.innerHTML = '<p class="small">Abhi koi address save nahi hai. Neeche apna delivery address add karo — checkout par time bachega.</p>'; return; }
  var html = "";
  addrs.forEach(function(a, idx){ html += '<div class="card" style="padding:14px 16px;margin-bottom:10px"><strong>Address '+(idx+1)+'</strong><br />'+esc(a.text)+(a.city?('<br />'+esc(a.city)):'')+'<br /><span class="small">PIN: '+esc(a.pin)+' • Mobile: +91 '+esc(a.mob || u.mobile || "—")+'</span><br /><button class="link-btn" type="button" data-deladdr="'+idx+'">Address Hatao</button></div>'; });
  box.innerHTML = html;
}
/* ---------- ADMIN ---------- */
/* ---------- EVENTS ---------- */
(function(){
  document.querySelectorAll("[data-tab-btn]").forEach(function(b){ b.addEventListener("click", function(){ switchAuthTab(b.getAttribute("data-tab-btn")); }); });
  document.getElementById("authClose")?.addEventListener("click", function(){ pendingAfterLogin=null; closeAuth(); });
  document.getElementById("authScrim")?.addEventListener("click", function(){ pendingAfterLogin=null; closeAuth(); });
  document.getElementById("loginBtnHeader")?.addEventListener("click", function(){ openAuth("google"); });
  document.getElementById("mobileLoginBtn")?.addEventListener("click", function(){ document.getElementById("mobileMenu").classList.remove("open"); openAuth("google"); });
  var alb = document.getElementById("accountLoginBtn"); if (alb) alb.addEventListener("click", function(){ openAuth("google"); });
  document.getElementById("userBtn")?.addEventListener("click", function(e){ e.stopPropagation(); document.getElementById("userMenu").classList.toggle("open"); });
  document.addEventListener("click", function(e){ if (!e.target.closest("#userWrap")){ var m=document.getElementById("userMenu"); if(m) m.classList.remove("open"); } });
  document.getElementById("menuAccount")?.addEventListener("click", function(){ document.getElementById("userMenu").classList.remove("open"); navigate("account"); });
  document.getElementById("menuOrders")?.addEventListener("click", function(){ document.getElementById("userMenu").classList.remove("open"); navigate("account"); setTimeout(function(){ var o=document.getElementById("ordersList"); if(o) o.scrollIntoView({behavior:"smooth",block:"center"}); },100); });
  document.getElementById("menuLogout")?.addEventListener("click", doLogout);
  document.getElementById("acctLogoutBtn")?.addEventListener("click", doLogout);
  document.getElementById("showSignupBtn")?.addEventListener("click", function(){ document.getElementById("emailLoginBox").style.display="none"; document.getElementById("emailSignupBox").style.display="block"; });
  document.getElementById("showLoginBtn")?.addEventListener("click", function(){ document.getElementById("emailSignupBox").style.display="none"; document.getElementById("emailLoginBox").style.display="block"; });
  /* Checkout — Delivery Details → Payment → Confirm */
  ["coName","coMobile","coAddress","coPin","coCity"].forEach(function(id){
    var el = document.getElementById(id);
    if (el){ el.addEventListener("input", function(){ hideErr("coErr"); validateDelivery(); }); el.addEventListener("change", validateDelivery); }
  });
  document.getElementById("checkoutClose")?.addEventListener("click", closeDeliveryCheckout);
  document.getElementById("checkoutScrim")?.addEventListener("click", closeDeliveryCheckout);
  document.getElementById("deliveryForm")?.addEventListener("submit", function(e){
    e.preventDefault(); hideErr("coErr");
    var errs = deliveryErrors();
    if (errs.length){ showErr("coErr", "Payment par nahi ja sakte — ye sudharo: " + errs.join(" • ")); validateDelivery(); return; }
    var u = getUser(); if (!u){ closeDeliveryCheckout(); openAuth("google"); return; }
    pendingDelivery = { name: document.getElementById("coName").value.trim(), mob: cleanMobile(document.getElementById("coMobile").value), addr: document.getElementById("coAddress").value.trim(), pin: document.getElementById("coPin").value.trim(), city: document.getElementById("coCity").value.trim() };
    renderPayMethods();
    document.getElementById("checkoutFormWrap").style.display = "none";
    document.getElementById("checkoutPayWrap").style.display = "block";
  });
  document.getElementById("payBackBtn")?.addEventListener("click", function(){ document.getElementById("checkoutPayWrap").style.display = "none"; document.getElementById("checkoutFormWrap").style.display = "block"; });
  document.getElementById("payConfirmBtn")?.addEventListener("click", confirmOrder);
  document.getElementById("checkoutDoneBtn")?.addEventListener("click", function(){ closeDeliveryCheckout(); navigate("shop"); });
})();
document.querySelectorAll('.herb-gallery').forEach(gallery => {
  const viewport = gallery.querySelector('.herb-viewport');
  const track = gallery.querySelector('.herb-slides');
  const slides = [...track.children];
  const controls = gallery.querySelector('.herb-controls');
  const status = controls.querySelector('[aria-live]');
  let index = 0;
  let start = null;
  let suppressClickUntil = 0;

  function show(step) {
    const moveFocus = slides[index].contains(document.activeElement);
    index = (index + step + slides.length) % slides.length;
    track.style.transform = 'translateX(-' + (index * 100) + '%)';
    slides.forEach((slide, i) => { slide.inert = i !== index; });
    status.textContent = (index + 1) + ' / ' + slides.length;
    if (moveFocus) slides[index].focus({preventScroll:true});
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-herb-step]');
    if (button) show(Number(button.dataset.herbStep));
  });
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewport.addEventListener('dragstart', event => event.preventDefault());
  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) { start = null; return; }
    start = {id:event.pointerId,x:event.clientX,y:event.clientY};
    const link = event.target.closest('a');
    if (link) link.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointercancel', () => { start = null; });
  viewport.addEventListener('pointerup', event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 32 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressClickUntil = performance.now() + 400;
    show(dx < 0 ? 1 : -1);
  });
  viewport.addEventListener('click', event => {
    if (event.detail && performance.now() < suppressClickUntil) event.preventDefault();
  }, true);
  gallery.dataset.ready = '';
  controls.hidden = false;
  slides[1].inert = true;
});
