/* عدستي — زرار تثبيت التطبيق: ظاهر دايمًا في الفوتر وأعلى «المزيد» */
(function(){
  if (window.__adastiInstall) return; window.__adastiInstall = true;
  var deferred = null;
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  /* ===== تحديث تلقائي: التطبيق المثبّت يجيب أحدث نسخة لوحده =====
     فحص تحديث عند الفتح وعند الرجوع للتطبيق، تفعيل فوري للنسخة
     الجديدة، وإعادة تحميل مرة واحدة بس عشان تظهر (من غير لوب). */
  if ('serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;
    var swRefreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function(){
      if (!hadController || swRefreshing) return;
      try {
        var last = +sessionStorage.getItem('adasti-sw-reloaded') || 0;
        if (Date.now() - last < 15000) return;
        sessionStorage.setItem('adasti-sw-reloaded', String(Date.now()));
      } catch(e){}
      swRefreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(function(reg){
      function checkUpdate(){ reg.update().catch(function(){}); }
      checkUpdate();
      document.addEventListener('visibilitychange', function(){ if (!document.hidden) checkUpdate(); });
      window.addEventListener('focus', checkUpdate);
      setInterval(checkUpdate, 30*60*1000);
      reg.addEventListener('updatefound', function(){
        var nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', function(){
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            nw.postMessage({type:'SKIP_WAITING'});
          }
        });
      });
    }).catch(function(){});
  }

  var style = document.createElement('style');
  style.textContent =
    '.adasti-install-card{margin:16px auto;max-width:560px;text-align:center;background:linear-gradient(160deg,rgba(232,201,138,.16),rgba(10,20,40,.55));border:1.5px solid rgba(232,201,138,.65);border-radius:18px;padding:18px 16px;box-shadow:0 8px 26px rgba(0,0,0,.35)}'+
    '.adasti-install-card h3{margin:0 0 6px;font-size:20px;color:#f1d58e}'+
    '.adasti-install-card p{margin:0 0 12px;color:#d8c9a3;font-size:15px;line-height:1.7}'+
    '.adasti-install-btn{background:linear-gradient(145deg,#f1d58e,#d4a544);color:#111722;border:1px solid #f7e6b7;border-radius:14px;padding:14px 30px;font-size:18px;font-weight:900;cursor:pointer;font-family:inherit;box-shadow:0 6px 18px rgba(212,165,68,.35);min-height:52px}'+
    '.adasti-install-btn:active{transform:scale(.97)}'+
    '.adasti-install-modal{position:fixed;inset:0;z-index:999;background:rgba(3,6,14,.78);display:flex;align-items:center;justify-content:center;padding:18px}'+
    '.adasti-install-box{background:linear-gradient(165deg,#10264a,#081426);border:1.5px solid rgba(232,201,138,.7);border-radius:20px;max-width:430px;width:100%;padding:22px 20px;color:#f5ecd7;font-family:inherit;box-shadow:0 18px 50px rgba(0,0,0,.6)}'+
    '.adasti-install-box h3{margin:0 0 12px;color:#f1d58e;font-size:21px;text-align:center}'+
    '.adasti-install-box ol{margin:0 0 14px;padding-inline-start:22px;line-height:2;font-size:16px}'+
    '.adasti-install-close{width:100%;background:linear-gradient(145deg,#f1d58e,#d4a544);color:#111722;border:none;border-radius:13px;padding:13px;font-size:17px;font-weight:900;cursor:pointer;font-family:inherit;min-height:50px}';
  document.head.appendChild(style);

  function makeCard(){
    var card = document.createElement('div');
    card.className = 'adasti-install-card';
    card.innerHTML = '<h3>📲 ثبّت تطبيق عدستي على موبايلك</h3>'+
      '<p>نزّله على الشاشة الرئيسية وافتحه زي أي تطبيق، من غير ما تدور على اللينك كل مرة.</p>'+
      '<button type="button" class="adasti-install-btn">'+(standalone?'✅ التطبيق مثبّت على جهازك':'📲 ثبّت تطبيق عدستي')+'</button>';
    card.querySelector('button').addEventListener('click', doInstall);
    return card;
  }

  function showSteps(){
    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var steps = isIOS
      ? '<li>دوس زر <strong>المشاركة ⬆️</strong> تحت في سفاري.</li><li>اختار <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li><li>دوس <strong>«إضافة»</strong>، هتلاقي أيقونة عدستي على شاشتك.</li>'
      : '<li>افتح الموقع من متصفح <strong>كروم</strong>.</li><li>دوس على <strong>⋮</strong> فوق على الشمال/اليمين.</li><li>اختار <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li><li>أكّد التثبيت، هتلاقي أيقونة عدستي على شاشتك.</li>';
    var modal = document.createElement('div');
    modal.className = 'adasti-install-modal';
    modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true');
    modal.innerHTML = '<div class="adasti-install-box"><h3>📲 تثبيت تطبيق عدستي</h3><ol>'+steps+'</ol>'+
      '<button type="button" class="adasti-install-close">تمام، فهمت ✅</button></div>';
    function close(){ modal.remove(); }
    modal.addEventListener('click', function(e){ if(e.target===modal) close(); });
    modal.querySelector('.adasti-install-close').addEventListener('click', close);
    document.body.appendChild(modal);
  }

  function doInstall(){
    if (standalone) { showSteps(); return; }
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function(){ deferred = null; }).catch(function(){ showSteps(); });
      return;
    }
    showSteps();
  }

  /* ===== إحصائيات عدستي: زيارات النهاردة + تثبيت التطبيق =====
     العدّ بدأ 2026-12-22؛ التثبيتات اللي قبل كده مش معروفة ومش بتتحسب. */
  var COUNT='https://countapi.mileshilliard.com/api/v1/';
  function cairoDate(){
    try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
    catch(e){return new Date().toISOString().slice(0,10);}
  }
  var todayKey='boda-ar-lens-visits-'+cairoDate();
  window.__adastiStats={todayKey:todayKey,installsKey:'boda-ar-lens-installs'};
  function hit(key){return fetch(COUNT+'hit/'+key).then(function(r){return r.json();}).catch(function(){});}
  /* زيارات الأدمن (بودا) وهو مسجل دخول ما تتحسبش خالص، لا في عدّاد
     النهاردة ولا في الإجمالي. بنتأكد من جلسة Supabase المحفوظة قبل أي عدّ. */
  function isAdminVisit(){
    var raw=null;
    try{raw=localStorage.getItem('sb-tkvtnljpibhrqorcfawj-auth-token');}catch(e){}
    if(!raw)return Promise.resolve(false);
    var session=null;
    try{session=JSON.parse(raw);}catch(e){}
    var user=session&&(session.user||(session.currentSession&&session.currentSession.user));
    var token=session&&(session.access_token||(session.currentSession&&session.currentSession.access_token));
    if(!user||!user.id||!token)return Promise.resolve(true); /* جلسة مش مفهومة: ما نعدّش احتياطيًا */
    var ctrl=('AbortController' in window)?new AbortController():null;
    var timer=ctrl?setTimeout(function(){ctrl.abort();},3000):null;
    return fetch('https://tkvtnljpibhrqorcfawj.supabase.co/rest/v1/profiles?id=eq.'+encodeURIComponent(user.id)+'&select=is_admin',{
      headers:{apikey:'sb_publishable_9pzIwLBDn_D6fpGveIVVFg_fvSY5VPZ',Authorization:'Bearer '+token},
      signal:ctrl?ctrl.signal:undefined
    }).then(function(r){return r.ok?r.json():null;}).then(function(rows){
      if(timer)clearTimeout(timer);
      if(!rows)return true; /* معرفناش نتأكد وانت مسجل: ما نعدّش */
      return !!(rows[0]&&rows[0].is_admin);
    }).catch(function(){if(timer)clearTimeout(timer);return true;});
  }
  isAdminVisit().then(function(admin){
    if(admin)return;
    try{
      if(sessionStorage.getItem('adasti-day-counted')!==todayKey){
        hit(todayKey).then(function(){try{sessionStorage.setItem('adasti-day-counted',todayKey);}catch(e){}});
      }
      if(sessionStorage.getItem('ar-lens-counted')!=='1'){
        hit('boda-ar-lens-visits').then(function(){try{sessionStorage.setItem('ar-lens-counted','1');}catch(e){}});
      }
    }catch(e){hit(todayKey);hit('boda-ar-lens-visits');}
  });
  function countInstall(){
    try{
      if(localStorage.getItem('adasti-install-counted')==='1')return;
      hit('boda-ar-lens-installs').then(function(){
        try{localStorage.setItem('adasti-install-counted','1');}catch(e){}
      });
    }catch(e){hit('boda-ar-lens-installs');}
  }
  /* تثبيت يدوي (آيفون/إضافة للشاشة) مفيهوش appinstalled، فأول فتح من التطبيق المثبّت بيتحسب مرة واحدة للجهاز */
  if(standalone)countInstall();

  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function(){
    standalone = true;
    countInstall();
    document.querySelectorAll('.adasti-install-btn').forEach(function(b){ b.textContent = '✅ التطبيق مثبّت على جهازك'; });
  });

  function place(){
    /* أعلى قسم «المزيد» في الرئيسية */
    var more = document.getElementById('more');
    if (more && !more.querySelector('.adasti-install-card')) {
      more.insertBefore(makeCard(), more.firstChild);
    }
    /* الفوتر في كل الصفحات، أو قبل الشريط السفلي لو مفيش فوتر */
    var footer = document.querySelector('footer');
    if (footer) {
      if (!footer.querySelector('.adasti-install-card')) footer.insertBefore(makeCard(), footer.firstChild);
    } else {
      var nav = document.querySelector('.bottom-nav');
      var holder = document.createElement('div');
      holder.style.cssText = 'padding:10px 14px 110px';
      holder.appendChild(makeCard());
      if (nav && nav.parentNode) nav.parentNode.insertBefore(holder, nav);
      else document.body.appendChild(holder);
    }
    /* أي زرار تثبيت قديم يشتغل بنفس الطريقة */
    document.querySelectorAll('#installBtn,.installBtn2').forEach(function(b){
      b.addEventListener('click', doInstall);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place);
  else place();
})();
