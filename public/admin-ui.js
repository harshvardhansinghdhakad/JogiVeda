function switchAdminTab(tab){
  var tabs = ["dashboard","orders","products","customers","payments","content","settings"];
  tabs.forEach(function(t){ var p = document.getElementById("adm-pane-"+t); if (p) p.classList.toggle("active", t===tab); });
  var btns = document.querySelectorAll("[data-adm-tab]");
  for (var i=0;i<btns.length;i++) btns[i].classList.toggle("sel", btns[i].getAttribute("data-adm-tab")===tab);
}
function ordersTableHtml(list, withStatus){
  if (!list.length) return '<tr><td style="padding:18px">Abhi koi order nahi hai.</td></tr>';
  var html = "<tr><th>Order ID</th><th>Date</th><th>Customer</th><th>Product / Pack</th><th>Amount</th><th>Payment</th><th>Status</th></tr>";
  list.forEach(function(o){
    html += '<tr class="adm-row" data-oid="' + esc(o.id) + '"><td><strong>' + esc(o.id) + '</strong>' + (o.demo ? ' <span class="demo-tag">DEMO</span>' : '') + '</td><td style="white-space:nowrap">' + fmtDate(o.date) + '</td><td>' + esc(o.name) + '<br /><span class="small">+91 ' + esc(o.mobile || "—") + '</span></td><td>' + esc(o.product) + '</td><td>' + (o.amount ? ("₹" + o.amount) : "—") + '</td><td>' + esc(o.payment) + '</td><td>' + (withStatus && o.status!=="Payment pending" ? ('<select class="adm-status" data-oid="' + esc(o.id) + '">' + (o.payment==="COD"?ORDER_STATUSES:ORDER_STATUSES.filter(function(st){return st!=="COD Collected";})).map(function(st){ return '<option' + (st===o.status ? " selected" : "") + '>' + st + '</option>'; }).join("") + '</select>') : ('<span class="status-pill">' + esc(o.status) + '</span>')) + '</td></tr>';
    html += '<tr class="adm-detail" style="display:none"><td colspan="7"><strong>Delivery Address:</strong> ' + esc(o.address || "—") + (o.city ? (", " + esc(o.city)) : "") + (o.pin ? (" — " + esc(o.pin)) : "") + '<br /><strong>Mobile:</strong> +91 ' + esc(o.mobile || "—") + (o.email ? (' &nbsp;•&nbsp; <strong>Email:</strong> ' + esc(o.email)) : "") + '<br /><span class="small">Row par dobara click karne se ye band ho jayega.</span></td></tr>';
  });
  return html;
}
function renderAdmin(){
  var orders = getOrders();
  var products = getProducts();
  var t = todayStr();
  var todayCount = orders.filter(function(o){ return o.date===t && o.status!=="Payment pending"; }).length;
  var sales = orders.filter(function(o){return o.status!=="Payment pending";}).reduce(function(sum,o){ return sum + (parseInt(o.amount,10)||0); }, 0);
  var pending = orders.filter(function(o){ return o.status==="New" || o.status==="Confirm"; }).length;
  var stock = products.length ? (parseInt(products[0].stock,10)||0) : 0;
  var k;
  k = document.getElementById("kpiTodayOrders"); if (k) k.textContent = todayCount;
  k = document.getElementById("kpiTotalSales"); if (k) k.textContent = "₹" + sales;
  k = document.getElementById("kpiPending"); if (k) k.textContent = pending;
  k = document.getElementById("kpiLowStock"); if (k) k.innerHTML = stock + (stock < 20 ? ' <span class="demo-tag">LOW STOCK</span>' : "");
  var rt = document.getElementById("admRecentTable"); if (rt) rt.innerHTML = ordersTableHtml(orders.slice(0,5), false);
  var ot = document.getElementById("admOrdersTable"); if (ot) ot.innerHTML = ordersTableHtml(orders, true);
  var pt = document.getElementById("admProductsTable");
  if (pt){
    var ph = "<tr><th>Photo</th><th>Product Naam</th><th>Pack</th><th>Price (₹)</th><th>Stock (bottles)</th><th>Status</th></tr>";
    products.forEach(function(p, idx){
      ph += '<tr><td>' + (p.img ? ('<img class="adm-thumb" src="' + esc(p.img) + '" alt="" />') : '<span class="adm-thumb-ph">Photo [FILL]</span>') + '</td>' +
        '<td><input type="text" data-prod="' + idx + '" data-field="name" value="' + esc(p.name || "") + '" placeholder="Product ka naam" /></td>' +
        '<td><input type="text" data-prod="' + idx + '" data-field="pack" value="' + esc(p.pack || "") + '" placeholder="Pack" style="min-width:110px" /></td>' +
        '<td><input type="number" data-prod="' + idx + '" data-field="price" value="' + (p.price == null || p.price === "" ? "" : p.price) + '" placeholder="—" min="0" /></td>' +
        '<td><input type="number" data-prod="' + idx + '" data-field="stock" value="' + p.stock + '" min="0" /></td>' +
        '<td><select data-prod="' + idx + '" data-field="status"><option' + (p.status==="Live" ? " selected" : "") + '>Live</option><option' + (p.status==="Coming Soon" ? " selected" : "") + '>Coming Soon</option></select></td></tr>';
    });
    pt.innerHTML = ph;
  }
  var ct = document.getElementById("admCustomersTable");
  if (ct){
    var map = Object.create(null); var seq = [];
    orders.forEach(function(o){ var key = o.mobile || o.email || o.name; if (!map[key]){ map[key] = {name:o.name, email:o.email||"", mobile:o.mobile||"", orders:0, demo:!!o.demo}; seq.push(key); } map[key].orders++; if (o.demo) map[key].demo = true; });
    getUsers().forEach(function(u){ var key = u.mobile || u.email || u.name; if (key && !map[key]){ map[key] = {name:u.name||"", email:u.email||"", mobile:u.mobile||"", orders:0, demo:false}; seq.push(key); } });
    var ch = "<tr><th>Customer</th><th>Email</th><th>Mobile</th><th>Total Orders</th><th>Type</th></tr>";
    if (!seq.length) ch += '<tr><td colspan="5" style="padding:18px">Abhi koi customer nahi hai — pehla signup/order aate hi yahan dikhega.</td></tr>';
    seq.forEach(function(key){ var c = map[key]; ch += '<tr><td><strong>' + esc(c.name || "—") + '</strong></td><td>' + esc(c.email || "—") + '</td><td>' + (c.mobile ? ("+91 " + esc(c.mobile)) : "— (address par milega)") + '</td><td>' + c.orders + '</td><td>' + (c.demo ? '<span class="demo-tag">DEMO</span>' : '<span class="status-pill">Website Signup</span>') + '</td></tr>'; });
    ct.innerHTML = ch;
  }
  if (!adminFormsFilled){
    adminFormsFilled = true;
    var s = getSettings();
    var setMode = function(mode){ var a=document.getElementById("rzModeTest"), b=document.getElementById("rzModeLive"); if(a) a.classList.toggle("sel", mode==="test"); if(b) b.classList.toggle("sel", mode==="live"); };
    setMode(s.razorpay.mode || "test");
    var ki = document.getElementById("rzKeyId"); if (ki) ki.value = s.razorpay.keyId || "";
    var mm = s.razorpay.methods || {};
    var setChk = function(id, v){ var el = document.getElementById(id); if (el) el.checked = !!v; };
    setChk("rzmUpi", mm.upi); setChk("rzmCard", mm.card); setChk("rzmNetbanking", mm.netbanking); setChk("rzmWallet", mm.wallet); setChk("rzmCod", mm.cod);
    setChk("setGoogleLogin", s.googleLogin); setChk("setEmailLogin", s.emailLogin); setChk("setMobileMandatory", s.mobileMandatory); setChk("setCod", s.cod); setChk("setFreeDelivery", s.freeDelivery);
    var ch = document.getElementById("cntHeadline"); if (ch) ch.value = (s.content && s.content.headline) || "";
    var ca = document.getElementById("cntAnnounce"); if (ca) ca.value = (s.content && s.content.announce) || "";
  }
}
