/* عدستي — UI polish behaviours (vanilla, no libraries, ~4KB)
   NumberFlow rolling numbers · Magic UI progress/copy/spotlight ·
   Motion reveal · dnd-kit-style drag reorder · Animate UI loading */
(function(){
"use strict";
var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function ready(fn){ if(document.readyState!=="loading") fn(); else document.addEventListener("DOMContentLoaded",fn); }
ready(function(){

 /* React Bits aurora backdrop */
 var aur=document.createElement("div"); aur.className="ui-aurora"; aur.setAttribute("aria-hidden","true");
 document.body.prepend(aur);

 /* Magic UI scroll progress */
 var bar=document.createElement("div"); bar.id="uiProgress"; document.body.appendChild(bar);
 var ticking=false;
 function onScroll(){
   if(ticking) return; ticking=true;
   requestAnimationFrame(function(){
     var h=document.documentElement, max=h.scrollHeight-h.clientHeight;
     bar.style.width=(max>0? (h.scrollTop/max*100):0)+"%"; ticking=false;
   });
 }
 addEventListener("scroll",onScroll,{passive:true}); onScroll();

 /* Motion: reveal on scroll, staggered */
 if(!reduced && "IntersectionObserver" in window){
   var items=document.querySelectorAll(".card,.path-card,.home-card,.feat-card,.sec-card,.tool-card,.folder-card");
   var io=new IntersectionObserver(function(es){
     es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("ui-in"); io.unobserve(e.target);} });
   },{rootMargin:"0px 0px -6% 0px",threshold:.08});
   items.forEach(function(el,i){
     var r=el.getBoundingClientRect();
     if(r.top>innerHeight){ el.classList.add("ui-reveal"); el.style.setProperty("--d",(i%4)*70+"ms"); io.observe(el); }
   });
 }

 /* Magic UI spotlight follows pointer on cards */
 document.addEventListener("pointermove",function(e){
   var c=e.target.closest && e.target.closest(".card,.path-card,.sec-card,.tool-card");
   if(!c) return; var r=c.getBoundingClientRect();
   c.style.setProperty("--mx",((e.clientX-r.left)/r.width*100)+"%");
   c.style.setProperty("--my",((e.clientY-r.top)/r.height*100)+"%");
 },{passive:true});

 /* NumberFlow: count-up with rolling digits when a number appears/changes */
 function toEn(s){ return s.replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d);}); }
 function toAr(n){ return String(n).replace(/\d/g,function(d){return "٠١٢٣٤٥٦٧٨٩"[d];}); }
 function roll(el){
   if(el.dataset.uiRolling) return;
   var m=toEn(el.textContent).match(/\d+/); if(!m) return;
   var target=parseInt(m[0],10); if(!target||target>100000) return;
   var arabic=/[٠-٩]/.test(el.textContent), tpl=el.textContent;
   el.dataset.uiRolling="1";
   var t0=performance.now(), dur=reduced?1:750;
   (function step(t){
     var p=Math.min(1,(t-t0)/dur), ease=1-Math.pow(1-p,3), v=Math.round(target*ease);
     el.textContent=tpl.replace(/[٠-٩\d]+/, arabic?toAr(v):String(v));
     if(p<1) requestAnimationFrame(step);
     else { el.textContent=tpl; delete el.dataset.uiRolling;
            el.classList.remove("ui-num"); void el.offsetWidth; el.classList.add("ui-num"); }
   })(t0);
 }
 document.querySelectorAll(".folder-count,[data-numberflow]").forEach(function(el){
   new MutationObserver(function(){ roll(el); }).observe(el,{childList:true,characterData:true,subtree:true});
 });
 new MutationObserver(function(muts){
   muts.forEach(function(mu){ mu.addedNodes.forEach(function(n){
     if(n.nodeType===1){ if(n.classList&&n.classList.contains("quiz-bigscore")) roll(n);
       n.querySelectorAll&&n.querySelectorAll(".quiz-bigscore").forEach(roll); }
   });});
 }).observe(document.body,{childList:true,subtree:true});

 /* Magic UI copy button (site link) with check morph — footer only */
 var footer=document.querySelector("footer");
 if(footer && navigator.clipboard){
   var btn=document.createElement("button"); btn.type="button"; btn.className="ui-copy-btn";
   btn.innerHTML='<span class="ui-check">🔗</span> انسخ رابط عدستي';
   btn.addEventListener("click",function(){
     navigator.clipboard.writeText("https://bodaya23.vercel.app").then(function(){
       btn.classList.add("done"); btn.innerHTML='<span class="ui-check">✓</span> اتنسخ الرابط';
       setTimeout(function(){ btn.classList.remove("done");
         btn.innerHTML='<span class="ui-check">🔗</span> انسخ رابط عدستي'; },2200);
     }).catch(function(){});
   });
   footer.prepend(btn);
 }

 /* Animate UI loading state on internal navigation */
 document.addEventListener("click",function(e){
   var a=e.target.closest && e.target.closest("a[href]");
   if(!a) return; var href=a.getAttribute("href");
   if(href && /\.html($|\?|#)/.test(href) && !a.target) a.classList.add("ui-loading");
 });

 /* Skeleton shimmer until images load */
 document.querySelectorAll("img").forEach(function(img){
   if(!img.complete){ img.classList.add("ui-skel");
     img.addEventListener("load",function(){img.classList.remove("ui-skel");},{once:true});
     img.addEventListener("error",function(){img.classList.remove("ui-skel");},{once:true}); }
 });

 /* dnd kit equivalent: press-and-hold drag to reorder featured lessons,
    order remembered on this device; plain drag scrolls the row. */
 var row=document.querySelector(".feat-row");
 if(row){
   var hint=document.createElement("div"); hint.className="ui-drag-hint";
   hint.textContent="💡 دوس مطوّل على درس واسحبه عشان ترتّبهم على ذوقك";
   row.parentNode.insertBefore(hint,row.nextSibling);
   try{
     var saved=JSON.parse(localStorage.getItem("adasti-feat-order")||"[]");
     saved.forEach(function(h){ var el=row.querySelector('a[href="'+h+'"]'); if(el) row.appendChild(el); });
   }catch(e){}
   var dragEl=null,startX=0,scrollL=0,holdTimer=null,moved=false,longPressed=false;
   row.addEventListener("pointerdown",function(e){
     var card=e.target.closest(".feat-card"); if(!card) return;
     startX=e.clientX; scrollL=row.scrollLeft; moved=false; longPressed=false;
     holdTimer=setTimeout(function(){
       longPressed=true; dragEl=card; card.classList.add("ui-dragging");
       if(navigator.vibrate) navigator.vibrate(15);
     },320);
   });
   row.addEventListener("pointermove",function(e){
     if(Math.abs(e.clientX-startX)>8) moved=true;
     if(!longPressed){ if(moved) clearTimeout(holdTimer); return; }
     e.preventDefault();
     var cards=[].slice.call(row.children);
     for(var i=0;i<cards.length;i++){
       var c=cards[i]; if(c===dragEl) continue;
       var r=c.getBoundingClientRect();
       if(e.clientX>r.left && e.clientX<r.right){
         var before = e.clientX < r.left+r.width/2;
         row.insertBefore(dragEl, before? c : c.nextSibling); break;
       }
     }
   },{passive:false});
   function endDrag(){
     clearTimeout(holdTimer);
     if(dragEl){
       dragEl.classList.remove("ui-dragging");
       try{ localStorage.setItem("adasti-feat-order",
         JSON.stringify([].slice.call(row.children).map(function(c){return c.getAttribute("href");}))); }catch(e){}
       dragEl=null;
     }
   }
   row.addEventListener("pointerup",endDrag);
   row.addEventListener("pointercancel",endDrag);
   row.addEventListener("click",function(e){
     if(longPressed){ e.preventDefault(); e.stopPropagation(); longPressed=false; }
   },true);
 }
});
})();
