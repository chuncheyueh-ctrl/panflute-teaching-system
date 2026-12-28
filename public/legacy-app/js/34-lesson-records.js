/* =========================================================
   課程紀錄（2026-11-23 重寫，取代 V15.37／15.38／15.38.1／15.38.3／15.39／15.40／16.0）
   ---------------------------------------------------------
   以前課程紀錄跟著整包資料一起上傳，誰後傳誰贏；而且讀取雲端後，
   課程紀錄讀寫的是 window.state 的舊物件，存了也不會上傳。

   現在每堂課、每一格分開同步：
   - 雲端 battleSystem/lessons/<課程__日期>/s/<格>，只寫有改的那一格
   - 打字停下來就自動存本機並上傳，不受整包上傳的裝置鎖影響
   - 寫入前比對版本 rev；另一台先改過同一格就不覆蓋，讓使用者選
   - 離線時先留在本機（pending），連上線自動補傳
   - 整包上傳／讀取仍帶著 lessonRecords 當備份，但不會蓋掉較新的格子
   ========================================================= */
(function(){
  'use strict';
  const PATH = 'battleSystem/lessons';
  const SECTIONS = ['weeklyPlan','todayFlow','growthHighlights','fixedCurriculum'];
  const LABELS = {weeklyPlan:'本週主線', todayFlow:'今天課堂流程', growthHighlights:'成長亮點', fixedCurriculum:'固定課綱'};
  const TEXT_FIELDS = {
    weeklyPlan:['title','goal','taskText','sideQuest'],
    todayFlow:['reminder','homework','note'],
    growthHighlights:['text'],
    fixedCurriculum:['text']
  };
  const DEFAULT_TASKS = ['暖身','本週主線','個別檢查','收尾回饋'];
  /* 2026-12-28 教學標籤：存在 todayFlow.tags（字串「#節奏 #高音」），跟著今天課堂流程那一格同步。
     沒填標籤時比對用的內容跟以前一模一樣，舊紀錄不會被當成有修改而重傳。 */
  const PRESET_TAGS = ['#節奏','#音準','#呼吸','#長音','#音色','#運舌','#高音','#視譜','#合奏','#專注'];
  function parseTags(raw){
    const out = [];
    str(raw).split(/[\s,，、]+/).map(x=>x.trim()).filter(Boolean).forEach(x=>{
      const t = '#' + x.replace(/^[#＃]+/,'').replace(/['"`\\<>&]/g,'').slice(0,20);
      if(t.length > 1 && !out.includes(t)) out.push(t);
    });
    return out;
  }
  const ROOTS = {weeklyPlan:'lessonWeeklyPlanCore', todayFlow:'lessonTodayFlowCore', growthHighlights:'lessonGrowthHighlightsCore'};
  const AUTOSAVE_MS = 800;
  const RETRY_MS = 15000;

  const cloud = {ready:false, pushing:false, status:'connecting', error:'', listening:false, keys:new Set()};

  function esc(v){ return escapeHtml(v); }
  function arr(v){ return Array.isArray(v) ? v : []; }
  function str(v){ return String(v ?? ''); }
  function lines(raw){ return str(raw).split(/\n/).map(x=>x.trim()).filter(Boolean); }
  function iso(d){
    const m = str(d).match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    return m ? `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}` : '';
  }
  function clone(v){ return JSON.parse(JSON.stringify(v ?? null)); }
  function hash(s){
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for(let i=0;i<s.length;i++){
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
    }
    return ((a>>>0).toString(36)) + ((b>>>0).toString(36)) + s.length.toString(36);
  }

  /* ---------- 資料 ---------- */
  function keyOf(classId,date){ return `${str(classId)}__${date}`.replace(/[.#$\[\]\/\x00-\x1f\x7f]/g,'_'); }
  function context(){
    const c = classContext || {};
    const date = iso(c.date) || today();
    return {schoolId:c.schoolId || '', classId:c.classId || '', termId:c.termId || currentAcademicTermId(date), date};
  }
  function currentKey(){ const c = context(); return c.classId ? keyOf(c.classId,c.date) : ''; }
  function blankRecord(c){
    return {
      id:'lesson_' + makeId(), source:'2026-11-23',
      createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      schoolId:c.schoolId || '', classId:c.classId || '', termId:c.termId || '', date:c.date,
      weeklyPlan:{title:'', goal:'', taskText:'', sideQuest:'', tasks:[]},
      todayFlow:{
        startTime:scheduleStartTimeFor(c.schoolId,c.classId,c.date) || '10:30',
        tasks:DEFAULT_TASKS.map(title=>({title, minutes:10, done:false})),
        reminder:'', homework:'', note:''
      },
      fixedCurriculum:{text:''},
      growthHighlights:{text:''},
      sync:{}
    };
  }
  function normalizeTask(t){
    if(!t || typeof t !== 'object') return {title:str(t).trim(), minutes:5, done:false};
    return {...t, title:str(t.title).trim(), minutes:Math.max(1, Number(t.minutes) || 5), done:!!t.done};
  }
  function normalizeSection(sec,data,rec){
    const d = {...(data && typeof data === 'object' ? data : {})};
    TEXT_FIELDS[sec].forEach(f=>{ if(sec !== 'weeklyPlan' || f !== 'taskText') d[f] = str(d[f]); });
    if(sec === 'weeklyPlan'){
      const titles = arr(d.tasks).map(t=>str(typeof t === 'string' ? t : t?.title).trim()).filter(Boolean);
      d.taskText = typeof d.taskText === 'string' && d.taskText ? d.taskText : titles.join('\n');
      d.tasks = lines(d.taskText).map(title=>({title}));
    }
    if(sec === 'todayFlow'){
      d.startTime = str(d.startTime) || '10:30';
      d.tags = parseTags(d.tags).join(' ');
      d.tasks = arr(d.tasks).map(normalizeTask).filter(t=>t.title);
      if(!d.tasks.length) d.tasks = blankRecord(rec).todayFlow.tasks;
    }
    return d;
  }
  /* 只取有意義的內容來比對，程式自動補上的預設值不算修改 */
  function canon(sec,data){
    if(sec !== 'todayFlow') return JSON.stringify(TEXT_FIELDS[sec].map(f=>str(data?.[f])));
    const tasks = arr(data?.tasks).map(t=>{
      const status = t.status || (t.done ? 'done' : 'pending');
      let attr = t.magicAttr || '';
      try{ attr = attr || st120InferAttr(t); }catch(e){}
      return [str(t.title).trim(), Math.max(1, Number(t.minutes) || 1), status === 'done', status, attr || 'none'];
    });
    const base = [str(data?.startTime), tasks, ...TEXT_FIELDS.todayFlow.map(f=>str(data?.[f]))];
    const tags = parseTags(data?.tags).join(' ');
    if(tags) base.push('tags:' + tags);   /* 沒有標籤就不加，舊紀錄的版本不變 */
    return JSON.stringify(base);
  }
  function tasksBlank(tasks){
    return arr(tasks).every(t=>DEFAULT_TASKS.includes(str(t.title).trim()) && !t.done && (!t.status || t.status === 'pending'));
  }
  function isBlank(sec,data){
    if(TEXT_FIELDS[sec].some(f=>str(data?.[f]).trim())) return false;
    if(sec === 'todayFlow' && parseTags(data?.tags).length) return false;
    return sec !== 'todayFlow' || tasksBlank(data?.tasks);
  }
  /* 沒有版本資訊的舊資料合併：一邊空的用另一邊；內容真的不同才算衝突 */
  function mergeFields(sec,a,b){
    const out = {...b, ...a};
    let differ = false;
    TEXT_FIELDS[sec].forEach(f=>{
      const x = str(a?.[f]), y = str(b?.[f]);
      if(!x.trim()) out[f] = y;
      else if(!y.trim() || x.includes(y)) out[f] = x;
      else if(y.includes(x)) out[f] = y;
      else { out[f] = x; differ = true; }
    });
    if(sec === 'todayFlow'){
      out.tags = [...new Set([...parseTags(a?.tags), ...parseTags(b?.tags)])].join(' ');   /* 標籤兩邊合起來，不算衝突 */
      if(tasksBlank(a?.tasks)) out.tasks = b?.tasks;
      else if(tasksBlank(b?.tasks)) out.tasks = a.tasks;
      else{
        const names = list => JSON.stringify(JSON.parse(canon(sec,{tasks:list}))[1]);
        if(names(a.tasks) !== names(b.tasks)) differ = true;
        out.tasks = a.tasks;
      }
    }
    if(sec === 'weeklyPlan') out.tasks = [];
    return {data:out, differ};
  }
  function meta(rec,sec){
    if(!rec.sync || typeof rec.sync !== 'object') rec.sync = {};
    if(!rec.sync[sec]) rec.sync[sec] = {};
    return rec.sync[sec];
  }
  function localHash(rec,sec){ return hash(canon(sec,rec[sec])); }

  function normalizeRecord(r){
    const rec = {...r};
    rec.date = iso(rec.date);
    rec.classId = str(rec.classId);
    rec.schoolId = str(rec.schoolId);
    rec.termId = str(rec.termId);
    rec.id = rec.id || 'lesson_' + makeId();
    rec.sync = rec.sync && typeof rec.sync === 'object' ? rec.sync : {};
    SECTIONS.forEach(sec=>{
      rec[sec] = normalizeSection(sec,rec[sec],rec);
      const m = meta(rec,sec);
      if(m.h === undefined){
        m.h = localHash(rec,sec);
        /* 舊資料：有內容但從沒用新方式同步過 */
        if(!m.rev && !isBlank(sec,rec[sec])){ m.pending = true; m.legacy = true; m.at = Date.parse(rec.updatedAt || rec.createdAt || '') || 0; }
      }
    });
    return rec;
  }
  function courseNoteToRecord(n){
    const content = str(n?.content);
    const pick = names => {
      for(const name of names){
        const m = content.match(new RegExp('【' + name + '】\\s*([\\s\\S]*?)(?=\\n?【|$)'));
        if(m && m[1].trim()) return m[1].trim();
      }
      return '';
    };
    const done = lines(pick(['已完成'])), undone = lines(pick(['未完成']));
    const c = {schoolId:n?.schoolId || '', classId:n?.classId || '', termId:n?.termId || '', date:iso(n?.date)};
    const rec = blankRecord(c);
    rec.id = n?.id ? 'courseNote_' + n.id : rec.id;
    rec.source = 'migrated-courseNotes';
    rec.updatedAt = n?.updatedAt || n?.date || '';
    rec.todayFlow.reminder = pick(['提醒事項']);
    rec.todayFlow.homework = pick(['回家功課']);
    rec.todayFlow.note = pick(['今日課堂補充','今日課堂','本堂摘要','今日摘要']) || content.trim();
    const tasks = [...done,...undone].map((t,i)=>({title:t.replace(/^[✓□\-\s]+/,''), minutes:10, done:i < done.length}));
    if(tasks.length) rec.todayFlow.tasks = tasks;
    rec.legacyContent = content;
    return rec;
  }
  /* 兩筆同一堂課（兩台裝置各自建立的）併成一筆 */
  function mergeDuplicate(a,b){
    SECTIONS.forEach(sec=>{
      const ma = meta(a,sec), mb = meta(b,sec);
      if(mb.rev && !ma.rev){
        if(ma.pending){ /* a 是沒同步過的舊資料，以有版本的 b 為準，再把 a 合進去 */
          const oldA = clone(a[sec]), oldMeta = {...ma};
          a[sec] = b[sec]; a.sync[sec] = mb;
          mergeInto(a,sec,oldA,oldMeta);
        }else{ a[sec] = b[sec]; a.sync[sec] = mb; }
      }else if(mb.rev && ma.rev){
        if((mb.at || 0) > (ma.at || 0) && !ma.pending){ a[sec] = b[sec]; a.sync[sec] = mb; }
      }else mergeInto(a,sec,b[sec],mb);
    });
    return a;
  }
  function mergeInto(rec,sec,data,m){
    if(isBlank(sec,data) || canon(sec,data) === canon(sec,rec[sec])) return;
    const mine = meta(rec,sec);
    const newer = !mine.rev && (m.at || 0) > (mine.at || 0);
    const r = newer ? mergeFields(sec,data,rec[sec]) : mergeFields(sec,rec[sec],data);
    const loser = newer ? clone(rec[sec]) : clone(data);
    rec[sec] = normalizeSection(sec,r.data,rec);
    if(localHash(rec,sec) !== mine.h || !mine.rev){ mine.pending = true; if(!mine.rev) mine.legacy = true; }
    mine.captured = localHash(rec,sec);
    if(newer) mine.at = m.at;
    if(r.differ && !mine.conflict) mine.conflict = {d:JSON.stringify(loser), rev:mine.rev || '', at:m.at || 0, by:'另一份舊紀錄', local:true};
  }

  let storeRef = null, storeIndex = new Map();
  function ensureStore(){
    if(storeRef && state.lessonRecords === storeRef) return storeRef;
    const raw = state.lessonRecords;
    let list = [];
    if(Array.isArray(raw)) list = raw.filter(x=>x && typeof x === 'object');
    else if(raw && typeof raw === 'object'){
      list = Object.entries(raw).filter(([,v])=>v && typeof v === 'object').map(([k,v])=>{
        const p = k.split('__');
        return {...v, termId:v.termId || p[0] || '', schoolId:v.schoolId || p[1] || '', classId:v.classId || p[2] || '', date:v.date || p[3] || ''};
      });
    }
    if(!state.__lessonRecordsMigratedV1537){
      const have = new Set(list.map(r=>keyOf(r.classId,iso(r.date))));
      arr(state.courseNotes).forEach(n=>{ if(n && iso(n.date) && !have.has(keyOf(n.classId,iso(n.date)))) list.push(courseNoteToRecord(n)); });
      state.__lessonRecordsMigratedV1537 = true;
    }
    storeIndex = new Map();
    const odd = [];
    list.forEach(r=>{
      const rec = normalizeRecord(r);
      /* 沒有課程或日期的舊資料對不到任何一堂課，原樣留著 */
      if(!rec.classId || !rec.date){ odd.push(r); return; }
      const key = keyOf(rec.classId,rec.date);
      const same = storeIndex.get(key);
      if(same) mergeDuplicate(same,rec); else storeIndex.set(key,rec);
    });
    storeRef = [...odd, ...[...storeIndex.values()].sort((a,b)=>a.date.localeCompare(b.date))];
    state.lessonRecords = storeRef;
    return storeRef;
  }
  function byKey(key){ ensureStore(); return storeIndex.get(key) || null; }
  function addRecord(rec){
    ensureStore();
    const n = normalizeRecord(rec);
    storeIndex.set(keyOf(n.classId,n.date),n);
    storeRef.push(n);
    return n;
  }
  function recordFor(){
    const c = context();
    const rec = byKey(keyOf(c.classId,c.date));
    if(rec) return rec;
    const fresh = normalizeRecord(blankRecord(c));
    /* 還沒選課程時給一份暫時的空白紀錄，不存起來 */
    return c.classId ? addRecord(fresh) : fresh;
  }
  function previousRecord(){
    const c = context();
    const list = ensureStore()
      .filter(r=>r.classId === c.classId && r.date && r.date < c.date && !['weeklyPlan','todayFlow'].every(s=>isBlank(s,r[s])))
      .sort((a,b)=>b.date.localeCompare(a.date));
    const lastWeek = weekDateOffset(c.date,-7);
    return list.find(r=>r.date === lastWeek) || list[0] || null;
  }

  /* ---------- 偵測修改 ---------- */
  function capture(rec){
    let changed = false;
    SECTIONS.forEach(sec=>{
      const m = meta(rec,sec);
      if(m.pending && m.captured === undefined) m.captured = m.h;
      const h = localHash(rec,sec);
      const known = m.pending ? m.captured : m.h;
      if(h === known) return;
      m.captured = h;
      m.hold = false;
      m.legacy = false;
      m.at = Date.now();
      m.pending = true;
      rec.updatedAt = new Date().toISOString();
      changed = true;
    });
    return changed;
  }
  /* 上課模式等其他地方會直接改紀錄再 saveState()，存檔時在那裡一起收 */
  function captureAll(){
    ensureStore();
    let changed = false;
    storeIndex.forEach(rec=>{ if(capture(rec)) changed = true; });
    if(changed) schedulePush();
  }

  /* ---------- 雲端 ---------- */
  function hasFirebase(){ return typeof firebase !== 'undefined' && typeof firebaseDb !== 'undefined'; }
  function isDenied(e){ return /permission[_ ]denied/i.test(str(e?.code) + ' ' + str(e?.message)); }
  function setStatus(status,error=''){
    cloud.status = status; cloud.error = error;
    renderStatus();
  }

  /* 這台剛寫上去的版本：不管先收到監聽還是先收到寫入結果，都走這裡收尾 */
  const myRevs = new Set();
  function settle(rec,sec,doc){
    const m = meta(rec,sec);
    if(m.rev === doc.rev) return;
    Object.assign(m,{rev:doc.rev, at:Number(doc.at) || 0, by:str(doc.by), legacy:false});
    let data = null;
    try{ data = normalizeSection(sec,JSON.parse(doc.d),rec); }catch(e){}
    const sent = data ? hash(canon(sec,data)) : '';
    m.h = sent;
    if(localHash(rec,sec) === sent){ m.pending = false; delete m.captured; }
  }
  function adopt(rec,sec,remote){
    let data;
    try{ data = JSON.parse(remote.d); }catch(e){ console.warn('課程紀錄雲端內容無法解析',e); return; }
    rec[sec] = normalizeSection(sec,data,rec);
    rec.sync[sec] = {rev:remote.rev, at:Number(remote.at) || 0, by:str(remote.by), h:localHash(rec,sec)};
    rec.updatedAt = new Date().toISOString();
  }
  /* 回傳 true 表示本機有變 */
  function receive(rec,sec,remote){
    if(!remote || typeof remote.d !== 'string' || !remote.rev) return false;
    const m = meta(rec,sec);
    if(remote.rev === m.rev) return false;
    if(myRevs.has(remote.rev)){ settle(rec,sec,remote); return false; }
    if(!m.pending){ adopt(rec,sec,remote); return true; }

    let data;
    try{ data = normalizeSection(sec,JSON.parse(remote.d),rec); }catch(e){ return false; }
    if(canon(sec,data) === canon(sec,rec[sec])){ adopt(rec,sec,remote); return true; }
    /* 兩邊只差在教學標籤：標籤合起來，不用問要保留哪一份 */
    if(sec === 'todayFlow' && canon(sec,{...data, tags:''}) === canon(sec,{...rec[sec], tags:''})){
      const tags = [...new Set([...parseTags(rec[sec].tags), ...parseTags(data.tags)])].join(' ');
      adopt(rec,sec,remote);
      if(tags !== parseTags(data.tags).join(' ')){
        rec[sec].tags = tags;
        Object.assign(meta(rec,sec),{pending:true, at:Date.now(), captured:localHash(rec,sec)});
      }
      return true;
    }
    if(m.legacy){
      const r = mergeFields(sec,rec[sec],data);
      if(!r.differ){
        const same = canon(sec,normalizeSection(sec,r.data,rec)) === canon(sec,data);
        adopt(rec,sec,remote);
        if(!same){
          rec[sec] = normalizeSection(sec,r.data,rec);
          Object.assign(meta(rec,sec),{pending:true, at:Date.now(), captured:localHash(rec,sec)});
        }
        return true;
      }
    }
    if(m.conflict && m.conflict.rev === remote.rev) return false;
    m.conflict = {d:remote.d, rev:remote.rev, at:Number(remote.at) || 0, by:str(remote.by)};
    return true;
  }
  function onCloud(snap){
    const all = snap.val() || {};
    cloud.keys.clear();
    let changed = false;
    const touched = new Set();
    Object.entries(all).forEach(([key,doc])=>{
      if(doc?.m?.classId) cloud.keys.add(key);
      if(!doc?.s || !doc?.m?.classId || !iso(doc.m.date)) return;
      let rec = byKey(key);
      if(!rec) rec = addRecord(blankRecord({schoolId:str(doc.m.schoolId), classId:str(doc.m.classId), termId:str(doc.m.termId), date:iso(doc.m.date)}));
      SECTIONS.forEach(sec=>{ if(receive(rec,sec,doc.s[sec])){ changed = true; if(key === currentKey()) touched.add(sec); } });
    });
    cloud.ready = true;
    if(cloud.status !== 'saving') setStatus('ok');
    if(changed){ try{ saveState(); }catch(e){} }
    touched.forEach(renderSection);
    if(touched.has('todayFlow') && typeof startClassMode !== 'undefined' && startClassMode){ try{ renderStartClassMode(); }catch(e){} }
    push();
  }
  function listen(){
    if(cloud.listening || !hasFirebase()) return;
    cloud.listening = true;
    firebaseDb.ref(PATH).on('value',onCloud,err=>{
      cloud.listening = false; cloud.ready = false;
      setStatus(isDenied(err) ? 'denied' : 'error',str(err?.message));
    });
  }

  function pendingList(){
    const out = [];
    ensureStore();
    storeIndex.forEach((rec,key)=>SECTIONS.forEach(sec=>{
      const m = meta(rec,sec);
      if(m.pending && !m.hold && !m.conflict) out.push({rec,key,sec});
    }));
    return out;
  }
  let pushTimer = null;
  function schedulePush(){ clearTimeout(pushTimer); pushTimer = setTimeout(push,AUTOSAVE_MS); renderStatus(); }

  async function pushOne({rec,key,sec}){
    const m = meta(rec,sec);
    const base = m.rev || null;
    const doc = {d:JSON.stringify(rec[sec]), rev:makeId(), at:Date.now(), by:getDeviceName()};
    myRevs.add(doc.rev);
    if(!cloud.keys.has(key)) await firebaseDb.ref(`${PATH}/${key}/m`).update({schoolId:rec.schoolId, classId:rec.classId, termId:rec.termId, date:rec.date});
    let blocker = null;
    const result = await firebaseDb.ref(`${PATH}/${key}/s/${sec}`).transaction(cur=>{
      blocker = null;
      /* cur 為 null 可能只是還沒拿到伺服器的值，先提交，伺服器會驗證並重跑 */
      if(cur && cur.rev !== base){ blocker = cur; return; }
      return doc;
    },undefined,false);
    /* 等待期間整包資料可能被換掉，用現在的那筆收尾 */
    const now = byKey(key);
    if(!now) return;
    if(result.committed) settle(now,sec,doc);
    else if(blocker && receive(now,sec,blocker) && key === currentKey()) renderSection(sec);
  }
  async function push(){
    clearTimeout(pushTimer);
    if(cloud.pushing || !cloud.ready || !hasFirebase()) return false;
    const list = pendingList();
    if(!list.length){ renderStatus(); return true; }
    cloud.pushing = true;
    setStatus('saving');
    let ok = true;
    try{
      for(const item of list) await pushOne(item);
      setStatus('ok');
    }catch(e){
      ok = false;
      console.warn('課程紀錄上傳失敗，稍後重試',e);
      setStatus(isDenied(e) ? 'denied' : 'error',str(e?.message));
    }finally{
      cloud.pushing = false;
    }
    try{ saveState(); }catch(e){}
    if(ok && pendingList().length) schedulePush();
    return ok;
  }

  /* ---------- 整包資料被換掉時（讀取雲端／還原／匯入） ---------- */
  function afterReplace(before,mode){
    const oldList = arr(before?.lessonRecords).filter(r=>r && r.sync && r.classId && r.date);
    storeRef = null;
    ensureStore();
    if(mode !== 'restore') storeIndex.forEach(rec=>SECTIONS.forEach(sec=>{ const m = meta(rec,sec); delete m.conflict; delete m.hold; }));
    oldList.forEach(old=>{
      const key = keyOf(old.classId,old.date);
      const rec = storeIndex.get(key);
      if(!rec){ addRecord(clone(old)); return; }
      SECTIONS.forEach(sec=>{
        const mo = old.sync[sec] || {}, mn = meta(rec,sec);
        const same = canon(sec,old[sec]) === canon(sec,rec[sec]);
        if(mode === 'restore'){
          /* 使用者主動還原：內容用還原的，版本接在目前雲端版本後面，按「上傳雲端」才送出 */
          if(same || (isBlank(sec,rec[sec]) && mn.rev === undefined && !mo.rev)) { rec[sec] = clone(old[sec]); rec.sync[sec] = clone(mo); return; }
          rec.sync[sec] = {rev:mo.rev, by:mo.by, at:Date.now(), h:mo.h, pending:true, hold:true, captured:localHash(rec,sec)};
          if(rec.sync[sec].rev === undefined) delete rec.sync[sec].rev;
          return;
        }
        /* 讀取雲端：整包裡的課程紀錄只是備份，這台有新版本或還沒傳的就保留 */
        const keepOld = cloud.status === 'denied' ? (mo.at || 0) >= (mn.at || 0) && !isBlank(sec,old[sec]) : mo.pending && !mo.legacy ? true : mo.rev ? !(mn.rev && mn.rev !== mo.rev && (mn.at || 0) > (mo.at || 0)) : false;
        if(keepOld || same){ rec[sec] = clone(old[sec]); rec.sync[sec] = clone(mo); if(same && mn.rev && !mo.rev) rec.sync[sec] = clone(mn); return; }
        if(!mo.rev && !isBlank(sec,old[sec]) && !mn.rev) mergeInto(rec,sec,clone(old[sec]),{at:mo.at});
      });
    });
    renderAll();
    schedulePush();
  }

  /* ---------- 畫面 ---------- */
  let composing = false, waitingRender = new Set();
  function flushWaiting(){
    composing = false;
    const list = [...waitingRender]; waitingRender.clear();
    list.forEach(renderSection);
  }
  document.addEventListener('compositionstart',e=>{ if(e.target?.closest?.('[data-lesson-key]')) composing = true; });
  document.addEventListener('compositionend',()=>setTimeout(flushWaiting,0));
  document.addEventListener('focusout',()=>{ if(composing) setTimeout(flushWaiting,0); });

  /* 打的字在 input 當下就進 rec，所以重畫一律以 rec 為準，只要還原焦點與游標 */
  function paint(sec,rec,html){
    const root = document.getElementById(ROOTS[sec]);
    if(!root) return;
    if(composing && root.contains(document.activeElement)){ waitingRender.add(sec); return; }
    const active = document.activeElement;
    const focus = active?.id && root.contains(active) ? {id:active.id, s:active.selectionStart, e:active.selectionEnd} : null;
    root.dataset.lessonKey = keyOf(rec.classId,rec.date);
    root.dataset.lessonSection = sec;
    root.innerHTML = conflictHtml(rec,sec) + html;
    if(focus) restoreFocus(focus);
  }
  function restoreFocus(f){
    const el = document.getElementById(f.id);
    if(!el) return;
    try{ el.focus({preventScroll:true}); if(f.s != null) el.setSelectionRange(f.s,f.e); }catch(e){}
  }
  function conflictText(sec,data){
    if(sec === 'todayFlow') return [...arr(data.tasks).map(t=>`${t.done ? '✓' : '□'} ${t.title}（${t.minutes}分）`), data.reminder && '提醒：' + data.reminder, data.homework && '功課：' + data.homework, data.note && '補充：' + data.note, data.tags && '標籤：' + data.tags].filter(Boolean).join('\n');
    if(sec === 'weeklyPlan') return [data.title && '主題：' + data.title, data.goal && '目標：' + data.goal, data.taskText, data.sideQuest && '補充：' + data.sideQuest].filter(Boolean).join('\n');
    return str(data.text);
  }
  function conflictHtml(rec,sec){
    const c = rec.sync?.[sec]?.conflict;
    if(!c) return '';
    let data = {};
    try{ data = JSON.parse(c.d); }catch(e){}
    return `<div class="lesson-conflict" role="alert">
      <b>⚠️ 這一格有另一個版本（${esc(c.by || '另一台裝置')}${c.at ? '，' + esc(new Date(c.at).toLocaleString('zh-TW',{hour12:false})) : ''}）</b>
      <div class="lesson-conflict-text">${esc(conflictText(sec,data)) || '（空白）'}</div>
      <div class="lesson-inline-actions">
        <button class="lesson-core-btn primary" onclick="LessonSync.resolve('${sec}','mine')">保留下面這份</button>
        <button class="lesson-core-btn gold" onclick="LessonSync.resolve('${sec}','other')">改用上面這個版本</button>
      </div></div>`;
  }
  function resolve(sec,choice){
    const rec = byKey(currentKey());
    const m = rec && meta(rec,sec);
    const c = m?.conflict;
    if(!c) return;
    if(choice === 'other'){
      if(!confirm(`要把「${LABELS[sec]}」換成另一個版本嗎？目前這份會被取代。`)) return;
      if(c.local){
        rec[sec] = normalizeSection(sec,JSON.parse(c.d),rec);
        delete m.conflict;
        capture(rec);
      }else adopt(rec,sec,c);
    }else{
      if(!c.local) m.rev = c.rev;
      delete m.conflict;
      Object.assign(m,{pending:true, hold:false, legacy:false, at:Date.now(), captured:localHash(rec,sec)});
    }
    try{ saveState(); }catch(e){}
    renderSection(sec);
    push();
  }

  function clean(s){
    return str(s).replace(/[✓✔□☑️]/g,'').replace(/[(（]\s*\d+\s*分\s*[)）]/g,'').replace(/^\s*\d+\s*[、.．-]\s*/,'').replace(/\s+/g,'').trim();
  }
  function noteRepeatsTasks(note,tasks){
    const titles = arr(tasks).map(t=>clean(t?.title)).filter(Boolean);
    const pieces = str(note).split(/[\n／/]+/).map(clean).filter(Boolean);
    if(!titles.length || !pieces.length) return false;
    const hits = pieces.filter(p=>titles.some(t=>t === p || p.includes(t) || t.includes(p))).length;
    return hits >= Math.max(2, Math.ceil(pieces.length * 0.6));
  }
  function reviewHtml(){
    const prev = previousRecord();
    if(!prev) return `<div class="v1537-prev-review"><h4>📚 上週課堂回顧</h4><div class="small-muted">尚無上一堂課程紀錄。</div></div>`;
    const f = prev.todayFlow;
    const block = (title,text) => text ? `<div class="v1537-review-section"><b>${title}</b><div style="white-space:pre-wrap">${esc(text)}</div></div>` : '';
    return `<div class="v1537-prev-review"><h4>📚 上週課堂回顧</h4>
      <div class="v1537-prev-date">${esc(prev.date)}</div>
      ${block('課堂流程',arr(f.tasks).map(t=>`${t.done ? '✓' : '□'} ${t.title}（${t.minutes}分）`).join('\n'))}
      ${block('提醒事項',f.reminder)}${block('回家功課',f.homework)}
      ${block('今日課堂補充',noteRepeatsTasks(f.note,f.tasks) ? '' : f.note)}
      ${parseTags(f.tags).length ? `<div class="v1537-review-section"><b>教學標籤</b><div class="lesson-tag-list">${parseTags(f.tags).map(t=>`<button type="button" class="lesson-tag is-on" onclick="LessonSync.findTag('${esc(t)}')">${esc(t)}</button>`).join('')}</div></div>` : ''}
    </div>`;
  }

  function renderWeekly(rec=recordFor()){
    const p = rec.weeklyPlan;
    const modes = typeof teachingModeOptions === 'function' ? teachingModeOptions() : [];
    paint('weeklyPlan',rec,`${reviewHtml()}
      ${modes.length ? `<div class="lesson-core-field"><label>🎛️ 套用模式模板（臨時表演/比賽等突發狀況，跳離課綱用）</label>
        <div class="lesson-inline-actions">
          <select id="lessonWeeklyModeTemplate">${modes.map(t=>`<option value="${esc(t.id)}">${esc(t.name || t.title || '未命名模板')}</option>`).join('')}</select>
          <button class="lesson-core-btn gold" onclick="applyModeTemplateToWeeklyPlan(document.getElementById('lessonWeeklyModeTemplate').value)">套用到本週主線</button>
        </div></div>` : `<div class="lesson-empty-note">尚未建立模式模板，可到「設定中心 → 模式模板」建立（例如：音樂會模式、比賽模式）。</div>`}
      <div class="lesson-core-field"><label>本週主題</label><input id="lessonWeeklyTitle" value="${esc(p.title)}" placeholder="例如：長音穩定與節奏控制"></div>
      <div class="lesson-core-field"><label>本週目標</label><textarea id="lessonWeeklyGoal" placeholder="這週想達成的能力">${esc(p.goal)}</textarea></div>
      <div class="lesson-core-field"><label>本週任務文字欄流（一行一個任務）</label><textarea id="lessonWeeklyTaskText" placeholder="例如：\n呼吸健身房\n長音練習\n習作\n合奏檢查">${esc(p.taskText)}</textarea></div>
      <div class="lesson-core-field"><label>補充 / 支線任務</label><textarea id="lessonWeeklySideQuest" placeholder="可填寫加強項目、補救重點">${esc(p.sideQuest)}</textarea></div>
      <div class="lesson-inline-actions"><button class="lesson-core-btn primary" onclick="lessonSaveWeeklyPlan()">儲存本週主線</button><button class="lesson-core-btn" onclick="lessonSyncWeeklyToToday()">同步文字任務到今天課堂流程</button></div>`);
  }
  function taskRowHtml(t,i){
    return `<div class="lesson-flow-row" data-index="${i}"><button type="button" class="lesson-drag" aria-label="調整順序：按住上下拖拉，或用上下鍵" title="按住拖拉，調整順序">⠿</button><input class="lesson-today-done lesson-done" type="checkbox" ${t.done ? 'checked' : ''}><div><input id="lessonTaskTitle${i}" class="lesson-today-title" value="${esc(t.title)}" placeholder="任務名稱，例如：呼吸健身房"><div class="lesson-time-preview"></div></div><input id="lessonTaskMin${i}" class="lesson-today-min lesson-min" type="number" min="1" value="${Number(t.minutes) || 5}"><button class="lesson-core-btn red" aria-label="刪除任務" onclick="LessonSync.removeTask(this)">×</button></div>`;
  }
  function renderToday(rec=recordFor()){
    const f = rec.todayFlow;
    paint('todayFlow',rec,`<div class="lesson-total"><span>今天課堂流程</span><span id="lessonTodayTotal"></span></div>
      <div class="lesson-core-field"><label>上課開始時間</label><input id="lessonTodayStartTime" type="time" value="${esc(f.startTime)}"></div>
      <div id="lessonTodayTasks">${arr(f.tasks).map(taskRowHtml).join('')}</div>
      <div class="lesson-inline-actions"><button class="lesson-core-btn" onclick="lessonAddTodayTask()">＋ 新增課堂任務</button><button class="lesson-core-btn primary" onclick="lessonSaveTodayFlow()">儲存今天課堂流程</button></div>
      <div class="lesson-flow-notes">
        <div><label>提醒事項</label><textarea id="lessonTodayReminder" placeholder="例如：先檢查高音 Sol。">${esc(f.reminder)}</textarea></div>
        <div><label>回家功課</label><textarea id="lessonTodayHomework" placeholder="例如：長音4拍每天3次。">${esc(f.homework)}</textarea></div>
        <div><label>課堂備註</label><textarea id="lessonTodayNote" placeholder="例如：節奏反應很好，但合奏同步還不穩。">${esc(f.note)}</textarea></div>
      </div>
      ${tagsFieldHtml(f)}`);
    updatePreview();
  }
  function renderGrowth(rec=recordFor()){
    paint('growthHighlights',rec,`<div class="lesson-core-field"><label>成長亮點</label><textarea id="lessonGrowthText" placeholder="例如：今天節奏穩定、主動幫助同學。">${esc(rec.growthHighlights.text)}</textarea></div><button class="lesson-core-btn primary" onclick="lessonSaveGrowthHighlights()">儲存成長亮點</button>`);
  }
  /* ---------- 教學標籤 ---------- */
  function tagCounts(){
    const m = new Map();
    ensureStore().forEach(r=>parseTags(r?.todayFlow?.tags).forEach(t=>m.set(t,(m.get(t) || 0) + 1)));
    return m;
  }
  /* 班級進度用：這班在日期範圍內每個標籤用了幾堂、最近一次是哪天（from/to 空的＝不限） */
  function tagStats(classId,from,to){
    const m = new Map();
    ensureStore().forEach(r=>{
      if(!r || r.classId !== classId) return;
      const d = String(r.date || '');
      if((from && d < from) || (to && d > to)) return;
      parseTags(r?.todayFlow?.tags).forEach(t=>{ const x = m.get(t) || {n:0,last:''}; x.n++; if(d > x.last) x.last = d; m.set(t,x); });
    });
    return m;
  }
  function tagsFieldHtml(f){
    const mine = parseTags(f.tags), counts = tagCounts();
    const used = [...counts.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    const chips = [...new Set([...mine, ...PRESET_TAGS, ...used])];
    return `<div class="lesson-core-field lesson-tags-field"><label>🏷 教學標籤 <small>（點一下加上／拿掉，也可以自己打，例如 #同步）</small></label>
      <div class="lesson-tag-list">${chips.map(t=>`<button type="button" class="lesson-tag ${mine.includes(t) ? 'is-on' : ''}" data-tag="${esc(t)}" aria-pressed="${mine.includes(t)}" onclick="LessonSync.toggleTag('${esc(t)}')">${esc(t)}${counts.get(t) ? `<small>${counts.get(t)}</small>` : ''}</button>`).join('')}</div>
      <input id="lessonTodayTags" value="${esc(mine.join(' '))}" placeholder="#節奏 #高音">
      ${counts.size ? `<div class="lesson-tag-find"><span>🔎 找以前的課：</span>${used.slice(0,12).map(t=>`<button type="button" class="lesson-tag-link" onclick="LessonSync.findTag('${esc(t)}')">${esc(t)}（${counts.get(t)}）</button>`).join('')}</div>` : ''}
    </div>`;
  }
  /* 標籤改了以後，「找以前的課」的次數跟著更新（不重畫整格，打字不會被打斷） */
  function refreshTagFind(){
    const box = document.querySelector('.lesson-tags-field');
    if(!box) return;
    const counts = tagCounts(), used = [...counts.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    let find = box.querySelector('.lesson-tag-find');
    if(!counts.size){ find?.remove(); return; }
    if(!find){ find = document.createElement('div'); find.className = 'lesson-tag-find'; box.appendChild(find); }
    find.innerHTML = `<span>🔎 找以前的課：</span>${used.slice(0,12).map(t=>`<button type="button" class="lesson-tag-link" onclick="LessonSync.findTag('${esc(t)}')">${esc(t)}（${counts.get(t)}）</button>`).join('')}`;
    box.querySelectorAll('.lesson-tag[data-tag]').forEach(b=>{ const sm = b.querySelector('small'), n = counts.get(b.dataset.tag); if(n){ if(sm) sm.textContent = n; else b.insertAdjacentHTML('beforeend',`<small>${n}</small>`); } else sm?.remove(); });
  }
  function toggleTag(tag){
    const el = document.getElementById('lessonTodayTags');
    if(!el) return;
    const list = parseTags(el.value);
    el.value = (list.includes(tag) ? list.filter(t=>t !== tag) : [...list, tag]).join(' ');
    el.dispatchEvent(new Event('input',{bubbles:true}));
    const btn = [...document.querySelectorAll('.lesson-tags-field .lesson-tag')].find(b=>b.dataset.tag === tag);
    const on = parseTags(el.value).includes(tag);
    if(btn){ btn.classList.toggle('is-on',on); btn.setAttribute('aria-pressed',String(on)); }
  }
  /* 用標籤找：所有班、所有日期裡有這個標籤的課，點一筆就跳到那班那天的課程紀錄 */
  function findTag(tag,onlyClassId){
    const list = ensureStore().filter(r=>(!onlyClassId || r.classId === onlyClassId) && parseTags(r?.todayFlow?.tags).includes(tag)).sort((a,b)=>b.date.localeCompare(a.date));
    document.getElementById('lessonTagModal')?.remove();
    const m = document.createElement('div');
    m.id = 'lessonTagModal';
    m.className = 'att-modal';
    const cname = id=>{ try{ return className(id); }catch(e){ return ''; } };
    const sname = id=>{ try{ return schoolName(id); }catch(e){ return ''; } };
    m.innerHTML = `<div class="att-modal-box lesson-tag-modal" role="dialog" aria-label="${esc(tag)} 的課">
      <h3>🏷 ${esc(tag)}（${onlyClassId ? `${esc(cname(onlyClassId))} ` : ''}${list.length} 堂課）</h3>
      <div class="lesson-tag-results">${list.map(r=>{
        const f = r.todayFlow || {};
        const done = arr(f.tasks).filter(t=>t.done).map(t=>t.title).join('、');
        return `<button type="button" class="lesson-tag-row" onclick="LessonSync.openRecord('${esc(r.classId)}','${esc(r.date)}')">
          <b>${esc(r.date)}　${esc(cname(r.classId))}<small>${esc(sname(r.schoolId || (state.classes || []).find(c=>c.id === r.classId)?.schoolId))}</small></b>
          ${done ? `<span>✓ ${esc(done)}</span>` : ''}
          ${f.note ? `<span>📝 ${esc(f.note)}</span>` : ''}
          ${f.reminder ? `<span>📌 ${esc(f.reminder)}</span>` : ''}
          <span class="lesson-tag-list">${parseTags(f.tags).map(t=>`<i class="lesson-tag ${t === tag ? 'is-on' : ''}">${esc(t)}</i>`).join('')}</span>
        </button>`;
      }).join('') || '<div class="small-muted">還沒有課用過這個標籤。</div>'}</div>
      <div class="att-modal-actions"><button class="btn ghost" onclick="document.getElementById('lessonTagModal').remove()">關閉</button></div>
    </div>`;
    m.addEventListener('pointerdown',ev=>{ if(ev.target === m) m.remove(); });
    document.body.appendChild(m);
  }
  function openRecord(classId,date){
    document.getElementById('lessonTagModal')?.remove();
    const c = (state.classes || []).find(x=>x.id === classId);
    if(!c) return;
    flush();
    classContext.schoolId = c.schoolId; classContext.classId = classId; classContext.date = date;
    try{ classContext.termId = currentAcademicTermId(date); }catch(e){}
    classContext.__manualOverride = true;
    try{ classroomTab = 'notes'; }catch(e){}
    try{ currentPage = 'classroom'; document.querySelectorAll('.nav button[data-page]').forEach(b=>b.classList.toggle('active', b.dataset.page === 'classroom')); }catch(e){}
    render();
    try{ document.getElementById('lessonTodayFlowCore')?.scrollIntoView({block:'start', behavior:'smooth'}); }catch(e){}
  }

  const RENDER = {weeklyPlan:renderWeekly, todayFlow:renderToday, growthHighlights:renderGrowth};
  function renderSection(sec){
    if(RENDER[sec] && document.getElementById(ROOTS[sec])) RENDER[sec]();
    renderStatus();
  }
  function renderAll(){ Object.keys(RENDER).forEach(renderSection); }

  function renderStatus(){
    const el = document.getElementById('lessonSyncStatus');
    if(!el) return;
    const rec = byKey(currentKey());
    const list = rec ? SECTIONS.map(s=>meta(rec,s)) : [];
    const waiting = list.some(m=>m.pending && !m.hold);
    let cls = 'ok', text = '🟢 已同步';
    if(list.some(m=>m.conflict)){ cls = 'warn'; text = '⚠️ 有一格出現兩個版本，請在那一格選擇要保留哪一個'; }
    else if(cloud.status === 'denied'){ cls = 'warn'; text = '🔴 雲端拒絕寫入課程紀錄（資料庫規則），目前只存在這台，請按「上傳雲端」備份'; }
    else if(list.some(m=>m.hold)){ cls = 'warn'; text = '🟡 還原的課程紀錄還沒上傳，確認後請按「上傳雲端」'; }
    else if(cloud.status === 'error' || navigator.onLine === false){ cls = 'warn'; text = '🟡 連不上雲端，已存在這台，連線後自動補傳'; }
    else if(!cloud.ready){ cls = 'busy'; text = waiting ? '🟡 已存在這台，等待連線後上傳…' : '☁️ 連線中…'; }
    else if(waiting || cloud.status === 'saving'){ cls = 'busy'; text = '☁️ 儲存中…'; }
    el.className = 'lesson-sync-status ' + cls;
    el.textContent = text;
  }

  /* ---------- 輸入 ---------- */
  function boundRecord(sec){
    const root = document.getElementById(ROOTS[sec]);
    const rec = root?.dataset.lessonKey ? byKey(root.dataset.lessonKey) : null;
    return rec;
  }
  function collect(sec){
    const rec = boundRecord(sec);
    if(!rec) return null;
    const put = (obj,field,id)=>{ const el = document.getElementById(id); if(el) obj[field] = el.value; };
    if(sec === 'weeklyPlan'){
      const p = rec.weeklyPlan;
      put(p,'title','lessonWeeklyTitle'); put(p,'goal','lessonWeeklyGoal');
      put(p,'taskText','lessonWeeklyTaskText'); put(p,'sideQuest','lessonWeeklySideQuest');
      p.tasks = lines(p.taskText).map(title=>({title}));
    }else if(sec === 'todayFlow'){
      const f = rec.todayFlow;
      put(f,'startTime','lessonTodayStartTime');
      f.startTime = f.startTime || '10:30';
      put(f,'reminder','lessonTodayReminder'); put(f,'homework','lessonTodayHomework'); put(f,'note','lessonTodayNote');
      put(f,'tags','lessonTodayTags');
      f.tags = parseTags(f.tags).join(' ');   /* 沒打 # 補上、重複的拿掉 */
      const box = document.getElementById('lessonTodayTasks');
      if(box){
        const old = f.tasks;
        f.tasks = [...box.querySelectorAll('.lesson-flow-row')].map(row=>{
          const prev = old[Number(row.dataset.index)] || {};
          const done = row.querySelector('.lesson-today-done').checked;
          const t = {...prev, title:row.querySelector('.lesson-today-title').value, minutes:Math.max(1,Number(row.querySelector('.lesson-today-min').value) || 1), done};
          if(t.status && done !== (t.status === 'done')) t.status = done ? 'done' : 'pending';
          return t;
        });
        [...box.querySelectorAll('.lesson-flow-row')].forEach((row,i)=>{ row.dataset.index = i; });
      }
      try{ localStorage.setItem('battle_start_class_time',f.startTime); }catch(e){}
    }else{
      put(rec[sec],'text','lessonGrowthText');
    }
    return rec;
  }
  let saveTimer = null;
  function edited(sec){
    const rec = collect(sec);
    if(!rec) return;
    if(sec === 'todayFlow') updatePreview();
    if(!capture(rec)) return;
    renderStatus();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveLocal,AUTOSAVE_MS);
  }
  function saveLocal(){
    clearTimeout(saveTimer); saveTimer = null;
    try{ saveState(); }catch(e){ console.warn('課程紀錄本機儲存失敗',e); }
    if(cloud.status === 'denied') markDirty('課程紀錄'); /* 分格同步不能用，提醒改用整包上傳 */
    push();
  }
  ['input','change'].forEach(type=>document.addEventListener(type,e=>{
    const root = e.target?.closest?.('[data-lesson-section]');
    if(root && e.target.id !== 'lessonWeeklyModeTemplate') edited(root.dataset.lessonSection);
    if(e.target.id === 'lessonTodayTags') refreshTagFind();
  }));
  /* 打的字在 input 當下就已進紀錄，這裡只把還沒存的存掉。
     不能在這裡重讀畫面：重畫時會觸發 blur，讀到的是被換掉之前的舊內容 */
  function flush(){
    if(saveTimer) saveLocal();
  }
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState === 'hidden') flush(); else push(); });

  async function saveButton(sec){
    edited(sec);
    flush();
    try{ saveState(); }catch(e){}
    for(let i=0;i<20 && cloud.pushing;i++) await new Promise(r=>setTimeout(r,250));
    await push();
    const m = meta(boundRecord(sec) || recordFor(),sec);
    const label = LABELS[sec];
    if(m.conflict) flashSaved(`⚠️ ${label}有另一個版本，請選擇要保留哪一個`);
    else if(!m.pending) flashSaved(`✓ ${label}已儲存並同步雲端`);
    else flashSaved(`✓ ${label}已存在這台，連線後會自動同步`);
  }
  function timeToMin(t){ const [h,m] = str(t || '10:30').split(':').map(x=>Number(x) || 0); return h * 60 + m; }
  function minToTime(n){ n = ((Number(n) || 0) + 1440) % 1440; return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`; }
  function updatePreview(){
    let cur = timeToMin(document.getElementById('lessonTodayStartTime')?.value), total = 0;
    document.querySelectorAll('#lessonTodayTasks .lesson-flow-row').forEach(row=>{
      const min = Math.max(1, Number(row.querySelector('.lesson-today-min').value) || 1);
      total += min;
      row.querySelector('.lesson-time-preview').textContent = `${minToTime(cur)} - ${minToTime(cur + min)}`;
      cur += min;
    });
    const t = document.getElementById('lessonTodayTotal');
    if(t) t.textContent = `總計 ${total} 分鐘`;
  }
  /* 2026-12-09 課堂任務拖拉排序：按住左邊 ⠿ 上下拉（iPad 手指、滑鼠都可以），放開就存；
     也可以點 ⠿ 後用鍵盤上下鍵移動。拖的時候時間預覽跟著更新。
     只搬「其他列」，被拖的那一列留在原地，手指／滑鼠一直在它上面，不會中斷拖拉。 */
  let drag = null;
  function dragRows(box){ return [...box.querySelectorAll('.lesson-flow-row')]; }
  document.addEventListener('pointerdown',e=>{
    const h = e.target?.closest?.('#lessonTodayTasks .lesson-drag');
    if(!h || (e.button !== undefined && e.button > 0)) return;
    e.preventDefault();
    const row = h.closest('.lesson-flow-row'), box = row?.parentElement;
    if(!row || !box) return;
    try{ document.activeElement?.blur?.(); }catch(_){}
    drag = {row, box, id:e.pointerId, moved:false};
    try{ h.setPointerCapture(e.pointerId); }catch(_){}
    row.classList.add('is-dragging'); box.classList.add('is-sorting');
  });
  document.addEventListener('pointermove',e=>{
    if(!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const {row, box} = drag;
    if(!row.isConnected){ drag = null; return; }
    const rows = dragRows(box), cur = rows.indexOf(row), others = rows.filter(r=>r !== row);
    let idx = others.length;
    for(let k=0;k<others.length;k++){ const b = others[k].getBoundingClientRect(); if(e.clientY < b.top + b.height/2){ idx = k; break; } }
    if(idx < cur) row.after(...rows.slice(idx,cur));
    else if(idx > cur) row.before(...rows.slice(cur+1,idx+1));
    if(idx !== cur){ drag.moved = true; updatePreview(); }
    if(e.clientY < 70) window.scrollBy(0,-14); else if(e.clientY > window.innerHeight - 70) window.scrollBy(0,14);
  },{passive:false});
  function endDrag(e){
    if(!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    d.row.classList.remove('is-dragging'); d.box.classList.remove('is-sorting');
    if(d.moved && d.row.isConnected) edited('todayFlow');
  }
  document.addEventListener('pointerup',endDrag);
  document.addEventListener('pointercancel',endDrag);
  document.addEventListener('keydown',e=>{
    const h = e.target?.closest?.('#lessonTodayTasks .lesson-drag');
    if(!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const row = h.closest('.lesson-flow-row');
    const other = e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
    if(!other?.classList.contains('lesson-flow-row')) return;
    if(e.key === 'ArrowUp') other.before(row); else other.after(row);
    h.focus();
    edited('todayFlow');
  });
  function removeTask(btn){
    btn.closest('.lesson-flow-row').remove();
    edited('todayFlow');
  }

  /* ---------- 對外（沿用舊名稱，上課模式與其他模組會呼叫） ---------- */
  window.lessonCoreKey = function(){ const c = context(); return `${c.termId}__${c.schoolId}__${c.classId}__${c.date}`; };
  window.lessonEnsureStore = ensureStore;
  window.lessonRecord = recordFor;
  window.lessonPreviousRecord = previousRecord;
  window.lessonPreferredPreviousRecord = previousRecord;
  window.lessonSave = function(){ captureAll(); try{ saveState(); }catch(e){} push(); };
  window.lessonTimeToMin = timeToMin;
  window.lessonMinToTime = minToTime;
  window.lessonRenderWeeklyPlan = renderWeekly;
  window.lessonRenderTodayFlow = renderToday;
  window.lessonRenderGrowthHighlights = renderGrowth;
  window.lessonRenderFixedCurriculum = function(){}; /* 固定課綱由 V15.39.2 繪製 */
  window.lessonUpdateTodayPreview = updatePreview;
  window.lessonMountAll = renderAll;
  window.lessonFlushPendingBeforeSync = flush;
  window.v942Lesson = ()=>recordFor().todayFlow; /* 舊上課模式的提醒事項／功課也讀同一份 */
  window.lessonSaveWeeklyPlan = ()=>saveButton('weeklyPlan');
  window.lessonSaveTodayFlow = ()=>saveButton('todayFlow');
  window.lessonSaveGrowthHighlights = ()=>saveButton('growthHighlights');
  window.lessonAddTodayTask = function(title='新任務',minutes=5,done=false){
    const box = document.getElementById('lessonTodayTasks');
    if(!box) return;
    const i = Math.max(-1,...[...box.querySelectorAll('.lesson-flow-row')].map(r=>Number(r.dataset.index))) + 1;
    box.insertAdjacentHTML('beforeend',taskRowHtml({title,minutes,done},i));
    edited('todayFlow');
  };
  window.lessonSyncWeeklyToToday = function(){
    edited('weeklyPlan');
    flush();
    const rec = boundRecord('weeklyPlan') || recordFor();
    const titles = lines(rec.weeklyPlan.taskText);
    if(!titles.length) return alert('本週任務還是空的，沒有可以同步的任務。');
    const old = rec.todayFlow.tasks;
    const each = Math.max(1, Math.floor(40 / titles.length));
    rec.todayFlow.tasks = titles.map(title=>{
      const same = old.find(t=>t.title === title);
      return same ? {...same} : {title, minutes:each, done:false};
    });
    capture(rec);
    saveLocal();
    renderSection('todayFlow');
    flashSaved('✓ 已同步到今天課堂流程');
  };
  window.sc939TaskItems = ()=>recordFor().todayFlow.tasks.map(t=>({title:t.title, minutes:Math.max(1,Number(t.minutes) || 1), done:!!t.done}));
  window.sc939StartTime = ()=>recordFor().todayFlow.startTime || localStorage.getItem('battle_start_class_time') || '10:30';
  window.sc939SetStartTime = function(v){
    recordFor().todayFlow.startTime = v || '10:30';
    try{ localStorage.setItem('battle_start_class_time',v || '10:30'); }catch(e){}
    window.lessonSave();
    renderStartClassMode();
  };
  window.sc939ToggleTask = function(idx,checked){
    const t = recordFor().todayFlow.tasks[idx];
    if(!t) return;
    t.done = !!checked;
    if(t.status) t.status = checked ? 'done' : 'pending';
    window.lessonSave();
  };

  window.addEventListener('online',()=>{ renderStatus(); push(); });
  window.addEventListener('offline',renderStatus);

  window.LessonSync = {
    /* 使用者按「上傳雲端」＝確認還原的內容 */
    releaseHolds(){
      ensureStore();
      storeIndex.forEach(rec=>SECTIONS.forEach(sec=>{ if(rec.sync?.[sec]?.hold) rec.sync[sec].hold = false; }));
      push();
    },
    captureAll, afterReplace, resolve, removeTask, push, flush, toggleTag, findTag, openRecord, parseTags, tagCounts, tagStats, PRESET_TAGS,
    unsaved(){ return pendingList().length; },
    probe(){ return {cloud:{...cloud}, key:currentKey(), record:byKey(currentKey()), pending:pendingList().map(x=>[x.key,x.sec])}; }
  };

  const css = `.v1537-prev-review{margin:0 0 14px;padding:12px 13px;border:1px dashed rgba(82,128,104,.30);border-radius:14px;background:rgba(255,255,255,.58)}.v1537-prev-review h4{margin:0 0 8px;font-size:15px;font-weight:950}.v1537-prev-date{font-size:12px;color:var(--muted);margin-bottom:6px}.v1537-review-section{margin-top:8px;line-height:1.55}
    body.dark-mode .v1537-prev-review{background:#302b1b}
    .lesson-sync-status{width:fit-content;max-width:100%;margin:6px 0 8px;font-weight:700;font-size:13px;line-height:1.4;color:var(--muted)}
    .lesson-sync-status.warn{padding:5px 12px;border:1px solid var(--red-dark);border-radius:12px;color:var(--text)}
    .lesson-conflict{margin:0 0 14px;padding:12px;border:2px solid var(--red-dark);border-radius:14px}
    .lesson-conflict-text{white-space:pre-wrap;max-height:200px;overflow:auto;margin:8px 0;padding:8px;border-radius:10px;background:rgba(127,127,127,.12)}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  ensureStore();
  renderAll();
  if(hasFirebase()){
    /* 要等匿名登入完成才監聽，否則會被規則擋下 */
    firebase.auth().onAuthStateChanged(user=>{ if(user) listen(); });
    setInterval(()=>{
      if(!cloud.listening && firebase.auth().currentUser) listen();
      if(cloud.ready && pendingList().length) push();
    },RETRY_MS);
  }else setStatus('error','Firebase 未載入');
})();
