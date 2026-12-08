function st1063LessonSummaryData(){
  const lesson = st106Lesson();
  const tasks = st106Tasks();
  const summary = ST1062_TaskEngine.summary(tasks);

  const carryTasks = tasks.filter(t => ST1062_TaskEngine.status(t)==="carry").map(t => `• ${t.title}`);
  const doneTasks = tasks.filter(t => ST1062_TaskEngine.status(t)==="done").map(t => `• ${t.title}`);

  const recentLogs = (state.growthLogs || [])
    .filter(l => l.classId === classContext?.classId)
    .slice(-8).reverse();

  const highlights = recentLogs.map(l=>{
    const student = (state.students || []).find(s=>s.id===l.studentId);
    return `• ${student?.name || "學生"}：${st106TypeName(l.type)} +${l.xp}`;
  });

  return {
    summary, carryTasks, doneTasks, highlights,
    homework: lesson.homework || "",
    note: lesson.note || "",
    reminder: lesson.reminder || ""
  };
}

function st1063SummaryText(){
  const cls = st106Class();
  const school = st106School();
  const date = classContext?.date || new Date().toISOString().slice(0,10);
  const data = st1063LessonSummaryData();

  return `【課堂摘要】
學校：${school?.name || ""}
課程：${cls?.name || ""}
日期：${date}

【本堂完成率】
${data.summary.done}/${data.summary.total}（${data.summary.rate}%）

【已完成任務】
${data.doneTasks.length ? data.doneTasks.join("\n") : "無"}

【保留至下次】
${data.carryTasks.length ? data.carryTasks.join("\n") : "無"}

【今日成長亮點】
${data.highlights.length ? data.highlights.join("\n") : "無"}

【回家功課】
${data.homework || "無"}

【課堂補充】
${data.note || "無"}

【提醒事項】
${data.reminder || "無"}
`;
}

function st1063CloseSummary(){
  document.getElementById("st1063Overlay")?.remove();
}

async function st1063CopySummary(){
  try{
    await navigator.clipboard.writeText(st1063SummaryText());
    showToast("已複製課堂摘要");
  }catch(e){
    alert("複製失敗");
  }
}

