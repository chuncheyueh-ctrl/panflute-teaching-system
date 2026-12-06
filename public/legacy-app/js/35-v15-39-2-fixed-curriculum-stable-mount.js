(function(){
  const VERSION='V15.39.2 Fixed Curriculum Stable Mount';
  const FILE='index_v15_39_2_fixed_curriculum_stable_mount.html';
  const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
  const arr=x=>Array.isArray(x)?x:[];
  const state=()=>window.state||{};
  const val=id=>document.getElementById(id)?.value || document.querySelector(`[name="${id}"]`)?.value || '';
  function ctx(){
    const cc = (typeof classContext !== 'undefined' && classContext) ? classContext : (window.classContext || {});
    return {
      termId: cc.termId || val('termSelect') || val('semesterSelect') || state().selectedTermId || state().termId || '',
      schoolId: cc.schoolId || val('schoolSelect') || state().selectedSchoolId || state().schoolId || '',
      classId: cc.classId || val('classSelect') || val('unitSelect') || state().selectedClassId || state().classId || '',
      date: (cc.date || val('dateInput') || document.querySelector('input[type="date"]')?.value || new Date().toISOString().slice(0,10)).replaceAll('/','-').slice(0,10)
    };
  }
  function getClass(){ const c=ctx(); return arr(state().classes).find(x=>x.id===c.classId)||arr(state().groups).find(x=>x.id===c.classId)||null; }
  function getSchool(){ const c=ctx(); return arr(state().schools).find(x=>x.id===c.schoolId)||null; }
  function templates(){ return arr(state().curriculumTemplates || state().curriculums || state().fixedCurriculums); }
  function binding(){
    const st=state(), c=ctx(); st.curriculumBindings = st.curriculumBindings || {};
    const key=[c.termId,c.schoolId,c.classId].filter(Boolean).join('__') || 'default';
    let b=st.curriculumBindings[key];
    if(!b){
      const vals=Object.values(st.curriculumBindings||{});
      b=vals.find(x=>x&&x.classId===c.classId&&(!c.termId||x.termId===c.termId)) || null;
    }
    if(!b){
      const cls=getClass();
      b=st.curriculumBindings[key]={templateId:cls?.curriculumTemplateId||'',week1Date:''};
    }
    return b;
  }
  function currentTemplate(){
    const list=templates(), b=binding(), cls=getClass();
    const id=b?.templateId || cls?.curriculumTemplateId || '';
    return list.find(t=>t.id===id) || list[0] || null;
  }
  function classDates(){
    const c=ctx(); let dates=[];
    try{ if(typeof window.getClassDates==='function') dates=window.getClassDates(c.termId,c.classId)||[]; }catch(e){}
    if(!dates.length && c.date) dates=[c.date];
    return [...new Set(dates.map(d=>String(d).replaceAll('/','-').slice(0,10)).filter(Boolean))].sort();
  }
  function week1Date(){ const b=binding(); if(b?.week1Date) return String(b.week1Date).replaceAll('/','-').slice(0,10); return classDates()[0]||ctx().date; }
  function autoWeekNumber(){
    try{ if(typeof window.lesson102WeekNumber==='function') return window.lesson102WeekNumber(); }catch(e){}
    const dates=classDates(), start=week1Date(), now=ctx().date; const after=dates.filter(d=>d>=start); const idx=after.indexOf(now);
    if(idx>=0) return idx+1;
    const a=new Date(start+'T00:00:00'), b=new Date(now+'T00:00:00');
    if(!isNaN(a)&&!isNaN(b)) return Math.max(1,Math.floor((b-a)/(7*24*3600*1000))+1);
    return 1;
  }
  function weekNumber(){
    const b=binding();
    if(b && b.weekOverride) return Number(b.weekOverride);
    return autoWeekNumber();
  }
  function weekItems(w){
    if(!w) return [];
    if(Array.isArray(w.items)) return w.items.map(x=>typeof x==='string'?x:(x.title||x.name||x.text||'')).filter(Boolean);
    if(typeof w.items==='string') return w.items.split(/\n/).map(x=>x.trim()).filter(Boolean);
    if(Array.isArray(w.tasks)) return w.tasks.map(x=>typeof x==='string'?x:(x.title||x.name||x.text||'')).filter(Boolean);
    if(typeof w.content==='string') return w.content.split(/\n/).map(x=>x.trim()).filter(Boolean);
    return [];
  }
  function getWeek(t,no){ const weeks=arr(t?.weeks); return weeks.find(w=>Number(w.week)===Number(no)) || weeks[Number(no)-1] || null; }
  function fixedPanel(){
    const old=document.getElementById('lessonFixedCurriculumCard'); if(old) return old;
    const root=document.getElementById('lessonFixedCurriculumCore'); if(root) return root.closest('section,div,article')||root.parentElement;
    const nodes=[...document.querySelectorAll('section,article,div')];
    return nodes.find(el=>{ const t=(el.innerText||'').slice(0,180); return t.includes('左下')&&t.includes('固定課綱'); }) || null;
  }
  function target(){
    const panel=fixedPanel(); if(!panel) return null;
    panel.dataset.fixedCurriculumStable='1';
    let root=panel.querySelector('#lessonFixedCurriculumCore');
    if(!root){ root=document.createElement('div'); root.id='lessonFixedCurriculumCore'; root.className='v15392-fixed-root'; panel.appendChild(root); }
    return root;
  }
  function render(reason='manual'){
    if(window.currentPage && window.currentPage!=='classroom' && !document.body.innerText.includes('固定課綱')) return {ok:false,version:VERSION,reason:'not-classroom'};
    const root=target(); if(!root) return {ok:false,version:VERSION,reason:'fixed-target-not-found'};
    if(root.contains(document.activeElement) && /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement.tagName||'')){
      if(!root.__v15392PendingRerender){
        root.__v15392PendingRerender = true;
        document.activeElement.addEventListener('blur', function(){ root.__v15392PendingRerender=false; try{ render(reason+':after-blur'); }catch(e){} }, {once:true});
      }
      return {ok:false,version:VERSION,reason:'skip-interacting'};
    }
    const c=ctx(), list=templates(), b=binding(), t=currentTemplate(), no=weekNumber(), autoNo=autoWeekNumber(), dates=classDates(), start=week1Date();
    if(!list.length){ root.innerHTML='<div class="lesson-empty-note">尚未建立課綱母版。請到「設定中心 → 課綱母版」建立固定課綱。</div>'; return {ok:true,version:VERSION,reason:'no-template'}; }
    if(!t){ root.innerHTML='<div class="lesson-empty-note">此課程尚未綁定固定課綱。</div>'; return {ok:true,version:VERSION,reason:'no-current-template'}; }
    const week=getWeek(t,no), items=weekItems(week);
    const preview=arr(t.weeks).filter(w=>Number(w.week)>=Math.max(1,no-1)&&Number(w.week)<=no+2).slice(0,4);
    const weekOptions=[...new Set(arr(t.weeks).map(w=>Number(w.week)).filter(n=>Number.isFinite(n)&&n>0))].sort((x,y)=>x-y);
    root.innerHTML=`
      <div class="lesson-curriculum-head v15392-fixed-head">
        <div class="lesson-curriculum-pill">📚
          <select onchange="setFixedCurriculumTemplate(this.value)" title="這個課程要用哪一份固定課綱（母版）？" style="border:none;background:transparent;font:inherit;font-weight:700;color:inherit;cursor:pointer">
            ${list.map(tpl=>`<option value="${esc(tpl.id)}" ${tpl.id===t.id?'selected':''}>${esc(tpl.name||'未命名課綱')}</option>`).join('')}
          </select>
        </div>
        <div class="lesson-curriculum-pill">🏫 ${esc(getSchool()?.name||'未指定學校')}｜${esc(getClass()?.name||'未指定課程')}</div>
        <div class="lesson-curriculum-pill">📅 第 1 週：
          <input type="date" value="${esc(start||'')}" onchange="setFixedCurriculumWeek1Date(this.value)" title="設定這堂課真正的第1週日期，設定後會固定下來，不會再跟著今天的日期改變" style="border:none;background:transparent;font:inherit;font-weight:700;color:inherit;cursor:pointer;width:130px">
        </div>
        <div class="lesson-curriculum-pill">➡️ 目前：${esc(c.date)}｜
          <select onchange="setFixedCurriculumWeek(this.value)" title="這堂課實際要看第幾週的課綱？沒有特別選就會照日期自動算" style="border:none;background:transparent;font:inherit;font-weight:700;color:inherit;cursor:pointer">
            <option value="" ${!b?.weekOverride?'selected':''}>自動（第 ${autoNo} 週）</option>
            ${weekOptions.map(n=>`<option value="${n}" ${Number(b?.weekOverride)===n?'selected':''}>手動：第 ${n} 週</option>`).join('')}
          </select>
        </div>
      </div>
      ${week?`<div class="lesson-curriculum-week-card current"><div class="lesson-curriculum-week-title">目前週次：第 ${Number(week.week)||no} 週｜${esc(week.title||week.name||'未命名')}</div>${(week.goal||week.description)?`<div class="v15392-fixed-goal">${esc(week.goal||week.description)}</div>`:''}${items.length?`<ul class="lesson-curriculum-items">${items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`:`<div class="lesson-empty-note">本週尚未設定任務內容。</div>`}</div>`:`<div class="lesson-empty-note">此課綱找不到第 ${Number(no)||1} 週內容。</div>`}
      ${preview.length?`<div class="lesson-filter-note">附近週次預覽：</div>${preview.map(w=>`<div class="lesson-curriculum-week-card ${Number(w.week)===Number(no)?'current':''}"><div class="lesson-curriculum-week-title">第 ${Number(w.week)} 週｜${esc(w.title||w.name||'未命名')}</div>${(w.goal||w.description)?`<div>${esc(w.goal||w.description)}</div>`:''}</div>`).join('')}`:''}
    `;
    root.dataset.renderedBy=VERSION; root.dataset.renderReason=reason;
    return {ok:true,version:VERSION,reason,context:c,templates:list.length,template:{id:t.id,name:t.name,weeks:arr(t.weeks).length},weekNo:no,items:items.length};
  }
  let scheduled=false;
  function schedule(reason='schedule'){
    if(scheduled) return;
    scheduled=true;
    requestAnimationFrame(()=>{ scheduled=false; try{ render(reason); }catch(e){ console.warn('V15.39.2 fixed stable render failed',e); } });
  }
  // 拿掉了原本「監看整個網頁 body、任何角落有變化都重畫」的 MutationObserver。
  // 這張卡片真正需要重畫的時機（切換學校/班級/日期、render()/lessonMountAll() 被呼叫、
  // 使用者自己在這張卡片選週次/設定第一週）已經由下面 wrap 的 5 個函式跟兩個 setter 涵蓋，
  // 不需要靠「網頁任何地方一動就重畫」這種暴力邏輯，這也是造成日期選單頻繁被關掉的原因。
  ['lessonMountAll','render','renderClassroomNotes','LessonRecordUIPolishNow','LessonRecordDomTargetRebindNow'].forEach(name=>{
    const fn=window[name];
    if(typeof fn==='function' && !fn.__v15392FixedStableWrapped){
      window[name]=function(...args){ const r=fn.apply(this,args); schedule('after-'+name); setTimeout(()=>schedule('late-'+name),90); return r; };
      window[name].__v15392FixedStableWrapped=true;
    }
  });
  window.setFixedCurriculumWeek=function(v){
    const b=binding();
    const n=Number(v);
    if(v==='' || !Number.isFinite(n) || n<=0) delete b.weekOverride;
    else b.weekOverride=n;
    try{ saveState(); markDirty('固定課綱'); }catch(e){}
    schedule('week-override');
  };
  window.setFixedCurriculumWeek1Date=function(v){
    const b=binding();
    const d=String(v||'').trim();
    if(!d) delete b.week1Date;
    else b.week1Date=d;
    try{ saveState(); markDirty('固定課綱'); }catch(e){}
    schedule('week1-date');
  };
  window.setFixedCurriculumTemplate=function(templateId){
    const b=binding();
    b.templateId=String(templateId||'');
    try{
      const cls=getClass();
      if(cls) cls.curriculumTemplateId=b.templateId;
    }catch(e){}
    try{ saveState(); markDirty('固定課綱'); }catch(e){}
    schedule('template-change');
  };
  window.FixedCurriculumStableProbe=function(){ const root=target(); const r={version:VERSION,file:FILE,currentPage:window.currentPage||null,targetFound:!!root,rootText:(root?.innerText||'').trim().slice(0,300),stateKeys:Object.keys(state()).filter(k=>/curriculum|lesson|course|plan|training/i.test(k)),templatesCount:templates().length,weekNo:weekNumber()}; console.log('V15.39.2 FixedCurriculumStableProbe',r); return r; };
  window.FixedCurriculumStableNow=function(){ const r=render('manual'); console.log('V15.39.2 FixedCurriculumStableNow',r); return r; };
  try{ const st=document.createElement('style'); st.id='v15392-fixed-stable-style'; st.textContent=`[data-fixed-curriculum-stable="1"]{min-height:220px}.v15392-fixed-root{min-height:120px}.v15392-fixed-goal{margin:8px 0 4px;white-space:pre-wrap;color:#315b48;font-weight:700}`; document.head.appendChild(st); }catch(e){}
  schedule('boot'); setTimeout(()=>schedule('boot-120'),120); setTimeout(()=>schedule('boot-500'),500);
  console.info(`${VERSION} loaded. 可用：FixedCurriculumStableProbe() / FixedCurriculumStableNow()`);
})();
