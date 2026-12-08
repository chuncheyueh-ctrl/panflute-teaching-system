/* =========================================================
   V15.26.7 FEEDBACK DOUBLE APPLY GUARD
   Base: V15.26.6 Snapshot Quota Guard
   目的：防止成長亮點／快捷評語一次點擊造成 XP 寫入兩次，並強化 localStorage snapshot quota 保護。
   不動：點名、路由、開始上課、魔法系統 UI。
   ========================================================= */
(function(){
  const VERSION = 'V15.26.7 Feedback Double Apply Guard';
  const FILE = 'index_v15_26_7_feedback_double_apply_guard.html';
  if(window.__V15267_FEEDBACK_DOUBLE_APPLY_GUARD__) return;
  window.__V15267_FEEDBACK_DOUBLE_APPLY_GUARD__ = true;

  const metrics = {
    installedAt: new Date().toISOString(),
    dedupeRuns: 0,
    growthDuplicatesRemoved: 0,
    activityDuplicatesRemoved: 0,
    snapshotQuotaTraps: 0,
    setItemRetries: 0,
    snapshotKeysRemoved: 0,
    clickTraces: [],
    lastDedupe: null,
    lastClickTrace: null,
    lastQuotaError: null
  };

  function now(){ return new Date().toISOString(); }
  function arr(x){ return Array.isArray(x) ? x : []; }
  function norm(s){ return String(s ?? '').trim().replace(/\s+/g,' '); }
  function getState(){
    try{
      if(window.state && typeof window.state === 'object') return window.state;
      if(typeof state !== 'undefined' && state && typeof state === 'object') return state;
    }catch(e){}
    return null;
  }
  function students(){ return arr(getState()?.students || window.students || window.appState?.students); }
  function findStudent(nameOrId){
    const q = norm(nameOrId);
    if(!q) return null;
    return students().find(s => norm(s.id)===q || norm(s.name || s.studentName)===q) || null;
  }
  function parseTime(t){
    const n = Date.parse(t || '');
    return Number.isFinite(n) ? n : 0;
  }
  function logKey(l){
    return [
      norm(l?.studentId),
      norm(l?.presetId || ''),
      norm(l?.feedback || l?.text || l?.note || ''),
      norm(l?.type || l?.category || l?.cat || ''),
      String(Number(l?.xp ?? l?.points ?? 0) || 0)
    ].join('||');
  }
  function isRecentDuplicate(a,b,windowMs=3500){
    if(!a || !b) return false;
    if(logKey(a) !== logKey(b)) return false;
    const ta = parseTime(a.createdAt || a.date || a.at);
    const tb = parseTime(b.createdAt || b.date || b.at);
    if(!ta || !tb) return true; // 沒時間戳但 key 相同，視為疑似重複
    return Math.abs(ta - tb) <= windowMs;
  }
  function refreshStudent(idOrName){
    const st = findStudent(idOrName) || (idOrName ? {id:idOrName,name:idOrName} : null);
    const id = st?.id || idOrName;
    try{ window.MagicInsightRefresh?.(id); }catch(e){}
    try{ window.InsightRefreshProbe?.(id); }catch(e){}
    try{ window.v1518RefreshAbilityNow?.(id); }catch(e){}
    try{ window.v1516RefreshAbilityNow?.(id); }catch(e){}
  }
  function safeFlush(){
    try{ window.v1520FlushAll?.(); }catch(e){}
    try{ window.v1515FlushXpNow?.(); }catch(e){}
  }

  function dedupeGrowthLogs(reason='manual'){
    metrics.dedupeRuns++;
    const st = getState();
    const beforeGrowth = arr(st?.growthLogs).length;
    const beforeActivity = arr(st?.activityLogs).length;
    const removed = [];
    const touchedStudents = new Set();

    if(st && Array.isArray(st.growthLogs)){
      /* 2026-12-09：原本每一筆都跟前面全部比一次（n²），紀錄一多，按一下按鈕要卡好幾秒。
         改成用 key 分組，只跟「同一個 key」的紀錄比時間，結果完全一樣。 */
      const keep = [];
      const seen = new Map();
      for(const log of st.growthLogs){
        const k = log ? logKey(log) : '';
        const t = log ? parseTime(log.createdAt || log.date || log.at) : 0;
        const times = seen.get(k);
        const isDup = !!log && !!times && times.some(pt => !t || !pt || Math.abs(t - pt) <= 3500);
        if(!isDup && log){ if(times) times.push(t); else seen.set(k, [t]); }
        if(isDup){
          removed.push(log);
          if(log?.studentId) touchedStudents.add(String(log.studentId));
        }else{
          keep.push(log);
        }
      }
      if(keep.length !== st.growthLogs.length){
        st.growthLogs.splice(0, st.growthLogs.length, ...keep);
      }
    }

    if(st && Array.isArray(st.activityLogs)){
      const keep = [];
      const isGrowthAct = x => norm(x?.type)==='growth' || /XP|成長|魔法|\+\d+/.test(norm(x?.text));
      const seenAct = new Map();
      for(const log of st.activityLogs){
        if(!isGrowthAct(log)){ keep.push(log); continue; }
        const key = [norm(log.studentId), norm(log.text), norm(log.type), norm(log.classId)].join('||');
        const t = parseTime(log.date || log.createdAt || log.at);
        const times = seenAct.get(key);
        const dup = !!times && times.some(pt => !t || !pt || Math.abs(t-pt) <= 3500);
        if(!dup){ if(times) times.push(t); else seenAct.set(key, [t]); }
        if(dup){
          metrics.activityDuplicatesRemoved++;
          if(log?.studentId) touchedStudents.add(String(log.studentId));
        }else keep.push(log);
      }
      if(keep.length !== st.activityLogs.length){
        st.activityLogs.splice(0, st.activityLogs.length, ...keep);
      }
    }

    const removedCount = beforeGrowth - arr(st?.growthLogs).length;
    metrics.growthDuplicatesRemoved += Math.max(0, removedCount);
    metrics.lastDedupe = {
      at: now(), reason,
      beforeGrowth, afterGrowth: arr(st?.growthLogs).length,
      removedGrowth: Math.max(0, removedCount),
      beforeActivity, afterActivity: arr(st?.activityLogs).length,
      touchedStudents: Array.from(touchedStudents).slice(0,20),
      removedSample: removed.slice(0,5)
    };
    Array.from(touchedStudents).forEach(refreshStudent);
    if(removedCount > 0) safeFlush();
    return {version:VERSION, ...metrics.lastDedupe};
  }

  // 監看成長評語點擊，用於 trace；真正防重以 dedupe 為主，不阻擋原本功能。
  document.addEventListener('click', function(ev){
    const target = ev.target?.closest?.('.st140-chip,[data-preset-id],[data-feedback-preset],button');
    if(!target) return;
    const txt = norm(target.innerText || target.textContent || '');
    if(!(/XP|魔法|視譜|氣息|定心|共鳴|時間|符文|風之|靈魂|星辰|成長|亮點/.test(txt))) return;
    const trace = {
      at: now(),
      text: txt.slice(0,80),
      presetId: target.dataset?.presetId || target.dataset?.feedbackPreset || '',
      cat: target.dataset?.cat || target.dataset?.type || '',
      targetClass: String(target.className || '').slice(0,120),
      growthCount: arr(getState()?.growthLogs).length,
      activityCount: arr(getState()?.activityLogs).length
    };
    metrics.clickTraces.push(trace);
    metrics.clickTraces = metrics.clickTraces.slice(-20);
    metrics.lastClickTrace = trace;
    setTimeout(()=>dedupeGrowthLogs('post-click-120ms'), 120);
    setTimeout(()=>dedupeGrowthLogs('post-click-900ms'), 900);
  }, true);

  ['input','change'].forEach(type=>{
    document.addEventListener(type, function(ev){
      if(ev.target?.id?.startsWith?.('st106Remark_')){
        setTimeout(()=>dedupeGrowthLogs('remark-'+type), 80);
        setTimeout(()=>dedupeGrowthLogs('remark-'+type+'-late'), 800);
      }
    }, true);
  });

  function wrapFunction(name){
    try{
      const old = window[name] || (typeof globalThis[name] === 'function' ? globalThis[name] : null);
      if(typeof old !== 'function' || old.__v15267DoubleGuard) return false;
      const wrapped = function(){
        const before = arr(getState()?.growthLogs).length;
        const result = old.apply(this, arguments);
        setTimeout(()=>dedupeGrowthLogs(name+'-after-80ms'),80);
        setTimeout(()=>dedupeGrowthLogs(name+'-after-900ms'),900);
        return result;
      };
      wrapped.__v15267DoubleGuard = true;
      wrapped.__original = old;
      window[name] = wrapped;
      try{ globalThis[name] = wrapped; }catch(e){}
      return true;
    }catch(e){ return false; }
  }

  const wrappedFns = [
    'ApplyFeedbackTest','ApplyFeedbackFullTest','InsightApplyProbe',
    'RuntimeWriteProbe','quickAddGrowthXp','startClassAddXp',
    'v1515SetPointByName','v1515FlushXpNow'
  ].filter(wrapFunction);

  // localStorage snapshot quota final guard：直接攔截所有 ST150_SNAPSHOT_ setItem。
  function snapshotKeys(){
    try{ return Object.keys(localStorage).filter(k=>String(k).startsWith('ST150_SNAPSHOT_')).sort(); }
    catch(e){ return []; }
  }
  function storageEstimate(){
    let total=0, snap=0, snapBytes=0;
    try{
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i); const v=localStorage.getItem(k)||'';
        const b=(String(k).length+String(v).length)*2; total+=b;
        if(String(k).startsWith('ST150_SNAPSHOT_')){ snap++; snapBytes+=b; }
      }
    }catch(e){}
    return {totalMB:+(total/1024/1024).toFixed(2), snapshotCount:snap, snapshotMB:+(snapBytes/1024/1024).toFixed(2)};
  }
  function cleanupSnapshots(keep=1){
    let removed=0;
    try{ window.BTBackupStore?.freeLegacyLocalCopies(); }catch(e){}
    try{
      const keys=snapshotKeys();
      const latest=localStorage.getItem('ST150_LATEST_SNAPSHOT');
      const keepSet=new Set(keep>0 ? keys.slice(-keep) : []);
      if(latest) keepSet.add(latest);
      for(const k of keys){
        if(!keepSet.has(k) && !window.BTBackupStore?.isMigrating()){ localStorage.removeItem(k); removed++; }
      }
      metrics.snapshotKeysRemoved += removed;
    }catch(e){}
    return {removed, keys:snapshotKeys().slice(-5), estimate:storageEstimate()};
  }
  try{
    const proto = Storage.prototype;
    if(!proto.setItem.__v15267QuotaGuard){
      const oldSetItem = proto.setItem;
      proto.setItem = function(key, value){
        const k = String(key || '');
        if(k.startsWith('ST150_SNAPSHOT_')) cleanupSnapshots(0);
        try{
          return oldSetItem.call(this, key, value);
        }catch(e){
          const msg = String(e?.name || '') + ' ' + String(e?.message || e || '');
          if(/QuotaExceeded|quota|exceeded/i.test(msg)){
            metrics.snapshotQuotaTraps++;
            metrics.lastQuotaError = {at:now(), key:k, message:msg, estimate:storageEstimate()};
            cleanupSnapshots(0);
            metrics.setItemRetries++;
            if(k.startsWith('ST150_SNAPSHOT_')){
              // 背景 snapshot 不值得讓整個流程炸掉，直接略過。
              console.warn('V15.26.7 skipped oversized snapshot', metrics.lastQuotaError);
              return undefined;
            }
            return oldSetItem.call(this, key, value);
          }
          throw e;
        }
      };
      proto.setItem.__v15267QuotaGuard = true;
      proto.setItem.__original = oldSetItem;
    }
  }catch(e){}

  // 探針
  window.FeedbackDoubleProbe = function(name){
    const st = findStudent(name);
    const all = arr(getState()?.growthLogs);
    const logs = st ? all.filter(l=>norm(l.studentId)===norm(st.id)) : all;
    const pairs = [];
    for(let i=Math.max(0,logs.length-30); i<logs.length; i++){
      for(let j=i+1; j<logs.length; j++){
        if(isRecentDuplicate(logs[i], logs[j])) pairs.push({a:logs[i], b:logs[j]});
      }
    }
    const cleanup = dedupeGrowthLogs('FeedbackDoubleProbe');
    const result = {version:VERSION, student:st?{id:st.id,name:st.name||st.studentName}:null, recentCount:logs.length, duplicatePairs:pairs.slice(0,8), cleanup, metrics:{...metrics}};
    console.log('V15.26.7 FeedbackDoubleProbe', result);
    return result;
  };

  window.FeedbackClickTraceProbe = function(name){
    const st = findStudent(name);
    const result = {version:VERSION, student:st?{id:st.id,name:st.name||st.studentName}:null, traces:metrics.clickTraces.slice(-10), lastClickTrace:metrics.lastClickTrace, metrics:{...metrics}};
    console.log('V15.26.7 FeedbackClickTraceProbe', result);
    return result;
  };

  window.ST150QuotaProbe = function(){
    const result = {version:VERSION, estimate:storageEstimate(), snapshotKeys:snapshotKeys().slice(-8), latest:localStorage.getItem('ST150_LATEST_SNAPSHOT'), metrics:{...metrics}};
    console.log('V15.26.7 ST150QuotaProbe', result);
    return result;
  };

  window.ST150QuotaCleanupNow = function(keep=0){
    const result = cleanupSnapshots(Number(keep)||0);
    console.log('V15.26.7 ST150QuotaCleanupNow', result);
    return result;
  };

  window.FeedbackGuardHealthProbe = function(name){
    const result = {
      version:VERSION,
      wrappedFns,
      double: window.FeedbackDoubleProbe(name),
      quota: window.ST150QuotaProbe(),
      click: window.FeedbackClickTraceProbe(name)
    };
    console.log('V15.26.7 FeedbackGuardHealthProbe', result);
    return result;
  };

  cleanupSnapshots(1);
  window.__dedupeGrowthLogs = dedupeGrowthLogs; /* 給測試用 */
  setTimeout(()=>dedupeGrowthLogs('startup'), 1000);
  console.info(`${VERSION} loaded. 可用：FeedbackDoubleProbe('學生姓名') / FeedbackClickTraceProbe('學生姓名') / ST150QuotaProbe() / ST150QuotaCleanupNow(0) / FeedbackGuardHealthProbe('學生姓名')`, {wrappedFns, metrics});
})();
