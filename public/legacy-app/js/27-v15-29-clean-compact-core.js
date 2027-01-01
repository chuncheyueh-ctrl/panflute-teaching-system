/* =========================================================
   V15.29 CLEAN COMPACT CORE
   Base: V15.26.8 Legacy Ability Quiet Guard
   Purpose: Rebuild compact battle cards from a clean stable core.
   Removed by design: V15.28A/B/C/D/E/F logic, observers, render hooks.
   Scope: Start Class UI only. Does not change XP, attendance write logic, insight, or saving.
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.30.1 Initial Classroom Root Purge';
  const FILE = 'index_v15_30_1_initial_classroom_root_purge.html';

  window.__v1529 = window.__v1529 || {
    selectedSid: null,
    renderCount: 0,
    lastRenderAt: null,
    installedAt: new Date().toISOString()
  };

  function esc(v){
    try{ return (typeof st106Esc === 'function') ? st106Esc(v) : String(v ?? '').replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
    catch(e){ return String(v ?? ''); }
  }
  function students(){
    try{ return (typeof st106Students === 'function') ? st106Students() : (Array.isArray(state?.students) ? state.students : []); }
    catch(e){ return []; }
  }
  function cls(){ try{ return (typeof st106Class === 'function') ? st106Class() : null; }catch(e){ return null; } }
  function school(){ try{ return (typeof st106School === 'function') ? st106School() : null; }catch(e){ return null; } }
  function photo(st){ return studentPhotoHtml(st,"v1529-avatar-img",{fallbackClass:"v1529-avatar-fallback"}); }
  function xp(st){ try{ return (typeof st106Xp === 'function') ? st106Xp(st.id) : (Number(st?.xp || 0)||0); }catch(e){ return Number(st?.xp||0)||0; } }
  function points(st){ try{ return (typeof st106Points === 'function') ? st106Points(st.id) : (Number(st?.points || st?.point || 0)||0); }catch(e){ return Number(st?.points||0)||0; } }
  function attendanceValue(id){
    try{
      if(window.sessionAttendanceState?.map && window.sessionAttendanceState.map[id]) return window.sessionAttendanceState.map[id];
      if(window.st106Attendance && window.st106Attendance[id]) return window.st106Attendance[id];
      if(window.sc939Attendance && window.sc939Attendance[id]) return window.sc939Attendance[id];
    }catch(e){}
    return 'arrived';
  }
  function attendanceMeta(id){
    try{ if(typeof st106AttendanceMeta === 'function') return st106AttendanceMeta(id); }catch(e){}
    const v = attendanceValue(id);
    if(v === 'absent') return {color:'#b5b5b5', label:'缺席'};
    if(v === 'leave') return {color:'#d6b45c', label:'請假'};
    if(v === 'sick') return {color:'#8467c4', label:'病假'};
    if(v === 'none') return {color:'#b7b7b7', label:'未到'};
    if(v === 'late') return {color:'#f59e0b', label:'遲到'};
    return {color:'#25b45b', label:'已到'};
  }
  function mageProfile(st){
    try{
      if(typeof st110MageProfile === 'function'){
        const p = st110MageProfile(st.id);
        if(p?.mage) return {emoji:p.mage.emoji||'🪄', name:p.mage.name||'魔法師', level:p.mageLevel||1, title:p.mage.title||''};
      }
    }catch(e){}
    return {emoji:'🪄', name:'見習魔法師', level:1, title:''};
  }
  function card(st){
    const att = attendanceMeta(st.id);
    const mage = mageProfile(st);
    const isSelected = window.__v1529.selectedSid === st.id;
    const off = ['absent','leave','sick','none'].includes(attendanceValue(st.id));
    const pointsMode = window.st106Mode === 'points';
    const tap = pointsMode ? `v1529CardTap('${esc(st.id)}')` : `v1529SelectStudent('${esc(st.id)}')`;
    /* 精簡小卡：只有座號、名字、點數和標記，一個畫面看得到全班 */
    if(compactCards) return `
      <button type="button" class="v1529-card is-compact ${isSelected?'selected':''} ${off?'muted':''} ${pointsMode?'tap-points':''}" data-v1529-card="1" data-student-id="${esc(st.id)}" onclick="${tap}">
        <span class="v1529-att" role="button" style="--att:${esc(att.color)}" aria-label="${esc(st.name || '')}：${esc(att.label)}，點一下切換出席狀態" onclick="event.stopPropagation();v1529CycleAttendance('${esc(st.id)}')">${esc(att.label)}</span>
        ${pointsMode ? `<span class="v1529-more" role="button" aria-label="打開${esc(st.name || '')}的詳細面板" onclick="event.stopPropagation();v1529SelectStudent('${esc(st.id)}')">⋯</span>` : ''}
        <span class="v1529-cname">${seatOf(st) ? `<small>${esc(seatOf(st))}</small>` : ''}${esc(st.name || '未命名')}</span>
        <span class="v1529-cpts">🎁 ${points(st)}　✨ ${xp(st)}</span>
        ${typeof helperBadgeHtml === 'function' ? helperBadgeHtml(st.id) : ''}
        ${typeof forgotBadgeHtml === 'function' ? forgotBadgeHtml(st.id) : ''}
        ${typeof quietBadgeHtml === 'function' ? quietBadgeHtml(st.id) : ''}
      </button>
    `;
    return `
      <button type="button" class="v1529-card ${isSelected?'selected':''} ${off?'muted':''} ${pointsMode?'tap-points':''}" data-v1529-card="1" data-student-id="${esc(st.id)}" onclick="${tap}">
        <span class="v1529-att" role="button" style="--att:${esc(att.color)}" aria-label="${esc(st.name || '')}：${esc(att.label)}，點一下切換出席狀態" onclick="event.stopPropagation();v1529CycleAttendance('${esc(st.id)}')">${esc(att.label)}</span>
        ${pointsMode ? `<span class="v1529-more" role="button" aria-label="打開${esc(st.name || '')}的詳細面板" onclick="event.stopPropagation();v1529SelectStudent('${esc(st.id)}')">⋯</span>` : ''}
        <span class="v1529-avatar">${photo(st)}</span>
        <span class="v1529-name">${esc(st.name || '未命名')}</span>
        <span class="v1529-mage"><span>${mage.emoji}</span><span>${esc(mage.name)} Lv.${mage.level}</span></span>
        <span class="v1529-stats"><b>✨ ${xp(st)}</b><b>🎁 ${points(st)}</b></span>
        ${typeof helperBadgeHtml === 'function' ? helperBadgeHtml(st.id) : ''}
        ${typeof forgotBadgeHtml === 'function' ? forgotBadgeHtml(st.id) : ''}
        ${typeof quietBadgeHtml === 'function' ? quietBadgeHtml(st.id) : ''}
      </button>
    `;
  }
  let compactCards = false;
  function drawerHtml(list){
    const sid = window.__v1529.selectedSid;
    const st = list.find(s=>s.id===sid) || null;
    if(!st) return '';
    let inner = '';
    try{ inner = (typeof st106StudentCard === 'function') ? st106StudentCard(st) : `<div class="note">找不到學生詳細卡片 renderer。</div>`; }
    catch(e){ inner = `<div class="note">詳細面板產生失敗：${esc(e.message || e)}</div>`; }
    /* 從畫面下方滑出、蓋在名單上，不用往下捲；點旁邊暗處或「收合」關閉 */
    return `
      <div class="v1529-sheet-backdrop" onclick="v1529ClearSelection()"></div>
      <section class="v1529-drawer v1529-sheet" data-v1529-drawer="1" data-sid="${esc(st.id)}" role="dialog" aria-label="${esc(st.name)} 的角色詳細面板">
        <div class="v1529-drawer-head">
          <div class="v1529-drawer-title">${esc(st.name)}</div>
          <button type="button" class="btn gold" onclick="v1529ClearSelection()">✕ 收合</button>
        </div>
        ${typeof forgotButtonsHtml === 'function' ? forgotButtonsHtml(st.id) : ''}
        <div class="v1529-detail-wrap">${inner}</div>
      </section>
    `;
  }
  /* 依課表判斷今天這堂課的狀態（只看今天的課；補登過去的課不動）：
     - offday：這個班有排課表，但今天不是上課日 → 流程先不計時，等老師按「開始上課」
     - before：今天有課但還沒到時間 → 流程停在課表時間，可以提前開始
     - scheduled：已過上課時間 → 照課表時間；晚 10 分鐘以上才進來就自動對準現在
     - unscheduled：這個班沒有設定課表 → 用流程裡的開始時間，晚 10 分鐘以上自動對準
     - normal：老師已經自己開始或改過開始時間，或不是今天的課 */
  const pad2 = n=>String(n).padStart(2,'0');
  const hm = d=>`${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  const toMin = t=>{ const [h,m] = String(t||'').split(':').map(Number); return Number.isFinite(h) ? h*60 + (m||0) : NaN; };
  const WEEK = ['日','一','二','三','四','五','六'];
  function ctxNow(){
    const c = window.classContext || (typeof classContext !== 'undefined' ? classContext : {}) || {};
    const now = new Date();
    const localToday = `${now.getFullYear()}-${pad2(now.getMonth()+1)}-${pad2(now.getDate())}`;
    const isToday = !c.date || c.date === localToday || c.date === now.toISOString().slice(0,10);
    return {c, now, isToday};
  }
  function classScheduleList(c){
    try{
      return (typeof ensureClassSchedule === 'function' ? ensureClassSchedule() : [])
        .filter(e=>e && e.active !== false && e.startTime && String(e.classId) === String(c.classId))
        .sort((x,y)=>(Number(x.dayOfWeek)-Number(y.dayOfWeek)) || String(x.startTime).localeCompare(String(y.startTime)));
    }catch(e){ return []; }
  }
  const touchedTasks = flow=>(flow.tasks || []).some(t=>t && (t.done || t.status === 'done' || t.status === 'carry'));
  function lessonPhase(){
    let rec = null;
    try{ rec = typeof lessonRecord === 'function' ? lessonRecord() : null; }catch(e){}
    if(!rec || typeof st106Lesson !== 'function') return {phase:'normal'};
    const flow = st106Lesson();
    const {c, now, isToday} = ctxNow();
    if(!flow || !isToday || flow.manualStart) return {phase:'normal', flow};
    const list = classScheduleList(c);
    if(!list.length) return {phase:'unscheduled', flow};
    const today = list.filter(e=>Number(e.dayOfWeek) === now.getDay());
    if(!today.length) return {phase:'offday', flow, list};
    const nowHM = hm(now);
    const entry = today.find(e=>!e.endTime || nowHM < e.endTime) || today[today.length-1];
    const free = !touchedTasks(flow);
    if(nowHM < entry.startTime){
      /* 還沒上課：時間軸固定在課表時間（之前若被誤判成已開始，也改回來） */
      if(free && (flow.startTime !== entry.startTime || flow.startAligned)){
        flow.startTime = entry.startTime; delete flow.startAligned; delete flow.plannedStartTime;
        try{ saveState(); }catch(e){}
      }
      return {phase:'before', flow, entry};
    }
    if(free && !flow.startAligned && flow.startTime !== entry.startTime){
      flow.startTime = entry.startTime;
      try{ saveState(); }catch(e){}
    }
    return {phase:'scheduled', flow, entry};
  }
  /* 已過上課時間 10 分鐘以上才進來：從現在開始計時（每堂課只判斷一次；勾過任務就不動；可改回） */
  function alignStartToNow(info){
    const flow = info.flow;
    if(!flow || flow.startAligned || (info.phase !== 'scheduled' && info.phase !== 'unscheduled')) return null;
    flow.startAligned = true;
    const now = new Date();
    const start = toMin(flow.startTime);
    if(touchedTasks(flow) || !Number.isFinite(start) || (now.getHours()*60 + now.getMinutes()) - start < 10){ try{ saveState(); }catch(e){} return null; }
    const planned = flow.startTime;
    flow.plannedStartTime = planned;
    flow.startTime = hm(now);
    try{ saveState(); }catch(e){}
    return {planned, start:flow.startTime, flow};
  }
  function phaseBannerHtml(info){
    if(info.phase === 'before'){
      const left = toMin(info.entry.startTime) - (new Date().getHours()*60 + new Date().getMinutes());
      const leftText = left >= 60 ? `${Math.floor(left/60)} 小時${left%60 ? ` ${left%60} 分鐘` : ''}` : `${left} 分鐘`;
      return `<div class="v1529-phase" data-phase="before"><div>⏰ 還沒到上課時間：今天 ${esc(info.entry.startTime)} 開始（還有 ${leftText}）</div>
        <button type="button" class="btn primary" onclick="v1529StartLessonNow()">提前開始上課</button></div>`;
    }
    if(info.phase === 'offday'){
      const when = info.list.map(e=>`星期${WEEK[Number(e.dayOfWeek)] || '?'} ${e.startTime}${e.endTime ? '–' + e.endTime : ''}`).join('、');
      return `<div class="v1529-phase" data-phase="offday"><div>📅 今天不是這個班的上課日（課表：${esc(when)}），流程先不計時。</div>
        <button type="button" class="btn primary" onclick="v1529StartLessonNow()">開始上課（補課／臨時課）</button></div>`;
    }
    return '';
  }
  /* 今天不是上課日：只列出流程，不顯示時間與超時 */
  function pausedFlowHtml(){
    const tasks = typeof st106Tasks === 'function' ? st106Tasks() : [];
    return `<h2>📅 今日課堂</h2><h3>本堂流程</h3>
      <div class="st106-flow v1529-paused-flow">${tasks.map(t=>`
        <div class="st106-task"><span class="st106-status-btn pending">○</span>
          <div><div class="st106-task-title">${esc(t.title || '未命名任務')} <span class="st106-badge">${Number(t.minutes)||0} 分鐘</span></div>
          <div class="st106-task-meta">尚未開始</div></div></div>`).join('')}
      </div>`;
  }
  window.v1529StartLessonNow = function(){
    if(typeof st106Lesson !== 'function') return {ok:false};
    const flow = st106Lesson();
    const prev = {startTime:flow.startTime, manualStart:flow.manualStart, startAligned:flow.startAligned};
    flow.startTime = hm(new Date());
    flow.manualStart = true;
    flow.startAligned = true;
    try{ saveState(); }catch(e){}
    renderShell();
    try{
      showToast(`已從現在 ${flow.startTime} 開始計時`, {ms:6000, icon:'⏱️ ', actionLabel:'復原', onAction:()=>{
        Object.assign(flow, prev);
        if(prev.manualStart === undefined) delete flow.manualStart;
        if(prev.startAligned === undefined) delete flow.startAligned;
        try{ saveState(); }catch(e){}
        renderShell();
      }});
    }catch(e){}
    return {ok:true, startTime:flow.startTime};
  };
  /* 老師自己改「上課開始時間」：視為已開始，之後不再依課表或自動對準改動 */
  const oldSetStart = typeof window.st106SetStartTime === 'function' ? window.st106SetStartTime : null;
  if(oldSetStart && !oldSetStart.__v1529Wrapped){
    const wrappedSetStart = function(v){
      try{ const f = st106Lesson(); f.manualStart = true; f.startAligned = true; }catch(e){}
      return oldSetStart.apply(this, arguments);
    };
    wrappedSetStart.__v1529Wrapped = true;
    window.st106SetStartTime = wrappedSetStart;
    try{ st106SetStartTime = wrappedSetStart; }catch(e){}
  }
  /* 「還沒到上課時間」時，到點自動重畫一次，提示會消失、時間軸開始走 */
  let phaseTimer = null;
  function schedulePhaseRefresh(info){
    if(phaseTimer){ clearTimeout(phaseTimer); phaseTimer = null; }
    if(info.phase !== 'before') return;
    const now = new Date();
    const ms = (toMin(info.entry.startTime) - (now.getHours()*60 + now.getMinutes()))*60000 - now.getSeconds()*1000 + 500;
    if(ms > 0 && ms < 12*3600000) phaseTimer = setTimeout(()=>{
      phaseTimer = null;
      if(document.querySelector('#app .v1529-shell')) renderShell();
    }, ms);
  }
  function toastAligned(a){
    try{
      showToast(`已從現在 ${a.start} 開始計時（原定 ${a.planned}）`, {ms:7000, icon:'⏱️ ', actionLabel:'改回原定', onAction:()=>{
        a.flow.startTime = a.planned;
        try{ saveState(); }catch(e){}
        renderShell();
        showToast(`已改回 ${a.planned} 開始`, {icon:'↩️ '});
      }});
    }catch(e){}
  }

  function renderShell(){
    /* 剛進入上課模式（畫面上還不是上課畫面）：不要沿用上次開著的學生面板 */
    const freshEntry = !document.querySelector('#app .v1529-shell');
    if(freshEntry) window.__v1529.selectedSid = null;
    document.body.classList.add('start-class-mode');
    document.body.classList.add('v1529-clean-compact');
    document.body.classList.remove('v1528-compact-mode','v1528-drawer-mode','v1528-isolation-mode');
    try{ if(typeof prepareStartClassData === 'function') prepareStartClassData(); }catch(e){}
    let phaseInfo = {phase:'normal'};
    try{ phaseInfo = lessonPhase(); }catch(e){}
    schedulePhaseRefresh(phaseInfo);
    let aligned = null;
    if(freshEntry){ try{ aligned = alignStartToNow(phaseInfo); }catch(e){} }
    if(aligned) setTimeout(()=>toastAligned(aligned), 0);
    try{ if(typeof st106Timer !== 'undefined' && st106Timer){ clearTimeout(st106Timer); st106Timer = null; } }catch(e){}

    const c = cls();
    const s = school();
    const list = students();
    if(window.__v1529.selectedSid && !list.some(x=>x.id === window.__v1529.selectedSid)) window.__v1529.selectedSid = null;
    const date = ((typeof classContext !== 'undefined' && classContext) ? classContext.date : window.classContext?.date) || (typeof today === 'function' ? today() : new Date().toISOString().slice(0,10));
    window.__v1529.renderCount++;
    window.__v1529.lastRenderAt = new Date().toISOString();

    const app = document.getElementById('app');
    if(!app) return;
    /* 重畫時保留面板捲動位置（在面板底部按 +3 點後不會跳回最上面） */
    const oldSheet = app.querySelector('.v1529-sheet');
    const keepSheet = oldSheet && oldSheet.dataset.sid === window.__v1529.selectedSid ? oldSheet.scrollTop : 0;
    document.body.classList.toggle('v1529-sheet-open', !!(window.__v1529.selectedSid && list.some(x=>x.id === window.__v1529.selectedSid)));
    const pointsMode = window.st106Mode === 'points';
    try{ compactCards = typeof startCompactOn === 'function' ? startCompactOn(list.length) : false; }catch(e){ compactCards = false; }
    app.innerHTML = `
      <div class="v1529-shell">
        <div class="v1529-header">
          <div>
            <div class="v1529-title">🎺 開始上課</div>
            <div class="v1529-sub">${esc(s?.name || '未指定學校')}｜${esc(c?.name || '未指定課程')}｜${esc(date)}${(typeof startIndNoteHtml === 'function') ? startIndNoteHtml() : ''}</div>
          </div>
          <div class="v1529-head-actions">
            <button type="button" class="sync-theme v1529-theme" onclick="toggleThemeMode()" title="深色／淺色" aria-label="切換深色／淺色"><span class="theme-ico-light">🌙</span><span class="theme-ico-dark">☀️</span></button>
            <button class="btn red" onclick="exitStartClassMode()">退出</button>
          </div>
        </div>

        ${phaseBannerHtml(phaseInfo)}
        <div class="v1529-layout">
          <aside class="v1529-left">
            ${typeof lastLessonReminderHtml === 'function' ? lastLessonReminderHtml(true) : ''}
            <section class="v1529-panel">
              ${phaseInfo.phase === 'offday' ? pausedFlowHtml() : (typeof st106Flow === 'function' ? st106Flow() : '')}
              ${typeof st106Notes === 'function' ? st106Notes() : ''}
            </section>
          </aside>

          <main class="v1529-main">
            <section class="v1529-students-panel">
              <div class="v1529-student-head">
                <div>
                  <h2>🧑‍🎓 學生名單</h2>
                  <div class="v1529-hint">${pointsMode ? '點小卡直接 +1 點；按小卡左上角「⋯」打開詳細面板。' : '點學生小卡，打開角色詳細面板。'}點右上角的出席狀態可以切換。</div>
                </div>
                <div class="v1529-head-right">
                  <button type="button" class="btn v1529-tool" onclick="openPickStudent()">🎲 抽人</button>
                  <button type="button" class="btn v1529-tool" onclick="openClassPoints()">🎁 全班加點</button>
                  <button type="button" class="btn primary v1529-allpresent" onclick="v1529AllPresent()">✅ 全班出席</button>
                  <div class="badge">到課 ${list.filter(x=>['arrived','late'].includes(attUi(x.id))).length}／${list.length} 人</div>
                </div>
              </div>

              <div class="v1529-mode">
                <button class="${(window.st106Mode||'xp')==='xp'?'active':''}" onclick="st106SetMode('xp')">🌱 XP 成長</button>
                <button class="${window.st106Mode==='points'?'active':''}" onclick="st106SetMode('points')">🎁 點數加點</button>
              </div>
              <div class="rc-view-switch v1529-view" role="group" aria-label="小卡大小">
                <span>小卡</span>
                <button type="button" class="${compactCards ? '' : 'active'}" aria-pressed="${!compactCards}" onclick="setStartCompact(false)">大卡（有照片）</button>
                <button type="button" class="${compactCards ? 'active' : ''}" aria-pressed="${compactCards}" onclick="setStartCompact(true)">精簡（一次看全班）</button>
              </div>

              <div class="v1529-grid ${compactCards ? 'is-compact' : ''}" data-v1529-grid="1">
                ${list.length ? list.map(card).join('') : `<div class="note">這個課程目前沒有學生。</div>`}
              </div>
              ${drawerHtml(list)}

              <div class="v1529-bottom">
                <button class="btn" onclick="guardedFirebaseUpload()">☁️ 先同步</button>
                <button class="btn gold" onclick="exitStartClassMode()">稍後儲存</button>
                <button class="btn primary" onclick="endClassPrompt()">✅ 儲存並結束課堂</button>
              </div>
            </section>
          </main>
        </div>
      </div>
    `;
    if(keepSheet){ const ns = app.querySelector('.v1529-sheet'); if(ns) ns.scrollTop = keepSheet; }
  }

  /* ---------- 出席 ---------- */
  const ATT_CYCLE = ['none','arrived','late','leave','sick','absent'];
  function attUi(id){
    try{ if(typeof st106AttendanceMeta === 'function'){ const m = st106AttendanceMeta(id); if(m && m.uiValue) return m.uiValue; } }catch(e){}
    return attendanceValue(id);
  }
  /* 一次改很多人時，中途先不重畫，全部改完再畫一次（iPad 上才不會卡） */
  function batchWithoutRender(fn){
    const r = window.render, rs = window.renderStartClassMode;
    window.render = function(){}; window.renderStartClassMode = function(){};
    try{ fn(); }
    finally{ window.render = r; window.renderStartClassMode = rs; }
    window.renderStartClassMode();
  }
  function setManyAttendance(ids, value){
    if(typeof st106SetAttendance !== 'function') return 0;
    batchWithoutRender(()=>ids.forEach(id=>st106SetAttendance(id, value)));
    return ids.length;
  }
  /* 全班出席：只改還沒點名的人，已標遲到／請假／缺席的不動；可以復原 */
  window.v1529AllPresent = function(){
    const list = students();
    const ids = list.filter(st=>attUi(st.id) === 'none').map(st=>st.id);
    if(!ids.length){ try{ showToast('全班都已經點過名了', {icon:'ℹ️ '}); }catch(e){} return {ok:true, changed:0}; }
    setManyAttendance(ids, 'arrived');
    const pt = Number(state?.settings?.attendPoint || 0);
    try{
      showToast(`已將 ${ids.length} 位設為出席${pt ? `（各 +${pt} 點）` : ''}`, {ms:6000, actionLabel:'復原', onAction:()=>{
        const back = ids.filter(id=>attUi(id) === 'arrived');
        setManyAttendance(back, 'none');
        showToast(`已復原 ${back.length} 位的出席`, {icon:'↩️ '});
      }});
    }catch(e){}
    return {ok:true, changed:ids.length};
  };
  /* 點小卡右上角的狀態：未到 → 出席 → 遲到 → 請假 → 病假 → 缺席 → 未到 */
  window.v1529CycleAttendance = function(sid){
    if(typeof st106SetAttendance !== 'function') return {ok:false};
    const cur = attUi(sid);
    const next = ATT_CYCLE[(Math.max(0, ATT_CYCLE.indexOf(cur)) + 1) % ATT_CYCLE.length];
    st106SetAttendance(sid, next);
    return {ok:true, from:cur, to:next};
  };

  /* 點數模式：點小卡直接 +1，小卡上跳出 +1，下方提示可以復原 */
  window.v1529CardTap = function(sid){
    const st = students().find(s=>s.id === sid);
    if(!st || typeof st106AddPoints !== 'function') return {ok:false};
    st106AddPoints(sid, 1);
    const cardEl = [...document.querySelectorAll('[data-v1529-card]')].find(el=>el.dataset.studentId === sid);
    if(cardEl){
      const f = document.createElement('span');
      f.className = 'v1529-float';
      f.textContent = '+1';
      cardEl.appendChild(f);
      setTimeout(()=>f.remove(), 900);
    }
    try{
      showToast(`${st.name} +1 點`, {icon:'🎁 ', ms:4000, actionLabel:'復原', onAction:()=>{
        st106AddPoints(sid, -1);
        showToast(`已復原：${st.name} −1 點`, {icon:'↩️ '});
      }});
    }catch(e){}
    return {ok:true};
  };

  document.addEventListener('keydown', e=>{
    if(e.key === 'Escape' && window.__v1529?.selectedSid && document.body.classList.contains('v1529-clean-compact')) window.v1529ClearSelection();
  });

  window.v1529SelectStudent = function(sid){
    window.__v1529.selectedSid = (window.__v1529.selectedSid === sid) ? null : sid;
    renderShell();
    return {ok:true, selectedSid:window.__v1529.selectedSid};
  };
  window.v1529ClearSelection = function(){ window.__v1529.selectedSid = null; renderShell(); return {ok:true}; };

  const oldExit = typeof window.exitStartClassMode === 'function' ? window.exitStartClassMode : null;
  if(oldExit && !oldExit.__v1529Wrapped){
    const wrappedExit = function(){
      document.body.classList.remove('v1529-clean-compact');
      window.__v1529.selectedSid = null;
      document.body.classList.remove('v1529-sheet-open');
      try{ if(typeof st106Timer !== 'undefined' && st106Timer){ clearTimeout(st106Timer); st106Timer = null; } }catch(e){}
      return oldExit.apply(this, arguments);
    };
    wrappedExit.__v1529Wrapped = true;
    window.exitStartClassMode = wrappedExit;
    try{ exitStartClassMode = wrappedExit; }catch(e){}
  }

  window.renderStartClassMode = renderShell;
  try{ renderStartClassMode = renderShell; }catch(e){}

  window.CompactCleanProbe = function(){
    const result = {
      version: VERSION,
      file: FILE,
      bodyClean: document.body.classList.contains('v1529-clean-compact'),
      startClassMode: document.body.classList.contains('start-class-mode'),
      old28Markers: [...document.querySelectorAll('[class*="v1528"],.compact-battle-card,.v1528-card,.v1528-drawer')].length,
      gridFound: !!document.querySelector('[data-v1529-grid]'),
      cardCount: document.querySelectorAll('[data-v1529-card]').length,
      drawerFound: !!document.querySelector('[data-v1529-drawer]'),
      selectedSid: window.__v1529.selectedSid,
      renderCount: window.__v1529.renderCount,
      lastRenderAt: window.__v1529.lastRenderAt
    };
    console.log('V15.29 CompactCleanProbe', result);
    return result;
  };
  window.CompactNoPollutionProbe = function(){
    const result = {
      version: VERSION,
      functions28: ['CompactEApplyNow','CompactFApplyNow','CompactFreezeProbe','CompactEStableProbe','CompactFStableProbe'].filter(n=>typeof window[n] === 'function'),
      dom28: [...document.querySelectorAll('[class*="v1528"],.compact-battle-card,.v1528-card,.v1528-drawer')].map(x=>x.className).slice(0,10),
      st180TextCount: [...document.querySelectorAll('*')].filter(x=>String(x.textContent||'').includes('ST180')).length,
      note: 'V15.29 使用 v1529-* namespace；基底不包含 28A-F patch。'
    };
    console.log('V15.29 CompactNoPollutionProbe', result);
    return result;
  };
  window.CompactDrawerProbe = function(nameOrId){
    const key = String(nameOrId || '').trim();
    const list = students();
    const st = list.find(s=>s.id===key || String(s.name||'').includes(key));
    const result = {
      version: VERSION,
      query:key,
      found: !!st,
      selectedSid: window.__v1529.selectedSid,
      selectedName: list.find(s=>s.id===window.__v1529.selectedSid)?.name || null,
      drawerFound: !!document.querySelector('[data-v1529-drawer]'),
      detailCards: document.querySelectorAll('[data-v1529-drawer] .st106-card').length
    };
    console.log('V15.29 CompactDrawerProbe', result);
    return result;
  };
  window.CompactBattleToggleProbe = function(nameOrId){
    const key = String(nameOrId || '').trim();
    const list = students();
    const st = list.find(s=>s.id===key || String(s.name||'').includes(key));
    if(!st){ console.warn('V15.29 CompactBattleToggleProbe', {ok:false,error:'student-not-found',key}); return {ok:false,error:'student-not-found',key}; }
    window.v1529SelectStudent(st.id);
    const result = {ok:true, version: VERSION, sid:st.id, name:st.name, selectedSid:window.__v1529.selectedSid, drawerFound:!!document.querySelector('[data-v1529-drawer]')};
    console.log('V15.29 CompactBattleToggleProbe', result);
    return result;
  };

  const style = document.createElement('style');
  style.id = 'v1529-clean-compact-style';
  style.textContent = `
    body.v1529-clean-compact .v1529-shell{max-width:1180px;margin:0 auto;padding:18px;}
    body.v1529-clean-compact .v1529-header{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:16px;}
    body.v1529-clean-compact .v1529-title{font-size:30px;font-weight:950;letter-spacing:-.02em;}
    body.v1529-clean-compact .v1529-sub{font-weight:800;color:#456357;margin-top:4px;}
    body.v1529-clean-compact .v1529-head-actions{display:flex;gap:8px;flex-wrap:wrap;}
    body.v1529-clean-compact .v1529-layout{display:grid;grid-template-columns:minmax(260px,340px) 1fr;gap:16px;align-items:start;}
    body.v1529-clean-compact .v1529-panel,
    body.v1529-clean-compact .v1529-students-panel,
    body.v1529-clean-compact .v1529-drawer{background:rgba(255,255,255,.74);border:1px solid rgba(70,93,78,.12);border-radius:24px;box-shadow:0 10px 28px rgba(31,45,37,.08);padding:16px;}
    body.v1529-clean-compact .v1529-student-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:12px;}
    body.v1529-clean-compact .v1529-student-head h2{margin:0;font-size:24px;}
    body.v1529-clean-compact .v1529-hint{font-size:13px;color:#577063;font-weight:700;margin-top:4px;}
    body.v1529-clean-compact .v1529-mode{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0;}
    body.v1529-clean-compact .v1529-mode button{border:0;border-radius:18px;padding:12px;font-weight:900;background:#e8ece8;color:#35483d;}
    body.v1529-clean-compact .v1529-mode button.active{background:#d5ad33;color:#fff;}
    body.v1529-clean-compact .v1529-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px;align-items:stretch;}
    body.v1529-clean-compact .v1529-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;min-height:168px;padding:14px 10px 10px;border:1px solid rgba(70,93,78,.15);border-radius:22px;background:rgba(255,255,255,.82);box-shadow:0 7px 18px rgba(30,50,40,.07);color:#1e2a23;text-align:center;cursor:pointer;appearance:none;-webkit-appearance:none;transition:border-color .12s ease, box-shadow .12s ease, transform .12s ease;contain:layout paint style;overflow:hidden;}
    body.v1529-clean-compact .v1529-card.selected{border:3px solid #243126;box-shadow:0 0 0 3px rgba(36,49,38,.08),0 10px 22px rgba(30,50,40,.12);}
    body.v1529-clean-compact .v1529-card.muted{filter:grayscale(.72);opacity:.55;}
    body.v1529-clean-compact .v1529-att{position:absolute;right:6px;top:6px;min-width:44px;height:30px;padding:0 9px;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:4px;font-size:13px;font-weight:900;color:#fff;background:var(--att,#9a9a9a);box-shadow:0 0 0 3px rgba(255,255,255,.9),0 2px 8px rgba(0,0,0,.18);z-index:2;}
    body.v1529-clean-compact .v1529-card.muted .v1529-att{filter:none;}
    body.v1529-clean-compact .v1529-head-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;}
    body.v1529-clean-compact .v1529-allpresent{padding:10px 16px;font-size:15px;white-space:nowrap;background:#25b45b !important;color:#fff !important;border:0;box-shadow:0 4px 12px rgba(37,180,91,.3);}
    /* 小卡上方留位置給「⋯」與出席標籤，不壓到大頭貼 */
    body.v1529-clean-compact .v1529-card{padding-top:40px;}
    body.v1529-clean-compact .v1529-avatar{width:74px;height:74px;border-radius:20px;background:#e9ead7;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:0 0 74px;border:3px solid rgba(115,158,122,.28);}
    body.v1529-clean-compact .v1529-avatar-img{width:100%;height:100%;object-fit:cover;display:block;}
    body.v1529-clean-compact .v1529-avatar-fallback{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:38px;}
    body.v1529-clean-compact .v1529-name{font-weight:950;font-size:18px;line-height:1.15;min-height:22px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    body.v1529-clean-compact .v1529-mage{display:flex;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:900;line-height:1.2;color:#2f463b;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    body.v1529-clean-compact .v1529-stats{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;margin-top:auto;}
    body.v1529-clean-compact .v1529-stats b{font-size:12px;background:rgba(238,241,236,.85);border-radius:12px;padding:6px 3px;white-space:nowrap;}
    body.v1529-clean-compact .v1529-drawer{margin-top:16px;}
    body.v1529-clean-compact .v1529-drawer.empty{opacity:.78;}
    body.v1529-clean-compact .v1529-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;}
    body.v1529-clean-compact .v1529-drawer-title{font-size:20px;font-weight:950;}
    body.v1529-clean-compact .v1529-detail-wrap .st106-card{margin:0;max-width:none;}
    body.v1529-clean-compact .v1529-bottom{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;justify-content:flex-end;}
    /* 左側「今日課堂」：上課中最常用的任務清單放最上面，設定與工具放下面。
       用 order 排，不動各版本產生的 HTML（多層外掛會用字串比對插入內容）。 */
    body.v1529-clean-compact .v1529-left .v1529-panel{display:flex;flex-direction:column;}
    body.v1529-clean-compact .v1529-left .v1529-panel > *{order:50;}
    body.v1529-clean-compact .v1529-left .v1529-panel > h2{order:0;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-carry-panel{order:1;}
    body.v1529-clean-compact .v1529-left .v1529-panel > h3{order:2;margin-bottom:6px;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-progress-head{order:3;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-progress{order:4;margin-bottom:10px;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-flow{order:5;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-completion{order:6;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st1064-copilot{order:7;margin-top:12px;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st120-task-attr-picker{order:8;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st120-quest-box{order:9;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-time-row{order:20;margin-top:12px;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-hint{order:21;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-help{order:22;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st107-toolbar{order:30;margin-top:12px;}
    body.v1529-clean-compact .v1529-left .v1529-panel > .st106-note-box{order:40;}
    /* 任務屬性、投影/亮點牆/Replay：改成一排小按鈕 */
    body.v1529-clean-compact .st120-attr-buttons{display:flex;flex-wrap:wrap;gap:6px;}
    body.v1529-clean-compact .st120-attr-btn{width:auto !important;flex:0 0 auto;margin:0 !important;padding:7px 11px;font-size:13px;min-height:34px;}
    body.v1529-clean-compact .st120-task-attr-picker{padding:10px 12px;}
    body.v1529-clean-compact .st107-toolbar{display:flex !important;flex-wrap:wrap;gap:6px;}
    body.v1529-clean-compact .st107-toolbar button{width:auto !important;flex:1 1 auto;margin:0 !important;padding:8px 10px;font-size:13px;}
    /* 依課表的上課狀態提示（還沒到時間／今天不是上課日） */
    body.v1529-clean-compact .v1529-phase{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 14px;padding:12px 16px;border-radius:18px;background:#fff4cc;border:1px solid rgba(212,160,23,.4);color:#5e4500;font-weight:850;font-size:16px;}
    body.v1529-clean-compact .v1529-phase .btn{width:auto !important;white-space:nowrap;padding:10px 16px;font-size:15px;background:#25b45b !important;color:#fff !important;border:0;box-shadow:0 4px 12px rgba(37,180,91,.3);}
    body.dark-mode.v1529-clean-compact .v1529-phase{background:#3a3218;color:#ffe9a8;}
    body.v1529-clean-compact .v1529-paused-flow .st106-task{opacity:.85;}
    /* 角色詳細面板：下方滑出的面板 */
    body.v1529-clean-compact .v1529-sheet-backdrop{position:fixed;inset:0;background:rgba(20,30,24,.38);z-index:10040;animation:v1529Fade .18s ease;}
    body.v1529-clean-compact .v1529-drawer.v1529-sheet{position:fixed;left:50%;bottom:0;transform:translateX(-50%);width:min(1080px,calc(100vw - 24px));max-height:84vh;margin:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;z-index:10050;background:#fffdf6;border-radius:26px 26px 0 0;padding:0 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(20,30,24,.25);animation:v1529Up .22s ease;}
    body.v1529-clean-compact .v1529-sheet .v1529-drawer-head{position:sticky;top:0;z-index:2;background:inherit;margin:0 -16px 12px;padding:14px 16px 10px;border-bottom:1px solid rgba(70,93,78,.12);}
    body.v1529-clean-compact .v1529-sheet .v1529-drawer-head::before{content:"";position:absolute;left:50%;top:6px;width:44px;height:5px;border-radius:9px;background:rgba(70,93,78,.25);transform:translateX(-50%);}
    body.v1529-clean-compact .v1529-sheet .v1529-drawer-head .btn{padding:10px 18px;font-size:16px;}
    body.dark-mode.v1529-clean-compact .v1529-drawer.v1529-sheet{background:#1f2622;color:#eef3ee;}
    body.v1529-clean-compact.v1529-sheet-open{overflow:hidden;}
    @keyframes v1529Up{from{transform:translate(-50%,40px);opacity:.4}to{transform:translate(-50%,0);opacity:1}}
    @keyframes v1529Fade{from{opacity:0}to{opacity:1}}
    /* 點數模式小卡 */
    body.v1529-clean-compact .v1529-card.tap-points:active{transform:scale(.96);}
    body.v1529-clean-compact .v1529-more{position:absolute;left:6px;top:6px;width:34px;height:34px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;line-height:1;color:#35483d;background:rgba(232,236,232,.95);z-index:1;}
    body.v1529-clean-compact .v1529-float{position:absolute;left:50%;top:38%;transform:translate(-50%,0);font-size:30px;font-weight:950;color:#d5ad33;text-shadow:0 2px 0 #fff,0 4px 12px rgba(0,0,0,.18);pointer-events:none;animation:v1529Float .9s ease-out forwards;}
    @keyframes v1529Float{from{opacity:1;transform:translate(-50%,0) scale(.8)}30%{transform:translate(-50%,-14px) scale(1.15)}to{opacity:0;transform:translate(-50%,-46px) scale(1)}}
    /* 上課模式：上面已經有自己的「深色」按鈕，隱藏全域那顆（原本會擋住「退出」） */
    body.v1529-clean-compact #themeToggleBtn{display:none !important;}
    /* 同步列縮小、放在標題列中間，跟著頁面捲走，不再蓋住學生小卡 */
    body.v1529-clean-compact #syncStatusBar.sync-status{position:absolute !important;top:26px !important;bottom:auto !important;left:50% !important;right:auto !important;transform:translateX(-50%);max-width:calc(100vw - 420px);padding:7px 10px;font-size:12px;flex-wrap:nowrap;z-index:50;}
    body.v1529-clean-compact #syncStatusBar.sync-status > span:nth-child(2),
    body.v1529-clean-compact #syncStatusBar .sync-pending,
    body.v1529-clean-compact #syncStatusBar .sync-actions button:not(:first-child){display:none !important;}
    @media (max-width:720px){
      body.v1529-clean-compact #syncStatusBar.sync-status{position:static !important;transform:none;max-width:none;margin:0 12px 8px;justify-content:center;}
    }
    body.v1529-clean-compact [class*="v1528"],
    body.v1529-clean-compact .compact-battle-card{display:none!important;}
    @media (max-width:900px){
      body.v1529-clean-compact .v1529-shell{padding:12px;}
      body.v1529-clean-compact .v1529-layout{grid-template-columns:1fr;}
      body.v1529-clean-compact .v1529-left{order:2;}
      body.v1529-clean-compact .v1529-main{order:1;}
      body.v1529-clean-compact .v1529-grid{grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;}
      body.v1529-clean-compact .v1529-card{min-height:150px;border-radius:20px;padding:38px 8px 9px;}
      body.v1529-clean-compact .v1529-avatar{width:64px;height:64px;flex-basis:64px;}
      body.v1529-clean-compact .v1529-name{font-size:16px;}
      body.v1529-clean-compact .v1529-mage{font-size:10px;}
      body.v1529-clean-compact .v1529-stats b{font-size:11px;}
    }
  `;
  document.head.appendChild(style);

  console.info(`${VERSION} loaded. 可用：CompactCleanProbe() / CompactNoPollutionProbe() / CompactDrawerProbe('學生姓名') / CompactBattleToggleProbe('學生姓名')`);
})();
