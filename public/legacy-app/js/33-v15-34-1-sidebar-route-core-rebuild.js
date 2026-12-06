/* =========================================================
   V15.34.1 SIDEBAR ROUTE CORE REBUILD
   Base: V15.34 Magic Ability Single Source Clean Core
   Purpose: remove dead sidebar routing behavior by owning sidebar clicks
   with one clean route core. Does NOT touch Start Class runtime, attendance,
   gift points, compact cards, or ability core.
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.34.1 Sidebar Route Core Rebuild';
  const FILE = 'index_v15_34_1_sidebar_route_core_rebuild.html';
  if(window.__V15341_SIDEBAR_ROUTE_CORE__) return;
  window.__V15341_SIDEBAR_ROUTE_CORE__ = true;

  const allowed = ['classroom','student','performance','exam','scores','rewards','stats','history','settings','guide'];
  const metrics = {
    version: VERSION,
    file: FILE,
    installedAt: new Date().toISOString(),
    routeCount: 0,
    lastRoute: null,
    lastError: null
  };

  function pageTitle(page){
    try{ if(typeof v7PageTitle === 'function') return v7PageTitle(page); }catch(e){}
    return ({classroom:'上課介面',student:'學生端',performance:'演出中心',exam:'升級考試',scores:'考試成績',rewards:'獎品兌換',stats:'統計排行',history:'紀錄查詢',settings:'設定中心',guide:'教學手冊'})[page] || '教學管理系統';
  }
  function setLexical(name, value){ try{ window[name] = value; }catch(e){} try{ eval(name + ' = value'); }catch(e){} }
  function getLexicalPage(){ try{ return (typeof currentPage !== 'undefined') ? currentPage : (window.currentPage || 'classroom'); }catch(e){ return window.currentPage || 'classroom'; } }
  function setPage(page){
    const next = allowed.includes(page) ? page : 'classroom';
    setLexical('currentPage', next);
    return next;
  }
  function setStartMode(value){
    try{ if(typeof startClassMode !== 'undefined') startClassMode = !!value; }catch(e){}
    try{ window.startClassMode = !!value; }catch(e){}
    if(!value){
      try{ document.body.classList.remove('start-class-mode','quick-mode'); }catch(e){}
    }
  }
  function updateActive(page){
    document.querySelectorAll('.nav button[data-page]').forEach(btn=>{
      btn.classList.toggle('active', btn.dataset.page === page);
    });
    const title = document.getElementById('pageTitle');
    if(title) title.textContent = pageTitle(page);
    try{
      const logo = document.getElementById('logoTitle');
      if(logo && window.state) logo.textContent = '🎵 ' + (state.settings?.systemName || '教學管理系統');
    }catch(e){}
  }
  function cleanRender(){
    try{
      // Start Class remains owned by its existing runtime. We only repair normal pages.
      if((typeof startClassMode !== 'undefined' && startClassMode) || document.body.classList.contains('start-class-mode')){
        if(typeof window.renderStartClassMode === 'function'){
          window.renderStartClassMode();
          try{ setTimeout(renderSyncStatus,0); }catch(e){}
          return true;
        }
      }

      if(typeof quickClassMode !== 'undefined' && quickClassMode && typeof renderQuickClassMode === 'function'){
        renderQuickClassMode();
        try{ setTimeout(renderSyncStatus,0); }catch(e){}
        return true;
      }

      try{ if(typeof v7NormalizeState === 'function') v7NormalizeState(); }catch(e){}
      const page = allowed.includes(getLexicalPage()) ? getLexicalPage() : setPage('classroom');
      updateActive(page);
      try{ if(typeof applyThemeMode === 'function') setTimeout(applyThemeMode,0); }catch(e){}
      try{ if(typeof renderSyncStatus === 'function') setTimeout(renderSyncStatus,0); }catch(e){}
      try{ if(typeof v7SafeRender === 'function') v7SafeRender(); else if(typeof renderClassroom === 'function') renderClassroom(); }catch(err){
        metrics.lastError = {at:new Date().toISOString(), message:err.message, stack:String(err.stack||'').slice(0,500)};
        console.error('V15.34.1 cleanRender failed', err);
        const app = document.getElementById('app');
        if(app) app.innerHTML = '<section class="card"><h3>⚠️ 頁面載入錯誤</h3><div class="note">'+String(err.message||err)+'</div></section>';
      }
      try{ if(typeof ensureStartClassEntryButton === 'function') setTimeout(ensureStartClassEntryButton,0); }catch(e){}
      return true;
    }catch(err){
      metrics.lastError = {at:new Date().toISOString(), message:err.message, stack:String(err.stack||'').slice(0,500)};
      console.error('V15.34.1 render outer failed', err);
      return false;
    }
  }

  cleanRender.__v15341SidebarRouteCore = true;
  try{ window.render = cleanRender; }catch(e){}
  try{ render = cleanRender; }catch(e){}

  function routeTo(page, reason){
    const next = setPage(page);
    setStartMode(false);
    metrics.routeCount++;
    metrics.lastRoute = {page:next, reason:reason||'sidebar', at:new Date().toISOString()};
    updateActive(next);
    cleanRender();
    return next;
  }
  window.V15341RouteTo = routeTo;

  // Own sidebar clicks in capture phase and stop old broken handlers.
  document.addEventListener('click', function(e){
    const btn = e.target && e.target.closest ? e.target.closest('.nav button[data-page]') : null;
    if(!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if(typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    routeTo(btn.dataset.page || 'classroom', 'sidebar-click');
  }, true);

  // Keyboard accessibility for sidebar buttons.
  document.querySelectorAll('.nav button[data-page]').forEach(btn=>{
    btn.type = 'button';
    btn.setAttribute('data-v15341-route-owned','true');
  });

  window.V15341SidebarRouteProbe = function(){
    const page = getLexicalPage();
    const buttons = [...document.querySelectorAll('.nav button[data-page]')].map(btn=>({
      text:(btn.innerText||'').trim(),
      page:btn.dataset.page||null,
      active:btn.classList.contains('active'),
      owned:btn.getAttribute('data-v15341-route-owned') === 'true',
      onclick:typeof btn.onclick
    }));
    const result = {
      version: VERSION,
      file: FILE,
      currentPage: page,
      windowCurrentPage: window.currentPage || null,
      bodyClass: document.body.className,
      cleanRenderOwned: !!window.render?.__v15341SidebarRouteCore,
      buttonCount: buttons.length,
      buttons,
      metrics:{...metrics}
    };
    console.log('V15.34.1 V15341SidebarRouteProbe', result);
    return result;
  };

  window.V15341SidebarClickProbe = function(label){
    const btn = [...document.querySelectorAll('.nav button[data-page]')].find(b=>(b.innerText||'').includes(label));
    const before = {page:getLexicalPage(), title:document.getElementById('pageTitle')?.innerText || '', app:(document.getElementById('app')?.innerText||'').slice(0,80)};
    if(!btn){ const r={ok:false,error:'button-not-found',label,before}; console.log('V15.34.1 V15341SidebarClickProbe',r); return r; }
    btn.click();
    const after = {page:getLexicalPage(), title:document.getElementById('pageTitle')?.innerText || '', app:(document.getElementById('app')?.innerText||'').slice(0,80)};
    const result = {ok:true, version:VERSION, label, before, after, changed:before.page!==after.page || before.title!==after.title || before.app!==after.app, metrics:{...metrics}};
    console.log('V15.34.1 V15341SidebarClickProbe', result);
    return result;
  };

  updateActive(allowed.includes(getLexicalPage()) ? getLexicalPage() : setPage('classroom'));
  console.info(`${VERSION} loaded. 可用：V15341SidebarRouteProbe() / V15341SidebarClickProbe('演出中心') / V15341RouteTo('rewards')`);
})();
