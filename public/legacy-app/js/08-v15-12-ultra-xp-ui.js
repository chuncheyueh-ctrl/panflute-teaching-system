/* =========================================================
   V15.12 ULTRA XP UI
   範圍：只優化魔法 XP 按鈕手感，不改版面、不碰禮物點數。

   核心策略：
   1. 點擊瞬間先更新目前卡片 DOM（不等 render）。
   2. growthLogs 立即寫入，確保資料不遺失。
   3. activityLogs / saveState 延遲批次處理。
   4. 不呼叫 renderStartClassMode()，避免整頁重繪造成卡頓。
   ========================================================= */
(function(){
  const VERSION = 'V15.12 Ultra XP UI';
  const SAVE_DELAY = 900;
  let saveTimer = null;
  let pending = [];
  let lastButton = null;
  let lastEvent = null;

  function ensureArrays(){
    if(!window.state) window.state = {};
    if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
    if(!Array.isArray(state.activityLogs)) state.activityLogs = [];
  }
  function uid(){
    try{ if(typeof st106Id === 'function') return st106Id(); }catch(e){}
    try{ if(typeof makeId === 'function') return makeId(); }catch(e){}
    return 'uxp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
  }
  function now(){
    try{ if(typeof st106NowText === 'function') return st106NowText(); }catch(e){}
    try{ if(typeof localIsoLikeString === 'function') return localIsoLikeString(); }catch(e){}
    return new Date().toISOString();
  }
  function students(){ return Array.isArray(window.state?.students) ? window.state.students : []; }
  function studentById(id){ return students().find(s => s && s.id === id) || null; }
  function studentByNameOrId(key){
    const s = String(key || '').trim();
    return students().find(st => st && (st.id === s || String(st.name || '').includes(s))) || null;
  }
  function typeList(){
    try{ if(typeof st106GrowthTypes === 'function') return st106GrowthTypes() || []; }catch(e){}
    return [
      {id:'breath',name:'氣息',defaultXp:10,color:'#2fb37b'},
      {id:'tone',name:'音色',defaultXp:10,color:'#4b8df8'},
      {id:'rhythm',name:'節奏',defaultXp:10,color:'#f2a93b'},
      {id:'score',name:'視譜',defaultXp:10,color:'#7c5cff'},
      {id:'ensemble',name:'合奏',defaultXp:10,color:'#22a6b3'},
      {id:'attitude',name:'學習態度',defaultXp:10,color:'#d95f5f'},
      {id:'challenge',name:'挑戰精神',defaultXp:15,color:'#c0392b'}
    ];
  }
  function findType(typeId){
    const list = typeList();
    return list.find(x => x && (x.id === typeId || x.name === typeId || String(x.label||'') === String(typeId))) ||
           list.find(x => String(x.name||'').includes(String(typeId||''))) ||
           {id:typeId || 'xp', name:typeId || 'XP', defaultXp:10, color:'#7fc8a9'};
  }
  function colorOf(typeId){
    try{ if(typeof st106TypeColor === 'function') return st106TypeColor(typeId); }catch(e){}
    return findType(typeId).color || '#7fc8a9';
  }
  function xpTotal(studentId){
    return (window.state?.growthLogs || [])
      .filter(l => l && l.studentId === studentId)
      .reduce((sum,l)=>sum + (Number(l.xp || l.points || 0) || 0), 0);
  }
  function cssEsc(s){
    try{ if(window.CSS && CSS.escape) return CSS.escape(String(s)); }catch(e){}
    return String(s).replace(/"/g,'\\"');
  }
  function rememberButton(ev){
    const btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if(!btn) return;
    const txt = btn.innerText || '';
    if(/\+\s*\d+/.test(txt) && /(氣息|音色|節奏|視譜|合奏|學習態度|挑戰精神|協助同學|自主練習|XP)/.test(txt)){
      lastButton = {button:btn, at:performance.now()};
    }
  }
  document.addEventListener('pointerdown', rememberButton, true);
  document.addEventListener('click', rememberButton, true);

  function cardFor(studentId){
    const fresh = lastButton && (performance.now() - lastButton.at < 1800) ? lastButton.button : null;
    const fromBtn = fresh ? fresh.closest('.st106-card,.st111-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article,[data-student-id]') : null;
    if(fromBtn) return fromBtn;
    const byTextarea = document.getElementById(`st106Remark_${studentId}`)?.closest('.st106-card,.st111-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article');
    if(byTextarea) return byTextarea;
    return document.querySelector(`[data-student-id="${cssEsc(studentId)}"]`)?.closest('.st106-card,.st111-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article') || null;
  }
  function updateTextNodesFast(card, xp, lv){
    if(!card) return false;
    const candidates = Array.from(card.querySelectorAll('.st106-xp,.start933-xp,.sc939-xp,.st111-stat,.st106-level,.start933-level,.sc939-level,[class*="xp"],[class*="level"]'));
    let changed = 0;
    candidates.forEach(el=>{
      const txt = el.textContent || '';
      if(/XP|經驗|成長/.test(txt) && /\d/.test(txt)){
        el.textContent = txt.replace(/(XP\s*[：:]?\s*)\d+/i, `$1${xp}`).replace(/(經驗\s*[：:]?\s*)\d+/i, `$1${xp}`).replace(/(成長\s*[：:]?\s*)\d+/i, `$1${xp}`);
        changed++;
      }else if(/^\s*XP\s*[：:]?/.test(txt) || el.className.includes('xp')){
        el.textContent = `XP：${xp}`;
        changed++;
      }
      if(/LV|Lv|等級/.test(txt) && /\d/.test(txt)){
        el.textContent = txt.replace(/(LV\s*|Lv\.?)\s*\d+/i, `$1${lv}`).replace(/(等級\s*[：:]?\s*)\d+/i, `$1${lv}`);
        changed++;
      }
    });
    const bars = card.querySelectorAll('.st106-mini-fill,.start933-mini-fill,.sc939-mini-fill,.student-progress-fill,[class*="mini-fill"]');
    bars.forEach(bar=>{ bar.style.width = `${Math.min(100, Math.max(0, xp % 100))}%`; changed++; });
    return changed > 0;
  }
  function flashButton(amount){
    const btn = lastButton && (performance.now() - lastButton.at < 1800) ? lastButton.button : null;
    if(!btn) return;
    btn.classList.add('v1512-xp-hit');
    const old = btn.dataset.v1512OldText || btn.textContent;
    btn.dataset.v1512OldText = old;
    btn.textContent = `✓ +${amount}`;
    setTimeout(()=>{
      btn.classList.remove('v1512-xp-hit');
      if(btn.dataset.v1512OldText){ btn.textContent = btn.dataset.v1512OldText; delete btn.dataset.v1512OldText; }
    }, 260);
  }
  function injectStyle(){
    if(document.getElementById('v1512-ultra-xp-style')) return;
    const style = document.createElement('style');
    style.id = 'v1512-ultra-xp-style';
    style.textContent = `
      .v1512-xp-hit{ transform:translateY(1px) scale(.98)!important; filter:brightness(1.12)!important; }
      .v1512-xp-pulse{ box-shadow:0 0 0 4px rgba(127,200,169,.18)!important; }
    `;
    document.head.appendChild(style);
  }
  injectStyle();

  function getRemark(studentId){
    return document.getElementById(`st106Remark_${studentId}`)?.value?.trim()
      || document.getElementById(`startStudentRemark_${studentId}`)?.value?.trim()
      || '';
  }
  function scheduleSave(){
    clearTimeout(saveTimer);
    saveTimer = setTimeout(()=>{
      const batch = pending.splice(0);
      ensureArrays();
      const at = new Date().toISOString();
      batch.forEach(ev=>{
        state.activityLogs.push({
          id: uid(),
          type: 'growth',
          message: `${ev.studentName || '學生'} 成長 XP：${ev.typeName} +${ev.amount}`,
          meta: {studentId:ev.studentId,type:ev.typeId,xp:ev.amount,source:'v15.12_ultra_xp_ui'},
          date: at
        });
      });
      try{ if(typeof markDirty === 'function') markDirty(`V15.12 Ultra XP batch ${batch.length}`); }catch(e){}
      try{ if(typeof saveState === 'function') saveState(); }catch(e){ console.error('V15.12 delayed save failed', e); }
      console.log(`V15.12 XP background save: ${batch.length} event(s)`);
    }, SAVE_DELAY);
  }

  function addXpUltra(studentId, typeId, xpOverride, feedbackOverride){
    const t0 = performance.now();
    ensureArrays();
    if(!studentId) return false;
    const st = studentById(studentId);
    const t = findType(typeId);
    const amount = Number(xpOverride ?? t.defaultXp ?? t.xp ?? 10) || 0;
    const type = t.id || typeId || 'xp';
    const typeName = t.name || t.label || type;
    const remark = getRemark(studentId);
    const log = {
      id: uid(),
      studentId,
      classId: btClassContext().classId || '',
      schoolId: btClassContext().schoolId || '',
      termId: btClassContext().termId || (typeof currentAcademicTermId === 'function' ? currentAcademicTermId() : ''),
      type,
      color: colorOf(type),
      xp: amount,
      feedback: feedbackOverride || remark || `開始上課即時記錄：${typeName}`,
      date: now(),
      source: 'v15.12_ultra_xp_ui'
    };
    state.growthLogs.push(log);
    const xp = xpTotal(studentId);
    const lv = Math.max(1, Math.floor(xp / 100) + 1);
    const card = cardFor(studentId);
    const updated = updateTextNodesFast(card, xp, lv);
    if(card){ card.classList.add('v1512-xp-pulse'); setTimeout(()=>card.classList.remove('v1512-xp-pulse'), 220); }
    flashButton(amount);
    pending.push({studentId,typeId:type,typeName,amount,studentName:st?.name || ''});
    lastEvent = {studentId, studentName:st?.name || '', type, typeName, amount, xp, updated, ms: +(performance.now()-t0).toFixed(2), at:new Date().toISOString()};
    scheduleSave();
    console.log(`V15.12 XP instant: ${st?.name || studentId} ${typeName} +${amount}, XP=${xp}, ui=${updated}, ${lastEvent.ms}ms`);
    return {log, xp, lv, updated, ms:lastEvent.ms};
  }

  window.st106AddXp = function(studentId,typeId){ return addXpUltra(studentId,typeId); };
  window.startClassAddXp = function(studentId,type,xp){ return addXpUltra(studentId,type,xp); };
  window.quickAddGrowthXp = function(studentId,type='participation',xp=5){ return addXpUltra(studentId,type,xp,'開始上課加分'); };
  window.quickGrowthLog = function(studentId,type,xp){ return addXpUltra(studentId,type,xp); };
  window.addGrowthLog = function(studentId,type,xp,feedback){ return addXpUltra(studentId,type,xp,feedback); };
  try{
    if(typeof ST1062_StudentActions !== 'undefined' && ST1062_StudentActions){
      ST1062_StudentActions.addXp = function(studentId,typeId){ return addXpUltra(studentId,typeId); };
    }
  }catch(e){ console.warn('V15.12 ST1062 bridge skipped', e); }

  window.v1512XpProbe = function(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const card = st ? cardFor(st.id) : null;
    const result = {
      version: VERSION,
      saveDelayMs: SAVE_DELAY,
      pendingEvents: pending.length,
      lastEvent,
      student: st ? {id:st.id,name:st.name,xp:xpTotal(st.id),cardFound:!!card} : null,
      latestGrowthLogs: Array.isArray(window.state?.growthLogs) ? state.growthLogs.slice(-5) : [],
      note: 'XP 走 Ultra UI：按下先瞬間改卡片 DOM，背景再批次寫 activityLogs/saveState。'
    };
    console.log('V15.12 XP probe', result);
    return result;
  };

  console.info(`${VERSION} loaded. 可用：v1512XpProbe('學生姓名')`);
})();
