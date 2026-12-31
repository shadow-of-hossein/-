(function(){"use strict";
var owner="shadow-of-hossein",repo="-",branch="main",api="https://api.github.com/repos/"+owner+"/"+repo,raw="https://raw.githubusercontent.com/"+owner+"/"+repo+"/"+branch+"/",projects=[],files=[],active=null;
var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
async function get(url){var r=await fetch(url,{headers:{Accept:"application/vnd.github+json"}});if(!r.ok)throw Error("GitHub HTTP "+r.status);return r.json();}
async function getTree(){var d=await get(api+"/git/trees/"+branch+"?recursive=1");if(d.truncated)throw Error("فهرست فایل‌های مخزن از محدودیت GitHub بزرگ‌تر است.");return d.tree.filter(function(x){return x.type==="blob";});}
function render(){var q=$("search").value.trim().toLowerCase(),list=projects.filter(function(p){return p.name.replace(/-/g," ").toLowerCase().includes(q);});$("count").textContent=String(projects.length).padStart(2,"0");$("cards").innerHTML=list.map(function(p,i){return '<article class="card"><div class="meta"><span>▰　PROJECT '+String(i+1).padStart(2,"0")+'</span><span>FOLDER</span></div><h3>'+esc(p.name.replace(/-/g," "))+'</h3><div class="actions"><button class="primary" data-run="'+esc(p.name)+'">▶ اجرای پیش‌نمایش</button><button data-open="'+esc(p.name)+'">فایل‌ها و جزئیات</button></div></article>';}).join("");$("cards").hidden=false;$("status").hidden=!!list.length;if(!list.length){$("status").textContent=q?"پروژه‌ای پیدا نشد.":"هنوز پوشه پروژه‌ای در مخزن نیست.";}}
async function load(){var s=$("status");s.hidden=false;s.className="";s.textContent="در حال دریافت پروژه‌ها از GitHub…";$("cards").hidden=true;$("refresh").disabled=true;try{var entries=await get(api+"/contents?ref="+branch);projects=entries.filter(function(x){return x.type==="dir"&&x.name.charAt(0)!=="."&&x.name!=="project-hub";}).sort(function(a,b){return a.name.localeCompare(b.name);});$("connection").textContent="● اتصال برقرار است";$("updated").textContent="آخرین بررسی "+new Date().toLocaleTimeString("fa-IR");render();}catch(e){s.className="error";s.textContent="دریافت پروژه‌ها ناموفق بود: "+e.message;}finally{$("refresh").disabled=false;}}
function show(id){$(id).hidden=false;document.body.style.overflow="hidden";}function hide(id){$(id).hidden=true;if($("details").hidden&&$("preview").hidden)document.body.style.overflow="";}
async function openDetails(name){active=projects.find(function(p){return p.name===name;});if(!active)return;$("dtitle").textContent=name.replace(/-/g," ");$("dpath").textContent=active.path;$("folderLink").href=active.html_url;$("files").textContent="در حال دریافت فایل‌ها…";$("fileContent").textContent="یک فایل را انتخاب کن.";$("fileSearch").value="";show("details");try{files=(await getTree()).filter(function(f){return f.path.indexOf(active.path+"/")===0;}).sort(function(a,b){return a.path.localeCompare(b.path);});$("fileCount").textContent=files.length+" فایل";renderFiles();var rd=files.find(function(f){return f.path.toLowerCase()===active.path.toLowerCase()+"/readme.md";});if(rd)await selectFile(rd.path);}catch(e){$("files").textContent=e.message;}}
function renderFiles(){var q=$("fileSearch").value.toLowerCase(),list=files.filter(function(f){return f.path.toLowerCase().includes(q);});$("files").innerHTML=list.map(function(f){return '<button class="file" data-file="'+esc(f.path)+'">▤ '+esc(f.path.slice(active.path.length+1))+'</button>';}).join("")||"فایلی پیدا نشد.";}
async function selectFile(path){var f=files.find(function(x){return x.path===path;});if(!f)return;document.querySelectorAll(".file").forEach(function(b){b.classList.toggle("active",b.dataset.file===path);});$("fileContent").textContent="در حال دریافت…";if(f.size>250000){$("fileContent").textContent="فایل بزرگ است؛ از لینک GitHub بازش کن.";return;}try{var r=await fetch(raw+path);if(!r.ok)throw Error("HTTP "+r.status);var t=await r.text();$("fileContent").textContent=t.length>30000?t.slice(0,30000)+"\n… ادامه در GitHub":t;}catch(e){$("fileContent").textContent=e.message;}}
function entryFor(list,root){var h=list.filter(function(f){return f.path.indexOf(root+"/")===0&&f.path.toLowerCase().endsWith(".html")&&f.path.slice(root.length+1).split("/").length<=3;});var names=["index.html","game.html","app.html","play.html"];for(var i=0;i<names.length;i++){var f=h.find(function(x){return x.path.slice(x.path.lastIndexOf("/")+1).toLowerCase()===names[i];});if(f)return f;}return h[0]||null;}
function renderProviders(project, entryPath) {
  var box=$("providers");
  var options=window.HotEditRunnerProviders.buildRunnerOptions(owner,repo,branch,project.path,entryPath||null);
  box.innerHTML='<div class="provider-heading">اگر پیش‌نمایش داخلی اجرا نشد، یکی از محیط‌های جایگزین را باز کن:</div>'+options.map(function(option){
    return '<a class="provider '+esc(option.kind)+'" href="'+esc(option.url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(option.label)+'</span><small>'+esc(option.detail)+'</small></a>';
  }).join("");
  box.hidden=false;
}
window.addEventListener("message",function(event){
  if(event.source!==$("frame").contentWindow||!event.data||!event.data.__hotEditPreviewError)return;
  $("pstatus").hidden=false;
  $("pstatus").textContent="خطا در پیش‌نمایش داخلی: "+String(event.data.message||"خطای اجرای صفحه")+" — از محیط‌های جایگزین زیر استفاده کن.";
});
async function run(name){
  var p=projects.find(function(x){return x.name===name;});if(!p)return;
  $("ptitle").textContent=name.replace(/-/g," ");
  $("ppath").textContent="GITHUB MAIN";
  $("frame").hidden=true;$("frame").srcdoc="";
  $("providers").hidden=true;$("providers").innerHTML="";
  $("pstatus").hidden=false;$("pstatus").textContent="در حال بررسی فایل شروع پروژه…";
  show("preview");
  try{
    var list=(await getTree()).filter(function(f){return f.path.indexOf(p.path+"/")===0;});
    var entry=entryFor(list,p.path);
    renderProviders(p,entry&&entry.path);
    if(!entry){
      var pkg=list.some(function(f){return f.path===p.path+"/package.json";});
      $("pstatus").textContent=pkg?"این پروژه به محیط Node یا build نیاز دارد؛ پیش‌نمایش داخلی HTML ندارد. یکی از محیط‌های جایگزین را انتخاب کن.":"فایل شروع HTML پیدا نشد؛ سورس یا محیط جایگزین را باز کن.";
      return;
    }
    var r=await fetch(raw+entry.path);if(!r.ok)throw Error("HTML HTTP "+r.status);
    var src=await r.text();
    var baseUrl=new URL(entry.path.slice(0,entry.path.lastIndexOf("/")+1),raw).href;
    var base='<base href="'+baseUrl+'">';
    var monitor='<script>window.addEventListener("error",function(e){parent.postMessage({__hotEditPreviewError:true,message:e.message||"JavaScript error"},"*");});window.addEventListener("unhandledrejection",function(e){parent.postMessage({__hotEditPreviewError:true,message:String(e.reason||"Unhandled promise rejection")},"*");});<\/script>';
    if(/<base\b[^>]*>/i.test(src))src=src.replace(/<base\b[^>]*>/i,base+monitor);
    else if(/<head[^>]*>/i.test(src))src=src.replace(/<head[^>]*>/i,function(h){return h+base+monitor;});
    else src='<!doctype html><html><head><meta charset="utf-8">'+base+monitor+'</head><body>'+src+'</body></html>';
    $("ppath").textContent=entry.path;
    $("frame").onload=function(){$("pstatus").hidden=true;};
    $("frame").srcdoc=src;$("frame").hidden=false;
    $("pstatus").textContent="در حال بارگذاری پیش‌نمایش داخلی…";
  }catch(e){
    $("pstatus").hidden=false;
    $("pstatus").textContent="اجرای داخلی ناموفق بود: "+e.message+" — محیط‌های جایگزین پایین صفحه در دسترس‌اند.";
  }
}

function crc32(bytes){var c=~0;for(var i=0;i<bytes.length;i++){c^=bytes[i];for(var j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^~0)>>>0;}
function makeZip(items){var enc=new TextEncoder(),locals=[],centrals=[],offset=0;items.forEach(function(item){var name=enc.encode(item.name),data=new Uint8Array(item.data),crc=crc32(data),local=new Uint8Array(30+name.length+data.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(8,0,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);local.set(data,30+name.length);locals.push(local);var central=new Uint8Array(46+name.length),cv=new DataView(central.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);central.set(name,46);centrals.push(central);offset+=local.length;});var centralSize=centrals.reduce(function(n,x){return n+x.length;},0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,items.length,true);ev.setUint16(10,items.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);return new Blob(locals.concat(centrals,[end]),{type:"application/zip"});}
function saveBlob(blob,name){var url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},30000);}
async function downloadProject(name){var p=projects.find(function(x){return x.name===name;});if(!p)return;var old=$("status").textContent;$("status").hidden=false;$("status").textContent="در حال آماده‌سازی فایل دانلودی پروژه «"+name+"»…";try{var list=(await getTree()).filter(function(f){return f.type==="blob"&&f.path.indexOf(p.path+"/")===0;});if(!list.length)throw Error("فایلی برای دانلود پیدا نشد.");var items=await Promise.all(list.map(async function(f){var r=await fetch(raw+f.path);if(!r.ok)throw Error("دریافت فایل ناموفق بود: "+f.path);return {name:f.path.slice(p.path.length+1),data:await r.arrayBuffer()};}));if(items.length===1){saveBlob(new Blob([items[0].data]),items[0].name);}else{saveBlob(makeZip(items),p.name+".zip");}$("status").textContent=items.length===1?"دانلود فایل آغاز شد.":"دانلود بسته کامل پروژه آغاز شد؛ "+items.length+" فایل داخل ZIP قرار گرفت.";}catch(e){$("status").className="error";$("status").textContent="دانلود ناموفق بود: "+e.message;}setTimeout(function(){if($("status").textContent.indexOf("دانلود")===0)$("status").hidden=true;},6000);}

document.addEventListener("click",function(e){var t=e.target.closest("[data-run],[data-open],[data-download],[data-close],[data-file]");if(!t)return;if(t.dataset.run)run(t.dataset.run);if(t.dataset.open)openDetails(t.dataset.open);if(t.dataset.download)downloadProject(t.dataset.download);if(t.dataset.close)hide(t.dataset.close);if(t.dataset.file)selectFile(t.dataset.file);});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){hide("details");hide("preview");}});
$("refresh").addEventListener("click",load);$("search").addEventListener("input",render);$("fileSearch").addEventListener("input",renderFiles);
["details","preview"].forEach(function(id){$(id).addEventListener("click",function(e){if(e.target===$(id))hide(id);});});load();
})();