function st1063ShowSummary(){
  const data = st1063LessonSummaryData();
  const text = st1063SummaryText();

  const overlay = document.createElement("div");
  overlay.className = "st1063-overlay";
  overlay.id = "st1063Overlay";

  overlay.innerHTML = `
    <div class="st1063-modal">
      <div class="st1063-title">📘 本堂課摘要</div>
      <div class="st1063-sub">課堂結束後自動整理本堂內容。</div>

      <div class="st1063-grid">
        <div class="st1063-card">
          <h3>✅ 完成狀況</h3>
          <div>完成率：${data.summary.done}/${data.summary.total}（${data.summary.rate}%）</div>
          <hr>
          <div>${data.doneTasks.length ? data.doneTasks.join("<br>") : "無"}</div>
        </div>

        <div class="st1063-card">
          <h3>⏳ 保留至下次</h3>
          <div>${data.carryTasks.length ? data.carryTasks.join("<br>") : "無"}</div>
        </div>

        <div class="st1063-card">
          <h3>🌱 今日成長亮點</h3>
          <div>${data.highlights.length ? data.highlights.join("<br>") : "無"}</div>
        </div>

        <div class="st1063-card">
          <h3>🏠 回家功課</h3>
          <div>${st106Esc(data.homework || "無")}</div>
        </div>
      </div>

      <div class="st1063-summary">${st106Esc(text)}</div>

      <div class="st1063-actions">
        <button class="btn primary" onclick="st1063CopySummary()">📋 複製摘要</button>
        <button class="btn gold" onclick="guardedFirebaseUpload()">☁️ 同步資料</button>
        <button class="btn red" onclick="st1063CloseSummary()">關閉</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
}

const __st1063OldFinish = typeof finishStartClass === "function" ? finishStartClass : null;
if(__st1063OldFinish){
  finishStartClass = function(){
    try{
      const lesson = st106Lesson();
      lesson.note = document.getElementById("startClassMemo")?.value || "";
      lesson.homework = document.getElementById("startClassHomework")?.value || "";
      saveState?.();
    }catch(e){}
    st1063ShowSummary();
  };
}


/* =========================================================
   V10.6.4 START CLASS EXPANSION BASE
   ========================================================= */
function st1064RuntimeStats(){
  const tasks = st106Tasks();
  const ranges = st106Ranges();
  const now = ST1062_TaskEngine.nowSeconds();
  const summary = ST1062_TaskEngine.summary(tasks);
  const current = ranges.find(r=>now>=r.start && now<r.end);
  const activeName = ST1062_TaskEngine.activeName(ranges,now);

  const overdue = ranges.map(r=>{
    const task = tasks[r.idx];
    const level = ST1062_TaskEngine.overdueLevel(r,task,now);
    const sec = ST1062_TaskEngine.overdueSeconds(r,task,now);
    return {range:r,task,level,sec};
  }).filter(x=>x.level!=="none");

  const hard = overdue.filter(x=>x.level==="hard");
  const soft = overdue.filter(x=>x.level==="soft");
  const carry = tasks.filter(t=>ST1062_TaskEngine.status(t)==="carry");

  return {tasks,ranges,now,summary,current,activeName,overdue,hard,soft,carry};
}

function st1064CopilotItems(){
  const s = st1064RuntimeStats();
  const items = [];

  if(s.hard.length){
    items.push({
      type:"danger",
      text:`已嚴重落後 ${s.hard.length} 個任務，建議將部分任務標記為「保留至下次」，或縮短後面流程。`
    });
  }else if(s.soft.length){
    items.push({
      type:"warn",
      text:`目前有 ${s.soft.length} 個任務超時，可完成、保留至下次，或繼續觀察。`
    });
  }

  if(s.carry.length){
    items.push({
      type:"carry",
      text:`本堂目前有 ${s.carry.length} 個任務保留至下次，系統會同步到提醒事項。`
    });
  }

  if(s.summary.total && s.summary.rate >= 80){
    items.push({
      type:"good",
      text:`本堂完成率已達 ${s.summary.rate}%，可以準備收尾回饋或整理回家功課。`
    });
  }

  if(s.current){
    const fill = ST1062_TaskEngine.fillPercent(s.current,s.now);
    if(fill >= 80 && fill < 100){
      items.push({
        type:"warn",
        text:`目前任務已進行 ${fill}%，可以提醒自己準備切到下一個流程。`
      });
    }
  }

  if(!items.length){
    items.push({
      type:"good",
      text:"目前課堂節奏正常，照流程進行即可。"
    });
  }

  return items;
}

function st1064CopilotHtml(){
  const items = st1064CopilotItems();
  return `
    <div class="st1064-copilot">
      <div class="st1064-copilot-title">🧭 教學副駕駛</div>
      <div class="st1064-copilot-list">
        ${items.map(i=>`<div class="st1064-copilot-item ${i.type}">${st106Esc(i.text)}</div>`).join("")}
      </div>
      <div class="st1064-future-lab">
        後續可擴充：任務熱區分析、課堂 Replay、Boss 關卡、學生投影模式、任務模板庫。
      </div>
    </div>
  `;
}


if(typeof st1063SummaryText === "function"){
  const __st1064OldSummaryText = st1063SummaryText;
  st1063SummaryText = function(){
    const base = __st1064OldSummaryText();
    const tips = st1064CopilotItems().map(i=>`• ${i.text}`).join("\n");
    return `${base}\n【節奏提醒】\n${tips || "無"}\n`;
  };
}


/* =========================================================
   V10.7 TEACHING OS EXPANSION
   ========================================================= */
function st107EnsureStores(){
  if(!Array.isArray(state.classReplayLogs)) state.classReplayLogs = [];
  if(!Array.isArray(state.classSessionSummaries)) state.classSessionSummaries = [];
}

function st107CurrentContextLabel(){
  const cls = st106Class();
  const school = st106School();
  const date = classContext?.date || new Date().toISOString().slice(0,10);
  return `${school?.name || ""}｜${cls?.name || ""}｜${date}`;
}

function st107SessionKey(){
  return `${st106CourseKey()}__${classContext?.date || new Date().toISOString().slice(0,10)}`;
}

function st107LogEvent(type, text, extra={}){
  st107EnsureStores();
  const key = st107SessionKey();
  const last = state.classReplayLogs[state.classReplayLogs.length-1];
  if(last && last.sessionKey === key && last.type === type && last.text === text){
    return;
  }
  state.classReplayLogs.push({
    id: st106Id(),
    sessionKey:key,
    classId:classContext?.classId || "",
    schoolId:classContext?.schoolId || "",
    date:classContext?.date || new Date().toISOString().slice(0,10),
    time:new Date().toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",second:"2-digit"}),
    type,
    text,
    extra
  });
  if(state.classReplayLogs.length > 500){
    state.classReplayLogs = state.classReplayLogs.slice(-500);
  }
}

function st107AnalyzeRhythm(){
  const stats = st1064RuntimeStats ? st1064RuntimeStats() : null;
  if(!stats) return [];
  const items = [];

  const remaining = stats.tasks.filter(t=>ST1062_TaskEngine.status(t)==="pending").length;
  const now = ST1062_TaskEngine.nowSeconds();
  const ranges = stats.ranges;
  const end = ranges.length ? ranges[ranges.length-1].end : now;
  const minutesLeft = Math.max(0, Math.floor((end-now)/60));

  if(remaining >= 3 && minutesLeft <= 8){
    items.push({
      type:"danger",
      text:`剩約 ${minutesLeft} 分鐘，但還有 ${remaining} 個任務未完成，建議保留部分任務。`
    });
  }

  if(stats.hard.length){
    items.push({
      type:"danger",
      text:`嚴重超時任務：${stats.hard.map(x=>x.range.title).join("、")}。`
    });
  }

  if(stats.carry.length >= 2){
    items.push({
      type:"carry",
      text:`本堂保留任務較多，結束後建議檢查下次流程是否需要補課。`
    });
  }

  if(stats.summary.rate === 0 && ST1062_TaskEngine.progress(ranges,now) > 50){
    items.push({
      type:"warn",
      text:`時間進度已過半，但尚未勾選完成任務，提醒記錄真實上課進度。`
    });
  }

  if(!items.length){
    items.push({type:"good",text:"目前節奏穩定，維持現在流程即可。"});
  }
  return items;
}

/* 教學副駕駛：只講一件最重要的事；落後時附一個按鈕，一按就把其餘任務保留至下次。
   （各條提醒的原始判斷仍保留在 st1064CopilotItems / st107AnalyzeRhythm，課堂 Replay 匯出會用到。） */
function st107CarryCandidates(){
  const tasks = st106Tasks();
  const pending = tasks.map((t,idx)=>({t,idx})).filter(x=>ST1062_TaskEngine.status(x.t)==="pending");
  return pending.slice(1).map(x=>x.idx); /* 第一個未完成的是現在正在上的，保留給老師自己決定 */
}
function st107CarryRest(){
  const tasks = st106Tasks();
  const idxs = st107CarryCandidates();
  if(!idxs.length) return {ok:false, changed:0};
  const apply = (list,status)=>{
    list.forEach(i=>{ if(tasks[i]){ tasks[i].status = status; tasks[i].done = status==="done"; } });
    try{ st106SyncCarryTasks(); }catch(e){}
    try{ saveState(); }catch(e){}
    renderStartClassMode();
  };
  apply(idxs,"carry");
  try{
    showToast(`已將 ${idxs.length} 個任務保留至下次`, {ms:6000, icon:"↷ ", actionLabel:"復原", onAction:()=>{
      apply(idxs.filter(i=>ST1062_TaskEngine.status(tasks[i])==="carry"),"pending");
      showToast("已復原", {icon:"↩️ "});
    }});
  }catch(e){}
  return {ok:true, changed:idxs.length};
}
function st107EnhancedCopilotHtml(){
  const basic = st1064CopilotItems ? st1064CopilotItems() : [];
  const rhythm = st107AnalyzeRhythm();
  const all = [...basic, ...rhythm];
  const order = ["danger","warn","carry","good"];
  const top = order.map(t=>all.find(i=>i.type===t)).find(Boolean) || {type:"good",text:"目前節奏穩定，維持現在流程即可。"};
  const rest = top.type==="danger" ? st107CarryCandidates().length : 0;
  return `
    <div class="st1064-copilot st108-copilot ${top.type}">
      <div class="st108-copilot-row">
        <span class="st108-copilot-title">🧭</span>
        <span class="st108-copilot-text">${st106Esc(top.text)}</span>
      </div>
      ${rest ? `<button type="button" class="st108-copilot-action" onclick="st107CarryRest()">↷ 其餘 ${rest} 個任務保留至下次</button>` : ""}
    </div>
  `;
}

function st107OpenProjector(){
  const tasks = st106Tasks();
  const ranges = st106Ranges();
  const now = ST1062_TaskEngine.nowSeconds();
  const progress = ST1062_TaskEngine.progress(ranges,now);
  const currentName = ST1062_TaskEngine.activeName(ranges,now);
  const summary = ST1062_TaskEngine.summary(tasks);
  const logs = st107TodayHighlights(5);

  const overlay = document.createElement("div");
  overlay.className = "st107-overlay";
  overlay.id = "st107Overlay";
  overlay.innerHTML = `
    <div class="st107-modal st107-projector">
      <div class="st107-projector-title">🎯 今日副本</div>
      <div class="st107-projector-sub">${st106Esc(st107CurrentContextLabel())}</div>

      <div class="st107-current-task">
        現在任務：${st106Esc(currentName)}
      </div>

      <div class="st107-big-progress">
        <div class="st107-big-fill" style="width:${progress}%"></div>
      </div>

      <div class="st107-boss">
        🏆 本堂完成率：${summary.done}/${summary.total}（${summary.rate}%）　
        ⏳ 保留至下次：${summary.carry}
      </div>

      <h3>🌱 今日亮點</h3>
      <div class="st107-highlight-list">
        ${logs.length ? logs.map(l=>`<div class="st107-highlight-item">${st106Esc(l)}</div>`).join("") : `<div class="st107-highlight-item">等一下就會出現今天的亮點！</div>`}
      </div>

      <div class="st107-actions">
        <button class="btn red" onclick="st107CloseOverlay()">關閉投影</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

function st107CloseOverlay(){
  document.getElementById("st107Overlay")?.remove();
}

function st107TodayHighlights(limit=8){
  const today = classContext?.date || new Date().toISOString().slice(0,10);
  return (state.growthLogs || [])
    .filter(l=>l.classId===classContext?.classId)
    .slice(-30)
    .reverse()
    .slice(0,limit)
    .map(l=>{
      const st = (state.students || []).find(s=>s.id===l.studentId);
      return `${st?.name || "學生"}：${st106TypeName(l.type)} +${l.xp}`;
    });
}

function st107OpenHighlights(){
  const logs = st107TodayHighlights(20);
  const overlay = document.createElement("div");
  overlay.className = "st107-overlay";
  overlay.id = "st107Overlay";
  overlay.innerHTML = `
    <div class="st107-modal">
      <div class="st1063-title">🌱 成長亮點牆</div>
      <div class="st1063-sub">${st106Esc(st107CurrentContextLabel())}</div>
      <div class="st107-highlight-list">
        ${logs.length ? logs.map(l=>`<div class="st107-highlight-item">✨ ${st106Esc(l)}</div>`).join("") : `<div class="st107-highlight-item">目前尚無亮點紀錄。</div>`}
      </div>
      <div class="st107-actions">
        <button class="btn red" onclick="st107CloseOverlay()">關閉</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}


function st107ToolbarHtml(){
  return `
    <div class="st107-toolbar">
      <button onclick="st107OpenProjector()">🖥️ 學生投影</button>
      <button onclick="st107OpenHighlights()">🌱 亮點牆</button>
      <button onclick="st107OpenReplay()">🎬 課堂 Replay</button>
    </div>
  `;
}

/* Log important teaching events */
const __st107OldSetStatus = ST1062_TaskActions.setStatus.bind(ST1062_TaskActions);
ST1062_TaskActions.setStatus = function(idx,status){
  const tasks = st106Tasks();
  const task = tasks[idx];
  __st107OldSetStatus(idx,status);
  const label = ST1062_TaskEngine.statusLabel(status);
  st107LogEvent("task", `${task?.title || "任務"} → ${label}`);
};

const __st107OldAddXp = ST1062_StudentActions.addXp.bind(ST1062_StudentActions);
ST1062_StudentActions.addXp = function(studentId,typeId){
  const st = (state.students || []).find(s=>s.id===studentId);
  __st107OldAddXp(studentId,typeId);
  st107LogEvent("growth", `${st?.name || "學生"} 獲得 ${st106TypeName(typeId)} 成長紀錄`);
};

const __st107OldAddPoints = ST1062_StudentActions.addPoints.bind(ST1062_StudentActions);
ST1062_StudentActions.addPoints = function(studentId,points){
  const st = (state.students || []).find(s=>s.id===studentId);
  __st107OldAddPoints(studentId,points);
  st107LogEvent("points", `${st?.name || "學生"} 點數 ${points>0?"+":""}${points}`);
};

/* Override flow render to include enhanced copilot and toolbar */

/* Summary enrichment */
if(typeof st1063SummaryText === "function"){
  const __st107OldSummaryText = st1063SummaryText;
  st1063SummaryText = function(){
    const base = __st107OldSummaryText();
    const rhythm = st107AnalyzeRhythm().map(i=>`• ${i.text}`).join("\n");
    const highlights = st107TodayHighlights(8).map(x=>`• ${x}`).join("\n");
    return `${base}\n【教學副駕駛建議】\n${rhythm || "無"}\n\n【亮點牆摘要】\n${highlights || "無"}\n`;
  };
}


/* =========================================================
   V10.8 START CLASS STABILIZATION
   Goal:
   - No new major features.
   - Consolidate v15.0 Clean Core Runtime 整理版
   - Preserve existing UI and interaction.
   ========================================================= */

const ST108 = {
  version:"10.8",
  ready:true,

  /* -------------------------
     1. Task System Facade
     ------------------------- */
  task:{
    engine:()=>ST1062_TaskEngine,
    tasks:()=>st106Tasks(),
    ranges:()=>st106Ranges(),
    now:()=>ST1062_TaskEngine.nowSeconds(),
    summary(){
      return ST1062_TaskEngine.summary(st106Tasks());
    },
    context(){
      const tasks = st106Tasks();
      const ranges = st106Ranges();
      const now = ST1062_TaskEngine.nowSeconds();
      const nextIdx = ranges.findIndex(r=>now<r.start);
      const activeOverdueIdx = ST1062_TaskEngine.firstOverdueIndex(ranges,tasks,now);
      return {tasks,ranges,now,nextIdx,activeOverdueIdx,summary:ST1062_TaskEngine.summary(tasks)};
    },
    setStatus(idx,status){
      return ST1062_TaskActions.setStatus(idx,status);
    },
    cycle(idx){
      return ST1062_TaskActions.cycle(idx);
    },
    startTime(){
      return st106StartTime();
    },
    setStartTime(value){
      return st106SetStartTime(value);
    }
  },

  /* -------------------------
     2. Classroom Runtime
     ------------------------- */
  runtime:{
    label(){
      return st107CurrentContextLabel ? st107CurrentContextLabel() : "";
    },
    school(){
      return st106School?.();
    },
    classInfo(){
      return st106Class?.();
    },
    students(){
      return st106Students?.() || [];
    },
    save(){
      try{ saveState?.(); }catch(e){}
    },
    sync(){
      try{ guardedFirebaseUpload?.(); }catch(e){}
    },
    exit(){
      try{ exitStartClassMode?.(); }catch(e){}
    }
  },

  /* -------------------------
     3. Replay System
     ------------------------- */
  replay:{
    ensure(){
      if(typeof st107EnsureStores === "function") st107EnsureStores();
      else{
        if(!Array.isArray(state.classReplayLogs)) state.classReplayLogs = [];
        if(!Array.isArray(state.classSessionSummaries)) state.classSessionSummaries = [];
      }
    },
    key(){
      return typeof st107SessionKey === "function" ? st107SessionKey() : `${ST108.runtime.label()}`;
    },
    log(type,text,extra={}){
      if(typeof st107LogEvent === "function") return st107LogEvent(type,text,extra);
      this.ensure();
      state.classReplayLogs.push({
        id:st106Id(),
        sessionKey:this.key(),
        classId:classContext?.classId || "",
        schoolId:classContext?.schoolId || "",
        date:classContext?.date || new Date().toISOString().slice(0,10),
        time:new Date().toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",second:"2-digit"}),
        type,text,extra
      });
      if(state.classReplayLogs.length > 500) state.classReplayLogs = state.classReplayLogs.slice(-500);
    },
    open(){
      if(typeof st107OpenReplay === "function") return st107OpenReplay();
    }
  },

  /* -------------------------
     4. Copilot System
     ------------------------- */
  copilot:{
    stats(){
      return typeof st1064RuntimeStats === "function" ? st1064RuntimeStats() : null;
    },
    rhythm(){
      return typeof st107AnalyzeRhythm === "function" ? st107AnalyzeRhythm() : [];
    },
    basic(){
      return typeof st1064CopilotItems === "function" ? st1064CopilotItems() : [];
    },
    all(){
      const all = [...this.basic(), ...this.rhythm()];
      return all.filter((x,idx,arr)=>arr.findIndex(y=>y.text===x.text)===idx);
    },
    html(){
      if(typeof st107EnhancedCopilotHtml === "function") return st107EnhancedCopilotHtml();
      if(typeof st1064CopilotHtml === "function") return st1064CopilotHtml();
      return "";
    }
  },

  /* -------------------------
     5. Projection / Highlight System
     ------------------------- */
  projection:{
    open(){
      if(typeof st107OpenProjector === "function") return st107OpenProjector();
    },
    highlights(limit=8){
      return typeof st107TodayHighlights === "function" ? st107TodayHighlights(limit) : [];
    },
    openHighlights(){
      if(typeof st107OpenHighlights === "function") return st107OpenHighlights();
    },
    close(){
      if(typeof st107CloseOverlay === "function") return st107CloseOverlay();
    }
  },

  /* -------------------------
     6. Growth / Student Actions
     ------------------------- */
  growth:{
    setMode(mode){
      return ST1062_StudentActions.setMode(mode);
    },
    setAttendance(id,value){
      return ST1062_StudentActions.setAttendance(id,value);
    },
    addXp(studentId,typeId){
      return ST1062_StudentActions.addXp(studentId,typeId);
    },
    addPoints(studentId,points){
      return ST1062_StudentActions.addPoints(studentId,points);
    }
  },

  /* -------------------------
     7. Summary System
     ------------------------- */
  summary:{
    data(){
      return typeof st1063LessonSummaryData === "function" ? st1063LessonSummaryData() : null;
    },
    text(){
      return typeof st1063SummaryText === "function" ? st1063SummaryText() : "";
    },
    show(){
      return typeof st1063ShowSummary === "function" ? st1063ShowSummary() : null;
    },
    copy(){
      return typeof st1063CopySummary === "function" ? st1063CopySummary() : null;
    }
  }
};

/* Backward-safe wrappers: keep old function names but route through modules where appropriate */
function st108RenderFlow(){
  const tasks = ST108.task.tasks();
  const ranges = ST108.task.ranges();
  const now = ST108.task.now();
  const nextIdx = ranges.findIndex(r=>now<r.start);
  const activeOverdueIdx = ST1062_TaskEngine.firstOverdueIndex(ranges,tasks,now);
  const total = ranges.reduce((s,r)=>s+r.minutes,0);
  const summary = ST1062_TaskEngine.summary(tasks);

  return `
    <h2>📅 今日課堂</h2>
    ${st107ToolbarHtml()}
    ${st106CarryPanel()}
    <h3>本堂流程</h3>
    <div class="st106-time-row">
      <div class="st106-field">
        <label>上課開始時間</label>
        <input type="time" value="${st106Esc(st106StartTime())}" onchange="ST108.task.setStartTime(this.value)">
      </div>
      <div class="st106-field">
        <label>總分鐘</label>
        <input value="${total}" readonly>
      </div>
    </div>
    <div class="st106-hint">時間軸提醒進度；○ 未完成、✓ 完成、↷ 保留至下次。</div>
    <div class="st106-help">綠色是現在、灰色是下一個、黃色是超時、紅色是嚴重超時、紫色是保留。</div>
    <div class="st106-progress-head"><span>現在：${st106Esc(ST1062_TaskEngine.activeName(ranges,now))}</span><span>${ST1062_TaskEngine.progress(ranges,now)}%</span></div>
    <div class="st106-progress"><div class="st106-progress-fill" style="width:${ST1062_TaskEngine.progress(ranges,now)}%"></div></div>
    ${ST108.copilot.html()}
    <div class="st106-flow">
      ${ranges.map(r=>st106TaskCard(r,tasks,now,nextIdx,activeOverdueIdx)).join("")}
    </div>
    <div class="st106-completion">本堂完成率：${summary.done}/${summary.total}（${summary.rate}%）｜沒做完、下次接著做：${summary.carry} 項</div>
  `;
}

/* Replace only the flow entry point; UI stays identical to v15.0 Clean Core Runtime 整理版

/* Make event logging safer: prevent duplicate wrapper stacking in later versions */
if(!window.__ST108_EVENT_GUARDS_INSTALLED__){
  window.__ST108_EVENT_GUARDS_INSTALLED__ = true;

  const oldTaskSetStatus = ST1062_TaskActions.setStatus.bind(ST1062_TaskActions);
  ST1062_TaskActions.setStatus = function(idx,status){
    const task = st106Tasks()[idx];
    oldTaskSetStatus(idx,status);
    ST108.replay.log("task", `${task?.title || "任務"} → ${ST1062_TaskEngine.statusLabel(status)}`);
  };

  const oldAddXp = ST1062_StudentActions.addXp.bind(ST1062_StudentActions);
  ST1062_StudentActions.addXp = function(studentId,typeId){
    const st = (state.students || []).find(s=>s.id===studentId);
    oldAddXp(studentId,typeId);
    ST108.replay.log("growth", `${st?.name || "學生"} 獲得 ${st106TypeName(typeId)} 成長紀錄`);
  };

  const oldAddPoints = ST1062_StudentActions.addPoints.bind(ST1062_StudentActions);
  ST1062_StudentActions.addPoints = function(studentId,points){
    const st = (state.students || []).find(s=>s.id===studentId);
    oldAddPoints(studentId,points);
    ST108.replay.log("points", `${st?.name || "學生"} 點數 ${points>0?"+":""}${points}`);
  };
}

console.info("ST108 Start Class Stabilization loaded");


/* =========================================================
   V10.9 REPLAY + NEXT SUGGESTIONS + STUDENT QUICK TAGS
   Scope: Start Class + Summary only.
   Does NOT change curriculum/settings structure.
   ========================================================= */
function st109EnsureStores(){
  if(!state.studentQuickTags || typeof state.studentQuickTags !== "object") state.studentQuickTags = {};
  if(!Array.isArray(state.nextClassSuggestions)) state.nextClassSuggestions = [];
  if(!Array.isArray(state.classReplayLogs)) state.classReplayLogs = [];
}

function st109SessionKey(){
  return typeof st107SessionKey === "function" ? st107SessionKey() : `${st106CourseKey()}__${classContext?.date || new Date().toISOString().slice(0,10)}`;
}

function st109TagKey(studentId){
  return `${st106CourseKey()}__${studentId}`;
}

function st109TagsFor(studentId){
  st109EnsureStores();
  const key = st109TagKey(studentId);
  if(!state.studentQuickTags[key]) state.studentQuickTags[key] = [];
  return state.studentQuickTags[key];
}

const ST109_TAGS = [
  {id:"check_next", label:"下次先檢查", cls:""},
  {id:"good_today", label:"今天狀態好", cls:"good"},
  {id:"needs_reminder", label:"需要提醒", cls:"warn"},
  {id:"challenge_ready", label:"可挑戰", cls:"challenge"}
];

function st109ToggleTag(studentId, tagId){
  st109EnsureStores();
  const key = st109TagKey(studentId);
  const arr = st109TagsFor(studentId);
  const idx = arr.indexOf(tagId);
  if(idx >= 0) arr.splice(idx,1);
  else arr.push(tagId);
  state.studentQuickTags[key] = arr;

  const st = (state.students || []).find(s=>s.id===studentId);
  const tag = ST109_TAGS.find(t=>t.id===tagId);
  ST108.replay.log("tag", `${st?.name || "學生"} 標記：${tag?.label || tagId}`);

  try{ markDirty("學生標記"); }catch(e){}
  try{ saveState(); }catch(e){}
  renderStartClassMode();
}

function st109QuickTagsHtml(studentId){
  const active = st109TagsFor(studentId);
  return `
    <div class="st109-tags">
      ${ST109_TAGS.map(t=>`
        <button class="st109-tag ${t.cls} ${active.includes(t.id) ? "active" : ""}" onclick="st109ToggleTag('${studentId}','${t.id}')">
          ${st106Esc(t.label)}
        </button>
      `).join("")}
    </div>
  `;
}

/* Override student card only to insert quick tags; keep original layout mostly identical */
const __st109OldStudentCard = typeof st106StudentCard === "function" ? st106StudentCard : null;
if(__st109OldStudentCard){
  st106StudentCard = function(st){
    let html = __st109OldStudentCard(st);
    const tags = st109QuickTagsHtml(st.id);
    html = html.replace(
      `<textarea id="st106Remark_${st.id}"`,
      `${tags}<textarea id="st106Remark_${st.id}"`
    );
    return html;
  };
}

function st109GenerateNextSuggestions(){
  const tasks = st106Tasks();
  const ranges = st106Ranges();
  const now = ST1062_TaskEngine.nowSeconds();

  const carry = tasks.filter(t=>ST1062_TaskEngine.status(t)==="carry").map(t=>`補上：${t.title}`);
  const pendingOverdue = ranges
    .map(r=>({r, task:tasks[r.idx], sec:ST1062_TaskEngine.overdueSeconds(r,tasks[r.idx],now)}))
    .filter(x=>x.sec>0 && ST1062_TaskEngine.status(x.task)==="pending")
    .map(x=>`檢查是否需要調整時間：${x.r.title}（本堂超時 ${Math.floor(x.sec/60)} 分）`);

  const tagSuggestions = [];
  st106Students().forEach(st=>{
    const tags = st109TagsFor(st.id);
    if(tags.includes("check_next")) tagSuggestions.push(`下次先檢查：${st.name}`);
    if(tags.includes("needs_reminder")) tagSuggestions.push(`下次提醒：${st.name}`);
    if(tags.includes("challenge_ready")) tagSuggestions.push(`可安排挑戰：${st.name}`);
  });

  const tips = [...carry, ...pendingOverdue, ...tagSuggestions];
  if(!tips.length) tips.push("下次可依原流程繼續進行。");
  return tips;
}

function st109SaveNextSuggestions(){
  st109EnsureStores();
  const suggestions = st109GenerateNextSuggestions();
  const sessionKey = st109SessionKey();
  const old = state.nextClassSuggestions.filter(x=>x.sessionKey!==sessionKey);
  old.push({
    id:st106Id(),
    sessionKey,
    courseKey:st106CourseKey(),
    date:classContext?.date || new Date().toISOString().slice(0,10),
    createdAt:new Date().toISOString(),
    suggestions
  });
  state.nextClassSuggestions = old.slice(-100);
  try{ markDirty("下次上課建議"); }catch(e){}
  try{ saveState(); }catch(e){}
  return suggestions;
}

function st109NextSuggestionHtml(){
  const suggestions = st109GenerateNextSuggestions();
  return `
    <div class="st109-next-box">
      <h3>🧭 下次課堂建議</h3>
      <div class="st109-mini-note">依照本堂保留任務、超時任務與學生標籤自動整理。</div>
      <ul class="st109-next-list">
        ${suggestions.map(s=>`<li>${st106Esc(s)}</li>`).join("")}
      </ul>
    </div>
  `;
}

/* Enhanced Replay modal */
function st109ReplayRows(type="all"){
  st109EnsureStores();
  const key = st109SessionKey();
  let logs = state.classReplayLogs.filter(l=>l.sessionKey===key).slice(-120);
  if(type !== "all") logs = logs.filter(l=>l.type===type);
  return logs;
}

function st107OpenReplay(type="all"){
  const logs = st109ReplayRows(type);
  const overlay = document.createElement("div");
  overlay.className = "st107-overlay";
  overlay.id = "st107Overlay";
  overlay.innerHTML = `
    <div class="st107-modal">
      <div class="st1063-title">🎬 課堂 Replay</div>
      <div class="st1063-sub">${st106Esc(st107CurrentContextLabel())}</div>

      <div class="st109-replay-filter">
        <button onclick="st107CloseOverlay();st107OpenReplay('all')">全部</button>
        <button onclick="st107CloseOverlay();st107OpenReplay('task')">任務</button>
        <button onclick="st107CloseOverlay();st107OpenReplay('growth')">成長</button>
        <button onclick="st107CloseOverlay();st107OpenReplay('points')">點數</button>
        <button onclick="st107CloseOverlay();st107OpenReplay('tag')">標籤</button>
      </div>

      ${logs.length ? logs.map(l=>`
        <div class="st107-replay-row st109-replay-row ${st106Esc(l.type || '')}">
          <div>${st106Esc(l.time || "")}</div>
          <div>
            ${st106Esc(l.text || "")}
            <div class="st109-mini-note">${st106Esc(l.type || "")}</div>
          </div>
        </div>
      `).join("") : `<div class="st107-highlight-item">目前尚無 Replay 紀錄。</div>`}

      ${st109NextSuggestionHtml()}

      <div class="st107-actions">
        <button class="btn red" onclick="st107CloseOverlay()">關閉</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

/* Save suggestions when summary opens */
const __st109OldSummaryShow = typeof st1063ShowSummary === "function" ? st1063ShowSummary : null;
if(__st109OldSummaryShow){
  st1063ShowSummary = function(){
    st109SaveNextSuggestions();
    return __st109OldSummaryShow.apply(this, arguments);
  };
}

/* Extend summary text */
if(typeof st1063SummaryText === "function"){
  const __st109OldSummaryText = st1063SummaryText;
  st1063SummaryText = function(){
    const base = __st109OldSummaryText();
    const suggestions = st109GenerateNextSuggestions().map(s=>`• ${s}`).join("\n");
    return `${base}\n【下次課堂建議】\n${suggestions || "無"}\n`;
  };
}

/* Add next suggestions visually inside summary modal after it renders */
const __st109OldShowSummary = typeof st1063ShowSummary === "function" ? st1063ShowSummary : null;
if(__st109OldShowSummary){
  st1063ShowSummary = function(){
    st109SaveNextSuggestions();
    const result = __st109OldShowSummary.apply(this, arguments);
    setTimeout(()=>{
      const modal = document.querySelector(".st1063-modal");
      const summary = modal?.querySelector(".st1063-summary");
      if(summary && !modal.querySelector(".st109-next-box")){
        summary.insertAdjacentHTML("beforebegin", st109NextSuggestionHtml());
      }
    },50);
    return result;
  };
}

console.info("ST109 Replay + Next Suggestions + Student Quick Tags loaded");


/* =========================================================
   V11.0 PAN FLUTE MAGICIAN SYSTEM
   Scope:
   - Student card magic role
   - Projector magic party
   - Growth-based automatic role classification
   - Does not touch curriculum/settings
   ========================================================= */

const ST110_MAGE_TYPES = [
  {id:"wind",name:"風之魔法師",emoji:"🌬️",color:"#2fb37b",keys:["氣息","breath","呼吸","樂句"],title:"氣流引導者",desc:"擅長氣息、樂句流動與穩定吹奏。"},
  {id:"tone",name:"音色魔法師",emoji:"🎧",color:"#4b8df8",keys:["音色","tone","長音"],title:"聲響鍊金術師",desc:"擅長音色控制、長音與聲音質感。"},
  {id:"rhythm",name:"節奏魔法師",emoji:"🥁",color:"#f2a93b",keys:["節奏","rhythm","拍子"],title:"節拍守護者",desc:"擅長節奏穩定、拍感與速度控制。"},
  {id:"score",name:"視譜魔法師",emoji:"📖",color:"#8b6cf6",keys:["視譜","reading","音符","樂譜"],title:"符文解讀者",desc:"擅長讀譜、音符辨識與快速反應。"},
  {id:"ensemble",name:"合奏魔法師",emoji:"🤝",color:"#22a6b3",keys:["合奏","ensemble","同步","幫助同學","help"],title:"共鳴協調者",desc:"擅長聆聽同伴、合奏同步與團隊合作。"},
  {id:"grand",name:"大魔法師",emoji:"🧙",color:"#d4a017",keys:[],title:"全能平衡者",desc:"各項能力均衡發展，是穩定又全面的學習者。"}
];

function st110MageById(id){
  return ST110_MAGE_TYPES.find(m=>m.id===id) || ST110_MAGE_TYPES[0];
}

function st110StudentLogs(studentId){
  return (state.growthLogs || []).filter(l=>l.studentId===studentId);
}

function st110LogMageId(log){
  const raw = `${log.type || ""} ${typeof st106TypeName==="function" ? st106TypeName(log.type) : ""} ${log.feedback || ""}`.toLowerCase();
  for(const mage of ST110_MAGE_TYPES){
    if(mage.id==="grand") continue;
    if(mage.keys.some(k=>raw.includes(String(k).toLowerCase()))){
      return mage.id;
    }
  }
  return "unknown";
}

function st110MageProfile(studentId){
  const logs = st110StudentLogs(studentId);
  const totalXp = logs.reduce((s,l)=>s+(Number(l.xp||0)||0),0);
  const score = {};
  logs.forEach(l=>{
    const xp = Math.max(0,Number(l.xp || 0) || 0);
    const id = st110LogMageId(l);
    if(id !== "unknown") score[id] = (score[id] || 0) + xp;
  });

  const entries = Object.entries(score).sort((a,b)=>b[1]-a[1]);
  const activeValues = entries.map(e=>e[1]).filter(v=>v>0);
  let isBalanced = false;
  if(activeValues.length >= 4 && totalXp >= 120){
    const max = Math.max(...activeValues);
    const min = Math.min(...activeValues);
    isBalanced = min >= max * 0.45;
  }

  const mage = isBalanced ? st110MageById("grand") : st110MageById(entries[0]?.[0] || "wind");
  const roleXp = isBalanced ? totalXp : (entries[0]?.[1] || 0);
  const mageLevel = Math.max(1, Math.floor(roleXp / 60) + 1);
  const globalLevel = Math.max(1, Math.floor(totalXp / 100) + 1);
  const second = entries[1] ? st110MageById(entries[1][0]) : null;

  return {
    mage,
    score,
    entries,
    totalXp,
    roleXp,
    mageLevel,
    globalLevel,
    second,
    isBalanced
  };
}

function st110MageHtml(studentId){
  const p = st110MageProfile(studentId);
  const mage = p.mage;
  const secondText = p.second ? `副屬性：${p.second.emoji} ${p.second.name}` : "累積更多成長紀錄後會覺醒副屬性。";
  const topScores = p.entries.slice(0,3).map(([id,xp])=>{
    const m = st110MageById(id);
    return `<span>${m.emoji} ${m.name.replace("魔法師","")} ${xp}</span>`;
  }).join("");

  return `
    <div class="st110-mage-box">
      <div class="st110-mage-title">
        <span>${mage.emoji}</span>
        <span>${st106Esc(mage.name)} Lv.${p.mageLevel}</span>
      </div>
      <div class="st110-mage-sub">${st106Esc(mage.title)}｜${st106Esc(mage.desc)}</div>
      <div class="st110-mage-pill" style="background:${st106Esc(mage.color)}">總等級 Lv.${p.globalLevel}</div>
      <div class="st110-mage-sub">${st106Esc(secondText)}</div>
      <div class="st110-mage-mini">
        ${topScores || `<span>尚無魔法屬性資料</span>`}
      </div>
    </div>
  `;
}

/* Insert mage role into student card and add aura color */
const __st110OldStudentCard = typeof st106StudentCard === "function" ? st106StudentCard : null;
if(__st110OldStudentCard){
  st106StudentCard = function(st){
    const p = st110MageProfile(st.id);
    let html = __st110OldStudentCard(st);
    html = html.replace('class="st106-card"', `class="st106-card st110-aura" style="--mage-color:${p.mage.color}"`);
    html = html.replace(
      `<div class="st106-level">LV`,
      `${st110MageHtml(st.id)}<div class="st106-level">LV`
    );
    return html;
  };
}

/* Replay magic awakening event when student gets growth */
if(window.ST1062_StudentActions && !window.__ST110_MAGE_ACTIONS_INSTALLED__){
  window.__ST110_MAGE_ACTIONS_INSTALLED__ = true;
  const oldAddXp110 = ST1062_StudentActions.addXp.bind(ST1062_StudentActions);
  ST1062_StudentActions.addXp = function(studentId,typeId){
    const before = st110MageProfile(studentId);
    oldAddXp110(studentId,typeId);
    const after = st110MageProfile(studentId);
    const st = (state.students || []).find(s=>s.id===studentId);
    if(before.mage.id !== after.mage.id || before.mageLevel !== after.mageLevel){
      ST108?.replay?.log?.("growth", `✨ ${st?.name || "學生"} 覺醒為 ${after.mage.emoji} ${after.mage.name} Lv.${after.mageLevel}`);
    }
  };
}

function st110TopMages(limit=6){
  return st106Students()
    .map(st=>({student:st,profile:st110MageProfile(st.id)}))
    .sort((a,b)=>b.profile.totalXp-a.profile.totalXp)
    .slice(0,limit);
}

/* Enhance projector mode with magic party */
const __st110OldProjector = typeof st107OpenProjector === "function" ? st107OpenProjector : null;
if(__st110OldProjector){
  st107OpenProjector = function(){
    __st110OldProjector();
    setTimeout(()=>{
      const modal = document.querySelector("#st107Overlay .st107-modal");
      if(!modal || modal.querySelector(".st110-projector-mages")) return;
      const mages = st110TopMages(6);
      const html = `
        <h3>🪄 排笛魔法師小隊</h3>
        <div class="st110-projector-mages">
          ${mages.map(({student,profile})=>`
            <div class="st110-projector-mage">
              <div>${profile.mage.emoji} ${st106Esc(student.name)}</div>
              <div class="role">${st106Esc(profile.mage.name)}｜${st106Esc(profile.mage.title)}</div>
              <div class="level" style="background:${st106Esc(profile.mage.color)}">Lv.${profile.mageLevel}</div>
            </div>
          `).join("")}
        </div>
      `;
      const actions = modal.querySelector(".st107-actions");
      if(actions) actions.insertAdjacentHTML("beforebegin", html);
    },80);
  };
}

/* Extend summary with magic roles */
if(typeof st1063SummaryText === "function" && !window.__ST110_SUMMARY_INSTALLED__){
  window.__ST110_SUMMARY_INSTALLED__ = true;
  const oldSummary110 = st1063SummaryText;
  st1063SummaryText = function(){
    const base = oldSummary110();
    const mages = st110TopMages(8).map(({student,profile})=>`• ${student.name}：${profile.mage.emoji} ${profile.mage.name} Lv.${profile.mageLevel}`).join("\n");
    return `${base}\n【排笛魔法師】\n${mages || "尚無魔法師資料"}\n`;
  };
}

console.info("ST110 Pan Flute Magician System loaded");


/* =========================================================
   V11.1 PAN FLUTE MAGICIAN CHARACTER CARD
   Only changes student-info layout in Start Class.
   Keeps action buttons and existing functions.
   ========================================================= */

const ST111_ABILITIES = [
  {id:"wind", label:"氣息", icon:"🌬️", color:"#2fb37b", keys:["氣息","breath","呼吸","樂句"]},
  {id:"tone", label:"音色", icon:"💧", color:"#4b8df8", keys:["音色","tone","長音"]},
  {id:"rhythm", label:"節奏", icon:"🥁", color:"#f2a93b", keys:["節奏","rhythm","拍子"]},
  {id:"score", label:"視譜", icon:"📖", color:"#8b6cf6", keys:["視譜","reading","音符","樂譜"]},
  {id:"ensemble", label:"合奏", icon:"🤝", color:"#22a6b3", keys:["合奏","ensemble","同步","幫助同學","help"]},
  {id:"practice", label:"練習態度", icon:"❤️", color:"#f05272", keys:["學習態度","練習態度","挑戰精神","challenge","態度"]}
];

function st111AbilityScores(studentId){
  const logs = (state.growthLogs || []).filter(l=>l.studentId===studentId);
  const scores = {};
  ST111_ABILITIES.forEach(a=>scores[a.id]=0);

  logs.forEach(l=>{
    const raw = `${l.type || ""} ${typeof st106TypeName==="function" ? st106TypeName(l.type) : ""} ${l.feedback || ""}`.toLowerCase();
    const xp = Math.max(0, Number(l.xp || 0) || 0);
    let matched = false;
    for(const a of ST111_ABILITIES){
      if(a.keys.some(k=>raw.includes(String(k).toLowerCase()))){
        scores[a.id] += xp;
        matched = true;
      }
    }
    if(!matched && xp>0) scores.practice += Math.round(xp*.6);
  });

  return scores;
}

function st111AbilityPercentages(studentId){
  const scores = st111AbilityScores(studentId);
  const max = Math.max(40, ...Object.values(scores));
  const result = {};
  ST111_ABILITIES.forEach(a=>{
    const raw = scores[a.id] || 0;
    result[a.id] = Math.max(raw>0 ? 18 : 0, Math.min(100, Math.round(raw / max * 100)));
  });
  return result;
}

function st111MagicComment(studentId){
  const p = typeof st110MageProfile==="function" ? st110MageProfile(studentId) : null;
  if(!p || p.totalXp <= 0){
    return "尚無魔法屬性資料，累積更多成長紀錄後會逐漸覺醒。";
  }
  if(p.mage.id === "grand"){
    return "各系魔力逐漸平衡，是能支援團隊的全能型魔法師。";
  }
  const map = {
    wind:"近期氣流控制逐漸穩定，適合培養長句與旋律流動。",
    tone:"音色魔力正在累積，適合加強長音與聲音質感。",
    rhythm:"節拍魔力正在成長中，適合擔任團隊的穩定核心。",
    score:"符文解讀力正在提升，適合挑戰更多視譜與音符任務。",
    ensemble:"共鳴感正在成長，適合帶動同伴與合奏同步。"
  };
  return map[p.mage.id] || "魔法屬性正在成長中。";
}

function st111AbilityBarsHtml(studentId){
  const perc = st111AbilityPercentages(studentId);
  return `
    <div class="st111-insight">
      <div class="st111-insight-title">🧠 能力洞察 <span style="opacity:.55;font-size:12px">讀條式</span></div>
      ${ST111_ABILITIES.map(a=>`
        <div class="st111-ability-row">
          <div class="st111-ability-name"><span>${a.icon}</span><span>${a.label}</span></div>
          <div class="st111-ability-bar"><div class="st111-ability-fill" style="width:${perc[a.id]}%;background:${a.color}"></div></div>
          <div>${perc[a.id]}%</div>
        </div>
      `).join("")}
      <div class="st111-magic-comment">${st106Esc(st111MagicComment(studentId))}</div>
    </div>
  `;
}

function st111ProfileBlock(st){
  const xp = typeof st106Xp==="function" ? st106Xp(st.id) : 0;
  const points = typeof st106Points==="function" ? st106Points(st.id) : 0;
  const p = typeof st110MageProfile==="function" ? st110MageProfile(st.id) : null;
  const mage = p?.mage || {emoji:"🪄",name:"見習魔法師",title:"尚未覺醒",desc:"累積成長紀錄後會逐漸顯示屬性。",color:"#7fc8a9"};
  const att = typeof st106AttendanceMeta==="function" ? st106AttendanceMeta(st.id) : {color:"#25b45b"};

  return `
    <div class="st106-profile">
      ${st106Photo(st)}
      <div class="st106-name">${st106Esc(st.name)}</div>

      <div class="st110-mage-box">
        <div class="st110-mage-title"><span>${mage.emoji}</span><span>${st106Esc(mage.name)} Lv.${p?.mageLevel || 1}</span></div>
        <div class="st110-mage-sub">${st106Esc(mage.title || "")}</div>
        <div class="st110-mage-pill" style="background:${st106Esc(mage.color)}">魔法師屬性</div>
        <div class="st110-mage-sub">${st106Esc(mage.desc || "")}</div>
      </div>

      <div class="st111-divider"></div>

      <div class="st106-level">🎵 排笛等級：LV ${Math.max(1,Math.floor(xp/100)+1)} 小演奏家</div>

      <div class="st111-stat-grid">
        <div class="st111-stat"><small>✨ XP</small>${xp}</div>
        <div class="st111-stat"><small>🎁 點數</small>${points}</div>
      </div>

      <div class="st106-mini-bar"><div class="st106-mini-fill" style="width:${Math.min(100,xp%100)}%"></div></div>

      <div class="st106-attendance">
        <span class="st106-att-dot" style="background:${att.color}"></span>
        <select onchange="st106SetAttendance('${st.id}',this.value)">
          <option value="arrived" ${st106Attendance[st.id]==='arrived'||!st106Attendance[st.id]?'selected':''}>已到</option>
          <option value="none" ${st106Attendance[st.id]==='none'?'selected':''}>未到</option>
          <option value="leave" ${st106Attendance[st.id]==='leave'?'selected':''}>請假</option>
          <option value="sick" ${st106Attendance[st.id]==='sick'?'selected':''}>病假</option>
          <option value="absent" ${st106Attendance[st.id]==='absent'?'selected':''}>缺席</option>
        </select>
      </div>
    </div>
  `;
}


console.info("ST111 Pan Flute Magician Character Card loaded");


/* =========================================================
   V11.2 XP + GIFT POINT SPLIT
   XP = 魔法經驗值
   Gift Points = 禮物兌換貨幣
   ========================================================= */

function st112AddGiftPoints(studentId, amount){
  try{
    ST1062_StudentActions.addPoints(studentId, amount);
  }catch(e){
    console.error(e);
  }

  const st = (state.students || []).find(s=>s.id===studentId);

  if(window.ST108?.replay?.log){
    ST108.replay.log(
      "points",
      `🎁 ${st?.name || "學生"} 禮物點數 +${amount}`
    );
  }

  try{
    renderStartClassMode?.();
  }catch(e){}
}

function st112GiftButtons(studentId){
  const options = [1,3,5,10];
  return `
    <div class="st112-gift-section">
      <div class="st112-gift-title">
        <span>🎁</span>
        <span>禮物點數</span>
      </div>

      <div class="st112-gift-grid">
        ${options.map(v=>`
          <button class="st112-gift-btn"
            onclick="st112AddGiftPoints('${studentId}', ${v})">
            +${v} 點
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

/* Replace old mode-switch area with fixed XP + Gift layout */
if(typeof st111ActionsBlock === "function"){
  const __st112OldActions = st111ActionsBlock;

  st111ActionsBlock = function(st){
    const html = __st112OldActions(st);

    let cleaned = html;

    /* remove duplicate quick tags if second copy exists */
    cleaned = cleaned.replace(
      /<div class="st109-tags">[\s\S]*?<\/div>\s*<div class="st109-tags">[\s\S]*?<\/div>/,
      (m)=>{
        const first = m.match(/<div class="st109-tags">[\s\S]*?<\/div>/);
        return first ? first[0] : "";
      }
    );

    /* remove old mode badge wording */
    cleaned = cleaned.replace(
      /<div class="st106-action-head">[\s\S]*?<\/div>/,
      `
      <div class="st106-action-head">
        <b>✨ 魔法 XP 成長</b>
        <span class="badge">角色養成系統</span>
      </div>
      `
    );

    /* append gift point section before textarea
       2026-12-09：後面的版本（st115）已經有禮物點數了，就不再插一組，避免出現兩個「禮物點數」 */
    if(!/st11[2-5]-gift-section/.test(cleaned)) cleaned = cleaned.replace(
      /<textarea/,
      `${st112GiftButtons(st.id)}<textarea`
    );

    return cleaned;
  };
}

console.info("ST112 XP and Gift Points split loaded");


/* =========================================================
   V11.3 STUDENT ACTION PANEL CLEANUP
   Rebuilds right-side action panel cleanly.
   - Removes duplicated quick tags
   - Fixed XP + Gift Points split
   - Moves note textarea above gift points
   ========================================================= */

function st113XpButtons(studentId){
  const oldMode = window.st106Mode;
  try{
    window.st106Mode = "xp";
    if(typeof st106Mode !== "undefined") st106Mode = "xp";
    return st106Buttons(studentId);
  }finally{
    window.st106Mode = oldMode || "xp";
    try{ st106Mode = oldMode || "xp"; }catch(e){}
  }
}

function st113GiftButtons(studentId){
  const options = [1,3,5,10];
  return `
    <div class="st113-gift-section">
      <div class="st113-gift-title">
        <span>🎁 禮物點數</span>
        <span class="badge">兌換獎勵貨幣</span>
      </div>
      <div class="st113-gift-grid">
        ${options.map(v=>`
          <button class="st113-gift-btn" onclick="st112AddGiftPoints('${studentId}', ${v})">
            +${v} 點
          </button>
        `).join("")}
      </div>
    </div>
  `;
}


/* Make sure student card uses the clean action block */
if(typeof st106StudentCard === "function"){
  const __st113OldStudentCard = st106StudentCard;
  st106StudentCard = function(st){
    const p = typeof st110MageProfile==="function" ? st110MageProfile(st.id) : {mage:{color:"#7fc8a9"}};
    return `
      <article class="st106-card st111-card st110-aura" style="--mage-color:${p.mage.color}">
        ${typeof st111ProfileBlock==="function" ? st111ProfileBlock(st) : ""}
        <div class="st106-insight">
          ${typeof st111AbilityBarsHtml==="function" ? st111AbilityBarsHtml(st.id) : ""}
        </div>
        ${st111ActionsBlock(st)}
      </article>
    `;
  };
}

console.info("ST113 Student action panel cleanup loaded");


/* =========================================================
   V11.4 START CLASS STRUCTURE CLEANUP
   Clean Core facade for Start Class:
   - ClassFlowSystem
   - StudentRPGCard
   - ClassActionPanel
   - GrowthLogSystem
   - UIEffectsSystem

   This version intentionally does NOT change UI behavior.
   ========================================================= */

const ST114 = {
  version:"11.4",

  /* 1. 課堂流程模組 */
  ClassFlowSystem:{
    getTasks(){
      return typeof st106Tasks==="function" ? st106Tasks() : [];
    },
    getRanges(){
      return typeof st106Ranges==="function" ? st106Ranges() : [];
    },
    getNow(){
      return window.ST1062_TaskEngine?.nowSeconds?.() || 0;
    },
    getSummary(){
      return window.ST1062_TaskEngine?.summary?.(this.getTasks()) || {total:0,done:0,carry:0,rate:0};
    },
    getContext(){
      const tasks = this.getTasks();
      const ranges = this.getRanges();
      const now = this.getNow();
      const nextIdx = ranges.findIndex(r=>now<r.start);
      const activeOverdueIdx = window.ST1062_TaskEngine?.firstOverdueIndex?.(ranges,tasks,now) ?? -1;
      const total = ranges.reduce((s,r)=>s+(Number(r.minutes)||0),0);
      return {tasks,ranges,now,nextIdx,activeOverdueIdx,total,summary:this.getSummary()};
    },
    render(){
      if(typeof st108RenderFlow==="function"){
        return st108RenderFlow();
      }
      if(typeof st106Flow==="function"){
        return st106Flow();
      }
      return "";
    },
    setTaskStatus(idx,status){
      return window.ST1062_TaskActions?.setStatus?.(idx,status);
    },
    cycleTaskStatus(idx){
      return window.ST1062_TaskActions?.cycle?.(idx);
    },
    setStartTime(value){
      return typeof st106SetStartTime==="function" ? st106SetStartTime(value) : null;
    }
  },

  /* 2. 學生 RPG 角色卡模組 */
  StudentRPGCard:{
    getMageProfile(studentId){
      return typeof st110MageProfile==="function"
        ? st110MageProfile(studentId)
        : {mage:{color:"#7fc8a9",emoji:"🪄",name:"見習魔法師",title:"尚未覺醒"},mageLevel:1,totalXp:0};
    },
    getAbilityBars(studentId){
      return typeof st111AbilityBarsHtml==="function" ? st111AbilityBarsHtml(studentId) : "";
    },
    renderProfile(student){
      return typeof st111ProfileBlock==="function" ? st111ProfileBlock(student) : "";
    },
    renderCard(student){
      const p = this.getMageProfile(student.id);
      return `
        <article class="st106-card st111-card st110-aura" style="--mage-color:${p.mage.color}">
          ${this.renderProfile(student)}
          <div class="st106-insight">
            ${this.getAbilityBars(student.id)}
          </div>
          ${ST114.ClassActionPanel.render(student)}
        </article>
      `;
    }
  },

  /* 3. 課堂操作模組 */
  ClassActionPanel:{
    renderXpButtons(studentId){
      return typeof st113XpButtons==="function" ? st113XpButtons(studentId) : "";
    },
    renderGiftButtons(studentId){
      return typeof st113GiftButtons==="function"
        ? st113GiftButtons(studentId)
        : (typeof st112GiftButtons==="function" ? st112GiftButtons(studentId) : "");
    },
    renderQuickTags(studentId){
      return typeof st109QuickTagsHtml==="function" ? st109QuickTagsHtml(studentId) : "";
    },
    addGiftPoints(studentId,amount){
      if(typeof st112AddGiftPoints==="function") return st112AddGiftPoints(studentId,amount);
    },
    toggleTag(studentId,tagId){
      if(typeof st109ToggleTag==="function") return st109ToggleTag(studentId,tagId);
    },
    render(student){
      return `
        <div class="st106-actions">
          <div class="st113-action-section">
            <div class="st113-action-title">
              <span>✨ 魔法 XP 成長</span>
              <span class="badge">角色養成系統</span>
            </div>
            <div class="st106-btns">${this.renderXpButtons(student.id)}</div>
          </div>

          <div class="st113-action-section">
            <div class="st113-action-title">
              <span>📝 教學觀察標籤</span>
              <span class="badge">只留一組</span>
            </div>
            ${this.renderQuickTags(student.id)}
          </div>

          <div class="st113-note-wrap">
            <div class="st113-note-title">✏️ 個別備註 / 成長亮點</div>
            <textarea id="st106Remark_${student.id}" class="st106-textarea" style="min-height:70px" placeholder="例如：今天氣息變穩、高音開始打開、合奏速度還要提醒。"></textarea>
          </div>

          ${this.renderGiftButtons(student.id)}

          <div class="st113-log-wrap">
            <details>
              <summary class="st106-log-toggle">📖 成長日誌（最近 ${ST114.GrowthLogSystem.logs(student.id,99).length} 筆）</summary>
              ${ST114.GrowthLogSystem.renderRecent(student.id)}
            </details>
          </div>
        </div>
      `;
    }
  },

  /* 4. 成長紀錄模組 */
  GrowthLogSystem:{
    logs(studentId,limit=99){
      return typeof st106Logs==="function" ? st106Logs(studentId,limit) : [];
    },
    renderRecent(studentId){
      return typeof st106RecentLogs==="function" ? st106RecentLogs(studentId) : "";
    },
    replayLog(type,text,extra={}){
      if(window.ST108?.replay?.log) return ST108.replay.log(type,text,extra);
      if(typeof st107LogEvent==="function") return st107LogEvent(type,text,extra);
    },
    summaryText(){
      return typeof st1063SummaryText==="function" ? st1063SummaryText() : "";
    },
    showSummary(){
      return typeof st1063ShowSummary==="function" ? st1063ShowSummary() : null;
    }
  },

  /* 5. 視覺效果模組 */
  UIEffectsSystem:{
    mageColor(studentId){
      return ST114.StudentRPGCard.getMageProfile(studentId)?.mage?.color || "#7fc8a9";
    },
    currentTaskFill(range,now){
      return window.ST1062_TaskEngine?.fillPercent?.(range,now) || 0;
    },
    taskClass(state){
      if(window.ST1062_TaskCardRenderer?.classes) return ST1062_TaskCardRenderer.classes(state);
      return "";
    }
  },

  /* 對外穩定入口 */
  renderStudentCard(student){
    return this.StudentRPGCard.renderCard(student);
  },
  renderFlow(){
    return this.ClassFlowSystem.render();
  }
};

/* Backward-compatible routing.
   Existing code can continue calling old functions,
   but now the final rendering goes through ST114 modules. */

/* Keep action block name available for older calls */

/* Keep flow entry stable without changing existing UI */
const __st114OldFlow = typeof st106Flow === "function" ? st106Flow : null;

console.info("ST114 Start Class Structure Cleanup loaded");


/* =========================================================
   V11.5 SINGLE GIFT POINT SECTION
   Final override for student action panel.
   Fix:
   - Remove duplicated gift point section caused by older st112/st113 render hooks.
   - Keep one gift point section only.
   - Order: XP -> Tags -> Note -> Gift Points -> Logs.
   ========================================================= */

function st115AddGiftPoints(studentId, amount){
  if(typeof st112AddGiftPoints === "function"){
    return st112AddGiftPoints(studentId, amount);
  }
  if(window.ST1062_StudentActions?.addPoints){
    ST1062_StudentActions.addPoints(studentId, amount);
  }
  try{ renderStartClassMode?.(); }catch(e){}
}

function st115GiftButtons(studentId){
  const options = [1,3,5,10];
  return `
    <div class="st115-gift-section">
      <div class="st115-gift-title">
        <span>🎁 禮物點數</span>
        <span class="badge">兌換獎勵貨幣</span>
      </div>
      <div class="st115-gift-grid">
        ${options.map(v=>`
          <button class="st115-gift-btn" onclick="st115AddGiftPoints('${studentId}', ${v})">
            +${v} 點
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

function st115XpButtons(studentId){
  if(typeof st113XpButtons === "function") return st113XpButtons(studentId);
  const oldMode = window.st106Mode;
  try{
    window.st106Mode = "xp";
    try{ st106Mode = "xp"; }catch(e){}
    return typeof st106Buttons === "function" ? st106Buttons(studentId) : "";
  }finally{
    window.st106Mode = oldMode || "xp";
    try{ st106Mode = oldMode || "xp"; }catch(e){}
  }
}

function st115ActionPanel(student){
  return `
    <div class="st106-actions">
      <div class="st113-action-section">
        <div class="st113-action-title">
          <span>✨ 魔法 XP 成長</span>
          <span class="badge">角色養成系統</span>
        </div>
        <div class="st106-btns">${st115XpButtons(student.id)}</div>
      </div>

      <div class="st113-action-section">
        <div class="st113-action-title">
          <span>📝 教學觀察標籤</span>
          <span class="badge">只留一組</span>
        </div>
        ${typeof st109QuickTagsHtml==="function" ? st109QuickTagsHtml(student.id) : ""}
      </div>

      <div class="st113-note-wrap">
        <div class="st113-note-title">✏️ 個別備註 / 成長亮點</div>
        <textarea id="st106Remark_${student.id}" class="st106-textarea" style="min-height:70px" placeholder="例如：今天氣息變穩、高音開始打開、合奏速度還要提醒。"></textarea>
      </div>

      ${st115GiftButtons(student.id)}

      <div class="st113-log-wrap">
        <details>
          <summary class="st106-log-toggle">📖 成長日誌（最近 ${typeof st106Logs==="function" ? st106Logs(student.id,99).length : 0} 筆）</summary>
          ${typeof st106RecentLogs==="function" ? st106RecentLogs(student.id) : ""}
        </details>
      </div>
    </div>
  `;
}

/* Route all known render paths to the clean panel */
function st111ActionsBlock(st){
  return st115ActionPanel(st);
}

if(window.ST114?.ClassActionPanel){
  ST114.ClassActionPanel.render = function(student){
    return st115ActionPanel(student);
  };
  ST114.ClassActionPanel.renderGiftButtons = function(studentId){
    return st115GiftButtons(studentId);
  };
}

/* Re-render student card directly so older st112/st113 injected gift sections cannot appear */

if(window.ST114){
  ST114.renderStudentCard = function(student){
    return st106StudentCard(student);
  };
  if(ST114.StudentRPGCard){
    ST114.StudentRPGCard.renderCard = function(student){
      return st106StudentCard(student);
    };
  }
}

/* Cleanup safety: if any legacy gift block accidentally appears twice, keep only the first visible gift section */


console.info("ST115 Single Gift Point Section loaded");


/* =========================================================
   V11.6 START CLASS ANTI-JUMP FIX
   Root cause:
   - timer rerendered full Start Class page every second.
   - student cards/action panel were recreated repeatedly.
   Fix:
   - timer updates only left classroom flow when possible.
   - right student cards stay stable unless interaction requires full render.
   ========================================================= */

window.__ST116_FLOW_ONLY_TICK__ = false;


/* v15.0 Clean Core Runtime 整理版
   保留空函式，避免每秒 DOM remove 造成跳動。 */

/* Replace timer loop: every second updates flow only. */
if(window.ST1062_TimerLoop){
  ST1062_TimerLoop.start = function(){
    this.stop();
    if(!document.body.classList.contains("start-class-mode")) return;
    const now = new Date();
    const delay = 1000 - now.getMilliseconds() + 20;
    this.timer = setTimeout(()=>{
      if(document.body.classList.contains("start-class-mode")){
        const ok = st116RefreshFlowOnly();
        if(!ok){
          try{ renderStartClassMode(); }catch(e){ console.warn(e); }
        }
        this.start();
      }
    }, delay);
  };
}


/* Layout containment for the action panel. */
const __st116ActionPanel = typeof st115ActionPanel === "function" ? st115ActionPanel : null;
if(__st116ActionPanel){
  st115ActionPanel = function(student){
    return __st116ActionPanel(student).replace('class="st106-actions"', 'class="st106-actions st116-stable-actions"');
  };
  if(window.ST114?.ClassActionPanel){
    ST114.ClassActionPanel.render = function(student){
      return st115ActionPanel(student);
    };
  }
}

/* Rebuild student cards via the latest action panel if a full render happens. */
function st106StudentCard(st){
  const p = typeof st110MageProfile==="function" ? st110MageProfile(st.id) : {mage:{color:"#7fc8a9"}};
  return `
    <article class="st106-card st111-card st110-aura" style="--mage-color:${p.mage.color}">
      ${typeof st111ProfileBlock==="function" ? st111ProfileBlock(st) : ""}
      <div class="st106-insight">
        ${typeof st111AbilityBarsHtml==="function" ? st111AbilityBarsHtml(st.id) : ""}
      </div>
      ${typeof st115ActionPanel==="function" ? st115ActionPanel(st) : ""}
    </article>
  `;
}

if(window.ST114){
  ST114.renderStudentCard = function(student){ return st106StudentCard(student); };
  if(ST114.StudentRPGCard){
    ST114.StudentRPGCard.renderCard = function(student){ return st106StudentCard(student); };
  }
}

console.info("ST116 Start Class anti-jump fix loaded");


/* =========================================================
   V12.0.1 MAGIC TASK SYSTEM SAFE FIX
   安全版：不覆寫 st106Flow，避免 Maximum call stack。
   ========================================================= */
const ST120_TASK_ATTRS = [
  {id:"wind", label:"風之任務", emoji:"🌪️", color:"#2fb37b", keywords:["氣息","呼吸","長音","樂句","暖身"]},
  {id:"rhythm", label:"節奏任務", emoji:"🥁", color:"#f2a93b", keywords:["節奏","拍","速度","拍子"]},
  {id:"tone", label:"音色任務", emoji:"🎧", color:"#4b8df8", keywords:["音色","聲音","長音","共鳴"]},
  {id:"score", label:"視譜任務", emoji:"📖", color:"#8b6cf6", keywords:["視譜","讀譜","音符","樂譜"]},
  {id:"ensemble", label:"合奏任務", emoji:"🤝", color:"#22a6b3", keywords:["合奏","同步","重奏","分部","團隊"]},
  {id:"none", label:"一般任務", emoji:"✨", color:"#7fc8a9", keywords:[]}
];

function st120AttrById(id){
  return ST120_TASK_ATTRS.find(a=>a.id===id) || ST120_TASK_ATTRS.find(a=>a.id==="none");
}
function st120InferAttr(task){
  const text = `${task?.title || ""}`.toLowerCase();
  for(const attr of ST120_TASK_ATTRS){
    if(attr.id==="none") continue;
    if(attr.keywords.some(k=>text.includes(String(k).toLowerCase()))) return attr.id;
  }
  return "none";
}
function st120NormalizeTaskAttr(task){
  if(!task) return task;
  if(!task.magicAttr) task.magicAttr = st120InferAttr(task);
  return task;
}
function st120Tasks(){
  const tasks = typeof st106Tasks==="function" ? st106Tasks() : [];
  tasks.forEach(st120NormalizeTaskAttr);
  return tasks;
}
function st120SetTaskAttr(idx, attrId){
  const tasks = st120Tasks();
  if(!tasks[idx]) return;
  tasks[idx].magicAttr = attrId;
  try{ saveState?.(); }catch(e){}
  try{ ST108?.replay?.log?.("task", `${tasks[idx].title} 設定為 ${st120AttrById(attrId).emoji} ${st120AttrById(attrId).label}`); }catch(e){}
  try{ renderStartClassMode?.(); }catch(e){}
}
function st120CurrentTaskIndex(){
  const ranges = typeof st106Ranges==="function" ? st106Ranges() : [];
  const now = window.ST1062_TaskEngine?.nowSeconds?.() || 0;
  const active = ranges.find(r=>now>=r.start && now<r.end);
  return active ? active.idx : 0;
}
let st120SelectedTaskIndex = null;
function st120SelectTask(idx){
  st120SelectedTaskIndex = Number(idx);
  try{ renderStartClassMode(); }catch(e){}
}
function st120AttrPickerHtml(){
  const tasks = st120Tasks();
  if(!tasks.length) return "";
  const hasManualPick = Number.isInteger(st120SelectedTaskIndex) && tasks[st120SelectedTaskIndex];
  const idx = Math.min(hasManualPick ? st120SelectedTaskIndex : st120CurrentTaskIndex(), tasks.length-1);
  const task = tasks[idx] || tasks[0];
  const current = st120NormalizeTaskAttr(task).magicAttr || "none";
  return `
    <div class="st120-task-attr-picker" data-st120="picker">
      <div class="st120-task-attr-title">🪄 目前任務屬性：${task ? st106Esc(task.title) : ""}${hasManualPick ? `　<a onclick="st120SelectedTaskIndex=null; try{renderStartClassMode();}catch(e){}" style="cursor:pointer;font-size:12px;font-weight:normal;text-decoration:underline">（跳回現在時段）</a>` : ""}</div>
      <div class="st120-attr-buttons">
        ${ST120_TASK_ATTRS.map(a=>`
          <button class="st120-attr-btn ${current===a.id ? "active" : ""}"
            style="${current===a.id ? `background:${a.color}` : ""}"
            onclick="st120SetTaskAttr(${idx}, '${a.id}')">
            ${a.emoji} ${a.label.replace("任務","")}
          </button>
        `).join("")}
      </div>
    </div>`;
}
function st120TaskAttrBadge(task){
  const attr = st120AttrById(st120NormalizeTaskAttr(task).magicAttr || "none");
  if(attr.id==="none") return "";
  return `<span class="st120-task-attr" style="background:${attr.color}">${attr.emoji} ${attr.label}</span>`;
}
function st120TaskClass(task){
  const id = st120NormalizeTaskAttr(task).magicAttr || "none";
  return id==="none" ? "st120-task" : `st120-task magic-${id}`;
}

/* 只補任務卡，不動 st106Flow */
if(typeof st106TaskCard === "function" && !window.__ST120_SAFE_TASKCARD_INSTALLED__){
  window.__ST120_SAFE_TASKCARD_INSTALLED__ = true;
  const oldSt106TaskCard = st106TaskCard;
  st106TaskCard = function(r,tasks,now,nextIdx,activeOverdueIdx){
    tasks = st120Tasks();
    let html = oldSt106TaskCard(r,tasks,now,nextIdx,activeOverdueIdx);
    const task = tasks[r.idx] || {};
    const badge = st120TaskAttrBadge(task);
    html = html.replace('class="st106-task', `class="st106-task ${st120TaskClass(task)}`);
    if(badge && !html.includes("st120-task-attr")){
      html = html.replace(/(<div class="st106-task-title">[\s\S]*?)(<\/div>)/, `$1${badge}$2`);
    }
    return html;
  };
}

function st120QuestBoxHtml(){
  const tasks = st120Tasks();
  if(!tasks.length) return "";
  const ranges = typeof st106Ranges==="function" ? st106Ranges() : [];
  const now = window.ST1062_TaskEngine?.nowSeconds?.() || 0;
  const active = ranges.find(r=>now>=r.start && now<r.end);
  const activeTask = tasks[active?.idx ?? 0] || tasks[0];
  const attr = activeTask ? st120AttrById(st120NormalizeTaskAttr(activeTask).magicAttr || "none") : st120AttrById("none");
  return `
    <div class="st120-quest-box" data-st120="quest">
      <b>${attr.emoji} ${attr.label}</b>：這堂任務會影響學生的魔法師世界觀判定。未來 Boss 關卡可依任務屬性設定門檻。
    </div>
    ${st120AttrPickerHtml()}
  `;
}


/* flow-only 更新後也補一次 */
const __st120SafeFlowOnly = typeof st116RefreshFlowOnly==="function" ? st116RefreshFlowOnly : null;
if(__st120SafeFlowOnly && !window.__ST120_SAFE_FLOWONLY_INSTALLED__){
  window.__ST120_SAFE_FLOWONLY_INSTALLED__ = true;
  st116RefreshFlowOnly = function(){
    const r = __st120SafeFlowOnly.apply(this, arguments);
    setTimeout(st120InjectQuestBox, 0);
    return r;
  };
}

/* Projector add-on */
if(typeof st107OpenProjector === "function" && !window.__ST120_SAFE_PROJECTOR_INSTALLED__){
  window.__ST120_SAFE_PROJECTOR_INSTALLED__ = true;
  const oldProjector = st107OpenProjector;
  st107OpenProjector = function(){
    oldProjector();
    setTimeout(()=>{
      const modal = document.querySelector("#st107Overlay .st107-modal");
      if(!modal || modal.querySelector(".st120-quest-box")) return;
      const tasks = st120Tasks();
      const task = tasks[st120CurrentTaskIndex()] || tasks[0];
      const attr = task ? st120AttrById(st120NormalizeTaskAttr(task).magicAttr || "none") : st120AttrById("none");
      const box = `<div class="st120-quest-box"><b>${attr.emoji} ${attr.label}進行中</b><br>目前任務：${st106Esc(task?.title || "尚未開始")}</div>`;
      const current = modal.querySelector(".st107-current-task");
      if(current) current.insertAdjacentHTML("afterend", box);
    },80);
  };
}

/* Summary add-on */
if(typeof st1063SummaryText === "function" && !window.__ST120_SAFE_SUMMARY_INSTALLED__){
  window.__ST120_SAFE_SUMMARY_INSTALLED__ = true;
  const oldSummary = st1063SummaryText;
  st1063SummaryText = function(){
    const base = oldSummary();
    const list = st120Tasks().map(t=>{
      const attr = st120AttrById(st120NormalizeTaskAttr(t).magicAttr || "none");
      return `• ${t.title}：${attr.emoji} ${attr.label}`;
    }).join("\n");
    return `${base}\n【魔法任務屬性】\n${list || "無"}\n`;
  };
}

console.info("ST120.1 Magic Task System Safe loaded");


/* =========================================================
   V12.0.2 MAGIC TASK ANTI-JUMP
   Fix:
   - Do not inject quest/picker after flow render during timer tick.
   - Build quest/picker into the HTML before assigning innerHTML.
   ========================================================= */


/* Override flow-only refresh with synchronous decoration */

/* Make post-render injection idempotent and non-jumpy */

/* Replace renderStartClassMode wrapper so first full render also inserts immediately after,
   but timer ticks use the synchronous st116RefreshFlowOnly above. */

/* Restart timer loop with the new flow-only function if needed */
if(window.ST1062_TimerLoop){
  ST1062_TimerLoop.start = function(){
    this.stop();
    if(!document.body.classList.contains("start-class-mode")) return;
    const now = new Date();
    const delay = 1000 - now.getMilliseconds() + 20;
    this.timer = setTimeout(()=>{
      if(document.body.classList.contains("start-class-mode")){
        const ok = st116RefreshFlowOnly();
        if(!ok){
          try{ renderStartClassMode(); }catch(e){ console.warn(e); }
        }
        this.start();
      }
    }, delay);
  };
}

console.info("ST120.2 Magic Task anti-jump loaded");


/* =========================================================
   V12.1 LEFT CLASS FLOW CLEAN CORE
   Scope:
   - Only left class flow.
   - Does not touch student card / XP / gift points / logs.
   - Single clean renderer for:
     time header, progress, copilot, magic task attribute, task list.
   ========================================================= */

const ST121_ClassFlowCore = {
  version:"12.1",

  tasks(){
    const tasks = typeof st120Tasks === "function"
      ? st120Tasks()
      : (typeof st106Tasks === "function" ? st106Tasks() : []);
    return tasks || [];
  },

  ranges(){
    return typeof st106Ranges === "function" ? st106Ranges() : [];
  },

  now(){
    return window.ST1062_TaskEngine?.nowSeconds?.() || 0;
  },

  context(){
    const tasks = this.tasks();
    const ranges = this.ranges();
    const now = this.now();
    const nextIdx = ranges.findIndex(r=>now<r.start);
    const activeOverdueIdx = window.ST1062_TaskEngine?.firstOverdueIndex?.(ranges,tasks,now) ?? -1;
    const total = ranges.reduce((s,r)=>s+(Number(r.minutes)||0),0);
    const summary = window.ST1062_TaskEngine?.summary?.(tasks) || {total:0,done:0,carry:0,rate:0};
    const activeRange = ranges.find(r=>now>=r.start && now<r.end);
    const activeTask = tasks[activeRange?.idx ?? 0] || tasks[0];
    const progress = window.ST1062_TaskEngine?.progress?.(ranges,now) || 0;
    const activeName = window.ST1062_TaskEngine?.activeName?.(ranges,now) || "尚未開始";
    return {tasks,ranges,now,nextIdx,activeOverdueIdx,total,summary,activeRange,activeTask,progress,activeName};
  },

  renderTimeHeader(ctx){
    return `
      <h3>本堂流程</h3>
      <div class="st106-time-row">
        <div class="st106-field">
          <label>上課開始時間</label>
          <input type="time" value="${st106Esc(typeof st106StartTime==="function" ? st106StartTime() : "")}" onchange="st106SetStartTime(this.value)">
        </div>
        <div class="st106-field">
          <label>總分鐘</label>
          <input value="${ctx.total}" readonly>
        </div>
      </div>
      <div class="st106-hint">時間軸提醒進度；○ 未完成、✓ 完成、↷ 保留至下次。</div>
      <div class="st106-help">綠色是現在、灰色是下一個、黃色是超時、紅色是嚴重超時、紫色是保留。</div>
      <div class="st106-progress-head">
        <span>現在：${st106Esc(ctx.activeName)}</span>
        <span>${ctx.progress}%</span>
      </div>
      <div class="st106-progress">
        <div class="st106-progress-fill" style="width:${ctx.progress}%"></div>
      </div>
    `;
  },

  renderCopilot(){
    if(typeof st107EnhancedCopilotHtml === "function") return st107EnhancedCopilotHtml();
    if(typeof st1064CopilotHtml === "function") return st1064CopilotHtml();
    return "";
  },

  renderMagicQuest(ctx){
    if(typeof st120QuestBoxHtml === "function") return st120QuestBoxHtml();
    return "";
  },

  renderTaskList(ctx){
    return `
      <div class="st106-flow">
        ${ctx.ranges.map(r=>{
          if(typeof st106TaskCard === "function"){
            return st106TaskCard(r,ctx.tasks,ctx.now,ctx.nextIdx,ctx.activeOverdueIdx);
          }
          return "";
        }).join("")}
      </div>
      <div class="st106-completion">
        本堂完成率：${ctx.summary.done}/${ctx.summary.total}（${ctx.summary.rate}%）｜沒做完、下次接著做：${ctx.summary.carry} 項
      </div>
    `;
  },

  render(){
    const ctx = this.context();
    return `
      <h2>📅 今日課堂</h2>
      ${typeof st107ToolbarHtml==="function" ? st107ToolbarHtml() : ""}
      ${typeof st106CarryPanel==="function" ? st106CarryPanel() : ""}
      ${this.renderTimeHeader(ctx)}
      ${this.renderCopilot()}
      ${this.renderMagicQuest(ctx)}
      ${this.renderTaskList(ctx)}
    `;
  },

  findContainer(){
    const candidates = Array.from(document.querySelectorAll(".st106-start-left,.st106-left,.start-left,.st106-panel,section,div"));
    return candidates.find(el=>{
      const txt = (el.textContent || "").slice(0,500);
      return txt.includes("今日課堂") && txt.includes("本堂流程") && !txt.includes("學生名單");
    }) || null;
  },

  refreshOnly(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    const box = this.findContainer();
    if(!box) return false;
    const oldScroll = box.scrollTop;
    try{
      box.innerHTML = this.render();
      box.scrollTop = oldScroll;
      return true;
    }catch(e){
      console.warn("ST121 flow refresh failed", e);
      return false;
    }
  }
};

/* Backward-compatible entry point: left flow now comes from clean core. */

/* Anti-jump flow-only refresh now uses the clean core directly. */

/* Timer loop: flow only, no right student-card redraw. */
if(window.ST1062_TimerLoop){
  ST1062_TimerLoop.start = function(){
    this.stop();
    if(!document.body.classList.contains("start-class-mode")) return;
    const now = new Date();
    const delay = 1000 - now.getMilliseconds() + 20;
    this.timer = setTimeout(()=>{
      if(document.body.classList.contains("start-class-mode")){
        const ok = ST121_ClassFlowCore.refreshOnly();
        if(!ok){
          try{ renderStartClassMode?.(); }catch(e){ console.warn(e); }
        }
        this.start();
      }
    }, delay);
  };
}

/* Full render guard: after first full render, left flow is already clean-core;
   no post-injection needed, so prevent old st120 inject loop from adding duplicates. */

console.info("ST121 Left Class Flow Clean Core loaded");


/* =========================================================
   V12.4 STABLE LEFT FLOW CORE
   Clean approach:
   - No recursive st106Flow wrapping.
   - ST124_LeftFlow.render() builds left flow.
   - Timer: if typing, live-update only; if not, refresh left flow.
   - Keeps right student cards stable.
   ========================================================= */

const ST124_LeftFlow = {
  tasks(){
    const tasks = typeof st120Tasks === "function"
      ? st120Tasks()
      : (typeof st106Tasks === "function" ? st106Tasks() : []);
    return tasks || [];
  },
  startTime(){
    return typeof st106StartTime === "function" ? st106StartTime() : "10:30";
  },
  now(){
    return window.ST1062_TaskEngine?.nowSeconds?.() || (()=>{const d=new Date();return d.getHours()*3600+d.getMinutes()*60+d.getSeconds();})();
  },
  ranges(){
    const tasks = this.tasks();
    if(window.ST1062_TaskEngine?.ranges){
      return ST1062_TaskEngine.ranges(tasks,this.startTime());
    }
    if(typeof st106Ranges === "function") return st106Ranges();
    return [];
  },
  status(task){
    return window.ST1062_TaskEngine?.status?.(task) || task?.status || (task?.done ? "done" : "pending");
  },
  progress(ranges,now){
    if(window.ST1062_TaskEngine?.progress) return ST1062_TaskEngine.progress(ranges,now);
    if(!ranges.length) return 0;
    const start = ranges[0].start;
    const end = ranges[ranges.length-1].end;
    if(now<=start) return 0;
    if(now>=end) return 100;
    return Math.round((now-start)/(end-start)*100);
  },
  activeName(ranges,now){
    if(window.ST1062_TaskEngine?.activeName) return ST1062_TaskEngine.activeName(ranges,now);
    const active = ranges.find(r=>now>=r.start && now<r.end);
    if(active) return active.title;
    if(ranges.length && now>=ranges[ranges.length-1].end) return "本堂課已完成";
    return "尚未開始";
  },
  summary(tasks){
    if(window.ST1062_TaskEngine?.summary) return ST1062_TaskEngine.summary(tasks);
    const total = tasks.length;
    const done = tasks.filter(t=>this.status(t)==="done").length;
    const carry = tasks.filter(t=>this.status(t)==="carry").length;
    return {total,done,carry,rate:total?Math.round(done/total*100):0};
  },
  fill(range,now){
    if(window.ST1062_TaskEngine?.fillPercent) return ST1062_TaskEngine.fillPercent(range,now);
    const total = Math.max(1,range.end-range.start);
    return Math.max(0,Math.min(100,Math.round((now-range.start)/total*100)));
  },
  overdueSec(range,task,now){
    if(window.ST1062_TaskEngine?.overdueSeconds) return ST1062_TaskEngine.overdueSeconds(range,task,now);
    if(this.status(task)!=="pending") return 0;
    return Math.max(0,now-range.end);
  },
  overdueLevel(range,task,now){
    if(window.ST1062_TaskEngine?.overdueLevel) return ST1062_TaskEngine.overdueLevel(range,task,now);
    const sec = this.overdueSec(range,task,now);
    if(sec >= 180) return "hard";
    if(sec > 0) return "soft";
    return "none";
  },
  timeRange(range){
    if(window.ST1062_TaskEngine?.secondsToTime){
      return `${ST1062_TaskEngine.secondsToTime(range.start)} - ${ST1062_TaskEngine.secondsToTime(range.end)}`;
    }
    if(typeof st106SecondsToTime==="function"){
      return `${st106SecondsToTime(range.start)} - ${st106SecondsToTime(range.end)}`;
    }
    return "";
  },
  attr(task){
    if(typeof st120AttrById==="function"){
      const id = task?.magicAttr || (typeof st120InferAttr==="function" ? st120InferAttr(task) : "none");
      return st120AttrById(id);
    }
    return {id:"none",label:"一般任務",emoji:"✨",color:"#7fc8a9"};
  },
  context(){
    const tasks = this.tasks();
    const ranges = this.ranges();
    const now = this.now();
    const nextIdx = ranges.findIndex(r=>now<r.start);
    const activeOverdueIdx = window.ST1062_TaskEngine?.firstOverdueIndex?.(ranges,tasks,now) ?? -1;
    const total = ranges.reduce((s,r)=>s+(Number(r.minutes)||0),0);
    const progress = this.progress(ranges,now);
    const activeName = this.activeName(ranges,now);
    const summary = this.summary(tasks);
    return {tasks,ranges,now,nextIdx,activeOverdueIdx,total,progress,activeName,summary};
  },
  renderTimeHeader(ctx){
    return `
      <h3>本堂流程</h3>
      <div class="st106-time-row">
        <div class="st106-field">
          <label>上課開始時間</label>
          <input type="time" value="${st106Esc(this.startTime())}" onchange="st106SetStartTime(this.value)">
        </div>
        <div class="st106-field">
          <label>總分鐘</label>
          <input value="${ctx.total}" readonly>
        </div>
      </div>
      <div class="st106-hint">時間軸提醒進度；○ 未完成、✓ 完成、↷ 保留至下次。</div>
      <div class="st106-help">綠色是現在、灰色是下一個、黃色是超時、紅色是嚴重超時、紫色是保留。</div>
      <div class="st106-progress-head"><span>現在：${st106Esc(ctx.activeName)}</span><span>${ctx.progress}%</span></div>
      <div class="st106-progress"><div class="st106-progress-fill" style="width:${ctx.progress}%"></div></div>
    `;
  },
  renderMagicQuest(ctx){
    if(typeof st120QuestBoxHtml === "function") return st120QuestBoxHtml();
    return "";
  },
  taskState(range,ctx){
    const task = ctx.tasks[range.idx] || {};
    const status = this.status(task);
    const isCurrent = ctx.now>=range.start && ctx.now<range.end;
    const isPast = ctx.now>=range.end;
    const isNext = !isCurrent && !isPast && range.idx===ctx.nextIdx;
    const overdueSec = this.overdueSec(range,task,ctx.now);
    const overdueLevel = this.overdueLevel(range,task,ctx.now);
    const fill = isCurrent ? this.fill(range,ctx.now) : 0;
    return {task,status,isCurrent,isPast,isNext,overdueSec,overdueLevel,fill};
  },
  renderTaskCard(range,ctx){
    const s = this.taskState(range,ctx);
    const attr = this.attr(s.task);
    const cls = [
      "st106-task",
      s.isCurrent ? "current" : "",
      s.isNext ? "next" : "",
      s.isPast && s.status==="pending" && s.overdueLevel==="none" ? "past" : "",
      s.status==="done" ? "done" : "",
      s.status==="carry" ? "carry" : "",
      s.overdueLevel==="soft" ? "overdue-soft" : "",
      s.overdueLevel==="hard" ? "overdue-hard" : "",
      range.idx===ctx.activeOverdueIdx ? "active-overdue" : ""
    ].filter(Boolean).join(" ");

    const badges = [
      `<span class="st106-badge">${Number(s.task.minutes || range.minutes || 0)} 分鐘</span>`,
      s.isCurrent ? `<span class="st106-badge now">現在</span>` : "",
      s.isNext ? `<span class="st106-badge next">下一個</span>` : "",
      s.status==="carry" ? `<span class="st106-badge carry">保留</span>` : "",
      attr.id && attr.id!=="none" ? `<span class="st120-task-attr" style="background:${attr.color}">${attr.emoji} ${attr.label}</span>` : "",
      s.overdueLevel!=="none" ? `<span class="st106-badge overdue-${s.overdueLevel}">${Math.floor(s.overdueSec/60)>0 ? `超時 ${Math.floor(s.overdueSec/60)} 分` : "超時中"}</span>` : ""
    ].join("");

    const suggestion = s.overdueLevel==="soft"
      ? `<div class="st106-suggestion">已超時，可完成、保留至下次或繼續觀察。</div>`
      : (s.overdueLevel==="hard"
        ? `<div class="st106-suggestion hard">已落後 ${Math.floor(s.overdueSec/60)} 分鐘，建議保留部分任務或縮短後面流程。</div>`
        : "");

    return `
      <div class="${cls}" data-st124-task="${range.idx}" style="--st106-task-fill:${s.fill}%">
        <button class="st106-status-btn ${s.status}" onclick="ST1062_TaskActions.cycle(${range.idx})" title="${st106Esc(window.ST1062_TaskEngine?.statusLabel?.(s.status) || s.status)}">
          ${window.ST1062_TaskEngine?.statusIcon?.(s.status) || (s.status==="done"?"✓":s.status==="carry"?"↷":"○")}
        </button>
        <div>
          <div class="st106-task-title" style="cursor:pointer${typeof st120SelectedTaskIndex!=="undefined" && st120SelectedTaskIndex===range.idx ? ";text-decoration:underline" : ""}" onclick="if(typeof st120SelectTask==='function') st120SelectTask(${range.idx})" title="點一下：選這個任務來設定魔法屬性">${st106Esc(s.task.title || range.title || "未命名任務")} ${badges}</div>
          <div class="st106-task-meta">${this.timeRange(range)}｜${window.ST1062_TaskEngine?.statusLabel?.(s.status) || (s.status==="done"?"已完成":s.status==="carry"?"保留至下次":"未完成")}</div>
          ${suggestion}
        </div>
      </div>
    `;
  },
  renderTaskList(ctx){
    return `
      <div class="st106-flow">
        ${ctx.ranges.map(r=>this.renderTaskCard(r,ctx)).join("")}
      </div>
      <div class="st106-completion">本堂完成率：${ctx.summary.done}/${ctx.summary.total}（${ctx.summary.rate}%）｜沒做完、下次接著做：${ctx.summary.carry} 項</div>
    `;
  },
  render(){
    const ctx = this.context();
    return `
      <h2>📅 今日課堂</h2>
      ${typeof st107ToolbarHtml==="function" ? st107ToolbarHtml() : ""}
      ${typeof st106CarryPanel==="function" ? st106CarryPanel() : ""}
      ${this.renderTimeHeader(ctx)}
      ${typeof st107EnhancedCopilotHtml==="function" ? st107EnhancedCopilotHtml() : (typeof st1064CopilotHtml==="function" ? st1064CopilotHtml() : "")}
      ${this.renderMagicQuest(ctx)}
      ${this.renderTaskList(ctx)}
    `;
  },
  findContainer(){
    const candidates = Array.from(document.querySelectorAll(".st106-start-left,.st106-left,.start-left,.st106-panel,section,div"));
    return candidates.find(el=>{
      const txt = (el.textContent || "").slice(0,500);
      return txt.includes("今日課堂") && txt.includes("本堂流程") && !txt.includes("學生名單");
    }) || null;
  },
  isTyping(){
    const el = document.activeElement;
    if(!el) return false;
    const tag = (el.tagName || "").toLowerCase();
    return document.body.classList.contains("start-class-mode") && (tag==="textarea" || tag==="input" || tag==="select" || el.isContentEditable);
  },
  liveUpdate(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    const ctx = this.context();

    const head = document.querySelector(".st106-progress-head");
    if(head){
      const spans = head.querySelectorAll("span");
      if(spans[0]) spans[0].textContent = `現在：${ctx.activeName}`;
      if(spans[1]) spans[1].textContent = `${ctx.progress}%`;
    }
    const fill = document.querySelector(".st106-progress-fill");
    if(fill) fill.style.width = `${ctx.progress}%`;

    const completion = document.querySelector(".st106-completion");
    if(completion){
      completion.textContent = `本堂完成率：${ctx.summary.done}/${ctx.summary.total}（${ctx.summary.rate}%）｜沒做完、下次接著做：${ctx.summary.carry} 項`;
    }

    ctx.ranges.forEach(r=>{
      const card = document.querySelector(`[data-st124-task="${r.idx}"]`);
      if(!card) return;
      const s = this.taskState(r,ctx);
      card.classList.toggle("current",s.isCurrent);
      card.classList.toggle("next",s.isNext);
      card.classList.toggle("past",s.isPast && s.status==="pending" && s.overdueLevel==="none");
      card.classList.toggle("done",s.status==="done");
      card.classList.toggle("carry",s.status==="carry");
      card.classList.toggle("overdue-soft",s.overdueLevel==="soft");
      card.classList.toggle("overdue-hard",s.overdueLevel==="hard");
      card.classList.toggle("active-overdue",r.idx===ctx.activeOverdueIdx);
      card.style.setProperty("--st106-task-fill",`${s.fill}%`);
      const meta = card.querySelector(".st106-task-meta");
      if(meta) meta.textContent = `${this.timeRange(r)}｜${window.ST1062_TaskEngine?.statusLabel?.(s.status) || s.status}`;
    });
    return true;
  },
  refreshOnly(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    if(this.isTyping()) return this.liveUpdate();
    const box = this.findContainer();
    if(!box) return false;
    const oldScroll = box.scrollTop;
    box.innerHTML = this.render();
    box.scrollTop = oldScroll;
    return true;
  }
};

/* Stable entry points */


if(window.ST121_ClassFlowCore){
  ST121_ClassFlowCore.render = function(){ return ST124_LeftFlow.render(); };
  ST121_ClassFlowCore.refreshOnly = function(){ return ST124_LeftFlow.refreshOnly(); };
}

/* Timer: refresh left flow only; never redraw right student cards. */
if(window.ST1062_TimerLoop){
  ST1062_TimerLoop.start = function(){
    this.stop();
    if(!document.body.classList.contains("start-class-mode")) return;
    const now = new Date();
    const delay = 1000 - now.getMilliseconds() + 20;
    this.timer = setTimeout(()=>{
      if(document.body.classList.contains("start-class-mode")){
        const ok = ST124_LeftFlow.refreshOnly();
        if(!ok){
          try{ renderStartClassMode?.(); }catch(e){ console.warn(e); }
        }
        this.start();
      }
    },delay);
  };
}

/* Done => jump to next pending task */
function st124SecondsToHHMM(totalSeconds){
  totalSeconds = ((Math.floor(totalSeconds)%86400)+86400)%86400;
  const h = Math.floor(totalSeconds/3600);
  const m = Math.floor((totalSeconds%3600)/60);
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}

function st124JumpToNextPending(doneIdx){
  try{
    const tasks = ST124_LeftFlow.tasks();
    const nextIdx = tasks.findIndex((t,i)=>i>doneIdx && ST124_LeftFlow.status(t)==="pending");
    if(nextIdx<0) return;
    const minutesBefore = tasks.slice(0,nextIdx).reduce((s,t)=>s+(Number(t.minutes)||0),0);
    const newStart = st124SecondsToHHMM(ST124_LeftFlow.now() - minutesBefore*60);
    if(typeof st106SetStartTime==="function") st106SetStartTime(newStart);
  }catch(e){ console.warn("st124JumpToNextPending failed",e); }
}

/* Tempo analysis */
function st124EnsureTempoStore(){
  if(!Array.isArray(state.classTempoNotes)) state.classTempoNotes = [];
}
function st124SessionKey(){
  try{ return `${st106CourseKey()}__${classContext?.date || new Date().toISOString().slice(0,10)}`; }
  catch(e){ return `session__${new Date().toISOString().slice(0,10)}`; }
}
function st124RecordTempo(idx){
  try{
    st124EnsureTempoStore();
    const tasks = ST124_LeftFlow.tasks();
    const ranges = ST124_LeftFlow.ranges();
    const now = ST124_LeftFlow.now();
    const r = ranges.find(x=>x.idx===idx);
    const t = tasks[idx];
    if(!r || !t) return;
    const lateSec = Math.max(0,now-r.end);
    if(lateSec>=60){
      state.classTempoNotes.push({
        id: typeof st106Id==="function" ? st106Id() : String(Date.now()),
        sessionKey: st124SessionKey(),
        date: classContext?.date || new Date().toISOString().slice(0,10),
        taskTitle: t.title || "未命名任務",
        plannedMin: Number(t.minutes || r.minutes || 0)||0,
        lateMin: Math.ceil(lateSec/60),
        createdAt: new Date().toISOString()
      });
      state.classTempoNotes = state.classTempoNotes.slice(-300);
    }
  }catch(e){ console.warn("st124RecordTempo failed",e); }
}

if(window.ST1062_TaskActions && !window.__ST124_ACTIONS_INSTALLED__){
  window.__ST124_ACTIONS_INSTALLED__ = true;
  const oldSetStatus = ST1062_TaskActions.setStatus.bind(ST1062_TaskActions);
  ST1062_TaskActions.setStatus = function(idx,status){
    if(status==="done") st124RecordTempo(idx);
    const r = oldSetStatus(idx,status);
    if(status==="done"){
      st124JumpToNextPending(idx);
      try{ saveState?.(); }catch(e){}
      setTimeout(()=>ST124_LeftFlow.refreshOnly(),0);
    }
    return r;
  };
}

function st124TempoSuggestions(){
  st124EnsureTempoStore();
  const key = st124SessionKey();
  const notes = state.classTempoNotes.filter(n=>n.sessionKey===key);
  const by = {};
  notes.forEach(n=>{
    const k = n.taskTitle || "未命名任務";
    if(!by[k]) by[k] = {taskTitle:k,plannedMin:n.plannedMin||0,maxLate:0};
    by[k].plannedMin = Math.max(by[k].plannedMin,Number(n.plannedMin||0));
    by[k].maxLate = Math.max(by[k].maxLate,Number(n.lateMin||0));
  });
  return Object.values(by).filter(x=>x.maxLate>0).sort((a,b)=>b.maxLate-a.maxLate).map(x=>{
    const add = Math.max(2,Math.ceil(x.maxLate/2)*2);
    const newMin = x.plannedMin + add;
    if(x.maxLate>=6) return `「${x.taskTitle}」嚴重超時約 ${x.maxLate} 分鐘，建議下次延長到 ${newMin} 分鐘，或拆成兩個小任務。`;
    return `「${x.taskTitle}」超時約 ${x.maxLate} 分鐘，建議下次增加 ${add} 分鐘。`;
  });
}
function st124TempoBoxHtml(){
  const list = st124TempoSuggestions();
  if(!list.length) return "";
  return `<div class="st124-tempo-box"><b>⏱️ 教學節奏建議</b><br>${list.map(s=>`• ${st106Esc(s)}`).join("<br>")}</div>`;
}
if(typeof st1063SummaryText==="function" && !window.__ST124_SUMMARY_INSTALLED__){
  window.__ST124_SUMMARY_INSTALLED__ = true;
  const oldSummary = st1063SummaryText;
  st1063SummaryText = function(){
    const base = oldSummary();
    const list = st124TempoSuggestions();
    return `${base}\n【教學節奏建議】\n${list.length ? list.map(s=>"• "+s).join("\n") : "• 本堂未偵測到明顯超時。"}\n`;
  };
}
if(typeof st1063ShowSummary==="function" && !window.__ST124_SUMMARY_MODAL_INSTALLED__){
  window.__ST124_SUMMARY_MODAL_INSTALLED__ = true;
  const oldShow = st1063ShowSummary;
  st1063ShowSummary = function(){
    const r = oldShow.apply(this,arguments);
    setTimeout(()=>{
      const modal = document.querySelector(".st1063-modal");
      if(!modal || modal.querySelector(".st124-tempo-box")) return;
      const target = modal.querySelector(".st1063-summary") || modal;
      target.insertAdjacentHTML("beforebegin",st124TempoBoxHtml());
    },50);
    return r;
  };
}

/* Prevent old post-injection loops from duplicating magic task area */

console.info("ST124 Stable Left Flow Core loaded");


/* =========================================================
   V12.5.1 SAFE LEFT FLOW ANIMATION CORE
   安全策略：
   - 不移除舊模組
   - 不包回 st106Flow 避免遞迴
   - 只覆寫 ST124_LeftFlow 的 renderTaskCard / liveUpdate / refreshOnly
   - 保留 v15.0 Clean Core Runtime 整理版
   ========================================================= */

if(window.ST124_LeftFlow && !window.__ST1251_INSTALLED__){
  window.__ST1251_INSTALLED__ = true;

  ST124_LeftFlow.renderTaskCard = function(range,ctx){
    const s = this.taskState(range,ctx);
    const attr = this.attr(s.task);
    const cls = [
      "st106-task",
      "st1251-task",
      s.isCurrent ? "current" : "",
      s.isNext ? "next" : "",
      s.isPast && s.status==="pending" && s.overdueLevel==="none" ? "past" : "",
      s.status==="done" ? "done" : "",
      s.status==="carry" ? "carry" : "",
      s.overdueLevel==="soft" ? "overdue-soft" : "",
      s.overdueLevel==="hard" ? "overdue-hard" : "",
      range.idx===ctx.activeOverdueIdx ? "active-overdue" : ""
    ].filter(Boolean).join(" ");

    const badges = [
      `<span class="st106-badge">${Number(s.task.minutes || range.minutes || 0)} 分鐘</span>`,
      s.isCurrent ? `<span class="st106-badge now">現在</span>` : "",
      s.isNext ? `<span class="st106-badge next">下一個</span>` : "",
      s.status==="carry" ? `<span class="st106-badge carry">保留</span>` : "",
      attr.id && attr.id!=="none" ? `<span class="st120-task-attr" style="background:${attr.color}">${attr.emoji} ${attr.label}</span>` : "",
      s.overdueLevel!=="none" ? `<span class="st106-badge overdue-${s.overdueLevel}">${Math.floor(s.overdueSec/60)>0 ? `超時 ${Math.floor(s.overdueSec/60)} 分` : "超時中"}</span>` : ""
    ].join("");

    const suggestion = s.overdueLevel==="soft"
      ? `<div class="st106-suggestion">已超時，可完成、保留至下次或繼續觀察。</div>`
      : (s.overdueLevel==="hard"
        ? `<div class="st106-suggestion hard">已落後 ${Math.floor(s.overdueSec/60)} 分鐘，建議保留部分任務或縮短後面流程。</div>`
        : "");

    return `
      <div class="${cls}" data-st1251-task="${range.idx}" style="--st106-task-fill:${s.fill}%;--st1251-fill:${s.fill}%">
        <button class="st106-status-btn ${s.status}" onclick="ST1062_TaskActions.cycle(${range.idx})" title="${st106Esc(window.ST1062_TaskEngine?.statusLabel?.(s.status) || s.status)}">
          ${window.ST1062_TaskEngine?.statusIcon?.(s.status) || (s.status==="done"?"✓":s.status==="carry"?"↷":"○")}
        </button>
        <div>
          <div class="st106-task-title" style="cursor:pointer${typeof st120SelectedTaskIndex!=="undefined" && st120SelectedTaskIndex===range.idx ? ";text-decoration:underline" : ""}" onclick="if(typeof st120SelectTask==='function') st120SelectTask(${range.idx})" title="點一下：選這個任務來設定魔法屬性">${st106Esc(s.task.title || range.title || "未命名任務")} ${badges}</div>
          <div class="st106-task-meta">${this.timeRange(range)}｜${window.ST1062_TaskEngine?.statusLabel?.(s.status) || (s.status==="done"?"已完成":s.status==="carry"?"保留至下次":"未完成")}</div>
          ${suggestion}
        </div>
      </div>
    `;
  };

  ST124_LeftFlow.liveUpdate = function(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    const ctx = this.context();

    const head = document.querySelector(".st106-progress-head");
    if(head){
      const spans = head.querySelectorAll("span");
      if(spans[0]) spans[0].textContent = `現在：${ctx.activeName}`;
      if(spans[1]) spans[1].textContent = `${ctx.progress}%`;
    }

    const fill = document.querySelector(".st106-progress-fill");
    if(fill) fill.style.width = `${ctx.progress}%`;

    const completion = document.querySelector(".st106-completion");
    if(completion){
      completion.textContent = `本堂完成率：${ctx.summary.done}/${ctx.summary.total}（${ctx.summary.rate}%）｜沒做完、下次接著做：${ctx.summary.carry} 項`;
    }

    ctx.ranges.forEach(r=>{
      const card = document.querySelector(`[data-st1251-task="${r.idx}"]`);
      if(!card) return;

      const s = this.taskState(r,ctx);
      card.classList.toggle("current",s.isCurrent);
      card.classList.toggle("next",s.isNext);
      card.classList.toggle("past",s.isPast && s.status==="pending" && s.overdueLevel==="none");
      card.classList.toggle("done",s.status==="done");
      card.classList.toggle("carry",s.status==="carry");
      card.classList.toggle("overdue-soft",s.overdueLevel==="soft");
      card.classList.toggle("overdue-hard",s.overdueLevel==="hard");
      card.classList.toggle("active-overdue",r.idx===ctx.activeOverdueIdx);
      card.style.setProperty("--st106-task-fill",`${s.fill}%`);
      card.style.setProperty("--st1251-fill",`${s.fill}%`);

      const meta = card.querySelector(".st106-task-meta");
      if(meta){
        meta.textContent = `${this.timeRange(r)}｜${window.ST1062_TaskEngine?.statusLabel?.(s.status) || s.status}`;
      }
    });

    return true;
  };

  const oldRefreshOnly = ST124_LeftFlow.refreshOnly.bind(ST124_LeftFlow);
  ST124_LeftFlow.refreshOnly = function(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    if(this.isTyping && this.isTyping()) return this.liveUpdate();
    return oldRefreshOnly();
  };

  function st116RefreshFlowOnly(){
    return ST124_LeftFlow.refreshOnly();
  }

  if(window.ST1062_TimerLoop){
    ST1062_TimerLoop.start = function(){
      this.stop();
      if(!document.body.classList.contains("start-class-mode")) return;
      const now = new Date();
      const delay = 1000 - now.getMilliseconds() + 20;
      this.timer = setTimeout(()=>{
        if(document.body.classList.contains("start-class-mode")){
          const ok = ST124_LeftFlow.refreshOnly();
          if(!ok){
            try{ renderStartClassMode?.(); }catch(e){ console.warn(e); }
          }
          this.start();
        }
      }, delay);
    };
  }

  console.info("ST125.1 Safe Left Flow Animation Core loaded");
}


/* =========================================================
   V12.5.2 INDEPENDENT BREATH LIGHT LAYER
   核心：呼吸燈改成任務卡內的獨立 div 圖層。
   不依賴 .current 的 box-shadow / animation 權重。
   ========================================================= */

if(window.ST124_LeftFlow && !window.__ST1252_INSTALLED__){
  window.__ST1252_INSTALLED__ = true;

  ST124_LeftFlow.renderTaskCard = function(range,ctx){
    const s = this.taskState(range,ctx);
    const attr = this.attr(s.task);
    const cls = [
      "st106-task",
      "st1252-task",
      s.isCurrent ? "current" : "",
      s.isNext ? "next" : "",
      s.isPast && s.status==="pending" && s.overdueLevel==="none" ? "past" : "",
      s.status==="done" ? "done" : "",
      s.status==="carry" ? "carry" : "",
      s.overdueLevel==="soft" ? "overdue-soft" : "",
      s.overdueLevel==="hard" ? "overdue-hard" : "",
      range.idx===ctx.activeOverdueIdx ? "active-overdue" : ""
    ].filter(Boolean).join(" ");

    const badges = [
      `<span class="st106-badge">${Number(s.task.minutes || range.minutes || 0)} 分鐘</span>`,
      s.isCurrent ? `<span class="st106-badge now">現在</span>` : "",
      s.isNext ? `<span class="st106-badge next">下一個</span>` : "",
      s.status==="carry" ? `<span class="st106-badge carry">保留</span>` : "",
      attr.id && attr.id!=="none" ? `<span class="st120-task-attr" style="background:${attr.color}">${attr.emoji} ${attr.label}</span>` : "",
      s.overdueLevel!=="none" ? `<span class="st106-badge overdue-${s.overdueLevel}">${Math.floor(s.overdueSec/60)>0 ? `超時 ${Math.floor(s.overdueSec/60)} 分` : "超時中"}</span>` : ""
    ].join("");

    const suggestion = s.overdueLevel==="soft"
      ? `<div class="st106-suggestion">已超時，可完成、保留至下次或繼續觀察。</div>`
      : (s.overdueLevel==="hard"
        ? `<div class="st106-suggestion hard">已落後 ${Math.floor(s.overdueSec/60)} 分鐘，建議保留部分任務或縮短後面流程。</div>`
        : "");

    return `
      <div class="${cls}" data-st1252-task="${range.idx}" style="--st106-task-fill:${s.fill}%;--st1252-fill:${s.fill}%">
        <div class="st1252-fill-layer"></div>
        <div class="st1252-breath-layer"></div>
        <button class="st106-status-btn ${s.status}" onclick="ST1062_TaskActions.cycle(${range.idx})" title="${st106Esc(window.ST1062_TaskEngine?.statusLabel?.(s.status) || s.status)}">
          ${window.ST1062_TaskEngine?.statusIcon?.(s.status) || (s.status==="done"?"✓":s.status==="carry"?"↷":"○")}
        </button>
        <div>
          <div class="st106-task-title" style="cursor:pointer${typeof st120SelectedTaskIndex!=="undefined" && st120SelectedTaskIndex===range.idx ? ";text-decoration:underline" : ""}" onclick="if(typeof st120SelectTask==='function') st120SelectTask(${range.idx})" title="點一下：選這個任務來設定魔法屬性">${st106Esc(s.task.title || range.title || "未命名任務")} ${badges}</div>
          <div class="st106-task-meta">${this.timeRange(range)}｜${window.ST1062_TaskEngine?.statusLabel?.(s.status) || (s.status==="done"?"已完成":s.status==="carry"?"保留至下次":"未完成")}</div>
          ${suggestion}
        </div>
      </div>
    `;
  };

  ST124_LeftFlow.liveUpdate = function(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    const ctx = this.context();

    const head = document.querySelector(".st106-progress-head");
    if(head){
      const spans = head.querySelectorAll("span");
      if(spans[0]) spans[0].textContent = `現在：${ctx.activeName}`;
      if(spans[1]) spans[1].textContent = `${ctx.progress}%`;
    }

    const fill = document.querySelector(".st106-progress-fill");
    if(fill) fill.style.width = `${ctx.progress}%`;

    const completion = document.querySelector(".st106-completion");
    if(completion){
      completion.textContent = `本堂完成率：${ctx.summary.done}/${ctx.summary.total}（${ctx.summary.rate}%）｜沒做完、下次接著做：${ctx.summary.carry} 項`;
    }

    ctx.ranges.forEach(r=>{
      const card = document.querySelector(`[data-st1252-task="${r.idx}"]`);
      if(!card) return;

      const s = this.taskState(r,ctx);
      card.classList.toggle("current",s.isCurrent);
      card.classList.toggle("next",s.isNext);
      card.classList.toggle("past",s.isPast && s.status==="pending" && s.overdueLevel==="none");
      card.classList.toggle("done",s.status==="done");
      card.classList.toggle("carry",s.status==="carry");
      card.classList.toggle("overdue-soft",s.overdueLevel==="soft");
      card.classList.toggle("overdue-hard",s.overdueLevel==="hard");
      card.classList.toggle("active-overdue",r.idx===ctx.activeOverdueIdx);
      card.style.setProperty("--st106-task-fill",`${s.fill}%`);
      card.style.setProperty("--st1252-fill",`${s.fill}%`);

      const meta = card.querySelector(".st106-task-meta");
      if(meta){
        meta.textContent = `${this.timeRange(r)}｜${window.ST1062_TaskEngine?.statusLabel?.(s.status) || s.status}`;
      }
    });

    return true;
  };

  ST124_LeftFlow.refreshOnly = function(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    if(this.isTyping && this.isTyping()) return this.liveUpdate();

    const box = this.findContainer();
    if(!box) return false;
    const oldScroll = box.scrollTop;
    box.innerHTML = this.render();
    box.scrollTop = oldScroll;
    return true;
  };

  function st116RefreshFlowOnly(){
    return ST124_LeftFlow.refreshOnly();
  }

  if(window.ST1062_TimerLoop){
    ST1062_TimerLoop.start = function(){
      this.stop();
      if(!document.body.classList.contains("start-class-mode")) return;
      const now = new Date();
      const delay = 1000 - now.getMilliseconds() + 20;
      this.timer = setTimeout(()=>{
        if(document.body.classList.contains("start-class-mode")){
          const ok = ST124_LeftFlow.refreshOnly();
          if(!ok){
            try{ renderStartClassMode?.(); }catch(e){ console.warn(e); }
          }
          this.start();
        }
      }, delay);
    };
  }

  console.info("ST125.2 Independent Breath Layer loaded");
}


/* =========================================================
   V12.5.3 STRONG BREATH LIGHT
   確保 current 任務一定補上呼吸圖層與動畫 class
   ========================================================= */

function st1253EnsureBreathLayers(){
  document.querySelectorAll(".st106-task.current").forEach(card=>{
    card.classList.add("st1252-task");
    if(!card.querySelector(".st1252-fill-layer")){
      const fill = document.createElement("div");
      fill.className = "st1252-fill-layer";
      card.insertBefore(fill, card.firstChild);
    }
    if(!card.querySelector(".st1252-breath-layer")){
      const breath = document.createElement("div");
      breath.className = "st1252-breath-layer";
      card.insertBefore(breath, card.children[1] || card.firstChild);
    }
  });
}

const __st1253OldRefresh = typeof st116RefreshFlowOnly === "function" ? st116RefreshFlowOnly : null;

setInterval(()=>{
  if(document.body.classList.contains("start-class-mode")){
    st1253EnsureBreathLayers();
  }
}, 800);

console.info("ST125.3 Strong Breath Light loaded");


/* =========================================================
   V13.0 ST130 LEFT FLOW MODULE SYSTEM

   ST130_TaskEngine    純任務狀態邏輯，不碰 HTML
   ST131_TaskRenderer  純畫面渲染
   ST132_TaskAnimation 純動畫與即時視覺更新
   ST133_TaskSummary   純摘要與教學節奏分析
   ========================================================= */

const ST130_TaskEngine = {
  tasks(){
    const tasks = typeof st120Tasks === "function"
      ? st120Tasks()
      : (typeof st106Tasks === "function" ? st106Tasks() : []);
    return tasks || [];
  },
  startTime(){
    return typeof st106StartTime === "function" ? st106StartTime() : "10:30";
  },
  now(){
    if(window.ST1062_TaskEngine?.nowSeconds) return ST1062_TaskEngine.nowSeconds();
    const d = new Date();
    return d.getHours()*3600 + d.getMinutes()*60 + d.getSeconds();
  },
  ranges(tasks=this.tasks(), startTime=this.startTime()){
    if(window.ST1062_TaskEngine?.ranges) return ST1062_TaskEngine.ranges(tasks,startTime);
    if(typeof st106Ranges === "function") return st106Ranges();
    let cur = this.timeToSeconds(startTime);
    return tasks.map((t,idx)=>{
      const start = cur;
      const min = Math.max(1,Number(t.minutes||1));
      const end = start + min*60;
      cur = end;
      return {idx,title:t.title||"未命名任務",minutes:min,start,end};
    });
  },
  timeToSeconds(t){
    if(window.ST1062_TaskEngine?.timeToSeconds) return ST1062_TaskEngine.timeToSeconds(t);
    const p = String(t || "10:30").split(":").map(n=>Number(n)||0);
    return (p[0]||0)*3600 + (p[1]||0)*60 + (p[2]||0);
  },
  secondsToTime(sec){
    if(window.ST1062_TaskEngine?.secondsToTime) return ST1062_TaskEngine.secondsToTime(sec);
    sec = ((Number(sec)||0)+86400)%86400;
    const h = Math.floor(sec/3600);
    const m = Math.floor((sec%3600)/60);
    return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  },
  timeRange(range){
    return `${this.secondsToTime(range.start)} - ${this.secondsToTime(range.end)}`;
  },
  status(task){
    return window.ST1062_TaskEngine?.status?.(task) || task?.status || (task?.done ? "done" : "pending");
  },
  statusLabel(status){
    return window.ST1062_TaskEngine?.statusLabel?.(status)
      || (status==="done" ? "已完成" : status==="carry" ? "保留至下次" : "未完成");
  },
  statusIcon(status){
    return window.ST1062_TaskEngine?.statusIcon?.(status)
      || (status==="done" ? "✓" : status==="carry" ? "↷" : "○");
  },
  progress(ranges=this.ranges(), now=this.now()){
    if(window.ST1062_TaskEngine?.progress) return ST1062_TaskEngine.progress(ranges,now);
    if(!ranges.length) return 0;
    const start = ranges[0].start;
    const end = ranges[ranges.length-1].end;
    if(now<=start) return 0;
    if(now>=end) return 100;
    return Math.round((now-start)/(end-start)*100);
  },
  activeName(ranges=this.ranges(), now=this.now()){
    if(window.ST1062_TaskEngine?.activeName) return ST1062_TaskEngine.activeName(ranges,now);
    const active = ranges.find(r=>now>=r.start && now<r.end);
    if(active) return active.title;
    if(ranges.length && now>=ranges[ranges.length-1].end) return "本堂課已完成";
    return "尚未開始";
  },
  fill(range, now=this.now()){
    if(window.ST1062_TaskEngine?.fillPercent) return ST1062_TaskEngine.fillPercent(range,now);
    const total = Math.max(1,range.end-range.start);
    return Math.max(0,Math.min(100,Math.round((now-range.start)/total*100)));
  },
  overdueSeconds(range,task,now=this.now()){
    if(window.ST1062_TaskEngine?.overdueSeconds) return ST1062_TaskEngine.overdueSeconds(range,task,now);
    if(this.status(task)!=="pending") return 0;
    return Math.max(0,now-range.end);
  },
  overdueLevel(range,task,now=this.now()){
    if(window.ST1062_TaskEngine?.overdueLevel) return ST1062_TaskEngine.overdueLevel(range,task,now);
    const sec = this.overdueSeconds(range,task,now);
    if(sec>=180) return "hard";
    if(sec>0) return "soft";
    return "none";
  },
  summary(tasks=this.tasks()){
    if(window.ST1062_TaskEngine?.summary) return ST1062_TaskEngine.summary(tasks);
    const total = tasks.length;
    const done = tasks.filter(t=>this.status(t)==="done").length;
    const carry = tasks.filter(t=>this.status(t)==="carry").length;
    return {total,done,carry,rate:total?Math.round(done/total*100):0};
  },
  attr(task){
    if(typeof st120AttrById==="function"){
      const id = task?.magicAttr || (typeof st120InferAttr==="function" ? st120InferAttr(task) : "none");
      return st120AttrById(id);
    }
    return {id:"none",label:"一般任務",emoji:"✨",color:"#7fc8a9"};
  },
  context(){
    const tasks = this.tasks();
    const ranges = this.ranges(tasks,this.startTime());
    const now = this.now();
    const nextIdx = ranges.findIndex(r=>now<r.start);
    const activeOverdueIdx = window.ST1062_TaskEngine?.firstOverdueIndex?.(ranges,tasks,now) ?? -1;
    const total = ranges.reduce((s,r)=>s+(Number(r.minutes)||0),0);
    const progress = this.progress(ranges,now);
    const activeName = this.activeName(ranges,now);
    const summary = this.summary(tasks);
    return {tasks,ranges,now,nextIdx,activeOverdueIdx,total,progress,activeName,summary};
  },
  taskState(range,ctx=this.context()){
    const task = ctx.tasks[range.idx] || {};
    const status = this.status(task);
    const current = ctx.now>=range.start && ctx.now<range.end;
    const past = ctx.now>=range.end;
    const next = !current && !past && range.idx===ctx.nextIdx;
    const overdueSec = this.overdueSeconds(range,task,ctx.now);
    const overdueLevel = this.overdueLevel(range,task,ctx.now);
    const fill = current ? this.fill(range,ctx.now) : 0;
    return {task,status,current,past,next,overdueSec,overdueLevel,fill};
  },
  isTyping(){
    const el = document.activeElement;
    if(!el) return false;
    const tag = (el.tagName || "").toLowerCase();
    return document.body.classList.contains("start-class-mode") &&
      (tag==="textarea" || tag==="input" || tag==="select" || el.isContentEditable);
  }
};

const ST133_TaskSummary = {
  renderCompletion(summary){
    return `<div class="st106-completion">本堂完成率：${summary.done}/${summary.total}（${summary.rate}%）｜沒做完、下次接著做：${summary.carry} 項</div>`;
  },
  ensureTempoStore(){
    if(!Array.isArray(state.classTempoNotes)) state.classTempoNotes = [];
  },
  sessionKey(){
    try{ return `${st106CourseKey()}__${classContext?.date || new Date().toISOString().slice(0,10)}`; }
    catch(e){ return `session__${new Date().toISOString().slice(0,10)}`; }
  },
  recordTempo(idx){
    try{
      this.ensureTempoStore();
      const ctx = ST130_TaskEngine.context();
      const range = ctx.ranges.find(r=>r.idx===idx);
      const task = ctx.tasks[idx];
      if(!range || !task) return;
      const lateSec = Math.max(0,ctx.now-range.end);
      if(lateSec>=60){
        state.classTempoNotes.push({
          id: typeof st106Id==="function" ? st106Id() : String(Date.now()),
          sessionKey:this.sessionKey(),
          date:classContext?.date || new Date().toISOString().slice(0,10),
          taskTitle:task.title || "未命名任務",
          plannedMin:Number(task.minutes || range.minutes || 0)||0,
          lateMin:Math.ceil(lateSec/60),
          createdAt:new Date().toISOString()
        });
        state.classTempoNotes = state.classTempoNotes.slice(-300);
      }
    }catch(e){ console.warn("ST133 recordTempo failed",e); }
  },
  suggestions(){
    this.ensureTempoStore();
    const key = this.sessionKey();
    const notes = state.classTempoNotes.filter(n=>n.sessionKey===key);
    const by = {};
    notes.forEach(n=>{
      const k = n.taskTitle || "未命名任務";
      if(!by[k]) by[k] = {taskTitle:k,plannedMin:n.plannedMin||0,maxLate:0};
      by[k].plannedMin = Math.max(by[k].plannedMin,Number(n.plannedMin||0));
      by[k].maxLate = Math.max(by[k].maxLate,Number(n.lateMin||0));
    });
    return Object.values(by).filter(x=>x.maxLate>0).sort((a,b)=>b.maxLate-a.maxLate).map(x=>{
      const add = Math.max(2,Math.ceil(x.maxLate/2)*2);
      const newMin = x.plannedMin + add;
      if(x.maxLate>=6) return `「${x.taskTitle}」嚴重超時約 ${x.maxLate} 分鐘，建議下次延長到 ${newMin} 分鐘，或拆成兩個小任務。`;
      return `「${x.taskTitle}」超時約 ${x.maxLate} 分鐘，建議下次增加 ${add} 分鐘。`;
    });
  },
  tempoBoxHtml(){
    const list = this.suggestions();
    if(!list.length) return "";
    return `<div class="st124-tempo-box"><b>⏱️ 教學節奏建議</b><br>${list.map(s=>`• ${st106Esc(s)}`).join("<br>")}</div>`;
  }
};

const ST131_TaskRenderer = {
  renderTimeHeader(ctx){
    return `
      <h3>本堂流程</h3>
      <div class="st106-time-row">
        <div class="st106-field">
          <label>上課開始時間</label>
          <input type="time" value="${st106Esc(ST130_TaskEngine.startTime())}" onchange="st106SetStartTime(this.value)">
        </div>
        <div class="st106-field">
          <label>總分鐘</label>
          <input value="${ctx.total}" readonly>
        </div>
      </div>
      <div class="st106-hint">時間軸提醒進度；○ 未完成、✓ 完成、↷ 保留至下次。</div>
      <div class="st106-help">綠色是現在、灰色是下一個、黃色是超時、紅色是嚴重超時、紫色是保留。</div>
      <div class="st106-progress-head"><span>現在：${st106Esc(ctx.activeName)}</span><span>${ctx.progress}%</span></div>
      <div class="st106-progress"><div class="st106-progress-fill" style="width:${ctx.progress}%"></div></div>
    `;
  },
  renderTaskCard(range,ctx){
    const s = ST130_TaskEngine.taskState(range,ctx);
    const attr = ST130_TaskEngine.attr(s.task);
    const cls = [
      "st106-task","st1252-task",
      s.current ? "current" : "",
      s.next ? "next" : "",
      s.past && s.status==="pending" && s.overdueLevel==="none" ? "past" : "",
      s.status==="done" ? "done" : "",
      s.status==="carry" ? "carry" : "",
      s.overdueLevel==="soft" ? "overdue-soft" : "",
      s.overdueLevel==="hard" ? "overdue-hard" : "",
      range.idx===ctx.activeOverdueIdx ? "active-overdue" : ""
    ].filter(Boolean).join(" ");
    const badges = [
      `<span class="st106-badge">${Number(s.task.minutes || range.minutes || 0)} 分鐘</span>`,
      s.current ? `<span class="st106-badge now">現在</span>` : "",
      s.next ? `<span class="st106-badge next">下一個</span>` : "",
      s.status==="carry" ? `<span class="st106-badge carry">保留</span>` : "",
      attr.id && attr.id!=="none" ? `<span class="st120-task-attr" style="background:${attr.color}">${attr.emoji} ${attr.label}</span>` : "",
      s.overdueLevel!=="none" ? `<span class="st106-badge overdue-${s.overdueLevel}">${Math.floor(s.overdueSec/60)>0 ? `超時 ${Math.floor(s.overdueSec/60)} 分` : "超時中"}</span>` : ""
    ].join("");
    const suggestion = s.overdueLevel==="soft"
      ? `<div class="st106-suggestion">已超時，可完成、保留至下次或繼續觀察。</div>`
      : (s.overdueLevel==="hard"
        ? `<div class="st106-suggestion hard">已落後 ${Math.floor(s.overdueSec/60)} 分鐘，建議保留部分任務或縮短後面流程。</div>`
        : "");
    return `
      <div class="${cls}" data-st130-task="${range.idx}" style="--st106-task-fill:${s.fill}%;--st1252-fill:${s.fill}%">
        <div class="st1252-fill-layer"></div>
        <div class="st1252-breath-layer"></div>
        <button class="st106-status-btn ${s.status}" onclick="ST1062_TaskActions.cycle(${range.idx})" title="${st106Esc(ST130_TaskEngine.statusLabel(s.status))}">
          ${ST130_TaskEngine.statusIcon(s.status)}
        </button>
        <div>
          <div class="st106-task-title" style="cursor:pointer${typeof st120SelectedTaskIndex!=="undefined" && st120SelectedTaskIndex===range.idx ? ";text-decoration:underline" : ""}" onclick="if(typeof st120SelectTask==='function') st120SelectTask(${range.idx})" title="點一下：選這個任務來設定魔法屬性">${st106Esc(s.task.title || range.title || "未命名任務")} ${badges}</div>
          <div class="st106-task-meta">${ST130_TaskEngine.timeRange(range)}｜${ST130_TaskEngine.statusLabel(s.status)}</div>
          ${suggestion}
        </div>
      </div>
    `;
  },
  renderTaskList(ctx){
    return `
      <div class="st106-flow">
        ${ctx.ranges.map(r=>this.renderTaskCard(r,ctx)).join("")}
      </div>
      ${ST133_TaskSummary.renderCompletion(ctx.summary)}
    `;
  },
  renderLeftFlow(){
    const ctx = ST130_TaskEngine.context();
    return `
      <h2>📅 今日課堂</h2>
      ${typeof st107ToolbarHtml==="function" ? st107ToolbarHtml() : ""}
      ${typeof st106CarryPanel==="function" ? st106CarryPanel() : ""}
      ${this.renderTimeHeader(ctx)}
      ${typeof st107EnhancedCopilotHtml==="function" ? st107EnhancedCopilotHtml() : (typeof st1064CopilotHtml==="function" ? st1064CopilotHtml() : "")}
      ${typeof st120QuestBoxHtml==="function" ? st120QuestBoxHtml() : ""}
      ${this.renderTaskList(ctx)}
    `;
  },
  findLeftContainer(){
    const candidates = Array.from(document.querySelectorAll(".st106-start-left,.st106-left,.start-left,.st106-panel,section,div"));
    return candidates.find(el=>{
      const txt = (el.textContent || "").slice(0,500);
      return txt.includes("今日課堂") && txt.includes("本堂流程") && !txt.includes("學生名單");
    }) || null;
  },
  fullRefresh(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    /* 新版上課畫面：整個重畫（只換左側會把課堂備註弄掉；舊的 findLeftContainer
       只看前 500 字，會誤選到整個畫面，把學生名單一起蓋掉） */
    if(document.querySelector("#app .v1529-shell") && typeof renderStartClassMode === "function"){
      renderStartClassMode();
      return true;
    }
    const box = this.findLeftContainer();
    if(!box) return false;
    const oldScroll = box.scrollTop;
    box.innerHTML = this.renderLeftFlow();
    box.scrollTop = oldScroll;
    ST132_TaskAnimation.ensureLayers();
    return true;
  }
};

const ST132_TaskAnimation = {
  ensureLayers(){
    document.querySelectorAll(".st106-task.current, .st106-task.st1252-task").forEach(card=>{
      card.classList.add("st1252-task");
      if(!card.querySelector(".st1252-fill-layer")){
        const fill = document.createElement("div");
        fill.className = "st1252-fill-layer";
        card.insertBefore(fill, card.firstChild);
      }
      if(!card.querySelector(".st1252-breath-layer")){
        const breath = document.createElement("div");
        breath.className = "st1252-breath-layer";
        const ref = card.querySelector(".st1252-fill-layer")?.nextSibling || card.firstChild;
        card.insertBefore(breath, ref);
      }
    });
  },
  liveUpdate(){
    if(!document.body.classList.contains("start-class-mode")) return false;
    const ctx = ST130_TaskEngine.context();
    const head = document.querySelector(".st106-progress-head");
    if(head){
      const spans = head.querySelectorAll("span");
      if(spans[0]) spans[0].textContent = `現在：${ctx.activeName}`;
      if(spans[1]) spans[1].textContent = `${ctx.progress}%`;
    }
    const fill = document.querySelector(".st106-progress-fill");
    if(fill) fill.style.width = `${ctx.progress}%`;
    const completion = document.querySelector(".st106-completion");
    if(completion){
      completion.textContent = `本堂完成率：${ctx.summary.done}/${ctx.summary.total}（${ctx.summary.rate}%）｜沒做完、下次接著做：${ctx.summary.carry} 項`;
    }
    ctx.ranges.forEach(r=>{
      const card = document.querySelector(`[data-st130-task="${r.idx}"]`);
      if(!card) return;
      const s = ST130_TaskEngine.taskState(r,ctx);
      card.classList.toggle("current",s.current);
      card.classList.toggle("next",s.next);
      card.classList.toggle("past",s.past && s.status==="pending" && s.overdueLevel==="none");
      card.classList.toggle("done",s.status==="done");
      card.classList.toggle("carry",s.status==="carry");
      card.classList.toggle("overdue-soft",s.overdueLevel==="soft");
      card.classList.toggle("overdue-hard",s.overdueLevel==="hard");
      card.classList.toggle("active-overdue",r.idx===ctx.activeOverdueIdx);
      card.style.setProperty("--st106-task-fill",`${s.fill}%`);
      card.style.setProperty("--st1252-fill",`${s.fill}%`);
      const meta = card.querySelector(".st106-task-meta");
      if(meta) meta.textContent = `${ST130_TaskEngine.timeRange(r)}｜${ST130_TaskEngine.statusLabel(s.status)}`;
    });
    this.ensureLayers();
    return true;
  }
};

function st106Flow(){
  return ST131_TaskRenderer.renderLeftFlow();
}
function st116RefreshFlowOnly(){
  if(ST130_TaskEngine.isTyping()) return ST132_TaskAnimation.liveUpdate();
  return ST131_TaskRenderer.fullRefresh();
}
if(window.ST121_ClassFlowCore){
  ST121_ClassFlowCore.render = function(){ return ST131_TaskRenderer.renderLeftFlow(); };
  ST121_ClassFlowCore.refreshOnly = function(){ return st116RefreshFlowOnly(); };
}
if(window.ST124_LeftFlow){
  ST124_LeftFlow.refreshOnly = function(){ return st116RefreshFlowOnly(); };
  ST124_LeftFlow.liveUpdate = function(){ return ST132_TaskAnimation.liveUpdate(); };
}

if(window.ST1062_TimerLoop){
  ST1062_TimerLoop.start = function(){
    this.stop();
    if(!document.body.classList.contains("start-class-mode")) return;
    const now = new Date();
    const delay = 1000 - now.getMilliseconds() + 20;
    this.timer = setTimeout(()=>{
      if(document.body.classList.contains("start-class-mode")){
        const ok = st116RefreshFlowOnly();
        if(!ok){
          try{ renderStartClassMode?.(); }catch(e){ console.warn(e); }
        }
        this.start();
      }
    },delay);
  };
}

function st130SecondsToHHMM(totalSeconds){
  totalSeconds = ((Math.floor(totalSeconds)%86400)+86400)%86400;
  const h = Math.floor(totalSeconds/3600);
  const m = Math.floor((totalSeconds%3600)/60);
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}
function st130JumpToNextPending(doneIdx){
  try{
    const tasks = ST130_TaskEngine.tasks();
    const nextIdx = tasks.findIndex((t,i)=>i>doneIdx && ST130_TaskEngine.status(t)==="pending");
    if(nextIdx<0) return;
    const minutesBefore = tasks.slice(0,nextIdx).reduce((s,t)=>s+(Number(t.minutes)||0),0);
    const newStart = st130SecondsToHHMM(ST130_TaskEngine.now() - minutesBefore*60);
    if(typeof st106SetStartTime==="function") st106SetStartTime(newStart);
  }catch(e){ console.warn("st130JumpToNextPending failed",e); }
}
if(window.ST1062_TaskActions && !window.__ST130_ACTIONS_INSTALLED__){
  window.__ST130_ACTIONS_INSTALLED__ = true;
  const oldSetStatus = ST1062_TaskActions.setStatus.bind(ST1062_TaskActions);
  ST1062_TaskActions.setStatus = function(idx,status){
    if(status==="done") ST133_TaskSummary.recordTempo(idx);
    const r = oldSetStatus(idx,status);
    if(status==="done"){
      st130JumpToNextPending(idx);
      try{ saveState?.(); }catch(e){}
      setTimeout(()=>st116RefreshFlowOnly(),0);
    }
    return r;
  };
}

if(typeof st1063SummaryText==="function" && !window.__ST133_SUMMARY_INSTALLED__){
  window.__ST133_SUMMARY_INSTALLED__ = true;
  const oldSummary = st1063SummaryText;
  st1063SummaryText = function(){
    const base = oldSummary();
    const list = ST133_TaskSummary.suggestions();
    return `${base}\n【教學節奏建議】\n${list.length ? list.map(s=>"• "+s).join("\n") : "• 本堂未偵測到明顯超時。"}\n`;
  };
}
if(typeof st1063ShowSummary==="function" && !window.__ST133_SUMMARY_MODAL_INSTALLED__){
  window.__ST133_SUMMARY_MODAL_INSTALLED__ = true;
  const oldShow = st1063ShowSummary;
  st1063ShowSummary = function(){
    const r = oldShow.apply(this,arguments);
    setTimeout(()=>{
      const modal = document.querySelector(".st1063-modal");
      if(!modal || modal.querySelector(".st124-tempo-box")) return;
      const target = modal.querySelector(".st1063-summary") || modal;
      target.insertAdjacentHTML("beforebegin",ST133_TaskSummary.tempoBoxHtml());
    },50);
    return r;
  };
}
function st120InjectQuestBox(){}
setTimeout(()=>ST132_TaskAnimation.ensureLayers(),0);

console.info("ST130 modular left class flow loaded");


/* =========================================================
   V13.2 REAL CLASS TIMELINE + PANFLUTE QUICK FEEDBACK
   - ST134_RealClassTimeline: 半動態時間軸
   - ST140_PanfluteFeedback: 排笛專屬快捷評語
   ========================================================= */

/* ---------- ST134：真實課堂時間軸 ---------- */
const ST134_RealClassTimeline = {
  ensure(){
    if(typeof state.todayTimelineShiftMin !== "number") state.todayTimelineShiftMin = 0;
  },
  shift(min){
    this.ensure();
    state.todayTimelineShiftMin += Number(min)||0;
    try{ saveState?.(); }catch(e){}
    try{ st116RefreshFlowOnly?.(); }catch(e){}
  },
  reset(){
    state.todayTimelineShiftMin = 0;
    try{ saveState?.(); }catch(e){}
    try{ st116RefreshFlowOnly?.(); }catch(e){}
  },
  setNowAsStart(){
    this.ensure();
    const originalSec = ST130_TaskEngine.timeToSeconds(ST130_TaskEngine.rawStartTime ? ST130_TaskEngine.rawStartTime() : (typeof st106StartTime==="function" ? st106StartTime() : "10:30"));
    const nowSec = ST130_TaskEngine.now();
    state.todayTimelineShiftMin = Math.round((nowSec - originalSec) / 60);
    try{ saveState?.(); }catch(e){}
    try{ st116RefreshFlowOnly?.(); }catch(e){}
  },
  shiftedStartTime(){
    this.ensure();
    const raw = ST130_TaskEngine.rawStartTime ? ST130_TaskEngine.rawStartTime() : (typeof st106StartTime==="function" ? st106StartTime() : "10:30");
    const sec = ST130_TaskEngine.timeToSeconds(raw);
    return ST130_TaskEngine.secondsToTime(sec + state.todayTimelineShiftMin * 60);
  },
  label(){
    this.ensure();
    const m = state.todayTimelineShiftMin || 0;
    if(m === 0) return "準時開始";
    return m > 0 ? `延後 ${m} 分鐘` : `提前 ${Math.abs(m)} 分鐘`;
  },
  html(){
    return `
      <div class="st132-timeline-box">
        <div class="st132-timeline-title">
          <span>⏱️ 真實課堂時間軸</span>
          <span>${st106Esc(this.label())}</span>
        </div>
        <div class="st132-timeline-buttons">
          <button class="st132-timeline-btn" onclick="ST134_RealClassTimeline.shift(-5)">提前 5 分</button>
          <button class="st132-timeline-btn" onclick="ST134_RealClassTimeline.shift(5)">延後 5 分</button>
          <button class="st132-timeline-btn" onclick="ST134_RealClassTimeline.shift(10)">延後 10 分</button>
          <button class="st132-timeline-btn primary" onclick="ST134_RealClassTimeline.setNowAsStart()">現在才正式開始</button>
          <button class="st132-timeline-btn" onclick="ST134_RealClassTimeline.reset()">重設</button>
        </div>
      </div>
    `;
  }
};

/* 接管 ST130 的 startTime，但保留原始課表時間 */
if(window.ST130_TaskEngine && !window.__ST134_TIMELINE_INSTALLED__){
  window.__ST134_TIMELINE_INSTALLED__ = true;
  ST130_TaskEngine.rawStartTime = ST130_TaskEngine.rawStartTime || ST130_TaskEngine.startTime.bind(ST130_TaskEngine);
  ST130_TaskEngine.startTime = function(){
    return ST134_RealClassTimeline.shiftedStartTime();
  };
}

/* 將時間軸控制列插入 ST131 header */
if(window.ST131_TaskRenderer && !window.__ST134_RENDERER_INSTALLED__){
  window.__ST134_RENDERER_INSTALLED__ = true;
  const oldRenderTimeHeader132 = ST131_TaskRenderer.renderTimeHeader.bind(ST131_TaskRenderer);
  ST131_TaskRenderer.renderTimeHeader = function(ctx){
    return oldRenderTimeHeader132(ctx) + ST134_RealClassTimeline.html();
  };
}

/* ---------- ST140：排笛專屬快捷評語 ---------- */
const ST140_PanfluteFeedback = {
  activeCategory:"breath",
  categories:[
    {id:"breath",label:"氣流",emoji:"🌪️"},
    {id:"articulation",label:"吐音",emoji:"🎵"},
    {id:"tube",label:"移管",emoji:"🪈"},
    {id:"ensemble",label:"合奏",emoji:"🤝"}
  ],
  presets:[
    {cat:"breath", text:"氣流穩定，長音漂亮", xp:8, type:"breath"},
    {cat:"breath", text:"風聲過大，注意口型固定", xp:5, type:"breath"},
    {cat:"breath", text:"高音氣息支撐不足", xp:5, type:"breath"},
    {cat:"breath", text:"樂句氣息流動自然", xp:8, type:"breath"},
    {cat:"articulation", text:"吐音清晰，音頭乾淨", xp:8, type:"tone"},
    {cat:"articulation", text:"十六分音符吐音穩定", xp:10, type:"rhythm"},
    {cat:"articulation", text:"斷音太重，放輕舌頭", xp:5, type:"tone"},
    {cat:"articulation", text:"TKT 反應有進步", xp:10, type:"rhythm"},
    {cat:"tube", text:"移管順暢自然", xp:8, type:"reading"},
    {cat:"tube", text:"換管太急，注意定位", xp:5, type:"reading"},
    {cat:"tube", text:"高音管位開始穩定", xp:8, type:"reading"},
    {cat:"ensemble", text:"能聽同學聲部", xp:8, type:"ensemble"},
    {cat:"ensemble", text:"主旋律突出但不搶", xp:8, type:"ensemble"},
    {cat:"ensemble", text:"合奏速度需要更穩", xp:5, type:"ensemble"}
  ],
  setCategory(cat){
    this.activeCategory = cat;
    document.querySelectorAll(".st140-feedback-panel").forEach(panel=>{
      const studentId = panel.dataset.studentId;
      panel.outerHTML = this.panelHtml(studentId);
    });
  },
  panelHtml(studentId){
    const cat = this.activeCategory || "breath";
    const tabs = this.categories.map(c=>`
      <button class="st140-tab ${cat===c.id ? "active" : ""}" onclick="ST140_PanfluteFeedback.setCategory('${c.id}')">
        ${c.emoji} ${c.label}
      </button>
    `).join("");
    const chips = this.presets.filter(p=>p.cat===cat).map((p,i)=>{
      const realIndex = this.presets.indexOf(p);
      return `
        <button class="st140-chip" onclick="ST140_PanfluteFeedback.apply('${studentId}',${realIndex})">
          ${st106Esc(p.text)} +${p.xp}XP
        </button>
      `;
    }).join("");
    return `
      <div class="st140-feedback-panel" data-student-id="${studentId}">
        <div class="st140-feedback-title">
          <span>🪈 排笛快捷評語</span>
          <span class="badge">一鍵寫入成長</span>
        </div>
        <div class="st140-feedback-tabs">${tabs}</div>
        <div class="st140-chip-grid">${chips}</div>
      </div>
    `;
  },
  typeMap(type){
    const map = {
      breath:"breath",
      tone:"tone",
      rhythm:"rhythm",
      reading:"reading",
      ensemble:"ensemble"
    };
    return map[type] || "attitude";
  },
  apply(studentId,index){
    const p = this.presets[index];
    if(!p) return;
    const typeId = this.typeMap(p.type);
    const textarea = document.getElementById(`st106Remark_${studentId}`);
    if(textarea){
      const old = textarea.value.trim();
      textarea.value = old ? `${old}\n${p.text}` : p.text;
    }
    try{
      if(window.ST1062_StudentActions?.addXp){
        ST1062_StudentActions.addXp(studentId,typeId,p.xp,p.text);
      }else if(typeof st106AddGrowth === "function"){
        st106AddGrowth(studentId,typeId,p.xp,p.text);
      }
    }catch(e){
      console.warn("ST140 feedback xp failed",e);
    }
    try{ renderStartClassMode?.(); }catch(e){}
  }
};

/* 將排笛快捷評語插入學生卡操作區 */
if(typeof st115ActionPanel === "function" && !window.__ST140_ACTION_PANEL_INSTALLED__){
  window.__ST140_ACTION_PANEL_INSTALLED__ = true;
  const oldActionPanel140 = st115ActionPanel;
  st115ActionPanel = function(student){
    const html = oldActionPanel140(student);
    return html.replace(
      /(<div class="st113-note-wrap">[\s\S]*?<\/div>\s*)/,
      `$1${ST140_PanfluteFeedback.panelHtml(student.id)}`
    );
  };
  if(window.ST114?.ClassActionPanel){
    ST114.ClassActionPanel.render = function(student){ return st115ActionPanel(student); };
  }
}

/* 若目前使用 ST130 後的學生卡入口，也補一次 */
if(typeof st106StudentCard === "function" && !window.__ST140_CARD_REFRESH_INSTALLED__){
  window.__ST140_CARD_REFRESH_INSTALLED__ = true;
  const oldStudentCard140 = st106StudentCard;
  st106StudentCard = function(st){
    let html = oldStudentCard140(st);
    if(html.includes("st140-feedback-panel")) return html;
    return html.replace(
      /(<div class="st113-note-wrap">[\s\S]*?<\/div>\s*)/,
      `$1${ST140_PanfluteFeedback.panelHtml(st.id)}`
    );
  };
}

console.info("ST134 Real Timeline + ST140 Panflute Feedback loaded");


/* =========================================================
   V13.3 TASK CARD CLASS STANDARDIZATION
   目的：
   - 任務卡主要 class 統一為 task-card
   - JS 只負責 classList.toggle("current"/"next"/...)
   - CSS 動畫層優先使用 .task-card.current
   ========================================================= */

const ST135_TaskCardClass = {
  classList(state){
    return [
      "st106-task",
      "st1252-task",
      "task-card",
      state.current ? "current" : "",
      state.next ? "next" : "",
      state.past && state.status==="pending" && state.overdueLevel==="none" ? "past" : "",
      state.status==="done" ? "done" : "",
      state.status==="carry" ? "carry" : "",
      state.overdueLevel==="soft" ? "overdue-soft" : "",
      state.overdueLevel==="hard" ? "overdue-hard" : "",
      state.activeOverdue ? "active-overdue" : ""
    ].filter(Boolean).join(" ");
  },
  ensureLayers(card){
    if(!card) return;
    card.classList.add("task-card","st1252-task");

    if(!card.querySelector(".task-fill-layer") && !card.querySelector(".st1252-fill-layer")){
      const fill = document.createElement("div");
      fill.className = "task-fill-layer";
      card.insertBefore(fill, card.firstChild);
    }

    if(!card.querySelector(".task-breath-layer") && !card.querySelector(".st1252-breath-layer")){
      const breath = document.createElement("div");
      breath.className = "task-breath-layer";
      const ref = card.querySelector(".task-fill-layer")?.nextSibling || card.firstChild;
      card.insertBefore(breath, ref);
    }
  },
  sync(card,state){
    if(!card) return;

    card.classList.add("task-card","st1252-task");

    card.classList.toggle("current",!!state.current);
    card.classList.toggle("next",!!state.next);
    card.classList.toggle("past",!!(state.past && state.status==="pending" && state.overdueLevel==="none"));
    card.classList.toggle("done",state.status==="done");
    card.classList.toggle("carry",state.status==="carry");
    card.classList.toggle("overdue-soft",state.overdueLevel==="soft");
    card.classList.toggle("overdue-hard",state.overdueLevel==="hard");
    card.classList.toggle("active-overdue",!!state.activeOverdue);

    const fill = Number(state.fill || 0);
    card.style.setProperty("--task-fill",`${fill}%`);
    card.style.setProperty("--st106-task-fill",`${fill}%`);
    card.style.setProperty("--st1252-fill",`${fill}%`);

    this.ensureLayers(card);
  }
};

/* Renderer：產生 task-card 標準任務卡 */
if(window.ST131_TaskRenderer && window.ST130_TaskEngine && !window.__ST135_RENDERER_INSTALLED__){
  window.__ST135_RENDERER_INSTALLED__ = true;

  ST131_TaskRenderer.renderTaskCard = function(range,ctx){
    const s = ST130_TaskEngine.taskState(range,ctx);
    const attr = ST130_TaskEngine.attr(s.task);

    const cls = ST135_TaskCardClass.classList({
      current:s.current,
      next:s.next,
      past:s.past,
      status:s.status,
      overdueLevel:s.overdueLevel,
      activeOverdue:range.idx===ctx.activeOverdueIdx
    });

    const badges = [
      `<span class="st106-badge">${Number(s.task.minutes || range.minutes || 0)} 分鐘</span>`,
      s.current ? `<span class="st106-badge now">現在</span>` : "",
      s.next ? `<span class="st106-badge next">下一個</span>` : "",
      s.status==="carry" ? `<span class="st106-badge carry">保留</span>` : "",
      attr.id && attr.id!=="none" ? `<span class="st120-task-attr" style="background:${attr.color}">${attr.emoji} ${attr.label}</span>` : "",
      s.overdueLevel!=="none" ? `<span class="st106-badge overdue-${s.overdueLevel}">${Math.floor(s.overdueSec/60)>0 ? `超時 ${Math.floor(s.overdueSec/60)} 分` : "超時中"}</span>` : ""
    ].join("");

    const suggestion = s.overdueLevel==="soft"
      ? `<div class="st106-suggestion">已超時，可完成、保留至下次或繼續觀察。</div>`
      : (s.overdueLevel==="hard"
        ? `<div class="st106-suggestion hard">已落後 ${Math.floor(s.overdueSec/60)} 分鐘，建議保留部分任務或縮短後面流程。</div>`
        : "");

    return `
      <div class="${cls}" data-st130-task="${range.idx}" data-task-card="${range.idx}" style="--task-fill:${s.fill}%;--st106-task-fill:${s.fill}%;--st1252-fill:${s.fill}%">
        <div class="task-fill-layer"></div>
        <div class="task-breath-layer"></div>
        <button class="st106-status-btn ${s.status}" onclick="ST1062_TaskActions.cycle(${range.idx})" title="${st106Esc(ST130_TaskEngine.statusLabel(s.status))}">
          ${ST130_TaskEngine.statusIcon(s.status)}
        </button>
        <div>
          <div class="st106-task-title" style="cursor:pointer${typeof st120SelectedTaskIndex!=="undefined" && st120SelectedTaskIndex===range.idx ? ";text-decoration:underline" : ""}" onclick="if(typeof st120SelectTask==='function') st120SelectTask(${range.idx})" title="點一下：選這個任務來設定魔法屬性">${st106Esc(s.task.title || range.title || "未命名任務")} ${badges}</div>
          <div class="st106-task-meta">${ST130_TaskEngine.timeRange(range)}｜${ST130_TaskEngine.statusLabel(s.status)}</div>
          ${suggestion}
        </div>
      </div>
    `;
  };
}

/* Animation：只同步標準 class，不碰計算邏輯 */
if(window.ST132_TaskAnimation && window.ST130_TaskEngine && !window.__ST135_ANIMATION_INSTALLED__){
  window.__ST135_ANIMATION_INSTALLED__ = true;

  ST132_TaskAnimation.ensureLayers = function(){
    document.querySelectorAll("[data-st130-task], [data-task-card], .st106-task").forEach(card=>{
      ST135_TaskCardClass.ensureLayers(card);
    });
  };

  ST132_TaskAnimation.liveUpdate = function(){
    if(!document.body.classList.contains("start-class-mode")) return false;

    const ctx = ST130_TaskEngine.context();

    const head = document.querySelector(".st106-progress-head");
    if(head){
      const spans = head.querySelectorAll("span");
      if(spans[0]) spans[0].textContent = `現在：${ctx.activeName}`;
      if(spans[1]) spans[1].textContent = `${ctx.progress}%`;
    }

    const fill = document.querySelector(".st106-progress-fill");
    if(fill) fill.style.width = `${ctx.progress}%`;

    const completion = document.querySelector(".st106-completion");
    if(completion){
      completion.textContent = `本堂完成率：${ctx.summary.done}/${ctx.summary.total}（${ctx.summary.rate}%）｜沒做完、下次接著做：${ctx.summary.carry} 項`;
    }

    ctx.ranges.forEach(r=>{
      const card =
        document.querySelector(`[data-st130-task="${r.idx}"]`) ||
        document.querySelector(`[data-task-card="${r.idx}"]`);
      if(!card) return;

      const s = ST130_TaskEngine.taskState(r,ctx);
      ST135_TaskCardClass.sync(card,{
        current:s.current,
        next:s.next,
        past:s.past,
        status:s.status,
        overdueLevel:s.overdueLevel,
        activeOverdue:r.idx===ctx.activeOverdueIdx,
        fill:s.fill
      });

      const meta = card.querySelector(".st106-task-meta");
      if(meta) meta.textContent = `${ST130_TaskEngine.timeRange(r)}｜${ST130_TaskEngine.statusLabel(s.status)}`;
    });

    return true;
  };

  setTimeout(()=>ST132_TaskAnimation.ensureLayers(),0);
}

console.info("ST135 Task Card Class Standardization loaded");


/* =========================================================
   V13.4 ST141 INPUT PROTECTION
   目的：
   1. textarea 內容即時快取
   2. renderStartClassMode 若被迫觸發，還原焦點與游標
   3. ST140 排笛快捷評語不再強制整頁 render
   4. 快捷評語直接寫入該學生備註欄與快取
   ========================================================= */

const ST141_InputProtection = {
  cache: window.__ST141_TEXTAREA_CACHE__ || {},
  lastFocus:null,

  init(){
    window.__ST141_TEXTAREA_CACHE__ = this.cache;

    document.addEventListener("input",(e)=>{
      const el = e.target;
      if(!this.isRemarkTextarea(el)) return;
      this.cache[this.studentIdFromTextarea(el)] = el.value;
    },true);

    document.addEventListener("focusin",(e)=>{
      const el = e.target;
      if(!this.isRemarkTextarea(el)) return;
      this.saveFocus(el);
      el.classList.add("st141-focus-guard");
    },true);

    document.addEventListener("focusout",(e)=>{
      const el = e.target;
      if(this.isRemarkTextarea(el)){
        el.classList.remove("st141-focus-guard");
      }
    },true);
  },

  isRemarkTextarea(el){
    return !!el && el.tagName === "TEXTAREA" && /^st106Remark_/.test(el.id || "");
  },

  studentIdFromTextarea(el){
    return String(el.id || "").replace(/^st106Remark_/,"");
  },

  saveFocus(el=document.activeElement){
    if(!this.isRemarkTextarea(el)) return null;
    this.lastFocus = {
      id:el.id,
      studentId:this.studentIdFromTextarea(el),
      start:typeof el.selectionStart==="number" ? el.selectionStart : null,
      end:typeof el.selectionEnd==="number" ? el.selectionEnd : null,
      value:el.value
    };
    this.cache[this.lastFocus.studentId] = el.value;
    return this.lastFocus;
  },

  restoreFocus(snapshot=this.lastFocus){
    if(!snapshot || !snapshot.id) return;
    setTimeout(()=>{
      const el = document.getElementById(snapshot.id);
      if(!el) return;
      const saved = this.cache[snapshot.studentId];
      if(typeof saved === "string") el.value = saved;
      el.focus();
      if(typeof snapshot.start === "number" && typeof snapshot.end === "number"){
        const len = el.value.length;
        el.setSelectionRange(Math.min(snapshot.start,len), Math.min(snapshot.end,len));
      }
    },0);
  },

  get(studentId,fallback=""){
    const v = this.cache[studentId];
    return typeof v === "string" ? v : fallback;
  },

  set(studentId,value){
    this.cache[studentId] = value || "";
    const el = document.getElementById(`st106Remark_${studentId}`);
    if(el) el.value = this.cache[studentId];
  },

  append(studentId,text){
    const current = this.get(studentId,"").trim();
    const next = current ? `${current}\n${text}` : text;
    this.set(studentId,next);
  },

  injectTextareaBinding(html){
    return String(html).replace(
      /<textarea([^>]*?)id="st106Remark_([^"]+)"([^>]*)>([\s\S]*?)<\/textarea>/g,
      (match,a,id,b,inner)=>{
        const saved = this.get(id, String(inner || "").trim());
        const attrs = `${a} id="st106Remark_${id}" ${b}`;
        const cleanAttrs = attrs.replace(/\s+oninput="[^"]*"/g,"");
        return `<textarea${cleanAttrs} oninput="ST141_InputProtection.cache['${id}']=this.value">${st106Esc(saved)}</textarea>`;
      }
    );
  }
};

ST141_InputProtection.init();

/* 1. 攔截 ActionPanel：textarea 雙向快取 */
if(typeof st115ActionPanel === "function" && !window.__ST141_ACTION_PANEL_INSTALLED__){
  window.__ST141_ACTION_PANEL_INSTALLED__ = true;
  const oldSt115ActionPanel141 = st115ActionPanel;
  st115ActionPanel = function(student){
    const html = oldSt115ActionPanel141(student);
    return ST141_InputProtection.injectTextareaBinding(html);
  };

  if(window.ST114?.ClassActionPanel){
    ST114.ClassActionPanel.render = function(student){
      return st115ActionPanel(student);
    };
  }
}

/* 2. 攔截學生卡 render：保險再注入一次 textarea 快取 */
if(typeof st106StudentCard === "function" && !window.__ST141_STUDENT_CARD_INSTALLED__){
  window.__ST141_STUDENT_CARD_INSTALLED__ = true;
  const oldStudentCard141 = st106StudentCard;
  st106StudentCard = function(student){
    const html = oldStudentCard141(student);
    return ST141_InputProtection.injectTextareaBinding(html);
  };
}

/* 3. 攔截 ST140 快捷評語：不整頁 render，直接寫入 textarea 與快取 */
if(typeof ST140_PanfluteFeedback !== "undefined" && !window.__ST141_ST140_INSTALLED__){
  window.__ST141_ST140_INSTALLED__ = true;

  const safeApply = function(studentId,index){
    const p = ST140_PanfluteFeedback.presets?.[index] || ST140_PanfluteFeedback.pool?.[index];
    if(!p) return;

    const text = p.text || "";
    const xp = Number(p.xp || 0);
    const typeId = ST140_PanfluteFeedback.typeMap
      ? ST140_PanfluteFeedback.typeMap(p.type || index)
      : (p.type || index);

    ST141_InputProtection.append(studentId,text);

    try{
      if(window.ST1062_StudentActions?.addXp){
        ST1062_StudentActions.addXp(studentId,typeId,xp,text);
      }else if(typeof st106AddGrowth === "function"){
        st106AddGrowth(studentId,typeId,xp,text);
      }
    }catch(e){
      console.warn("ST141 ST140 feedback xp failed",e);
    }

    try{
      if(typeof st116RefreshFlowOnly === "function") st116RefreshFlowOnly();
    }catch(e){}
  };

  ST140_PanfluteFeedback.apply = safeApply;
  ST140_PanfluteFeedback.applyFeedback = safeApply;
}


/* 5. XP / 點數等操作後若不可避免刷新，也先保存焦點 */
if(window.ST1062_StudentActions && !window.__ST141_STUDENT_ACTIONS_GUARD__){
  window.__ST141_STUDENT_ACTIONS_GUARD__ = true;
  ["addXp","addPoints"].forEach(fn=>{
    if(typeof ST1062_StudentActions[fn] !== "function") return;
    const oldFn = ST1062_StudentActions[fn].bind(ST1062_StudentActions);
    ST1062_StudentActions[fn] = function(){
      const snapshot = ST141_InputProtection.saveFocus();
      const result = oldFn.apply(this,arguments);
      if(snapshot) ST141_InputProtection.restoreFocus(snapshot);
      return result;
    };
  });
}

console.info("ST141 Input Protection loaded");


/* =========================================================
   V13.5 ST136/ST141 FOCUS GUARD INTEGRATION
   目的：
   - 統一 ST136 / ST141 textarea cache
   - 快捷評語不全頁重繪
   - 點名 / XP / 點數若觸發 render，也自動還原文字與游標
   ========================================================= */
(function(){
  console.log("ST136/ST141 Focus Guard Integration loading...");

  window.__ST136_TEXTAREA_CACHE__ = window.__ST136_TEXTAREA_CACHE__ || window.__ST141_TEXTAREA_CACHE__ || {};
  window.__ST141_TEXTAREA_CACHE__ = window.__ST136_TEXTAREA_CACHE__;

  const ST136_FocusGuard = {
    cache: window.__ST136_TEXTAREA_CACHE__,
    lastFocus:null,

    isRemarkTextarea(el){
      return !!el && el.tagName === "TEXTAREA" && /^st106Remark_/.test(el.id || "");
    },

    studentIdFromEl(el){
      return String(el.id || "").replace(/^st106Remark_/,"");
    },

    saveFocus(el=document.activeElement){
      if(!this.isRemarkTextarea(el)) return null;
      const id = this.studentIdFromEl(el);
      this.cache[id] = el.value;
      this.lastFocus = {
        domId:el.id,
        studentId:id,
        start:typeof el.selectionStart === "number" ? el.selectionStart : null,
        end:typeof el.selectionEnd === "number" ? el.selectionEnd : null,
        value:el.value
      };
      return this.lastFocus;
    },

    restoreFocus(snapshot=this.lastFocus){
      if(!snapshot || !snapshot.domId) return;
      setTimeout(()=>{
        const el = document.getElementById(snapshot.domId);
        if(!el) return;
        const saved = this.cache[snapshot.studentId];
        if(typeof saved === "string") el.value = saved;
        el.focus();
        el.classList.add("st136-focus-guard");
        if(typeof snapshot.start === "number" && typeof snapshot.end === "number"){
          const len = el.value.length;
          el.setSelectionRange(Math.min(snapshot.start,len), Math.min(snapshot.end,len));
        }
      },0);
    },

    get(studentId,fallback=""){
      const v = this.cache[studentId];
      return typeof v === "string" ? v : fallback;
    },

    set(studentId,value){
      this.cache[studentId] = value || "";
      const el = document.getElementById(`st106Remark_${studentId}`);
      if(el){
        el.value = this.cache[studentId];
        el.dispatchEvent(new Event("input",{bubbles:true}));
      }
    },

    append(studentId,text,separator=" ｜ "){
      const current = this.get(studentId,"").trim();
      const next = current ? `${current}${separator}${text}` : text;
      this.set(studentId,next);
    },

    bindTextareaHtml(html){
      return String(html).replace(
        /<textarea([^>]*?)id="st106Remark_([^"]+)"([^>]*)>([\s\S]*?)<\/textarea>/g,
        (match,a,id,b,inner)=>{
          const saved = this.get(id,String(inner || "").trim());
          const attrs = `${a} id="st106Remark_${id}" ${b}`.replace(/\s+oninput="[^"]*"/g,"");
          return `<textarea${attrs} oninput="window.__ST136_TEXTAREA_CACHE__['${id}']=this.value;window.__ST141_TEXTAREA_CACHE__['${id}']=this.value">${st106Esc(saved)}</textarea>`;
        }
      );
    },

    installDomListeners(){
      document.addEventListener("input",(e)=>{
        if(!this.isRemarkTextarea(e.target)) return;
        const id = this.studentIdFromEl(e.target);
        this.cache[id] = e.target.value;
      },true);

      document.addEventListener("focusin",(e)=>{
        if(!this.isRemarkTextarea(e.target)) return;
        this.saveFocus(e.target);
        e.target.classList.add("st136-focus-guard");
      },true);

      document.addEventListener("focusout",(e)=>{
        if(!this.isRemarkTextarea(e.target)) return;
        e.target.classList.remove("st136-focus-guard");
      },true);
    }
  };

  window.ST136_FocusGuard = ST136_FocusGuard;
  ST136_FocusGuard.installDomListeners();

  /* ActionPanel textarea binding */
  if(typeof st115ActionPanel === "function" && !window.__ST136_ACTION_PANEL_INSTALLED__){
    window.__ST136_ACTION_PANEL_INSTALLED__ = true;
    const oldPanel = st115ActionPanel;
    st115ActionPanel = function(student){
      return ST136_FocusGuard.bindTextareaHtml(oldPanel(student));
    };
    if(window.ST114?.ClassActionPanel){
      ST114.ClassActionPanel.render = function(student){
        return st115ActionPanel(student);
      };
    }
  }

  /* Student card fallback binding */
  if(typeof st106StudentCard === "function" && !window.__ST136_STUDENT_CARD_INSTALLED__){
    window.__ST136_STUDENT_CARD_INSTALLED__ = true;
    const oldCard = st106StudentCard;
    st106StudentCard = function(student){
      return ST136_FocusGuard.bindTextareaHtml(oldCard(student));
    };
  }

  /* ST140 shortcut feedback: no full render */
  if(typeof ST140_PanfluteFeedback !== "undefined" && !window.__ST136_ST140_INSTALLED__){
    window.__ST136_ST140_INSTALLED__ = true;

    const safeApply = function(studentId,indexOrType){
      let p = null;
      let typeId = indexOrType;

      if(Array.isArray(ST140_PanfluteFeedback.presets)){
        p = ST140_PanfluteFeedback.presets[indexOrType];
      }
      if(!p && ST140_PanfluteFeedback.pool){
        p = ST140_PanfluteFeedback.pool[indexOrType];
      }
      if(!p) return;

      const text = p.text || "";
      const xp = Number(p.xp || 0);
      if(ST140_PanfluteFeedback.typeMap){
        typeId = ST140_PanfluteFeedback.typeMap(p.type || indexOrType);
      }else{
        typeId = p.type || indexOrType;
      }

      ST136_FocusGuard.append(studentId,text," ｜ ");

      try{
        if(window.ST1062_StudentActions?.addXp){
          ST1062_StudentActions.addXp(studentId,typeId,xp,text);
        }else if(typeof st106AddGrowth === "function"){
          st106AddGrowth(studentId,typeId,xp,text);
        }
      }catch(e){
        console.warn("ST136 feedback xp failed",e);
      }

      try{
        if(typeof st116RefreshFlowOnly === "function") st116RefreshFlowOnly();
      }catch(e){}
    };

    ST140_PanfluteFeedback.apply = safeApply;
    ST140_PanfluteFeedback.applyFeedback = safeApply;
  }


  /* Guard direct student actions */
  if(window.ST1062_StudentActions && !window.__ST136_STUDENT_ACTIONS_GUARD__){
    window.__ST136_STUDENT_ACTIONS_GUARD__ = true;
    ["addXp","addPoints"].forEach(fn=>{
      if(typeof ST1062_StudentActions[fn] !== "function") return;
      const oldFn = ST1062_StudentActions[fn].bind(ST1062_StudentActions);
      ST1062_StudentActions[fn] = function(){
        const snapshot = ST136_FocusGuard.saveFocus();
        const result = oldFn.apply(this,arguments);
        if(snapshot) ST136_FocusGuard.restoreFocus(snapshot);
        return result;
      };
    });
  }

  console.log("ST136/ST141 Focus Guard Integration installed.");
})();


