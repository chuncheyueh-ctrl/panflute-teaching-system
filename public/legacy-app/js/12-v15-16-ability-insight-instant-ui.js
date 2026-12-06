/* =========================================================
   V15.16 ABILITY INSIGHT INSTANT UI
   基底：V15.15 XP True Batch Save
   目標：XP 按下後能力洞察讀條立即更新，不等待整頁 render / background save。
   安全原則：不改開始上課版面、不改 grid、不改禮物點數、不重寫 renderStartClassMode。
   ========================================================= */
(function(){
  const VERSION = 'V15.16 Ability Insight Instant UI';
  const FILE = 'index_v15_16_ability_insight_instant_ui.html';
  const metrics = {
    installedAt: new Date().toISOString(),
    wrappedCalls: 0,
    abilityUpdates: 0,
    abilityUpdateFail: 0,
    lastUpdateMs: 0
  };
  let lastUpdate = null;
  let lastErrors = [];

  function err(where,e,extra){
    const item = {where, message:e && (e.message || String(e)), extra:extra||null, at:new Date().toISOString()};
    lastErrors.push(item);
    if(lastErrors.length>10) lastErrors.shift();
    console.warn('V15.16 ability diagnostic error', item);
    return item;
  }

  function installTitle(){
    try{ document.title = '教學管理系統 V15.16 Ability Insight Instant UI'; }catch(e){}
    try{ const v = document.querySelector('.version'); if(v) v.textContent = VERSION; }catch(e){}
  }
  installTitle();
  setTimeout(installTitle,300);
  setTimeout(installTitle,1200);

  function students(){ return Array.isArray(window.state?.students) ? window.state.students : []; }
  function studentByNameOrId(key){
    const s = String(key||'').trim();
    return students().find(st=>st && (st.id===s || String(st.name||'').includes(s))) || null;
  }
  function cssEsc(s){
    try{ if(window.CSS && CSS.escape) return CSS.escape(String(s)); }catch(e){}
    return String(s).replace(/"/g,'\\"');
  }
  function cardFor(studentId){
    try{
      const remark = document.getElementById(`st106Remark_${studentId}`);
      const byRemark = remark?.closest('.st111-card,.st106-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article,[data-student-id]');
      if(byRemark) return byRemark;
      const dataNode = document.querySelector(`[data-student-id="${cssEsc(studentId)}"]`);
      return dataNode?.closest('.st111-card,.st106-card,.start931-student-card,.sc939-card,.start933-card,.student-card,article,[data-student-id]') || null;
    }catch(e){ err('cardFor',e,{studentId}); return null; }
  }
  function abilityList(){
    if(Array.isArray(window.ST111_ABILITIES)) return window.ST111_ABILITIES;
    return [
      {id:'wind',label:'氣息',icon:'🌬️',color:'#2fb37b',keys:['氣息','breath','呼吸','樂句']},
      {id:'tone',label:'音色',icon:'💧',color:'#4b8df8',keys:['音色','tone','長音']},
      {id:'rhythm',label:'節奏',icon:'🥁',color:'#f2a93b',keys:['節奏','rhythm','拍子']},
      {id:'score',label:'視譜',icon:'📖',color:'#8b6cf6',keys:['視譜','reading','音符','樂譜']},
      {id:'ensemble',label:'合奏',icon:'🤝',color:'#22a6b3',keys:['合奏','ensemble','同步','幫助同學','help']},
      {id:'practice',label:'練習態度',icon:'❤️',color:'#f05272',keys:['學習態度','練習態度','挑戰精神','challenge','態度','自主練習']}
    ];
  }
  function scores(studentId){
    try{
      if(typeof window.st111AbilityScores === 'function') return window.st111AbilityScores(studentId);
    }catch(e){ err('st111AbilityScores',e,{studentId}); }
    const list = abilityList();
    const result = {};
    list.forEach(a=>result[a.id]=0);
    const logs = Array.isArray(window.state?.growthLogs) ? window.state.growthLogs.filter(l=>l && l.studentId===studentId) : [];
    logs.forEach(l=>{
      const raw = `${l.type||''} ${l.feedback||''}`.toLowerCase();
      const xp = Math.max(0, Number(l.xp || l.points || 0) || 0);
      let matched = false;
      list.forEach(a=>{
        if((a.keys||[]).some(k=>raw.includes(String(k).toLowerCase()))){ result[a.id]+=xp; matched=true; }
      });
      if(!matched && xp>0) result.practice += Math.round(xp*.6);
    });
    return result;
  }
  function percentages(studentId){
    try{
      if(typeof window.st111AbilityPercentages === 'function') return window.st111AbilityPercentages(studentId);
    }catch(e){ err('st111AbilityPercentages',e,{studentId}); }
    const sc = scores(studentId);
    const max = Math.max(40, ...Object.values(sc));
    const result = {};
    abilityList().forEach(a=>{
      const raw = sc[a.id] || 0;
      result[a.id] = Math.max(raw>0 ? 18 : 0, Math.min(100, Math.round(raw / max * 100)));
    });
    return result;
  }
  function magicComment(studentId){
    try{ if(typeof window.st111MagicComment === 'function') return window.st111MagicComment(studentId); }catch(e){}
    return '';
  }
  function updateAbilityDom(studentId, reason){
    const t0 = performance.now();
    const card = cardFor(studentId);
    const list = abilityList();
    const perc = percentages(studentId);
    const sc = scores(studentId);
    let changed = 0;
    let issues = [];
    try{
      if(!card){ issues.push('找不到學生卡片 DOM'); throw new Error('card not found'); }
      const rows = Array.from(card.querySelectorAll('.st111-ability-row'));
      if(!rows.length){ issues.push('找不到 .st111-ability-row，可能目前卡片不是 V11.1 角色卡版型'); }
      list.forEach((a,idx)=>{
        const row = rows.find(r=>{
          const txt = r.innerText || '';
          return txt.includes(a.label) || txt.includes(a.icon);
        }) || rows[idx];
        if(!row) return;
        const fill = row.querySelector('.st111-ability-fill, .st106-rowfill, [class*="ability-fill"], [class*="rowfill"]');
        const pct = perc[a.id] || 0;
        if(fill){
          fill.style.width = pct + '%';
          if(a.color) fill.style.background = a.color;
          changed++;
        }else{
          issues.push(`找不到 ${a.label} 的讀條 fill`);
        }
        const divs = Array.from(row.children);
        const percentNode = divs[2] || Array.from(row.querySelectorAll('div,span')).reverse().find(n=>/%/.test(n.textContent||''));
        if(percentNode){ percentNode.textContent = pct + '%'; changed++; }
      });
      const comment = card.querySelector('.st111-magic-comment');
      if(comment){ const next = magicComment(studentId); if(next){ comment.textContent = next; changed++; } }
      const insight = card.querySelector('.st111-insight,.st106-insight');
      if(insight){
        insight.classList.add('v1516-ability-flash');
        setTimeout(()=>insight.classList.remove('v1516-ability-flash'), 180);
      }
      metrics.abilityUpdates++;
      metrics.lastUpdateMs = +(performance.now()-t0).toFixed(2);
      lastUpdate = {studentId, reason:reason||'', changed, percentages:perc, scores:sc, issues, ms:metrics.lastUpdateMs, at:new Date().toISOString()};
      return {ok:changed>0, cardFound:true, changed, percentages:perc, scores:sc, issues, ms:metrics.lastUpdateMs};
    }catch(e){
      metrics.abilityUpdateFail++;
      metrics.lastUpdateMs = +(performance.now()-t0).toFixed(2);
      err('updateAbilityDom',e,{studentId,reason,issues});
      lastUpdate = {studentId, reason:reason||'', changed, percentages:perc, scores:sc, issues, error:e.message, ms:metrics.lastUpdateMs, at:new Date().toISOString()};
      return {ok:false, cardFound:!!card, changed, percentages:perc, scores:sc, issues, error:e.message, ms:metrics.lastUpdateMs};
    }
  }

  function installStyle(){
    if(document.getElementById('v1516-ability-style')) return;
    const style = document.createElement('style');
    style.id = 'v1516-ability-style';
    style.textContent = `.v1516-ability-flash{filter:brightness(1.04)!important}.st111-ability-fill{transition:width .12s ease-out!important}`;
    document.head.appendChild(style);
  }
  installStyle();

  function wrap(name){
    const old = window[name];
    if(typeof old !== 'function' || old.__v1516Wrapped) return;
    const wrapped = function(studentId){
      metrics.wrappedCalls++;
      const res = old.apply(this, arguments);
      try{
        const id = (res && res.log && res.log.studentId) || studentId;
        if(id) updateAbilityDom(id, name);
      }catch(e){ err('wrap '+name,e,{studentId}); }
      return res;
    };
    wrapped.__v1516Wrapped = true;
    wrapped.__v1516Original = old;
    window[name] = wrapped;
  }
  ['st106AddXp','startClassAddXp','quickAddGrowthXp','quickGrowthLog','addGrowthLog'].forEach(wrap);

  window.v1516AbilityProbe = function(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const card = st ? cardFor(st.id) : null;
    const perc = st ? percentages(st.id) : null;
    const sc = st ? scores(st.id) : null;
    const domRows = card ? Array.from(card.querySelectorAll('.st111-ability-row')).map(r=>({
      text:(r.innerText||'').replace(/\s+/g,' ').trim(),
      width:r.querySelector('.st111-ability-fill')?.style?.width || '',
      percentText:(Array.from(r.children)[2]?.textContent || '').trim()
    })) : [];
    const diagnosis = [];
    if(!st) diagnosis.push('找不到學生：請輸入完整或部分姓名。');
    if(st && !card) diagnosis.push('找不到學生卡片 DOM：請確認目前在開始上課畫面。');
    if(st && card && !domRows.length) diagnosis.push('找不到能力洞察列：目前卡片版型可能不是 st111 角色卡。');
    if(lastUpdate && lastUpdate.issues && lastUpdate.issues.length) diagnosis.push(...lastUpdate.issues);
    const result = {
      version:VERSION,
      file:FILE,
      title:document.title,
      base:'V15.15 XP True Batch Save',
      student:st ? {id:st.id,name:st.name,cardFound:!!card} : null,
      state:{scores:sc,percentages:perc},
      domRows,
      lastUpdate,
      metrics:{...metrics},
      lastErrors:[...lastErrors],
      diagnosis: diagnosis.length ? diagnosis : ['能力洞察即時更新橋接正常。']
    };
    console.log('V15.16 Ability Insight probe', result);
    return result;
  };
  window.v1516RefreshAbilityNow = function(nameOrId){
    const st = studentByNameOrId(nameOrId);
    return st ? updateAbilityDom(st.id,'manual') : {ok:false,error:'找不到學生'};
  };

  console.info(`${VERSION} loaded. 檔名：${FILE}，可用：v1516AbilityProbe('學生姓名') / v1516RefreshAbilityNow('學生姓名')`);
})();
