/* =========================================================
   V15.20 RUNTIME LAYER STABLE
   基底：V15.19 Snapshot Gate Runtime
   原則：不動既有功能、不改開始上課版面、不重寫 renderStartClassMode。
   目的：建立 Runtime Layer 門面與診斷層，並修正左上角版本字樣被舊腳本覆寫的問題。
   ========================================================= */
(function(){
  const VERSION = 'V15.26.1 Magic Insight Binding';
  const FILE = 'index_v15_20_1_emergency_restore_runtime_stable.html';
  const BASE = 'V15.19 Snapshot Gate Runtime';
  const installedAt = new Date().toISOString();
  const metrics = {
    titleCorrections: 0,
    versionCorrections: 0,
    logoChecks: 0,
    probeCalls: 0,
    flushCalls: 0,
    healthChecks: 0,
    lastTitleFixAt: null,
    lastVersionFixAt: null,
    lastEventAt: null,
    errors: []
  };

  function safe(fn, fallback=null){ try{ return fn(); }catch(e){ metrics.errors.push({at:new Date().toISOString(), message:String(e?.message||e)}); return fallback; } }
  function now(){ return new Date().toISOString(); }

  function findStudent(nameOrId){
    const key = String(nameOrId || '').trim();
    const students = Array.isArray(window.state?.students) ? window.state.students : [];
    if(!key){
      // 嘗試抓開始上課畫面第一張學生卡。
      const card = document.querySelector('[data-student-id]');
      const id = card?.dataset?.studentId || card?.getAttribute?.('data-student-id');
      if(id) return students.find(s=>s && s.id===id) || {id, name:'目前畫面學生'};
      return null;
    }
    return students.find(s => s && (String(s.id)===key || String(s.name||'').includes(key))) || null;
  }

  function getLayout(){
    return safe(()=>({
      app: !!document.querySelector('#app'),
      shell: !!document.querySelector('.st106-shell'),
      layout: !!document.querySelector('.st106-layout'),
      left: !!document.querySelector('.st106-left'),
      students: !!document.querySelector('.st106-students'),
      right: !!document.querySelector('.st106-right'),
      cards: document.querySelectorAll('[data-student-id]').length,
      st106Cards: document.querySelectorAll('.st106-card').length,
      st111Cards: document.querySelectorAll('.st111-card').length
    }),{});
  }

  function applyVersionLabels(force=false){
    const targetTitle = '教學管理系統 ' + VERSION;
    safe(()=>{
      if(force || document.title !== targetTitle){
        document.title = targetTitle;
        metrics.titleCorrections++;
        metrics.lastTitleFixAt = now();
      }
    });
    safe(()=>{
      const nodes = Array.from(document.querySelectorAll('.version,[data-version],.app-version,.sys-version'));
      nodes.forEach(node=>{
        if(force || node.textContent.trim() !== VERSION){
          node.textContent = VERSION;
          node.dataset.v1520VersionLocked = '1';
          metrics.versionCorrections++;
          metrics.lastVersionFixAt = now();
        }
      });
    });
    safe(()=>{
      const logo = document.querySelector('#logoTitle');
      if(logo && !logo.textContent.includes('教學管理系統')){
        logo.textContent = '🎵 教學管理系統';
      }
      metrics.logoChecks++;
    });
  }

  function installVersionGuard(){
    if(window.__V1520_VERSION_GUARD__) return;
    window.__V1520_VERSION_GUARD__ = true;
    applyVersionLabels(true);
    // 舊版腳本有 setTimeout(setTitles)，會延遲把版本字樣改回舊版；用低成本守門修正。
    const schedule = [0,100,300,800,1500,3000,6000,10000];
    schedule.forEach(ms=>setTimeout(()=>applyVersionLabels(false), ms));
    setInterval(()=>applyVersionLabels(false), 4000);
    safe(()=>{
      const obs = new MutationObserver(()=>applyVersionLabels(false));
      obs.observe(document.documentElement, {childList:true, subtree:true, characterData:true});
    });
  }

  // Runtime layer：只建立門面，不強改現有功能，避免破壞既有模組。
  const Runtime = window.V15RuntimeLayer = window.V15RuntimeLayer || {};
  Runtime.version = VERSION;
  Runtime.file = FILE;
  Runtime.base = BASE;
  Runtime.installedAt = installedAt;
  Runtime.metrics = metrics;

  Runtime.EventBus = Runtime.EventBus || {
    events: [],
    emit(type, payload={}){
      const item = {type, payload, at:now()};
      this.events.push(item);
      if(this.events.length > 120) this.events.shift();
      metrics.lastEventAt = item.at;
      return item;
    },
    recent(n=10){ return this.events.slice(-n); }
  };

  Runtime.XPEngine = {
    name:'XP Engine',
    probe(nameOrId){ return safe(()=>window.v1515XpProbe?.(nameOrId) || window.v1512XpProbe?.(nameOrId), null); },
    flush(){ return safe(()=>window.v1515FlushXpNow?.(), null); }
  };
  Runtime.AbilityEngine = {
    name:'Ability Engine',
    probe(nameOrId){ return safe(()=>window.v1516AbilityProbe?.(nameOrId), null); },
    refresh(nameOrId){ return safe(()=>window.v1518RefreshAbilityNow?.(nameOrId) || window.v1516RefreshAbilityNow?.(nameOrId), null); }
  };
  Runtime.SnapshotEngine = {
    name:'Snapshot Engine',
    probe(nameOrId){ return safe(()=>window.v1519SnapshotProbe?.(nameOrId), null); },
    flush(){ return safe(()=>window.v1519FlushSnapshotNow?.(), null); },
    reset(){ return safe(()=>window.v1519ResetMetrics?.(), null); }
  };
  Runtime.RenderEngine = {
    name:'StartClass Render Engine',
    probe(nameOrId){ return safe(()=>window.v1518RenderProbe?.(nameOrId), null); },
    run(){ return safe(()=>window.v1518RunStartRenderNow?.(), null); }
  };
  Runtime.PointEngine = {
    name:'Point Engine',
    probe(nameOrId){ return safe(()=>window.v1510PointLogicProbe?.(nameOrId) || window.v155PointProbe?.(nameOrId), null); }
  };

  function probe(nameOrId){
    metrics.probeCalls++;
    applyVersionLabels(false);
    const st = findStudent(nameOrId);
    const result = {
      version: VERSION,
      file: FILE,
      base: BASE,
      installedAt,
      title: document.title,
      sidebarVersion: safe(()=>document.querySelector('.version')?.textContent?.trim(), ''),
      startClassMode: !!(window.startClassMode || document.body.classList.contains('start-class-mode')),
      layout: getLayout(),
      student: st ? {id:st.id, name:st.name, points:safe(()=>window.getStudentPoints?.(st.id), window.state?.points?.[st.id])} : null,
      layers: {
        xp: !!(window.v1515XpProbe || window.v1512XpProbe),
        ability: !!window.v1516AbilityProbe,
        snapshot: !!window.v1519SnapshotProbe,
        render: !!window.v1518RenderProbe,
        points: !!(window.v1510PointLogicProbe || window.v155PointProbe),
        firebaseHint: !!(window.firebase || window.firebaseConfig || window.FIREBASE_CONFIG || window.cloudSync)
      },
      metrics:{...metrics},
      recentEvents: Runtime.EventBus.recent(6),
      diagnosis: []
    };
    if(result.title !== '教學管理系統 ' + VERSION) result.diagnosis.push('document.title 仍被舊腳本覆寫。');
    if(result.sidebarVersion !== VERSION) result.diagnosis.push('左上角版本字樣仍被舊腳本覆寫。');
    if(!result.layout.app) result.diagnosis.push('找不到 #app。');
    if(result.startClassMode && !result.layout.layout) result.diagnosis.push('開始上課模式中找不到 .st106-layout，可能版面結構異常。');
    if(!result.diagnosis.length) result.diagnosis.push('V15.20 Runtime Layer 正常：版本守門、核心門面與診斷層已載入。');
    Runtime.EventBus.emit('probe:v1520', {student: result.student?.name || null});
    console.log('V15.20 Runtime Layer probe', result);
    return result;
  }

  function versionProbe(){
    applyVersionLabels(false);
    const result = {
      version: VERSION,
      expectedTitle: '教學管理系統 ' + VERSION,
      actualTitle: document.title,
      sidebarVersion: safe(()=>document.querySelector('.version')?.textContent?.trim(), ''),
      corrections: {
        title: metrics.titleCorrections,
        version: metrics.versionCorrections,
        lastTitleFixAt: metrics.lastTitleFixAt,
        lastVersionFixAt: metrics.lastVersionFixAt
      },
      ok: document.title === '教學管理系統 ' + VERSION && safe(()=>document.querySelector('.version')?.textContent?.trim(), '') === VERSION
    };
    console.log('V15.20 Version probe', result);
    return result;
  }

  function flushAll(){
    metrics.flushCalls++;
    const t0 = performance.now();
    const result = {
      xp: Runtime.XPEngine.flush(),
      snapshot: Runtime.SnapshotEngine.flush(),
      ms: +(performance.now()-t0).toFixed(2),
      at:now()
    };
    Runtime.EventBus.emit('flush:v1520', result);
    console.log('V15.20 flush all', result);
    return result;
  }

  function healthCheck(nameOrId){
    metrics.healthChecks++;
    const st = findStudent(nameOrId);
    const result = probe(nameOrId);
    result.health = {
      studentFound: !!st,
      versionStable: result.title === '教學管理系統 ' + VERSION && result.sidebarVersion === VERSION,
      storageGate: !!window.V15SnapshotGate,
      eventBus: !!Runtime.EventBus,
      queues: {
        xpProbe: !!Runtime.XPEngine.probe,
        snapshotFlush: !!Runtime.SnapshotEngine.flush,
        renderProbe: !!Runtime.RenderEngine.probe,
        abilityProbe: !!Runtime.AbilityEngine.probe
      }
    };
    console.log('V15.20 health check', result);
    return result;
  }

  installVersionGuard();

  window.v1520RuntimeProbe = probe;
  window.v1520VersionProbe = versionProbe;
  window.v1520FlushAll = flushAll;
  window.v1520HealthCheck = healthCheck;

  console.info(`${VERSION} loaded. 檔名：${FILE}；可用：v1520RuntimeProbe('學生姓名') / v1520VersionProbe() / v1520FlushAll() / v1520HealthCheck('學生姓名')`);
})();