/* =========================================================
   V13.6 LEFT INPUT GUARD + GREEN GLOW FIX
   目的：
   1. 左側課堂備註 / 回家功課納入 ST136/ST141 輸入防護
   2. 左側打字時不重建左側整塊，只做 live update
   3. 綠色 current 任務解除 overflow hidden，恢復外擴呼吸燈
   ========================================================= */
(function(){
  console.log("ST136 Left Inputs + Premium Glow Fix loading...");

  window.__ST136_TEXTAREA_CACHE__ = window.__ST136_TEXTAREA_CACHE__ || window.__ST141_TEXTAREA_CACHE__ || {};
  window.__ST141_TEXTAREA_CACHE__ = window.__ST136_TEXTAREA_CACHE__;

  const ST136_LeftInputGuard = {
    cache: window.__ST136_TEXTAREA_CACHE__,

    isLeftTextarea(el){
      if(!el || el.tagName !== "TEXTAREA") return false;
      const id = el.id || "";
      return id === "startClassMemo"
        || id === "startClassHomework"
        || id === "st106_class_remark"
        || id === "st106_homework"
        || id.includes("class_remark")
        || id.includes("homework");
    },

    leftIds(){
      return [
        "startClassMemo",
        "startClassHomework",
        "st106_class_remark",
        "st106_homework"
      ];
    },

    saveVisible(){
      this.leftIds().forEach(id=>{
        const el = document.getElementById(id);
        if(el) this.cache[id] = el.value;
      });
    },

    restoreVisible(){
      this.leftIds().forEach(id=>{
        const el = document.getElementById(id);
        if(el && typeof this.cache[id] === "string"){
          el.value = this.cache[id];
        }
      });
    },

    saveFocus(){
      const el = document.activeElement;
      if(!this.isLeftTextarea(el)) return null;
      this.cache[el.id] = el.value;
      return {
        id: el.id,
        value: el.value,
        start: typeof el.selectionStart === "number" ? el.selectionStart : null,
        end: typeof el.selectionEnd === "number" ? el.selectionEnd : null
      };
    },

    restoreFocus(snapshot){
      if(!snapshot || !snapshot.id) return;
      setTimeout(()=>{
        const el = document.getElementById(snapshot.id);
        if(!el) return;
        if(typeof this.cache[snapshot.id] === "string") el.value = this.cache[snapshot.id];
        el.focus();
        el.classList.add("st136-left-focus-guard");
        if(typeof snapshot.start === "number" && typeof snapshot.end === "number"){
          const len = el.value.length;
          el.setSelectionRange(Math.min(snapshot.start,len), Math.min(snapshot.end,len));
        }
      },0);
    },

    bindDom(){
      document.addEventListener("input",(e)=>{
        if(!this.isLeftTextarea(e.target)) return;
        this.cache[e.target.id] = e.target.value;
      },true);

      document.addEventListener("focusin",(e)=>{
        if(!this.isLeftTextarea(e.target)) return;
        this.cache[e.target.id] = e.target.value;
        e.target.classList.add("st136-left-focus-guard");
      },true);

      document.addEventListener("focusout",(e)=>{
        if(!this.isLeftTextarea(e.target)) return;
        e.target.classList.remove("st136-left-focus-guard");
      },true);
    },

    injectIntoHtml(html){
      return String(html).replace(
        /<textarea([^>]*?)id="(startClassMemo|startClassHomework|st106_class_remark|st106_homework)"([^>]*)>([\s\S]*?)<\/textarea>/g,
        (match,a,id,b,inner)=>{
          const saved = typeof this.cache[id] === "string" ? this.cache[id] : String(inner || "").trim();
          const attrs = `${a} id="${id}" ${b}`.replace(/\s+oninput="[^"]*"/g,"");
          return `<textarea${attrs} oninput="window.__ST136_TEXTAREA_CACHE__['${id}']=this.value;window.__ST141_TEXTAREA_CACHE__['${id}']=this.value">${st106Esc(saved)}</textarea>`;
        }
      );
    },

    isTypingLeft(){
      return this.isLeftTextarea(document.activeElement);
    }
  };

  window.ST136_LeftInputGuard = ST136_LeftInputGuard;
  ST136_LeftInputGuard.bindDom();

  /* 攔截 st106Notes：讓課堂備註 / 回家功課 HTML 自帶快取 */
  if(typeof st106Notes === "function" && !window.__ST136_LEFT_NOTES_INSTALLED__){
    window.__ST136_LEFT_NOTES_INSTALLED__ = true;
    const oldNotes = st106Notes;
    st106Notes = function(){
      return ST136_LeftInputGuard.injectIntoHtml(oldNotes.apply(this,arguments));
    };
  }

  /* 攔截 ST131 左側整體 render：若包含 notes，也注入快取 */
  if(window.ST131_TaskRenderer && !window.__ST136_LEFT_RENDER_INSTALLED__){
    window.__ST136_LEFT_RENDER_INSTALLED__ = true;
    const oldRenderLeft = ST131_TaskRenderer.renderLeftFlow.bind(ST131_TaskRenderer);
    ST131_TaskRenderer.renderLeftFlow = function(){
      return ST136_LeftInputGuard.injectIntoHtml(oldRenderLeft());
    };
  }

  /* 左側打字時：絕不 fullRefresh，只 liveUpdate 任務狀態 */
  if(typeof st116RefreshFlowOnly === "function" && !window.__ST136_LEFT_REFRESH_GUARD__){
    window.__ST136_LEFT_REFRESH_GUARD__ = true;
    const oldRefresh = st116RefreshFlowOnly;
    st116RefreshFlowOnly = function(){
      if(ST136_LeftInputGuard.isTypingLeft()){
        ST136_LeftInputGuard.saveVisible();
        if(window.ST132_TaskAnimation?.liveUpdate){
          ST132_TaskAnimation.liveUpdate();
        }
        return true;
      }
      return oldRefresh.apply(this,arguments);
    };
  }


  /* 保險：每次 liveUpdate 後確保 current 卡不被 overflow hidden 鎖住 */
  const unlockGlow = ()=>{
    document.querySelectorAll(".task-card.current,[data-st130-task].current,[data-st124-task].current,.st106-task.current").forEach(card=>{
      card.style.overflow = "visible";
      card.style.zIndex = "3";
    });
  };

  const oldLive = window.ST132_TaskAnimation?.liveUpdate?.bind(window.ST132_TaskAnimation);
  if(oldLive && !window.__ST136_GLOW_LIVE_INSTALLED__){
    window.__ST136_GLOW_LIVE_INSTALLED__ = true;
    ST132_TaskAnimation.liveUpdate = function(){
      const r = oldLive.apply(this,arguments);
      unlockGlow();
      return r;
    };
  }

  setInterval(()=>{
    if(document.body.classList.contains("start-class-mode")){
      unlockGlow();
    }
  },1000);

  console.log("ST136 Left Inputs + Premium Glow Fix installed.");
})();


