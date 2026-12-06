/* =========================================================
   V15.26 MAGIC ABILITY SYSTEM
   Base: V15.25 Magic Feedback Presets + V15.24 Student Session Runtime Core
   Goal:
   - 魔法 XP 按鈕、能力洞察讀條、快捷評語分類，共用同一份七大魔法資料表。
   - 不動 XP Core / Snapshot / Student Session Runtime，只替換能力資料源與顯示映射。
   ========================================================= */
(function(){
  const VERSION = 'V15.26.1 Magic Insight Binding';
  const FILE = 'index_v15_26_magic_ability_system.html';
  const TITLE = '教學管理系統 ' + VERSION;
  const now = () => new Date().toISOString();
  const esc = s => String(s ?? '').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const safe = (fn, fb=null) => { try{return fn();}catch(e){ console.warn('V15.26 safe error', e); return fb; } };

  const MAGIC_ABILITIES = [
    {id:'focus', note:'Do', name:'定心魔法', label:'Do 定心魔法', short:'定心', core:'專注', icon:'🎯', color:'#31b77a', defaultXp:10, order:1,
      aliases:['focus','attitude','practice','學習態度','練習態度','專注','定心','自我管理','挑戰精神','challenge','自主練習']},
    {id:'resonance', note:'Re', name:'共鳴魔法', label:'Re 共鳴魔法', short:'共鳴', core:'聆聽', icon:'👂', color:'#22a6b3', defaultXp:10, order:2,
      aliases:['resonance','ensemble','help','helping','teamwork','合奏','聆聽','共鳴','合作','幫助同學','協助同學','同步']},
    {id:'time', note:'Mi', name:'時間魔法', label:'Mi 時間魔法', short:'時間', core:'節奏', icon:'🥁', color:'#f2a93b', defaultXp:10, order:3,
      aliases:['time','rhythm','節奏','時間','拍點','拍子','律動','速度','休止']},
    {id:'rune', note:'Fa', name:'符文魔法', label:'Fa 符文魔法', short:'符文', core:'視譜', icon:'📖', color:'#8b6cf6', defaultXp:10, order:4,
      aliases:['rune','reading','score','sightreading','視譜','讀譜','符文','樂譜','音符','拍號']},
    {id:'wind', note:'Sol', name:'風之魔法', label:'Sol 風之魔法', short:'風之', core:'氣息', icon:'🌬️', color:'#2fb37b', defaultXp:10, order:5,
      aliases:['wind','breath','氣息','氣流','呼吸','風之','長音','換氣','腹式呼吸']},
    {id:'soul', note:'La', name:'靈魂魔法', label:'La 靈魂魔法', short:'靈魂', core:'音色', icon:'💧', color:'#4b8df8', defaultXp:10, order:6,
      aliases:['soul','tone','articulation','音色','吐音','靈魂','美感','表達','情感','高音','音量']},
    {id:'star', note:'Si', name:'星辰魔法', label:'Si 星辰魔法', short:'星辰', core:'創造', icon:'✨', color:'#68707a', defaultXp:15, order:7,
      aliases:['star','creativity','create','創造','星辰','即興','想像','創作','特色','表現方式']}
  ];
  const abilityById = id => MAGIC_ABILITIES.find(a=>a.id===id) || MAGIC_ABILITIES[0];
  function normalizeType(input){
    const raw = String(input ?? '').trim();
    if(!raw) return 'focus';
    const low = raw.toLowerCase();
    const found = MAGIC_ABILITIES.find(a => a.id===low || a.name===raw || a.label===raw || a.short===raw || a.core===raw || (a.aliases||[]).some(x=>String(x).toLowerCase()===low || raw.includes(String(x))));
    return found ? found.id : raw;
  }
  function magicTypeList(){
    return MAGIC_ABILITIES.map(a=>({
      id:a.id,
      name:a.label,
      label:a.label,
      short:a.short,
      core:a.core,
      note:a.note,
      icon:a.icon,
      color:a.color,
      defaultXp:a.defaultXp,
      defaultFeedback:`${a.name}正在成長。`,
      active:true,
      order:a.order
    }));
  }
  function studentLogs(studentId){
    return Array.isArray(window.state?.growthLogs) ? window.state.growthLogs.filter(l=>String(l.studentId)===String(studentId)) : [];
  }
  function dist(studentId){
    const map = Object.fromEntries(MAGIC_ABILITIES.map(a=>[a.id,0]));
    let total = 0;
    studentLogs(studentId).forEach(l=>{
      const xp = Math.max(0, Number(l.xp || l.points || 0) || 0);
      if(!xp) return;
      const key = normalizeType(l.magicType || l.type || l.category || l.cat || (l.feedback || ''));
      if(map[key] === undefined) map[normalizeType(l.feedback || l.text || '')] = (map[normalizeType(l.feedback || l.text || '')]||0);
      const id = map[key] !== undefined ? key : 'focus';
      map[id] = (map[id] || 0) + xp;
      total += xp;
    });
    return {map,total};
  }
  function pctMap(studentId){
    const {map,total}=dist(studentId);
    const res={};
    MAGIC_ABILITIES.forEach(a=>{ res[a.id] = total ? Math.round((map[a.id]||0)/total*100) : 0; });
    return res;
  }
  function insightHtml(studentId, cls='st106'){
    const {map,total}=dist(studentId);
    const p=pctMap(studentId);
    const top = MAGIC_ABILITIES.slice().sort((a,b)=>(map[b.id]||0)-(map[a.id]||0)).filter(a=>(map[a.id]||0)>0).slice(0,2).map(a=>a.short).join('、');
    return `<div class="${cls}-insight v1526-magic-insight">
      <div class="${cls}-insight-title">🧠 能力洞察 <span style="opacity:.55;font-size:12px">七大魔法</span></div>
      ${MAGIC_ABILITIES.map(a=>`
        <div class="${cls}-row v1526-magic-row" data-magic-type="${a.id}">
          <div>${a.icon} ${esc(a.short)}</div>
          <div class="${cls}-rowbar"><div class="${cls}-rowfill" style="width:${Math.max(p[a.id] ? 5 : 0, p[a.id])}%;background:${a.color}"></div></div>
          <div>${p[a.id]}%</div>
        </div>
      `).join('')}
      <div class="${cls}-hint">${total ? `${esc(top||'魔法')}能力正在成長。` : '尚無成長資料；使用魔法 XP 或快捷評語後會開始累積。'}</div>
    </div>`;
  }
  function ensureGrowthSettings(){
    if(!window.state) window.state={};
    if(!state.growthSettings) state.growthSettings={};
    state.growthSettings.growthTypes = magicTypeList();
    return state.growthSettings.growthTypes;
  }
  function patchFeedbackConfig(){
    const rt = window.feedbackRuntime;
    if(rt){
      rt.categories = MAGIC_ABILITIES.map(a=>({id:a.id,label:a.label,emoji:a.icon}));
      if(Array.isArray(rt.presets)) rt.presets.forEach(p=>{ p.cat = normalizeType(p.cat || p.categoryId || p.type); p.type = p.cat; });
      rt.activeCategory = normalizeType(rt.activeCategory || 'focus');
      if(!rt.categories.some(c=>c.id===rt.activeCategory)) rt.activeCategory='focus';
      safe(()=>rt.saveConfig?.());
      safe(()=>rt.refreshPanelContents?.(true));
    }
    if(window.ST140_PanfluteFeedback){
      window.ST140_PanfluteFeedback.categories = rt?.categories || MAGIC_ABILITIES.map(a=>({id:a.id,label:a.label,emoji:a.icon}));
      window.ST140_PanfluteFeedback.presets = rt?.presets || window.ST140_PanfluteFeedback.presets || [];
      window.ST140_PanfluteFeedback.activeCategory = rt?.activeCategory || 'focus';
      window.ST140_PanfluteFeedback.typeMap = type => normalizeType(type);
    }
  }
  function patchGrowthLogWriters(){
    if(window.__V1526_ADDGROWTH_WRAPPED__) return;
    window.__V1526_ADDGROWTH_WRAPPED__=true;
    ['addGrowthLog','quickGrowthLog','quickAddGrowthXp','st106AddXp','start933AddXp'].forEach(name=>{
      const old=window[name];
      if(typeof old!=='function') return;
      window[name]=function(studentId,type,...rest){
        return old.call(this,studentId,normalizeType(type),...rest);
      };
    });
  }
  function installStyle(){
    if(document.getElementById('v1526-magic-style')) return;
    const st=document.createElement('style');
    st.id='v1526-magic-style';
    st.textContent=`
      .v1526-magic-insight .st106-row,.v1526-magic-insight .start933-row,.v1526-magic-insight .sc939-row{grid-template-columns:112px 1fr 52px!important}
      .v1526-magic-row{transition:filter .15s ease}.v1526-magic-row:hover{filter:brightness(1.03)}
      .st140-tab[data-cat="focus"],.st140-tab[data-cat="resonance"],.st140-tab[data-cat="time"],.st140-tab[data-cat="rune"],.st140-tab[data-cat="wind"],.st140-tab[data-cat="soul"],.st140-tab[data-cat="star"]{font-weight:900}
    `;
    document.head.appendChild(st);
  }
  function titleGuard(){
    safe(()=>{document.title=TITLE; document.querySelectorAll('.version').forEach(v=>v.textContent=VERSION);});
  }

  // Public replacements: one source for XP buttons, insight rows, feedback categories.
  window.MAGIC_ABILITIES = MAGIC_ABILITIES;
  window.MagicAbilityMap = MAGIC_ABILITIES;
  window.normalizeMagicAbilityType = normalizeType;
  window.growthTypes = function(){ return ensureGrowthSettings().slice().sort((a,b)=>(a.order||0)-(b.order||0)); };
  window.growthTypeById = function(id){ return magicTypeList().find(t=>t.id===normalizeType(id)) || magicTypeList()[0]; };
  window.growthTypeName = function(id){ return abilityById(normalizeType(id)).label; };
  window.giEnsureSettings = ensureGrowthSettings;
  window.giType = id => window.growthTypeById(id);
  window.giName = id => abilityById(normalizeType(id)).short;
  window.giColor = id => abilityById(normalizeType(id)).color;
  window.st106GrowthTypes = window.start933GrowthTypes = window.sc939GrowthTypes = function(){ return magicTypeList(); };
  window.st106TypeName = window.start933Name = window.sc939Name = id => abilityById(normalizeType(id)).short;
  window.st106TypeColor = window.start933Color = window.sc939Color = id => abilityById(normalizeType(id)).color;
  window.st106Distribution = window.start933Distribution = window.sc939Distribution = function(studentId){ return dist(studentId); };
  window.st106Insight = function(studentId){ return insightHtml(studentId,'st106'); };
  window.start933Insight = function(studentId){ return insightHtml(studentId,'start933'); };
  window.sc939Insight = function(studentId){ return insightHtml(studentId,'sc939'); };
  window.ST111_ABILITIES = MAGIC_ABILITIES.map(a=>({id:a.id,label:a.short,icon:a.icon,color:a.color,keys:a.aliases.concat([a.name,a.label,a.short,a.core])}));
  window.st111AbilityScores = function(studentId){ return dist(studentId).map; };
  window.st111AbilityPercentages = function(studentId){ return pctMap(studentId); };

  function MagicAbilityProbe(name){
    const st = safe(()=>Array.isArray(state?.students)?state.students.find(s=>String(s.name||'').includes(String(name||''))||String(s.id)===String(name||'')):null, null);
    const id = st?.id || window.runtimeSession?.studentId || window.feedbackRuntime?.studentId || '';
    const r = {
      version:VERSION,
      file:FILE,
      student: st?{id:st.id,name:st.name}:null,
      types: magicTypeList(),
      feedbackCategories: window.feedbackRuntime?.categories || [],
      feedbackActiveCategory: window.feedbackRuntime?.activeCategory,
      distribution: id ? dist(id) : null,
      percentages: id ? pctMap(id) : null,
      xpButtonTypes: safe(()=>window.st106GrowthTypes?.(), []),
      diagnosis:[]
    };
    if((window.st106GrowthTypes?.()||[]).length!==7) r.diagnosis.push('魔法 XP 按鈕不是 7 個。');
    if((window.feedbackRuntime?.categories||[]).length!==7) r.diagnosis.push('快捷評語母分類不是 7 個。');
    if(!r.diagnosis.length) r.diagnosis.push('魔法 XP、能力洞察、快捷評語分類已共用七大魔法資料表。');
    console.log('V15.26 MagicAbilityProbe', r); return r;
  }
  function ResetMagicAbilitySystem(){
    ensureGrowthSettings(); patchFeedbackConfig();
    safe(()=>window.ResetMagicFeedbackPresets?.());
    patchFeedbackConfig();
    safe(()=>window.saveState?.());
    safe(()=>window.renderStartClassMode?.());
    const r=MagicAbilityProbe();
    console.log('V15.26 ResetMagicAbilitySystem', r); return r;
  }

  ensureGrowthSettings(); patchFeedbackConfig(); patchGrowthLogWriters(); installStyle(); titleGuard();
  setTimeout(()=>{ensureGrowthSettings(); patchFeedbackConfig(); titleGuard(); safe(()=>window.renderStartClassMode?.());}, 60);
  setTimeout(()=>{titleGuard();}, 800);
  setInterval(titleGuard, 4000);

  window.MagicAbilityProbe = MagicAbilityProbe;
  window.ResetMagicAbilitySystem = ResetMagicAbilitySystem;
  console.log(`${VERSION} loaded. 可用：MagicAbilityProbe('學生姓名') / ResetMagicAbilitySystem()`);
})();
