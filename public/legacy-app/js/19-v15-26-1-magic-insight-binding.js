/* =========================================================
   V15.26.1 Magic Insight Binding
   Goal: make current student the single source for feedback XP / summary / note.
   This layer does NOT change start-class layout. It adds session binding and a
   textarea-change bridge so existing feedback clicks also update XP + summary.
   ========================================================= */
(function(){
  const VERSION = 'V15.26.1 Magic Insight Binding';
  const FILE = 'index_v15_25_magic_feedback_presets.html';
  const TITLE = '教學管理系統 ' + VERSION;
  const metrics = {
    installedAt: new Date().toISOString(),
    binds: 0,
    feedbackApplies: 0,
    xpWrites: 0,
    noteBridges: 0,
    domUpdates: 0,
    summaryChecks: 0,
    errors: [],
    lastSession: null,
    lastApply: null,
    lastXpWrite: null,
    lastBridge: null
  };
  const clean = v => String(v ?? '').trim();
  const now = () => new Date().toISOString();
  const uid = (p='v1524') => p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
  function arr(v){ return Array.isArray(v) ? v : []; }
  function safe(fn, fallback=null, where='safe'){
    try{ return fn(); }catch(e){ metrics.errors.push({where, at:now(), message:String(e?.message||e)}); return fallback; }
  }
  function cssEsc(s){ try{ return CSS.escape(String(s)); }catch(e){ return String(s).replace(/"/g,'\\"'); } }
  function stateObj(){ window.state = window.state || {}; return window.state; }
  function students(){ const st=stateObj(); if(!Array.isArray(st.students)) st.students=[]; return st.students; }
  function normalizeText(s){ return clean(s).replace(/\s+/g,''); }
  function studentById(id){ return students().find(s=>String(s?.id)===String(id)) || null; }
  function studentByName(name){
    const key = normalizeText(name);
    if(!key) return null;
    return students().find(s=>{
      const n = normalizeText(s?.name || s?.studentName || '');
      return String(s?.id)===String(name) || n===key || n.includes(key) || key.includes(n);
    }) || null;
  }
  function cardName(card){
    return clean(card?.querySelector?.('.st106-name,.st111-name,.student-name,[data-student-name]')?.textContent || card?.dataset?.studentName || '');
  }
  function cardId(card){
    if(!card) return '';
    if(card.dataset?.studentId) return clean(card.dataset.studentId);
    const ta = card.querySelector?.('textarea[id^="st106Remark_"]');
    if(ta?.id) return ta.id.replace(/^st106Remark_/,'');
    const panel = card.querySelector?.('.st140-feedback-panel[data-student-id]');
    if(panel?.dataset?.studentId) return clean(panel.dataset.studentId);
    return '';
  }
  function findCardByStudent(stOrName){
    const id = typeof stOrName === 'object' ? stOrName?.id : '';
    const name = typeof stOrName === 'object' ? stOrName?.name : stOrName;
    if(id){
      const ta = document.getElementById('st106Remark_' + id);
      if(ta) return ta.closest('.st106-card,.st111-card,.student-card,article,section,[data-student-id]') || ta.parentElement;
      const n = document.querySelector(`[data-student-id="${cssEsc(id)}"]`);
      if(n) return n.closest('.st106-card,.st111-card,.student-card,article,section,[data-student-id]') || n;
    }
    const key = normalizeText(name);
    if(key){
      for(const card of document.querySelectorAll('.st106-card,.st111-card,.student-card,article,[data-student-id]')){
        const txt = normalizeText(card.innerText || card.textContent || '');
        if(txt.includes(key)) return card;
      }
    }
    return null;
  }
  function resolveFromElement(el){
    let node = el && el.nodeType ? el : null;
    const panel = node?.closest?.('.st140-feedback-panel');
    const card = node?.closest?.('.st106-card,.st111-card,.student-card,article,section,[data-student-id]') || panel?.closest?.('.st106-card,.st111-card,.student-card,article,section,[data-student-id]');
    let id = clean(panel?.dataset?.studentId || cardId(card));
    let st = id ? studentById(id) : null;
    if(!st && card){
      const nm = cardName(card) || (card.innerText||'').split('\n').map(clean).find(Boolean);
      st = studentByName(nm);
      if(st) id = st.id;
    }
    return {id, student: st || (id ? {id, name:cardName(card)||id, __domOnly:true} : null), card, panel};
  }
  function bindSession(ref='', el=null){
    let st = null, id = '', source = '';
    const key = clean(ref);
    if(key){
      st = studentByName(key) || studentById(key);
      if(st){ id = st.id; source = 'argument'; }
    }
    if(!id && el){
      const r = resolveFromElement(el);
      if(r.id){ id=r.id; st=r.student; source='element'; }
    }
    if(!id && window.feedbackRuntime?.studentId){
      id = window.feedbackRuntime.studentId;
      st = studentById(id) || window.feedbackRuntime.student || {id, name:window.feedbackRuntime.studentName||id, __runtimeOnly:true};
      source = 'feedbackRuntime.studentId';
    }
    if(!id && key){
      const card = findCardByStudent(key);
      const r = resolveFromElement(card);
      if(r.id){ id=r.id; st=r.student; source='dom-name'; }
    }
    if(!id){
      const active = document.activeElement;
      const r = resolveFromElement(active);
      if(r.id){ id=r.id; st=r.student; source='activeElement'; }
    }
    if(!id){
      const selected = document.querySelector('.st106-card.selected,.st111-card.selected,.student-card.selected,[data-student-id].selected,.st106-card.active,.st111-card.active,[data-student-id].active');
      const r = resolveFromElement(selected);
      if(r.id){ id=r.id; st=r.student; source='selectedCard'; }
    }
    const card = findCardByStudent(st || id || key);
    const textarea = id ? document.getElementById('st106Remark_' + id) : card?.querySelector?.('textarea[id^="st106Remark_"]') || null;
    const session = window.runtimeSession = window.runtimeSession || {};
    if(id){
      session.version = VERSION;
      session.studentId = id;
      session.studentName = st?.name || cardName(card) || id;
      session.studentObject = st || studentById(id) || {id, name:session.studentName, __sessionOnly:true};
      session.cardEl = card || null;
      session.textareaEl = textarea || null;
      session.source = source;
      session.updatedAt = now();
      window.currentStudent = session.studentObject;
      window.selectedStudent = session.studentObject;
      window.activeStudent = session.studentObject;
      if(window.feedbackRuntime){
        window.feedbackRuntime.student = session.studentObject;
        window.feedbackRuntime.studentId = id;
        window.feedbackRuntime.studentName = session.studentName;
        window.feedbackRuntime.cardEl = card || window.feedbackRuntime.cardEl || null;
        window.feedbackRuntime.textareaEl = textarea || window.feedbackRuntime.textareaEl || null;
      }
      if(window.STUDENT_RUNTIME) window.STUDENT_RUNTIME.activeStudent = session.studentObject;
      metrics.binds++;
    }
    metrics.lastSession = {id:id||null, name:session.studentName||st?.name||null, source:source||null, textareaFound:!!textarea, cardFound:!!card, at:now()};
    return {ok:!!id, id, student: st || session.studentObject || null, session:{...session, cardEl:!!session.cardEl, textareaEl:!!session.textareaEl}, source, cardFound:!!card, textareaFound:!!textarea};
  }
  function getPreset(index=0, el=null){
    const rt = window.feedbackRuntime || {};
    let p = rt.activePresetObject || null;
    let source = p ? 'runtime.activePresetObject' : '';
    const chip = el?.closest?.('.st140-chip') || null;
    if(chip?.dataset?.presetId && Array.isArray(rt.presets)){
      const hit = rt.presets.find(x=>String(x.id)===String(chip.dataset.presetId));
      if(hit){ p = hit; source = 'chip.dataset.presetId'; }
    }
    if(!p && Array.isArray(rt.presets)){
      const active = rt.presets.filter(x=>String(x.cat)===String(rt.activeCategory||'breath'));
      p = active[Number(index)||0] || rt.presets[Number(index)||0] || null;
      if(p) source = 'runtime.index';
    }
    if(!p && chip){
      const raw = clean(chip.innerText || chip.textContent || '');
      const m = raw.match(/(.+?)\s*\+\s*(\d+)\s*XP/i);
      p = {id: chip.dataset?.presetId || uid('preset'), cat: chip.dataset?.cat || rt.activeCategory || 'breath', text: clean(m?.[1] || raw.replace(/\+\s*\d+\s*XP/i,'')), xp: Number(m?.[2] || chip.dataset?.xp || 0)||0, type: chip.dataset?.type || chip.dataset?.cat || 'breath', kind: chip.dataset?.kind || 'praise'};
      source = 'chip.text';
    }
    if(p && rt){
      rt.activePresetId = p.id;
      rt.activePresetObject = p;
      rt.activePresetSource = source;
    }
    return {preset:p, source};
  }
  function classCtx(){
    /* 2026-12-02：classContext 是 let 宣告，不在 window 上；以前一直讀到空白，成長紀錄的班級、學校存成空的 */
    const cc = (typeof classContext !== 'undefined' && classContext) ? classContext : (window.classContext || {});
    return {
      classId: cc.classId || '',
      schoolId: cc.schoolId || '',
      termId: cc.termId || (typeof currentAcademicTermId === 'function' ? currentAcademicTermId() : ''),
      date: cc.date || (typeof today === 'function' ? today() : new Date().toISOString().slice(0,10))
    };
  }
  function typeColor(type){ return safe(()=>window.st106TypeColor?.(type),''); }
  function typeName(type){ return safe(()=>window.st106TypeName?.(type), type || '成長'); }
  function xpTotal(id){ return arr(stateObj().growthLogs).filter(l=>String(l?.studentId)===String(id)).reduce((s,l)=>s+(Number(l.xp ?? l.points ?? 0)||0),0); }
  function recentLogs(id,n=8){ return arr(stateObj().growthLogs).filter(l=>String(l?.studentId)===String(id)).slice(-n); }
  function appendNote(id, text){
    const ta = document.getElementById('st106Remark_' + id) || window.runtimeSession?.textareaEl || null;
    if(!ta) return {ok:false,error:'textarea-not-found'};
    const old = clean(ta.value);
    const parts = old.split(/\n|｜/).map(clean).filter(Boolean);
    if(!parts.includes(clean(text))) ta.value = old ? old + '\n' + text : text;
    safe(()=>ta.dispatchEvent(new Event('input',{bubbles:true})),null,'note.input');
    safe(()=>ta.dispatchEvent(new Event('change',{bubbles:true})),null,'note.change');
    return {ok:true,value:ta.value,textareaId:ta.id};
  }
  function writeXp(id, preset, reason='manual'){
    const st = stateObj();
    if(!Array.isArray(st.growthLogs)) st.growthLogs=[];
    if(!Array.isArray(st.activityLogs)) st.activityLogs=[];
    const xp = Number(preset?.xp || 0) || 0;
    const type = preset?.type || preset?.cat || 'breath';
    const before = xpTotal(id);
    const log = {
      id: uid('growth'), studentId:id, ...classCtx(),
      type, color:typeColor(type), xp, points:xp,
      feedback:preset?.text || '', text:preset?.text || '',
      date: now(), createdAt: now(),
      source:'v15.24_student_session_feedback', reason,
      category:preset?.cat || window.feedbackRuntime?.activeCategory || '', presetId:preset?.id || window.feedbackRuntime?.activePresetId || ''
    };
    st.growthLogs.push(log);
    st.activityLogs.push({id:uid('act'), type:'growth', studentId:id, classId:log.classId, schoolId:log.schoolId, text:`${log.feedback} +${xp}XP`, date:now(), source:log.source});
    const after = xpTotal(id);
    metrics.xpWrites++;
    metrics.lastXpWrite = {id, before, after, delta:after-before, xp, log, at:now()};
    updateXpDom(id, after);
    safe(()=>window.v1518RefreshAbilityNow?.(id),null,'ability18');
    safe(()=>window.v1516RefreshAbilityNow?.(id),null,'ability16');
    scheduleSave();
    return {ok:true,before,after,delta:after-before,xp,log};
  }
  function updateXpDom(id,total=xpTotal(id)){
    let changed=0;
    const card = findCardByStudent({id, name:studentById(id)?.name});
    const scope = card || document;
    safe(()=>{
      scope.querySelectorAll('.st106-xp,.st111-stat,[class*=xp],[class*=XP]').forEach(el=>{
        const txt = el.textContent || '';
        if(/XP|xp|經驗|成長/.test(txt) || /xp/i.test(String(el.className||''))){
          const next = /\d/.test(txt) ? txt.replace(/(XP\s*[：:]?\s*)\d+/i, `$1${total}`).replace(/(經驗\s*[：:]?\s*)\d+/i, `$1${total}`) : `XP：${total}`;
          if(next!==txt){ el.textContent=next; changed++; }
        }
      });
      scope.querySelectorAll('.st106-mini-fill,.st111-xp-fill,[class*=mini-fill],[class*=progress-fill]').forEach(bar=>{bar.style.width=Math.min(100,Math.max(0,total%100))+'%'; changed++;});
    },null,'updateXpDom');
    metrics.domUpdates += changed;
    return {changed,total,cardFound:!!card};
  }
  let saveTimer=null;
  function scheduleSave(){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{
      safe(()=>window.markDirty?.('V15.24 feedback session'),null,'markDirty');
      safe(()=>window.v1520FlushAll?.(),null,'flushAll');
      safe(()=>window.v1519FlushSnapshotNow?.(),null,'snapshotFlush');
      safe(()=>window.saveState?.(),null,'saveState');
    },700);
  }
  function sessionApply(nameOrId='', index=0, el=null, dryRun=false){
    const session = bindSession(nameOrId, el || document.activeElement);
    const preset = getPreset(index, el || document.activeElement);
    const result = {version:VERSION, dryRun, session, preset, canApply:!!(session.id && preset.preset), before: session.id ? xpTotal(session.id) : null};
    if(dryRun){ console.log('V15.24 RuntimeWriteProbe', result); return result; }
    if(!result.canApply){ result.ok=false; result.error = !session.id ? 'student-not-bound' : 'preset-not-found'; console.warn('V15.24 apply blocked', result); return result; }
    const note = appendNote(session.id, preset.preset.text);
    const xp = writeXp(session.id, preset.preset, 'sessionApply');
    result.ok = true; result.note = note; result.xp = xp; result.after = xpTotal(session.id); result.summary = summaryProbe(session.student?.name || session.id, false);
    metrics.feedbackApplies++; metrics.lastApply = result;
    console.log('V15.24 feedback session applied', result);
    return result;
  }
  let lastChip=null;
  document.addEventListener('pointerdown', ev=>{
    const chip=ev.target?.closest?.('.st140-chip');
    if(chip) lastChip={el:chip, at:performance.now(), text:chip.innerText||chip.textContent||''};
  }, true);
  // Existing V15.23 click handler already applies note. This bridge catches its textarea input event and ensures XP/log/session are written.
  document.addEventListener('input', ev=>{
    const ta=ev.target;
    if(!ta?.id?.startsWith?.('st106Remark_')) return;
    const fresh = lastChip && performance.now()-lastChip.at < 2500;
    if(!fresh) return;
    const id = ta.id.replace(/^st106Remark_/,'');
    const session = bindSession(id, lastChip.el || ta);
    const preset = getPreset(0, lastChip.el);
    const text = clean(preset.preset?.text || '');
    if(!session.id || !preset.preset || !text) return;
    const st = stateObj(); if(!Array.isArray(st.growthLogs)) st.growthLogs=[];
    const exists = st.growthLogs.slice(-12).some(l=>String(l.studentId)===String(session.id) && String(l.presetId||'')===String(preset.preset.id||'') && String(l.feedback||l.text||'')===text);
    if(!exists){
      const xp = writeXp(session.id, preset.preset, 'textareaBridge');
      metrics.noteBridges++; metrics.lastBridge={session,preset,xp,at:now()};
      console.log('V15.24 textarea bridge wrote XP', metrics.lastBridge);
    }else{
      updateXpDom(session.id, xpTotal(session.id));
    }
  }, true);
  function sessionProbe(name){
    const session = bindSession(name, document.activeElement);
    const id = session.id;
    const result = {
      version:VERSION, name:name||null,
      currentStudent: window.currentStudent || null,
      feedbackStudent: window.feedbackRuntime?.student || null,
      runtimeSession: window.runtimeSession ? {...window.runtimeSession, cardEl:!!window.runtimeSession.cardEl, textareaEl:!!window.runtimeSession.textareaEl} : null,
      sameStudent: !!(window.currentStudent && window.feedbackRuntime?.student && String(window.currentStudent.id)===String(window.feedbackRuntime.student.id)),
      xp: id ? xpTotal(id) : null,
      points: id ? safe(()=>window.st106Points?.(id), null, 'points') : null,
      classLogsCount: arr(stateObj().growthLogs).filter(l=>String(l.classId||'')===String(window.classContext?.classId||'')).length,
      studentLogsCount: id ? recentLogs(id,9999).length : 0,
      lastStudentLog: id ? recentLogs(id,1)[0] || null : null,
      metrics:{...metrics},
      diagnosis:[]
    };
    if(!id) result.diagnosis.push('目前仍無法綁定學生：請確認學生卡片或姓名。');
    if(id && !session.textareaFound) result.diagnosis.push('已綁定學生，但畫面上沒有該學生的備註欄。');
    if(!result.diagnosis.length) result.diagnosis.push('Student Session Runtime 已綁定。');
    console.log('V15.24 SessionProbe', result); return result;
  }
  function xpProbe(name){ const s=bindSession(name,document.activeElement); const id=s.id; const result={version:VERSION,student:s.student?{id:s.student.id,name:s.student.name}:null,total:id?xpTotal(id):null,recentLogs:id?recentLogs(id,10):[],lastXp:metrics.lastXpWrite,metrics:{...metrics}}; console.log('V15.24 FeedbackXpProbe',result); return result; }
  function summaryProbe(name, log=true){
    metrics.summaryChecks++;
    const s=bindSession(name,document.activeElement); const id=s.id; const ctx=classCtx();
    const all=arr(stateObj().growthLogs);
    const classLogs=all.filter(l=>String(l.classId||'')===String(ctx.classId||''));
    let text=''; let data=null;
    safe(()=>{ data=window.st1063LessonSummaryData?.(); },null,'summaryData');
    safe(()=>{ text=window.st1063SummaryText?.() || ''; },null,'summaryText');
    const result={version:VERSION,student:s.student?{id:s.student.id,name:s.student.name}:null,classContext:ctx,classLogs:classLogs.slice(-10),studentClassLogs:id?classLogs.filter(l=>String(l.studentId)===String(id)).slice(-10):[],summaryData:data,summaryTextIncludesStudent:s.student?.name?text.includes(s.student.name):false,summaryTextPreview:text.slice(0,700),metrics:{...metrics}};
    if(log) console.log('V15.24 FeedbackSummaryProbe', result); return result;
  }
  function fullTest(name,index=0){ const before=xpProbe(name); const applied=sessionApply(name,index,document.activeElement,false); const after=xpProbe(name); const summary=summaryProbe(name); const result={version:VERSION,before,applied,after,summary}; console.log('V15.24 ApplyFeedbackFullTest',result); return result; }
  function bindProbe(name){ const result={session:sessionProbe(name), action:sessionApply(name,0,document.activeElement,true), xp:xpProbe(name), summary:summaryProbe(name)}; console.log('V15.24 StudentBindProbe',result); return result; }
  function runtimeWriteProbe(name,index=0){ return sessionApply(name,index,document.activeElement,true); }

  // Public overrides
  window.SessionProbe = sessionProbe;
  window.StudentBindProbe = bindProbe;
  window.RuntimeWriteProbe = runtimeWriteProbe;
  window.StudentRuntimeProbe = sessionProbe;
  window.FeedbackXpProbe = xpProbe;
  window.FeedbackSummaryProbe = summaryProbe;
  window.ApplyFeedbackFullTest = fullTest;
  window.ApplyFeedbackTest = function(name,index=0){ return sessionApply(name,index,document.activeElement,false); };
  window.FeedbackActionProbe = function(name,index=0,dryRun=true){ return sessionApply(name,index,document.activeElement,!!dryRun); };
  safe(()=>{
    if(window.ST140_PanfluteFeedback){
      window.ST140_PanfluteFeedback.apply = function(studentId,index){ return sessionApply(studentId,index,document.activeElement,false); };
      window.ST140_PanfluteFeedback.applyFeedback = window.ST140_PanfluteFeedback.apply;
    }
  },null,'patchST140');
  if(!window.v15232FlushSnapshotNow){
    window.v15232FlushSnapshotNow=function(){ return safe(()=>window.v1520FlushAll?.() || window.v1519FlushSnapshotNow?.() || window.saveState?.(), {ok:false,error:'no-flush'}, 'flushAlias'); };
  }
  function titleGuard(){ safe(()=>{document.title=TITLE; document.querySelectorAll('.version').forEach(v=>v.textContent=VERSION);},null,'titleGuard'); }
  titleGuard(); setTimeout(titleGuard,300); setTimeout(titleGuard,1500); setInterval(titleGuard,4000);
  console.log(`${VERSION} loaded. 可用：SessionProbe('學生姓名') / StudentBindProbe('學生姓名') / RuntimeWriteProbe('學生姓名',0) / ApplyFeedbackFullTest('學生姓名',0) / MagicFeedbackProbe('學生姓名') / ResetMagicFeedbackPresets()`);
})();