/* =========================================================
   V13.9 ANTI-FLICKER + COMPACT FEEDBACK
   目標：
   1. 移除 v13.7 每秒 DOM 清洗造成的跳閃思路
   2. 點數重複只在 ActionPanel render 後一次性清洗
   3. 排笛修正型評語 +0XP，不觸發 XP 動畫
   4. 快捷評語 compact 化
   5. 防抖 renderStartClassMode，降低連續重繪
   ========================================================= */
(function(){
  console.log("ST143 Anti-Flicker + Compact Feedback loading...");

  const ST143_AntiFlickerCompact = {
    normalizePanfluteFeedback(){
      if(typeof ST140_PanfluteFeedback === "undefined") return;

      const categories = ST140_PanfluteFeedback.categories || [
        {id:"breath",label:"氣流",emoji:"🌪️"},
        {id:"articulation",label:"吐音",emoji:"🎵"},
        {id:"tube",label:"移管",emoji:"🪈"},
        {id:"ensemble",label:"合奏",emoji:"🤝"}
      ];

      const presets = [
        {cat:"breath", kind:"praise", text:"🎵 口型固定良好", xp:15, type:"breath"},
        {cat:"breath", kind:"correction", text:"⚠️ 風聲過大，請收小氣流", xp:0, type:"breath"},
        {cat:"breath", kind:"praise", text:"💨 氣流集中飽滿", xp:15, type:"breath"},
        {cat:"breath", kind:"correction", text:"⚠️ 氣息斷續，請加強腹式呼吸", xp:0, type:"breath"},

        {cat:"articulation", kind:"praise", text:"👅 吐音清晰", xp:10, type:"tone"},
        {cat:"articulation", kind:"praise", text:"🥁 十六分音符穩定", xp:12, type:"rhythm"},
        {cat:"articulation", kind:"correction", text:"⚠️ 吐音過重，舌頭放輕", xp:0, type:"tone"},
        {cat:"articulation", kind:"correction", text:"⚠️ 音頭不夠集中", xp:0, type:"tone"},

        {cat:"tube", kind:"praise", text:"🚀 移管精準流暢", xp:10, type:"reading"},
        {cat:"tube", kind:"correction", text:"⚠️ 移管卡頓，手臂放鬆", xp:0, type:"reading"},
        {cat:"tube", kind:"praise", text:"🪈 高音管位穩定", xp:10, type:"reading"},
        {cat:"tube", kind:"correction", text:"⚠️ 換管太急，先穩定位", xp:0, type:"reading"},

        {cat:"ensemble", kind:"praise", text:"👂 能聽同學聲部", xp:10, type:"ensemble"},
        {cat:"ensemble", kind:"praise", text:"🤝 合奏速度穩定", xp:10, type:"ensemble"},
        {cat:"ensemble", kind:"correction", text:"⚠️ 聲部太突出", xp:0, type:"ensemble"},
        {cat:"ensemble", kind:"correction", text:"⚠️ 合奏速度飄掉", xp:0, type:"ensemble"}
      ];

      ST140_PanfluteFeedback.categories = categories;
      ST140_PanfluteFeedback.presets = presets;
      ST140_PanfluteFeedback.activeCategory = ST140_PanfluteFeedback.activeCategory || "breath";

      ST140_PanfluteFeedback.panelHtml = function(studentId){
        const cat = this.activeCategory || "breath";
        const tabs = this.categories.map(c=>`
          <button class="st140-tab ${cat===c.id ? "active" : ""}" onclick="ST140_PanfluteFeedback.setCategory('${c.id}')">
            ${c.emoji} ${c.label}
          </button>
        `).join("");

        const chips = this.presets.filter(p=>p.cat===cat).map(p=>{
          const idx = this.presets.indexOf(p);
          const label = p.xp > 0 ? `+${p.xp}XP` : "+0XP";
          return `
            <button class="st140-chip ${p.kind}" data-kind="${p.kind}" onclick="ST140_PanfluteFeedback.apply('${studentId}',${idx})">
              ${st106Esc(p.text)} ${label}
            </button>
          `;
        }).join("");

        return `
          <div class="st140-feedback-panel" data-student-id="${studentId}">
            <div class="st140-feedback-title">🪈 排笛快捷評語 <span class="badge">修正 +0</span></div>
            <div class="st140-feedback-tabs">${tabs}</div>
            <div class="st140-chip-grid">${chips}</div>
          </div>
        `;
      };

      ST140_PanfluteFeedback.setCategory = function(cat){
        this.activeCategory = cat;
        document.querySelectorAll(".st140-feedback-panel").forEach(panel=>{
          const studentId = panel.dataset.studentId;
          if(studentId) panel.outerHTML = this.panelHtml(studentId);
        });
      };

      const safeApply = function(studentId,index){
        const p = ST140_PanfluteFeedback.presets?.[index];
        if(!p) return;

        const text = p.text || "";
        const xp = Number(p.xp || 0);
        const kind = p.kind || (xp > 0 ? "praise" : "correction");
        const typeId = ST140_PanfluteFeedback.typeMap
          ? ST140_PanfluteFeedback.typeMap(p.type || index)
          : (p.type || index);

        if(window.ST136_FocusGuard?.append){
          ST136_FocusGuard.append(studentId,text," ｜ ");
        }else if(window.ST141_InputProtection?.append){
          ST141_InputProtection.append(studentId,text);
        }else{
          const textarea = document.getElementById(`st106Remark_${studentId}`);
          if(textarea){
            textarea.value = textarea.value.trim() ? `${textarea.value.trim()} ｜ ${text}` : text;
            textarea.dispatchEvent(new Event("input",{bubbles:true}));
          }
        }

        if(kind === "praise" && xp > 0){
          this.withRenderSuppressed(()=>{
            try{
              if(window.ST1062_StudentActions?.addXp){
                ST1062_StudentActions.addXp(studentId,typeId,xp,text);
              }else if(typeof st106AddGrowth === "function"){
                st106AddGrowth(studentId,typeId,xp,text);
              }
            }catch(e){
              console.warn("ST143 praise XP failed",e);
            }
          });
        }

        try{ st116RefreshFlowOnly?.(); }catch(e){}
      }.bind(this);

      ST140_PanfluteFeedback.apply = safeApply;
      ST140_PanfluteFeedback.applyFeedback = safeApply;
    },

    withRenderSuppressed(fn){
      const original = window.renderStartClassMode;
      let didSuppress = false;
      if(typeof original === "function"){
        window.renderStartClassMode = function(){ didSuppress = true; return true; };
      }
      try{
        return fn();
      }finally{
        if(typeof original === "function"){
          setTimeout(()=>{ window.renderStartClassMode = original; },50);
        }
      }
    },

    cleanDuplicatePointBlocks(root=document){
      const panels = root.querySelectorAll(".st106-actions, .st115-action-panel, .st111-student-card-right, .st106-card, .st111-card");
      panels.forEach(panel=>{
        const selectors = [
          ".st112-gift-section",
          ".st113-gift-section",
          ".st115-gift-section",
          ".st106-points-display",
          ".point-badge-legacy",
          ".v942-point-area-legacy",
          ".st106-point-controls-legacy"
        ].join(",");

        const blocks = Array.from(panel.querySelectorAll(selectors));
        if(blocks.length > 1){
          blocks.forEach((el,idx)=>{
            if(idx < blocks.length - 1){
              el.classList.add("st142-hidden-duplicate-points");
              el.dataset.st143Hidden = "duplicate-points";
            }
          });
        }

        const textBlocks = Array.from(panel.querySelectorAll("div")).filter(el=>{
          const txt = (el.textContent || "").trim();
          return txt.includes("禮物點數") && (txt.includes("+1") || txt.includes("+3") || txt.includes("+5"));
        });

        if(textBlocks.length > 1){
          textBlocks.forEach((el,idx)=>{
            if(idx < textBlocks.length - 1){
              el.classList.add("st142-hidden-duplicate-points");
              el.dataset.st143Hidden = "duplicate-points-text";
            }
          });
        }
      });
    },

    installActionPanelCleaner(){
      if(typeof st115ActionPanel === "function" && !window.__ST143_ACTION_PANEL_CLEANER__){
        window.__ST143_ACTION_PANEL_CLEANER__ = true;
        const oldPanel = st115ActionPanel;
        st115ActionPanel = function(student){
          let html = oldPanel(student);
          try{
            const temp = document.createElement("div");
            temp.innerHTML = html;
            ST143_AntiFlickerCompact.cleanDuplicatePointBlocks(temp);
            html = temp.innerHTML;
          }catch(e){
            console.warn("ST143 panel clean failed",e);
          }
          return html;
        };

        if(window.ST114?.ClassActionPanel){
          ST114.ClassActionPanel.render = function(student){
            return st115ActionPanel(student);
          };
        }
      }

    }
  };

  window.ST143_AntiFlickerCompact = ST143_AntiFlickerCompact;
  ST143_AntiFlickerCompact.normalizePanfluteFeedback();
  ST143_AntiFlickerCompact.installActionPanelCleaner();
  setTimeout(()=>ST143_AntiFlickerCompact.cleanDuplicatePointBlocks(document),0);

  console.log("ST143 Anti-Flicker + Compact Feedback installed.");
})();


