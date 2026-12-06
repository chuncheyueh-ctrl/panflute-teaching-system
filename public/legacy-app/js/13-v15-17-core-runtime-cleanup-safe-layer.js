/* =========================================================
   V15.17 CORE RUNTIME CLEANUP — SAFE LAYER
   Purpose: centralize diagnostics / event flow / safe flush.
   No layout rewrite. No renderStartClassMode replacement.
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.17 Core Runtime Cleanup';
  const FILE = 'index_v15_17_core_runtime_cleanup.html';
  const installedAt = new Date().toISOString();
  const metrics = {
    st180:0,
    st150BeforeRender:0,
    st150BeforeSave:0,
    st150AfterSave:0,
    st150Auto30:0,
    consoleHooked:false,
    events:0,
    errors:0,
    flushes:0,
    lastFlush:null,
    lastProbe:null
  };
  const lastLogs = [];
  const lastErrors = [];

  function keep(arr,item,n){ arr.push(item); while(arr.length>n) arr.shift(); }
  function now(){ return new Date().toISOString(); }
  function safe(fn, fallback){ try{return fn();}catch(e){ recordError('safe',e); return fallback; } }
  function recordError(where,e,extra){
    metrics.errors++;
    const item = {where, message:e && (e.message || String(e)), extra:extra||null, at:now()};
    keep(lastErrors,item,12);
    return item;
  }
  function installTitle(){
    safe(()=>{ document.title = '教學管理系統 V15.17 Core Runtime Cleanup'; });
    safe(()=>{
      const candidates = Array.from(document.querySelectorAll('.version,[data-version],.app-version,.sys-version'));
      candidates.forEach(el=>{ if(el && /V15\./.test(el.textContent||'')) el.textContent = VERSION; });
    });
  }
  installTitle(); setTimeout(installTitle,300); setTimeout(installTitle,1200);

  // Lightweight EventBus for future modules. Current modules are not forcibly migrated.
  const EventBus = window.V15EventBus || {
    handlers:{},
    on(type,fn){
      if(!this.handlers[type]) this.handlers[type]=[];
      this.handlers[type].push(fn);
      return ()=>{ this.handlers[type]=(this.handlers[type]||[]).filter(x=>x!==fn); };
    },
    emit(type,payload){
      metrics.events++;
      keep(lastLogs,{type,payload,at:now()},30);
      (this.handlers[type]||[]).forEach(fn=>{ try{fn(payload);}catch(e){recordError('event:'+type,e,payload);} });
    }
  };
  window.V15EventBus = EventBus;

  // Console monitor only: counts known noisy lines without changing behavior.
  function installConsoleMonitor(){
    if(window.__v1517ConsoleMonitorInstalled) return;
    window.__v1517ConsoleMonitorInstalled = true;
    const oldLog = console.log.bind(console);
    const oldWarn = console.warn.bind(console);
    function scan(args){
      try{
        const s = args.map(a=> typeof a==='string' ? a : '').join(' ');
        if(s.includes('ST180: throttled frequent renderStartClassMode')) metrics.st180++;
        if(s.includes('ST150 snapshot saved')){
          if(s.includes('(before-render)')) metrics.st150BeforeRender++;
          if(s.includes('(before-save)')) metrics.st150BeforeSave++;
          if(s.includes('(after-save)')) metrics.st150AfterSave++;
          if(s.includes('(auto-30s)')) metrics.st150Auto30++;
        }
      }catch(e){}
    }
    console.log = function(){ scan(Array.from(arguments)); return oldLog.apply(console,arguments); };
    console.warn = function(){ scan(Array.from(arguments)); return oldWarn.apply(console,arguments); };
    metrics.consoleHooked = true;
  }
  installConsoleMonitor();

  function students(){ return Array.isArray(window.state?.students) ? window.state.students : []; }
  function studentByNameOrId(key){
    const s = String(key||'').trim();
    if(!s || s==='學生姓名') return null;
    return students().find(st=>st && (st.id===s || String(st.name||'').includes(s))) || null;
  }
  function layoutStatus(){
    return safe(()=>({
      app: !!document.querySelector('#app'),
      shell: !!document.querySelector('.st106-shell'),
      layout: !!document.querySelector('.st106-layout'),
      left: !!document.querySelector('.st106-left'),
      right: !!document.querySelector('.st106-right'),
      oldLeftName: !!document.querySelector('.st106-start-left'),
      oldRightName: !!document.querySelector('.st106-start-right'),
      studentCards: document.querySelectorAll('[data-student-id]').length,
      st106Cards: document.querySelectorAll('.st106-card').length,
      st111Cards: document.querySelectorAll('.st111-card').length,
      abilityRows: document.querySelectorAll('.st111-ability-row').length
    }),{});
  }
  function modeStatus(){
    return {
      lexicalStartClassMode: safe(()=> typeof startClassMode !== 'undefined' ? !!startClassMode : null, null),
      windowStartClassMode: !!window.startClassMode,
      mirrorStartClassMode: !!window.__startClassMode,
      inferredStartClassMode: !!document.querySelector('.st106-shell,.st106-layout')
    };
  }
  function saveStatus(){
    return {
      dirtyMeta: window.state?.__dirtyMeta || null,
      lastGuardAt: window.state?.__lastGuardAt || null,
      lastOpenedAt: window.state?.__lastOpenedAt || null,
      hasV1515Flush: typeof window.v1515FlushXpNow === 'function',
      hasSaveState: typeof window.saveState === 'function',
      hasSaveAll: typeof window.saveAll === 'function'
    };
  }
  function diagnosisFor(layout, mode){
    const d=[];
    if(!layout.app) d.push('找不到 #app：主容器異常。');
    if(layout.oldLeftName || layout.oldRightName) d.push('偵測到舊版 .st106-start-left/right class，可能有舊 patch 殘留。');
    if(mode.inferredStartClassMode && (!layout.left || !layout.right)) d.push('開始上課版面缺少 .st106-left 或 .st106-right，可能會跑版。');
    if(metrics.st150BeforeRender>10) d.push('before-render snapshot 偏多：若操作卡頓，下一步應處理 snapshot/render loop。');
    if(metrics.st180>10) d.push('ST180 偏多：renderStartClassMode 仍被頻繁觸發，但本版不強行改 render，避免跑版。');
    if(!d.length) d.push('核心狀態看起來正常。');
    return d;
  }

  window.v1517CoreProbe = function(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const layout = layoutStatus();
    const mode = modeStatus();
    const result = {
      version: VERSION,
      file: FILE,
      title: document.title,
      base: 'V15.16 Ability Insight Instant UI',
      installedAt,
      student: st ? {id:st.id,name:st.name} : null,
      layout,
      mode,
      save: saveStatus(),
      metrics: {...metrics},
      lastLogs: [...lastLogs],
      lastErrors: [...lastErrors],
      stateKeys: safe(()=>Object.keys(window.state||{}),[]),
      diagnosis: diagnosisFor(layout,mode)
    };
    metrics.lastProbe = {at:now(), nameOrId:nameOrId||'', diagnosis:result.diagnosis};
    console.log('V15.17 Core Runtime probe', result);
    return result;
  };

  window.v1517FlushAll = function(){
    const started = performance.now();
    const result = {version:VERSION, at:now(), actions:[]};
    try{
      if(typeof window.v1515FlushXpNow === 'function'){
        result.actions.push({name:'v1515FlushXpNow', result:window.v1515FlushXpNow()});
      }
    }catch(e){ result.actions.push({name:'v1515FlushXpNow', error:recordError('v1515FlushXpNow',e)}); }
    try{
      if(typeof window.saveState === 'function'){
        const r = window.saveState('v1517FlushAll');
        result.actions.push({name:'saveState', result:r});
      }else if(typeof window.saveAll === 'function'){
        const r = window.saveAll('v1517FlushAll');
        result.actions.push({name:'saveAll', result:r});
      }
    }catch(e){ result.actions.push({name:'save', error:recordError('save',e)}); }
    result.ms = +(performance.now()-started).toFixed(2);
    metrics.flushes++;
    metrics.lastFlush = result;
    console.log('V15.17 flush all', result);
    return result;
  };

  window.v1517HealthCheck = function(nameOrId){
    const r = window.v1517CoreProbe(nameOrId);
    const ok = r.layout.app && (!r.mode.inferredStartClassMode || (r.layout.left && r.layout.right)) && !r.lastErrors.length;
    return {...r, ok};
  };

  window.V15Core = Object.assign(window.V15Core || {}, {
    version: VERSION,
    file: FILE,
    eventBus: EventBus,
    metrics,
    probe: window.v1517CoreProbe,
    flushAll: window.v1517FlushAll,
    healthCheck: window.v1517HealthCheck
  });

  console.info(`${VERSION} loaded. 檔名：${FILE}，可用：v1517CoreProbe('學生姓名') / v1517FlushAll() / v1517HealthCheck('學生姓名')`);
})();
