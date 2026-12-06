/* =========================================================
   V15.15 XP TRUE BATCH SAVE + DIAGNOSTIC PROBE
   基底：V15.14 Render Freeze Core / V15.12 Ultra XP UI
   目標：XP 按下去像禮物點數一樣先瞬間回饋，停止操作後才批次存檔。
   安全原則：不改開始上課版面、不改 CSS grid、不改禮物點數、不重寫 renderStartClassMode。
   ========================================================= */
(function(){
  const VERSION = 'V15.15 XP True Batch Save';
  const FILE = 'index_v15_15_xp_true_batch_save.html';
  const SAVE_DELAY = 2600;
  const MAX_WAIT = 6200;
  let pending = [];
  let saveTimer = null;
  let maxTimer = null;
  let firstPendingAt = 0;
  let isFlushing = false;
  let lastEvent = null;
  let lastFlush = null;
  let lastErrors = [];
  const metrics = {
    xpClicks:0,
    instantUiOk:0,
    instantUiFail:0,
    flushes:0,
    saveCalls:0,
    suppressedRenders:0,
    beforeRenderSnapshots:0,
    st180Logs:0,
    installedAt:new Date().toISOString()
  };

  function err(where,e,extra){
    const item = {where, message:e && (e.message || String(e)), extra:extra||null, at:new Date().toISOString()};
    lastErrors.push(item);
    if(lastErrors.length>12) lastErrors.shift();
    console.warn('V15.15 diagnostic error', item);
    return item;
  }

  function installTitle(){
    try{ document.title = '教學管理系統 V15.15 XP True Batch Save'; }catch(e){}
    try{ const v = document.querySelector('.version'); if(v) v.textContent = VERSION; }catch(e){}
  }
  installTitle();
  setTimeout(installTitle, 300);
  setTimeout(installTitle, 1200);

  function ensureArrays(){
    if(!window.state) window.state = {};
    if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
    if(!Array.isArray(state.activityLogs)) state.activityLogs = [];
  }
  function uid(){
    try{ if(typeof st106Id === 'function') return st106Id(); }catch(e){}
    try{ if(typeof makeId === 'function') return makeId(); }catch(e){}
    return 'xp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
  }
  function now(){
    try{ if(typeof st106NowText === 'function') return st106NowText(); }catch(e){}
    try{ if(typeof localIsoLikeString === 'function') return localIsoLikeString(); }catch(e){}
    return new Date().toISOString();
  }
  function students(){ return Array.isArray(window.state?.students) ? window.state.students : []; }
  function studentById(id){ return students().find(s=>s && s.id===id) || null; }
  function studentByNameOrId(key){
    const s = String(key||'').trim();
    return students().find(st=>st && (st.id===s || String(st.name||'').includes(s))) || null;
  }
  function typeList(){
    try{ if(typeof st106GrowthTypes === 'function') return st106GrowthTypes() || []; }catch(e){}
    try{ if(typeof growthTypes === 'function') return growthTypes() || []; }catch(e){}
    return [
      {id:'breath',name:'氣息',defaultXp:10,color:'#2fb37b'},
      {id:'tone',name:'音色',defaultXp:10,color:'#4b8df8'},
      {id:'rhythm',name:'節奏',defaultXp:10,color:'#f2a93b'},
      {id:'reading',name:'視譜',defaultXp:10,color:'#8b6cf6'},
      {id:'ensemble',name:'合奏',defaultXp:10,color:'#22a6b3'},
      {id:'attitude',name:'學習態度',defaultXp:10,color:'#d95f5f'},
      {id:'challenge',name:'挑戰精神',defaultXp:15,color:'#c0392b'},
      {id:'help',name:'幫助同學',defaultXp:15,color:'#d4a017'}
    ];
  }
  function findType(typeId){
    const key = String(typeId||'');
    const list = typeList();
    return list.find(x=>x && (x.id===key || x.name===key || String(x.label||'')===key)) ||
           list.find(x=>String(x.name||'').includes(key)) ||
           {id:key || 'xp', name:key || 'XP', defaultXp:10, color:'#7fc8a9'};
  }
  function colorOf(typeId){
    try{ if(typeof st106TypeColor === 'function') return st106TypeColor(typeId); }catch(e){}
    return findType(typeId).color || '#7fc8a9';
  }
  function xpTotal(studentId){
    ensureArrays();
    return state.growthLogs
      .filter(l=>l && l.studentId===studentId)
      .reduce((sum,l)=>sum + (Number(l.xp || l.points || 0) || 0), 0);
  }
  function getRemark(studentId){
    return document.getElementById(`st106Remark_${studentId}`)?.value?.trim()
      || document.getElementById(`startStudentRemark_${studentId}`)?.value?.trim()
      || '';
  }
  function cssEsc(s){
    try{ if(window.CSS && CSS.escape) return CSS.escape(String(s)); }catch(e){}
    return String(s).replace(/"/g,'\\"');
  }

  let lastButton = null;
  function rememberButton(ev){
    try{
      const btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if(!btn) return;
      const txt = btn.innerText || '';
      if(/\+\s*\d+/.test(txt) && /(氣息|音色|節奏|視譜|合奏|學習態度|挑戰精神|協助同學|幫助同學|自主練習|XP)/.test(txt)){
        lastButton = {button:btn, text:txt, at:performance.now()};
      }
    }catch(e){ err('rememberButton',e); }
  }
  document.addEventListener('pointerdown', rememberButton, true);
  document.addEventListener('click', rememberButton, true);

  function cardFor(studentId){
    try{
      const fresh = lastButton && (performance.now() - lastButton.at < 2200) ? lastButton.button : null;
      const fromBtn = fresh ? fresh.closest('.st106-card,.st111-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article,[data-student-id]') : null;
      if(fromBtn) return fromBtn;
      const byRemark = document.getElementById(`st106Remark_${studentId}`)?.closest('.st106-card,.st111-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article');
      if(byRemark) return byRemark;
      const dataNode = document.querySelector(`[data-student-id="${cssEsc(studentId)}"]`);
      return dataNode?.closest('.st106-card,.st111-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article,[data-student-id]') || null;
    }catch(e){ err('cardFor',e,{studentId}); return null; }
  }

  function updateXpDom(studentId, xp){
    const t0 = performance.now();
    const card = cardFor(studentId);
    const lv = Math.max(1, Math.floor(xp / 100) + 1);
    let changed = 0;
    try{
      if(card){
        const candidates = Array.from(card.querySelectorAll('.st106-xp,.start933-xp,.sc939-xp,.st111-stat,.st106-level,.start933-level,.sc939-level,[class*="xp"],[class*="level"],[class*="XP"]'));
        candidates.forEach(el=>{
          const txt = el.textContent || '';
          const cls = String(el.className || '');
          if(/XP|經驗|成長/.test(txt) || /xp/i.test(cls)){
            if(/\d/.test(txt)){
              const next = txt
                .replace(/(XP\s*[：:]?\s*)\d+/i, `$1${xp}`)
                .replace(/(經驗\s*[：:]?\s*)\d+/i, `$1${xp}`)
                .replace(/(成長\s*[：:]?\s*)\d+/i, `$1${xp}`);
              if(next !== txt){ el.textContent = next; changed++; }
            }else if(/xp/i.test(cls)){
              el.textContent = `XP：${xp}`; changed++;
            }
          }
          if(/LV|Lv|等級/.test(txt) || /level/i.test(cls)){
            const next = txt
              .replace(/(LV\s*|Lv\.?\s*)\d+/i, `$1${lv}`)
              .replace(/(等級\s*[：:]?\s*)\d+/i, `$1${lv}`);
            if(next !== txt){ el.textContent = next; changed++; }
          }
        });
        card.querySelectorAll('.st106-mini-fill,.start933-mini-fill,.sc939-mini-fill,.student-progress-fill,[class*="mini-fill"],[class*="progress-fill"]').forEach(bar=>{
          bar.style.width = `${Math.min(100, Math.max(0, xp % 100))}%`; changed++;
        });
        card.classList.add('v1515-xp-pulse');
        setTimeout(()=>card.classList.remove('v1515-xp-pulse'), 200);
      }
      const btn = lastButton && (performance.now() - lastButton.at < 2200) ? lastButton.button : null;
      if(btn){
        btn.classList.add('v1515-xp-hit');
        const old = btn.dataset.v1515OldText || btn.textContent;
        btn.dataset.v1515OldText = old;
        setTimeout(()=>{
          btn.classList.remove('v1515-xp-hit');
          if(btn.dataset.v1515OldText){ btn.textContent = btn.dataset.v1515OldText; delete btn.dataset.v1515OldText; }
        }, 190);
        changed++;
      }
    }catch(e){ err('updateXpDom',e,{studentId,xp}); }
    const ok = !!card && changed > 0;
    metrics[ok ? 'instantUiOk' : 'instantUiFail']++;
    return {ok, cardFound:!!card, changed, ms:+(performance.now()-t0).toFixed(2), xp, lv};
  }

  function installStyle(){
    if(document.getElementById('v1515-xp-batch-style')) return;
    const style = document.createElement('style');
    style.id = 'v1515-xp-batch-style';
    style.textContent = `.v1515-xp-hit{transform:translateY(1px) scale(.985)!important;filter:brightness(1.12)!important}.v1515-xp-pulse{box-shadow:0 0 0 4px rgba(127,200,169,.16)!important}`;
    document.head.appendChild(style);
  }
  installStyle();

  const originalLog = console.log.bind(console);
  if(!console.__v1515Counting){
    console.log = function(){
      try{
        const msg = Array.from(arguments).map(x=>String(x)).join(' ');
        if(msg.includes('ST150 snapshot saved') && msg.includes('(before-render)')) metrics.beforeRenderSnapshots++;
        if(msg.includes('ST180: throttled frequent renderStartClassMode')) metrics.st180Logs++;
      }catch(e){}
      return originalLog.apply(console, arguments);
    };
    console.__v1515Counting = true;
  }

  function scheduleFlush(){
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushPending, SAVE_DELAY);
    if(!maxTimer){
      maxTimer = setTimeout(flushPending, MAX_WAIT);
    }
  }

  function flushPending(){
    if(isFlushing) return;
    if(!pending.length) return;
    isFlushing = true;
    clearTimeout(saveTimer); saveTimer = null;
    clearTimeout(maxTimer); maxTimer = null;
    const batch = pending.splice(0);
    const t0 = performance.now();
    try{
      ensureArrays();
      const at = now();
      batch.forEach(ev=>{
        state.activityLogs.push({
          id: uid(),
          type:'growth',
          message:`${ev.studentName || '學生'} 成長 XP：${ev.typeName} +${ev.amount}`,
          meta:{studentId:ev.studentId,type:ev.typeId,xp:ev.amount,source:'v15.15_true_batch'},
          date: at
        });
      });
      try{ if(typeof markDirty === 'function') markDirty(`V15.15 XP true batch ${batch.length}`); }catch(e){ err('flush markDirty',e); }
      metrics.saveCalls++;
      try{ if(typeof saveState === 'function') saveState(); }catch(e){ err('flush saveState',e); }
      metrics.flushes++;
      lastFlush = {count:batch.length, ms:+(performance.now()-t0).toFixed(2), at:new Date().toISOString(), students:[...new Set(batch.map(x=>x.studentName || x.studentId))]};
      console.log(`V15.15 XP TRUE BATCH SAVE: ${batch.length} event(s), ${lastFlush.ms}ms`);
    }catch(e){ err('flushPending',e,{batch:batch.length}); }
    finally{ isFlushing = false; firstPendingAt = 0; window.__v1515XpBurst = false; }
  }

  function addXpBatch(studentId,typeId,xpOverride,feedbackOverride){
    const t0 = performance.now();
    ensureArrays();
    if(!studentId) return false;
    window.__v1515XpBurst = true;
    if(!firstPendingAt) firstPendingAt = Date.now();
    const st = studentById(studentId);
    const t = findType(typeId);
    const amount = Number(xpOverride ?? t.defaultXp ?? t.xp ?? 10) || 0;
    const type = t.id || typeId || 'xp';
    const typeName = t.name || t.label || type;
    const beforeXp = xpTotal(studentId);
    const log = {
      id: uid(),
      studentId,
      classId: btClassContext().classId || '',
      schoolId: btClassContext().schoolId || '',
      termId: btClassContext().termId || (typeof currentAcademicTermId === 'function' ? currentAcademicTermId() : ''),
      type,
      color: colorOf(type),
      xp: amount,
      feedback: feedbackOverride || getRemark(studentId) || `開始上課即時記錄：${typeName}`,
      date: now(),
      source: 'v15.15_xp_true_batch'
    };
    state.growthLogs.push(log);
    const afterXp = xpTotal(studentId);
    const ui = updateXpDom(studentId, afterXp);
    pending.push({studentId,typeId:type,typeName,amount,studentName:st?.name || '',at:new Date().toISOString()});
    metrics.xpClicks++;
    lastEvent = {studentId, studentName:st?.name || '', type, typeName, amount, beforeXp, afterXp, delta:afterXp-beforeXp, ui, pending:pending.length, ms:+(performance.now()-t0).toFixed(2), at:new Date().toISOString()};
    scheduleFlush();
    console.log(`V15.15 XP instant: ${st?.name || studentId} ${typeName} +${amount}, ${beforeXp}→${afterXp}, ui=${ui.ok}, pending=${pending.length}, ${lastEvent.ms}ms`);
    return {log, beforeXp, afterXp, ui, pending:pending.length, ms:lastEvent.ms};
  }

  window.st106AddXp = function(studentId,typeId){ return addXpBatch(studentId,typeId); };
  window.startClassAddXp = function(studentId,type,xp){ return addXpBatch(studentId,type,xp); };
  window.quickAddGrowthXp = function(studentId,type='participation',xp=5){ return addXpBatch(studentId,type,xp,'開始上課加分'); };
  window.quickGrowthLog = function(studentId,type,xp){ return addXpBatch(studentId,type,xp); };
  window.addGrowthLog = function(studentId,type,xp,feedback){ return addXpBatch(studentId,type,xp,feedback); };
  try{
    if(typeof ST1062_StudentActions !== 'undefined' && ST1062_StudentActions){
      ST1062_StudentActions.addXp = function(studentId,typeId){ return addXpBatch(studentId,typeId); };
    }
  }catch(e){ err('ST1062 override',e); }

  window.v1515XpProbe = function(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const card = st ? cardFor(st.id) : null;
    const diagnosis = [];
    if(!st) diagnosis.push('找不到學生：請確認姓名或 ID。');
    if(st && !card) diagnosis.push('找不到目前學生卡片：可能不在開始上課畫面，或卡片 DOM class 改變。');
    if(lastEvent && lastEvent.delta <= 0) diagnosis.push('XP delta 沒增加：growthLogs 可能沒有正確寫入或 studentId 不一致。');
    if(metrics.saveCalls > metrics.flushes + 1) diagnosis.push('saveCalls 異常偏高：可能仍有舊版 XP save 入口被觸發。');
    if(metrics.beforeRenderSnapshots > 5) diagnosis.push('before-render snapshot 仍偏多：可能還有 render loop。');
    if(metrics.st180Logs > 5) diagnosis.push('ST180 仍偏多：renderStartClassMode 仍頻繁被觸發。');
    if(pending.length > 0) diagnosis.push(`目前還有 ${pending.length} 筆 XP 等待批次儲存，這是正常的；停止操作約 ${SAVE_DELAY}ms 後會存。`);
    const result = {
      version: VERSION,
      file: FILE,
      title: document.title,
      saveDelayMs: SAVE_DELAY,
      maxWaitMs: MAX_WAIT,
      pendingEvents: pending.length,
      pendingSummary: pending.map(x=>({student:x.studentName||x.studentId,type:x.typeName,amount:x.amount,at:x.at})).slice(-12),
      lastEvent,
      lastFlush,
      metrics:{...metrics},
      student: st ? {id:st.id,name:st.name,xp:xpTotal(st.id),cardFound:!!card,cardText:card ? (card.innerText||'').slice(0,220) : ''} : null,
      layout:{
        app:!!document.querySelector('#app'),
        st106Layout:!!document.querySelector('.st106-layout'),
        left:!!document.querySelector('.st106-left'),
        right:!!document.querySelector('.st106-right'),
        cards:document.querySelectorAll('.st106-card,.st111-card,[data-student-id]').length
      },
      recentGrowthLogs:Array.isArray(window.state?.growthLogs) ? state.growthLogs.slice(-5) : [],
      recentActivityLogs:Array.isArray(window.state?.activityLogs) ? state.activityLogs.slice(-5) : [],
      diagnosis: diagnosis.length ? diagnosis : ['目前未偵測到明顯錯誤。重點觀察：連按 XP 時 pendingEvents 會增加；停止後只出現一次 TRUE BATCH SAVE。'],
      lastErrors:lastErrors.slice()
    };
    console.log('V15.15 XP True Batch probe', result);
    return result;
  };

  window.v1515FlushXpNow = function(){ flushPending(); return window.v1515XpProbe(); };

  console.info(`${VERSION} loaded. 檔名：${FILE}，可用：v1515XpProbe('學生姓名') / v1515FlushXpNow()`);
})();
