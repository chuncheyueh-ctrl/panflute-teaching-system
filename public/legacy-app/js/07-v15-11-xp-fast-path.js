/* =========================================================
   V15.11 XP FAST PATH
   範圍：只優化「開始上課 / 魔法 XP 成長」的體感速度，不改版面。

   設計：
   1. 按 XP 後立即寫入 state.growthLogs。
   2. 立即局部更新目前學生卡片 XP / LV / 進度條。
   3. 不立即整頁 renderStartClassMode()。
   4. saveState / snapshot 採 debounce 延遲批次處理。
   5. 禮物點數邏輯不動，沿用 V15.10 / V15.9.1。
   ========================================================= */
(function(){
  const VERSION = 'V15.11 XP Fast Path';
  const SAVE_DELAY = 650;
  let xpSaveTimer = null;
  let xpPendingCount = 0;
  let lastXpEvent = null;

  function nowText(){
    try{ if(typeof st106NowText === 'function') return st106NowText(); }catch(e){}
    try{ if(typeof localIsoLikeString === 'function') return localIsoLikeString(); }catch(e){}
    return new Date().toISOString();
  }
  function uid(){
    try{ if(typeof st106Id === 'function') return st106Id(); }catch(e){}
    try{ if(typeof makeId === 'function') return makeId(); }catch(e){}
    return 'xp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
  }
  function students(){ return Array.isArray(window.state?.students) ? window.state.students : []; }
  function studentByNameOrId(key){
    const s = String(key || '').trim();
    return students().find(st => st && (st.id === s || String(st.name || '').includes(s))) || null;
  }
  function growthTypes(){
    try{ if(typeof st106GrowthTypes === 'function') return st106GrowthTypes() || []; }catch(e){}
    try{ if(typeof growthTypes === 'function') return growthTypes() || []; }catch(e){}
    return [];
  }
  function typeColor(type){
    try{ if(typeof st106TypeColor === 'function') return st106TypeColor(type); }catch(e){}
    return '#7fc8a9';
  }
  function esc(s){
    try{ if(typeof CSS !== 'undefined' && CSS.escape) return CSS.escape(String(s)); }catch(e){}
    return String(s).replace(/"/g,'\\"');
  }
  function xpTotal(studentId){
    try{ if(typeof st106Xp === 'function') return Number(st106Xp(studentId)) || 0; }catch(e){}
    return (window.state?.growthLogs || [])
      .filter(l => l && l.studentId === studentId)
      .reduce((sum,l)=>sum + (Number(l.xp || l.points || 0) || 0), 0);
  }
  function findType(typeId){
    const list = growthTypes();
    return list.find(x => x && (x.id === typeId || x.name === typeId)) || list[0] || {id:typeId || 'xp', name:typeId || 'XP', defaultXp:10};
  }
  function getRemark(studentId){
    return document.getElementById(`st106Remark_${studentId}`)?.value?.trim()
      || document.getElementById(`startStudentRemark_${studentId}`)?.value?.trim()
      || '';
  }
  function nearestStartCard(studentId){
    const a = document.getElementById(`st106Remark_${studentId}`)?.closest('.st106-card, .st111-card, article, .start931-student-card');
    if(a) return a;
    const b = document.querySelector(`[data-student-id="${esc(studentId)}"]`)?.closest('.st106-card, .st111-card, article, .start931-student-card');
    return b || null;
  }
  function updateStartXpUI(studentId){
    const card = nearestStartCard(studentId);
    const xp = xpTotal(studentId);
    const lv = Math.max(1, Math.floor(xp / 100) + 1);
    if(card){
      const xpEls = Array.from(card.querySelectorAll('.st106-xp'));
      const xpLine = xpEls.find(el => /XP/.test(el.textContent || ''));
      if(xpLine) xpLine.textContent = `XP：${xp}`;
      const levelEl = card.querySelector('.st106-level');
      if(levelEl) levelEl.textContent = `LV ${lv} 小演奏家`;
      const bar = card.querySelector('.st106-mini-fill');
      if(bar) bar.style.width = `${Math.min(100, Math.max(0, xp % 100))}%`;
      const summary = card.querySelector('summary.st106-log-toggle, .st106-log-toggle');
      if(summary){
        const count = (window.state?.growthLogs || []).filter(l => l && l.studentId === studentId).length;
        summary.textContent = `📖 成長日誌（最近 ${count} 筆）`;
      }
    }
    return {studentId,xp,lv,updated:!!card};
  }
  function scheduleXpSave(reason){
    xpPendingCount += 1;
    lastXpEvent = {reason: reason || 'XP Fast Path', at:new Date().toISOString(), pending:xpPendingCount};
    try{ if(typeof markDirty === 'function') markDirty(reason || 'XP Fast Path'); }catch(e){}
    clearTimeout(xpSaveTimer);
    xpSaveTimer = setTimeout(()=>{
      const count = xpPendingCount;
      xpPendingCount = 0;
      try{ if(typeof saveState === 'function') saveState(); }catch(e){ console.error('V15.11 delayed saveState failed', e); }
      console.log(`V15.11 XP delayed save: ${count} event(s)`);
    }, SAVE_DELAY);
  }
  function addXpFast(studentId, typeId, xpOverride, feedbackOverride){
    if(!window.state || !studentId) return false;
    if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
    const t = findType(typeId);
    const amount = Number(xpOverride ?? t.defaultXp ?? t.xp ?? 10) || 0;
    const type = t.id || t.name || typeId || 'xp';
    const student = students().find(s => s && s.id === studentId) || null;
    const remark = getRemark(studentId);
    const log = {
      id: uid(),
      studentId,
      classId: btClassContext().classId || '',
      schoolId: btClassContext().schoolId || '',
      termId: btClassContext().termId || (typeof currentAcademicTermId === 'function' ? currentAcademicTermId() : ''),
      type,
      color: typeColor(type),
      xp: amount,
      feedback: feedbackOverride || remark || `開始上課快速記錄：${t.name || type}`,
      date: nowText(),
      source: 'v15.11_xp_fast_path'
    };
    state.growthLogs.push(log);

    try{
      if(typeof recordActivity === 'function'){
        recordActivity('growth', `${student?.name || '學生'} 成長 XP：${t.name || type} +${amount}`, {studentId,type,xp:amount,source:'v15.11'});
      }
    }catch(e){ console.warn('V15.11 recordActivity skipped', e); }

    const ui = updateStartXpUI(studentId);
    scheduleXpSave(`V15.11 XP：${student?.name || studentId} +${amount}`);
    console.log(`V15.11 XP fast: ${student?.name || studentId} ${t.name || type} +${amount}，XP=${ui.xp}`);
    return {log,ui};
  }

  /* 主要開始上課 XP 入口 */
  window.st106AddXp = function(studentId,typeId){ return addXpFast(studentId,typeId); };
  window.startClassAddXp = function(studentId,type,xp){ return addXpFast(studentId,type,xp); };
  window.quickAddGrowthXp = function(studentId,type='participation',xp=5){ return addXpFast(studentId,type,xp,'開始上課加分'); };
  window.quickGrowthLog = function(studentId,type,xp){ return addXpFast(studentId,type,xp); };

  /* 若 ST1062_StudentActions 可存取，同步覆寫 */
  try{
    if(typeof ST1062_StudentActions !== 'undefined' && ST1062_StudentActions){
      ST1062_StudentActions.addXp = function(studentId,typeId){ return addXpFast(studentId,typeId); };
    }
  }catch(e){ console.warn('V15.11 ST1062 addXp bridge skipped', e); }

  /* 一般成長日誌入口也改成快速寫入，但保留非開始上課使用時可背景存檔 */
  window.addGrowthLog = function(studentId,type,xp,feedback){
    const result = addXpFast(studentId,type,xp,feedback);
    if(!result && !feedback && !(Number(xp)||0)) alert('請輸入回饋，或至少給予 XP。');
    return result;
  };

  window.v1511XpProbe = function(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const result = {
      version: VERSION,
      saveDelayMs: SAVE_DELAY,
      pendingSaveEvents: xpPendingCount,
      lastXpEvent,
      student: st ? {id:st.id,name:st.name,xp:xpTotal(st.id),cardUpdated:updateStartXpUI(st.id).updated} : null,
      growthLogsCount: Array.isArray(window.state?.growthLogs) ? state.growthLogs.length : 0,
      latestGrowthLogs: Array.isArray(window.state?.growthLogs) ? state.growthLogs.slice(-5) : [],
      note: 'XP 按鈕現在與禮物點數一樣先更新畫面；saveState/snapshot 會延遲批次處理。'
    };
    console.log('V15.11 XP probe', result);
    return result;
  };

  console.info(`${VERSION} loaded. 可用：v1511XpProbe('學生姓名')`);
})();