/* =========================================================
   V14.0 ST150 SAVECORE
   自動備份 / 版本標記 / 安全還原 / 防覆蓋
   ========================================================= */
const ST150_SaveCore = {
  version:"14.0",
  snapshotPrefix:"ST150_SNAPSHOT_",
  latestKey:"ST150_LATEST_SNAPSHOT",
  maxSnapshots:10,
  autoBackupMs:600000,
  lastSnapshotAt:0,
  lastStateHash:"",
  installed:false,

  nowLabel(){
    const d = new Date();
    const pad = n => String(n).padStart(2,"0");
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  },

  safeClone(obj){
    try{ return JSON.parse(JSON.stringify(obj || {})); }
    catch(e){ return {}; }
  },

  hashState(obj){
    try{
      const s = JSON.stringify(obj || {});
      let h = 0;
      for(let i=0;i<s.length;i++){
        h = ((h<<5)-h) + s.charCodeAt(i);
        h |= 0;
      }
      return String(h);
    }catch(e){
      return String(Date.now());
    }
  },

  currentPayload(reason="manual"){
    /* 要備份真正的 state。window.state 在讀取雲端／匯入後可能還指著舊物件 */
    const cloned = this.safeClone(state);
    cloned.__saveCore = {
      version:this.version,
      reason,
      createdAt:new Date().toISOString(),
      pageVersion:"v15.0",
      url:location.href
    };
    cloned.__textareaCache = {
      st136: window.__ST136_TEXTAREA_CACHE__ || {},
      st141: window.__ST141_TEXTAREA_CACHE__ || {}
    };
    return cloned;
  },

  snapshot(reason="manual", force=false){
    if(reason !== "manual" && reason !== "auto-10min") return false;
    try{
      const payload = this.currentPayload(reason);
      const hash = this.hashState(payload);
      if(!force && hash === this.lastStateHash) return false;

      const key = `${this.snapshotPrefix}${this.nowLabel()}`;
      /* 快照內容存 IndexedDB（見 BTBackupStore），localStorage 只留「最新是哪份」的小指標 */
      this.lastWrite = BTBackupStore.set(key, JSON.stringify(payload)).then(()=>{
        try{ localStorage.setItem(this.latestKey, key); }catch(e){}
        BTBackupStore.noteSnapshotKey(key);
        this.prune();
        console.log(`ST150 snapshot saved: ${key} (${reason})`);
        return true;
      }).catch(e=>{
        if(this.lastStateHash === hash) this.lastStateHash = "";
        console.warn("ST150 snapshot failed",e);
        return false;
      });
      this.lastSnapshotAt = Date.now();
      this.lastStateHash = hash;
      return key;
    }catch(e){
      console.warn("ST150 snapshot failed",e);
      return false;
    }
  },

  /* 按鈕用：等真的寫進去才回報 */
  async manualBackup(){
    const ok = this.snapshot("manual", true) && await this.lastWrite;
    (ok ? showToast("已建立手動備份") : alert("備份失敗，請改用「匯出備份 JSON」。"));
    if(document.getElementById("snapshotPanelBox")) renderSnapshotPanel();
  },

  prune(){
    const keys = BTBackupStore.snapshotKeys();
    const stale = keys.slice(0, Math.max(0, keys.length - this.maxSnapshots));
    for(const old of stale){
      BTBackupStore.forgetSnapshotKey(old);
      BTBackupStore.remove(old).catch(()=>{});
    }
  },

  listSnapshots(){
    return BTBackupStore.snapshotKeys().reverse();
  },

  async restore(key){
    try{
      key = key || localStorage.getItem(this.latestKey);
      if(!key) return alert("目前沒有可還原的備份");
      const raw = await BTBackupStore.readSnapshot(key);
      if(!raw) return alert("找不到備份內容");

      const payload = JSON.parse(raw);
      const textCache = payload.__textareaCache || {};

      delete payload.__saveCore;
      delete payload.__textareaCache;

      /* 以前的快照可能存到空的或不完整的資料；直接還原會把現有資料換成預設範例 */
      const complete = ["schools","classes","students"].every(k=>Array.isArray(payload[k]));
      if(!complete || (!payload.students.length && state.students.length)){
        alert("這份備份沒有完整的學生資料，已停止還原，目前資料沒有變動。");
        return false;
      }

      const label = key.replace(this.snapshotPrefix,"");
      const count = st => {
        const s = cloudStateSummary(st);
        return `學生 ${s.students}、點名 ${s.attendance}、點數 ${s.pointLogs}、成長 ${s.growthLogs}、課程紀錄 ${s.courseNotes}`;
      };
      if(!confirm(`要還原 ${label} 的備份嗎？\n\n目前資料：${count(state)}\n備份內容：${count(payload)}\n\n還原會蓋掉這台裝置目前的資料（會先做一份本機安全備份）。`)) return false;

      if(!(await createLocalSafetyBackup("before-snapshot-restore"))){
        alert("無法先備份目前資料，已停止還原，目前資料沒有變動。");
        return false;
      }

      const before = state;
      const restored = migrateState(payload);
      /* 同步時間沿用目前的，雲端較新時上傳才仍會被擋下來 */
      restored.backupMeta = this.safeClone(before.backupMeta);
      try{
        await BTMainStore.saveNow(JSON.stringify(restored));
      }catch(e){
        console.warn("ST150 restore save failed",e);
        persistMain(); /* 把目前資料寫回去，避免下次開啟讀到沒還原完的 */
        alert("裝置空間不足，無法存下還原的資料，已停止還原，目前資料沒有變動。");
        return false;
      }
      replaceWholeState(restored, "restore");
      syncStatus.dirty = true;

      if(textCache.st136) window.__ST136_TEXTAREA_CACHE__ = textCache.st136;
      if(textCache.st141) window.__ST141_TEXTAREA_CACHE__ = textCache.st141;

      try{ saveState?.(); }catch(e){}
      try{ render(); }catch(e){ console.warn("ST150 restore render failed",e); }
      try{ renderSyncStatus(); }catch(e){}
      alert(`已還原備份：${label}\n請先確認資料正確，再按「⬆️ 上傳雲端」寫回雲端。`);
      return true;
    }catch(e){
      console.warn("ST150 restore failed",e);
      alert("還原失敗，請看 console。");
      return false;
    }
  },

  async exportLatest(){
    try{
      const key = localStorage.getItem(this.latestKey);
      if(!key) return alert("目前沒有備份可匯出");
      const raw = await BTBackupStore.readSnapshot(key);
      if(!raw) return alert("找不到備份內容");
      const blob = new Blob([raw], {type:"application/json"});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${key}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    }catch(e){
      console.warn("ST150 export failed",e);
    }
  },

  migrate(){
    if(!window.state) window.state = {};
    state.__schemaVersion = state.__schemaVersion || this.version;
    state.__lastOpenedVersion = this.version;
    state.__lastOpenedAt = new Date().toISOString();

    if(!Array.isArray(state.classTempoNotes)) state.classTempoNotes = state.classTempoNotes || [];
    if(!state.lessonRecords) state.lessonRecords = state.lessonRecords || {};
    if(!state.__dataProtection) state.__dataProtection = {};
    state.__dataProtection.saveCore = this.version;

    try{ saveState?.(); }catch(e){}
  },

  protectSaveState(){
    if(typeof saveState !== "function" || window.__ST150_SAVE_GUARD__) return;
    window.__ST150_SAVE_GUARD__ = true;
    const oldSaveState = saveState;
    saveState = function(){
      try{ ST150_SaveCore.snapshot("before-save"); }catch(e){}
      const result = oldSaveState.apply(this,arguments);
      try{ ST150_SaveCore.snapshot("after-save", true); }catch(e){}
      return result;
    };
  },


  installAutoBackup(){
    if(window.__ST150_AUTO_BACKUP__) return;
    window.__ST150_AUTO_BACKUP__ = true;
    // 使用者要求：不要每 30 秒存一次，改成每 10 分鐘存一次就好；離開提醒改用 syncStatus.dirty 的 beforeunload 提示（見下方）。
    setInterval(()=>{
      try{ ST150_SaveCore.snapshot("auto-10min"); }catch(e){}
    }, this.autoBackupMs);
  },

  panelHtml(){
    const latest = localStorage.getItem(this.latestKey);
    const count = this.listSnapshots().length;
    return `
      <div class="st150-savecore-panel">
        🛡️ SaveCore：自動備份已啟用｜備份數：${count}${latest ? `<br>最近備份：${latest.replace(this.snapshotPrefix,"")}` : ""}
        <div class="st150-savecore-actions">
          <button class="st150-savecore-btn primary" onclick="ST150_SaveCore.manualBackup()">立即備份</button>
          <button class="st150-savecore-btn" onclick="ST150_SaveCore.restore()">還原最近備份</button>
          <button class="st150-savecore-btn" onclick="ST150_SaveCore.exportLatest()">匯出最近備份</button>
        </div>
      </div>
    `;
  },

  injectPanel(){
    if(!window.ST131_TaskRenderer || window.__ST150_PANEL_INSTALLED__) return;
    window.__ST150_PANEL_INSTALLED__ = true;
    const oldRenderLeft = ST131_TaskRenderer.renderLeftFlow.bind(ST131_TaskRenderer);
    ST131_TaskRenderer.renderLeftFlow = function(){
      const out = oldRenderLeft();
      if(out.includes("st150-savecore-panel")) return out;
      return out.replace("<h2>📅 今日課堂</h2>", `<h2>📅 今日課堂</h2>${ST150_SaveCore.panelHtml()}`);
    };
  },

  install(){
    if(this.installed) return;
    this.installed = true;
    this.migrate();
    this.snapshot("install", true);
    this.protectSaveState();
    this.installAutoBackup();
    this.injectPanel();
    console.log("ST150 SaveCore installed.");
  }
};

