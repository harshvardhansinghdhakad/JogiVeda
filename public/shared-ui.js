function showToast(msg){
  var t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  setTimeout(function(){ t.classList.remove("show"); }, 3400);
}
function showErr(id, msg){ var el = document.getElementById(id); if (!el) return; el.textContent = msg; el.classList.add("show"); }
function hideErr(id){ var el = document.getElementById(id); if (el) el.classList.remove("show"); }
function todayStr(){return new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});}
function fmtDate(iso){ if(!iso) return "—"; var p=iso.split("-"); if(p.length!==3) return iso; var months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; return p[2]+" "+months[parseInt(p[1],10)-1]+" "+p[0]; }
