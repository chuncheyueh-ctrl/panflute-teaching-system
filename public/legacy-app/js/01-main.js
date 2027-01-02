window.addEventListener('unhandledrejection', function(e){ console.error(e.reason); });

/* 同一輪畫面裡重複查詢用的索引：
   畫畫面時常會「每位學生都把全部紀錄掃一遍」，資料多時在 iPad 上很慢。
   第一次查詢時把清單依 key 分組，同一個同步工作內重複使用，這輪結束（microtask）就丟掉；
   清單換掉或筆數改變也會重建。分組裡放的是原本的紀錄物件，修改內容會直接反映。 */
const btScopedIndexCache = {};
function btScopedIndex(list, tag, keyFn){
  list = Array.isArray(list) ? list : [];
  const c = btScopedIndexCache[tag];
  if(c && c.list === list && c.len === list.length) return c.map;
  const map = new Map();
  for(const item of list){
    const k = keyFn(item);
    if(k === undefined) continue;
    let arr = map.get(k);
    if(!arr) map.set(k, arr = []);
    arr.push(item);
  }
  btScopedIndexCache[tag] = {list, len:list.length, map};
  queueMicrotask(()=>{ delete btScopedIndexCache[tag]; });
  return map;
}
function btAttendanceKey(studentId, classId, date){ return studentId + "\u0001" + classId + "\u0001" + date; }
function btAttendanceRecord(studentId, classId, date){
  const bucket = btScopedIndex(state.attendance, "attendance", a=>a ? btAttendanceKey(a.studentId,a.classId,a.date) : undefined).get(btAttendanceKey(studentId,classId,date));
  return bucket ? (bucket.find(a=>a.studentId === studentId && a.classId === classId && a.date === date) || null) : null;
}

/* 成功訊息用不擋畫面的小提示，幾秒後自動消失；點一下也可以關掉。
   錯誤、警告、需要使用者讀完的說明仍然用 alert。 */
function showToast(msg, ms){
  const opt = (ms && typeof ms === "object") ? ms : {ms};
  ms = opt.ms;
  try{
    let box = document.getElementById("btToastBox");
    if(!box){
      if(!document.getElementById("btToastStyle")){
        const s = document.createElement("style");
        s.id = "btToastStyle";
        s.textContent = `#btToastBox{position:fixed;bottom:28px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;width:max-content;max-width:calc(100vw - 32px)}
.bt-toast{pointer-events:auto;background:#1f7a4d;color:#fff;font-size:16px;font-weight:700;line-height:1.4;padding:10px 18px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.22);white-space:pre-line;text-align:center;cursor:pointer;opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s}
.bt-toast.show{opacity:1;transform:none}
.bt-toast:has(.bt-toast-action){display:flex;align-items:center;white-space:nowrap}
.bt-toast-action{flex:0 0 auto;width:auto !important;min-width:0;margin:0 0 0 12px;border:0;border-radius:999px;padding:4px 12px;background:#fff;color:#1f7a4d;font-weight:900;font-size:14px;cursor:pointer}
@media(max-width:720px){#btToastBox{bottom:auto;top:14px}}
@media print{#btToastBox{display:none}}`;
        document.head.appendChild(s);
      }
      box = document.createElement("div");
      box.id = "btToastBox";
      box.setAttribute("role","status");
      box.setAttribute("aria-live","polite");
      document.body.appendChild(box);
    }
    const t = document.createElement("div");
    t.className = "bt-toast";
    t.textContent = (opt.icon ?? "✅ ") + String(msg ?? "").replace(/^\s*(✅|🔥)\s*/, "");
    const close = ()=>{ t.classList.remove("show"); setTimeout(()=>t.remove(), 250); };
    t.onclick = close;
    if(opt.actionLabel && typeof opt.onAction === "function"){
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bt-toast-action";
      b.textContent = opt.actionLabel;
      b.onclick = e=>{ e.stopPropagation(); close(); try{ opt.onAction(); }catch(err){ console.error(err); } };
      t.appendChild(b);
    }
    box.appendChild(t);
    while(box.children.length > 3) box.firstChild.remove();
    requestAnimationFrame(()=>t.classList.add("show"));
    setTimeout(close, ms || Math.min(6000, 2200 + String(msg ?? "").length * 60));
  }catch(e){ alert(msg); }
}

window.addEventListener('error', function(e){
  const app = document.getElementById("app");
  if(app){
    app.innerHTML = `<section class="card"><h3>⚠️ 系統載入錯誤</h3><div class="note">${e.message}<br>${e.filename}:${e.lineno}</div></section>`;
  }
});
"use strict";

/* =========================================================
   V7_0_1 SAFE GLOBAL FALLBACKS
   ========================================================= */
function v7NormalizeState(){
  try{
    if(typeof state !== "object" || !state) return;
    const arr = v => Array.isArray(v) ? v : [];
    const obj = v => (v && typeof v === "object" && !Array.isArray(v)) ? v : {};
    state.schools = arr(state.schools);
    state.classes = arr(state.classes);
    state.students = arr(state.students);
    state.enrollments = arr(state.enrollments);
    state.courseNotes = arr(state.courseNotes);
    state.growthLogs = arr(state.growthLogs);
    state.pointLogs = arr(state.pointLogs);
    state.redeemLogs = arr(state.redeemLogs);
    state.performances = arr(state.performances);
    state.unfinishedTasks = obj(state.unfinishedTasks);
    state.weeklyMainline = obj(state.weeklyMainline);
    state.backupMeta = obj(state.backupMeta);
    state.cloud = obj(state.cloud);
    state.settings = obj(state.settings);
  }catch(e){
    console.warn("v7NormalizeState fallback failed", e);
  }
}

function v7PageTitle(pageId){
  const titles = {
    classroom:"上課介面",
    student:"學生端",
    performance:"演出中心",
    exam:"升級考試",
    scores:"考試成績",
    rewards:"獎品兌換",
    stats:"統計排行",
    history:"紀錄查詢",
    settings:"設定中心",
    guide:"教學手冊"
  };
  return titles[pageId] || "教學管理系統";
}

function safeCurrentPage(){
  const allowed = ["classroom","student","performance","exam","scores","rewards","stats","history","settings","guide"];
  if(typeof currentPage === "undefined" || !allowed.includes(currentPage)) currentPage = "classroom";
  return currentPage;
}

function v7SafeRender(){
  try{
    const page = safeCurrentPage();
    if(page === "classroom") return renderClassroom();
    if(page === "student") return renderStudentPortal();
    if(page === "performance") return (typeof renderPerformanceCenter==="function" ? renderPerformanceCenter() : renderClassroom());
    if(page === "exam") return renderExam();
    if(page === "scores") return renderScores();
    if(page === "rewards") return renderRewards();
    if(page === "stats") return renderStats();
    if(page === "history") return renderHistory();
    if(page === "settings") return renderSettings();
    if(page === "guide") return renderGuide();
    return renderClassroom();
  }catch(err){
    console.error("v7SafeRender fallback failed", err);
    const app = document.getElementById("app");
    if(app){
      app.innerHTML = `<section class="card"><h3>⚠️ 頁面保護</h3><div class="note">${escapeHtml(err.message || String(err))}</div><button class="btn primary" onclick="currentPage='classroom'; render()">回上課介面</button></section>`;
    }
  }
}


/* =========================================================
   0. STORAGE / DEFAULT DATA
   ========================================================= */
const IMGBB_API_KEY = "d6360ffb3a542876b1862f7e4e5debb9";
const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
function today(){
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
function localDateTimeString(){
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}
function localIsoLikeString(){
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+08:00`;
}

function currentAcademicTermId(dateStr=today()){
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = d.getMonth()+1;
  const schoolYear = m >= 8 ? y - 1911 : y - 1912;
  const semester = (m >= 8 || m <= 1) ? 1 : 2;
  return `${schoolYear}-${semester}`;
}

function currentAcademicTermLabel(dateStr=today()){
  const [year, sem] = currentAcademicTermId(dateStr).split("-");
  return `${year}學年 ${sem === "1" ? "上學期" : "下學期"}`;
}

function buildAcademicTerms(){
  const currentId = currentAcademicTermId();
  const [currentYearRaw] = currentId.split("-");
  const currentYear = Number(currentYearRaw);
  const terms = [];
  for(let year=currentYear-1; year<=currentYear+2; year++){
    terms.push({id:`${year}-1`,name:`${year}學年 上學期`,active:true});
    terms.push({id:`${year}-2`,name:`${year}學年 下學期`,active:true});
  }
  return terms;
}

function buildDefaultState(){
  const schoolId = makeId();
  const classA = makeId();
  const classB = makeId();
  const s1 = makeId(), s2 = makeId(), s3 = makeId();

  return {
    settings:{
      systemName:"教學管理系統",
      attendPoint:1,
      bonusSmall:1,
      bonusBig:5,
      penalty:-1,
      upgradeReward:5
    },
    pointActions:[
      {id:"pa_bonus_small",name:"+1",amount:1,active:true,order:1},
      {id:"pa_bonus_big",name:"+5",amount:5,active:true,order:2},
      {id:"pa_penalty",name:"-1",amount:-1,active:true,order:3}
    ],
    academicTerms:buildAcademicTerms(),
    classDateLists:{},
    hiddenDateLists:{},
    schools:[
      {id:schoolId,name:"銅蘭國小",active:true}
    ],
    classes:[
      {id:classA,schoolId,name:"三年級",order:1,active:true},
      {id:classB,schoolId,name:"排笛隊",order:2,active:true}
    ],
    students:[
      {id:s1,name:"任琪",seat:"1",stageId:"basic",level:1,active:true},
      {id:s2,name:"古雪芙",seat:"2",stageId:"basic",level:2,active:true},
      {id:s3,name:"高海媚",seat:"3",stageId:"basic",level:1,active:true}
    ],
    enrollments:[
      {studentId:s1,classId:classA},
      {studentId:s2,classId:classA},
      {studentId:s3,classId:classA},
      {studentId:s1,classId:classB}
    ],
    points:{
      [s1]:2,
      [s2]:4,
      [s3]:1
    },
    attendance:[],
    pointLogs:[],
    courseNotes:[],
    examLogs:[],
    rewards:[
      {id:"demo_reward_sticker",name:"星星貼紙",cost:5,stock:20,image:"",active:true},
      {id:"demo_reward_pencil",name:"可愛鉛筆",cost:10,stock:12,image:"",active:true}
    ],
    redeemLogs:[],
    growthLogs:[],
    growthSettings:{
      xpLevels:[
        {level:1,xp:0,title:"🌱 排笛幼苗"},
        {level:2,xp:100,title:"🌬 氣息學徒"},
        {level:3,xp:250,title:"🥁 節奏旅人"},
        {level:4,xp:500,title:"🎵 旋律冒險家"},
        {level:5,xp:900,title:"🐍 百步蛇勇者"},
        {level:6,xp:1400,title:"🏰 維也納小演奏家"}
      ],
      growthTypes:[
        {id:"breath",name:"氣息",active:true,order:1,defaultXp:10,defaultFeedback:"氣息控制有進步，能更穩定地完成練習。"},
        {id:"tone",name:"音色",active:true,order:2,defaultXp:10,defaultFeedback:"音色更集中，吹奏品質比上次更穩。"},
        {id:"rhythm",name:"節奏",active:true,order:3,defaultXp:10,defaultFeedback:"節奏掌握有進步，能跟上拍點。"},
        {id:"reading",name:"視譜",active:true,order:4,defaultXp:10,defaultFeedback:"視譜反應變快，能更主動辨認音符。"},
        {id:"ensemble",name:"合奏",active:true,order:5,defaultXp:10,defaultFeedback:"合奏時能注意聆聽同伴，配合度提升。"},
        {id:"helping",name:"幫助同學",active:true,order:6,defaultXp:15,defaultFeedback:"主動幫助同學，展現很好的團隊精神。"},
        {id:"attitude",name:"學習態度",active:true,order:7,defaultXp:10,defaultFeedback:"今天學習態度專注，願意嘗試修正。"},
        {id:"challenge",name:"挑戰精神",active:true,order:8,defaultXp:15,defaultFeedback:"願意挑戰較難內容，值得肯定。"},
        {id:"adjust",name:"XP修正",active:true,order:99,defaultXp:-10,defaultFeedback:"XP 誤按修正。"}
      ]
    },
    activityLogs:[],
    backupMeta:{lastExportAt:""},
    cloudConfig:{gasUrl:""},
    levelStages:[
      {id:"basic",name:"初階",start:1,end:10,unit:"級",order:1,active:true},
      {id:"mid",name:"中階",start:11,end:25,unit:"級",order:2,active:true},
      {id:"high",name:"高階",start:26,end:50,unit:"級",order:3,active:true},
      {id:"pro",name:"演奏家",start:1,end:15,unit:"級",order:4,active:true}
    ],
    levelFields:[
      {id:"name",name:"名稱",order:1,active:true},
      {id:"ability",name:"能力指標",order:2,active:true},
      {id:"technique",name:"技巧重點",order:3,active:true},
      {id:"rhythm",name:"節奏能力",order:4,active:true},
      {id:"range",name:"音域範圍",order:5,active:true},
      {id:"songs",name:"建議曲目",order:6,active:true},
      {id:"standard",name:"通過標準",order:7,active:true},
      {id:"teacherNote",name:"老師備註",order:8,active:true}
    ],
    levelContents:{},
    examChecklists:{}
  };
}

function migrateState(data){
  const fallback = buildDefaultState();
  const merged = {...fallback, ...data};
  merged.settings = {...fallback.settings, ...(data.settings || {})};
  for(const key of ["schools","classes","students","enrollments","attendance","pointLogs","courseNotes","examLogs","rewards","redeemLogs","growthLogs","activityLogs","pointActions","academicTerms","levelStages","levelFields","forgotLogs"]){
    if(!Array.isArray(merged[key])) merged[key] = fallback[key] || [];
  }
  if(typeof merged.points !== "object" || !merged.points) merged.points = {};
  if(typeof merged.levelContents !== "object" || !merged.levelContents) merged.levelContents = {};
  if(typeof merged.growthSettings !== "object" || !merged.growthSettings) merged.growthSettings = fallback.growthSettings;
  if(!Array.isArray(merged.growthSettings.xpLevels)) merged.growthSettings.xpLevels = fallback.growthSettings.xpLevels;
  if(!Array.isArray(merged.growthSettings.growthTypes)) merged.growthSettings.growthTypes = fallback.growthSettings.growthTypes;
  if(typeof merged.examChecklists !== "object" || !merged.examChecklists) merged.examChecklists = {};
  if(typeof merged.backupMeta !== "object" || !merged.backupMeta) merged.backupMeta = {lastExportAt:""};
  if(typeof merged.cloudConfig !== "object" || !merged.cloudConfig) merged.cloudConfig = {gasUrl:""};
  if(typeof merged.classDateLists !== "object" || !merged.classDateLists) merged.classDateLists = {};
  if(typeof merged.hiddenDateLists !== "object" || !merged.hiddenDateLists) merged.hiddenDateLists = {};
  if(!Array.isArray(merged.academicTerms)) merged.academicTerms = buildAcademicTerms();
  if(!merged.academicTerms.some(t=>t.id===currentAcademicTermId())){
    merged.academicTerms = [...buildAcademicTerms(), ...merged.academicTerms].filter((term,index,self)=>self.findIndex(t=>t.id===term.id)===index);
  }
  if(!merged.academicTerms.some(t=>t.id===currentAcademicTermId())){
    merged.academicTerms = [...buildAcademicTerms(), ...merged.academicTerms].filter((term,index,self)=>self.findIndex(t=>t.id===term.id)===index);
  }
  merged.levelStages.forEach(x => { if(typeof x.active === "undefined") x.active = true; });
  merged.schools.forEach(x => { if(typeof x.active === "undefined") x.active = true; });
  merged.classes.forEach(x => { if(typeof x.active === "undefined") x.active = true; });
  merged.students.forEach(x => { if(typeof x.active === "undefined") x.active = true; });
  return merged;
}

/* 有資料卻讀不出來時直接丟錯停住，不能退回預設資料（之後會被上傳蓋掉雲端） */
function loadState(){
  if(!BTMainStore.raw) return buildDefaultState();
  return migrateState(JSON.parse(BTMainStore.raw));
}

function saveState(){
  try{ window.LessonSync?.captureAll(); }catch(e){ console.warn(e); }
  persistMain();
}
/* 存檔合併：一次點擊常會連續呼叫好幾次存檔（saveState、markDirty…），
   每次都要把整份資料轉成文字，資料多時在 iPad 上很慢。
   IndexedDB 模式改成 300ms 內合併成一次，而且等畫面先更新完才存。
   離開或切到背景時 BTMainStore.flush() 會立刻存當下資料，不會漏。
   localStorage 模式維持立刻存（空間不足時外層要能接到錯誤）。 */
let persistMainTimer = null;
function persistMain(){
  if(BTMainStore.mode !== "idb"){ persistMainNow(); return; }
  if(persistMainTimer) return;
  persistMainTimer = setTimeout(persistMainNow, 300);
}
function persistMainNow(){
  if(persistMainTimer){ clearTimeout(persistMainTimer); persistMainTimer = null; }
  BTMainStore.save(serializeStateForSave()).catch(()=>{}); /* 失敗時 BTMainStore 會提示 */
}
/* 2026-11-28：資料只要有變就自動標成「尚未上傳」
   以前要每個功能自己呼叫 markDirty，很多地方漏了（點名、設定中心、兌換…），
   改了資料狀態列卻一直顯示已同步，使用者以為不用上傳。
   現在存檔時順便比對：同步紀錄（backupMeta）和 __ 開頭的內部欄位以外，內容跟上次存的不同就標記。
   存檔本來就要轉成文字，只是把同步紀錄分開轉，不會多花時間。 */
let __stateBodyBase = null, __stateBodyRebase = false;
function serializeStateForSave(){
  const raw = JSON.stringify(state);
  try{ noteStateBody(stateFingerprint()); }catch(e){ console.warn(e); }
  return raw;
}
/* 比對用的內容：不含同步紀錄（backupMeta）、__ 內部欄位、課程紀錄（lessonRecords 有自己的即時同步）、
   目前打開哪一場演出（currentPerformanceId，只是畫面狀態），
   也不管空白值（""、[]、{}）：雲端存檔會把空白丟掉，讀取後各頁面又會補回來，這不算使用者修改 */
function stateFingerprint(){
  let s = JSON.stringify(state, function(k, v){
    if(this === state && (k === "backupMeta" || k === "lessonRecords" || k === "currentPerformanceId" || k.startsWith("__"))) return undefined;
    if(v === "" || v === null) return undefined;
    if(Array.isArray(v)){ if(!v.length) return undefined; }
    else if(v && typeof v === "object"){ for(const _ in v) return v; return undefined; }
    return v;
  }) || "";
  /* 子欄位都是空白的物件會變成 {}，一併拿掉 */
  let prev;
  do{ prev = s; s = s.replace(/"[^"\\]*":(\{\}|\[\])/g, "").replace(/,(?=[,}\]])/g, "").replace(/([{\[]),/g, "$1"); }while(s !== prev);
  return s;
}
function noteStateBody(body){
  if(__stateBodyBase === null || __stateBodyRebase){ __stateBodyBase = body; __stateBodyRebase = false; return; }
  if(body === __stateBodyBase) return;
  __stateBodyBase = body;
  try{ if(typeof markDirty === "function" && syncStatus && typeof syncStatus === "object") markDirty("資料異動"); }catch(e){}
}
/* 讀取雲端／還原後整份換掉：下一次存檔當成新的比對基準，不算本機修改 */
function rebaseStateBody(){ __stateBodyRebase = true; }


/* =========================================================
   CLEAN CORE: FIREBASE SYNC
   - Firebase 為主同步
   - Google Sheet 保留為備份
   - 時間統一使用 localIsoLikeString()
   ========================================================= */
/* SYNC MODULE: Firebase Upload */
async function firebaseUploadAll(silent=false, force=false) {
  try {
    if (typeof firebase === "undefined" || typeof firebaseDb === "undefined") {
      if(!silent) alert("Firebase 尚未載入，請重新整理頁面。");
      return false;
    }
    if(!force){
      return guardedFirebaseUpload(silent);
    }

    try{ window.LessonSync?.flush(); window.LessonSync?.releaseHolds(); }catch(e){}

    syncStatus.syncing = true;
    syncStatus.lastError = "";
    renderSyncStatus();

    ensureBackupMeta();
    state.backupMeta.lastFirebaseUploadAt = localIsoLikeString();
    state.backupMeta.lastFirebaseUploadMs = Date.now();
    state.backupMeta.lastLocalChangeAt = state.backupMeta.lastFirebaseUploadAt;
    state.backupMeta.lastLocalChangeMs = state.backupMeta.lastFirebaseUploadMs;

    let uploadedFp = null;
    try{ uploadedFp = stateFingerprint(); }catch(e){}
    const payload = {
      updatedAt: Date.now(),
      updatedAtText: localIsoLikeString(),
      deviceName: (typeof getDeviceName === "function" ? getDeviceName() : ""),
      state: JSON.parse(JSON.stringify(state))
    };
    clearPendingSyncInfo(payload.state.backupMeta);

    await firebaseDb.ref("battleSystem/main").set(payload);
    /* 上傳的內容就是新的比對基準；上傳前還沒存檔的修改不會在上傳後被誤判成新修改 */
    if(uploadedFp !== null) __stateBodyBase = uploadedFp;
    state.backupMeta.cloudBaseMs = payload.updatedAt;
    try{ await saveSyncBase(payload.state, payload.updatedAt); }catch(e){}
    await writeCloudHistory(payload);

    syncStatus.syncing = false;
    syncStatus.cloudIsNewer = false;
    hideCloudWarning?.();
    markClean();
    /* 上傳途中又改了東西（網路慢時常見）：那筆沒有傳上去，要維持「尚未上傳」 */
    try{ if(uploadedFp !== null && stateFingerprint() !== uploadedFp){ __stateBodyBase = stateFingerprint(); markDirty("上傳期間的修改"); } }catch(e){}
    render();
    if(!silent) showToast("雲端上傳成功");
    return true;
  } catch (err) {
    console.error("Firebase upload failed:", err);
    syncStatus.syncing = false;
    syncStatus.lastError = err && err.message ? err.message : String(err);
    renderSyncStatus();
    if(!silent) alert("Firebase 上傳失敗：" + syncStatus.lastError);
    return false;
  }
}

/* =========================================================
   2026-09-23 SYNC MODULE: 雲端上傳歷史（救援用）
   ---------------------------------------------------------
   battleSystem/main 永遠只有「最後一次上傳」那一份，被蓋掉就沒了。
   所以每次手動上傳時，另外存一份時間戳記快照到
   battleSystem/history/<ts>，並在 battleSystem/historyIndex/<ts>
   留一筆小摘要（只有數量，很小，列清單時不用下載整包資料）。
   萬一雲端又被清空或蓋掉，可以直接從歷史挑一版救回來，
   不必跑回當初那台裝置。
   ========================================================= */
const CLOUD_HISTORY_KEEP = 12;

function cloudStateSummary(st){
  const n = k => Array.isArray(st?.[k]) ? st[k].length : 0;
  return {
    schools:n("schools"),
    classes:n("classes"),
    students:n("students"),
    attendance:n("attendance"),
    courseNotes:n("courseNotes"),
    pointLogs:n("pointLogs"),
    growthLogs:n("growthLogs"),
    modeTemplates:n("modeTemplates"),
    curriculumTemplates:n("curriculumTemplates")
  };
}

async function writeCloudHistory(payload){
  try{
    if(typeof firebaseDb === "undefined") return;
    const key = String(payload.updatedAt);

    await firebaseDb.ref("battleSystem/history/" + key).set(payload);
    await firebaseDb.ref("battleSystem/historyIndex/" + key).set({
      updatedAt: payload.updatedAt,
      updatedAtText: payload.updatedAtText,
      deviceName: payload.deviceName || "",
      summary: cloudStateSummary(payload.state)
    });

    /* 只留最近 CLOUD_HISTORY_KEEP 份，舊的刪掉避免無限長大。
       用 index（很小）決定要刪哪些，不必下載整包歷史。 */
    const idxSnap = await firebaseDb.ref("battleSystem/historyIndex").once("value");
    const keys = Object.keys(idxSnap.val() || {}).sort((a,b)=>Number(a)-Number(b));
    const stale = keys.slice(0, Math.max(0, keys.length - CLOUD_HISTORY_KEEP));
    for(const k of stale){
      await firebaseDb.ref("battleSystem/history/" + k).remove();
      await firebaseDb.ref("battleSystem/historyIndex/" + k).remove();
    }
  }catch(err){
    /* 歷史備份失敗不該讓主要上傳看起來像失敗 —— 主資料已經寫進去了 */
    console.warn("雲端上傳歷史寫入失敗（主資料已上傳成功）", err);
  }
}

async function renderCloudHistoryList(){
  const box = document.getElementById("cloudHistoryList");
  if(!box) return;
  box.innerHTML = `<div class="note">讀取中…</div>`;
  try{
    if(typeof firebaseDb === "undefined"){
      box.innerHTML = `<div class="note">Firebase 尚未載入。</div>`;
      return;
    }
    const snap = await firebaseDb.ref("battleSystem/historyIndex").once("value");
    const rows = Object.values(snap.val() || {}).sort((a,b)=>Number(b.updatedAt)-Number(a.updatedAt));
    if(!rows.length){
      box.innerHTML = `<div class="note">目前還沒有上傳歷史。下次按「上傳雲端」後就會開始累積。</div>`;
      return;
    }
    box.innerHTML = rows.map(r=>{
      const s = r.summary || {};
      return `
        <div class="cloud-history-row">
          <div><b>${escapeHtml(safeFormatDateTime(r.updatedAtText || ""))}</b>
            <span style="opacity:.7">${escapeHtml(r.deviceName || "")}</span></div>
          <div class="note">學校 ${s.schools||0}｜班級 ${s.classes||0}｜學生 ${s.students||0}｜課堂流程模板 ${s.modeTemplates||0}｜課綱 ${s.curriculumTemplates||0}｜課程紀錄 ${s.courseNotes||0}｜點名 ${s.attendance||0}</div>
          <button class="btn gold" onclick="restoreCloudHistory('${escapeHtml(String(r.updatedAt))}')">還原這一版</button>
        </div>`;
    }).join("");
  }catch(err){
    box.innerHTML = `<div class="note">讀取歷史失敗：${escapeHtml(err?.message || String(err))}</div>`;
  }
}

async function restoreCloudHistory(key){
  if(!confirm("還原會用這一版的雲端備份覆蓋『目前本機資料』。\n（還原後記得檢查內容，確認沒問題再按上傳雲端）\n確定要還原嗎？")) return;
  try{
    const snap = await firebaseDb.ref("battleSystem/history/" + key).once("value");
    if(!snap.exists()) return alert("找不到這一版備份。");
    const data = snap.val();
    if(!data || !data.state) return alert("這一版備份格式錯誤。");

    if(!(await createLocalSafetyBackup("before-cloud-history-restore"))) return alert("無法先備份目前資料，已停止還原，目前資料沒有變動。");
    const before = state;
    const restored = migrateState(data.state);
    restored.backupMeta = JSON.parse(JSON.stringify(before.backupMeta || {}));
    replaceWholeState(restored, "restore");
    ensureBackupMeta();
    /* 還原的是舊版本，標記成有未上傳的修改，提醒使用者確認後自己按上傳 */
    state.backupMeta.lastLocalChangeMs = Date.now();
    saveState();
    syncStatus.dirty = true;
    render();
    renderSyncStatus();
    alert("已還原這一版備份到本機。\n請先確認資料正確，再按「⬆️ 上傳雲端」寫回雲端。");
  }catch(err){
    alert("還原失敗：" + (err?.message || String(err)));
  }
}

/* SYNC MODULE: Firebase Download */
async function firebaseDownloadAll() {
  try {
    if (typeof firebase === "undefined" || typeof firebaseDb === "undefined") {
      return alert("Firebase 尚未載入，請重新整理頁面。");
    }

    /* 2026-09-29：讀取雲端會直接整包蓋掉本機 state，完全沒有檢查本機
       是否還有「尚未上傳」的修改。實際發生過：使用者在學校/家裡打完
       課堂流程文字、按了儲存，但上傳前系統偵測到雲端較新、彈出衝突
       視窗，使用者選了「⬇️ 讀取雲端」想先同步——結果就是把剛打好、
       還沒上傳的本機修改直接蓋掉，之後再按上傳，存回雲端的自然還是
       蓋掉之前、沒有新文字的舊版本。
       這裡補上：(1) 本機有 dirty 修改時，讀取雲端前先跟使用者確認；
       (2) 不管有沒有 dirty，讀取前一律先做一份本機安全備份，
       就算使用者還是選擇讀取雲端，也留一份可以救回來。 */
    if (syncStatus.dirty) {
      const ok = confirm("這台裝置還有尚未上傳雲端的修改。\n讀取雲端會直接蓋掉這些本機修改（會先自動做一份本機安全備份）。\n\n確定要放棄本機修改、改用雲端版本嗎？\n不確定的話請按「取消」，先按「⬆️ 上傳雲端」把本機修改存上去。");
      if (!ok) return;
    }
    let safetyId = null;
    try{ safetyId = createLocalSafetyBackup("before-download-overwrite"); }catch(e){}

    syncStatus.syncing = true;
    syncStatus.lastError = "";
    renderSyncStatus();

    const snap = await firebaseDb.ref("battleSystem/main").once("value");
    if (!snap.exists()) {
      syncStatus.syncing = false;
      renderSyncStatus();
      return alert("Firebase 沒有資料");
    }

    const data = snap.val();
    if (!data || !data.state) {
      syncStatus.syncing = false;
      renderSyncStatus();
      return alert("Firebase 資料格式錯誤");
    }

    replaceWholeState(migrateState(data.state));
    ensureBackupMeta();
    state.backupMeta.lastFirebaseDownloadAt = localIsoLikeString();
    state.backupMeta.lastFirebaseDownloadMs = Date.now();
    state.backupMeta.lastLocalChangeMs = Number(data.updatedAt || Date.now());
    state.backupMeta.cloudBaseMs = Number(data.updatedAt || 0);
    try{ saveSyncBase(data.state, data.updatedAt); }catch(e){}
    hideCloudWarning();
    clearPendingSyncInfo(state.backupMeta);
    hideUploadReminder();

    syncStatus.syncing = false;
    syncStatus.dirty = false;
    syncStatus.lastError = "";
    syncStatus.lastFirebaseSyncAt = state.backupMeta.lastFirebaseDownloadAt;
    syncStatus.cloudIsNewer = false;
    syncStatus.cloudUpdatedAt = Number(data.updatedAt || 0);

    saveState();

    window.__renderClassroomPendingRerender = false;
    render();

    renderSyncStatus();
    const sid = await Promise.resolve(safetyId).catch(()=>null);
    if(typeof sid === "string") showToast("雲端讀取成功", {ms:8000, actionLabel:"復原", onAction:()=>restoreSafetyBackup(sid)});
    else showToast("雲端讀取成功");
  } catch (err) {
    console.error("Firebase download failed:", err);
    syncStatus.syncing = false;
    syncStatus.lastError = err && err.message ? err.message : String(err);
    renderSyncStatus();
    alert("Firebase 下載失敗：" + syncStatus.lastError);
  }
}


let state = loadState();

/* 整個系統只有這一份 state。以前 window.state、__RAW_STATE__ 是另外的參照，
   讀取雲端後會指到舊物件，改了也不會存、不會上傳。 */
["state","__RAW_STATE__"].forEach(name=>Object.defineProperty(window,name,{
  configurable:true,
  get(){ return state; },
  set(next){ if(next && typeof next === "object") state = next; }
}));
BTMainStore.snapshot = ()=>Array.isArray(state?.students) ? serializeStateForSave() : null;
["pagehide","visibilitychange"].forEach(type=>(type === "pagehide" ? window : document).addEventListener(type,()=>{
  if(type === "visibilitychange" && document.visibilityState !== "hidden") return;
  try{ window.LessonSync?.flush(); }catch(e){}
  BTMainStore.flush();
}));

/* =========================================================
   MODULAR CLEAN CORE
   ---------------------------------------------------------
   維持單檔 index.html，避免 GitHub Pages 路徑與快取問題。
   但內部以模組化概念整理：
   Core / Sync / Lesson / Growth / Report / UI
   ========================================================= */
const BattleModules = {
  version:"v6.1 Modular Clean Core",
  core:{},
  sync:{},
  lesson:{},
  growth:{},
  report:{},
  ui:{}
};

function ensureArray(value){ return Array.isArray(value) ? value : []; }
function ensureObject(value){ return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }


function requireHelpers(names){
  const missing = names.filter(name => typeof window[name] !== "function");
  if(missing.length) console.warn("Missing helpers:", missing.join(", "));
  return missing;
}

function systemHealthCheck(){
  return {
    version:BattleModules.version,
    requiredMissing:requireHelpers([
      "saveState",
      "render",
      "firebaseUploadAll",
      "firebaseDownloadAll",
      "renderBackupSettings",
      "renderClassroomNotes",
      "saveLinkedCourseNote",
      "daysAgoText",
      "getCloudConfig"
    ]),
    hasFirebase:typeof firebase !== "undefined",
    hasFirebaseDb:typeof firebaseDb !== "undefined",
    hasState:typeof state === "object"
  };
}

BattleModules.core.healthCheck = systemHealthCheck;


/* =========================================================
   UI MODULE: ADAPTIVE DEVICE MODE
   ========================================================= */
function detectTouchMode(){
  const isTouch = (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth <= 900
  );

  document.body.classList.toggle("touch-mode", isTouch);
  document.body.classList.toggle("desktop-mode", !isTouch);

  renderDeviceBadge(isTouch);
  renderTouchToolbar(isTouch);

  return isTouch;
}

function renderDeviceBadge(isTouch){
  let badge = document.getElementById("deviceModeBadge");

  if(!badge){
    badge = document.createElement("div");
    badge.id = "deviceModeBadge";
    badge.className = "device-badge";
    document.body.appendChild(badge);
  }

  badge.textContent = isTouch ? "📱 平板 / 觸控模式" : "🖥️ 桌面模式";
}

function renderTouchToolbar(isTouch){
  let bar = document.getElementById("touchToolbar");

  if(!bar){
    bar = document.createElement("div");
    bar.id = "touchToolbar";
    bar.className = "touch-toolbar";
    document.body.appendChild(bar);
  }

  if(!isTouch){
    bar.innerHTML = "";
    return;
  }

  bar.innerHTML = `
    <button onclick="enterStartClassMode()">🎺 上課</button>
    <button onclick="guardedFirebaseUpload()">☁️ 同步</button>
    <button onclick="firebaseDownloadAll()">⬇️ 讀取</button>
    <button onclick="toggleThemeMode()">🌙 深色</button>
  `;
}

window.addEventListener("resize", function(){
  detectTouchMode();
});

function applyThemeMode(){
  const mode = localStorage.getItem("battle_theme_mode") || "light";
  document.body.classList.toggle("dark-mode", mode === "dark");
  renderThemeToggle();
  try{ if(document.getElementById("syncStatusBar")) renderSyncStatus(); }catch(e){}
}
/* 2026-12：左側選單收合（電腦／iPad 橫放）；記在這台裝置 */
function sidebarCollapsed(){ try{ return localStorage.getItem("bt_sidebar_collapsed") === "1"; }catch(e){ return false; } }
function applySidebarCollapsed(){
  const on = sidebarCollapsed();
  document.body.classList.toggle("sidebar-collapsed", on);
  const b = document.getElementById("sidebarCollapseBtn");
  if(b){ b.textContent = on ? "»" : "«"; b.title = on ? "展開選單" : "收合選單"; b.setAttribute("aria-label", b.title); }
}
function toggleSidebarCollapsed(){
  try{ localStorage.setItem("bt_sidebar_collapsed", sidebarCollapsed() ? "0" : "1"); }catch(e){}
  applySidebarCollapsed();
}

/* UI MODULE: Theme Toggle */
function toggleThemeMode(){
  const current = localStorage.getItem("battle_theme_mode") || "light";
  localStorage.setItem("battle_theme_mode", current === "dark" ? "light" : "dark");
  applyThemeMode();
}

function renderThemeToggle(){
  let btn = document.getElementById("themeToggleBtn");
  if(!btn){
    btn = document.createElement("button");
    btn.id = "themeToggleBtn";
    btn.className = "theme-toggle";
    btn.onclick = toggleThemeMode;
    document.body.appendChild(btn);
  }
  const mode = localStorage.getItem("battle_theme_mode") || "light";
  btn.textContent = mode === "dark" ? "☀️ 淺色" : "🌙 深色";
}


let syncStatus = {
  dirty:false,
  syncing:false,
  checking:false,
  cloudIsNewer:false,
  lastError:"",
  cloudUpdatedAt:0,
  cloudUpdatedAtText:"",
  localUpdatedAt:state.backupMeta?.lastLocalChangeMs || state.backupMeta?.lastFirebaseUploadMs || 0,
  lastFirebaseSyncAt:state.backupMeta?.lastFirebaseUploadAt || ""
};
/* 重新整理後還記得有沒有上傳過 */
syncStatus.dirty = localHasUnsyncedChanges();
if(syncStatus.dirty){
  ensureBackupMeta();
  if(!state.backupMeta.dirtySinceMs) state.backupMeta.dirtySinceMs = Number(state.backupMeta.lastLocalChangeMs) || Date.now();
  setTimeout(()=>{
    if(!syncStatus.dirty) return;
    const last = state.backupMeta?.lastLocalChangeAt;
    const stale = typeof staleUploadMessage === "function" ? staleUploadMessage() : "";
    if(stale){ try{ __storageGuard.lastStaleRemind = Date.now(); }catch(e){} showUploadReminder(stale); return; }
    showUploadReminder(`這台裝置還有修改沒上傳雲端${last ? `（最後修改：${safeFormatDateTime(last)}）` : ""}。確認資料沒問題後，記得上傳。`);
  }, 2500);
}
setInterval(()=>{ if(syncStatus.dirty && !syncStatus.syncing && !syncStatus.checking) renderSyncStatus(); }, 60000);


/* =========================================================
   CORE MODULE: STATE NORMALIZATION
   ========================================================= */
function normalizeStateShape(){
  state.schools = ensureArray(state.schools);
  state.classes = ensureArray(state.classes);
  state.students = ensureArray(state.students);
  state.enrollments = ensureArray(state.enrollments);
  state.courseNotes = ensureArray(state.courseNotes);
  state.growthLogs = ensureArray(state.growthLogs);
  state.pointLogs = ensureArray(state.pointLogs);
  state.redeemLogs = ensureArray(state.redeemLogs);
  state.backupMeta = ensureObject(state.backupMeta);
  state.weeklyMainline = ensureObject(state.weeklyMainline);
  state.modeTemplates = ensureArray(state.modeTemplates);
  state.curriculumTemplates = ensureArray(state.curriculumTemplates);
  state.cloud = ensureObject(state.cloud);
  return state;
}

BattleModules.core.normalizeState = normalizeStateShape;

/* 整份換掉資料。mode："keep" 課程紀錄保留較新的（讀取雲端、復原）；
   "restore" 使用者主動還原備份，課程紀錄也用備份的內容 */
function replaceWholeState(next, mode="keep"){
  const before = state;
  state = next;
  if(mode === "restore"){
    /* 同步版本沿用目前的，雲端較新時上傳才會被擋下來 */
    ensureBackupMeta();
    if(before?.backupMeta?.cloudBaseMs) state.backupMeta.cloudBaseMs = before.backupMeta.cloudBaseMs;
    else delete state.backupMeta.cloudBaseMs;
  }
  try{ window.LessonSync?.afterReplace(before, mode); }catch(e){ console.warn(e); }
  /* 讀取雲端：換完的內容當成新基準；主動還原備份則照常算本機修改（需要上傳） */
  if(mode !== "restore") try{ rebaseStateBody(); }catch(e){}
}

function ensureBackupMeta(){
  if(!state.backupMeta) state.backupMeta = {};
}

/* =========================================================
   2026-11-24 上傳提醒
   - 重新整理後仍記得「尚未上傳」（以前一重整就顯示已同步）
   - 記錄從什麼時候開始沒上傳、包含哪些重要修改，顯示在同步列
   - 重要的動作（例如考試發點數）做完會跳出「現在上傳」提醒
   ========================================================= */
const SYNC_IMPORTANT_RULES = [
  [/^考試成績發點數/, "考試發點數"],
  [/^考試成績$/, "考試成績"],
  [/獎品兌換/, "獎品兌換"],
  [/XP|點數/, "點數"],
  [/^出席/, "出席"],
  [/課堂照片/, "課堂照片"],
  [/照片/, "學生照片"]
];
function localHasUnsyncedChanges(){
  const m = state.backupMeta || {};
  return Number(m.lastLocalChangeMs || 0) > Math.max(Number(m.lastFirebaseUploadMs || 0), Number(m.lastFirebaseDownloadMs || 0));
}
function clearPendingSyncInfo(meta){
  if(!meta) return;
  delete meta.dirtySinceMs;
  delete meta.pendingImportant;
  delete meta.pendingCount;
  delete meta.pendingCountAtMs;
}
/* 尚未上傳的變更筆數：一個動作常會連續觸發好幾次 markDirty（例如扣點＋記錄），1.5 秒內的算同一筆 */
function syncPendingCount(){
  return syncStatus.dirty ? Math.max(1, Number(state.backupMeta?.pendingCount) || 0) : 0;
}
function syncShortTime(ms){
  const d = new Date(Number(ms) || 0);
  if(!ms || isNaN(d)) return "";
  const hm = `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
  const n = new Date();
  if(d.toDateString() === n.toDateString()) return `今天 ${hm}`;
  const y = new Date(n); y.setDate(n.getDate() - 1);
  if(d.toDateString() === y.toDateString()) return `昨天 ${hm}`;
  return `${d.getMonth()+1}/${d.getDate()} ${hm}`;
}
function syncPendingImportant(){
  return syncStatus.dirty ? ensureArray(state.backupMeta?.pendingImportant).filter(x=>typeof x === "string") : [];
}
function syncDirtyMinutes(){
  const since = Number(state.backupMeta?.dirtySinceMs || 0);
  return syncStatus.dirty && since ? Math.max(0, Math.floor((Date.now() - since) / 60000)) : 0;
}
function syncDurationText(mins){
  if(mins < 60) return `${mins} 分鐘`;
  if(mins < 60 * 24) return `${Math.floor(mins / 60)} 小時`;
  return `${Math.floor(mins / 60 / 24)} 天`;
}
function showUploadReminder(message){
  try{ yieldBackupFileReminder(); }catch(e){}
  let box = document.getElementById("uploadReminderBox");
  if(!box){
    box = document.createElement("div");
    box.id = "uploadReminderBox";
    box.className = "upload-reminder";
    document.body.appendChild(box);
  }
  box.innerHTML = `<div>☁️ ${escapeHtml(message)}</div>
    <div class="upload-reminder-actions">
      <button class="btn gold" onclick="hideUploadReminder();guardedFirebaseUpload()">⬆️ 現在上傳</button>
      <button class="btn" onclick="hideUploadReminder()">稍後</button>
    </div>`;
}
function hideUploadReminder(){ document.getElementById("uploadReminderBox")?.remove(); }

function markDirty(reason="資料異動"){
  ensureBackupMeta();
  const meta = state.backupMeta;
  if(!syncStatus.dirty || !meta.dirtySinceMs){
    if(!syncStatus.dirty) meta.pendingImportant = [];
    meta.dirtySinceMs = Date.now();
  }
  if(!syncStatus.dirty) meta.pendingCount = 0;
  if(Date.now() - Number(meta.pendingCountAtMs || 0) > 1500) meta.pendingCount = (Number(meta.pendingCount) || 0) + 1;
  meta.pendingCountAtMs = Date.now();
  const important = SYNC_IMPORTANT_RULES.find(([re])=>re.test(String(reason || "")))?.[1];
  if(important){
    meta.pendingImportant = ensureArray(meta.pendingImportant);
    if(!meta.pendingImportant.includes(important)) meta.pendingImportant.push(important);
  }
  syncStatus.dirty = true;
  syncStatus.lastError = "";
  state.backupMeta.lastLocalChangeAt = localIsoLikeString();
  state.backupMeta.lastLocalChangeMs = Date.now();
  state.backupMeta.lastDirtyReason = reason;
  syncStatus.localUpdatedAt = state.backupMeta.lastLocalChangeMs;
  persistMain();
  renderSyncStatus();
}

function markClean(){
  ensureBackupMeta();
  syncStatus.dirty = false;
  clearPendingSyncInfo(state.backupMeta);
  hideUploadReminder();
  syncStatus.lastFirebaseSyncAt = localIsoLikeString();
  state.backupMeta.lastFirebaseUploadAt = syncStatus.lastFirebaseSyncAt;
  state.backupMeta.lastFirebaseUploadMs = Date.now();
  syncStatus.localUpdatedAt = state.backupMeta.lastFirebaseUploadMs;
  syncStatus.cloudIsNewer = false;
  persistMain();
  renderSyncStatus();
}


/* =========================================================
   SYNC MODULE: SMART SYNC GUARD
   - 開啟網頁時檢查雲端版本
   - 避免舊裝置直接上傳覆蓋較新的 Firebase
   ========================================================= */

/* =========================================================
   2026-11-22 BACKUP STORE: 整份資料的備份改存 IndexedDB
   ---------------------------------------------------------
   一份 state 約 1.5MB，localStorage 存成 UTF-16 約要 3MB，
   而 iPad Safari 的 localStorage 只有約 5MB。以前安全備份（最多 5 份）
   和 ST150 快照（最多 3 份）都塞在 localStorage，第二份就爆，
   一直跳「裝置儲存空間已滿」。
   現在 localStorage 只留幾個小設定（主資料見 BTMainStore）；
   bt_local_safety_backups 與 ST150_SNAPSHOT_* 全部改放 IndexedDB
   （容量通常數百 MB 以上）。舊裝置上已存在的會在開啟時自動搬過去。
   ========================================================= */
const BT_SAFETY_BACKUP_KEY = "bt_local_safety_backups";
const BT_SNAPSHOT_PREFIX = "ST150_SNAPSHOT_";

const BTBackupStore = {
  dbName:"bt_backup_store",
  storeName:"kv",
  safetyKeep:10,
  _dbPromise:null,
  openTimeoutMs:8000,
  _safetyQueue:Promise.resolve(),
  _snapshotKeys:[],
  _migration:null,
  _migrateFailed:false,

  open(){
    if(this._dbPromise) return this._dbPromise;
    this._dbPromise = new Promise((resolve,reject)=>{
      if(typeof indexedDB === "undefined") return reject(new Error("IndexedDB 不可用"));
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(this.storeName);
      /* iPad Safari 偶爾會卡住不回應；逾時當失敗處理，才不會一直等下去 */
      const timer = setTimeout(()=>reject(new Error("IndexedDB 開啟逾時")), this.openTimeoutMs);
      req.onsuccess = () => { clearTimeout(timer); resolve(req.result); };
      req.onerror = () => { clearTimeout(timer); reject(req.error); };
    });
    this._dbPromise.catch(()=>{ this._dbPromise = null; });
    return this._dbPromise;
  },

  async _tx(mode, fn){
    const db = await this.open();
    return new Promise((resolve,reject)=>{
      const tx = db.transaction(this.storeName, mode);
      const req = fn(tx.objectStore(this.storeName));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  },

  get(key){ return this._tx("readonly", s=>s.get(key)); },
  set(key,value){ return this._tx("readwrite", s=>s.put(value,key)); },
  remove(key){ return this._tx("readwrite", s=>s.delete(key)); },
  keys(){ return this._tx("readonly", s=>s.getAllKeys()); },

  /* 快照清單同步版（給畫面顯示備份數用），開啟時與每次寫入/刪除時更新 */
  snapshotKeys(){ return this._snapshotKeys.slice(); },
  noteSnapshotKey(key){
    if(!this._snapshotKeys.includes(key)) this._snapshotKeys.push(key);
    this._snapshotKeys.sort();
  },
  forgetSnapshotKey(key){ this._snapshotKeys = this._snapshotKeys.filter(k=>k!==key); },
  async refreshSnapshotKeys(){
    try{
      const keys = await this.keys();
      this._snapshotKeys = keys.map(String).filter(k=>k.startsWith(BT_SNAPSHOT_PREFIX)).sort();
    }catch(e){}
    return this.snapshotKeys();
  },

  /* 先找 IndexedDB，找不到再看 localStorage（還沒搬走的舊快照） */
  async readSnapshot(key){
    try{
      const v = await this.get(key);
      if(v != null) return v;
    }catch(e){}
    try{ return localStorage.getItem(key); }catch(e){ return null; }
  },

  async listSafetyBackups(){
    return (await this.get(BT_SAFETY_BACKUP_KEY)) || [];
  },

  /* 讀改寫放在同一個 transaction，並排隊執行，避免兩次備份或兩個分頁互相蓋掉 */
  mergeSafetyBackups(list){
    const run = () => this._tx("readwrite", store => {
      const req = store.get(BT_SAFETY_BACKUP_KEY);
      req.onsuccess = () => {
        const seen = new Set();
        const merged = [...(list || []), ...(req.result || [])]
          .filter(b => b && !seen.has(b.id) && seen.add(b.id))
          .sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")))
          .slice(0, this.safetyKeep);
        store.put(merged, BT_SAFETY_BACKUP_KEY);
      };
      return req;
    });
    this._safetyQueue = this._safetyQueue.then(run, run);
    return this._safetyQueue;
  },

  _legacyLocalKeys(){
    try{
      return Object.keys(localStorage).filter(k=>k===BT_SAFETY_BACKUP_KEY || k.startsWith(BT_SNAPSHOT_PREFIX));
    }catch(e){
      return [];
    }
  },

  /* 把舊版留在 localStorage 的備份搬進 IndexedDB。
     一定是 IndexedDB 確定寫入成功後才刪 localStorage；寫入失敗或中途關頁面，
     原本那份都還在，下次開啟會再搬一次。同時間只會有一個搬移在跑。 */
  migrateFromLocalStorage(){
    if(this._migration) return this._migration;
    this._migration = this._migrateOnce()
      .catch(err=>{ this._migrateFailed = true; console.warn("備份搬移失敗", err); })
      .then(()=>{ this._migration = null; });
    return this._migration;
  },

  async _migrateOnce(){
    let failed = false;
    for(const k of this._legacyLocalKeys()){
      try{
        const raw = localStorage.getItem(k);
        if(raw == null) continue;
        if(k === BT_SAFETY_BACKUP_KEY){
          let list = null;
          try{ list = JSON.parse(raw); }catch(e){}
          if(Array.isArray(list)) await this.mergeSafetyBackups(list);
          else await this.set(k + "_unparsed", raw); /* 內容壞掉也原樣留著 */
        }else{
          await this.set(k, raw);
          this.noteSnapshotKey(k);
        }
        /* 搬移期間內容若又變了就先不刪，留給下次搬 */
        if(localStorage.getItem(k) === raw) localStorage.removeItem(k);
      }catch(err){
        failed = true;
        console.warn("備份搬到 IndexedDB 失敗，先留在 localStorage", k, err);
      }
    }
    this._migrateFailed = failed;
    await this.refreshSnapshotKeys();
  },

  /* 還有舊備份就啟動搬移（非同步） */
  freeLegacyLocalCopies(){
    if(!this._legacyLocalKeys().length) return Promise.resolve();
    return this.migrateFromLocalStorage();
  },

  /* 搬移中：清理程式先不要直接刪 localStorage 快照。搬移失敗過就照舊清理。 */
  isMigrating(){ return !!this._migration && !this._migrateFailed; },

  /* 存檔遇到空間滿：等舊備份搬完騰出空間再存一次，還是失敗才呼叫 onFail */
  retryAfterFree(retry, onFail){
    if(!this._migration && !this._legacyLocalKeys().length) return onFail();
    this.freeLegacyLocalCopies().then(retry).catch(onFail);
  }
};

window.BTBackupStore = BTBackupStore;
BTBackupStore.migrateFromLocalStorage();

/* =========================================================
   SYNC MODULE: CONFLICT FIX V7.1.1
   - 「仍使用本機」= 強制上傳本機
   - 上傳前建立本機備份點
   - 避免雲端較新判斷卡住上傳
   ========================================================= */
function createLocalSafetyBackup(reason="manual-force-upload"){
  let entry;
  try{
    entry = {
      id:makeId(),
      reason,
      createdAt:localIsoLikeString(),
      state:JSON.parse(JSON.stringify(state))
    };
  }catch(err){
    console.warn("createLocalSafetyBackup failed", err);
    return Promise.resolve(false);
  }
  /* state 已在上面同步複製好，之後被覆蓋也不影響這份備份 */
  return BTBackupStore.mergeSafetyBackups([entry]).then(()=>entry.id).catch(err=>{
    console.warn("createLocalSafetyBackup: IndexedDB 失敗，改存 localStorage", err);
    try{
      const backups = JSON.parse(localStorage.getItem(BT_SAFETY_BACKUP_KEY) || "[]");
      backups.unshift(entry);
      localStorage.setItem(BT_SAFETY_BACKUP_KEY, JSON.stringify(backups.slice(0,BTBackupStore.safetyKeep)));
      return entry.id;
    }
    catch(e){ console.warn("createLocalSafetyBackup failed", e); return false; }
  });
}


/* 2026-11-28：大動作前的自動備份，可在「設定中心 → 備份」或動作完成的提示上一鍵還原 */
const SAFETY_REASON_TEXT = {
  "before-download-overwrite":"讀取雲端前",
  "force-use-local-before-upload":"強制上傳本機前",
  "before-snapshot-restore":"還原本機快照前",
  "before-cloud-history-restore":"還原雲端歷史版本前",
  "before-import":"匯入備份檔前",
  "before-redeem-backfill":"全部補扣前",
  "before-safety-restore":"還原自動備份前"
};
async function listSafetyBackupsAll(){
  let list = [];
  try{ list = await BTBackupStore.listSafetyBackups(); }catch(e){}
  if(typeof list === "string"){ try{ list = JSON.parse(list); }catch(e){ list = []; } }
  let ls = [];
  try{ ls = JSON.parse(localStorage.getItem(BT_SAFETY_BACKUP_KEY) || "[]"); }catch(e){}
  const seen = new Set();
  return [...(Array.isArray(list) ? list : []), ...(Array.isArray(ls) ? ls : [])]
    .filter(b=>b && b.id && b.state && !seen.has(b.id) && seen.add(b.id))
    .sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
}
function safetySummaryText(st){
  const c = cloudStateSummary(st);
  return `學生 ${c.students}｜點名 ${c.attendance}｜點數紀錄 ${c.pointLogs}｜成長 ${c.growthLogs}`;
}
async function renderSafetyBackupList(){
  const box = document.getElementById("safetyBackupList");
  if(!box) return;
  const list = await listSafetyBackupsAll();
  if(!document.body.contains(box)) return;
  box.innerHTML = list.length ? `
    <div class="safety-list">
      ${list.map(b=>`
        <div class="safety-row" data-safety-id="${escapeHtml(b.id)}">
          <div class="safety-main">
            <b>${escapeHtml(safeFormatDateTime(b.createdAt))}</b>
            <span class="safety-reason">${escapeHtml(SAFETY_REASON_TEXT[b.reason] || b.reason || "自動備份")}</span>
            <div class="safety-sum">${escapeHtml(safetySummaryText(b.state))}</div>
          </div>
          <button class="btn" onclick="restoreSafetyBackup('${escapeHtml(b.id)}')">↩️ 還原這一份</button>
        </div>`).join("")}
    </div>` : `<div class="note">目前還沒有自動備份。讀取雲端、匯入、補扣之類的動作執行前會自動存一份。</div>`;
}
async function restoreSafetyBackup(id, opt={}){
  const list = await listSafetyBackupsAll();
  const b = list.find(x=>x.id === id);
  if(!b){ alert("找不到這份備份。"); return false; }
  const label = `${safeFormatDateTime(b.createdAt)}（${SAFETY_REASON_TEXT[b.reason] || b.reason || "自動備份"}）`;
  if(!opt.skipConfirm && !confirm(`要還原 ${label} 的備份嗎？\n\n目前資料：${safetySummaryText(state)}\n備份內容：${safetySummaryText(b.state)}\n\n還原會換掉這台裝置目前的資料（會先把目前資料也備份一份）。`)) return false;
  if(!(await createLocalSafetyBackup("before-safety-restore"))){ alert("無法先備份目前資料，已停止還原，目前資料沒有變動。"); return false; }
  const restored = migrateState(JSON.parse(JSON.stringify(b.state)));
  /* 回到當時的同步狀態：雲端如果之後有更新，上傳會被擋下來，不會蓋掉別台的資料 */
  replaceWholeState(restored, "restore");
  ensureBackupMeta();
  saveState();
  try{ markDirty("還原備份"); }catch(e){}
  syncStatus.cloudIsNewer = false;
  try{ hideCloudWarning(); }catch(e){}
  render();
  renderSyncStatus();
  try{ quietCloudCheck(true); }catch(e){}
  showToast(`已還原 ${label} 的資料。確認沒問題再按「⬆️ 上傳雲端」。`, {ms:6000});
  renderSafetyBackupList();
  return true;
}

async function forceUseLocalAndUpload(){
  hideCloudWarning?.();
  await heartbeatSessionLock(true);
  createLocalSafetyBackup("force-use-local-before-upload");
  if(typeof syncStatus === "object"){
    syncStatus.cloudIsNewer = false;
    syncStatus.dirty = true;
    syncStatus.lastError = "";
  }
  return firebaseUploadAll(false,true);
}

function showSyncConflictDialog(noMerge=false){
  try{ yieldBackupFileReminder(); }catch(e){}
  let box = document.getElementById("cloudWarningBox");
  if(!box){
    box = document.createElement("div");
    box.id = "cloudWarningBox";
    box.className = "cloud-warning";
    document.body.appendChild(box);
  }

  box.innerHTML = `
    <div>⚠️ 系統偵測到雲端資料時間較新</div>
    <div style="font-weight:700;opacity:.82;margin-top:6px">
      雲端：${escapeHtml(safeFormatDateTime(syncStatus.cloudUpdatedAtText || syncStatus.cloudUpdatedAt))}<br>
      本機：${escapeHtml(safeFormatDateTime(state.backupMeta?.lastLocalChangeAt || state.backupMeta?.lastFirebaseUploadAt || ""))}
    </div>
    <div class="note" style="margin-top:8px">
      ${syncStatus.dirty && !noMerge ? "兩台都有修改時，建議按「🔀 合併兩邊」，兩邊的修改都會留下。" : "如果你確定 iPad / 目前裝置才是最新資料，請按「強制上傳本機」。"}系統會先保留本機安全備份。
    </div>
    <div class="sync-conflict-actions">
      ${syncStatus.dirty && !noMerge ? `<button class="btn primary sync-merge-btn" onclick="syncMergeNow()">🔀 合併兩邊</button>` : ""}
      <button class="btn gold" onclick="firebaseDownloadAll()">⬇️ 讀取雲端</button>
      <button class="btn primary" onclick="forceUseLocalAndUpload()">⬆️ 強制上傳本機</button>
      <button class="btn red" onclick="hideCloudWarning()">取消</button>
    </div>
  `;
}


/* =========================================================
   SYNC MODULE: DEVICE SESSION LOCK V7.2.1
   - 防止舊裝置背景自動上傳覆蓋新資料
   - 屬於「提醒與阻擋」層，不破壞原本 Firebase 同步
   ========================================================= */
const DEVICE_LOCK_TIMEOUT_MS = 2 * 60 * 1000;

function getDeviceId(){
  let id = localStorage.getItem("bt_device_id");
  if(!id){
    id = "dev_" + makeId();
    localStorage.setItem("bt_device_id", id);
  }
  return id;
}

/* 2026-11-27：Windows 以前叫「目前裝置」、新版 iPad Safari 自稱 Mac 會被叫成「Mac / 電腦」，
   同步提醒看不出是哪一台。改成自動判斷更準，並可在設定中心自己改名（存在這台裝置，不上傳）。 */
const DEVICE_NAME_OLD_AUTO = ["目前裝置", "Mac / 電腦"];
function autoDeviceName(){
  const ua = navigator.userAgent || "";
  const touchMac = /Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1;
  if(/iPad/i.test(ua) || touchMac) return "iPad";
  if(/iPhone/i.test(ua)) return "iPhone";
  if(/Android/i.test(ua)) return /Mobile/i.test(ua) ? "手機" : "平板";
  if(/Windows/i.test(ua)) return "學校桌機";
  if(/Mac/i.test(ua)) return "Mac";
  return "電腦";
}
function getDeviceName(){
  let name = "";
  try{ name = localStorage.getItem("bt_device_name") || ""; }catch(e){}
  const custom = (()=>{ try{ return localStorage.getItem("bt_device_name_custom") === "1"; }catch(e){ return false; } })();
  if(!name || (!custom && DEVICE_NAME_OLD_AUTO.includes(name))){
    name = autoDeviceName();
    try{ localStorage.setItem("bt_device_name", name); }catch(e){}
  }
  return name;
}
function setDeviceName(v){
  const name = String(v || "").trim().slice(0, 20);
  try{
    if(name){ localStorage.setItem("bt_device_name", name); localStorage.setItem("bt_device_name_custom", "1"); }
    else{ localStorage.removeItem("bt_device_name"); localStorage.removeItem("bt_device_name_custom"); }
  }catch(e){}
  showToast?.(`這台裝置名稱：${getDeviceName()}`);
  return getDeviceName();
}


function isLockActive(lock){
  return lock && lock.updatedAt && (Date.now() - Number(lock.updatedAt)) < DEVICE_LOCK_TIMEOUT_MS;
}

async function getSessionLock(){
  try{
    if(typeof firebaseDb === "undefined") return null;
    const snap = await firebaseDb.ref("battleSystem/sessionLock").once("value");
    return snap.exists() ? snap.val() : null;
  }catch(err){
    console.warn("getSessionLock failed", err);
    return null;
  }
}

async function heartbeatSessionLock(force=false){
  try{
    if(typeof firebaseDb === "undefined") return false;

    const current = await getSessionLock();
    const myId = getDeviceId();

    if(!force && isLockActive(current) && current.deviceId && current.deviceId !== myId){
      showDeviceLockWarning(current);
      return false;
    }

    await firebaseDb.ref("battleSystem/sessionLock").set({
      deviceId: myId,
      deviceName: getDeviceName(),
      updatedAt: Date.now(),
      updatedAtText: localIsoLikeString()
    });

    hideDeviceLockWarning();
    return true;
  }catch(err){
    console.warn("heartbeatSessionLock failed", err);
    return false;
  }
}

async function checkDeviceLockBeforeUpload(silent=false){
  const lock = await getSessionLock();
  const myId = getDeviceId();

  if(isLockActive(lock) && lock.deviceId && lock.deviceId !== myId){
    if(!silent) showDeviceLockWarning(lock);
    return false;
  }

  await heartbeatSessionLock(true);
  return true;
}

function showDeviceLockWarning(lock){
  let box = document.getElementById("deviceLockWarningBox");
  if(!box){
    box = document.createElement("div");
    box.id = "deviceLockWarningBox";
    box.className = "device-lock-warning";
    document.body.appendChild(box);
  }

  box.innerHTML = `
    <div>🔒 另一台裝置正在編輯中</div>
    <div style="font-weight:700;opacity:.86;margin-top:6px">
      目前編輯裝置：${escapeHtml(lock?.deviceName || "未知裝置")}<br>
      最後活動：${escapeHtml(safeFormatDateTime(lock?.updatedAtText || lock?.updatedAt || ""))}
    </div>
    <div class="note" style="margin-top:8px">
      為了避免舊裝置覆蓋新資料，這台裝置暫時不能按「上傳雲端」。課程紀錄不受影響，會自動同步。若你確定要用目前裝置編輯，可以接管編輯權。
    </div>
    <div class="actions">
      <button class="btn gold" onclick="firebaseDownloadAll()">⬇️ 先讀取雲端</button>
      <button class="btn primary" onclick="takeOverDeviceLock()">接管編輯權</button>
      <button class="btn red" onclick="hideDeviceLockWarning()">只查看</button>
    </div>
  `;
}

function hideDeviceLockWarning(){
  document.getElementById("deviceLockWarningBox")?.remove();
}

async function takeOverDeviceLock(){
  await heartbeatSessionLock(true);
  hideDeviceLockWarning();
  showToast("已接管編輯權，這台裝置可以上傳雲端了");
  renderSyncStatus?.();
}

/* 編輯中每 45 秒刷新鎖，避免同一台裝置被誤判過期 */
setInterval(function(){
  if(typeof syncStatus === "object" && syncStatus.dirty){
    heartbeatSessionLock(false);
  }
}, 45000);

/* 開啟後先檢查一次裝置鎖 */
setTimeout(function(){
  heartbeatSessionLock(false);
}, 1800);

/* 雲端是不是在這台「上次同步」之後又被別台改過。
   以前拿本機最後修改時間來比，只要隨便改一個點數就會比雲端「新」，
   舊裝置因此能把雲端較新的資料整包蓋掉。 */
function cloudChangedSinceSync(cloudMs){
  if(!cloudMs) return false;
  const m = state.backupMeta || {};
  if(m.cloudBaseMs) return cloudMs !== Number(m.cloudBaseMs);
  return cloudMs > Math.max(Number(m.lastFirebaseUploadMs || 0), Number(m.lastFirebaseDownloadMs || 0)) + 3000;
}

async function checkFirebaseFreshness(showAlert=false){
  try{
    if(typeof firebase === "undefined" || typeof firebaseDb === "undefined") return null;

    syncStatus.checking = true;
    renderSyncStatus();

    /* 只讀版本時間，不下載整包 */
    const at = async path => (await firebaseDb.ref("battleSystem/main/" + path).once("value")).val();
    const cloudMs = Number(await at("updatedAt") || await at("state/backupMeta/lastFirebaseUploadMs") || 0);
    const cloudText = cloudMs ? await at("updatedAtText") : "";
    syncStatus.cloudDeviceName = cloudMs ? String(await at("deviceName") || "") : "";
    syncStatus.checking = false;

    syncStatus.cloudUpdatedAt = cloudMs;
    syncStatus.cloudUpdatedAtText = cloudText || "";
    const localMs = Number(state.backupMeta?.lastLocalChangeMs || state.backupMeta?.lastFirebaseUploadMs || 0);

    syncStatus.localUpdatedAt = localMs;
    syncStatus.cloudIsNewer = cloudChangedSinceSync(cloudMs);

    renderSyncStatus();

    if(syncStatus.cloudIsNewer){
      showCloudNewerWarning();
    }else if(showAlert){
      showToast("雲端沒有更新的資料，目前已是最新");
    }

    return {
      cloudUpdatedAt:syncStatus.cloudUpdatedAt,
      localUpdatedAt:localMs,
      cloudIsNewer:syncStatus.cloudIsNewer
    };
  }catch(err){
    syncStatus.checking = false;
    syncStatus.lastError = err?.message || String(err);
    renderSyncStatus();
    if(showAlert) alert("檢查雲端版本失敗：" + syncStatus.lastError);
    return null;
  }
}

function hideCloudWarning(){
  document.getElementById("cloudWarningBox")?.remove();
  document.getElementById("cloudNewerBox")?.remove();
}

function showCloudNewerWarning(){
  showSyncConflictDialog();
}

async function guardedFirebaseUpload(silent=false){
  const lockOk = await checkDeviceLockBeforeUpload(silent);
  if(!lockOk) return false;

  const fresh = await checkFirebaseFreshness(false);
  if(!fresh){
    if(!silent) alert("無法確認雲端版本，先不上傳（避免蓋掉其他裝置的資料）。請確認網路後再試。\n" + (syncStatus.lastError || ""));
    return false;
  }

  if(fresh.cloudIsNewer){
    /* 兩邊都有修改：先試著自動合併 */
    if(syncStatus.dirty){
      hideCloudWarning();
      const r = await mergeWithCloud(silent);
      if(r !== "nobase") return r;
    }
    if(!silent){
      showSyncConflictDialog();
    }
    return false;
  }

  return firebaseUploadAll(silent,true);
}


function renderSyncStatus(){
  let el = document.getElementById("syncStatusBar");
  if(!el){
    el = document.createElement("div");
    el.id = "syncStatusBar";
    document.body.appendChild(el);
  }

  let cls = "clean";
  let text = "🟢 已同步";

  if(syncStatus.syncing){
    cls = "syncing";
    text = "☁️ 同步中…";
  }else if(syncStatus.checking){
    cls = "syncing";
    text = "🔎 檢查雲端…";
  }else if(syncStatus.lastError){
    cls = "error";
    text = "🔴 同步失敗";
  }else if(syncStatus.cloudIsNewer){
    cls = "dirty cloud-newer";
    const who = [syncStatus.cloudDeviceName, syncShortTime(syncStatus.cloudUpdatedAt)].filter(Boolean).join(" ");
    text = "⚠️ 雲端有較新資料" + (who ? `（${escapeHtml(who)}）` : "") + (syncStatus.dirty ? `</span><span class="sync-pending">這台也有 ${syncPendingCount()} 筆未上傳` : "");
  }else if(syncStatus.dirty){
    const mins = syncDirtyMinutes();
    const pend = syncPendingImportant();
    cls = "dirty" + (mins >= 30 || pend.includes("考試發點數") ? " urgent" : "");
    text = `🟡 ${syncPendingCount()} 筆變更尚未上傳` + (mins >= 10 ? `（${syncDurationText(mins)}）` : "");
    if(pend.length) text += `</span><span class="sync-pending">含：${escapeHtml(pend.join("、"))}`;
  }

  const last = syncStatus.lastFirebaseSyncAt || state.backupMeta?.lastFirebaseUploadAt || "尚未同步";
  el.className = "sync-status " + cls;
  el.innerHTML = `
    <span>${text}</span>
    <span style="opacity:.72;font-weight:700">本機上次：${escapeHtml(safeFormatDateTime(last))}</span>
    <span class="sync-actions">
      ${syncStatus.cloudIsNewer && !syncStatus.syncing
        ? `<button onclick="${syncStatus.dirty ? "syncMergeNow()" : "firebaseDownloadAll()"}">${syncStatus.dirty ? "🔀 合併兩邊" : "⬇️ 讀取雲端"}</button>
      <button onclick="guardedFirebaseUpload()">⬆️ 上傳雲端</button>`
        : `<button onclick="guardedFirebaseUpload()">⬆️ 上傳雲端</button>
      <button onclick="firebaseDownloadAll()">⬇️ 讀取雲端</button>`}
      <button onclick="checkFirebaseFreshness(true)">檢查</button>
      <button class="sync-theme" onclick="toggleThemeMode()" title="${themeIsDark() ? "切換成淺色" : "切換成深色"}" aria-label="${themeIsDark() ? "切換成淺色" : "切換成深色"}">${themeIsDark() ? "☀️" : "🌙"}</button>
    </span>
  `;
  /* 頁面標題右邊留出同步列的位置，避免被蓋住 */
  try{ document.documentElement.style.setProperty("--sync-w", el.offsetWidth + "px"); }catch(e){}
  syncMiniUpdate();
}
/* 2026-12-12 往下捲時同步列縮成小膠囊（只留「🟢 已同步」這種狀態字），不會蓋住頁面右上角的按鈕；
   點一下展開，再捲動一段距離又縮回去。手機版（同步列在下方）和開始上課模式不受影響（CSS 只在寬螢幕生效）。 */
let syncMiniOpen = false, syncMiniOpenAt = 0;
function syncMiniUpdate(){
  const el = document.getElementById("syncStatusBar");
  if(!el) return;
  el.classList.toggle("is-mini", window.scrollY > 60 && !syncMiniOpen);
  el.title = el.classList.contains("is-mini") ? "點一下展開（上傳、讀取雲端）" : "";
}
window.addEventListener("scroll", () => {
  if(syncMiniOpen && Math.abs(window.scrollY - syncMiniOpenAt) > 240) syncMiniOpen = false;
  syncMiniUpdate();
}, {passive:true});
document.addEventListener("click", ev => {
  const el = ev.target?.closest?.("#syncStatusBar.is-mini");
  if(!el || ev.target.closest("button") || getComputedStyle(el).getPropertyValue("--sync-mini").trim() !== "1") return;   /* 按到按鈕本身照常執行 */
  ev.preventDefault(); ev.stopPropagation();
  syncMiniOpen = true; syncMiniOpenAt = window.scrollY;
  syncMiniUpdate();
}, true);
function themeIsDark(){ try{ return (localStorage.getItem("battle_theme_mode") || "light") === "dark"; }catch(e){ return false; } }

window.addEventListener("beforeunload", function(e){
  if(syncStatus.dirty){
    e.preventDefault();
    e.returnValue = "你有尚未同步 Firebase 的資料，確定離開？";
  }
});

/* =========================================================
   2026-09-23：關閉「背景自動上傳」。
   ---------------------------------------------------------
   使用者回報：在學校填完課堂流程、任務並按「上傳雲端」（有看到
   「上傳成功」提示，代表雲端當下確實寫入了），回家讀取雲端卻是空的。

   原因就是下面這兩個背景自動上傳：只要某台裝置（例如家裡一直開著、
   本機還是舊資料的分頁）被判定為 dirty，切換分頁或每 10 分鐘一到，
   就會靜悄悄地把它那份舊資料整包蓋上雲端，使用者完全不會察覺。
   V15.40 的即時同步已於 2026-09-21 關閉，但這一層是更早期就存在的，
   當時沒一起關掉，所以問題繼續發生。

   新行為：只有使用者自己按「⬆️ 上傳雲端」才會寫雲端，就像 Word
   之類的文書軟體一樣，不會有任何裝置在背景自動覆蓋別人的資料。
   保留 beforeunload 提醒，離開前提示還沒上傳（現在更重要了）。
   ========================================================= */
const AUTO_UPLOAD_ENABLED = false;

if(AUTO_UPLOAD_ENABLED){
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden" && syncStatus.dirty){
      guardedFirebaseUpload(true);
    }
  });

  setInterval(function(){
    if(syncStatus.dirty && !syncStatus.syncing) guardedFirebaseUpload(true);
  },600000);
}

/* =========================================================
   2026-11-27：自動得知「雲端有較新的資料」
   ---------------------------------------------------------
   使用者回報：在學校桌機按全班出席並上傳，iPad 讀不到，畫面卻一直
   顯示「🟢 已同步」。以前只有手動按「檢查」或按上傳時才會比對雲端
   版本，iPad 根本不知道雲端已經變了。

   現在：即時監聽雲端版本時間（只有一個數字，不下載整包），App 從
   背景回來時也再確認一次。發現別台上傳過，就在狀態列顯示「雲端有
   較新資料（哪台、幾點）」，並跳出不擋畫面的提醒，讓使用者自己決定
   要不要讀取。不會自動讀取或上傳（維持 2026-09-23 的手動原則）。
   ========================================================= */
let __cloudWatch = {listening:false, dismissedMs:0, lastQuietCheck:0};

async function applyCloudVersion(cloudMs){
  cloudMs = Number(cloudMs) || 0;
  /* 這台自己正在上傳／讀取：等完成、版本基準更新後再判斷 */
  if(syncStatus.syncing || syncStatus.checking){ setTimeout(()=>quietCloudCheck(true), 1500); return; }
  const newer = cloudChangedSinceSync(cloudMs);
  if(newer && cloudMs !== syncStatus.cloudUpdatedAt){
    try{
      const at = async path => (await firebaseDb.ref("battleSystem/main/" + path).once("value")).val();
      syncStatus.cloudUpdatedAtText = String(await at("updatedAtText") || "");
      syncStatus.cloudDeviceName = String(await at("deviceName") || "");
    }catch(e){}
  }
  syncStatus.cloudUpdatedAt = cloudMs;
  if(syncStatus.syncing) return;
  const was = syncStatus.cloudIsNewer;
  syncStatus.cloudIsNewer = newer;
  renderSyncStatus();
  if(newer) showCloudNewerNotice();
  else if(was) document.getElementById("cloudNewerBox")?.remove();
}

function showCloudNewerNotice(force=false){
  if(!syncStatus.cloudIsNewer) return;
  if(!force && __cloudWatch.dismissedMs === syncStatus.cloudUpdatedAt) return;
  if(document.getElementById("cloudWarningBox")) return;
  try{ yieldBackupFileReminder(); }catch(e){}
  let box = document.getElementById("cloudNewerBox");
  if(!box){
    box = document.createElement("div");
    box.id = "cloudNewerBox";
    box.className = "upload-reminder cloud-newer-notice";
    document.body.appendChild(box);
  }
  const who = [syncStatus.cloudDeviceName, syncShortTime(syncStatus.cloudUpdatedAt)].filter(Boolean).join(" ");
  const n = syncPendingCount();
  box.innerHTML = syncStatus.dirty
    ? `<div>⚠️ 雲端有較新的資料，但這台也有 ${n} 筆還沒上傳的修改。</div>
       ${who ? `<div class="cloud-newer-sub">${escapeHtml(who)} 上傳</div>` : ""}
       <div class="cloud-newer-sub">可以把兩邊的修改合在一起再上傳，兩邊都不會不見。</div>
       <div class="upload-reminder-actions">
         <button class="btn gold sync-merge-btn" onclick="syncMergeNow()">🔀 合併兩邊</button>
         <button class="btn" onclick="document.getElementById('cloudNewerBox')?.remove();showSyncConflictDialog()">其他處理方式</button>
         <button class="btn" onclick="dismissCloudNewerNotice()">稍後</button>
       </div>`
    : `<div>☁️ 雲端有較新的資料${who ? `（${escapeHtml(who)} 上傳）` : ""}</div>
       <div class="cloud-newer-sub">這台沒有未上傳的修改，可以放心讀取。</div>
       <div class="upload-reminder-actions">
         <button class="btn gold" onclick="firebaseDownloadAll()">⬇️ 讀取雲端</button>
         <button class="btn" onclick="dismissCloudNewerNotice()">稍後</button>
       </div>`;
}
function dismissCloudNewerNotice(){
  __cloudWatch.dismissedMs = syncStatus.cloudUpdatedAt;
  document.getElementById("cloudNewerBox")?.remove();
}

/* 只讀版本時間；App 從背景回來時用（iPad 放到背景後即時連線可能斷過） */
async function quietCloudCheck(force=false){
  if(typeof firebaseDb === "undefined") return;
  if(!force && Date.now() - __cloudWatch.lastQuietCheck < 15000) return;
  __cloudWatch.lastQuietCheck = Date.now();
  try{
    const ms = Number((await firebaseDb.ref("battleSystem/main/updatedAt").once("value")).val() || 0);
    await applyCloudVersion(ms);
  }catch(e){}
}

function startCloudVersionWatch(){
  if(__cloudWatch.listening || typeof firebaseDb === "undefined") return;
  try{
    __cloudWatch.listening = true;
    firebaseDb.ref("battleSystem/main/updatedAt").on("value",
      snap=>applyCloudVersion(snap.val()),
      ()=>{ __cloudWatch.listening = false; });
  }catch(e){ __cloudWatch.listening = false; }
}

if(typeof firebase !== "undefined" && typeof firebaseDb !== "undefined"){
  try{ firebase.auth().onAuthStateChanged(user=>{ if(user) startCloudVersionWatch(); }); }catch(e){}
  setInterval(()=>{ try{ if(!__cloudWatch.listening && firebase.auth().currentUser) startCloudVersionWatch(); }catch(e){} }, 30000);
  const wake = ()=>{ if(document.visibilityState !== "hidden") quietCloudCheck(); };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pageshow", wake);
  window.addEventListener("focus", wake);
}

/* =========================================================
   下課提醒上傳 + 本機資料保護
   - 離開上課模式時，如果還有沒上傳的變更，提醒一次
   - 向瀏覽器申請保留資料；太久沒上傳時加強提醒
   ========================================================= */
const STALE_UPLOAD_DAYS = 3;
function unsyncedDays(){
  if(!syncStatus?.dirty) return 0;
  const since = Number(state.backupMeta?.dirtySinceMs || state.backupMeta?.lastLocalChangeMs || 0);
  return since ? Math.floor((Date.now() - since) / 86400000) : 0;
}
function staleUploadMessage(){
  const days = unsyncedDays();
  if(days < STALE_UPLOAD_DAYS) return "";
  const n = syncPendingCount();
  return `這台裝置有${n ? ` ${n} 筆` : ""}修改已經 ${days} 天沒上傳雲端。iPad 或手機太久沒打開這個網頁時，瀏覽器可能會清掉沒上傳的資料，建議現在上傳。`;
}
function remindUploadAfterClass(){
  if(!syncStatus?.dirty || syncStatus.syncing) return false;
  if(document.body.classList.contains("start-class-mode")) return false;
  /* 雲端有較新資料時直接上傳會被擋，改顯示「雲端有較新資料」的處理方式，兩個提醒不疊在一起 */
  if(syncStatus.cloudIsNewer){ hideUploadReminder(); showCloudNewerNotice(true); return true; }
  const n = syncPendingCount();
  showUploadReminder(`下課了！這堂課有${n ? ` ${n} 筆` : ""}變更還沒上傳雲端，上傳後別台裝置才看得到。`);
  return true;
}
(function watchStartClassExit(){
  let wasIn = document.body?.classList.contains("start-class-mode") || false, timer = null;
  const check = ()=>{
    const now = document.body.classList.contains("start-class-mode");
    if(wasIn && !now){
      clearTimeout(timer);
      /* 「儲存並結束課堂」會先上傳；等它跑完再看還有沒有沒上傳的 */
      timer = setTimeout(function wait(){
        if(syncStatus?.syncing || syncStatus?.checking){ timer = setTimeout(wait, 800); return; }
        remindUploadAfterClass();
      }, 900);
    }
    if(now) clearTimeout(timer);
    wasIn = now;
  };
  try{ new MutationObserver(check).observe(document.body, {attributes:true, attributeFilter:["class"]}); }catch(e){}
})();

const __storageGuard = {persisted:null, asked:false, lastStaleRemind:0};
function isStandaloneApp(){
  try{ return !!(window.matchMedia?.("(display-mode: standalone)")?.matches || navigator.standalone); }catch(e){ return false; }
}
function isAppleMobile(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}
async function ensureStoragePersist(){
  try{
    if(!navigator.storage?.persisted) return null;
    let ok = await navigator.storage.persisted();
    if(!ok && navigator.storage.persist && !__storageGuard.asked){
      __storageGuard.asked = true;
      ok = await navigator.storage.persist();
    }
    __storageGuard.persisted = !!ok;
    return __storageGuard.persisted;
  }catch(e){ return null; }
}
function remindStaleUpload(){
  const msg = staleUploadMessage();
  if(!msg || syncStatus.syncing) return false;
  if(Date.now() - __storageGuard.lastStaleRemind < 6 * 3600000) return false;
  if(syncStatus.cloudIsNewer || document.getElementById("cloudNewerBox")) return false;
  __storageGuard.lastStaleRemind = Date.now();
  showUploadReminder(msg);
  return true;
}
function storageProtectHtml(){
  const p = __storageGuard.persisted;
  const pText = p === true ? "✅ 已開啟（瀏覽器會盡量保留這台的資料）"
    : p === false ? "⚠️ 瀏覽器沒有答應（太久沒打開時，資料可能被清掉）"
    : "這個瀏覽器不支援";
  const app = isStandaloneApp();
  const last = state.backupMeta?.lastFirebaseUploadAt ? safeFormatDateTime(state.backupMeta.lastFirebaseUploadAt) : "尚未上傳";
  const days = unsyncedDays();
  const tip = isAppleMobile() && !app ? `
      <div class="note storage-tip">📱 建議把這個網頁「加入主畫面」，之後從主畫面的圖示打開，iPad 比較不會清掉資料。<br>
      做法：Safari 按「分享」→「加入主畫面」。<br>
      注意：主畫面的 App 和 Safari 分頁的資料是分開的。加入前，先在這裡「上傳雲端」；從主畫面打開後，再按「讀取雲端」。</div>` : "";
  return `
      <div class="note storage-status">
        保留資料：${escapeHtml(pText)}<br>
        開啟方式：${app ? "主畫面 App" : "瀏覽器分頁"}<br>
        上次上傳雲端：${escapeHtml(last)}${syncStatus.dirty ? `（目前有修改還沒上傳${days >= 1 ? `，已經 ${days} 天` : ""}）` : ""}
      </div>${tip}
      <div class="note">最保險的做法：每次上完課都「上傳雲端」。雲端有的資料，就算這台被清掉也救得回來。</div>`;
}
async function refreshStorageProtectBox(){
  await ensureStoragePersist();
  const box = document.getElementById("storageProtectBox");
  if(box) box.innerHTML = storageProtectHtml();
}
setTimeout(()=>{ ensureStoragePersist(); }, 1500);

/* 每月提醒下載一份備份檔（雲端、瀏覽器之外的第三份）；「下週再說」只記在這台 */
const BACKUP_FILE_REMIND_DAYS = 30, BACKUP_FILE_SNOOZE_KEY = "bt_backup_file_snooze_until";
function backupFileDaysAgo(){
  const t = Date.parse(state.backupMeta?.lastExportAt || "");
  return Number.isFinite(t) ? Math.floor((Date.now() - t) / 86400000) : null;
}
function backupFileReminderDue(){
  if(!Array.isArray(state?.students) || !state.students.length) return false;
  const days = backupFileDaysAgo();
  if(days !== null && days < BACKUP_FILE_REMIND_DAYS) return false;
  let until = 0; try{ until = Number(localStorage.getItem(BACKUP_FILE_SNOOZE_KEY)) || 0; }catch(e){}
  return Date.now() >= until;
}
function showBackupFileReminder(){
  if(!backupFileReminderDue()) return false;
  if(document.body.classList.contains("start-class-mode") || document.body.classList.contains("term-cards-open")) return false;
  if(document.querySelector(".upload-reminder:not(#backupFileReminderBox)")) return false;
  const days = backupFileDaysAgo();
  let box = document.getElementById("backupFileReminderBox");
  if(!box){
    box = document.createElement("div");
    box.id = "backupFileReminderBox";
    box.className = "upload-reminder backup-file-reminder";
    document.body.appendChild(box);
  }
  box.innerHTML = `<div>💾 ${days === null ? "還沒有下載過備份檔。" : `上次下載備份檔是 ${days} 天前。`}建議每個月下載一份存到電腦或隨身碟，萬一雲端出問題也救得回來。</div>
    <div class="upload-reminder-actions">
      <button class="btn gold" onclick="exportBackup()">💾 下載備份檔</button>
      <button class="btn" onclick="snoozeBackupFileReminder()">下週再說</button>
    </div>`;
  return true;
}
function hideBackupFileReminder(){ document.getElementById("backupFileReminderBox")?.remove(); }
function snoozeBackupFileReminder(){
  try{ localStorage.setItem(BACKUP_FILE_SNOOZE_KEY, String(Date.now() + 7 * 86400000)); }catch(e){}
  hideBackupFileReminder();
}
/* 等其他提醒（未上傳、雲端較新）先處理，畫面空下來再提醒；被其他提醒擠掉時之後再來 */
let __backupFileTimer = null;
function scheduleBackupFileReminder(delay = 8000){
  clearTimeout(__backupFileTimer);
  let tries = 0;
  const tick = ()=>{ if(showBackupFileReminder() || !backupFileReminderDue() || ++tries > 20) return; __backupFileTimer = setTimeout(tick, 30000); };
  __backupFileTimer = setTimeout(tick, delay);
}
function yieldBackupFileReminder(){
  if(!document.getElementById("backupFileReminderBox")) return;
  hideBackupFileReminder();
  scheduleBackupFileReminder(30000);
}
scheduleBackupFileReminder();
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "visible") setTimeout(remindStaleUpload, 1200); });


/* =========================================================
   1. READ HELPERS
   ========================================================= */
function findById(list,id){ return list.find(item => item.id === id); }
function activeSchools(){ return state.schools.filter(s => s.active !== false); }
function activeClasses(){ return state.classes.filter(c => c.active !== false && findById(state.schools,c.schoolId)?.active !== false); }
function activePointActions(){
  return (state.pointActions || [])
    .filter(a => a.active !== false)
    .sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
}
function activeTerms(){
  return (state.academicTerms || buildAcademicTerms()).filter(t => t.active !== false);
}
function termName(id){
  return findById(state.academicTerms || [], id)?.name || currentAcademicTermLabel();
}
function classDateKey(termId,classId){
  return `${termId || currentAcademicTermId()}__${classId || ""}`;
}
function getClassDates(termId,classId){
  const key = classDateKey(termId,classId);
  const saved = (state.classDateLists && state.classDateLists[key]) || [];
  const hidden = (state.hiddenDateLists && state.hiddenDateLists[key]) || [];
  /* 2026-12-28 點名、課堂筆記帶進來的日期只算這個學期的（不然換到下學期，出席表會冒出上學期點過名的每一天） */
  const tid = termId || currentAcademicTermId();
  const inTerm = d => { try{ return !!d && currentAcademicTermId(String(d).slice(0,10) + "T00:00:00") === tid; }catch(e){ return true; } };
  const fromAttendance = state.attendance
    .filter(a => a.classId === classId && inTerm(a.date))
    .map(a => a.date);
  const fromNotes = state.courseNotes
    .filter(n => n.classId === classId && inTerm(n.date))
    .map(n => n.date);
  return [...new Set([...saved, ...fromAttendance, ...fromNotes].filter(Boolean))]
    .filter(d => !hidden.includes(d))
    /* 放假日（js/37-attendance-table.js）不算上課日；那天這班已經有點名的話仍算上課 */
    .filter(d => !(typeof attHolidayOn === "function" && attHolidayOn(classId, d) && !attHasAttendance(classId, d)))
    .sort((a,b)=>a.localeCompare(b));
}
function saveClassDates(termId,classId,dates){
  const key = classDateKey(termId,classId);
  if(!state.classDateLists) state.classDateLists = {};
  state.classDateLists[key] = [...new Set(dates.filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  saveState();
}
function addClassDate(termId,classId,date){
  if(!date) return;
  const key = classDateKey(termId,classId);
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  state.hiddenDateLists[key] = (state.hiddenDateLists[key] || []).filter(d => d !== date);
  const dates = getClassDates(termId,classId);
  dates.push(date);
  saveClassDates(termId,classId,dates);
  render();
}
function removeClassDate(termId,classId,date){
  const key = classDateKey(termId,classId);
  if(!state.classDateLists) state.classDateLists = {};
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  const saved = (state.classDateLists && state.classDateLists[key]) || [];
  state.classDateLists[key] = saved.filter(d => d !== date);
  state.hiddenDateLists[key] = [...new Set([...(state.hiddenDateLists[key] || []), date])];
  if(state.makeupDates?.[key]) state.makeupDates[key] = state.makeupDates[key].filter(d => d !== date);   /* 補課標記一起拿掉 */

  if(classContext.date === date){
    const remaining = getClassDates(termId,classId).filter(d => d !== date);
    classContext.date = remaining[0] || today();
  }

  saveState();
  render();
}
function generateWeeklyClassDates(termId,classId,startDate,weeks){
  const start = new Date(startDate);
  if(Number.isNaN(start.getTime())) return alert("請先選擇起始日期");
  const count = Math.max(1, Math.min(60, Number(weeks)||1));
  const key = classDateKey(termId,classId);
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  const generated = [];
  const dates = getClassDates(termId,classId);
  for(let i=0;i<count;i++){
    const d = new Date(start);
    d.setDate(start.getDate()+i*7);
    generated.push(d.toISOString().slice(0,10));
    dates.push(d.toISOString().slice(0,10));
  }
  state.hiddenDateLists[key] = (state.hiddenDateLists[key] || []).filter(d => !generated.includes(d));
  saveClassDates(termId,classId,dates);
  render();
}
function cycleAttendance(studentId,classId,date){
  const order = ["", "present", "leave", "sick", "late", "absent"];
  const current = attendanceStatus(studentId,classId,date);
  const next = order[(order.indexOf(current)+1) % order.length] || "";
  if(next){
    setAttendance(studentId,classId,date,next);
  }else{
    const existing = state.attendance.find(a => a.studentId === studentId && a.classId === classId && a.date === date);
    if(existing && existing.status === "present"){
      const rollback = existing.pointValue || Number(state.settings.attendPoint || 0);
      state.points[studentId] = (Number(state.points[studentId]) || 0) - rollback;
      state.pointLogs.push({id:makeId(),studentId,amount:-rollback,reason:"取消出席",date:new Date().toISOString()});
    }
    state.attendance = state.attendance.filter(a => !(a.studentId === studentId && a.classId === classId && a.date === date));
    saveState();
    render();
  }
}
function classesBySchool(schoolId){
  return activeClasses()
    .filter(c => c.schoolId === schoolId)
    .sort((a,b) => (Number(a.order)||0) - (Number(b.order)||0));
}
function enrollmentsByClass(classId){ return state.enrollments.filter(e => e.classId === classId); }
function classesOfStudent(studentId, includeInactive=false){
  return state.enrollments
    .filter(e => e.studentId === studentId)
    .map(e => findById(state.classes, e.classId))
    .filter(Boolean)
    .filter(c => includeInactive || (c.active !== false && findById(state.schools,c.schoolId)?.active !== false));
}
/* 2026-12-08 混齡班（社團、週六班…）照年級排：學生的年級從他所在的其他年級班名稱判斷
   （「五年級」「四年孝班」「七年級」），班上有兩種以上年級才照年級排，同年級再照座號；
   判斷不出年級的排在最後。一般年級班照舊只照座號排。 */
const CLASS_GRADE_NUM = {"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9};
function classGradeOf(classId){
  const m = String(findById(state.classes, classId)?.name || "").match(/(?:^|[^0-9])([一二三四五六七八九1-9])\s*年/);
  return m ? (CLASS_GRADE_NUM[m[1]] || Number(m[1]) || 0) : 0;
}
function studentGradeFor(studentId, exceptClassId){
  const own = classGradeOf(exceptClassId);
  if(own) return own;
  const gs = state.enrollments
    .filter(e => e.studentId === studentId && e.classId !== exceptClassId && findById(state.classes, e.classId)?.active !== false)
    .map(e => classGradeOf(e.classId)).filter(Boolean);
  return gs.length ? Math.max(...gs) : 0;
}
function studentsByClass(classId){
  const list = enrollmentsByClass(classId)
    .map(e => findById(state.students, e.studentId))
    .filter(s => s && s.active !== false);
  const seat = s => Number(seatOf(s,classId)) || 9999;
  const grade = new Map(list.map(s => [s.id, studentGradeFor(s.id, classId)]));
  const mixed = new Set([...grade.values()].filter(Boolean)).size > 1;
  const g = s => grade.get(s.id) || 99;
  return list.sort((a,b) => (mixed ? g(a) - g(b) : 0) || seat(a) - seat(b));
}
/* =========================================================
   跨校學生（2026-12-05）
   ---------------------------------------------------------
   學生和班級本來就是多對多（state.enrollments：{studentId, classId, seat?}），
   同一位學生可以同時在不同學校的班，點數、等級、成長日誌、考試紀錄共用一份。
   - 座號每間學校可以不同：跨校學生的座號存在 enrollment.seat（同校各班一起改），
     沒有設定時用學生本身的座號 student.seat
   - 設定中心 → 學生：「➕ 加入現有學生」把別班／別校的學生加進目前這班，沿用舊紀錄
   ========================================================= */
function seatOf(st, classId){
  if(!st) return "";
  const cid = classId || (typeof classContext !== "undefined" ? classContext?.classId : "");
  const e = cid ? state.enrollments.find(x => x.studentId === st.id && x.classId === cid) : null;
  if(e && e.seat != null) return String(e.seat);      /* 有這個欄位（就算是空的）就用這班的座號 */
  return st.seat || "";
}
function studentSchoolIds(studentId){
  return [...new Set(classesOfStudent(studentId, true).map(c => c.schoolId).filter(Boolean))];
}
function isCrossSchool(studentId){ return studentSchoolIds(studentId).length > 1; }
/* 也在哪些學校（不含 schoolId 這間） */
function otherSchoolNames(studentId, schoolId){
  return studentSchoolIds(studentId).filter(id => id !== schoolId).map(id => schoolName(id));
}
function classLabelWithSchool(c){ return `${schoolName(c.schoolId)}｜${c.name || "未命名課程"}`; }
/* 設定中心改座號：跨校學生只改這間學校的座號 */
function setStudentSeat(studentId, schoolId, value){
  const st = findById(state.students, studentId);
  if(!st) return;
  value = String(value || "").trim();
  if(isCrossSchool(studentId)){
    const cids = new Set(classesOfStudent(studentId, true).filter(c => c.schoolId === schoolId).map(c => c.id));
    state.enrollments.forEach(e => { if(e.studentId === studentId && cids.has(e.classId)) e.seat = value; });
  }else{
    st.seat = value;
    state.enrollments.forEach(e => { if(e.studentId === studentId) delete e.seat; });
  }
  saveState();
  try{ markDirty("修改座號"); }catch(e){}
}
let joinStudentQuery = "";
function openJoinStudent(classId){
  joinStudentQuery = "";
  document.getElementById("joinStudentBox")?.remove();
  const box = document.createElement("div");
  box.id = "joinStudentBox";
  box.className = "bt-modal-wrap";
  box.dataset.cid = classId;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.onclick = e => { if(e.target === box) box.remove(); };
  document.body.appendChild(box);
  renderJoinStudent();
  setTimeout(() => box.querySelector("#joinStudentSearch")?.focus(), 30);
}
function joinStudentCandidates(classId){
  const q = joinStudentQuery.trim().toLowerCase();
  return state.students
    .filter(s => s.active !== false && !studentEnrolledIn(s.id, classId))
    .filter(s => !q || String(s.name || "").toLowerCase().includes(q))
    .sort((a,b) => String(a.name || "").localeCompare(String(b.name || ""), "zh-Hant"));
}
/* 搜尋框只建一次：打字時只更新下面的名單（重建輸入框會打斷注音選字）；組字中先不搜尋 */
function renderJoinStudent(){
  const box = document.getElementById("joinStudentBox");
  if(!box) return;
  if(!box.querySelector(".js-modal")){
    const cls = findById(state.classes, box.dataset.cid);
    box.innerHTML = `<div class="bt-modal js-modal">
      <h3>➕ 加入現有學生到「${escapeHtml(cls ? classLabelWithSchool(cls) : "")}」</h3>
      <div class="note">跨校或換班的學生不用重新建立：加入後點數、等級、成長日誌、考試紀錄都沿用同一份。原本的班級不會被移除。</div>
      <input id="joinStudentSearch" type="search" placeholder="輸入名字搜尋" autocomplete="off">
      <div class="js-list"></div>
      <div class="js-foot"><button type="button" class="btn ghost" onclick="document.getElementById('joinStudentBox')?.remove()">關閉</button></div>
    </div>`;
    const inp = box.querySelector("#joinStudentSearch");
    inp.value = joinStudentQuery;
    inp.addEventListener("input", e => { if(e.isComposing) return; joinStudentQuery = inp.value; renderJoinStudentList(); });
    inp.addEventListener("compositionend", () => { joinStudentQuery = inp.value; renderJoinStudentList(); });
  }
  renderJoinStudentList();
}
function renderJoinStudentList(){
  const box = document.getElementById("joinStudentBox");
  const el = box?.querySelector(".js-list");
  if(!el) return;
  const list = joinStudentCandidates(box.dataset.cid);
  const rows = list.slice(0, 60).map(s => {
    const where = classesOfStudent(s.id, true).map(classLabelWithSchool).join("、") || "目前沒有班級";
    return `<div class="js-row" data-sid="${escapeHtml(s.id)}">
      <div class="js-info"><b>${escapeHtml(s.name || "未命名")}</b><small>${escapeHtml(where)}｜${escapeHtml(levelLabel(s))}｜⭐ ${Number(state.points?.[s.id] || 0)}</small></div>
      <label class="js-seat">這班座號<input inputmode="numeric" class="js-seat-in" placeholder="選填"></label>
      <button type="button" class="btn primary small js-go" onclick="joinStudentTo('${escapeHtml(s.id)}')">加入</button>
    </div>`;
  }).join("");
  el.innerHTML = (rows || `<div class="small-muted">${joinStudentQuery.trim() ? "找不到這個名字。" : "沒有可以加入的學生。"}</div>`)
    + (list.length > 60 ? `<div class="small-muted">還有 ${list.length - 60} 位，請輸入名字縮小範圍。</div>` : "");
}
function joinStudentTo(studentId){
  const box = document.getElementById("joinStudentBox");
  const cid = box?.dataset.cid;
  const st = findById(state.students, studentId), cls = findById(state.classes, cid);
  if(!st || !cls || studentEnrolledIn(studentId, cid)) return;
  const seat = String(box.querySelector(`.js-row[data-sid="${CSS.escape(studentId)}"] .js-seat-in`)?.value || "").trim();
  const sameSchool = classesOfStudent(studentId, true).some(c => c.schoolId === cls.schoolId);
  const e = {studentId, classId: cid};
  if(seat) e.seat = seat;
  else if(!sameSchool && st.seat) e.seat = "";          /* 新學校先不帶原本的座號 */
  const wasCross = isCrossSchool(studentId);
  state.enrollments.push(e);
  /* 第一次變成跨校：把原本的座號固定到原學校的班，之後兩校各改各的 */
  if(!wasCross && isCrossSchool(studentId) && st.seat){
    state.enrollments.forEach(x => { if(x.studentId === studentId && x.classId !== cid && (x.seat == null || x.seat === "")) x.seat = st.seat; });
  }
  saveState();
  try{ markDirty("加入現有學生"); }catch(e){}
  showToast?.(`已把「${st.name}」加入 ${classLabelWithSchool(cls)}`);
  render();
  renderJoinStudentList();
}
function schoolName(id){ return findById(state.schools,id)?.name || "未指定學校"; }
function className(id){ return findById(state.classes,id)?.name || "未指定課程"; }
function stageList(){
  return state.levelStages
    .filter(s => s.active !== false)
    .slice()
    .sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
}
function allStageList(){
  return state.levelStages.slice().sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
}
function stageOfStudent(student){
  return findById(state.levelStages, student.stageId) || stageList()[0];
}
function levelLabel(student){
  const stage = stageOfStudent(student);
  if(!stage) return "未設定等級";
  return `${stage.name}第${student.level}${stage.unit || "級"}`;
}
function studentLine(student,classId){
  const cls = findById(state.classes,classId) || classesOfStudent(student.id)[0];
  return `${schoolName(cls?.schoolId)} / ${cls?.name || "未指定課程"} / ${seatOf(student, cls?.id) || "-"}號 / ${levelLabel(student)}`;
}
function studentEnrolledIn(studentId,classId){
  return state.enrollments.some(e => e.studentId === studentId && e.classId === classId);
}
function levelKey(stageId,level){ return `${stageId}_${level}`; }
function levelContent(stageId,level){
  return state.levelContents[levelKey(stageId,level)] || {};
}
function examChecklistKey(studentId,stageId,level){
  return `${studentId}_${stageId}_${level}`;
}
function examChecklist(studentId,stageId,level){
  if(!state.examChecklists) state.examChecklists = {};
  const key = examChecklistKey(studentId,stageId,level);
  if(!state.examChecklists[key]) state.examChecklists[key] = {};
  return state.examChecklists[key];
}
function setExamChecklistItem(studentId,stageId,level,fieldId,checked){
  const list = examChecklist(studentId,stageId,level);
  list[fieldId] = !!checked;
  saveState();
  render();
}
function examRelevantFields(content){
  return state.levelFields
    .filter(field => field.active !== false)
    .filter(field => String(content?.[field.id] || "").trim())
    .sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
}
/* 「名稱」「老師備註」是說明，不是要考的能力：不列入勾選（只有名稱時才保留，避免沒有項目可勾） */
const EXAM_INFO_FIELD_IDS = ["name","teacherNote"];
function examCheckFields(content){
  const all = examRelevantFields(content);
  const checks = all.filter(f=>!EXAM_INFO_FIELD_IDS.includes(f.id));
  return checks.length ? checks : all;
}
function examChecklistSummary(studentId,stageId,level,content={}){
  const fields = examCheckFields(content);
  const list = state.examChecklists?.[examChecklistKey(studentId,stageId,level)] || {};
  const total = fields.length;
  const checked = fields.filter(field => list[field.id]).length;
  return {total, checked, pass: total > 0 && checked === total};
}
function displayLevelPlain(student){
  if(!student) return "";
  const stage = findById(state.levelStages, student.stageId);
  const level = Number(student.level || 0);
  if(level <= 0) return `${stage?.name || ""}尚未通過`;
  return `${stage?.name || ""}第${level}${stage?.unit || "級"}`;
}
function nextLevel(student){
  const stages = stageList();
  const stage = findById(stages, student.stageId);
  const index = stages.findIndex(s => s.id === student.stageId);
  if(!stage || index < 0) return null;

  const currentLevel = Number(student.level || 0);

  if(currentLevel < Number(stage.start)){
    return {stageId:stage.id, level:Number(stage.start)};
  }

  if(currentLevel < Number(stage.end)){
    return {stageId:stage.id, level:currentLevel+1};
  }

  const nextStage = stages[index+1];
  if(nextStage){
    return {stageId:nextStage.id, level:Number(nextStage.start)};
  }

  return null;
}
function previousLevel(student){
  const stages = stageList();
  const stage = findById(stages, student.stageId);
  const index = stages.findIndex(s => s.id === student.stageId);
  if(!stage || index < 0) return null;

  const currentLevel = Number(student.level || 0);
  if(currentLevel <= 0) return null;

  if(currentLevel <= Number(stage.start)){
    return {stageId:stage.id, level:0};
  }

  return {stageId:stage.id, level:currentLevel-1};
}

/* =========================================================
   2. WRITE LOGIC
   ========================================================= */
function addPoints(studentId, amount, reason){
  const value = Number(amount) || 0;
  state.points[studentId] = (Number(state.points[studentId]) || 0) + value;
  state.pointLogs.push({
    id:makeId(),
    studentId,
    amount:value,
    reason,
    date:new Date().toISOString()
  });
  const student = findById(state.students,studentId);
  recordActivity("points", `${student?.name || "學生"} ${value >= 0 ? "+" : ""}${value}｜${reason}`, {studentId,amount:value,reason});
  saveState();
  render();
}

function setAttendance(studentId,classId,date,status,opts){
  const pointValue = Number(state.settings.attendPoint || 0);
  const existing = state.attendance.find(a => a.studentId === studentId && a.classId === classId && a.date === date);
  const oldStatus = existing ? existing.status : "";

  if(existing){
    existing.status = status;
    if(typeof existing.pointValue === "undefined") existing.pointValue = pointValue;
  }else{
    state.attendance.push({id:makeId(),studentId,classId,date,status,pointValue});
  }

  if(oldStatus !== "present" && status === "present"){
    state.points[studentId] = (Number(state.points[studentId]) || 0) + pointValue;
    state.pointLogs.push({
      id:makeId(),
      studentId,
      amount:pointValue,
      reason:"出席",
      date:new Date().toISOString()
    });
  }

  if(oldStatus === "present" && status !== "present"){
    const rollback = existing?.pointValue || pointValue;
    state.points[studentId] = (Number(state.points[studentId]) || 0) - rollback;
    state.pointLogs.push({
      id:makeId(),
      studentId,
      amount:-rollback,
      reason:"取消出席",
      date:new Date().toISOString()
    });
  }

  const student = findById(state.students,studentId);
  recordActivity("attendance", `${student?.name || "學生"} ${statusText(status)}｜${className(classId)} ${date}`, {studentId,classId,date,status});
  /* 2026-11-27：以前點名只存本機、沒標成「尚未上傳」，狀態列會一直顯示已同步 */
  try{ if(oldStatus !== status) markDirty("出席資料"); }catch(e){}
  saveState();
  if(!(opts && opts.noRender)) render();
}

function attendanceStatus(studentId,classId,date){
  return btAttendanceRecord(studentId,classId,date)?.status || "";
}

function saveCourseNote(classId,date,content,termId=classContext.termId){
  if(!Array.isArray(state.courseNotes)) state.courseNotes = [];
  const safeClassId = classId || classContext.classId;
  const safeDate = date || classContext.date || today();
  const safeTermId = termId || classContext.termId || currentAcademicTermId(safeDate);
  const existing = state.courseNotes.find(n => n.classId === safeClassId && n.date === safeDate && (n.termId || currentAcademicTermId(n.date)) === safeTermId);
  const noteChanged = !existing || existing.content !== content;
  if(existing){
    existing.content = content;
    existing.termId = safeTermId;
    existing.updatedAt = localIsoLikeString();
  }else{
    state.courseNotes.push({
      id:makeId(),
      termId:safeTermId,
      classId:safeClassId,
      date:safeDate,
      content,
      createdAt:localIsoLikeString(),
      updatedAt:localIsoLikeString()
    });
  }
  try{ if(noteChanged) markDirty("課程紀錄"); }catch(e){}
  saveState();
}


/* =========================================================
   CLEAN CORE: COURSE NOTE SAVE
   - 一律使用目前學期 / 課程 / 日期儲存
   - 避免錯把 content 當 classId 傳入
   ========================================================= */
function saveTodayCourseNoteFixed(){
  if(!classContext.classId) return alert("請先選擇課程單位。");
  if(!classContext.date) classContext.date = today();
  if(!classContext.termId) classContext.termId = currentAcademicTermId();

  const content = document.getElementById("courseNoteInput")?.value || "";
  if(!content.trim()) return alert("請先輸入今日課程紀錄。");

  saveCourseNote(classContext.classId, classContext.date, content, classContext.termId);
  recordActivity("course-note", `儲存課程紀錄：${className(classContext.classId)} ${classContext.date}`, {
    classId:classContext.classId,
    date:classContext.date,
    termId:classContext.termId
  });
  markDirty("課程紀錄");
  render();
  showToast("課程紀錄已儲存");
}

function passExam(studentId,comment){
  const student = findById(state.students,studentId);
  if(!student) return alert("找不到學生");

  const target = nextLevel(student);
  if(!target) return alert("已經是最高等級");

  const from = {stageId:student.stageId,level:Number(student.level)};
  student.stageId = target.stageId;
  student.level = target.level;

  const reward = Number(state.settings.upgradeReward || 0);
  state.points[studentId] = (Number(state.points[studentId]) || 0) + reward;
  state.pointLogs.push({
    id:makeId(),
    studentId,
    amount:reward,
    reason:"升級獎勵",
    date:new Date().toISOString()
  });

  state.examLogs.push({
    id:makeId(),
    studentId,
    type:"pass",
    from,
    to:target,
    comment,
    date:new Date().toISOString()
  });
  recordActivity("exam", `${student.name} 升級：${levelLabel(from)} → ${levelLabel(target)}`, {studentId,from,to:target,comment});

  try{ markDirty("升級考試"); }catch(e){}
  saveState();
  render();
  showToast(`升級成功，已加 ${reward} 點`);
}

function failExam(studentId,comment){
  if(!studentId) return;
  const stu = findById(state.students,studentId);
  const tgt = stu ? nextLevel(stu) : null;
  const missing = tgt && typeof examMissing === "function" ? examMissing(studentId, tgt.stageId, tgt.level, levelContent(tgt.stageId, tgt.level)) : [];
  state.examLogs.push({
    id:makeId(),
    studentId,
    type:"fail",
    comment,
    ...(tgt ? {to:tgt} : {}),
    ...(missing.length ? {missing} : {}),
    date:new Date().toISOString()
  });
  const student = findById(state.students,studentId);
  recordActivity("exam", `${student?.name || "學生"} 升級未通過`, {studentId,comment});
  try{ markDirty("升級考試"); }catch(e){}
  saveState();
  render();
}

function downgradeStudent(studentId,comment){
  const student = findById(state.students,studentId);
  if(!student) return alert("找不到學生");

  const target = previousLevel(student);
  if(!target) return alert("已經是最低等級");

  const from = {stageId:student.stageId,level:Number(student.level)};
  student.stageId = target.stageId;
  student.level = target.level;
  state.examLogs.push({
    id:makeId(),
    studentId,
    type:"down",
    from,
    to:target,
    comment,
    date:new Date().toISOString()
  });

  try{ markDirty("升級考試"); }catch(e){}
  saveState();
  render();
}

function toggleEnrollment(studentId,classId,checked){
  const exists = state.enrollments.some(e => e.studentId === studentId && e.classId === classId);
  if(checked && !exists){
    state.enrollments.push({studentId,classId});
  }
  if(!checked && exists){
    state.enrollments = state.enrollments.filter(e => !(e.studentId === studentId && e.classId === classId));
  }
  saveState();
  try{ markDirty("修改課程歸屬"); }catch(e){}
  render();
}

/* =========================================================
   3. UI STATE
   ========================================================= */
let currentPage = "classroom";
let settingsTab = "basic";
let historyTab = "points";
let classroomTab = "rollcall";

let classContext = {
  termId:currentAcademicTermId(),
  schoolId:null,
  classId:null,
  date:today()
};

/* 2026-12-02：classContext 是 let 宣告，不在 window 上；開始上課的成長紀錄以前用 window.classContext 讀，
   一直讀到空白（班級、學校存成空的）。給這些地方一個讀得到的函式。（不能直接把 classContext 掛到 window：
   有舊模組讀到後會一直重畫、卡死） */
function btClassContext(){ return classContext || {}; }

let examContext = {
  termId:currentAcademicTermId(),
  schoolId:null,
  classId:null,
  studentId:null
};

let historyContext = {
  termId:currentAcademicTermId(),
  schoolId:null,
  classId:null,
  studentId:null
};

let rewardTab = "shop";
let rewardContext = {
  termId:currentAcademicTermId(),
  schoolId:null,
  classId:null,
  studentId:null
};
let rewardImageDraft = "";

function ensureClassContext(){
  if(!classContext.date) classContext.date = today();
  if(!classContext.termId || !activeTerms().some(t=>t.id===classContext.termId)){
    classContext.termId = currentAcademicTermId();
  }
  const schools = activeSchools();
  if(!classContext.__manualOverride){
    const scheduled = typeof findScheduleEntryAt === "function" ? findScheduleEntryAt() : null;
    if(scheduled && schools.some(s => s.id === scheduled.schoolId)){
      classContext.schoolId = scheduled.schoolId;
      classContext.classId = scheduled.classId;
    }else if(!classContext.schoolId || !schools.some(s => s.id === classContext.schoolId)){
      const school = schools[0];
      if(school){
        classContext.schoolId = school.id;
        classContext.classId = null;
      }
    }
  }

  const classes = classesBySchool(classContext.schoolId);
  if(!classes.some(c => c.id === classContext.classId)){
    classContext.classId = classes[0]?.id || null;
  }
}

function ensureExamContext(){
  const schools = activeSchools();
  const school = schools[0];
  if((!examContext.schoolId || !schools.some(s => s.id === examContext.schoolId)) && school){
    examContext.schoolId = school.id;
    examContext.classId = null;
    examContext.studentId = null;
  }

  const classes = classesBySchool(examContext.schoolId);
  if(!classes.some(c => c.id === examContext.classId)){
    examContext.classId = classes[0]?.id || null;
    examContext.studentId = null;
  }

  const students = studentsByClass(examContext.classId);
  if(!students.some(s => s.id === examContext.studentId)){
    examContext.studentId = students[0]?.id || null;
  }
}

function ensureHistoryContext(){
  if(!historyContext.termId || !activeTerms().some(t=>t.id===historyContext.termId)){
    historyContext.termId = currentAcademicTermId();
  }
  const schools = activeSchools();
  const school = schools[0];
  if((!historyContext.schoolId || !schools.some(s => s.id === historyContext.schoolId)) && school){
    historyContext.schoolId = school.id;
    historyContext.classId = null;
    historyContext.studentId = null;
  }

  const classes = classesBySchool(historyContext.schoolId);
  if(!classes.some(c => c.id === historyContext.classId)){
    historyContext.classId = classes[0]?.id || null;
    historyContext.studentId = null;
  }

  const students = studentsByClass(historyContext.classId);
  if(!students.some(s => s.id === historyContext.studentId)){
    historyContext.studentId = students[0]?.id || null;
  }
}


/* =========================================================
   4. SMALL UI HELPERS
   ========================================================= */
function optionList(items, selectedId, labelFn = item => item.name){
  return items.map(item => `<option value="${item.id}" ${item.id === selectedId ? "selected" : ""}>${labelFn(item)}</option>`).join("");
}
function statusText(status){
  return {present:"出席",absent:"缺席",late:"遲到",leave:"請假",sick:"病假"}[status] || "尚未點名";
}
function statusClass(status){
  return {present:"status-present",absent:"status-absent",late:"status-late",leave:"status-leave",sick:"status-sick"}[status] || "";
}
function escapeHtml(value){
  return String(value ?? "").replace(/[&<>"']/g, s => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[s]));
}


function jsString(value){
  return JSON.stringify(String(value ?? ""));
}
function formatDateTime(value){
  if(!value) return "";
  return String(value).replace("T"," ").slice(0,16);
}

function recordActivity(type,message,meta={}){
  if(!Array.isArray(state.activityLogs)) state.activityLogs = [];
  state.activityLogs.push({
    id:makeId(),
    type,
    message,
    meta,
    date:new Date().toISOString()
  });
  // 完整保留，不在這裡刪除；畫面顯示時只取最近 N 筆，避免變慢。
}

function latestActivities(limit=100){
  return (state.activityLogs || [])
    .slice()
    .sort((a,b)=>String(b.date).localeCompare(String(a.date)))
    .slice(0,limit);
}


function activeStudents(){
  return state.students.filter(s => s.active !== false);
}
/* 還在名單上的學生：沒停用，而且至少在一個「啟用中的學校」的「啟用中的班級」裡。
   刪掉或停用畢業班之後，那些學生就不會再出現在統計、排行 */
function rosterStudents(){
  const liveSchools = new Set(state.schools.filter(s=>s.active !== false).map(s=>s.id));
  const liveClasses = new Set(state.classes.filter(c=>c.active !== false && liveSchools.has(c.schoolId)).map(c=>c.id));
  const ids = new Set(state.enrollments.filter(e=>liveClasses.has(e.classId)).map(e=>e.studentId));
  return activeStudents().filter(s=>ids.has(s.id));
}
/* 沒有班級的學生：班級被刪掉後留下來的（停用的班級還在，不算） */
function orphanStudents(){
  const classIds = new Set(state.classes.map(c=>c.id));
  const has = new Set(state.enrollments.filter(e=>classIds.has(e.classId)).map(e=>e.studentId));
  return state.students.filter(s=>!has.has(s.id));
}
/* 刪掉這些班級後，會變成沒有班級的學生 */
function studentsOrphanedBy(classIds){
  const gone = new Set(classIds);
  const keep = new Set(state.classes.filter(c=>!gone.has(c.id)).map(c=>c.id));
  const inGone = new Set(state.enrollments.filter(e=>gone.has(e.classId)).map(e=>e.studentId));
  const elsewhere = new Set(state.enrollments.filter(e=>keep.has(e.classId)).map(e=>e.studentId));
  return state.students.filter(s=>inGone.has(s.id) && !elsewhere.has(s.id));
}
/* 永久刪除學生：學生本身、點數，以及所有帶 studentId 的紀錄（點名、點數、成長、忘帶、兌換、考試、成績、演出名單…） */
function purgeStudents(ids){
  const del = new Set(ids);
  if(!del.size) return;
  Object.keys(state).forEach(k=>{
    if(k === "lessonRecords" || k === "backupMeta") return;
    const v = state[k];
    if(Array.isArray(v) && v.some(x=>x && typeof x === "object" && "studentId" in x)) state[k] = v.filter(x=>!(x && del.has(x.studentId)));
  });
  state.students = state.students.filter(s=>!del.has(s.id));
  if(state.points) del.forEach(id=>delete state.points[id]);
  ensureArray(state.performances).forEach(p=>ensureArray(p.songs).forEach(song=>ensureArray(song.assignments).forEach(a=>{
    if(Array.isArray(a.studentIds)) a.studentIds = a.studentIds.filter(id=>!del.has(id));
    if(a.studentParts) del.forEach(id=>delete a.studentParts[id]);
  })));
  if(examContext?.studentId && del.has(examContext.studentId)) examContext.studentId = null;
  if(historyContext?.studentId && del.has(historyContext.studentId)) historyContext.studentId = null;
  if(typeof rewardRedeemContext === "object" && del.has(rewardRedeemContext.studentId)) rewardRedeemContext.studentId = "";
}
function namesPreview(list, n=8){
  const names = list.map(s=>s.name || "未命名");
  return names.slice(0,n).join("、") + (names.length > n ? ` 等 ${names.length} 人` : "");
}
/* 刪除班級／學校後，問要不要連沒有班級的學生一起刪 */
function askPurgeOrphans(orphans){
  if(!orphans.length) return false;
  return confirm(`有 ${orphans.length} 位學生不在其他班級：${namesPreview(orphans)}\n\n要一起刪除這些學生嗎？他們的點數、點名、考試、兌換等紀錄也會一起刪除，統計裡就不會再出現。\n\n按「確定」：一起刪除（例如畢業班）\n按「取消」：只刪班級，學生先留著（之後可以在「設定 → 學生」找到「沒有班級的學生」）`);
}
function deleteOrphanStudents(ids){
  const list = ids ? state.students.filter(s=>ids.includes(s.id)) : orphanStudents();
  if(!list.length) return;
  if(!confirm(`永久刪除 ${list.length} 位沒有班級的學生：${namesPreview(list)}？\n\n他們的點數、點名、考試、兌換等紀錄會一起刪除，不能復原。`)) return;
  purgeStudents(list.map(s=>s.id));
  saveState(); try{ markDirty("刪除學生"); }catch(e){}
  showToast?.(`已刪除 ${list.length} 位學生`);
  render();
}

function attendanceRateForStudent(studentId, termId=null, classId=null){
  const records = state.attendance.filter(a =>
    a.studentId === studentId &&
    (!classId || a.classId === classId) &&
    (!termId || (a.termId || currentAcademicTermId(a.date)) === termId)
  );
  if(!records.length) return {total:0,present:0,rate:0};
  const present = records.filter(a => a.status === "present" || a.status === "late").length;   /* 遲到也算有來 */
  return {total:records.length,present,rate:Math.round(present / records.length * 100)};
}

function rewardRedeemStats(){
  const map = new Map();
  (state.redeemLogs || []).forEach(log=>{
    const key = log.rewardId || log.rewardName || "unknown";
    if(!map.has(key)) map.set(key,{name:log.rewardName || findById(state.rewards,log.rewardId)?.name || "未知獎品",count:0,totalCost:0});
    const item = map.get(key);
    item.count += 1;
    item.totalCost += Number(log.cost || 0);
  });
  return [...map.values()].sort((a,b)=>b.count-a.count);
}

function growthTypes(){
  const list = state.growthSettings?.growthTypes || [];
  return list.filter(t => t.active !== false).slice().sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
}

function allGrowthTypes(){
  return (state.growthSettings?.growthTypes || []).slice().sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
}

function growthTypeName(id){
  return allGrowthTypes().find(t=>t.id===id)?.name || id || "成長";
}

function growthTypeById(id){
  return allGrowthTypes().find(t=>t.id===id) || growthTypes()[0] || {id:"attitude",name:"學習態度",defaultXp:10,defaultFeedback:"今天有明顯進步。"};
}

/* 畫一次畫面時每位學生都要找自己的成長紀錄好幾次，用 btScopedIndex 分好組 */
function growthLogsOf(studentId){
  return btScopedIndex(state.growthLogs, "growthLogs", log=>log?.studentId).get(studentId) || [];
}

function growthLogsForStudent(studentId,limit=3){
  return growthLogsOf(studentId).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,limit);
}

function allGrowthLogsForStudent(studentId){
  return growthLogsOf(studentId).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}

function growthXpTotal(studentId){
  return growthLogsOf(studentId).reduce((sum,log)=>sum + (Number(log.xp)||0),0);
}

function growthLevelInfo(xp){
  const levels = (state.growthSettings?.xpLevels || []).slice().sort((a,b)=>(Number(a.xp)||0)-(Number(b.xp)||0));
  let current = levels[0] || {level:1,xp:0,title:"🌱 排笛幼苗"};
  let next = null;
  for(const item of levels){
    if(Number(xp) >= Number(item.xp || 0)) current = item;
    else { next = item; break; }
  }
  const currentXp = Number(current.xp || 0);
  const nextXp = next ? Number(next.xp || 0) : currentXp;
  const progress = next ? Math.max(0, Math.min(100, Math.round((Number(xp)-currentXp)/(nextXp-currentXp)*100))) : 100;
  return {current,next,progress};
}

function growthTopTypes(studentId,limit=3){
  const map = new Map();
  (state.growthLogs || []).filter(log=>log.studentId===studentId).forEach(log=>{
    const item = map.get(log.type) || {type:log.type,name:growthTypeName(log.type),xp:0,count:0};
    item.xp += Number(log.xp)||0;
    item.count += 1;
    map.set(log.type,item);
  });
  return [...map.values()].sort((a,b)=>b.xp-a.xp).slice(0,limit);
}

function addGrowthLog(studentId,type,xp,feedback){
  const student = findById(state.students,studentId);
  if(!student) return alert("找不到學生資料。");
  const amount = Number(xp) || 0;
  const text = String(feedback || "").trim();
  if(!type) type = growthTypes()[0]?.id || "attitude";
  if(!text && amount === 0) return alert("請輸入回饋，或至少給予 XP。");

  if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
  state.growthLogs.push({
    id:makeId(),
    studentId,
    classId:classContext.classId || "",
    termId:classContext.termId || currentAcademicTermId(),
    date:new Date().toISOString(),
    type,
    xp:amount,
    feedback:text
  });

  recordActivity("growth", `${student.name} 成長日誌：${growthTypeName(type)} ${amount ? "+"+amount+"XP" : ""}`, {studentId,type,xp:amount});
  try{ markDirty("成長日誌"); }catch(e){}
  saveState();
  render();
}

function quickGrowthLog(studentId,type,xp){
  const item = growthTypeById(type);
  addGrowthLog(studentId,item.id,Number(xp)||Number(item.defaultXp)||10,item.defaultFeedback || "今天有明顯進步。");
}

function addCustomGrowthLog(studentId){
  const typeEl = document.getElementById(`growthType_${studentId}`);
  const xpEl = document.getElementById(`growthXp_${studentId}`);
  const textEl = document.getElementById(`growthFeedback_${studentId}`);
  addGrowthLog(studentId,typeEl?.value || "attitude",Number(xpEl?.value)||0,textEl?.value || "");
}

function deleteGrowthLog(logId){
  const log = (state.growthLogs || []).find(x=>x.id===logId);
  if(!log) return alert("找不到這筆成長紀錄。");
  if(!confirm("確定刪除這筆成長日誌？這會直接移除該筆 XP 紀錄。")) return;
  state.growthLogs = (state.growthLogs || []).filter(x=>x.id!==logId);
  recordActivity("growth-delete", `刪除成長日誌：${growthTypeName(log.type)} ${Number(log.xp)||0}XP`, {logId});
  try{ markDirty("成長日誌"); }catch(e){}
  saveState();
  document.querySelector(".modal-backdrop")?.remove();
  if(log.studentId) showGrowthProfile(log.studentId);
  render();
}

function correctGrowthXp(studentId,amount,label){
  const student = findById(state.students,studentId);
  if(!student) return alert("找不到學生資料。");
  const reason = prompt("請輸入修正原因：", label || "誤按修正");
  if(reason === null) return;
  addGrowthLog(studentId,"adjust",Number(amount)||0,reason || "XP 修正");
}

function correctGrowthLog(logId){
  const log = (state.growthLogs || []).find(x=>x.id===logId);
  if(!log) return alert("找不到這筆成長紀錄。");
  const amount = Number(prompt("請輸入要修正的 XP 數值，例如 -10 或 +5：","-" + (Number(log.xp)||0)));
  if(Number.isNaN(amount)) return alert("請輸入數字。");
  const reason = prompt("請輸入修正原因：","修正先前紀錄");
  if(reason === null) return;
  addGrowthLog(log.studentId,"adjust",amount,reason || "XP 修正");
}


/* =========================================================
   5. RENDER ROOT
   ========================================================= */
document.querySelectorAll(".nav button").forEach(button=>{
  button.addEventListener("click",()=>{
    currentPage = button.dataset.page;
    document.querySelectorAll(".nav button").forEach(b=>b.classList.remove("active"));
    button.classList.add("active");
    render();
  });
});


/* =========================================================
   LESSON MODULE: UNFINISHED TASK TRACKING
   ========================================================= */
function unfinishedKey(dateValue=classContext.date){
  return `${classContext.termId || currentAcademicTermId()}__${classContext.classId || ""}__${dateValue || today()}`;
}
function ensureUnfinishedTasks(){
  if(!state.unfinishedTasks) state.unfinishedTasks = {};
  return state.unfinishedTasks;
}
function saveUnfinishedTasksForToday(doneList,undoneList){
  const store = ensureUnfinishedTasks();
  const key = unfinishedKey(classContext.date);
  store[key] = {id:key, termId:classContext.termId || currentAcademicTermId(), classId:classContext.classId, date:classContext.date, done:doneList || [], undone:undoneList || [], updatedAt:localIsoLikeString()};
  saveState();
}
function latestUnfinishedBeforeToday(){
  const store = ensureUnfinishedTasks();
  return Object.values(store)
    .filter(x => x.classId === classContext.classId && x.date < classContext.date && Array.isArray(x.undone) && x.undone.length)
    .sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0] || null;
}
function renderUnfinishedReminder(){
  const last = latestUnfinishedBeforeToday();
  if(!last) return "";
  return `<div class="unfinished-box"><b>⚠️ 上次未完成提醒（${escapeHtml(last.date)}）</b>${last.undone.map(t=>`<div>□ ${escapeHtml(t)}</div>`).join("")}<button class="btn gold" onclick="appendUnfinishedToMainline()">加入本週主線</button></div>`;
}
function appendUnfinishedToMainline(){
  const last = latestUnfinishedBeforeToday();
  if(!last) return alert("沒有找到上次未完成任務。");
  const main = getWeeklyMainline();
  const old = String(main.tasks || "").trim();
  const add = last.undone.join("\n");
  main.tasks = old ? old + "\n" + add : add;
  saveState();
  markDirty?.("加入未完成任務");
  render();
}

/* =========================================================
   QUICK CLASS MODULE
   - 上課專用：今天課堂、任務勾選、XP、提醒、同步
   ========================================================= */
let quickClassMode = false;

function toggleQuickClassMode(){
  /* V7.3.2 quick mode compatibility: 舊入口統一導向「開始上課」 */
  enterStartClassMode();
}

function quickAddGrowthXp(studentId, type="participation", xp=5){
  if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
  state.growthLogs.push({
    id:makeId(),
    studentId,
    type,
    xp:Number(xp)||0,
    feedback: xp > 0 ? "開始上課加分" : "開始上課修正",
    date:new Date().toISOString()
  });
  saveState();
  markDirty?.("開始上課 XP");
  render();
}

function quickSaveLesson(){
  if(typeof saveLinkedCourseNote === "function"){
    saveLinkedCourseNote();
  }else if(typeof saveTodayCourseNoteFixed === "function"){
    saveTodayCourseNoteFixed();
  }else{
    alert("找不到課程儲存函式");
  }
}

function renderQuickClassMode(){
  document.body.classList.add("quick-mode");

  const main = typeof getWeeklyMainline === "function" ? getWeeklyMainline() : {title:"本週主線",tasks:""};
  const tasks = typeof weeklyMainTasks === "function" ? weeklyMainTasks() : [];
  const students = typeof studentsByClass === "function" ? studentsByClass(classContext.classId) : [];

  document.getElementById("app").innerHTML = `
    <div class="quick-topbar">
      <button class="btn red" onclick="toggleQuickClassMode()">退出開始上課</button>
      <button class="btn primary" onclick="guardedFirebaseUpload()">⬆️ 上傳雲端</button>
      <button class="btn gold" onclick="firebaseDownloadAll()">⬇️ 讀取雲端</button>
      <button class="btn" onclick="toggleThemeMode()">🌙 深色</button>
    </div>

    <section class="card">
      <h2>🎺 開始上課模式</h2>
      <div class="note">
        ${escapeHtml(className(classContext.classId))}｜${escapeHtml(classContext.date)}<br>
        本週主線：${escapeHtml(main.title || "尚未設定")}
      </div>
    </section>

    <div class="quick-class-shell">
      <section class="quick-class-card">
        <h3>📒 今天課堂</h3>
        ${renderUnfinishedReminder()}
        <div class="lesson-checklist">
          ${tasks.length ? tasks.map((task,idx)=>`
            <label class="lesson-check-item">
              <input type="checkbox" id="lessonTask_${idx}">
              <span>${escapeHtml(task)}</span>
            </label>
          `).join("") : `<div class="note">尚未設定本週主線任務。</div>`}
        </div>

        <input id="classTagsInput" placeholder="#節奏 #音準 #呼吸 #合奏">
        <textarea id="lessonReminderInput" placeholder="提醒事項"></textarea>
        <textarea id="lessonHomeworkInput" placeholder="回家功課"></textarea>
        <textarea id="courseNoteInput" placeholder="今日課堂補充"></textarea>

        <button class="btn primary" onclick="quickSaveLesson()">儲存今日課程紀錄</button>
      </section>

      <section class="quick-class-card">
        <h3>🌱 快速 XP</h3>
        <div class="quick-student-grid">
          ${students.length ? students.map(s=>`
            <div class="quick-student-card">
              <b>${escapeHtml(s.name)}</b>
              <div class="small-muted">目前 XP：${typeof growthXpTotal === "function" ? growthXpTotal(s.id) : 0}</div>
              <div class="quick-xp-row">
                <button onclick="quickAddGrowthXp('${s.id}','participation',5)">+5</button>
                <button onclick="quickAddGrowthXp('${s.id}','breakthrough',10)">+10</button>
                <button onclick="quickAddGrowthXp('${s.id}','correction',-5)">-5</button>
              </div>
            </div>
          `).join("") : `<div class="note">目前班級沒有學生。</div>

`}
        </div>
      </section>
    </div>
  `;
}


/* =========================================================
   PERFORMANCE WORKBENCH MODULE V2
   - 演出總覽
   - 演出詳情
   - 曲目配置
   - 學校 → 課程 → 學生勾選
   ========================================================= */


/* =========================================================
   PERFORMANCE VISUAL HELPERS
   ========================================================= */


/* =========================================================
   START CLASS FAST MODE V7.3
   ========================================================= */
let startClassMode = false;
let startClassAttendance = {};
let startClassTasks = {};

function enterStartClassMode(){
  startClassMode = true;
  if(typeof quickClassMode !== "undefined") quickClassMode = false;
  if(typeof st120SelectedTaskIndex !== "undefined") st120SelectedTaskIndex = null;
  document.body.classList.remove("quick-mode");
  document.body.classList.add("start-class-mode");
  prepareStartClassData();
  render();
}

function exitStartClassMode(){
  startClassMode = false;
  document.body.classList.remove("start-class-mode","v1529-sheet-open");
  if(window.__v1529) window.__v1529.selectedSid = null;
  render();
}

function prepareStartClassData(){
  const students = studentsByClass(classContext.classId);
  students.forEach(st=>{
    if(!startClassAttendance[st.id]) startClassAttendance[st.id] = "出席";
  });
  const tasks = typeof weeklyMainTasks === "function" ? weeklyMainTasks() : [];
  tasks.forEach((t,idx)=>{
    const key = `task_${idx}`;
    if(startClassTasks[key] === undefined) startClassTasks[key] = false;
  });
}

function startClassSetAttendance(studentId,status){
  startClassAttendance[studentId] = status;
  renderStartClassMode();
}


function startClassTaskSummary(){
  const tasks = typeof weeklyMainTasks === "function" ? weeklyMainTasks() : [];
  const done = [];
  const undone = [];
  tasks.forEach((t,idx)=>{
    if(startClassTasks[`task_${idx}`]) done.push(t);
    else undone.push(t);
  });
  return {done,undone};
}

function startClassBuildCourseNote(){
  const taskSummary = startClassTaskSummary();
  const memo = document.getElementById("startClassMemo")?.value?.trim() || "";
  const reminder = document.getElementById("startClassReminder")?.value?.trim() || "";
  const homework = document.getElementById("startClassHomework")?.value?.trim() || "";

  const att = studentsByClass(classContext.classId).map(st=>{
    const remark = document.getElementById(`startStudentRemark_${st.id}`)?.value?.trim() || "";
    return `${st.name}：${startClassAttendance[st.id] || "出席"}${remark ? "｜" + remark : ""}`;
  }).join("\n");

  return [
    "【已完成】",
    taskSummary.done.length ? taskSummary.done.map(x=>"✓ "+x).join("\n") : "無",
    "",
    "【未完成】",
    taskSummary.undone.length ? taskSummary.undone.map(x=>"□ "+x).join("\n") : "無",
    "",
    "【出席】",
    att || "無學生",
    "",
    reminder ? "【提醒事項】\n" + reminder : "",
    homework ? "【回家功課】\n" + homework : "",
    memo ? "【課堂備註】\n" + memo : ""
  ].filter(Boolean).join("\n");
}

function startClassSaveAttendance(){
  if(!Array.isArray(state.attendanceLogs)) state.attendanceLogs = [];
  const existingKey = `${classContext.classId}_${classContext.date}`;
  state.attendanceLogs = state.attendanceLogs.filter(x=>x.key !== existingKey);

  studentsByClass(classContext.classId).forEach(st=>{
    state.attendanceLogs.push({
      id: makeId(),
      key: existingKey,
      classId: classContext.classId,
      studentId: st.id,
      date: classContext.date,
      status: startClassAttendance[st.id] || "出席",
      createdAt: localIsoLikeString()
    });
  });
}

async function finishStartClass(){
  const content = startClassBuildCourseNote();
  const taskSummary = startClassTaskSummary();

  if(typeof saveUnfinishedTasksForToday === "function"){
    saveUnfinishedTasksForToday(taskSummary.done, taskSummary.undone);
  }

  if(typeof saveCourseNote === "function"){
    saveCourseNote(classContext.classId, classContext.date, content, classContext.termId);
  }else{
    if(!Array.isArray(state.courseNotes)) state.courseNotes = [];
    state.courseNotes.push({
      id: makeId(),
      classId: classContext.classId,
      date: classContext.date,
      content,
      termId: classContext.termId,
      createdAt: localIsoLikeString()
    });
  }

  startClassSaveAttendance();
  markDirty?.("開始上課極速模式儲存");
  saveState();

  try{ await guardedFirebaseUpload(false); }catch(err){ console.warn("finishStartClass sync failed", err); }

  showToast("已儲存這堂課");
  exitStartClassMode();
}

let __scheduleLastPromptedKey = null;
function checkScheduleSwitch(){
  if(typeof startClassMode === "undefined" || !startClassMode) return;
  if(!document.body.classList.contains("start-class-mode")) return;
  const entry = typeof findScheduleEntryAt === "function" ? findScheduleEntryAt() : null;
  if(!entry) return;
  if(entry.schoolId === classContext.schoolId && entry.classId === classContext.classId) return;
  const key = entry.id + "_" + today();
  if(__scheduleLastPromptedKey === key) return;
  __scheduleLastPromptedKey = key;
  const label = `${schoolName(entry.schoolId)}｜${className(entry.classId)}（${entry.startTime}-${entry.endTime}）`;
  const ok = confirm(`時間到了，課表上現在排定的班級是「${label}」。\n如果這堂課的資料還沒儲存，請先按「取消」回去儲存。\n要切換到下一個上課班級嗎？`);
  if(!ok) return;
  Promise.resolve(finishStartClass()).then(()=>{
    classContext.schoolId = entry.schoolId;
    classContext.classId = entry.classId;
    classContext.date = today();
    classContext.__manualOverride = false;
    enterStartClassMode();
  }).catch(err=>{ console.warn("課表自動切換儲存失敗", err); });
}
setInterval(checkScheduleSwitch, 10000);

/* 換日：classContext.date 只在開啟 App 時設成今天。iPad 常常整天、甚至隔天都不會重新載入頁面，
   隔天按「開始上課」或讀取雲端後，看的還是昨天的出席（今天別台點的出席看起來像沒有同步）。
   日期還是「開 App 那天」的話就跟著換成今天；使用者自己選了別的日期就不動。 */
let __classDateAutoDay = today();
function checkClassDateRollover(){
  const t = today();
  if(t === __classDateAutoDay) return false;
  const prev = __classDateAutoDay;
  __classDateAutoDay = t;
  if(classContext.date !== prev) return false;
  classContext.date = t;
  try{
    if(typeof startClassMode !== "undefined" && startClassMode){
      if(typeof prepareStartClassData === "function") prepareStartClassData();
      renderStartClassMode();
    }else if(currentPage === "classroom" && !document.activeElement?.matches?.("input,textarea,select,[contenteditable]")){
      render();
    }
  }catch(e){ console.warn("換日更新畫面失敗", e); }
  return true;
}
setInterval(checkClassDateRollover, 10000);
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState === "visible") checkClassDateRollover(); });
window.addEventListener("pageshow", checkClassDateRollover);
window.addEventListener("focus", checkClassDateRollover);

function checkScheduleAutoSelect(){
  if(typeof startClassMode !== "undefined" && startClassMode) return;
  if(document.body.classList.contains("start-class-mode")) return;
  if(typeof currentPage !== "undefined" && currentPage !== "classroom") return;
  if(typeof classroomTab !== "undefined" && classroomTab === "notes") return;
  if(classContext.__manualOverride) return;
  const entry = typeof findScheduleEntryAt === "function" ? findScheduleEntryAt() : null;
  if(!entry) return;
  if(entry.schoolId === classContext.schoolId && entry.classId === classContext.classId) return;
  render();
}
setInterval(checkScheduleAutoSelect, 10000);

/* =========================================================
   2026-11-24 學生大頭貼：全系統共用這一份
   以前各個畫面版本（start931、start933、sc939、st106、v1529…）各寫一套，
   現在都改呼叫這裡。照片網址欄位相容舊資料：photoUrl / photo / imageUrl。
   - cls：圖片和沒照片時的框框共用的 class
   - opts.fallback：沒照片或載入失敗時顯示的符號（預設 👤）
   - opts.fallbackClass：沒照片時框框改用的 class（預設同 cls）
   - opts.fallbackStyle：沒照片時框框的額外 style
   ========================================================= */
function studentPhotoUrl(st){
  return String(st?.photoUrl || st?.photo || st?.imageUrl || "").trim();
}
function studentPhotoHtml(st, cls, opts={}){
  const fallback = opts.fallback || "👤";
  const fbClass = opts.fallbackClass || cls;
  const fbStyle = opts.fallbackStyle ? ` style="${escapeHtml(opts.fallbackStyle)}"` : "";
  const url = studentPhotoUrl(st);
  if(!url) return `<div class="${fbClass}"${fbStyle}>${fallback}</div>`;
  const onerr = `<div class=&quot;${fbClass}&quot;${opts.fallbackStyle ? ` style=&quot;${escapeHtml(opts.fallbackStyle)}&quot;` : ""}>${fallback}</div>`;
  if(photoCacheable(url)){
    const blob = photoBlobUrls.get(url);
    if(!blob) queueMicrotask(() => photoResolve(url));
    return `<img class="${cls}" decoding="async" data-pc="${escapeHtml(url)}" src="${blob || PHOTO_BLANK}" alt="${escapeHtml(st?.name || "學生")}" onerror="this.outerHTML='${onerr}'">`;
  }
  return `<img class="${cls}" loading="lazy" decoding="async" src="${escapeHtml(url)}" alt="${escapeHtml(st?.name || "學生")}" onerror="this.outerHTML='${onerr}'">`;
}

/* =========================================================
   學生照片、獎品圖、課堂照片存在這台裝置（2026-12-05）
   ---------------------------------------------------------
   ImgBB 忙不過來時會回一張「imgbb.com service unavailable」的藍色圖（不是載入失敗），
   所以縮圖有時候會變成那張圖。
   - 載入成功過的照片存進瀏覽器的 Cache Storage（bt-student-photos-v1），之後先用這台的
   - ImgBB 的照片網址每次上傳都不一樣、內容不會變，所以存了就一直用，不再重新下載
   - 只存「成功、而且真的是這種圖片」的回應：狀態不是 200、不是圖片、或副檔名和格式對不上（.jpg 卻回 png）
     都不存，先顯示預設圖示，過 20／40／60 秒再試
   - 連不上或瀏覽器不支援：照舊直接載入網址
   - 換了照片之後，舊照片會在開啟後自動清掉
   - 課堂照片只存最近 60 天的課（PHOTO_LESSON_DAYS），超過的會清掉、改回直接載入
   ========================================================= */
const PHOTO_CACHE_NAME = "bt-student-photos-v1";
const PHOTO_BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const photoBlobUrls = new Map();   /* 網址 → 這台裝置的 blob: 網址 */
const photoPending = new Map();
const photoRetry = new Map();
function photoCacheable(url){
  return /^https:\/\//i.test(url || "") && typeof caches !== "undefined" && typeof fetch === "function" && typeof URL.createObjectURL === "function";
}
function photoTypeOk(url, type){
  type = String(type || "").toLowerCase();
  if(!/^image\//.test(type)) return false;
  const ext = (String(url).split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  const want = {jpg:/jpe?g/, jpeg:/jpe?g/, png:/png/, gif:/gif/, webp:/webp/}[ext];
  return !want || want.test(type);
}
function photoApply(url, blobUrl, mode){
  document.querySelectorAll("img[data-pc]").forEach(img => {
    if(img.dataset.pc !== url) return;
    if(blobUrl){ img.classList.remove("pc-broken","pc-wait"); if(img.src !== blobUrl) img.src = blobUrl; }
    else if(mode === "direct"){ if(!img.dataset.pcDirect){ img.dataset.pcDirect = "1"; img.src = url; } }
    else img.src = "data:,";          /* 觸發 onerror → 換成預設圖示 */
  });
}
function photoDone(url, blob){
  const u = URL.createObjectURL(blob);
  photoBlobUrls.set(url, u);
  photoRetry.delete(url);
  photoApply(url, u);
  return u;
}
/* 獎品圖、課堂照片用：回傳 <img> 的 src 等屬性。lazy：捲到附近才下載（課堂照片是 1600px 原圖） */
let photoLazyObserver = null;
const PHOTO_LESSON_DAYS = 60;
/* 課堂照片只存最近 60 天的課（照片大，一張 200–400KB）；更早的照舊直接載入 */
function photoLessonCutoff(){
  const d = new Date(today() + "T00:00:00");
  d.setDate(d.getDate() - PHOTO_LESSON_DAYS);
  return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
}
function photoLessonRecent(date){ return !!date && String(date) >= photoLessonCutoff(); }
function cachedImgAttrs(url, {lazy=false, lessonDate=null}={}){
  url = String(url || "").trim();
  if(!photoCacheable(url) || (lessonDate !== null && !photoLessonRecent(lessonDate))) return `src="${escapeHtml(url)}"${lazy ? ` loading="lazy"` : ""}`;
  const blob = photoBlobUrls.get(url);
  if(!blob){
    if(lazy && typeof IntersectionObserver !== "undefined"){
      queueMicrotask(() => {
        photoLazyObserver = photoLazyObserver || new IntersectionObserver(list => list.forEach(en => {
          if(!en.isIntersecting) return;
          photoLazyObserver.unobserve(en.target);
          photoResolve(en.target.dataset.pc);
        }), {rootMargin:"400px"});
        document.querySelectorAll("img[data-pc-lazy]").forEach(img => {
          if(img.dataset.pc === url && !img.dataset.pcObs){ img.dataset.pcObs = "1"; photoLazyObserver.observe(img); }
        });
      });
    }else queueMicrotask(() => photoResolve(url));
  }
  return `data-pc="${escapeHtml(url)}"${lazy ? " data-pc-lazy" : ""}${lessonDate !== null ? ` data-pc-ph="1"` : ""} src="${blob || PHOTO_BLANK}" onerror="photoImgBroken(this)"`;
}
/* 載不到（ImgBB 回替代圖、連不上）：不顯示藍色圖或破圖；之後重試成功會再出現
   - 獎品圖：先藏起來
   - 課堂照片／學習單：顯示「暫時載不到」，不然看起來像空白的（2026-12-08） */
const PHOTO_WAIT_SVG = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f3efe6"/><text x="160" y="104" font-size="40" text-anchor="middle">⏳</text><text x="160" y="148" font-size="20" font-weight="700" fill="#6b6357" text-anchor="middle" font-family="sans-serif">圖片暫時載不到</text><text x="160" y="178" font-size="15" fill="#8a8173" text-anchor="middle" font-family="sans-serif">圖床忙線中，稍後會自動再試</text></svg>`);
function photoImgBroken(img){
  if(img.dataset.pcPh){ img.classList.add("pc-wait"); if(img.getAttribute("src") !== PHOTO_WAIT_SVG) img.src = PHOTO_WAIT_SVG; return; }
  img.classList.add("pc-broken");
}
function photoRetryCount(url){ return photoRetry.get(url) || 0; }
function photoScheduleRetry(url){
  const n = (photoRetry.get(url) || 0) + 1;
  photoRetry.set(url, n);
  /* 20、40、60 秒後再試；之後每 2 分鐘再試（頁面開著時，最多再 10 次） */
  if(n <= 13) setTimeout(() => { if(!photoBlobUrls.has(url)) photoResolve(url); }, n <= 3 ? 20000 * n : 120000);
}
function photoResolve(url){
  if(photoBlobUrls.has(url)){ photoApply(url, photoBlobUrls.get(url)); return Promise.resolve(photoBlobUrls.get(url)); }
  if(photoPending.has(url)) return photoPending.get(url);
  const p = (async () => {
    let cache = null;
    /* 這台的儲存空間偶爾會卡住：等太久就不用存的，直接下載 */
    const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
    try{
      cache = await within(caches.open(PHOTO_CACHE_NAME), 5000);
      const hit = await within(cache.match(url), 5000);
      if(hit){
        const b = await hit.blob();
        if(b.size && photoTypeOk(url, b.type || hit.headers.get("content-type"))) return photoDone(url, b);
        await cache.delete(url);
      }
    }catch(e){}
    let res;
    try{ res = await fetch(url, {mode:"cors", credentials:"omit"}); }
    catch(e){ photoApply(url, null, "direct"); return null; }
    const type = res.headers.get("content-type") || "";
    if(!res.ok || !photoTypeOk(url, type)){ photoScheduleRetry(url); photoApply(url, null, "fail"); return null; }
    const b = await res.blob();
    if(!b.size){ photoScheduleRetry(url); photoApply(url, null, "fail"); return null; }
    try{ await cache?.put(url, new Response(b, {headers:{"content-type": type}})); }catch(e){}
    return photoDone(url, b);
  })().catch(() => { photoApply(url, null, "direct"); return null; }).finally(() => photoPending.delete(url));
  photoPending.set(url, p);
  return p;
}
/* 換過照片、刪掉的學生：舊照片從這台裝置清掉 */
async function photoCachePrune(){
  if(typeof caches === "undefined") return 0;
  try{
    const keep = new Set([
      ...(state.students || []).map(studentPhotoUrl),
      ...(state.rewards || []).map(r => RewardCore.imageUrl(r)),
      ...(state.lessonImages || []).filter(x => photoLessonRecent(x?.date)).map(x => x?.url)
    ].filter(Boolean).map(u => String(u).trim()));
    if(!(state.students || []).length) return 0;     /* 資料還沒載入時不要清 */
    const cache = await caches.open(PHOTO_CACHE_NAME);
    let n = 0;
    for(const req of await cache.keys()){
      if(!keep.has(req.url)){ await cache.delete(req); n++; }
    }
    return n;
  }catch(e){ return 0; }
}
setTimeout(() => { photoCachePrune(); }, 15000);


/* =========================================================
   2026-11-24 一鍵壓縮舊照片
   以前上傳的大頭貼最大 1200px，載入慢。這裡把每位學生的照片下載下來，
   縮到 400px 再上傳 ImgBB，換成新網址（ImgBB 圖片允許跨站讀取，canvas 可用）。
   - 已經 ≤ 420px 的跳過；失敗的保留原照片並列出名字
   - 原網址存在 student.photoOriginal，萬一要找回來
   - 一次一張依序處理，可以中途停止；換好的會立刻存檔
   ========================================================= */
const PHOTO_COMPRESS_MAX = 400;
let photoCompressJob = null;
function photoCompressField(st){
  return ["photoUrl","photo","imageUrl"].find(k=>String(st?.[k] || "").trim()) || null;
}
function photoCompressLoad(blob){
  return new Promise((resolve,reject)=>{
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = ()=>{ URL.revokeObjectURL(url); resolve(img); };
    img.onerror = ()=>{ URL.revokeObjectURL(url); reject(new Error("圖片無法讀取")); };
    img.src = url;
  });
}
async function photoCompressOne(st){
  const field = photoCompressField(st);
  const src = String(st[field]).trim();
  const res = await fetch(src,{mode:"cors",cache:"no-store"});
  if(!res.ok) throw new Error("下載失敗 " + res.status);
  const img = await photoCompressLoad(await res.blob());
  if(Math.max(img.naturalWidth,img.naturalHeight) <= PHOTO_COMPRESS_MAX + 20) return "small";
  const scale = PHOTO_COMPRESS_MAX / Math.max(img.naturalWidth,img.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const form = new FormData();
  form.append("key", IMGBB_API_KEY);
  form.append("image", canvas.toDataURL("image/jpeg",.85).split(",")[1]);
  const up = await (await fetch("https://api.imgbb.com/1/upload",{method:"POST",body:form})).json();
  if(!up?.success || !up.data?.url) throw new Error(up?.error?.message || "上傳失敗");
  /* 處理中途照片被改掉了就不要蓋 */
  if(String(st[field] || "").trim() !== src) return "changed";
  if(!st.photoOriginal) st.photoOriginal = src;
  st[field] = up.data.url;
  return "done";
}
function photoCompressStatusHtml(){
  const j = photoCompressJob;
  if(!j) return `<span class="small-muted">會處理所有學校、所有班級學生的照片，已經是小張的會自動跳過。</span>`;
  const counts = `已縮小 ${j.done}｜本來就小 ${j.small}｜失敗 ${j.failed.length}`;
  if(j.running) return `<b>處理中 ${j.index}/${j.total}</b>（${escapeHtml(j.current || "")}）｜${counts}　<button class="btn" onclick="photoCompressStop()">停止</button>
    <div class="photo-compress-bar"><span style="width:${j.total ? Math.round(j.index / j.total * 100) : 0}%"></span></div>`;
  return `<b>${j.stopped ? "已停止" : "✅ 完成"}</b>｜${counts}${j.failed.length ? `<div class="small-muted">沒成功的（保留原照片，可以再按一次重試）：${escapeHtml(j.failed.join("、"))}</div>` : ""}`;
}
function photoCompressRefresh(){
  const el = document.getElementById("photoCompressStatus");
  if(el) el.innerHTML = photoCompressStatusHtml();
  const btn = document.getElementById("photoCompressBtn");
  if(btn) btn.disabled = !!photoCompressJob?.running;
}
function photoCompressStop(){ if(photoCompressJob) photoCompressJob.stopped = true; }
async function photoCompressAll(){
  if(photoCompressJob?.running) return;
  const list = ensureArray(state.students).filter(st=>photoCompressField(st));
  if(!list.length) return alert("目前沒有學生有照片。");
  if(!navigator.onLine) return alert("目前沒有網路，請連上網路再試。");
  if(!confirm(`找到 ${list.length} 位學生有照片。\n\n會一張一張下載、縮小到 ${PHOTO_COMPRESS_MAX} 像素，再重新上傳，換成新的照片網址（大約每張 1～3 秒）。\n本來就小的會跳過；過程中可以按「停止」。\n\n完成後記得按「上傳雲端」，別台才會換成新照片。\n\n開始壓縮？`)) return;
  const job = photoCompressJob = {running:true, stopped:false, total:list.length, index:0, done:0, small:0, failed:[], current:""};
  photoCompressRefresh();
  for(const st of list){
    if(job.stopped) break;
    job.index++;
    job.current = st.name || "";
    photoCompressRefresh();
    try{
      const r = await photoCompressOne(st);
      if(r === "done"){
        job.done++;
        try{ saveState(); }catch(e){ console.warn(e); }
      }else if(r === "small") job.small++;
    }catch(err){
      console.warn("photo compress failed", st.name, err);
      job.failed.push(st.name || "未命名");
    }
  }
  job.running = false;
  job.current = "";
  if(job.done){
    try{ saveState(); }catch(e){ console.warn(e); }
    try{ markDirty("壓縮舊照片"); }catch(e){}
    showUploadReminder(`已把 ${job.done} 張照片縮小。記得上傳雲端，別台裝置才會換成新照片。`);
  }
  photoCompressRefresh();
  try{ render(); }catch(e){}
}

function startClassAddXp(studentId,type,xp){
  if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
  const remark = document.getElementById(`startStudentRemark_${studentId}`)?.value?.trim() || "";
  const labelMap = {
    participation:"課堂參與",
    breakthrough:"成長亮點",
    teamwork:"幫助同學"
  };
  state.growthLogs.push({
    id:makeId(),
    studentId,
    type,
    xp:Number(xp)||0,
    feedback: remark || `開始上課快速紀錄：${labelMap[type] || type}`,
    date:localIsoLikeString()
  });
  markDirty?.("開始上課快速XP");
  saveState();
  showToast(`已新增 XP +${xp}`);
  renderStartClassMode();
}

function startClassStudentXp(studentId){
  return typeof growthXpTotal === "function" ? growthXpTotal(studentId) : 0;
}


/* =========================================================
   V7.3.2 START CLASS FORMAL ENTRY
   ========================================================= */
function ensureStartClassEntryButton(){
  /* v7.3.3：開始上課入口只保留左上主按鈕，避免重複入口。 */
}


/* =========================================================
   REWARD CLEAN CORE V7.5
   ---------------------------------------------------------
   統一處理：
   - 分類
   - 效期折扣
   - 圖片
   - 商店
   - 兌換
   - 兌換紀錄
   ========================================================= */
let rewardTabMode = "shop";
let currentRewardCategoryId = "all";
var rewardRedeemContext = window.rewardRedeemContext || {schoolId:"", classId:"", studentId:""};
window.rewardRedeemContext = rewardRedeemContext;

const RewardCore = {
  defaultCategories(){
    return [
      {id:"cat_snack", name:"零食區"},
      {id:"cat_toy", name:"玩具區"},
      {id:"cat_stationery", name:"文具區"}
    ];
  },

  defaultDiscount(){
    return {twoWeeksDays:14, twoWeeksRate:0.75, oneWeekDays:7, oneWeekRate:0.5};
  },

  ensure(){
    if(!Array.isArray(state.rewards)) state.rewards = [];
    if(!Array.isArray(state.rewardCategories) || !state.rewardCategories.length){
      state.rewardCategories = this.defaultCategories();
    }
    if(!state.rewardDiscountSettings){
      state.rewardDiscountSettings = this.defaultDiscount();
    }
    state.rewards.forEach(r=>{
      if(!r.id) r.id = makeId();
      if(r.name === undefined) r.name = "未命名獎品";
      if(r.categoryId === undefined) r.categoryId = "";
      if(r.expiryDate === undefined) r.expiryDate = "";
      if(r.stock === undefined) r.stock = 0;
      if(r.cost === undefined && r.price !== undefined) r.cost = r.price;
      if(r.cost === undefined) r.cost = 0;
      if(r.imageUrl === undefined) r.imageUrl = r.imgUrl || r.image || r.photoUrl || r.photo || "";
    });
    if(!Array.isArray(state.redeemLogs)) state.redeemLogs = [];
  },

  imageUrl(reward){
    return reward?.imageUrl || reward?.imgUrl || reward?.image || reward?.photoUrl || reward?.photo || "";
  },

  setImage(rewardId,url){
    const r = state.rewards.find(x=>x.id===rewardId);
    if(!r) return;
    r.imageUrl = url;
    r.imgUrl = url;
    r.image = url;
    saveState();
    markDirty?.("修改獎品圖片");
    renderRewards();
  },

  daysUntilExpiry(reward){
    if(!reward?.expiryDate) return null;
    const now = new Date(today() + "T00:00:00");
    const end = new Date(reward.expiryDate + "T00:00:00");
    const diff = Math.ceil((end - now) / (1000*60*60*24));
    return Number.isNaN(diff) ? null : diff;
  },

  discountInfo(reward){
    this.ensure();
    const days = this.daysUntilExpiry(reward);
    const s = state.rewardDiscountSettings || this.defaultDiscount();
    const original = Number(reward?.cost ?? reward?.price ?? 0) || 0;

    if(days === null || days < 0) return {price:original, original, rate:1, label:"", days};

    if(days <= Number(s.oneWeekDays || 7)){
      const rate = Number(s.oneWeekRate || 0.5);
      return {price:Math.round(original * rate), original, rate, label:`${Math.round(rate*100)}折`, days};
    }

    if(days <= Number(s.twoWeeksDays || 14)){
      const rate = Number(s.twoWeeksRate || 0.75);
      return {price:Math.round(original * rate), original, rate, label:`${Math.round(rate*100)}折`, days};
    }

    return {price:original, original, rate:1, label:"", days};
  },

  categoryName(id){
    this.ensure();
    return state.rewardCategories.find(c=>c.id===id)?.name || "未分類";
  },

  filteredRewards(){
    this.ensure();
    if(currentRewardCategoryId === "all") return state.rewards;
    if(currentRewardCategoryId === "uncat") return state.rewards.filter(r=>!r.categoryId);
    return state.rewards.filter(r=>r.categoryId === currentRewardCategoryId);
  },

  selectedSchoolId(){
    if(rewardRedeemContext.schoolId) return rewardRedeemContext.schoolId;
    return classContext?.schoolId || activeSchools()[0]?.id || "";
  },

  selectedClassId(){
    if(rewardRedeemContext.classId) return rewardRedeemContext.classId;
    const sid = this.selectedSchoolId();
    return classContext?.classId || activeClasses().find(c=>c.schoolId===sid)?.id || activeClasses()[0]?.id || "";
  },

  selectedStudentId(){
    if(rewardRedeemContext.studentId) return rewardRedeemContext.studentId;
    const cid = this.selectedClassId();
    if(typeof rewardShopOrderedStudents === "function") return rewardShopOrderedStudents(cid)[0]?.student.id || "";
    return studentsByClass(cid)[0]?.id || "";
  },

  setRedeemContext(field,value){
    rewardRedeemContext[field] = value;
    if(field === "schoolId"){
      const cls = activeClasses().find(c=>c.schoolId===value);
      rewardRedeemContext.classId = cls?.id || "";
      rewardRedeemContext.studentId = "";
    }
    if(field === "classId"){
      rewardRedeemContext.studentId = "";
    }
    window.rewardRedeemContext = rewardRedeemContext;
    renderRewards();
  },

  studentPoints(studentId){
    if(typeof studentPoints === "function") return Number(studentPoints(studentId)) || 0;
    if(typeof getStudentPoints === "function") return Number(getStudentPoints(studentId)) || 0;

    const earned = (state.pointLogs || [])
      .filter(l=>l.studentId===studentId)
      .reduce((sum,l)=>sum+(Number(l.points ?? l.amount ?? 0)||0),0);

    const spent = (state.redeemLogs || [])
      .filter(l=>l.studentId===studentId)
      .reduce((sum,l)=>sum+(Number(l.cost ?? l.points ?? 0)||0),0);

    return earned - spent;
  },

  canRedeem(reward){
    const sid = this.selectedStudentId();
    const price = this.discountInfo(reward).price;
    return Boolean(sid) && this.studentPoints(sid) >= price && Number(reward.stock ?? 0) > 0;
  },

  redeem(rewardId){
    this.ensure();
    const reward = state.rewards.find(r=>r.id===rewardId);
    const studentId = this.selectedStudentId();
    if(!reward || !studentId) return alert("請先選擇學生。");

    const info = this.discountInfo(reward);
    const price = info.price;
    const points = this.studentPoints(studentId);
    const student = findById(state.students, studentId);

    if(Number(reward.stock ?? 0) <= 0) return alert("庫存不足，無法兌換。");
    if(points < price) return alert(`點數不足，目前 ${points} 點，需要 ${price} 點。`);

    if(!confirm(`確定讓「${student?.name || "學生"}」兌換「${reward.name}」？\n將扣除 ${price} 點。`)) return;

    state.redeemLogs.push({
      id:makeId(),
      studentId,
      rewardId,
      rewardName:reward.name,
      cost:price,
      originalCost:Number(reward.cost ?? reward.price ?? 0)||0,
      date:localIsoLikeString(),
      categoryId:reward.categoryId || "",
      discountLabel:info.label || ""
    });

    reward.stock = Math.max(0, Number(reward.stock ?? 0) - 1);
    saveState();
    markDirty?.("獎品兌換");
    showToast("兌換完成");
    renderRewards();
  },

  cancelRedeem(logId){
    this.ensure();
    const log = state.redeemLogs.find(x=>x.id===logId);
    if(!log) return alert("找不到這筆兌換紀錄。");
    const studentName = findById(state.students || [], log.studentId)?.name || "未知學生";

    if(!confirm(`確定取消「${studentName}」兌換「${log.rewardName || "獎品"}」？\n會移除這筆扣點紀錄，並嘗試把庫存加回。`)) return;

    const reward = state.rewards.find(r=>r.id===log.rewardId);
    if(reward) reward.stock = Number(reward.stock || 0) + 1;

    state.redeemLogs = state.redeemLogs.filter(x=>x.id!==logId);
    saveState();
    markDirty?.("取消獎品兌換");
    showToast("已取消兌換");
    renderRewards();
  }
};

/* Compatibility wrappers：避免舊按鈕或資料呼叫失效 */
function rewardStudentPoints(id){ return RewardCore.studentPoints(id); }

function addRewardCategory(){
  RewardCore.ensure();
  const name = prompt("請輸入分類名稱，例如：零食區、玩具區");
  if(!name) return;
  state.rewardCategories.push({id:makeId(), name:name.trim()});
  saveState();
  markDirty?.("新增獎品分類");
  renderRewards();
}

function updateRewardCategory(id,value){
  RewardCore.ensure();
  const c = state.rewardCategories.find(x=>x.id===id);
  if(!c) return;
  c.name = value;
  saveState();
  markDirty?.("修改獎品分類");
}

function deleteRewardCategory(id){
  RewardCore.ensure();
  const c = state.rewardCategories.find(x=>x.id===id);
  if(!c) return;
  if(!confirm(`確定刪除分類「${c.name}」？分類內獎品會改成未分類。`)) return;
  state.rewards.forEach(r=>{ if(r.categoryId===id) r.categoryId=""; });
  state.rewardCategories = state.rewardCategories.filter(x=>x.id!==id);
  if(currentRewardCategoryId === id) currentRewardCategoryId = "all";
  saveState();
  markDirty?.("刪除獎品分類");
  renderRewards();
}

function updateRewardDiscountSetting(field,value){
  RewardCore.ensure();
  if(field.includes("Rate")) state.rewardDiscountSettings[field] = Number(value) / 100;
  else state.rewardDiscountSettings[field] = Number(value);
  saveState();
  markDirty?.("修改獎品折扣設定");
}

function addRewardV74(){
  RewardCore.ensure();
  state.rewards.unshift({
    id:makeId(),
    name:"新獎品",
    cost:10,
    stock:1,
    categoryId: currentRewardCategoryId && !["all","uncat"].includes(currentRewardCategoryId) ? currentRewardCategoryId : "",
    expiryDate:"",
    imageUrl:"",
    imgUrl:"",
    image:"",
    createdAt:localIsoLikeString()
  });
  saveState();
  markDirty?.("新增獎品");
  renderRewards();
}

function updateRewardV74(id,field,value){
  RewardCore.ensure();
  const r = state.rewards.find(x=>x.id===id);
  if(!r) return;
  if(field==="cost" || field==="price" || field==="stock") r[field] = Number(value)||0;
  else r[field] = value;
  saveState();
  markDirty?.("修改獎品");
}

function deleteRewardV74(id){
  RewardCore.ensure();
  const r = state.rewards.find(x=>x.id===id);
  if(!r) return;
  if(!confirm(`刪除獎品「${r.name}」？`)) return;
  state.rewards = state.rewards.filter(x=>x.id!==id);
  saveState();
  markDirty?.("刪除獎品");
  renderRewards();
}

function updateRewardImageAll(id,value){
  const r = state.rewards.find(x=>x.id===id);
  if(!r) return;
  r.imageUrl = value;
  r.imgUrl = value;
  r.image = value;
  saveState();
  markDirty?.("修改獎品圖片");
}


function rewardImageFileToDataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleRewardImageFile(id,input){
  const file = input.files?.[0];
  if(!file) return;

  try{
    if(typeof uploadImageToImgBB === "function"){
      const url = await uploadImageToImgBB(file);
      if(url) return RewardCore.setImage(id,url);
    }

    if(typeof uploadToImgBB === "function"){
      const url = await uploadToImgBB(file);
      if(url) return RewardCore.setImage(id,url);
    }

    const dataUrl = await rewardImageFileToDataUrl(file);
    RewardCore.setImage(id,dataUrl);
  }catch(err){
    console.error("handleRewardImageFile failed", err);
    alert("圖片讀取失敗，請再試一次。");
  }finally{
    input.value = "";
  }
}

function renderRewardPriceForShop(r){
  const d = RewardCore.discountInfo(r);
  if(d.rate < 1){
    return `<span class="reward-price-original">${d.original}</span><span class="reward-price-sale">${d.price}</span><span class="reward-discount-badge">${escapeHtml(d.label)}</span>`;
  }
  return `<b>${d.price}</b>`;
}

function renderRewardExpiryAdmin(r){
  const d = RewardCore.discountInfo(r);
  if(!r.expiryDate) return `<div class="small-muted">未設定食用期限</div>`;
  if(d.days < 0) return `<div class="reward-expiry-note">⚠️ 已過期 ${Math.abs(d.days)} 天｜${escapeHtml(r.expiryDate)}</div>`;
  if(d.rate < 1) return `<div class="reward-expiry-note">⏰ 距期限 ${d.days} 天，自動 ${escapeHtml(d.label)}｜${escapeHtml(r.expiryDate)}</div>`;
  return `<div class="small-muted">期限：${escapeHtml(r.expiryDate)}｜剩 ${d.days} 天</div>`;
}

function rewardLogStudentName(studentId){
  return findById(state.students || [], studentId)?.name || "未知學生";
}

function rewardLogClassNameByStudent(studentId){
  const list = classesOfStudent(studentId, true);
  if(!list.length) return "未指定學校｜未指定課程";
  const cur = typeof classContext !== "undefined" ? list.find(c => c.id === classContext?.classId) : null;
  return (cur ? [cur, ...list.filter(c => c !== cur)] : list).map(classLabelWithSchool).join("、");
}

function renderRewards(){
  RewardCore.ensure();
  const categories = state.rewardCategories || [];
  const rewards = RewardCore.filteredRewards();

  document.getElementById("app").innerHTML = `
    <section class="card reward-tabs-card">
      <div class="tabs reward-main-tabs">
        <button class="${rewardTabMode==='shop'?'active':''}" onclick="rewardTabMode='shop'; renderRewards()">🛒 兌換獎品</button>
        <button class="${rewardTabMode==='admin'?'active':''}" onclick="rewardTabMode='admin'; renderRewards()">🧑‍🏫 獎品管理</button>
        <button class="${rewardTabMode==='settings'?'active':''}" onclick="rewardTabMode='settings'; renderRewards()">🏷️ 分類與折扣</button>
        <button class="${rewardTabMode==='logs'?'active':''}" onclick="rewardTabMode='logs'; renderRewards()">📒 兌換紀錄</button>
      </div>
    </section>
    ${rewardTabMode === "shop" ? renderRewardShopV75(rewards,categories) : ""}
    ${rewardTabMode === "admin" ? renderRewardAdminV75(rewards,categories) : ""}
    ${rewardTabMode === "settings" ? renderRewardSettingsV75(categories) : ""}
    ${rewardTabMode === "logs" ? renderRewardLogsV75() : ""}
  `;
}

function renderRewardCategoryTabsV75(categories){
  return `
    <div class="reward-shop-tabs">
      <button class="${currentRewardCategoryId==='all'?'active':''}" onclick="currentRewardCategoryId='all'; renderRewards()">全部</button>
      ${categories.map(c=>`<button class="${currentRewardCategoryId===c.id?'active':''}" onclick="currentRewardCategoryId='${c.id}'; renderRewards()">${escapeHtml(c.name)}</button>`).join("")}
      <button class="${currentRewardCategoryId==='uncat'?'active':''}" onclick="currentRewardCategoryId='uncat'; renderRewards()">未分類</button>
    </div>
  `;
}

/* 兌換區學生排序（2026-11-30）：座號／點數多的先／考試成績高的先（不用切到考試成績頁）
   值存在這台裝置：seat | points | latest（最近一次考試，有新考試會自動跟上）| exam:<id> | summary（學期總成績）
   沒有成績、缺考的排在最後（照座號）；同分同名次 */
let rewardShopSort = (()=>{ try{ return localStorage.getItem("bt_reward_sort") || "seat"; }catch(e){ return "seat"; } })();
/* 成績排序依哪一項：total 總分｜written 紙筆｜practical 第二項（術科或平時，看班級設定） */
let rewardShopSortField = (()=>{ try{ const v = localStorage.getItem("bt_reward_sort_field"); return ["total","written","practical"].includes(v) ? v : "total"; }catch(e){ return "total"; } })();
function rewardShopSetSortField(v){
  rewardShopSortField = ["total","written","practical"].includes(v) ? v : "total";
  try{ localStorage.setItem("bt_reward_sort_field", rewardShopSortField); }catch(e){}
  rewardShopSetSort(rewardShopSort);
}
function rewardShopFieldName(classId,field){
  if(field === "written") return "紙筆";
  if(field === "practical") return findById(state.classes,classId)?.scoreSecondKind === "regular" ? "平時" : "術科";
  return "總分";
}
function rewardShopSetSort(v){
  rewardShopSort = v || "seat";
  try{ localStorage.setItem("bt_reward_sort", rewardShopSort); }catch(e){}
  const first = rewardShopOrderedStudents(RewardCore.selectedClassId())[0];
  rewardRedeemContext.studentId = first?.student.id || "";
  window.rewardRedeemContext = rewardRedeemContext;
  renderRewards();
}
/* 這個班有登記成績的考試：取最近一個學期（有考試的）那學期的考試 */
function rewardShopScoreScope(classId){
  const cls = findById(state.classes, classId);
  if(!cls) return {termId:"", exams:[]};
  const recs = ensureArray(state.scoreRecords).filter(r=>r.classId===classId && (typeof r.written==="number" || typeof r.practical==="number"));
  const used = new Set(recs.map(r=>r.examId));
  const all = ensureArray(state.scoreExams).filter(e=>e.schoolId===cls.schoolId && used.has(e.id));
  if(!all.length) return {termId:"", exams:[]};
  const termId = all.map(e=>String(e.termId||"")).sort().pop();
  const exams = all.filter(e=>String(e.termId||"")===termId).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
  return {termId, exams};
}
/* 借用考試成績的計算（同一套名次規則），算完把考試成績頁的選擇還原 */
function rewardShopWithScoreContext(classId,termId,fn){
  const cls = findById(state.classes, classId);
  const keep = {termId:scoreContext.termId, schoolId:scoreContext.schoolId, classId:scoreContext.classId};
  try{
    scoreContext.termId = termId; scoreContext.schoolId = cls?.schoolId || null; scoreContext.classId = classId;
    return fn();
  }finally{ Object.assign(scoreContext, keep); }
}
/* 回傳 [{student, rank, score, label}]，label 例如「期末考」「學期總成績」 */
function rewardShopOrderedStudents(classId){
  const students = studentsByClass(classId);
  const plain = students.map(student=>({student, rank:null, score:null}));
  const mode = rewardShopSort;
  if(mode === "points"){
    return plain.slice().sort((a,b)=>RewardCore.studentPoints(b.student.id)-RewardCore.studentPoints(a.student.id));
  }
  if(mode !== "latest" && mode !== "summary" && !mode.startsWith("exam:")) return plain;
  const {termId, exams} = rewardShopScoreScope(classId);
  if(!exams.length) return plain;
  const f = rewardShopSortField;
  let rows, label;
  if(mode === "summary"){
    const res = rewardShopWithScoreContext(classId, termId, ()=>scoreSummaryRows());
    rows = res.rows.map(r=>({student:r.student, score:r[f], rank:r[f+"Rank"]}));
    label = "學期總成績";
  }else{
    const exam = mode === "latest" ? exams[exams.length-1] : exams.find(e=>"exam:"+e.id === mode);
    if(!exam) return plain;
    rows = rewardShopWithScoreContext(classId, termId, ()=>scoreExamRows(exam)).map(r=>({student:r.student, score:r[f], rank:r[f+"Rank"]}));
    label = exam.name;
  }
  if(f !== "total") label += " " + rewardShopFieldName(classId, f);
  rows.forEach(r=>r.label = label);
  return rows.slice().sort((a,b)=>(a.rank ?? 9999)-(b.rank ?? 9999));
}
function rewardShopNextStudent(){
  const list = rewardShopOrderedStudents(RewardCore.selectedClassId());
  const i = list.findIndex(x=>x.student.id===RewardCore.selectedStudentId());
  const next = list[i+1];
  if(!next){ showToast?.("已經是最後一位"); return; }
  RewardCore.setRedeemContext("studentId", next.student.id);
  setTimeout(()=>document.querySelector(`.reward-student-chip[data-sid="${next.student.id}"]`)?.scrollIntoView({block:"nearest"}),30);
}
function rewardShopSortHtml(classId){
  const {exams} = rewardShopScoreScope(classId);
  const latest = exams[exams.length-1];
  const opts = [["seat","座號"],["points","點數多的先"]];
  if(exams.length){
    opts.push(["latest",`成績高的先：最近一次（${latest.name}）`]);
    exams.forEach(e=>opts.push(["exam:"+e.id,`成績高的先：${e.name}`]));
    opts.push(["summary","成績高的先：學期總成績"]);
  }
  const cur = opts.some(o=>o[0]===rewardShopSort) ? rewardShopSort : "seat";
  const byScore = exams.length && cur !== "seat" && cur !== "points";
  return `<label class="reward-sort">排序
    <select aria-label="學生排序" onchange="rewardShopSetSort(this.value)">
      ${opts.map(([v,t])=>`<option value="${escapeHtml(v)}" ${v===cur?"selected":""}>${escapeHtml(t)}</option>`).join("")}
    </select></label>${byScore ? `<select class="reward-sort-field" aria-label="依哪一項成績" onchange="rewardShopSetSortField(this.value)">
      ${["total","written","practical"].map(v=>`<option value="${v}" ${v===rewardShopSortField?"selected":""}>${rewardShopFieldName(classId,v)}</option>`).join("")}
    </select>` : ""}${exams.length ? "" : `<span class="small-muted">這個班還沒有考試成績，登記後就能依成績排序。</span>`}`;
}

function renderRewardShopV75(rewards,categories){
  const schoolId = RewardCore.selectedSchoolId();
  const classId = RewardCore.selectedClassId();
  const studentId = RewardCore.selectedStudentId();
  const schoolOptions = activeSchools();
  const classOptions = activeClasses().filter(c=>!schoolId || c.schoolId===schoolId);
  const ordered = rewardShopOrderedStudents(classId);
  const scoreMode = ordered.some(x=>x.label);
  const curIndex = ordered.findIndex(x=>x.student.id===studentId);
  const curRow = ordered[curIndex];
  const student = findById(state.students, studentId);
  const points = studentId ? RewardCore.studentPoints(studentId) : 0;
  const cap = studentId ? unlockCap(studentId, classId) : {on:false};

  return `
    <section class="card reward-shop">
      <div class="reward-shop-head">
        <h3>🛒 兌換獎品</h3>
        <div class="reward-shop-scope">
          <select aria-label="學校" onchange="RewardCore.setRedeemContext('schoolId',this.value)">
            ${schoolOptions.map(s=>`<option value="${s.id}" ${schoolId===s.id?'selected':''}>${escapeHtml(s.name)}</option>`).join("")}
          </select>
          <select aria-label="課程／班級" onchange="RewardCore.setRedeemContext('classId',this.value)">
            ${classOptions.map(c=>`<option value="${c.id}" ${classId===c.id?'selected':''}>${escapeHtml(c.name)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="reward-step-row"><div class="reward-step">① 點選學生</div><div class="reward-sort-wrap">${rewardShopSortHtml(classId)}</div></div>
      <div class="reward-student-chips">
        ${ordered.length ? ordered.map(({student:st,rank,score})=>`<button type="button" class="reward-student-chip ${st.id===studentId?'active':''}" data-sid="${st.id}" onclick="RewardCore.setRedeemContext('studentId','${st.id}')"><b>${escapeHtml(st.name)}</b><span>${RewardCore.studentPoints(st.id)} 點</span>${scoreMode ? `<em class="reward-chip-rank">${rank ? `${scoreRankText(rank)}｜${score} 分` : "沒有成績"}</em>` : ""}</button>`).join("") : `<div class="note">這個課程目前沒有學生。</div>`}
      </div>
      ${student ? `<div class="reward-current"><span>🧑‍🎓 <b>${escapeHtml(student.name)}</b></span>${curRow?.rank ? `<span class="reward-current-rank">${escapeHtml(curRow.label)} 第 ${curRow.rank} 名（${curRow.score} 分）</span>` : ""}<span class="reward-student-points">目前點數：${points}</span>${cap.on ? `<span class="reward-unlock ${cap.blocked ? "is-blocked" : ""}">🎯 ${escapeHtml(unlockCapText(cap))}</span>` : ""}${ordered.length > 1 ? `<button type="button" class="btn reward-next" onclick="rewardShopNextStudent()" ${curIndex >= ordered.length-1 ? "disabled" : ""}>下一位 ▶</button>` : ""}</div>` : ""}
      <div class="reward-step">② 選獎品</div>
      ${renderRewardCategoryTabsV75(categories)}
      <div class="reward-shop-grid">
        ${rewards.length ? rewards.map(r=>{
          const can = RewardCore.canRedeem(r);
          const price = RewardCore.discountInfo(r).price;
          const stock = Number(r.stock ?? 0);
          const why = !student ? "請先選學生" : stock <= 0 ? "已經換完了" : points < price ? `還差 ${price - points} 點` : "";
          const locked = !!student && !prizeUnlocked(cap, r);
          const need = locked ? prizeNeedScore(cap, r) : null;
          return `
            <div class="reward-shop-card ${can && !locked ? "" : "is-off"} ${locked ? "is-locked" : ""}" data-rid="${r.id}">
              ${RewardCore.imageUrl(r) ? `<img class="reward-shop-img" ${cachedImgAttrs(RewardCore.imageUrl(r))} alt="">` : `<div class="reward-shop-img reward-shop-noimg">🎁</div>`}
              <div class="reward-card-body">
                <div class="reward-card-name">${escapeHtml(r.name || "未命名獎品")}</div>
                <div class="reward-card-price">${renderRewardPriceForShop(r)}<small> 點</small></div>
                <div class="reward-card-stock">剩 ${stock} 個</div>
              </div>
              ${locked
                ? `<button class="reward-redeem-button cannot reward-lock" disabled>🔒 ${need !== null ? `成績 ${need} 分可換` : "還沒解鎖"}</button>${can ? `<button type="button" class="reward-special" onclick="gradeRedeem('${r.id}',true)">特別開放</button>` : ""}`
                : can
                ? `<button class="reward-redeem-button can" onclick="gradeRedeem('${r.id}')">兌換</button>`
                : `<button class="reward-redeem-button cannot" disabled>${escapeHtml(why)}</button>`}
            </div>
          `;
        }).join("") : `<div class="note">這個分類目前沒有獎品。</div>`}
      </div>
    </section>
  `;
}

let rewardAdminOpenId = null;
function toggleRewardAdminDetail(id){
  rewardAdminOpenId = rewardAdminOpenId === id ? null : id;
  renderRewards();
}
function addRewardAndOpen(){
  const before = new Set((state.rewards || []).map(r=>r.id));
  addRewardV74();
  const added = (state.rewards || []).find(r=>!before.has(r.id));
  if(added){ rewardAdminOpenId = added.id; renderRewards(); setTimeout(()=>{ const el = document.querySelector(`.reward-admin-row[data-rid="${added.id}"] input`); el?.focus(); el?.select?.(); }, 50); }
}
function rewardExpiryBadge(r){
  if(!r.expiryDate) return "";
  const d = RewardCore.discountInfo(r);
  if(d.days < 0) return `<span class="reward-badge bad">⚠️ 已過期</span>`;
  if(d.rate < 1) return `<span class="reward-badge warn">⏰ ${escapeHtml(d.label)}</span>`;
  return `<span class="reward-badge">期限 ${escapeHtml(r.expiryDate.slice(5).replace("-","/"))}</span>`;
}
function renderRewardAdminV75(rewards,categories){
  return `
    <section class="card">
      <div class="reward-admin-head">
        <h3>🧑‍🏫 獎品管理</h3>
        <button class="btn primary" onclick="addRewardAndOpen()">＋ 新增獎品</button>
      </div>
      <div class="small-muted">名稱、點數、庫存、分類可以直接改，會自動儲存。期限、圖片和刪除在「✏️ 更多」裡。期限只有老師看得到。</div>
      ${renderRewardCategoryTabsV75(categories)}
      <div class="reward-admin-table">
        ${rewards.length ? `<div class="reward-admin-row reward-admin-header" aria-hidden="true"><span></span><span>獎品名稱</span><span>點數</span><span>庫存</span><span>分類</span><span></span></div>` : ""}
        ${rewards.length ? rewards.map(r=>{
          const open = rewardAdminOpenId === r.id;
          return `
          <div class="reward-admin-item ${open ? "open" : ""}">
            <div class="reward-admin-row" data-rid="${r.id}">
              ${RewardCore.imageUrl(r) ? `<img class="reward-admin-thumb" ${cachedImgAttrs(RewardCore.imageUrl(r))} alt="">` : `<div class="reward-admin-thumb">🎁</div>`}
              <span class="reward-admin-namecell"><input aria-label="獎品名稱" value="${escapeHtml(r.name || "")}" oninput="updateRewardV74('${r.id}','name',this.value)">${rewardExpiryBadge(r)}</span>
              <input aria-label="點數" type="number" inputmode="numeric" value="${Number(r.cost ?? r.price ?? 0)}" oninput="updateRewardV74('${r.id}','cost',this.value)">
              <input aria-label="庫存" type="number" inputmode="numeric" value="${Number(r.stock ?? 0)}" oninput="updateRewardV74('${r.id}','stock',this.value)">
              <select aria-label="分類" onchange="updateRewardV74('${r.id}','categoryId',this.value); renderRewards()">
                <option value="" ${!r.categoryId?'selected':''}>未分類</option>
                ${categories.map(c=>`<option value="${c.id}" ${r.categoryId===c.id?'selected':''}>${escapeHtml(c.name)}</option>`).join("")}
              </select>
              <button class="btn reward-more-btn" onclick="toggleRewardAdminDetail('${r.id}')">${open ? "收起" : "✏️ 更多"}</button>
            </div>
            ${open ? `
            <div class="reward-admin-detail">
              <div class="reward-admin-field">
                <label>食用期限／有效期限（學生看不到）</label>
                <input type="date" value="${escapeHtml(r.expiryDate || "")}" onchange="updateRewardV74('${r.id}','expiryDate',this.value); renderRewards()">
                ${renderRewardExpiryAdmin(r)}
              </div>
              <div class="reward-admin-field">
                <label>圖片</label>
                <div class="reward-image-actions">
                  <label class="btn gold">📷 拍照／選擇圖片<input type="file" accept="image/*" capture="environment" onchange="handleRewardImageFile('${r.id}',this)"></label>
                  <label class="btn">🖼️ 從相簿選圖<input type="file" accept="image/*" onchange="handleRewardImageFile('${r.id}',this)"></label>
                </div>
                <input value="${escapeHtml(RewardCore.imageUrl(r))}" placeholder="或貼上圖片網址" oninput="updateRewardImageAll('${r.id}',this.value)">
              </div>
              <div class="reward-admin-detail-actions">
                <button class="btn red" onclick="deleteRewardV74('${r.id}')">刪除這個獎品</button>
              </div>
            </div>` : ""}
          </div>`;
        }).join("") : `<div class="note">這個分類目前沒有獎品。按「＋ 新增獎品」開始。</div>`}
      </div>
    </section>
  `;
}

function renderRewardSettingsV75(categories){
  const s = state.rewardDiscountSettings;
  return `
    <div class="reward-admin-grid">
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <h3>🏷️ 分類管理</h3>
          <button class="btn primary" onclick="addRewardCategory()">＋ 新增分類</button>
        </div>
        ${categories.length ? categories.map(c=>`
          <div class="reward-category-card">
            <input value="${escapeHtml(c.name)}" oninput="updateRewardCategory('${c.id}',this.value)">
            <button class="btn red" onclick="deleteRewardCategory('${c.id}')">刪除</button>
          </div>
        `).join("") : `<div class="note">尚未建立分類。</div>`}
      </section>

      <section class="card">
        <h3>⏰ 效期折扣設定</h3>
        <div class="note">折扣會套用在商店價格，計算到個位數；食用期限只在老師管理端顯示。</div>
        <div class="reward-settings-row"><label>前幾天啟用第一段折扣</label><input type="number" value="${Number(s.twoWeeksDays || 14)}" onchange="updateRewardDiscountSetting('twoWeeksDays',this.value)"></div>
        <div class="reward-settings-row"><label>第一段折扣百分比（預設75）</label><input type="number" value="${Math.round(Number(s.twoWeeksRate || 0.75)*100)}" onchange="updateRewardDiscountSetting('twoWeeksRate',this.value)"></div>
        <div class="reward-settings-row"><label>前幾天啟用第二段折扣</label><input type="number" value="${Number(s.oneWeekDays || 7)}" onchange="updateRewardDiscountSetting('oneWeekDays',this.value)"></div>
        <div class="reward-settings-row"><label>第二段折扣百分比（預設50）</label><input type="number" value="${Math.round(Number(s.oneWeekRate || 0.5)*100)}" onchange="updateRewardDiscountSetting('oneWeekRate',this.value)"></div>
      </section>
    </div>
  `;
}

/* 找出「當時沒扣到點」的兌換紀錄（只讀，不改資料）。
   有扣點的兌換一定會留下一筆「兌換：獎品名」的負點數紀錄；「取消兌換：獎品名」的加點紀錄會抵掉一筆。
   兌換紀錄配不到這種點數紀錄，就是修正前沒扣到點的。 */
function redeemDeductionAudit(){
  const key = (sid, name, cost) => `${sid}|${String(name || "").trim()}|${Math.abs(Number(cost) || 0)}`;
  const t = d => { const v = Date.parse(String(d || "").replace(" ", "T")); return Number.isFinite(v) ? v : 0; };
  const pool = new Map();
  const pls = [...(state.pointLogs || [])].sort((a,b)=>t(a.date)-t(b.date));
  for(const l of pls){
    const reason = String(l.reason || "");
    const amt = Number(l.amount ?? l.points ?? 0) || 0;
    let m;
    if(amt < 0 && (m = reason.match(/^兌換：(.*)$/))){
      const k = key(l.studentId, m[1], amt);
      if(!pool.has(k)) pool.set(k, []);
      pool.get(k).push(t(l.date));
    }else if(amt > 0 && (m = reason.match(/^取消兌換：(.*)$/))){
      const list = pool.get(key(l.studentId, m[1], amt));
      if(list && list.length) list.pop();
    }
  }
  /* 每筆兌換配時間最接近的扣點紀錄 */
  const take = log => {
    const list = pool.get(key(log.studentId, log.rewardName, log.cost ?? log.points));
    if(!list || !list.length) return false;
    const lt = t(log.date);
    let best = 0;
    list.forEach((v,i)=>{ if(Math.abs(v-lt) < Math.abs(list[best]-lt)) best = i; });
    list.splice(best, 1); return true;
  };
  const logs = [...(state.redeemLogs || [])].sort((a,b)=>t(a.date)-t(b.date));
  logs.filter(l => l.deducted && !l.backfilled).forEach(take);
  const undeducted = logs.filter(l => !l.deducted && !take(l));
  const byStudent = new Map();
  for(const log of undeducted){
    if(!byStudent.has(log.studentId)) byStudent.set(log.studentId, {studentId:log.studentId, logs:[], total:0});
    const g = byStudent.get(log.studentId);
    g.logs.push(log); g.total += Number(log.cost ?? log.points ?? 0) || 0;
  }
  return {
    undeducted,
    ids:new Set(undeducted.map(l=>l.id)),
    students:[...byStudent.values()].sort((a,b)=>b.total-a.total),
    total:undeducted.reduce((s,l)=>s+(Number(l.cost ?? l.points ?? 0)||0),0)
  };
}

function renderRedeemAuditV75(audit){
  if(!audit.undeducted.length) return "";
  return `
    <section class="card redeem-audit">
      <h3>⚠️ 修正前沒扣到點的兌換</h3>
      <div class="note">之前兌換獎品時，系統只寫了紀錄、沒有扣學生點數。下面列出這些兌換（共 ${audit.students.length} 位學生、${audit.undeducted.length} 筆、${audit.total} 點）。如果你已經手動扣過，就不用再處理。<b>按下「全部補扣」之前不會改任何點數。</b></div>
      <div class="redeem-audit-actions"><button class="btn red" onclick="redeemBackfillAll()">全部補扣（${audit.total} 點）</button></div>
      <div class="redeem-audit-list">
        ${audit.students.map(g=>`
          <div class="redeem-audit-student">
            <div class="redeem-audit-head">
              <b>${escapeHtml(rewardLogStudentName(g.studentId))}</b>
              <span>${escapeHtml(rewardLogClassNameByStudent(g.studentId))}</span>
              <span>目前 ${Number(state.points?.[g.studentId] || 0)} 點</span>
              <span class="redeem-audit-total">少扣 ${g.total} 點（${g.logs.length} 筆）</span>
            </div>
            ${g.logs.map(log=>`
              <div class="redeem-audit-row">${escapeHtml(safeFormatDateTime(log.date || ""))}｜${escapeHtml(log.rewardName || "獎品")}｜${Number(log.cost ?? log.points ?? 0)} 點</div>
            `).join("")}
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

let rewardLogFilter = {classId:"", q:""};
function rewardLogFilterSet(field, value){
  rewardLogFilter[field] = value;
  renderRewards();
  if(field === "q") setTimeout(()=>{ const el = document.getElementById("rewardLogSearch"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 0);
}
function renderRewardLogsV75(){
  RewardCore.ensure();
  const audit = redeemDeductionAudit();
  const q = String(rewardLogFilter.q || "").trim();
  const inClass = rewardLogFilter.classId ? new Set(studentsByClass(rewardLogFilter.classId).map(s=>s.id)) : null;
  const all = [...state.redeemLogs].sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const logs = all.filter(log=>(!inClass || inClass.has(log.studentId)) && (!q || rewardLogStudentName(log.studentId).includes(q) || String(log.rewardName || "").includes(q)));

  return `
    ${renderRedeemAuditV75(audit)}
    <section class="card">
      <h3>📒 兌換紀錄</h3>
      <div class="reward-log-filters">
        <select aria-label="班級" onchange="rewardLogFilterSet('classId',this.value)">
          <option value="">全部班級</option>
          ${activeClasses().map(c=>`<option value="${c.id}" ${rewardLogFilter.classId===c.id?"selected":""}>${escapeHtml(schoolName(c.schoolId))}｜${escapeHtml(c.name)}</option>`).join("")}
        </select>
        <input id="rewardLogSearch" type="search" placeholder="搜尋學生或獎品" value="${escapeHtml(q)}" oninput="rewardLogFilterSet('q',this.value)">
      </div>
      <div class="small-muted" style="margin:6px 0 10px">${logs.length === all.length ? `共 ${all.length} 筆` : `符合 ${logs.length} 筆（共 ${all.length} 筆）`}。換錯了可以按「取消」，會加回點數和庫存。</div>
      <div class="reward-log-list">
        ${logs.length ? logs.map(log=>`
          <div class="reward-log-item">
            <div>
              <div class="reward-log-meta">${escapeHtml(rewardLogStudentName(log.studentId))} 兌換 ${escapeHtml(log.rewardName || "獎品")}</div>
              <div class="reward-log-sub">
                ${escapeHtml(rewardLogClassNameByStudent(log.studentId))}｜${escapeHtml(safeFormatDateTime(log.date || ""))}｜扣除 ${Number(log.cost ?? log.points ?? 0)} 點
                ${log.discountLabel ? `｜${escapeHtml(log.discountLabel)}` : ""}
                ${audit.ids.has(log.id) ? `<span class="redeem-audit-tag">當時未扣點</span>` : ""}
              </div>
            </div>
            <button class="reward-cancel-btn" onclick="RewardCore.cancelRedeem('${log.id}')">取消</button>
          </div>
        `).join("") : `<div class="note">${all.length ? "沒有符合的紀錄。" : "目前沒有兌換紀錄。"}</div>`}
      </div>
    </section>
  `;
}

/* 舊函式名相容 */


/* =========================================================
   PERFORMANCE WORKSPACE CLEAN CORE V8.0
   ========================================================= */
let performanceViewMode = "overview";
let performanceDetailTab = "dashboard";

const PerformanceCore = {
  ensure(){
    if(!Array.isArray(state.performances)) state.performances = [];
    state.performances.forEach(p=>{
      if(!p.id) p.id = makeId();
      if(!Array.isArray(p.songs)) p.songs = [];
      if(!Array.isArray(p.tasks)) p.tasks = [];
      if(!Array.isArray(p.flow)) p.flow = [];
      /* 狀態沒填就當「籌備中」「待加強」顯示，不寫回資料（只是打開看不算修改） */
      p.songs.forEach(song=>{
        if(!song.id) song.id = makeId();
        if(!Array.isArray(song.assignments)) song.assignments = [];
        song.assignments.forEach(a=>{
          if(!a.id) a.id = makeId();
          if(!Array.isArray(a.studentIds)) a.studentIds = [];
          if(!a.studentParts) a.studentParts = {};
          if(a.part === undefined) a.part = "";
        });
      });
    });
  },
  current(){ this.ensure(); return state.performances.find(x=>x.id===state.currentPerformanceId) || state.performances[0] || null; },
  daysLeft(dateStr){
    if(!dateStr) return "";
    const todayDate = new Date(today() + "T00:00:00");
    const target = new Date(dateStr + "T00:00:00");
    const diff = Math.ceil((target - todayDate) / (1000*60*60*24));
    if(Number.isNaN(diff)) return "";
    if(diff > 0) return `倒數 ${diff} 天`;
    if(diff === 0) return "今天演出";
    return `已過 ${Math.abs(diff)} 天`;
  },
  statusClass(status){
    status = status || "待加強";
    if(status === "完成") return "perf-v8-green";
    if(status === "練習中") return "perf-v8-yellow";
    if(status === "待加強") return "perf-v8-red";
    return "perf-v8-blue";
  },
  allAssignments(p){ return (p?.songs || []).flatMap(song => (song.assignments || []).map(a=>({song,a}))); },
  studentCount(p){
    const ids = new Set();
    this.allAssignments(p).forEach(({a})=>(a.studentIds || []).forEach(id=>ids.add(id)));
    return ids.size;
  },
  songCompletion(p){
    const songs = p?.songs || [];
    if(!songs.length) return 0;
    const score = songs.reduce((sum,s)=>{
      if(s.status === "完成") return sum + 1;
      if(s.status === "練習中") return sum + 0.5;
      return sum;
    },0);
    return Math.round(score / songs.length * 100);
  },
  undoneTaskCount(p){ return (p?.tasks || []).filter(t=>!t.done).length; },
  warningList(p){
    const warnings = [];
    (p?.songs || []).forEach(song=>{
      const partCounter = {};
      (song.assignments || []).forEach(a=>{
        (a.studentIds || []).forEach(studentId=>{
          const part = this.studentPart(a, studentId);
          if(part && part !== "未指定聲部") partCounter[part] = (partCounter[part] || 0) + 1;
        });
      });
      Object.entries(partCounter).forEach(([part,count])=>{
        if(count <= 1) warnings.push(`《${song.title || "未命名曲目"}》${part} 只有 ${count} 人`);
      });
      if(!(song.assignments || []).some(a=>(a.studentIds || []).length)) warnings.push(`《${song.title || "未命名曲目"}》還沒有學生`);
      else if(this.songParts(song).length){
        let none = 0; (song.assignments || []).forEach(a=>(a.studentIds || []).forEach(id=>{ if(this.studentPart(a,id)==="未指定聲部") none++; }));
        if(none) warnings.push(`《${song.title || "未命名曲目"}》有 ${none} 人還沒選聲部`);
      }
    });
    return warnings;
  },
  create(){
    this.ensure();
    const item = {
      id: makeId(), title: "新演出", date: today(), location: "", gatherTime: "", costume: "",
      status: "籌備中", notes: "", songs: [],
      tasks: [{id:makeId(), text:"確認曲目順序", done:false},{id:makeId(), text:"確認集合時間", done:false},{id:makeId(), text:"確認服裝", done:false}],
      flow: [{id:makeId(), time:"", title:"集合", note:""},{id:makeId(), time:"", title:"暖身", note:""},{id:makeId(), time:"", title:"上台", note:""}],
      createdAt: localIsoLikeString()
    };
    state.performances.unshift(item);
    state.currentPerformanceId = item.id;
    performanceViewMode = "detail";
    performanceDetailTab = "overview";
    saveState(); markDirty?.("新增演出"); renderPerformanceCenter();
  },
  select(id){ state.currentPerformanceId = id; performanceViewMode = "detail"; performanceDetailTab = "overview"; saveState(); renderPerformanceCenter(); window.scrollTo(0,0); },
  saveField(field,value){ const p=this.current(); if(!p) return; p[field]=value; saveState(); markDirty?.("演出資料"); },
  deleteCurrent(){
    const p=this.current(); if(!p) return;
    if(!confirm(`確定刪除「${p.title || "未命名演出"}」？`)) return;
    state.performances = state.performances.filter(x=>x.id!==p.id);
    state.currentPerformanceId = state.performances[0]?.id || "";
    performanceViewMode = "overview"; saveState(); markDirty?.("刪除演出"); renderPerformanceCenter();
  },
  addSong(){ const p=this.current(); if(!p) return; const song={id:makeId(), title:"新曲目", status:"待加強", issue:"", rehearsalFocus:"", parts:[], assignments:[]}; p.songs.push(song); saveState(); markDirty?.("新增演出曲目");
    perfOpenOnce.add("song-"+song.id); renderPerformanceCenter();
    setTimeout(()=>{ const el=document.querySelector(`.perf-song[data-song="${song.id}"]`); el?.scrollIntoView({block:"start"}); const inp=el?.querySelector(".perf-song-name input"); inp?.focus(); inp?.select(); },40); },
  updateSong(songId,field,value,rerender=false){ const song=this.current()?.songs.find(s=>s.id===songId); if(!song) return; song[field]=value; saveState(); markDirty?.("曲目資料"); if(rerender) renderPerformanceCenter(); },
  deleteSong(songId){ const p=this.current(); if(!p) return; const song=p.songs.find(s=>s.id===songId); const n=this.songStudentCount(song);
    if(!confirm(`刪除曲目「${song?.title || "未命名曲目"}」？${n ? `這首曲子的 ${n} 位學生名單也會一起刪除。` : ""}`)) return;
    p.songs=p.songs.filter(s=>s.id!==songId); saveState(); markDirty?.("刪除曲目"); renderPerformanceCenter(); },
  addAssignment(songId){
    const song=this.current()?.songs.find(s=>s.id===songId); if(!song) return;
    const firstSchool = activeSchools()[0]?.id || "";
    const firstClass = activeClasses().find(c=>c.schoolId===firstSchool)?.id || activeClasses()[0]?.id || "";
    song.assignments.push({id:makeId(), schoolId:firstSchool, classId:firstClass, part:"", studentIds:[], studentParts:{}});
    saveState(); markDirty?.("新增曲目配置"); renderPerformanceCenter();
  },
  updateAssignment(songId,assignmentId,field,value){
    const song=this.current()?.songs.find(s=>s.id===songId);
    const a=song?.assignments.find(x=>x.id===assignmentId); if(!a) return;
    a[field]=value;
    if(field==="schoolId"){ a.classId=activeClasses().find(c=>c.schoolId===value)?.id || ""; a.studentIds=[]; a.studentParts={}; }
    if(field==="classId"){ a.studentIds=[]; a.studentParts={}; }
    saveState(); markDirty?.("修改曲目配置"); renderPerformanceCenter();
  },
  toggleStudent(songId,assignmentId,studentId,checked){
    const song=this.current()?.songs.find(s=>s.id===songId);
    const a=song?.assignments.find(x=>x.id===assignmentId); if(!a) return;
    if(!Array.isArray(a.studentIds)) a.studentIds=[]; this.settle(song,a);
    if(checked){ if(!a.studentIds.includes(studentId)) a.studentIds.push(studentId); if(!String(a.studentParts[studentId]||"").trim()) a.studentParts[studentId]=String(a.part||"").trim() || this.defaultPart(song); }
    else{ a.studentIds=a.studentIds.filter(id=>id!==studentId); delete a.studentParts[studentId]; }
    saveState(); markDirty?.("修改演出學生"); renderPerformanceCenter();
  },
  deleteAssignment(songId,assignmentId){
    const song=this.current()?.songs.find(s=>s.id===songId); if(!song) return;
    const a=song.assignments.find(x=>x.id===assignmentId); const cls=findById(state.classes,a?.classId);
    if(!confirm(`從《${song.title || "未命名曲目"}》移除「${cls?.name || "這個班"}」？${(a?.studentIds||[]).length ? `已勾選的 ${(a.studentIds||[]).length} 位學生和聲部會一起移除。` : ""}`)) return;
    song.assignments=song.assignments.filter(a=>a.id!==assignmentId); saveState(); markDirty?.("刪除曲目配置"); renderPerformanceCenter();
  },
  studentPart(a,studentId){
    if(!a.studentParts) a.studentParts={};
    const own = String(a.studentParts[studentId] || "").trim();
    return own || (a.partFilled ? "" : String(a.part || "").trim()) || "未指定聲部";
  },
  song(songId){ return this.current()?.songs.find(s=>s.id===songId); },
  group(songId,assignmentId){ return this.song(songId)?.assignments.find(x=>x.id===assignmentId); },
  /* 聲部清單：舊資料沒有 song.parts，就從打過的聲部整理出來（去掉前後空白、重複）；
     只在畫面上算，不寫回資料（只是打開看不算修改），真的改了聲部或名單才存 */
  songParts(song){
    if(Array.isArray(song?.parts)) return song.parts.map(x=>String(x||"").trim()).filter(Boolean);
    const seen = [];
    (song?.assignments||[]).forEach(a=>[a.part, ...(a.studentIds||[]).map(id=>a.studentParts?.[id])].forEach(x=>{
      const v = String(x || "").trim();
      if(v && v !== "未指定聲部" && !seen.includes(v)) seen.push(v);
    }));
    return seen;
  },
  /* 要修改之前才把舊資料落地：聲部清單存進 song.parts；組的預設聲部填進每個人（之後「未選聲部」才選得起來） */
  settle(song,a){
    if(song && !Array.isArray(song.parts)) song.parts = this.songParts(song);
    const groups = a ? [a] : (song?.assignments||[]);
    groups.forEach(g=>{
      if(g.partFilled) return;
      if(!g.studentParts) g.studentParts = {};
      const def = String(g.part || "").trim();
      (g.studentIds||[]).forEach(id=>{ if(!String(g.studentParts[id] || "").trim() && def) g.studentParts[id] = def; });
      g.partFilled = true;
    });
  },
  songStudentCount(song){ const ids=new Set(); (song?.assignments||[]).forEach(a=>(a.studentIds||[]).forEach(id=>ids.add(id))); return ids.size; },
  songPartCount(song){
    const out = {}; let none = 0;
    (song?.assignments||[]).forEach(a=>(a.studentIds||[]).forEach(id=>{ const v=this.studentPart(a,id); if(v==="未指定聲部") none++; else out[v]=(out[v]||0)+1; }));
    if(none && Object.keys(out).length) out["未選聲部"] = none;
    return out;
  },
  defaultPart(song){ const parts=this.songParts(song); return parts.length===1 ? parts[0] : ""; },
  addParts(songId,list){
    const song=this.song(songId); if(!song) return;
    this.settle(song);
    let added=0;
    list.map(x=>String(x||"").normalize("NFKC").trim()).filter(Boolean).forEach(x=>{ if(!song.parts.includes(x)){ song.parts.push(x); added++; } });
    if(!added) return;
    saveState(); markDirty?.("演出聲部"); renderPerformanceCenter();
    setTimeout(()=>document.querySelector(`.perf-song[data-song="${songId}"] .perf-part-input`)?.focus(),30);
  },
  addPart(songId,value){ this.addParts(songId,[value]); },
  removePart(songId,part){
    const song=this.song(songId); if(!song) return;
    let used=0; (song.assignments||[]).forEach(a=>(a.studentIds||[]).forEach(id=>{ if(this.studentPart(a,id)===part) used++; }));
    if(used && !confirm(`有 ${used} 位學生是「${part}」。刪除這個聲部後，他們會變成「未選聲部」。確定刪除？`)) return;
    this.settle(song);
    song.parts=(song.parts||[]).filter(x=>x!==part);
    (song.assignments||[]).forEach(a=>{
      Object.keys(a.studentParts||{}).forEach(id=>{ if(String(a.studentParts[id]).trim()===part) a.studentParts[id]=""; });
      if(String(a.part||"").trim()===part) a.part="";
    });
    saveState(); markDirty?.("刪除演出聲部"); renderPerformanceCenter();
  },
  setStudentPart(songId,assignmentId,studentId,value){
    const a=this.group(songId,assignmentId); if(!a) return;
    this.settle(this.song(songId),a);
    a.studentParts[studentId]=value;
    saveState(); markDirty?.("修改學生聲部"); renderPerformanceCenter();
  },
  setGroupPart(songId,assignmentId,value){
    const a=this.group(songId,assignmentId); if(!a) return;
    this.settle(this.song(songId),a);
    (a.studentIds||[]).forEach(id=>a.studentParts[id]=value);
    a.part=value;
    saveState(); markDirty?.("修改學生聲部"); renderPerformanceCenter();
  },
  selectAll(songId,assignmentId,on){
    const song=this.song(songId); const a=this.group(songId,assignmentId); if(!a) return;
    this.settle(song,a);
    if(on){
      const def = String(a.part||"").trim() || this.defaultPart(song);
      studentsByClass(a.classId).forEach(st=>{ if(!a.studentIds.includes(st.id)) a.studentIds.push(st.id); if(!String(a.studentParts[st.id]||"").trim()) a.studentParts[st.id]=def; });
    }else{
      a.studentIds=[]; a.studentParts={};
    }
    a.partFilled=true;
    saveState(); markDirty?.("修改演出學生"); renderPerformanceCenter();
  },
  addGroup(songId,value){
    const song=this.song(songId); if(!song) return;
    if(!value) return showToast?.("請先選擇要加入的班級");
    const used=new Set((song.assignments||[]).map(a=>a.classId));
    const classes = value.startsWith("school:") ? activeClasses().filter(c=>c.schoolId===value.slice(7) && !used.has(c.id)) : activeClasses().filter(c=>c.id===value.slice(6) && !used.has(c.id));
    this.settle(song);
    const def=this.defaultPart(song);
    classes.forEach(cls=>{
      const students=studentsByClass(cls.id);
      song.assignments.push({id:makeId(), schoolId:cls.schoolId, classId:cls.id, part:def, partFilled:true,
        studentIds:students.map(st=>st.id), studentParts:Object.fromEntries(students.map(st=>[st.id,def]))});
    });
    saveState(); markDirty?.("加入演出班級"); renderPerformanceCenter();
  },
  updateStudentPart(songId,assignmentId,studentId,value){
    const song=this.current()?.songs.find(s=>s.id===songId);
    const a=song?.assignments.find(x=>x.id===assignmentId); if(!a) return;
    this.settle(song,a); a.studentParts[studentId]=value; saveState(); markDirty?.("修改學生聲部");
  },
  selectedStudents(a){ return studentsByClass(a.classId).filter(st=>a.studentIds?.includes(st.id)); },
  groupedSong(song){
    const groups = {};
    (song.assignments || []).forEach(a=>{
      const school = activeSchools().find(s=>s.id===a.schoolId);
      const cls = activeClasses().find(c=>c.id===a.classId);
      const schoolName = school?.name || "未指定學校";
      const className = cls?.name || "未指定班級";
      if(!groups[schoolName]) groups[schoolName] = {};
      if(!groups[schoolName][className]) groups[schoolName][className] = [];
      (a.studentIds || []).forEach(studentId=>{
        const st = (state.students || []).find(x=>x.id===studentId);
        if(st) groups[schoolName][className].push({id:st.id, name:st.name, part:this.studentPart(a, studentId)});
      });
    });
    return groups;
  },
  addTask(){ const p=this.current(); if(!p) return; if(!Array.isArray(p.tasks)) p.tasks=[]; p.tasks.push({id:makeId(), text:"新任務", done:false}); saveState(); markDirty?.("新增演出任務"); renderPerformanceCenter(); },
  updateTask(taskId,field,value){ const task=this.current()?.tasks.find(t=>t.id===taskId); if(!task) return; task[field]=value; saveState(); markDirty?.("修改演出任務"); },
  deleteTask(taskId){ const p=this.current(); if(!p) return; const t=p.tasks.find(x=>x.id===taskId); if(!confirm(`刪除任務「${t?.text || "未命名任務"}」？`)) return; p.tasks=p.tasks.filter(t=>t.id!==taskId); saveState(); markDirty?.("刪除演出任務"); renderPerformanceCenter(); },
  addFlow(){ const p=this.current(); if(!p) return; if(!Array.isArray(p.flow)) p.flow=[]; p.flow.push({id:makeId(), time:"", title:"新流程", note:""}); saveState(); markDirty?.("新增演出流程"); renderPerformanceCenter(); },
  updateFlow(flowId,field,value){ const item=this.current()?.flow.find(f=>f.id===flowId); if(!item) return; item[field]=value; saveState(); markDirty?.("修改演出流程"); },
  deleteFlow(flowId){ const p=this.current(); if(!p) return; const f=p.flow.find(x=>x.id===flowId); if(!confirm(`刪除流程「${f?.title || "未命名流程"}」？`)) return; p.flow=p.flow.filter(f=>f.id!==flowId); saveState(); markDirty?.("刪除演出流程"); renderPerformanceCenter(); }
};


/* =========================================================
   PERFORMANCE V8.2 HELPERS
   ========================================================= */
function perfV82CsvEscape(value){
  const s = String(value ?? "");
  return `"${s.replaceAll('"','""')}"`;
}
function perfV82DownloadCsv(filename, rows){
  const csv = rows.map(row=>row.map(perfV82CsvEscape).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], {type:"text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 30000);
  showToast?.(`已下載「${filename}」`);
}
function perfV82RowsBySong(p){
  const rows = [["演出","日期","曲目","學校","課程/班級","學生","聲部/樂器"]];
  (p.songs || []).forEach(song=>{
    (song.assignments || []).forEach(a=>{
      const school = activeSchools().find(s=>s.id===a.schoolId);
      const cls = activeClasses().find(c=>c.id===a.classId);
      (a.studentIds || []).forEach(studentId=>{
        const st = (state.students || []).find(x=>x.id===studentId);
        rows.push([p.title||"",p.date||"",song.title||"",school?.name||"",cls?.name||"",st?.name||"",PerformanceCore.studentPart(a, studentId)]);
      });
    });
  });
  return rows;
}
function perfV82RowsBySchool(p){
  const data = perfV82RowsBySong(p).slice(1);
  data.sort((a,b)=>`${a[3]}-${a[4]}-${a[2]}-${a[5]}`.localeCompare(`${b[3]}-${b[4]}-${b[2]}-${b[5]}`));
  return [["演出","日期","學校","課程/班級","學生","曲目","聲部/樂器"], ...data.map(r=>[r[0],r[1],r[3],r[4],r[5],r[2],r[6]])];
}
function perfV82RowsByStudent(p){
  const data = perfV82RowsBySong(p).slice(1);
  data.sort((a,b)=>`${a[5]}-${a[2]}`.localeCompare(`${b[5]}-${b[2]}`));
  return [["演出","日期","學生","學校","課程/班級","曲目","聲部/樂器"], ...data.map(r=>[r[0],r[1],r[5],r[3],r[4],r[2],r[6]])];
}
function perfV82ExportCsv(type){
  const p = PerformanceCore.current();
  if(!p) return alert("尚未選擇演出。");
  const safeName = (p.title || "performance").replace(/[\\/:*?"<>|]/g,"_");
  if(type === "song") return perfV82DownloadCsv(`${safeName}_曲目名單.csv`, perfV82RowsBySong(p));
  if(type === "school") return perfV82DownloadCsv(`${safeName}_學校名單.csv`, perfV82RowsBySchool(p));
  if(type === "student") return perfV82DownloadCsv(`${safeName}_學生個人名單.csv`, perfV82RowsByStudent(p));
}

/* =========================================================
   演出中心（2026-12-01 整理）
   ---------------------------------------------------------
   - 首頁：依日期排，即將到來在上、已結束收起；整張卡片點了就進去
   - 工作台 4 個分頁：總覽（資訊＋提醒）／曲目與名單／任務與流程／匯出
   - 曲目平常一行，點開才編輯；每首曲子先設定聲部，學生聲部用下拉選
   - 名單一個表：每位學生一個勾選框＋聲部；全選、全部設為；勾選時不會收起來
   - 資料格式不變（assignments / studentParts），新增 song.parts 聲部清單
   ========================================================= */
const PERF_TABS = [["overview","📋 總覽"],["songs","🎼 曲目與名單"],["todo","✅ 任務與流程"],["export","📤 匯出"]];
function perfTabId(){
  const t = performanceDetailTab;
  if(t === "dashboard" || t === "info") return "overview";
  if(t === "tasks" || t === "flow") return "todo";
  return PERF_TABS.some(x=>x[0]===t) ? t : "overview";
}
function perfGoTab(t){ performanceDetailTab = t; renderPerformanceCenter(); window.scrollTo(0,0); }

/* 重畫時保留展開狀態與捲動位置（勾學生不會收起來） */
function renderPerformanceCenter(){
  PerformanceCore.ensure();
  const app = document.getElementById("app");
  const keepOpen = new Set([...(app?.querySelectorAll("details[data-keep]") || [])].filter(d=>d.open).map(d=>d.dataset.keep));
  const keepClosed = new Set([...(app?.querySelectorAll("details[data-keep]") || [])].filter(d=>!d.open).map(d=>d.dataset.keep));
  const y = window.scrollY;
  const sameView = app?.dataset.perfView === `${performanceViewMode}:${state.currentPerformanceId}:${perfTabId()}`;
  if(performanceViewMode === "detail" && PerformanceCore.current()) renderPerformanceWorkspace();
  else renderPerformanceHome();
  if(!app) return;
  app.querySelectorAll("details[data-keep]").forEach(d=>{
    if(keepOpen.has(d.dataset.keep) || perfOpenOnce.has(d.dataset.keep)) d.open = true;
    else if(keepClosed.has(d.dataset.keep)) d.open = false;
  });
  perfOpenOnce.clear();
  app.dataset.perfView = `${performanceViewMode}:${state.currentPerformanceId}:${perfTabId()}`;
  if(sameView) window.scrollTo(0,y);
}
const perfOpenOnce = new Set();

function perfEventCard(e){
  const warnings = PerformanceCore.warningList(e);
  const left = PerformanceCore.daysLeft(e.date);
  return `
    <div class="perf-event" role="button" tabindex="0" data-pid="${e.id}" onclick="PerformanceCore.select('${e.id}')" onkeydown="if(event.key==='Enter')PerformanceCore.select('${e.id}')">
      <div class="perf-event-date"><b>${escapeHtml(e.date ? e.date.slice(5).replace("-","/") : "未定")}</b><span>${escapeHtml(left || "")}</span></div>
      <div class="perf-event-main">
        <div class="perf-event-title">${escapeHtml(e.title || "未命名演出")}</div>
        <div class="small-muted">${escapeHtml(e.location || "地點未設定")}${e.gatherTime ? `｜集合 ${escapeHtml(e.gatherTime)}` : ""}</div>
        <div class="perf-event-meta">曲目 ${e.songs?.length || 0}｜學生 ${PerformanceCore.studentCount(e)}｜完成度 ${PerformanceCore.songCompletion(e)}%</div>
        ${warnings.length ? `<div class="perf-event-warn">⚠️ ${warnings.slice(0,2).map(escapeHtml).join("　")}${warnings.length > 2 ? `　…還有 ${warnings.length-2} 項` : ""}</div>` : ""}
      </div>
      <span class="perf-event-go">›</span>
    </div>`;
}

function renderPerformanceHome(){
  const events = [...(state.performances || [])];
  const t = today();
  const upcoming = events.filter(e=>!e.date || e.date >= t).sort((a,b)=>String(a.date||"9999").localeCompare(String(b.date||"9999")));
  const past = events.filter(e=>e.date && e.date < t).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  document.getElementById("app").innerHTML = `
    <section class="card perf-home">
      <div class="perf-home-head"><h2>🎭 演出</h2><button class="btn gold" onclick="PerformanceCore.create()">＋ 新增演出</button></div>
      ${upcoming.length ? `<div class="perf-event-list">${upcoming.map(perfEventCard).join("")}</div>` : `<div class="note">${past.length ? "目前沒有即將到來的演出。" : "還沒有演出。按「＋ 新增演出」開始。"}</div>`}
      ${past.length ? `<details class="perf-past" data-keep="past"><summary>已結束的演出（${past.length}）</summary><div class="perf-event-list">${past.map(perfEventCard).join("")}</div></details>` : ""}
    </section>`;
}

function renderPerformanceWorkspace(){
  const p = PerformanceCore.current();
  if(!p) return renderPerformanceHome();
  const tab = perfTabId();
  document.getElementById("app").innerHTML = `
    <section class="card perf-ws-head">
      <button class="btn perf-back" onclick="performanceViewMode='overview'; renderPerformanceCenter(); window.scrollTo(0,0)">← 全部演出</button>
      <h2>🎭 ${escapeHtml(p.title || "未命名演出")}</h2>
      <div class="small-muted">${escapeHtml(p.date || "日期未設定")}${PerformanceCore.daysLeft(p.date) ? `｜${escapeHtml(PerformanceCore.daysLeft(p.date))}` : ""}｜${escapeHtml(p.location || "地點未設定")}</div>
      <div class="tabs perf-tabs">
        ${PERF_TABS.map(([id,name])=>`<button class="${tab===id?'active':''}" data-tab="${id}" onclick="perfGoTab('${id}')">${name}</button>`).join("")}
      </div>
    </section>
    ${tab === "overview" ? renderPerfOverview(p) : ""}
    ${tab === "songs" ? renderPerfSongs(p) : ""}
    ${tab === "todo" ? renderPerfTodo(p) : ""}
    ${tab === "export" ? renderPerformanceExportV8(p) : ""}`;
}

function renderPerfOverview(p){
  const warnings = PerformanceCore.warningList(p);
  const undone = (p.tasks||[]).filter(t=>!t.done);
  const field = (label,key,type="text",ph="")=>`<label class="perf-field"><span>${label}</span><input ${type==="date"?'type="date"':""} value="${escapeHtml(p[key]||"")}" placeholder="${escapeHtml(ph)}" ${type==="date"?`onchange="PerformanceCore.saveField('${key}',this.value); renderPerformanceCenter()"`:`oninput="PerformanceCore.saveField('${key}',this.value)"`}></label>`;
  return `
    <div class="perf-overview">
      <section class="card">
        <h3>✏️ 演出資訊</h3>
        <div class="perf-info-grid">
          ${field("演出名稱","title")}
          ${field("日期","date","date")}
          ${field("地點","location","text","例如：學校禮堂")}
          ${field("集合時間","gatherTime","text","例如：08:30 音樂教室")}
          ${field("服裝","costume","text","例如：白上衣、黑長褲")}
          <label class="perf-field"><span>狀態</span><select onchange="PerformanceCore.saveField('status',this.value)">${["籌備中","排練中","完成","已結束"].map(s=>`<option ${p.status===s?'selected':''}>${s}</option>`).join("")}</select></label>
        </div>
        <label class="perf-field"><span>注意事項</span><textarea oninput="PerformanceCore.saveField('notes',this.value)" placeholder="例如：自備水壺、排笛先擦乾淨">${escapeHtml(p.notes||"")}</textarea></label>
        <details class="perf-more" data-keep="info-more"><summary>⋯ 其他</summary><button class="btn red" onclick="PerformanceCore.deleteCurrent()">刪除這場演出</button></details>
      </section>
      <section class="card">
        <h3>📌 待處理</h3>
        ${warnings.length ? `<div class="perf-v8-warning">${warnings.map(escapeHtml).join("<br>")}</div>` : `<div class="note">名單沒有問題。</div>`}
        <h4>🎼 曲目</h4>
        ${(p.songs||[]).length ? `<div class="perf-ov-songs">${p.songs.map(s=>`<button type="button" class="perf-ov-song" onclick="perfOpenSong('${s.id}')"><b>${escapeHtml(s.title||"未命名曲目")}</b><span class="perf-v8-pill ${PerformanceCore.statusClass(s.status)}">${escapeHtml(s.status||"待加強")}</span><span class="small-muted">${PerformanceCore.songStudentCount(s)} 人</span></button>`).join("")}</div>` : `<div class="note">還沒有曲目。<button class="btn primary perf-inline-btn" onclick="perfGoTab('songs'); PerformanceCore.addSong()">＋ 新增曲目</button></div>`}
        <h4>✅ 未完成任務（${undone.length}）</h4>
        ${undone.length ? undone.map(t=>`<label class="perf-ov-task"><input type="checkbox" onchange="PerformanceCore.updateTask('${t.id}','done',this.checked); renderPerformanceCenter()"><span>${escapeHtml(t.text||"未命名任務")}</span></label>`).join("") : `<div class="note">任務都完成了。</div>`}
      </section>
    </div>`;
}
function perfOpenSong(songId){
  perfOpenOnce.add("song-"+songId);
  performanceDetailTab = "songs";
  renderPerformanceCenter();
  setTimeout(()=>document.querySelector(`.perf-song[data-song="${songId}"]`)?.scrollIntoView({block:"start"}),30);
}

function perfPartSelect(song,a,studentId,disabled){
  const v = PerformanceCore.studentPart(a,studentId);
  const cur = v === "未指定聲部" ? "" : v;
  const parts = PerformanceCore.songParts(song);
  const extra = cur && !parts.includes(cur) ? [cur] : [];
  return `<select class="perf-part-select" aria-label="聲部" ${disabled?"disabled":""} onchange="PerformanceCore.setStudentPart('${song.id}','${a.id}','${studentId}',this.value)">
    <option value="" ${!cur?"selected":""}>未選聲部</option>
    ${[...parts,...extra].map(x=>`<option value="${escapeHtml(x)}" ${x===cur?"selected":""}>${escapeHtml(x)}</option>`).join("")}
  </select>`;
}

function renderPerfGroup(song,a){
  const cls = findById(state.classes, a.classId);
  const school = findById(state.schools, a.schoolId || cls?.schoolId);
  const students = studentsByClass(a.classId);
  const chosen = new Set(a.studentIds || []);
  /* 已經不在這班的學生（轉班、停用）也列出來，才看得到、取消得掉 */
  const gone = [...chosen].filter(id=>!students.some(s=>s.id===id)).map(id=>findById(state.students,id)).filter(Boolean);
  const parts = PerformanceCore.songParts(song);
  const n = students.filter(s=>chosen.has(s.id)).length + gone.length;
  return `
    <div class="perf-group" data-aid="${a.id}">
      <div class="perf-group-head">
        <b>🏫 ${escapeHtml(school?.name || "未指定學校")}｜${escapeHtml(cls?.name || "（班級已不存在）")}</b>
        <span class="small-muted">勾選 ${n}/${students.length + gone.length}</span>
        <span class="perf-group-tools">
          <button type="button" class="btn perf-mini" onclick="PerformanceCore.selectAll('${song.id}','${a.id}',true)">全選</button>
          <button type="button" class="btn perf-mini" onclick="PerformanceCore.selectAll('${song.id}','${a.id}',false)">全不選</button>
          ${parts.length ? `<select class="perf-mini-select" aria-label="全部設為" onchange="if(this.value){PerformanceCore.setGroupPart('${song.id}','${a.id}',this.value)}"><option value="">勾選的人全部設為…</option>${parts.map(x=>`<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("")}</select>` : ""}
          <button type="button" class="btn perf-mini perf-mini-x" title="移除這個班" onclick="PerformanceCore.deleteAssignment('${song.id}','${a.id}')">移除這班</button>
        </span>
      </div>
      <div class="perf-roster">
        ${[...students,...gone].map(st=>{
          const on = chosen.has(st.id);
          const isGone = !students.includes(st);
          return `<div class="perf-roster-row ${on?"on":""}" data-sid="${st.id}">
            <label><input type="checkbox" ${on?"checked":""} onchange="PerformanceCore.toggleStudent('${song.id}','${a.id}','${st.id}',this.checked)"><span>${seatOf(st, a.classId)?`<small>${escapeHtml(String(seatOf(st, a.classId)))}</small> `:""}${escapeHtml(st.name)}${isGone?` <small class="perf-gone">（已不在這班）</small>`:""}</span></label>
            ${perfPartSelect(song,a,st.id,!on)}
          </div>`;
        }).join("") || `<div class="note">這個班目前沒有學生。</div>`}
      </div>
    </div>`;
}

function perfAddGroupOptions(song){
  const used = new Set((song.assignments||[]).map(a=>a.classId));
  return activeSchools().map(s=>{
    const classes = activeClasses().filter(c=>c.schoolId===s.id && !used.has(c.id));
    if(!classes.length) return "";
    return `<optgroup label="${escapeHtml(s.name)}">
      ${classes.length > 1 ? `<option value="school:${s.id}">整個學校（${classes.length} 班）</option>` : ""}
      ${classes.map(c=>`<option value="class:${c.id}">${escapeHtml(c.name)}（${studentsByClass(c.id).length} 人）</option>`).join("")}
    </optgroup>`;
  }).join("");
}

function renderPerfSong(song){
  const count = PerformanceCore.songStudentCount(song);
  const partCount = PerformanceCore.songPartCount(song);
  const parts = PerformanceCore.songParts(song);
  const addOpts = perfAddGroupOptions(song);
  return `
    <details class="perf-song" data-keep="song-${song.id}" data-song="${song.id}">
      <summary>
        <span class="perf-song-title">${escapeHtml(song.title || "未命名曲目")}</span>
        <span class="perf-v8-pill ${PerformanceCore.statusClass(song.status)}">${escapeHtml(song.status || "待加強")}</span>
        <span class="perf-song-meta">${count} 人${Object.keys(partCount).length ? "｜" + Object.entries(partCount).map(([k,v])=>`${escapeHtml(k)} ${v}`).join("・") : ""}</span>
      </summary>
      <div class="perf-song-body">
        <div class="perf-song-top">
          <label class="perf-field perf-song-name"><span>曲目名稱</span><input value="${escapeHtml(song.title||"")}" oninput="PerformanceCore.updateSong('${song.id}','title',this.value); this.closest('details').querySelector('.perf-song-title').textContent=this.value||'未命名曲目'"></label>
          <div class="perf-field"><span>排練狀態</span><div class="perf-seg">${["待加強","練習中","完成"].map(s=>`<button type="button" class="${(song.status||"待加強")===s?"active":""}" onclick="PerformanceCore.updateSong('${song.id}','status','${s}',true)">${s}</button>`).join("")}</div></div>
        </div>
        <div class="perf-field"><span>聲部</span>
          <div class="perf-parts">
            ${parts.map(x=>`<span class="perf-part-chip">${escapeHtml(x)}<button type="button" aria-label="刪除聲部 ${escapeHtml(x)}" onclick="PerformanceCore.removePart('${song.id}',${escapeHtml(JSON.stringify(x))})">✕</button></span>`).join("")}
            <input class="perf-part-input" placeholder="${parts.length ? "再加一個聲部" : "例如：第一部"}" aria-label="新增聲部" onkeydown="if(event.key==='Enter'){event.preventDefault();PerformanceCore.addPart('${song.id}',this.value)}">
            <button type="button" class="btn perf-mini" onclick="PerformanceCore.addPart('${song.id}',this.previousElementSibling.value)">＋ 加入</button>
            ${parts.length ? "" : `<button type="button" class="btn perf-mini" onclick="PerformanceCore.addParts('${song.id}',['第一部','第二部'])">快速加入：第一部、第二部</button>`}
          </div>
        </div>
        <div class="perf-field"><span>演出名單</span></div>
        ${(song.assignments||[]).map(a=>renderPerfGroup(song,a)).join("") || `<div class="note">還沒有學生。從下面選班級加入。</div>`}
        ${addOpts ? `<div class="perf-add-group">
          <select aria-label="加入班級"><option value="">選擇要加入的班級…</option>${addOpts}</select>
          <button type="button" class="btn primary" onclick="PerformanceCore.addGroup('${song.id}',this.previousElementSibling.value)">＋ 加入整班</button>
        </div>` : `<div class="small-muted">所有班級都已加入。</div>`}
        <details class="perf-notes" data-keep="notes-${song.id}">
          <summary>📝 排練重點與危險段落${song.rehearsalFocus || song.issue ? "（有寫）" : ""}</summary>
          <label class="perf-field"><span>本次排練重點</span><textarea oninput="PerformanceCore.updateSong('${song.id}','rehearsalFocus',this.value)">${escapeHtml(song.rehearsalFocus||"")}</textarea></label>
          <label class="perf-field"><span>危險段落／目前問題</span><textarea oninput="PerformanceCore.updateSong('${song.id}','issue',this.value)">${escapeHtml(song.issue||"")}</textarea></label>
        </details>
        <div class="perf-song-foot"><button type="button" class="btn red perf-mini" onclick="PerformanceCore.deleteSong('${song.id}')">刪除這首曲目</button></div>
      </div>
    </details>`;
}

function renderPerfSongs(p){
  const warnings = PerformanceCore.warningList(p);
  return `<section class="card">
    <div class="perf-section-head"><h3>🎼 曲目與名單</h3><button class="btn primary" onclick="PerformanceCore.addSong()">＋ 新增曲目</button></div>
    ${warnings.length ? `<div class="perf-v8-warning">${warnings.map(escapeHtml).join("<br>")}</div>` : ""}
    ${(p.songs||[]).length ? p.songs.map(renderPerfSong).join("") : `<div class="note">還沒有曲目。按「＋ 新增曲目」開始。</div>`}
  </section>`;
}

function renderPerfTodo(p){
  if(!Array.isArray(p.flow)) p.flow = [];
  return `
    <section class="card">
      <div class="perf-section-head"><h3>✅ 排練任務</h3><button class="btn primary" onclick="PerformanceCore.addTask()">＋ 新增任務</button></div>
      ${(p.tasks||[]).length ? p.tasks.map(t=>`<div class="perf-task ${t.done?"done":""}"><input type="checkbox" aria-label="完成" ${t.done?'checked':''} onchange="PerformanceCore.updateTask('${t.id}','done',this.checked); renderPerformanceCenter()"><input value="${escapeHtml(t.text||"")}" aria-label="任務" oninput="PerformanceCore.updateTask('${t.id}','text',this.value)"><button type="button" class="perf-x" aria-label="刪除任務" onclick="PerformanceCore.deleteTask('${t.id}')">✕</button></div>`).join("") : `<div class="note">還沒有任務。</div>`}
    </section>
    <section class="card">
      <div class="perf-section-head"><h3>🕒 演出流程</h3><button class="btn primary" onclick="PerformanceCore.addFlow()">＋ 新增流程</button></div>
      ${p.flow.length ? p.flow.map(f=>`<div class="perf-flow"><input value="${escapeHtml(f.time||"")}" placeholder="時間" aria-label="時間" oninput="PerformanceCore.updateFlow('${f.id}','time',this.value)"><input value="${escapeHtml(f.title||"")}" placeholder="流程名稱" aria-label="流程名稱" oninput="PerformanceCore.updateFlow('${f.id}','title',this.value)"><input value="${escapeHtml(f.note||"")}" placeholder="備註，例如：低音部先上台" aria-label="備註" oninput="PerformanceCore.updateFlow('${f.id}','note',this.value)"><button type="button" class="perf-x" aria-label="刪除流程" onclick="PerformanceCore.deleteFlow('${f.id}')">✕</button></div>`).join("") : `<div class="note">還沒有流程。</div>`}
    </section>`;
}

function renderPerformanceExportV8(p){
  const songs = (p.songs || []).map(s=>`・${s.title || "未命名曲目"}（${s.status || "待加強"}）`).join("\n");
  const tasks = (p.tasks || []).filter(t=>!t.done).map(t=>`□ ${t.text}`).join("\n");
  const flow = (p.flow || []).map(f=>`${f.time ? f.time + " " : ""}${f.title || ""}${f.note ? "｜" + f.note : ""}`).join("\n");
  const text = `【${p.title || "演出"}】\n日期：${p.date || ""}\n地點：${p.location || ""}\n集合時間：${p.gatherTime || ""}\n服裝：${p.costume || ""}\n\n曲目：\n${songs || "尚未設定"}\n\n流程：\n${flow || "尚未設定"}\n\n注意事項：\n${p.notes || "尚無"}\n\n未完成任務：\n${tasks || "無"}`;
  return `
    <section class="card">
      <h3>📤 匯出公告 / 行政資料</h3>
      <textarea style="min-height:260px">${escapeHtml(text)}</textarea>
      <button class="btn primary" onclick="navigator.clipboard?.writeText(this.previousElementSibling.value); showToast('已複製')">複製公告內容</button>
    </section>
    <section class="card">
      <h3>📊 曲目演出名單 CSV 匯出</h3>
      <div class="note">可依不同行政需求匯出：曲目單位、學校單位、學生個人單位。</div>
      <div class="perf-v82-export-grid">
        <div class="perf-v82-export-card"><h4>🎼 以曲目為單位</h4><div class="small-muted">演出、日期、曲目、學校、課程、學生、聲部。</div><button class="btn gold" onclick="perfV82ExportCsv('song')">下載曲目名單 CSV</button></div>
        <div class="perf-v82-export-card"><h4>🏫 以學校為單位</h4><div class="small-muted">演出、日期、學校、課程、學生、曲目、聲部。</div><button class="btn gold" onclick="perfV82ExportCsv('school')">下載學校名單 CSV</button></div>
        <div class="perf-v82-export-card"><h4>👤 以學生個人為單位</h4><div class="small-muted">演出、日期、學生、學校、課程、曲目、聲部。</div><button class="btn gold" onclick="perfV82ExportCsv('student')">下載學生名單 CSV</button></div>
      </div>
    </section>`;
}


/* =========================================================
   STUDENT LOGIN PORTAL V9.1
   ---------------------------------------------------------
   真正學生端：
   - 學生需登入
   - 不顯示其他學生下拉選單
   - 不顯示老師管理功能
   - 目前採本機登入狀態，不改同步核心
   登入方式：
   1. 學校
   2. 姓名
   3. 登入代碼
   代碼規則：
   - 若學生資料有 studentCode / loginCode / password，優先使用
   - 若沒有代碼，預設使用姓名登入，方便先測試
   ========================================================= */
let studentPortalTab = "home";
var studentPortalSession = window.studentPortalSession || JSON.parse(localStorage.getItem("studentPortalSession_v91") || "null") || null;
window.studentPortalSession = studentPortalSession;

const StudentPortal = {
  ensureCodes(){
    if(!Array.isArray(state.students)) state.students = [];
    state.students.forEach(st=>{
      if(st.studentCode === undefined && st.loginCode !== undefined) st.studentCode = st.loginCode;
      if(st.studentCode === undefined && st.password !== undefined) st.studentCode = st.password;
    });
  },

  schools(){
    return activeSchools();
  },

  schoolStudents(schoolId){
    const classIds = activeClasses().filter(c=>c.schoolId===schoolId).map(c=>c.id);
    const studentIds = new Set((state.enrollments || []).filter(e=>classIds.includes(e.classId)).map(e=>e.studentId));
    return (state.students || []).filter(st=>studentIds.has(st.id));
  },

  studentClass(studentId){
    const list = classesOfStudent(studentId, true);
    const sid = (typeof studentPortalSession !== "undefined" && studentPortalSession?.studentId === studentId) ? studentPortalSession.schoolId : "";
    return (sid && list.find(c => c.schoolId === sid && c.active !== false))
      || (sid && list.find(c => c.schoolId === sid))
      || list.find(c => c.active !== false) || list[0] || null;
  },

  studentSchool(studentId){
    const cls = this.studentClass(studentId);
    return findById(state.schools || [], cls?.schoolId) || null;
  },

  login(){
    this.ensureCodes();
    const schoolId = document.getElementById("studentLoginSchool")?.value || "";
    const name = (document.getElementById("studentLoginName")?.value || "").trim();
    const code = (document.getElementById("studentLoginCode")?.value || "").trim();

    if(!schoolId || !name){
      return this.loginError("請選擇學校並輸入姓名。");
    }

    const candidates = this.schoolStudents(schoolId);
    const st = candidates.find(s=>String(s.name || "").trim() === name);
    if(!st){
      return this.loginError("找不到這位學生，請確認姓名是否和老師系統裡一樣。");
    }

    const storedCode = String(st.studentCode || st.loginCode || st.password || "").trim();

    // 若老師尚未設定代碼，先允許「姓名登入」方便測試。
    if(storedCode && storedCode !== code){
      return this.loginError("登入代碼不正確。");
    }

    studentPortalSession = {
      studentId: st.id,
      schoolId,
      loginAt: localIsoLikeString()
    };
    localStorage.setItem("studentPortalSession_v91", JSON.stringify(studentPortalSession));
    window.studentPortalSession = studentPortalSession;
    renderStudentPortal();
  },

  loginError(msg){
    const el = document.getElementById("studentLoginError");
    if(el) el.textContent = msg;
  },

  logout(){
    studentPortalSession = null;
    window.studentPortalSession = null;
    localStorage.removeItem("studentPortalSession_v91");
    renderStudentPortal();
  },

  currentStudent(){
    if(!studentPortalSession?.studentId) return null;
    return findById(state.students || [], studentPortalSession.studentId) || null;
  },

  photo(st){
    return studentPhotoUrl(st);
  },

  xp(studentId){
    if(typeof growthXpTotal === "function") return Number(growthXpTotal(studentId)) || 0;
    return (state.growthLogs || []).filter(l=>l.studentId===studentId).reduce((sum,l)=>sum+(Number(l.xp || l.points || 0)||0),0);
  },

  points(studentId){
    if(typeof rewardStudentPoints === "function") return Number(rewardStudentPoints(studentId)) || 0;
    if(typeof studentPoints === "function") return Number(studentPoints(studentId)) || 0;
    const earned = (state.pointLogs || []).filter(l=>l.studentId===studentId).reduce((sum,l)=>sum+(Number(l.points ?? l.amount ?? 0)||0),0);
    const spent = (state.redeemLogs || []).filter(l=>l.studentId===studentId).reduce((sum,l)=>sum+(Number(l.cost ?? l.points ?? 0)||0),0);
    return earned - spent;
  },

  levelFromXp(xp){
    const level = Math.floor(Number(xp || 0) / 100) + 1;
    const current = Number(xp || 0) % 100;
    return {level, current, need:100, percent:Math.min(100,current)};
  },

  growthLogs(studentId){
    return [...(state.growthLogs || [])]
      .filter(l=>l.studentId===studentId)
      .sort((a,b)=>String(b.date || b.createdAt || "").localeCompare(String(a.date || a.createdAt || "")))
      .slice(0,20);
  },

  redeemLogs(studentId){
    return [...(state.redeemLogs || [])]
      .filter(l=>l.studentId===studentId)
      .sort((a,b)=>String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0,20);
  },

  performances(studentId){
    const rows = [];
    (state.performances || []).forEach(p=>{
      (p.songs || []).forEach(song=>{
        (song.assignments || []).forEach(a=>{
          if((a.studentIds || []).includes(studentId)){
            rows.push({
              performance:p,
              song,
              part: typeof PerformanceCore !== "undefined" ? PerformanceCore.studentPart(a, studentId) : (a.studentParts?.[studentId] || a.part || "未指定聲部")
            });
          }
        });
      });
    });
    return rows.sort((a,b)=>String(b.performance.date || "").localeCompare(String(a.performance.date || "")));
  },

  availableRewards(studentId){
    const pts = this.points(studentId);
    const rewards = state.rewards || [];
    return rewards.map(r=>{
      const info = typeof RewardCore !== "undefined" ? RewardCore.discountInfo(r) : {price:Number(r.cost ?? r.price ?? 0), label:""};
      const img = typeof RewardCore !== "undefined" ? RewardCore.imageUrl(r) : (r.imageUrl || r.imgUrl || r.image || "");
      return {reward:r, price:info.price, label:info.label, img, can:pts >= info.price && Number(r.stock ?? 0) > 0};
    }).sort((a,b)=>Number(b.can)-Number(a.can) || a.price-b.price);
  }
};

function renderStudentLogin(){
  StudentPortal.ensureCodes();
  const schools = StudentPortal.schools();

  return `
    <section class="student-login-card">
      <div class="student-login-title">🐾 學生登入</div>
      <div class="student-login-sub">請輸入自己的學校、姓名與登入代碼。登入後只會看到自己的學習頁面。</div>

      <label>學校</label>
      <select id="studentLoginSchool">
        ${schools.map(s=>`<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("")}
      </select>

      <label>姓名</label>
      <input id="studentLoginName" placeholder="請輸入姓名，例如：高海媚">

      <label>登入代碼</label>
      <input id="studentLoginCode" placeholder="若老師尚未設定代碼，可先留空測試" autocomplete="off">

      <div id="studentLoginError" class="student-login-danger"></div>

      <div class="student-login-actions">
        <button class="btn gold" onclick="StudentPortal.login()">登入我的頁面</button>
      </div>

      <div class="note" style="margin-top:14px">
        老師備註：之後可在學生資料加入 studentCode / loginCode / password 作為正式登入代碼。
      </div>
    </section>
  `;
}

function renderStudentPortal(){
  const st = StudentPortal.currentStudent();
  if(!st){
    document.getElementById("app").innerHTML = renderStudentLogin();
    return;
  }

  const cls = StudentPortal.studentClass(st.id);
  const school = StudentPortal.studentSchool(st.id);
  const xp = StudentPortal.xp(st.id);
  const points = StudentPortal.points(st.id);
  const lv = StudentPortal.levelFromXp(xp);

  document.getElementById("app").innerHTML = `
    <section class="card">
      <div class="student-portal-lockbar">
        <div class="student-portal-readonly">🔒 學生端模式：目前登入 ${escapeHtml(st.name || "學生")}</div>
        <button class="btn" onclick="StudentPortal.logout()">登出</button>
      </div>

      <div class="student-portal-hero">
        ${studentPhotoHtml(st,"student-portal-photo",{fallback:"🐾"})}
        <div>
          <div class="student-portal-name">${escapeHtml(st.name || "未命名學生")}</div>
          <div class="student-portal-level">Lv.${lv.level}｜${escapeHtml(school?.name || "未指定學校")}｜${escapeHtml(cls?.name || "未指定課程")}</div>
          <div class="student-progress-bar"><div class="student-progress-fill" style="width:${lv.percent}%"></div></div>
          <div class="small-muted">距離下一級還需要 ${lv.need - lv.current} XP</div>
        </div>
      </div>

      <div class="student-portal-stats">
        <div class="student-stat-card"><b>目前 XP</b><div class="num">${xp}</div></div>
        <div class="student-stat-card"><b>可用點數</b><div class="num">${points}</div></div>
        <div class="student-stat-card"><b>演出曲目</b><div class="num">${StudentPortal.performances(st.id).length}</div></div>
        <div class="student-stat-card"><b>成長紀錄</b><div class="num">${StudentPortal.growthLogs(st.id).length}</div></div>
      </div>

      <div class="student-tabs">
        ${[
          ["home","首頁"],
          ["growth","成長日誌"],
          ["performances","我的演出"],
          ["rewards","我的獎勵"]
        ].map(([id,label])=>`<button class="${studentPortalTab===id?'active':''}" onclick="studentPortalTab='${id}'; renderStudentPortal()">${label}</button>`).join("")}
      </div>
    </section>

    ${studentPortalTab === "home" ? renderStudentPortalHome(st) : ""}
    ${studentPortalTab === "growth" ? renderStudentPortalGrowth(st) : ""}
    ${studentPortalTab === "performances" ? renderStudentPortalPerformances(st) : ""}
    ${studentPortalTab === "rewards" ? renderStudentPortalRewards(st) : ""}
  `;
}

function renderStudentPortalHome(st){
  const growth = StudentPortal.growthLogs(st.id).slice(0,5);
  const perf = StudentPortal.performances(st.id).slice(0,5);
  return `
    <section class="card">
      <h3>🏠 我的學習首頁</h3>
      <div class="grid">
        <div class="card">
          <h3>🌱 最近成長</h3>
          ${growth.length ? growth.map(l=>`
            <div class="student-list-card">
              <b>${escapeHtml(l.type || l.title || "成長紀錄")}</b>
              <span class="student-badge green">+${Number(l.xp || l.points || 0)} XP</span>
              <div class="small-muted">${escapeHtml(l.feedback || l.note || "")}</div>
              <div class="small-muted">${escapeHtml(safeFormatDateTime(l.date || l.createdAt || ""))}</div>
            </div>
          `).join("") : `<div class="student-empty">還沒有成長紀錄。</div>`}
        </div>
        <div class="card">
          <h3>🎭 我的演出</h3>
          ${perf.length ? perf.map(row=>`
            <div class="student-list-card">
              <b>${escapeHtml(row.performance.title || "未命名演出")}</b>
              <div>${escapeHtml(row.song.title || "未命名曲目")}｜${escapeHtml(row.part)}</div>
              <div class="small-muted">${escapeHtml(row.performance.date || "")}｜${escapeHtml(row.performance.location || "")}</div>
            </div>
          `).join("") : `<div class="student-empty">目前沒有演出曲目。</div>`}
        </div>
      </div>
    </section>
  `;
}

function renderStudentPortalGrowth(st){
  const logs = StudentPortal.growthLogs(st.id);
  return `
    <section class="card">
      <h3>🌱 成長日誌</h3>
      ${logs.length ? logs.map(l=>`
        <div class="student-list-card">
          <b>${escapeHtml(l.type || l.title || "成長紀錄")}</b>
          <span class="student-badge green">+${Number(l.xp || l.points || 0)} XP</span>
          <div>${escapeHtml(l.feedback || l.note || "")}</div>
          <div class="small-muted">${escapeHtml(safeFormatDateTime(l.date || l.createdAt || ""))}</div>
        </div>
      `).join("") : `<div class="student-empty">還沒有成長紀錄。</div>`}
    </section>
  `;
}

function renderStudentPortalPerformances(st){
  const rows = StudentPortal.performances(st.id);
  return `
    <section class="card">
      <h3>🎭 我的演出</h3>
      ${rows.length ? rows.map(row=>`
        <div class="student-list-card">
          <b>${escapeHtml(row.performance.title || "未命名演出")}</b>
          <span class="student-badge yellow">${escapeHtml(row.part)}</span>
          <div>曲目：${escapeHtml(row.song.title || "未命名曲目")}</div>
          <div class="small-muted">日期：${escapeHtml(row.performance.date || "未設定")}｜地點：${escapeHtml(row.performance.location || "未設定")}</div>
          ${row.song.rehearsalFocus ? `<div class="note">排練重點：${escapeHtml(row.song.rehearsalFocus)}</div>` : ""}
        </div>
      `).join("") : `<div class="student-empty">目前沒有演出資料。</div>`}
    </section>
  `;
}

function renderStudentPortalRewards(st){
  const rewards = StudentPortal.availableRewards(st.id);
  const logs = StudentPortal.redeemLogs(st.id);
  return `
    <section class="card">
      <h3>🎁 我的獎勵</h3>
      <h4>可兌換獎品</h4>
      <div class="student-reward-mini-grid">
        ${rewards.length ? rewards.slice(0,12).map(item=>`
          <div class="student-reward-mini">
            ${item.img ? `<img ${cachedImgAttrs(item.img)} alt="">` : `<div class="student-portal-photo" style="width:100%;height:120px;border-radius:16px">🎁</div>`}
            <h4>${escapeHtml(item.reward.name || "未命名獎品")}</h4>
            <div>需要：${item.price} 點 ${item.label ? `<span class="student-badge yellow">${escapeHtml(item.label)}</span>` : ""}</div>
            <div>庫存：${Number(item.reward.stock ?? 0)}</div>
            <span class="student-badge ${item.can ? 'green' : ''}">${item.can ? "可以兌換" : "點數不足 / 無庫存"}</span>
          </div>
        `).join("") : `<div class="student-empty">目前沒有獎品。</div>`}
      </div>

      <h4>兌換紀錄</h4>
      ${logs.length ? logs.map(log=>`
        <div class="student-list-card">
          <b>${escapeHtml(log.rewardName || "獎品")}</b>
          <span class="student-badge">-${Number(log.cost || log.points || 0)} 點</span>
          <div class="small-muted">${escapeHtml(safeFormatDateTime(log.date || ""))}</div>
        </div>
      `).join("") : `<div class="student-empty">尚無兌換紀錄。</div>`}
    </section>
  `;
}


/* GROWTH INSIGHT V9.2.1 STABLE */
const GI_PALETTE = ["#2fb37b","#4b8df8","#f2a93b","#8b6cf6","#22a6b3","#d4a017","#e58080","#d95f5f","#6c757d"];
function giEnsureSettings(){
  if(!state.growthSettings) state.growthSettings = {};
  if(!Array.isArray(state.growthSettings.growthTypes) || !state.growthSettings.growthTypes.length){
    state.growthSettings.growthTypes = [
      {id:"breath",name:"氣息",defaultXp:10,color:"#2fb37b",active:true,order:1},
      {id:"tone",name:"音色",defaultXp:10,color:"#4b8df8",active:true,order:2},
      {id:"rhythm",name:"節奏",defaultXp:10,color:"#f2a93b",active:true,order:3},
      {id:"reading",name:"視譜",defaultXp:10,color:"#8b6cf6",active:true,order:4},
      {id:"ensemble",name:"合奏",defaultXp:10,color:"#22a6b3",active:true,order:5},
      {id:"help",name:"幫助同學",defaultXp:15,color:"#d4a017",active:true,order:6}
    ];
  }
  state.growthSettings.growthTypes.forEach((t,i)=>{ if(!t.id) t.id="gt_"+i+"_"+Date.now(); if(!t.name) t.name="未命名"; if(t.defaultXp===undefined) t.defaultXp=10; if(!t.color) t.color=GI_PALETTE[i%GI_PALETTE.length]; if(t.active===undefined) t.active=true; if(t.order===undefined) t.order=i+1; });
}
function giType(id){ giEnsureSettings(); return (state.growthSettings.growthTypes||[]).find(t=>t.id===id || t.name===id) || growthTypeById(id); }
function giColor(id){ return giType(id)?.color || "#7fc8a9"; }
function giName(id){ return giType(id)?.name || growthTypeName(id); }
function giSetQuick(studentId,typeId){ const t=giType(typeId); const typeEl=document.getElementById(`growthType_${studentId}`); const xpEl=document.getElementById(`growthXp_${studentId}`); if(typeEl) typeEl.value=t.id; if(xpEl) xpEl.value=Number(t.defaultXp||0); }
function giRenderButtons(studentId){ giEnsureSettings(); return growthTypes().map(t=>`<button class="gi-type-btn" style="background:${giColor(t.id)}" onclick="giSetQuick('${studentId}','${t.id}')">${escapeHtml(t.name)} ${Number(t.defaultXp)>=0?'+':''}${Number(t.defaultXp||0)}</button>`).join(""); }
function giDistribution(studentId){ const map=new Map(); let total=0; growthLogsOf(studentId).forEach(log=>{ const xp=Math.max(0,Number(log.xp)||0); if(!xp) return; const id=log.type||"unknown"; const item=map.get(id)||{id,name:giName(id),color:giColor(id),xp:0}; item.xp+=xp; total+=xp; map.set(id,item); }); return {items:[...map.values()].sort((a,b)=>b.xp-a.xp),total}; }
function giRenderInsight(studentId){ const {items,total}=giDistribution(studentId); if(!total) return `<div class="gi-box"><div class="gi-title">📊 能力洞察分析</div><div class="small-muted">尚無足夠資料。新增成長日誌後會自動顯示彩色能力比例。</div></div>`; const top=items.slice(0,2).map(x=>x.name).join("、"); return `<div class="gi-box"><div class="gi-title">📊 能力洞察分析：目前強項偏向 ${escapeHtml(top)}</div><div class="gi-bar">${items.map(x=>`<div class="gi-seg" style="width:${Math.max(3,x.xp/total*100)}%;background:${x.color}" title="${escapeHtml(x.name)} ${x.xp}XP"></div>`).join("")}</div><div class="gi-legend">${items.map(x=>`<span class="gi-chip" style="background:${x.color}">${escapeHtml(x.name)} ${x.xp}XP｜${Math.round(x.xp/total*100)}%</span>`).join("")}</div></div>`; }

function render(){
  if(typeof startClassMode !== 'undefined' && startClassMode){ renderStartClassMode(); setTimeout(renderSyncStatus,0); return; }
  if(typeof quickClassMode !== "undefined" && quickClassMode){
    renderQuickClassMode();
    setTimeout(renderSyncStatus,0);
    return;
  }

  v7NormalizeState();
  safeCurrentPage();

  setTimeout(applyThemeMode,0);
  setTimeout(renderSyncStatus,0);

  const logo = document.getElementById("logoTitle");
  if(logo) logo.textContent = "🎵 " + (state.settings?.systemName || "教學管理系統");

  const title = document.getElementById("pageTitle");
  if(title) title.textContent = v7PageTitle(currentPage);

  v7SafeRender();
  setTimeout(ensureStartClassEntryButton,0);
}

/* =========================================================
   6. CLASSROOM
   ========================================================= */

function showGrowthProfile(studentId){
  const student = findById(state.students,studentId);
  if(!student) return;
  const xp = growthXpTotal(studentId);
  const level = growthLevelInfo(xp);
  const logs = allGrowthLogsForStudent(studentId);
  const topTypes = growthTopTypes(studentId,5);
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-panel">
      <button class="modal-close" onclick="this.closest('.modal-backdrop').remove()">×</button>
      <h2>🌱 ${escapeHtml(student.name)} 的成長檔案</h2>
      <div class="growth-profile-grid">
        <div class="growth-profile-card">
          <h3>冒險等級</h3>
          <div style="font-size:24px;font-weight:900">${escapeHtml(level.current.title)}｜LV${level.current.level}</div>
          <div class="note">累積 XP：${xp}<br>${level.next ? `距離 LV${level.next.level} 還需要 ${Number(level.next.xp)-xp} XP` : "已達目前最高等級"}</div>
          <div class="growth-progress"><span style="width:${level.progress}%"></span></div>
        </div>
        ${typeof abilityRadarHtml === "function" ? `<div class="growth-profile-card growth-profile-radar">${abilityRadarHtml(studentId)}</div>` : ""}
        <div class="growth-profile-card">
          <h3>主要成長方向</h3>
          ${topTypes.map(t=>`<div class="growth-log-item"><b>${escapeHtml(t.name)}</b>｜${t.count} 次｜${t.xp} XP</div>`).join("") || `<div class="small-muted">尚無資料。</div>`}
        </div>
      </div>
      <h3>全部成長日誌</h3>
      <div style="max-height:45vh;overflow:auto">
        ${logs.map(log=>`
          <div class="growth-log-item">
            <b>${escapeHtml(growthTypeName(log.type))}</b>
            <span class="growth-xp">${Number(log.xp)||0 ? `+${Number(log.xp)||0} XP` : ""}</span><br>
            ${escapeHtml(log.feedback || "")}<br>
            <span class="small-muted">${formatDateTime(log.date)}</span>
                    <div class="log-actions">
                      <button class="btn small ghost" onclick="correctGrowthLog('${log.id}')">修正XP</button>
                      <button class="btn small danger-soft" onclick="deleteGrowthLog('${log.id}')">刪除</button>
                    </div>
          </div>
        `).join("") || `<div class="note">尚無成長日誌。</div>`}
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}


function renderClassroom(){
  const activeEl = document.activeElement;
  if(activeEl && document.getElementById('app')?.contains(activeEl) && /^(TEXTAREA|INPUT)$/.test(activeEl.tagName||'')){
    if(!window.__renderClassroomPendingRerender){
      window.__renderClassroomPendingRerender = true;
      /* 2026-09-29：這裡重繪整個 #app（含右上「今天課堂流程」等四張卡片）
         是直接整包用 state 重畫，不是只補畫一小塊。如果使用者正在某個
         欄位打字、還沒按各卡片自己的「儲存」，這裡在 blur 當下重畫就會
         直接把整個畫面換成 state 裡舊的（沒有剛打的字）版本，等於把
         使用者剛打的字洗掉——即使之後使用者按下儲存，存的也已經是被
         洗掉的空字串。先呼叫 lessonFlushPendingBeforeSync() 把四張課程
         紀錄卡片目前畫面上的內容收進 state，再重繪就不會遺失。 */
      activeEl.addEventListener('blur', function(){ window.__renderClassroomPendingRerender=false; try{ window.lessonFlushPendingBeforeSync?.(); }catch(e){} try{ renderClassroom(); }catch(e){} }, {once:true});
    }
    return;
  }
  ensureClassContext();

  const note = state.courseNotes.find(n => n.classId === classContext.classId && n.date === classContext.date && (n.termId || currentAcademicTermId(n.date)) === classContext.termId)?.content || "";
  const previousNotes = state.courseNotes
    .filter(n => n.classId === classContext.classId && n.date < classContext.date && (n.termId || currentAcademicTermId(n.date)) === classContext.termId)
    .sort((a,b)=>b.date.localeCompare(a.date))
    .slice(0,5);
  const students = studentsByClass(classContext.classId);

  document.getElementById("app").innerHTML = `
    <div class="grid">
      ${todayScheduleHtml()}
      <section class="card col-12">
        <div class="row">
          <div class="f3">
            <label>學年 / 學期</label>
            <select onchange="classContext.termId=this.value; render()">
              ${optionList(activeTerms(),classContext.termId)}
            </select>
          </div>
          <div class="f3">
            <label>學校</label>
            <select onchange="classContext.schoolId=this.value; classContext.classId=null; classContext.__manualOverride=true; render()">
              ${optionList(activeSchools(),classContext.schoolId)}
            </select>
          </div>
          <div class="f3">
            <label>課程單位</label>
            <select onchange="classContext.classId=this.value; classContext.__manualOverride=true; render()">
              ${optionList(classesBySchool(classContext.schoolId),classContext.classId)}
            </select>
          </div>
          <div class="f3">
            <label>日期</label>
            <input type="date" value="${classContext.date}" onchange="classContext.date=this.value; addClassDate(classContext.termId,classContext.classId,this.value)">
          </div>
        </div>
      </section>

      ${typeof attRemindersHtml === "function" ? attRemindersHtml() : ""}
      ${lastLessonReminderHtml()}
      <section class="card col-12">
        <div class="tabs classroom-tabs">
          <button class="${classroomTab==='rollcall'?'active':''}" onclick="classroomTab='rollcall'; render()">點名操作</button>
          <button class="${classroomTab==='attendance'?'active':''}" onclick="classroomTab='attendance'; render()">出席表</button>
          <button class="${classroomTab==='notes'?'active':''}" onclick="classroomTab='notes'; render()">課程紀錄</button>
          <button class="${classroomTab==='progress'?'active':''}" onclick="classroomTab='progress'; render()">📚 班級進度</button>
          <button class="${classroomTab==='grades'?'active':''}" onclick="classroomTab='grades'; render()">📝 作業成績</button>
        </div>
        <div id="classroomBody"></div>
      </section>
    </div>
  `;

  if(classroomTab === "rollcall") renderClassroomRollcall(students);
  if(classroomTab === "attendance") renderClassroomAttendanceTable(students);
  if(classroomTab === "notes") renderClassroomNotes(note, previousNotes);
  if(classroomTab === "progress") renderClassroomProgress(students);
  if(classroomTab === "grades") renderClassroomGrades();
}
/* 2026-12-08 作業成績從「班級進度」搬到自己的分頁 */
function renderClassroomGrades(){
  const container = document.getElementById("classroomBody");
  const cid = classContext.classId;
  if(!cid){ container.innerHTML = `<div class="note">請先選擇班級。</div>`; return; }
  container.innerHTML = `<div class="progress-wrap grades-wrap">${renderAssignmentsSection(cid)}</div>`;
}

/* =========================================================
   忘帶紀錄（沒帶資料夾／沒帶鉛筆盒／譜不見）
   - 每位學生每堂課每一項只記一次；再按一次是取消（點數加回）
   - 紀錄在 state.forgotLogs，跟著整包資料上傳／讀取
   - 扣點數寫一筆點數紀錄，原因就是項目名稱
   ========================================================= */
function forgotItems(){
  return [
    {id:"folder", name:"沒帶資料夾", short:"資料夾", label:"資料夾", icon:"📁"},
    {id:"pencil", name:"沒帶鉛筆盒", short:"鉛筆盒", label:"鉛筆盒", icon:"✏️"},
    {id:"score",  name:"譜不見",     short:"譜",     label:"譜不見", icon:"🎼"}
  ];
}
function forgotItemById(id){ return forgotItems().find(x=>x.id===id) || {id, name:id, short:id, icon:"🎒"}; }
function forgotLogsList(){
  if(!Array.isArray(state.forgotLogs)) state.forgotLogs = [];
  return state.forgotLogs;
}
function forgotPointFor(itemId){
  const v = state.settings?.forgotPoints?.[itemId];
  if(Number.isFinite(Number(v)) && v !== "" && v !== null && v !== undefined) return Math.abs(Number(v));
  /* 沒設定過：沿用原本自訂的同名點數按鈕（例如「沒帶筆 -1」） */
  const act = (state.pointActions || []).find(a=>a && a.active !== false && forgotItemForActionName(a.name) === itemId && Number(a.amount) < 0);
  return act ? Math.abs(Number(act.amount)) : 1;
}
function forgotAlertThreshold(){
  const v = Number(state.settings?.forgotAlert);
  return Number.isFinite(v) && v > 0 ? v : 3;
}
function forgotLogTerm(log){ return log.termId || currentAcademicTermId(log.date); }
function forgotTodayLog(studentId, itemId, classId=classContext.classId, date=classContext.date){
  return forgotLogsList().find(l=>l.studentId===studentId && l.item===itemId && l.classId===classId && l.date===date) || null;
}
/* 學生在某學期各項忘帶次數 {folder:2, pencil:0, score:1, total:3} */
function forgotCounts(studentId, termId=classContext.termId || currentAcademicTermId()){
  const out = {total:0};
  forgotItems().forEach(it=>out[it.id]=0);
  forgotLogsList().forEach(l=>{
    if(l.studentId !== studentId || forgotLogTerm(l) !== termId) return;
    out[l.item] = (out[l.item] || 0) + 1; out.total++;
  });
  return out;
}
/* 常忘帶：任一項本學期次數達到提醒門檻 */
function forgotFrequentItems(studentId, termId){
  const c = forgotCounts(studentId, termId), th = forgotAlertThreshold();
  return forgotItems().filter(it=>c[it.id] >= th).map(it=>({...it, count:c[it.id]}));
}
function forgotRerender(){
  try{
    if(typeof startClassMode !== "undefined" && startClassMode && typeof renderStartClassMode === "function") renderStartClassMode();
    else render();
  }catch(e){ try{ render(); }catch(_){} }
}
function forgotToggle(studentId, itemId){
  const classId = classContext.classId, date = classContext.date;
  if(!studentId || !classId || !date) return {ok:false};
  const item = forgotItemById(itemId);
  const student = findById(state.students, studentId);
  const existing = forgotTodayLog(studentId, itemId, classId, date);
  if(existing){
    const back = Number(existing.points || 0);
    state.forgotLogs = forgotLogsList().filter(l=>l !== existing);
    if(back){
      state.points[studentId] = (Number(state.points[studentId]) || 0) + back;
      state.pointLogs.push({id:makeId(), studentId, amount:back, reason:`取消：${item.name}`, date:new Date().toISOString()});
    }
    try{ recordActivity("forgot", `${student?.name || "學生"} 取消：${item.name}${back ? `（+${back}）` : ""}`, {studentId, item:itemId}); }catch(e){}
    saveState();
    try{ markDirty(`取消${item.name}`); }catch(e){}
    forgotRerender();
    try{ showToast(`已取消：${student?.name || ""} ${item.name}`, {icon:"↩️ "}); }catch(e){}
    return {ok:true, removed:true};
  }
  const pts = forgotPointFor(itemId);
  const log = {id:makeId(), studentId, classId, termId:classContext.termId || currentAcademicTermId(date), date, item:itemId, points:pts, at:new Date().toISOString()};
  forgotLogsList().push(log);
  if(pts){
    state.points[studentId] = (Number(state.points[studentId]) || 0) - pts;
    state.pointLogs.push({id:makeId(), studentId, amount:-pts, reason:item.name, date:new Date().toISOString()});
  }
  try{ recordActivity("forgot", `${student?.name || "學生"} ${item.name}${pts ? `（-${pts}）` : ""}`, {studentId, item:itemId}); }catch(e){}
  saveState();
  try{ markDirty(item.name); }catch(e){}
  forgotRerender();
  const n = forgotCounts(studentId)[itemId];
  try{
    showToast(`${student?.name || ""} ${item.name}${pts ? `（-${pts} 點）` : ""}｜本學期第 ${n} 次`, {icon:item.icon + " ", ms:5000, actionLabel:"復原", onAction:()=>{
      if(forgotTodayLog(studentId, itemId, classId, date)) forgotToggle(studentId, itemId);
    }});
  }catch(e){}
  return {ok:true, added:true, count:n};
}
/* 點名卡片／開始上課詳細面板裡的三個按鈕 */
function forgotButtonsHtml(studentId){
  const c = forgotCounts(studentId), th = forgotAlertThreshold();
  return `
    <div class="rc-group forgot-row" data-forgot-row="${escapeHtml(studentId)}">
      <span class="rc-label">忘帶</span>
      <div class="rc-btns">
        ${forgotItems().map(it=>{
          const on = !!forgotTodayLog(studentId, it.id);
          const pts = forgotPointFor(it.id);
          const n = c[it.id];
          return `<button type="button" class="rc-btn forgot-btn ${on?"on":""} ${n>=th?"often":""}" data-forgot-item="${it.id}" aria-pressed="${on}" title="${escapeHtml(it.name)}${pts ? `，扣 ${pts} 點` : ""}｜本學期 ${n} 次" onclick="event.stopPropagation();forgotToggle('${studentId}','${it.id}')">${it.icon} <span class="forgot-label">${it.label || it.name}</span><span class="forgot-count" aria-label="本學期 ${n} 次">${n}</span></button>`;
        }).join("")}
      </div>
    </div>
  `;
}
/* 點名卡片的點數按鈕：跟忘帶按鈕重複的自訂按鈕（沒帶資料夾、沒帶筆、譜不見…）不再顯示，改用忘帶按鈕記錄 */
function forgotItemForActionName(name){
  const n = String(name || "");
  if(/資料夾/.test(n) && /沒帶|忘/.test(n)) return "folder";
  if(/(鉛筆盒|筆袋|沒帶筆|忘了帶筆|忘記帶筆)/.test(n)) return "pencil";
  if(/(譜不見|沒帶譜|忘了帶譜|忘記帶譜|樂譜不見)/.test(n)) return "score";
  return "";
}
function rollcallPointActions(){
  return activePointActions().filter(a=>!forgotItemForActionName(a.name));
}
/* 常忘帶的小標記（卡片上） */
function forgotBadgeHtml(studentId){
  const list = forgotFrequentItems(studentId);
  if(!list.length) return "";
  return `<span class="forgot-badge" title="本學期常忘帶：${escapeHtml(list.map(x=>`${x.short} ${x.count} 次`).join("、"))}">⚠️ ${list.map(x=>`${x.icon}${x.count}`).join(" ")}</span>`;
}
/* 點名頁上方：本班常忘帶的同學 */
function forgotFrequentStripHtml(students){
  const rows = students.map(st=>({st, list:forgotFrequentItems(st.id)})).filter(r=>r.list.length);
  if(!rows.length) return "";
  return `
    <div class="forgot-strip">
      <b>⚠️ 本學期常忘帶（${forgotAlertThreshold()} 次以上）</b>
      ${rows.map(r=>`<span class="forgot-strip-item">${escapeHtml(r.st.name)}：${r.list.map(x=>`${x.short} ${x.count}`).join("、")}</span>`).join("")}
    </div>
  `;
}

/* 統計排行 →「忘帶統計」：期末整理 */
let forgotStatsTermId = "";
function forgotStatsRows(students, termId){
  return students.map(st=>{
    const logs = forgotLogsList().filter(l=>l.studentId===st.id && forgotLogTerm(l)===termId)
      .sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    const c = {total:logs.length, points:logs.reduce((s,l)=>s+(Number(l.points)||0),0)};
    forgotItems().forEach(it=>c[it.id]=logs.filter(l=>l.item===it.id).length);
    return {student:st, logs, ...c};
  }).sort((a,b)=>b.total-a.total || String(a.student.name).localeCompare(String(b.student.name)));
}
function renderForgotStatsCard(students, scopeLabel){
  const termId = forgotStatsTermId || classContext.termId || currentAcademicTermId();
  const rows = forgotStatsRows(students, termId);
  const hit = rows.filter(r=>r.total);
  const items = forgotItems();
  const sum = id=>hit.reduce((s,r)=>s+r[id],0);
  return `
    <section class="card col-12 forgot-stats">
      <h3>🎒 忘帶統計｜${escapeHtml(scopeLabel)}</h3>
      <div class="row">
        <div class="f4"><label>學期</label>
          <select onchange="forgotStatsTermId=this.value; render()">${optionList(activeTerms(), termId)}</select>
        </div>
      </div>
      <div class="forgot-stats-actions"><button class="btn" onclick="forgotStatsCopy()">📋 複製表格（可貼到 Excel／Google 試算表）</button></div>
      <div class="note">共 ${students.length} 位學生，其中 ${hit.length} 位有忘帶紀錄；${items.map(it=>`${it.short} ${sum(it.id)} 次`).join("、")}。紅色代表單項達到 ${forgotAlertThreshold()} 次。</div>
      ${hit.length ? `
        <table class="table" id="forgotStatsTable">
          <tr><th>學生</th><th>班級</th>${items.map(it=>`<th>${it.icon} ${it.short}</th>`).join("")}<th>合計</th><th>扣點</th><th>日期</th></tr>
          ${hit.map(r=>`
            <tr>
              <td><b>${escapeHtml(r.student.name)}</b></td>
              <td>${escapeHtml(studentClassNames(r.student.id))}</td>
              ${items.map(it=>`<td class="${r[it.id]>=forgotAlertThreshold()?"forgot-hot":""}">${r[it.id] || ""}</td>`).join("")}
              <td><b>${r.total}</b></td>
              <td>${r.points ? `-${r.points}` : ""}</td>
              <td class="forgot-dates">${r.logs.map(l=>`${escapeHtml(String(l.date).slice(5))} ${forgotItemById(l.item).short}`).join("、")}</td>
            </tr>
          `).join("")}
        </table>
      ` : `<div class="note">這個範圍、這個學期還沒有忘帶紀錄。</div>`}
    </section>
  `;
}
/* 2026-11-28：期末學生摘要（打成績、寫評語用） */
let termSummaryTermId = "";
function inTerm(rec, termId){
  if(!rec) return false;
  if(rec.termId) return rec.termId === termId;
  const d = rec.date || rec.createdAt || rec.at;
  if(!d) return false;
  try{ return currentAcademicTermId(d) === termId; }catch(e){ return false; }
}
function termSummaryRows(students, termId){
  const ids = new Set(students.map(s=>s.id));
  const by = list => { const m = new Map(); (list || []).forEach(x=>{ if(x && ids.has(x.studentId) && inTerm(x, termId)){ if(!m.has(x.studentId)) m.set(x.studentId, []); m.get(x.studentId).push(x); } }); return m; };
  const att = by(state.attendance), pts = by(state.pointLogs), xp = by(state.growthLogs), red = by(state.redeemLogs), ex = by(state.examLogs), hw = by(state.homeworkChecks);
  return students.map(st=>{
    const a = att.get(st.id) || [];
    const cnt = k => a.filter(r=>r.status === k).length;
    const p = pts.get(st.id) || [];
    const g = xp.get(st.id) || [];
    const r = red.get(st.id) || [];
    const e = ex.get(st.id) || [];
    const fc = forgotCounts(st.id, termId);
    const feedback = g.slice().sort((x,y)=>String(y.date||"").localeCompare(String(x.date||"")))
      .map(x=>String(x.feedback || "").trim()).filter(t=>t && !/^開始上課/.test(t) && !/^XP 修正/.test(t));
    return {
      student:st,
      total:a.length, present:cnt("present"), late:cnt("late"), leave:cnt("leave"), sick:cnt("sick"), absent:cnt("absent"),
      rate:a.length ? Math.round((cnt("present") + cnt("late")) / a.length * 100) : null,   /* 遲到也算有來 */
      earned:p.reduce((s,x)=>s + Math.max(0, Number(x.amount)||0), 0),
      spent:p.reduce((s,x)=>s + Math.min(0, Number(x.amount)||0), 0),
      balance:Number(state.points?.[st.id]) || 0,
      xp:g.reduce((s,x)=>s + (Number(x.xp)||0), 0),
      forgot:fc.total || 0,
      forgotDetail:forgotItems().filter(it=>fc[it.id]).map(it=>`${it.short} ${fc[it.id]}`).join("、"),
      hwDone:(hw.get(st.id) || []).filter(x=>x.done===true).length,
      hwTotal:(hw.get(st.id) || []).length,
      redeemCount:r.length, redeemNames:r.map(x=>x.rewardName || "獎品"),
      passCount:e.filter(x=>x.type === "pass").length,
      level:levelLabel(st),
      feedback:[...new Set(feedback)].slice(0,3)
    };
  });
}
function renderTermSummaryCard(students, scopeLabel){
  const termId = termSummaryTermId || classContext.termId || currentAcademicTermId();
  const rows = termSummaryRows(students, termId);
  __termCardSource = {students, termId, scopeLabel};
  const avg = (f)=>{ const v = rows.map(f).filter(x=>x !== null); return v.length ? Math.round(v.reduce((s,x)=>s+x,0)/v.length) : "-"; };
  return `
    <section class="card col-12 term-summary">
      <h3>🧾 學期摘要｜${escapeHtml(scopeLabel)}</h3>
      <div class="row">
        <div class="f4"><label>學期</label>
          <select onchange="termSummaryTermId=this.value; render()">${optionList(activeTerms(), termId)}</select>
        </div>
      </div>
      <div class="forgot-stats-actions"><button class="btn" onclick="tableCopy('termSummaryTable')">📋 複製表格（可貼到 Excel／Google 試算表）</button><button class="btn primary" onclick="openTermCards()">🖨️ 列印期末小卡</button></div>
      <div class="note">共 ${rows.length} 位學生｜平均出席率 ${avg(r=>r.rate)}%｜平均獲得點數 ${avg(r=>r.earned)}｜平均 XP ${avg(r=>r.xp)}。出席率＝（出席＋遲到）÷點名次數（遲到也是有來；請假、病假另列）；點數、XP、兌換只算這學期，「目前點數」是現在的餘額。</div>
      ${rows.length ? `
      <div class="term-summary-wrap">
        <table class="table" id="termSummaryTable">
          <tr><th>學生</th><th>班級</th><th>出席率</th><th>出席</th><th>遲到</th><th>請假</th><th>病假</th><th>缺席</th><th>獲得點數</th><th>使用點數</th><th>目前點數</th><th>XP</th><th>忘帶</th><th>功課（做了／檢查）</th><th>兌換</th><th>升級</th><th>目前等級</th><th>老師回饋（最近 3 則）</th></tr>
          ${rows.map(r=>`
            <tr>
              <td><b>${escapeHtml(r.student.name)}</b></td>
              <td>${escapeHtml(studentClassNames(r.student.id))}</td>
              <td class="${r.rate !== null && r.rate < 80 ? "forgot-hot" : ""}">${r.rate === null ? "－" : r.rate + "%"}</td>
              <td>${r.present}/${r.total}</td><td>${r.late || ""}</td><td>${r.leave || ""}</td><td>${r.sick || ""}</td><td class="${r.absent >= 3 ? "forgot-hot" : ""}">${r.absent || ""}</td>
              <td>${r.earned ? "+" + r.earned : ""}</td><td>${r.spent || ""}</td><td><b>${r.balance}</b></td>
              <td>${r.xp || ""}</td>
              <td class="${r.forgot >= forgotAlertThreshold() ? "forgot-hot" : ""}">${r.forgot || ""}</td>
              <td class="${r.hwTotal - r.hwDone >= 2 ? "forgot-hot" : ""}">${r.hwTotal ? `${r.hwDone}/${r.hwTotal}` : ""}</td>
              <td title="${escapeHtml(r.redeemNames.join("、"))}">${r.redeemCount ? `${r.redeemCount}（${escapeHtml(r.redeemNames.join("、"))}）` : ""}</td>
              <td>${r.passCount || ""}</td>
              <td>${escapeHtml(r.level)}</td>
              <td class="term-feedback">${escapeHtml(r.feedback.join("；"))}</td>
            </tr>`).join("")}
        </table>
      </div>` : `<div class="note">這個範圍沒有學生。</div>`}
    </section>`;
}
/* 期末小卡：一位學生一張，可以先改「老師的話」再列印（給家長或學校） */
let __termCardSource = null, __termCardEdits = {};
function termCardHtml(r, termId){
  const st = r.student;
  const words = __termCardEdits[`${termId}|${st.id}`] ?? r.feedback.join("。");
  const att = r.total ? `出席 ${r.present} 次${r.late ? `、遲到 ${r.late} 次` : ""}${r.leave ? `、請假 ${r.leave} 次` : ""}${r.sick ? `、病假 ${r.sick} 次` : ""}${r.absent ? `、缺席 ${r.absent} 次` : ""}（共 ${r.total} 堂，出席率 ${r.rate}%）` : "這學期沒有點名紀錄";
  return `
    <article class="term-card" data-sid="${escapeHtml(st.id)}">
      <header><div class="term-card-name">🎵 ${escapeHtml(st.name)}</div><div class="term-card-sub">${escapeHtml(studentClassNames(st.id))}｜${escapeHtml(termName(termId))}</div></header>
      <dl>
        <dt>目前等級</dt><dd>${escapeHtml(r.level)}${r.passCount ? `（這學期升級 ${r.passCount} 次）` : ""}</dd>
        <dt>出席</dt><dd>${escapeHtml(att)}</dd>
        <dt>成長</dt><dd>累積 ${r.xp} XP｜獲得 ${r.earned} 點</dd>
        <dt>回家功課</dt><dd>${r.hwTotal ? `檢查 ${r.hwTotal} 次，做了 ${r.hwDone} 次（${Math.round(r.hwDone / r.hwTotal * 100)}%）` : "這學期沒有檢查紀錄"}</dd>
        <dt>忘帶</dt><dd>${r.forgot ? `${r.forgot} 次（${escapeHtml(r.forgotDetail)}）` : "沒有忘帶 👍"}</dd>
      </dl>
      <div class="term-card-words-label">老師的話</div>
      <div class="term-card-words" contenteditable="true" oninput="__termCardEdits['${termId}|${escapeHtml(st.id)}']=this.innerText">${escapeHtml(words)}</div>
    </article>`;
}
function openTermCards(){
  const src = __termCardSource;
  if(!src || !src.students.length) return showToast("這個範圍沒有學生");
  const rows = termSummaryRows(src.students, src.termId);
  closeTermCards();
  const view = document.createElement("div");
  view.id = "termCardsView";
  view.innerHTML = `
    <div class="term-cards-toolbar">
      <div><b>🖨️ 期末小卡｜${escapeHtml(src.scopeLabel)}｜${escapeHtml(termName(src.termId))}｜${rows.length} 張</b>
        <div class="small-muted">「老師的話」可以直接點進去修改（只用在這次列印，不會改到成長日誌）。空白的會留線，可以列印後手寫。要存成 PDF：按「列印」後，印表機選「另存為 PDF」（iPad 在列印畫面按分享 → 儲存到檔案）。</div></div>
      <div class="term-cards-actions"><button class="btn primary" onclick="window.print()">🖨️ 列印</button><button class="btn" onclick="closeTermCards()">關閉</button></div>
    </div>
    <div class="term-cards">${rows.map(r=>termCardHtml(r, src.termId)).join("")}</div>`;
  document.body.appendChild(view);
  document.body.classList.add("term-cards-open");
  view.scrollTop = 0;
}
function closeTermCards(){
  document.getElementById("termCardsView")?.remove();
  document.body.classList.remove("term-cards-open");
}
function tableCopy(tableId){
  const table = document.getElementById(tableId);
  if(!table) return showToast("沒有可以複製的資料");
  const text = [...table.rows].map(tr=>[...tr.cells].map(td=>td.innerText.replace(/\s+/g," ").trim()).join("\t")).join("\n");
  const fallback = ()=>{
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); showToast("已複製表格"); }catch(e){ alert("複製失敗，請手動選取表格"); }
    ta.remove();
  };
  try{ navigator.clipboard.writeText(text).then(()=>showToast("已複製表格"), fallback); }catch(e){ fallback(); }
}
function forgotStatsCopy(){
  const table = document.getElementById("forgotStatsTable");
  if(!table) return showToast("沒有可以複製的資料");
  const text = [...table.rows].map(tr=>[...tr.cells].map(td=>td.innerText.replace(/\s+/g," ").trim()).join("\t")).join("\n");
  const fallback = ()=>{
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); showToast("已複製表格"); }catch(e){ alert("複製失敗，請手動選取表格"); }
    ta.remove();
  };
  try{ navigator.clipboard.writeText(text).then(()=>showToast("已複製表格"), fallback); }catch(e){ fallback(); }
}

/* 2026-12：點名「精簡」版面：照片縮小、按鈕排成一列，一個畫面看得到更多學生；記在這台裝置 */
function rollcallCompact(){ try{ return localStorage.getItem("bt_rollcall_compact") === "1"; }catch(e){ return false; } }
function setRollcallCompact(on){
  try{ localStorage.setItem("bt_rollcall_compact", on ? "1" : "0"); }catch(e){}
  const y = window.scrollY; render(); requestAnimationFrame(()=>window.scrollTo(0,y));
}
function renderClassroomRollcall(students){
  const container = document.getElementById("classroomBody");
  if(!students.length){
    container.innerHTML = `<div class="note">這個課程目前沒有學生。請到「設定中心 → 學生設定」新增學生並勾選課程。</div>`;
    return;
  }

  /* 先建好今天的出席表，不用每位學生都從頭找一遍 */
  const todayStatus = new Map();
  for(const a of state.attendance){
    if(a.classId === classContext.classId && a.date === classContext.date && !todayStatus.has(a.studentId)) todayStatus.set(a.studentId, a.status || "");
  }
  const compact = rollcallCompact();
  const ind = classIsIndividual(classContext.classId);
  const off = new Set(ind ? students.filter(s => !studentExpectedOn(classContext.classId, s.id, classContext.date)).map(s => s.id) : []);
  if(off.size) students = [...students.filter(s => !off.has(s.id)), ...students.filter(s => off.has(s.id))];
  container.innerHTML = `
    <div class="rc-view-switch" role="group" aria-label="點名版面">
      <span class="rc-tools"><button type="button" class="btn" onclick="openPickStudent()">🎲 抽人</button><button type="button" class="btn" onclick="openClassPoints()">🎁 全班加點</button></span>
      <span>版面</span>
      <button type="button" class="${compact ? "" : "active"}" aria-pressed="${!compact}" onclick="setRollcallCompact(false)">一般</button>
      <button type="button" class="${compact ? "active" : ""}" aria-pressed="${compact}" onclick="setRollcallCompact(true)">精簡（一次看更多人）</button>
    </div>
    ${forgotFrequentStripHtml(students)}
    <section id="studentCards" class="${compact ? "rc-compact" : ""}">
      ${students.map(student => {
        const status = todayStatus.get(student.id) || "";
        const point = Number(state.points[student.id] || 0);
        const xpTotal = growthXpTotal(student.id);
        const lv = growthLevelInfo(xpTotal);
        return `
          <article class="card student-card rc-card ${off.has(student.id) ? "rc-off" : ""}">
            <div class="rc-who">
              ${studentPhotoHtml(student,"student-avatar",{fallback:"👦",fallbackStyle:"display:flex;align-items:center;justify-content:center;font-size:24px"})}
              <div class="rc-who-text">
                <div class="student-name">${escapeHtml(student.name)}</div>
                <div class="student-meta">${escapeHtml(studentLine(student,classContext.classId))}</div>
                <div class="rc-tags">
                  <span class="status-pill ${statusClass(status)}">${statusText(status)}</span>
                  ${off.has(student.id) ? `<span class="rc-off-tag">今天不用上</span>` : ""}
                  <span class="rc-points">⭐ ${point} 點</span>
                  ${helperBadgeHtml(student.id)}
                  ${forgotBadgeHtml(student.id)}
                  ${quietBadgeHtml(student.id)}
                </div>
              </div>
            </div>

            <div class="rc-actions">
              <div class="rc-group">
                <span class="rc-label">出席</span>
                <div class="rc-btns">
                  ${[["present",`出席 +${state.settings.attendPoint}`,"rc-present"],["late","遲到","rc-late"],["leave","請假","rc-leave"],["sick","病假","rc-sick"],["absent","缺席","rc-absent"]].map(([v,label,cls])=>`
                    <button class="rc-btn ${cls} ${status===v?"on":""}" aria-pressed="${status===v}" onclick="setAttendance('${student.id}','${classContext.classId}','${classContext.date}','${v}')">${label}</button>
                  `).join("")}
                </div>
              </div>
              <div class="rc-group">
                <span class="rc-label">點數</span>
                <div class="rc-btns">
                  ${rollcallPointActions().map(action=>`
                    <button class="rc-btn ${Number(action.amount)>=0 ? "rc-plus" : "rc-minus"}" onclick='addPoints("${student.id}",${Number(action.amount)||0},${jsString(action.name)})'>${escapeHtml(action.name)}</button>
                  `).join("")}
                </div>
              </div>
              ${forgotButtonsHtml(student.id)}
              ${window.ST140_PanfluteFeedback?.panelHtml ? `<div class="rc-group rc-feedback"><span class="rc-label">評語</span><div class="rc-feedback-body">${window.ST140_PanfluteFeedback.panelHtml(student.id)}</div></div>` : ""}
            </div>

            <details class="growth-box">
              <summary>🌱 成長日誌｜${lv.current.title}｜累積 ${xpTotal} XP</summary>
              <div class="growth-top">
                <div class="growth-top-main">
                  <div class="note">
                    冒險等級：LV${lv.current.level}　
                    ${lv.next ? `距離 LV${lv.next.level} 還需要 ${Number(lv.next.xp)-xpTotal} XP` : "已達目前最高冒險等級"}
                  </div>
                  ${giRenderInsight(student.id)}
                  <div class="growth-progress"><span style="width:${lv.progress}%"></span></div>
                </div>
                ${typeof abilityRadarHtml === "function" ? abilityRadarHtml(student.id) : ""}
              </div>
              <div class="growth-quick">
                ${giRenderButtons(student.id)}
              </div>
              <div class="growth-quick">
                <button class="btn small danger-soft" onclick="correctGrowthXp('${student.id}',-5,'誤按修正 -5 XP')">修正 -5</button>
                <button class="btn small danger-soft" onclick="correctGrowthXp('${student.id}',-10,'誤按修正 -10 XP')">修正 -10</button>
                <button class="btn small ghost" onclick="correctGrowthXp('${student.id}',5,'補登 +5 XP')">補登 +5</button>
              </div>
              <div class="row">
                <div class="f4">
                  <label>類型</label>
                  <select id="growthType_${student.id}">
                    ${growthTypes().map(t=>`<option value="${t.id}">${escapeHtml(t.name)}</option>`).join("")}
                  </select>
                </div>
                <div class="f3">
                  <label>XP</label>
                  <input id="growthXp_${student.id}" type="number" value="10">
                </div>
                <div class="f12">
                  <label>回饋</label>
                  <textarea id="growthFeedback_${student.id}" placeholder="例：今天長音更穩，能保持氣息不中斷。"></textarea>
                </div>
                <div class="f12">
                  <button class="btn primary" onclick="addCustomGrowthLog('${student.id}')">新增成長日誌</button>
                </div>
              </div>
              <div><button class="btn ghost small" onclick="showGrowthProfile(\'${student.id}\')">查看完整成長檔案</button></div>
              <div>
                ${growthLogsForStudent(student.id,3).map(log=>`
                  <div class="growth-log-item" style="border-left:8px solid ${giColor(log.type)}">
                    <b>${escapeHtml(growthTypeName(log.type))}</b>
                    <span class="growth-xp">${Number(log.xp)||0 ? `+${Number(log.xp)||0} XP` : ""}</span><br>
                    ${escapeHtml(log.feedback || "")}<br>
                    <span class="small-muted">${formatDateTime(log.date)}</span>
                    <div class="log-actions">
                      <button class="btn small ghost" onclick="correctGrowthLog('${log.id}')">修正XP</button>
                      <button class="btn small danger-soft" onclick="deleteGrowthLog('${log.id}')">刪除</button>
                    </div>
                  </div>
                `).join("") || `<div class="small-muted">尚無成長日誌。</div>`}
              </div>
            </details>
          </article>
        `;
      }).join("")}
    </section>
  `;
}

/* renderClassroomAttendanceTable 在 js/37-attendance-table.js（2026-12-08 重新設計，含放假日） */
function attendanceShortText(status){
  return {present:"✓",leave:"假",sick:"病",late:"遲",absent:"缺"}[status] || "—";
}


/* =========================================================
   CURRICULUM MASTER TEMPLATE
   - 固定課綱母版獨立於今日課程紀錄
   - 上課介面只讀取當週內容，不直接編輯母版
   ========================================================= */

/* =========================================================
   CLEAN CORE: CURRICULUM TEMPLATE SELECTION
   - 課綱母版獨立管理
   - 課程/班級可以指定使用哪一份課綱
   - 上課介面只讀取母版，不直接改母版
   ========================================================= */
function ensureCurriculumUiState(){
  if(!state.curriculumUi) state.curriculumUi = {};
  const templates = ensureCurriculumTemplates();
  if(!state.curriculumUi.selectedTemplateId && templates[0]){
    state.curriculumUi.selectedTemplateId = templates[0].id;
  }
  return state.curriculumUi;
}

function selectedCurriculumTemplate(){
  const ui = ensureCurriculumUiState();
  const templates = ensureCurriculumTemplates();
  return templates.find(t => t.id === ui.selectedTemplateId) || templates[0];
}

function setSelectedCurriculumTemplate(templateId){
  ensureCurriculumUiState().selectedTemplateId = templateId;
  saveState();
  render();
}

function classAssignedCurriculumId(classId){
  const cls = findById(state.classes || [], classId);
  return cls?.curriculumTemplateId || "";
}


function curriculumTemplateForCurrentClass(){
  const templates = ensureCurriculumTemplates();
  const assignedId = classAssignedCurriculumId(classContext.classId);
  return templates.find(t => t.id === assignedId) || templates[0];
}

function currentTeachingWeekNumber(){
  const dates = getClassDates(classContext.termId, classContext.classId);
  const idx = dates.indexOf(classContext.date);
  return idx >= 0 ? idx + 1 : 1;
}

function currentCurriculumWeek(){
  const template = curriculumTemplateForCurrentClass();
  const weekNo = currentTeachingWeekNumber();
  const weeks = template?.weeks || [];
  return weeks.find(w => Number(w.week) === weekNo) || weeks[weekNo-1] || weeks[0] || {week:weekNo,title:"尚未設定",goal:"",items:""};
}

function curriculumWeekItems(week){
  return String(week?.items || "").split(/\n/).map(s=>s.trim()).filter(Boolean);
}

function createCurriculumTemplate(name){
  const templates = ensureCurriculumTemplates();
  templates.push({
    id: makeId(),
    name: name || "新課綱",
    active: true,
    weeks: Array.from({length:20},(_,i)=>({
      week:i+1,
      title:`第${i+1}週`,
      goal:"",
      items:""
    }))
  });
  state.curriculumUi = state.curriculumUi || {};
  state.curriculumUi.selectedTemplateId = templates[templates.length-1].id;
  saveState();
  markDirty?.("新增課綱母版");
  render();
}

function updateCurriculumTemplateName(templateId,value){
  const t = ensureCurriculumTemplates().find(x=>x.id===templateId);
  if(!t) return;
  t.name = value;
  saveState();
  markDirty?.("修改課綱名稱");
}

function updateCurriculumWeekField(templateId,index,field,value){
  const t = ensureCurriculumTemplates().find(x=>x.id===templateId);
  if(!t) return;
  if(!Array.isArray(t.weeks)) t.weeks = [];
  if(!t.weeks[index]) t.weeks[index] = {week:index+1,title:"",goal:"",items:""};
  t.weeks[index][field] = value;
  saveState();
  markDirty?.("修改課綱內容");
}

function deleteSelectedCurriculumTemplate(){
  const selected = selectedCurriculumTemplate();
  if(!selected) return;
  if(!confirm(`確定刪除「${selected.name}」？`)) return;
  state.curriculumTemplates = ensureCurriculumTemplates().filter(t=>t.id!==selected.id);
  if(state.curriculumUi) state.curriculumUi.selectedTemplateId = state.curriculumTemplates[0]?.id || "";
  saveState();
  markDirty?.("刪除課綱母版");
  render();
}


function ensureCurriculumTemplates(){
  if(!Array.isArray(state.curriculumTemplates)){
    const seed = [
      ["認識排笛與呼吸探索","認識樂器、吹氣方向、穩定發聲。","認識排笛\n呼吸遊戲\n吹出穩定聲音"],
      ["長音與穩定氣息","建立長音與均勻氣息。","長音4拍\n長音6拍\n氣息不中斷"],
      ["節奏森林 I","建立四分音符與二分音符拍感。","四分音符\n二分音符\n節奏模仿"],
      ["音符小徑 I","建立基本音高與短句模仿。","Do Re Mi\n短句接龍\n音高模仿"],
      ["音色魔法","改善音色集中與發聲穩定。","音色集中\n避免雜音\n穩定起音"],
      ["節奏森林 II","加入節奏接龍與小組拍手。","節奏接龍\n小組拍手\n固定速度"],
      ["視譜符文 I","建立五線譜與音名連結。","音名辨認\n節奏視讀\n短句視譜"],
      ["高音之塔 I","嘗試高音區與氣息控制。","高音Sol\n高音穩定\n換氣位置"],
      ["合奏之門 I","建立二重奏與聆聽習慣。","聽同伴\n簡單二重奏\n一起收尾"],
      ["期中整理","複習前半學期能力並調整進度。","節奏複習\n音高複習\n個別檢核"],
      ["旋律小徑 II","把音高與節奏合成完整短旋律。","短旋律\n樂句呼吸\n句尾收音"],
      ["節奏森林 III","加入較複雜節奏與反應訓練。","附點概念\n節奏問答\n小組挑戰"],
      ["視譜符文 II","提升視譜反應速度。","音符閃卡\n節奏視讀\n旋律視譜"],
      ["合奏之門 II","提高合奏穩定度與配合。","進出整齊\n聲部聆聽\n速度穩定"],
      ["小曲挑戰 I","完成一首短曲或段落。","A段\n呼吸位置\n完整演奏"],
      ["小曲挑戰 II","整理音樂表情與流暢度。","樂句表情\n強弱\n速度控制"],
      ["舞台練習","建立上台流程與表演穩定度。","站姿\n開始結尾\n舞台禮儀"],
      ["總複習 I","整理本學期主要能力。","氣息\n節奏\n視譜\n合奏"],
      ["總複習 II","完成期末檢核與補強。","個別補強\n小組驗收\n成長回顧"],
      ["期末冒險紀錄","整理學生進步與下學期目標。","成長日誌\n能力回顧\n下學期目標"]
    ];
    state.curriculumTemplates = [{
      id:"cur_default_20",
      name:"三年級上學期 20 週",
      active:true,
      weeks:seed.map((row,i)=>({week:i+1,title:row[0],goal:row[1],items:row[2]}))
    }];
  }
  return state.curriculumTemplates;
}
function curriculumItems(week){
  return String(week?.items || "").split(/\n/).map(s=>s.trim()).filter(Boolean);
}


/* =========================================================
   CLEAN CORE: WEEKLY MAINLINE → DAILY LESSON LINK
   - 本週主線是預計上課流程
   - 今天課堂勾選實際完成項目
   - 儲存時自動整理已完成 / 未完成 / 提醒 / 回家功課
   ========================================================= */

/* =========================================================
   PHASE 2: TEACHING MODE / COPY PREVIOUS / WEEK REPORT
   ========================================================= */
function weekDateOffset(dateStr,days){
  const d = new Date(dateStr || today());
  d.setDate(d.getDate()+days);
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const dd = String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${dd}`;
}

function weeklyMainlineKey(dateValue=classContext.date){
  return `${classContext.termId || currentAcademicTermId()}__${classContext.classId || ""}__${dateValue || today()}`;
}


/* LESSON MODULE: Mode Templates */
function ensureClassSchedule(){
  if(!Array.isArray(state.classSchedule)) state.classSchedule = [];
  return state.classSchedule;
}
const SCHEDULE_WEEKDAY_NAMES = ["日","一","二","三","四","五","六"];
function scheduleWeekdayOptions(selected){
  return [1,2,3,4,5,6,0].map(d=>`<option value="${d}" ${Number(selected)===d?"selected":""}>星期${SCHEDULE_WEEKDAY_NAMES[d]}</option>`).join("");
}
/* ---------- 2027-01-01 個別上課的班（每位學生時間不同）＋課表從某天起改時間 ----------
   課表時段多了：studentId（個別學生的時段）、from／until（這個時段從哪天到哪天有效，空的＝不限） */
function scheduleLocalDate(date){ return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; }
function scheduleOn(e, date){
  if(!e || e.active === false) return false;
  const d = String(date || "").slice(0,10);
  return !(e.from && d < e.from) && !(e.until && d > e.until);
}
function classIsIndividual(classId){ return !!findById(state.classes || [], classId)?.individual; }
function setClassIndividual(classId, on){
  const c = findById(state.classes || [], classId);
  if(!c) return;
  c.individual = !!on;
  saveState();
  markDirty?.("個別上課設定");
  render();
}
function studentScheduleEntries(classId, studentId){
  return ensureClassSchedule().filter(e => e && e.active !== false && e.classId === classId && e.studentId === studentId);
}
function scheduleWeekdayOf(date){ const d = new Date(String(date).slice(0,10) + "T00:00:00"); return isNaN(d.getTime()) ? -1 : d.getDay(); }
/* 這位學生這天要上課嗎：不是個別上課的班、或這位學生還沒設課表 → 跟著整班 */
function studentExpectedOn(classId, studentId, date){
  if(!classIsIndividual(classId)) return true;
  const list = studentScheduleEntries(classId, studentId);
  if(!list.length) return true;
  const wd = scheduleWeekdayOf(date);
  return list.some(e => scheduleOn(e, date) && Number(e.dayOfWeek) === wd);
}
/* 開始上課：個別上課的班只列今天（現在這個時段）的學生 */
function individualFocusStudents(classId, date, all){
  const expected = all.filter(s => studentExpectedOn(classId, s.id, date));
  if(!expected.length) return all;
  if(date !== today()) return expected;
  const now = new Date(), wd = now.getDay();
  const hm = d => String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  const hhmm = hm(now), soon = hm(new Date(now.getTime() + 30*60000));
  const slots = ensureClassSchedule().filter(e => e && e.classId === classId && e.studentId && scheduleOn(e, date) && Number(e.dayOfWeek) === wd && e.startTime);
  let ids = slots.filter(e => e.startTime <= hhmm && (!e.endTime || hhmm < e.endTime)).map(e => e.studentId);
  if(!ids.length){ const next = slots.filter(e => e.startTime > hhmm && e.startTime <= soon).sort((a,b)=>a.startTime.localeCompare(b.startTime))[0]; if(next) ids = slots.filter(e => e.startTime === next.startTime).map(e => e.studentId); }
  const focus = ids.length ? expected.filter(s => ids.includes(s.id)) : [];
  return focus.length ? focus : expected;
}
let __startIndShowAll = "";
function startIndShowAll(on){
  __startIndShowAll = on === false ? "" : `${classContext.classId}|${classContext.date}`;
  try{ renderStartClassMode(); }catch(e){}
}
function startIndNoteHtml(){
  try{
    const cid = classContext.classId;
    if(!classIsIndividual(cid)) return "";
    const all = studentsByClass(cid) || [];
    if(__startIndShowAll === `${cid}|${classContext.date}`) return `<button type="button" class="v1529-ind-btn" onclick="startIndShowAll(false)">只看這時段的學生</button>`;
    const f = individualFocusStudents(cid, classContext.date, all);
    if(f.length >= all.length) return "";
    return `<span class="v1529-ind">👤 ${escapeHtml(f.map(x => x.name).join("、"))}</span><button type="button" class="v1529-ind-btn" onclick="startIndShowAll(true)">👥 顯示全班（${all.length}）</button>`;
  }catch(e){ return ""; }
}
function findScheduleEntryAt(date=new Date()){
  const day = date.getDay();
  const hhmm = String(date.getHours()).padStart(2,"0")+":"+String(date.getMinutes()).padStart(2,"0");
  const ds = scheduleLocalDate(date);
  return ensureClassSchedule().find(e=>e.active!==false && scheduleOn(e, ds) && Number(e.dayOfWeek)===day && e.startTime && e.endTime && e.startTime<=hhmm && hhmm<e.endTime) || null;
}
/* 給「今天課堂流程」新建紀錄時當預設開始時間用：只看這個學校/班級在課表上
   星期幾排定的時間，不像 findScheduleEntryAt() 要求「現在」剛好落在時段內。 */
function scheduleStartTimeFor(schoolId, classId, dateStr){
  try{
    if(!schoolId || !classId) return null;
    const d = dateStr ? new Date(dateStr + "T00:00:00") : new Date();
    if(isNaN(d.getTime())) return null;
    const day = d.getDay();
    const entry = ensureClassSchedule().find(e=>e.active!==false && String(e.schoolId)===String(schoolId) && String(e.classId)===String(classId) && Number(e.dayOfWeek)===day && e.startTime);
    return entry ? entry.startTime : null;
  }catch(e){ return null; }
}
function scheduleHourOptions(selected){
  return Array.from({length:24},(_,h)=>{
    const v = String(h).padStart(2,"0");
    return `<option value="${v}" ${v===selected?"selected":""}>${v}</option>`;
  }).join("");
}
function scheduleMinuteOptions(selected){
  return Array.from({length:60},(_,m)=>{
    const v = String(m).padStart(2,"0");
    return `<option value="${v}" ${v===selected?"selected":""}>${v}</option>`;
  }).join("");
}
function addScheduleEntry(){
  const schoolId = document.getElementById("newScheduleSchool")?.value || "";
  const classId = document.getElementById("newScheduleClass")?.value || "";
  const dayOfWeek = Number(document.getElementById("newScheduleDay")?.value ?? 1);
  const startTime = `${document.getElementById("newScheduleStartHour")?.value || "08"}:${document.getElementById("newScheduleStartMin")?.value || "00"}`;
  const endTime = `${document.getElementById("newScheduleEndHour")?.value || "08"}:${document.getElementById("newScheduleEndMin")?.value || "40"}`;
  if(!schoolId || !classId) return alert("請選擇學校與課程單位。");
  if(!startTime || !endTime) return alert("請填寫開始與結束時間。");
  if(startTime >= endTime) return alert("結束時間要晚於開始時間。");
  const studentId = document.getElementById("newScheduleStudent")?.value || "";
  ensureClassSchedule().push({id:makeId(), schoolId, classId, ...(studentId ? {studentId} : {}), dayOfWeek, startTime, endTime, active:true});
  saveState();
  markDirty?.("新增課表時段");
  render();
}
function toggleScheduleEntry(id){
  const e = ensureClassSchedule().find(x=>x.id===id);
  if(!e) return;
  e.active = e.active===false ? true : false;
  saveState();
  markDirty?.("停用/啟用課表時段");
  render();
}
function deleteScheduleEntry(id){
  if(!confirm("確定刪除這個課表時段？")) return;
  state.classSchedule = ensureClassSchedule().filter(x=>x.id!==id);
  saveState();
  markDirty?.("刪除課表時段");
  render();
}

function ensureModeTemplates(){
  if(!Array.isArray(state.modeTemplates)){
    state.modeTemplates = [
      {
        id:"normal",
        name:"一般教學模式",
        title:"一般教學模式",
        goal:"依固定課綱推進，保留現場彈性。",
        sideQuest:"",
        tasks:"暖身\n本週主線\n個別檢查\n收尾回饋"
      },
      {
        id:"concert",
        name:"音樂會模式",
        title:"音樂會模式｜曲目特訓",
        goal:"以演出曲目、隊形、進出場、伴奏同步為主。",
        sideQuest:"本週因音樂會或成果發表調整課程。",
        tasks:"曲目段落練習\n進出場與隊形\n伴奏同步\n舞台禮儀\n容易出錯段落修正"
      },
      {
        id:"competition",
        name:"比賽模式",
        title:"比賽模式｜穩定度訓練",
        goal:"提升音準、節奏、穩定度與完整度。",
        sideQuest:"本週以比賽曲目精修為主。",
        tasks:"慢速精修\n音準檢查\n節奏穩定\n段落銜接\n完整演奏"
      },
      {
        id:"sightreading",
        name:"視譜加強週",
        title:"視譜加強週",
        goal:"強化音符辨識、節奏視讀與反應速度。",
        sideQuest:"",
        tasks:"音符閃卡\n節奏視讀\n旋律視譜\n分組挑戰"
      },
      {
        id:"rhythm",
        name:"節奏特訓週",
        title:"節奏特訓週",
        goal:"提升拍感、節奏穩定與小組同步。",
        sideQuest:"",
        tasks:"拍手暖身\n節奏模仿\n節奏接龍\n節拍器同步\n小組挑戰"
      }
    ];
  }
  return state.modeTemplates;
}

function teachingModeOptions(){
  return ensureModeTemplates().filter(t=>t.active !== false);
}

function addModeTemplate(){
  const name = document.getElementById("newModeTemplateName")?.value?.trim() || "新模式模板";
  ensureModeTemplates().push({
    id:makeId(),
    name,
    title:name,
    goal:"",
    sideQuest:"",
    tasks:"",
    active:true
  });
  saveState();
  markDirty?.("新增模式模板");
  render();
}

function updateModeTemplate(id,field,value){
  const t = ensureModeTemplates().find(x=>x.id===id);
  if(!t) return;
  t[field] = value;
  saveState();
  markDirty?.("修改模式模板");
}

function deleteModeTemplate(id){
  const t = ensureModeTemplates().find(x=>x.id===id);
  if(!t) return;
  if(!confirm(`確定刪除「${t.name}」？`)) return;
  state.modeTemplates = ensureModeTemplates().filter(x=>x.id!==id);
  saveState();
  markDirty?.("刪除模式模板");
  render();
}

function flashSaved(text="✓ 已儲存"){
  let toast = document.getElementById("saveFlashToast");
  if(!toast){
    toast = document.createElement("div");
    toast.id = "saveFlashToast";
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  clearTimeout(toast.__hideTimer);
  clearTimeout(toast.__showTimer);
  toast.classList.remove("save-flash-show");
  toast.__showTimer = setTimeout(()=>{ toast.classList.add("save-flash-show"); }, 10);
  toast.__hideTimer = setTimeout(()=>{ toast.classList.remove("save-flash-show"); }, 1800);
}

function applyModeTemplateToWeeklyPlan(templateId){
  const t = ensureModeTemplates().find(x=>x.id===templateId);
  if(!t) return;
  const rec = typeof lessonRecord === "function" ? lessonRecord() : null;
  if(!rec) return alert("找不到今天的課程紀錄，請先確認已選擇學校、課程與日期。");
  rec.weeklyPlan = rec.weeklyPlan || {};
  rec.weeklyPlan.title = t.title || t.name || "";
  rec.weeklyPlan.goal = t.goal || "";
  rec.weeklyPlan.taskText = t.tasks || "";
  rec.weeklyPlan.sideQuest = t.sideQuest || "";
  rec.updatedAt = new Date().toISOString();
  if(typeof lessonSave === "function") lessonSave(`套用模式模板：${t.name || ""}`);
  else saveState();
  if(typeof window.lessonRenderWeeklyPlan === "function") window.lessonRenderWeeklyPlan(rec);
  showToast(`已套用「${t.name || t.title || "模式模板"}」到本週主線\n記得確認內容後也同步到今天課堂流程`, 6000);
}


/* REPORT MODULE: Weekly Report */


/* REPORT MODULE: Export Course CSV */

function getWeeklyMainline(){
  if(!state.weeklyMainline) state.weeklyMainline = {};
  const key = weeklyMainlineKey(classContext.date);
  if(!state.weeklyMainline[key]){
    state.weeklyMainline[key] = {title:"",goal:"",tasks:"",sideQuest:"",mode:"normal"};
  }
  return state.weeklyMainline[key];
}


function weeklyMainTasks(){
  const main = getWeeklyMainline();
  return String(main.tasks || "").split(/\n/).map(s=>s.trim()).filter(Boolean);
}

function collectLessonTaskSummary(){
  const tasks = weeklyMainTasks();
  const done = [];
  const undone = [];
  tasks.forEach((task,idx)=>{
    const checked = document.getElementById(`lessonTask_${idx}`)?.checked;
    (checked ? done : undone).push(task);
  });
  return {done,undone};
}

function buildLinkedCourseNote(){
  const tags = document.getElementById("classTagsInput")?.value?.trim() || "";
  const reminder = document.getElementById("lessonReminderInput")?.value?.trim() || "";
  const homework = document.getElementById("lessonHomeworkInput")?.value?.trim() || "";
  const note = document.getElementById("courseNoteInput")?.value?.trim() || "";
  const summary = collectLessonTaskSummary();

  const sections = [];
  if(summary.done.length){
    sections.push("【已完成】\n" + summary.done.map(x=>"✓ "+x).join("\n"));
  }
  if(summary.undone.length){
    sections.push("【未完成】\n" + summary.undone.map(x=>"□ "+x).join("\n"));
  }
  if(tags) sections.push("【教學標籤】\n" + tags);
  if(reminder) sections.push("【提醒事項】\n" + reminder);
  if(homework) sections.push("【回家功課】\n" + homework);
  if(note) sections.push("【今日課堂】\n" + note);

  return sections.join("\n\n");
}

/* LESSON MODULE: Save Linked Course Note */
function saveLinkedCourseNote(){
  if(!classContext.classId) return alert("請先選擇課程單位。");
  if(!classContext.date) classContext.date = today();
  if(!classContext.termId) classContext.termId = currentAcademicTermId();

  const content = buildLinkedCourseNote();
  const existingIndex = (state.courseNotes || []).findIndex(n =>
    n.classId === classContext.classId &&
    n.date === classContext.date &&
    (n.termId || currentAcademicTermId(n.date)) === classContext.termId
  );

  if(!content.trim()){
    if(existingIndex >= 0){
      state.courseNotes.splice(existingIndex,1);
      saveUnfinishedTasksForToday([],[]);
      saveState();
      markDirty?.("清空課程紀錄");
      render();
      showToast("今日課程紀錄已清空");
    }else{
      alert("目前沒有可儲存的內容。");
    }
    return;
  }

  const taskSummary = collectLessonTaskSummary();
  saveUnfinishedTasksForToday(taskSummary.done, taskSummary.undone);

  saveCourseNote(classContext.classId,classContext.date,content,classContext.termId);
  recordActivity("course-note", `儲存課程紀錄：${className(classContext.classId)} ${classContext.date}`, {
    classId:classContext.classId,
    date:classContext.date,
    termId:classContext.termId
  });
  markDirty?.("課程紀錄");
  render();
  showToast("課程紀錄已儲存，已整理完成與未完成項目");
}


/* LESSON MODULE: Classroom Dashboard */
function renderClassroomNotes(note, previousNotes){
  const curriculumTemplate = curriculumTemplateForCurrentClass ? curriculumTemplateForCurrentClass() : null;
  const curriculumWeek = currentCurriculumWeek ? currentCurriculumWeek() : {week:1,title:"尚未設定",goal:"",items:""};
  const curriculumItems = curriculumWeekItems ? curriculumWeekItems(curriculumWeek) : [];
  const teachingWeekNo = currentTeachingWeekNumber ? currentTeachingWeekNumber() : 1;

  const main = getWeeklyMainline();
  const tasks = weeklyMainTasks();

  const classStudentIds = new Set(studentsByClass(classContext.classId).map(s => s.id));
  const sameClassGrowth = (state.growthLogs || []).filter(log => classStudentIds.has(log.studentId));

  const todayGrowth = sameClassGrowth
    .filter(log => String(log.date || "").slice(0,10) === classContext.date)
    .slice()
    .sort((a,b)=>String(b.date).localeCompare(String(a.date)))
    .slice(0,6);

  const recentGrowth = todayGrowth.length ? todayGrowth : sameClassGrowth
    .slice()
    .sort((a,b)=>String(b.date).localeCompare(String(a.date)))
    .slice(0,6);

  document.getElementById("classroomBody").innerHTML = `
    <div class="lesson-export-bar"><button type="button" class="btn" onclick="openLessonExport()">📤 匯出學期紀錄</button></div>
    <div id="lessonSyncStatus" class="lesson-sync-status" role="status"></div>
    ${lessonProgressStripHtml()}
    <div class="adventure-board">
      <!-- 左上：本週主線 -->
      <section class="story-card lesson-core-card" id="lessonWeeklyPlanCard">
        <h3>📌 本週主線</h3>
        <div id="lessonWeeklyPlanCore"></div>
      </section>

      <!-- 右上：今天課堂流程 -->
      <section class="story-card lesson-core-card" id="lessonTodayFlowCard">
        <h3 data-today-head>⏱ 今天課堂流程</h3>
        <div class="note">本堂課唯一執行資料：任務、時間、實際完成勾選、提醒事項、回家功課與補充。</div>
        <div id="lessonTodayFlowCore"></div>
      </section>

      <!-- 左下：固定課綱 -->
      <section class="story-card lesson-core-card" id="lessonFixedCurriculumCard">
        <h3>📚 固定課綱</h3>
        <div id="lessonFixedCurriculumCore"></div>
      </section>

      <!-- 右下：成長亮點 -->
      <section class="story-card lesson-core-card" id="lessonGrowthHighlightsCard">
        <h3>🌟 成長亮點</h3>
        <div id="lessonGrowthHighlightsCore"></div>
      </section>

    </div>
  `;
  window.lessonMountAll?.();
}

/* =========================================================
   課堂照片／學習單（2026-12-01）
   ---------------------------------------------------------
   發了學習單之後常忘記是哪一張：每堂課（班級＋日期）可以拍照或選圖片存起來，加一句說明。
   - 資料 state.lessonImages：[{id, classId, schoolId, date, url, caption, at}]，跟著整包資料上傳
     （不放進課程紀錄四格，避免動到它們的即時同步）
   - 圖片上傳 ImgBB（跟學生照片、獎品圖片一樣），長邊 1600px，學習單上的字看得清楚
   - 同一班以前的照片列在下面，可以回頭找「上次發的是哪張」
   - PDF：用 pdf.js（選到 PDF 時才從 cdnjs 載入）把每一頁轉成圖片再上傳，說明先填「檔名 第N頁」；
     一個 PDF 最多轉前 10 頁。ImgBB 只收圖片，所以存的是頁面圖片，不是 PDF 原檔
   ========================================================= */
const LESSON_IMAGE_MAX = 1600;
let lessonImageUploading = 0;
let lessonImageConverting = 0;
const LESSON_PDF_MAX_PAGES = 10;
const PDFJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
let pdfjsLoading = null;
function isPdfFile(f){ return f?.type === "application/pdf" || /\.pdf$/i.test(f?.name || ""); }
function loadPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(!pdfjsLoading) pdfjsLoading = new Promise((resolve,reject)=>{
    const s = document.createElement("script");
    s.src = PDFJS_BASE + "pdf.min.js";
    s.onload = () => {
      if(!window.pdfjsLib){ pdfjsLoading = null; return reject(new Error("PDF 工具載入失敗")); }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + "pdf.worker.min.js";
      resolve(window.pdfjsLib);
    };
    s.onerror = () => { pdfjsLoading = null; s.remove(); reject(new Error("PDF 工具載入失敗")); };
    document.head.appendChild(s);
  });
  return pdfjsLoading;
}
/* PDF 每一頁轉成 JPEG（長邊 LESSON_IMAGE_MAX，白底），回傳 {pages:[{file,caption}], total} */
async function pdfToImageFiles(file){
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({data: new Uint8Array(await file.arrayBuffer())}).promise;
  const total = doc.numPages, n = Math.min(total, LESSON_PDF_MAX_PAGES);
  const base = String(file.name || "PDF").replace(/\.pdf$/i,"") || "PDF";
  const pages = [];
  try{
    for(let i=1;i<=n;i++){
      const page = await doc.getPage(i);
      const v1 = page.getViewport({scale:1});
      const vp = page.getViewport({scale: LESSON_IMAGE_MAX / Math.max(v1.width, v1.height)});
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0,0,canvas.width,canvas.height);
      await page.render({canvasContext:ctx, viewport:vp}).promise;
      const blob = await new Promise((res,rej)=>canvas.toBlob(b=>b ? res(b) : rej(new Error("轉換失敗")),"image/jpeg",.88));
      pages.push({file:new File([blob], `${base}-p${i}.jpg`, {type:"image/jpeg"}), caption: total > 1 ? `${base} 第${i}頁` : base});
      page.cleanup?.();
    }
  }finally{ try{ doc.destroy(); }catch(e){} }
  return {pages, total};
}
function lessonImagesList(){ return ensureArray(state.lessonImages); }
function lessonImagesFor(classId,date){
  return lessonImagesList().filter(x=>x.classId===classId && x.date===date).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
}
/* 2026-12-09 照片掛在某一項（譜、學習單、習作…，有 materialId）就跟那一項放一起、算那一類；
   沒掛的是「還沒取名的照片」，另外算 */
function sheetImagesFor(classId,date){ return lessonImagesFor(classId,date).filter(x=>!x.materialId); }
function assignLessonImage(iid, mid){
  const x = lessonImagesList().find(i=>i.id===iid);
  if(!x) return;
  if(mid === "__sheet"){
    const title = String(x.caption || "").trim() || `學習單 ${md(x.date)}`;
    const m0 = pushClassMaterial({type:"sheet", title, status:"given"});
    if(x.date && x.date !== m0.date){ m0.date = x.date; m0.termId = currentAcademicTermId(x.date); }
    mid = m0.id;
  }
  const m = mid ? classMaterials().find(k=>k.id===mid) : null;
  if(m){ x.materialId = m.id; if(!x.caption) x.caption = m.title; } else delete x.materialId;
  saveState(); try{ markDirty("照片歸類"); }catch(e){}
  showToast(m ? `已歸到「${materialType(m.type).icon} ${m.title}」` : "已改成還沒取名的照片");
  renderClassroomBodyKeepScroll();
}
function lessonImageThumb(x,showDate){
  return `<figure class="lesson-image" data-iid="${x.id}">
    <button type="button" class="lesson-image-open" onclick="openLessonImage('${x.id}')" aria-label="放大"><img ${cachedImgAttrs(x.url,{lazy:true,lessonDate:x.date||""})} alt="${escapeHtml(x.caption || "課堂照片")}"></button>
    <figcaption>${showDate ? `<b>${escapeHtml(String(x.date).slice(5).replace("-","/"))}</b> ` : ""}${escapeHtml(x.caption || (showDate ? "" : "（沒有說明）"))}</figcaption>
  </figure>`;
}
/* 課程紀錄頁上方：今天發了什麼的一行摘要（詳細的在「📚 班級進度」） */
function lessonProgressStripHtml(){
  const cid = classContext.classId;
  if(!cid) return "";
  const date = iso8601Date(classContext.date);
  const items = (typeof materialsOfClass === "function" ? materialsOfClass(cid, "") : []).filter(m=>iso8601Date(m.date)===date && m.status!=="prepared");
  const prepared = typeof preparedMaterials === "function" ? preparedMaterials(cid) : [];
  const imgs = sheetImagesFor(cid, date);
  const parts = [];
  if(items.length) parts.push(items.map(m=>`${materialType(m.type).icon} ${escapeHtml(m.title)}${(()=>{ const n = materialPhotos(m.id).length; return n ? `（📷${n}）` : ""; })()}`).join("、"));
  if(imgs.length) parts.push(`📎 其他照片 ${imgs.length} 張`);
  return `<section class="story-card lesson-progress-strip" id="lessonProgressStrip">
    <div class="lps-text"><b>📚 今天發了什麼</b>　${parts.length ? parts.join("　") : `<span class="small-muted">還沒記（譜、學習單、習作都在「班級進度」）</span>`}${prepared.length ? `<span class="lps-prep">🖨️ 印好還沒發 ${prepared.length} 份</span>` : ""}</div>
    <button type="button" class="btn primary lps-go" onclick="classroomTab='progress'; render(); requestAnimationFrame(()=>document.querySelector('.prog-add')?.scrollIntoView({block:'start'}))">去記錄／拍學習單 →</button>
  </section>`;
}
/* 2026-12-09 學習單變成跟譜一樣的一項之後，這裡只放「還沒歸到哪一份的照片」（以前拍的、或只想先存照片）
   每張可以：變成一份學習單（用說明當名稱）、歸到今天的某一項、刪除 */
function lessonImagesHtml(){
  const cid = classContext.classId, date = iso8601Date(classContext.date);
  if(!cid) return `<div class="note">請先選擇班級。</div>`;
  const mine = sheetImagesFor(cid,date);
  const todayMats = materialsOfClass(cid, "").filter(m=>iso8601Date(m.date)===date && m.status!=="prepared");
  const busy = lessonImageConverting ? "PDF 轉換中…" : lessonImageUploading ? `上傳中…（${lessonImageUploading}）` : "";
  const addBtn = `<label class="mat-mini lesson-image-add ${busy ? "is-busy" : ""}" title="只存照片，之後再取名">${busy || "＋ 只存照片（之後再取名）"}<input type="file" accept="image/*,application/pdf,.pdf" multiple hidden onchange="addLessonImages(this.files); this.value=''"></label>`;
  const hasEarlier = lessonImagesList().some(x=>x.classId===cid && x.date!==date);
  if(!mine.length) return `<div class="lesson-images-head lesson-images-mini">${addBtn}${hasEarlier ? `<span class="small-muted lesson-image-more">以前的照片在「📅 每堂紀錄」</span>` : ""}</div>`;
  return `
    <div class="lesson-images-head">
      <b class="lesson-loose-title">📎 還沒取名的照片<span class="lesson-image-count">${mine.length} 張</span></b>
      ${addBtn}
    </div>
    <div class="lesson-image-grid">${mine.map(x=>`
      <div class="lesson-image-item">
        ${lessonImageThumb(x,false)}
        <div class="lesson-image-tools">
          <input class="lesson-image-caption" value="${escapeHtml(x.caption || "")}" placeholder="說明，例如：節奏學習單" aria-label="說明" oninput="setLessonImageCaption('${x.id}',this.value)">
          <button type="button" class="lesson-image-del" aria-label="刪除這張" title="刪除這張" onclick="deleteLessonImage('${x.id}')">🗑</button>
        </div>
        <select class="lesson-image-assign" aria-label="這張是哪一份的照片" onchange="assignLessonImage('${x.id}',this.value)">
          <option value="">這張是…</option>
          <option value="__sheet">📄 一份新的學習單（用說明當名稱）</option>
          ${todayMats.map(m=>`<option value="${escapeHtml(m.id)}">${materialType(m.type).icon} ${escapeHtml(m.title)} 的照片</option>`).join("")}
        </select>
      </div>`).join("")}</div>`;
}
/* 上次上課提醒（2026-12-01，12-01 改版）
   - 只看「上一堂課」：這個班在目前日期之前最近一次有點名（或有發學習單、寫回家功課）的那天。
     上一堂沒發學習單也沒寫功課／提醒，就不提醒，不會往前翻更早的。
   - 按「已檢查」後，那一堂的提醒就不再出現；記在 state.lessonReminderDone，跟著資料上傳，兩台裝置一起。 */
function shortDateLabel(d){
  const iso = iso8601Date(d);
  const days = Math.round((new Date(iso8601Date(classContext.date)) - new Date(iso)) / 864e5);
  return `${Number(iso.slice(5,7))}/${Number(iso.slice(8,10))}${days > 0 ? `，${days} 天前` : ""}`;
}
function lessonFlowHas(r){ return !!(String(r?.todayFlow?.homework||"").trim() || String(r?.todayFlow?.reminder||"").trim()); }
function previousLessonDate(cid, date){
  date = iso8601Date(date);
  const dates = [
    ...ensureArray(state.attendance).filter(a=>a && a.classId===cid && a.date).map(a=>iso8601Date(a.date)),
    ...lessonImagesList().filter(x=>x.classId===cid).map(x=>x.date),
    ...ensureArray(state.classMaterials).filter(m=>m && m.classId===cid && m.date && m.status!=="prepared").map(m=>iso8601Date(m.date)),
    ...ensureArray(state.lessonRecords).filter(r=>r && r.classId===cid && r.date && lessonFlowHas(r)).map(r=>iso8601Date(r.date))
  ].filter(d=>d < date).sort();
  return dates.length ? dates[dates.length-1] : null;
}
function lastLessonInfo(cid, date){
  if(!cid) return null;
  const last = previousLessonDate(cid, date);
  if(!last) return null;
  const rec = ensureArray(state.lessonRecords).filter(r=>r && r.classId===cid && r.date && iso8601Date(r.date)===last && lessonFlowHas(r)).pop();
  const info = {
    date:last,
    images:lessonImagesFor(cid,last),
    materials:ensureArray(state.classMaterials).filter(m=>m && m.classId===cid && m.status!=="prepared" && iso8601Date(m.date)===last).sort((a,b)=>String(a.at).localeCompare(String(b.at))),
    homework:String(rec?.todayFlow?.homework||"").trim(),
    reminder:String(rec?.todayFlow?.reminder||"").trim()
  };
  return (info.images.length || info.materials.length || info.homework || info.reminder) ? info : null;
}
function lessonReminderDone(cid, date){
  return ensureArray(state.lessonReminderDone).some(x=>x && x.classId===cid && x.date===date);
}
function dismissLastLessonReminder(){
  const cid = classContext.classId, date = previousLessonDate(cid, classContext.date);
  if(cid && date && !lessonReminderDone(cid,date)){
    state.lessonReminderDone = ensureArray(state.lessonReminderDone);
    state.lessonReminderDone.push({classId:cid, date, at:new Date().toISOString()});
    saveState();
    try{ markDirty("上次上課提醒已檢查"); }catch(e){}
  }
  document.getElementById("lastLessonReminder")?.remove();
}
function lastLessonReminderHtml(compact){
  return lastLessonReminderBoxHtml(compact) + preparedReminderHtml(compact) + (typeof examRetryReminderHtml === "function" ? examRetryReminderHtml(compact) : "");
}
/* 印好還沒發：每次上這個班都提醒，按「今天發了」就收起來 */
function preparedReminderHtml(compact){
  const list = typeof preparedMaterials === "function" ? preparedMaterials(classContext.classId) : [];
  if(!list.length) return "";
  /* 班級進度分頁的「今天」卡片裡已經有，不重複顯示 */
  if(!compact && typeof classroomTab !== "undefined" && classroomTab === "progress") return "";
  return `<section class="${compact ? "llr-compact" : "card col-12"} prepared-reminder" id="preparedReminder" role="note">
    <div class="llr-head"><span>🖨️ 印好還沒發（${list.length}）</span></div>
    <div class="prep-rem-list">${list.map(m=>`<span class="mat-prep" data-mid="${escapeHtml(m.id)}">${materialType(m.type).icon} ${escapeHtml(materialLine(m))}<button type="button" class="mat-give" onclick="giveMaterialToday('${escapeHtml(m.id)}')">今天發了 ✓</button></span>`).join("")}</div>
  </section>`;
}
function lastLessonReminderBoxHtml(compact){
  const info = lastLessonInfo(classContext.classId, classContext.date);
  if(!info || lessonReminderDone(classContext.classId, info.date)) return "";
  const parts = [];
  if(info.materials.length) parts.push(`<div class="llr-row llr-mats"><b>📚 發了／學了</b>
    <div class="llr-mat-list">${info.materials.map(m=>`<span class="llr-mat" data-mid="${escapeHtml(m.id)}">${materialType(m.type).icon} ${escapeHtml(materialLine(m))}${info.images.filter(x=>x.materialId===m.id).map(x=>`<button type="button" class="llr-thumb llr-thumb-mini" onclick="openLessonImage('${x.id}')" aria-label="看照片"><img ${cachedImgAttrs(x.url,{lazy:true,lessonDate:x.date||""})} alt=""></button>`).join("")}<span class="mat-tag mat-tag-${escapeHtml(m.status)}">${escapeHtml(materialStatus(m.status).name)}</span>${m.status==="practice" ? `<button type="button" class="llr-learned" onclick="setMaterialStatus('${escapeHtml(m.id)}','learned')" title="標成學會了（記今天）">學會了 ✓</button>` : ""}</span>`).join("")}</div></div>`);
  const sheets = info.images.filter(x=>!x.materialId);
  if(sheets.length) parts.push(`<div class="llr-row"><b>📎 其他照片 ${sheets.length} 張</b>
    <div class="llr-thumbs">${sheets.map(x=>`<button type="button" class="llr-thumb" onclick="openLessonImage('${x.id}')" title="${escapeHtml(x.caption||"")}"><img ${cachedImgAttrs(x.url,{lazy:true,lessonDate:x.date||""})} alt="${escapeHtml(x.caption||"學習單")}"></button>`).join("")}</div>
    ${sheets.some(x=>x.caption) ? `<div class="llr-caps">${sheets.filter(x=>x.caption).map(x=>escapeHtml(x.caption)).join("、")}</div>` : ""}</div>`);
  if(info.homework) parts.push(`<div class="llr-row"><b>🏠 回家功課</b><div class="llr-text">${escapeHtml(info.homework)}</div>
    <div class="llr-hw-tools"><button type="button" class="btn llr-hw-btn" onclick="openHomeworkCheck()">${homeworkButtonLabel(classContext.classId, info.date)}</button><button type="button" class="btn llr-hw-grade" onclick="gradeHomework()">📝 評分</button></div></div>`);
  if(info.reminder) parts.push(`<div class="llr-row"><b>📝 提醒事項</b><div class="llr-text">${escapeHtml(info.reminder)}</div></div>`);
  return `<section class="${compact ? "llr-compact" : "card col-12"} last-lesson-reminder" id="lastLessonReminder" role="note">
    <div class="llr-head"><span>🔔 上次上課（${escapeHtml(shortDateLabel(info.date))}）記得檢查</span>
      <button type="button" class="btn llr-ok" onclick="dismissLastLessonReminder()" title="按了之後這一堂的提醒就不再出現（兩台裝置都會收起來）">✓ 已檢查</button></div>
    ${parts.join("")}
  </section>`;
}
/* =========================================================
   2026-12-02 四項補強
   1. 下課提醒：按「儲存並結束課堂」先問今天有沒有發學習單、回家功課
   2. 檢查回家功課：上次上課提醒裡，一位一位打 ✓／✗（可選做了加 1 點）
      資料 state.homeworkChecks：[{id, classId, date(出功課那堂), studentId, done, bonus, at}]
   3. 好久沒被注意到：學生出席了 3 堂以上都沒有成長紀錄，小卡上標「🌱 N 堂沒紀錄」
   4. 今天的課：上課介面最上方列出課表上今天的課，一鍵開始上課
   ========================================================= */

/* ---------- 3. 好久沒被注意到 ---------- */
const QUIET_LESSONS = 3;
let quietCache = {key:"", map:null};
function quietLessonCount(studentId){
  const cid = classContext.classId;
  if(!cid) return 0;
  const date = iso8601Date(classContext.date);
  const key = [cid, date, ensureArray(state.growthLogs).length, ensureArray(state.attendance).length].join("|");
  if(quietCache.key !== key){
    const last = new Map();
    ensureArray(state.growthLogs).forEach(g=>{
      if(!g || !g.studentId) return;
      const d = String(g.date || g.createdAt || "").slice(0,10);
      if(d && (!last.has(g.studentId) || d > last.get(g.studentId))) last.set(g.studentId, d);
    });
    const att = new Map();
    ensureArray(state.attendance).forEach(a=>{
      if(!a || a.classId!==cid || !["present","late"].includes(a.status)) return;
      const d = iso8601Date(a.date);
      if(d >= date) return;
      if(!att.has(a.studentId)) att.set(a.studentId, new Set());
      att.get(a.studentId).add(d);
    });
    quietCache = {key, last, att};
  }
  const since = quietCache.last.get(studentId) || "";
  const dates = quietCache.att.get(studentId);
  if(!dates) return 0;
  let n = 0; dates.forEach(d=>{ if(d > since) n++; });
  return n;
}
function quietBadgeHtml(studentId){
  const n = quietLessonCount(studentId);
  if(n < QUIET_LESSONS) return "";
  return `<span class="quiet-badge" title="出席了 ${n} 堂都沒有成長紀錄，今天多看他一眼">🌱 ${n} 堂沒紀錄</span>`;
}

/* ---------- 4. 今天的課 ---------- */
/* 課表上今天有這班，但出席表說今天沒課：放假（沒點過名）、日期被刪掉、或調到別天 */
function scheduleDayOff(classId, date){
  try{
    if(typeof attHolidayOn === "function" && attHolidayOn(classId, date) && !(typeof attHasAttendance === "function" && attHasAttendance(classId, date))) return true;
    const key = classDateKey(currentAcademicTermId(date + "T00:00:00"), classId);
    if(((state.hiddenDateLists || {})[key] || []).includes(date)) return true;
    if(((state.classMoves || {})[key] || []).some(m => m && m.from === date)) return true;
  }catch(err){}
  return false;
}
function todayScheduleEntries(){
  const day = new Date().getDay(), d = today();
  return ensureClassSchedule()
    .filter(e=>e && e.active!==false && scheduleOn(e, d) && Number(e.dayOfWeek)===day && e.startTime && findById(state.classes,e.classId) && findById(state.classes,e.classId).active!==false && !scheduleDayOff(e.classId, d))
    .sort((a,b)=>String(a.startTime).localeCompare(String(b.startTime)));
}
function todayScheduleHtml(){
  const list = todayScheduleEntries();
  if(!list.length) return "";   /* 今天沒課（或還沒設定課表）就不顯示這張卡片 */
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
  const head = `<div class="ts-head"><span>📅 今天的課（星期${SCHEDULE_WEEKDAY_NAMES[now.getDay()]}）</span></div>`;
  const rows = list.map(e=>{
    const cls = findById(state.classes,e.classId), sch = findById(state.schools,e.schoolId);
    const state_ = hhmm < e.startTime ? "later" : (e.endTime && hhmm >= e.endTime ? "done" : "now");
    const label = {later:"還沒開始", now:"上課中", done:"已結束"}[state_];
    const selected = classContext.classId===e.classId && iso8601Date(classContext.date)===today();
    return `<div class="ts-row ts-${state_} ${selected ? "is-selected" : ""}" data-entry="${escapeHtml(e.id)}">
      <button type="button" class="ts-pick" onclick="pickScheduledClass('${escapeHtml(e.id)}')" title="選這班">
        <span class="ts-time">${escapeHtml(e.startTime)}${e.endTime ? `–${escapeHtml(e.endTime)}` : ""}</span>
        <span class="ts-name">${escapeHtml(sch?.name || "")}｜${escapeHtml(cls?.name || "")}${e.studentId && findById(state.students, e.studentId) ? `（${escapeHtml(findById(state.students, e.studentId).name)}）` : ""}</span>
        <span class="ts-state">${label}</span>
      </button>
      <button type="button" class="btn primary ts-start" onclick="startScheduledClass('${escapeHtml(e.id)}')">🎺 開始上課</button>
    </div>`;
  }).join("");
  return `<section class="card col-12 today-schedule">${head}<div class="ts-list">${rows}</div></section>`;
}
function pickScheduledClass(id, quiet){
  const e = ensureClassSchedule().find(x=>x.id===id);
  if(!e) return false;
  classContext.schoolId = e.schoolId;
  classContext.classId = e.classId;
  classContext.date = today();
  try{ classContext.termId = currentAcademicTermId(classContext.date) || classContext.termId; }catch(err){}
  classContext.__manualOverride = true;
  try{ addClassDate?.(classContext.termId, classContext.classId, classContext.date); }catch(err){}
  if(!quiet) render();
  return true;
}
function startScheduledClass(id){
  if(!pickScheduledClass(id, true)) return;
  enterStartClassMode();
}

/* ---------- 2. 檢查回家功課 ---------- */
function homeworkChecks(){ return ensureArray(state.homeworkChecks); }
function homeworkCheckFor(cid, date, sid){ return homeworkChecks().find(x=>x && x.classId===cid && x.date===date && x.studentId===sid) || null; }
function homeworkMissedCount(cid, sid){ return homeworkChecks().filter(x=>x && x.classId===cid && x.studentId===sid && x.done===false).length; }
function homeworkBonusOn(){ try{ return localStorage.getItem("bt_hw_bonus")==="1"; }catch(e){ return false; } }
function setHomeworkBonus(on){ try{ localStorage.setItem("bt_hw_bonus", on ? "1" : "0"); }catch(e){} }
function homeworkSummary(cid, date){
  const ids = studentsByClass(cid).map(s=>s.id);
  const rows = ids.map(id=>homeworkCheckFor(cid,date,id)).filter(Boolean);
  return {total:ids.length, checked:rows.length, missed:rows.filter(r=>r.done===false).length};
}
function setHomeworkCheck(sid, done){
  const cid = classContext.classId, info = lastLessonInfo(cid, classContext.date);
  if(!cid || !info) return;
  state.homeworkChecks = homeworkChecks();
  let row = homeworkCheckFor(cid, info.date, sid);
  if(row && row.done===done){ /* 再按一次同一顆＝取消 */
    if(row.bonus){ addPointsQuiet(sid, -1, "回家功課（取消）"); }
    state.homeworkChecks = state.homeworkChecks.filter(x=>x!==row);
    row = null;
  }else{
    if(!row){ row = {id:makeId(), classId:cid, date:info.date, studentId:sid, at:new Date().toISOString()}; state.homeworkChecks.push(row); }
    row.done = done; row.at = new Date().toISOString();
    if(done && homeworkBonusOn() && !row.bonus){ addPointsQuiet(sid, 1, "回家功課"); row.bonus = true; }
    if(!done && row.bonus){ addPointsQuiet(sid, -1, "回家功課（更正）"); row.bonus = false; }
  }
  saveState();
  try{ markDirty("檢查回家功課"); }catch(e){}
  renderHomeworkCheck();
  refreshHomeworkButton();
}
/* 跟 addPoints 一樣記點數紀錄，但不整頁重畫（檢查視窗開著） */
function addPointsQuiet(studentId, amount, reason){
  const value = Number(amount) || 0;
  state.points[studentId] = (Number(state.points[studentId]) || 0) + value;
  state.pointLogs.push({id:makeId(), studentId, classId:classContext.classId || "", schoolId:classContext.schoolId || "", amount:value, reason, date:new Date().toISOString()});
  const student = findById(state.students,studentId);
  try{ recordActivity("points", `${student?.name || "學生"} ${value >= 0 ? "+" : ""}${value}｜${reason}`, {studentId,amount:value,reason}); }catch(e){}
}
function homeworkButtonLabel(cid, date){
  const s = homeworkSummary(cid, date);
  return s.checked ? `🏠 檢查功課（${s.checked}/${s.total}${s.missed ? `，${s.missed} 位沒做` : ""}）` : "🏠 檢查功課";
}
function refreshHomeworkButton(){
  const info = lastLessonInfo(classContext.classId, classContext.date);
  document.querySelectorAll(".llr-hw-btn").forEach(b=>{ if(info) b.textContent = homeworkButtonLabel(classContext.classId, info.date); });
}
function openHomeworkCheck(){
  closeHomeworkCheck();
  const v = document.createElement("div");
  v.id = "homeworkCheck"; v.className = "bt-modal-wrap";
  v.addEventListener("click", e=>{ if(e.target===v) closeHomeworkCheck(); });
  document.body.appendChild(v);
  renderHomeworkCheck();
}
function closeHomeworkCheck(){
  const had = !!document.getElementById("homeworkCheck");
  document.getElementById("homeworkCheck")?.remove();
  if(had){ try{ if(typeof startClassMode !== "undefined" && startClassMode && typeof renderStartClassMode === "function") renderStartClassMode(); else render(); }catch(e){} }
}
function renderHomeworkCheck(){
  const v = document.getElementById("homeworkCheck");
  if(!v) return;
  const cid = classContext.classId, info = lastLessonInfo(cid, classContext.date);
  if(!info){ v.remove(); return; }
  const list = studentsByClass(cid);
  const s = homeworkSummary(cid, info.date);
  const keep = v.querySelector(".hw-list")?.scrollTop || 0;
  v.innerHTML = `<div class="bt-modal hw-modal" role="dialog" aria-label="檢查回家功課">
    <div class="hw-head"><b>🏠 檢查回家功課（${escapeHtml(shortDateLabel(info.date))}）</b><button type="button" class="btn hw-close" onclick="closeHomeworkCheck()">完成</button></div>
    ${info.homework ? `<div class="hw-task">${escapeHtml(info.homework)}</div>` : ""}
    <label class="hw-bonus"><input type="checkbox" ${homeworkBonusOn() ? "checked" : ""} onchange="setHomeworkBonus(this.checked)"> 做了的加 1 點</label>
    <div class="hw-sum">已檢查 ${s.checked}／${s.total} 位${s.missed ? `，${s.missed} 位沒做` : ""}。再按一次同一顆可以取消。</div>
    <div class="hw-list">${list.map(st=>{
      const r = homeworkCheckFor(cid, info.date, st.id);
      const miss = homeworkMissedCount(cid, st.id);
      return `<div class="hw-row" data-sid="${escapeHtml(st.id)}">
        <span class="hw-name">${escapeHtml(seatOf(st) ? seatOf(st) + " " : "")}${escapeHtml(st.name)}${miss >= 2 ? `<span class="hw-miss" title="這個班累計沒做 ${miss} 次">⚠️ 沒做 ${miss} 次</span>` : ""}</span>
        <button type="button" class="hw-btn hw-yes ${r?.done===true ? "on" : ""}" onclick="setHomeworkCheck('${escapeHtml(st.id)}',true)">✓ 做了</button>
        <button type="button" class="hw-btn hw-no ${r?.done===false ? "on" : ""}" onclick="setHomeworkCheck('${escapeHtml(st.id)}',false)">✗ 沒做</button>
      </div>`;
    }).join("")}</div>
  </div>`;
  const l = v.querySelector(".hw-list"); if(l) l.scrollTop = keep;
}

/* ---------- 1. 下課提醒 ---------- */
function endClassPrompt(){
  const cid = classContext.classId;
  if(!cid) return finishStartClass();
  closeEndClassPrompt();
  ecqReset();
  const v = document.createElement("div");
  v.id = "endClassPrompt"; v.className = "bt-modal-wrap";
  document.body.appendChild(v);
  let hw = "", note = "";
  try{ hw = document.getElementById("startClassHomework")?.value || window.lessonRecord?.()?.todayFlow?.homework || ""; }catch(e){}
  try{ note = document.getElementById("startClassMemo")?.value || window.lessonRecord?.()?.todayFlow?.note || ""; }catch(e){}
  v.dataset.hw = hw; v.dataset.note = note;
  renderEndClassPrompt();
}
/* 2026-12-05 下課問卷：一頁一題（每一題都畫在裡面，只顯示目前這題），隨時可以完成 */
function renderEndClassPrompt(){
  const v = document.getElementById("endClassPrompt");
  if(!v) return;
  if(!ecq) ecqReset();
  const typedHw = v.querySelector("#endClassHomework")?.value;
  const hw = typedHw !== undefined ? typedHw : (v.dataset.hw || "");
  const typedNote = v.querySelector("#ecNote")?.value;
  const note = typedNote !== undefined ? typedNote : (v.dataset.note || "");
  const keepScroll = v.querySelector(".ecq-body")?.scrollTop || 0;
  const step = ECQ_STEPS[ecq.step];
  const body = {flow:ecqFlowHtml(), mats:ecqMatsHtml(), good:ecqGoodHtml(), care:ecqCareHtml(), hw:ecqHwHtml(hw), note:ecqNoteHtml(note)};
  const titles = {flow:"🗂 今天的流程做到哪？", mats:"📚 今天發了什麼？（譜、習作、學習單）", good:"🌟 誰今天表現特別好？", care:"💛 有需要關心的同學嗎？", hw:"🏠 回家功課", note:"📝 一句話課堂備註"};
  v.innerHTML = `<div class="bt-modal ec-modal ecq-modal" role="dialog" aria-label="下課前記一下">
    <div class="ec-title">✅ 下課前，記一下這堂課 <small>（${ecq.step + 1}／${ECQ_STEPS.length}，每一題都可以跳過）</small></div>
    <div class="ecq-dots" role="tablist">${ECQ_STEPS.map((s,i)=>`<button type="button" class="ecq-dot ${i===ecq.step ? "on" : ""} ${ecqStepDone(s.id) ? "done" : ""}" data-step="${s.id}" onclick="ecqGo(${i})">${ecqStepDone(s.id) ? "✓ " : ""}${escapeHtml(s.name)}</button>`).join("")}</div>
    <div class="ecq-body">${ECQ_STEPS.map((s,i)=>`<div class="ecq-step" data-step="${s.id}" ${i===ecq.step ? "" : "hidden"}><b class="ecq-q">${titles[s.id]}</b>${body[s.id]}</div>`).join("")}</div>
    <div class="ec-actions ecq-actions">
      <button type="button" class="btn" onclick="closeEndClassPrompt()">回去上課</button>
      <span class="ecq-nav">
        <button type="button" class="btn ecq-prev" ${ecq.step === 0 ? "disabled" : ""} onclick="ecqGo(ecq.step-1)">◀ 上一題</button>
        ${ecq.step < ECQ_STEPS.length - 1 ? `<button type="button" class="btn ecq-next" onclick="ecqGo(ecq.step+1)">下一題 ▶</button>` : ""}
      </span>
      <button type="button" class="btn primary ec-go" onclick="confirmEndClassPrompt()">✅ 完成並結束課堂</button>
    </div>
  </div>`;
  v.dataset.step = step.id;
  const b = v.querySelector(".ecq-body"); if(b) b.scrollTop = keepScroll;
}
let ecMatType = "score";
function ecSetMatType(t){ ecMatType = t; renderEndClassPrompt(); document.getElementById("ecMatTitle")?.focus(); }
function ecAddMaterial(){
  const el = document.getElementById("ecMatTitle");
  const title = String(el?.value || "").trim();
  if(!title){ el?.focus(); return showToast("先寫名稱，例如「小星星」「習作第 3 課」", {icon:"✏️ "}); }
  if(!classContext.classId) return;
  pushClassMaterial({type:ecMatType, title, status:materialDefaultStatus(ecMatType)});
  if(el) el.value = "";
  renderEndClassPrompt();
  showToast(`已記錄：${materialType(ecMatType).icon} ${title}`);
}
/* 下課提醒的 📷：有打名稱就記這一項並附上照片；沒打名稱就先存成「還沒取名的照片」 */
async function ecAddWithPhotos(files){
  if(!files || !files.length) return;
  const el = document.getElementById("ecMatTitle");
  const title = String(el?.value || "").trim();
  if(!title) return addLessonImages(files);
  const m = pushClassMaterial({type:ecMatType, title, status:materialDefaultStatus(ecMatType)});
  if(el) el.value = "";
  renderEndClassPrompt();
  await addLessonImages(files, {materialId:m.id, date:iso8601Date(m.date), caption:m.title});
}
function closeEndClassPrompt(){ document.getElementById("endClassPrompt")?.remove(); }
function confirmEndClassPrompt(){
  if(lessonImageUploading || lessonImageConverting) return alert("學習單還在上傳，等一下再按。");
  /* 打了名稱還沒按「記錄」：一起記下來 */
  try{ const t = String(document.getElementById("ecMatTitle")?.value || "").trim(); if(t && classContext.classId) pushClassMaterial({type:ecMatType, title:t, status:materialDefaultStatus(ecMatType)}); }catch(e){}
  const hw = (document.getElementById("endClassHomework")?.value || "").trim();
  const noteEl = document.getElementById("ecNote");
  const note = noteEl ? noteEl.value.trim() : null;
  try{
    const rec = window.lessonRecord?.();
    if(rec){
      rec.todayFlow = rec.todayFlow || {};
      if(String(rec.todayFlow.homework || "").trim() !== hw){ rec.todayFlow.homework = hw; try{ markDirty("回家功課"); }catch(e){} }
      if(note !== null && String(rec.todayFlow.note || "").trim() !== note){ rec.todayFlow.note = note; try{ markDirty("課堂備註"); }catch(e){} }
    }
    const ta = document.getElementById("startClassHomework");
    if(ta) ta.value = hw;
    const memo = document.getElementById("startClassMemo");
    if(memo && note !== null) memo.value = note;
    saveState();
  }catch(e){ console.warn("endClassPrompt save", e); }
  closeEndClassPrompt();
  finishStartClass();
}

/* =========================================================
   2026-12-02 第二批：抽人、全班加點、精簡小卡、需要關心（學期摘要另外加了功課、忘帶）
   病假：出席狀態多一種 sick（跟請假一樣不算出席、不加點，統計另列）
   ========================================================= */
function btClassStudents(){
  try{ if(typeof startClassMode !== "undefined" && startClassMode && typeof st106Students === "function") return st106Students(); }catch(e){}
  return studentsByClass(classContext.classId);
}
function btTodayStatus(sid){ return attendanceStatus(sid, classContext.classId, classContext.date); }
function btRerender(){ try{ forgotRerender(); }catch(e){ try{ render(); }catch(_){} } }

/* ---------- 7. 開始上課：精簡小卡（座號＋名字＋點數），記在這台裝置；沒選過時 16 人以上自動精簡 ---------- */
function startCompactOn(count){
  let v = null;
  try{ v = localStorage.getItem("bt_start_compact"); }catch(e){}
  if(v === "1") return true;
  if(v === "0") return false;
  return Number(count) >= 16;
}
function setStartCompact(on){
  try{ localStorage.setItem("bt_start_compact", on ? "1" : "0"); }catch(e){}
  const y = window.scrollY;
  try{ renderStartClassMode(); }catch(e){}
  requestAnimationFrame(()=>window.scrollTo(0, y));
}

/* ---------- 5. 抽人：只抽今天有到的；可以不重複（今天這班抽過的先跳過） ---------- */
let pickCurrent = null, pickRolling = null;
function pickKey(){ return `${classContext.classId}|${iso8601Date(classContext.date)}`; }
function pickedToday(){
  try{ const m = JSON.parse(localStorage.getItem("bt_pick_done") || "{}"); return Array.isArray(m[pickKey()]) ? m[pickKey()] : []; }catch(e){ return []; }
}
function savePickedToday(ids){
  try{
    const m = JSON.parse(localStorage.getItem("bt_pick_done") || "{}");
    const day = iso8601Date(classContext.date);
    Object.keys(m).forEach(k=>{ if(!k.endsWith("|" + day)) delete m[k]; });
    m[pickKey()] = ids;
    localStorage.setItem("bt_pick_done", JSON.stringify(m));
  }catch(e){}
}
function pickNoRepeat(){ try{ return localStorage.getItem("bt_pick_repeat") !== "1"; }catch(e){ return true; } }
function setPickNoRepeat(on){ try{ localStorage.setItem("bt_pick_repeat", on ? "0" : "1"); }catch(e){} renderPickStudent(); }
/* 可以抽的人：出席、遲到；全班都還沒點名時，除了請假／病假／缺席都可以抽 */
function pickPool(){
  const list = btClassStudents();
  const here = list.filter(st=>["present","late"].includes(btTodayStatus(st.id)));
  const noneMarked = list.every(st=>!btTodayStatus(st.id));
  const pool = here.length ? here : (noneMarked ? list : []);
  return {pool, noneMarked: !here.length && noneMarked};
}
function pickCandidates(){
  const {pool} = pickPool();
  if(!pickNoRepeat()) return pool;
  const done = new Set(pickedToday());
  return pool.filter(st=>!done.has(st.id));
}
function openPickStudent(){
  closePickStudent(true);
  pickCurrent = null;
  const v = document.createElement("div");
  v.id = "pickStudent"; v.className = "bt-modal-wrap";
  v.addEventListener("click", e=>{ if(e.target === v) closePickStudent(); });
  document.body.appendChild(v);
  renderPickStudent();
  doPickStudent();
}
function closePickStudent(silent){
  const had = !!document.getElementById("pickStudent");
  if(pickRolling){ clearInterval(pickRolling); pickRolling = null; }
  document.getElementById("pickStudent")?.remove();
  if(had && !silent) btRerender();
}
function doPickStudent(){
  const cands = pickCandidates();
  if(pickRolling){ clearInterval(pickRolling); pickRolling = null; }
  if(!cands.length){ pickCurrent = null; renderPickStudent(); return null; }
  const winner = cands[Math.floor(Math.random() * cands.length)];
  pickCurrent = {id:winner.id, given:false};
  if(pickNoRepeat() || !pickedToday().includes(winner.id)) savePickedToday([...pickedToday().filter(x=>x !== winner.id), winner.id]);
  /* 名字快速跳幾下再停（約 0.7 秒） */
  let n = 0;
  const v = document.getElementById("pickStudent");
  const nameEl = v?.querySelector(".pick-name");
  if(nameEl && cands.length > 1){
    nameEl.classList.add("rolling");
    pickRolling = setInterval(()=>{
      n++;
      const r = cands[Math.floor(Math.random() * cands.length)];
      nameEl.textContent = r.name;
      if(n >= 10){ clearInterval(pickRolling); pickRolling = null; renderPickStudent(); }
    }, 70);
  }else renderPickStudent();
  return winner.id;
}
function resetPickStudent(){ savePickedToday([]); pickCurrent = null; doPickStudent(); }
function pickGivePoint(){
  if(!pickCurrent || pickCurrent.given) return;
  addPointsQuiet(pickCurrent.id, 1, "抽到上台");
  pickCurrent.given = true;
  saveState();
  try{ markDirty("抽人加點"); }catch(e){}
  renderPickStudent();
}
function renderPickStudent(){
  const v = document.getElementById("pickStudent");
  if(!v) return;
  const {pool, noneMarked} = pickPool();
  const done = pickedToday();
  const left = pickCandidates().length;
  const st = pickCurrent ? findById(state.students, pickCurrent.id) : null;
  const doneNames = done.map(id=>findById(state.students, id)?.name).filter(Boolean);
  let main;
  if(st){
    main = `<div class="pick-photo">${studentPhotoHtml(st, "pick-photo-img", {fallbackClass:"pick-photo-fallback"})}</div>
      <div class="pick-name">${escapeHtml(st.name)}</div>
      ${seatOf(st) ? `<div class="pick-seat">座號 ${escapeHtml(seatOf(st))}</div>` : ""}`;
  }else if(!pool.length){
    main = `<div class="pick-empty">今天沒有出席的同學可以抽。<br>先點名再抽。</div>`;
  }else{
    main = `<div class="pick-empty">今天每位都抽過了 🎉</div>`;
  }
  v.innerHTML = `<div class="bt-modal pick-modal" role="dialog" aria-label="抽人">
    <div class="hw-head"><b>🎲 抽人</b><button type="button" class="btn hw-close" onclick="closePickStudent()">關閉</button></div>
    <div class="pick-stage">${main}</div>
    <div class="pick-actions">
      ${left ? `<button type="button" class="btn primary pick-again" onclick="doPickStudent()">🎲 ${st ? "再抽一位" : "抽一位"}</button>` : (pool.length ? `<button type="button" class="btn primary pick-reset" onclick="resetPickStudent()">🔄 重新開始抽</button>` : "")}
      ${st ? `<button type="button" class="btn gold pick-point" ${pickCurrent.given ? "disabled" : ""} onclick="pickGivePoint()">${pickCurrent.given ? "已 +1 點 ✓" : "🎁 +1 點"}</button>` : ""}
    </div>
    <label class="hw-bonus"><input type="checkbox" ${pickNoRepeat() ? "checked" : ""} onchange="setPickNoRepeat(this.checked)"> 不重複（今天抽過的先跳過）</label>
    <div class="hw-sum pick-info">${noneMarked ? "還沒點名，先從全班抽（請假、病假、缺席的不會抽到）。" : `從今天有到的 ${pool.length} 位裡抽。`}${pickNoRepeat() && pool.length ? (left ? `還有 ${left} 位沒抽過。` : "今天每位都抽過了 🎉") : ""}</div>
    ${doneNames.length ? `<div class="pick-done"><span>今天抽過：</span>${doneNames.map(n=>`<span class="pick-chip">${escapeHtml(n)}</span>`).join("")}</div>` : ""}
  </div>`;
}

/* ---------- 6. 全班加點：只加今天有到的（請假、病假、缺席不加），可以復原 ---------- */
let classPointsAmount = 1;
function classPointsTargets(){
  const list = btClassStudents();
  const noneMarked = list.every(st=>!btTodayStatus(st.id));
  const yes = noneMarked ? list : list.filter(st=>["present","late"].includes(btTodayStatus(st.id)));
  const no = noneMarked ? [] : list.filter(st=>!["present","late"].includes(btTodayStatus(st.id)));
  return {yes, no, noneMarked};
}
function openClassPoints(){
  closeClassPoints(true);
  classPointsAmount = 1;
  const v = document.createElement("div");
  v.id = "classPoints"; v.className = "bt-modal-wrap";
  v.addEventListener("click", e=>{ if(e.target === v) closeClassPoints(); });
  document.body.appendChild(v);
  renderClassPoints();
}
function closeClassPoints(silent){
  const had = !!document.getElementById("classPoints");
  document.getElementById("classPoints")?.remove();
  if(had && !silent) btRerender();
}
function setClassPointsAmount(n){
  const reason = document.getElementById("classPointsReason")?.value;
  classPointsAmount = n;
  renderClassPoints();
  if(reason !== undefined){ const r = document.getElementById("classPointsReason"); if(r) r.value = reason; }
}
function renderClassPoints(){
  const v = document.getElementById("classPoints");
  if(!v) return;
  const {yes, no, noneMarked} = classPointsTargets();
  const label = s=>({leave:"請假", sick:"病假", absent:"缺席"})[s] || "未到";
  v.innerHTML = `<div class="bt-modal cp-modal" role="dialog" aria-label="全班加點">
    <div class="hw-head"><b>🎁 全班加點</b><button type="button" class="btn hw-close" onclick="closeClassPoints()">取消</button></div>
    <div class="cp-amounts">${[1,2,3,5].map(n=>`<button type="button" class="hw-btn cp-amt ${classPointsAmount===n ? "on" : ""}" onclick="setClassPointsAmount(${n})">+${n}</button>`).join("")}</div>
    <label class="cp-reason-label">原因<input id="classPointsReason" type="text" value="全班表現好" maxlength="30"></label>
    <div class="hw-sum">${noneMarked ? `還沒點名，會加給全班 ${yes.length} 位。` : `加給今天有到的 ${yes.length} 位。`}</div>
    ${no.length ? `<div class="cp-skip"><b>不加：</b>${no.map(st=>`<span class="pick-chip">${escapeHtml(st.name)}（${label(btTodayStatus(st.id))}）</span>`).join("")}</div>` : ""}
    <div class="ec-actions"><span></span><button type="button" class="btn primary cp-go" ${yes.length ? "" : "disabled"} onclick="confirmClassPoints()">全班 +${classPointsAmount} 點（${yes.length} 位）</button></div>
  </div>`;
}
function confirmClassPoints(){
  const {yes} = classPointsTargets();
  if(!yes.length) return;
  const n = classPointsAmount;
  const reason = (document.getElementById("classPointsReason")?.value || "").trim() || "全班加點";
  const ids = yes.map(st=>st.id);
  ids.forEach(id=>addPointsQuiet(id, n, `全班加點：${reason}`));
  saveState();
  try{ markDirty(`全班加點 +${n}`); }catch(e){}
  closeClassPoints();
  try{
    showToast(`已幫 ${ids.length} 位各加 ${n} 點`, {icon:"🎁 ", ms:7000, actionLabel:"復原", onAction:()=>{
      ids.forEach(id=>addPointsQuiet(id, -n, `全班加點（復原）：${reason}`));
      saveState();
      try{ markDirty("全班加點復原"); }catch(e){}
      btRerender();
      showToast(`已復原 ${ids.length} 位的加點`, {icon:"↩️ "});
    }});
  }catch(e){}
}

/* ---------- 9. 需要關心：這學期常缺席、常忘帶、功課常沒做、好幾堂沒有成長紀錄 ---------- */
const CARE_ABSENT = 3, CARE_HOMEWORK = 2;
function careQuietCount(studentId, lastLog, attDates){
  const since = lastLog.get(studentId) || "";
  const dates = attDates.get(studentId);
  if(!dates) return 0;
  let n = 0; dates.forEach(d=>{ if(d > since) n++; });
  return n;
}
function careRows(students, termId){
  const ids = new Set(students.map(s=>s.id));
  const todayIso = today();
  const lastLog = new Map();
  ensureArray(state.growthLogs).forEach(g=>{
    if(!g || !ids.has(g.studentId)) return;
    const d = String(g.date || g.createdAt || "").slice(0,10);
    if(d && (!lastLog.has(g.studentId) || d > lastLog.get(g.studentId))) lastLog.set(g.studentId, d);
  });
  const attDates = new Map(), absent = new Map();
  ensureArray(state.attendance).forEach(a=>{
    if(!a || !ids.has(a.studentId)) return;
    const d = iso8601Date(a.date);
    if(["present","late"].includes(a.status) && d < todayIso){
      if(!attDates.has(a.studentId)) attDates.set(a.studentId, new Set());
      attDates.get(a.studentId).add(d);
    }
    if(a.status === "absent" && inTerm(a, termId)) absent.set(a.studentId, (absent.get(a.studentId) || 0) + 1);
  });
  const hwMiss = new Map();
  homeworkChecks().forEach(x=>{ if(x && ids.has(x.studentId) && x.done === false && inTerm(x, termId)) hwMiss.set(x.studentId, (hwMiss.get(x.studentId) || 0) + 1); });
  const asMiss = typeof assignmentMissingAll === "function" ? assignmentMissingAll([...ids], termId) : new Map();
  return students.map(st=>{
    const reasons = [];
    const ab = absent.get(st.id) || 0;
    if(ab >= CARE_ABSENT) reasons.push({k:"absent", t:`缺席 ${ab} 次`});
    const fg = forgotFrequentItems(st.id, termId);
    if(fg.length) reasons.push({k:"forgot", t:`常忘帶：${fg.map(x=>`${x.short} ${x.count} 次`).join("、")}`});
    const hm = hwMiss.get(st.id) || 0;
    if(hm >= CARE_HOMEWORK) reasons.push({k:"homework", t:`功課沒做 ${hm} 次`});
    const am = asMiss.get(st.id) || 0;
    if(am >= CARE_HOMEWORK) reasons.push({k:"homework", t:`作業沒交 ${am} 份`});
    const notes = typeof careNotesOf === "function" ? careNotesOf([st.id], termId).slice(-2).reverse() : [];
    notes.forEach(x=>reasons.push({k:"note", t:`老師記 ${md(x.date)}：${[x.reason, x.note].filter(Boolean).join("，")}`}));
    const q = careQuietCount(st.id, lastLog, attDates);
    if(q >= QUIET_LESSONS) reasons.push({k:"quiet", t:`${q} 堂沒有成長紀錄`});
    return {student:st, reasons};
  }).filter(r=>r.reasons.length).sort((a,b)=>b.reasons.length - a.reasons.length || String(a.student.name).localeCompare(String(b.student.name), "zh-Hant"));
}
function careGoClass(studentId){
  const cls = classesOfStudent(studentId).find(c=>c.active !== false);
  if(!cls) return;
  classContext.schoolId = cls.schoolId;
  classContext.classId = cls.id;
  classContext.__manualOverride = true;
  document.querySelector('.nav button[data-page="classroom"]')?.click();
}
function renderCareCard(students, scopeLabel){
  const termId = currentAcademicTermId();
  const rows = careRows(students, termId);
  const icon = {absent:"🚪", forgot:"🎒", homework:"🏠", quiet:"🌱", note:"💬"};
  return `
    <section class="card col-12 care-card">
      <h3>💛 需要關心｜${escapeHtml(scopeLabel)}｜${escapeHtml(termName(termId))}</h3>
      <div class="note">列出這學期：缺席 ${CARE_ABSENT} 次以上、常忘帶（${forgotAlertThreshold()} 次以上）、回家功課沒做或作業沒交 ${CARE_HOMEWORK} 次以上、出席 ${QUIET_LESSONS} 堂以上沒有成長紀錄的同學，以及下課問卷裡老師記下的。請假、病假不算缺席。</div>
      ${rows.length ? `
      <div class="care-list">${rows.map(r=>`
        <div class="care-row" data-sid="${escapeHtml(r.student.id)}">
          <div class="care-who"><b>${escapeHtml(r.student.name)}</b><span class="small-muted">${escapeHtml(studentClassNames(r.student.id))}</span></div>
          <div class="care-tags">${r.reasons.map(x=>`<span class="care-tag care-${x.k}">${icon[x.k]} ${escapeHtml(x.t)}</span>`).join("")}</div>
          <button type="button" class="btn care-go" onclick="careGoClass('${escapeHtml(r.student.id)}')">去這班</button>
        </div>`).join("")}
      </div>` : `<div class="note">目前沒有需要特別注意的同學 👍</div>`}
    </section>`;
}

/* =========================================================
   2026-12-03 班級進度：記錄每堂發了哪些譜、習作，學了哪些曲目／技巧；統整這班的進度；音樂小老師
   - 資料 state.classMaterials：[{id, classId, schoolId, termId, date, type, title, note, status, learnedDate, at}]
     type：score 譜／workbook 習作／song 曲目・技巧／other 其他
     status：prepared 印好還沒發／given 發下去了／practice 練習中／learned 學會了
     印好還沒發 → 改成發下去了（或練習中、學會了）時，日期改成那天（原本的日期記在 preparedDate）
   - 音樂小老師：班級上的 musicHelpers：[studentId]，可以不只一位
   - 2026-12-03 統整：「學習單與照片」併進這一頁（照片一樣是 state.lessonImages，每堂課＝班級＋日期），
     課程紀錄頁只留一行摘要；下課提醒可以直接記譜／習作；上次上課提醒會列出上一堂發了什麼
   ========================================================= */
const MATERIAL_TYPES = [
  {id:"score", icon:"🎼", name:"譜"},
  {id:"sheet", icon:"📄", name:"學習單"},      /* 2026-12-09 學習單從「照片」變成跟譜一樣的一項：有名稱、狀態、照片，會進曲目清單 */
  {id:"workbook", icon:"📒", name:"習作"},
  {id:"song", icon:"🎵", name:"曲目／技巧"},
  {id:"other", icon:"🗂️", name:"其他"}
];
const MATERIAL_STATUS = [
  {id:"prepared", name:"印好還沒發"},
  {id:"given", name:"發下去了"},
  {id:"practice", name:"練習中"},
  {id:"learned", name:"學會了"}
];
function materialType(id){ return MATERIAL_TYPES.find(t=>t.id===id) || MATERIAL_TYPES.find(t=>t.id==="other"); }
function materialStatus(id){ return MATERIAL_STATUS.find(s=>s.id===id) || MATERIAL_STATUS[1]; }
function classMaterials(){ return ensureArray(state.classMaterials); }
function materialsOfClass(cid, termId){
  return classMaterials().filter(m=>m && m.classId===cid && (!termId || (m.termId || currentAcademicTermId(m.date))===termId))
    .sort((a,b)=>String(a.date).localeCompare(String(b.date)) || String(a.at).localeCompare(String(b.at)));
}
/* 2026-12-09 「今天發了什麼」分成兩張卡片：🎼 譜／曲目（譜、曲目／技巧）｜📄 學習單／習作（學習單、習作、其他）
   每張卡片有自己的輸入欄（materialTitle_<卡片>），打到一半切到別張也不會不見 */
const MAT_CARDS = [
  {id:"score", icon:"🎼", name:"譜／曲目", types:["score","song"]},
  {id:"sheet", icon:"📄", name:"學習單／習作", types:["sheet","workbook","other"]}
];
const SONG_TYPES = ["score","song"];   /* 算「教過的歌曲」的種類 */
const matDrafts = {
  score:{type:"score", title:"", note:"", status:""},
  sheet:{type:"sheet", title:"", note:"", status:""}
};
let materialDraft = matDrafts.score;   /* 舊名稱 */
function matCardOf(type){ return MAT_CARDS.find(c=>c.types.includes(type)) || MAT_CARDS[1]; }
function matDraft(k){ return matDrafts[k] || matDrafts.score; }
function matPlaceholder(type){
  return type==="score" ? "譜的名稱，例如：小星星" : type==="sheet" ? "學習單名稱，例如：節奏學習單" : type==="workbook" ? "例如：習作第 3 課" : type==="song" ? "例如：長音 4 拍、Do Re Mi" : "名稱";
}
function matReadInputs(k){
  const d = matDraft(k);
  const t = document.getElementById("materialTitle_"+k), n = document.getElementById("materialNote_"+k);
  if(t) d.title = t.value;
  if(n) d.note = n.value;
  return d;
}
let materialScope = "term";
function materialDefaultStatus(type){ return type === "song" ? "practice" : "given"; }
function setMaterialDraftType(type){
  const k = matCardOf(type).id, d = matReadInputs(k);
  d.type = type;
  d.status = "";
  d.showStatus = false;
  renderClassroomBodyKeepScroll();
}
function matToggleNote(k){ const d = matReadInputs(k); d.showNote = true; renderClassroomBodyKeepScroll(); requestAnimationFrame(()=>document.getElementById("materialNote_"+k)?.focus()); }
function matToggleStatus(k){ const d = matReadInputs(k); d.showStatus = !d.showStatus; renderClassroomBodyKeepScroll(); }
function matSetDraftStatus(k, st){ const d = matReadInputs(k); d.status = st; d.showStatus = false; renderClassroomBodyKeepScroll(); }
function renderClassroomBodyKeepScroll(){
  const y = window.scrollY;
  /* 正在輸入框裡（例如按 Enter 新增）時，上課介面會等離開輸入框才重畫；先離開再畫 */
  try{ const a = document.activeElement; if(a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) a.blur(); }catch(e){}
  render();
  requestAnimationFrame(()=>window.scrollTo(0, y));
}
/* 之前輸入過的名稱（所有班級），新增時可以直接選，不用重打 */
function materialTitleSuggestions(type){
  const seen = new Set(), out = [];
  classMaterials().slice().sort((a,b)=>String(b.at).localeCompare(String(a.at))).forEach(m=>{
    if(m && m.type===type && m.title && !seen.has(m.title)){ seen.add(m.title); out.push(m.title); }
  });
  return out.slice(0, 40);
}
function addClassMaterial(k="score"){
  const cid = classContext.classId;
  if(!cid) return alert("請先選擇班級。");
  const d = matReadInputs(k);
  const title = String(d.title).trim(), note = String(d.note).trim();
  if(!title){ document.getElementById("materialTitle_"+k)?.focus(); return showToast(`先寫名稱，例如「${matPlaceholder(d.type).replace(/^.*例如：/,"")}」`, {icon:"✏️ "}); }
  const type = d.type;
  pushClassMaterial({type, title, note, status: d.status || materialDefaultStatus(type)});
  d.title = ""; d.note = ""; d.showNote = false; d.showStatus = false; d.status = "";   /* 狀態回到預設，下一份不會又記成「印好還沒發」 */
  materialRerender();
  showToast(`已記錄：${materialType(type).icon} ${title}`);
}
function pushClassMaterial({type, title, note="", status}){
  const cid = classContext.classId;
  const date = iso8601Date(classContext.date);
  const cls = findById(state.classes, cid);
  state.classMaterials = classMaterials();
  const m = {id:makeId(), classId:cid, schoolId:cls?.schoolId || classContext.schoolId || "", termId:currentAcademicTermId(date), date,
    type, title, note, status, learnedDate: status==="learned" ? date : "", at:new Date().toISOString()};
  state.classMaterials.push(m);
  saveState();
  try{ markDirty("班級進度"); }catch(e){}
  return m;
}
/* 改了班級進度之後重畫：下課視窗開著就重畫視窗；開始上課畫開始上課；不然畫上課介面 */
function materialRerender(){
  try{ if(document.getElementById("endClassPrompt")) renderEndClassPrompt(); }catch(e){}
  if(typeof startClassMode !== "undefined" && startClassMode){
    if(!document.getElementById("endClassPrompt")) btRerender();
    return;
  }
  renderClassroomBodyKeepScroll();
}
function preparedMaterials(cid=classContext.classId){
  return materialsOfClass(cid, "").filter(m=>m.status==="prepared");
}
/* 印好還沒發 → 今天發下去 */
function giveMaterialToday(id){
  const m = classMaterials().find(x=>x.id===id);
  if(!m) return;
  setMaterialStatus(id, m.type === "song" ? "practice" : "given");
  showToast(`今天發了：${materialType(m.type).icon} ${m.title}`);
}
function setMaterialStatus(id, status){
  const m = classMaterials().find(x=>x.id===id);
  if(!m) return;
  if(m.status === "prepared" && status !== "prepared"){
    const day = iso8601Date(classContext.date);
    if(day !== iso8601Date(m.date)){ m.preparedDate = m.date; m.date = day; m.termId = currentAcademicTermId(day); }
  }
  m.status = status;
  m.learnedDate = status === "learned" ? (m.learnedDate || iso8601Date(classContext.date)) : "";
  saveState();
  try{ markDirty("班級進度"); }catch(e){}
  materialRerender();
}
function deleteClassMaterial(id){
  const m = classMaterials().find(x=>x.id===id);
  if(!m || !confirm(`刪除「${m.title}」這筆紀錄？`)) return;
  /* 2026-12-11 這一份有照片時再問：一起刪（例如日期記錯重記）或留著（變成那天「還沒取名的照片」） */
  const photos = lessonImagesList().filter(x=>x.materialId===id);
  const dropPhotos = photos.length && confirm(`「${m.title}」有 ${photos.length} 張照片，要一起刪掉嗎？\n\n確定＝照片一起刪掉\n取消＝照片留著（變成 ${md(m.date)} 還沒取名的照片）`);
  state.classMaterials = classMaterials().filter(x=>x.id!==id);
  if(dropPhotos) state.lessonImages = lessonImagesList().filter(x=>x.materialId!==id);
  else lessonImagesList().forEach(x=>{ if(x.materialId===id) delete x.materialId; });
  saveState();
  try{ markDirty("班級進度"); }catch(e){}
  materialRerender();
}
function editClassMaterial(id){
  const m = classMaterials().find(x=>x.id===id);
  if(!m) return;
  const title = prompt("名稱", m.title);
  if(title === null) return;
  const note = prompt("備註（例如頁數、段落；可以空白）", m.note || "");
  if(note === null) return;
  if(!title.trim()) return;
  m.title = title.trim(); m.note = note.trim();
  saveState();
  try{ markDirty("班級進度"); }catch(e){}
  materialRerender();
}

/* ---------- 音樂小老師 ---------- */
function musicHelpers(cid=classContext.classId){
  const cls = findById(state.classes, cid);
  if(!cls) return [];
  const inClass = new Set(studentsByClass(cid).map(s=>s.id));
  return ensureArray(cls.musicHelpers).filter(id=>inClass.has(id));
}
function isMusicHelper(sid, cid=classContext.classId){ return musicHelpers(cid).includes(sid); }
function toggleMusicHelper(sid){
  const cls = findById(state.classes, classContext.classId);
  if(!cls || !sid) return;
  const list = ensureArray(cls.musicHelpers).slice();
  cls.musicHelpers = list.includes(sid) ? list.filter(x=>x!==sid) : [...list, sid];
  saveState();
  try{ markDirty("音樂小老師"); }catch(e){}
  renderClassroomBodyKeepScroll();
}
function helperBadgeHtml(sid){
  return isMusicHelper(sid) ? `<span class="helper-badge" title="音樂小老師">🎵 小老師</span>` : "";
}

/* ---------- 統整（文字為主，圖片為輔） ---------- */
function materialLine(m){
  return `${m.title}${m.note ? `（${m.note}）` : ""}`;
}
function md(d){ const iso = iso8601Date(d); return `${Number(iso.slice(5,7))}/${Number(iso.slice(8,10))}`; }
function classProgressSummary(cid, termId){
  const all = materialsOfClass(cid, termId);
  const prepared = all.filter(m=>m.status==="prepared");
  const list = all.filter(m=>m.status!=="prepared");
  const by = type=>list.filter(m=>m.type===type);
  const imgsAll = lessonImagesList().filter(x=>x.classId===cid && (!termId || currentAcademicTermId(x.date)===termId));
  const imgDates = imgsAll.map(x=>iso8601Date(x.date));
  return {
    list, prepared,
    scores:by("score"), sheets:by("sheet"), workbooks:by("workbook"), songs:by("song"), others:by("other"),
    learned:list.filter(m=>m.status==="learned"),
    practice:list.filter(m=>m.status==="practice"),
    images:imgsAll.filter(x=>!x.materialId).length,      /* 還沒歸到哪一份的照片 */
    photoBy:(()=>{ const o = {}; imgsAll.filter(x=>x.materialId).forEach(x=>{ const t = classMaterials().find(m=>m.id===x.materialId)?.type || "other"; o[t] = (o[t]||0) + 1; }); return o; })(),
    dates:[...new Set([...list.map(m=>iso8601Date(m.date)), ...imgDates])].sort().reverse()
  };
}
/* 這班教過的歌曲：譜＋曲目／技巧，同名算一首（不分大小寫、空白），印好還沒發的不算
   回傳 [{title, dates:[…], first, learned}]，照第一次教的日期排 */
function classSongTally(cid, termId){
  const map = new Map();
  materialsOfClass(cid, termId).filter(m=>SONG_TYPES.includes(m.type) && m.status!=="prepared" && String(m.title||"").trim()).forEach(m=>{
    const key = String(m.title).trim().replace(/\s+/g,"").toLowerCase();
    const d = iso8601Date(m.date);
    const r = map.get(key) || {key, title:String(m.title).trim(), dates:[], learned:false, best:null};
    if(!r.dates.includes(d)) r.dates.push(d);
    if(m.status==="learned") r.learned = true;
    const rank = {given:1, practice:2, learned:3};
    if(!r.best || (rank[m.status]||1) > (rank[r.best.status]||1) || ((rank[m.status]||1) === (rank[r.best.status]||1) && learnedByCount(m).n > learnedByCount(r.best).n)) r.best = m;
    map.set(key, r);
  });
  return [...map.values()].map(r=>({...r, dates:r.dates.sort(), first:r.dates.slice().sort()[0]})).sort((a,b)=>String(a.first).localeCompare(String(b.first)));
}
function songTallyHtml(cid, termId){
  const songs = classSongTally(cid, termId);
  if(!songs.length) return `<div class="song-tally is-empty"><div class="song-tally-head">🎵 教過的歌曲 <b>0</b> 首</div><div class="small-muted">在「🎼 譜／曲目」記下譜或曲目，這裡會自動統計。</div></div>`;
  const learned = songs.filter(x=>x.learned).length;
  return `<div class="song-tally">
    <div class="song-tally-head">🎵 教過的歌曲 <b>${songs.length}</b> 首${learned ? `<span class="song-tally-sub">✅ 學會 ${learned} 首</span>` : ""}</div>
    <ol class="song-chips">${songs.map(x=>`<li class="song-chip ${x.learned ? "is-learned" : ""}" title="${escapeHtml(x.dates.map(md).join("、"))}">${x.learned ? "✅ " : ""}<b>${escapeHtml(x.title)}</b><span class="song-chip-meta">${escapeHtml(md(x.first))}${x.dates.length > 1 ? ` · ${x.dates.length} 堂` : ""}</span></li>`).join("")}</ol>
  </div>`;
}
function classProgressText(cid, termId){
  const cls = findById(state.classes, cid), sch = findById(state.schools, cls?.schoolId);
  const s = classProgressSummary(cid, termId);
  const helpers = musicHelpers(cid).map(id=>findById(state.students,id)?.name).filter(Boolean);
  const lines = [`【${sch?.name || ""} ${cls?.name || ""}｜班級進度${termId ? `｜${termName(termId)}` : ""}】`];
  if(helpers.length) lines.push(`音樂小老師：${helpers.join("、")}`);
  const songs = classSongTally(cid, termId);
  lines.push(`教過的歌曲（${songs.length}）：${songs.map(x=>`${x.title}${x.learned ? "✅" : ""}`).join("、") || "還沒有"}`);
  lines.push(`學會了（${s.learned.length}）：${s.learned.map(m=>`${m.title}（${md(m.learnedDate || m.date)}）`).join("、") || "還沒有"}`);
  const partial = s.list.filter(m=>learnedByCount(m).n);
  if(partial.length) lines.push(`個別學會：${partial.map(m=>{ const c = learnedByCount(m); const no = studentsByClass(cid).filter(st=>!(m.learnedBy||{})[st.id]).map(st=>st.name); return `${m.title} ${c.n}/${c.total}${no.length && no.length <= 8 ? `（還沒：${no.join("、")}）` : ""}`; }).join("；")}`);
  lines.push(`練習中（${s.practice.length}）：${s.practice.map(m=>m.title).join("、") || "沒有"}`);
  lines.push(`發過的譜（${s.scores.length}）：${s.scores.map(m=>`${materialLine(m)} ${md(m.date)}`).join("、") || "沒有"}`);
  lines.push(`發過的學習單（${s.sheets.length}）：${s.sheets.map(m=>`${materialLine(m)} ${md(m.date)}`).join("、") || "沒有"}`);
  lines.push(`發過的習作（${s.workbooks.length}）：${s.workbooks.map(m=>`${materialLine(m)} ${md(m.date)}`).join("、") || "沒有"}`);
  if(s.others.length) lines.push(`其他（${s.others.length}）：${s.others.map(m=>`${materialLine(m)} ${md(m.date)}`).join("、")}`);
  if(s.prepared.length) lines.push(`印好還沒發（${s.prepared.length}）：${s.prepared.map(m=>materialLine(m)).join("、")}`);
  lines.push("", "每堂紀錄：");
  s.dates.forEach(d=>{
    const parts = s.list.filter(m=>iso8601Date(m.date)===d).map(m=>`${materialType(m.type).name}：${materialLine(m)}`);
    const imgs = sheetImagesFor(cid, d);
    if(imgs.length) parts.push(`其他照片 ${imgs.length} 張${imgs.some(x=>x.caption) ? `（${imgs.filter(x=>x.caption).map(x=>x.caption).join("、")}）` : ""}`);
    lines.push(`${md(d)}　${parts.join("；")}`);
  });
  return lines.join("\n");
}
function copyClassProgress(){
  const text = classProgressText(classContext.classId, materialScope === "term" ? classContext.termId : "");
  const fallback = ()=>{
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); showToast("已複製班級進度"); }catch(e){ alert("複製失敗"); }
    ta.remove();
  };
  try{ navigator.clipboard.writeText(text).then(()=>showToast("已複製班級進度"), fallback); }catch(e){ fallback(); }
  return text;
}
/* 2026-12-04 班級進度版面整理：
   1. 統整改成一張「曲目清單」，每項只出現一次，上面用篩選切換（全部／學會了／練習中／譜／習作／其他／印好還沒發）
   2. 狀態改成一個彩色標籤，點一下換下一個（印好還沒發 → 發下去了 → 練習中 → 學會了 → 發下去了）；「⋯」裡可以直接選、加照片、改、刪
   3. 音樂小老師移到最下面，一行
   4. 每堂紀錄只顯示最近 3 堂，其他收在「看全部」
   5. 新增時狀態照種類自動帶，平常收起來；備註按「＋ 備註」才出現
   6. 照片可以掛在某一項（lessonImages 多一個 materialId）：記錄時按「📷」，或「⋯ → 📷 加照片」 */
const MATERIAL_CYCLE = {prepared:"given", given:"practice", practice:"learned", learned:"given"};
const MATERIAL_FILTERS = [
  {id:"all", name:"全部", test:m=>m.status!=="prepared"},
  {id:"learned", name:"✅ 學會了", test:m=>m.status==="learned"},
  {id:"practice", name:"🔄 練習中", test:m=>m.status==="practice"},
  {id:"score", name:"🎼 譜／曲目", test:m=>SONG_TYPES.includes(m.type) && m.status!=="prepared"},
  {id:"sheet", name:"📄 學習單／習作", test:m=>["sheet","workbook"].includes(m.type) && m.status!=="prepared"},
  {id:"other", name:"🗂️ 其他", test:m=>m.type==="other" && m.status!=="prepared"},
  {id:"prepared", name:"🖨️ 印好還沒發", test:m=>m.status==="prepared"}
];
let materialFilter = "all";
/* 點選單外面：關掉打開的「⋯」 */
document.addEventListener("click", e=>{
  document.querySelectorAll("details.mat-more[open]").forEach(d=>{ if(!d.contains(e.target)) d.open = false; });
});
function cycleMaterialStatus(id){
  const m = classMaterials().find(x=>x.id===id);
  if(!m) return;
  setMaterialStatus(id, MATERIAL_CYCLE[m.status] || "given");
}
function materialPhotos(mid){ return lessonImagesList().filter(x=>x.materialId===mid).sort((a,b)=>String(a.at).localeCompare(String(b.at))); }
/* 記錄時按「📷」：先用打好的名稱記一筆，再把照片掛上去 */
async function addClassMaterialWithPhotos(files, k="score"){
  if(!files || !files.length) return;
  const d = matReadInputs(k);
  const title = String(d.title).trim();
  if(!title){ document.getElementById("materialTitle_"+k)?.focus(); return showToast("先寫名稱，再拍照", {icon:"✏️ "}); }
  const note = String(d.note).trim();
  const type = d.type;
  const m = pushClassMaterial({type, title, note, status: d.status || materialDefaultStatus(type)});
  d.title = ""; d.note = ""; d.showNote = false; d.showStatus = false; d.status = "";   /* 狀態回到預設，下一份不會又記成「印好還沒發」 */
  materialRerender();
  await addLessonImages(files, {materialId:m.id, date:iso8601Date(m.date), caption:m.title});
}
function addMaterialPhotos(mid, files){
  const m = classMaterials().find(x=>x.id===mid);
  if(!m || !files || !files.length) return;
  return addLessonImages(files, {materialId:m.id, date:iso8601Date(m.date), caption:m.title});
}
function materialItemHtml(m, opts={}){
  const t = materialType(m.type);
  const id = escapeHtml(m.id);
  const st = materialStatus(m.status);
  const photos = opts.noPhotos ? [] : materialPhotos(m.id);   /* 曲目清單不放學習單照片（照片在每堂紀錄） */
  const dateText = opts.date ? md(m.status === "learned" ? (m.learnedDate || m.date) : m.date) : "";
  return `<li class="mat-item mat-${escapeHtml(m.status)}" data-mid="${id}">
    <span class="mat-title">${t.icon} ${escapeHtml(m.title)}${m.note ? `<span class="mat-note">（${escapeHtml(m.note)}）</span>` : ""}</span>
    ${photos.length ? `<span class="mat-photos">${photos.map(x=>`<button type="button" class="mat-photo" onclick="openLessonImage('${x.id}')" aria-label="看照片"><img ${cachedImgAttrs(x.url,{lazy:true,lessonDate:x.date||""})} alt=""></button>`).join("")}</span>` : ""}
    ${dateText ? `<span class="mat-date" title="${m.status === "learned" ? "學會的日期" : "日期"}">${escapeHtml(dateText)}</span>` : ""}
    ${opts.noPhotos ? "" : `<label class="mat-mini mat-photo-quick" title="加這一項的照片（不會算進學習單）">📷<input type="file" accept="image/*,application/pdf,.pdf" multiple hidden onchange="addMaterialPhotos('${id}',this.files); this.value=''"></label>`}
    ${(()=>{ const lb = learnedByCount(m); return lb.n ? `<button type="button" class="mat-mini mat-who" onclick="openLearnedBy('${id}')" title="誰學會了">👥 ${lb.n}/${lb.total}</button>` : ""; })()}
    ${m.type === "workbook" && m.status !== "prepared" ? `<button type="button" class="mat-mini mat-grade" onclick="gradeMaterial('${id}')">📝 評分${(()=>{ const a = assignmentsList().find(x=>x.source?.kind==="material" && x.source?.id===m.id); if(!a) return ""; const s = assignmentStats(a); return `（${s.done}/${s.total}）`; })()}</button>` : ""}
    <button type="button" class="mat-cycle mat-tag-${escapeHtml(m.status)}" data-st="${escapeHtml(m.status)}" onclick="cycleMaterialStatus('${id}')" title="點一下換成「${escapeHtml(materialStatus(MATERIAL_CYCLE[m.status] || "given").name)}」">${escapeHtml(st.name)} ›</button>
    <details class="mat-more"><summary aria-label="更多">⋯</summary>
      <div class="mat-more-menu">
        <span class="mat-status" role="group" aria-label="進度">${MATERIAL_STATUS.map(s=>`<button type="button" class="mat-st ${m.status===s.id ? "on" : ""}" data-st="${s.id}" onclick="setMaterialStatus('${id}','${s.id}')">${s.name}</button>`).join("")}</span>
        <span class="mat-more-tools">
          <button type="button" class="mat-mini mat-who-add" onclick="openLearnedBy('${id}')">👥 誰學會了</button>
          <label class="mat-mini mat-photo-add">📷 加照片<input type="file" accept="image/*,application/pdf,.pdf" multiple hidden onchange="addMaterialPhotos('${id}',this.files); this.value=''"></label>
          <button type="button" class="mat-mini mat-edit-btn" onclick="editClassMaterial('${id}')">改名稱／備註</button>
          <button type="button" class="mat-mini mat-del-btn" onclick="deleteClassMaterial('${id}')">刪除</button>
        </span>
      </div>
    </details>
  </li>`;
}
/* 一張卡片：輸入（名稱、備註、狀態、📷 記錄＋照片、＋ 記錄）＋今天記的這一類 */
function matCardHtml(c, todays){
  const k = c.id, d = matDraft(k);
  if(!c.types.includes(d.type)) d.type = c.types[0];
  const dt = d.type, dst = d.status || materialDefaultStatus(dt);
  const showNote = d.showNote || !!d.note;
  const sug = materialTitleSuggestions(dt);
  const mine = todays.filter(m=>c.types.includes(m.type));
  const date = iso8601Date(classContext.date);
  const loose = k === "sheet" ? sheetImagesFor(classContext.classId, date) : [];
  return `<section class="mat-card mat-card-${k}" data-card="${k}">
    <h4 class="mat-card-head">${c.icon} ${c.name}${mine.length ? `<span class="mat-card-n">今天 ${mine.length}</span>` : ""}</h4>
    ${c.types.length > 1 ? `<div class="mat-types" role="group" aria-label="種類">${c.types.map(t=>materialType(t)).map(t=>`<button type="button" class="mat-type ${dt===t.id ? "on" : ""}" data-type="${t.id}" onclick="setMaterialDraftType('${t.id}')">${t.icon} ${t.name}</button>`).join("")}</div>` : ""}
    <div class="mat-form ${showNote ? "has-note" : ""}">
      <input id="materialTitle_${k}" class="mat-title-in" list="materialTitleList_${k}" placeholder="${matPlaceholder(dt)}" value="${escapeHtml(d.title)}" oninput="matDraft('${k}').title=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault()}">
      <datalist id="materialTitleList_${k}">${sug.map(t=>`<option value="${escapeHtml(t)}"></option>`).join("")}</datalist>
      ${showNote ? `<input id="materialNote_${k}" class="mat-note-in" placeholder="備註（頁數、段落…）" value="${escapeHtml(d.note)}" oninput="matDraft('${k}').note=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault()}">` : ""}
    </div>
    <div class="mat-form-bottom">
      <span class="mat-form-opts">
        ${showNote ? "" : `<button type="button" class="mat-mini mat-note-btn" onclick="matToggleNote('${k}')">＋ 備註</button>`}
        <button type="button" class="mat-mini mat-draft-st mat-tag-${escapeHtml(dst)}" aria-expanded="${d.showStatus ? "true" : "false"}" onclick="matToggleStatus('${k}')">狀態：${escapeHtml(materialStatus(dst).name)} ▾</button>
        ${d.showStatus ? `<span class="mat-status" role="group" aria-label="進度">${MATERIAL_STATUS.map(x=>`<button type="button" class="mat-st ${dst===x.id ? "on" : ""}" data-st="${x.id}" onclick="matSetDraftStatus('${k}','${x.id}')">${x.name}</button>`).join("")}</span>` : ""}
      </span>
      <span class="mat-form-go">
        <label class="btn mat-add-photo ${lessonImageUploading ? "is-busy" : ""}" title="記錄這一項，並附上它的照片／PDF">📷 記錄＋照片<input type="file" accept="image/*,application/pdf,.pdf" multiple hidden onchange="addClassMaterialWithPhotos(this.files,'${k}'); this.value=''"></label>
        <button type="button" class="btn primary mat-add" onclick="addClassMaterial('${k}')">＋ 記錄</button>
      </span>
    </div>
    ${mine.length ? `<ul class="mat-list">${mine.map(m=>materialItemHtml(m)).join("")}</ul>` : `<div class="small-muted mat-card-empty">今天還沒有${c.name}。</div>`}
    ${k === "sheet" ? `<div class="lesson-images-card prog-images" id="lessonImagesCard">${lessonImagesHtml()}</div>` : ""}
  </section>`;
}
/* 2026-12-28 教學標籤統計：這班這學期（或全部）每個標籤練了幾堂、上次是哪天，沒練過的預設標籤列在下面 */
function tagStatsHtml(cid, termId){
  const LS = window.LessonSync;
  if(!LS || !LS.tagStats) return "";
  const [from, to] = termId ? attTermRange(termId) : ["", ""];
  const st = LS.tagStats(cid, from, to);
  const scope = termId ? "這學期" : "全部";
  const used = [...st.entries()].sort((a,b)=>b[1].n - a[1].n || b[1].last.localeCompare(a[1].last));
  const unused = (LS.PRESET_TAGS || []).filter(t=>!st.has(t));
  const today = iso8601Date(new Date());
  const weeks = d => Math.floor((new Date(today + "T00:00:00") - new Date(d + "T00:00:00")) / 604800000);
  const head = `<h3>🏷 ${scope}練了什麼 <small class="small-muted">（依課程紀錄的教學標籤）</small></h3>`;
  if(!used.length) return `<section class="prog-sec prog-tags">${head}<div class="small-muted">這班${scope}還沒有課加教學標籤。在「課程紀錄」→「🏷 教學標籤」點選後，這裡會統計每個標籤練了幾堂。</div></section>`;
  const max = used[0][1].n;
  return `<section class="prog-sec prog-tags">${head}
    <div class="tag-stats">${used.map(([t, x])=>{
      const w = weeks(x.last);
      return `<button type="button" class="tag-stat" data-tag="${escapeHtml(t)}" onclick="LessonSync.findTag('${escapeHtml(t)}','${escapeHtml(cid)}')" aria-label="${escapeHtml(t)} ${x.n} 堂，看是哪幾堂">
        <span class="tag-stat-name">${escapeHtml(t)}</span>
        <span class="tag-stat-bar"><i style="width:${Math.max(6, Math.round(x.n / max * 100))}%"></i></span>
        <span class="tag-stat-n">${x.n} 堂</span>
        <small class="${w >= 4 ? "is-old" : ""}">上次 ${escapeHtml(md(x.last))}${w >= 4 ? `・${w} 週前` : ""}</small>
      </button>`;
    }).join("")}</div>
    ${unused.length ? `<div class="tag-stat-zero"><span>${scope}還沒練：</span>${unused.map(t=>`<i class="lesson-tag">${escapeHtml(t)}</i>`).join("")}</div>` : ""}
    <div class="small-muted">點一列看是哪幾堂課。</div>
  </section>`;
}
function renderClassroomProgress(students){
  const container = document.getElementById("classroomBody");
  const cid = classContext.classId;
  if(!cid){ container.innerHTML = `<div class="note">請先選擇班級。</div>`; return; }
  const date = iso8601Date(classContext.date);
  const termId = materialScope === "term" ? classContext.termId : "";
  const s = classProgressSummary(cid, termId);
  const all = materialsOfClass(cid, termId);
  const todays = materialsOfClass(cid, "").filter(m=>iso8601Date(m.date)===date && m.status!=="prepared");
  const prepared = preparedMaterials(cid);
  const helpers = musicHelpers(cid);
  const others = students.filter(st=>!helpers.includes(st.id));
  const filters = MATERIAL_FILTERS.map(f=>({...f, n:all.filter(f.test).length})).filter(f=>f.id==="all" || f.n || f.id===materialFilter);
  if(!filters.some(f=>f.id===materialFilter)) materialFilter = "all";
  const filt = MATERIAL_FILTERS.find(f=>f.id===materialFilter);
  const shown = all.filter(filt.test).slice().sort((a,b)=>String(b.status==="learned" ? (b.learnedDate||b.date) : b.date).localeCompare(String(a.status==="learned" ? (a.learnedDate||a.date) : a.date)) || String(b.at).localeCompare(String(a.at)));
  const dayHtml = d=>{
    const items = s.list.filter(m=>iso8601Date(m.date)===d);
    const imgs = lessonImagesFor(cid, d);
    return `<div class="prog-day" data-date="${escapeHtml(d)}">
      <div class="prog-day-date">${escapeHtml(md(d))}</div>
      <div class="prog-day-body">
        <div class="prog-day-text">${items.map(m=>`<div>${materialType(m.type).icon} <b>${escapeHtml(materialType(m.type).name)}</b>：${escapeHtml(materialLine(m))}${(()=>{ const n = imgs.filter(x=>x.materialId===m.id).length; return n ? `<span class="prog-day-mphoto">📷 ${n} 張</span>` : ""; })()}<span class="mat-tag mat-tag-${escapeHtml(m.status)}">${escapeHtml(materialStatus(m.status).name)}</span></div>`).join("")}${(()=>{ const sh = imgs.filter(x=>!x.materialId); return sh.length ? `<div class="prog-day-imgcap">📎 <b>其他照片 ${sh.length} 張</b>${sh.some(x=>x.caption) ? `：${escapeHtml(sh.filter(x=>x.caption).map(x=>x.caption).join("、"))}` : ""}</div>` : ""; })()}</div>
        ${imgs.length ? `<div class="prog-day-imgs">${imgs.map(x=>`<button type="button" class="prog-thumb" onclick="openLessonImage('${x.id}')" aria-label="看學習單"><img ${cachedImgAttrs(x.url,{lazy:true,lessonDate:x.date||""})} alt=""></button>`).join("")}</div>` : ""}
      </div>
    </div>`;
  };
  const RECENT = 3;
  container.innerHTML = `
    <div class="progress-wrap">
      <section class="prog-sec prog-add">
        <h3>📝 今天（${escapeHtml(md(date))}）發了什麼、學了什麼</h3>
        ${prepared.length ? `<div class="mat-prepared"><b>🖨️ 印好還沒發（${prepared.length}）</b>
          <div class="mat-prep-list">${prepared.map(m=>`<span class="mat-prep" data-mid="${escapeHtml(m.id)}">${materialType(m.type).icon} ${escapeHtml(materialLine(m))}<button type="button" class="mat-give" onclick="giveMaterialToday('${escapeHtml(m.id)}')">今天發了 ✓</button><button type="button" class="mat-mini" aria-label="刪除" onclick="deleteClassMaterial('${escapeHtml(m.id)}')">刪</button></span>`).join("")}</div></div>` : ""}
        <div class="mat-cards">${MAT_CARDS.map(c=>matCardHtml(c, todays)).join("")}</div>
      </section>

      <div class="prog-cols">
      <section class="prog-sec prog-summary">
        <div class="prog-sum-head">
          <h3>📋 這班的曲目清單</h3>
          <div class="prog-sum-tools">
            <select onchange="materialScope=this.value;renderClassroomBodyKeepScroll()"><option value="term" ${materialScope==="term"?"selected":""}>${escapeHtml(termName(classContext.termId))}</option><option value="all" ${materialScope==="all"?"selected":""}>全部</option></select>
            <button type="button" class="btn" onclick="copyClassProgress()">📋 複製文字</button>
          </div>
        </div>
        ${songTallyHtml(cid, termId)}
        ${all.length ? `
        <div class="prog-filters" role="group" aria-label="篩選">${filters.map(f=>`<button type="button" class="prog-filter ${materialFilter===f.id ? "on" : ""}" data-f="${f.id}" onclick="materialFilter='${f.id}';renderClassroomBodyKeepScroll()">${f.name} <b>${f.n}</b></button>`).join("")}</div>
        <div class="small-muted">點狀態標籤換下一個；「⋯」可以改名稱、加照片、刪除。</div>
        ${shown.length ? `<ul class="mat-list prog-list">${shown.map(m=>materialItemHtml(m, {date:true, noPhotos:true})).join("")}</ul>` : `<div class="small-muted">沒有。</div>`}` : ""}
        ${all.length ? "" : `<div class="note">這個範圍還沒有曲目或譜的紀錄。從上面「今天發了什麼」開始記，這裡會自動整理。</div>`}
        ${renderProgressCompare(cid, termId)}
      </section>

      <section class="prog-sec prog-days">
        <h3>📅 每堂紀錄${MATERIAL_TYPES.filter(t=>s.photoBy[t.id]).map(t=>`<span class="prog-img-count">${t.icon} ${t.name}照片 ${s.photoBy[t.id]} 張</span>`).join("")}${s.images ? `<span class="prog-img-count">📎 其他照片 ${s.images} 張</span>` : ""}</h3>
        ${s.dates.length ? `
        <div class="prog-timeline">${s.dates.slice(0, RECENT).map(dayHtml).join("")}</div>
        ${s.dates.length > RECENT ? `<details class="prog-more"><summary>看全部（還有 ${s.dates.length - RECENT} 堂）</summary><div class="prog-timeline">${s.dates.slice(RECENT).map(dayHtml).join("")}</div></details>` : ""}` : `<div class="note">這個範圍還沒有紀錄。</div>`}
      </section>
      </div>

      ${tagStatsHtml(cid, termId)}

      <section class="prog-sec prog-helpers">
        <div class="helper-line"><b>🎵 音樂小老師</b>
          <span class="helper-chips">
            ${helpers.map(id=>{ const st = findById(state.students,id); return `<span class="helper-chip" data-sid="${escapeHtml(id)}">🎵 ${escapeHtml(st?.name || "")}<button type="button" aria-label="取消小老師" onclick="toggleMusicHelper('${escapeHtml(id)}')">✕</button></span>`; }).join("") || `<span class="small-muted">還沒有指定</span>`}
            ${others.length ? `<select class="helper-add" aria-label="指定小老師" onchange="if(this.value)toggleMusicHelper(this.value)"><option value="">＋ 指定…</option>${others.map(st=>`<option value="${escapeHtml(st.id)}">${escapeHtml(seatOf(st) ? seatOf(st) + " " : "")}${escapeHtml(st.name)}</option>`).join("")}</select>` : ""}
          </span>
        </div>
        <div class="small-muted">點名卡片、開始上課小卡上會標「🎵 小老師」，可以不只一位。</div>
      </section>
    </div>`;
}

/* =========================================================
   2026-12-04 成績解鎖兌換：作業評分、學期成績、兌換門檻、三層設定
   ---------------------------------------------------------
   - 設定 state.gradeSettings = {global:{…}, schools:{[學校id]:{…}}, classes:{[班級id]:{…}}}
     每一層只存「有改的項目」，沒存的跟著上一層（全部 → 學校 → 班級）
   - 學期成績 =（紙筆×a + 術科×b + 平時×c + 作業×d）÷（有分數項目的比例加總）
     紙筆、術科、平時：這學期每次考試的平均（缺考不算）；作業：這學期作業的平均
     比例 0 = 不用這一項；有用但還沒分數的項目先不算，比例分給其他項目
   - 考試成績的欄位：紙筆 written；「第二項」practical 照班級設定是術科或平時；
     兩種都要用時，另一種放在 extra（考試頁多一欄）
     第二項設成平時、而且比例是跟著上一層的班：術科比例自動算給平時（沒有術科考試的學校）
   - 作業 state.assignments = [{id, classId, schoolId, termId, date, title, mode, source:{kind,id}, scores:{[學生id]:{g, s, late}}, at}]
     g：excellent 優／good 好／ok 普通／weak 待加強／missing 沒交／exempt 免交；s：自訂分數（有就以分數為準）；late：補交（最高 lateMax）
   - 兌換：學期成績四捨五入成整數查門檻表；這學期沒有成績 → 上學期；都沒有 → noScoreMax 點以下
     獎品用實際要付的點數比（有折扣就用折扣後的價格）；老師可以按「特別開放」，兌換紀錄標 specialUnlock
   ========================================================= */
const GRADE_ITEMS = [
  {id:"written", name:"紙筆"},
  {id:"practical", name:"術科"},
  {id:"regular", name:"平時"},
  {id:"homework", name:"作業"}
];
const GRADE_LEVELS = [
  {id:"excellent", name:"優", icon:"🌟"},
  {id:"good", name:"好", icon:"👍"},
  {id:"ok", name:"普通", icon:"🙂"},
  {id:"weak", name:"待加強", icon:"💪"},
  {id:"missing", name:"沒交", icon:"❌"}
];
const GRADE_DEFAULTS = {
  weights:{written:30, practical:40, regular:0, homework:30},
  mode:"grade",
  gradeMap:{excellent:100, good:85, ok:70, weak:55, missing:0},
  lateMax:85,
  dropLowest:false,
  unlockOn:true,
  tiers:[{min:60,max:10},{min:71,max:30},{min:81,max:40},{min:91,max:50},{min:95,max:null}],
  noScoreMax:10
};
const GRADE_KEYS = Object.keys(GRADE_DEFAULTS);
function gradeClone(v){ return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
function gradeSettingsStore(){
  if(!state.gradeSettings || typeof state.gradeSettings !== "object") state.gradeSettings = {};
  const g = state.gradeSettings;
  ["global","schools","classes"].forEach(k=>{ if(!g[k] || typeof g[k] !== "object") g[k] = {}; });
  return g;
}
function gradeLayerRead(level, id){
  const g = state.gradeSettings || {};
  if(level === "global") return g.global || {};
  return (level === "school" ? g.schools : g.classes)?.[id] || {};
}
/* 某一層的設定（加上面幾層），from 記每一項來自哪一層：0 預設、1 全部、2 學校、3 班級 */
function gradeConfigAt(level, schoolId, classId){
  const layers = [GRADE_DEFAULTS, gradeLayerRead("global")];
  if(level !== "global") layers.push(gradeLayerRead("school", schoolId));
  if(level === "class") layers.push(gradeLayerRead("class", classId));
  const out = {}, from = {};
  GRADE_KEYS.forEach(k=>layers.forEach((L,i)=>{ if(L && L[k] !== undefined){ out[k] = gradeClone(L[k]); from[k] = i; } }));
  out.weights = {...GRADE_DEFAULTS.weights, ...out.weights};
  out.gradeMap = {...GRADE_DEFAULTS.gradeMap, ...out.gradeMap};
  out.from = from;
  return out;
}
function gradeConfig(classId){
  const cls = findById(state.classes, classId);
  const out = gradeConfigAt("class", cls?.schoolId, classId);
  /* 第二項設成平時、比例沒在班級自訂、平時又是 0 → 術科的比例算給平時（沒有術科考試的學校） */
  if(cls?.scoreSecondKind === "regular" && out.from.weights < 3 && !Number(out.weights.regular)){
    out.weights = {...out.weights, regular:out.weights.practical, practical:0};
    out.autoRegular = true;
  }
  return out;
}
function gradeWeightPct(weights){
  const sum = GRADE_ITEMS.reduce((a,i)=>a + (Number(weights[i.id]) || 0), 0);
  const out = {};
  GRADE_ITEMS.forEach(i=>out[i.id] = sum ? scoreRound((Number(weights[i.id]) || 0) * 100 / sum) : 0);
  return out;
}
function gradeFormulaText(cfg){
  const pct = gradeWeightPct(cfg.weights);
  return GRADE_ITEMS.filter(i=>pct[i.id] > 0).map(i=>`${i.name} ${pct[i.id]}%`).join("＋") || "還沒設定比例";
}

/* ---------- 考試成績欄位 ---------- */
function gradeSecondItem(cls){ return cls?.scoreSecondKind === "regular" ? "regular" : "practical"; }
function gradeExamField(cls, item){
  if(item === "written") return "written";
  return item === gradeSecondItem(cls) ? "practical" : "extra";
}
/* 考試頁要不要多一欄（第二項以外的那一種有比例才顯示）：回傳 "practical" | "regular" | null */
function gradeExtraItem(classId){
  const cls = findById(state.classes, classId);
  if(!cls) return null;
  const other = gradeSecondItem(cls) === "regular" ? "practical" : "regular";
  return Number(gradeConfig(classId).weights[other]) > 0 ? other : null;
}
function gradeItemName(id){ return GRADE_ITEMS.find(i=>i.id===id)?.name || ""; }
function gradeExamAvg(classId, studentId, termId, item){
  const cls = findById(state.classes, classId);
  if(!cls) return null;
  const field = gradeExamField(cls, item);
  const exams = new Set(ensureArray(state.scoreExams).filter(e=>e.termId===termId && e.schoolId===cls.schoolId).map(e=>e.id));
  const vals = ensureArray(state.scoreRecords).filter(r=>r && r.classId===classId && r.studentId===studentId && exams.has(r.examId) && r.mark !== "absent" && typeof r[field] === "number").map(r=>r[field]);
  return vals.length ? scoreRound(vals.reduce((a,b)=>a+b,0) / vals.length) : null;
}

/* ---------- 作業 ---------- */
function assignmentsList(){ return ensureArray(state.assignments); }
function assignmentsOf(classId, termId){
  return assignmentsList().filter(a=>a && a.classId===classId && (!termId || a.termId===termId))
    .sort((a,b)=>String(a.date).localeCompare(String(b.date)) || String(a.at).localeCompare(String(b.at)));
}
function assignmentEntryValue(a, sid, cfg){
  const e = a?.scores?.[sid];
  if(!e || e.g === "exempt") return null;
  let v = typeof e.s === "number" ? e.s : (e.g && cfg.gradeMap[e.g] !== undefined ? Number(cfg.gradeMap[e.g]) : null);
  if(v === null || !Number.isFinite(v)) return null;
  if(e.late) v = Math.min(v, Number(cfg.lateMax));
  return v;
}
function assignmentEntryText(a, sid, cfg){
  const e = a?.scores?.[sid];
  if(!e) return "";
  if(e.g === "exempt") return "免交";
  const v = assignmentEntryValue(a, sid, cfg);
  return v === null ? "" : `${v}${typeof e.s === "number" ? "（自訂）" : ""}${e.late ? "（補交）" : ""}`;
}
function homeworkGradeAvg(classId, sid, termId, cfg=gradeConfig(classId)){
  const vals = assignmentsOf(classId, termId).map(a=>assignmentEntryValue(a, sid, cfg)).filter(v=>v !== null);
  if(!vals.length) return null;
  if(cfg.dropLowest && vals.length >= 3){ vals.sort((a,b)=>a-b); vals.shift(); }
  return scoreRound(vals.reduce((a,b)=>a+b,0) / vals.length);
}
function assignmentStats(a){
  const cfg = gradeConfig(a.classId);
  const list = studentsByClass(a.classId);
  const vals = list.map(st=>assignmentEntryValue(a, st.id, cfg)).filter(v=>v !== null);
  const done = list.filter(st=>a.scores?.[st.id]).length;
  const missing = list.filter(st=>a.scores?.[st.id]?.g === "missing" && typeof a.scores[st.id].s !== "number").length;
  return {total:list.length, done, missing, avg: vals.length ? scoreRound(vals.reduce((x,y)=>x+y,0)/vals.length) : null};
}

/* ---------- 學期成績 ---------- */
function semesterGrade(classId, sid, termId){
  const cfg = gradeConfig(classId);
  const items = {
    written:gradeExamAvg(classId, sid, termId, "written"),
    practical:gradeExamAvg(classId, sid, termId, "practical"),
    regular:gradeExamAvg(classId, sid, termId, "regular"),
    homework:homeworkGradeAvg(classId, sid, termId, cfg)
  };
  let sw = 0, sum = 0;
  GRADE_ITEMS.forEach(({id})=>{ const w = Number(cfg.weights[id]) || 0; if(w > 0 && items[id] !== null){ sw += w; sum += items[id] * w; } });
  const total = sw ? scoreRound(sum / sw) : null;
  return {items, total, rounded: total === null ? null : Math.round(total), cfg,
    partial: GRADE_ITEMS.some(i=>(Number(cfg.weights[i.id]) || 0) > 0 && items[i.id] === null)};
}
function previousTermId(termId){
  const m = String(termId || "").match(/^(\d+)-(1|2)$/);
  if(!m) return null;
  return m[2] === "2" ? `${m[1]}-1` : `${Number(m[1]) - 1}-2`;
}
function studentUnlockGrade(sid, classId){
  const term = currentAcademicTermId();
  const g = semesterGrade(classId, sid, term);
  if(g.total !== null) return {...g, source:"term", termId:term};
  const prev = previousTermId(term);
  if(prev){
    /* 上學期可能在別的班（新學年升級成新班級） */
    const cids = [classId, ...ensureArray(state.enrollments).filter(e=>e && e.studentId===sid).map(e=>e.classId)];
    for(const cid of [...new Set(cids)]){
      const p = semesterGrade(cid, sid, prev);
      if(p.total !== null) return {...p, source:"prev", termId:prev};
    }
  }
  return {total:null, rounded:null, source:"none", termId:term, cfg:gradeConfig(classId)};
}
function gradeTiers(cfg){
  return ensureArray(cfg.tiers).filter(t=>t && Number.isFinite(Number(t.min))).map(t=>({min:Number(t.min), max: t.max === null || t.max === "" || t.max === undefined ? null : Number(t.max)})).sort((a,b)=>a.min-b.min);
}
function unlockCap(sid, classId){
  const cfg = gradeConfig(classId);
  if(!cfg.unlockOn || !sid) return {on:false};
  const g = studentUnlockGrade(sid, classId);
  const tiers = gradeTiers(cfg);
  if(g.rounded === null) return {on:true, g, tiers, blocked:false, max:Number(cfg.noScoreMax)};
  const hit = tiers.filter(t=>g.rounded >= t.min).pop();
  return {on:true, g, tiers, blocked:!hit, max: hit ? hit.max : 0};
}
/* 用實際要付的點數（有到期折扣就用折扣後的價格） */
function prizeLevelCost(reward){
  try{ const p = RewardCore.discountInfo(reward)?.price; if(Number.isFinite(Number(p))) return Number(p); }catch(e){}
  return Number(reward?.cost ?? reward?.price ?? 0) || 0;
}
function prizeUnlocked(cap, reward){
  if(!cap?.on) return true;
  if(cap.blocked) return false;
  return cap.max === null || prizeLevelCost(reward) <= cap.max;
}
/* 這個獎品要幾分才能換 */
function prizeNeedScore(cap, reward){
  const cost = prizeLevelCost(reward);
  return (cap?.tiers || []).find(t=>t.max === null || cost <= t.max)?.min ?? null;
}
function unlockCapText(cap){
  if(!cap?.on) return "";
  const g = cap.g;
  const lim = cap.blocked ? "還不能兌換" : cap.max === null ? "獎品不限" : `可換 ${cap.max} 點以下`;
  if(g.source === "none") return `還沒有成績｜先開放 ${cap.max} 點以下`;
  return `${g.source === "prev" ? "上學期成績" : "學期成績"} ${g.rounded} 分${g.source === "term" && g.partial ? "（目前）" : ""}｜${lim}`;
}
/* 兌換按鈕：沒解鎖時擋下；special=true 是老師特別開放 */
function gradeRedeem(rewardId, special){
  const reward = findById(state.rewards, rewardId);
  const sid = RewardCore.selectedStudentId();
  const cap = unlockCap(sid, RewardCore.selectedClassId());
  if(reward && !special && !prizeUnlocked(cap, reward)){
    const need = prizeNeedScore(cap, reward);
    return alert(`還沒解鎖：${unlockCapText(cap)}。${need !== null ? `\n成績到 ${need} 分就能換「${reward.name}」。` : ""}\n需要的話可以按「特別開放」。`);
  }
  if(special && !confirm(`特別開放：讓這位學生這次兌換「${reward?.name || "獎品"}」？\n（${unlockCapText(cap)}）`)) return;
  const before = ensureArray(state.redeemLogs).length;
  RewardCore.redeem(rewardId);
  if(special && ensureArray(state.redeemLogs).length > before){
    const log = state.redeemLogs[state.redeemLogs.length - 1];
    if(log){ log.specialUnlock = true; saveState(); try{ markDirty("特別開放兌換"); }catch(e){} }
  }
}

/* ---------- 作業評分視窗 ---------- */
let gaCurrentId = null;
function ensureAssignment({classId=classContext.classId, title, date=iso8601Date(classContext.date), source={kind:"manual", id:""}}){
  const found = source.kind !== "manual" ? assignmentsList().find(a=>a.classId===classId && a.source?.kind===source.kind && a.source?.id===source.id) : null;
  if(found) return found;
  const cls = findById(state.classes, classId);
  state.assignments = assignmentsList();
  const a = {id:makeId(), classId, schoolId:cls?.schoolId || "", termId:currentAcademicTermId(date), date, title:String(title || "作業").trim() || "作業",
    mode:gradeConfig(classId).mode === "score" ? "score" : "grade", source, scores:{}, at:new Date().toISOString()};
  state.assignments.push(a);
  saveState();
  try{ markDirty("作業評分"); }catch(e){}
  return a;
}
function addManualAssignment(){
  if(!classContext.classId) return alert("請先選擇班級。");
  const title = prompt("作業名稱（例如：學習單：認識排笛）", "");
  if(title === null || !title.trim()) return;
  openAssignment(ensureAssignment({title:title.trim()}).id);
}
function gradeMaterial(mid){
  const m = classMaterials().find(x=>x.id===mid);
  if(!m) return;
  openAssignment(ensureAssignment({classId:m.classId, title:m.title + (m.note ? `（${m.note}）` : ""), date:iso8601Date(m.date), source:{kind:"material", id:m.id}}).id);
}
function gradeHomework(){
  const cid = classContext.classId;
  const info = lastLessonInfo(cid, classContext.date);
  if(!info?.homework) return;
  const t = info.homework.length > 24 ? info.homework.slice(0,24) + "…" : info.homework;
  openAssignment(ensureAssignment({classId:cid, title:`回家功課：${t}`, date:info.date, source:{kind:"homework", id:`${cid}|${info.date}`}}).id);
}
function openAssignment(id){
  closeAssignment(true);
  gaCurrentId = id;
  const v = document.createElement("div");
  v.id = "gradeAssign"; v.className = "bt-modal-wrap";
  v.addEventListener("click", e=>{ if(e.target===v) closeAssignment(); });
  document.body.appendChild(v);
  renderAssignment();
}
function closeAssignment(silent){
  const had = !!document.getElementById("gradeAssign");
  document.getElementById("gradeAssign")?.remove();
  if(had && !silent){
    const y = window.scrollY;
    try{ if(typeof startClassMode !== "undefined" && startClassMode && typeof renderStartClassMode === "function") renderStartClassMode(); else render(); }catch(e){}
    requestAnimationFrame(()=>window.scrollTo(0, y));
  }
}
function gaAssignment(){ return assignmentsList().find(a=>a.id===gaCurrentId) || null; }
function gaSave(){ saveState(); try{ markDirty("作業評分"); }catch(e){} }
function gaSetGrade(sid, g){
  const a = gaAssignment(); if(!a) return;
  a.scores = a.scores || {};
  const prev = a.scores[sid];
  if(prev && prev.g === g && typeof prev.s !== "number"){ delete a.scores[sid]; }
  else{
    const late = !!(prev && (prev.late || (prev.g === "missing" && g !== "missing" && g !== "exempt")));
    a.scores[sid] = {g, ...(late && g !== "missing" && g !== "exempt" ? {late:true} : {})};
  }
  gaSave(); renderAssignment();
}
function gaSetScore(sid, text){
  const a = gaAssignment(); if(!a) return;
  const v = scoreParse(text);
  if(v === undefined){ alert(`「${text}」不是 0～100 的分數。`); return renderAssignment(); }
  a.scores = a.scores || {};
  const prev = a.scores[sid] || null;
  if(v === null){
    if(prev){ delete prev.s; if(!prev.g) delete a.scores[sid]; }
  }else{
    const late = !!(prev && (prev.late || prev.g === "missing"));
    a.scores[sid] = {...(prev || {}), s:v, ...(late ? {late:true} : {})};
    if(a.scores[sid].g === "missing" || a.scores[sid].g === "exempt") delete a.scores[sid].g;
  }
  gaSave(); renderAssignment();
}
function gaSetLate(sid, on){
  const a = gaAssignment(); const e = a?.scores?.[sid]; if(!e) return;
  if(on) e.late = true; else delete e.late;
  gaSave(); renderAssignment();
}
function gaFillAll(g){
  const a = gaAssignment(); if(!a) return;
  a.scores = a.scores || {};
  let n = 0;
  studentsByClass(a.classId).forEach(st=>{ if(!a.scores[st.id]){ a.scores[st.id] = {g}; n++; } });
  gaSave(); renderAssignment();
  showToast(n ? `${n} 位設成「${GRADE_LEVELS.find(x=>x.id===g)?.name}」` : "每一位都評過了");
}
function gaSetMode(m){ const a = gaAssignment(); if(!a) return; a.mode = m === "score" ? "score" : "grade"; gaSave(); renderAssignment(); }
function gaRename(text){ const a = gaAssignment(); if(!a || !String(text).trim()) return renderAssignment(); a.title = String(text).trim(); gaSave(); }
function deleteAssignment(id){
  const a = assignmentsList().find(x=>x.id===id);
  if(!a || !confirm(`刪除作業「${a.title}」和它的分數？`)) return;
  state.assignments = assignmentsList().filter(x=>x.id!==id);
  saveState(); try{ markDirty("刪除作業"); }catch(e){}
  if(gaCurrentId === id) closeAssignment(true);
  const y = window.scrollY; render(); requestAnimationFrame(()=>window.scrollTo(0, y));
}
function renderAssignment(){
  const v = document.getElementById("gradeAssign");
  const a = gaAssignment();
  if(!v) return;
  if(!a){ v.remove(); return; }
  const cfg = gradeConfig(a.classId);
  const list = studentsByClass(a.classId);
  const s = assignmentStats(a);
  const keep = v.querySelector(".ga-list")?.scrollTop || 0;
  const score = a.mode === "score";
  v.innerHTML = `<div class="bt-modal ga-modal" role="dialog" aria-label="作業評分">
    <div class="hw-head"><b>📝 作業評分</b><button type="button" class="btn hw-close ga-close" onclick="closeAssignment()">完成</button></div>
    <div class="ga-top">
      <input class="ga-title" value="${escapeHtml(a.title)}" aria-label="作業名稱" onchange="gaRename(this.value)">
      <span class="small-muted">${escapeHtml(md(a.date))}｜${escapeHtml(className(a.classId))}</span>
    </div>
    <div class="ga-tools">
      <span class="ga-mode" role="group" aria-label="打法">
        <button type="button" class="mat-st ${score ? "" : "on"}" data-mode="grade" onclick="gaSetMode('grade')">等第</button>
        <button type="button" class="mat-st ${score ? "on" : ""}" data-mode="score" onclick="gaSetMode('score')">分數</button>
      </span>
      <span class="ga-fill">還沒評的全部設成：${GRADE_LEVELS.slice(0,4).map(l=>`<button type="button" class="mat-mini ga-fill-btn" data-g="${l.id}" onclick="gaFillAll('${l.id}')">${l.name}</button>`).join("")}</span>
    </div>
    <div class="hw-sum ga-sum">已評 ${s.done}／${s.total} 位${s.missing ? `，${s.missing} 位沒交` : ""}${s.avg !== null ? `｜平均 ${s.avg} 分` : ""}。等第換算：${GRADE_LEVELS.map(l=>`${l.name} ${cfg.gradeMap[l.id]}`).join("、")}；補交最高 ${cfg.lateMax}。再按一次同一個等第可以取消。</div>
    <div class="ga-list ${score ? "is-score" : ""}">${list.map(st=>{
      const e = a.scores?.[st.id] || null;
      const custom = typeof e?.s === "number";
      const input = `<input class="ga-score" type="text" inputmode="decimal" autocomplete="off" aria-label="${escapeHtml(st.name)} 分數" placeholder="${score ? "分數" : "自訂"}" value="${custom ? e.s : ""}" onchange="gaSetScore('${escapeHtml(st.id)}',this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur()}">`;
      return `<div class="ga-row" data-sid="${escapeHtml(st.id)}">
        <span class="ga-name">${escapeHtml(seatOf(st) ? seatOf(st) + " " : "")}${escapeHtml(st.name)}</span>
        ${score ? input : ""}
        <span class="ga-grades">${GRADE_LEVELS.map(l=>`<button type="button" class="ga-g ga-${l.id} ${e?.g===l.id && !custom ? "on" : ""}" data-g="${l.id}" onclick="gaSetGrade('${escapeHtml(st.id)}','${l.id}')">${l.name}</button>`).join("")}<button type="button" class="ga-g ga-exempt ${e?.g==="exempt" ? "on" : ""}" data-g="exempt" onclick="gaSetGrade('${escapeHtml(st.id)}','exempt')" title="請假、病假、轉入，不列入平均">免交</button></span>
        ${score ? "" : input}
        ${e && e.g !== "exempt" && e.g !== "missing" ? `<label class="ga-late"><input type="checkbox" ${e.late ? "checked" : ""} onchange="gaSetLate('${escapeHtml(st.id)}',this.checked)"> 補交</label>` : `<span class="ga-late"></span>`}
        <span class="ga-val">${escapeHtml(assignmentEntryText(a, st.id, cfg))}</span>
      </div>`;
    }).join("")}</div>
    <div class="ga-foot"><button type="button" class="btn red ga-del" onclick="deleteAssignment('${escapeHtml(a.id)}')">刪除這份作業</button></div>
  </div>`;
  const l = v.querySelector(".ga-list"); if(l) l.scrollTop = keep;
}
/* 班級進度頁：這學期的作業成績 */
function renderAssignmentsSection(cid){
  const termId = currentAcademicTermId(iso8601Date(classContext.date));
  const list = assignmentsOf(cid, termId);
  const cfg = gradeConfig(cid);
  return `<section class="prog-sec prog-assign">
    <div class="prog-sum-head"><h3>📝 作業成績（${escapeHtml(termName(termId))}）</h3>
      <button type="button" class="btn primary ga-new" onclick="addManualAssignment()">＋ 新增作業</button></div>
    <div class="small-muted">習作旁邊按「📝 評分」，或上次上課提醒的回家功課按「📝 評分」，也可以直接新增。作業平均就是學期成績裡的「作業」（${escapeHtml(gradeFormulaText(cfg))}）。</div>
    ${(()=>{ const mc = assignmentMissingCounts(cid, termId); const often = studentsByClass(cid).map(st=>({st, n:mc.get(st.id) || 0})).filter(x=>x.n >= CARE_HOMEWORK).sort((a,b)=>b.n-a.n); return often.length ? `<div class="ga-often">⚠️ 這學期沒交 ${CARE_HOMEWORK} 份以上：${often.map(x=>`<b>${escapeHtml(x.st.name)}</b>（${x.n} 份）`).join("、")}</div>` : ""; })()}
    ${list.length ? `<ul class="mat-list ga-assign-list">${list.map(a=>{ const s = assignmentStats(a); const miss = assignmentMissingNames(a); return `<li class="mat-item ga-assign" data-aid="${escapeHtml(a.id)}">
      <span class="mat-title">${escapeHtml(a.title)}${miss.length ? `<span class="ga-miss-names">沒交：${escapeHtml(miss.map(st=>st.name).join("、"))}</span>` : ""}</span>
      <span class="mat-date">${escapeHtml(md(a.date))}</span>
      <span class="ga-assign-stat">已評 ${s.done}/${s.total}${s.missing ? `｜沒交 ${s.missing}` : ""}${s.avg !== null ? `｜平均 ${s.avg}` : ""}</span>
      <button type="button" class="btn ga-open" onclick="openAssignment('${escapeHtml(a.id)}')">評分</button>
    </li>`; }).join("")}</ul>` : `<div class="note">這學期還沒有作業。</div>`}
  </section>`;
}
/* 考試成績頁學期總表下面：學期成績（兌換用） */
function renderSemesterGradeCard(){
  const cid = scoreContext.classId, termId = scoreContext.termId;
  const students = studentsByClass(cid);
  if(!cid || !students.length) return "";
  const cfg = gradeConfig(cid);
  const pct = gradeWeightPct(cfg.weights);
  const used = GRADE_ITEMS.filter(i=>pct[i.id] > 0);
  const tiers = gradeTiers(cfg);
  const rows = students.map(st=>{
    const g = semesterGrade(cid, st.id, termId);
    let cap = null;
    if(cfg.unlockOn && g.rounded !== null){ const hit = tiers.filter(t=>g.rounded >= t.min).pop(); cap = hit ? (hit.max === null ? "不限" : `${hit.max} 點以下`) : "不能兌換"; }
    return {st, g, cap};
  });
  return `<section class="card score-print-area semester-grade-card">
    <div class="score-exam-head"><h3>🎯 學期成績（兌換用）</h3><button type="button" class="btn sg-settings" onclick="settingsTab='grading';document.querySelector('.nav button[data-page=&quot;settings&quot;]').click()">⚙️ 調整比例／門檻</button></div>
    <div class="small-muted" style="margin:6px 0 10px">學期成績＝${escapeHtml(gradeFormulaText(cfg))}。紙筆、${escapeHtml(used.filter(i=>i.id==="practical"||i.id==="regular").map(i=>i.name).join("、") || "第二項")}取這學期每次考試的平均，作業取作業平均；還沒有分數的項目先不算。${cfg.unlockOn ? "最後一欄是四捨五入後可以換的獎品。" : ""}</div>
    <div class="score-scroll"><table class="score-table semester-table">
      <thead><tr><th>座號</th><th>姓名</th>${used.map(i=>`<th>${i.name}<small> ${pct[i.id]}%</small></th>`).join("")}<th>學期成績</th>${cfg.unlockOn ? "<th>可以換</th>" : ""}</tr></thead>
      <tbody>${rows.map(({st,g,cap})=>`<tr data-sid="${escapeHtml(st.id)}">
        <td>${escapeHtml(seatOf(st, scoreContext.classId) || "")}</td><td class="score-name">${escapeHtml(st.name)}</td>
        ${used.map(i=>`<td>${g.items[i.id] ?? "—"}</td>`).join("")}
        <td class="sg-total"><b>${g.total ?? "—"}</b>${g.total !== null && g.partial ? `<small>（目前）</small>` : ""}</td>
        ${cfg.unlockOn ? `<td class="sg-cap">${cap ?? "—"}</td>` : ""}
      </tr>`).join("")}</tbody>
    </table></div>
  </section>`;
}

/* ---------- 設定中心：成績與兌換 ---------- */
let gradeSetLevel = "global", gradeSetSchool = null, gradeSetClass = null;
function gradeSetTarget(){
  if(gradeSetLevel !== "global"){
    const schools = activeSchools();
    if(!schools.some(s=>s.id===gradeSetSchool)) gradeSetSchool = schools[0]?.id || null;
    if(gradeSetLevel === "class"){
      const classes = classesBySchool(gradeSetSchool);
      if(!classes.some(c=>c.id===gradeSetClass)) gradeSetClass = classes[0]?.id || null;
    }
  }
  return {level:gradeSetLevel, schoolId:gradeSetSchool, classId:gradeSetClass};
}
function gradeSetWrite(key, value){
  const t = gradeSetTarget();
  const g = gradeSettingsStore();
  const layer = t.level === "global" ? g.global : t.level === "school" ? (t.schoolId ? (g.schools[t.schoolId] = g.schools[t.schoolId] || {}) : null) : (t.classId ? (g.classes[t.classId] = g.classes[t.classId] || {}) : null);
  if(!layer) return;
  if(value === undefined) delete layer[key]; else layer[key] = value;
  saveState();
  try{ markDirty("成績與兌換設定"); }catch(e){}
  const y = window.scrollY; render(); requestAnimationFrame(()=>window.scrollTo(0, y));
}
function gradeSetCurrent(){ const t = gradeSetTarget(); return t.level === "class" ? gradeConfig(t.classId) : gradeConfigAt(t.level, t.schoolId, t.classId); }
function gradeSetFollow(key, follow){
  if(follow) return gradeSetWrite(key, undefined);
  gradeSetWrite(key, gradeClone(gradeSetCurrent()[key]));
}
function gradeSetWeight(item, text){
  const n = Number(String(text).normalize("NFKC").trim() || 0);
  if(!Number.isFinite(n) || n < 0 || n > 100){ alert("比例請填 0～100。"); return render(); }
  const w = {...gradeSetCurrent().weights, [item]:n};
  if(!GRADE_ITEMS.some(i=>Number(w[i.id]) > 0)){ alert("至少要有一項比例大於 0。"); return render(); }
  gradeSetWrite("weights", w);
}
function gradeSetMap(id, text){
  const v = scoreParse(text);
  if(typeof v !== "number"){ alert("請填 0～100。"); return render(); }
  gradeSetWrite("gradeMap", {...gradeSetCurrent().gradeMap, [id]:v});
}
function gradeSetNumber(key, text){
  const v = key === "noScoreMax" ? Number(String(text).normalize("NFKC").trim()) : scoreParse(text);
  if(typeof v !== "number" || !Number.isFinite(v) || v < 0 || String(text).trim() === ""){ alert(key === "noScoreMax" ? "請填 0 以上的點數。" : "請填 0～100。"); return render(); }
  gradeSetWrite(key, v);
}
function gradeSetTier(i, field, text){
  const tiers = gradeTiers(gradeSetCurrent());
  if(!tiers[i]) return;
  const s = String(text).normalize("NFKC").trim();
  if(field === "max" && (s === "" || s === "不限")) tiers[i].max = null;
  else{
    const n = Number(s);
    if(!Number.isFinite(n) || n < 0 || (field === "min" && n > 100)){ alert(field === "min" ? "分數請填 0～100。" : "點數請填 0 以上的數字；空白代表不限。"); return render(); }
    tiers[i][field] = n;
  }
  gradeSetWrite("tiers", tiers);
}
function gradeAddTier(){
  const tiers = gradeTiers(gradeSetCurrent());
  const last = tiers[tiers.length-1];
  tiers.push({min: last ? Math.min(100, last.min + 5) : 60, max:null});
  gradeSetWrite("tiers", tiers);
}
function gradeDelTier(i){
  const tiers = gradeTiers(gradeSetCurrent());
  if(tiers.length <= 1) return alert("至少要留一段。");
  tiers.splice(i,1);
  gradeSetWrite("tiers", tiers);
}
function gradeCopyToSchoolClasses(){
  const t = gradeSetTarget();
  if(t.level !== "class" || !t.classId) return;
  const g = gradeSettingsStore();
  const mine = g.classes[t.classId] || {};
  const others = classesBySchool(t.schoolId).filter(c=>c.id!==t.classId);
  if(!others.length) return alert("這所學校沒有其他班級。");
  if(!confirm(`把「${className(t.classId)}」自訂的設定套用到同校其他 ${others.length} 個班（${others.map(c=>c.name).join("、")}）？`)) return;
  others.forEach(c=>{ g.classes[c.id] = gradeClone(mine); });
  saveState(); try{ markDirty("成績與兌換設定"); }catch(e){}
  showToast(`已套用到 ${others.length} 個班`);
}
function renderGradingSettings(){
  const t = gradeSetTarget();
  const cfg = gradeSetCurrent();
  const lv = {global:0, school:2, class:3}[t.level];
  const LV = ["預設","全部","學校","班級"];
  const own = key => t.level === "global" ? true : cfg.from[key] === lv;
  const follow = key => t.level === "global" ? "" : `<label class="gs-follow"><input type="checkbox" ${own(key) ? "" : "checked"} onchange="gradeSetFollow('${key}',this.checked)"> 跟著上一層${own(key) ? "" : `（目前來自「${LV[cfg.from[key] ?? 0]}」）`}</label>`;
  const dis = key => t.level !== "global" && !own(key) ? "disabled" : "";
  const pct = gradeWeightPct(cfg.weights);
  const tiers = gradeTiers(cfg);
  document.getElementById("settingsBody").innerHTML = `
    <section class="card grading-settings">
      <h3>🎯 成績與兌換</h3>
      <div class="note">設定學期成績怎麼算、成績多少可以換多貴的獎品。分三層：全部 → 學校 → 班級；下面一層沒改的項目就跟著上一層。</div>
      <div class="gs-target">
        <span class="mat-status" role="group" aria-label="設定哪一層">${[["global","全部"],["school","學校"],["class","班級"]].map(([id,n])=>`<button type="button" class="mat-st ${t.level===id ? "on" : ""}" data-level="${id}" onclick="gradeSetLevel='${id}';render()">${n}</button>`).join("")}</span>
        ${t.level !== "global" ? `<select class="gs-school" onchange="gradeSetSchool=this.value;gradeSetClass=null;render()">${optionList(activeSchools(), t.schoolId)}</select>` : ""}
        ${t.level === "class" ? `<select class="gs-class" onchange="gradeSetClass=this.value;render()">${optionList(classesBySchool(t.schoolId), t.classId)}</select>` : ""}
        ${t.level === "class" ? `<button type="button" class="btn gs-copy" onclick="gradeCopyToSchoolClasses()">套用到同校其他班</button>` : ""}
      </div>
      ${cfg.autoRegular ? `<div class="note gs-auto">這個班的考試「第二項」是平時成績，所以術科的比例自動算給平時。要改的話，在比例取消「跟著上一層」再自己填。</div>` : ""}
    </section>
    <section class="card gs-block" data-key="weights">
      <h3>📊 學期成績比例</h3>${follow("weights")}
      <div class="gs-weights">${GRADE_ITEMS.map(i=>`<label class="gs-w"><span>${i.name}</span><input inputmode="decimal" data-item="${i.id}" value="${Number(cfg.weights[i.id]) || 0}" ${dis("weights")} onchange="gradeSetWeight('${i.id}',this.value)"><small>${pct[i.id]}%</small></label>`).join("")}</div>
      <div class="small-muted">填 0 代表不用這一項（考試頁也不會出現）。比例不用剛好加到 100，右邊是換算後的百分比。目前：${escapeHtml(gradeFormulaText(cfg))}</div>
    </section>
    <section class="card gs-block" data-key="homework">
      <h3>📝 作業評分</h3>
      <div class="gs-row">${follow("mode")}<label>預設打法 <select ${dis("mode")} onchange="gradeSetWrite('mode',this.value)"><option value="grade" ${cfg.mode!=="score"?"selected":""}>等第</option><option value="score" ${cfg.mode==="score"?"selected":""}>分數</option></select></label></div>
      <div class="gs-row">${follow("gradeMap")}<div class="gs-map">${GRADE_LEVELS.map(l=>`<label class="gs-w"><span>${l.name}</span><input inputmode="decimal" data-g="${l.id}" value="${cfg.gradeMap[l.id]}" ${dis("gradeMap")} onchange="gradeSetMap('${l.id}',this.value)"></label>`).join("")}</div></div>
      <div class="gs-row">${follow("lateMax")}<label>補交最高 <input class="gs-num" inputmode="decimal" data-key="lateMax" value="${cfg.lateMax}" ${dis("lateMax")} onchange="gradeSetNumber('lateMax',this.value)"> 分</label></div>
      <div class="gs-row">${follow("dropLowest")}<label><input type="checkbox" data-key="dropLowest" ${cfg.dropLowest ? "checked" : ""} ${dis("dropLowest")} onchange="gradeSetWrite('dropLowest',this.checked)"> 去掉最低的 1 份（有 3 份以上作業時）</label></div>
    </section>
    <section class="card gs-block" data-key="unlock">
      <h3>🔒 兌換門檻</h3>
      <div class="gs-row">${follow("unlockOn")}<label><input type="checkbox" data-key="unlockOn" ${cfg.unlockOn ? "checked" : ""} ${dis("unlockOn")} onchange="gradeSetWrite('unlockOn',this.checked)"> 依學期成績限制可以換的獎品</label></div>
      <div class="gs-row">${follow("tiers")}</div>
      <table class="gs-tiers"><thead><tr><th>學期成績（四捨五入）</th><th>可以換的獎品</th><th></th></tr></thead><tbody>
        <tr class="gs-tier-none"><td>${tiers[0] ? `${tiers[0].min - 1} 分以下` : ""}</td><td>不能兌換</td><td></td></tr>
        ${tiers.map((x,i)=>`<tr class="gs-tier" data-i="${i}"><td><input inputmode="decimal" data-f="min" value="${x.min}" ${dis("tiers")} onchange="gradeSetTier(${i},'min',this.value)"> ${tiers[i+1] ? `～ ${tiers[i+1].min - 1} 分` : "分以上"}</td>
          <td><input inputmode="decimal" data-f="max" value="${x.max === null ? "" : x.max}" placeholder="不限" ${dis("tiers")} onchange="gradeSetTier(${i},'max',this.value)"> ${x.max === null ? "（不限）" : "點以下"}</td>
          <td>${dis("tiers") ? "" : `<button type="button" class="mat-mini" onclick="gradeDelTier(${i})">刪</button>`}</td></tr>`).join("")}
      </tbody></table>
      ${dis("tiers") ? "" : `<button type="button" class="btn gs-add-tier" onclick="gradeAddTier()">＋ 加一段</button>`}
      <div class="gs-row">${follow("noScoreMax")}<label>還沒有成績（也沒有上學期成績）時，可以換 <input class="gs-num" inputmode="decimal" data-key="noScoreMax" value="${cfg.noScoreMax}" ${dis("noScoreMax")} onchange="gradeSetNumber('noScoreMax',this.value)"> 點以下</label></div>
      <div class="small-muted">獎品用實際要付的點數比（有折扣就用折扣後的價格）。兌換時老師可以按「特別開放」，紀錄裡會標出來。</div>
    </section>`;
}


/* =========================================================
   2026-12-04 班級進度：跨班比較、作業沒交名單、個別學生學會了沒
   - 跨班比較：同一個名稱（種類＋名稱）在各班到哪了；同校或全部班級；同一班有好幾筆取最前面的進度
   - 作業沒交：沒交（沒有補交分數）累計 CARE_HOMEWORK 份以上列出來；也算進「需要關心」
   - 個別學生：班級進度的某一項可以記「誰學會了」 m.learnedBy = {學生id: 日期}
   ========================================================= */
const MATERIAL_RANK = {prepared:0, given:1, practice:2, learned:3};
/* 2026-12-09 跨班比較改版：
   - 預設只比「同年級」（年級從班名判斷，不同學校的同年級一起比）；也可以切同校、全部
   - 只比歌（譜＋曲目／技巧，同名算一首，跟「教過的歌曲」同一套）；學習單、習作、印好還沒發不算
   - 上面先給結論：各班教過幾首（長條）、別班教了這班還沒教、這班先教的；每首歌的表格收在下面（✅ 學會、● 教過、· 還沒） */
let progCompareScope = "grade", progCompareOpen = false;
const GRADE_NAME = ["","一","二","三","四","五","六","七","八","九"];
function compareClassesFor(cid){
  const cls = findById(state.classes, cid);
  if(progCompareScope === "grade"){
    const g = classGradeOf(cid);
    if(!g) return [];
    return activeClasses().filter(c=>c.id===cid || classGradeOf(c.id)===g);
  }
  return activeClasses().filter(c=>progCompareScope === "all" || c.schoolId === cls?.schoolId);
}
function progressCompareData(cid, termId){
  const me = findById(state.classes, cid);
  let classes = compareClassesFor(cid);
  if(me && !classes.some(c=>c.id===cid)) classes = [me, ...classes];
  const tallies = new Map(classes.map(c=>[c.id, classSongTally(c.id, termId)]));
  const rows = new Map();
  classes.forEach(c=>tallies.get(c.id).forEach(x=>{
    if(!rows.has(x.key)) rows.set(x.key, {key:x.key, title:x.title, cells:{}});
    rows.get(x.key).cells[c.id] = x;
  }));
  /* 長條：這班第一個，其他照教過的首數；完全沒記的班不畫進表格，但長條會寫「還沒記」 */
  const stats = classes.map(c=>{ const t = tallies.get(c.id); return {c, n:t.length, learned:t.filter(x=>x.learned).length}; })
    .sort((a,b)=>(b.c.id===cid) - (a.c.id===cid) || b.n - a.n || (a.c.order||0) - (b.c.order||0));
  const used = stats.filter(x=>x.n || x.c.id===cid).map(x=>x.c);
  const others = used.filter(c=>c.id!==cid);
  const list = [...rows.values()].map(r=>({...r, count:Object.keys(r.cells).length}))
    .sort((a,b)=>b.count - a.count || (b.cells[cid] ? 1 : 0) - (a.cells[cid] ? 1 : 0) || a.title.localeCompare(b.title, "zh-Hant"));
  const missing = list.filter(r=>!r.cells[cid]);                                 /* 別班教了、這班還沒 */
  const ahead = others.length ? list.filter(r=>r.cells[cid] && r.count === 1) : [];  /* 只有這班教了 */
  return {classes:used, stats, rows:list, missing, ahead, grade:classGradeOf(cid)};
}
function progCompareClassLabel(c, meId){
  const meSch = findById(state.classes, meId)?.schoolId;
  return `${progCompareScope !== "school" && c.schoolId !== meSch ? `${schoolName(c.schoolId)} ` : ""}${c.name}`;
}
function renderProgressCompare(cid, termId){
  const scopes = [["grade","同年級"],["school","同校"],["all","全部"]];
  const tools = `<span class="mat-status pc-scope" role="group" aria-label="比較範圍">${scopes.map(([id,name])=>`<button type="button" class="mat-st ${progCompareScope===id ? "on" : ""}" data-scope="${id}" onclick="progCompareScope='${id}';renderClassroomBodyKeepScroll()">${name}</button>`).join("")}</span>`;
  const d = progressCompareData(cid, termId);
  const scopeText = progCompareScope === "grade" ? `${GRADE_NAME[d.grade] || d.grade}年級` : progCompareScope === "school" ? "同校" : "全部班級";
  const head = `<div class="pc-head"><h4>🏫 跟${progCompareScope === "grade" ? "同年級" : progCompareScope === "school" ? "同校的班" : "全部班級"}比${d.classes.length > 1 ? `<span class="pc-head-sub">（${escapeHtml(scopeText)}，${d.classes.length} 班）</span>` : ""}</h4>${tools}</div>`;
  if(progCompareScope === "grade" && !d.grade) return `<section class="prog-compare is-empty">${head}<div class="small-muted">這班的班名看不出年級（社團、混齡班），不跟別班比。要比的話切「同校」或「全部」。</div></section>`;
  if(d.classes.length < 2 || !d.rows.length) return `<section class="prog-compare is-empty">${head}<div class="small-muted">${progCompareScope === "grade" ? `${GRADE_NAME[d.grade] || d.grade}年級的其他班` : "其他班"}還沒有記歌曲，記了之後這裡會比較。</div></section>`;
  const max = Math.max(1, ...d.stats.map(x=>x.n));
  const bars = d.stats.map(x=>`<div class="pc-bar-row ${x.c.id===cid ? "is-me" : ""}" data-cid="${escapeHtml(x.c.id)}">
      <span class="pc-bar-name">${escapeHtml(progCompareClassLabel(x.c, cid))}</span>
      <span class="pc-bar"><span class="pc-bar-fill" style="width:${(x.n / max * 100).toFixed(1)}%"></span><span class="pc-bar-learned" style="width:${(x.learned / max * 100).toFixed(1)}%"></span></span>
      <span class="pc-bar-num">${x.n ? `<b>${x.n}</b> 首${x.learned ? `（學會 ${x.learned}）` : ""}` : `<span class="small-muted">還沒記</span>`}</span>
    </div>`).join("");
  const songChip = r=>`<span class="pc-song" title="${escapeHtml(d.classes.filter(c=>r.cells[c.id]).map(c=>progCompareClassLabel(c, cid)).join("、"))}">${escapeHtml(r.title)}${r.count > 1 || !r.cells[cid] ? `<small>${r.count} 班</small>` : ""}</span>`;
  const cell = (r, c)=>{
    const x = r.cells[c.id], me = c.id===cid ? "is-me" : "";
    if(!x) return `<td class="pc-none ${me}" title="還沒教">·</td>`;
    const lb = x.best ? learnedByCount(x.best) : {n:0};
    return `<td class="${me} ${x.learned ? "pc-learned" : "pc-taught"}" title="${escapeHtml(x.learned ? "學會了" : materialStatus(x.best?.status).name)}">${x.learned ? "✅" : "●"}${!x.learned && lb.n ? `<small class="pc-lb">${lb.n}/${lb.total}</small>` : ""}</td>`;
  };
  return `<section class="prog-compare">
    ${head}
    <div class="pc-bars">${bars}</div>
    ${d.missing.length ? `<div class="pc-hint pc-missing"><b>👉 別班教了、這班還沒教</b><span class="pc-songs">${d.missing.map(songChip).join("")}</span></div>` : `<div class="pc-hint pc-missing is-none">👍 別班教過的歌，這班都教了</div>`}
    ${d.ahead.length ? `<div class="pc-hint pc-ahead"><b>✨ 這班先教的</b><span class="pc-songs">${d.ahead.map(songChip).join("")}</span></div>` : ""}
    <details class="pc-table-more" ${progCompareOpen ? "open" : ""} ontoggle="progCompareOpen=this.open">
      <summary>看每首歌（${d.rows.length} 首）</summary>
      <div class="small-muted">✅ 學會了　● 教過　· 還沒教</div>
      <div class="score-scroll"><table class="prog-compare-table">
        <thead><tr><th>歌曲</th>${d.classes.map(c=>`<th class="${c.id===cid ? "is-me" : ""}">${escapeHtml(progCompareClassLabel(c, cid))}</th>`).join("")}</tr></thead>
        <tbody>${d.rows.map(r=>`<tr data-key="${escapeHtml(r.key)}"><td class="pc-title">${escapeHtml(r.title)}</td>${d.classes.map(c=>cell(r, c)).join("")}</tr>`).join("")}</tbody>
      </table></div>
    </details>
  </section>`;
}

/* ---------- 作業沒交 ---------- */
function assignmentMissingNames(a){
  return studentsByClass(a.classId).filter(st=>a.scores?.[st.id]?.g === "missing" && typeof a.scores[st.id].s !== "number");
}
function assignmentMissingCounts(cid, termId){
  const map = new Map();
  assignmentsOf(cid, termId).forEach(a=>assignmentMissingNames(a).forEach(st=>map.set(st.id, (map.get(st.id) || 0) + 1)));
  return map;
}
function assignmentMissingAll(studentIds, termId){
  const ids = new Set(studentIds), map = new Map();
  assignmentsList().forEach(a=>{
    if(!a || (termId && a.termId !== termId)) return;
    Object.entries(a.scores || {}).forEach(([sid,e])=>{ if(ids.has(sid) && e?.g === "missing" && typeof e.s !== "number") map.set(sid, (map.get(sid) || 0) + 1); });
  });
  return map;
}

/* ---------- 個別學生學會了沒 ---------- */
let learnedById = null;
function learnedByCount(m){
  const list = studentsByClass(m.classId);
  const lb = m.learnedBy || {};
  return {n:list.filter(st=>lb[st.id]).length, total:list.length};
}
function openLearnedBy(mid){
  closeLearnedBy(true);
  learnedById = mid;
  const v = document.createElement("div");
  v.id = "learnedBy"; v.className = "bt-modal-wrap";
  v.addEventListener("click", e=>{ if(e.target===v) closeLearnedBy(); });
  document.body.appendChild(v);
  renderLearnedBy();
}
function closeLearnedBy(silent){
  const had = !!document.getElementById("learnedBy");
  document.getElementById("learnedBy")?.remove();
  if(had && !silent) materialRerender();
}
function lbSave(){ saveState(); try{ markDirty("誰學會了"); }catch(e){} }
function toggleLearnedBy(sid){
  const m = classMaterials().find(x=>x.id===learnedById); if(!m) return;
  m.learnedBy = {...(m.learnedBy || {})};
  if(m.learnedBy[sid]) delete m.learnedBy[sid]; else m.learnedBy[sid] = iso8601Date(classContext.date);
  lbSave(); renderLearnedBy();
}
function setLearnedByAll(on){
  const m = classMaterials().find(x=>x.id===learnedById); if(!m) return;
  const day = iso8601Date(classContext.date);
  m.learnedBy = on ? Object.fromEntries(studentsByClass(m.classId).map(st=>[st.id, m.learnedBy?.[st.id] || day])) : {};
  lbSave(); renderLearnedBy();
}
function learnedByMarkClass(){
  const m = classMaterials().find(x=>x.id===learnedById); if(!m) return;
  setMaterialStatus(m.id, "learned");
  renderLearnedBy();
}
function renderLearnedBy(){
  const v = document.getElementById("learnedBy");
  const m = classMaterials().find(x=>x.id===learnedById);
  if(!v) return;
  if(!m){ v.remove(); return; }
  const list = studentsByClass(m.classId);
  const lb = m.learnedBy || {};
  const yes = list.filter(st=>lb[st.id]), no = list.filter(st=>!lb[st.id]);
  const keep = v.querySelector(".lb-list")?.scrollTop || 0;
  v.innerHTML = `<div class="bt-modal lb-modal" role="dialog" aria-label="誰學會了">
    <div class="hw-head"><b>👥 誰學會了：${materialType(m.type).icon} ${escapeHtml(m.title)}</b><button type="button" class="btn hw-close lb-close" onclick="closeLearnedBy()">完成</button></div>
    <div class="hw-sum lb-sum"><b>${yes.length}／${list.length} 位學會了</b>${no.length && yes.length ? `｜還沒學會：${escapeHtml(no.map(st=>st.name).join("、"))}` : ""}</div>
    <div class="lb-tools">
      <button type="button" class="mat-mini lb-all" onclick="setLearnedByAll(true)">全部學會了</button>
      <button type="button" class="mat-mini lb-none" onclick="setLearnedByAll(false)">全部清掉</button>
      ${no.length === 0 && list.length && m.status !== "learned" ? `<button type="button" class="mat-mini lb-class" onclick="learnedByMarkClass()">整班標成「學會了」</button>` : ""}
    </div>
    <div class="lb-list">${list.map(st=>`<button type="button" class="lb-row ${lb[st.id] ? "on" : ""}" data-sid="${escapeHtml(st.id)}" onclick="toggleLearnedBy('${escapeHtml(st.id)}')">
      <span class="lb-check">${lb[st.id] ? "✓" : ""}</span><span class="lb-name">${escapeHtml(seatOf(st) ? seatOf(st) + " " : "")}${escapeHtml(st.name)}</span>${lb[st.id] ? `<small>${escapeHtml(md(lb[st.id]))}</small>` : ""}
    </button>`).join("")}</div>
    <div class="small-muted">點名字打勾＝學會了（記今天）。再點一次取消。</div>
  </div>`;
  const l = v.querySelector(".lb-list"); if(l) l.scrollTop = keep;
}

/* =========================================================
   2026-12-04 兩台裝置自動合併
   情境：iPad 上課後忘了上傳，隔天學校桌機又改、又上傳 → 以前只能二選一（讀取雲端／強制上傳），另一邊的修改不見。
   做法：每次上傳／讀取雲端後，在這台存一份「上次同步時的樣子」（基準，存在 IndexedDB），
        兩邊都有修改時，比對「基準→這台」和「基準→雲端」各改了什麼，合在一起再上傳。
   - 只有一邊新增／修改／刪除：照那一邊
   - 兩邊都新增（不同筆）：都留
   - 點數、獎品庫存：兩邊的增減加起來
   - 同一筆兩邊都改：成績（考試成績、作業分數）問老師；其他用比較晚改的那邊，列在摘要
   - 一邊刪掉、另一邊有改：保留，提醒
   - 同一位學生同一天的出席、同一場考試的成績兩邊各記一筆：只留一筆（成績不一樣時問老師）
   - 課程紀錄（lessonRecords）有自己的即時同步，交給 LessonSync 處理
   ========================================================= */
const SYNC_BASE_KEY = "bt_sync_base_v1";
const SYNC_SKIP_KEYS = ["backupMeta", "lessonRecords", "currentPerformanceId"];
const SYNC_ADDITIVE = [/^points\.[^.\[]+$/, /^rewards\[\]\.stock$/];
/* 上面那些欄位的上層：兩邊剛好改成一樣（例如都 +3）也要往下比，加起來才對 */
const SYNC_ADDITIVE_PARENTS = ["", "points", "rewards", "rewards[]"];
const SYNC_ASK = [/^scoreRecords\[\]\./, /^assignments\[\]\.scores\./];
const SYNC_DEDUPE = {
  attendance:{key:r=>[r.studentId, r.classId, iso8601Date(r.date)].join("|"), ask:false},
  scoreRecords:{key:r=>[r.examId, r.classId, r.studentId].join("|"), ask:true}
};
const SYNC_LABELS = {attendance:"出席", points:"點數", pointLogs:"點數紀錄", students:"學生", classes:"班級", schools:"學校", enrollments:"班級名單",
  growthLogs:"成長日誌", redeemLogs:"兌換", rewards:"獎品", scoreRecords:"成績", scoreExams:"考試", assignments:"作業", classMaterials:"班級進度",
  lessonImages:"課堂照片", courseNotes:"課程紀錄", examLogs:"升級考試", homeworkChecks:"回家功課", forgotLogs:"忘帶", settings:"設定",
  gradeSettings:"成績設定", performances:"演出", studentQuickTags:"學生標記"};
/* Firebase 會丟掉空的清單／物件：比對前一律把空值拿掉（跟 stateFingerprint 一樣），不然會被當成修改 */
function syncStrip(v){
  if(Array.isArray(v)) return v.length ? v.map(x=>x && typeof x === "object" ? (syncStrip(x) ?? (Array.isArray(x) ? [] : {})) : x) : undefined;
  if(v && typeof v === "object"){
    const o = {};
    Object.keys(v).forEach(k=>{ const x = syncStrip(v[k]); if(x !== undefined) o[k] = x; });
    return Object.keys(o).length ? o : undefined;
  }
  return v === "" || v === null ? undefined : v;
}
function syncBody(st){
  const o = {};
  Object.keys(st || {}).forEach(k=>{ if(!SYNC_SKIP_KEYS.includes(k) && !k.startsWith("__")) o[k] = st[k]; });
  return JSON.parse(JSON.stringify(o));
}
async function saveSyncBase(st, ms){
  try{ await BTMainStore.put(SYNC_BASE_KEY, JSON.stringify({ms:Number(ms) || 0, state:syncBody(st)})); }
  catch(e){ console.warn("saveSyncBase failed", e); }
}
async function loadSyncBase(){
  try{ const raw = await BTMainStore.get(SYNC_BASE_KEY); return raw ? JSON.parse(raw) : null; }
  catch(e){ return null; }
}

/* ---------- 比對工具 ---------- */
function syncCanon(v){
  v = syncStrip(v);
  return JSON.stringify(v === undefined ? null : v, (k,x)=>{
    if(x && typeof x === "object" && !Array.isArray(x)){ const o = {}; Object.keys(x).sort().forEach(key=>{ if(x[key] !== undefined) o[key] = x[key]; }); return o; }
    return x;
  });
}
const syncEq = (a,b)=>syncCanon(a) === syncCanon(b);
const syncIsObj = v=>!!v && typeof v === "object" && !Array.isArray(v);
const syncHasId = v=>syncIsObj(v) && (typeof v.id === "string" || typeof v.id === "number") && v.id !== "";
function syncIdArray(...arrs){
  const all = arrs.flatMap(a=>Array.isArray(a) ? a : []);
  return all.length > 0 && all.every(syncHasId);
}
function syncPrimArray(...arrs){
  return arrs.every(a=>!Array.isArray(a) || a.every(x=>x === null || typeof x !== "object"));
}

function syncMerge(base, local, cloud, opts={}){
  const ctx = {newer:opts.newer || "local", ask:[], auto:[], kept:[]};
  const merged = syncMergeValue(base, local, cloud, [], "", ctx);
  syncDedupe(merged, local, cloud, ctx);
  return {merged, ctx};
}
function syncMergeValue(b, l, c, path, pat, ctx){
  const additive = SYNC_ADDITIVE.some(re=>re.test(pat));
  if(!additive && !SYNC_ADDITIVE_PARENTS.includes(pat) && syncEq(l, c)) return l;
  if(syncEq(b, l)) return syncEq(l, c) ? l : c;
  if(syncEq(b, c)) return l;
  if(additive && [b,l,c].every(x=>x === undefined || x === null || x === "" || isFinite(Number(x)))){
    const v = (Number(c) || 0) + (Number(l) || 0) - (Number(b) || 0);
    return /stock$/.test(pat) ? Math.max(0, v) : v;
  }
  if(syncEq(l, c) && !syncIsObj(l) && !Array.isArray(l)) return l;
  if(syncIsObj(l) && syncIsObj(c) && (b === undefined || b === null || syncIsObj(b))) return syncMergeObj(syncIsObj(b) ? b : {}, l, c, path, pat, ctx);
  if(Array.isArray(l) && Array.isArray(c) && (b === undefined || b === null || Array.isArray(b))){
    const bb = Array.isArray(b) ? b : [];
    if(syncIdArray(bb, l, c)) return syncMergeIdArray(bb, l, c, path, pat, ctx);
    if(syncPrimArray(bb, l, c)){
      const removedL = bb.filter(x=>!l.some(y=>syncEq(x,y))), addedL = l.filter(x=>!bb.some(y=>syncEq(x,y)));
      const out = c.filter(x=>!removedL.some(y=>syncEq(x,y)));
      addedL.forEach(x=>{ if(!out.some(y=>syncEq(x,y))) out.push(x); });
      return out;
    }
  }
  return syncConflict(b, l, c, path, pat, ctx);
}
function syncConflict(b, l, c, path, pat, ctx){
  const item = {path:path.slice(), pat, b, l, c};
  if(SYNC_ASK.some(re=>re.test(pat))){ item.pick = ctx.newer; ctx.ask.push(item); }
  else ctx.auto.push(item);
  return ctx.newer === "local" ? l : c;
}
function syncMergeObj(b, l, c, path, pat, ctx){
  const out = {};
  const keys = [...Object.keys(c), ...Object.keys(l).filter(k=>!(k in c))];
  keys.forEach(k=>{
    const hb = k in b, hl = k in l, hc = k in c;
    const p = [...path, k], pt = pat ? pat + "." + k : k;
    if(hl && hc){ const v = syncMergeValue(b[k], l[k], c[k], p, pt, ctx); if(v !== undefined) out[k] = v; return; }
    if(hl){
      if(!hb){ out[k] = l[k]; return; }                       /* 這台新增 */
      if(syncStrip(l[k]) === undefined){ out[k] = l[k]; return; } /* 空值（雲端存檔時丟掉的），不是刪除 */
      if(syncEq(b[k], l[k])) return;                          /* 雲端刪掉、這台沒動 */
      out[k] = l[k]; ctx.kept.push({path:p, pat:pt, v:l[k], side:"local"}); return;
    }
    if(!hb || syncStrip(c[k]) === undefined){ out[k] = c[k]; return; }
    if(syncEq(b[k], c[k])) return;
    out[k] = c[k]; ctx.kept.push({path:p, pat:pt, v:c[k], side:"cloud"});
  });
  return out;
}
function syncMergeIdArray(b, l, c, path, pat, ctx){
  const mb = new Map(b.map(x=>[String(x.id), x])), ml = new Map(l.map(x=>[String(x.id), x])), mc = new Map(c.map(x=>[String(x.id), x]));
  const order = [...c.map(x=>String(x.id)), ...l.map(x=>String(x.id)).filter(id=>!mc.has(id))];
  const out = [];
  order.forEach(id=>{
    const hb = mb.has(id), hl = ml.has(id), hc = mc.has(id);
    const p = [...path, {id}], pt = pat + "[]";
    if(hl && hc){ out.push(syncMergeValue(mb.get(id), ml.get(id), mc.get(id), p, pt, ctx)); return; }
    const side = hl ? "local" : "cloud", v = hl ? ml.get(id) : mc.get(id);
    if(!hb){ out.push(v); return; }
    if(syncEq(mb.get(id), v)) return;                         /* 另一邊刪掉、這邊沒動 */
    out.push(v); ctx.kept.push({path:p, pat:pt, v, side});
  });
  return out;
}
/* 兩邊各新增一筆「同一件事」：只留一筆 */
function syncDedupe(merged, local, cloud, ctx){
  Object.entries(SYNC_DEDUPE).forEach(([key, rule])=>{
    if(!Array.isArray(merged[key])) return;
    const inL = new Set(ensureArray(local[key]).map(x=>String(x?.id))), inC = new Set(ensureArray(cloud[key]).map(x=>String(x?.id)));
    const groups = new Map();
    merged[key].forEach(r=>{ if(!r) return; const k = rule.key(r); if(!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    const drop = new Set();
    groups.forEach(list=>{
      if(list.length < 2) return;
      const lr = list.find(r=>inL.has(String(r.id)) && !inC.has(String(r.id)));
      const cr = list.find(r=>inC.has(String(r.id)) && !inL.has(String(r.id)));
      if(!lr || !cr) return;
      const strip = r=>{ const o = {...r}; ["id","at","updatedAt","createdAt"].forEach(f=>delete o[f]); return o; };
      if(syncEq(strip(lr), strip(cr))){ drop.add(String(lr.id)); return; }
      if(rule.ask){ ctx.ask.push({dup:key, path:[key], pat:key + "[]", l:lr, c:cr, pick:ctx.newer}); drop.add(String((ctx.newer === "local" ? cr : lr).id)); }
      else{ drop.add(String((ctx.newer === "local" ? cr : lr).id)); ctx.auto.push({dup:key, path:[key], pat:key + "[]", l:lr, c:cr}); }
    });
    if(drop.size) merged[key] = merged[key].filter(r=>!drop.has(String(r?.id)));
  });
}
/* 老師選了另一邊：把值寫回合併結果 */
function syncApplyPick(merged, item){
  if(item.dup){
    const want = item.pick === "local" ? item.l : item.c, other = item.pick === "local" ? item.c : item.l;
    const arr = ensureArray(merged[item.dup]).filter(r=>String(r.id) !== String(other.id) && String(r.id) !== String(want.id));
    arr.push(want); merged[item.dup] = arr; return;
  }
  const value = item.pick === "local" ? item.l : item.c;
  let obj = merged;
  for(let i=0;i<item.path.length;i++){
    const seg = item.path[i], last = i === item.path.length - 1;
    if(typeof seg === "object"){
      if(!Array.isArray(obj)) return;
      const idx = obj.findIndex(x=>String(x?.id) === seg.id);
      if(idx < 0) return;
      if(last){ obj[idx] = value; return; }
      obj = obj[idx];
    }else{
      if(!obj || typeof obj !== "object") return;
      if(last){ if(value === undefined) delete obj[seg]; else obj[seg] = value; return; }
      obj = obj[seg];
    }
  }
}

/* ---------- 摘要文字 ---------- */
function syncDiffCount(from, to){
  const by = {};
  let total = 0;
  const keys = new Set([...Object.keys(from || {}), ...Object.keys(to || {})]);
  keys.forEach(k=>{
    if(SYNC_SKIP_KEYS.includes(k) || k === "activityLogs" || k.startsWith("__")) return;
    const a = from?.[k], b = to?.[k];
    if(syncEq(a, b)) return;
    let n = 1;
    if(Array.isArray(a) || Array.isArray(b)){
      const aa = ensureArray(a), bb = ensureArray(b);
      if(syncIdArray(aa, bb)){
        const ma = new Map(aa.map(x=>[String(x.id), x])), mb2 = new Map(bb.map(x=>[String(x.id), x]));
        n = 0;
        new Set([...ma.keys(), ...mb2.keys()]).forEach(id=>{ if(!syncEq(ma.get(id), mb2.get(id))) n++; });
      }
    }else if(syncIsObj(a) || syncIsObj(b)){
      const oa = syncIsObj(a) ? a : {}, ob = syncIsObj(b) ? b : {};
      n = 0;
      new Set([...Object.keys(oa), ...Object.keys(ob)]).forEach(x=>{ if(!syncEq(oa[x], ob[x])) n++; });
    }
    if(!n) return;
    const label = SYNC_LABELS[k] || "其他";
    by[label] = (by[label] || 0) + n;
    total += n;
  });
  return {total, by};
}
function syncDiffText(d){
  return Object.entries(d.by).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${k} ${n} 筆`).join("、") || "沒有";
}
function syncFindIn(st, path){
  let obj = st, item = null;
  for(const seg of path){
    if(typeof seg === "object"){ obj = ensureArray(obj).find(x=>String(x?.id) === seg.id); if(!item) item = obj; }
    else obj = obj?.[seg];
    if(obj === undefined) break;
  }
  return item;
}
const SYNC_FIELD_NAMES = {written:"紙筆", practical:"術科", extra:"其他", regular:"平時", mark:"標記", g:"等第", s:"分數", late:"遲交", note:"備註", title:"名稱", name:"名稱", status:"狀態", date:"日期"};
function syncItemLabel(item, st){
  const top = item.path[0];
  const stName = id=>findById(st.students, id)?.name || "（學生）";
  if(item.dup === "scoreRecords" || top === "scoreRecords"){
    const rec = item.dup ? item.l : syncFindIn(st, item.path) || {};
    const ex = ensureArray(st.scoreExams).find(e=>e.id === rec.examId);
    const field = item.dup ? "" : SYNC_FIELD_NAMES[item.path[item.path.length-1]] || "";
    return `${stName(rec.studentId)}｜${ex?.name || ex?.title || "考試"}${field ? " " + field : ""}`;
  }
  if(top === "assignments"){
    const a = syncFindIn(st, item.path) || {};
    const sid = item.path[3];
    const field = item.path.length > 4 ? SYNC_FIELD_NAMES[item.path[4]] || "" : "";
    return `${stName(sid)}｜作業「${a.title || ""}」${field ? " " + field : ""}`;
  }
  const label = SYNC_LABELS[top] || "其他";
  const obj = syncFindIn(st, item.path);
  const name = obj ? (obj.name || obj.title || (obj.studentId ? stName(obj.studentId) : "")) : "";
  const last = item.path[item.path.length-1];
  const field = typeof last === "string" && item.path.length > 1 ? SYNC_FIELD_NAMES[last] || "" : "";
  return [label, name, field].filter(Boolean).join("｜");
}
function syncValueText(v, item){
  if(item.dup){
    const r = v || {};
    return ["written","practical","extra"].filter(f=>typeof r[f] === "number").map(f=>`${SYNC_FIELD_NAMES[f]} ${r[f]}`).join("、") || (r.mark === "absent" ? "缺考" : "空白");
  }
  if(v === undefined || v === null || v === "") return "空白";
  if(syncIsObj(v)){
    if("g" in v || "s" in v) return typeof v.s === "number" ? `${v.s} 分${v.late ? "（遲交）" : ""}` : ({excellent:"優",good:"甲",ok:"乙",weak:"丙",missing:"沒交",exempt:"免交"}[v.g] || String(v.g || "空白"));
    return "（有修改）";
  }
  if(v === "absent") return "缺考";
  if(typeof v === "boolean") return v ? "是" : "否";
  return String(v).slice(0, 30);
}

/* ---------- 流程 ---------- */
let __syncMerge = null;
async function mergeWithCloud(silent=false){
  if(typeof firebaseDb === "undefined") return "nobase";
  const base = await loadSyncBase();
  const baseMs = Number(state.backupMeta?.cloudBaseMs || 0);
  if(!base || !baseMs || Number(base.ms) !== baseMs) return "nobase";
  try{ window.LessonSync?.flush(); }catch(e){}
  syncStatus.checking = true; renderSyncStatus();
  let data;
  try{ data = (await firebaseDb.ref("battleSystem/main").once("value")).val(); }
  catch(err){ syncStatus.checking = false; syncStatus.lastError = err?.message || String(err); renderSyncStatus(); if(!silent) alert("讀取雲端失敗，先不合併：" + syncStatus.lastError); return false; }
  syncStatus.checking = false; renderSyncStatus();
  if(!data?.state) return "nobase";
  const cloudMs = Number(data.updatedAt || 0);
  const local = syncBody(state), cloud = syncBody(migrateState(data.state));
  const localMs = Number(state.backupMeta?.lastLocalChangeMs || 0);
  const {merged, ctx} = syncMerge(base.state, local, cloud, {newer: localMs >= cloudMs ? "local" : "cloud"});
  __syncMerge = {merged, ctx, data, cloudMs, local, cloud, base:base.state, device:String(data.deviceName || "另一台裝置"), silent};
  if(ctx.ask.length){
    if(silent){ showCloudNewerNotice(true); return false; }
    renderSyncMergeDialog();
    return false;
  }
  return applySyncMerge(silent);
}
async function applySyncMerge(silent=false){
  const m = __syncMerge; if(!m) return false;
  closeSyncMergeDialog();
  m.ctx.ask.forEach(item=>{ if(item.pick !== (m.ctx.newer)) syncApplyPick(m.merged, item); });
  /* 讀取後到現在雲端又變了：重新合併一次 */
  try{
    const now = Number((await firebaseDb.ref("battleSystem/main/updatedAt").once("value")).val() || 0);
    if(now !== m.cloudMs){ __syncMerge = null; return mergeWithCloud(silent); }
  }catch(e){}
  try{ createLocalSafetyBackup("before-merge"); }catch(e){}
  const fromCloud = syncDiffCount(m.base, m.cloud), fromLocal = syncDiffCount(m.base, m.local);
  const next = {...m.merged, backupMeta:state.backupMeta, lessonRecords:ensureArray(m.data.state.lessonRecords)};
  Object.keys(state).forEach(k=>{ if(k.startsWith("__") || k === "currentPerformanceId") next[k] = state[k]; });
  replaceWholeState(migrateState(next));
  ensureBackupMeta();
  state.backupMeta.cloudBaseMs = m.cloudMs;
  state.backupMeta.lastMerge = {at:localIsoLikeString(), device:m.device, fromCloud:fromCloud.total, fromLocal:fromLocal.total, auto:m.ctx.auto.length, kept:m.ctx.kept.length};
  syncStatus.cloudIsNewer = false;
  syncStatus.dirty = true;
  hideCloudWarning();
  saveState();
  __syncMerge = null;
  const ok = await firebaseUploadAll(true, true);
  render();
  const extra = [m.ctx.auto.length ? `${m.ctx.auto.length} 筆兩邊都改的用了比較晚的` : "", m.ctx.kept.length ? `${m.ctx.kept.length} 筆一邊刪掉、一邊有改，先保留` : ""].filter(Boolean).join("；");
  if(ok){
    showToast(`🔀 已合併${m.device}的 ${fromCloud.total} 筆修改並上傳` + (extra ? `（${extra}）` : ""));
    if(m.ctx.auto.length || m.ctx.kept.length) showSyncMergeReport(m);
  }else if(!silent) alert("合併好了，但上傳失敗，請確認網路後再按「⬆️ 上傳雲端」。");
  return ok;
}
async function syncMergeNow(){
  hideCloudWarning();
  document.getElementById("cloudNewerBox")?.remove();
  const lockOk = await checkDeviceLockBeforeUpload(false);
  if(!lockOk) return false;
  const r = await mergeWithCloud(false);
  if(r === "nobase"){
    alert("這台還沒有「上次同步」的紀錄（更新後第一次、或很久以前同步的），沒辦法自動合併。\n請選擇要用雲端還是這台的資料（都會先做本機備份）。");
    showSyncConflictDialog(true);
    return false;
  }
  return r;
}

/* ---------- 畫面 ---------- */
function closeSyncMergeDialog(){ document.getElementById("syncMergeBox")?.remove(); }
function syncMergePick(i, side){
  const item = __syncMerge?.ctx.ask[i]; if(!item) return;
  item.pick = side;
  renderSyncMergeDialog();
}
function syncMergePickAll(side){
  (__syncMerge?.ctx.ask || []).forEach(item=>item.pick = side);
  renderSyncMergeDialog();
}
function renderSyncMergeDialog(){
  const m = __syncMerge; if(!m) return;
  let box = document.getElementById("syncMergeBox");
  if(!box){
    box = document.createElement("div");
    box.id = "syncMergeBox"; box.className = "bt-modal-wrap";
    document.body.appendChild(box);
  }
  const fromCloud = syncDiffCount(m.base, m.cloud), fromLocal = syncDiffCount(m.base, m.local);
  const keep = box.querySelector(".sm-list")?.scrollTop || 0;
  const me = getDeviceName();
  box.innerHTML = `<div class="bt-modal sm-modal" role="dialog" aria-label="合併兩台的修改">
    <div class="hw-head"><b>🔀 合併兩台的修改</b><button type="button" class="btn sm-cancel" onclick="closeSyncMergeDialog()">取消</button></div>
    <div class="sm-sides">
      <div><b>${escapeHtml(m.device)}</b>（${escapeHtml(syncShortTime(m.cloudMs) || "")} 上傳）：${escapeHtml(syncDiffText(fromCloud))}</div>
      <div><b>這台（${escapeHtml(me)}）</b>：${escapeHtml(syncDiffText(fromLocal))}</div>
    </div>
    <div class="sm-ask-head">⚠️ ${m.ctx.ask.length} 筆成績兩邊都改了，請選要留哪一個：
      <span class="sm-all"><button type="button" class="mat-mini sm-all-local" onclick="syncMergePickAll('local')">全部用這台</button><button type="button" class="mat-mini sm-all-cloud" onclick="syncMergePickAll('cloud')">全部用${escapeHtml(m.device)}</button></span></div>
    <div class="sm-list">${m.ctx.ask.map((item,i)=>`<div class="sm-row" data-i="${i}">
      <div class="sm-label">${escapeHtml(syncItemLabel(item, m.merged))}</div>
      <div class="sm-picks">
        <button type="button" class="sm-pick ${item.pick === "local" ? "on" : ""}" data-side="local" onclick="syncMergePick(${i},'local')">這台：<b>${escapeHtml(syncValueText(item.l, item))}</b></button>
        <button type="button" class="sm-pick ${item.pick === "cloud" ? "on" : ""}" data-side="cloud" onclick="syncMergePick(${i},'cloud')">${escapeHtml(m.device)}：<b>${escapeHtml(syncValueText(item.c, item))}</b></button>
      </div>
    </div>`).join("")}</div>
    ${m.ctx.auto.length || m.ctx.kept.length ? `<div class="small-muted">另外 ${[m.ctx.auto.length ? `${m.ctx.auto.length} 筆兩邊都改的會用比較晚改的那邊` : "", m.ctx.kept.length ? `${m.ctx.kept.length} 筆一邊刪掉、一邊有改，會先保留` : ""].filter(Boolean).join("；")}，合併後會列出來。</div>` : ""}
    <div class="sm-actions"><button type="button" class="btn primary sm-go" onclick="applySyncMerge()">🔀 合併並上傳</button></div>
    <div class="small-muted">合併前會先做一份本機備份。</div>
  </div>`;
  const l = box.querySelector(".sm-list"); if(l) l.scrollTop = keep;
}
function showSyncMergeReport(m){
  let box = document.getElementById("syncMergeReport");
  if(!box){ box = document.createElement("div"); box.id = "syncMergeReport"; box.className = "bt-modal-wrap"; document.body.appendChild(box); }
  box.addEventListener("click", e=>{ if(e.target === box) box.remove(); });
  const rows = [
    ...m.ctx.auto.map(item=>`<li class="smr-auto">${escapeHtml(syncItemLabel(item, state))}：用了${item.dup ? "" : ""}${escapeHtml(m.ctx.newer === "local" ? "這台" : m.device)}的「${escapeHtml(syncValueText(m.ctx.newer === "local" ? item.l : item.c, item))}」（另一邊是「${escapeHtml(syncValueText(m.ctx.newer === "local" ? item.c : item.l, item))}」）</li>`),
    ...m.ctx.kept.map(item=>`<li class="smr-kept">${escapeHtml(syncItemLabel(item, state))}：${escapeHtml(item.side === "local" ? m.device : "這台")}刪掉了，但${escapeHtml(item.side === "local" ? "這台" : m.device)}有改，先保留。不要的話再自己刪。</li>`)
  ];
  box.innerHTML = `<div class="bt-modal sm-modal" role="dialog" aria-label="合併結果">
    <div class="hw-head"><b>🔀 合併好了，這幾筆請看一下</b><button type="button" class="btn smr-close" onclick="document.getElementById('syncMergeReport')?.remove()">知道了</button></div>
    <ul class="smr-list">${rows.slice(0, 40).join("")}${rows.length > 40 ? `<li>…還有 ${rows.length - 40} 筆</li>` : ""}</ul>
  </div>`;
}

/* =========================================================
   2026-12-05 升級考試：全班同一天考
   - 全班表格：依「要考的目標等級」分組，一列一位學生、一欄一個項目，點格子打勾；iPad 直立時一位一張卡
   - 篩選：可以考了／差 1–2 項／上次沒過；投影時只顯示目前這位（其他人遮起來）
   - 沒通過記下差哪幾項（examLogs.missing），下次上課提醒可以重考
   - 評語快速片語；考完整理（今天通過／沒過，可複製）；沒設定項目時直接在這裡補
   ========================================================= */
const EXAM_PHRASES = ["節奏穩定","音準準確","音色漂亮","氣息穩定","姿勢正確","指法熟練","表現大方","節奏再穩一點","音準再集中","氣息再撐久一點","換氣位置再注意","速度再穩定","多練習幾次"];
const EXAM_FILTERS = [
  {id:"all", name:"全部"},
  {id:"ready", name:"✅ 可以考了"},
  {id:"near", name:"差 1–2 項"},
  {id:"retry", name:"🔁 上次沒過"}
];
let examView = (()=>{ try{ return localStorage.getItem("bt_exam_view") || "class"; }catch(e){ return "class"; } })();
let examFilter = "all", examPrivacy = false, examEditKey = "";
function setExamView(v){ examView = v; try{ localStorage.setItem("bt_exam_view", v); }catch(e){} render(); }
function examRerender(){ const y = window.scrollY; render(); requestAnimationFrame(()=>window.scrollTo(0, y)); }
function examLastLog(sid){
  const logs = ensureArray(state.examLogs).filter(l=>l && l.studentId===sid && (l.type==="pass" || l.type==="fail"));
  return logs[logs.length - 1] || null;
}
function examLastFail(sid){ const l = examLastLog(sid); return l && l.type==="fail" ? l : null; }
function examMissing(sid, stageId, level, content){
  const list = state.examChecklists?.[examChecklistKey(sid, stageId, level)] || {};
  return examCheckFields(content).filter(f=>!list[f.id]).map(f=>f.name);
}
function examLevelName(t){
  if(!t) return "";
  const stage = findById(state.levelStages, t.stageId);
  return `${stage?.name || ""}第${t.level}${stage?.unit || "級"}`;
}
function examToggleCell(sid, stageId, level, fid){
  const list = examChecklist(sid, stageId, level);
  list[fid] = !list[fid];
  examContext.studentId = sid;
  try{ markDirty("升級考試"); }catch(e){}
  saveState();
  examRerender();
}
function examCheckAll(sid, stageId, level){
  const content = levelContent(stageId, level);
  const list = examChecklist(sid, stageId, level);
  const fields = examCheckFields(content);
  const all = fields.every(f=>list[f.id]);
  fields.forEach(f=>{ list[f.id] = !all; });
  examContext.studentId = sid;
  try{ markDirty("升級考試"); }catch(e){}
  saveState();
  examRerender();
}
function examFocus(sid){ examContext.studentId = sid; examRerender(); }
function examFocusNext(dir=1){
  const rows = [...document.querySelectorAll(".exg-row[data-sid]")].map(r=>r.dataset.sid);
  if(!rows.length) return;
  const i = rows.indexOf(examContext.studentId);
  const n = rows[(i + dir + rows.length) % rows.length];
  examContext.studentId = n;
  examRerender();
  requestAnimationFrame(()=>document.querySelector(`.exg-row[data-sid="${n}"]`)?.scrollIntoView({block:"center"}));
}

/* ---------- 評語視窗（通過／沒通過都經過這裡） ---------- */
function openExamResult(sid, type){
  const st = findById(state.students, sid); if(!st) return;
  const next = nextLevel(st);
  if(type === "pass"){
    if(!next) return alert("已經是最高等級");
    const sum = examChecklistSummary(sid, next.stageId, next.level, levelContent(next.stageId, next.level));
    if(!sum.pass) return alert("項目還沒全部勾完，不能通過。");
  }
  document.getElementById("examResult")?.remove();
  const v = document.createElement("div");
  v.id = "examResult"; v.className = "bt-modal-wrap";
  v.dataset.sid = sid; v.dataset.type = type;
  v.addEventListener("click", e=>{ if(e.target===v) v.remove(); });
  document.body.appendChild(v);
  const missing = next ? examMissing(sid, next.stageId, next.level, levelContent(next.stageId, next.level)) : [];
  v.innerHTML = `<div class="bt-modal exr-modal" role="dialog" aria-label="考試結果">
    <div class="hw-head"><b>${type==="pass" ? "✅ 通過升級" : "未通過"}：${escapeHtml(st.name)}</b><button type="button" class="btn exr-cancel" onclick="document.getElementById('examResult')?.remove()">取消</button></div>
    <div class="exr-level">${escapeHtml(displayLevelPlain(st))} → <b>${escapeHtml(examLevelName(next))}</b></div>
    ${type==="fail" && missing.length ? `<div class="exr-missing">還沒過的項目：<b>${escapeHtml(missing.join("、"))}</b>（會記在考試紀錄，下次上課提醒可以重考）</div>` : ""}
    <div class="exr-phrases">${EXAM_PHRASES.map(p=>`<button type="button" class="mat-mini exr-phrase" onclick="examAddPhrase('examResultComment', this.textContent)">${escapeHtml(p)}</button>`).join("")}</div>
    <textarea id="examResultComment" placeholder="評語（可以點上面的片語，也可以自己打；可以空白）"></textarea>
    <div class="exr-actions"><button type="button" class="btn ${type==="pass" ? "primary" : ""} exr-go" onclick="confirmExamResult()">${type==="pass" ? "✅ 確定通過" : "記下未通過"}</button></div>
  </div>`;
}
function examAddPhrase(id, text){
  const ta = document.getElementById(id); if(!ta) return;
  const cur = ta.value.trim();
  if(cur.split(/[，、。\s]+/).includes(text)) return;
  ta.value = cur ? `${cur.replace(/[，、。]$/,"")}，${text}` : text;
}
function confirmExamResult(){
  const v = document.getElementById("examResult"); if(!v) return;
  const sid = v.dataset.sid, type = v.dataset.type;
  const comment = (document.getElementById("examResultComment")?.value || "").trim();
  v.remove();
  examContext.studentId = sid;
  const y = window.scrollY;
  if(type === "pass") passExam(sid, comment); else failExam(sid, comment);
  requestAnimationFrame(()=>window.scrollTo(0, y));
}

/* ---------- 今天考試整理 ---------- */
function examTodayResults(cid){
  const ids = new Set(studentsByClass(cid).map(s=>s.id));
  const logs = ensureArray(state.examLogs).filter(l=>l && ids.has(l.studentId) && isSameLocalDay(l.date) && (l.type==="pass" || l.type==="fail"));
  const last = new Map();
  logs.forEach(l=>last.set(l.studentId + "|" + l.type, l));
  const passed = logs.filter(l=>l.type==="pass");
  const passIds = new Set(passed.map(l=>l.studentId));
  const failed = [...new Map(logs.filter(l=>l.type==="fail" && !passIds.has(l.studentId)).map(l=>[l.studentId, l])).values()];
  return {passed, failed};
}
function examTodayText(cid){
  const r = examTodayResults(cid);
  const name = id=>findById(state.students, id)?.name || "";
  const lines = [`【${md(today())} ${className(cid)} 升級考試】`];
  lines.push(`通過 ${r.passed.length} 人：${r.passed.map(l=>`${name(l.studentId)}（${examLevelName(l.from)}→${examLevelName(l.to)}）`).join("、") || "無"}`);
  lines.push(`未通過 ${r.failed.length} 人：${r.failed.map(l=>`${name(l.studentId)}${l.missing?.length ? `（差：${l.missing.join("、")}）` : ""}`).join("、") || "無"}`);
  return lines.join("\n");
}
async function copyExamToday(cid){
  const t = examTodayText(cid);
  try{ await navigator.clipboard.writeText(t); showToast("已複製今天的考試結果"); }
  catch(e){ prompt("複製下面的文字：", t); }
}
function renderExamToday(cid){
  const r = examTodayResults(cid);
  if(!r.passed.length && !r.failed.length) return "";
  const name = id=>findById(state.students, id)?.name || "";
  return `<section class="card col-12 exam-today">
    <div class="exam-today-head"><h3>📋 今天考試整理</h3><button type="button" class="btn exam-today-copy" onclick="copyExamToday('${escapeHtml(cid)}')">📋 複製文字</button></div>
    <div class="exam-today-line"><b>✅ 通過 ${r.passed.length} 人</b>：${r.passed.map(l=>`<span class="exam-today-name">${escapeHtml(name(l.studentId))}<small>${escapeHtml(examLevelName(l.from))}→${escapeHtml(examLevelName(l.to))}</small></span>`).join("") || "—"}</div>
    <div class="exam-today-line"><b>未通過 ${r.failed.length} 人</b>：${r.failed.map(l=>`<span class="exam-today-name">${escapeHtml(name(l.studentId))}${l.missing?.length ? `<small>差：${escapeHtml(l.missing.join("、"))}</small>` : ""}</span>`).join("") || "—"}</div>
  </section>`;
}

/* ---------- 下次上課提醒：可以重考 ---------- */
function examRetryList(cid){
  const lim = Date.now() - 45 * 86400000;
  return studentsByClass(cid).map(st=>({st, log:examLastFail(st.id)})).filter(x=>x.log && new Date(x.log.date).getTime() >= lim && !isSameLocalDay(x.log.date));
}
function examRetryReminderHtml(compact){
  const list = examRetryList(classContext.classId);
  if(!list.length) return "";
  return `<section class="${compact ? "llr-compact" : "card col-12"} exam-retry-reminder" id="examRetryReminder" role="note">
    <div class="llr-head"><span>🎓 可以重考（${list.length}）</span></div>
    <div class="exam-retry-list">${list.map(x=>`<span class="exam-retry" data-sid="${escapeHtml(x.st.id)}"><b>${escapeHtml(x.st.name)}</b>${x.log.missing?.length ? `<small>上次差：${escapeHtml(x.log.missing.join("、"))}</small>` : `<small>${escapeHtml(md(localDayOf(x.log.date)))} 沒過</small>`}</span>`).join("")}</div>
  </section>`;
}

/* ---------- 全班表格 ---------- */
function examGroups(students){
  const groups = new Map(), done = [], max = [];
  const passedToday = new Set(examTodayResults(examContext.classId).passed.map(l=>l.studentId));
  students.forEach(st=>{
    if(passedToday.has(st.id)){ done.push(st); return; }
    const next = nextLevel(st);
    if(!next){ max.push(st); return; }
    const key = levelKey(next.stageId, next.level);
    if(!groups.has(key)) groups.set(key, {key, next, list:[]});
    groups.get(key).list.push(st);
  });
  const order = t=>{ const i = stageList().findIndex(s=>s.id===t.stageId); return i * 1000 + Number(t.level); };
  return {groups:[...groups.values()].sort((a,b)=>order(a.next)-order(b.next)), done, max};
}
function examPassFilter(st, g, content){
  if(examFilter === "all") return true;
  const sum = examChecklistSummary(st.id, g.next.stageId, g.next.level, content);
  if(examFilter === "ready") return sum.pass;
  if(examFilter === "near") return sum.total > 0 && !sum.pass && sum.total - sum.checked <= 2;
  if(examFilter === "retry") return !!examLastFail(st.id);
  return true;
}
function renderExamGroup(g){
  const content = levelContent(g.next.stageId, g.next.level);
  const fields = examCheckFields(content);
  const editing = examEditKey === g.key || !fields.length;
  const shown = g.list.filter(st=>examPassFilter(st, g, content));
  const name = String(content.name || "").trim();
  const note = String(content.teacherNote || "").trim();
  const editor = editing ? `<div class="exg-editor">
      <div class="small-muted">${fields.length ? "改完直接生效（和設定中心「等級內容設定」是同一份）。" : "這個等級還沒有檢核項目，直接在這裡填（一欄一個項目，空白的不考）："}</div>
      ${state.levelFields.filter(f=>f.active !== false).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)).map(f=>`<label class="exg-edit-row"><span>${escapeHtml(f.name)}</span><input data-fid="${escapeHtml(f.id)}" value="${escapeHtml(content[f.id] || "")}" onchange="setLevelFieldContent('${g.next.stageId}',${g.next.level},'${f.id}',this.value);try{markDirty('等級內容')}catch(e){};examRerender()"></label>`).join("")}
      ${fields.length ? `<button type="button" class="btn exg-edit-done" onclick="examEditKey='';examRerender()">完成</button>` : ""}
    </div>` : "";
  const cols = `minmax(150px,1.5fr) repeat(${Math.max(1, fields.length)}, minmax(70px,1fr)) 56px minmax(190px,auto)`;
  return `<section class="card col-12 exg ${examPrivacy ? "is-private" : ""}" data-key="${escapeHtml(g.key)}">
    <div class="exg-head">
      <h3>🎯 考 ${escapeHtml(examLevelName(g.next))}${name ? `「${escapeHtml(name)}」` : ""}</h3>
      <span class="small-muted">${g.list.length} 人${shown.length !== g.list.length ? `，顯示 ${shown.length} 人` : ""}</span>
      ${fields.length && !editing ? `<button type="button" class="mat-mini exg-edit" onclick="examEditKey='${escapeHtml(g.key)}';examRerender()">✏️ 編輯項目</button>` : ""}
    </div>
    ${note ? `<div class="exam-teacher-note">📝 ${escapeHtml(note)}</div>` : ""}
    ${editor}
    ${fields.length && shown.length ? `<div class="exg-table" style="--exg-cols:${cols}">
      <div class="exg-row exg-hrow"><span>學生</span>${fields.map(f=>`<span title="${escapeHtml(content[f.id] || "")}">${escapeHtml(f.name)}</span>`).join("")}<span>進度</span><span>結果</span></div>
      ${shown.map(st=>{
        const list = state.examChecklists?.[examChecklistKey(st.id, g.next.stageId, g.next.level)] || {};
        const sum = examChecklistSummary(st.id, g.next.stageId, g.next.level, content);
        const fail = examLastFail(st.id);
        const focus = st.id === examContext.studentId;
        const masked = examPrivacy && !focus;
        return `<div class="exg-row ${focus ? "is-focus" : ""} ${masked ? "is-masked" : ""} ${sum.pass ? "is-ready" : ""}" data-sid="${escapeHtml(st.id)}">
          <button type="button" class="exg-name" onclick="examFocus('${escapeHtml(st.id)}')">${masked ? `<b>${escapeHtml(seatOf(st, examContext.classId) || "")} ●●●</b>` : `<b>${escapeHtml(seatOf(st, examContext.classId) ? seatOf(st, examContext.classId) + " " : "")}${escapeHtml(st.name)}</b><small>${escapeHtml(displayLevelPlain(st))}</small>${fail ? `<small class="exg-fail">上次差：${escapeHtml((fail.missing || []).join("、") || "（沒記）")}</small>` : ""}`}</button>
          ${fields.map(f=>`<button type="button" class="exg-cell ${list[f.id] ? "on" : ""}" data-fid="${escapeHtml(f.id)}" ${masked ? "disabled" : ""} aria-pressed="${!!list[f.id]}" aria-label="${escapeHtml(f.name)}" onclick="examToggleCell('${escapeHtml(st.id)}','${g.next.stageId}',${g.next.level},'${escapeHtml(f.id)}')"><span class="exg-fname">${escapeHtml(f.name)}</span><span class="exg-mark">${masked ? "" : list[f.id] ? "✓" : ""}</span></button>`).join("")}
          <span class="exg-prog">${masked ? "" : `${sum.checked}/${sum.total}`}</span>
          <span class="exg-acts">${masked ? "" : `<button type="button" class="mat-mini exg-all" onclick="examCheckAll('${escapeHtml(st.id)}','${g.next.stageId}',${g.next.level})">${sum.pass ? "全清" : "全勾"}</button><button type="button" class="btn primary exg-pass" ${sum.pass ? "" : "disabled"} onclick="openExamResult('${escapeHtml(st.id)}','pass')">✅ 通過</button><button type="button" class="btn exg-fail-btn" onclick="openExamResult('${escapeHtml(st.id)}','fail')">未通過</button>`}</span>
        </div>`;
      }).join("")}
    </div>` : fields.length ? `<div class="small-muted">沒有符合篩選的學生。</div>` : ""}
  </section>`;
}
function renderExamClassView(students){
  const {groups, done, max} = examGroups(students);
  return `${renderExamToday(examContext.classId)}
    ${groups.length ? groups.map(renderExamGroup).join("") : `<section class="card col-12"><div class="note">這班沒有要考的學生。</div></section>`}
    ${done.length || max.length ? `<section class="card col-12 exam-rest small-muted">${done.length ? `✅ 今天已升級：${escapeHtml(done.map(s=>s.name).join("、"))}（明天才會再出現在表格裡）` : ""}${done.length && max.length ? "<br>" : ""}${max.length ? `已達最高等級：${escapeHtml(max.map(s=>s.name).join("、"))}` : ""}</section>` : ""}`;
}
function renderExamTopBar(){
  return `<section class="card col-12 exam-top">
    <div class="exam-top-row">
      <select aria-label="學校" onchange="examContext.schoolId=this.value; examContext.classId=null; examContext.studentId=null; render()">${optionList(activeSchools(),examContext.schoolId)}</select>
      <select aria-label="課程單位" onchange="examContext.classId=this.value; examContext.studentId=null; render()">${optionList(classesBySchool(examContext.schoolId),examContext.classId)}</select>
      <span class="mat-status exam-view" role="group" aria-label="考試方式">
        <button type="button" class="mat-st ${examView==="class" ? "on" : ""}" data-view="class" onclick="setExamView('class')">📋 全班表格</button>
        <button type="button" class="mat-st ${examView==="single" ? "on" : ""}" data-view="single" onclick="setExamView('single')">👤 一位一位</button>
      </span>
    </div>
    ${examView==="class" ? `<div class="exam-top-row">
      <span class="prog-filters exam-filters">${EXAM_FILTERS.map(f=>`<button type="button" class="prog-filter ${examFilter===f.id ? "on" : ""}" data-f="${f.id}" onclick="examFilter='${f.id}';examRerender()">${f.name}</button>`).join("")}</span>
      <label class="exam-privacy"><input type="checkbox" ${examPrivacy ? "checked" : ""} onchange="examPrivacy=this.checked;examRerender()"> 👁 投影時只顯示目前這位</label>
      ${examPrivacy ? `<span class="exam-privacy-nav"><button type="button" class="btn exam-prev" onclick="examFocusNext(-1)">◀ 上一位</button><button type="button" class="btn exam-next2" onclick="examFocusNext(1)">下一位 ▶</button></span>` : ""}
    </div>` : ""}
  </section>`;
}

/* =========================================================
   2026-12-05 上課介面整理
   - 下課問卷：取代「下課前記一下」，一頁一題、可以跳過，隨時可以按「完成並結束課堂」
     流程做到哪 → 發了什麼 → 表現特別好（寫進成長日誌）→ 需要關心（預設收起來，投影時學生看不到）→ 回家功課 → 課堂備註
   - 需要關心的老師紀錄 state.careNotes：[{id, studentId, classId, termId, date, reason, note, at}]，列在統計排行「需要關心」
   - 開始上課左欄：只留流程和進度，其他收進「⚙️」
   - 課程紀錄分頁：今天 → 本週 → 課綱 → 成長亮點，每區可以收合；模式模板收起來
   ========================================================= */
const ECQ_STEPS = [
  {id:"flow", name:"流程"},
  {id:"mats", name:"發了什麼"},
  {id:"good", name:"表現好"},
  {id:"care", name:"需要關心"},
  {id:"hw", name:"回家功課"},
  {id:"note", name:"備註"}
];
const ECQ_GOOD_PHRASES = ["很專心","進步很多","主動幫忙同學","吹得很穩","節奏很準","勇敢上台示範"];
const ECQ_CARE_REASONS = ["沒帶樂器／譜","不專心","情緒不穩","身體不舒服","和同學衝突","進度落後","其他"];
let ecq = null;
function ecqReset(){ ecq = {step:0, good:[], goodType:"", goodDone:[], careOpen:false, care:[], careReason:"", careDone:0}; }
function ecqStudents(){
  const list = typeof btClassStudents === "function" ? btClassStudents() : studentsByClass(classContext.classId);
  const here = list.filter(st=>["present","late"].includes(attendanceStatus(st.id, classContext.classId, classContext.date)));
  return here.length ? here : list;
}
function ecqGo(i){ if(!ecq) ecqReset(); ecq.step = Math.max(0, Math.min(ECQ_STEPS.length - 1, i)); renderEndClassPrompt(); }
function ecqSetTask(i, status){
  const tasks = st106Tasks(); if(!tasks[i]) return;
  tasks[i].status = status; tasks[i].done = status === "done";
  try{ st106SyncCarryTasks(); }catch(e){}
  try{ saveState(); }catch(e){}
  renderEndClassPrompt();
}
function ecqAllDone(){
  st106Tasks().forEach(t=>{ if(t.status !== "carry"){ t.status = "done"; t.done = true; } });
  try{ st106SyncCarryTasks(); }catch(e){}
  try{ saveState(); }catch(e){}
  renderEndClassPrompt();
}
function ecqToggle(list, sid){ const i = ecq[list].indexOf(sid); if(i < 0) ecq[list].push(sid); else ecq[list].splice(i, 1); renderEndClassPrompt(); }
function ecqGoodTypes(){ try{ return st106GrowthTypes(); }catch(e){ return growthTypes(); } }
function ecqSaveGood(){
  if(!ecq.good.length) return alert("先點要記的同學。");
  const types = ecqGoodTypes();
  const t = types.find(x=>x.id===ecq.goodType) || types[0];
  const text = (document.getElementById("ecGoodText")?.value || "").trim() || t?.defaultFeedback || "今天表現很好";
  const xp = Number(t?.defaultXp || t?.xp || 10);
  const names = [];
  ecq.good.forEach(sid=>{ addGrowthLog(sid, t?.id, xp, text); names.push(findById(state.students, sid)?.name || ""); });
  ecq.goodDone.push({names, type:t?.name || "", text, xp});
  ecq.good = [];
  const ta = document.getElementById("ecGoodText"); if(ta) ta.value = "";
  renderEndClassPrompt();
  showToast(`已記 ${names.length} 位：${t?.name || ""} +${xp} XP`);
}
function ecqSaveCare(){
  if(!ecq.care.length) return alert("先點要記的同學。");
  const note = (document.getElementById("ecCareText")?.value || "").trim();
  if(!ecq.careReason && !note) return alert("選一個原因，或寫一句話。");
  state.careNotes = ensureArray(state.careNotes);
  const day = iso8601Date(classContext.date);
  ecq.care.forEach(sid=>state.careNotes.push({id:makeId(), studentId:sid, classId:classContext.classId, termId:classContext.termId || currentAcademicTermId(day), date:day, reason:ecq.careReason, note, at:new Date().toISOString()}));
  ecq.careDone += ecq.care.length;
  ecq.care = []; ecq.careReason = ""; ecq.careOpen = false;
  const ta = document.getElementById("ecCareText"); if(ta) ta.value = "";
  try{ markDirty("需要關心"); }catch(e){}
  saveState();
  renderEndClassPrompt();
}
function careNotesOf(studentIds, termId){
  const ids = new Set(studentIds);
  return ensureArray(state.careNotes).filter(x=>x && ids.has(x.studentId) && (!termId || (x.termId || currentAcademicTermId(x.date)) === termId));
}
function ecqStepDone(id){
  if(!ecq) return false;
  if(id === "flow") return st106Tasks().some(t=>t.status !== "pending");
  if(id === "mats"){ const date = iso8601Date(classContext.date); return materialsOfClass(classContext.classId, "").some(m=>iso8601Date(m.date)===date && m.status!=="prepared") || lessonImagesFor(classContext.classId, date).length > 0; }
  if(id === "good") return ecq.goodDone.length > 0;
  if(id === "care") return ecq.careDone > 0;
  if(id === "hw") return !!String(document.getElementById("endClassHomework")?.value ?? document.getElementById("endClassPrompt")?.dataset.hw ?? "").trim();
  if(id === "note") return !!String(document.getElementById("ecNote")?.value ?? document.getElementById("endClassPrompt")?.dataset.note ?? "").trim();
  return false;
}

/* ---------- 各題 ---------- */
function ecqFlowHtml(){
  const tasks = st106Tasks();
  if(!tasks.length) return `<div class="small-muted">今天沒有排流程。</div>`;
  const opts = [["done","✓ 完成"],["carry","↷ 下次接著做"],["pending","○ 沒做"]];
  return `<div class="ecq-tasks">${tasks.map((t,i)=>`<div class="ecq-task" data-i="${i}"><span class="ecq-task-title">${escapeHtml(t.title)}</span>
      <span class="mat-status">${opts.map(([st,label])=>`<button type="button" class="mat-st ${t.status===st ? "on" : ""}" data-st="${st}" onclick="ecqSetTask(${i},'${st}')">${label}</button>`).join("")}</span></div>`).join("")}</div>
    <div class="ecq-row"><button type="button" class="mat-mini ecq-alldone" onclick="ecqAllDone()">全部完成</button><span class="small-muted">「下次接著做」的會出現在下次上課的流程提醒。</span></div>`;
}
function ecqMatsHtml(){
  const v = document.getElementById("endClassPrompt");
  const cid = classContext.classId, date = iso8601Date(classContext.date);
  const imgs = sheetImagesFor(cid, date);
  const matTyped = v?.querySelector("#ecMatTitle")?.value || "";
  const mats = materialsOfClass(cid, "").filter(m=>iso8601Date(m.date)===date && m.status!=="prepared");
  const prepared = preparedMaterials(cid);
  const sug = materialTitleSuggestions(ecMatType);
  return `<div class="ec-sec ec-mats">
      ${prepared.length ? `<div class="ec-prep"><span class="small-muted">🖨️ 印好還沒發：</span>${prepared.map(m=>`<span class="mat-prep" data-mid="${escapeHtml(m.id)}">${materialType(m.type).icon} ${escapeHtml(materialLine(m))}<button type="button" class="mat-give" onclick="giveMaterialToday('${escapeHtml(m.id)}')">今天發了 ✓</button></span>`).join("")}</div>` : ""}
      ${mats.length ? `<div class="ec-mat-list">${mats.map(m=>`<span class="ec-mat" data-mid="${escapeHtml(m.id)}">${materialType(m.type).icon} ${escapeHtml(materialLine(m))}<span class="mat-tag mat-tag-${escapeHtml(m.status)}">${escapeHtml(materialStatus(m.status).name)}</span></span>`).join("")}</div>` : ""}
      <div class="ec-mat-add">
        <span class="ec-mat-types" role="group" aria-label="種類">${MATERIAL_TYPES.map(t=>`<button type="button" class="mat-type ${ecMatType===t.id ? "on" : ""}" data-type="${t.id}" onclick="ecSetMatType('${t.id}')">${t.icon} ${t.name}</button>`).join("")}</span>
        <div class="ec-row">
          <input id="ecMatTitle" list="ecMatTitleList" value="${escapeHtml(matTyped)}" placeholder="${matPlaceholder(ecMatType)}" onkeydown="if(event.key==='Enter'){event.preventDefault()}">
          <datalist id="ecMatTitleList">${sug.map(t=>`<option value="${escapeHtml(t)}"></option>`).join("")}</datalist>
          <button type="button" class="btn ec-mat-go" onclick="ecAddMaterial()">＋ 記錄</button>
        </div>
      </div>
      <div class="ec-row">
        <label class="btn primary lesson-image-add ${lessonImageUploading ? "is-busy" : ""}">
          ${lessonImageConverting ? "PDF 轉換中…" : lessonImageUploading ? `上傳中…（${lessonImageUploading}）` : "📷 記錄＋照片"}
          <input type="file" accept="image/*,application/pdf,.pdf" multiple hidden onchange="ecAddWithPhotos(this.files); this.value=''">
        </label>
        <span class="ec-count">${imgs.length ? `還沒取名的照片 ${imgs.length} 張（到「班級進度」取名）` : "先打名稱再按 📷，照片會跟著那一份"}</span>
      </div>
      ${imgs.length ? `<div class="llr-thumbs">${imgs.map(x=>`<button type="button" class="llr-thumb" onclick="openLessonImage('${x.id}')"><img ${cachedImgAttrs(x.url,{lazy:true,lessonDate:x.date||""})} alt=""></button>`).join("")}</div>` : ""}
    </div>`;
}
function ecqGoodHtml(){
  const list = ecqStudents(), types = ecqGoodTypes();
  if(!ecq.goodType && types[0]) ecq.goodType = types[0].id;
  const typed = document.getElementById("ecGoodText")?.value || "";
  return `<div class="ecq-stus">${list.map(st=>`<button type="button" class="ecq-stu ${ecq.good.includes(st.id) ? "on" : ""}" data-sid="${escapeHtml(st.id)}" onclick="ecqToggle('good','${escapeHtml(st.id)}')">${escapeHtml(seatOf(st) ? seatOf(st) + " " : "")}${escapeHtml(st.name)}</button>`).join("")}</div>
    <div class="ecq-row ecq-gtypes">${types.map(t=>`<button type="button" class="mat-type ${ecq.goodType===t.id ? "on" : ""}" data-type="${escapeHtml(t.id)}" onclick="ecq.goodType='${escapeHtml(t.id)}';renderEndClassPrompt()">${escapeHtml(t.name)} +${Number(t.defaultXp || t.xp || 10)}</button>`).join("")}</div>
    <div class="exr-phrases">${ECQ_GOOD_PHRASES.map(p=>`<button type="button" class="mat-mini ecq-phrase" onclick="examAddPhrase('ecGoodText', this.textContent)">${escapeHtml(p)}</button>`).join("")}</div>
    <div class="ec-row"><input id="ecGoodText" value="${escapeHtml(typed)}" placeholder="一句話（可以空白）"><button type="button" class="btn primary ecq-good-go" onclick="ecqSaveGood()">記下來${ecq.good.length ? `（${ecq.good.length} 位）` : ""}</button></div>
    ${ecq.goodDone.length ? `<div class="ecq-done">${ecq.goodDone.map(x=>`<div>✓ ${escapeHtml(x.names.join("、"))}：${escapeHtml(x.type)} +${x.xp}（${escapeHtml(x.text)}）</div>`).join("")}</div>` : `<div class="small-muted">點同學（可以點好幾位）→ 選種類 → 記下來，會寫進成長日誌、加 XP。沒有就跳過。</div>`}`;
}
function ecqCareHtml(){
  if(!ecq.careOpen) return `<div class="ecq-care-closed"><button type="button" class="btn ecq-care-open" onclick="ecq.careOpen=true;renderEndClassPrompt()">👁 點開來記</button>
      <div class="small-muted">平常收起來：投影時學生會看到畫面。${ecq.careDone ? `這堂已記 ${ecq.careDone} 筆。` : ""}記下來的會列在「統計排行 → 需要關心」。</div></div>`;
  const list = ecqStudents();
  const typed = document.getElementById("ecCareText")?.value || "";
  return `<div class="ecq-stus">${list.map(st=>`<button type="button" class="ecq-stu ecq-care-stu ${ecq.care.includes(st.id) ? "on" : ""}" data-sid="${escapeHtml(st.id)}" onclick="ecqToggle('care','${escapeHtml(st.id)}')">${escapeHtml(seatOf(st) ? seatOf(st) + " " : "")}${escapeHtml(st.name)}</button>`).join("")}</div>
    <div class="ecq-row">${ECQ_CARE_REASONS.map(r=>`<button type="button" class="mat-type ecq-reason ${ecq.careReason===r ? "on" : ""}" onclick="ecq.careReason=(ecq.careReason==='${r}'?'':'${r}');renderEndClassPrompt()">${escapeHtml(r)}</button>`).join("")}</div>
    <div class="ec-row"><input id="ecCareText" value="${escapeHtml(typed)}" placeholder="補充一句（可以空白）"><button type="button" class="btn primary ecq-care-go" onclick="ecqSaveCare()">記下來</button></div>
    <div class="ecq-row"><button type="button" class="mat-mini ecq-care-close" onclick="ecq.careOpen=false;ecq.care=[];renderEndClassPrompt()">收起來</button></div>`;
}
function ecqHwHtml(hw){
  const v = document.getElementById("endClassPrompt");
  const info = lastLessonInfo(classContext.classId, classContext.date);
  const prev = info?.homework || "";
  return `<div class="ec-sec"><textarea id="endClassHomework" placeholder="例如：長音4拍每天3次（沒有就空著）">${escapeHtml(hw)}</textarea>
    ${prev ? `<div class="ecq-row"><button type="button" class="mat-mini ecq-hw-prev" onclick="document.getElementById('endClassHomework').value=${escapeHtml(JSON.stringify(prev))}">同上次：${escapeHtml(prev.length > 24 ? prev.slice(0,24) + "…" : prev)}</button></div>` : ""}
    <div class="small-muted">下次上這個班時，會出現在最上方的提醒裡。</div></div>`;
}
function ecqNoteHtml(note){
  return `<div class="ec-sec"><textarea id="ecNote" placeholder="例如：今天節奏反應很好，但合奏速度還不穩。（可以空白）">${escapeHtml(note)}</textarea>
    <div class="small-muted">和「開始上課」左邊、課程紀錄的「課堂備註」是同一份。</div></div>`;
}

/* ---------- 開始上課左欄、課程紀錄分頁：畫面重畫後整理（不改原本各模組的畫法） ---------- */
const SC_MORE_SEL = [".st120-task-attr-picker", ".st120-quest-box", ".st106-time-row", ".st106-hint", ".st106-help", ".st107-toolbar", ".st106-note-box"];
const LC_ORDER = ["lessonTodayFlowCard", "lessonWeeklyPlanCard", "lessonFixedCurriculumCard", "lessonGrowthHighlightsCard"];
const LC_DEFAULT_FOLD = {lessonGrowthHighlightsCard:true};
function lcFolds(){ try{ return JSON.parse(localStorage.getItem("bt_lc_folds") || "{}"); }catch(e){ return {}; } }
function lcFolded(id){ const f = lcFolds(); return id in f ? !!f[id] : !!LC_DEFAULT_FOLD[id]; }
function lcSetFold(id, on){ const f = lcFolds(); f[id] = !!on; try{ localStorage.setItem("bt_lc_folds", JSON.stringify(f)); }catch(e){} }
function tidyStartLeft(){
  const panel = document.querySelector(".v1529-left .v1529-panel");
  if(!panel) return;
  const nodes = SC_MORE_SEL.map(s=>panel.querySelector(":scope > " + s)).filter(Boolean);
  if(!nodes.length) return;
  let box = panel.querySelector(":scope > details.sc-more");
  if(!box){
    box = document.createElement("details");
    box.className = "sc-more";
    try{ box.open = localStorage.getItem("bt_sc_more") === "1"; }catch(e){}
    box.innerHTML = `<summary>⚙️ 時間、任務屬性、投影、備註</summary>`;
    box.addEventListener("toggle", ()=>{ try{ localStorage.setItem("bt_sc_more", box.open ? "1" : "0"); }catch(e){} });
    panel.appendChild(box);
  }
  nodes.forEach(n=>box.appendChild(n));
}
function tidyLessonCards(){
  const first = document.getElementById("lessonTodayFlowCard");
  const board = first?.parentElement;
  if(!board) return;
  const cards = LC_ORDER.map(id=>document.getElementById(id)).filter(c=>c && c.parentElement === board);
  const now = [...board.children].filter(c=>cards.includes(c));
  if(now.some((c,i)=>c !== cards[i])){
    /* 用暫時的標記當定位點（拿卡片自己當定位點會越排越亂、一直重排） */
    const mark = document.createComment("lc");
    board.insertBefore(mark, now[0]);
    cards.forEach(c=>board.insertBefore(c, mark));
    mark.remove();
  }
  cards.forEach(card=>{
    const h = card.querySelector(":scope > h3");
    if(!h) return;
    if(!card.dataset.fold){
      card.dataset.fold = "1";
      card.classList.add("lc-fold");
      h.setAttribute("role", "button"); h.tabIndex = 0;
      const toggle = ()=>{ const on = !card.classList.contains("is-folded"); card.classList.toggle("is-folded", on); lcSetFold(card.id, on); };
      h.addEventListener("click", toggle);
      h.addEventListener("keydown", e=>{ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); toggle(); } });
      card.classList.toggle("is-folded", lcFolded(card.id));
    }
  });
  const mode = document.getElementById("lessonWeeklyModeTemplate")?.closest(".lesson-core-field");
  if(mode && !mode.closest("details.lc-mode")){
    const d = document.createElement("details");
    d.className = "lc-mode";
    d.innerHTML = `<summary>🎛️ 模式模板（臨時表演、比賽，跳離課綱用）</summary>`;
    mode.parentElement.insertBefore(d, mode);
    d.appendChild(mode);
  }
}
(function watchTidy(){
  let queued = false;
  const run = ()=>{ queued = false; try{ tidyStartLeft(); }catch(e){ console.warn(e); } try{ tidyLessonCards(); }catch(e){ console.warn(e); } };
  const obs = new MutationObserver(()=>{ if(!queued){ queued = true; queueMicrotask(run); } });
  const go = ()=>{ const app = document.getElementById("app"); if(app) obs.observe(app, {childList:true, subtree:true}); else setTimeout(go, 200); };
  go();
})();

function iso8601Date(d){
  const m = String(d || "").match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}` : today();
}
function refreshLessonImages(){
  try{ if(document.getElementById("endClassPrompt")) renderEndClassPrompt(); }catch(e){}
  const box = document.getElementById("lessonImagesCard");
  if(!box){
    const strip = document.getElementById("lessonProgressStrip");
    if(strip) strip.outerHTML = lessonProgressStripHtml();
    return;
  }
  /* 在班級進度頁：整頁重畫（每堂紀錄、數字一起更新）；正在打字時只換照片區，不打斷 */
  const a = document.activeElement;
  if(box.closest(".progress-wrap") && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))){ renderClassroomBodyKeepScroll(); return; }
  const open = box.querySelector(".lesson-image-earlier")?.open;
  box.innerHTML = lessonImagesHtml();
  if(open){ const d = box.querySelector(".lesson-image-earlier"); if(d) d.open = true; }
}
async function addLessonImages(files, opts={}){
  const list = [...(files || [])].filter(f=>isPdfFile(f) || /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name || ""));
  if(!list.length) return;
  /* opts：materialId 掛在班級進度的某一項、date 那一項的日期、caption 圖片的預設說明 */
  const cid = classContext.classId, sid = classContext.schoolId, date = opts.date || iso8601Date(classContext.date);
  if(!cid) return alert("請先選擇班級。");
  if(navigator.onLine === false) return alert("目前沒有網路，照片和 PDF 要連上網路才能上傳。");
  const failed = [], notes = [];
  /* 先把 PDF 轉成頁面圖片，再一張一張上傳 */
  const jobs = [];
  const pdfs = list.filter(isPdfFile);
  if(pdfs.length){ lessonImageConverting++; refreshLessonImages(); }
  for(const f of list){
    if(!isPdfFile(f)){ jobs.push({file:f, caption:opts.caption || "", label:f.name || "圖片"}); continue; }
    try{
      const {pages,total} = await pdfToImageFiles(f);
      if(!pages.length) throw new Error("PDF 沒有頁面");
      pages.forEach(p=>jobs.push({file:p.file, caption:p.caption, label:p.caption}));
      if(total > pages.length) notes.push(`「${f.name}」有 ${total} 頁，只加入前 ${pages.length} 頁。`);
    }catch(e){ console.warn("pdf convert failed",e); failed.push(f.name || "PDF"); }
  }
  if(pdfs.length){ lessonImageConverting--; refreshLessonImages(); }
  let ok = 0;
  lessonImageUploading += jobs.length; refreshLessonImages();
  for(const j of jobs){
    try{
      const url = await uploadImageToImgBB(j.file, LESSON_IMAGE_MAX, .82);
      if(!url) throw new Error("沒有拿到圖片網址");
      state.lessonImages = lessonImagesList();
      state.lessonImages.push({id:makeId(), classId:cid, schoolId:sid, date, url, caption:j.caption, at:new Date().toISOString(), ...(opts.materialId ? {materialId:opts.materialId} : {})});
      ok++;
      saveState();
    }catch(e){ console.warn("lesson image upload failed",e); failed.push(j.label); }
    finally{ lessonImageUploading--; refreshLessonImages(); }
  }
  if(ok){ try{ markDirty("課堂照片"); }catch(e){} showToast?.(`已加入 ${ok} 張，可以在下面寫一句說明`); }
  if(failed.length || notes.length) alert([
    failed.length ? `有 ${failed.length} 個沒有上傳成功：${failed.join("、")}\n請確認網路後再試一次。` : "",
    ...notes
  ].filter(Boolean).join("\n\n"));
  if(ok) setTimeout(()=>{ const inputs = document.querySelectorAll("#lessonImagesCard .lesson-image-caption"); inputs[inputs.length-1]?.focus(); },50);
}
let lessonImageCaptionTimer = null;
function setLessonImageCaption(id,value){
  const x = findById(lessonImagesList(),id); if(!x) return;
  x.caption = value;
  syncStatus.dirty = true;
  clearTimeout(lessonImageCaptionTimer);
  lessonImageCaptionTimer = setTimeout(()=>{ saveState(); try{ markDirty("課堂照片說明"); }catch(e){} },500);
}
function deleteLessonImage(id){
  const x = findById(lessonImagesList(),id); if(!x) return;
  if(!confirm(`刪除這張照片？\n${className(x.classId)}｜${x.date}${x.caption ? `｜${x.caption}` : ""}`)) return;
  state.lessonImages = lessonImagesList().filter(i=>i.id!==id);
  saveState(); try{ markDirty("刪除課堂照片"); }catch(e){}
  closeLessonImage();
  /* 其他地方的縮圖（上一堂提醒、紀錄旁的小圖）先拿掉；班級進度頁會整頁重畫 */
  document.querySelectorAll(`[onclick="openLessonImage('${id}')"]`).forEach(b=>b.remove());
  refreshLessonImages();
}
function openLessonImage(id){
  const x = findById(lessonImagesList(),id); if(!x) return;
  closeLessonImage();
  const v = document.createElement("div");
  v.id = "lessonImageViewer";
  v.innerHTML = `<div class="liv-bar"><span>${escapeHtml(className(x.classId))}｜${escapeHtml(x.date)}${x.caption ? `｜${escapeHtml(x.caption)}` : ""}</span><a class="btn" href="${escapeHtml(x.url)}" target="_blank" rel="noopener">開原圖</a><button type="button" class="btn liv-del" onclick="deleteLessonImage('${x.id}')">🗑 刪除這張</button><button type="button" class="btn" onclick="closeLessonImage()">✕ 關閉</button></div><img ${cachedImgAttrs(x.url,{lessonDate:x.date||""})} alt="${escapeHtml(x.caption || "課堂照片")}">`;
  v.addEventListener("click", e=>{ if(e.target === v || e.target.tagName === "IMG") closeLessonImage(); });
  document.body.appendChild(v);
}
function closeLessonImage(){ document.getElementById("lessonImageViewer")?.remove(); }
document.addEventListener("keydown", e=>{ if(e.key === "Escape") closeLessonImage(); });


/* Backward-compatible aliases */

/* =========================================================
   7. EXAM
   ========================================================= */
/* =========================================================
   考試成績（2026-11-23）
   ---------------------------------------------------------
   - 考試清單 state.scoreExams：依「學期＋學校」，同校各課程單位共用
   - 成績 state.scoreRecords：依「考試＋課程單位＋學生」，各課程單位分開
   - 每次考試有兩項：written 紙筆（評量）、practical 第二項，0～100
     第二項依課程單位設定為「排笛術科」或「平時成績」（class.scoreSecondKind），資料欄位都是 practical
   - 發點數：規則 state.scoreBonusRules，已發紀錄 state.scoreBonusAwards（考試＋課程單位＋學生）
   - 沒填的不列入排名；同分同名次，下一名跳號（1、1、3）
   - 狀態 record.mark：absent 缺考（不列入排名、分數保留但不採計）、makeup 補考（照常計分，標「補」）
   - 匯出 CSV（Excel 可開）、列印、和上一次考試比較的進步名單
   ========================================================= */
let scoreSettingsOpen = false;
let scoreShowSubRanks = (()=>{ try{ return localStorage.getItem("bt_score_sub_ranks") === "1"; }catch(e){ return false; } })();
function scoreToggleSubRanks(on){
  scoreShowSubRanks = !!on;
  try{ localStorage.setItem("bt_score_sub_ranks", on ? "1" : "0"); }catch(e){}
  render();
}
let scoreContext = {
  termId:currentAcademicTermId(),
  schoolId:null,
  classId:null,
  examId:null,   // "summary" = 學期總表
  sort:"seat"
};
const SCORE_SECOND_KINDS = {practical:"排笛術科", regular:"平時成績"};
function scoreSecondKind(){
  return findById(state.classes,scoreContext.classId)?.scoreSecondKind === "regular" ? "regular" : "practical";
}
function scoreSecondLabel(){ return SCORE_SECOND_KINDS[scoreSecondKind()]; }
function scoreSecondShort(){ return scoreSecondKind() === "regular" ? "平時" : "術科"; }
function scoreFieldLabel(field){ return field === "written" ? "紙筆測驗" : field === "extra" ? (gradeItemName(gradeExtraItem(scoreContext.classId)) || "第三項") : scoreSecondLabel(); }

function scoreSetSecondKind(kind){
  const cls = findById(state.classes,scoreContext.classId);
  if(!cls || !SCORE_SECOND_KINDS[kind]) return;
  cls.scoreSecondKind = kind;
  scoreSaveNow();
  render();
}

function scoreEnsure(){
  state.scoreExams = ensureArray(state.scoreExams);
  state.scoreRecords = ensureArray(state.scoreRecords);
  state.scoreBonusAwards = ensureArray(state.scoreBonusAwards);
  state.scoreBonusRules = scoreBonusRules();

  if(!activeTerms().some(t=>t.id===scoreContext.termId)) scoreContext.termId = currentAcademicTermId();
  const schools = activeSchools();
  if(!schools.some(s=>s.id===scoreContext.schoolId)){
    scoreContext.schoolId = (schools.find(s=>s.id===classContext.schoolId) || schools[0])?.id || null;
    scoreContext.classId = null;
  }
  const classes = classesBySchool(scoreContext.schoolId);
  if(!classes.some(c=>c.id===scoreContext.classId)){
    scoreContext.classId = (classes.find(c=>c.id===classContext.classId) || classes[0])?.id || null;
  }
  const exams = scoreExamList();
  if(scoreContext.examId !== "summary" && !exams.some(e=>e.id===scoreContext.examId)){
    scoreContext.examId = exams[0]?.id || null;
  }
}

function scoreExamList(){
  return ensureArray(state.scoreExams)
    .filter(e=>e.termId===scoreContext.termId && e.schoolId===scoreContext.schoolId)
    .sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
}

function scoreRecord(examId,studentId){
  return ensureArray(state.scoreRecords).find(r=>r.examId===examId && r.classId===scoreContext.classId && r.studentId===studentId);
}

function scoreValue(examId,studentId,field){
  const v = scoreRecord(examId,studentId)?.[field];
  return typeof v === "number" ? v : null;
}

const SCORE_MARKS = {absent:"缺考", makeup:"補考"};
function scoreMark(examId,studentId){
  const m = scoreRecord(examId,studentId)?.mark;
  return SCORE_MARKS[m] ? m : "";
}
function scoreSetMark(examId,studentId,mark){
  let rec = scoreRecord(examId,studentId);
  if(!rec){
    if(!mark) return;
    rec = {examId, classId:scoreContext.classId, studentId, written:null, practical:null};
    state.scoreRecords.push(rec);
  }
  if(SCORE_MARKS[mark]) rec.mark = mark; else delete rec.mark;
  rec.updatedAt = localDateTimeString();
  scoreSaveNow();
  render();
}

function scoreSet(examId,studentId,field,value){
  let rec = scoreRecord(examId,studentId);
  if(!rec){
    if(value === null) return;
    rec = {examId, classId:scoreContext.classId, studentId, written:null, practical:null};
    state.scoreRecords.push(rec);
  }
  rec[field] = value;
  rec.updatedAt = localDateTimeString();
  scoreSaveSoon();
}

/* 打字時先改記憶體，停手後再存，避免每個字都寫整份資料 */
let scoreSaveTimer = null;
function scoreSaveNow(){
  clearTimeout(scoreSaveTimer);
  scoreSaveTimer = null;
  try{ saveState(); }catch(e){ console.warn("score saveState failed",e); }
  try{ markDirty("考試成績"); }catch(e){ console.warn("score markDirty failed",e); }
}
function scoreSaveSoon(){
  syncStatus.dirty = true;
  clearTimeout(scoreSaveTimer);
  scoreSaveTimer = setTimeout(scoreSaveNow,400);
}
window.addEventListener("pagehide",()=>{ if(scoreSaveTimer) scoreSaveNow(); });
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden" && scoreSaveTimer) scoreSaveNow(); });

/* 空白 → null；0～100 → 數字（最多一位小數）；其他 → undefined（不合法） */
function scoreParse(text){
  const s = String(text ?? "").normalize("NFKC").trim();
  if(!s) return null;
  if(!/^\d{1,3}(\.\d)?$/.test(s)) return undefined;
  const n = Number(s);
  return n <= 100 ? n : undefined;
}

function scoreRound(n){ return Math.round((n + Number.EPSILON) * 10) / 10; }

function scoreWeight(exam){
  const w = Number(exam?.writtenWeight);
  return exam?.writtenWeight != null && w >= 0 && w <= 100 ? w : 50;
}

/* 占比 0% 的項目不必填也能算總分 */
function scoreTotal(exam,written,practical){
  const w = scoreWeight(exam);
  if((w > 0 && written === null) || (w < 100 && practical === null)) return null;
  return scoreRound(((written ?? 0) * w + (practical ?? 0) * (100 - w)) / 100);
}

function scoreAverage(values){
  const list = values.filter(v=>v !== null);
  return list.length ? scoreRound(list.reduce((a,b)=>a+b,0) / list.length) : null;
}

function scoreAddRanks(rows,key){
  const list = rows.map(r=>r[key]).filter(v=>v !== null);
  rows.forEach(r=>{ r[key+"Rank"] = r[key] === null ? null : list.filter(v=>v > r[key]).length + 1; });
}

function scoreExamRows(exam){
  const rows = studentsByClass(scoreContext.classId).map(student=>{
    const mark = scoreMark(exam.id,student.id);
    /* 缺考：分數保留在紀錄裡（取消缺考就回來），但不採計 */
    const written = mark === "absent" ? null : scoreValue(exam.id,student.id,"written");
    const practical = mark === "absent" ? null : scoreValue(exam.id,student.id,"practical");
    return {student, mark, written, practical, total:scoreTotal(exam,written,practical)};
  });
  ["written","practical","total"].forEach(k=>scoreAddRanks(rows,k));
  return rows;
}

/* 學期總表：只算這個課程單位已開始登記的考試；缺任何一次就不列入該項排名 */
function scoreSummaryRows(){
  const perExam = scoreExamList().map(exam=>({exam, rows:scoreExamRows(exam)}));
  const students = studentsByClass(scoreContext.classId);
  const rows = students.map((student,i)=>{
    const row = {student, cells:perExam.map(x=>x.rows[i])};
    ["written","practical","total"].forEach(k=>{
      const started = perExam.filter(x=>x.rows.some(r=>r[k] !== null));
      const values = started.map(x=>x.rows[i][k]);
      row[k+"Avg"] = scoreAverage(values);
      row[k] = values.length && values.every(v=>v !== null) ? row[k+"Avg"] : null;
    });
    return row;
  });
  ["written","practical","total"].forEach(k=>scoreAddRanks(rows,k));
  return {perExam, rows};
}

function scoreSorted(rows){
  const k = scoreContext.sort;
  if(k === "seat") return rows;
  return rows.slice().sort((a,b)=>(a[k+"Rank"] ?? 9999) - (b[k+"Rank"] ?? 9999));
}

function scoreText(v){ return v === null ? "－" : String(v); }
function scoreRankText(rank){
  if(rank === null) return "－";
  return ({1:"🥇 ",2:"🥈 ",3:"🥉 "}[rank] || "") + rank;
}

function scoreStatsText(rows,key){
  const list = rows.map(r=>r[key]).filter(v=>v !== null);
  const absent = rows.filter(r=>r.mark === "absent").length;
  const tail = absent ? `｜缺考 ${absent}` : "";
  if(!list.length) return "尚未登記" + tail;
  return `平均 ${scoreAverage(list)}｜最高 ${Math.max(...list)}｜最低 ${Math.min(...list)}｜已登記 ${list.length}/${rows.length}${tail}`;
}
/* 表格格子：缺考顯示「缺考」，補考在分數後標「補」 */
function scoreCellText(row,key){
  if(row.mark === "absent") return "缺考";
  const v = scoreText(row[key]);
  return row.mark === "makeup" && row[key] !== null ? `${v} 補` : v;
}

function scoreChangeContext(key,value){
  scoreContext[key] = value;
  if(key === "schoolId") scoreContext.classId = null;
  if(key === "termId" || key === "schoolId") scoreContext.examId = null;
  render();
}

function scoreAddExam(kind){
  scoreEnsure();
  const exams = scoreExamList();
  let name = kind;
  if(kind === "期中考"){
    const num = n => ["一","二","三","四","五","六","七","八","九","十"][n-1] || String(n);
    let n = 1;
    while(exams.some(e=>e.name === `第${num(n)}次期中考`)) n++;
    name = `第${num(n)}次期中考`;
  }
  const exam = {
    id:makeId(),
    termId:scoreContext.termId,
    schoolId:scoreContext.schoolId,
    name,
    order:Math.max(0,...exams.map(e=>Number(e.order)||0)) + 1,
    writtenWeight:50
  };
  state.scoreExams.push(exam);
  scoreContext.examId = exam.id;
  scoreSettingsOpen = true;
  scoreSaveNow();
  render();
}

function scoreRenameExam(id,value){
  const exam = findById(state.scoreExams,id);
  const name = String(value || "").trim();
  if(!exam || !name) return render();
  exam.name = name;
  scoreSaveNow();
  render();
}

function scoreSetWeight(id,value){
  const exam = findById(state.scoreExams,id);
  const w = scoreParse(value);
  if(exam && typeof w === "number"){
    exam.writtenWeight = w;
    scoreSaveNow();
  }
  render();
}

function scoreMoveExam(id,step){
  const exams = scoreExamList();
  const i = exams.findIndex(e=>e.id===id);
  const j = i + step;
  if(i < 0 || j < 0 || j >= exams.length) return;
  [exams[i],exams[j]] = [exams[j],exams[i]];
  exams.forEach((e,idx)=>{ e.order = idx + 1; });
  scoreSaveNow();
  render();
}

function scoreDeleteExam(id){
  const exam = findById(state.scoreExams,id);
  if(!exam) return;
  const records = state.scoreRecords.filter(r=>r.examId===id && (typeof r.written === "number" || typeof r.practical === "number"));
  const classNames = [...new Set(records.map(r=>className(r.classId)))].join("、");
  const awarded = ensureArray(state.scoreBonusAwards).some(a=>a.examId===id && a.points);
  const detail = (records.length ? `\n\n會一起刪除 ${records.length} 位學生的成績（${classNames}），無法復原。` : "\n\n目前還沒有登記成績。")
    + (awarded ? "\n已經發出的點數不會自動收回；要收回請先按「收回這次的點數」。" : "");
  if(!confirm(`刪除「${schoolName(exam.schoolId)} ${termName(exam.termId)} ${exam.name}」？${detail}`)) return;
  state.scoreExams = state.scoreExams.filter(e=>e.id!==id);
  state.scoreRecords = state.scoreRecords.filter(r=>r.examId!==id);
  scoreContext.examId = null;
  scoreSaveNow();
  render();
}

function scoreInputFocus(el){
  el.dataset.before = el.value;
  el.select();
}

function scoreInput(el){
  const {exam,student,field,before} = el.dataset;
  const value = scoreParse(el.value);
  const bad = value === undefined;
  el.classList.toggle("bad",bad);
  /* 不合法時退回進入這格之前的成績，不留下打到一半的數字 */
  scoreSet(exam,student,field,bad ? (scoreParse(before) ?? null) : value);
  scoreRefreshComputed();
}

function scoreInputBlur(el){
  const value = scoreParse(el.value);
  if(value !== undefined){ el.value = value ?? ""; return; }
  const typed = el.value;
  el.value = el.dataset.before || "";
  el.classList.remove("bad");
  const msg = document.getElementById("scoreMessage");
  if(msg) msg.textContent = `「${typed}」不是 0～100 的分數，已改回原本的內容。`;
}

/* Enter 跳到同一欄的下一位學生 */
function scoreInputKey(event,el){
  if(event.key !== "Enter" || event.isComposing) return;
  event.preventDefault();
  const list = [...document.querySelectorAll(`.score-input[data-field="${el.dataset.field}"]`)];
  const next = list[list.indexOf(el) + 1];
  if(next) next.focus(); else el.blur();
}

/* 打字時只更新名次、總分與統計，不重畫整頁，才不會跳掉鍵盤 */
function scoreRefreshComputed(){
  const exam = findById(state.scoreExams,scoreContext.examId);
  if(!exam) return;
  const rows = scoreExamRows(exam);
  rows.forEach(r=>{
    const set = (name,text)=>{
      const cell = document.getElementById(`score_${name}_${r.student.id}`);
      if(cell) cell.textContent = text;
    };
    set("written",scoreRankText(r.writtenRank));
    set("practical",scoreRankText(r.practicalRank));
    set("sum",scoreText(r.total));
    set("total",scoreRankText(r.totalRank));
    const bonus = document.getElementById(`score_bonus_${r.student.id}`);
    if(bonus) bonus.innerHTML = scoreBonusCell(exam,r);
  });
  const banner = document.getElementById("scoreBonusBar");
  if(banner) banner.outerHTML = scoreBonusBarHtml(exam,rows);
  const stats = document.getElementById("scoreStats");
  if(stats) stats.innerHTML = scoreStatsHtml(rows);
}

/* =========================================================
   依成績發點數
   - 規則：依分數（達到門檻）或依排名（第幾～幾名，同分同名次）加幾點，取符合的最高一級（不累加）
   - 每位學生「這次考試」應得點數 − 已發點數 = 這次要發的；
     已發完的不會再發，之後改了成績或規則只補（或扣回）差額
   ========================================================= */
const SCORE_BONUS_BASIS = {total:"總分", written:"紙筆測驗", practical:"第二項"};
const SCORE_BONUS_MODES = {score:"依分數", rank:"依排名"};
function scoreBonusRules(){
  const r = state.scoreBonusRules && typeof state.scoreBonusRules === "object" ? state.scoreBonusRules : {};
  const tiers = ensureArray(r.tiers)
    .map(t=>({min:Number(t.min), points:Number(t.points)}))
    .filter(t=>Number.isFinite(t.min) && Number.isFinite(t.points));
  const rankTiers = ensureArray(r.rankTiers)
    .map(t=>({from:Number(t.from), to:Number(t.to), points:Number(t.points)}))
    .filter(t=>Number.isInteger(t.from) && Number.isInteger(t.to) && t.from >= 1 && t.to >= t.from && Number.isFinite(t.points));
  return {
    mode:SCORE_BONUS_MODES[r.mode] ? r.mode : "score",
    basis:SCORE_BONUS_BASIS[r.basis] ? r.basis : "total",
    tiers:Array.isArray(r.tiers) ? tiers : [{min:100,points:5},{min:95,points:3}],
    rankTiers:Array.isArray(r.rankTiers) ? rankTiers : [{from:1,to:5,points:5}]
  };
}
function scoreBonusBasisLabel(basis){ return basis === "practical" ? scoreSecondLabel() : SCORE_BONUS_BASIS[basis]; }
function scoreBonusScore(row){
  const basis = scoreBonusRules().basis;
  return basis === "written" ? row.written : basis === "practical" ? row.practical : row.total;
}
function scoreBonusRank(row){ return row[scoreBonusRules().basis + "Rank"] ?? null; }
function scoreBonusTarget(row){
  const rules = scoreBonusRules();
  if(rules.mode === "rank"){
    const rank = scoreBonusRank(row);
    if(rank === null) return 0;
    const hits = rules.rankTiers.filter(t=>rank >= t.from && rank <= t.to);
    return hits.length ? Math.max(...hits.map(t=>t.points)) : 0;
  }
  const score = scoreBonusScore(row);
  if(score === null) return 0;
  const hit = rules.tiers.filter(t=>score >= t.min).sort((a,b)=>b.min-a.min)[0];
  return hit ? hit.points : 0;
}
/* 給確認視窗和點數紀錄用：「總分 100 分」或「總分第 3 名」 */
function scoreBonusWhy(row){
  const rules = scoreBonusRules(), label = scoreBonusBasisLabel(rules.basis);
  if(rules.mode === "rank"){ const rank = scoreBonusRank(row); return rank === null ? `${label} 未登記` : `${label}第 ${rank} 名`; }
  return `${label} ${scoreText(scoreBonusScore(row))} 分`;
}
function scoreRankRangeText(t){ return t.from === t.to ? `第 ${t.from} 名` : `第 ${t.from}～${t.to} 名`; }
function scoreBonusGiven(examId,studentId){
  return ensureArray(state.scoreBonusAwards)
    .filter(a=>a.examId===examId && a.classId===scoreContext.classId && a.studentId===studentId)
    .reduce((sum,a)=>sum + (Number(a.points) || 0),0);
}
function scoreBonusPlan(exam,rows){
  return rows.map(row=>{
    const target = scoreBonusTarget(row), given = scoreBonusGiven(exam.id,row.student.id);
    return {row, target, given, diff:target - given};
  });
}
function scoreSigned(n){ return (n > 0 ? "+" : "") + n; }
function scoreBonusCell(exam,row){
  const given = scoreBonusGiven(exam.id,row.student.id), target = scoreBonusTarget(row);
  if(!given && !target) return `<span class="small-muted">－</span>`;
  if(given === target) return `<span class="score-bonus-done">✅ 已發 ${scoreSigned(given)}</span>`;
  if(!given) return `<span class="score-bonus-todo">待發 ${scoreSigned(target)}</span>`;
  return `<span class="score-bonus-todo">已發 ${scoreSigned(given)}，應為 ${scoreSigned(target)}</span>`;
}
function scoreBonusBarHtml(exam,rows){
  const plan = scoreBonusPlan(exam,rows);
  const todo = plan.filter(p=>p.diff);
  const given = plan.filter(p=>p.given);
  const rank = scoreBonusRules().mode === "rank";
  const last = ensureArray(state.scoreBonusAwards).filter(a=>a.examId===exam.id && a.classId===scoreContext.classId).map(a=>a.at).sort().at(-1);
  let status;
  if(todo.length) status = `<span class="score-bonus-todo">${given.length ? (rank ? "成績、名次或規則有變動，" : "成績或規則有變動，") : ""}${todo.length} 位學生待發點數</span>`;
  else if(given.length) status = `<span class="score-bonus-done">✅ 這次考試已發完點數${last ? `（${escapeHtml(safeFormatDateTime(last))}）` : ""}</span>`;
  else status = `<span class="small-muted">${rank ? "目前沒有學生達到發點數的名次" : "目前沒有學生達到發點數的分數"}</span>`;
  return `<div class="score-bonus-bar" id="scoreBonusBar">
    <div class="score-actions">
      <button class="btn gold" ${todo.length ? "" : "disabled"} onclick="scoreBonusAward('${exam.id}')">🎁 ${rank ? "依排名發點數" : "依成績發點數"}</button>
      ${status}
      ${given.length ? `<button class="btn" onclick="scoreBonusRevoke('${exam.id}')">收回這次的點數</button>` : ""}
    </div>
    ${scoreBonusRulesHtml()}
  </div>`;
}
function scoreBonusRulesHtml(){
  const rules = scoreBonusRules();
  const rank = rules.mode === "rank";
  const tiers = rules.tiers.slice().sort((a,b)=>b.min-a.min);
  const rankTiers = rules.rankTiers.slice().sort((a,b)=>a.from-b.from);
  const list = rank
    ? (rankTiers.length ? rankTiers.map(t=>`${scoreRankRangeText(t)} ${scoreSigned(t.points)} 點`).join("、") : "尚未設定")
    : (tiers.length ? tiers.map(t=>`${t.min} 分以上 ${scoreSigned(t.points)} 點`).join("、") : "尚未設定");
  const rows = rank
    ? rankTiers.map((t,i)=>`<div class="score-bonus-rule-row">
      <span>第</span><input inputmode="numeric" aria-label="從第幾名" value="${t.from}" onchange="scoreBonusSetRankTier(${i},'from',this.value)">
      <span>～</span><input inputmode="numeric" aria-label="到第幾名" value="${t.to}" onchange="scoreBonusSetRankTier(${i},'to',this.value)"><span>名，加</span>
      <input inputmode="numeric" aria-label="點數" value="${t.points}" onchange="scoreBonusSetRankTier(${i},'points',this.value)"><span>點</span>
      <button class="btn red" onclick="scoreBonusRemoveRankTier(${i})" aria-label="刪除這一級">×</button>
    </div>`).join("")
    : tiers.map((t,i)=>`<div class="score-bonus-rule-row">
      <input inputmode="decimal" aria-label="門檻分數" value="${t.min}" onchange="scoreBonusSetTier(${i},'min',this.value)"><span>分以上，加</span>
      <input inputmode="numeric" aria-label="點數" value="${t.points}" onchange="scoreBonusSetTier(${i},'points',this.value)"><span>點</span>
      <button class="btn red" onclick="scoreBonusRemoveTier(${i})" aria-label="刪除這一級">×</button>
    </div>`).join("");
  return `<details class="score-bonus-rules">
    <summary>發點數規則：${rank ? "依" + escapeHtml(scoreBonusBasisLabel(rules.basis)) + "名次" : "依" + escapeHtml(scoreBonusBasisLabel(rules.basis))}，${list}（取最高一級，不累加）</summary>
    <div class="score-bonus-rule-row">
      <label>發點方式</label>
      <select onchange="scoreBonusSetMode(this.value)">${Object.keys(SCORE_BONUS_MODES).map(k=>`<option value="${k}" ${rules.mode===k?"selected":""}>${SCORE_BONUS_MODES[k]}</option>`).join("")}</select>
      <label>依據</label>
      <select onchange="scoreBonusSetBasis(this.value)">${Object.keys(SCORE_BONUS_BASIS).map(k=>`<option value="${k}" ${rules.basis===k?"selected":""}>${escapeHtml(scoreBonusBasisLabel(k))}${rank ? "名次" : ""}</option>`).join("")}</select>
    </div>
    ${rows}
    <button class="btn" onclick="${rank ? "scoreBonusAddRankTier()" : "scoreBonusAddTier()"}">＋ 新增一級</button>
    <div class="small-muted">${rank ? "同分同名次，並列的學生拿一樣的點數（所以拿到的人數可能比名額多）。名次會隨登記的成績變動。" : ""}規則所有學校、班級共用。改了規則後，已發過點數的學生只會補發或扣回差額。</div>
  </details>`;
}
function scoreBonusSaveRules(patch){
  const rules = scoreBonusRules();
  const next = {...rules, ...(patch || {})};
  next.tiers = next.tiers.slice().sort((a,b)=>b.min-a.min);
  next.rankTiers = next.rankTiers.slice().sort((a,b)=>a.from-b.from);
  state.scoreBonusRules = next;
  scoreSaveNow();
  scoreKeepRulesOpen = true;
  render();
}
let scoreKeepRulesOpen = false;
function scoreBonusSetMode(mode){ if(SCORE_BONUS_MODES[mode]) scoreBonusSaveRules({mode}); }
function scoreBonusSetBasis(basis){ if(SCORE_BONUS_BASIS[basis]) scoreBonusSaveRules({basis}); }
function scoreBonusSetTier(i,key,value){
  const tiers = scoreBonusRules().tiers.slice().sort((a,b)=>b.min-a.min);
  const n = key === "min" ? scoreParse(value) : Number(String(value).normalize("NFKC").trim());
  if(!tiers[i] || typeof n !== "number" || !Number.isFinite(n) || (key === "points" && !Number.isInteger(n))){
    alert(key === "min" ? "門檻請填 0～100 的分數。" : "點數請填整數。");
    return scoreBonusSaveRules({tiers});
  }
  tiers[i] = {...tiers[i], [key]:n};
  scoreBonusSaveRules({tiers});
}
function scoreBonusAddTier(){
  const tiers = scoreBonusRules().tiers;
  const low = tiers.length ? Math.min(...tiers.map(t=>t.min)) : 100;
  scoreBonusSaveRules({tiers:[...tiers,{min:Math.max(0,low - 5),points:1}]});
}
function scoreBonusRemoveTier(i){
  const tiers = scoreBonusRules().tiers.slice().sort((a,b)=>b.min-a.min);
  tiers.splice(i,1);
  scoreBonusSaveRules({tiers});
}
function scoreBonusSetRankTier(i,key,value){
  const rankTiers = scoreBonusRules().rankTiers.slice().sort((a,b)=>a.from-b.from);
  const n = Number(String(value).normalize("NFKC").trim());
  const bad = !rankTiers[i] || String(value).trim() === "" || !Number.isInteger(n) || (key !== "points" && n < 1);
  if(bad){
    alert(key === "points" ? "點數請填整數。" : "名次請填 1 以上的整數。");
    return scoreBonusSaveRules({rankTiers});
  }
  const t = {...rankTiers[i], [key]:n};
  if(t.to < t.from){ t.from = n; t.to = n; }
  rankTiers[i] = t;
  scoreBonusSaveRules({rankTiers});
}
function scoreBonusAddRankTier(){
  const rankTiers = scoreBonusRules().rankTiers;
  const next = rankTiers.length ? Math.max(...rankTiers.map(t=>t.to)) + 1 : 1;
  scoreBonusSaveRules({rankTiers:[...rankTiers,{from:next,to:next,points:1}]});
}
function scoreBonusRemoveRankTier(i){
  const rankTiers = scoreBonusRules().rankTiers.slice().sort((a,b)=>a.from-b.from);
  rankTiers.splice(i,1);
  scoreBonusSaveRules({rankTiers});
}

/* 實際加減點數：和其他地方一樣寫 state.points＋pointLogs，最後只存一次 */
function scoreBonusApply(exam,items){
  const at = localIsoLikeString();
  items.forEach(({studentId,points,score,reason})=>{
    state.points[studentId] = (Number(state.points[studentId]) || 0) + points;
    state.pointLogs.push({id:makeId(), studentId, classId:scoreContext.classId, schoolId:scoreContext.schoolId,
      amount:points, points, reason, date:at, source:"score_bonus"});
    state.scoreBonusAwards.push({id:makeId(), examId:exam.id, classId:scoreContext.classId, studentId, points, score, basis:scoreBonusRules().basis, mode:scoreBonusRules().mode, at});
    try{ recordActivity("points",`${findById(state.students,studentId)?.name || "學生"} ${scoreSigned(points)}｜${reason}`,{studentId,amount:points,reason,source:"score_bonus"}); }catch(e){}
  });
  try{ saveState(); }catch(e){ console.warn(e); }
  try{ markDirty(`考試成績發點數：${exam.name}`); }catch(e){}
}
function scoreBonusAward(examId){
  scoreSaveNow();
  const exam = findById(state.scoreExams,examId);
  if(!exam) return;
  if(!state.points || typeof state.points !== "object") state.points = {};
  state.pointLogs = ensureArray(state.pointLogs);
  const plan = scoreBonusPlan(exam,scoreExamRows(exam)).filter(p=>p.diff);
  if(!plan.length) return alert("這次考試已經發完點數了。");
  const lines = plan.map(p=>`${p.row.student.name}　${scoreBonusWhy(p.row)}　${scoreSigned(p.diff)} 點${p.given ? `（已發 ${scoreSigned(p.given)}，${p.diff > 0 ? "補發" : "扣回"}差額）` : ""}`);
  const sum = plan.reduce((a,p)=>a + p.diff,0);
  if(!confirm(`${exam.name}｜${className(scoreContext.classId)}\n要發點數給下面 ${plan.length} 位學生（共 ${scoreSigned(sum)} 點）：\n\n${lines.join("\n")}\n\n確定發點數？`)) return;
  scoreBonusApply(exam,plan.map(p=>{
    const score = scoreBonusScore(p.row);
    const kind = !p.given ? "" : p.diff > 0 ? "補發" : "扣回";
    return {studentId:p.row.student.id, points:p.diff, score, reason:`考試成績：${exam.name} ${scoreBonusWhy(p.row)} ${kind}${scoreSigned(p.diff)}`};
  }));
  render();
  flashSaved(`✓ 已發點數給 ${plan.length} 位學生`);
  showUploadReminder("點數發好了。記得上傳雲端，別台裝置才知道這次考試已經發過，不會重複發。");
}
function scoreBonusRevoke(examId){
  const exam = findById(state.scoreExams,examId);
  if(!exam) return;
  const rows = studentsByClass(scoreContext.classId).map(s=>({studentId:s.id, name:s.name, given:scoreBonusGiven(examId,s.id)})).filter(x=>x.given);
  if(!rows.length) return;
  if(!confirm(`要收回「${exam.name}」發給 ${className(scoreContext.classId)} 的點數嗎？\n\n${rows.map(x=>`${x.name}　${scoreSigned(-x.given)} 點`).join("\n")}`)) return;
  scoreBonusApply(exam,rows.map(x=>({studentId:x.studentId, points:-x.given, score:null, reason:`收回考試成績點數：${exam.name} ${scoreSigned(-x.given)}`})));
  render();
  flashSaved("✓ 已收回這次考試的點數");
  showUploadReminder("點數已收回。記得上傳雲端，別台裝置才會同步。");
}

/* ---------- 匯出（CSV，Excel 可直接開）與列印 ---------- */
function scoreCsvCell(v){
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s;
}
function scoreRankPlain(rank){ return rank === null ? "" : rank; }
function scoreExportTable(){
  const exam = findById(scoreExamList(),scoreContext.examId);
  const second = scoreSecondLabel(), short = scoreSecondShort();
  if(exam){
    const rows = scoreSorted(scoreExamRows(exam));
    const head = ["座號","姓名","狀態","紙筆測驗","紙筆名次",second,short+"名次","總分","總名次","已發點數"];
    const body = rows.map(r=>[seatOf(r.student, scoreContext.classId) || "", r.student.name, SCORE_MARKS[r.mark] || "",
      r.mark === "absent" ? "" : (r.written ?? ""), scoreRankPlain(r.writtenRank),
      r.mark === "absent" ? "" : (r.practical ?? ""), scoreRankPlain(r.practicalRank),
      r.total ?? "", scoreRankPlain(r.totalRank), scoreBonusGiven(exam.id,r.student.id) || ""]);
    return {title:exam.name, head, body};
  }
  const {perExam, rows} = scoreSummaryRows();
  const head = ["座號","姓名"];
  perExam.forEach(x=>head.push(`${x.exam.name} 紙筆`,`${x.exam.name} ${short}`,`${x.exam.name} 總分`));
  head.push("紙筆平均","紙筆名次",short+"平均",short+"名次","總成績平均","總成績名次");
  const body = scoreSorted(rows).map(r=>{
    const line = [seatOf(r.student, scoreContext.classId) || "", r.student.name];
    r.cells.forEach(c=>{
      if(c.mark === "absent") line.push("缺考","缺考","缺考");
      else line.push(c.written ?? "", c.practical ?? "", c.total ?? "");
    });
    ["written","practical","total"].forEach(k=>line.push(r[k+"Avg"] ?? "", scoreRankPlain(r[k+"Rank"])));
    return line;
  });
  return {title:"學期總表", head, body};
}
function scoreExportCsv(){
  scoreSaveNow();
  const t = scoreExportTable();
  const csv = "\ufeff" + [t.head,...t.body].map(line=>line.map(scoreCsvCell).join(",")).join("\r\n");
  const name = [termName(scoreContext.termId), schoolName(scoreContext.schoolId), className(scoreContext.classId), t.title]
    .filter(Boolean).join("_").replace(/[\\/:*?"<>|\s]+/g,"_");
  const url = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  flashSaved("✓ 已匯出成績（可用 Excel 開啟）");
}
function scorePrint(){
  scoreSaveNow();
  document.body.classList.add("score-printing");
  const done = ()=>{ document.body.classList.remove("score-printing"); window.removeEventListener("afterprint",done); };
  window.addEventListener("afterprint",done);
  setTimeout(()=>{ window.print(); setTimeout(done,1000); },50);
}
function scoreOutputButtons(){
  return `<button class="btn" onclick="scoreExportCsv()">⬇️ 匯出 Excel</button>
    <button class="btn" onclick="scorePrint()">🖨️ 列印</button>`;
}
function scorePrintTitle(title){
  return `<div class="score-print-title">${escapeHtml([termName(scoreContext.termId), schoolName(scoreContext.schoolId), className(scoreContext.classId), title].filter(Boolean).join("　"))}</div>`;
}

/* ---------- 進步名單：和上一次考試的總分比 ---------- */
function scoreProgressList(exam){
  const exams = scoreExamList();
  const prev = exams[exams.findIndex(e=>e.id===exam.id) - 1];
  if(!prev) return null;
  const before = new Map(scoreExamRows(prev).map(r=>[r.student.id,r]));
  const list = scoreExamRows(exam).map(r=>{
    const b = before.get(r.student.id);
    if(!b || r.total === null || b.total === null) return null;
    return {student:r.student, from:b.total, to:r.total, diff:scoreRound(r.total - b.total)};
  }).filter(Boolean).sort((a,b)=>b.diff - a.diff || a.student.name.localeCompare(b.student.name,"zh-Hant"));
  return {prev, list};
}
function scoreProgressHtml(exam){
  const p = scoreProgressList(exam);
  if(!p) return "";
  const up = p.list.filter(x=>x.diff > 0);
  const summary = p.list.length
    ? `📈 和「${escapeHtml(p.prev.name)}」比：${up.length} 位進步${up.length ? `，最多 +${up[0].diff} 分（${escapeHtml(up[0].student.name)}）` : ""}`
    : `📈 和「${escapeHtml(p.prev.name)}」比：兩次都有總分的學生才會列出`;
  return `<details class="score-progress" id="scoreProgress">
    <summary>${summary}</summary>
    ${p.list.length ? `<div class="score-scroll"><table class="score-table">
      <thead><tr><th>名次</th><th>姓名</th><th>${escapeHtml(p.prev.name)}</th><th>這次</th><th>進退步</th></tr></thead>
      <tbody>${p.list.map((x,i)=>`<tr>
        <td>${x.diff > 0 && i < 3 ? ["🥇","🥈","🥉"][i] : i + 1}</td>
        <td class="score-name">${escapeHtml(x.student.name)}</td>
        <td>${x.from}</td><td>${x.to}</td>
        <td class="${x.diff > 0 ? "score-bonus-done" : x.diff < 0 ? "score-bonus-todo" : "small-muted"}">${x.diff > 0 ? "+" : ""}${x.diff}</td>
      </tr>`).join("")}</tbody>
    </table></div>` : `<div class="small-muted">目前還沒有學生兩次考試都有總分。</div>`}
  </details>`;
}

function scoreStatsHtml(rows){
  return `<b>紙筆測驗</b>：${scoreStatsText(rows,"written")}<br><b>${scoreSecondLabel()}</b>：${scoreStatsText(rows,"practical")}<br><b>總分</b>：${scoreStatsText(rows,"total")}`;
}

function scoreSortSelect(){
  const options = [["seat","座號"],["written","紙筆名次"],["practical",scoreSecondShort()+"名次"],["total","總名次"]];
  return `<select onchange="scoreChangeContext('sort',this.value)">
    ${options.map(([id,label])=>`<option value="${id}" ${scoreContext.sort===id?"selected":""}>${label}</option>`).join("")}
  </select>`;
}

function renderScoreExamCard(exam){
  const exams = scoreExamList();
  const idx = exams.findIndex(e=>e.id===exam.id);
  const rows = scoreExamRows(exam);
  const w = scoreWeight(exam);
  const sub = scoreShowSubRanks;
  const extra = gradeExtraItem(scoreContext.classId);
  const input = (r,field)=>`<input class="score-input" type="text" inputmode="decimal" autocomplete="off"
    aria-label="${escapeHtml(r.student.name)} ${scoreFieldLabel(field)}"
    data-exam="${exam.id}" data-student="${r.student.id}" data-field="${field}" value="${r.mark === "absent" ? "" : (scoreValue(exam.id,r.student.id,field) ?? "")}"
    ${r.mark === "absent" ? `disabled placeholder="缺考"` : ""}
    onfocus="scoreInputFocus(this)" oninput="scoreInput(this)" onblur="scoreInputBlur(this)" onkeydown="scoreInputKey(event,this)">`;

  /* 狀態平常只是一個小「⋯」，標了缺考／補考才顯示文字 */
  const markSelect = r=>`<select class="score-mark score-mark-mini ${r.mark ? "score-mark-" + r.mark : ""}" aria-label="${escapeHtml(r.student.name)} 狀態（缺考／補考）" title="標示缺考或補考"
    onchange="scoreSetMark('${exam.id}','${r.student.id}',this.value)">
    <option value="">${r.mark ? "取消標示" : "⋯"}</option>${Object.entries(SCORE_MARKS).map(([id,label])=>`<option value="${id}" ${r.mark===id?"selected":""}>${label}</option>`).join("")}
  </select>`;

  return `
    <section class="card score-print-area">
      ${scorePrintTitle(exam.name)}
      <div class="score-exam-head">
        <h3>📝 ${escapeHtml(exam.name)}</h3>
        <div class="score-actions score-output">${scoreOutputButtons()}</div>
      </div>
      <details class="score-settings" ${scoreSettingsOpen ? "open" : ""} ontoggle="scoreSettingsOpen=this.open">
        <summary>⚙️ 考試設定<span class="small-muted">（名稱、紙筆比例 ${w}%、第二項：${escapeHtml(scoreSecondLabel())}、順序、刪除）</span></summary>
        <div class="score-fields">
          <div><label>考試名稱</label><input value="${escapeHtml(exam.name)}" onchange="scoreRenameExam('${exam.id}',this.value)"></div>
          <div><label>紙筆占總分 %</label><input inputmode="decimal" value="${w}" onchange="scoreSetWeight('${exam.id}',this.value)"></div>
          <div><label>第二項（這個課程單位）</label>
            <select onchange="scoreSetSecondKind(this.value)">${Object.entries(SCORE_SECOND_KINDS).map(([id,label])=>`<option value="${id}" ${scoreSecondKind()===id?"selected":""}>${label}</option>`).join("")}</select></div>
          <div class="score-actions">
            <button class="btn" ${idx<=0?"disabled":""} onclick="scoreMoveExam('${exam.id}',-1)" aria-label="往前移">◀ 往前</button>
            <button class="btn" ${idx>=exams.length-1?"disabled":""} onclick="scoreMoveExam('${exam.id}',1)" aria-label="往後移">往後 ▶</button>
            <button class="btn red" onclick="scoreDeleteExam('${exam.id}')">刪除這次考試</button>
          </div>
        </div>
      </details>
      <div class="score-view-opts">
        <label class="score-sort">排序 ${scoreSortSelect()}</label>
        <label class="score-sub-toggle"><input type="checkbox" ${sub ? "checked" : ""} onchange="scoreToggleSubRanks(this.checked)"> 顯示紙筆／${scoreSecondShort()}名次</label>
      </div>
      <div class="small-muted" style="margin:10px 0">總分＝紙筆 ${w}%＋${scoreSecondShort()} ${scoreRound(100-w)}%${extra ? `（${gradeItemName(extra)}不算進這次總分，只算進學期成績）` : ""}。分數會自動儲存；沒填的不列入排名，同分同名次。缺考或補考：按姓名旁的「⋯」標示。</div>
      <div class="score-message" id="scoreMessage" role="status"></div>
      ${rows.length ? scoreBonusBarHtml(exam,rows) : ""}
      ${rows.length ? `
      <div class="score-scroll"><table class="score-table ${sub ? "" : "score-hide-sub"}">
        <thead><tr><th>座號</th><th>姓名</th><th>紙筆測驗</th>${sub ? `<th>紙筆名次</th>` : ""}<th>${scoreSecondLabel()}</th>${sub ? `<th>${scoreSecondShort()}名次</th>` : ""}${extra ? `<th class="score-extra-th">${gradeItemName(extra)}<small>（學期成績用）</small></th>` : ""}<th>總分</th><th>總名次</th><th>發點數</th></tr></thead>
        <tbody>${scoreSorted(rows).map(r=>`<tr class="${r.mark ? "score-row-" + r.mark : ""}">
          <td>${escapeHtml(seatOf(r.student, scoreContext.classId) || "")}</td>
          <td class="score-name"><span class="score-name-wrap"><span>${escapeHtml(r.student.name)}</span>${markSelect(r)}</span></td>
          <td>${input(r,"written")}</td>
          ${sub ? `<td id="score_written_${r.student.id}">${scoreRankText(r.writtenRank)}</td>` : ""}
          <td>${input(r,"practical")}</td>
          ${sub ? `<td id="score_practical_${r.student.id}">${scoreRankText(r.practicalRank)}</td>` : ""}
          ${extra ? `<td>${input(r,"extra")}</td>` : ""}
          <td id="score_sum_${r.student.id}"><b>${scoreText(r.total)}</b></td>
          <td id="score_total_${r.student.id}">${scoreRankText(r.totalRank)}</td>
          <td id="score_bonus_${r.student.id}">${scoreBonusCell(exam,r)}</td>
        </tr>`).join("")}</tbody>
      </table></div>
      <div class="note" id="scoreStats">${scoreStatsHtml(rows)}</div>
      ${scoreProgressHtml(exam)}` : `<div class="note">這個課程單位目前沒有學生。</div>`}
    </section>`;
}

function renderScoreSummaryCard(){
  const {perExam, rows} = scoreSummaryRows();
  if(!rows.length) return `<section class="card"><div class="note">這個課程單位目前沒有學生。</div></section>`;
  return `
    <section class="card score-print-area">
      ${scorePrintTitle("學期總表")}
      <div class="score-fields">
        <div><h3 style="margin:0">📋 學期總表</h3></div>
        <div><label>排序方式</label>${scoreSortSelect()}</div>
        <div class="score-actions score-output">${scoreOutputButtons()}</div>
      </div>
      <div class="small-muted" style="margin:10px 0">平均只算已經登記的成績。已開始登記的考試只要缺一次（含缺考），該項就不列入名次。</div>
      <div class="score-scroll"><table class="score-table">
        <thead>
          <tr><th rowspan="2">座號</th><th rowspan="2">姓名</th>${perExam.map(x=>`<th colspan="3">${escapeHtml(x.exam.name)}</th>`).join("")}<th colspan="2">紙筆</th><th colspan="2">${scoreSecondShort()}</th><th colspan="2">總成績</th></tr>
          <tr>${perExam.map(()=>`<th>紙筆</th><th>${scoreSecondShort()}</th><th>總分</th>`).join("")}${"<th>平均</th><th>名次</th>".repeat(3)}</tr>
        </thead>
        <tbody>${scoreSorted(rows).map(r=>`<tr>
          <td>${escapeHtml(seatOf(r.student, scoreContext.classId) || "")}</td>
          <td class="score-name">${escapeHtml(r.student.name)}</td>
          ${r.cells.map(c=>`<td>${scoreCellText(c,"written")}</td><td>${scoreCellText(c,"practical")}</td><td>${scoreCellText(c,"total")}</td>`).join("")}
          ${["written","practical","total"].map(k=>`<td><b>${scoreText(r[k+"Avg"])}</b></td><td>${scoreRankText(r[k+"Rank"])}</td>`).join("")}
        </tr>`).join("")}</tbody>
      </table></div>
    </section>`;
}

function renderScores(){
  scoreEnsure();
  const keepOpen = scoreKeepRulesOpen || !!document.querySelector(".score-bonus-rules[open]");
  const keepProgress = !!document.querySelector("#scoreProgress[open]");
  scoreKeepRulesOpen = false;
  setTimeout(()=>{
    if(keepOpen) document.querySelector(".score-bonus-rules")?.setAttribute("open","");
    if(keepProgress) document.getElementById("scoreProgress")?.setAttribute("open","");
  },0);
  const exams = scoreExamList();
  const exam = findById(exams,scoreContext.examId);
  const canAdd = !!scoreContext.schoolId;

  document.getElementById("app").innerHTML = `
    <section class="card">
      <div class="score-fields">
        <div><label>學年 / 學期</label>
          <select onchange="scoreChangeContext('termId',this.value)">${optionList(activeTerms(),scoreContext.termId)}</select></div>
        <div><label>學校</label>
          <select onchange="scoreChangeContext('schoolId',this.value)">${optionList(activeSchools(),scoreContext.schoolId)}</select></div>
        <div><label>課程單位</label>
          <select onchange="scoreChangeContext('classId',this.value)">${optionList(classesBySchool(scoreContext.schoolId),scoreContext.classId)}</select></div>
      </div>
      <div class="score-actions" style="margin-top:12px">
        <button class="btn primary" ${canAdd?"":"disabled"} onclick="scoreAddExam('期中考')">＋ 期中考</button>
        <button class="btn primary" ${canAdd?"":"disabled"} onclick="scoreAddExam('期末考')">＋ 期末考</button>
        <span class="small-muted">考試次數依學期與學校設定，同校各課程單位共用；成績各自分開。</span>
      </div>
    </section>
    ${exams.length ? `
    <div class="tabs score-tabs">
      ${exams.map(e=>`<button class="${exam?.id===e.id?"active":""}" onclick="scoreChangeContext('examId','${e.id}')">${escapeHtml(e.name)}</button>`).join("")}
      <button class="${scoreContext.examId==="summary"?"active":""}" onclick="scoreChangeContext('examId','summary')">📋 學期總表</button>
    </div>
    ${exam ? renderScoreExamCard(exam) : renderScoreSummaryCard() + renderSemesterGradeCard()}` : `
    <section class="card"><div class="note">這個學期還沒有考試。請按上面的「＋ 期中考」新增，名稱之後可以自己改。</div></section>`}
  `;
}

/* 存成 ISO（世界標準時間）的時間 → 這台的當地日期；台灣早上 8 點前不會變成前一天 */
function localDayOf(a){
  const d = new Date(a);
  if(Number.isNaN(d.getTime()) || /^\d{4}-\d{2}-\d{2}$/.test(String(a))) return iso8601Date(a);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function isSameLocalDay(a, b = new Date()){
  const d = new Date(a);
  return !Number.isNaN(d.getTime()) && d.toDateString() === b.toDateString();
}
function examStudentStatus(st){
  const logs = (state.examLogs || []).filter(l=>l.studentId===st.id && isSameLocalDay(l.date));
  if(logs.some(l=>l.type==="pass")) return {cls:"pass", text:"✅ 今天升級"};
  const next = nextLevel(st);
  if(!next) return {cls:"max", text:"最高等級"};
  const sum = examChecklistSummary(st.id,next.stageId,next.level,levelContent(next.stageId,next.level));
  if(logs.some(l=>l.type==="fail")) return {cls:"fail", text:`今天未通過${sum.total ? `｜${sum.checked}/${sum.total}` : ""}`};
  if(!sum.total) return {cls:"none", text:"未設定項目"};
  return {cls:sum.pass ? "ready" : (sum.checked ? "doing" : ""), text:`${sum.checked}/${sum.total}`};
}
function examPickStudent(id){
  examContext.studentId = id;
  render();
  try{ document.querySelector(".exam-main")?.scrollIntoView({block:"start", behavior:"smooth"}); }catch(e){}
}
function examNextStudent(){
  const list = studentsByClass(examContext.classId);
  const i = list.findIndex(s=>s.id===examContext.studentId);
  if(i < 0 || i >= list.length - 1) return showToast("已經是最後一位");
  examContext.studentId = list[i + 1].id;
  render();
  try{ document.querySelector(`.exam-roster-item[data-sid="${list[i + 1].id}"]`)?.scrollIntoView({block:"nearest"}); }catch(e){}
}
function renderExam(){
  if(!examContext.schoolId && classContext?.schoolId){ examContext.schoolId = classContext.schoolId; examContext.classId = classContext.classId; }
  ensureExamContext();

  const students = studentsByClass(examContext.classId);
  const student = findById(state.students,examContext.studentId) || students[0];
  if(student && examContext.studentId !== student.id) examContext.studentId = student.id;

  const next = student ? nextLevel(student) : null;
  const targetStage = next ? findById(state.levelStages,next.stageId) : null;
  const content = next ? levelContent(next.stageId,next.level) : {};
  const summary = student && next ? examChecklistSummary(student.id,next.stageId,next.level,content) : {total:0,checked:0,pass:false};
  const fields = examCheckFields(content);
  const showName = String(content.name || "").trim() && !fields.some(f=>f.id==="name");
  const note = String(content.teacherNote || "").trim();
  const idx = students.findIndex(s=>s.id===student?.id);
  const pct = summary.total ? Math.round(summary.checked / summary.total * 100) : 0;

  if(examView === "class"){
    document.getElementById("app").innerHTML = `<div class="grid exam-page exam-class-page">
      ${renderExamTopBar()}
      ${renderExamClassView(students)}
      <section class="card col-12">
        <h3>📒 考試紀錄｜${escapeHtml(className(examContext.classId))}</h3>
        ${renderExamLogs(null, examContext.classId)}
      </section>
    </div>`;
    return;
  }
  document.getElementById("app").innerHTML = `
    <div class="grid exam-page">
      ${renderExamTopBar()}
      <section class="card col-4 exam-roster">
        <h3>🧑‍🎓 學生名單</h3>
        <div class="exam-roster-list">
          ${students.length ? students.map(s=>{
            const stt = examStudentStatus(s);
            return `<button type="button" class="exam-roster-item ${s.id===student?.id ? "active" : ""}" data-sid="${s.id}" onclick="examPickStudent('${s.id}')">
              <span class="exam-roster-seat">${escapeHtml(seatOf(s, examContext.classId) || "")}</span>
              <span class="exam-roster-name"><b>${escapeHtml(s.name)}</b><small>${escapeHtml(displayLevelPlain(s))}</small></span>
              <span class="exam-roster-badge ${stt.cls}">${escapeHtml(stt.text)}</span>
            </button>`;
          }).join("") : `<div class="note">這個課程目前沒有學生。</div>`}
        </div>
      </section>

      <section class="card col-8 exam-main">
        ${student ? `
          <div class="exam-head">
            <div>
              <div class="exam-student-name">${escapeHtml(student.name)} <small>${escapeHtml(seatOf(student, examContext.classId) || "")}號</small></div>
              <div class="exam-level-line">${escapeHtml(displayLevelPlain(student))} → ${next ? `<b>${escapeHtml(targetStage?.name || "")}第${next.level}${escapeHtml(targetStage?.unit || "級")}</b>${showName ? `「${escapeHtml(content.name)}」` : ""}` : "<b>已達最高等級</b>"}</div>
            </div>
            <button class="btn exam-next" ${idx >= 0 && idx < students.length - 1 ? "" : "disabled"} onclick="examNextStudent()">下一位 ▶</button>
          </div>
          ${next ? `
            ${summary.total ? `<div class="exam-progress" aria-label="勾選進度"><div style="width:${pct}%"></div></div>
            <div class="small-muted exam-progress-text">已勾 ${summary.checked} / ${summary.total} 項${summary.pass ? "，可以按「通過升級」" : "，全部勾完才能按「通過升級」"}</div>` : ""}
            ${note ? `<div class="exam-teacher-note">📝 ${escapeHtml(note)}</div>` : ""}
            ${renderLevelContentChecklist(student.id,next.stageId,next.level,content)}
          ` : ""}
          <label>老師評註 / 考試紀錄</label>
          <div class="exr-phrases">${EXAM_PHRASES.map(p=>`<button type="button" class="mat-mini exr-phrase" onclick="examAddPhrase('examComment', this.textContent)">${escapeHtml(p)}</button>`).join("")}</div>
          <textarea id="examComment" placeholder="例：節奏穩定，音準可再集中。"></textarea>
          <div class="exam-actions">
            <button class="btn primary" ${next && summary.pass ? "" : "disabled"} onclick="passExam('${student.id}',document.getElementById('examComment').value)">✅ 通過升級</button>
            <button class="btn" onclick="failExam('${student.id}',document.getElementById('examComment').value)">未通過</button>
            <details class="exam-more">
              <summary>⋯ 其他</summary>
              <button class="btn red" onclick="downgradeStudent('${student.id}',document.getElementById('examComment').value)">降級（退回上一級）</button>
            </details>
          </div>
        ` : `<div class="note">這個課程目前沒有學生。</div>`}
      </section>

      <section class="card col-12">
        <h3>📒 考試紀錄${student ? `｜${escapeHtml(student.name)}` : ""}</h3>
        ${renderExamLogs(student?.id)}
      </section>
    </div>
  `;
}


function renderLevelContentChecklist(studentId,stageId,level,content){
  const list = examChecklist(studentId,stageId,level);
  const fields = examCheckFields(content);
  if(!fields.length){
    return `<div class="note">這個目標等級尚未設定任何檢核內容。請先到「設定中心 → 分級制度 → 等級內容設定」填寫。</div>`;
  }

  return fields.map(field => {
      const checked = !!list[field.id];
      return `
        <div class="exam-check-card ${checked ? "checked" : ""}">
          <label class="exam-check-label">
            <input type="checkbox" ${checked ? "checked" : ""} onchange="setExamChecklistItem('${studentId}','${stageId}',${level},'${field.id}',this.checked)">
            <span class="exam-check-content">
              <b>${escapeHtml(field.name)}</b>
              <span>${escapeHtml(content[field.id])}</span>
            </span>
          </label>
        </div>
      `;
    }).join("");
}

function renderExamLogs(studentId, classId){
  const inClass = classId ? new Set(studentsByClass(classId).map(s=>s.id)) : null;
  const logs = state.examLogs
    .filter(log => (!studentId || log.studentId === studentId) && (!inClass || inClass.has(log.studentId)))
    .slice()
    .reverse();

  if(!logs.length) return `<div class="note">尚無考試紀錄。</div>`;
  const lvl = t=>typeof examLevelName === "function" ? examLevelName(t) : levelLabel(t);

  return `<div class="score-scroll">
    <table class="table exam-log-table">
      <tr><th>日期</th><th>學生</th><th>結果</th><th>等級</th><th>差哪幾項</th><th>評語</th></tr>
      ${logs.slice(0, 200).map(log=>{
        const student = findById(state.students,log.studentId);
        const text = log.type === "pass" ? "✅ 通過升級" : log.type === "down" ? "降級" : "未通過";
        const level = log.from && log.to ? `${lvl(log.from)} → ${lvl(log.to)}` : log.to ? `考 ${lvl(log.to)}` : "";
        return `<tr class="exam-log-${escapeHtml(log.type || "")}">
          <td>${escapeHtml(log.date ? localDayOf(log.date) : "")}</td>
          <td>${escapeHtml(student?.name || "")}</td>
          <td>${text}</td>
          <td>${escapeHtml(level)}</td>
          <td>${escapeHtml((log.missing || []).join("、"))}</td>
          <td>${escapeHtml(log.comment || "")}</td>
        </tr>`;
      }).join("")}
    </table></div>
  `;
}


/* =========================================================
   8. REWARDS
   ========================================================= */

/* =========================================================
   REWARD MODULE V7.4
   ========================================================= */


/* =========================================================
   REWARD IMAGE MODULE V7.4.3
   ========================================================= */


/* =========================================================
   REWARD LOG MODULE V7.4.4
   ========================================================= */


function resizeImageForUpload(file, maxSize=1200, quality=.82){
  return new Promise((resolve,reject)=>{
    if(!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width,img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
        resolve(base64);
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadImageToImgBB(file, maxSize=1200, quality=.82){
  const imageBase64 = await resizeImageForUpload(file,maxSize,quality);
  const formData = new FormData();
  formData.append("key", IMGBB_API_KEY);
  formData.append("image", imageBase64);
  const res = await fetch("https://api.imgbb.com/1/upload", {method:"POST", body:formData});
  const data = await res.json();
  if(!data || !data.success){
    throw new Error(data?.error?.message || "ImgBB 上傳失敗");
  }
  return data.data.url;
}


/* 大頭貼最大只顯示約 130px，上傳 400px 就夠清楚（含高解析螢幕），檔案小很多、載入快 */
async function handleStudentPhoto(file, studentId=null){
  if(!file) return;
  try{
    const url = await uploadImageToImgBB(file,400,.85);
    if(studentId){
      const student = findById(state.students,studentId);
      if(student){
        student.photo = url;
        saveState();
        render();
      }
    }else{
      const input = document.getElementById("newStudentPhotoUrl");
      const preview = document.getElementById("newStudentPhotoPreview");
      if(input) input.value = url;
      if(preview){
        preview.src = url;
        preview.style.display = "block";
      }
    }
  }catch(err){
    console.error(err);
    alert("學生照片上傳失敗，請確認網路或改用手動貼圖片網址。");
  }
}


function undoRedeem(logId){
  const log = findById(state.redeemLogs,logId);
  if(!log) return alert("找不到兌換紀錄");

  const student = findById(state.students,log.studentId);
  const reward = findById(state.rewards,log.rewardId);

  if(!student) return alert("找不到學生，無法取消兌換");
  if(!confirm(`確定取消「${student.name}」兌換「${log.rewardName || reward?.name || "獎品"}」嗎？\n\n系統會還原點數與庫存。`)) return;

  const cost = Number(log.cost || 0);
  state.points[student.id] = (Number(state.points[student.id]) || 0) + cost;

  if(reward && reward.stock !== "" && reward.stock !== null && typeof reward.stock !== "undefined"){
    reward.stock = Number(reward.stock || 0) + 1;
  }

  state.redeemLogs = state.redeemLogs.filter(item => item.id !== logId);
  state.pointLogs.push({
    id:makeId(),
    studentId:student.id,
    amount:cost,
    reason:`取消兌換：${log.rewardName || reward?.name || "獎品"}`,
    date:new Date().toISOString()
  });
  recordActivity("redeem", `${student.name} 取消兌換：${log.rewardName || reward?.name || "獎品"}（+${cost}）`, {studentId:student.id,rewardId:log.rewardId,cost});

  try{ markDirty("獎品兌換"); }catch(e){}
  saveState();
  render();
}

function redeemReward(studentId,rewardId){
  const student = findById(state.students,studentId);
  const reward = findById(state.rewards,rewardId);
  if(!student || !reward) return;

  const cost = Number(reward.cost || 0);
  const points = Number(state.points[studentId] || 0);

  if(points < cost) return alert("點數不足");
  if(reward.stock !== "" && reward.stock !== null && typeof reward.stock !== "undefined" && Number(reward.stock) <= 0){
    return alert("庫存不足");
  }

  if(!confirm(`確定讓 ${student.name} 兌換「${reward.name}」？`)) return;

  state.points[studentId] = points - cost;
  if(reward.stock !== "" && reward.stock !== null && typeof reward.stock !== "undefined"){
    reward.stock = Number(reward.stock) - 1;
  }

  state.redeemLogs.push({
    id:makeId(),
    studentId,
    rewardId,
    rewardName:reward.name,
    cost,
    date:new Date().toISOString()
  });

  state.pointLogs.push({
    id:makeId(),
    studentId,
    amount:-cost,
    reason:`兌換：${reward.name}`,
    date:new Date().toISOString()
  });
  recordActivity("redeem", `${student.name} 兌換：${reward.name}（-${cost}）`, {studentId,rewardId,cost});

  try{ markDirty("獎品兌換"); }catch(e){}
  saveState();
  render();
}


/* =========================================================
   9. STATS / RANKINGS
   ========================================================= */
let statsTab = "points";
var statsScope = window.statsScope || "all";
var statsSchoolId = window.statsSchoolId || "";
var statsClassId = window.statsClassId || "";
var statsSchoolId = window.statsSchoolId || "";
var statsClassId = window.statsClassId || "";
function statsFilteredStudents(){
  let students = rosterStudents();

  if(statsScope === "school"){
    if(!statsSchoolId) statsSchoolId = activeSchools()[0]?.id || "";
    const classIds = state.classes
      .filter(c => c.schoolId === statsSchoolId && c.active !== false)
      .map(c => c.id);
    const studentIds = new Set(state.enrollments
      .filter(e => classIds.includes(e.classId))
      .map(e => e.studentId));
    students = students.filter(s => studentIds.has(s.id));
  }

  if(statsScope === "class"){
    if(!statsClassId) statsClassId = activeClasses()[0]?.id || "";
    const studentIds = new Set(state.enrollments
      .filter(e => e.classId === statsClassId)
      .map(e => e.studentId));
    students = students.filter(s => studentIds.has(s.id));
  }

  return students;
}

function studentSchoolNames(studentId){
  const classIds = state.enrollments.filter(e => e.studentId === studentId).map(e => e.classId);
  const schoolIds = [...new Set(state.classes.filter(c => classIds.includes(c.id)).map(c => c.schoolId))];
  return schoolIds.map(id => schoolName(id)).join("、");
}

function numericLevelValue(student){
  const stage = stageOfStudent(student);
  const stageOrder = Number(stage?.order) || 0;
  return stageOrder * 100 + Number(student.level || 0);
}

function renderStats(){
  const students = statsFilteredStudents();

  const pointRows = students
    .map(s => ({student:s, points:Number(state.points[s.id] || 0)}))
    .sort((a,b) => b.points - a.points);

  const xpRows = students
    .map(s => {
      const xp = growthXpTotal(s.id);
      return {student:s, xp, level:growthLevelInfo(xp).current};
    })
    .sort((a,b) => b.xp - a.xp);

  const levelRows = students
    .map(s => ({student:s, value:numericLevelValue(s), label:levelLabel(s)}))
    .sort((a,b) => b.value - a.value);

  const attendanceRows = students
    .map(s => ({student:s, ...attendanceRateForStudent(s.id, classContext.termId || currentAcademicTermId())}))
    .sort((a,b) => b.rate - a.rate || b.present - a.present);

  const rewardRows = rewardRedeemStats();
  const logs = latestActivities(100);
  const scopeLabel = statsScope === "all" ? "全部我學生" : statsScope === "school" ? `同校：${schoolName(statsSchoolId)}` : `同班：${className(statsClassId)}`;

  document.getElementById("app").innerHTML = `
    <section class="card">
      <h3>📊 排名範圍</h3>
      <div class="row">
        <div class="f3">
          <label>排行榜範圍</label>
          <select onchange="statsScope=this.value; render()">
            <option value="all" ${statsScope==='all'?'selected':''}>全部我學生（所有學校）</option>
            <option value="school" ${statsScope==='school'?'selected':''}>同一間學校</option>
            <option value="class" ${statsScope==='class'?'selected':''}>同一班 / 課程</option>
          </select>
        </div>
        <div class="f4">
          <label>選擇學校</label>
          <select onchange="statsSchoolId=this.value; statsScope='school'; render()">
            ${optionList(activeSchools(), statsSchoolId || activeSchools()[0]?.id)}
          </select>
        </div>
        <div class="f5">
          <label>選擇班級 / 課程</label>
          <select onchange="statsClassId=this.value; statsScope='class'; render()">
            ${optionList(activeClasses(), statsClassId || activeClasses()[0]?.id)}
          </select>
        </div>
      </div>
      <div class="note">目前顯示：${escapeHtml(scopeLabel)}｜共 ${students.length} 位學生</div>
    </section>

    <div class="tabs">
      <button class="${statsTab==='points'?'active':''}" onclick="statsTab='points'; render()">點數排名</button>
      <button class="${statsTab==='xp'?'active':''}" onclick="statsTab='xp'; render()">XP 經驗值排名</button>
      <button class="${statsTab==='level'?'active':''}" onclick="statsTab='level'; render()">排笛等級排名</button>
      <button class="${statsTab==='attendance'?'active':''}" onclick="statsTab='attendance'; render()">出席率排名</button>
      <button class="${statsTab==='rewards'?'active':''}" onclick="statsTab='rewards'; render()">兌換統計</button>
      <button class="${statsTab==='forgot'?'active':''}" onclick="statsTab='forgot'; render()">🎒 忘帶統計</button>
      <button class="${statsTab==='summary'?'active':''}" onclick="statsTab='summary'; render()">🧾 學期摘要</button>
      <button class="${statsTab==='care'?'active':''}" onclick="statsTab='care'; render()">💛 需要關心</button>
      <button class="${statsTab==='logs'?'active':''}" onclick="statsTab='logs'; render()">操作紀錄</button>
    </div>

    <div class="grid">
      ${statsTab==='points' ? `
        <section class="card col-12">
          <h3>⭐ 點數排名｜${escapeHtml(scopeLabel)}</h3>
          <table class="table">
            <tr><th>排名</th><th>學生</th><th>目前點數</th><th>學校</th><th>課程</th></tr>
            ${pointRows.map((row,index)=>`
              <tr>
                <td>${index+1}</td>
                <td><b>${escapeHtml(row.student.name)}</b></td>
                <td>⭐ ${row.points}</td>
                <td>${escapeHtml(studentSchoolNames(row.student.id))}</td>
                <td>${escapeHtml(studentClassNames(row.student.id))}</td>
              </tr>
            `).join("") || `<tr><td colspan="5">目前沒有學生。</td></tr>`}
          </table>
        </section>
      ` : ""}

      ${statsTab==='xp' ? `
        <section class="card col-12">
          <h3>✨ XP 經驗值排名｜${escapeHtml(scopeLabel)}</h3>
          <table class="table">
            <tr><th>排名</th><th>學生</th><th>XP</th><th>冒險等級</th><th>主要成長</th></tr>
            ${xpRows.map((row,index)=>`
              <tr>
                <td>${index+1}</td>
                <td><b>${escapeHtml(row.student.name)}</b></td>
                <td>✨ ${row.xp}</td>
                <td>LV${Number(row.level.level)||1}｜${escapeHtml(row.level.title || "")}</td>
                <td>${growthTopTypes(row.student.id,2).map(t=>`${escapeHtml(t.name)} ${t.xp}XP`).join("、") || "尚無"}</td>
              </tr>
            `).join("") || `<tr><td colspan="5">目前沒有 XP 紀錄。</td></tr>`}
          </table>
        </section>
      ` : ""}

      ${statsTab==='level' ? `
        <section class="card col-12">
          <h3>🎵 排笛等級排名｜${escapeHtml(scopeLabel)}</h3>
          <table class="table">
            <tr><th>排名</th><th>學生</th><th>排笛等級</th><th>學校</th><th>課程</th></tr>
            ${levelRows.map((row,index)=>`
              <tr>
                <td>${index+1}</td>
                <td><b>${escapeHtml(row.student.name)}</b></td>
                <td>${escapeHtml(row.label)}</td>
                <td>${escapeHtml(studentSchoolNames(row.student.id))}</td>
                <td>${escapeHtml(studentClassNames(row.student.id))}</td>
              </tr>
            `).join("") || `<tr><td colspan="5">目前沒有學生。</td></tr>`}
          </table>
        </section>
      ` : ""}

      ${statsTab==='attendance' ? `
        <section class="card col-12">
          <h3>📅 出席率排名｜${escapeHtml(scopeLabel)}</h3>
          <table class="table">
            <tr><th>排名</th><th>學生</th><th>出席率</th><th>出席 / 已點名</th><th>課程</th></tr>
            ${attendanceRows.map((row,index)=>`
              <tr>
                <td>${index+1}</td>
                <td><b>${escapeHtml(row.student.name)}</b></td>
                <td>${row.rate}%</td>
                <td>${row.present} / ${row.total}</td>
                <td>${escapeHtml(studentClassNames(row.student.id))}</td>
              </tr>
            `).join("") || `<tr><td colspan="5">目前沒有出席資料。</td></tr>`}
          </table>
        </section>
      ` : ""}

      ${statsTab==='rewards' ? `
        <section class="card col-12">
          <h3>🎁 兌換統計</h3>
          <table class="table">
            <tr><th>獎品</th><th>兌換次數</th><th>消耗點數</th></tr>
            ${rewardRows.map(row=>`
              <tr>
                <td>${escapeHtml(row.name)}</td>
                <td>${row.count}</td>
                <td>${row.totalCost}</td>
              </tr>
            `).join("") || `<tr><td colspan="3">尚無兌換紀錄。</td></tr>`}
          </table>
        </section>
      ` : ""}

      ${statsTab==='forgot' ? renderForgotStatsCard(students, scopeLabel) : ""}
      ${statsTab==='summary' ? renderTermSummaryCard(students, scopeLabel) : ""}
      ${statsTab==='care' ? renderCareCard(students, scopeLabel) : ""}
      ${statsTab==='logs' ? `
        <section class="card col-12">
          <h3>📝 最近操作紀錄</h3>
          <table class="table">
            <tr><th>時間</th><th>類型</th><th>內容</th></tr>
            ${logs.map(log=>`
              <tr>
                <td>${formatDateTime(log.date)}</td>
                <td>${escapeHtml(log.type)}</td>
                <td>${escapeHtml(log.message)}</td>
              </tr>
            `).join("")}
          </table>
        </section>
      ` : ""}
    </div>
  `;
}


function studentClassNames(studentId){
  return state.enrollments
    .filter(e=>e.studentId===studentId)
    .map(e=>className(e.classId))
    .join("、");
}

/* =========================================================
   9. HISTORY
   ========================================================= */
function renderHistory(){
  ensureHistoryContext();
  document.getElementById("app").innerHTML = `
    <div class="tabs">
      <button class="${historyTab==='points'?'active':''}" onclick="historyTab='points'; render()">點數紀錄</button>
      <button class="${historyTab==='courses'?'active':''}" onclick="historyTab='courses'; render()">課程紀錄歷史</button>
      <button class="${historyTab==='attendance'?'active':''}" onclick="historyTab='attendance'; render()">點名紀錄</button>
    </div>
    <div id="historyBody"></div>
  `;
  if(historyTab === "points") renderPointHistory();
  if(historyTab === "courses") renderCourseHistory();
  if(historyTab === "attendance") renderAttendanceHistory();
}
function renderHistoryFilters({student=true,course=true}={}){
  const students = studentsByClass(historyContext.classId);
  return `
    <section class="card">
      <div class="row">
        <div class="f4">
          <label>學校</label>
          <select onchange="historyContext.schoolId=this.value; historyContext.classId=null; historyContext.studentId=null; render()">${optionList(activeSchools(),historyContext.schoolId)}</select>
        </div>
        <div class="f4">
          <label>課程</label>
          <select onchange="historyContext.classId=this.value; historyContext.studentId=null; render()">${optionList(classesBySchool(historyContext.schoolId),historyContext.classId)}</select>
        </div>
        ${student ? `<div class="f4"><label>學生</label><select onchange="historyContext.studentId=this.value; render()">${optionList(students,historyContext.studentId,s=>`${s.name}（${seatOf(s, historyContext.classId)||"-"}號）`)}</select></div>` : ""}
      </div>
    </section>
  `;
}
function renderPointHistory(){
  const logs = state.pointLogs
    .filter(log => !historyContext.studentId || log.studentId === historyContext.studentId)
    .slice()
    .reverse();
  document.getElementById("historyBody").innerHTML = `
    ${renderHistoryFilters({student:true})}
    <section class="card">
      <h3>⭐ 點數紀錄</h3>
      ${logs.length ? `<table class="table"><tr><th>時間</th><th>學生</th><th>變動</th><th>原因</th></tr>${logs.map(log=>{
        const s = findById(state.students,log.studentId);
        return `<tr><td>${formatDateTime(log.date)}</td><td>${escapeHtml(s?.name||"")}</td><td>${Number(log.amount)>0?"+":""}${log.amount}</td><td>${escapeHtml(log.reason||"")}</td></tr>`;
      }).join("")}</table>` : `<div class="note">尚無點數紀錄。</div>`}
    </section>
  `;
}
function renderCourseHistory(){
  const logs = state.courseNotes
    .filter(n => !historyContext.classId || n.classId === historyContext.classId)
    .slice()
    .sort((a,b)=> b.date.localeCompare(a.date));
  document.getElementById("historyBody").innerHTML = `
    ${renderHistoryFilters({student:false})}
    <section class="card">
      <h3>📚 課程紀錄歷史</h3>
      ${logs.length ? `<div class="history-list">${logs.map(n=>{
        const c = findById(state.classes,n.classId);
        return `<div class="history-item"><b>${escapeHtml(n.date)}｜${escapeHtml(schoolName(c?.schoolId))}・${escapeHtml(c?.name||"")}</b><br>${escapeHtml(n.content||"").replace(/\n/g,"<br>")}</div>`;
      }).join("")}</div>` : `<div class="note">尚無課程紀錄。</div>`}
    </section>
  `;
}
function renderAttendanceHistory(){
  const logs = state.attendance
    .filter(a => !historyContext.classId || a.classId === historyContext.classId)
    .slice()
    .sort((a,b)=> b.date.localeCompare(a.date));
  document.getElementById("historyBody").innerHTML = `
    ${renderHistoryFilters({student:false})}
    <section class="card">
      <h3>✅ 點名紀錄</h3>
      ${logs.length ? `<table class="table"><tr><th>日期</th><th>課程</th><th>學生</th><th>狀態</th></tr>${logs.map(a=>{
        const s=findById(state.students,a.studentId);
        return `<tr><td>${escapeHtml(a.date)}</td><td>${escapeHtml(className(a.classId))}</td><td>${escapeHtml(s?.name||"")}</td><td><span class="status-pill ${statusClass(a.status)}">${statusText(a.status)}</span></td></tr>`;
      }).join("")}</table>` : `<div class="note">尚無點名紀錄。</div>`}
    </section>
  `;
}

/* =========================================================
   10. SETTINGS
   ========================================================= */

/* =========================================================
   2026-12-28 教學手冊重寫
   - 上面：搜尋框＋目錄；每一段可以收合（預設只打開「每學期開始」）
   - 每一項旁邊有「👉 打開這個畫面」直接跳過去
   - 只寫系統裡真的有的功能（拿掉教學快照、班級狀態紀錄）；教學理念照原本的意思保留
   - 「每學期開始」的勾選記在這台裝置（每個學期各一份）
   ========================================================= */
const GUIDE_SECTIONS = [
  {id:"term", icon:"🗓", title:"每學期開始要做的事", check:true, items:[
    {t:"確認學年／學期、學校、課程和學生", d:"新學期先到設定中心看一下：學年/學期對不對、這學期的課程（班級）和學生有沒有建好。", go:["settings","terms"]},
    {t:"產生每週上課日期", d:"上課介面 → 出席表 → 打開行事曆 → 最下面「⚙️ 一次產生每週上課日期」。按「📅 一次產生所有班的日期」只要填開學日，每一班照設定中心「課表」的星期幾排（已經有日期的班不會動）；也可以只排這一班。還不知道最後一堂是哪天就先排 20 週，確定後在行事曆點最後一堂 →「✂️ 刪除這天以後的日期」（可以整間學校一起刪），不夠再「＋ 往後加」。", go:["classroom","calendar"]},
    {t:"匯入國定假日", d:"行事曆右上角「📥 匯入國定假日」。會依上面選的學期列出假日（依人事總處辦公日曆表），不要的可以取消勾選。", go:["classroom","calendar"]},
    {t:"標考試日", d:"在行事曆點考試那天 →「📝 標成考試日」，填考試名稱（例如第一次期中考）。出席表那一欄會標紫色的「考」。", go:["classroom","calendar"]},
    {t:"設提醒", d:"在考試那天「📌 寫記事」，例如「準備考卷」，選「🔔 前 2 週」。時間到了上課介面最上面會出現提醒。", go:["classroom","calendar"]}
  ]},
  {id:"end", icon:"🏁", title:"學期結束要做的事", check:true, items:[
    {t:"匯出學期紀錄（Excel）", d:"課程紀錄 → 最上面「📤 匯出學期紀錄」：選學期和範圍（這個班／同年級／整間學校），存成 Excel 留底或交給學校。", go:["classroom","notes"]},
    {t:"匯出考試成績", d:"左邊「考試成績」，選這學期的每一次考試，按「⬇️ 匯出 Excel」或「🖨️ 列印」。", go:["scores"]},
    {t:"看學期摘要、列印期末小卡", d:"統計排行 →「🧾 學期摘要」：每位學生的出席率、點數、XP、作業、評語。「🖨️ 列印期末小卡」可以發給學生或家長，「📋 複製表格」可以貼到 Excel。", go:["stats","summary"]},
    {t:"上傳雲端、下載備份檔", d:"右上角「⬆️ 上傳雲端」，再到設定中心 → 備份 →「💾 下載備份檔」，存到電腦或隨身碟。這學期的資料就有兩份保險。", go:["settings","backup"]},
    {t:"建立下學期", d:"設定中心 → 學年/學期：「新增學期」。下學期開始後，回到這份手冊做「每學期開始要做的事」。", go:["settings","terms"]}
  ]},
  {id:"lesson", icon:"🎵", title:"每堂課", items:[
    {t:"點名", d:"上課介面 →「點名操作」，或左上角「開始上課」進入上課模式。點名時可以順便加 XP、記成長日誌和評語。", go:["classroom","rollcall"]},
    {t:"出席表", d:"點空白格＝打勾出席；點已經點過的格子可以改成假、病、遲、缺。點日期標題可以「全班到齊」、標考試日、設放假、刪除這個日期。", go:["classroom","attendance"]},
    {t:"課程紀錄", d:"「課程紀錄」分頁：本週主線、今天課堂流程（按住 ⠿ 可以拖拉排順序）、提醒事項、回家功課、課堂備註、🏷 教學標籤、成長亮點。打字停下來就自動存並上傳。", go:["classroom","notes"]},
    {t:"下次追蹤", d:"今天沒教完的，寫在「提醒事項」。下週打開課程紀錄，最上面的「📚 上週課堂回顧」就會看到。", go:["classroom","notes"]},
    {t:"40 分鐘課堂流程範例", d:"5 分鐘｜登入冒險：點名、確認今日任務\n10 分鐘｜技能修行：長音、音色、運舌或節奏\n10 分鐘｜任務挑戰：視譜、節奏接龍、小組挑戰\n10 分鐘｜Boss 合奏：短句、二重奏或曲目段落\n5 分鐘｜成長回顧：記錄 XP、成長日誌與下次提醒"}
  ]},
  {id:"cal", icon:"📅", title:"出席表與行事曆", items:[
    {t:"兩週／整個月、這班／這所學校／全部學校", d:"行事曆預設只看這週和下週，要看整個月按「整個月」。切到「全部學校」可以一次看所有班：平常上課只寫「N 班上課」，補課、考試、放假、記事才列出來；點那天可以「切到這班」。", go:["classroom","calendar"]},
    {t:"補課、放假、刪除日期", d:"切到「這班」，在行事曆點那天：「＋ 加成上課日（補課）」、「🏖 這天放假」（可以只放這班、整間學校，或那天所有學校的課）、「🗑 刪除這個日期」、「✂️ 刪除這天以後的日期」（學期提早結束時用，點過名的日子會留著）。", go:["classroom","calendar"]},
    {t:"調課", d:"在行事曆或出席表點原本上課那天 →「🔁 調到別天…」，選新的日期：原本那天從出席表拿掉（行事曆寫「↪ 調到 幾月幾號」），新的那天加進來標「調」。可以只調這班，或這所學校那天的所有班；考試日和這班的記事可以一起搬。點過名的日子不能調。調錯了點新的那天「↩️ 取消調課」。以前用補課加的那天，可以按「🔁 其實是調課」補上原本是哪天。", go:["classroom","calendar"]},
    {t:"記事與提醒", d:"點任何一天 →「📌 寫記事」，可以選只有這班或所有班，也可以設「🔔 前幾天提醒」。有記事的日期，出席表那天會標 📌。", go:["classroom","calendar"]},
    {t:"個別上課的班（例如鋼琴學生）", d:"同一班的學生上課時間各自不同時：設定中心 → 課表，選這班、勾「是個別上課」，再替每位學生各新增一筆時段（星期幾、幾點）。出席表上那天不用來的學生標「不用上」（不算沒點名），出席人數只算那天該來的人，學生在別天來上課那格會標「補」；「全班到齊」只替該來的人打勾；開始上課依現在的時間只列那位學生（可以按「顯示全班」）。學生改時間：在課表那一筆按「⏭ 從某天起改」，以前的紀錄不會變。", go:["settings","schedule"]},
    {t:"出席率怎麼算", d:"出席率＝（出席＋遲到）÷ 已點名的次數；還沒上的課、請假、病假另外列。遲到算有來上課（出席人數、出席率都算），但遲到不加出席點數。"}
  ]},
  {id:"prog", icon:"📚", title:"班級進度", items:[
    {t:"譜／曲目、學習單／習作", d:"「班級進度」分頁有兩張卡片：譜和曲目一張，學習單和習作一張。可以拍照、標「練習中」「學會了」。", go:["classroom","progress"]},
    {t:"教過的歌曲", d:"下方會統計這班教過哪些歌、學會了幾首，同一首歌教過好幾堂只算一首。", go:["classroom","progress"]},
    {t:"跟同年級比", d:"「🏫 跟同年級比」用班名判斷年級，不同學校的同年級一起比：別班教了、這班還沒教的歌，和這班先教的歌。也可以切「同校」或「全部」。", go:["classroom","progress"]}
  ]},
  {id:"score", icon:"📝", title:"成績、考試與能力", items:[
    {t:"作業成績", d:"上課介面 →「📝 作業成績」分頁。", go:["classroom","grades"]},
    {t:"考試成績", d:"左邊「考試成績」。建好的考試名稱，標考試日時會自動帶入。", go:["scores"]},
    {t:"升級考試", d:"左邊「升級考試」：正式的排笛等級認證。", go:["exam"]},
    {t:"七大魔法能力", d:"學生的成長檔案和上課模式的學生面板裡有七角形：實線是這位學生，虛線是班平均，看得出比班上強或弱的地方。"}
  ]},
  {id:"tags", icon:"🏷", title:"教學標籤", items:[
    {t:"怎麼加", d:"課程紀錄 → 今天課堂流程下面的「🏷 教學標籤」：點 #節奏、#高音 這些就加上，再點一次拿掉；也可以自己打新的標籤，例如 #同步。", go:["classroom","notes"]},
    {t:"用標籤找以前的課", d:"標籤下面「🔎 找以前的課」點一個標籤，會列出所有班、所有日期用過這個標籤的課（做了什麼、備註、提醒），點一筆就跳到那班那天。目的不是分類而已，而是看出自己常卡在哪裡、哪種課最有效。", go:["classroom","notes"]},
    {t:"這學期練了什麼", d:"「班級進度」分頁下面的「🏷 這學期練了什麼」：每個標籤練了幾堂、上次是哪天，超過 4 週沒練會標出來；沒用過的標籤列在「還沒練」。排下學期的課可以參考。", go:["classroom","progress"]}
  ]},
  {id:"sync", icon:"☁️", title:"同步與備份", items:[
    {t:"換裝置", d:"在原本那台按右上角「⬆️ 上傳雲端」，到另一台按「⬇️ 讀取雲端」。往下捲時同步列會縮成小膠囊，點一下就展開。課程紀錄打字時會自動上傳。"},
    {t:"每個月下載備份檔", d:"設定中心 → 備份 →「💾 下載備份檔」，存到電腦或隨身碟（超過 30 天沒下載會提醒）。萬一雲端出問題，可以在同一頁「匯入備份 JSON」救回來。Google Sheet 是額外的保險，可用可不用。", go:["settings","backup"]},
    {t:"雲端上傳歷史", d:"每次上傳雲端都會自動多存一份快照。資料被蓋掉時，可以在設定中心 → 備份 →「雲端上傳歷史」挑一版救回來。", go:["settings","backup"]}
  ]},
  {id:"idea", icon:"🧭", title:"教學理念", items:[
    {t:"排笛等級＝正式能力", d:"升級考代表真正的演奏能力，例如音域、氣息、節奏、視譜、曲目與合奏。這套制度要保持嚴謹，不被 XP 或獎品點數干擾。"},
    {t:"XP／魔力值＝成長歷程", d:"XP 不拿來兌換獎品，而是累積成冒險等級與稱號。它代表努力、嘗試、幫助同學與持續練習。"},
    {t:"點數＝可消耗金幣", d:"點數可以兌換獎品；XP 不會被花掉。這樣學生即使換了獎品，也不會覺得自己的成長被扣掉。"},
    {t:"成長日誌＝魔法修行紀錄", d:"老師快速記錄氣息、音色、節奏、視譜、合奏、幫助同學等進步，讓學生知道「我今天哪裡變好了」。"},
    {t:"主線世界觀", d:"冒險章節不是死課綱，而是「理想主線」。現實課堂可能因為音樂會、比賽、學校活動而偏離進度，這是正常的。所以系統分成三層：🗺️ 主線章節（理想）、📒 今天課堂（現實）、🌱 成長亮點（學生進步）。"},
    {t:"教學劇情化", d:"不要只寫「今天教節奏」，而是「突破節奏森林第二層」。學生更有參與感，老師回頭看時也像在讀一整年的冒險故事。"}
  ]},
  {id:"faq", icon:"❓", title:"常見問題", items:[
    {t:"換了裝置，資料不見了？", d:"資料不會自己跑到別台。先在原本那台按「⬆️ 上傳雲端」，再到這台按「⬇️ 讀取雲端」。"},
    {t:"誤按 XP 怎麼辦？", d:"在學生的成長日誌按「修正 -5」或「修正 -10」，或刪掉那一筆。建議負 XP 只用在修正誤按，不用來懲罰學生。"},
    {t:"遲到為什麼沒有加點？", d:"遲到算有來上課，出席人數和出席率都會算進去；但遲到是一種提醒，所以不加出席點數。"},
    {t:"出席表少了一天？", d:"那天可能被設成放假，或被刪除了。到行事曆點那天：放假的按「↩️ 改回上課」，刪掉的按「＋ 加成上課日」。點過名的紀錄不會因為刪日期而消失。", go:["classroom","calendar"]},
    {t:"刪錯學習單或照片？", d:"刪學習單時會問照片要不要一起刪。刪掉的東西沒辦法直接復原，只能從備份檔或雲端上傳歷史救回整份資料，所以每個月記得下載備份。", go:["settings","backup"]},
    {t:"國定假日是哪一年的？", d:"目前內建到 2027 年底。人事總處大約每年 6 月公布隔年的辦公日曆表，到時候要更新程式才會有新一年的假日。學期有一部分還沒有資料時（例如上學期跨到隔年 1 月），匯入畫面會用 ⚠️ 提醒你哪幾天要自己補。"}
  ]}
];
let guideOpen = null, guideSearching = false;
function guideOpenSet(){
  if(guideOpen) return guideOpen;
  try{ const v = JSON.parse(localStorage.getItem("bt_guide_open") || "null"); if(Array.isArray(v)) return (guideOpen = new Set(v)); }catch(e){}
  return (guideOpen = new Set(["term"]));
}
function guideToggle(id, open){
  if(guideSearching) return;   /* 搜尋時自動打開的段落不算老師自己打開的 */
  const s = guideOpenSet();
  if(open) s.add(id); else s.delete(id);
  try{ localStorage.setItem("bt_guide_open", JSON.stringify([...s])); }catch(e){}
}
/* 勾選清單：「每學期開始」沿用原本的 key（舊的勾選不會不見），其他清單多加段落 id */
function guideCheckKey(sec){
  const pre = "bt_guide_check_" + (sec && sec !== "term" ? sec + "_" : "");
  try{ return pre + (classContext.termId || currentAcademicTermId()); }catch(e){ return pre.replace(/_$/, ""); }
}
function guideChecks(sec){ try{ return JSON.parse(localStorage.getItem(guideCheckKey(sec)) || "{}") || {}; }catch(e){ return {}; } }
function guideCheck(sec, i, on){
  const c = guideChecks(sec); if(on) c[i] = 1; else delete c[i];
  try{ localStorage.setItem(guideCheckKey(sec), JSON.stringify(c)); }catch(e){}
  const total = (GUIDE_SECTIONS.find(s => s.id === sec) || {items:[]}).items.length;
  const el = document.getElementById("guideCount-" + sec);
  if(el) el.textContent = `${Object.keys(c).length}/${total}`;
}
/* 👉 打開這個畫面 */
function guideGo(page, sub){
  if(page === "classroom" && sub){
    classroomTab = sub === "calendar" ? "attendance" : sub;
    if(sub === "calendar"){ try{ attCalToggle(true); }catch(e){} }
  }
  if(page === "settings" && sub) settingsTab = sub;
  if(page === "stats" && sub) statsTab = sub;
  document.querySelector(`.nav button[data-page="${page}"]`)?.click();
  window.scrollTo(0, 0);
  if(sub === "calendar") setTimeout(() => { try{ document.querySelector("details.att-cal")?.scrollIntoView({block:"start", behavior:"smooth"}); }catch(e){} }, 60);
}
function guideJump(id){
  const d = document.getElementById("guide-" + id);
  if(!d) return;
  guideSearching = false;
  d.open = true;
  d.scrollIntoView({block:"start", behavior:"smooth"});
}
function guideSearch(q){
  const words = String(q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  let hits = 0;
  if(words.length) guideSearching = true;
  document.querySelectorAll(".guide-sec").forEach(sec => {
    let n = 0;
    sec.querySelectorAll(".guide-item").forEach(it => {
      const ok = !words.length || words.every(w => it.textContent.toLowerCase().includes(w));
      it.hidden = !ok; if(ok) n++;
    });
    sec.hidden = !n;
    if(words.length && n) sec.open = true;
    hits += n;
  });
  const e = document.getElementById("guideNoHit");
  if(e) e.hidden = !words.length || hits > 0;
  if(!words.length){
    document.querySelectorAll(".guide-sec").forEach(sec => { sec.open = guideOpenSet().has(sec.dataset.id); });
    setTimeout(() => { guideSearching = false; }, 0);   /* 等收合的 toggle 事件跑完再恢復記錄 */
  }
}
function renderGuide(){
  guideSearching = false;
  const open = guideOpenSet();
  const nl = s => escapeHtml(s).replace(/\n/g, "<br>");
  const goBtn = go => go ? `<button type="button" class="guide-go" onclick="guideGo('${go[0]}','${go[1] || ""}')">👉 打開這個畫面</button>` : "";
  document.getElementById("app").innerHTML = `
    <section class="card guide-head">
      <h2>📖 排笛魔法師｜使用手冊</h2>
      <p class="guide-intro">這套系統把排笛學習設計成「持續成長的音樂冒險」：正式等級負責能力認證，XP 負責看見努力與進步，點數保留給獎品兌換。</p>
      <input id="guideSearchInput" class="guide-search" type="search" placeholder="🔎 搜尋，例如：補課、國定假日、遲到、備份" oninput="guideSearch(this.value)" aria-label="搜尋手冊">
      <nav class="guide-toc" aria-label="目錄">${GUIDE_SECTIONS.map(s => `<button type="button" onclick="guideJump('${s.id}')">${s.icon} ${escapeHtml(s.title)}</button>`).join("")}</nav>
      <div id="guideNoHit" class="small-muted" hidden>找不到符合的內容，換個關鍵字試試。</div>
    </section>
    ${GUIDE_SECTIONS.map(s => { const checks = s.check ? guideChecks(s.id) : {}; return `
      <details class="card guide-sec" id="guide-${s.id}" data-id="${s.id}" ${open.has(s.id) ? "open" : ""} ontoggle="guideToggle('${s.id}', this.open)">
        <summary><span class="guide-sec-title">${s.icon} ${escapeHtml(s.title)}</span>${s.check ? `<span class="guide-count" id="guideCount-${s.id}">${Object.keys(checks).length}/${s.items.length}</span>` : ""}</summary>
        <div class="guide-items ${s.check ? "is-check" : ""} ${s.id === "idea" ? "is-grid" : ""}">
          ${s.items.map((it, i) => `
            <div class="guide-item">
              ${s.check ? `<input type="checkbox" class="guide-cb" aria-label="${escapeHtml(it.t)}" ${checks[i] ? "checked" : ""} onchange="guideCheck('${s.id}', ${i}, this.checked)">` : ""}
              <div class="guide-item-body"><b>${s.check ? `${i + 1}. ` : ""}${escapeHtml(it.t)}</b><p>${nl(it.d)}</p>${goBtn(it.go)}</div>
            </div>`).join("")}
        </div>
        ${s.check ? `<div class="small-muted guide-check-note">勾選記在這台裝置，每個學期各一份。</div>` : ""}
      </details>`; }).join("")}
  `;
}


/* =========================================================
   PRODUCT MANUAL MODULE
   ========================================================= */


function renderSettings(){
  document.getElementById("app").innerHTML = `
    ${[
      ["常用",[["students","學生"],["classes","課程"],["schools","學校"],["terms","學年/學期"],["schedule","課表"],["basic","系統/點數"],["grading","成績與兌換"],["backup","備份"]]],
      ["進階",[["levels","分級制度"],["fields","能力欄位"],["growth","成長設定"],["curriculum","課綱母版"],["modeTemplates","模式模板"]]]
    ].map(([group,tabs],i)=>`<div class="tabs settings-tabs ${i ? "settings-tabs-adv" : ""}"><span class="settings-tabs-label">${group}</span>${tabs.map(([id,name])=>`<button class="${settingsTab===id ? "active" : ""}" onclick="settingsTab='${id}'; render()">${name}</button>`).join("")}</div>`).join("")}
    <div id="settingsBody"></div>
  `;

  if(settingsTab === "basic") renderBasicSettings();
  if(settingsTab === "schools") renderSchoolSettings();
  if(settingsTab === "terms") renderTermSettings();
  if(settingsTab === "classes") renderClassSettings();
  if(settingsTab === "students") renderStudentSettings();
  if(settingsTab === "levels") renderLevelSettings();
  if(settingsTab === "fields") renderFieldSettings();
  if(settingsTab === "growth") renderGrowthSettings();
  if(settingsTab === "curriculum") renderCurriculumSettings();
  if(settingsTab === "modeTemplates") renderModeTemplateSettings();
  if(settingsTab === "schedule") renderScheduleSettings();
  if(settingsTab === "backup") renderBackupSettings();
  if(settingsTab === "grading") renderGradingSettings();
}

function renderBasicSettings(){
  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>⚙️ 系統與點數規則</h3>
      <div class="row">
        <div class="f6"><label>系統名稱</label><input value="${escapeHtml(state.settings.systemName)}" onchange="state.settings.systemName=this.value; saveState(); render()"></div>
        <div class="f3"><label>出席點數</label><input type="number" value="${state.settings.attendPoint}" onchange="state.settings.attendPoint=Number(this.value); saveState()"></div>
        <div class="f3"><label>升級獎勵點數</label><input type="number" value="${state.settings.upgradeReward}" onchange="state.settings.upgradeReward=Number(this.value); saveState()"></div>
      </div>
      <div class="row forgot-settings">
        ${forgotItems().map(it=>`<div class="f3"><label>${it.icon} ${it.name} 扣點</label><input type="number" min="0" value="${forgotPointFor(it.id)}" onchange="state.settings.forgotPoints={...(state.settings.forgotPoints||{}),${it.id}:Math.abs(Number(this.value)||0)}; saveState()"></div>`).join("")}
        <div class="f3"><label>常忘帶提醒（本學期幾次）</label><input type="number" min="1" value="${forgotAlertThreshold()}" onchange="state.settings.forgotAlert=Math.max(1,Number(this.value)||3); saveState()"></div>
      </div>
      <div class="row device-name-setting">
        <div class="f4"><label>📱 這台裝置名稱</label><input id="deviceNameInput" maxlength="20" value="${escapeHtml(getDeviceName())}" placeholder="${escapeHtml(autoDeviceName())}" onchange="this.value=setDeviceName(this.value)"></div>
        <div class="f8 note" style="align-self:end">上傳時會記下這個名稱，別台就會看到「雲端有較新資料（${escapeHtml(getDeviceName())} 今天 14:32）」。只存在這台裝置，每台各自設定；清空會恢復自動判斷。</div>
      </div>
      <hr>
      <h3>⭐ 上課介面點數按鈕</h3>
      <div class="note">這裡新增的項目，會直接出現在「上課介面」每位學生右側的快速按鈕。例如：認真練習 +2、忘記帶譜 -1、幫忙收樂器 +3。</div>
      <div class="row">
        <div class="f4"><label>按鈕名稱</label><input id="newPointActionName" placeholder="例如：認真練習"></div>
        <div class="f3"><label>點數變化</label><input id="newPointActionAmount" type="number" value="1"></div>
        <div class="f3"><label>排序</label><input id="newPointActionOrder" type="number" value="${(state.pointActions || []).length + 1}"></div>
        <div class="f2"><button class="btn primary" onclick="addPointAction()">新增項目</button></div>
      </div>
      <table class="table">
        <tr><th>名稱</th><th>點數</th><th>排序</th><th>狀態</th><th>操作</th></tr>
        ${(state.pointActions || []).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)).map(action=>`
          <tr class="${action.active===false?'inactive-row':''}">
            <td><input value="${escapeHtml(action.name)}" onchange="findById(state.pointActions,'${action.id}').name=this.value; saveState()"></td>
            <td><input type="number" value="${Number(action.amount)||0}" onchange="findById(state.pointActions,'${action.id}').amount=Number(this.value); saveState()"></td>
            <td><input type="number" value="${Number(action.order)||0}" onchange="findById(state.pointActions,'${action.id}').order=Number(this.value); saveState()"></td>
            <td>${action.active===false ? "停用" : "啟用"}</td>
            <td>
              <button class="btn small ${action.active===false?'primary':'ghost'}" onclick="togglePointAction('${action.id}')">${action.active===false ? "啟用" : "停用"}</button>
              <button class="btn red small" onclick="deletePointAction('${action.id}')">刪除</button>
            </td>
          </tr>
        `).join("")}
      </table>
    </section>
  `;
}

function addPointAction(){
  const name = document.getElementById("newPointActionName").value.trim();
  const amount = Number(document.getElementById("newPointActionAmount").value);
  const order = Number(document.getElementById("newPointActionOrder").value) || (state.pointActions || []).length + 1;
  if(!name) return alert("請輸入按鈕名稱");
  if(!state.pointActions) state.pointActions = [];
  state.pointActions.push({id:makeId(),name,amount,order,active:true});
  saveState();
  render();
}

function togglePointAction(id){
  const action = findById(state.pointActions,id);
  if(!action) return;
  action.active = action.active === false ? true : false;
  saveState();
  render();
}

function deletePointAction(id){
  const action = findById(state.pointActions,id);
  if(!action) return;
  if(!confirm("確定刪除「" + action.name + "」這個上課點數按鈕？")) return;
  state.pointActions = state.pointActions.filter(a => a.id !== id);
  saveState();
  render();
}

function renderSchoolSettings(){
  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>🏫 學校設定</h3>
      <div class="row">
        <div class="f9"><label>新增學校</label><input id="newSchoolName" placeholder="例如：康樂國小"></div>
        <div class="f3"><button class="btn primary" onclick="addSchool()">新增學校</button></div>
      </div>
      <hr>
      <table class="table">
        <tr><th>學校名稱</th><th>狀態</th><th>操作</th></tr>
        ${state.schools.map(s=>`
          <tr class="${s.active===false?'inactive-row':''}">
            <td><input value="${escapeHtml(s.name)}" onchange="findById(state.schools,'${s.id}').name=this.value; saveState()"></td>
            <td>${s.active===false ? "停用" : "啟用"}</td>
            <td>
              <button class="btn ${s.active===false?'primary':'ghost'} small" onclick="toggleSchool('${s.id}')">${s.active===false ? "啟用" : "停用"}</button>
              <button class="btn red small" onclick="deleteSchoolForever('${s.id}')">刪除學校</button>
            </td>
          </tr>
        `).join("")}
      </table>
    </section>
  `;
}

function addSchool(){
  const input = document.getElementById("newSchoolName");
  const name = input.value.trim();
  if(!name) return;
  state.schools.push({id:makeId(),name,active:true});
  saveState();
  render();
}
function toggleSchool(id){
  const school = findById(state.schools,id);
  if(!school) return;
  school.active = !school.active;
  saveState();
  render();
}

function deleteSchoolForever(id){
  const school = findById(state.schools,id);
  if(!school) return;
  const relatedClasses = state.classes.filter(c => c.schoolId === id);
  const hasStudents = relatedClasses.some(c => state.enrollments.some(e => e.classId === c.id));
  let msg = "確定要永久刪除「" + school.name + "」嗎？\n\n這會一併刪除該學校底下的課程與課程歸屬。";
  if(!confirm(msg)) return;

  const classIds = relatedClasses.map(c => c.id);
  const orphans = studentsOrphanedBy(classIds);
  const purge = askPurgeOrphans(orphans);
  state.schools = state.schools.filter(s => s.id !== id);
  state.classes = state.classes.filter(c => c.schoolId !== id);
  state.enrollments = state.enrollments.filter(e => !classIds.includes(e.classId));
  state.attendance = state.attendance.filter(a => !classIds.includes(a.classId));
  state.courseNotes = state.courseNotes.filter(n => !classIds.includes(n.classId));
  state.lessonImages = ensureArray(state.lessonImages).filter(x => !classIds.includes(x.classId));
  state.lessonReminderDone = ensureArray(state.lessonReminderDone).filter(x => !classIds.includes(x?.classId));
  state.homeworkChecks = ensureArray(state.homeworkChecks).filter(x => !classIds.includes(x?.classId));
  state.classMaterials = ensureArray(state.classMaterials).filter(x => !classIds.includes(x?.classId));
  state.assignments = ensureArray(state.assignments).filter(x => !classIds.includes(x?.classId));
  state.careNotes = ensureArray(state.careNotes).filter(x => !classIds.includes(x?.classId));
  if(state.gradeSettings?.classes) classIds.forEach(cid=>{ delete state.gradeSettings.classes[cid]; });
  if(state.gradeSettings?.schools) delete state.gradeSettings.schools[id];

  if(classContext.schoolId === id){ classContext.schoolId = null; classContext.classId = null; }
  if(examContext.schoolId === id){ examContext.schoolId = null; examContext.classId = null; examContext.studentId = null; }
  if(historyContext.schoolId === id){ historyContext.schoolId = null; historyContext.classId = null; historyContext.studentId = null; }
  if(rewardContext.schoolId === id){ rewardContext.schoolId = null; rewardContext.classId = null; rewardContext.studentId = null; }
  if(purge) purgeStudents(orphans.map(s=>s.id));

  saveState();
  try{ markDirty("刪除學校"); }catch(e){}
  render();
}


function renderTermSettings(){
  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>📅 學年 / 學期設定</h3>
      <div class="note">學年/學期會用在上課介面、出席表與課程紀錄。系統會預設目前學期，也可以在這裡新增未來學期。</div>
      <div class="row">
        <div class="f3"><label>學年</label><input id="newTermYear" type="number" value="${Number(currentAcademicTermId().split("-")[0])}"></div>
        <div class="f3"><label>學期</label><select id="newTermSemester"><option value="1">上學期</option><option value="2">下學期</option></select></div>
        <div class="f4"><label>顯示名稱</label><input id="newTermName" placeholder="例如：115學年 上學期"></div>
        <div class="f2"><button class="btn primary" onclick="addAcademicTerm()">新增學期</button></div>
      </div>
      <table class="table">
        <tr><th>學期代碼</th><th>顯示名稱</th><th>狀態</th><th>操作</th></tr>
        ${(state.academicTerms || []).sort((a,b)=>a.id.localeCompare(b.id)).map(term=>`
          <tr class="${term.active===false?'inactive-row':''}">
            <td>${escapeHtml(term.id)}</td>
            <td><input value="${escapeHtml(term.name)}" onchange="findById(state.academicTerms,'${term.id}').name=this.value; saveState()"></td>
            <td>${term.active===false ? "停用" : "啟用"}</td>
            <td>
              <button class="btn ${term.active===false?'primary':'ghost'} small" onclick="toggleAcademicTerm('${term.id}')">${term.active===false ? "啟用" : "停用"}</button>
              <button class="btn red small" onclick="deleteAcademicTerm('${term.id}')">刪除</button>
            </td>
          </tr>
        `).join("")}
      </table>
    </section>

    <section class="card">
      <h3>⬆️ 新學年班級升級</h3>
      <div class="note">新學年要把某個班的學生名單升到新班級（例如三年級→四年級），請到左側「課程設定」，在該課程列按「🎓 升級」，一鍵就能複製名單，不用在這裡設定。</div>
    </section>
  `;
}

function addAcademicTerm(){
  const year = Number(document.getElementById("newTermYear").value);
  const semester = document.getElementById("newTermSemester").value;
  const customName = document.getElementById("newTermName").value.trim();
  if(!year || !semester) return alert("請輸入學年與學期");
  const id = `${year}-${semester}`;
  if(findById(state.academicTerms,id)) return alert("這個學期已存在");
  state.academicTerms.push({id,name:customName || `${year}學年 ${semester==="1"?"上學期":"下學期"}`,active:true});
  saveState();
  render();
}
function toggleAcademicTerm(id){
  const term = findById(state.academicTerms,id);
  if(!term) return;
  term.active = term.active === false ? true : false;
  saveState();
  render();
}
function deleteAcademicTerm(id){
  if(id === currentAcademicTermId()) return alert("目前學期不建議刪除，可以改為停用。");
  if(!confirm("確定刪除這個學期選項？既有出席與課程紀錄不會被刪除，但選單不再顯示。")) return;
  state.academicTerms = state.academicTerms.filter(t => t.id !== id);
  saveState();
  render();
}
function renderClassSettings(){
  const selectedSchoolId = window.classSettingSchoolId && activeSchools().some(s=>s.id===window.classSettingSchoolId)
    ? window.classSettingSchoolId
    : (activeSchools()[0]?.id || "");
  window.classSettingSchoolId = selectedSchoolId;
  const filteredClasses = state.classes
    .filter(c => c.schoolId === selectedSchoolId)
    .sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));

  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>📚 課程設定</h3>
      <div class="row">
        <div class="f4">
          <label>所屬學校</label>
          <select id="newClassSchool" onchange="window.classSettingSchoolId=this.value; render()">${optionList(activeSchools(),selectedSchoolId)}</select>
        </div>
        <div class="f4"><label>課程名稱</label><input id="newClassName" placeholder="例如：三年級、排笛隊、社團課"></div>
        <div class="f2"><label>排序</label><input type="number" id="newClassOrder" value="1"></div>
        <div class="f2"><button class="btn primary" onclick="addClass()">新增課程</button></div>
      </div>
      <hr>
      <div class="note">目前顯示：${escapeHtml(schoolName(selectedSchoolId))} 的課程。下方不再重複顯示學校名稱，介面會更乾淨。</div>
      <div class="note">🎓 新學年升級：按課程列後面的「🎓 升級」，把這個班的學生名單一鍵複製到新班級（例如三年級→四年級）。原本的班級不會被刪除或清空，你可以之後自己決定要不要停用它。</div>
      <table class="table course-clean-table">
        <tr><th>學校</th><th>課程名稱</th><th>排序</th><th>狀態</th><th>操作</th></tr>
        ${filteredClasses.map(c=>`
          <tr class="${c.active===false?'inactive-row':''}">
            <td>${escapeHtml(schoolName(c.schoolId))}</td>
            <td><input value="${escapeHtml(c.name)}" onchange="findById(state.classes,'${c.id}').name=this.value; saveState()"></td>
            <td><input type="number" value="${c.order || 1}" onchange="findById(state.classes,'${c.id}').order=Number(this.value); saveState()"></td>
            <td>${c.active===false ? "停用" : "啟用"}</td>
            <td>
              <button class="btn gold small" onclick="promoteClassOneClick('${c.id}')">🎓 升級</button>
              <button class="btn ${c.active===false?'primary':'ghost'} small" onclick="toggleClass('${c.id}')">${c.active===false ? "啟用" : "停用"}</button>
              <button class="btn red small" onclick="deleteClassForever('${c.id}')">刪除課程</button>
            </td>
          </tr>
        `).join("") || `<tr><td></td><td colspan="4">此學校尚無課程。</td></tr>`}
      </table>
    </section>
  `;
}

function suggestNextClassName(name){
  const raw = String(name || "").trim();
  const digitMatch = raw.match(/^(\d+)(.*)$/);
  if(digitMatch) return `${Number(digitMatch[1]) + 1}${digitMatch[2]}`;
  const cn = ["一","二","三","四","五","六","七","八","九","十"];
  const cnMatch = raw.match(/^([一二三四五六七八九十])(.*)$/);
  if(cnMatch){
    const idx = cn.indexOf(cnMatch[1]);
    if(idx >= 0 && idx < cn.length - 1) return `${cn[idx + 1]}${cnMatch[2]}`;
  }
  return "";
}

function promoteClassOneClick(fromClassId){
  const cls = findById(state.classes, fromClassId);
  if(!cls) return;
  const schoolId = cls.schoolId;

  const suggested = suggestNextClassName(cls.name);
  const input = prompt(`要把「${cls.name}」目前的學生名單，一鍵升到哪個新班級？\n（可以直接修改下面的名稱，例如三年級→四年級）`, suggested || cls.name);
  if(input === null) return;
  const newClassName = input.trim();
  if(!newClassName) return alert("請輸入新班級名稱。");
  if(newClassName === cls.name) return alert("新班級名稱要跟原本的班級不一樣，請輸入新的名稱（例如下一個年級）。");

  let targetClass = state.classes.find(c => c.schoolId === schoolId && c.name === newClassName);
  if(!targetClass){
    const maxOrder = Math.max(0, ...state.classes.filter(c => c.schoolId === schoolId).map(c => Number(c.order) || 0));
    targetClass = {id:makeId(), schoolId, name:newClassName, order:maxOrder + 1, active:true};
    state.classes.push(targetClass);
  }

  const rosterStudentIds = state.enrollments.filter(e => e.classId === fromClassId).map(e => e.studentId);
  rosterStudentIds.forEach(studentId=>{
    if(!state.enrollments.some(e => e.studentId === studentId && e.classId === targetClass.id)){
      state.enrollments.push({studentId, classId: targetClass.id});
    }
  });

  saveState();
  alert(`已把「${cls.name}」的 ${rosterStudentIds.length} 位學生升到「${newClassName}」。\n原本的「${cls.name}」還在，資料都沒有被刪除，你可以之後自己決定要不要停用它。`);
  window.classSettingSchoolId = schoolId;
  render();
}

function addClass(){
  const schoolId = document.getElementById("newClassSchool").value;
  const name = document.getElementById("newClassName").value.trim();
  const order = Number(document.getElementById("newClassOrder").value) || 1;
  if(!schoolId || !name) return;
  state.classes.push({id:makeId(),schoolId,name,order,active:true});
  saveState();
  render();
}
function toggleClass(id){
  const cls = findById(state.classes,id);
  if(!cls) return;
  cls.active = !cls.active;
  saveState();
  render();
}

function deleteClassForever(id){
  const cls = findById(state.classes,id);
  if(!cls) return;
  const hasStudents = state.enrollments.some(e => e.classId === id);
  let msg = "確定要永久刪除「" + cls.name + "」嗎？\n\n這會刪除該課程、課程歸屬、該課程點名與課程紀錄。";
  if(hasStudents){
    msg += "\n\n學生在其他班級的資料不受影響。";
  }
  if(!confirm(msg)) return;
  const orphans = studentsOrphanedBy([id]);
  const purge = askPurgeOrphans(orphans);

  state.classes = state.classes.filter(c => c.id !== id);
  state.enrollments = state.enrollments.filter(e => e.classId !== id);
  state.attendance = state.attendance.filter(a => a.classId !== id);
  state.courseNotes = state.courseNotes.filter(n => n.classId !== id);
  state.lessonImages = ensureArray(state.lessonImages).filter(x => x.classId !== id);
  state.lessonReminderDone = ensureArray(state.lessonReminderDone).filter(x => x?.classId !== id);
  state.homeworkChecks = ensureArray(state.homeworkChecks).filter(x => x?.classId !== id);
  state.classMaterials = ensureArray(state.classMaterials).filter(x => x?.classId !== id);
  state.assignments = ensureArray(state.assignments).filter(x => x?.classId !== id);
  state.careNotes = ensureArray(state.careNotes).filter(x => x?.classId !== id);
  if(state.gradeSettings?.classes) delete state.gradeSettings.classes[id];

  if(classContext.classId === id) classContext.classId = null;
  if(examContext.classId === id){ examContext.classId = null; examContext.studentId = null; }
  if(historyContext.classId === id){ historyContext.classId = null; historyContext.studentId = null; }
  if(rewardContext.classId === id){ rewardContext.classId = null; rewardContext.studentId = null; }
  if(purge) purgeStudents(orphans.map(s=>s.id));

  saveState();
  try{ markDirty("刪除課程"); }catch(e){}
  if(purge) showToast?.(`已刪除「${cls.name}」和 ${orphans.length} 位學生`);
  render();
}

function renderStudentSettings(){
  const selectedSchoolId = window.studentSettingSchoolId && activeSchools().some(s=>s.id===window.studentSettingSchoolId)
    ? window.studentSettingSchoolId
    : (activeSchools()[0]?.id || "");
  window.studentSettingSchoolId = selectedSchoolId;

  const schoolClasses = classesBySchool(selectedSchoolId);
  const selectedClassId = window.studentSettingClassId && schoolClasses.some(c=>c.id===window.studentSettingClassId)
    ? window.studentSettingClassId
    : (schoolClasses[0]?.id || "");
  window.studentSettingClassId = selectedClassId;

  const studentList = state.students.filter(s => {
    if(!selectedClassId){
      return state.enrollments.some(e => e.studentId === s.id && schoolClasses.some(c => c.id === e.classId))
        || !state.enrollments.some(e => e.studentId === s.id);
    }
    return state.enrollments.some(e => e.studentId === s.id && e.classId === selectedClassId);
  });

  const orphans = orphanStudents();
  document.getElementById("settingsBody").innerHTML = `
    ${orphans.length ? `<section class="card orphan-card">
      <div class="orphan-head"><h3>🧹 沒有班級的學生（${orphans.length}）</h3><button class="btn red" onclick="deleteOrphanStudents()">全部刪除</button></div>
      <div class="small-muted">這些學生原本的班級已經刪除（例如畢業班），所以不會出現在任何班級和統計裡，但點數和紀錄還留著。不需要的話可以刪除。</div>
      <div class="orphan-list">${orphans.map(s=>`<span class="orphan-chip" data-sid="${s.id}">${escapeHtml(s.name || "未命名")}<small>${Number(state.points?.[s.id]) || 0} 點</small><button type="button" aria-label="刪除 ${escapeHtml(s.name || "")}" onclick="deleteOrphanStudents(['${s.id}'])">✕</button></span>`).join("")}</div>
    </section>` : ""}
    <section class="card">
      <h3>👦 學生設定</h3>
      <div class="row">
        <div class="f3">
          <label>學校篩選</label>
          <select onchange="window.studentSettingSchoolId=this.value; window.studentSettingClassId=null; render()">
            ${optionList(activeSchools(),selectedSchoolId)}
          </select>
        </div>
        <div class="f3">
          <label>課程 / 年級篩選</label>
          <select onchange="window.studentSettingClassId=this.value; render()">
            ${optionList(schoolClasses,selectedClassId)}
          </select>
        </div>
        <div class="f6">
          <div class="note">目前只顯示「${escapeHtml(schoolName(selectedSchoolId))}｜${escapeHtml(className(selectedClassId))}」的學生，避免不同年級或課程混在一起。</div>
        </div>

        <div class="f4"><label>姓名</label><input id="newStudentName" placeholder="學生姓名"></div>
        <div class="f2"><label>座號</label><input id="newStudentSeat" placeholder="1"></div>
        <div class="f3"><label>初始階段</label><select id="newStudentStage">${optionList(stageList(),"basic")}</select></div>
        <div class="f3"><label>初始等級</label><input type="number" id="newStudentLevel" value="0"></div>
        <div class="f6">
          <label>學生照片</label>
          <input type="file" accept="image/*" onchange="handleStudentPhoto(this.files[0])">
          <input id="newStudentPhotoUrl" placeholder="或直接貼學生照片網址 https://...">
        </div>
        <div class="f3">
          <label>照片預覽</label>
          <img id="newStudentPhotoPreview" class="student-photo-preview" style="display:none">
        </div>
        <div class="f12">
          <label>所屬課程（可複選）</label>
          <div class="check-list">
            ${schoolClasses.map(c=>`
              <label class="check-chip">
                <input type="checkbox" class="newStudentClass" value="${c.id}" ${c.id===selectedClassId ? "checked" : ""}>
                ${escapeHtml(c.name)}
              </label>
            `).join("") || `<span class="small-muted">這個學校尚未建立課程，請先到「課程」設定新增。</span>`}
          </div>
        </div>
        <div class="f12"><button class="btn primary" onclick="addStudent()">新增學生</button></div>
      </div>
    </section>

    <section class="card">
      <h3>🗜️ 壓縮舊照片</h3>
      <div class="note">以前上傳的照片比較大，打開頁面時載入很慢。按下去會把舊照片都縮成小張重新上傳，畫面看起來一樣清楚。</div>
      <div class="photo-compress-row">
        <button class="btn gold" id="photoCompressBtn" ${photoCompressJob?.running ? "disabled" : ""} onclick="photoCompressAll()">🗜️ 一鍵壓縮舊照片</button>
        <div id="photoCompressStatus" role="status">${photoCompressStatusHtml()}</div>
      </div>
    </section>

    <section class="card">
      <div class="stu-list-head"><h3>學生列表｜${escapeHtml(schoolName(selectedSchoolId))}｜${escapeHtml(className(selectedClassId))}</h3>${selectedClassId ? `<button type="button" class="btn gold small join-student-btn" onclick="openJoinStudent('${selectedClassId}')">➕ 加入現有學生（別班／別校）</button>` : ""}</div>
      <table class="table">
        <tr><th>照片</th><th>姓名</th><th>座號</th><th>目前等級</th><th>課程歸屬</th><th>點數</th><th>操作</th></tr>
        ${studentList.map(s=>`
          <tr class="${s.active===false?'inactive-row':''}">
            <td>
              ${studentPhotoHtml(s,"student-avatar",{fallback:"👦",fallbackStyle:"display:flex;align-items:center;justify-content:center"})}
              <input style="margin-top:6px" value="${escapeHtml(s.photo || "")}" placeholder="照片網址" onchange="findById(state.students,'${s.id}').photo=this.value.trim(); saveState(); render()">
              <input style="margin-top:6px" type="file" accept="image/*" onchange="handleStudentPhoto(this.files[0],'${s.id}')">
            </td>
            <td><input value="${escapeHtml(s.name)}" onchange="findById(state.students,'${s.id}').name=this.value; saveState()">${otherSchoolNames(s.id, selectedSchoolId).length ? `<div class="cross-badge" title="點數、等級、紀錄兩校共用">🔁 也在 ${escapeHtml(otherSchoolNames(s.id, selectedSchoolId).join("、"))}</div>` : ""}</td>
            <td><input value="${escapeHtml(seatOf(s, selectedClassId))}" onchange="setStudentSeat('${s.id}','${selectedSchoolId}',this.value)"></td>
            <td>${escapeHtml(levelLabel(s))}</td>
            <td class="two-line">
              <div class="check-list">
                ${schoolClasses.map(c=>`
                  <label class="check-chip">
                    <input type="checkbox" ${studentEnrolledIn(s.id,c.id) ? "checked" : ""} onchange="toggleEnrollment('${s.id}','${c.id}',this.checked)">
                    ${escapeHtml(c.name)}
                  </label>
                `).join("")}
                ${classesOfStudent(s.id, true).filter(c=>c.schoolId!==selectedSchoolId).map(c=>`
                  <label class="check-chip other-school">
                    <input type="checkbox" checked onchange="toggleEnrollment('${s.id}','${c.id}',this.checked)">
                    ${escapeHtml(classLabelWithSchool(c))}
                  </label>
                `).join("")}
              </div>
            </td>
            <td>⭐ ${Number(state.points[s.id] || 0)}</td>
            <td>
              <button class="btn ${s.active===false?'primary':'ghost'} small" onclick="toggleStudentActive('${s.id}')">${s.active===false ? "啟用" : "停用"}</button>
              <button class="btn red small" onclick="deleteStudent('${s.id}')">刪除</button>
            </td>
          </tr>
        `).join("") || `<tr><td colspan="7">這個課程目前沒有學生。</td></tr>`}
      </table>
    </section>
  `;
}

function addStudent(){
  const name = document.getElementById("newStudentName").value.trim();
  if(!name) return;

  const id = makeId();
  const stageId = document.getElementById("newStudentStage").value;
  const level = Number(document.getElementById("newStudentLevel").value) || 1;

  state.students.push({
    id,
    name,
    seat:document.getElementById("newStudentSeat").value.trim(),
    stageId,
    level,
    photo:(document.getElementById("newStudentPhotoUrl")?.value.trim() || ""),
    active:true
  });
  state.points[id] = 0;

  document.querySelectorAll(".newStudentClass:checked").forEach(input=>{
    state.enrollments.push({studentId:id,classId:input.value});
  });

  saveState();
  render();
}

function deleteStudent(id){
  const st = findById(state.students,id);
  const others = classesOfStudent(id, true);
  const cross = isCrossSchool(id) ? `\n\n⚠️ 這位學生也在：${others.map(classLabelWithSchool).join("、")}。刪除會連這些學校的紀錄一起刪掉；只想移出某一班，請取消「課程歸屬」的勾選。` : "";
  if(!confirm(`確定刪除「${st?.name || "這位學生"}」？\n點數、點名、考試、兌換等紀錄會一起刪除。${cross}`)) return;
  purgeStudents([id]);
  saveState();
  render();
}


function renderLevelSettings(){
  const firstStage = stageList()[0];
  const selectedKey = window.currentLevelEditKey || (firstStage ? `${firstStage.id}_${firstStage.start}` : "");
  document.getElementById("settingsBody").innerHTML = `
    <div class="grid">
      <section class="card col-6">
        <h3>🎯 分級階段設定</h3>
        <div class="row">
          <div class="f3"><label>名稱</label><input id="stageName" placeholder="初階"></div>
          <div class="f2"><label>起</label><input type="number" id="stageStart" value="1"></div>
          <div class="f2"><label>迄</label><input type="number" id="stageEnd" value="10"></div>
          <div class="f2"><label>單位</label><input id="stageUnit" value="級"></div>
          <div class="f3"><button class="btn primary" onclick="addStage()">新增階段</button></div>
        </div>
        <hr>
        <table class="table">
          <tr><th>名稱</th><th>起</th><th>迄</th><th>單位</th><th>排序</th></tr>
          ${allStageList().map(stage=>`
            <tr class="${stage.active===false?'inactive-row':''}">
              <td><input value="${escapeHtml(stage.name)}" onchange="findById(state.levelStages,'${stage.id}').name=this.value; saveState()"></td>
              <td><input type="number" value="${stage.start}" onchange="findById(state.levelStages,'${stage.id}').start=Number(this.value); saveState()"></td>
              <td><input type="number" value="${stage.end}" onchange="findById(state.levelStages,'${stage.id}').end=Number(this.value); saveState()"></td>
              <td><input value="${escapeHtml(stage.unit)}" onchange="findById(state.levelStages,'${stage.id}').unit=this.value; saveState()"></td>
              <td><input type="number" value="${stage.order}" onchange="findById(state.levelStages,'${stage.id}').order=Number(this.value); saveState()"></td>
            </tr>
          `).join("")}
        </table>
      </section>

      <section class="card col-6">
        <h3>📘 等級內容設定</h3>
        <label>選擇等級</label>
        <select id="levelEditorSelect" onchange="window.currentLevelEditKey=this.value; renderLevelContentEditor()">
          ${buildLevelOptions(selectedKey)}
        </select>
        <div id="levelEditorBody" style="margin-top:12px"></div>
      </section>
    </div>
  `;
  renderLevelContentEditor();
}

function addStage(){
  const name = document.getElementById("stageName").value.trim();
  if(!name) return;
  state.levelStages.push({
    id:makeId(),
    name,
    start:Number(document.getElementById("stageStart").value)||1,
    end:Number(document.getElementById("stageEnd").value)||1,
    unit:document.getElementById("stageUnit").value.trim() || "級",
    order:state.levelStages.length+1,
    active:true
  });
  saveState();
  render();
}

function buildLevelOptions(selectedKey){
  let html = "";
  stageList().forEach(stage=>{
    for(let i=Number(stage.start); i<=Number(stage.end); i++){
      const key = `${stage.id}_${i}`;
      html += `<option value="${key}" ${selectedKey === key ? "selected" : ""}>${escapeHtml(stage.name)}第${i}${escapeHtml(stage.unit || "級")}</option>`;
    }
  });
  return html;
}

function renderLevelContentEditor(){
  const select = document.getElementById("levelEditorSelect");
  const body = document.getElementById("levelEditorBody");
  if(!select || !body) return;
  const [stageId,levelRaw] = select.value.split("_");
  const level = Number(levelRaw);
  const content = levelContent(stageId,level);

  body.innerHTML = state.levelFields
    .filter(field => field.active !== false)
    .sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0))
    .map(field=>`
      <label>${escapeHtml(field.name)}</label>
      <textarea onchange="setLevelFieldContent('${stageId}',${level},'${field.id}',this.value)">${escapeHtml(content[field.id] || "")}</textarea>
    `).join("");
}

function setLevelFieldContent(stageId,level,fieldId,value){
  const key = levelKey(stageId,level);
  if(!state.levelContents[key]) state.levelContents[key] = {};
  state.levelContents[key][fieldId] = value;
  saveState();
}

function renderFieldSettings(){
  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>🧩 能力欄位設定</h3>
      <div class="note">這些欄位會出現在「分級制度 → 等級內容」和「升級考試」裡，例如能力指標、技巧重點、通過標準。</div>
      <div class="row">
        <div class="f6"><label>新增欄位名稱</label><input id="newFieldName" placeholder="例如：呼吸控制"></div>
        <div class="f3"><label>排序</label><input id="newFieldOrder" type="number" value="${state.levelFields.length+1}"></div>
        <div class="f3"><button class="btn primary" onclick="addLevelField()">新增欄位</button></div>
      </div>
      <hr>
      <table class="table">
        <tr><th>欄位名稱</th><th>排序</th><th>狀態</th><th>操作</th></tr>
        ${state.levelFields.sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)).map(field=>`
          <tr>
            <td><input value="${escapeHtml(field.name)}" onchange="findById(state.levelFields,'${field.id}').name=this.value; saveState()"></td>
            <td><input type="number" value="${field.order}" onchange="findById(state.levelFields,'${field.id}').order=Number(this.value); saveState()"></td>
            <td>${field.active === false ? "隱藏" : "顯示"}</td>
            <td><button class="btn small" onclick="toggleLevelField('${field.id}')">${field.active === false ? "顯示" : "隱藏"}</button></td>
          </tr>
        `).join("")}
      </table>
    </section>
  `;
}

function addLevelField(){
  const name = document.getElementById("newFieldName").value.trim();
  if(!name) return;
  state.levelFields.push({
    id:makeId(),
    name,
    order:Number(document.getElementById("newFieldOrder").value)||state.levelFields.length+1,
    active:true
  });
  saveState();
  render();
}

function toggleLevelField(id){
  const field = findById(state.levelFields,id);
  if(!field) return;
  field.active = field.active === false ? true : false;
  saveState();
  render();
}


function gasUrl(){
  return (state.cloudConfig?.gasUrl || "").trim();
}
function gasUrlWithParams(params={}){
  const url = gasUrl();
  const query = new URLSearchParams(params).toString();
  return url + (url.includes("?") ? "&" : "?") + query;
}
function sleep(ms){
  return new Promise(resolve => setTimeout(resolve, ms));
}
function gasJsonp(action){
  return new Promise((resolve,reject)=>{
    const url = gasUrl();
    if(!url) return reject(new Error("請先貼上 Google Apps Script Web App URL。"));

    // 強制清除舊 JSONP script，避免 iPhone/iPad 快取或舊回呼卡住。
    document.querySelectorAll("script[data-gas-jsonp='1']").forEach(node=>{
      try{ node.remove(); }catch(e){}
    });

    const callbackName = "jsonp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    script.id = callbackName;
    script.async = true;
    script.setAttribute("data-gas-jsonp","1");

    const timer = setTimeout(()=>{
      cleanup();
      reject(new Error("JSONP 讀取逾時：請確認 Apps Script URL、部署權限，或手機網路是否阻擋 Google Script。"));
    }, 45000);

    function cleanup(){
      clearTimeout(timer);
      try{ delete window[callbackName]; }catch(e){ window[callbackName] = undefined; }
      const el = document.getElementById(callbackName);
      if(el) el.remove();
    }

    window[callbackName] = function(response){
      cleanup();
      resolve(response);
    };

    script.onerror = function(){
      cleanup();
      reject(new Error("JSONP script 載入失敗：請確認 URL 是 /exec，且 Apps Script 部署權限為任何人。"));
    };

    // 重要：讀取一律走 GET + callback，不使用 fetch，避免 iPad/iPhone CORS/redirect 問題。
    script.src = gasUrlWithParams({
      action,
      callback: callbackName,
      t: Date.now(),
      r: Math.random().toString(36).slice(2)
    });

    document.body.appendChild(script);
  });
}

async function gasPostNoCors(action,data,version="v4.1.2"){
  const url = gasUrl();
  if(!url) throw new Error("請先貼上 Google Apps Script Web App URL。");

  const form = new FormData();
  form.append("payload", JSON.stringify({
    action,
    data,
    savedAt:localDateTimeString(),
    version
  }));

  await fetch(url,{method:"POST",mode:"no-cors",body:form});
  await sleep(1200);
  return {ok:true};
}


async function uploadToCloud(){
  if(!gasUrl()) return alert("請先貼上 Google Apps Script Web App URL。");
  try{
    await gasPostNoCors("save", state, "v4.1.2");
    if(!state.backupMeta) state.backupMeta = {};
    state.backupMeta.lastCloudUploadAt = localIsoLikeString();
    recordActivity("cloud","已送出完整資料到 Google Sheet", {});
    saveState();
    showToast("已送出完整資料到 Google Sheet");
    render();
  }catch(err){
    console.error(err);
    alert("上傳失敗，請確認 Apps Script URL 與部署權限。");
  }
}

async function downloadFromCloud(){
  if(!confirm("從 Google Sheet 讀取會覆蓋目前本機資料。系統會先自動匯出目前資料備份，確定繼續？")) return;
  exportBackup();
  try{
    const result = await gasJsonp("load");
    if(!result.ok) throw new Error(result.error || "讀取失敗");
    if(!result.data) return alert("雲端尚無完整備份資料。");
    replaceWholeState(migrateState(result.data), "restore");
    if(!state.backupMeta) state.backupMeta = {};
    state.backupMeta.lastCloudDownloadAt = localIsoLikeString();
    saveState();
    showToast("已從 Google Sheet 讀取完整資料");
    render();
  }catch(err){
    console.error(err);
    alert("完整讀取失敗：" + (err.message || err));
  }
}


async function testCloudRead(action="load"){
  if(!gasUrl()) return alert("請先貼上 Google Apps Script Web App URL。");
  try{
    const result = await gasJsonp(action);
    if(result.ok){
      const hasData = !!result.data;
      const sheet = result.sheet || result.mode || "";
      alert(`讀取測試成功。\n類型：${action}\n資料：${hasData ? "有資料" : "尚無資料"}\n來源：${sheet}`);
    }else{
      alert("讀取測試有回應，但回傳錯誤：" + (result.error || "未知錯誤"));
    }
  }catch(err){
    console.error(err);
    alert("讀取測試失敗：" + err.message);
  }
}

async function testCloudConnection(){
  if(!gasUrl()) return alert("請先貼上 Google Apps Script Web App URL。");
  try{
    const result = await gasJsonp("ping");
    if(result.ok){
      alert(`雲端連線正常。\nAPI：${result.message || "OK"}\n試算表：${result.spreadsheetName || "未回傳名稱"}\n伺服器時間：${result.serverTime || ""}`);
    }else{
      alert("雲端有回應，但回傳錯誤：" + (result.error || "未知錯誤"));
    }
  }catch(err){
    console.error(err);
    alert("雲端測試失敗。請確認 URL、部署權限、或是否貼到正確試算表的 Apps Script。");
  }
}


function renderGrowthSettings(){
  const levels = (state.growthSettings?.xpLevels || []).slice().sort((a,b)=>(Number(a.level)||0)-(Number(b.level)||0));
  const types = allGrowthTypes();
  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>🌱 成長日誌設定</h3>
      <div class="note">這裡可以編輯「冒險等級需要多少 XP」、每級稱號，以及成長日誌的類型與快速按鈕預設值。這些不會影響正式升級考，也不能兌換獎品。</div>
    </section>

    <section class="card">
      <h3>⭐ 冒險等級 / XP 表</h3>
      <div class="row">
        <div class="f2"><label>LV</label><input id="newGrowthLevel" type="number" value="${levels.length+1}"></div>
        <div class="f3"><label>需要 XP</label><input id="newGrowthXp" type="number" value="${levels.length ? Number(levels[levels.length-1].xp)+500 : 0}"></div>
        <div class="f5"><label>稱號</label><input id="newGrowthTitle" placeholder="例如：🎵 旋律冒險家"></div>
        <div class="f2"><button class="btn primary" onclick="addGrowthLevelSetting()">新增等級</button></div>
      </div>
      <table class="table">
        <tr><th>LV</th><th>需要XP</th><th>稱號</th><th>操作</th></tr>
        ${levels.map((lv,idx)=>`
          <tr>
            <td><input type="number" value="${Number(lv.level)||1}" onchange="state.growthSettings.xpLevels[${idx}].level=Number(this.value); saveState(); render()"></td>
            <td><input type="number" value="${Number(lv.xp)||0}" onchange="state.growthSettings.xpLevels[${idx}].xp=Number(this.value); saveState(); render()"></td>
            <td><input value="${escapeHtml(lv.title || "")}" onchange="state.growthSettings.xpLevels[${idx}].title=this.value; saveState(); render()"></td>
            <td><button class="btn red small" onclick="deleteGrowthLevelSetting(${idx})">刪除</button></td>
          </tr>
        `).join("")}
      </table>
    </section>

    <section class="card">
      <h3>🧩 成長類型 / 快速按鈕</h3>
      <div class="row">
        <div class="f3"><label>名稱</label><input id="newGrowthTypeName" placeholder="例如：舞台表現"></div>
        <div class="f2"><label>預設XP</label><input id="newGrowthTypeXp" type="number" value="10"></div>
        <div class="f2"><label>排序</label><input id="newGrowthTypeOrder" type="number" value="${types.length+1}"></div>
        <div class="f5"><label>預設回饋</label><input id="newGrowthTypeFeedback" placeholder="例如：上台時更有自信。"></div>
        <div class="f12"><button class="btn primary" onclick="addGrowthTypeSetting()">新增成長類型</button></div>
      </div>
      <table class="table">
        <tr><th>名稱</th><th>預設XP</th><th>排序</th><th>狀態</th><th>預設回饋</th><th>操作</th></tr>
        ${types.map((t,idx)=>`
          <tr class="${t.active===false?'inactive-row':''}">
            <td><input value="${escapeHtml(t.name || "")}" onchange="state.growthSettings.growthTypes[${idx}].name=this.value; saveState(); render()"></td>
            <td><input type="number" value="${Number(t.defaultXp)||0}" onchange="state.growthSettings.growthTypes[${idx}].defaultXp=Number(this.value); saveState(); render()"></td>
            <td><input type="number" value="${Number(t.order)||0}" onchange="state.growthSettings.growthTypes[${idx}].order=Number(this.value); saveState(); render()"></td>
            <td>${t.active===false ? "隱藏" : "顯示"}</td>
            <td><textarea onchange="state.growthSettings.growthTypes[${idx}].defaultFeedback=this.value; saveState()">${escapeHtml(t.defaultFeedback || "")}</textarea></td>
            <td>
              <button class="btn small" onclick="toggleGrowthTypeSetting(${idx})">${t.active===false ? "顯示" : "隱藏"}</button>
              <button class="btn red small" onclick="deleteGrowthTypeSetting(${idx})">刪除</button>
            </td>
          </tr>
        `).join("")}
      </table>
    </section>
  `;
}

function addGrowthLevelSetting(){
  const level = Number(document.getElementById("newGrowthLevel").value)||1;
  const xp = Number(document.getElementById("newGrowthXp").value)||0;
  const title = document.getElementById("newGrowthTitle").value.trim() || `LV${level}`;
  state.growthSettings.xpLevels.push({level,xp,title});
  saveState();
  render();
}

function deleteGrowthLevelSetting(index){
  if(!confirm("確定刪除這個冒險等級？")) return;
  state.growthSettings.xpLevels.splice(index,1);
  saveState();
  render();
}

function addGrowthTypeSetting(){
  const name = document.getElementById("newGrowthTypeName").value.trim();
  if(!name) return alert("請輸入名稱。");
  state.growthSettings.growthTypes.push({
    id:makeId(),
    name,
    active:true,
    order:Number(document.getElementById("newGrowthTypeOrder").value)||state.growthSettings.growthTypes.length+1,
    defaultXp:Number(document.getElementById("newGrowthTypeXp").value)||10,
    defaultFeedback:document.getElementById("newGrowthTypeFeedback").value.trim() || `${name}有明顯進步。`
  });
  saveState();
  render();
}

function toggleGrowthTypeSetting(index){
  const item = state.growthSettings.growthTypes[index];
  item.active = item.active === false ? true : false;
  saveState();
  render();
}

function deleteGrowthTypeSetting(index){
  if(!confirm("確定刪除這個成長類型？已存在的舊紀錄不會刪除。")) return;
  state.growthSettings.growthTypes.splice(index,1);
  saveState();
  render();
}


function renderCurriculumSettings(){
  const templates = ensureCurriculumTemplates();
  const ui = ensureCurriculumUiState();
  const selected = selectedCurriculumTemplate();

  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>📚 課綱母版管理</h3>
      <div class="note">
        課綱母版是固定課程，例如「三年級上學期 20 週」。這裡負責建立與編輯；上課介面只讀取當週內容，不在課程紀錄頁直接修改母版。
      </div>

      <div class="row">
        <div class="f5">
          <label>選擇要編輯的課綱</label>
          <select onchange="setSelectedCurriculumTemplate(this.value)">
            ${templates.map(t=>`<option value="${t.id}" ${t.id===ui.selectedTemplateId?'selected':''}>${escapeHtml(t.name)}</option>`).join("")}
          </select>
        </div>
        <div class="f5">
          <label>新增課綱名稱</label>
          <input id="newCurriculumTemplateName" placeholder="例如：三年級下學期">
        </div>
        <div class="f2">
          <label>&nbsp;</label>
          <button class="btn primary" onclick="createCurriculumTemplate(document.getElementById('newCurriculumTemplateName').value)">新增20週課綱</button>
        </div>
      </div>
    </section>

    ${selected ? `
      <section class="card">
        <h3>📘 編輯：${escapeHtml(selected.name)}</h3>
        <div class="row">
          <div class="f8">
            <label>課綱名稱</label>
            <input value="${escapeHtml(selected.name || "")}" onchange="updateCurriculumTemplateName('${selected.id}',this.value)">
          </div>
          <div class="f4">
            <label>&nbsp;</label>
            <button class="btn red" onclick="deleteSelectedCurriculumTemplate()">刪除這份課綱</button>
          </div>
        </div>

        <div class="note">
          編輯方式：每週填「主題、目標、任務」。任務欄位一行一項，上課介面會自動顯示對應週次。
        </div>

        <div style="overflow:auto; max-height:64vh;">
          <table class="table">
            <tr>
              <th style="min-width:70px;">週次</th>
              <th style="min-width:180px;">主題</th>
              <th style="min-width:280px;">本週目標</th>
              <th style="min-width:280px;">任務 / 內容</th>
            </tr>
            ${(selected.weeks || []).map((w,idx)=>`
              <tr>
                <td>第 ${Number(w.week)||idx+1} 週</td>
                <td><input value="${escapeHtml(w.title || "")}" onchange="updateCurriculumWeekField('${selected.id}',${idx},'title',this.value)"></td>
                <td><textarea onchange="updateCurriculumWeekField('${selected.id}',${idx},'goal',this.value)">${escapeHtml(w.goal || "")}</textarea></td>
                <td><textarea placeholder="一行一項" onchange="updateCurriculumWeekField('${selected.id}',${idx},'items',this.value)">${escapeHtml(w.items || "")}</textarea></td>
              </tr>
            `).join("")}
          </table>
        </div>
      </section>
    ` : `<section class="card"><div class="note">尚未建立課綱母版。</div></section>`}
  `;
}


function renderScheduleSettings(){
  const pickSchoolId = window.__scheduleSchoolPick && activeSchools().some(s=>s.id===window.__scheduleSchoolPick)
    ? window.__scheduleSchoolPick
    : (activeSchools()[0]?.id || "");
  window.__scheduleSchoolPick = pickSchoolId;
  const pickClasses = classesBySchool(pickSchoolId);
  const pickClassId = pickClasses.some(c=>c.id===window.__scheduleClassPick) ? window.__scheduleClassPick : (pickClasses[0]?.id || "");
  window.__scheduleClassPick = pickClassId;
  const pickInd = classIsIndividual(pickClassId);
  const pickStudents = pickClassId ? studentsByClass(pickClassId) : [];
  const schedule = ensureClassSchedule().slice().sort((a,b)=>
    (Number(a.dayOfWeek)===0?7:Number(a.dayOfWeek)) - (Number(b.dayOfWeek)===0?7:Number(b.dayOfWeek))
    || String(a.startTime||"").localeCompare(String(b.startTime||""))
  );
  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>🗓️ 課表設定</h3>
      <div class="note">設定好每個學校/班級固定在星期幾、幾點到幾點上課。設定後，打開「上課介面」會自動幫你選好對的學校與課程；在「開始上課」模式中，如果時間到了下一堂課，也會跳出提醒問你要不要切換，不會沒說一聲就自己跳走。</div>
      <div class="row">
        <div class="f3">
          <label>學校</label>
          <select id="newScheduleSchool" onchange="window.__scheduleSchoolPick=this.value; render()">${optionList(activeSchools(), pickSchoolId)}</select>
        </div>
        <div class="f3">
          <label>課程單位</label>
          <select id="newScheduleClass" onchange="window.__scheduleClassPick=this.value; render()">${optionList(pickClasses, pickClassId)}</select>
        </div>
        ${pickInd ? `<div class="f3">
          <label>學生</label>
          <select id="newScheduleStudent"><option value="">（整班）</option>${pickStudents.map(st=>`<option value="${escapeHtml(st.id)}">${escapeHtml(st.name)}</option>`).join("")}</select>
        </div>` : ""}
        <div class="f2">
          <label>星期</label>
          <select id="newScheduleDay">${scheduleWeekdayOptions(1)}</select>
        </div>
        <div class="f2">
          <label>開始時間（24小時制）</label>
          <div style="display:flex;align-items:center;gap:4px">
            <select id="newScheduleStartHour" style="flex:1">${scheduleHourOptions("08")}</select>
            <span>:</span>
            <select id="newScheduleStartMin" style="flex:1">${scheduleMinuteOptions("00")}</select>
          </div>
        </div>
        <div class="f2">
          <label>結束時間（24小時制）</label>
          <div style="display:flex;align-items:center;gap:4px">
            <select id="newScheduleEndHour" style="flex:1">${scheduleHourOptions("08")}</select>
            <span>:</span>
            <select id="newScheduleEndMin" style="flex:1">${scheduleMinuteOptions("40")}</select>
          </div>
        </div>
        <div class="f12"><button class="btn primary" onclick="addScheduleEntry()">新增時段</button></div>
      </div>
      ${pickClassId ? `<label class="sched-ind"><input type="checkbox" ${pickInd ? "checked" : ""} onchange="setClassIndividual('${escapeHtml(pickClassId)}', this.checked)"> 「${escapeHtml(className(pickClassId))}」是個別上課（每位學生時間不同）</label>
      <div class="small-muted">勾了之後，新增時段可以選學生（例如晚上的鋼琴學生，各自星期幾、幾點）。出席表上那天不用來的學生會標「不用上」，不算沒點名；開始上課只列這個時段的學生。</div>` : ""}
    </section>

    <section class="card">
      <h3>目前課表</h3>
      <table class="table">
        <tr><th>星期</th><th>時間</th><th>學校</th><th>課程單位</th><th>學生</th><th>期間</th><th>狀態</th><th>操作</th></tr>
        ${schedule.map(e=>`
          <tr class="${e.active===false?'inactive-row':''}">
            <td>星期${SCHEDULE_WEEKDAY_NAMES[Number(e.dayOfWeek)] ?? ""}</td>
            <td>${escapeHtml(e.startTime||'')} - ${escapeHtml(e.endTime||'')}</td>
            <td>${escapeHtml(schoolName(e.schoolId))}</td>
            <td>${escapeHtml(className(e.classId))}</td>
            <td>${e.studentId ? escapeHtml(findById(state.students, e.studentId)?.name || "（已刪除的學生）") : `<span class="small-muted">整班</span>`}</td>
            <td class="sched-span">${e.from || e.until ? `${e.from ? escapeHtml(md(e.from)) : ""}～${e.until ? escapeHtml(md(e.until)) : ""}` : `<span class="small-muted">一直</span>`}</td>
            <td>${e.active===false ? "停用" : "啟用"}</td>
            <td>
              ${e.active===false || e.until ? "" : `<button class="btn small" onclick="scheduleChangeDialog('${e.id}')">⏭ 從某天起改</button>`}
              <button class="btn ${e.active===false?'primary':'ghost'} small" onclick="toggleScheduleEntry('${e.id}')">${e.active===false ? "啟用" : "停用"}</button>
              <button class="btn red small" onclick="deleteScheduleEntry('${e.id}')">刪除</button>
            </td>
          </tr>
        `).join("") || `<tr><td colspan="8">尚未設定課表。</td></tr>`}
      </table>
    </section>
  `;
}

/* ⏭ 從某天起改時間：舊的時段到前一天為止，新的時段從那天開始（舊的點名紀錄不受影響） */
function scheduleChangeDialog(id){
  const e = ensureClassSchedule().find(x=>x.id===id);
  if(!e) return;
  document.getElementById("schedModal")?.remove();
  const [sh, sm] = String(e.startTime || "08:00").split(":"), [eh, em] = String(e.endTime || "08:40").split(":");
  const who = e.studentId ? (findById(state.students, e.studentId)?.name || "") : className(e.classId);
  const m = document.createElement("div");
  m.id = "schedModal";
  m.className = "att-modal";
  m.innerHTML = `<div class="att-modal-box" role="dialog" aria-label="從某天起改時間">
    <h3>⏭ ${escapeHtml(who)}從某天起改時間</h3>
    <div class="small-muted">現在是星期${SCHEDULE_WEEKDAY_NAMES[Number(e.dayOfWeek)] ?? ""} ${escapeHtml(e.startTime || "")}–${escapeHtml(e.endTime || "")}。選的那天以前照舊，那天開始用新的時間；以前的點名紀錄不會變。</div>
    <div class="sched-change-row">
      <label>從 <input id="schedChFrom" type="date" value="${today()}"></label>
      <label>起改成 <select id="schedChDay">${scheduleWeekdayOptions(Number(e.dayOfWeek))}</select></label>
    </div>
    <div class="sched-change-row">
      <label><select id="schedChSH">${scheduleHourOptions(sh)}</select>:<select id="schedChSM">${scheduleMinuteOptions(sm)}</select></label>
      <span>到</span>
      <label><select id="schedChEH">${scheduleHourOptions(eh)}</select>:<select id="schedChEM">${scheduleMinuteOptions(em)}</select></label>
    </div>
    <div class="small-muted" id="schedChMsg"></div>
    <div class="att-modal-actions"><button class="btn ghost" onclick="document.getElementById('schedModal').remove()">取消</button><button class="btn primary" onclick="scheduleChangeSave('${escapeHtml(id)}')">改</button></div>
  </div>`;
  m.addEventListener("pointerdown", ev => { if(ev.target === m) m.remove(); });
  document.body.appendChild(m);
}
function scheduleChangeSave(id){
  const e = ensureClassSchedule().find(x=>x.id===id);
  const m = document.getElementById("schedModal");
  if(!e || !m) return;
  const v = x => m.querySelector(x).value;
  const from = v("#schedChFrom"), dayOfWeek = Number(v("#schedChDay"));
  const startTime = `${v("#schedChSH")}:${v("#schedChSM")}`, endTime = `${v("#schedChEH")}:${v("#schedChEM")}`;
  const msg = t => { m.querySelector("#schedChMsg").textContent = t; };
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)) return msg("先選從哪天開始。");
  if(startTime >= endTime) return msg("結束時間要晚於開始時間。");
  if(e.from && from <= e.from) return msg(`這個時段是 ${md(e.from)} 才開始的，要選 ${md(e.from)} 以後的日期。`);
  const prev = new Date(from + "T00:00:00"); prev.setDate(prev.getDate() - 1);
  e.until = scheduleLocalDate(prev);
  ensureClassSchedule().push({id:makeId(), schoolId:e.schoolId, classId:e.classId, ...(e.studentId ? {studentId:e.studentId} : {}), dayOfWeek, startTime, endTime, active:true, from});
  m.remove();
  saveState();
  markDirty?.("課表改時間");
  render();
  try{ showToast(`從 ${md(from)} 起改成星期${SCHEDULE_WEEKDAY_NAMES[dayOfWeek]} ${startTime}`, {icon:"⏭ "}); }catch(err){}
}

function renderModeTemplateSettings(){
  const templates = ensureModeTemplates();

  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>🎛️ 模式模板庫</h3>
      <div class="note">
        模式模板會套用到「本週主線」。你可以依不同學校、年級、曲目建立不同模板，例如「音樂會模式｜天空之城」、「比賽模式｜慢速精修」。
      </div>

      <div class="row">
        <div class="f9">
          <label>新增模板名稱</label>
          <input id="newModeTemplateName" placeholder="例如：音樂會模式｜天空之城">
        </div>
        <div class="f3">
          <label>&nbsp;</label>
          <button class="btn primary" onclick="addModeTemplate()">新增模板</button>
        </div>
      </div>
    </section>

    ${templates.map(t=>`
      <section class="template-card">
        <div class="row">
          <div class="f4">
            <label>按鈕名稱</label>
            <input value="${escapeHtml(t.name || "")}" onchange="updateModeTemplate('${t.id}','name',this.value)">
          </div>
          <div class="f4">
            <label>主線標題</label>
            <input value="${escapeHtml(t.title || "")}" onchange="updateModeTemplate('${t.id}','title',this.value)">
          </div>
          <div class="f4">
            <label>&nbsp;</label>
            <button class="btn red" onclick="deleteModeTemplate('${t.id}')">刪除模板</button>
          </div>
        </div>

        <label>本週目標</label>
        <textarea onchange="updateModeTemplate('${t.id}','goal',this.value)">${escapeHtml(t.goal || "")}</textarea>

        <label>支線 / 臨時任務</label>
        <textarea onchange="updateModeTemplate('${t.id}','sideQuest',this.value)">${escapeHtml(t.sideQuest || "")}</textarea>

        <label>任務清單（一行一項，會同步到今天課堂勾選）</label>
        <textarea onchange="updateModeTemplate('${t.id}','tasks',this.value)">${escapeHtml(t.tasks || "")}</textarea>
      </section>
    `).join("")}
  `;
}


/* =========================================================
   CLEAN CORE: DATE / DISPLAY UTILITIES
   ========================================================= */
function daysAgoText(dateValue){
  if(!dateValue) return "尚未備份";
  const d = new Date(dateValue);
  if(Number.isNaN(d.getTime())) return String(dateValue);

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if(diffDays <= 0) return "0 天前";
  if(diffDays === 1) return "1 天前";
  return `${diffDays} 天前`;
}

function safeFormatDateTime(value){
  if(!value) return "尚未紀錄";
  try{
    return formatDateTime(value);
  }catch(e){
    return String(value);
  }
}

/* =========================================================
   CLEAN CORE: BACKUP SETTINGS
   - Firebase 為主同步
   - JSON 匯出/匯入為本機保險
   - Google Sheet 保留為進階備份
   ========================================================= */

/* =========================================================
   CLEAN CORE: CLOUD CONFIG
   ========================================================= */
function getCloudConfig(){
  if(!state.cloud) state.cloud = {};
  if(state.cloud.gasUrl === undefined){
    state.cloud.gasUrl = localStorage.getItem("battle_gas_url") || "";
  }
  return state.cloud;
}

function saveGasUrl(){
  const cfg = getCloudConfig();
  cfg.gasUrl = document.getElementById("gasUrlInput")?.value?.trim() || "";
  localStorage.setItem("battle_gas_url", cfg.gasUrl);
  saveState();
  markDirty?.("Google Sheet URL");
  showToast("URL 已儲存");
}

/* SYNC MODULE: Backup Settings */
function renderSnapshotPanel(){
  const box = document.getElementById("snapshotPanelBox");
  if(!box) return;
  const latest = localStorage.getItem(ST150_SaveCore.latestKey);
  const count = ST150_SaveCore.listSnapshots().length;
  box.innerHTML = `
    <div class="note">
      每 10 分鐘自動存一份在這台裝置，也可以自己按「立即備份」。只存在這台裝置，不會上傳雲端。<br>
      目前 ${count} 份${latest ? `｜最近：${escapeHtml(latest.replace(ST150_SaveCore.snapshotPrefix,""))}` : ""}
    </div>
    <button class="btn primary" onclick="ST150_SaveCore.manualBackup()">立即備份</button>
    <button class="btn" onclick="ST150_SaveCore.restore()">還原最近備份</button>
    <button class="btn" onclick="ST150_SaveCore.exportLatest()">匯出最近備份</button>
  `;
}

function renderBackupSettings(){
  ensureBackupMeta?.();
  const cloud = getCloudConfig();
  const lastBackup = daysAgoText(state.backupMeta?.lastExportAt);

  const firebaseUploadText = state.backupMeta?.lastFirebaseUploadAt
    ? safeFormatDateTime(state.backupMeta.lastFirebaseUploadAt)
    : "尚未上傳";

  const firebaseDownloadText = state.backupMeta?.lastFirebaseDownloadAt
    ? safeFormatDateTime(state.backupMeta.lastFirebaseDownloadAt)
    : "尚未讀取";

  const sheetUploadText = state.backupMeta?.lastUploadAt
    ? safeFormatDateTime(state.backupMeta.lastUploadAt)
    : "尚未上傳";

  const sheetDownloadText = state.backupMeta?.lastDownloadAt
    ? safeFormatDateTime(state.backupMeta.lastDownloadAt)
    : "尚未讀取";

  document.getElementById("settingsBody").innerHTML = `
    <section class="card">
      <h3>🔥 Firebase 主同步</h3><div class="core-health-note">v7 Clean Core：頁面路由與資料正規化已集中管理</div><div class="small-muted">模組狀態：Clean Core 已啟用</div>
      <div class="note">建議平常主要使用 Firebase。速度快，手機與 iPad 較穩定。</div>
      <div class="note">
        上次 Firebase 上傳：${escapeHtml(firebaseUploadText)}<br>
        上次 Firebase 讀取：${escapeHtml(firebaseDownloadText)}
      </div>
      <button class="btn primary" onclick="firebaseUploadAll()">🔥 上傳 Firebase</button>
      <button class="btn gold" onclick="firebaseDownloadAll()">🔥 讀取 Firebase</button>
    </section>

    <section class="card">
      <h3>🕘 雲端上傳歷史（救援用）</h3>
      <div class="note">
        每次按「上傳雲端」都會自動多存一份快照（保留最近 ${CLOUD_HISTORY_KEEP} 份）。
        萬一雲端資料被蓋掉或不見了，可以從這裡挑一版救回來。
      </div>
      <button class="btn primary" onclick="renderCloudHistoryList()">讀取歷史清單</button>
      <div id="cloudHistoryList"></div>
    </section>

    <section class="card">
      <h3>💾 本機備份 / 匯入</h3>
      <div class="note">這是雲端以外的第三份備份。建議每個月下載一份，存到電腦或隨身碟（超過 30 天沒下載會提醒）。</div>
      <div class="note">上次備份：約 ${escapeHtml(lastBackup)}</div>
      <button class="btn primary" onclick="exportBackup()">💾 下載備份檔（JSON）</button>
      <hr>
      <label>匯入備份 JSON</label>
      <input type="file" accept="application/json" onchange="importBackup(this.files[0])">
    </section>

    <section class="card">
      <h3>📱 這台裝置的資料保護</h3>
      <div id="storageProtectBox">${storageProtectHtml()}</div>
    </section>

    <section class="card">
      <h3>🛟 大動作前的自動備份</h3>
      <div class="note">讀取雲端、強制上傳、還原、匯入、全部補扣之前，系統會自動把當下的資料存一份（保留最近 ${BTBackupStore.safetyKeep} 份，只存在這台裝置）。按錯了可以從這裡還原。</div>
      <div id="safetyBackupList"><div class="note">讀取中…</div></div>
    </section>

    <section class="card">
      <h3>🛡️ 本機自動快照</h3>
      <div id="snapshotPanelBox"></div>
    </section>

    <section class="card">
      <h3>☁️ Google Sheet 備份（進階）</h3>
      <div class="note">這區保留給需要轉成試算表、列印或行政封存時使用。平常上課建議以 Firebase 為主。</div>

      <label>Google Apps Script Web App URL</label>
      <input id="gasUrlInput" value="${escapeHtml(cloud.gasUrl || "")}" placeholder="https://script.google.com/macros/s/.../exec">

      <button class="btn ghost" onclick="saveGasUrl()">儲存 URL</button>
      <button class="btn primary" onclick="testCloudConnection()">測試雲端連線</button>
      <button class="btn gold" onclick="testCloudRead('load')">測試完整讀取</button>

      <div class="note">
        上次完整雲端上傳：${escapeHtml(sheetUploadText)}<br>
        上次完整雲端讀取：${escapeHtml(sheetDownloadText)}
      </div>

      <button class="btn primary" onclick="uploadToCloud()">完整上傳到 Google Sheet</button>
      <button class="btn gold" onclick="downloadFromCloud()">完整從 Google Sheet 讀取</button>
    </section>
  `;
  renderSnapshotPanel();
  try{ renderSafetyBackupList(); }catch(e){}
  try{ refreshStorageProtectBox(); }catch(e){}
}


function exportBackup(){
  if(!state.backupMeta) state.backupMeta = {};
  state.backupMeta.lastExportAt = new Date().toISOString();
  saveState();
  const blob = new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `教學系統備份_${today()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href), 30000);
  try{ hideBackupFileReminder(); }catch(e){}
  try{ showToast("已下載備份檔，請存到電腦或隨身碟"); }catch(e){}
}

function importBackup(file){
  if(!file) return;
  if(!confirm("匯入會覆蓋目前資料。系統會先自動下載一份目前資料備份，確定繼續？")) return;
  exportBackup();
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const next = migrateState(JSON.parse(reader.result));
      createLocalSafetyBackup("before-import");
      replaceWholeState(next, "restore");
      saveState();
      showToast("匯入完成（匯入前的資料已自動備份，可在下方「大動作前的自動備份」還原）", {ms:6000});
      render();
    }catch(err){
      alert("匯入失敗，請確認檔案格式");
    }
  };
  reader.readAsText(file);
}

/* =========================================================
   INIT
   ========================================================= */

document.addEventListener("click", function(e){
  const btn = e.target.closest(".nav button[data-page]");
  if(!btn) return;
  currentPage = btn.dataset.page || "classroom";
  document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("active", b.dataset.page === currentPage));
  render();
});

/* =========================================================
   V15.30.1 INITIAL CLASSROOM ROOT PURGE
   Clean edit inserted before the first app render.
   Purpose: initial HTML/root must always start from classroom;
   start-class-mode may only be entered by the manual button after boot.
   ========================================================= */
(function(){
  try{
    window.__V15301_INITIAL_ROOT_PURGE__ = {
      installedAt: new Date().toISOString(),
      before:{
        bodyClass: document.body ? document.body.className : '',
        lexicalStart: (typeof startClassMode !== 'undefined') ? !!startClassMode : null,
        currentPage: (typeof currentPage !== 'undefined') ? currentPage : null
      }
    };
    if(typeof startClassMode !== 'undefined') startClassMode = false;
    if(typeof currentPage !== 'undefined') currentPage = 'classroom';
    try{ window.currentPage = 'classroom'; }catch(e){}
    try{
      document.body.classList.remove('start-class-mode');
      document.body.classList.remove('quick-mode');
      document.body.classList.remove('v1529-clean-compact');
    }catch(e){}
    window.__V15301_INITIAL_ROOT_PURGE__.after = {
      bodyClass: document.body ? document.body.className : '',
      lexicalStart: (typeof startClassMode !== 'undefined') ? !!startClassMode : null,
      currentPage: (typeof currentPage !== 'undefined') ? currentPage : null
    };
  }catch(e){ console.warn('V15.30.1 initial root purge failed', e); }
})();

render();


/* =========================================================
   V9.3.1 START CLASS FORMAL INTEGRATION
   ========================================================= */


/* =========================================================
   V9.3.3 START CLASS RPG CARD + SMALL POINT BUTTONS
   ========================================================= */
let start933Mode = window.start933Mode || "xp";
let start933Attendance = window.start933Attendance || {};


function start933GrowthTypes(){
  if(typeof giEnsureSettings === "function") giEnsureSettings();
  if(typeof growthTypes === "function") return growthTypes().filter(t=>Number(t.defaultXp||0) > 0);
  return [
    {id:"breath",name:"氣息",defaultXp:10,color:"#2fb37b"},
    {id:"tone",name:"音色",defaultXp:10,color:"#4b8df8"},
    {id:"rhythm",name:"節奏",defaultXp:10,color:"#f2a93b"},
    {id:"reading",name:"視譜",defaultXp:10,color:"#8b6cf6"},
    {id:"ensemble",name:"合奏",defaultXp:10,color:"#22a6b3"},
    {id:"help",name:"幫助同學",defaultXp:15,color:"#d4a017"},
    {id:"attitude",name:"學習態度",defaultXp:10,color:"#d95f5f"},
    {id:"challenge",name:"挑戰精神",defaultXp:15,color:"#c84d4d"}
  ];
}

function start933Color(typeId){
  if(typeof giColor === "function") return giColor(typeId);
  const t = start933GrowthTypes().find(x=>x.id===typeId || x.name===typeId);
  return t?.color || "#7fc8a9";
}

function start933Name(typeId){
  if(typeof giName === "function") return giName(typeId);
  const t = start933GrowthTypes().find(x=>x.id===typeId || x.name===typeId);
  return t?.name || typeId || "成長紀錄";
}

function start933StudentPoints(studentId){
  const earned = (state.pointLogs || [])
    .filter(l=>l.studentId===studentId)
    .reduce((sum,l)=>sum+(Number(l.points ?? l.amount ?? 0)||0),0);
  const spent = (state.redeemLogs || [])
    .filter(l=>l.studentId===studentId)
    .reduce((sum,l)=>sum+(Number(l.cost ?? l.points ?? 0)||0),0);
  return earned - spent;
}


function start933Distribution(studentId){
  const logs = (state.growthLogs || []).filter(l=>l.studentId===studentId);
  const map = {};
  let total = 0;
  logs.forEach(l=>{
    const xp = Math.max(0, Number(l.xp || l.points || 0) || 0);
    if(!xp) return;
    const key = l.type || l.title || "未分類";
    map[key] = (map[key] || 0) + xp;
    total += xp;
  });
  return {map,total};
}

function start933Insight(studentId){
  const {map,total} = start933Distribution(studentId);
  const entries = Object.entries(map).sort((a,b)=>b[1]-a[1]);
  if(!entries.length){
    return `<div class="start933-insight">
      <div class="start933-insight-title">能力洞察 ⓘ</div>
      <div class="small-muted">尚無成長資料</div>
    </div>`;
  }
  return `<div class="start933-insight">
    <div class="start933-insight-title">能力洞察 ⓘ</div>
    ${entries.slice(0,6).map(([k,v])=>`
      <div class="start933-row">
        <div>${escapeHtml(start933Name(k))}</div>
        <div class="start933-rowbar"><div class="start933-rowfill" style="width:${Math.max(5,v/total*100)}%;background:${escapeHtml(start933Color(k))}"></div></div>
        <div>${Math.round(v/total*100)}%</div>
      </div>
    `).join("")}
  </div>`;
}

function start933AddXp(studentId,typeId){
  const t = start933GrowthTypes().find(x=>x.id===typeId || x.name===typeId) || start933GrowthTypes()[0];
  if(!t) return;
  const remark = document.getElementById(`start933Remark_${studentId}`)?.value?.trim() || "";
  if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
  state.growthLogs.push({
    id:makeId(),
    studentId,
    type:t.id || t.name,
    color:start933Color(t.id || t.name),
    xp:Number(t.defaultXp || t.xp || 0),
    feedback: remark || `開始上課快速記錄：${t.name}`,
    date:localIsoLikeString()
  });
  markDirty?.(`開始上課XP：${t.name}`);
  saveState();
  renderStartClassMode();
}

function start933AddPoints(studentId,points){
  const remark = document.getElementById(`start933Remark_${studentId}`)?.value?.trim() || "";
  if(!Array.isArray(state.pointLogs)) state.pointLogs = [];
  state.pointLogs.push({
    id:makeId(),
    studentId,
    points:Number(points),
    amount:Number(points),
    reason: remark || `開始上課點數調整：${points > 0 ? "+" : ""}${points}`,
    date:localIsoLikeString()
  });
  markDirty?.(`開始上課點數：${points > 0 ? "+" : ""}${points}`);
  saveState();
  renderStartClassMode();
}

function start933Buttons(studentId){
  if(start933Mode === "points"){
    const pts = [1,3,5,-1,-3];
    return pts.map(p=>`
      <button class="start933-chip start933-point-chip ${p<0?'minus':''}" onclick="start933AddPoints('${studentId}',${p})">
        點數 ${p>0?'+':''}${p}
      </button>
    `).join("");
  }
  return start933GrowthTypes().map(t=>`
    <button class="start933-chip" style="background:${escapeHtml(start933Color(t.id || t.name))}" onclick="start933AddXp('${studentId}','${escapeHtml(t.id || t.name)}')">
      ${escapeHtml(t.name)} +${Number(t.defaultXp || t.xp || 0)}
    </button>
  `).join("");
}


/* =========================================================
   V9.3.4 POINT MODE SMALL BUTTON SAFETY PATCH
   ========================================================= */
if(typeof start933Buttons === "function"){
  const __start933ButtonsOriginal = start933Buttons;
  start933Buttons = function(studentId){
    if(typeof start933Mode !== "undefined" && start933Mode === "points"){
      return [1,3,5,-1,-3].map(p=>`
        <button class="start933-chip start933-point-chip ${p<0?'minus':''}" onclick="start933AddPoints('${studentId}',${p})">
          點數 ${p>0?'+':''}${p}
        </button>
      `).join("");
    }
    return __start933ButtonsOriginal(studentId);
  }
}


/* =========================================================
   V9.3.9 START CLASS CLEAN CORE
   Single self-contained module. No dependency on v935/v936/v937 patches.
   ========================================================= */
let sc939Mode = window.sc939Mode || "xp";
let sc939Attendance = window.sc939Attendance || {};
let sc939Timer = window.sc939Timer || null;

function sc939Esc(v){
  return typeof escapeHtml === "function" ? escapeHtml(v) : String(v ?? "").replace(/[&<>"']/g, s=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[s]));
}

function sc939Id(){
  return typeof makeId === "function" ? makeId() : `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function sc939DateTime(){
  return typeof localIsoLikeString === "function" ? localIsoLikeString() : new Date().toISOString();
}


function sc939GrowthTypes(){
  try{
    if(typeof giEnsureSettings === "function") giEnsureSettings();
    if(typeof growthTypes === "function") return growthTypes().filter(t=>Number(t.defaultXp||t.xp||0)>0);
  }catch(e){}
  return [
    {id:"breath",name:"氣息",defaultXp:10,color:"#2fb37b"},
    {id:"tone",name:"音色",defaultXp:10,color:"#4b8df8"},
    {id:"rhythm",name:"節奏",defaultXp:10,color:"#f2a93b"},
    {id:"reading",name:"視譜",defaultXp:10,color:"#8b6cf6"},
    {id:"ensemble",name:"合奏",defaultXp:10,color:"#22a6b3"},
    {id:"help",name:"幫助同學",defaultXp:15,color:"#d4a017"}
  ];
}

function sc939Color(typeId){
  try{ if(typeof giColor === "function") return giColor(typeId); }catch(e){}
  const t = sc939GrowthTypes().find(x=>x.id===typeId || x.name===typeId);
  return t?.color || "#7fc8a9";
}

function sc939Name(typeId){
  try{ if(typeof giName === "function") return giName(typeId); }catch(e){}
  const t = sc939GrowthTypes().find(x=>x.id===typeId || x.name===typeId);
  return t?.name || typeId || "成長紀錄";
}


function sc939StudentPoints(studentId){
  const earned = (state.pointLogs || []).filter(l=>l.studentId===studentId).reduce((s,l)=>s+(Number(l.points ?? l.amount ?? 0)||0),0);
  const spent = (state.redeemLogs || []).filter(l=>l.studentId===studentId).reduce((s,l)=>s+(Number(l.cost ?? l.points ?? 0)||0),0);
  return earned - spent;
}


function sc939Distribution(studentId){
  const logs = (state.growthLogs || []).filter(l=>l.studentId===studentId);
  const map = {};
  let total = 0;
  logs.forEach(l=>{
    const xp = Math.max(0, Number(l.xp || 0) || 0);
    if(!xp) return;
    const key = l.type || "未分類";
    map[key] = (map[key] || 0) + xp;
    total += xp;
  });
  return {map,total};
}

function sc939Insight(studentId){
  const {map,total} = sc939Distribution(studentId);
  const entries = Object.entries(map).sort((a,b)=>b[1]-a[1]);
  if(!entries.length){
    return `<div class="sc939-insight"><div class="sc939-insight-title">能力洞察 ⓘ</div><div class="sc939-hint">尚無成長資料</div></div>`;
  }
  return `<div class="sc939-insight">
    <div class="sc939-insight-title">能力洞察 ⓘ</div>
    ${entries.slice(0,6).map(([k,v])=>`
      <div class="sc939-row">
        <div>${sc939Esc(sc939Name(k))}</div>
        <div class="sc939-rowbar"><div class="sc939-rowfill" style="width:${Math.max(5,v/total*100)}%;background:${sc939Esc(sc939Color(k))}"></div></div>
        <div>${Math.round(v/total*100)}%</div>
      </div>
    `).join("")}
  </div>`;
}


function sc939AddPoints(studentId,points){
  const remark = document.getElementById(`sc939Remark_${studentId}`)?.value?.trim() || "";
  if(!Array.isArray(state.pointLogs)) state.pointLogs = [];
  state.pointLogs.push({
    id:sc939Id(),
    studentId,
    points:Number(points),
    amount:Number(points),
    reason:remark || `開始上課點數調整：${points>0?"+":""}${points}`,
    date:sc939DateTime()
  });
  try{ markDirty?.(`開始上課點數：${points>0?"+":""}${points}`); }catch(e){}
  try{ saveState(); }catch(e){}
  renderStartClassMode();
}


/* =========================================================
   V9.4.0 TODAY CLASS FLOW EDITOR
   本週主線 = 教案；今天課堂 = 本堂執行流程；開始上課 = 即時操作
   ========================================================= */
function v940ClassKey(){
  const term = state.currentTerm || document.getElementById("termSelect")?.value || "defaultTerm";
  const school = state.currentSchoolId || document.getElementById("schoolSelect")?.value || classContext?.schoolId || "defaultSchool";
  const cls = state.currentClassId || document.getElementById("classSelect")?.value || classContext?.classId || "defaultClass";
  const date = classContext?.date || new Date().toISOString().slice(0,10);
  return `${term}__${school}__${cls}__${date}`;
}

function v940EnsureTodayFlows(){
  if(!state.todayClassFlows || typeof state.todayClassFlows !== "object"){
    state.todayClassFlows = {};
  }
}

function v940SplitTasks(raw){
  if(Array.isArray(raw)) return raw.map(x=>String(x).trim()).filter(Boolean);
  return String(raw || "").split(/\n/).map(x=>x.trim()).filter(Boolean);
}

function v940WeeklyTaskTitles(){
  try{
    const main = typeof getWeeklyMainline === "function" ? getWeeklyMainline() : {};
    const arr = v940SplitTasks(main.tasks || "");
    if(arr.length) return arr;
  }catch(e){}
  return ["暖身", "本週主線", "個別檢查", "收尾回饋"];
}

function v940DefaultTasks(){
  const titles = v940WeeklyTaskTitles();
  const fallback = titles.length ? Math.max(1, Math.floor(40 / titles.length)) : 10;
  return titles.map((title,idx)=>({
    title,
    minutes: idx === titles.length - 1 ? Math.max(1, 40 - fallback * (titles.length - 1)) : fallback
  }));
}

function v940GetTodayFlow(){
  v940EnsureTodayFlows();
  const key = v940ClassKey();
  if(!state.todayClassFlows[key]){
    state.todayClassFlows[key] = {
      startTime: localStorage.getItem("battle_start_class_time") || "10:30",
      tasks: v940DefaultTasks()
    };
  }
  if(!Array.isArray(state.todayClassFlows[key].tasks) || !state.todayClassFlows[key].tasks.length){
    state.todayClassFlows[key].tasks = v940DefaultTasks();
  }
  if(!state.todayClassFlows[key].startTime){
    state.todayClassFlows[key].startTime = localStorage.getItem("battle_start_class_time") || "10:30";
  }
  return state.todayClassFlows[key];
}

function v940SaveTodayFlow(){
  v940EnsureTodayFlows();
  const key = v940ClassKey();
  const rows = v940CollectTodayRows();
  const start = document.getElementById("v940StartTime")?.value || "10:30";
  state.todayClassFlows[key] = {
    startTime:start,
    tasks:rows.length ? rows : v940DefaultTasks()
  };
  localStorage.setItem("battle_start_class_time", start);
  try{ markDirty?.("今天課堂流程"); }catch(e){}
  try{ saveState(); }catch(e){}
  showToast("今天課堂流程已儲存");
  try{ render(); }catch(e){}
}

function v940TimeToMinutes(t){
  const [h,m] = String(t || "10:30").split(":").map(n=>Number(n)||0);
  return h*60+m;
}

function v940MinutesToTime(total){
  total = ((Number(total)||0)+1440)%1440;
  const h = Math.floor(total/60);
  const m = total%60;
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}

function v940CollectTodayRows(){
  const rows = [...document.querySelectorAll("#v940TaskEditor .v940-task-row")];
  return rows.map(row=>({
    title: row.querySelector(".v940-title")?.value?.trim() || "",
    minutes: Math.max(1, Number(row.querySelector(".v940-min")?.value || 1))
  })).filter(x=>x.title);
}

function v940UpdatePreview(){
  const startInput = document.getElementById("v940StartTime");
  const start = startInput?.value || v940GetTodayFlow().startTime || "10:30";
  let cur = v940TimeToMinutes(start);
  const rows = [...document.querySelectorAll("#v940TaskEditor .v940-task-row")];
  let total = 0;
  rows.forEach(row=>{
    const min = Math.max(1, Number(row.querySelector(".v940-min")?.value || 1));
    total += min;
    const prev = row.querySelector(".v940-time-preview");
    if(prev) prev.textContent = `${v940MinutesToTime(cur)} - ${v940MinutesToTime(cur+min)}`;
    cur += min;
  });
  const totalBox = document.getElementById("v940Total");
  if(totalBox) totalBox.textContent = `總計 ${total} 分鐘`;
}

function v940AddTodayRow(title="新任務", minutes=5){
  const wrap = document.getElementById("v940TaskEditor");
  if(!wrap) return;
  const div = document.createElement("div");
  div.className = "v940-task-row";
  div.innerHTML = `
    <div>
      <input class="v940-title" value="${sc939Esc ? sc939Esc(title) : String(title)}" placeholder="任務名稱，例如：習作" oninput="v940UpdatePreview()">
      <div class="v940-time-preview"></div>
    </div>
    <input class="v940-min v940-min-input" type="number" min="1" value="${Number(minutes)||5}" placeholder="分鐘" oninput="v940UpdatePreview()">
    <button type="button" class="v940-del" onclick="this.closest('.v940-task-row').remove();v940UpdatePreview()">×</button>
  `;
  wrap.appendChild(div);
  v940UpdatePreview();
}

function v940ResetFromWeekly(){
  const flow = v940GetTodayFlow();
  flow.tasks = v940DefaultTasks();
  try{ saveState(); }catch(e){}
  try{ render(); }catch(e){}
}

function v940RenderTodayEditor(){
  const flow = v940GetTodayFlow();
  const total = flow.tasks.reduce((s,x)=>s+(Number(x.minutes)||0),0);
  return `
    <div class="v940-today-editor">
      <div class="v940-editor-head">
        <div>
          <div class="v940-editor-title">⏱ 今天課堂流程</div>
          <div class="v940-editor-hint">這裡設定本堂課怎麼跑；開始上課會依照這裡自動產生時間軸。</div>
        </div>
        <button type="button" class="v940-mini-btn" onclick="v940ResetFromWeekly()">從本週主線重建</button>
      </div>

      <div class="v940-time-row">
        <div>
          <label>上課開始時間</label>
          <input id="v940StartTime" type="time" value="${sc939Esc ? sc939Esc(flow.startTime || "10:30") : (flow.startTime || "10:30")}" oninput="v940UpdatePreview()">
        </div>
        <div>
          <label>總分鐘</label>
          <input id="v940TotalReadonly" value="${total}" readonly>
        </div>
      </div>

      <div class="v940-total">
        <span>任務與分鐘數</span>
        <span id="v940Total">總計 ${total} 分鐘</span>
      </div>

      <div id="v940TaskEditor" class="v940-task-editor"></div>
      <button type="button" class="v940-add" onclick="v940AddTodayRow()">＋ 新增課堂任務</button>
      <button type="button" class="v940-save" onclick="v940SaveTodayFlow()">儲存今天課堂流程</button>
    </div>
  `;
}


const __v940Render = typeof render === "function" ? render : null;
if(__v940Render){
  render = function(){
    const result = __v940Render.apply(this, arguments);
    setTimeout(v940MountTodayEditor, 0);
    return result;
  };
}

/* Override Start Class Clean Core task source to read today class flow */


/* =========================================================
   V9.4.1 MERGED TODAY CLASS FLOW
   Override v15.0 Clean Core Runtime 整理版
   ========================================================= */
function v941FindTodayPanel(){
  const headings = [...document.querySelectorAll("h1,h2,h3,h4,.card-title,.section-title,b,strong")];

  let h = headings.find(x => {
    const t = (x.textContent || "").trim();
    return (x.hasAttribute("data-today-head") || t.includes("右上")) && t.includes("今天課堂");
  });

  if(!h){
    h = headings.find(x => {
      const t = (x.textContent || "").trim();
      return t.includes("今天課堂") && !t.includes("流程");
    });
  }

  let panel = h?.closest(".card,.panel,section,.course-card,.settings-card,.content-card");
  if(panel) return panel;

  const candidates = [...document.querySelectorAll("section,.card,.panel,div")];
  panel = candidates.find(el => {
    const t = (el.textContent || "").trim();
    return t.includes("右上（今天課堂）") || (t.includes("今天課堂") && t.includes("儲存今日"));
  });
  return panel || null;
}

function v941RemoveDuplicateFlowPanels(){
  const panels = [...document.querySelectorAll(".v940-today-editor")];
  panels.forEach((p,idx)=>{
    if(idx > 0) p.remove();
  });

  // Remove v15.0 Clean Core Runtime 整理版
  const todayPanel = v941FindTodayPanel();
  [...document.querySelectorAll(".v940-today-editor")].forEach(editor=>{
    if(todayPanel && !todayPanel.contains(editor)){
      editor.remove();
    }
  });
}


const __v941Render = typeof render === "function" ? render : null;
if(__v941Render){
  render = function(){
    const result = __v941Render.apply(this, arguments);
    setTimeout(()=>{
      v940MountTodayEditor();
      v941RemoveDuplicateFlowPanels();
    },0);
    return result;
  };
}

// Also make the right-side today checklist use the same task source when possible.
function v941SyncTodayFlowFromWeeklyIfEmpty(){
  const flow = v940GetTodayFlow();
  if(!flow.tasks || !flow.tasks.length){
    flow.tasks = v940DefaultTasks();
    try{ saveState(); }catch(e){}
  }
}
v941SyncTodayFlowFromWeeklyIfEmpty();


/* =========================================================
   V9.4.2 TODAY LESSON FLOW CLEAN CORE
   todayLesson = { startTime, tasks:[{title,minutes,done}], reminder, homework, note }
   ========================================================= */
function v942Key(){const term=state.currentTerm||document.getElementById("termSelect")?.value||"defaultTerm";const school=state.currentSchoolId||document.getElementById("schoolSelect")?.value||classContext?.schoolId||"defaultSchool";const cls=state.currentClassId||document.getElementById("classSelect")?.value||classContext?.classId||"defaultClass";const date=classContext?.date||document.getElementById("dateInput")?.value||new Date().toISOString().slice(0,10);return `${term}__${school}__${cls}__${date}`}
function v942EnsureStore(){if(!state.todayLessons||typeof state.todayLessons!=="object")state.todayLessons={}}
function v942DefaultLesson(){const oldFlow=(typeof v940GetTodayFlow==="function")?v940GetTodayFlow():null;const tasks=oldFlow?.tasks?.length?oldFlow.tasks:(typeof v940DefaultTasks==="function"?v940DefaultTasks():[{title:"暖身",minutes:5},{title:"本週主線",minutes:15},{title:"個別檢查",minutes:15},{title:"收尾回饋",minutes:5}]);return {startTime:oldFlow?.startTime||localStorage.getItem("battle_start_class_time")||"10:30",tasks:tasks.map(t=>({title:t.title,minutes:Number(t.minutes)||5,done:!!t.done})),reminder:"",homework:"",note:""}}
function v942Lesson(){v942EnsureStore();const key=v942Key();if(!state.todayLessons[key])state.todayLessons[key]=v942DefaultLesson();const lesson=state.todayLessons[key];if(!Array.isArray(lesson.tasks)||!lesson.tasks.length)lesson.tasks=v942DefaultLesson().tasks;if(!lesson.startTime)lesson.startTime="10:30";return lesson}
function v942SaveLesson(){v942EnsureStore();const key=v942Key();const rows=v942CollectRows();const lesson=v942Lesson();lesson.startTime=document.getElementById("v940StartTime")?.value||lesson.startTime||"10:30";lesson.tasks=rows.length?rows:lesson.tasks;lesson.reminder=document.getElementById("v942Reminder")?.value||"";lesson.homework=document.getElementById("v942Homework")?.value||"";lesson.note=document.getElementById("v942Note")?.value||"";state.todayLessons[key]=lesson;if(typeof v940GetTodayFlow==="function"){const flow=v940GetTodayFlow();flow.startTime=lesson.startTime;flow.tasks=lesson.tasks.map(t=>({title:t.title,minutes:t.minutes,done:t.done}))}localStorage.setItem("battle_start_class_time",lesson.startTime);try{markDirty?.("今天課堂流程")}catch(e){}try{saveState()}catch(e){}showToast("今天課堂流程已儲存");try{render()}catch(e){}}
function v942CollectRows(){const rows=[...document.querySelectorAll("#v940TaskEditor .v942-flow-row")];return rows.map(row=>({title:row.querySelector(".v942-title")?.value?.trim()||"",minutes:Math.max(1,Number(row.querySelector(".v942-min")?.value||1)),done:!!row.querySelector(".v942-done")?.checked})).filter(x=>x.title)}
function v942TimeToMin(t){const [h,m]=String(t||"10:30").split(":").map(n=>Number(n)||0);return h*60+m}function v942MinToTime(total){total=((Number(total)||0)+1440)%1440;const h=Math.floor(total/60);const m=total%60;return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`}function v942NowMin(){const d=new Date();return d.getHours()*60+d.getMinutes()}
function v942UpdatePreview(){const start=document.getElementById("v940StartTime")?.value||v942Lesson().startTime||"10:30";let cur=v942TimeToMin(start);let total=0;const rows=[...document.querySelectorAll("#v940TaskEditor .v942-flow-row")];rows.forEach(row=>{const min=Math.max(1,Number(row.querySelector(".v942-min")?.value||1));total+=min;const prev=row.querySelector(".v942-time-preview");if(prev)prev.textContent=`${v942MinToTime(cur)} - ${v942MinToTime(cur+min)}`;cur+=min});const totalBox=document.getElementById("v940Total");if(totalBox)totalBox.textContent=`總計 ${total} 分鐘`;const totalReadonly=document.getElementById("v940TotalReadonly");if(totalReadonly)totalReadonly.value=total}
function v942AddRow(title="新任務",minutes=5,done=false){const wrap=document.getElementById("v940TaskEditor");if(!wrap)return;const esc=typeof sc939Esc==="function"?sc939Esc:(v=>String(v??""));const div=document.createElement("div");div.className="v942-flow-row";div.innerHTML=`<div class="v942-done-wrap"><input class="v942-done" type="checkbox" ${done?"checked":""} onchange="v942UpdatePreview()"></div><div><input class="v942-title" value="${esc(title)}" placeholder="任務名稱，例如：習作" oninput="v942UpdatePreview()"><div class="v942-time-preview v940-time-preview"></div></div><input class="v942-min v940-min" type="number" min="1" value="${Number(minutes)||5}" placeholder="分鐘" oninput="v942UpdatePreview()"><button type="button" class="v940-del" onclick="this.closest('.v942-flow-row').remove();v942UpdatePreview()">×</button>`;wrap.appendChild(div);v942UpdatePreview()}
function v942RenderMergedEditor(){const lesson=v942Lesson();const total=lesson.tasks.reduce((s,t)=>s+(Number(t.minutes)||0),0);const esc=typeof sc939Esc==="function"?sc939Esc:(v=>String(v??""));return `<div class="v940-today-editor v942-merged"><div class="v940-editor-head"><div><div class="v940-editor-title">⏱ 今天課堂流程</div><div class="v940-editor-hint">流程、分鐘數、實際完成勾選都在這裡；開始上課會直接讀取這一套資料。</div></div><button type="button" class="v940-mini-btn" onclick="v942ResetFromWeekly()">從本週主線重建</button></div><div class="v940-time-row"><div><label>上課開始時間</label><input id="v940StartTime" type="time" value="${esc(lesson.startTime||"10:30")}" oninput="v942UpdatePreview()"></div><div><label>總分鐘</label><input id="v940TotalReadonly" value="${total}" readonly></div></div><div class="v940-total"><span>任務／完成／分鐘</span><span id="v940Total">總計 ${total} 分鐘</span></div><div id="v940TaskEditor" class="v940-task-editor"></div><button type="button" class="v940-add" onclick="v942AddRow()">＋ 新增課堂任務</button><div class="v942-textareas"><div><label>提醒事項</label><textarea id="v942Reminder" placeholder="例如：下次先檢查高音 Sol、某某學生要看指法。">${esc(lesson.reminder||"")}</textarea></div><div><label>回家功課</label><textarea id="v942Homework" placeholder="例如：長音4拍每天3次、練習第8-16小節。">${esc(lesson.homework||"")}</textarea></div><div><label>今日課堂補充</label><textarea id="v942Note" placeholder="例如：學生對節奏反應很好，但小組同步還不穩。">${esc(lesson.note||"")}</textarea></div></div><button type="button" class="v940-save" onclick="v942SaveLesson()">儲存今天課堂流程</button></div>`}
function v942ResetFromWeekly(){const lesson=v942Lesson();const defaults=(typeof v940DefaultTasks==="function"?v940DefaultTasks():v942DefaultLesson().tasks);lesson.tasks=defaults.map(t=>({title:t.title,minutes:Number(t.minutes)||5,done:false}));try{saveState()}catch(e){}try{render()}catch(e){}}
const __v942Render=typeof render==="function"?render:null;if(__v942Render){render=function(){const result=__v942Render.apply(this,arguments);setTimeout(v942MountMergedEditor,0);return result}}

function sc939RenderFlow(){const ranges=sc939Ranges();const now=v942NowMin();const total=ranges.reduce((s,r)=>s+r.minutes,0);const lesson=v942Lesson();const checkedCount=lesson.tasks.filter(t=>t.done).length;const rate=lesson.tasks.length?Math.round(checkedCount/lesson.tasks.length*100):0;return `<h3>本堂流程</h3><div class="sc939-time-row"><div><label>上課開始時間</label><input type="time" value="${sc939Esc(sc939StartTime())}" onchange="sc939SetStartTime(this.value)"></div><div><label>總分鐘</label><input value="${total}" readonly></div></div><div class="sc939-hint">時間軸是提醒進度；每個任務左側勾選才是真實完成紀錄。</div><div class="sc939-progress-title"><span>現在：${sc939Esc(sc939ActiveName())}</span><span>${sc939Progress()}%</span></div><div class="sc939-progress"><div class="sc939-progress-fill" style="width:${sc939Progress()}%"></div></div><div class="sc939-flow">${ranges.map(r=>{const task=lesson.tasks[r.idx]||{};const timeDone=now>=r.end;const active=now>=r.start&&now<r.end;const cls=`${active?"active":""} ${timeDone?"done-time":""} ${task.done?"checked":""}`;return `<div class="v942-start-flow-card ${cls}"><input class="v942-start-check" type="checkbox" ${task.done?"checked":""} onchange="sc939ToggleTask(${r.idx},this.checked);renderStartClassMode()"><div><div class="v942-start-title">${sc939Esc(r.title)} <span class="sc939-badge">${r.minutes} 分鐘</span></div><div class="v942-start-meta">${sc939MinToTime(r.start)} - ${sc939MinToTime(r.end)}｜${task.done?"已完成":"未完成"}</div></div></div>`}).join("")}</div><div class="v942-completion">本堂完成率：${checkedCount}/${lesson.tasks.length}（${rate}%）</div>`}


/* =========================================================
   V9.4.6 RIGHT TOP TODAY FLOW ONLY
   Mount merged flow editor directly inside #todayLessonFlowCard.
   ========================================================= */
function v946MountRightTopFlow(){
  const card = document.getElementById("todayLessonFlowCard");
  if(!card) return;

  document.querySelectorAll(".v940-today-editor,.v942-merged").forEach(ed=>{
    if(!card.contains(ed)) ed.remove();
  });

  if(card.querySelector(".v942-merged,.v940-today-editor,#v940TaskEditor")) return;

  if(typeof v942RenderMergedEditor === "function"){
    const holder = document.createElement("div");
    holder.innerHTML = v942RenderMergedEditor();
    card.appendChild(holder);

    const lesson = typeof v942Lesson === "function" ? v942Lesson() : null;
    if(lesson && Array.isArray(lesson.tasks) && typeof v942AddRow === "function"){
      lesson.tasks.forEach(t=>v942AddRow(t.title,t.minutes,t.done));
      if(typeof v942UpdatePreview === "function") v942UpdatePreview();
    }
    return;
  }

  if(typeof v940RenderTodayEditor === "function"){
    const holder = document.createElement("div");
    holder.innerHTML = v940RenderTodayEditor();
    card.appendChild(holder);

    const flow = typeof v940GetTodayFlow === "function" ? v940GetTodayFlow() : null;
    if(flow && Array.isArray(flow.tasks) && typeof v940AddTodayRow === "function"){
      flow.tasks.forEach(t=>v940AddTodayRow(t.title,t.minutes));
      if(typeof v940UpdatePreview === "function") v940UpdatePreview();
    }
  }
}
function v940MountTodayEditor(){ v946MountRightTopFlow(); }
function v942MountMergedEditor(){ v946MountRightTopFlow(); }
const __v946Render = typeof render === "function" ? render : null;
if(__v946Render){
  render = function(){
    const result = __v946Render.apply(this, arguments);
    setTimeout(v946MountRightTopFlow, 0);
    setTimeout(v946MountRightTopFlow, 200);
    return result;
  };
}
setTimeout(v946MountRightTopFlow, 500);


/* =========================================================
   V10.2 CURRICULUM DISPLAY + FILTERED HIGHLIGHTS
   ========================================================= */
function lesson102CurrentClass(){
  try{
    return findById?.(state.classes || [], classContext?.classId) || null;
  }catch(e){ return null; }
}


/* V10.3 Fixed Curriculum Binding */
function curr103EnsureBindings(){ if(!state.curriculumBindings || typeof state.curriculumBindings !== "object") state.curriculumBindings = {}; }
function curr103ClassKey(){
  const term = state.currentTerm || document.getElementById("termSelect")?.value || classContext?.termId || "defaultTerm";
  const school = state.currentSchoolId || document.getElementById("schoolSelect")?.value || classContext?.schoolId || "defaultSchool";
  const cls = state.currentClassId || document.getElementById("classSelect")?.value || classContext?.classId || "defaultClass";
  return `${term}__${school}__${cls}`;
}
function curr103GetBinding(){
  curr103EnsureBindings();
  const key = curr103ClassKey();
  if(!state.curriculumBindings[key]){
    const cls = lesson102CurrentClass?.() || null;
    state.curriculumBindings[key] = { templateId: cls?.curriculumTemplateId || "", week1Date: "" };
  }
  return state.curriculumBindings[key];
}
function curr103ClassDatesSorted(){
  let dates = [];
  try{ if(typeof getClassDates === "function") dates = getClassDates(classContext.termId, classContext.classId) || []; }catch(e){}
  if(!dates.length && classContext?.date) dates = [classContext.date];
  return [...new Set(dates)].sort();
}
function curr103CurrentDate(){ return classContext?.date || document.getElementById("dateInput")?.value || new Date().toISOString().slice(0,10); }
function curr103Week1Date(){
  const bind = curr103GetBinding();
  if(bind.week1Date) return bind.week1Date;
  const dates = curr103ClassDatesSorted();
  return dates[0] || curr103CurrentDate();
}
function lesson102WeekNumber(){
  const dates = curr103ClassDatesSorted();
  const week1 = curr103Week1Date();
  const current = curr103CurrentDate();
  const after = dates.filter(d=>d >= week1);
  const idx = after.indexOf(current);
  if(idx >= 0) return idx + 1;
  const start = new Date(week1 + "T00:00:00");
  const now = new Date(current + "T00:00:00");
  if(!isNaN(start) && !isNaN(now)){
    return Math.max(1, Math.floor((now - start)/(7*24*60*60*1000)) + 1);
  }
  return 1;
}
/* =========================================================
   V10.4 START CLASS CLOCK PRECISION FIX
   More precise update: align refresh to the device clock second boundary.
   ========================================================= */
function sc104ClearTimers(){
  if(window.sc939Timer) {
    try{ clearInterval(window.sc939Timer); }catch(e){}
    window.sc939Timer = null;
  }
  if(window.sc104Timer) {
    try{ clearTimeout(window.sc104Timer); }catch(e){}
    window.sc104Timer = null;
  }
}


const __sc104ExitStartClassMode = typeof exitStartClassMode === "function" ? exitStartClassMode : null;
if(__sc104ExitStartClassMode){
  exitStartClassMode = function(){
    window.sc104PreciseStarted = false;
    sc104ClearTimers();
    return __sc104ExitStartClassMode.apply(this, arguments);
  };
}

/* Improve active-state calculation by considering seconds, not only minutes. */

function sc104NowSeconds(){
  const d = new Date();
  return d.getHours()*3600 + d.getMinutes()*60 + d.getSeconds();
}


/* V10.4.1 START CLASS TASK HIGHLIGHT RESTORE */
function sc1041NowSeconds(){
  if(typeof sc104NowSeconds === "function") return sc104NowSeconds();
  const d = new Date();
  return d.getHours()*3600 + d.getMinutes()*60 + d.getSeconds();
}
function sc1041MinToTime(v){
  if(typeof sc939MinToTime === "function") return sc939MinToTime(v);
  const total = ((Number(v)||0)+86400)%86400;
  const h = Math.floor(total/3600);
  const m = Math.floor((total%3600)/60);
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}
function sc1041FlowRanges(){
  if(typeof sc939Ranges === "function") return sc939Ranges();
  return [];
}
function sc1041LessonTasks(){
  try{
    const rec = lessonRecord?.();
    if(rec?.todayFlow?.tasks) return rec.todayFlow.tasks;
  }catch(e){}
  try{ return sc939TaskItems?.() || []; }catch(e){}
  return [];
}
function sc1041RenderFlowCards(){
  const ranges = sc1041FlowRanges();
  const now = sc1041NowSeconds();
  const tasks = sc1041LessonTasks();
  const nextIdx = ranges.findIndex(r => now < r.start);
  return ranges.map(r=>{
    const task = tasks[r.idx] || {};
    const isCurrent = now >= r.start && now < r.end;
    const isPast = now >= r.end;
    const isNext = !isCurrent && !isPast && r.idx === nextIdx;
    const isDone = !!task.done;
    const cls = ["v942-start-flow-card",isCurrent?"v1041-task-current":"",isNext?"v1041-task-next":"",isPast?"v1041-task-past":"",isDone?"v1041-task-done":""].filter(Boolean).join(" ");
    const badge = isCurrent ? `<span class="v1041-now-badge">現在</span>` : (isNext ? `<span class="v1041-next-badge">下一個</span>` : "");
    return `
      <div class="${cls}">
        <input class="v942-start-check" type="checkbox" ${isDone ? "checked" : ""} onchange="sc939ToggleTask(${r.idx},this.checked);renderStartClassMode()">
        <div>
          <div class="v942-start-title">${sc939Esc(r.title)} <span class="sc939-badge">${r.minutes} 分鐘</span>${badge}</div>
          <div class="v942-start-meta">${sc1041MinToTime(r.start)} - ${sc1041MinToTime(r.end)}｜${isDone ? "已完成" : "未完成"}</div>
        </div>
      </div>
    `;
  }).join("");
}
if(typeof sc939RenderFlow === "function"){
  sc939RenderFlow = function(){
    const ranges = sc1041FlowRanges();
    const total = ranges.reduce((s,r)=>s+r.minutes,0);
    const tasks = sc1041LessonTasks();
    const checkedCount = tasks.filter(t=>t.done).length;
    const rate = tasks.length ? Math.round(checkedCount / tasks.length * 100) : 0;
    return `
      <h3>本堂流程</h3>
      <div class="sc939-time-row">
        <div>
          <label>上課開始時間</label>
          <input type="time" value="${sc939Esc(sc939StartTime())}" onchange="sc939SetStartTime(this.value)">
        </div>
        <div>
          <label>總分鐘</label>
          <input value="${total}" readonly>
        </div>
      </div>
      <div class="sc939-hint">時間軸是提醒進度；綠色亮燈是目前任務，左側勾選才是真實完成紀錄。</div>
      <div class="sc939-progress-title"><span>現在：${sc939Esc(sc939ActiveName())}</span><span>${sc939Progress()}%</span></div>
      <div class="sc939-progress"><div class="sc939-progress-fill" style="width:${sc939Progress()}%"></div></div>
      <div class="sc939-flow">${sc1041RenderFlowCards()}</div>
      <div class="v942-completion">本堂完成率：${checkedCount}/${tasks.length}（${rate}%）</div>
    `;
  };
}


/* =========================================================
   V10.4.2 START CLASS CLEAN CONSOLIDATION
   Focused consolidation only for 開始上課.
   Keeps course record / Firebase / curriculum modules untouched.
   ========================================================= */
function sc1042TimeToSeconds(t){
  const p = String(t || "10:30").split(":").map(n=>Number(n)||0);
  return (p[0]||0)*3600 + (p[1]||0)*60 + (p[2]||0);
}
function sc1042NowSeconds(){
  const d = new Date();
  return d.getHours()*3600 + d.getMinutes()*60 + d.getSeconds();
}
function sc1042SecondsToTime(total){
  total = ((Number(total)||0)+86400)%86400;
  const h = Math.floor(total/3600);
  const m = Math.floor((total%3600)/60);
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}
function sc939Ranges(){
  let cur = sc1042TimeToSeconds(sc939StartTime());
  return sc939TaskItems().map((item,idx)=>{
    const start = cur;
    const minutes = Math.max(1,Number(item.minutes||1));
    const end = start + minutes*60;
    cur = end;
    return {idx,title:item.title,minutes,start,end};
  });
}
function sc939Progress(){
  const ranges = sc939Ranges();
  if(!ranges.length) return 0;
  const start = ranges[0].start;
  const end = ranges[ranges.length-1].end;
  const now = sc1042NowSeconds();
  if(now<=start) return 0;
  if(now>=end) return 100;
  return Math.round((now-start)/(end-start)*100);
}
function sc939ActiveName(){
  const now = sc1042NowSeconds();
  const ranges = sc939Ranges();
  const active = ranges.find(r=>now>=r.start && now<r.end);
  if(active) return active.title;
  if(ranges.length && now>=ranges[ranges.length-1].end) return "本堂課已完成";
  return "尚未開始";
}
function sc939MinToTime(totalSeconds){
  return sc1042SecondsToTime(totalSeconds);
}
function sc1042Tasks(){
  try{
    const rec = lessonRecord?.();
    if(rec?.todayFlow?.tasks) return rec.todayFlow.tasks;
  }catch(e){}
  try{return sc939TaskItems?.() || [];}catch(e){}
  return [];
}
function sc1042RenderFlowCards(){
  const ranges = sc939Ranges();
  const now = sc1042NowSeconds();
  const tasks = sc1042Tasks();
  const nextIdx = ranges.findIndex(r=>now<r.start);
  return ranges.map(r=>{
    const task = tasks[r.idx] || {};
    const isCurrent = now>=r.start && now<r.end;
    const isPast = now>=r.end;
    const isNext = !isCurrent && !isPast && r.idx === nextIdx;
    const isDone = !!task.done;
    const cls = ["v942-start-flow-card",isCurrent?"v1042-task-current":"",isNext?"v1042-task-next":"",isPast?"v1042-task-past":"",isDone?"v1042-task-done":""].filter(Boolean).join(" ");
    const badge = isCurrent ? `<span class="v1042-now-badge">現在</span>` : (isNext ? `<span class="v1042-next-badge">下一個</span>` : "");
    return `
      <div class="${cls}">
        <input class="v942-start-check" type="checkbox" ${isDone?"checked":""} onchange="sc939ToggleTask(${r.idx},this.checked);renderStartClassMode()">
        <div>
          <div class="v942-start-title">${sc939Esc(r.title)} <span class="sc939-badge">${r.minutes} 分鐘</span>${badge}</div>
          <div class="v942-start-meta">${sc1042SecondsToTime(r.start)} - ${sc1042SecondsToTime(r.end)}｜${isDone?"已完成":"未完成"}</div>
        </div>
      </div>
    `;
  }).join("");
}
if(typeof sc939RenderFlow === "function"){
  sc939RenderFlow = function(){
    const ranges = sc939Ranges();
    const total = ranges.reduce((s,r)=>s+r.minutes,0);
    const tasks = sc1042Tasks();
    const checkedCount = tasks.filter(t=>t.done).length;
    const rate = tasks.length ? Math.round(checkedCount/tasks.length*100) : 0;
    return `
      <h3>本堂流程</h3>
      <div class="sc939-time-row">
        <div>
          <label>上課開始時間</label>
          <input type="time" value="${sc939Esc(sc939StartTime())}" onchange="sc939SetStartTime(this.value)">
        </div>
        <div>
          <label>總分鐘</label>
          <input value="${total}" readonly>
        </div>
      </div>
      <div class="sc939-hint">時間軸是提醒進度；綠色亮燈是目前任務，左側勾選才是真實完成紀錄。</div>
      <div class="sc939-progress-title"><span>現在：${sc939Esc(sc939ActiveName())}</span><span>${sc939Progress()}%</span></div>
      <div class="sc939-progress"><div class="sc939-progress-fill" style="width:${sc939Progress()}%"></div></div>
      <div class="sc939-flow">${sc1042RenderFlowCards()}</div>
      <div class="v942-completion">本堂完成率：${checkedCount}/${tasks.length}（${rate}%）</div>
    `;
  };
}
const __sc1042Exit = typeof exitStartClassMode === "function" ? exitStartClassMode : null;
if(__sc1042Exit){
  exitStartClassMode = function(){
    if(window.sc1042Timer) clearTimeout(window.sc1042Timer);
    window.sc1042Timer = null;
    return __sc1042Exit.apply(this, arguments);
  };
}


/* =========================================================
   V10.6 START CLASS CLEAN CORE
   This replaces the start-class page only.
   ========================================================= */
let st106Mode = window.st106Mode || "xp";
let st106Attendance = window.st106Attendance || {};
let st106Timer = null;

function st106Esc(v){
  return typeof escapeHtml === "function" ? escapeHtml(v) : String(v ?? "").replace(/[&<>"']/g, s=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[s]));
}
function st106Id(){
  return typeof makeId === "function" ? makeId() : `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}
function st106NowText(){
  return typeof localIsoLikeString === "function" ? localIsoLikeString() : new Date().toISOString();
}
function st106Fmt(v){
  return typeof formatDateTime === "function" ? formatDateTime(v) : String(v || "");
}
function st106Class(){
  try{return findById?.(state.classes || [], classContext?.classId) || null;}catch(e){return null;}
}
function st106School(){
  try{
    const cls = st106Class();
    return findById?.(state.schools || [], classContext?.schoolId || cls?.schoolId) || null;
  }catch(e){return null;}
}
function st106Students(){
  try{
    const all = studentsByClass(classContext.classId) || [];
    if(!classIsIndividual(classContext.classId) || __startIndShowAll === `${classContext.classId}|${classContext.date}`) return all;
    return individualFocusStudents(classContext.classId, classContext.date, all);
  }catch(e){return [];}
}
function st106CourseKey(){
  const term = state.currentTerm || document.getElementById("termSelect")?.value || classContext?.termId || "term";
  const school = state.currentSchoolId || document.getElementById("schoolSelect")?.value || classContext?.schoolId || "school";
  const cls = state.currentClassId || document.getElementById("classSelect")?.value || classContext?.classId || "class";
  return `${term}__${school}__${cls}`;
}
function st106ClassKey(){
  const date = classContext?.date || new Date().toISOString().slice(0,10);
  return `${st106CourseKey()}__${date}`;
}
function st106Lesson(){
  let rec = null;
  try{ rec = lessonRecord?.(); }catch(e){}
  if(!rec){
    return {startTime:localStorage.getItem("battle_start_class_time") || "10:30", tasks:[], reminder:"", homework:"", note:""};
  }
  if(!rec.todayFlow){
    rec.todayFlow = {};
  }
  if(!Array.isArray(rec.todayFlow.tasks) || !rec.todayFlow.tasks.length){
    const fallback = [];
    try{
      (rec.todayTasks || []).forEach(t=>{
        if(typeof t === "string") fallback.push({title:t,minutes:10,done:false,status:"pending"});
        else if(t?.title) fallback.push({title:t.title,minutes:Number(t.minutes||10),done:!!t.done,status:t.done?"done":"pending"});
      });
    }catch(e){}
    rec.todayFlow.tasks = fallback.length ? fallback : [
      {title:"暖身",minutes:5,done:false,status:"pending"},
      {title:"本週主線",minutes:15,done:false,status:"pending"},
      {title:"個別檢查",minutes:15,done:false,status:"pending"},
      {title:"收尾回饋",minutes:5,done:false,status:"pending"}
    ];
  }
  if(!rec.todayFlow.startTime) rec.todayFlow.startTime = localStorage.getItem("battle_start_class_time") || "10:30";
  rec.todayFlow.tasks.forEach(st106NormalizeTask);
  return rec.todayFlow;
}
function st106Tasks(){
  const lesson = st106Lesson();
  lesson.tasks.forEach(st106NormalizeTask);
  return lesson.tasks;
}
function st106EnsureCarryStore(){
  if(!state.carryTasks || typeof state.carryTasks !== "object") state.carryTasks = {};
}
function st106CarryList(){
  st106EnsureCarryStore();
  return state.carryTasks[st106CourseKey()] || [];
}
function st106SaveCarryList(list){
  st106EnsureCarryStore();
  state.carryTasks[st106CourseKey()] = list;
}
function st106SyncCarryTasks(){
  const lesson = st106Lesson();
  const todayKey = st106ClassKey();
  const todayCarry = (lesson.tasks || [])
    .map((t,idx)=>Object.assign({},t,{sourceDate:classContext?.date||"",sourceKey:todayKey,sourceIndex:idx}))
    .filter(t=>st106Status(t)==="carry");

  const existing = st106CarryList().filter(t=>t.sourceKey !== todayKey);
  const merged = [...existing, ...todayCarry].filter((t,idx,arr)=>{
    const sig = `${t.title}__${t.sourceKey}__${t.sourceIndex}`;
    return arr.findIndex(x=>`${x.title}__${x.sourceKey}__${x.sourceIndex}`===sig) === idx;
  });
  st106SaveCarryList(merged);

  const old = String(lesson.reminder || "").replace(/\n?\n?【保留至下次】[\s\S]*$/,"").trim();
  if(todayCarry.length){
    const block = `【保留至下次】\n${todayCarry.map(t=>`• ${t.title}`).join("\n")}`;
    lesson.reminder = old ? `${old}\n\n${block}` : block;
  }else{
    lesson.reminder = old;
  }
}
function st106AddCarryToToday(){
  const lesson = st106Lesson();
  const carry = st106CarryList();
  const existingTitles = new Set((lesson.tasks || []).map(t=>t.title));
  carry.forEach(t=>{
    lesson.tasks.push({
      title:existingTitles.has(t.title) ? `${t.title}（補）` : t.title,
      minutes:Math.max(1,Number(t.minutes||5)),
      done:false,
      status:"pending",
      fromCarry:true,
      sourceDate:t.sourceDate || ""
    });
  });
  st106SaveCarryList([]);
  try{saveState();}catch(e){}
  showToast("已加入今天流程");
  renderStartClassMode();
}
function st106DismissCarry(){
  st106SaveCarryList([]);
  try{saveState();}catch(e){}
  renderStartClassMode();
}
function st106CarryPanel(){
  const carry = st106CarryList();
  if(!carry.length) return "";
  return `
    <div class="st106-carry-panel">
      <div class="st106-carry-title">⏳ 上次保留任務</div>
      <div class="st106-hint">這些任務上次被標記為「保留至下次」，可加入今天流程或略過。</div>
      <ul class="st106-carry-list">
        ${carry.map(t=>`<li>${st106Esc(t.title)}${t.sourceDate ? `（${st106Esc(t.sourceDate)}）` : ""}</li>`).join("")}
      </ul>
      <div class="st106-carry-actions">
        <button onclick="st106AddCarryToToday()">加入今天流程</button>
        <button onclick="st106DismissCarry()">略過</button>
      </div>
    </div>
  `;
}
function st106StartTime(){
  return st106Lesson().startTime || "10:30";
}
function st106SetStartTime(v){
  const lesson = st106Lesson();
  lesson.startTime = v || "10:30";
  localStorage.setItem("battle_start_class_time", lesson.startTime);
  try{saveState();}catch(e){}
  renderStartClassMode();
}
function st106Notes(){
  const lesson = st106Lesson();
  return `
    <div class="st106-note-box">
      <h3>課堂備註</h3>
      <textarea id="startClassMemo" class="st106-textarea" placeholder="例如：今天節奏反應很好，但合奏速度還不穩。">${st106Esc(lesson.note || "")}</textarea>
      <h3>回家功課</h3>
      <textarea id="startClassHomework" class="st106-textarea" placeholder="例如：長音4拍每天3次、練習第8-16小節。">${st106Esc(lesson.homework || "")}</textarea>
      ${lesson.reminder ? `<div><b>提醒事項</b><div class="note-mini">${st106Esc(lesson.reminder)}</div></div>` : ""}
    </div>
  `;
}
function st106GrowthTypes(){
  try{
    if(typeof giEnsureSettings === "function") giEnsureSettings();
    if(typeof growthTypes === "function") return growthTypes().filter(t=>Number(t.defaultXp||t.xp||0)>0);
  }catch(e){}
  return [
    {id:"breath",name:"氣息",defaultXp:10,color:"#2fb37b"},
    {id:"tone",name:"音色",defaultXp:10,color:"#4b8df8"},
    {id:"rhythm",name:"節奏",defaultXp:10,color:"#f2a93b"},
    {id:"reading",name:"視譜",defaultXp:10,color:"#8b6cf6"},
    {id:"ensemble",name:"合奏",defaultXp:10,color:"#22a6b3"},
    {id:"help",name:"幫助同學",defaultXp:15,color:"#d4a017"}
  ];
}
function st106TypeColor(id){
  try{ if(typeof giColor === "function") return giColor(id); }catch(e){}
  return st106GrowthTypes().find(t=>t.id===id || t.name===id)?.color || "#7fc8a9";
}
function st106TypeName(id){
  try{ if(typeof giName === "function") return giName(id); }catch(e){}
  return st106GrowthTypes().find(t=>t.id===id || t.name===id)?.name || id || "成長紀錄";
}
function st106Xp(studentId){
  try{ if(typeof startClassStudentXp === "function") return startClassStudentXp(studentId); }catch(e){}
  return (state.growthLogs || []).filter(l=>l.studentId===studentId).reduce((s,l)=>s+(Number(l.xp||0)||0),0);
}
function st106Points(studentId){
  const earned = (state.pointLogs || []).filter(l=>l.studentId===studentId).reduce((s,l)=>s+(Number(l.points ?? l.amount ?? 0)||0),0);
  const spent = (state.redeemLogs || []).filter(l=>l.studentId===studentId).reduce((s,l)=>s+(Number(l.cost ?? l.points ?? 0)||0),0);
  return earned - spent;
}
function st106Photo(st){ return studentPhotoHtml(st,"st106-photo"); }
function st106AttendanceMeta(id){
  const val = st106Attendance[id] || "arrived";
  const map = {
    arrived:{label:"已到",color:"#25b45b"},
    none:{label:"未到",color:"#9a9a9a"},
    leave:{label:"請假",color:"#e3b341"},
    sick:{label:"病假",color:"#8467c4"},
    absent:{label:"缺席",color:"#d9534f"}
  };
  return map[val] || map.arrived;
}
function st106Distribution(studentId){
  const logs = (state.growthLogs || []).filter(l=>l.studentId===studentId);
  const map = {};
  let total = 0;
  logs.forEach(l=>{
    const xp = Math.max(0,Number(l.xp || 0) || 0);
    if(!xp) return;
    const key = l.type || "未分類";
    map[key] = (map[key] || 0) + xp;
    total += xp;
  });
  return {map,total};
}
function st106Insight(studentId){
  const {map,total} = st106Distribution(studentId);
  const entries = Object.entries(map).sort((a,b)=>b[1]-a[1]);
  if(!entries.length) return `<div class="st106-insight"><div class="st106-insight-title">能力洞察 ⓘ</div><div class="st106-hint">尚無成長資料</div></div>`;
  return `<div class="st106-insight">
    <div class="st106-insight-title">能力洞察 ⓘ</div>
    ${entries.slice(0,6).map(([k,v])=>`
      <div class="st106-row">
        <div>${st106Esc(st106TypeName(k))}</div>
        <div class="st106-rowbar"><div class="st106-rowfill" style="width:${Math.max(5,v/total*100)}%;background:${st106Esc(st106TypeColor(k))}"></div></div>
        <div>${Math.round(v/total*100)}%</div>
      </div>
    `).join("")}
  </div>`;
}
function st106Logs(studentId,limit=3){
  return (state.growthLogs || []).filter(l=>l.studentId===studentId).slice().sort((a,b)=>String(b.date || b.createdAt || "").localeCompare(String(a.date || a.createdAt || ""))).slice(0,limit);
}
function st106RecentLogs(studentId){
  const logs = st106Logs(studentId,3);
  if(!logs.length) return `<div class="st106-hint">尚無成長日誌。</div>`;
  return logs.map(l=>`
    <div class="st106-log" style="border-left-color:${st106Esc(l.color || st106TypeColor(l.type))}">
      <b>${st106Esc(st106TypeName(l.type))} ${Number(l.xp||0)>=0?"+":""}${Number(l.xp||0)} XP</b>
      <div>${st106Esc(l.feedback || "")}</div>
      <div class="st106-hint">${st106Esc(st106Fmt(l.date || l.createdAt || ""))}</div>
    </div>
  `).join("");
}
function st106Buttons(studentId){
  if(st106Mode === "points"){
    return [1,3,5,-1,-3].map(p=>`<button class="st106-chip st106-point ${p<0?'minus':''}" onclick="st106AddPoints('${studentId}',${p})">點數 ${p>0?"+":""}${p}</button>`).join("");
  }
  return st106GrowthTypes().map(t=>`<button class="st106-chip" style="background:${st106Esc(st106TypeColor(t.id || t.name))}" onclick="st106AddXp('${studentId}','${st106Esc(t.id || t.name)}')">${st106Esc(t.name)} +${Number(t.defaultXp || t.xp || 0)}</button>`).join("");
}
/* 開始上課畫面：實際由 v1529 的 renderShell 畫（載入時會指定到這個名字）。這裡只留名字。 */
function renderStartClassMode(){}
const __st106ExitStartClassMode = typeof exitStartClassMode === "function" ? exitStartClassMode : null;
if(__st106ExitStartClassMode){
  exitStartClassMode = function(){
    if(st106Timer) clearTimeout(st106Timer);
    st106Timer = null;
    document.body.classList.remove("start-class-mode");
    return __st106ExitStartClassMode.apply(this, arguments);
  };
}


/* =========================================================
   V10.6.1 FULL-CARD BACKGROUND PROGRESS
   Override only task card rendering:
   - remove duplicate carry badge
   - add full-card fill percentage for current task
   ========================================================= */


/* =========================================================
   V10.6.2 START CLASS MODULE CONSOLIDATION
   不改 UI / 不改資料結構，只整理開始上課內部責任分層：
   1. Task Engine
   2. Task Card Renderer
   3. Timer Loop
   4. Student Interaction Layer
   ========================================================= */

/* ---------- 1. Task Engine ---------- */
const ST1062_TaskEngine = {
  nowSeconds(){
    const d = new Date();
    return d.getHours()*3600 + d.getMinutes()*60 + d.getSeconds();
  },
  timeToSeconds(t){
    const p = String(t || "10:30").split(":").map(n=>Number(n)||0);
    return (p[0]||0)*3600 + (p[1]||0)*60 + (p[2]||0);
  },
  secondsToTime(total){
    total = ((Number(total)||0)+86400)%86400;
    const h = Math.floor(total/3600);
    const m = Math.floor((total%3600)/60);
    return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  },
  normalizeTask(task){
    if(!task) return task;
    task.title = task.title || "未命名任務";
    task.minutes = Math.max(1, Number(task.minutes || 1));
    if(!task.status) task.status = task.done ? "done" : "pending";
    task.done = task.status === "done";
    return task;
  },
  status(task){
    this.normalizeTask(task);
    return task?.status || "pending";
  },
  statusLabel(status){
    if(status === "done") return "已完成";
    if(status === "carry") return "保留至下次";
    return "未完成";
  },
  statusIcon(status){
    if(status === "done") return "✓";
    if(status === "carry") return "↷";
    return "○";
  },
  nextStatus(status){
    if(status === "pending") return "done";
    if(status === "done") return "carry";
    return "pending";
  },
  ranges(tasks,startTime){
    let cur = this.timeToSeconds(startTime);
    return (tasks || []).map((task,idx)=>{
      const t = this.normalizeTask(task);
      const start = cur;
      const end = start + t.minutes*60;
      cur = end;
      return {idx,title:t.title,minutes:t.minutes,start,end};
    });
  },
  /* 這一整套時間/超時計算原本只比對「現在幾點幾分」跟「任務排定幾點幾分」，
     完全不管 classContext.date 是不是今天——如果提前查看明天（或以後）的課，
     或回顧很久以前的課，會被誤判成「已經落後 XX 分鐘」。這裡加一個日期比對，
     只有 classContext.date === 今天，才照原本的時間軸邏輯算「現在／落後」。 */
  dateCompareToday(){
    try{
      if(typeof classContext === 'undefined' || !classContext || !classContext.date) return 0;
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
      const a = String(classContext.date);
      if(a === todayStr) return 0;
      return a > todayStr ? 1 : -1;
    }catch(e){ return 0; }
  },
  fillPercent(range, now){
    if(!range) return 0;
    if(now <= range.start) return 0;
    if(now >= range.end) return 100;
    return Math.max(0, Math.min(100, Math.round((now - range.start)/(range.end - range.start)*100)));
  },
  progress(ranges, now){
    if(!ranges?.length) return 0;
    const cmp = this.dateCompareToday();
    if(cmp > 0) return 0;
    if(cmp < 0) return 100;
    const start = ranges[0].start;
    const end = ranges[ranges.length-1].end;
    if(now <= start) return 0;
    if(now >= end) return 100;
    return Math.round((now-start)/(end-start)*100);
  },
  activeName(ranges, now){
    const cmp = this.dateCompareToday();
    if(cmp > 0) return "尚未開始";
    if(cmp < 0) return ranges?.length ? "本堂課已完成" : "尚未開始";
    const active = (ranges || []).find(r=>now>=r.start && now<r.end);
    if(active) return active.title;
    if(ranges?.length && now >= ranges[ranges.length-1].end) return "本堂課已完成";
    return "尚未開始";
  },
  overdueSeconds(range, task, now){
    if(this.status(task) !== "pending") return 0;
    if(this.dateCompareToday() !== 0) return 0;
    return Math.max(0, now - range.end);
  },
  overdueLevel(range, task, now){
    const sec = this.overdueSeconds(range, task, now);
    if(sec <= 0) return "none";
    if(sec >= 180) return "hard";
    return "soft";
  },
  runtime(range, task, ctx){
    const status = this.status(task);
    const now = ctx.now;
    const cmp = this.dateCompareToday();
    const current = cmp === 0 && now >= range.start && now < range.end;
    const past = cmp < 0 ? true : (cmp === 0 && now >= range.end);
    const next = !current && !past && range.idx === ctx.nextIdx;
    const overdueSec = this.overdueSeconds(range, task, now);
    const overdue = this.overdueLevel(range, task, now);
    const activeOverdue = range.idx === ctx.activeOverdueIdx;
    return {
      idx:range.idx,
      title:range.title,
      minutes:range.minutes,
      start:range.start,
      end:range.end,
      status,
      label:this.statusLabel(status),
      icon:this.statusIcon(status),
      current,
      past,
      next,
      done:status === "done",
      carry:status === "carry",
      overdue,
      overdueSec,
      activeOverdue,
      fill:current ? this.fillPercent(range, now) : 0
    };
  },
  firstOverdueIndex(ranges,tasks,now){
    for(const r of ranges || []){
      if(this.overdueLevel(r, tasks[r.idx], now) !== "none") return r.idx;
    }
    return -1;
  },
  summary(tasks){
    const total = tasks.length;
    const done = tasks.filter(t=>this.status(t)==="done").length;
    const carry = tasks.filter(t=>this.status(t)==="carry").length;
    return {total,done,carry,rate:total ? Math.round(done/total*100) : 0};
  }
};

/* ---------- 2. Task Card Renderer ---------- */
const ST1062_TaskCardRenderer = {
  badge(kind,text){
    return `<span class="st106-badge ${kind}">${text}</span>`;
  },
  classes(state){
    return [
      "st106-task",
      state.current ? "current" : "",
      state.next ? "next" : "",
      state.past && state.status === "pending" && state.overdue === "none" ? "past" : "",
      state.done ? "done" : "",
      state.carry ? "carry" : "",
      state.overdue === "soft" ? "overdue-soft" : "",
      state.overdue === "hard" ? "overdue-hard" : "",
      state.activeOverdue ? "active-overdue" : ""
    ].filter(Boolean).join(" ");
  },
  badges(state){
    return [
      state.current ? this.badge("now","現在") : "",
      state.next ? this.badge("next","下一個") : "",
      // 保留狀態只用卡片右上角標籤，不重複 badge
      state.overdue !== "none"
        ? this.badge(`overdue-${state.overdue}`, Math.floor(state.overdueSec/60)>0 ? `超時 ${Math.floor(state.overdueSec/60)} 分` : "超時中")
        : ""
    ].join("");
  },
  suggestion(state){
    if(state.overdue === "soft"){
      return `<div class="st106-suggestion">已超時，可完成、保留至下次或繼續觀察。</div>`;
    }
    if(state.overdue === "hard"){
      return `<div class="st106-suggestion hard">已落後 ${Math.floor(state.overdueSec/60)} 分鐘，建議保留部分任務或縮短後面流程。</div>`;
    }
    return "";
  },
  render(state){
    return `
      <div class="${this.classes(state)}" style="--st106-task-fill:${state.fill}%">
        <button class="st106-status-btn ${state.status}" onclick="ST1062_TaskActions.cycle(${state.idx})" title="${st106Esc(state.label)}">
          ${state.icon}
        </button>
        <div>
          <div class="st106-task-title" style="cursor:pointer${typeof st120SelectedTaskIndex!=="undefined" && st120SelectedTaskIndex===state.idx ? ";text-decoration:underline" : ""}" onclick="if(typeof st120SelectTask==='function') st120SelectTask(${state.idx})" title="點一下：選這個任務來設定魔法屬性">${st106Esc(state.title)} <span class="st106-badge">${state.minutes} 分鐘</span>${this.badges(state)}</div>
          <div class="st106-task-meta">${ST1062_TaskEngine.secondsToTime(state.start)} - ${ST1062_TaskEngine.secondsToTime(state.end)}｜${st106Esc(state.label)}</div>
          ${this.suggestion(state)}
        </div>
      </div>
    `;
  }
};

/* ---------- 3. Timer Loop ---------- */
const ST1062_TimerLoop = {
  timer:null,
  start(){
    this.stop();
    if(!document.body.classList.contains("start-class-mode")) return;
    const now = new Date();
    const delay = 1000 - now.getMilliseconds() + 20;
    this.timer = setTimeout(()=>{
      if(document.body.classList.contains("start-class-mode")){
        try{ renderStartClassMode(); }catch(e){ console.warn(e); }
        this.start();
      }
    }, delay);
  },
  stop(){
    if(this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
};

/* ---------- 4. Student Interaction Layer ---------- */
const ST1062_StudentActions = {
  setMode(mode){
    st106Mode = mode;
    window.st106Mode = mode;
    renderStartClassMode();
  },
  setAttendance(id,value){
    st106Attendance[id] = value;
    window.st106Attendance = st106Attendance;
    renderStartClassMode();
  },
  addXp(studentId,typeId){
    const t = st106GrowthTypes().find(x=>x.id===typeId || x.name===typeId) || st106GrowthTypes()[0];
    if(!t) return;
    const remark = document.getElementById(`st106Remark_${studentId}`)?.value?.trim() || "";
    if(!Array.isArray(state.growthLogs)) state.growthLogs = [];
    state.growthLogs.push({
      id:st106Id(),
      studentId,
      classId:classContext?.classId || "",
      schoolId:classContext?.schoolId || "",
      type:t.id || t.name,
      color:st106TypeColor(t.id || t.name),
      xp:Number(t.defaultXp || t.xp || 0),
      feedback:remark || `開始上課快速記錄：${t.name}`,
      date:st106NowText()
    });
    try{ markDirty?.(`開始上課XP：${t.name}`); }catch(e){}
    try{ saveState(); }catch(e){}
    renderStartClassMode();
  },
  addPoints(studentId,points){
    const remark = document.getElementById(`st106Remark_${studentId}`)?.value?.trim() || "";
    if(!Array.isArray(state.pointLogs)) state.pointLogs = [];
    state.pointLogs.push({
      id:st106Id(),
      studentId,
      classId:classContext?.classId || "",
      schoolId:classContext?.schoolId || "",
      points:Number(points),
      amount:Number(points),
      reason:remark || `開始上課點數調整：${points>0?"+":""}${points}`,
      date:st106NowText()
    });
    try{ markDirty?.(`開始上課點數：${points>0?"+":""}${points}`); }catch(e){}
    try{ saveState(); }catch(e){}
    renderStartClassMode();
  }
};

const ST1062_TaskActions = {
  cycle(idx){
    const tasks = st106Tasks();
    if(!tasks[idx]) return;
    const status = ST1062_TaskEngine.status(tasks[idx]);
    this.setStatus(idx, ST1062_TaskEngine.nextStatus(status));
  },
  setStatus(idx,status){
    const tasks = st106Tasks();
    if(!tasks[idx]) return;
    tasks[idx].status = status;
    tasks[idx].done = status === "done";
    st106SyncCarryTasks();
    try{ saveState(); }catch(e){}
    renderStartClassMode();
  }
};

/* ---------- Backward-compatible function redirects ---------- */
function st106NormalizeTask(t){ return ST1062_TaskEngine.normalizeTask(t); }
function st106Status(t){ return ST1062_TaskEngine.status(t); }
function st106SecondsToTime(total){ return ST1062_TaskEngine.secondsToTime(total); }
function st106SetMode(mode){ return ST1062_StudentActions.setMode(mode); }
function st106SetAttendance(id,value){ return ST1062_StudentActions.setAttendance(id,value); }
function st106AddXp(studentId,typeId){ return ST1062_StudentActions.addXp(studentId,typeId); }
function st106AddPoints(studentId,points){ return ST1062_StudentActions.addPoints(studentId,points); }

function st106Ranges(){
  return ST1062_TaskEngine.ranges(st106Tasks(), st106StartTime());
}
function st106TaskCard(r,tasks,now,nextIdx,activeOverdueIdx){
  const state = ST1062_TaskEngine.runtime(r, tasks[r.idx] || {}, {now,nextIdx,activeOverdueIdx});
  return ST1062_TaskCardRenderer.render(state);
}


const __st1062OldExitStartClassMode = typeof exitStartClassMode === "function" ? exitStartClassMode : null;
if(__st1062OldExitStartClassMode){
  exitStartClassMode = function(){
    ST1062_TimerLoop.stop();
    document.body.classList.remove("start-class-mode");
    return __st1062OldExitStartClassMode.apply(this, arguments);
  };
}