ST150_SaveCore.install();


/* =========================================================
   V14.1 ST160 STATEGUARD
   目的：
   - schema validation：檢查 state 基本資料形狀
   - dirty flag：有改才存
   - patch：統一受控修改 state
   - undo：現場點錯可回退
   ========================================================= */

const ST160_StateGuard = {
  version:"14.1",
  maxUndo:20,
  undoStack:[],
  installed:false,

  clone(obj){
    try{ return JSON.parse(JSON.stringify(obj || {})); }
    catch(e){ return {}; }
  },

  ensureState(){
    if(!window.state || typeof window.state !== "object"){
      window.state = {};
    }

    state.__schemaVersion = state.__schemaVersion || this.version;
    state.__lastGuardVersion = this.version;
    state.__lastGuardAt = new Date().toISOString();

    if(!Array.isArray(state.students)){
      if(Array.isArray(window.students)){
        state.students = window.students;
      }else if(!state.students){
        state.students = [];
      }else{
        state.students = [];
      }
    }

    if(!state.lessonRecords || typeof state.lessonRecords !== "object"){
      state.lessonRecords = {};
    }

    if(!Array.isArray(state.classTempoNotes)){
      state.classTempoNotes = [];
    }

    if(!state.__dirtyMeta || typeof state.__dirtyMeta !== "object"){
      state.__dirtyMeta = {
        dirty:false,
        lastReason:"",
        updatedAt:null
      };
    }

    if(!state.__st160 || typeof state.__st160 !== "object"){
      state.__st160 = {
        undoCount:0,
        lastValidation:"ok"
      };
    }

    return state;
  },

  validate(target=window.state){
    const errors = [];
    const warnings = [];

    if(!target || typeof target !== "object"){
      errors.push("state 不是物件");
      return {ok:false,errors,warnings};
    }

    if(!Array.isArray(target.students)){
      warnings.push("students 不是陣列");
    }

    if(!target.lessonRecords || typeof target.lessonRecords !== "object"){
      warnings.push("lessonRecords 不是物件");
    }

    if(target.classTempoNotes && !Array.isArray(target.classTempoNotes)){
      warnings.push("classTempoNotes 不是陣列");
    }

    if(Array.isArray(target.students)){
      target.students.forEach((s,idx)=>{
        if(!s || typeof s !== "object"){
          warnings.push(`students[${idx}] 不是物件`);
          return;
        }
        if(!("id" in s)) warnings.push(`students[${idx}] 缺少 id`);
        if(s.xp !== undefined && typeof s.xp !== "number"){
          const n = Number(s.xp);
          if(Number.isFinite(n)) s.xp = n;
          else warnings.push(`students[${idx}] xp 不是數字`);
        }
        if(s.points !== undefined && typeof s.points !== "number"){
          const n = Number(s.points);
          if(Number.isFinite(n)) s.points = n;
          else warnings.push(`students[${idx}] points 不是數字`);
        }
      });
    }

    return {ok:errors.length===0,errors,warnings};
  },

  repair(){
    this.ensureState();

    if(!Array.isArray(state.students)){
      state.students = [];
    }
    if(!state.lessonRecords || typeof state.lessonRecords !== "object"){
      state.lessonRecords = {};
    }
    if(!Array.isArray(state.classTempoNotes)){
      state.classTempoNotes = [];
    }

    const result = this.validate(state);
    state.__st160 = state.__st160 || {};
    state.__st160.lastValidation = result.ok ? "ok" : "error";
    state.__st160.lastWarnings = result.warnings.slice(-10);
    state.__st160.lastCheckedAt = new Date().toISOString();
    return result;
  },

  markDirty(reason="unknown"){
    this.ensureState();
    state.__dirtyMeta = state.__dirtyMeta || {};
    state.__dirtyMeta.dirty = true;
    state.__dirtyMeta.lastReason = reason;
    state.__dirtyMeta.updatedAt = new Date().toISOString();
  },

  clearDirty(){
    this.ensureState();
    state.__dirtyMeta.dirty = false;
    state.__dirtyMeta.savedAt = new Date().toISOString();
  },

  isDirty(){
    return !!(window.state && state.__dirtyMeta && state.__dirtyMeta.dirty);
  },

  pushUndo(reason="patch"){
    try{
      this.ensureState();
      const snapshot = this.clone(state);
      this.undoStack.push({
        reason,
        createdAt:new Date().toISOString(),
        state:snapshot
      });
      while(this.undoStack.length > this.maxUndo){
        this.undoStack.shift();
      }
      state.__st160 = state.__st160 || {};
      state.__st160.undoCount = this.undoStack.length;
    }catch(e){
      console.warn("ST160 pushUndo failed",e);
    }
  },

  patch(reason, updater, options={}){
    this.ensureState();
    const before = this.clone(state);

    if(!options.noUndo){
      this.undoStack.push({
        reason,
        createdAt:new Date().toISOString(),
        state:before
      });
      while(this.undoStack.length > this.maxUndo) this.undoStack.shift();
    }

    try{
      const result = updater(state);
      const validation = this.repair();
      if(!validation.ok){
        console.warn("ST160 validation failed, rolling back", validation.errors);
        replaceWholeState(before);
        return false;
      }

      this.markDirty(reason);
      if(!options.noSave){
        this.requestSave(reason);
      }
      return result === undefined ? true : result;
    }catch(e){
      console.warn("ST160 patch failed, rolling back",e);
      replaceWholeState(before);
      return false;
    }
  },

  undo(){
    if(!this.undoStack.length){
      alert("目前沒有可復原的操作");
      return false;
    }

    const last = this.undoStack.pop();
    const reverted = this.clone(last.state);
    /* 同步時間沿用目前的，雲端較新時上傳才仍會被擋下來 */
    reverted.backupMeta = this.clone(state.backupMeta);
    replaceWholeState(reverted);
    this.repair();
    this.markDirty(`undo:${last.reason}`);
    this.requestSave("undo");
    syncStatus.dirty = true;

    try{ render(); }catch(e){ console.warn("ST160 undo render failed",e); }
    showToast(`已復原：${last.reason}`);
    return true;
  },

  requestSave(reason="dirty-save"){
    this.markDirty(reason);
    if(window.ST150_SaveCore?.snapshot){
      try{ ST150_SaveCore.snapshot(`st160-${reason}`, true); }catch(e){}
    }
    try{ saveState?.(); }catch(e){}
  },

  protectSaveCore(){
    if(!window.ST150_SaveCore || window.__ST160_SAVECORE_GUARD__) return;
    window.__ST160_SAVECORE_GUARD__ = true;

    const oldCurrentPayload = ST150_SaveCore.currentPayload?.bind(ST150_SaveCore);
    if(oldCurrentPayload){
      ST150_SaveCore.currentPayload = function(reason="manual"){
        ST160_StateGuard.repair();
        return oldCurrentPayload(reason);
      };
    }

    const oldSnapshot = ST150_SaveCore.snapshot?.bind(ST150_SaveCore);
    if(oldSnapshot){
      ST150_SaveCore.snapshot = function(reason="manual", force=false){
        ST160_StateGuard.repair();
        if(!force && !ST160_StateGuard.isDirty() && reason !== "install" && !String(reason).includes("before")){
          return false;
        }
        const key = oldSnapshot(reason,force);
        if(key) ST160_StateGuard.clearDirty();
        return key;
      };
    }

    const oldRestore = ST150_SaveCore.restore?.bind(ST150_SaveCore);
    if(oldRestore){
      ST150_SaveCore.restore = async function(key){
        try{
          const snapshotKey = key || localStorage.getItem(this.latestKey);
          if(!snapshotKey){
            alert("目前沒有可還原的備份");
            return false;
          }
          const raw = await BTBackupStore.readSnapshot(snapshotKey);
          if(!raw){
            alert("找不到備份內容");
            return false;
          }
          const sandbox = JSON.parse(raw);
          const payload = {...sandbox};
          delete payload.__saveCore;
          delete payload.__textareaCache;
          const test = ST160_StateGuard.validate(payload);
          if(!test.ok){
            alert("備份資料結構不安全，已阻止還原。");
            console.warn("ST160 blocked restore",test);
            return false;
          }
          return await oldRestore(key);
        }catch(e){
          alert("備份無法解析，已阻止還原。");
          console.warn("ST160 restore sandbox failed",e);
          return false;
        }
      };
    }
  },

  protectStudentActions(){
    if(!window.ST1062_StudentActions || window.__ST160_STUDENT_ACTIONS__) return;
    window.__ST160_STUDENT_ACTIONS__ = true;

    ["addXp","addPoints"].forEach(fn=>{
      if(typeof ST1062_StudentActions[fn] !== "function") return;
      const oldFn = ST1062_StudentActions[fn].bind(ST1062_StudentActions);
      ST1062_StudentActions[fn] = function(){
        ST160_StateGuard.pushUndo(fn);
        const result = oldFn.apply(this,arguments);
        ST160_StateGuard.markDirty(fn);
        return result;
      };
    });
  },

  protectPanfluteFeedback(){
    if(typeof ST140_PanfluteFeedback === "undefined" || window.__ST160_ST140__) return;
    window.__ST160_ST140__ = true;

    ["apply","applyFeedback"].forEach(fn=>{
      if(typeof ST140_PanfluteFeedback[fn] !== "function") return;
      const oldFn = ST140_PanfluteFeedback[fn].bind(ST140_PanfluteFeedback);
      ST140_PanfluteFeedback[fn] = function(){
        ST160_StateGuard.pushUndo(`ST140.${fn}`);
        const oldSave = window.saveState;
        let result;
        try{
          window.saveState = function(){
            ST160_StateGuard.markDirty(`suppressed:${fn}`);
          };
          result = oldFn.apply(this,arguments);
        }finally{
          window.saveState = oldSave;
          ST160_StateGuard.requestSave(`ST140.${fn}`);
        }
        return result;
      };
    });
  },

  protectRawSaveState(){
    if(typeof saveState !== "function" || window.__ST160_RAW_SAVE__) return;
    window.__ST160_RAW_SAVE__ = true;

    const oldSave = saveState;
    let timer = null;

    saveState = function(){
      ST160_StateGuard.repair();
      ST160_StateGuard.markDirty("raw-saveState");
      clearTimeout(timer);
      timer = setTimeout(()=>{
        const validation = ST160_StateGuard.repair();
        if(!validation.ok){
          console.warn("ST160 blocked invalid save",validation);
          return;
        }
        try{
          oldSave.apply(this,arguments);
          ST160_StateGuard.clearDirty();
        }catch(e){
          const msg = String(e?.name || '') + ' ' + String(e?.message || e || '');
          if(!/QuotaExceeded|quota|exceeded/i.test(msg)){
            console.error("ST160 raw save failed", e);
            return;
          }
          try{ window.ST150QuotaCleanupNow?.(0); }catch(e2){}
          try{
            oldSave.apply(this,arguments);
            ST160_StateGuard.clearDirty();
            return;
          }catch(e3){}
          BTBackupStore.retryAfterFree(()=>{
            oldSave.apply(this,arguments);
            ST160_StateGuard.clearDirty();
          }, ()=>{
            console.warn("ST160 raw save failed after quota cleanup retry", e);
            if(!window.__ST160_QUOTA_ALERT_SHOWN__){
              window.__ST160_QUOTA_ALERT_SHOWN__ = true;
              alert("⚠️ 裝置儲存空間已滿，剛剛的修改可能沒有存進去！\n請立刻到「設定中心 → 備份」匯出一份備份，並清除一些舊資料或改用雲端同步。");
            }
          });
        }
      },150);
    };
  },

  panelHtml(){
    this.ensureState();
    const dirty = this.isDirty() ? "未儲存變更" : "已同步";
    const undoCount = this.undoStack.length;
    const validation = state.__st160?.lastValidation || "ok";
    return `
      <div class="st160-stateguard-panel">
        🧬 StateGuard：${dirty}｜驗證：${validation}｜可復原：${undoCount}
        <div class="st160-actions">
          <button class="st160-btn primary" onclick="ST160_StateGuard.repair(); ST160_StateGuard.requestSave('manual'); showToast('已檢查並儲存')">檢查並儲存</button>
          <button class="st160-btn" onclick="ST160_StateGuard.undo()">復原上一步</button>
          <button class="st160-btn" onclick="console.log(ST160_StateGuard.validate(state)); showToast('驗證結果已輸出到 console')">驗證資料</button>
        </div>
      </div>
    `;
  },

  injectPanel(){
    if(!window.ST131_TaskRenderer || window.__ST160_PANEL__) return;
    window.__ST160_PANEL__ = true;

    const oldRenderLeft = ST131_TaskRenderer.renderLeftFlow.bind(ST131_TaskRenderer);
    ST131_TaskRenderer.renderLeftFlow = function(){
      const out = oldRenderLeft();
      if(out.includes("st160-stateguard-panel")) return out;
      if(out.includes("st150-savecore-panel")){
        return out.replace(/(<div class="st150-savecore-panel"[\s\S]*?<\/div>\s*<\/div>)/, `$1${ST160_StateGuard.panelHtml()}`);
      }
      return out.replace("<h2>📅 今日課堂</h2>", `<h2>📅 今日課堂</h2>${ST160_StateGuard.panelHtml()}`);
    };
  },

  install(){
    if(this.installed) return;
    this.installed = true;

    this.ensureState();
    this.repair();
    this.protectSaveCore();
    this.protectStudentActions();
    this.protectPanfluteFeedback();
    this.protectRawSaveState();
    this.injectPanel();

    console.log("ST160 StateGuard installed.");
  }
};

