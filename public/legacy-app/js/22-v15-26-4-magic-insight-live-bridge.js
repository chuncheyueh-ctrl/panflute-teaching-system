/* =========================================================
   V15.26.4 Magic Insight Live Bridge
   Base: V15.26.3 Boot Source Kill
   目的：修能力洞察讀條不即時更新；不動點名、不動路由、不動開始上課內容。
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.26.4 Magic Insight Live Bridge';
  const FILE = 'index_v15_26_4_magic_insight_live_bridge.html';
  const TITLE = '教學管理系統 ' + VERSION;
  if(window.__V15264_MAGIC_INSIGHT_LIVE__) return;
  window.__V15264_MAGIC_INSIGHT_LIVE__ = true;

  const safe = (fn, fb=null) => { try { return fn(); } catch(e){ console.warn('V15.26.4 safe', e); return fb; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const now = () => new Date().toISOString();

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
    const raw = String(input ?? '').trim();
    if(!raw) return 'focus';
    const low = raw.toLowerCase();
    if(OLD[low]) return OLD[low];
    const hit = MAGIC.find(a =>
      a.id === low ||
      a.name === raw ||
      a.label === raw ||
      a.short === raw ||
      a.core === raw ||
      raw.includes(a.name) ||
      raw.includes(a.label) ||
      raw.includes(a.short) ||
      String(a.note).toLowerCase() === low ||
      raw.startsWith(a.note + ' ') ||
      raw.includes(a.note + ' ' + a.short) ||
      (a.aliases || []).some(x => raw.includes(String(x)) || low === String(x).toLowerCase())
    );
    return hit ? hit.id : 'focus';
  }

  function findStudent(ref){
    const key = String(ref || '').trim();
    const students = Array.isArray(window.state?.students) ? window.state.students : [];
    if(key){
      const exact = students.find(s => String(s?.id) === key || String(s?.name || '') === key);
      if(exact) return exact;
      const fuzzy = students.find(s => String(s?.name || '').includes(key) || key.includes(String(s?.name || '')));
      if(fuzzy) return fuzzy;
    }
    const rid = window.runtimeSession?.studentId || window.feedbackRuntime?.studentId || window.currentStudent?.id || window.selectedStudent?.id || '';
    return students.find(s => String(s?.id) === String(rid)) || window.runtimeSession?.student || window.feedbackRuntime?.student || window.currentStudent || null;
  }

  function logs(studentId){
    return (Array.isArray(window.state?.growthLogs) ? window.state.growthLogs : [])
      .filter(l => String(l?.studentId) === String(studentId));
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
    const vals = Object.values(sc).map(v => Number(v) || 0);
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
    const msg = {
      focus:'定心魔法正在成長，專注與自我管理越來越穩定。',
      resonance:'共鳴魔法正在成長，聆聽與合奏同步正在提升。',
      time:'時間魔法正在成長，節拍與秩序感逐漸穩定。',
      rune:'符文魔法正在成長，適合挑戰更多視譜與音符任務。',
      wind:'風之魔法正在成長，氣流與呼吸控制越來越穩。',
      soul:'靈魂魔法正在成長，音色、美感與表達力正在提升。',
      star:'星辰魔法正在成長，想像力、即興與創作力正在展開。'
    };
    return msg[top.id] || `${top.name}正在成長。`;
  }

  function insightHtml(studentId){
    const p = percentages(studentId);
    return `<div class="st111-insight v15261-magic-insight v15264-live-insight" data-live-student-id="${esc(studentId)}">
      <div class="st111-insight-title">🧠 能力洞察 <span style="opacity:.55;font-size:12px">七大魔法</span></div>
      ${MAGIC.map(a => {
        const pct = Number.isFinite(Number(p[a.id])) ? Number(p[a.id]) : 0;
        const width = pct > 0 ? Math.max(5, pct) : 0;
        return `<div class="st111-ability-row v15261-magic-row" data-magic-type="${esc(a.id)}">
          <div class="st111-ability-name"><span>${a.icon}</span><span>${esc(a.note)} ${esc(a.short)}</span></div>
          <div class="st111-ability-bar"><div class="st111-ability-fill" style="width:${width}%;background:${esc(a.color)}"></div></div>
          <div>${pct}%</div>
        </div>`;
      }).join('')}
      <div class="st111-magic-comment">${esc(comment(studentId))}</div>
    </div>`;
  }

  function installGlobals(){
    window.MAGIC_ABILITIES = MAGIC;
    window.MagicAbilityMap = MAGIC;
    window.normalizeMagicAbilityType = norm;
    window.st111AbilityScores = scores;
    window.st111AbilityPercentages = percentages;
    window.st111MagicComment = comment;
    window.st111AbilityBarsHtml = insightHtml;
    try{ st111AbilityScores = scores; }catch(e){}
    try{ st111AbilityPercentages = percentages; }catch(e){}
    try{ st111MagicComment = comment; }catch(e){}
    try{ st111AbilityBarsHtml = insightHtml; }catch(e){}

    if(typeof window.MagicFeedbackProbe !== 'function'){
      window.MagicFeedbackProbe = function(name){
        const rt = window.feedbackRuntime || {};
        const st = findStudent(name);
        const result = {version:VERSION, alias:true, student:st?{id:st.id,name:st.name}:null, activeCategory:rt.activeCategory, categories:rt.categories||[], presetCount:(rt.presets||[]).length, presetsForActive: (rt.presets||[]).filter(p => norm(p.cat||p.type) === norm(rt.activeCategory||'focus')).slice(0,8)};
        console.log('V15.26.4 MagicFeedbackProbe alias', result);
        return result;
      };
    }
  }

  function refreshInsight(ref){
    installGlobals();
    const st = findStudent(ref);
    if(!st?.id) return {ok:false,error:'student-not-found',ref};
    let changed = 0;
    const html = insightHtml(st.id);
    const targets = [
      ...document.querySelectorAll('.v15261-magic-insight'),
      ...document.querySelectorAll('.v1526-magic-insight'),
      ...document.querySelectorAll('.st111-insight')
    ];
    const seen = new Set();
    targets.forEach(el => {
      if(!el || seen.has(el)) return;
      seen.add(el);
      try{ el.outerHTML = html; changed++; }catch(e){ console.warn('V15.26.4 refresh target failed', e); }
    });
    return {ok:true,version:VERSION,student:{id:st.id,name:st.name},changed,scores:scores(st.id),percentages:percentages(st.id),rows:readRows()};
  }

  function readRows(){
    return [...document.querySelectorAll('.st111-ability-row,.v15261-magic-row,.v1526-magic-row')].map(r => ({
      type: r.dataset.magicType || '',
      text: (r.innerText||'').replace(/\s+/g,' ').trim(),
      width: r.querySelector('.st111-ability-fill,.st106-rowfill,.start933-rowfill,.sc939-rowfill')?.style?.width || '',
      undefined: (r.innerText||'').includes('undefined')
    })).slice(0,20);
  }

  function wrap(name){
    const old = window[name];
    if(typeof old !== 'function' || old.__v15264Wrapped) return;
    const fn = function(studentId, type, ...rest){
      const result = old.apply(this, [studentId, type, ...rest]);
      setTimeout(()=>refreshInsight(studentId), 0);
      setTimeout(()=>refreshInsight(studentId), 120);
      return result;
    };
    fn.__v15264Wrapped = true;
    window[name] = fn;
  }

  function wrapFeedbackApply(){
    if(window.__V15264_FEEDBACK_APPLY_WRAPPED__) return;
    window.__V15264_FEEDBACK_APPLY_WRAPPED__ = true;
    ['ApplyFeedbackTest','ApplyFeedbackFullTest'].forEach(name => {
      const old = window[name];
      if(typeof old !== 'function') return;
      window[name] = function(studentRef, ...args){
        const before = InsightFlowProbe(studentRef, false);
        const result = old.apply(this, [studentRef, ...args]);
        setTimeout(()=>refreshInsight(studentRef), 0);
        setTimeout(()=>refreshInsight(studentRef), 160);
        if(name === 'ApplyFeedbackFullTest') console.log('V15.26.4 wrapped full test', {before,result,after:InsightFlowProbe(studentRef,false)});
        return result;
      };
    });
  }

  function style(){
    if(document.getElementById('v15264-live-insight-style')) return;
    const s = document.createElement('style');
    s.id = 'v15264-live-insight-style';
    s.textContent = `.v15264-live-insight .st111-ability-fill{transition:width .16s ease-out!important}.v15264-live-insight .st111-ability-row{grid-template-columns:112px 1fr 52px!important}`;
    document.head.appendChild(s);
  }

  function titleGuard(){ safe(()=>{ document.title = TITLE; document.querySelectorAll('.version').forEach(v=>v.textContent=VERSION); }); }

  function InsightFlowProbe(name, log=true){
    const st = findStudent(name);
    const id = st?.id || '';
    const r = {
      version:VERSION,
      file:FILE,
      student: st ? {id:st.id,name:st.name} : null,
      totalXp: id ? logs(id).reduce((s,l)=>s+(Number(l.xp??l.points??0)||0),0) : null,
      logCount: id ? logs(id).length : 0,
      recentLogs: id ? logs(id).slice(-8).map(l=>({type:l.type,magicType:l.magicType,category:l.category,cat:l.cat,xp:l.xp,feedback:l.feedback,text:l.text,source:l.source})) : [],
      scores: id ? scores(id) : null,
      percentages: id ? percentages(id) : null,
      rows: readRows(),
      feedbackProbeExists: typeof window.MagicFeedbackProbe === 'function',
      diagnosis: []
    };
    if(!r.student) r.diagnosis.push('找不到學生，會導致能力洞察無法計算。');
    if(r.student && r.logCount === 0) r.diagnosis.push('學生沒有 growthLogs，讀條會是 0%。');
    if(r.rows.some(x=>x.undefined)) r.diagnosis.push('畫面仍有 undefined，表示舊洞察 DOM 未替換。');
    if(!r.diagnosis.length) r.diagnosis.push('Insight data path OK');
    if(log) console.log('V15.26.4 InsightFlowProbe', r);
    return r;
  }

  function InsightRefreshProbe(name){
    const before = InsightFlowProbe(name, false);
    const refreshed = refreshInsight(name);
    const after = InsightFlowProbe(name, false);
    const r = {version:VERSION,before,refreshed,after};
    console.log('V15.26.4 InsightRefreshProbe', r);
    return r;
  }

  function InsightApplyProbe(name,index=0){
    const before = InsightFlowProbe(name, false);
    const applied = safe(()=>window.ApplyFeedbackTest?.(name,index), null);
    const refreshed = refreshInsight(name);
    const after = InsightFlowProbe(name, false);
    const r = {version:VERSION,before,applied,refreshed,after};
    console.log('V15.26.4 InsightApplyProbe', r);
    return r;
  }

  function install(){
    installGlobals(); style(); titleGuard();
    ['st106AddXp','startClassAddXp','quickAddGrowthXp','quickGrowthLog','addGrowthLog'].forEach(wrap);
    wrapFeedbackApply();
    setTimeout(()=>{ installGlobals(); wrapFeedbackApply(); titleGuard(); }, 300);
    setInterval(titleGuard, 4000);
  }

  window.MagicInsightRefresh = refreshInsight;
  window.InsightFlowProbe = InsightFlowProbe;
  window.InsightRefreshProbe = InsightRefreshProbe;
  window.InsightApplyProbe = InsightApplyProbe;

  install();
  console.log(`${VERSION} loaded. 可用：InsightFlowProbe('學生姓名') / InsightRefreshProbe('學生姓名') / InsightApplyProbe('學生姓名',0) / MagicInsightRefresh('學生姓名')`);
})();
