/* =========================================================
   V15.26.1 Magic Insight Binding
   Base: V15.26.1 Magic Insight Binding
   Goal:
   - Single Source of Truth for feedback student/category/preset/note
   - No repeated panel rebuild; stop preset jitter
   - Keep XP core, points, start class layout, snapshot runtime untouched
   ========================================================= */
(function(){
  const VERSION='V15.26.1 Magic Insight Binding';
  const FILE='index_v15_25_magic_feedback_presets.html';
  const TITLE='教學管理系統 '+VERSION;
  const STORE_KEY='V1525_MAGIC_FEEDBACK_CONFIG';
  const OLD_KEYS=[];
  const now=()=>new Date().toISOString();
  const clean=s=>String(s??'').trim();
  const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const uid=(p='fb')=>p+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
  const metrics={installedAt:now(),applies:0,notes:0,xpEvents:0,categoryChanges:0,panelRenders:0,panelRefreshes:0,domRebuilds:0,blockedLegacyClicks:0,errors:[],lastApply:null,lastResolve:null,lastPreset:null,lastPanelRender:null,lastCategoryAt:null};

  const defaults={
    categories:[
      {id:'focus',label:'Do 定心魔法',emoji:'🎯'},
      {id:'resonance',label:'Re 共鳴魔法',emoji:'👂'},
      {id:'time',label:'Mi 時間魔法',emoji:'🥁'},
      {id:'rune',label:'Fa 符文魔法',emoji:'📖'},
      {id:'wind',label:'Sol 風之魔法',emoji:'🌪️'},
      {id:'soul',label:'La 靈魂魔法',emoji:'💧'},
      {id:'star',label:'Si 星辰魔法',emoji:'✨'}
    ],
    presets:[
      {id:'focus_good_1',cat:'focus',text:'坐姿穩定，專注力很好',xp:10,type:'attitude',kind:'praise'},
      {id:'focus_good_2',cat:'focus',text:'今天能快速進入上課狀態',xp:10,type:'attitude',kind:'praise'},
      {id:'focus_good_3',cat:'focus',text:'遇到失誤仍能保持冷靜',xp:15,type:'attitude',kind:'praise'},
      {id:'focus_good_4',cat:'focus',text:'能自己修正錯誤，非常棒',xp:15,type:'attitude',kind:'praise'},
      {id:'focus_warn_1',cat:'focus',text:'今天分心較多，需要再集中注意',xp:0,type:'attitude',kind:'correction'},

      {id:'resonance_good_1',cat:'resonance',text:'能仔細聆聽同學聲音',xp:10,type:'ensemble',kind:'praise'},
      {id:'resonance_good_2',cat:'resonance',text:'合奏時有跟上團隊呼吸',xp:15,type:'ensemble',kind:'praise'},
      {id:'resonance_good_3',cat:'resonance',text:'能主動配合他人速度',xp:10,type:'ensemble',kind:'praise'},
      {id:'resonance_good_4',cat:'resonance',text:'耳朵很敏銳，能快速調整',xp:15,type:'ensemble',kind:'praise'},
      {id:'resonance_warn_1',cat:'resonance',text:'今天較少注意他人聲音',xp:0,type:'ensemble',kind:'correction'},

      {id:'time_good_1',cat:'time',text:'節拍穩定，律動感很好',xp:10,type:'rhythm',kind:'praise'},
      {id:'time_good_2',cat:'time',text:'長音與拍點掌握穩定',xp:10,type:'rhythm',kind:'praise'},
      {id:'time_good_3',cat:'time',text:'能維持固定速度演奏',xp:15,type:'rhythm',kind:'praise'},
      {id:'time_good_4',cat:'time',text:'休止拍控制清楚',xp:10,type:'rhythm',kind:'praise'},
      {id:'time_warn_1',cat:'time',text:'節奏容易忽快忽慢',xp:0,type:'rhythm',kind:'correction'},

      {id:'rune_good_1',cat:'rune',text:'視譜速度進步很多',xp:15,type:'reading',kind:'praise'},
      {id:'rune_good_2',cat:'rune',text:'能快速找到音的位置',xp:10,type:'reading',kind:'praise'},
      {id:'rune_good_3',cat:'rune',text:'拍號與節奏辨識正確',xp:10,type:'reading',kind:'praise'},
      {id:'rune_good_4',cat:'rune',text:'看到新譜能主動嘗試',xp:15,type:'reading',kind:'praise'},
      {id:'rune_warn_1',cat:'rune',text:'今天讀譜需要更多練習',xp:0,type:'reading',kind:'correction'},

      {id:'wind_good_1',cat:'wind',text:'氣流穩定，長音漂亮',xp:10,type:'breath',kind:'praise'},
      {id:'wind_good_2',cat:'wind',text:'樂句氣息流動自然',xp:10,type:'breath',kind:'praise'},
      {id:'wind_good_3',cat:'wind',text:'氣流集中飽滿',xp:15,type:'breath',kind:'praise'},
      {id:'wind_good_4',cat:'wind',text:'換氣位置很自然',xp:10,type:'breath',kind:'praise'},
      {id:'wind_warn_1',cat:'wind',text:'氣息斷續，需要加強腹式呼吸',xp:0,type:'breath',kind:'correction'},

      {id:'soul_good_1',cat:'soul',text:'音色溫暖柔和很好聽',xp:15,type:'tone',kind:'praise'},
      {id:'soul_good_2',cat:'soul',text:'高音控制穩定漂亮',xp:10,type:'tone',kind:'praise'},
      {id:'soul_good_3',cat:'soul',text:'音量控制自然有層次',xp:10,type:'tone',kind:'praise'},
      {id:'soul_good_4',cat:'soul',text:'演奏很有情感與畫面',xp:15,type:'tone',kind:'praise'},
      {id:'soul_warn_1',cat:'soul',text:'今天音色較緊，需要放鬆',xp:0,type:'tone',kind:'correction'},

      {id:'star_good_1',cat:'star',text:'能主動提出音樂想法',xp:15,type:'creativity',kind:'praise'},
      {id:'star_good_2',cat:'star',text:'即興反應很有創意',xp:15,type:'creativity',kind:'praise'},
      {id:'star_good_3',cat:'star',text:'演奏中有自己的特色',xp:10,type:'creativity',kind:'praise'},
      {id:'star_good_4',cat:'star',text:'能勇敢嘗試不同表現方式',xp:10,type:'creativity',kind:'praise'},
      {id:'star_warn_1',cat:'star',text:'今天較不敢嘗試新方法',xp:0,type:'creativity',kind:'correction'}
    ]
  };
  const typeMap={focus:'attitude',resonance:'ensemble',time:'rhythm',rune:'reading',wind:'breath',soul:'tone',star:'creativity',breath:'breath',articulation:'tone',tube:'reading',ensemble:'ensemble',tone:'tone',rhythm:'rhythm',reading:'reading',creativity:'creativity',attitude:'attitude'};
  function typeFromCat(cat){return typeMap[cat]||cat||'attitude'}
  function normCat(c){return {id:clean(c?.id)||uid('cat'),label:clean(c?.label)||clean(c?.id)||'分類',emoji:clean(c?.emoji)||''}}
  function normPreset(p){
    const cat=clean(p?.cat||p?.categoryId||p?.category)||'focus';
    const xp=Number(p?.xp||0)||0;
    return {id:clean(p?.id)||uid('preset'),cat,text:clean(p?.text||p?.label)||'未命名評語',xp,type:clean(p?.type)||typeFromCat(cat),kind:clean(p?.kind)||(xp>0?'praise':'correction')};
  }
  function readConfig(){
    for(const k of [STORE_KEY,...OLD_KEYS]){
      try{const v=JSON.parse(localStorage.getItem(k)||'null'); if(v&&typeof v==='object') return v;}catch(e){}
    }
    return null;
  }
  function mergeConfig(cfg){
    const cm=new Map();
    [...defaults.categories,...(cfg?.categories||[])].map(normCat).forEach(c=>cm.set(c.id,c));
    const pm=new Map();
    [...defaults.presets,...(cfg?.presets||[])].map(normPreset).forEach(p=>pm.set(p.id,p));
    const categories=[...cm.values()];
    let activeCategory=clean(cfg?.activeCategory)||'focus';
    if(!categories.some(c=>c.id===activeCategory)) activeCategory=categories[0]?.id||'focus';
    return {categories,presets:[...pm.values()],activeCategory};
  }

  function allStudents(){return Array.isArray(window.state?.students)?window.state.students:[]}
  function studentById(id){return allStudents().find(s=>s&&String(s.id)===String(id))||null}
  function findStudent(ref){
    const key=clean(ref); if(!key) return null;
    return allStudents().find(s=>s&&(String(s.id)===key||String(s.name||'')===key||String(s.name||'').includes(key)))||null;
  }
  function textareaById(id){return document.getElementById(`st106Remark_${id}`)}
  function nearestCard(el){return el?.closest?.('.st106-card,.st111-card,.st110-aura,.student-card,[data-student-id],article,section')||null}
  function resolveStudent(ref='', el=null){
    const steps=[]; let id=''; let st=null;
    const key=clean(ref);
    if(key){st=findStudent(key); if(st){id=st.id; steps.push('argument.student')}; if(!st && allStudents().some(s=>String(s.id)===key)){id=key; st=studentById(key); steps.push('argument.id')}}
    const panel=el?.closest?.('.st140-feedback-panel') || (el?.matches?.('.st140-feedback-panel')?el:null);
    if(!id && panel?.dataset?.studentId){id=panel.dataset.studentId; st=studentById(id)||st; steps.push('panel.dataset.studentId')}
    const card=nearestCard(el||panel);
    if(!id && card?.dataset?.studentId){id=card.dataset.studentId; st=studentById(id)||st; steps.push('card.dataset.studentId')}
    const ta=(card||panel||el)?.querySelector?.('textarea[id^="st106Remark_"]');
    if(!id && ta?.id){id=ta.id.replace(/^st106Remark_/,''); st=studentById(id)||st; steps.push('nearby.textarea')}
    if(!id && window.feedbackRuntime?.studentId){id=window.feedbackRuntime.studentId; st=studentById(id)||st; steps.push('runtime.studentId')}
    if(!st && id) st=studentById(id) || {id,name:id};
    if(st){
      id=st.id;
      window.STUDENT_RUNTIME=window.STUDENT_RUNTIME||{};
      window.STUDENT_RUNTIME.activeStudent=st;
      Runtime.studentId=id; Runtime.studentName=st.name||id; Runtime.cardEl=card||Runtime.cardEl||null; Runtime.textareaEl=textareaById(id)||ta||Runtime.textareaEl||null;
    }
    const r={id:id||'',student:st,steps,panelFound:!!panel,cardFound:!!card,textareaFound:!!(id&&textareaById(id))||!!ta};
    metrics.lastResolve=r;
    return r;
  }

  function saveConfig(){
    const cfg={version:VERSION,savedAt:now(),activeCategory:Runtime.activeCategory,categories:Runtime.categories.map(normCat),presets:Runtime.presets.map(normPreset)};
    try{localStorage.setItem(STORE_KEY,JSON.stringify(cfg));}catch(e){metrics.errors.push({at:now(),where:'saveConfig',message:String(e?.message||e)})}
    return cfg;
  }
  function loadConfig(){
    const cfg=mergeConfig(readConfig());
    Runtime.categories=cfg.categories;
    Runtime.presets=cfg.presets;
    Runtime.activeCategory=cfg.activeCategory;
    return cfg;
  }
  function getPresets(cat=Runtime.activeCategory){return Runtime.presets.filter(p=>p.cat===cat)}
  function presetByRef(ref, el=null){
    let p=null, source='';
    const ds=el?.dataset||{};
    if(ds.presetId){p=Runtime.presets.find(x=>x.id===ds.presetId); source='runtime.presetId'}
    if(!p && ds.feedbackText){p=normPreset({id:ds.presetId||uid('preset'),cat:ds.cat||Runtime.activeCategory,text:ds.feedbackText,xp:Number(ds.xp||0)||0,type:ds.type||typeFromCat(ds.cat||Runtime.activeCategory),kind:ds.kind}); source='runtime.datasetTextFallback'}
    if(!p && typeof ref==='number'){p=Runtime.presets[ref]||getPresets()[ref]; source='index'}
    if(!p && clean(ref)){p=Runtime.presets.find(x=>x.id===clean(ref)||x.text===clean(ref)); source='ref'}
    if(!p && el){
      const raw=clean(el.innerText||el.textContent); const m=raw.match(/(.+?)\s*\+\s*(\d+)\s*XP/i);
      if(m){p=normPreset({cat:ds.cat||Runtime.activeCategory,text:clean(m[1]),xp:Number(m[2])||0,type:ds.type||typeFromCat(ds.cat||Runtime.activeCategory),kind:ds.kind}); source='button.text'}
    }
    p=p?normPreset(p):null;
    if(p){
      Runtime.activePresetId=p.id;
      Runtime.activePresetObject=p;
      Runtime.activePresetSource=source || 'runtime.object';
    }
    metrics.lastPreset={preset:p,source:Runtime.activePresetSource||source,ref,locked:!!Runtime.activePresetObject};
    return {preset:p,source:Runtime.activePresetSource||source,locked:!!Runtime.activePresetObject};
  }
  function noteAppend(id,text){
    const ta=textareaById(id) || Runtime.textareaEl;
    if(!ta){return {ok:false,error:'textarea-not-found',id,text}}
    const old=clean(ta.value);
    const exists=old.split(/\n|｜/).map(clean).includes(clean(text));
    ta.value=exists?old:(old?old+'\n'+text:text);
    try{ta.dispatchEvent(new Event('input',{bubbles:true}))}catch(e){}
    try{ta.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}
    metrics.notes++;
    return {ok:true,value:ta.value,textareaId:ta.id,duplicate:exists};
  }
  function feedbackClassContext(){
    const ctx=btClassContext();
    return {classId:ctx.classId||'',schoolId:ctx.schoolId||'',date:ctx.date||today()};
  }
  function growthTotalFor(id){
    return (Array.isArray(window.state?.growthLogs)?state.growthLogs:[]).filter(l=>String(l.studentId)===String(id)).reduce((s,l)=>s+(Number(l.xp||l.points||0)||0),0);
  }
  function syncXpDom(id){
    const total=growthTotalFor(id);
    try{ window.v1516RefreshAbilityNow?.(id); }catch(e){}
    try{
      const ta=document.getElementById(`st106Remark_${id}`);
      const card=ta?.closest?.('.st106-card,.st111-card,.st110-aura,.student-card,article,[data-student-id]') || document.querySelector(`[data-student-id="${CSS.escape(String(id))}"]`);
      if(card){
        const xpNodes=[...card.querySelectorAll('.st106-xp,.xp,.st111-xp,[class*=xp],[class*=XP]')];
        xpNodes.forEach(n=>{ if(/XP|xp/.test(n.textContent||'')) n.textContent=(n.textContent||'').replace(/XP[：:]?\s*\d+|\d+\s*XP/i, m=>m.includes('XP')&&/^\d/.test(m)?`${total} XP`:`XP：${total}`); });
        const fill=card.querySelector('.st106-mini-fill,.st111-xp-fill,[class*=mini-fill]');
        if(fill) fill.style.width=Math.min(100,total%100)+'%';
      }
    }catch(e){}
    return total;
  }
  function directGrowthLog(id,p){
    const xp=Number(p.xp||0)||0; const type=p.type||typeFromCat(p.cat); const ctx=feedbackClassContext();
    window.state=window.state||{}; if(!Array.isArray(state.growthLogs)) state.growthLogs=[];
    const log={id:uid('growth'),studentId:id,classId:ctx.classId,schoolId:ctx.schoolId,type,color:(typeof window.st106TypeColor==='function'?st106TypeColor(type):''),xp,points:xp,feedback:p.text,text:p.text,date:now(),createdAt:now(),source:'feedback-core-v15232',category:p.cat||Runtime.activeCategory,presetId:p.id||Runtime.activePresetId};
    state.growthLogs.push(log);
    try{ if(!Array.isArray(state.activityLogs)) state.activityLogs=[]; state.activityLogs.push({id:uid('act'),type:'growth',studentId:id,classId:ctx.classId,schoolId:ctx.schoolId,text:`${p.text} +${xp}XP`,date:now(),source:'feedback-core-v15232'}); }catch(e){}
    try{ markDirty?.(`Feedback XP：${p.text} +${xp}`); }catch(e){}
    return log;
  }
  function addXp(id,p){
    const before=growthTotalFor(id); const xp=Number(p.xp||0)||0; const type=p.type||typeFromCat(p.cat);
    try{
      const log=directGrowthLog(id,p);
      const after=growthTotalFor(id);
      syncXpDom(id);
      metrics.xpEvents++;
      metrics.lastXp={id,type,xp,before,after,delta:after-before,log,at:now()};
      return {ok:true,xp,type,before,after,delta:after-before,log,mode:'direct-growthlog'};
    }catch(e){const er={ok:false,error:String(e?.message||e),before,growthTotal:growthTotalFor(id)}; metrics.errors.push({at:now(),where:'addXp',...er}); return er;}
  }
  function queueSave(){
    clearTimeout(Runtime.saveTimer);
    Runtime.saveTimer=setTimeout(()=>{try{window.v1520FlushAll?.()||window.v1519FlushSnapshotNow?.()||window.saveState?.()}catch(e){}},900);
  }

  function panelHtml(studentId){
    metrics.panelRenders++; metrics.lastPanelRender={at:now(),studentId,activeCategory:Runtime.activeCategory};
    const cat=Runtime.activeCategory;
    const tabs=Runtime.categories.map(c=>`<button type="button" class="st140-tab ${cat===c.id?'active':''}" data-cat="${esc(c.id)}">${esc(c.emoji)} ${esc(c.label)}</button>`).join('');
    const chips=getPresets(cat).map(p=>{
      const label=p.xp>0?`+${p.xp}XP`:'+0XP';
      return `<button type="button" class="st140-chip ${esc(p.kind)}" data-preset-id="${esc(p.id)}" data-feedback-text="${esc(p.text)}" data-xp="${p.xp}" data-type="${esc(p.type)}" data-kind="${esc(p.kind)}" data-cat="${esc(p.cat)}">${esc(p.text)} ${label}</button>`;
    }).join('') || `<button type="button" class="st140-chip correction" data-feedback-text="此分類尚無評語" data-xp="0" data-type="${esc(typeFromCat(cat))}" data-kind="correction" data-cat="${esc(cat)}">此分類尚無評語 +0XP</button>`;
    return `<div class="st140-feedback-panel" data-v1523="1" data-student-id="${esc(studentId)}" data-active-cat="${esc(cat)}"><div class="st140-feedback-title"><span>🪈 排笛快捷評語</span><span class="badge">穩定版</span></div><div class="st140-feedback-tabs">${tabs}</div><div class="st140-chip-grid">${chips}</div></div>`;
  }
  function refreshPanelContents(force=false){
    let changed=0, skipped=0;
    document.querySelectorAll('.st140-feedback-panel').forEach(panel=>{
      const sid=panel.dataset.studentId || resolveStudent('',panel).id;
      if(!sid){skipped++; return;}
      if(!force && panel.dataset.v1523==='1' && panel.dataset.activeCat===Runtime.activeCategory){skipped++; return;}
      const html=panelHtml(sid);
      if(panel.outerHTML!==html){panel.outerHTML=html; changed++; metrics.domRebuilds++;}
    });
    metrics.panelRefreshes++; Runtime.lastPanelRefresh={at:now(),force,changed,skipped,activeCategory:Runtime.activeCategory};
    return {changed,skipped};
  }
  function setCategory(cat){
    cat=clean(cat); if(!Runtime.categories.some(c=>c.id===cat)) cat=Runtime.categories[0]?.id||'focus';
    if(Runtime.activeCategory===cat) return {ok:true,activeCategory:cat,unchanged:true};
    Runtime.activeCategory=cat; metrics.categoryChanges++; metrics.lastCategoryAt=now(); saveConfig();
    return {ok:true,activeCategory:cat,refresh:refreshPanelContents(true)};
  }
  function apply(ref='', presetRef=0, el=null){
    const rs=resolveStudent(ref,el||document.activeElement);
    const pr=presetByRef(presetRef,el||document.activeElement);
    if(!rs.id){const r={ok:false,error:'student-not-found',resolve:rs,preset:pr}; metrics.errors.push(r); console.warn('V15.23 apply failed',r); return r;}
    if(!pr.preset){const r={ok:false,error:'preset-not-found',resolve:rs,preset:pr}; metrics.errors.push(r); console.warn('V15.23 apply failed',r); return r;}
    Runtime.activePresetId=pr.preset.id;
    const note=noteAppend(rs.id,pr.preset.text);
    const xp=addXp(rs.id,pr.preset);
    queueSave(); metrics.applies++;
    const r={ok:true,version:VERSION,student:rs.student?{id:rs.student.id,name:rs.student.name}:{id:rs.id},preset:pr.preset,presetSource:pr.source,note,xp,at:now()};
    metrics.lastApply=r; console.log('V15.23 feedback applied',r); return r;
  }

  // Public manager APIs
  function AddFeedbackCategory(id,label,emoji=''){
    id=clean(id); if(!id)return{ok:false,error:'id-required'};
    if(Runtime.categories.some(c=>c.id===id))return{ok:false,error:'category-exists'};
    Runtime.categories.push(normCat({id,label,emoji})); saveConfig(); return {ok:true,categories:Runtime.categories,refresh:refreshPanelContents(true)};
  }
  function DeleteFeedbackCategory(id){
    id=clean(id); const before=Runtime.categories.length;
    Runtime.categories=Runtime.categories.filter(c=>c.id!==id);
    Runtime.presets=Runtime.presets.filter(p=>p.cat!==id);
    if(Runtime.activeCategory===id) Runtime.activeCategory=Runtime.categories[0]?.id||'focus';
    saveConfig(); return {ok:true,before,after:Runtime.categories.length,categories:Runtime.categories,presets:Runtime.presets,refresh:refreshPanelContents(true)};
  }
  function AddFeedbackPreset(categoryId,text,xp=0,type='',kind=''){
    let cat=clean(categoryId)||Runtime.activeCategory||'breath';
    if(!Runtime.categories.some(c=>c.id===cat)) Runtime.categories.push(normCat({id:cat,label:cat}));
    const p=normPreset({id:uid('preset'),cat,text,xp,type:type||typeFromCat(cat),kind});
    Runtime.presets.push(p); saveConfig(); return {ok:true,preset:p,presets:Runtime.presets,refresh:refreshPanelContents(true)};
  }
  function DeleteFeedbackPreset(ref){
    const before=Runtime.presets.length; const key=clean(ref);
    if(typeof ref==='number') Runtime.presets.splice(ref,1);
    else Runtime.presets=Runtime.presets.filter(p=>p.id!==key&&p.text!==key);
    saveConfig(); return {ok:true,before,after:Runtime.presets.length,presets:Runtime.presets,refresh:refreshPanelContents(true)};
  }

  function install(){
    loadConfig();
    const fb=(typeof ST140_PanfluteFeedback!=='undefined') ? ST140_PanfluteFeedback : (window.ST140_PanfluteFeedback=window.ST140_PanfluteFeedback||{});
    window.ST140_PanfluteFeedback=fb;
    fb.categories=Runtime.categories; fb.presets=Runtime.presets; fb.activeCategory=Runtime.activeCategory;
    fb.panelHtml=function(studentId){return panelHtml(studentId)};
    fb.setCategory=function(cat){return setCategory(cat)};
    fb.apply=function(studentId,index){return apply(studentId,index,document.activeElement)};
    fb.applyFeedback=fb.apply;
    fb.typeMap=function(type){return typeMap[type]||type||'attitude'};

    if(!window.__V1523_FEEDBACK_CLICK__){
      window.__V1523_FEEDBACK_CLICK__=true;
      document.addEventListener('click',function(ev){
        const chip=ev.target?.closest?.('.st140-chip');
        if(chip){metrics.blockedLegacyClicks++; ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); apply('',0,chip); return false;}
        const tab=ev.target?.closest?.('.st140-tab');
        if(tab){metrics.blockedLegacyClicks++; ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); setCategory(tab.dataset.cat); return false;}
      },true);
    }
    setTimeout(()=>refreshPanelContents(true),0);
  }

  function FeedbackCoreProbe(name){
    const rs=resolveStudent(name||'',document.activeElement);
    const panels=[...document.querySelectorAll('.st140-feedback-panel')].map((p,i)=>({i,sid:p.dataset.studentId,cat:p.dataset.activeCat,chips:p.querySelectorAll('.st140-chip').length,tabs:p.querySelectorAll('.st140-tab').length,stable:p.dataset.v1523==='1'}));
    const r={version:VERSION,file:FILE,title:document.title,runtime:{studentId:Runtime.studentId,studentName:Runtime.studentName,activeCategory:Runtime.activeCategory,activePresetId:Runtime.activePresetId},student:rs.student?{id:rs.student.id,name:rs.student.name}:null,textareaFound:!!(rs.id&&textareaById(rs.id)),categories:Runtime.categories,presetCount:Runtime.presets.length,panelCount:panels.length,panels:panels.slice(0,12),metrics:{...metrics},diagnosis:[]};
    if(!r.student && name) r.diagnosis.push('指定學生找不到：請確認姓名或是否在目前學生名單。');
    if(r.student && !r.textareaFound) r.diagnosis.push('找到學生，但目前畫面沒有對應備註 textarea。');
    if(panels.some(p=>!p.stable)) r.diagnosis.push('畫面仍有舊 feedback panel，可能是舊 render 尚未刷新。');
    if(!r.diagnosis.length) r.diagnosis.push('Feedback Core Runtime OK');
    console.log('V15.23 FeedbackCoreProbe',r); return r;
  }
  function PresetStateProbe(){
    const r={version:VERSION,activeCategory:Runtime.activeCategory,activePresetId:Runtime.activePresetId,activePresetObject:Runtime.activePresetObject||null,activePresetSource:Runtime.activePresetSource||null,categories:Runtime.categories,presetsForActive:getPresets(),allPresetCount:Runtime.presets.length,lastPreset:metrics.lastPreset,lastApply:metrics.lastApply,lastPanelRefresh:Runtime.lastPanelRefresh,domRebuilds:metrics.domRebuilds,panelRenders:metrics.panelRenders,diagnosis:[]};
    if(metrics.domRebuilds>metrics.categoryChanges+5) r.diagnosis.push('panel 重建次數偏高，可能仍有外部 render 造成跳動。');
    if(!r.diagnosis.length) r.diagnosis.push('Preset state stable');
    console.log('V15.23 PresetStateProbe',r); return r;
  }
  function FeedbackBindingProbe(name){return FeedbackCoreProbe(name)}
  function FeedbackActionProbe(name,index=0,dryRun=true){
    const st=findStudent(name); const panel=st?document.querySelector(`.st140-feedback-panel[data-student-id="${CSS.escape(st.id)}"]`):document.querySelector('.st140-feedback-panel'); const btn=panel?.querySelectorAll('.st140-chip')?.[Number(index)||0]; const rs=resolveStudent(name||'',btn||panel); const pr=presetByRef(index,btn); const r={version:VERSION,dryRun,student:rs.student?{id:rs.student.id,name:rs.student.name}:rs.id?{id:rs.id}:null,preset:pr.preset,presetSource:pr.source,canApply:!!(rs.id&&pr.preset),resolve:rs}; if(!dryRun&&r.canApply)return apply(rs.id,index,btn); console.log('V15.23 FeedbackActionProbe',r); return r;
  }
  function ApplyFeedbackTest(name,index=0){return FeedbackActionProbe(name,index,false)}
  function FeedbackJitterProbe(){
    const panels=[...document.querySelectorAll('.st140-feedback-panel')].map((p,i)=>({i,sid:p.dataset.studentId,cat:p.dataset.activeCat,stable:p.dataset.v1523,chips:[...p.querySelectorAll('.st140-chip')].map(b=>b.innerText.trim()).slice(0,8)}));
    const r={version:VERSION,panelCount:panels.length,lastPanelRefresh:Runtime.lastPanelRefresh||null,domRebuilds:metrics.domRebuilds,categoryChanges:metrics.categoryChanges,panels:panels.slice(0,12),diagnosis:[]};
    if(panels.some(p=>p.stable!=='1')) r.diagnosis.push('仍有舊面板，請切換分類或重新進入開始上課刷新。');
    if(metrics.domRebuilds>metrics.categoryChanges+5) r.diagnosis.push('面板重建偏多，可能仍有外部 render 觸發。');
    if(!r.diagnosis.length) r.diagnosis.push('No jitter detected');
    console.log('V15.23 FeedbackJitterProbe',r); return r;
  }
  function FeedbackManagerProbe(){return {core:FeedbackCoreProbe(Runtime.studentName||''),preset:PresetStateProbe()}}
  function applyTitle(){try{document.title=TITLE; document.querySelectorAll('.version').forEach(v=>v.textContent=VERSION)}catch(e){}}


  function MagicFeedbackProbe(name){
    const r={version:VERSION,file:FILE,title:document.title,categories:Runtime.categories,presetCount:Runtime.presets.length,activeCategory:Runtime.activeCategory,presetsForActive:getPresets(),session:ensureSession(name),metrics:{...metrics}};
    console.log('V15.25 MagicFeedbackProbe', r);
    return r;
  }

  const Runtime=window.feedbackRuntime={version:VERSION,file:FILE,installedAt:now(),studentId:null,studentName:null,cardEl:null,textareaEl:null,activeCategory:'focus',activePresetId:null,activePresetObject:null,activePresetSource:null,categories:[],presets:[],metrics,apply,setCategory,refreshPanelContents,resolveStudent,saveConfig,loadConfig};

  install(); applyTitle(); setInterval(applyTitle,2500);
  window.AddFeedbackCategory=AddFeedbackCategory; window.DeleteFeedbackCategory=DeleteFeedbackCategory; window.AddFeedbackPreset=AddFeedbackPreset; window.DeleteFeedbackPreset=DeleteFeedbackPreset;  
  window.FeedbackCoreProbe=FeedbackCoreProbe; window.PresetStateProbe=PresetStateProbe; window.FeedbackBindingProbe=FeedbackBindingProbe; window.FeedbackActionProbe=FeedbackActionProbe; window.ApplyFeedbackTest=ApplyFeedbackTest; window.FeedbackJitterProbe=FeedbackJitterProbe; window.FeedbackManagerProbe=FeedbackManagerProbe;
  function FeedbackXpProbe(name){
    const st=findStudent(name)||studentById(Runtime.studentId);
    const id=st?.id||Runtime.studentId||'';
    const logs=id&&Array.isArray(window.state?.growthLogs)?state.growthLogs.filter(l=>String(l.studentId)===String(id)).slice(-10):[];
    const r={version:VERSION,student:st?{id:st.id,name:st.name}:null,total:id?growthTotalFor(id):null,lastXp:metrics.lastXp||null,recentLogs:logs,diagnosis:[]};
    if(!st) r.diagnosis.push('找不到學生');
    if(st && logs.length===0) r.diagnosis.push('找得到學生，但沒有 growthLogs');
    if(st && logs.length>0 && !logs.some(l=>l.source==='feedback-core-v15232')) r.diagnosis.push('有成長紀錄，但尚未看到 V15.23.3 feedback 寫入的紀錄');
    if(!r.diagnosis.length) r.diagnosis.push('XP / growthLogs 寫入正常');
    console.log('V15.23.3 FeedbackXpProbe',r); return r;
  }
  function FeedbackSummaryProbe(name){
    const st=findStudent(name)||studentById(Runtime.studentId);
    const ctx=feedbackClassContext();
    const all=Array.isArray(window.state?.growthLogs)?state.growthLogs:[];
    const classLogs=all.filter(l=>String(l.classId||'')===String(ctx.classId||''));
    let summaryData=null, summaryText='';
    try{ summaryData=window.st1063LessonSummaryData?.(); }catch(e){ summaryData={error:String(e?.message||e)}; }
    try{ summaryText=window.st1063SummaryText?.()||''; }catch(e){ summaryText=String(e?.message||e); }
    const r={version:VERSION,student:st?{id:st.id,name:st.name}:null,classContext:ctx,classLogs:classLogs.slice(-10),studentClassLogs:st?classLogs.filter(l=>String(l.studentId)===String(st.id)).slice(-10):[],summaryData,summaryTextIncludesStudent:st?summaryText.includes(st.name):false,summaryTextPreview:summaryText.slice(0,700),diagnosis:[]};
    if(!ctx.classId) r.diagnosis.push('classContext.classId 是空的：摘要可能無法用班級過濾找到紀錄');
    if(st && !r.studentClassLogs.length) r.diagnosis.push('這位學生目前沒有符合本班 classId 的 growthLogs，所以摘要不會出現');
    if(st && r.studentClassLogs.length && !r.summaryTextIncludesStudent) r.diagnosis.push('growthLogs 有本班紀錄，但摘要文字沒有包含學生，可能摘要函式使用其他篩選條件');
    if(!r.diagnosis.length) r.diagnosis.push('本堂課摘要資料來源正常');
    console.log('V15.23.3 FeedbackSummaryProbe',r); return r;
  }
  function ApplyFeedbackFullTest(name,index=0){
    const before=FeedbackXpProbe(name);
    const applied=ApplyFeedbackTest(name,index);
    const after=FeedbackXpProbe(name);
    const summary=FeedbackSummaryProbe(name);
    const r={version:VERSION,before,applied,after,summary};
    console.log('V15.23.3 ApplyFeedbackFullTest',r); return r;
  }
  window.v15231FeedbackProbe=function(name){return {core:FeedbackCoreProbe(name),preset:PresetStateProbe(),action:FeedbackActionProbe(name,0,true),jitter:FeedbackJitterProbe()}};
  window.FeedbackXpProbe=FeedbackXpProbe; window.FeedbackSummaryProbe=FeedbackSummaryProbe; window.ApplyFeedbackFullTest=ApplyFeedbackFullTest;
  window.v1523FeedbackProbe=window.v15231FeedbackProbe;
  console.info(`${VERSION} loaded. 檔名：${FILE}；可用：v15231FeedbackProbe('學生姓名') / v1523FeedbackProbe('學生姓名') / FeedbackCoreProbe('學生姓名') / PresetStateProbe() / FeedbackActionProbe('學生姓名',0,true) / ApplyFeedbackTest('學生姓名',0) / FeedbackJitterProbe()`);
})();