ST160_StateGuard.install();


/* =========================================================
   V14.3 ST170 RUNTIME KERNEL
   目標：
   - 不再整棵 state deepFreeze / full clone
   - 學生變更採 structural sharing：只複製 students array + 單一 student
   - Undo 採 delta-based：只記錄該學生 xp / points / note 的 from/to
   - Save 交給 ST160 / ST150 單一通道
   ========================================================= */
(function(){
  console.log("ST170 RuntimeKernel loading...");

  const ST170_RuntimeKernel = {
    version:"14.3",
    undoStack:[],
    maxUndoDepth:20,
    isPatching:false,

    safeClone(obj){
      try{
        if(typeof structuredClone === "function") return structuredClone(obj);
      }catch(e){}
      try{ return JSON.parse(JSON.stringify(obj || {})); }
      catch(e){ return {}; }
    },

    raw(){
      if(window.__RAW_STATE__ && typeof window.__RAW_STATE__ === "object") return window.__RAW_STATE__;
      if(window.state && typeof window.state === "object") return window.state;
      window.state = {};
      return window.state;
    },

    publish(nextState, reason="publish"){
      window.__RAW_STATE__ = nextState;
      window.state = nextState;

      if(window.ST160_StateGuard){
        try{
          ST160_StateGuard.markDirty?.(`ST170.${reason}`);
        }catch(e){}
        try{
          ST160_StateGuard.requestSave?.(`ST170.${reason}`);
        }catch(e){}
      }else{
        try{ saveState?.(); }catch(e){}
      }
    },

    validate(nextState){
      if(!nextState || typeof nextState !== "object") return false;
      if(!Array.isArray(nextState.students)) return false;
      return true;
    },

    getStudentIndex(students, studentId){
      return students.findIndex(s=>String(s?.id) === String(studentId));
    },

    makeDelta(action, studentId, before, after){
      return {
        action,
        studentId:String(studentId),
        createdAt:new Date().toISOString(),
        from:{
          xp:Number(before?.xp || 0),
          points:Number(before?.points || 0),
          note:String(before?.note || before?.remark || "")
        },
        to:{
          xp:Number(after?.xp || 0),
          points:Number(after?.points || 0),
          note:String(after?.note || after?.remark || "")
        }
      };
    },

    changed(delta){
      return delta.from.xp !== delta.to.xp ||
        delta.from.points !== delta.to.points ||
        delta.from.note !== delta.to.note;
    },

    commitStudentPatch(studentId, actionName, updater){
      if(this.isPatching) return false;
      this.isPatching = true;

      try{
        const raw = this.raw();
        const students = Array.isArray(raw.students) ? raw.students : [];
        const idx = this.getStudentIndex(students, studentId);
        if(idx < 0){
          console.warn("ST170 student not found", studentId);
          return false;
        }

        const oldStudent = students[idx] || {};
        const draftStudent = {...oldStudent};

        updater(draftStudent);

        if(draftStudent.xp !== undefined) draftStudent.xp = Number(draftStudent.xp || 0);
        if(draftStudent.points !== undefined) draftStudent.points = Number(draftStudent.points || 0);

        const delta = this.makeDelta(actionName, studentId, oldStudent, draftStudent);
        if(!this.changed(delta)){
          return false;
        }

        const nextState = {...raw};
        nextState.students = [...students];
        nextState.students[idx] = draftStudent;
        nextState.__schemaVersion = nextState.__schemaVersion || "14.3";
        nextState.__lastKernelVersion = this.version;
        nextState.__lastKernelAt = new Date().toISOString();

        if(!this.validate(nextState)){
          console.warn("ST170 blocked invalid state");
          return false;
        }

        this.undoStack.push(delta);
        while(this.undoStack.length > this.maxUndoDepth) this.undoStack.shift();

        this.publish(nextState, actionName);
        this.refreshStudentTextarea(studentId, draftStudent);
        console.log("ST170 patch committed", actionName, delta);
        return true;

      }catch(e){
        console.warn("ST170 patch failed",e);
        return false;
      }finally{
        this.isPatching = false;
      }
    },

    undo(){
      if(!this.undoStack.length){
        alert("目前沒有可復原的操作");
        return false;
      }

      const delta = this.undoStack.pop();
      const raw = this.raw();
      const students = Array.isArray(raw.students) ? raw.students : [];
      const idx = this.getStudentIndex(students, delta.studentId);
      if(idx < 0) return false;

      const current = students[idx] || {};
      const reverted = {
        ...current,
        xp:delta.from.xp,
        points:delta.from.points,
        note:delta.from.note
      };

      const nextState = {...raw};
      nextState.students = [...students];
      nextState.students[idx] = reverted;
      nextState.__lastKernelVersion = this.version;
      nextState.__lastKernelAt = new Date().toISOString();

      this.publish(nextState, `undo:${delta.action}`);
      this.refreshStudentTextarea(delta.studentId, reverted);

      try{ renderStartClassMode?.(); }catch(e){}
      showToast(`已復原：${delta.action}`);
      return true;
    },

    refreshStudentTextarea(studentId, student){
      const note = String(student?.note || student?.remark || "");
      const selectors = [
        `#st106Remark_${studentId}`,
        `textarea[data-student-id="${studentId}"]`,
        `#note-${studentId}`
      ];

      selectors.forEach(sel=>{
        document.querySelectorAll(sel).forEach(el=>{
          if(el && el.tagName === "TEXTAREA"){
            el.value = note;
            try{ el.dispatchEvent(new Event("input",{bubbles:true})); }catch(e){}
          }
        });
      });

      if(window.__ST136_TEXTAREA_CACHE__) window.__ST136_TEXTAREA_CACHE__[studentId] = note;
      if(window.__ST141_TEXTAREA_CACHE__) window.__ST141_TEXTAREA_CACHE__[studentId] = note;
    },

    installStudentActionBridge(){
      if(!window.ST1062_StudentActions || window.__ST170_STUDENT_BRIDGE__) return;
      window.__ST170_STUDENT_BRIDGE__ = true;

      if(typeof ST1062_StudentActions.addXp === "function"){
        const oldAddXp = ST1062_StudentActions.addXp.bind(ST1062_StudentActions);
        ST1062_StudentActions.addXp = function(studentId,typeId,xp,text){
          const handled = ST170_RuntimeKernel.commitStudentPatch(studentId, `addXp:${typeId}`, draft=>{
            draft.xp = Number(draft.xp || 0) + Number(xp || 0);
            const note = String(draft.note || draft.remark || "");
            if(text){
              draft.note = note ? `${note} ｜ ${text}` : text;
            }
          });

          if(!handled){
            return oldAddXp(studentId,typeId,xp,text);
          }

          try{ st116RefreshFlowOnly?.(); }catch(e){}
          return true;
        };
      }

      if(typeof ST1062_StudentActions.addPoints === "function"){
        const oldAddPoints = ST1062_StudentActions.addPoints.bind(ST1062_StudentActions);
        ST1062_StudentActions.addPoints = function(studentId,points,reason){
          const handled = ST170_RuntimeKernel.commitStudentPatch(studentId, `addPoints:${reason || ""}`, draft=>{
            draft.points = Number(draft.points || 0) + Number(points || 0);
          });

          if(!handled){
            return oldAddPoints(studentId,points,reason);
          }

          try{ st116RefreshFlowOnly?.(); }catch(e){}
          return true;
        };
      }
    },

    installPanfluteBridge(){
      if(typeof ST140_PanfluteFeedback === "undefined" || window.__ST170_ST140_BRIDGE__) return;
      window.__ST170_ST140_BRIDGE__ = true;

      const apply = function(studentId,indexOrType){
        let item = null;
        if(Array.isArray(ST140_PanfluteFeedback.presets)){
          item = ST140_PanfluteFeedback.presets[indexOrType];
        }
        if(!item && ST140_PanfluteFeedback.pool){
          item = ST140_PanfluteFeedback.pool[indexOrType];
        }
        if(!item) return false;

        const xp = Number(item.xp || 0);
        const points = Number(item.points || 0);
        const text = item.text || "";
        const kind = item.kind || (xp > 0 ? "praise" : "correction");

        ST170_RuntimeKernel.commitStudentPatch(studentId, `Panflute:${indexOrType}`, draft=>{
          if(kind === "praise" && xp > 0){
            draft.xp = Number(draft.xp || 0) + xp;
          }
          if(points){
            draft.points = Number(draft.points || 0) + points;
          }
          const note = String(draft.note || draft.remark || "");
          if(text){
            draft.note = note ? `${note} ｜ ${text}` : text;
          }
        });

        try{ st116RefreshFlowOnly?.(); }catch(e){}
        return true;
      };

      ST140_PanfluteFeedback.apply = apply;
      ST140_PanfluteFeedback.applyFeedback = apply;
    },

    panelHtml(){
      return `
        <div class="st170-kernel-panel">
          🧩 RuntimeKernel：結構共享已啟用｜差量復原：${this.undoStack.length}
          <div class="st170-actions">
            <button class="st170-btn primary" onclick="ST170_RuntimeKernel.undo()">差量復原上一步</button>
            <button class="st170-btn" onclick="console.log(ST170_RuntimeKernel.undoStack); showToast('差量紀錄已輸出到 console')">查看差量</button>
          </div>
        </div>
      `;
    },

    injectPanel(){
      if(!window.ST131_TaskRenderer || window.__ST170_PANEL__) return;
      window.__ST170_PANEL__ = true;
      const oldRenderLeft = ST131_TaskRenderer.renderLeftFlow.bind(ST131_TaskRenderer);
      ST131_TaskRenderer.renderLeftFlow = function(){
        const html = oldRenderLeft();
        if(html.includes("st170-kernel-panel")) return html;
        if(html.includes("st160-stateguard-panel")){
          return html.replace(/(<div class="st160-stateguard-panel"[\s\S]*?<\/div>\s*<\/div>)/, `$1${ST170_RuntimeKernel.panelHtml()}`);
        }
        return html.replace("<h2>📅 今日課堂</h2>", `<h2>📅 今日課堂</h2>${ST170_RuntimeKernel.panelHtml()}`);
      };
    },

    install(){
      window.__RAW_STATE__ = this.raw();
      this.installStudentActionBridge();
      this.installPanfluteBridge();
      this.injectPanel();
      console.log("ST170 RuntimeKernel installed.");
    }
  };

  window.ST170_RuntimeKernel = ST170_RuntimeKernel;
  ST170_RuntimeKernel.install();
})();


/* =========================================================
   V14.4 ST180 STATIC VIEW KERNEL
   目的：
   - 不誤殺左側課堂流程 timer
   - 停用右側重複點數清洗的背景輪詢造成的閃爍
   - 快捷評語 / addXp 後只局部更新該學生卡
   - renderStartClassMode 做節流，避免背景同步連續重繪
   ========================================================= */
(function(){
  console.log("ST180 StaticViewKernel loading...");

  const ST180_StaticViewKernel = {
    version:"14.4",

    isStartMode(){
      return document.body.classList.contains("start-class-mode");
    },


    silenceLegacyCleaners(){
      /*
        不 clearInterval，避免誤殺左側流程 timer。
        改成把右側清洗器降級為「手動一次性、無 DOM 抽動」。
      */
      if(window.ST142_RightPanelFix && !window.__ST180_ST142_SILENCED__){
        window.__ST180_ST142_SILENCED__ = true;

        const oldClean = ST142_RightPanelFix.cleanDuplicatePointBlocks?.bind(ST142_RightPanelFix);
        ST142_RightPanelFix.cleanDuplicatePointBlocks = function(root=document){
          if(!ST180_StaticViewKernel.isStartMode()) return oldClean ? oldClean(root) : undefined;

          /*
            開始上課模式下，不反覆拔 DOM。
            只在 panel render 當下處理；若被背景 interval 呼叫，直接靜音。
          */
          if(root === document){
            return false;
          }
          return oldClean ? oldClean(root) : undefined;
        };

        ST142_RightPanelFix.installPanelCleaner = function(){
          console.log("ST180: ST142 interval cleaner disabled in start-class mode.");
        };
      }

      if(window.ST143_AntiFlickerCompact && !window.__ST180_ST143_SILENCED__){
        window.__ST180_ST143_SILENCED__ = true;
        const oldClean143 = ST143_AntiFlickerCompact.cleanDuplicatePointBlocks?.bind(ST143_AntiFlickerCompact);
        ST143_AntiFlickerCompact.cleanDuplicatePointBlocks = function(root=document){
          if(ST180_StaticViewKernel.isStartMode() && root === document) return false;
          return oldClean143 ? oldClean143(root) : undefined;
        };
      }
    },

    findStudentCard(studentId){
      const selectors = [
        `[data-student-id="${studentId}"]`,
        `[data-id="${studentId}"]`,
        `#student-${studentId}`,
        `.student-card[data-id="${studentId}"]`,
        `.start931-student-card[data-id="${studentId}"]`,
        `.st106-card[data-id="${studentId}"]`,
        `.st111-card[data-id="${studentId}"]`
      ];

      for(const sel of selectors){
        const el = document.querySelector(sel);
        if(el) return el;
      }

      const remark = document.getElementById(`st106Remark_${studentId}`);
      if(remark) return remark.closest(".student-card,.start931-student-card,.st106-card,.st111-card,[data-student-id],[data-id]");

      return null;
    },

    getStudent(studentId){
      const raw = window.__RAW_STATE__ || window.state || {};
      const students = Array.isArray(raw.students) ? raw.students : [];
      return students.find(s=>String(s?.id) === String(studentId));
    },

    updateStudentCard(studentId){
      const st = this.getStudent(studentId);
      if(!st) return false;

      const card = this.findStudentCard(studentId);
      if(!card) return false;

      const xp = Number(st.xp || 0);
      const points = Number(st.points || 0);
      const note = String(st.note || st.remark || "");

      const xpTargets = card.querySelectorAll(".student-xp,.xp-text,.st111-xp-value,[data-field='xp']");
      xpTargets.forEach(el=>{ el.textContent = xp; });

      const pointTargets = card.querySelectorAll(".student-points,.points-text,.st111-points-value,[data-field='points']");
      pointTargets.forEach(el=>{ el.textContent = points; });

      /*
        若舊 UI 只有一個綜合 badge，就只更新同一卡片裡的文字。
      */
      const badge = card.querySelector(".st111-xp-badge,.st106-points-display");
      if(badge && (badge.textContent.includes("XP") || badge.textContent.includes("點數"))){
        badge.textContent = `🎁 禮物點數：${points}｜✨ XP：${xp}`;
      }

      const textarea = card.querySelector(`#st106Remark_${studentId}, textarea[data-student-id="${studentId}"], #note-${studentId}, textarea`);
      if(textarea && textarea.tagName === "TEXTAREA"){
        const active = document.activeElement === textarea;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.value = note;
        if(active){
          textarea.focus();
          try{
            textarea.setSelectionRange(
              Math.min(start ?? textarea.value.length, textarea.value.length),
              Math.min(end ?? textarea.value.length, textarea.value.length)
            );
          }catch(e){}
        }
      }

      if(window.__ST136_TEXTAREA_CACHE__) window.__ST136_TEXTAREA_CACHE__[studentId] = note;
      if(window.__ST141_TEXTAREA_CACHE__) window.__ST141_TEXTAREA_CACHE__[studentId] = note;

      return true;
    },

    suppressGlobalRenderDuring(fn){
      const oldRender = window.renderStartClassMode;
      if(typeof oldRender !== "function") return fn();

      window.renderStartClassMode = function(){
        console.log("ST180: blocked global render during targeted update.");
        return true;
      };

      try{
        return fn();
      }finally{
        setTimeout(()=>{ window.renderStartClassMode = oldRender; },30);
      }
    },

    patchPanfluteFeedback(){
      if(typeof ST140_PanfluteFeedback === "undefined" || window.__ST180_ST140_PATCHED__) return;
      window.__ST180_ST140_PATCHED__ = true;

      const apply = function(studentId,indexOrType){
        return ST180_StaticViewKernel.suppressGlobalRenderDuring(()=>{
          let item = null;
          if(Array.isArray(ST140_PanfluteFeedback.presets)){
            item = ST140_PanfluteFeedback.presets[indexOrType];
          }
          if(!item && ST140_PanfluteFeedback.pool){
            item = ST140_PanfluteFeedback.pool[indexOrType];
          }
          if(!item) return false;

          if(window.ST170_RuntimeKernel?.commitStudentPatch){
            ST170_RuntimeKernel.commitStudentPatch(studentId, `Panflute:${indexOrType}`, draft=>{
              const xp = Number(item.xp || 0);
              const points = Number(item.points || 0);
              const kind = item.kind || (xp > 0 ? "praise" : "correction");

              if(kind === "praise" && xp > 0) draft.xp = Number(draft.xp || 0) + xp;
              if(points) draft.points = Number(draft.points || 0) + points;

              const note = String(draft.note || draft.remark || "");
              if(item.text){
                draft.note = note ? `${note} ｜ ${item.text}` : item.text;
              }
            });
          }

          ST180_StaticViewKernel.updateStudentCard(studentId);
          try{ st116RefreshFlowOnly?.(); }catch(e){}
          return true;
        });
      };

      ST140_PanfluteFeedback.apply = apply;
      ST140_PanfluteFeedback.applyFeedback = apply;
    },

    patchStudentActions(){
      if(!window.ST1062_StudentActions || window.__ST180_STUDENT_ACTIONS__) return;
      window.__ST180_STUDENT_ACTIONS__ = true;

      ["addXp","addPoints"].forEach(fn=>{
        if(typeof ST1062_StudentActions[fn] !== "function") return;
        const oldFn = ST1062_StudentActions[fn].bind(ST1062_StudentActions);

        ST1062_StudentActions[fn] = function(studentId){
          return ST180_StaticViewKernel.suppressGlobalRenderDuring(()=>{
            const result = oldFn.apply(this,arguments);
            ST180_StaticViewKernel.updateStudentCard(studentId);
            try{ st116RefreshFlowOnly?.(); }catch(e){}
            return result;
          });
        };
      });
    },


    panelHtml(){
      return `
        <div class="st180-viewkernel-panel">
          🧊 StaticViewKernel：右側局部更新已啟用｜背景清洗器已靜音
        </div>
      `;
    },

    injectPanel(){
      if(!window.ST131_TaskRenderer || window.__ST180_PANEL__) return;
      window.__ST180_PANEL__ = true;
      const oldRenderLeft = ST131_TaskRenderer.renderLeftFlow.bind(ST131_TaskRenderer);
      ST131_TaskRenderer.renderLeftFlow = function(){
        const html = oldRenderLeft();
        if(html.includes("st180-viewkernel-panel")) return html;
        if(html.includes("st170-kernel-panel")){
          return html.replace(/(<div class="st170-kernel-panel"[\s\S]*?<\/div>\s*<\/div>)/, `$1${ST180_StaticViewKernel.panelHtml()}`);
        }
        return html.replace("<h2>📅 今日課堂</h2>", `<h2>📅 今日課堂</h2>${ST180_StaticViewKernel.panelHtml()}`);
      };
    },

    install(){
      this.silenceLegacyCleaners();
      this.patchPanfluteFeedback();
      this.patchStudentActions();
      this.injectPanel();

      console.log("ST180 StaticViewKernel installed.");
    }
  };

  window.ST180_StaticViewKernel = ST180_StaticViewKernel;
  ST180_StaticViewKernel.install();
})();


