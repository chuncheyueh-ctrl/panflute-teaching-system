(function(){
  const VERSION='V15.34 Magic Ability Single Source Clean Core';
  const FILE='index_v15_34_magic_ability_single_source_clean_core.html';
  const TOTAL_XP_MAX=10000;
  const MAX_LEVEL=50;
  const ABILITIES=[
    {id:'focus',note:'Do',short:'定心',name:'定心魔法',mageName:'定心魔法師',emoji:'🎯',color:'#e84b4b',title:'定心修煉者',desc:'專注、自我管理與穩定學習正在成長。',aliases:['focus','do','定心','專注','學習態度','練習態度','態度','practice','challenge','挑戰精神','自主練習','自我管理']},
    {id:'resonance',note:'Re',short:'共鳴',name:'共鳴魔法',mageName:'共鳴魔法師',emoji:'👂',color:'#f39a28',title:'共鳴協調者',desc:'聆聽、合作與合奏同步能力正在成長。',aliases:['resonance','re','共鳴','聆聽','合奏','ensemble','合作','help','helping','幫助同學','協助同學','同步','teamwork']},
    {id:'time',note:'Mi',short:'時間',name:'時間魔法',mageName:'時間魔法師',emoji:'🥁',color:'#f5c542',title:'節拍守護者',desc:'節奏、拍點、速度與秩序感正在成長。',aliases:['time','mi','時間','節奏','rhythm','拍點','拍子','律動','速度','休止']},
    {id:'rune',note:'Fa',short:'符文',name:'符文魔法',mageName:'符文魔法師',emoji:'📖',color:'#35b86b',title:'符文解讀者',desc:'視譜、讀譜與音符轉譯能力正在成長。',aliases:['rune','fa','符文','視譜','讀譜','score','sightreading','reading','樂譜','音符','拍號']},
    {id:'wind',note:'Sol',short:'風之',name:'風之魔法',mageName:'風之魔法師',emoji:'🌬️',color:'#2f80ed',title:'氣流引導者',desc:'氣息、樂句流動與身體控制正在成長。',aliases:['wind','sol','風之','氣息','氣流','breath','呼吸','樂句','長音','換氣','腹式呼吸']},
    {id:'soul',note:'La',short:'靈魂',name:'靈魂魔法',mageName:'靈魂魔法師',emoji:'💧',color:'#4f5bd5',title:'聲音詩人',desc:'音色、美感、表達與情感正在成長。',aliases:['soul','la','靈魂','音色','tone','吐音','美感','表達','情感','高音','音量']},
    {id:'star',note:'Si',short:'星辰',name:'星辰魔法',mageName:'星辰魔法師',emoji:'✨',color:'#8e44ad',title:'星辰創造者',desc:'想像、即興與創作能力正在成長。',aliases:['star','si','星辰','創造','creativity','create','即興','想像','創作','特色','表現方式']}
  ];
  const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const arr=x=>Array.isArray(x)?x:[];
  const safe=(fn,fb=null)=>{try{return fn()}catch(e){console.warn('V15.34 safe error',e);return fb}};
  const byId=id=>ABILITIES.find(a=>a.id===id)||ABILITIES[0];
  function normalize(input){
    const raw=String(input??'').trim();
    if(!raw) return '';
    const low=raw.toLowerCase();
    const direct=ABILITIES.find(a=>a.id===low||a.note.toLowerCase()===low||a.short===raw||a.name===raw||a.mageName===raw);
    if(direct) return direct.id;
    const found=ABILITIES.find(a=>a.aliases.some(alias=>{
      const al=String(alias).toLowerCase();
      return low===al || low.includes(al) || raw.includes(String(alias));
    }));
    return found?found.id:'';
  }
  function students(){return arr(window.state?.students)}
  function findStudent(nameOrId){
    const key=String(nameOrId??'').trim();
    return students().find(s=>s&&(String(s.id)===key||String(s.name)===key||String(s.name||'').includes(key)))||null;
  }
  function logsFor(studentId){return (btScopedIndex(window.state?.growthLogs, "growthLogsStr", l=>l ? String(l.studentId) : undefined).get(String(studentId)) || []).slice();}
  function logAbilityId(log){
    const fields=[log.magicAbility,log.magicType,log.ability,log.abilityType,log.type,log.category,log.cat,log.typeId,log.label,log.name,log.feedback,log.text,log.remark,log.source].filter(Boolean);
    for(const f of fields){ const id=normalize(f); if(id) return id; }
    // Try known color fallback from older records
    const color=String(log.color||'').toLowerCase();
    const c=ABILITIES.find(a=>a.color.toLowerCase()===color); if(c) return c.id;
    return 'focus';
  }
  function xpOf(log){return Math.max(0,Number(log.xp ?? log.points ?? log.value ?? 0)||0);}
  function scores(studentId){
    const map=Object.fromEntries(ABILITIES.map(a=>[a.id,0]));
    logsFor(studentId).forEach(l=>{const xp=xpOf(l); if(!xp)return; const id=logAbilityId(l); map[id]=(map[id]||0)+xp;});
    return map;
  }
  function distribution(studentId){
    const map=scores(studentId); const total=Object.values(map).reduce((a,b)=>a+(Number(b)||0),0);
    const exact=ABILITIES.map(a=>({a,xp:map[a.id]||0,exact:total?((map[a.id]||0)/total*100):0}));
    let floors=exact.map(x=>Math.floor(x.exact));
    if(total>0){
      let remain=100-floors.reduce((a,b)=>a+b,0);
      exact.map((x,i)=>({i,frac:x.exact-Math.floor(x.exact),xp:x.xp})).sort((x,y)=>y.frac-x.frac||y.xp-x.xp).forEach(x=>{if(remain>0){floors[x.i]++; remain--;}});
    }
    const entries=exact.map((x,i)=>({...x.a,xp:x.xp,pct:floors[i],exactPct:x.exact})).sort((a,b)=>b.xp-a.xp||a.note.localeCompare(b.note));
    const primary=entries.find(e=>e.xp>0)||null;
    const secondary=entries.find(e=>primary&&e.id!==primary.id&&e.xp>0)||null;
    return {map,total,entries,primary,secondary,sumPct:entries.reduce((s,e)=>s+e.pct,0)};
  }
  function percentMap(studentId){const d=distribution(studentId); const r={}; ABILITIES.forEach(a=>{const e=d.entries.find(x=>x.id===a.id); r[a.id]=e?e.pct:0}); return r;}
  function totalXp(studentId){
    const official=safe(()=>typeof window.st106Xp==='function'?Number(window.st106Xp(studentId)):NaN,NaN);
    return Number.isFinite(official)&&official>0?official:distribution(studentId).total;
  }
  function globalLevel(studentId){return Math.max(1,Math.min(MAX_LEVEL,Math.floor(totalXp(studentId)/(TOTAL_XP_MAX/MAX_LEVEL))+1));}
  function abilityLevel(xp){return Math.max(1,Math.min(MAX_LEVEL,Math.floor((Number(xp)||0)/100)+1));}
  function profile(studentId){
    const d=distribution(studentId);
    if(!d.primary){
      return {mage:{id:'none',name:'見習魔法師',mageName:'見習魔法師',emoji:'🪄',color:'#7fc8a9',title:'尚未覺醒',desc:'累積魔法 XP 後會顯示主屬性。'},score:d.map,entries:d.entries,totalXp:d.total,roleXp:0,mageLevel:1,globalLevel:globalLevel(studentId),second:null,isBalanced:false,primary:null,secondary:null,distribution:d.entries};
    }
    const active=d.entries.filter(e=>e.xp>0);
    const isBalanced=active.length>=5 && active.every(e=>e.xp>=d.primary.xp*.55);
    const m=d.primary;
    return {mage:{id:m.id,name:m.mageName,mageName:m.mageName,emoji:m.emoji,color:m.color,title:m.title,desc:m.desc},score:d.map,entries:d.entries.map(e=>[e.id,e.xp]),distribution:d.entries,totalXp:d.total,roleXp:m.xp,mageLevel:abilityLevel(m.xp),globalLevel:globalLevel(studentId),second:d.secondary?{id:d.secondary.id,name:d.secondary.mageName,emoji:d.secondary.emoji,color:d.secondary.color,title:d.secondary.title}:null,isBalanced,primary:d.primary,secondary:d.secondary};
  }
  function comment(studentId){
    const p=profile(studentId); if(!p.primary)return '尚無七大魔法成長資料；使用魔法 XP 或快捷評語後會開始累積。';
    if(p.isBalanced)return '七大魔法分布相當平均，是穩定發展的全能型學習者。';
    return `${p.primary.name}正在成長，${p.primary.desc}`;
  }
  function barsHtml(studentId){
    const d=distribution(studentId); const p=percentMap(studentId); const primary=d.primary?.id; const secondary=d.secondary?.id;
    return `<div class="st111-insight v1534-magic-insight" style="--v1534-color:${esc(d.primary?.color||'#7fc8a9')}">
      <div class="st111-insight-title">🧠 能力洞察 <span style="opacity:.55;font-size:12px">能力分布</span></div>
      ${ABILITIES.map(a=>{const isP=a.id===primary,isS=a.id===secondary;return `<div class="st111-ability-row v1534-ability-row" data-magic-type="${esc(a.id)}" data-primary="${isP?'true':'false'}" style="--v1532-magic:${esc(a.color)};--v1534-color:${esc(a.color)}">
        <div class="st111-ability-name"><span>${a.emoji}</span><span>${esc(a.note)} ${esc(a.short)}</span>${isP?'<span class="v1534-primary-badge">主屬性</span>':(isS?'<span class="v1534-sub-badge">副屬性</span>':'')}</div>
        <div class="st111-ability-bar"><div class="st111-ability-fill" style="width:${p[a.id]}%;background:${esc(a.color)}"></div></div>
        <div>${p[a.id]}%</div>
      </div>`}).join('')}
      <div class="st111-magic-comment">${esc(comment(studentId))}</div>
    </div>`;
  }
  function mageHtml(studentId){
    const p=profile(studentId), m=p.mage;
    const second=p.second?`副屬性：${p.second.emoji} ${p.second.name}`:'累積更多成長紀錄後會覺醒副屬性。';
    const top=(p.distribution||[]).filter(x=>x.xp>0).slice(0,3).map(x=>`<span>${x.emoji} ${x.note} ${x.short} ${x.xp}</span>`).join('');
    return `<div class="st110-mage-box" style="--mage-color:${esc(m.color)};--v1534-color:${esc(m.color)}">
      <div class="st110-mage-title"><span>${m.emoji}</span><span>${esc(m.name)} Lv.${p.mageLevel}</span></div>
      <div class="st110-mage-sub">${esc(m.title)}｜${esc(m.desc)}</div>
      <div class="st110-mage-pill" style="background:${esc(m.color)}">總等級 Lv.${p.globalLevel}</div>
      <div class="st110-mage-sub">${esc(second)}</div>
      <div class="st110-mage-mini">${top||'<span>尚無魔法屬性資料</span>'}</div>
    </div>`;
  }
  function decorateCards(){
    let changed=0;
    document.querySelectorAll('.st106-card,.st111-card,.v1530-card,[data-student-id]').forEach(card=>{
      let st=null; const sid=card.dataset?.studentId||card.getAttribute('data-student-id')||card.dataset?.id||card.getAttribute('data-id');
      if(sid) st=findStudent(sid);
      if(!st){const text=card.innerText||''; st=students().find(s=>text.includes(s.name));}
      if(!st)return;
      const p=profile(st.id); const color=p.mage.color;
      card.dataset.v1534Primary=p.primary?.id||'none'; card.style.setProperty('--v1534-color',color); card.style.setProperty('--mage-color',color);
      changed++;
    });
    return changed;
  }
  function refreshVisibleAbilityBlocks(){
    let changed=0;
    document.querySelectorAll('.st111-insight,.v1533-magic-insight,.v1534-magic-insight').forEach(block=>{
      const root=block.closest('.st106-card,.st111-card,.v1530-card,[data-student-id],.st106-profile,section,article,div')||block.parentElement;
      const text=root?.innerText||document.body.innerText||'';
      const st=students().find(s=>text.includes(s.name));
      if(!st)return;
      block.outerHTML=barsHtml(st.id); changed++;
    });
    return changed;
  }
  function install(){
    window.MAGIC_ABILITIES=ABILITIES;
    window.MagicAbilityMap=ABILITIES;
    window.magicAbilitySystem=Object.assign(window.magicAbilitySystem||{}, {version:VERSION, abilities:ABILITIES, mode:'single-source-growthLogs'});
    window.normalizeMagicAbilityType=normalize;
    window.giColor=id=>byId(normalize(id)||id).color;
    window.st106TypeColor=window.start933Color=window.sc939Color=id=>byId(normalize(id)||id).color;
    window.st106TypeName=window.start933Name=window.sc939Name=id=>{const a=byId(normalize(id)||id); return `${a.note} ${a.short}魔法`;};
    window.st111AbilityScores=scores;
    window.st111AbilityPercentages=percentMap;
    window.st111MagicComment=comment;
    window.st111AbilityBarsHtml=barsHtml;
    window.st110MageProfile=profile;
    window.st110MageHtml=mageHtml;
    window.st106Distribution=function(studentId){const d=distribution(studentId);return {map:d.map,total:d.total,entries:d.entries}};
    try{st111AbilityScores=scores}catch(e){} try{st111AbilityPercentages=percentMap}catch(e){} try{st111MagicComment=comment}catch(e){} try{st111AbilityBarsHtml=barsHtml}catch(e){} try{st110MageProfile=profile}catch(e){} try{st110MageHtml=mageHtml}catch(e){}
    document.querySelectorAll('.version').forEach(v=>{if(v.textContent)v.textContent=VERSION});
    decorateCards(); setTimeout(()=>{decorateCards(); refreshVisibleAbilityBlocks(); window.RainbowMagicSafeDecorateNow?.();},200);
  }
  window.MagicAbilityCoreProbe=function(nameOrId){
    const st=findStudent(nameOrId); const id=st?.id||nameOrId; const d=id?distribution(id):null; const p=id?profile(id):null;
    const dom=[...document.querySelectorAll('.st111-ability-row,.v1534-ability-row')].slice(0,20).map(r=>({text:String(r.innerText||'').replace(/\s+/g,' ').trim(),width:r.querySelector('.st111-ability-fill')?.style?.width||''}));
    const result={version:VERSION,file:FILE,found:!!st,student:st?{id:st.id,name:st.name}:null,logCount:id?logsFor(id).length:0,raw:d?.map||{},total:d?.total||0,sumPct:d?.sumPct||0,distribution:d?.entries?.map(e=>({id:e.id,note:e.note,short:e.short,xp:e.xp,pct:e.pct,exactPct:Math.round(e.exactPct*10)/10}))||[],primary:p?.primary?{id:p.primary.id,note:p.primary.note,short:p.primary.short,xp:p.primary.xp,pct:p.primary.pct}:null,secondary:p?.secondary?{id:p.secondary.id,note:p.secondary.note,short:p.secondary.short,xp:p.secondary.xp,pct:p.secondary.pct}:null,domPreview:dom};
    console.log('V15.34 MagicAbilityCoreProbe',result); return result;
  };
  window.AbilityDistributionProbe=window.MagicAbilityCoreProbe;
  window.MagicAbilityCoreRefreshNow=function(){const cards=decorateCards(); const blocks=refreshVisibleAbilityBlocks(); const r={ok:true,version:VERSION,cards,blocks}; console.log('V15.34 MagicAbilityCoreRefreshNow',r); return r;};
  install();
  console.info(`${VERSION} loaded. 可用：MagicAbilityCoreProbe('學生姓名') / AbilityDistributionProbe('學生姓名') / MagicAbilityCoreRefreshNow()`);
})();
