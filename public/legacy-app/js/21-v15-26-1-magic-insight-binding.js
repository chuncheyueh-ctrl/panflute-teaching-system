/* =========================================================
   V15.26.1 Magic Insight Binding
   Fix: ability insight still used old keys and showed undefined%.
   ========================================================= */
(function(){
  'use strict';
  const VERSION='V15.26.1 Magic Insight Binding';
  const FILE='index_v15_26_1_magic_insight_binding.html';
  const TITLE='教學管理系統 V15.26.1 Magic Insight Binding';
  const MAGIC = (window.MAGIC_ABILITIES && window.MAGIC_ABILITIES.length===7) ? window.MAGIC_ABILITIES : [
    {id:'focus',note:'Do',name:'定心魔法',label:'Do 定心魔法',short:'定心',core:'專注',icon:'🎯',color:'#2fb37b',aliases:['focus','專注','定心','學習態度','練習態度','挑戰精神','自主練習']},
    {id:'resonance',note:'Re',name:'共鳴魔法',label:'Re 共鳴魔法',short:'共鳴',core:'聆聽',icon:'👂',color:'#d4a62f',aliases:['resonance','聆聽','共鳴','合奏','ensemble','同步','幫助同學']},
    {id:'time',note:'Mi',name:'時間魔法',label:'Mi 時間魔法',short:'時間',core:'節奏',icon:'🥁',color:'#f2a93b',aliases:['time','節奏','rhythm','拍子','速度','休止拍']},
    {id:'rune',note:'Fa',name:'符文魔法',label:'Fa 符文魔法',short:'符文',core:'視譜',icon:'📖',color:'#8b6cf6',aliases:['rune','視譜','讀譜','score','reading','樂譜','音符']},
    {id:'wind',note:'Sol',name:'風之魔法',label:'Sol 風之魔法',short:'風之',core:'氣息',icon:'🌬️',color:'#2fb37b',aliases:['wind','氣息','氣流','breath','呼吸','長音','換氣']},
    {id:'soul',note:'La',name:'靈魂魔法',label:'La 靈魂魔法',short:'靈魂',core:'音色',icon:'💧',color:'#4b8df8',aliases:['soul','音色','吐音','tone','美感','情感','表達']},
    {id:'star',note:'Si',name:'星辰魔法',label:'Si 星辰魔法',short:'星辰',core:'創造',icon:'✨',color:'#68707a',aliases:['star','創造','即興','想像','創作','特色']}
  ];
  const OLD_TO_MAGIC = {wind:'wind',breath:'wind',tone:'soul',rhythm:'time',score:'rune',ensemble:'resonance',practice:'focus',attitude:'focus'};
  function esc(s){
    try{ if(typeof window.st106Esc==='function') return window.st106Esc(String(s??'')); }catch(e){}
    return String(s??'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  }
  function norm(input){
    const raw=String(input??'').trim();
    if(!raw) return 'focus';
    const low=raw.toLowerCase();
    if(OLD_TO_MAGIC[low]) return OLD_TO_MAGIC[low];
    const found=MAGIC.find(a=> a.id===low || a.name===raw || a.label===raw || a.short===raw || a.core===raw || (a.aliases||[]).some(x=>low===String(x).toLowerCase() || raw.includes(String(x))));
    return found ? found.id : 'focus';
  }
  function logs(studentId){
    const gs = Array.isArray(window.state?.growthLogs) ? window.state.growthLogs : [];
    return gs.filter(l=>String(l?.studentId)===String(studentId));
  }
  function scores(studentId){
    const res=Object.fromEntries(MAGIC.map(a=>[a.id,0]));
    logs(studentId).forEach(l=>{
      const xp=Math.max(0, Number(l?.xp ?? l?.points ?? 0) || 0);
      if(!xp) return;
      const text=`${l.magicType||''} ${l.type||''} ${l.category||''} ${l.cat||''} ${l.feedback||''} ${l.text||''}`;
      const id=norm(l.magicType || l.type || l.category || l.cat || text);
      res[id]=(res[id]||0)+xp;
    });
    return res;
  }
  function percentages(studentId){
    const sc=scores(studentId);
    const vals=Object.values(sc).map(v=>Number(v)||0);
    const max=Math.max(40, ...vals);
    const out={};
    MAGIC.forEach(a=>{
      const raw=Number(sc[a.id])||0;
      out[a.id]= raw>0 ? Math.max(18, Math.min(100, Math.round(raw/max*100))) : 0;
    });
    return out;
  }
  function comment(studentId){
    const sc=scores(studentId);
    const top=MAGIC.slice().sort((a,b)=>(sc[b.id]||0)-(sc[a.id]||0))[0];
    if(!top || !(sc[top.id]>0)) return '尚無七大魔法成長資料；使用魔法 XP 或快捷評語後會開始累積。';
    const map={
      focus:'定心魔法正在成長，專注與自我管理越來越穩定。',
      resonance:'共鳴魔法正在成長，適合培養聆聽與合奏同步。',
      time:'時間魔法正在成長，節拍與秩序感逐漸穩定。',
      rune:'符文魔法正在成長，適合挑戰更多視譜與音符任務。',
      wind:'風之魔法正在成長，氣流與呼吸控制越來越穩。',
      soul:'靈魂魔法正在成長，音色、美感與表達力正在提升。',
      star:'星辰魔法正在成長，想像力、即興與創作力正在展開。'
    };
    return map[top.id] || `${top.name}正在成長。`;
  }
  function barsHtml(studentId){
    const p=percentages(studentId);
    return `<div class="st111-insight v15261-magic-insight">
      <div class="st111-insight-title">🧠 能力洞察 <span style="opacity:.55;font-size:12px">七大魔法</span></div>
      ${MAGIC.map(a=>{
        const pct=Number.isFinite(Number(p[a.id])) ? Number(p[a.id]) : 0;
        const width = pct>0 ? Math.max(5,pct) : 0;
        return `<div class="st111-ability-row v15261-magic-row" data-magic-type="${esc(a.id)}">
          <div class="st111-ability-name"><span>${a.icon}</span><span>${esc(a.note)} ${esc(a.short)}</span></div>
          <div class="st111-ability-bar"><div class="st111-ability-fill" style="width:${width}%;background:${esc(a.color)}"></div></div>
          <div>${pct}%</div>
        </div>`;
      }).join('')}
      <div class="st111-magic-comment">${esc(comment(studentId))}</div>
    </div>`;
  }
  function patchGlobals(){
    window.MAGIC_ABILITIES=MAGIC;
    window.MagicAbilityMap=MAGIC;
    window.normalizeMagicAbilityType=norm;
    window.ST111_ABILITIES=MAGIC.map(a=>({id:a.id,label:`${a.note} ${a.short}`,icon:a.icon,color:a.color,keys:(a.aliases||[]).concat([a.id,a.name,a.label,a.short,a.core])}));
    window.st111AbilityScores=scores;
    window.st111AbilityPercentages=percentages;
    window.st111MagicComment=comment;
    window.st111AbilityBarsHtml=barsHtml;
    // In browsers, global function declarations are writable through window; assign the identifier too when possible.
    try{ st111AbilityScores=scores; }catch(e){}
    try{ st111AbilityPercentages=percentages; }catch(e){}
    try{ st111MagicComment=comment; }catch(e){}
    try{ st111AbilityBarsHtml=barsHtml; }catch(e){}
  }
  function titleGuard(){
    try{ document.title=TITLE; document.querySelectorAll('.version').forEach(v=>v.textContent=VERSION); }catch(e){}
  }
  function style(){
    if(document.getElementById('v15261-magic-insight-style')) return;
    const s=document.createElement('style');
    s.id='v15261-magic-insight-style';
    s.textContent=`.v15261-magic-insight .st111-ability-row{grid-template-columns:112px 1fr 52px!important}.v15261-magic-insight .st111-ability-row>div:last-child{font-weight:900}.v15261-magic-insight .st111-ability-fill{transition:width .14s ease-out!important}`;
    document.head.appendChild(s);
  }
  function refresh(){
    patchGlobals(); titleGuard(); style();
    // V15.26.3：MagicInsight refresh 只做資料與樣式補掛，不再在 boot 階段呼叫開始上課 render。
    try{
      const lexicalStart = (typeof startClassMode !== 'undefined' && !!startClassMode);
      const inStart = !!window.__startClassExplicitEnter && lexicalStart;
      if(inStart) window.renderStartClassMode?.();
    }catch(e){}
  }
  function MagicInsightProbe(name){
    const st = Array.isArray(window.state?.students) ? window.state.students.find(s=>String(s.name||'').includes(String(name||'')) || String(s.id)===String(name||'')) : null;
    const id=st?.id || window.runtimeSession?.studentId || window.feedbackRuntime?.studentId || '';
    const rows=[...document.querySelectorAll('.st111-ability-row')].map(r=>({text:(r.innerText||'').trim(), width:r.querySelector('.st111-ability-fill')?.style?.width||'', hasUndefined:(r.innerText||'').includes('undefined')}));
    const r={version:VERSION,file:FILE,student:st?{id:st.id,name:st.name}:null, abilities:MAGIC.map(a=>a.id), scores:id?scores(id):null, percentages:id?percentages(id):null, rows, undefinedRows:rows.filter(x=>x.hasUndefined).length};
    console.log('V15.26.1 MagicInsightProbe', r); return r;
  }
  function ResetMagicInsightBinding(){ refresh(); const r=MagicInsightProbe(); console.log('V15.26.1 ResetMagicInsightBinding',r); return r; }
  patchGlobals(); style(); titleGuard();
  setTimeout(refresh,80);
  setTimeout(()=>{patchGlobals(); titleGuard();},800);
  window.MagicInsightProbe=MagicInsightProbe;
  window.ResetMagicInsightBinding=ResetMagicInsightBinding;
  console.log(`${VERSION} loaded. 可用：MagicInsightProbe('學生姓名') / ResetMagicInsightBinding()`);
})();
