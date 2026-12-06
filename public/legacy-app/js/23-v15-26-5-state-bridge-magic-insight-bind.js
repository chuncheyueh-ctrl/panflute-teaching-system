/* =========================================================
   V15.26.5 STATE BRIDGE + MAGIC INSIGHT BIND FIX
   Base: V15.26.4 Magic Insight Live Bridge
   Goal:
   - 修正後段 Runtime patch 只讀 window.state，但原始系統多數資料在 lexical state。
   - 不動點名、不動路由、不動開始上課 render。
   - 讓 Magic Insight / Session / Feedback probes 都讀同一份真正 state。
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.26.5 State Bridge Magic Insight Fix';
  const FILE = 'index_v15_26_5_state_bridge_magic_insight_fix.html';
  const TITLE = '教學管理系統 ' + VERSION;
  if(window.__V15265_STATE_BRIDGE_INSIGHT__) return;
  window.__V15265_STATE_BRIDGE_INSIGHT__ = true;

  const safe = (fn, fb=null, tag='') => { try { return fn(); } catch(e){ console.warn('V15.26.5 safe', tag, e); return fb; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = s => String(s ?? '').trim();

  function stateRef(){
    let lexical = null;
    try{ if(typeof state === 'object' && state) lexical = state; }catch(e){}
    if(lexical){
      try{ window.state = lexical; }catch(e){}
      return lexical;
    }
    if(!window.state || typeof window.state !== 'object') window.state = {};
    return window.state;
  }

  function ensureStateBridge(){
    const st = stateRef();
    ['students','growthLogs','activityLogs','pointLogs','courseNotes'].forEach(k=>{
      if(!Array.isArray(st[k])) st[k] = [];
    });
    if(!st.settings || typeof st.settings !== 'object') st.settings = {};
    return st;
  }

  function arr(v){ return Array.isArray(v) ? v : []; }
  function normText(s){ return clean(s).replace(/\s+/g,''); }
  function students(){ return arr(ensureStateBridge().students); }
  function findStudent(ref){
    ensureStateBridge();
    const key = normText(ref || '');
    if(key){
      let hit = students().find(s => String(s?.id) === clean(ref) || normText(s?.name || s?.studentName || '') === key);
      if(hit) return hit;
      hit = students().find(s => {
        const n = normText(s?.name || s?.studentName || '');
        return n && (n.includes(key) || key.includes(n));
      });
      if(hit) return hit;
    }
    const ids = [
      window.runtimeSession?.studentId,
      window.feedbackRuntime?.studentId,
      window.currentStudent?.id,
      window.selectedStudent?.id,
      document.querySelector('[data-student-id]')?.dataset?.studentId
    ].filter(Boolean);
    for(const id of ids){
      const hit = students().find(s => String(s?.id) === String(id));
      if(hit) return hit;
    }
    return window.runtimeSession?.student || window.feedbackRuntime?.student || window.currentStudent || window.selectedStudent || null;
  }

  const MAGIC = (Array.isArray(window.MAGIC_ABILITIES) && window.MAGIC_ABILITIES.length === 7)
    ? window.MAGIC_ABILITIES
    : [
      {id:'focus',note:'Do',name:'定心魔法',label:'Do 定心魔法',short:'定心',core:'專注',icon:'🎯',color:'#31b77a',aliases:['focus','attitude','practice','學習態度','練習態度','專注','定心','自我管理','挑戰精神','自主練習']},
      {id:'resonance',note:'Re',name:'共鳴魔法',label:'Re 共鳴魔法',short:'共鳴',core:'聆聽',icon:'👂',color:'#22a6b3',aliases:['resonance','ensemble','help','teamwork','合奏','聆聽','共鳴','合作','幫助同學','同步']},
      {id:'time',note:'Mi',name:'時間魔法',label:'Mi 時間魔法',short:'時間',core:'節奏',icon:'🥁',color:'#f2a93b',aliases:['time','rhythm','節奏','時間','拍點','拍子','律動','速度']},
      {id:'rune',note:'Fa',name:'符文魔法',label:'Fa 符文魔法',short:'符文',core:'視譜',icon:'📖',color:'#8b6cf6',aliases:['rune','reading','score','視譜','讀譜','符文','樂譜','音符']},
      {id:'wind',note:'Sol',name:'風之魔法',label:'Sol 風之魔法',short:'風之',core:'氣息',icon:'🌬️',color:'#2fb37b',aliases:['wind','breath','氣息','氣流','呼吸','風之','長音','換氣']},
      {id:'soul',note:'La',name:'靈魂魔法',label:'La 靈魂魔法',short:'靈魂',core:'音色',icon:'💧',color:'#4b8df8',aliases:['soul','tone','音色','吐音','靈魂','美感','表達','情感']},
      {id:'star',note:'Si',name:'星辰魔法',label:'Si 星辰魔法',short:'星辰',core:'創造',icon:'✨',color:'#68707a',aliases:['star','creativity','創造','星辰','即興','想像','創作','特色']}
    ];
  const OLD = {breath:'wind',wind:'wind',tone:'soul',articulation:'soul',rhythm:'time',score:'rune',reading:'rune',ensemble:'resonance',teamwork:'resonance',help:'resonance',practice:'focus',attitude:'focus',challenge:'focus'};
  function norm(input){
    const raw = clean(input); if(!raw) return 'focus';
    const low = raw.toLowerCase();
    if(OLD[low]) return OLD[low];
    const hit = MAGIC.find(a =>
      a.id === low || a.name === raw || a.label === raw || a.short === raw || a.core === raw ||
      raw.includes(a.name) || raw.includes(a.label) || raw.includes(a.short) ||
      String(a.note).toLowerCase() === low || raw.startsWith(a.note + ' ') ||
      (a.aliases||[]).some(x => raw.includes(String(x)) || low === String(x).toLowerCase())
    );
    return hit ? hit.id : 'focus';
  }

  function logs(studentId){
    return arr(ensureStateBridge().growthLogs).filter(l => String(l?.studentId) === String(studentId));
  }
  function scores(studentId){
    const out = Object.fromEntries(MAGIC.map(a => [a.id, 0]));
    logs(studentId).forEach(l => {
      const xp = Math.max(0, Number(l?.xp ?? l?.points ?? 0) || 0);
      if(!xp) return;
      const text = `${l.magicType||''} ${l.type||''} ${l.category||''} ${l.cat||''} ${l.feedback||''} ${l.text||''} ${l.presetId||''}`;
      const id = norm(l.magicType || l.type || l.category || l.cat || text);
      out[id] = (out[id] || 0) + xp;
    });
    return out;
  }
  function percentages(studentId){
    const sc = scores(studentId);
    const vals = Object.values(sc).map(v=>Number(v)||0);
    const max = Math.max(40, ...vals);
    const out = {};
    MAGIC.forEach(a => {
      const raw = Number(sc[a.id]) || 0;
      out[a.id] = raw > 0 ? Math.max(18, Math.min(100, Math.round(raw / max * 100))) : 0;
    });
    return out;
  }
  function comment(studentId){
    const sc = scores(studentId);
    const top = MAGIC.slice().sort((a,b)=>(sc[b.id]||0)-(sc[a.id]||0))[0];
    if(!top || !(sc[top.id] > 0)) return '尚無七大魔法成長資料；使用魔法 XP 或快捷評語後會開始累積。';
    return ({
      focus:'定心魔法正在成長，專注與自我管理越來越穩定。',
      resonance:'共鳴魔法正在成長，聆聽與合奏同步正在提升。',
      time:'時間魔法正在成長，節拍與秩序感逐漸穩定。',
      rune:'符文魔法正在成長，適合挑戰更多視譜與音符任務。',
      wind:'風之魔法正在成長，氣流與呼吸控制越來越穩。',
      soul:'靈魂魔法正在成長，音色、美感與表達力正在提升。',
      star:'星辰魔法正在成長，想像力、即興與創作力正在展開。'
    })[top.id] || `${top.name}正在成長。`;
  }
  function insightHtml(studentId){
    const p = percentages(studentId);
    return `<div class="st111-insight v15261-magic-insight v15265-state-bridge-insight" data-live-student-id="${esc(studentId)}">
      <div class="st111-insight-title">🧠 能力洞察 <span style="opacity:.55;font-size:12px">七大魔法</span></div>
      ${MAGIC.map(a=>{
        const pct = Number.isFinite(Number(p[a.id])) ? Number(p[a.id]) : 0;
        const width = pct > 0 ? Math.max(5,pct) : 0;
        return `<div class="st111-ability-row v15261-magic-row" data-magic-type="${esc(a.id)}">
          <div class="st111-ability-name"><span>${a.icon}</span><span>${esc(a.note)} ${esc(a.short)}</span></div>
          <div class="st111-ability-bar"><div class="st111-ability-fill" style="width:${width}%;background:${esc(a.color)}"></div></div>
          <div>${pct}%</div>
        </div>`;
      }).join('')}
      <div class="st111-magic-comment">${esc(comment(studentId))}</div>
    </div>`;
  }

  function rows(){
    return [...document.querySelectorAll('.st111-ability-row,.v15261-magic-row,.v1526-magic-row')].map(r=>({
      type:r.dataset.magicType||'',
      text:(r.innerText||'').replace(/\s+/g,' ').trim(),
      width:r.querySelector('.st111-ability-fill,.st106-rowfill,.start933-rowfill,.sc939-rowfill')?.style?.width || '',
      undefined:(r.innerText||'').includes('undefined')
    })).slice(0,20);
  }

  function refresh(ref){
    installGlobals();
    const st = findStudent(ref);
    if(!st?.id) return {ok:false,error:'student-not-found',ref,stateStudents:students().length,windowStateStudents:arr(window.state?.students).length};
    const html = insightHtml(st.id);
    const targets = [...document.querySelectorAll('.v15261-magic-insight,.v1526-magic-insight,.st111-insight')];
    let changed = 0;
    const seen = new Set();
    targets.forEach(el=>{
      if(!el || seen.has(el)) return; seen.add(el);
      const scopeStudent = el.closest('[data-student-id]')?.dataset?.studentId || el.dataset.liveStudentId || st.id;
      if(String(scopeStudent) !== String(st.id) && targets.length > 1) return;
      try{ el.outerHTML = html; changed++; }catch(e){ console.warn('V15.26.5 refresh target failed', e); }
    });
    if(!changed){
      const card = document.querySelector(`[data-student-id="${CSS.escape(st.id)}"]`);
      const old = card?.querySelector?.('.st111-insight,.v15261-magic-insight,.v1526-magic-insight');
      if(old){ try{ old.outerHTML = html; changed++; }catch(e){} }
    }
    return {ok:true,version:VERSION,student:{id:st.id,name:st.name},changed,scores:scores(st.id),percentages:percentages(st.id),rows:rows()};
  }

  function installGlobals(){
    ensureStateBridge();
    window.MAGIC_ABILITIES = MAGIC;
    window.MagicAbilityMap = MAGIC;
    window.magicAbilitySystem = window.magicAbilitySystem || {version:VERSION, abilities:MAGIC};
    window.normalizeMagicAbilityType = norm;
    window.st111AbilityScores = scores;
    window.st111AbilityPercentages = percentages;
    window.st111MagicComment = comment;
    window.st111AbilityBarsHtml = insightHtml;
    safe(()=>{ st111AbilityScores = scores; },null,'lex scores');
    safe(()=>{ st111AbilityPercentages = percentages; },null,'lex pct');
    safe(()=>{ st111MagicComment = comment; },null,'lex comment');
    safe(()=>{ st111AbilityBarsHtml = insightHtml; },null,'lex html');
  }

  function refreshSoon(ref){
    setTimeout(()=>refresh(ref),0);
    setTimeout(()=>refresh(ref),180);
    setTimeout(()=>refresh(ref),700);
  }

  document.addEventListener('click', ev=>{
    const chip = ev.target?.closest?.('.st140-chip,[data-preset-id],[data-magic-preset-id]');
    if(!chip) return;
    const card = chip.closest('[data-student-id]');
    const id = card?.dataset?.studentId || window.runtimeSession?.studentId || window.currentStudent?.id || '';
    refreshSoon(id || '');
  }, true);
  document.addEventListener('input', ev=>{
    const id = String(ev.target?.id || '').replace(/^st106Remark_/,'');
    if(id && id !== String(ev.target?.id || '')) refreshSoon(id);
  }, true);

  function patchFunction(name){
    const old = window[name];
    if(typeof old !== 'function' || old.__v15265Wrapped) return;
    const fn = function(studentRef, ...args){
      ensureStateBridge();
      const before = InsightFlowProbe(studentRef, false);
      const result = old.apply(this, [studentRef, ...args]);
      refreshSoon(studentRef);
      if(name === 'ApplyFeedbackFullTest') console.log('V15.26.5 wrapped full test', {before,result,after:InsightFlowProbe(studentRef,false)});
      return result;
    };
    fn.__v15265Wrapped = true;
    window[name] = fn;
  }

  function InsightStateBridgeProbe(){
    const st = ensureStateBridge();
    const result = {
      version:VERSION,
      file:FILE,
      lexicalStateAccessible: safe(()=>typeof state === 'object' && !!state, false),
      windowStateSameAsLexical: safe(()=>window.state === state, false),
      studentsCount: arr(st.students).length,
      growthLogsCount: arr(st.growthLogs).length,
      sampleStudents: arr(st.students).slice(0,5).map(s=>({id:s.id,name:s.name||s.studentName}))
    };
    console.log('V15.26.5 InsightStateBridgeProbe', result);
    return result;
  }

  function InsightFlowProbe(name, log=true){
    installGlobals();
    const st = findStudent(name);
    const id = st?.id || '';
    const result = {
      version:VERSION,
      file:FILE,
      student: st ? {id:st.id,name:st.name||st.studentName} : null,
      totalXp: id ? logs(id).reduce((s,l)=>s+(Number(l.xp??l.points??0)||0),0) : null,
      logCount: id ? logs(id).length : 0,
      recentLogs: id ? logs(id).slice(-8).map(l=>({type:l.type,magicType:l.magicType,category:l.category,cat:l.cat,xp:l.xp,feedback:l.feedback,text:l.text,source:l.source})) : [],
      scores: id ? scores(id) : null,
      percentages: id ? percentages(id) : null,
      rows: rows(),
      state: {students: students().length, growthLogs: arr(ensureStateBridge().growthLogs).length},
      diagnosis: []
    };
    if(!st) result.diagnosis.push('找不到學生：通常是 window.state 與原始 state 沒接上，或姓名不同。');
    else if(result.logCount === 0) result.diagnosis.push('學生找到了，但沒有 growthLogs。');
    else result.diagnosis.push('學生與 growthLogs 皆可讀取。');
    if(log) console.log('V15.26.5 InsightFlowProbe', result);
    return result;
  }

  function InsightRefreshProbe(name){ const result = refresh(name); console.log('V15.26.5 InsightRefreshProbe', result); return result; }
  function MagicFeedbackProbe(name){
    installGlobals();
    const rt = window.feedbackRuntime || {};
    const st = findStudent(name);
    const result = {version:VERSION, alias:true, student:st?{id:st.id,name:st.name||st.studentName}:null, activeCategory:rt.activeCategory, categories:rt.categories||[], presetCount:(rt.presets||[]).length, presetsForActive:(rt.presets||[]).filter(p=>norm(p.cat||p.type)===norm(rt.activeCategory||'focus')).slice(0,8)};
    console.log('V15.26.5 MagicFeedbackProbe', result); return result;
  }
  function InsightApplyProbe(name,index=0){
    const before = InsightFlowProbe(name,false);
    const result = typeof window.ApplyFeedbackTest === 'function' ? window.ApplyFeedbackTest(name,index) : {ok:false,error:'ApplyFeedbackTest missing'};
    const refreshed = refresh(name);
    const after = InsightFlowProbe(name,false);
    const out = {version:VERSION,before,applied:result,refreshed,after};
    console.log('V15.26.5 InsightApplyProbe', out); return out;
  }

  installGlobals();
  ['ApplyFeedbackTest','ApplyFeedbackFullTest','quickAddGrowthXp','startClassAddXp'].forEach(patchFunction);
  window.InsightStateBridgeProbe = InsightStateBridgeProbe;
  window.InsightFlowProbe = InsightFlowProbe;
  window.InsightRefreshProbe = InsightRefreshProbe;
  window.MagicInsightRefresh = refresh;
  window.MagicFeedbackProbe = MagicFeedbackProbe;
  window.InsightApplyProbe = InsightApplyProbe;

  safe(()=>{ document.title = TITLE; document.querySelectorAll('.version').forEach(v=>v.textContent=VERSION); });
  setTimeout(()=>safe(()=>refresh(window.runtimeSession?.studentId || window.currentStudent?.id || '')),300);
  console.log(`${VERSION} loaded. 可用：InsightStateBridgeProbe() / InsightFlowProbe('學生姓名') / InsightRefreshProbe('學生姓名') / InsightApplyProbe('學生姓名',0) / MagicFeedbackProbe('學生姓名')`);
})();