/* =========================================================
   V14.5 ST181 VIEW REFINEMENT
   目標：
   - 強化右側學生卡定位
   - 快捷評語成功後只更新該學生卡
   - 找不到卡片時不立刻大重繪，先靜默失敗，避免跳閃
   ========================================================= */
(function(){
  console.log("ST181 ViewRefinement loading...");

  const ST181_ViewRefinement = {
    version:"14.5",

    getRawState(){
      return window.__RAW_STATE__ || window.state || {};
    },

    getStudent(studentId){
      const raw = this.getRawState();
      const students = Array.isArray(raw.students) ? raw.students : [];
      return students.find(s=>String(s?.id) === String(studentId));
    },

    findTextarea(studentId){
      const selectors = [
        `#st106Remark_${studentId}`,
        `textarea[data-student-id="${studentId}"]`,
        `#note-${studentId}`,
        `textarea[id*="${studentId}"]`
      ];
      for(const sel of selectors){
        const el = document.querySelector(sel);
        if(el) return el;
      }
      return null;
    },

    findCard(studentId){
      const directSelectors = [
        `[data-student-id="${studentId}"]`,
        `[data-id="${studentId}"]`,
        `#student-${studentId}`,
        `.student-card[data-id="${studentId}"]`,
        `.start931-student-card[data-id="${studentId}"]`,
        `.st106-card[data-id="${studentId}"]`,
        `.st111-card[data-id="${studentId}"]`
      ];

      for(const sel of directSelectors){
        const el = document.querySelector(sel);
        if(el){
          const card = el.closest?.(".student-card,.start931-student-card,.st106-card,.st111-card,[data-student-id],[data-id],section,li,article") || el;
          return card;
        }
      }

      const textarea = this.findTextarea(studentId);
      if(textarea){
        return textarea.closest(".student-card,.start931-student-card,.st106-card,.st111-card,[data-student-id],[data-id],section,li,article") || textarea.parentElement;
      }

      const candidates = Array.from(document.querySelectorAll(".student-card,.start931-student-card,.st106-card,.st111-card,section,li,article,div"));
      return candidates.find(el=>{
        const html = el.innerHTML || "";
        return html.includes(`st106Remark_${studentId}`) ||
          html.includes(`data-student-id="${studentId}"`) ||
          html.includes(`data-id="${studentId}"`) ||
          html.includes(`note-${studentId}`);
      }) || null;
    },

    updateCard(studentId){
      const student = this.getStudent(studentId);
      if(!student) return false;

      const card = this.findCard(studentId);
      if(!card) return false;

      const xp = Number(student.xp || 0);
      const points = Number(student.points || 0);
      const note = String(student.note || student.remark || "");

      const fields = [
        [".st111-xp-value,.student-xp,.xp-text,[data-field='xp']", xp],
        [".st111-points-value,.student-points,.points-text,[data-field='points']", points]
      ];

      fields.forEach(([sel,val])=>{
        card.querySelectorAll(sel).forEach(el=>{
          el.textContent = String(val);
        });
      });

      const badge = card.querySelector(".st111-xp-badge,.xp-badge,.st106-points-display") ||
        Array.from(card.querySelectorAll("span,div")).find(el=>{
          const t = el.textContent || "";
          return (t.includes("禮物點數") || t.includes("XP")) && t.length < 80;
        });

      if(badge){
        badge.textContent = `🎁 禮物點數: ${points} | XP: ${xp}`;
      }

      const textarea = this.findTextarea(studentId) || card.querySelector("textarea");
      if(textarea && textarea.tagName === "TEXTAREA"){
        const active = document.activeElement === textarea;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.value = note;
        if(active){
          textarea.focus();
          try{
            textarea.setSelectionRange(
              Math.min(start ?? note.length,note.length),
              Math.min(end ?? note.length,note.length)
            );
          }catch(e){}
        }
        try{ textarea.dispatchEvent(new Event("input",{bubbles:true})); }catch(e){}
      }

      if(window.__ST136_TEXTAREA_CACHE__) window.__ST136_TEXTAREA_CACHE__[studentId] = note;
      if(window.__ST141_TEXTAREA_CACHE__) window.__ST141_TEXTAREA_CACHE__[studentId] = note;

      return true;
    },

    commitPanflute(studentId,indexOrType){
      let item = null;
      if(window.ST140_PanfluteFeedback){
        if(Array.isArray(ST140_PanfluteFeedback.presets)){
          item = ST140_PanfluteFeedback.presets[indexOrType];
        }
        if(!item && ST140_PanfluteFeedback.pool){
          item = ST140_PanfluteFeedback.pool[indexOrType];
        }
      }
      if(!item) return false;

      if(window.ST170_RuntimeKernel?.commitStudentPatch){
        ST170_RuntimeKernel.commitStudentPatch(studentId, `Panflute:${indexOrType}`, draft=>{
          const xp = Number(item.xp || 0);
          const points = Number(item.points || 0);
          const kind = item.kind || (xp > 0 ? "praise" : "correction");

          if(kind === "praise" && xp > 0){
            draft.xp = Number(draft.xp || 0) + xp;
          }
          if(points){
            draft.points = Number(draft.points || 0) + points;
          }

          const note = String(draft.note || draft.remark || "");
          if(item.text){
            draft.note = note ? `${note} ｜ ${item.text}` : item.text;
          }
        });
      }else if(window.ST1062_StudentActions?.addXp && Number(item.xp || 0) > 0){
        ST1062_StudentActions.addXp(studentId,item.type || "feedback",Number(item.xp || 0),item.text || "");
      }

      return true;
    },

    installPanfluteBridge(){
      if(typeof ST140_PanfluteFeedback === "undefined" || window.__ST181_ST140__) return;
      window.__ST181_ST140__ = true;

      const apply = function(studentId,indexOrType){
        const oldRender = window.renderStartClassMode;
        if(typeof oldRender === "function"){
          window.renderStartClassMode = function(){
            console.log("ST181: blocked global render during panflute local update.");
            return true;
          };
        }

        try{
          ST181_ViewRefinement.commitPanflute(studentId,indexOrType);
          const ok = ST181_ViewRefinement.updateCard(studentId);

          /*
            若找不到卡片，不立即 oldRender。
            保持畫面穩定，下一次使用者切換或手動刷新時再重繪。
          */
          if(!ok){
            console.warn("ST181: student card not found, skipped global render to prevent flicker.", studentId);
          }

          try{ st116RefreshFlowOnly?.(); }catch(e){}
          return true;
        }finally{
          if(typeof oldRender === "function"){
            setTimeout(()=>{ window.renderStartClassMode = oldRender; },30);
          }
        }
      };

      ST140_PanfluteFeedback.apply = apply;
      ST140_PanfluteFeedback.applyFeedback = apply;
    },

    installStudentActionBridge(){
      if(!window.ST1062_StudentActions || window.__ST181_ACTIONS__) return;
      window.__ST181_ACTIONS__ = true;

      ["addXp","addPoints"].forEach(fn=>{
        if(typeof ST1062_StudentActions[fn] !== "function") return;
        const oldFn = ST1062_StudentActions[fn].bind(ST1062_StudentActions);

        ST1062_StudentActions[fn] = function(studentId){
          const oldRender = window.renderStartClassMode;
          if(typeof oldRender === "function"){
            window.renderStartClassMode = function(){ return true; };
          }

          try{
            const result = oldFn.apply(this,arguments);
            ST181_ViewRefinement.updateCard(studentId);
            try{ st116RefreshFlowOnly?.(); }catch(e){}
            return result;
          }finally{
            if(typeof oldRender === "function"){
              setTimeout(()=>{ window.renderStartClassMode = oldRender; },30);
            }
          }
        };
      });
    },

    install(){
      this.installPanfluteBridge();
      this.installStudentActionBridge();
      console.log("ST181 ViewRefinement installed.");
    }
  };

  window.ST181_ViewRefinement = ST181_ViewRefinement;
  ST181_ViewRefinement.install();
})();


/* =========================================================
   V14.6 ST181 CORE SYNC FIX
   目的：
   - ST181 局部 DOM 更新後，確保 state 會落地保存
   - 不呼叫右側全區 renderStartClassMode
   - 若有 Firebase / cloud sync 函式，延後非同步推送
   - 避免 st116RefreshFlowOnly 過度干擾左側 timer，只在必要時輕量呼叫
   ========================================================= */
(function(){
  console.log("ST181 CoreSyncFix v14.6 loading...");

  const ST181_CoreSyncFix = {
    version:"14.6",
    syncTimer:null,
    saveTimer:null,

    markChanged(reason){
      try{
        if(window.ST160_StateGuard?.markDirty){
          ST160_StateGuard.markDirty(reason);
        }else if(window.state){
          state.__dirtyMeta = state.__dirtyMeta || {};
          state.__dirtyMeta.dirty = true;
          state.__dirtyMeta.lastReason = reason;
          state.__dirtyMeta.updatedAt = new Date().toISOString();
        }
      }catch(e){
        console.warn("ST181 markChanged failed",e);
      }
    },

    save(reason="local-update"){
      this.markChanged(reason);

      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(()=>{
        try{
          if(window.ST150_SaveCore?.snapshot){
            ST150_SaveCore.snapshot(`st181-${reason}`, true);
          }
        }catch(e){
          console.warn("ST181 SaveCore snapshot failed",e);
        }

        try{
          if(typeof saveState === "function"){
            saveState();
          }
        }catch(e){
          console.warn("ST181 saveState failed",e);
        }
      },120);
    },

    cloudSync(reason="local-update"){
      clearTimeout(this.syncTimer);
      this.syncTimer = setTimeout(()=>{
        try{
          if(typeof firebaseUploadAll === "function"){
            console.log("ST181: firebaseUploadAll async sync",reason);
            firebaseUploadAll();
          }else if(typeof syncToCloud === "function"){
            console.log("ST181: syncToCloud async sync",reason);
            syncToCloud();
          }else if(window.ST150_SaveCore?.snapshot){
            /* 沒有雲端函式時至少保留本機 snapshot */
            ST150_SaveCore.snapshot(`st181-cloud-fallback-${reason}`, true);
          }
        }catch(e){
          console.warn("ST181 cloud sync failed",e);
        }
      },350);
    },

    afterLocalMutation(studentId,reason){
      try{
        if(window.ST181_ViewRefinement?.updateCard){
          ST181_ViewRefinement.updateCard(studentId);
        }else if(window.ST180_StaticViewKernel?.updateStudentCard){
          ST180_StaticViewKernel.updateStudentCard(studentId);
        }
      }catch(e){
        console.warn("ST181 card update failed",e);
      }

      this.save(reason);
      this.cloudSync(reason);

      /*
        左側流程只做 liveUpdate，不做 full render。
        避免干擾倒數與左側 textarea。
      */
      try{
        if(window.ST132_TaskAnimation?.liveUpdate){
          ST132_TaskAnimation.liveUpdate();
        }
      }catch(e){}
    },

    wrapPanflute(){
      if(typeof ST140_PanfluteFeedback === "undefined" || window.__ST181_V146_ST140__) return;
      window.__ST181_V146_ST140__ = true;

      const oldApply = ST140_PanfluteFeedback.apply?.bind(ST140_PanfluteFeedback);
      const oldApplyFeedback = ST140_PanfluteFeedback.applyFeedback?.bind(ST140_PanfluteFeedback);

      const safeApply = function(studentId,indexOrType){
        const oldRender = window.renderStartClassMode;
        if(typeof oldRender === "function"){
          window.renderStartClassMode = function(){
            console.log("ST181 v14.6: blocked global render during panflute sync.");
            return true;
          };
        }

        try{
          let result = false;

          /*
            優先走 ST181 的 commit + local update。
            若 ST181 不存在，才降級呼叫舊 apply。
          */
          if(window.ST181_ViewRefinement?.commitPanflute){
            result = ST181_ViewRefinement.commitPanflute(studentId,indexOrType);
            ST181_ViewRefinement.updateCard(studentId);
          }else if(oldApply){
            result = oldApply(studentId,indexOrType);
          }else if(oldApplyFeedback){
            result = oldApplyFeedback(studentId,indexOrType);
          }

          ST181_CoreSyncFix.afterLocalMutation(studentId,`panflute:${indexOrType}`);
          return result;
        }finally{
          if(typeof oldRender === "function"){
            setTimeout(()=>{ window.renderStartClassMode = oldRender; },50);
          }
        }
      };

      ST140_PanfluteFeedback.apply = safeApply;
      ST140_PanfluteFeedback.applyFeedback = safeApply;
    },

    wrapStudentActions(){
      if(!window.ST1062_StudentActions || window.__ST181_V146_ACTIONS__) return;
      window.__ST181_V146_ACTIONS__ = true;

      ["addXp","addPoints"].forEach(fn=>{
        if(typeof ST1062_StudentActions[fn] !== "function") return;
        const oldFn = ST1062_StudentActions[fn].bind(ST1062_StudentActions);

        ST1062_StudentActions[fn] = function(studentId){
          const oldRender = window.renderStartClassMode;
          if(typeof oldRender === "function"){
            window.renderStartClassMode = function(){ return true; };
          }

          try{
            const result = oldFn.apply(this,arguments);
            ST181_CoreSyncFix.afterLocalMutation(studentId,fn);
            return result;
          }finally{
            if(typeof oldRender === "function"){
              setTimeout(()=>{ window.renderStartClassMode = oldRender; },50);
            }
          }
        };
      });
    },

    install(){
      this.wrapPanflute();
      this.wrapStudentActions();
      console.log("ST181 CoreSyncFix v14.6 installed.");
    }
  };

  window.ST181_CoreSyncFix = ST181_CoreSyncFix;
  ST181_CoreSyncFix.install();
})();


/* =========================================================
   V15.0 CLEAN CORE RUNTIME
   核心規則：
   1. DataKernel：只改 state，不碰 DOM
   2. ViewRenderer：只改 DOM，不碰 state
   3. ActionLayer：只協調 patch → view → save
   4. BackgroundServices：只排程 save / snapshot / cloud sync
   ========================================================= */
(function(){
  console.log("V15 Clean Core Runtime loading...");

  const ST190_CleanCore = {
    version:"15.0",

    /* -----------------------------
       Layer 1：Data Kernel
       ----------------------------- */
    DataKernel:{
      undoStack:[],
      maxUndo:30,

      raw(){
        if(window.__RAW_STATE__ && typeof window.__RAW_STATE__ === "object") return window.__RAW_STATE__;
        if(window.state && typeof window.state === "object") return window.state;
        window.state = {};
        return window.state;
      },

      publish(nextState, reason="publish"){
        nextState.__schemaVersion = nextState.__schemaVersion || "15.0";
        nextState.__lastCleanCoreVersion = "15.0";
        nextState.__lastCleanCoreAt = new Date().toISOString();

        window.__RAW_STATE__ = nextState;
        window.state = nextState;

        if(window.ST160_StateGuard?.markDirty){
          try{ ST160_StateGuard.markDirty(`ST190.${reason}`); }catch(e){}
        }else{
          state.__dirtyMeta = state.__dirtyMeta || {};
          state.__dirtyMeta.dirty = true;
          state.__dirtyMeta.lastReason = `ST190.${reason}`;
          state.__dirtyMeta.updatedAt = new Date().toISOString();
        }
      },

      students(){
        const raw = this.raw();
        return Array.isArray(raw.students) ? raw.students : [];
      },

      findStudent(studentId){
        return this.students().find(s=>String(s?.id) === String(studentId));
      },

      studentPatch(studentId, actionName, updater){
        const raw = this.raw();
        const students = Array.isArray(raw.students) ? raw.students : [];
        const idx = students.findIndex(s=>String(s?.id) === String(studentId));
        if(idx < 0){
          console.warn("ST190 DataKernel: student not found", studentId);
          return false;
        }

        const before = students[idx] || {};
        const draft = {...before};

        try{
          updater(draft);
          if(draft.xp !== undefined) draft.xp = Number(draft.xp || 0);
          if(draft.points !== undefined) draft.points = Number(draft.points || 0);

          const delta = {
            action:actionName,
            studentId:String(studentId),
            createdAt:new Date().toISOString(),
            from:{
              xp:Number(before.xp || 0),
              points:Number(before.points || 0),
              note:String(before.note || before.remark || "")
            },
            to:{
              xp:Number(draft.xp || 0),
              points:Number(draft.points || 0),
              note:String(draft.note || draft.remark || "")
            }
          };

          const changed = delta.from.xp !== delta.to.xp ||
            delta.from.points !== delta.to.points ||
            delta.from.note !== delta.to.note;

          if(!changed) return false;

          const nextState = {...raw};
          nextState.students = [...students];
          nextState.students[idx] = draft;

          this.undoStack.push(delta);
          while(this.undoStack.length > this.maxUndo) this.undoStack.shift();

          this.publish(nextState, actionName);
          return {student:draft,delta};
        }catch(e){
          console.warn("ST190 DataKernel patch failed",e);
          return false;
        }
      },

      undo(){
        const delta = this.undoStack.pop();
        if(!delta){
          alert("目前沒有可復原的操作");
          return false;
        }

        const raw = this.raw();
        const students = Array.isArray(raw.students) ? raw.students : [];
        const idx = students.findIndex(s=>String(s?.id) === String(delta.studentId));
        if(idx < 0) return false;

        const current = students[idx] || {};
        const reverted = {
          ...current,
          xp:delta.from.xp,
          points:delta.from.points,
          note:delta.from.note
        };

        const nextState = {...raw};
        nextState.students = [...students];
        nextState.students[idx] = reverted;

        this.publish(nextState, `undo:${delta.action}`);
        return {student:reverted,delta};
      }
    },

    /* -----------------------------
       Layer 2：View Renderer
       ----------------------------- */
    ViewRenderer:{
      findTextarea(studentId){
        const selectors = [
          `#st106Remark_${studentId}`,
          `textarea[data-student-id="${studentId}"]`,
          `#note-${studentId}`,
          `textarea[id*="${studentId}"]`
        ];
        for(const sel of selectors){
          const el = document.querySelector(sel);
          if(el) return el;
        }
        return null;
      },

      findCard(studentId){
        const selectors = [
          `[data-student-id="${studentId}"]`,
          `[data-id="${studentId}"]`,
          `#student-${studentId}`,
          `.student-card[data-id="${studentId}"]`,
          `.start931-student-card[data-id="${studentId}"]`,
          `.st106-card[data-id="${studentId}"]`,
          `.st111-card[data-id="${studentId}"]`
        ];

        for(const sel of selectors){
          const el = document.querySelector(sel);
          if(el){
            return el.closest?.(".student-card,.start931-student-card,.st106-card,.st111-card,[data-student-id],[data-id],section,li,article") || el;
          }
        }

        const textarea = this.findTextarea(studentId);
        if(textarea){
          return textarea.closest(".student-card,.start931-student-card,.st106-card,.st111-card,[data-student-id],[data-id],section,li,article") || textarea.parentElement;
        }

        return null;
      },

      updateStudent(studentId, student){
        const st = student || ST190_CleanCore.DataKernel.findStudent(studentId);
        if(!st) return false;

        const card = this.findCard(studentId);
        if(!card) return false;

        const xp = Number(st.xp || 0);
        const points = Number(st.points || 0);
        const note = String(st.note || st.remark || "");

        card.querySelectorAll(".st111-xp-value,.student-xp,.xp-text,[data-field='xp']").forEach(el=>{
          el.textContent = String(xp);
        });
        card.querySelectorAll(".st111-points-value,.student-points,.points-text,[data-field='points']").forEach(el=>{
          el.textContent = String(points);
        });

        let badge = card.querySelector(".st111-xp-badge,.xp-badge,.st106-points-display");
        if(!badge){
          badge = Array.from(card.querySelectorAll("span,div,p")).find(el=>{
            const t = el.textContent || "";
            return (t.includes("XP") || t.includes("🎁") || t.includes("點數")) && t.length < 100;
          });
        }
        if(badge){
          badge.textContent = `🎁 禮物點數: ${points} | XP: ${xp}`;
        }

        const textarea = this.findTextarea(studentId) || card.querySelector("textarea");
        if(textarea && textarea.tagName === "TEXTAREA"){
          const active = document.activeElement === textarea;
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          textarea.value = note;

          if(active){
            textarea.focus();
            try{
              textarea.setSelectionRange(
                Math.min(start ?? note.length,note.length),
                Math.min(end ?? note.length,note.length)
              );
            }catch(e){}
          }

          try{ textarea.dispatchEvent(new Event("input",{bubbles:true})); }catch(e){}
        }

        if(window.__ST136_TEXTAREA_CACHE__) window.__ST136_TEXTAREA_CACHE__[studentId] = note;
        if(window.__ST141_TEXTAREA_CACHE__) window.__ST141_TEXTAREA_CACHE__[studentId] = note;

        return true;
      },

      updateFlowOnly(){
        try{
          if(window.ST132_TaskAnimation?.liveUpdate){
            return ST132_TaskAnimation.liveUpdate();
          }
        }catch(e){}
        return true;
      }
    },

    /* -----------------------------
       Layer 3：Action Layer
       ----------------------------- */
    ActionLayer:{
      feedbackItem(indexOrType){
        if(typeof ST140_PanfluteFeedback === "undefined") return null;
        if(Array.isArray(ST140_PanfluteFeedback.presets)){
          const item = ST140_PanfluteFeedback.presets[indexOrType];
          if(item) return item;
        }
        if(ST140_PanfluteFeedback.pool){
          return ST140_PanfluteFeedback.pool[indexOrType] || null;
        }
        return null;
      },

      runStudentMutation(studentId, actionName, updater){
        return ST190_CleanCore.BackgroundServices.suppressGlobalRender(()=>{
          const result = ST190_CleanCore.DataKernel.studentPatch(studentId,actionName,updater);
          if(result && result.student){
            ST190_CleanCore.ViewRenderer.updateStudent(studentId,result.student);
            ST190_CleanCore.ViewRenderer.updateFlowOnly();
            ST190_CleanCore.BackgroundServices.queueSave(actionName);
            ST190_CleanCore.BackgroundServices.queueCloud(actionName);
          }
          return result;
        });
      },

      addXp(studentId,typeId,xp,text){
        return this.runStudentMutation(studentId,`addXp:${typeId}`,draft=>{
          draft.xp = Number(draft.xp || 0) + Number(xp || 0);
          if(text){
            const note = String(draft.note || draft.remark || "");
            draft.note = note ? `${note} ｜ ${text}` : text;
          }
        });
      },

      addPoints(studentId,points,reason){
        return this.runStudentMutation(studentId,`addPoints:${reason || ""}`,draft=>{
          draft.points = Number(draft.points || 0) + Number(points || 0);
        });
      },

      panflute(studentId,indexOrType){
        const item = this.feedbackItem(indexOrType);
        if(!item) return false;

        return this.runStudentMutation(studentId,`panflute:${indexOrType}`,draft=>{
          const xp = Number(item.xp || 0);
          const points = Number(item.points || 0);
          const kind = item.kind || (xp > 0 ? "praise" : "correction");

          if(kind === "praise" && xp > 0){
            draft.xp = Number(draft.xp || 0) + xp;
          }
          if(points){
            draft.points = Number(draft.points || 0) + points;
          }

          if(item.text){
            const note = String(draft.note || draft.remark || "");
            draft.note = note ? `${note} ｜ ${item.text}` : item.text;
          }
        });
      },

      undo(){
        const result = ST190_CleanCore.DataKernel.undo();
        if(result && result.student){
          ST190_CleanCore.ViewRenderer.updateStudent(result.delta.studentId,result.student);
          ST190_CleanCore.BackgroundServices.queueSave("undo");
          ST190_CleanCore.BackgroundServices.queueCloud("undo");
          showToast(`已復原：${result.delta.action}`);
          return true;
        }
        return false;
      }
    },

    /* -----------------------------
       Layer 4：Background Services
       ----------------------------- */
    BackgroundServices:{
      saveTimer:null,
      cloudTimer:null,

      suppressGlobalRender(fn){
        const oldRender = window.renderStartClassMode;
        if(typeof oldRender === "function"){
          window.renderStartClassMode = function(){
            console.log("ST190: blocked global render during clean-core local action.");
            return true;
          };
        }

        try{
          return fn();
        }finally{
          if(typeof oldRender === "function"){
            setTimeout(()=>{ window.renderStartClassMode = oldRender; },50);
          }
        }
      },

      queueSave(reason="clean-core"){
        clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(()=>{
          try{
            if(window.ST150_SaveCore?.snapshot){
              ST150_SaveCore.snapshot(`st190-${reason}`, true);
            }
          }catch(e){ console.warn("ST190 snapshot failed",e); }

          try{
            if(window.ST160_StateGuard?.requestSave){
              ST160_StateGuard.requestSave(`st190-${reason}`);
            }else if(typeof saveState === "function"){
              saveState();
            }
          }catch(e){ console.warn("ST190 save failed",e); }
        },150);
      },

      queueCloud(reason="clean-core"){
        clearTimeout(this.cloudTimer);
        this.cloudTimer = setTimeout(()=>{
          try{
            if(typeof firebaseUploadAll === "function"){
              firebaseUploadAll();
            }else if(typeof syncToCloud === "function"){
              syncToCloud();
            }
          }catch(e){
            console.warn("ST190 cloud sync failed",e);
          }
        },500);
      }
    },

    patchLegacyEntrypoints(){
      if(typeof ST140_PanfluteFeedback !== "undefined"){
        ST140_PanfluteFeedback.apply = function(studentId,indexOrType){
          return ST190_CleanCore.ActionLayer.panflute(studentId,indexOrType);
        };
        ST140_PanfluteFeedback.applyFeedback = function(studentId,indexOrType){
          return ST190_CleanCore.ActionLayer.panflute(studentId,indexOrType);
        };
      }

      if(window.ST1062_StudentActions){
        ST1062_StudentActions.addXp = function(studentId,typeId,xp,text){
          return ST190_CleanCore.ActionLayer.addXp(studentId,typeId,xp,text);
        };
        ST1062_StudentActions.addPoints = function(studentId,points,reason){
          return ST190_CleanCore.ActionLayer.addPoints(studentId,points,reason);
        };
      }
    },

    panelHtml(){
      return `
        <div class="st190-clean-core-panel">
          🧠 Clean Core Runtime：Data / View / Action / Background 已分層
          <div class="st190-clean-core-actions">
            <button class="st190-btn primary" onclick="ST190_CleanCore.ActionLayer.undo()">Clean Undo</button>
            <button class="st190-btn" onclick="console.log(ST190_CleanCore.DataKernel.undoStack); showToast('Clean Core undo stack 已輸出到 console')">查看 Undo</button>
          </div>
        </div>
      `;
    },

    injectPanel(){
      if(!window.ST131_TaskRenderer || window.__ST190_PANEL__) return;
      window.__ST190_PANEL__ = true;
      const oldRenderLeft = ST131_TaskRenderer.renderLeftFlow.bind(ST131_TaskRenderer);
      ST131_TaskRenderer.renderLeftFlow = function(){
        const html = oldRenderLeft();
        if(html.includes("st190-clean-core-panel")) return html;
        if(html.includes("st180-viewkernel-panel")){
          return html.replace(/(<div class="st180-viewkernel-panel"[\s\S]*?<\/div>)/, `$1${ST190_CleanCore.panelHtml()}`);
        }
        return html.replace("<h2>📅 今日課堂</h2>", `<h2>📅 今日課堂</h2>${ST190_CleanCore.panelHtml()}`);
      };
    },

    install(){
      window.__RAW_STATE__ = this.DataKernel.raw();
      this.patchLegacyEntrypoints();
      this.injectPanel();
      console.log("V15 Clean Core Runtime installed.");
    }
  };

  window.ST190_CleanCore = ST190_CleanCore;
  ST190_CleanCore.install();
})();

