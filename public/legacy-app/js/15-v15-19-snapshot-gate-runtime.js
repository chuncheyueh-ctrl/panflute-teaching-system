/* =========================================================
   V15.19 SNAPSHOT GATE RUNTIME
   Base: V15.18 Render Split Runtime
   目的：不動開始上課版面，只把 snapshot / console 噪音閘門化。
   重點：UI 更新不等於 snapshot；XP / 禮物 / 能力條維持即時，存檔背景批次。
   ========================================================= */
(function(){
  const VERSION = 'V15.19 Snapshot Gate Runtime';
  const FILE = 'index_v15_19_snapshot_gate_runtime.html';
  if(window.__V1519_SNAPSHOT_GATE__) return;
  window.__V1519_SNAPSHOT_GATE__ = true;

  const installedAt = new Date().toISOString();
  const metrics = {
    snapshotHookInstalled:false,
    consoleGateInstalled:false,
    beforeRenderSuppressed:0,
    beforeSaveSuppressed:0,
    afterSaveSuppressed:0,
    duplicateSuppressed:0,
    st180Suppressed:0,
    v1591LogSuppressed:0,
    allowed:{manual:0, beforeUnload:0, auto30s:0, afterSave:0, beforeSave:0, beforeRender:0, other:0},
    lastAllowedReason:null,
    lastAllowedAt:null,
    lastSuppressedReason:null,
    lastSuppressedAt:null,
    errors:[]
  };

  function now(){ return new Date().toISOString(); }
  function safe(fn, fallback=null){ try{return fn();}catch(e){return fallback;} }
  function recordError(where,e){
    const msg = `${where}: ${e?.message || e}`;
    metrics.errors.push({at:now(), msg});
    if(metrics.errors.length>12) metrics.errors.shift();
    console.warn('V15.19 error', msg, e);
    return msg;
  }
  function setTitles(){
    safe(()=>{ document.title = '教學管理系統 V15.19 Snapshot Gate Runtime'; });
    safe(()=>{
      // 首頁版本字樣通常是第一個包含 V15. 的文字節點，保守替換即可。
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while((node = walker.nextNode())){
        const t = node.nodeValue || '';
        if(/V15\.\d+[^\n]*/.test(t) && (t.includes('Start') || t.includes('XP') || t.includes('Render') || t.includes('Core') || t.includes('Stable'))){
          node.nodeValue = t.replace(/V15\.\d+(?:\.\d+)?[^\n]*/,'V15.19 Snapshot Gate Runtime');
          break;
        }
      }
    });
  }
  setTitles(); setTimeout(setTitles,300); setTimeout(setTitles,1200);

  function installConsoleGate(){
    try{
      if(window.__V1519_CONSOLE_GATE__) return true;
      window.__V1519_CONSOLE_GATE__ = true;
      const oldLog = console.log.bind(console);
      const oldInfo = console.info.bind(console);
      const oldWarn = console.warn.bind(console);
      let lastST180 = 0;
      let lastV1591 = new Map();
      function gate(args, kind){
        try{
          const first = String(args?.[0] ?? '');
          if(first.includes('ST180: throttled frequent renderStartClassMode')){
            const t = Date.now();
            if(t - lastST180 < 8000){ metrics.st180Suppressed++; return true; }
            lastST180 = t;
          }
          if(first.includes('V15.9.1 start point UI updated')){
            const m = first.match(/updated:\s*([^\s]+)\s*->\s*(\d+)/);
            const key = m ? `${m[1]}:${m[2]}` : first;
            const t = Date.now();
            const prev = lastV1591.get(key) || 0;
            if(t - prev < 250){ metrics.v1591LogSuppressed++; return true; }
            lastV1591.set(key,t);
          }
        }catch(e){}
        return false;
      }
      console.log = function(){ if(gate(arguments,'log')) return; return oldLog.apply(console, arguments); };
      console.info = function(){ if(gate(arguments,'info')) return; return oldInfo.apply(console, arguments); };
      console.warn = function(){ if(gate(arguments,'warn')) return; return oldWarn.apply(console, arguments); };
      metrics.consoleGateInstalled = true;
      return true;
    }catch(e){ recordError('installConsoleGate',e); return false; }
  }

  function installSnapshotGate(){
    try{
      if(!window.ST150_SaveCore) return false;
      if(window.__V1519_SNAPSHOT_HOOK__) return true;
      window.__V1519_SNAPSHOT_HOOK__ = true;
      const core = window.ST150_SaveCore;
      const oldSnapshot = core.snapshot.bind(core);
      let lastAllowedByReason = Object.create(null);
      let lastPayloadHash = '';
      let lastPayloadAt = 0;
      const minGap = {
        'before-render': 60000,
        'before-save': 6000,
        'after-save': 2600,
        'auto-30s': 25000,
        'manual': 0,
        'before-unload': 0
      };
      function norm(reason){
        const r = String(reason || 'manual');
        if(r === 'before-unload') return 'beforeUnload';
        if(r === 'auto-30s') return 'auto30s';
        if(r === 'before-save') return 'beforeSave';
        if(r === 'after-save') return 'afterSave';
        if(r === 'before-render') return 'beforeRender';
        if(r === 'manual') return 'manual';
        return 'other';
      }
      function markAllowed(reason){
        const k = norm(reason); metrics.allowed[k] = (metrics.allowed[k]||0)+1;
        metrics.lastAllowedReason = reason; metrics.lastAllowedAt = now();
      }
      function markSuppressed(reason){
        if(reason === 'before-render') metrics.beforeRenderSuppressed++;
        else if(reason === 'before-save') metrics.beforeSaveSuppressed++;
        else if(reason === 'after-save') metrics.afterSaveSuppressed++;
        else metrics.duplicateSuppressed++;
        metrics.lastSuppressedReason = reason; metrics.lastSuppressedAt = now();
      }

      core.snapshot = function(reason='manual', force=false){
        try{
          reason = String(reason || 'manual');
          // 保護手動、離開頁面、強制備份：永遠放行。
          if(force || reason === 'manual' || reason === 'before-unload'){
            markAllowed(reason);
            return oldSnapshot(reason, force);
          }

          const t = Date.now();
          // before-render 是主要卡頓源：只保留很低頻診斷，不讓 UI 更新一直寫 snapshot。
          if(reason === 'before-render'){
            const last = lastAllowedByReason[reason] || 0;
            if(t - last < minGap[reason]){ markSuppressed(reason); return false; }
            lastAllowedByReason[reason] = t;
            markAllowed(reason);
            return oldSnapshot(reason, false);
          }

          // before-save 幾乎都會接 after-save，保守降頻，避免一次存檔寫兩份大 snapshot。
          if(reason === 'before-save'){
            const last = lastAllowedByReason[reason] || 0;
            if(t - last < minGap[reason]){ markSuppressed(reason); return false; }
            lastAllowedByReason[reason] = t;
            markAllowed(reason);
            return oldSnapshot(reason, false);
          }

          if(reason === 'after-save'){
            const last = lastAllowedByReason[reason] || 0;
            if(t - last < minGap[reason]){ markSuppressed(reason); return false; }
            // 若 state hash 沒變，也不要重複寫。
            let hash = '';
            try{ hash = core.hashState(core.currentPayload(reason)); }catch(e){}
            if(hash && hash === lastPayloadHash && t - lastPayloadAt < 15000){ markSuppressed(reason); return false; }
            lastPayloadHash = hash; lastPayloadAt = t;
            lastAllowedByReason[reason] = t;
            markAllowed(reason);
            return oldSnapshot(reason, false);
          }

          if(reason === 'auto-30s'){
            const last = lastAllowedByReason[reason] || 0;
            if(t - last < minGap[reason]){ markSuppressed(reason); return false; }
            lastAllowedByReason[reason] = t;
            markAllowed(reason);
            return oldSnapshot(reason, false);
          }

          // 其他模組診斷 snapshot：10 秒內同理由只留一筆。
          const last = lastAllowedByReason[reason] || 0;
          if(t - last < 10000){ markSuppressed(reason); return false; }
          lastAllowedByReason[reason] = t;
          markAllowed(reason);
          return oldSnapshot(reason, false);
        }catch(e){ recordError('snapshotGate',e); return oldSnapshot(reason, force); }
      };
      core.snapshot.__v1519Gate = true;
      metrics.snapshotHookInstalled = true;
      return true;
    }catch(e){ recordError('installSnapshotGate',e); return false; }
  }

  installConsoleGate();
  installSnapshotGate(); setTimeout(installSnapshotGate,500); setTimeout(installSnapshotGate,1600);

  function students(){ return Array.isArray(window.state?.students) ? window.state.students : []; }
  function studentByNameOrId(key){
    const s = String(key||'').trim();
    if(!s || s==='學生姓名') return null;
    return students().find(st=>st && (st.id===s || String(st.name||'').includes(s))) || null;
  }
  function layoutStatus(){
    return safe(()=>({
      app: !!document.querySelector('#app'),
      sc939Shell: !!document.querySelector('.sc939-shell'),
      sc939Layout: !!document.querySelector('.sc939-layout'),
      st106Shell: !!document.querySelector('.st106-shell'),
      st106Layout: !!document.querySelector('.st106-layout'),
      st106Left: !!document.querySelector('.st106-left'),
      st106Right: !!document.querySelector('.st106-right'),
      dataStudentCards: document.querySelectorAll('[data-student-id]').length
    }),{});
  }
  function probe(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const diagnosis = [];
    if(!metrics.snapshotHookInstalled) diagnosis.push('snapshot gate 尚未掛上，可能 ST150_SaveCore 尚未載入。');
    if(metrics.beforeRenderSuppressed > 0) diagnosis.push('before-render snapshot 已被壓制，UI 更新不會一直寫備份。');
    if(metrics.afterSaveSuppressed > 0 || metrics.beforeSaveSuppressed > 0) diagnosis.push('save snapshot 已降頻，連按 XP/點數時較不會卡。');
    if(metrics.st180Suppressed > 0) diagnosis.push('ST180 console spam 已降噪；若畫面仍卡，才需要繼續拆 render。');
    if(!diagnosis.length) diagnosis.push('V15.19 已載入，先操作 XP/禮物點數後再看 suppressed 計數。');
    const result = {
      version: VERSION,
      file: FILE,
      title: document.title,
      base: 'V15.18 Render Split Runtime',
      installedAt,
      student: st ? {id:st.id,name:st.name,points: safe(()=>window.getStudentPoints?.(st.id), window.state?.points?.[st.id])} : null,
      layout: layoutStatus(),
      metrics: {...metrics},
      st150Hook: !!window.ST150_SaveCore?.snapshot?.__v1519Gate,
      v1518: safe(()=>window.V15RenderRuntime?.metrics ? {...window.V15RenderRuntime.metrics} : null, null),
      diagnosis
    };
    console.log('V15.19 Snapshot Gate probe', result);
    return result;
  }
  function flushSnapshotNow(){
    const r = {};
    try{ r.xp = window.v1515FlushXpNow?.(); }catch(e){ r.xpError=String(e?.message||e); }
    try{ r.snapshot = window.ST150_SaveCore?.snapshot?.('manual-v1519', true); }catch(e){ r.snapshotError=String(e?.message||e); }
    r.metrics = {...metrics};
    console.log('V15.19 flush now', r);
    return r;
  }
  function resetMetrics(){
    Object.keys(metrics).forEach(k=>{
      if(typeof metrics[k] === 'number') metrics[k]=0;
    });
    metrics.allowed = {manual:0,beforeUnload:0,auto30s:0,afterSave:0,beforeSave:0,beforeRender:0,other:0};
    metrics.lastAllowedReason = metrics.lastAllowedAt = metrics.lastSuppressedReason = metrics.lastSuppressedAt = null;
    metrics.errors = [];
    console.log('V15.19 metrics reset');
    return {...metrics};
  }

  window.V15SnapshotGate = {version:VERSION,file:FILE,metrics,probe,flushSnapshotNow,resetMetrics};
  window.v1519SnapshotProbe = probe;
  window.v1519FlushSnapshotNow = flushSnapshotNow;
  window.v1519ResetMetrics = resetMetrics;

  console.info(`${VERSION} loaded. 檔名：${FILE}；可用：v1519SnapshotProbe('學生姓名') / v1519FlushSnapshotNow() / v1519ResetMetrics()`);
})();
