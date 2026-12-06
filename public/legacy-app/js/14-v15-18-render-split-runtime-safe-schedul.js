/* =========================================================
   V15.18 RENDER SPLIT RUNTIME — SAFE SCHEDULER LAYER
   Base: V15.17 Core Runtime Cleanup
   Goals:
   - Do NOT rewrite start-class layout.
   - Batch frequent renderStartClassMode calls into one safe render.
   - Keep XP / ability instant UI from being forced into full repaint.
   - Provide probes for precise diagnosis.
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.18 Render Split Runtime';
  const FILE = 'index_v15_18_render_split_runtime.html';
  const installedAt = new Date().toISOString();
  const MIN_RENDER_GAP_MS = 180;
  const MAX_WAIT_MS = 900;

  const metrics = window.__V1518_RENDER_METRICS__ = window.__V1518_RENDER_METRICS__ || {
    requested:0,
    executed:0,
    coalesced:0,
    suppressedWhileRunning:0,
    lastRequestAt:null,
    lastExecuteAt:null,
    lastRunMs:0,
    lastReason:null,
    errors:[],
    snapshotQuietInstalled:false,
    suppressedBeforeRenderSnapshots:0,
    abilityRefreshes:0,
    xpInstantSeen:0
  };

  function now(){ return new Date().toISOString(); }
  function keep(arr,item,n){ arr.push(item); while(arr.length>n) arr.shift(); }
  function safe(fn, fallback){ try{return fn();}catch(e){ recordError('safe',e); return fallback; } }
  function recordError(where,e,extra){
    const item = {where, message:e && (e.message || String(e)), extra:extra||null, at:now()};
    keep(metrics.errors,item,12);
    return item;
  }

  function setTitles(){
    safe(()=>{ document.title = '教學管理系統 V15.18 Render Split Runtime'; });
    safe(()=>{
      const candidates = Array.from(document.querySelectorAll('.version,[data-version],.app-version,.sys-version'));
      candidates.forEach(el=>{ if(el && /V15\./.test(el.textContent||'')) el.textContent = VERSION; });
    });
  }
  setTitles(); setTimeout(setTitles,300); setTimeout(setTitles,1200);

  function layoutStatus(){
    return safe(()=>({
      app: !!document.querySelector('#app'),
      // current active start-class renderer in this file uses sc939-* classes
      sc939Shell: !!document.querySelector('.sc939-shell'),
      sc939Layout: !!document.querySelector('.sc939-layout'),
      sc939Left: !!document.querySelector('.sc939-left'),
      sc939StudentPanel: !!document.querySelector('.sc939-student-panel'),
      sc939Cards: document.querySelectorAll('.sc939-card').length,
      sc939AbilityRows: document.querySelectorAll('.sc939-insight .sc939-insight-row,.sc939-ability-row,.st111-ability-row').length,
      // legacy start-class renderers / previous probes
      st106Shell: !!document.querySelector('.st106-shell'),
      st106Layout: !!document.querySelector('.st106-layout'),
      st106Left: !!document.querySelector('.st106-left'),
      st106Right: !!document.querySelector('.st106-right'),
      st106Cards: document.querySelectorAll('.st106-card').length,
      st111Cards: document.querySelectorAll('.st111-card').length,
      dataStudentCards: document.querySelectorAll('[data-student-id]').length,
      bodyStartClass: document.body.classList.contains('start-class-mode')
    }),{});
  }

  function modeStatus(){
    return {
      lexicalStartClassMode: safe(()=> typeof startClassMode !== 'undefined' ? !!startClassMode : null, null),
      windowStartClassMode: !!window.startClassMode,
      mirrorStartClassMode: !!window.__startClassMode,
      inferredStartClassMode: !!document.querySelector('.sc939-shell,.st106-shell,.st106-layout')
    };
  }

  function students(){ return Array.isArray(window.state?.students) ? window.state.students : []; }
  function studentByNameOrId(key){
    const s = String(key||'').trim();
    if(!s || s==='學生姓名') return null;
    return students().find(st=>st && (st.id===s || String(st.name||'').includes(s))) || null;
  }

  function installSnapshotQuiet(){
    try{
      if(!window.ST150_SaveCore || window.__V1518_SNAPSHOT_QUIET__) return !!window.__V1518_SNAPSHOT_QUIET__;
      window.__V1518_SNAPSHOT_QUIET__ = true;
      const core = window.ST150_SaveCore;
      const oldSnapshot = core.snapshot.bind(core);
      let lastBeforeRender = 0;
      core.snapshot = function(reason='manual', force=false){
        if(reason === 'before-render'){
          const t = Date.now();
          // Render snapshots are diagnostic only; keeping one per 15 sec is enough.
          if(!force && t - lastBeforeRender < 15000){
            metrics.suppressedBeforeRenderSnapshots++;
            return false;
          }
          lastBeforeRender = t;
        }
        return oldSnapshot(reason, force);
      };
      metrics.snapshotQuietInstalled = true;
      return true;
    }catch(e){ recordError('installSnapshotQuiet', e); return false; }
  }
  installSnapshotQuiet(); setTimeout(installSnapshotQuiet,500); setTimeout(installSnapshotQuiet,1500);

  /* 開始上課畫面由 v1529 renderShell 負責，這裡不再包 renderStartClassMode（2026-12-06 整理） */
  const schedulerInstalled = false;

  // Safe split helpers: refresh only already-existing instant modules.
  function refreshAbility(nameOrId){
    const st = studentByNameOrId(nameOrId);
    if(!st) return {ok:false,error:'找不到學生'};
    try{
      if(typeof window.v1516RefreshAbilityNow === 'function'){
        const r = window.v1516RefreshAbilityNow(st.id || st.name);
        metrics.abilityRefreshes++;
        return {ok:true, via:'v1516RefreshAbilityNow', student:{id:st.id,name:st.name}, result:r};
      }
      return {ok:false,error:'v1516RefreshAbilityNow 不存在'};
    }catch(e){ return {ok:false,error:recordError('refreshAbility',e)}; }
  }

  function probe(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const layout = layoutStatus();
    const mode = modeStatus();
    const v1517 = safe(()=> window.V15Core?.metrics ? {...window.V15Core.metrics} : null, null);
    const diagnosis = [];
    if(mode.inferredStartClassMode && !(layout.sc939Layout || layout.st106Layout)) diagnosis.push('開始上課存在但 layout 容器不存在，可能跑版。');
    if(layout.sc939Layout && (!layout.sc939Left || !layout.sc939StudentPanel)) diagnosis.push('sc939 layout 缺左欄或學生欄，可能跑版。');
    if(layout.st106Layout && (!layout.st106Left || !layout.st106Right)) diagnosis.push('st106 layout 缺左右欄，可能跑版。');
    if(metrics.requested > 0 && metrics.executed > 0){
      const ratio = metrics.coalesced / Math.max(1, metrics.requested);
      if(ratio > 0.25) diagnosis.push('render 合併正在生效：多次 render 被集中處理。');
    }
    if(metrics.lastRunMs > 80) diagnosis.push('單次 render 偏慢：建議之後再拆學生卡/流程區域。');
    if(v1517 && v1517.st180 > 20) diagnosis.push('ST180 計數仍偏高：可能有舊 console 計數累積，請觀察安裝後是否持續增加。');
    if(!diagnosis.length) diagnosis.push('V15.18 核心狀態看起來正常。');
    const result = {
      version: VERSION,
      file: FILE,
      title: document.title,
      base: 'V15.17 Core Runtime Cleanup',
      installedAt,
      schedulerInstalled,
      snapshotQuietInstalled: metrics.snapshotQuietInstalled,
      student: st ? {id:st.id,name:st.name} : null,
      layout,
      mode,
      metrics: {...metrics},
      v1517Metrics: v1517,
      diagnosis
    };
    console.log('V15.18 Render Split Runtime probe', result);
    return result;
  }

  window.V15RenderRuntime = Object.assign(window.V15RenderRuntime || {}, {
    version: VERSION,
    file: FILE,
    metrics,
    scheduleStartRender: window.v1518ScheduleStartRender,
    runStartRenderNow: window.v1518RunStartRenderNow,
    refreshAbility,
    probe
  });

  window.v1518RenderProbe = probe;
  window.v1518RefreshAbilityNow = refreshAbility;
  window.v1518RunStartRenderNow = window.v1518RunStartRenderNow || function(){ return {ok:false,error:'scheduler not installed'}; };

  console.info(`${VERSION} loaded. 檔名：${FILE}，可用：v1518RenderProbe('學生姓名') / v1518RefreshAbilityNow('學生姓名') / v1518RunStartRenderNow()`);
})();
