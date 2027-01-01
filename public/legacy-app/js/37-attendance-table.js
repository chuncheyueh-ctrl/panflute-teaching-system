/* =========================================================
   2026-12-08 出席表重新設計
   - 點空白格＝打勾出席；點有狀態的格子（或還沒到的日期）跳出小選單：出席／假／病／遲／缺／清除
   - 點日期標題：全班到齊（還沒點的都打勾）、設成放假、刪除這個日期（2026-12-11；考試標記一起拿掉）
   - 放假日（國定假日、颱風假、學校活動、補假、老師請假…）整欄直排顯示原因，不用再把日期刪掉
     放假可以只套這班、整間學校、或那天所有課；學校／全部的假只出現在這班平常上課的星期幾
   - 出席率＝（出席＋遲到）÷ 已點名次數（還沒上的課不算）；2026-12-11 遲到也是有來，出席人數、出席率都算進去
   - 2026-12-11 考試日：點日期標題 →「📝 標成考試日」，填考試名稱；那一欄標「考」（state.examDays[學期|班級] = {日期: 名稱}）
   - 2026-12-11 補課／加課的那一欄日期下面標「補」：用「＋ 加這天」加的，或不是課表上的星期幾（有排課表才判斷）
   - 今天那一欄標色，打開時自動捲到今天
   - 2026-12-11 上方的日期設定欄＋日期清單換成「📅 行事曆」月曆（見下面「行事曆」），可以寫記事；有記事的日期在出席表標 📌
   - 2026-12-11 行事曆可以切「這班／這所學校／全部學校」：多班時每格列出那天哪些班上課（學校顏色）、補、考、放假、記事，點一天可以切到那班
   - 2026-12-11 行事曆「📥 匯入國定假日」（人事總處辦公日曆表）；記事可設「前幾天提醒」，上課介面最上面出現提醒列
   資料：state.classHolidays = [{id,date,reason,note,scope:"class"|"school"|"all",schoolId,classId,exceptClassIds:[]}]
   放假日不會出現在 getClassDates()（跟以前刪掉日期一樣，課綱週次照舊計算）；
   那天這班已經有點名紀錄的話，點名紀錄優先、仍當作上課日。
   ========================================================= */

const ATT_HOLIDAY_REASONS = [
  {v:"國定假日", scope:"all"},
  {v:"颱風假", scope:"school"},
  {v:"學校活動", scope:"school"},
  {v:"補假", scope:"school"},
  {v:"老師請假", scope:"all"},
  {v:"其他", scope:"class"}
];
const ATT_STATUS_MENU = [["present","✓ 出席"],["leave","假"],["sick","病"],["late","遲"],["absent","缺"]];
let attDatesOpen = false;
let attLastScroll = {key:"", left:0};

function attHolidayList(){
  if(!Array.isArray(state.classHolidays)) state.classHolidays = [];
  return state.classHolidays;
}
function attClassSchoolId(classId){ return findById(state.classes || [], classId)?.schoolId || ""; }
function attHolidayCovers(h, classId){
  if(!h || !classId) return false;
  if((h.exceptClassIds || []).includes(classId)) return false;
  if(h.scope === "all") return true;
  if(h.scope === "school") return !!h.schoolId && h.schoolId === attClassSchoolId(classId);
  return h.classId === classId;
}
/* 這天這班有放假嗎（不看星期幾；給 getClassDates 過濾用） */
function attHolidayOn(classId, date){
  const list = state.classHolidays;
  if(!Array.isArray(list) || !list.length) return null;
  return list.find(h => h.date === date && attHolidayCovers(h, classId)) || null;
}
function attHasAttendance(classId, date){
  return (state.attendance || []).some(a => a.classId === classId && a.date === date && a.status);
}
function attTermRange(termId){
  const [y, t] = String(termId || currentAcademicTermId()).split("-").map(Number);
  const g = (Number(y) || 0) + 1911;
  return t === 2 ? [`${g+1}-02-01`, `${g+1}-07-31`] : [`${g}-08-01`, `${g+1}-01-31`];
}
function attWeekday(date){ const d = new Date(date + "T00:00:00"); return isNaN(d.getTime()) ? -1 : d.getDay(); }
function attClassWeekdays(termId, classId, dates){
  const set = new Set((dates || []).map(attWeekday));
  try{ ensureClassSchedule().forEach(e => { if(e && e.active !== false && e.classId === classId) set.add(Number(e.dayOfWeek)); }); }catch(e){}
  set.delete(-1);
  return set;
}
/* 出席表要顯示的放假日：在這學期內、套用到這班、而且是這班會上課的星期幾（只套這班的假一律顯示） */
function attHolidaysFor(termId, classId, dates){
  const [from, to] = attTermRange(termId);
  const days = attClassWeekdays(termId, classId, dates);
  const seen = new Set();
  return attHolidayList()
    .filter(h => h.date >= from && h.date <= to && attHolidayCovers(h, classId))
    .filter(h => h.scope === "class" || days.has(attWeekday(h.date)))
    .filter(h => !attHasAttendance(classId, h.date))
    .filter(h => !seen.has(h.date) && seen.add(h.date));
}
function attHolidayLabel(h){ return h ? (h.note ? `${h.reason}・${h.note}` : h.reason) : ""; }
function attScopeText(h){
  if(!h) return "";
  if(h.scope === "all") return "那天所有課";
  if(h.scope === "school") return `${schoolName(h.schoolId)}全部班級`;
  return `只有${className(h.classId)}`;
}

/* ---------- 小選單 ---------- */
function attClosePop(){
  document.getElementById("attPop")?.remove();
  document.getElementById("attModal")?.remove();
  document.removeEventListener("pointerdown", attPopOutside, true);
}
function attPopOutside(ev){
  const p = document.getElementById("attPop");
  if(p && !p.contains(ev.target)) attClosePop();
}
function attOpenPop(anchor, html){
  attClosePop();
  const p = document.createElement("div");
  p.id = "attPop";
  p.className = "att-pop";
  p.innerHTML = html;
  document.body.appendChild(p);
  const r = anchor.getBoundingClientRect();
  const w = p.offsetWidth, h = p.offsetHeight;
  let left = Math.min(Math.max(8, r.left + r.width/2 - w/2), window.innerWidth - w - 8);
  let top = r.bottom + 6;
  if(top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  p.style.left = left + "px";
  p.style.top = top + "px";
  setTimeout(() => document.addEventListener("pointerdown", attPopOutside, true), 0);
}

/* ---------- 點名格 ---------- */
function attCellTap(btn, studentId, date){
  const cid = classContext.classId;
  const status = attendanceStatus(studentId, cid, date);
  if(!status && date <= today()){ attClosePop(); setAttendance(studentId, cid, date, "present"); return; }
  const name = findById(state.students, studentId)?.name || "";
  attOpenPop(btn, `
    <div class="att-pop-title">${escapeHtml(name)}｜${escapeHtml(date.slice(5))}</div>
    <div class="att-pop-row">
      ${ATT_STATUS_MENU.map(([v, label]) => `<button class="att-pop-btn ${statusClass(v)} ${status===v?"on":""}" onclick="attSetCell('${studentId}','${date}','${v}')">${label}</button>`).join("")}
      ${status ? `<button class="att-pop-btn att-pop-clear" onclick="attSetCell('${studentId}','${date}','')">清除</button>` : ""}
    </div>`);
}
function attSetCell(studentId, date, status){
  attClosePop();
  const cid = classContext.classId;
  if(status){ if(attendanceStatus(studentId, cid, date) !== status) setAttendance(studentId, cid, date, status); return; }
  attClearCell(studentId, cid, date);
}
function attClearCell(studentId, classId, date){
  const ex = state.attendance.find(a => a.studentId === studentId && a.classId === classId && a.date === date);
  if(!ex) return;
  if(ex.status === "present"){
    const rollback = ex.pointValue || Number(state.settings.attendPoint || 0);
    state.points[studentId] = (Number(state.points[studentId]) || 0) - rollback;
    state.pointLogs.push({id:makeId(), studentId, amount:-rollback, reason:"取消出席", date:new Date().toISOString()});
  }
  state.attendance = state.attendance.filter(a => a !== ex);
  try{ markDirty("出席資料"); }catch(e){}
  saveState();
  render();
}

/* ---------- 日期標題 ---------- */
function attHeadTap(btn, date){
  const cid = classContext.classId;
  const students = attExpected(cid, date, attCurrentStudents);
  const unset = students.filter(s => !attendanceStatus(s.id, cid, date)).length;
  const future = date > today();
  const ex = attExamName(classContext.termId, cid, date);
  attOpenPop(btn, `
    <div class="att-pop-title">${escapeHtml(date)}（星期${SCHEDULE_WEEKDAY_NAMES[attWeekday(date)] || ""}）${(() => { const mv = attMoveTo(classContext.termId, cid, date); return mv ? `<div class="att-pop-sub">調課（原本 ${escapeHtml(attMd(mv.from))}）</div>` : ""; })()}${ex ? `<div class="att-pop-exam">📝 ${escapeHtml(ex)}</div>` : ""}</div>
    <div class="att-pop-col">
      ${unset && !future ? `<button class="att-pop-btn status-present" onclick="attAllPresent('${date}')">✓ 全班到齊（${unset} 人還沒點）</button>` : ""}
      ${!unset ? `<div class="small-muted">這天全班都點過名了</div>` : ""}
      ${future && unset ? `<div class="small-muted">還沒到這天，可以先點個別學生記請假</div>` : ""}
      <button class="att-pop-btn att-pop-exam-btn" onclick="attSetExamDay('${date}')">📝 ${ex ? "改考試名稱" : "標成考試日"}</button>
      ${ex ? `<button class="att-pop-btn" onclick="attClearExamDay('${date}')">取消考試日</button>` : ""}
      ${attNotesPopHtml(cid, date)}
      <button class="att-pop-btn att-pop-hol" onclick="attHolidayDialog('${date}')">🏖 這天放假…</button>
      ${attMoveBtnsHtml(classContext.termId, cid, date, true)}
      <button class="att-pop-btn att-pop-clear" onclick="attCalRemoveDate('${date}')">🗑 刪除這個日期</button>
      <button class="att-pop-btn att-pop-trim" onclick="attTrimAfterDialog('${date}')">✂️ 刪除這天以後的日期</button>
    </div>`);
}
function attAllPresent(date){
  attClosePop();
  const cid = classContext.classId;
  const list = attExpected(cid, date, attCurrentStudents).filter(s => !attendanceStatus(s.id, cid, date));
  list.forEach(s => setAttendance(s.id, cid, date, "present", {noRender:true}));
  render();
  try{ showToast(`✓ ${date.slice(5)} 全班到齊（${list.length} 人打勾）`); }catch(e){}
}

/* ---------- 放假 ---------- */
/* 考試日 */
function attExamDays(termId, classId){
  if(!state.examDays || typeof state.examDays !== "object") state.examDays = {};
  return state.examDays[classDateKey(termId, classId)] || {};
}
function attExamName(termId, classId, date){ return attExamDays(termId, classId)[date] || ""; }
function attSetExamDay(date){
  attClosePop();
  const tid = classContext.termId, cid = classContext.classId;
  const used = new Set(Object.values(attExamDays(tid, cid)));
  const schoolId = findById(state.classes, cid)?.schoolId;
  const next = (state.scoreExams || []).filter(e => e && e.termId === tid && e.schoolId === schoolId).sort((a,b) => (a.order||0) - (b.order||0)).map(e => e.name).find(n => !used.has(n));
  const name = prompt(`${Number(date.slice(5,7))}/${Number(date.slice(8,10))} 考什麼？（例如：第一次期中考、術科考）`, attExamName(tid, cid, date) || next || "考試");
  if(name === null) return;
  const v = String(name).trim() || "考試";
  const key = classDateKey(tid, cid);
  state.examDays = state.examDays || {};
  state.examDays[key] = {...attExamDays(tid, cid), [date]: v};
  if(!getClassDates(tid, cid).includes(date)) addClassDate(tid, cid, date);   /* 考試那天也是上課日 */
  saveState();
  try{ markDirty("考試日"); }catch(e){}
  render();
  try{ showToast(`📝 ${date.slice(5)} 標成考試日：${v}`); }catch(e){}
}
function attClearExamDay(date){
  attClosePop();
  const tid = classContext.termId, cid = classContext.classId, key = classDateKey(tid, cid);
  const m = {...attExamDays(tid, cid)}; delete m[date];
  state.examDays[key] = m;
  saveState();
  try{ markDirty("考試日"); }catch(e){}
  render();
}
/* 個別上課的班：這天該來的學生（一般班＝全部） */
function attExpected(classId, date, students){ return (students || []).filter(s => studentExpectedOn(classId, s.id, date)); }
/* 遲到也是有來上課 */
function attIsAttended(st){ return st === "present" || st === "late"; }
/* 這天是補課／加課嗎：用「＋ 加這天」加的，或這班有排課表、但那天不是課表上的星期幾 */
function attIsMakeup(termId, classId, date){
  if(attMoveTo(termId, classId, date)) return false;   /* 調課搬過來的那天標「調」，不算補課 */
  if((state.makeupDates?.[classDateKey(termId, classId)] || []).includes(date)) return true;
  let days = [];
  let any = false;
  try{ const all = ensureClassSchedule().filter(e => e && e.active !== false && e.classId === classId); any = all.length > 0; days = all.filter(e => scheduleOn(e, date)).map(e => Number(e.dayOfWeek)); }catch(e){}
  return any && !days.includes(attWeekday(date));
}
/* 2026-12-11 補課／加課：自己選日期加進上課日（以前只能加最上方「日期」那天） */
function attAddExtraDate(date){
  const cid = classContext.classId, tid = classContext.termId;
  if(!date || !cid) return showToast("先選日期", {icon:"📅 "});
  const md = `${Number(date.slice(5,7))}/${Number(date.slice(8,10))}`;
  if(getClassDates(tid, cid).includes(date)) return showToast(`${md} 已經在上課日期裡了`, {icon:"📅 "});
  addClassDate(tid, cid, date);
  if(!getClassDates(tid, cid).includes(date)) return showToast(`${md} 設成放假了，要先在那天取消放假`, {icon:"🏖 "});
  const key = classDateKey(tid, cid);
  if(!state.makeupDates || typeof state.makeupDates !== "object") state.makeupDates = {};
  state.makeupDates[key] = [...new Set([...(state.makeupDates[key] || []), date])].sort();
  saveState();
  render();
  try{ markDirty("補課日期"); }catch(e){}
  showToast(`已加入 ${md}，出席表多了那一欄`, {icon:"✅ "});
}
/* ---------- 2027-01-01 調課：把一堂課搬到別天（原本那天拿掉、新的那天加進來，記得是從哪天調過來的） ----------
   state.classMoves[classDateKey] = [{id, from, to, at, exam, noteIds}] */
function attMoves(termId, classId){
  if(!state.classMoves || typeof state.classMoves !== "object") state.classMoves = {};
  const list = state.classMoves[classDateKey(termId, classId)];
  return Array.isArray(list) ? list : [];
}
function attMoveTo(termId, classId, date){ return attMoves(termId, classId).find(m => m && m.to === date) || null; }
function attMoveFrom(termId, classId, date){ return attMoves(termId, classId).find(m => m && m.from === date) || null; }
/* 這班這天能不能調（給預覽用）：回傳不能調的原因，可以調就回傳空字串 */
function attMoveProblem(termId, classId, from, to){
  const [a, b] = attTermRange(termId);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(to || "")) return "先選新的日期";
  if(to === from) return "新的日期跟原本一樣";
  if(to < a || to > b) return "新的日期要在這學期裡";
  if(attHasAttendance(classId, from)) return `${attMd(from)} 已經點過名，不能調`;
  const dates = getClassDates(termId, classId);
  if(!dates.includes(from)) return `${attMd(from)} 沒有課`;
  if(dates.includes(to)) return `${attMd(to)} 已經有課`;
  if(attHolidayOn(classId, to)) return `${attMd(to)} 放假`;
  return "";
}
function attDateHide(termId, classId, date){
  const key = classDateKey(termId, classId);
  if(!state.classDateLists) state.classDateLists = {};
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  state.classDateLists[key] = (state.classDateLists[key] || []).filter(d => d !== date);
  state.hiddenDateLists[key] = [...new Set([...(state.hiddenDateLists[key] || []), date])];
  if(state.makeupDates?.[key]) state.makeupDates[key] = state.makeupDates[key].filter(d => d !== date);
}
function attDateShow(termId, classId, date){
  const key = classDateKey(termId, classId);
  if(!state.classDateLists) state.classDateLists = {};
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  state.hiddenDateLists[key] = (state.hiddenDateLists[key] || []).filter(d => d !== date);
  state.classDateLists[key] = [...new Set([...(state.classDateLists[key] || []), date])].sort();
}
/* 真的搬：考試日、只有這班的記事照選項一起搬 */
function attDoMove(termId, classId, from, to, opt){
  const key = classDateKey(termId, classId);
  const prev = attMoveTo(termId, classId, from);   /* 已經是調過來的那天又再調：接著改那一筆，原本那天不變 */
  attDateHide(termId, classId, from);
  attDateShow(termId, classId, to);
  let exam = "";
  if(opt?.exam && state.examDays?.[key]?.[from]){
    const e = {...state.examDays[key]}; exam = e[from]; e[to] = exam; delete e[from]; state.examDays[key] = e;
  }
  const noteIds = [];
  if(opt?.notes) attNotesList().forEach(n => { if(n && n.scope !== "all" && n.classId === classId && n.date === from){ n.date = to; noteIds.push(n.id); } });
  if(prev){
    prev.to = to;
    if(exam) prev.exam = exam;
    prev.noteIds = [...new Set([...(prev.noteIds || []), ...noteIds])];
  }else{
    if(!Array.isArray(state.classMoves[key])) state.classMoves[key] = [];
    state.classMoves[key].push({id:makeId(), from, to, at:new Date().toISOString(), exam, noteIds});
  }
  if(classId === classContext.classId && classContext.date === from) classContext.date = to;
}
function attMoveClasses(scope, from){
  const tid = classContext.termId, cid = classContext.classId, sid = attClassSchoolId(cid);
  if(scope !== "school") return activeClasses().filter(c => c.id === cid);
  return activeClasses().filter(c => c.schoolId === sid && (c.id === cid || getClassDates(tid, c.id).includes(from)));
}
function attMoveDialog(from){
  attClosePop();
  const tid = classContext.termId, cid = classContext.classId, sid = attClassSchoolId(cid);
  const others = activeClasses().filter(c => c.schoolId === sid && c.id !== cid && getClassDates(tid, c.id).includes(from)).length;
  const ex = attExamName(tid, cid, from);
  const nNotes = attNotesList().filter(n => n && n.scope !== "all" && n.classId === cid && n.date === from).length;
  const m = document.createElement("div");
  m.id = "attModal";
  m.className = "att-modal";
  m.innerHTML = `
    <div class="att-modal-box" role="dialog" aria-label="調課">
      <h3>🔁 把 ${escapeHtml(attMd(from))}（星期${SCHEDULE_WEEKDAY_NAMES[attWeekday(from)] || ""}）的課調到別天</h3>
      <div class="small-muted">原本那天會從出席表拿掉，新的那天加進來並標「調」。之後可以「↩️ 取消調課」改回來。</div>
      <label class="att-move-date">調到 <input id="attMoveTo" type="date" value=""></label>
      ${others ? `<div class="att-remind-opts att-move-scope" role="radiogroup">
        <label><input type="radio" name="attMoveScope" value="class" checked> 只有這班</label>
        <label><input type="radio" name="attMoveScope" value="school"> ${escapeHtml(schoolName(sid))}這天的所有班（${others + 1} 班）</label>
      </div>` : ""}
      ${ex || nNotes ? `<div class="att-move-opts">
        ${ex ? `<label><input type="checkbox" id="attMoveExam" checked> 📝 考試日（${escapeHtml(ex)}）一起搬過去</label>` : ""}
        ${nNotes ? `<label><input type="checkbox" id="attMoveNotes" checked> 📌 這班這天的記事（${nNotes} 則）一起搬過去</label>` : ""}
      </div>` : ""}
      <div class="att-move-list"></div>
      <div class="att-modal-actions">
        <button class="btn ghost" onclick="attClosePop()">取消</button>
        <button class="btn primary" onclick="attMoveGo('${from}')">調課</button>
      </div>
    </div>`;
  const redo = () => {
    const to = m.querySelector("#attMoveTo").value;
    const scope = m.querySelector('input[name="attMoveScope"]:checked')?.value || "class";
    const rows = attMoveClasses(scope, from).map(c => ({c, p:attMoveProblem(tid, c.id, from, to)}));
    const okN = rows.filter(r => !r.p).length;
    m.querySelector(".att-move-list").innerHTML = to ? rows.map(r => `<div class="att-trim-row ${r.p ? "is-skip" : ""}"><b>${escapeHtml(r.c.name)}</b>${r.p ? `<span class="att-move-bad">${escapeHtml(r.p)}</span>` : `${escapeHtml(attMd(from))} → ${escapeHtml(attMd(to))}（星期${SCHEDULE_WEEKDAY_NAMES[attWeekday(to)] || ""}）`}</div>`).join("") : "";
    const b = m.querySelector(".att-modal-actions .btn.primary");
    b.disabled = !okN; b.textContent = !to ? "調課" : okN ? (rows.length > 1 ? `調 ${okN} 班` : "調課") : "不能調";
  };
  m.addEventListener("change", redo);
  m.addEventListener("input", redo);
  m.addEventListener("pointerdown", ev => { if(ev.target === m) attClosePop(); });
  document.body.appendChild(m);
  redo();
}
function attMoveGo(from){
  const m = document.getElementById("attModal");
  if(!m) return;
  const tid = classContext.termId;
  const to = m.querySelector("#attMoveTo").value;
  const scope = m.querySelector('input[name="attMoveScope"]:checked')?.value || "class";
  const opt = {exam:m.querySelector("#attMoveExam")?.checked !== false, notes:m.querySelector("#attMoveNotes")?.checked !== false};
  const list = attMoveClasses(scope, from).filter(c => !attMoveProblem(tid, c.id, from, to));
  attClosePop();
  if(!list.length) return;
  list.forEach(c => attDoMove(tid, c.id, from, to, c.id === classContext.classId ? opt : {exam:opt.exam, notes:opt.notes}));
  saveState();
  try{ markDirty("調課"); }catch(e){}
  render();
  try{ showToast(`已把 ${attMd(from)} 的課調到 ${attMd(to)}${list.length > 1 ? `（${list.length} 班）` : ""}`, {icon:"🔁 "}); }catch(e){}
}
/* 取消調課：新的那天拿掉、原本那天加回來；一起搬的考試日和記事搬回去 */
function attUndoMove(moveId){
  attClosePop();
  const tid = classContext.termId, cid = classContext.classId, key = classDateKey(tid, cid);
  const list = attMoves(tid, cid), rec = list.find(x => x.id === moveId);
  if(!rec) return;
  if(attHasAttendance(cid, rec.to)) return showToast(`${attMd(rec.to)} 已經點過名，不能取消調課`, {icon:"⚠️ "});
  attDateHide(tid, cid, rec.to);
  attDateShow(tid, cid, rec.from);
  if(rec.exam && state.examDays?.[key]?.[rec.to] === rec.exam){ const e = {...state.examDays[key]}; e[rec.from] = rec.exam; delete e[rec.to]; state.examDays[key] = e; }
  attNotesList().forEach(n => { if(n && (rec.noteIds || []).includes(n.id) && n.date === rec.to) n.date = rec.from; });
  state.classMoves[key] = list.filter(x => x !== rec);
  if(classContext.date === rec.to) classContext.date = rec.from;
  saveState();
  try{ markDirty("調課"); }catch(e){}
  render();
  try{ showToast(`已取消調課，回到 ${attMd(rec.from)}`, {icon:"↩️ "}); }catch(e){}
}
/* 以前用「補課」加的那天，其實是調課：補上原本是哪天 */
function attMarkMovedDialog(to){
  attClosePop();
  const tid = classContext.termId, cid = classContext.classId;
  const m = document.createElement("div");
  m.id = "attModal";
  m.className = "att-modal";
  m.innerHTML = `
    <div class="att-modal-box" role="dialog" aria-label="改成調課">
      <h3>🔁 ${escapeHtml(attMd(to))} 其實是調課</h3>
      <div class="small-muted">填原本上課的那天。${escapeHtml(attMd(to))} 會改標「調」，原本那天如果還在出席表上會一起拿掉。</div>
      <label class="att-move-date">原本是 <input id="attMoveFrom" type="date" value=""></label>
      <div class="att-move-list"></div>
      <div class="att-modal-actions">
        <button class="btn ghost" onclick="attClosePop()">取消</button>
        <button class="btn primary" onclick="attMarkMoved('${to}')">改成調課</button>
      </div>
    </div>`;
  const problem = from => {
    const [a, b] = attTermRange(tid);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(from || "")) return "先選原本的日期";
    if(from === to) return "跟調過去的日期一樣";
    if(from < a || from > b) return "原本的日期要在這學期裡";
    if(attHasAttendance(cid, from)) return `${attMd(from)} 已經點過名，不能當成調走的那天`;
    if(attMoveFrom(tid, cid, from)) return `${attMd(from)} 已經調到別天了`;
    return "";
  };
  const redo = () => {
    const from = m.querySelector("#attMoveFrom").value, p = problem(from);
    const inList = from && getClassDates(tid, cid).includes(from);
    m.querySelector(".att-move-list").innerHTML = from ? `<div class="att-trim-row ${p ? "is-skip" : ""}">${p ? `<span class="att-move-bad">${escapeHtml(p)}</span>` : `${escapeHtml(attMd(from))} → ${escapeHtml(attMd(to))}${inList ? `<span class="att-trim-kept">${escapeHtml(attMd(from))} 現在還在出席表上，會一起拿掉</span>` : ""}`}</div>` : "";
    m.querySelector(".att-modal-actions .btn.primary").disabled = !!p;
  };
  m.addEventListener("input", redo);
  m.addEventListener("change", redo);
  m.addEventListener("pointerdown", ev => { if(ev.target === m) attClosePop(); });
  m.__problem = problem;
  document.body.appendChild(m);
  redo();
}
function attMarkMoved(to){
  const m = document.getElementById("attModal");
  if(!m) return;
  const tid = classContext.termId, cid = classContext.classId, key = classDateKey(tid, cid);
  const from = m.querySelector("#attMoveFrom").value;
  if(m.__problem(from)) return;
  attClosePop();
  if(getClassDates(tid, cid).includes(from)) attDateHide(tid, cid, from);
  if(state.makeupDates?.[key]) state.makeupDates[key] = state.makeupDates[key].filter(d => d !== to);
  if(!state.classMoves || typeof state.classMoves !== "object") state.classMoves = {};
  if(!Array.isArray(state.classMoves[key])) state.classMoves[key] = [];
  state.classMoves[key].push({id:makeId(), from, to, at:new Date().toISOString(), exam:"", noteIds:[]});
  saveState();
  try{ markDirty("調課"); }catch(e){}
  render();
  try{ showToast(`${attMd(to)} 改成調課（原本 ${attMd(from)}）`, {icon:"🔁 "}); }catch(e){}
}
/* 刪掉日期時，調過去的那天被刪了就把那筆調課紀錄一起拿掉 */
function attDropMovesTo(termId, classId, dates){
  const key = classDateKey(termId, classId), list = attMoves(termId, classId);
  if(list.some(x => dates.includes(x.to))) state.classMoves[key] = list.filter(x => !dates.includes(x.to));
}
/* 日期選單裡調課相關的按鈕（行事曆和出席表日期標題共用） */
function attMoveBtnsHtml(termId, classId, date, isClass){
  const to = attMoveTo(termId, classId, date), away = attMoveFrom(termId, classId, date);
  const btns = [];
  if(isClass && to) btns.push(`<button class="att-pop-btn" onclick="attUndoMove('${to.id}')">↩️ 取消調課（回到 ${escapeHtml(attMd(to.from))}）</button>`);
  if(isClass) btns.push(`<button class="att-pop-btn att-pop-move" onclick="attMoveDialog('${date}')">🔁 調到別天…</button>`);
  if(isClass && !to && attIsMakeup(termId, classId, date)) btns.push(`<button class="att-pop-btn" onclick="attMarkMovedDialog('${date}')">🔁 其實是調課（填原本是哪天）</button>`);
  if(!isClass && away) btns.push(`<button class="att-pop-btn" onclick="attUndoMove('${away.id}')">↩️ 取消調課（${escapeHtml(attMd(away.to))} 的課調回這天）</button>`);
  return btns.join("");
}
function attHolidayDialog(date, holidayId){
  attClosePop();
  const cid = classContext.classId;
  const h = holidayId ? attHolidayList().find(x => x.id === holidayId) : null;
  if(!h && attHasAttendance(cid, date)){
    try{ showToast("這天已經有點名紀錄。要設成放假，請先把這天的點名清掉。", {ms:5000}); }catch(e){}
    return;
  }
  const sid = attClassSchoolId(cid);
  const reason = h?.reason || "國定假日";
  const scope = h?.scope || (ATT_HOLIDAY_REASONS.find(r => r.v === reason)?.scope || "class");
  const m = document.createElement("div");
  m.id = "attModal";
  m.className = "att-modal";
  m.innerHTML = `
    <div class="att-modal-box" role="dialog" aria-label="設定放假">
      <h3>🏖 ${escapeHtml(date)}（星期${SCHEDULE_WEEKDAY_NAMES[attWeekday(date)] || ""}）放假</h3>
      <label>原因</label>
      <div class="att-reasons">
        ${ATT_HOLIDAY_REASONS.map(r => `<button type="button" class="att-reason ${r.v===reason?"on":""}" data-v="${r.v}" data-scope="${r.scope}" onclick="attPickReason(this)">${r.v}</button>`).join("")}
      </div>
      <label>補充說明（可不填）</label>
      <input id="attHolNote" placeholder="例如：運動會補假、元旦、凱米颱風" value="${escapeHtml(h?.note || "")}">
      <label>哪些課放假</label>
      <div class="att-scopes">
        <label><input type="radio" name="attHolScope" value="class" ${scope==="class"?"checked":""}> 只有${escapeHtml(className(cid))}</label>
        ${sid ? `<label><input type="radio" name="attHolScope" value="school" ${scope==="school"?"checked":""}> ${escapeHtml(schoolName(sid))}全部班級</label>` : ""}
        <label><input type="radio" name="attHolScope" value="all" ${scope==="all"?"checked":""}> 那天所有學校的課</label>
      </div>
      <div class="att-modal-actions">
        <button class="btn ghost" onclick="attClosePop()">取消</button>
        <button class="btn primary" onclick="attSaveHoliday('${date}','${h?.id || ""}')">確定</button>
      </div>
    </div>`;
  m.addEventListener("pointerdown", ev => { if(ev.target === m) attClosePop(); });
  document.body.appendChild(m);
}
function attPickReason(btn){
  btn.parentElement.querySelectorAll(".att-reason").forEach(b => b.classList.toggle("on", b === btn));
  const r = document.querySelector(`#attModal input[name="attHolScope"][value="${btn.dataset.scope}"]`) || document.querySelector('#attModal input[name="attHolScope"][value="class"]');
  if(r) r.checked = true;
}
function attSaveHoliday(date, holidayId){
  const m = document.getElementById("attModal");
  if(!m) return;
  const cid = classContext.classId;
  const reason = m.querySelector(".att-reason.on")?.dataset.v || "其他";
  const note = (m.querySelector("#attHolNote")?.value || "").trim().slice(0, 40);
  const scope = m.querySelector('input[name="attHolScope"]:checked')?.value || "class";
  const list = attHolidayList();
  let h = holidayId ? list.find(x => x.id === holidayId) : null;
  if(!h){ h = {id:makeId(), date, exceptClassIds:[]}; list.push(h); }
  Object.assign(h, {reason, note, scope, schoolId: attClassSchoolId(cid), classId: cid});
  h.exceptClassIds = (h.exceptClassIds || []).filter(x => x !== cid);
  attClosePop();
  try{ markDirty("放假日"); }catch(e){}
  saveState();
  render();
  try{ showToast(`🏖 ${date.slice(5)} 設成放假：${attHolidayLabel(h)}`); }catch(e){}
}
function attHolidayTap(el, holidayId){
  const h = attHolidayList().find(x => x.id === holidayId);
  if(!h) return;
  const shared = h.scope !== "class";
  attOpenPop(el, `
    <div class="att-pop-title">🏖 ${escapeHtml(h.date)} ${escapeHtml(attHolidayLabel(h))}</div>
    <div class="small-muted" style="margin-bottom:8px">放假範圍：${escapeHtml(attScopeText(h))}</div>
    <div class="att-pop-col">
      <button class="att-pop-btn" onclick="attHolidayDialog('${h.date}','${h.id}')">✏️ 修改</button>
      <button class="att-pop-btn" onclick="attUnHoliday('${h.id}', false)">↩️ ${shared ? "只有這班改回上課" : "改回上課"}</button>
      ${shared ? `<button class="att-pop-btn att-pop-clear" onclick="attUnHoliday('${h.id}', true)">🗑 刪除這個假日（${escapeHtml(attScopeText(h))}）</button>` : ""}
    </div>`);
}
function attUnHoliday(holidayId, all){
  attClosePop();
  const cid = classContext.classId;
  const h = attHolidayList().find(x => x.id === holidayId);
  if(!h) return;
  if(all || h.scope === "class") state.classHolidays = attHolidayList().filter(x => x !== h);
  else h.exceptClassIds = [...new Set([...(h.exceptClassIds || []), cid])];
  /* 改回上課：確保這天在這班的上課日期裡 */
  const key = classDateKey(classContext.termId, cid);
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  state.hiddenDateLists[key] = (state.hiddenDateLists[key] || []).filter(d => d !== h.date);
  if(!state.classDateLists) state.classDateLists = {};
  state.classDateLists[key] = [...new Set([...(state.classDateLists[key] || []), h.date])].sort();
  try{ markDirty("放假日"); }catch(e){}
  saveState();
  render();
}

/* ---------- 2026-12-11 行事曆（取代原本的日期設定欄和日期清單）----------
   - 月曆每一格：上課（點過名寫出席人數）、補、📝 考試、🏖 放假、📌 記事
   - 點一天：寫記事、加成上課日（補課）、標考試日、設放假、這天不上課；跟出席表同一份資料，兩邊連動
   - 記事：state.calendarNotes = [{id,date,text,scope:"class"|"all",classId,createdAt}]
     scope "class" 只出現在那一班；"all" 每一班的行事曆、出席表都看得到 */
let attCalMonth = "", attCalFor = "";
/* 2026-12-11 行事曆看哪些班：class 這班／school 這所學校／all 全部學校（記在這台裝置） */
let attCalView = "class";
try{ attCalView = ["class","school","all"].includes(localStorage.getItem("bt_att_cal_view")) ? localStorage.getItem("bt_att_cal_view") : "class"; }catch(e){}
const ATT_CAL_VIEWS = [["class","這班"],["school","這所學校"],["all","全部學校"]];
const ATT_SCHOOL_COLORS = ["#2f755e","#3d5a85","#a0522d","#6a4fa3","#b8860b","#b94a4a","#2b8a9a","#7a6a3a"];
function attCalSetView(v){
  attCalView = v;
  try{ localStorage.setItem("bt_att_cal_view", v); }catch(e){}
  render();
}
function attSchoolColor(schoolId){
  const i = (state.schools || []).findIndex(s => s.id === schoolId);
  return ATT_SCHOOL_COLORS[(i < 0 ? 0 : i) % ATT_SCHOOL_COLORS.length];
}
/* 目前看的範圍裡有哪些班 */
function attCalClasses(view){
  const cid = classContext.classId, sid = attClassSchoolId(cid);
  if(view === "school") return activeClasses().filter(c => c.schoolId === sid);
  if(view === "all") return activeClasses();
  return activeClasses().filter(c => c.id === cid);
}
function attCalViewLabel(view){
  if(view === "school") return schoolName(attClassSchoolId(classContext.classId));
  if(view === "all") return "全部學校";
  return "這班";
}
/* 多班模式：每一班的上課日、放假、考試先算好 */
function attCalMultiInfo(termId, view){
  return attCalClasses(view).map(c => {
    const dates = getClassDates(termId, c.id);
    return {c, dates:new Set(dates), hols:new Map(attHolidaysFor(termId, c.id, dates).map(h => [h.date, h])), exams:attExamDays(termId, c.id), color:attSchoolColor(c.schoolId)};
  });
}
function attCalMultiDay(info, termId, d){
  const hols = new Map();
  info.forEach(x => { const h = x.hols.get(d); if(h){ const e = hols.get(h.id) || {h, n:0}; e.n++; hols.set(h.id, e); } });
  const items = info.filter(x => x.dates.has(d) && !x.hols.has(d)).map(x => ({...x, ex:x.exams[d] || "", mk:attIsMakeup(termId, x.c.id, d), mv:!!attMoveTo(termId, x.c.id, d), who:attCalWho(x.c.id, d)}));
  const away = info.filter(x => !x.dates.has(d) && attMoveFrom(termId, x.c.id, d)).map(x => ({...x, to:attMoveFrom(termId, x.c.id, d).to}));
  const ids = new Set(info.map(x => x.c.id));
  const notes = (Array.isArray(state.calendarNotes) ? state.calendarNotes : []).filter(n => n && n.date === d && (n.scope === "all" || ids.has(n.classId)))
    .sort((a, b) => (a.scope === "all") - (b.scope === "all") || String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
  return {hols:[...hols.values()], items, notes, away};
}
function attCalSwitchClass(classId){
  const c = findById(state.classes || [], classId);
  attClosePop();
  if(!c) return;
  classContext.schoolId = c.schoolId;
  classContext.classId = classId;
  classContext.__manualOverride = true;
  render();
  try{ showToast(`切到 ${c.name}，下面的出席表是這班的`, {icon:"👉 "}); }catch(e){}
}
/* 個別上課的班：那天是誰的課（全部的人都來就不寫） */
function attCalWho(classId, date){
  if(!classIsIndividual(classId)) return "";
  const all = studentsByClass(classId) || [];
  const due = attExpected(classId, date, all);
  return due.length && due.length < all.length ? due.map(s => s.name).join("、") : "";
}
/* 多班模式點一天：列出各班狀況，可以切到那班、寫記事 */
function attCalMultiTap(btn, date){
  const tid = classContext.termId;
  const day = attCalMultiDay(attCalMultiInfo(tid, attCalView), tid, date);
  const showSchool = attCalView === "all";
  attOpenPop(btn, `
    <div class="att-pop-title">${escapeHtml(attMd(date))}（星期${SCHEDULE_WEEKDAY_NAMES[attWeekday(date)] || ""}）<div class="att-pop-sub">${escapeHtml(attCalViewLabel(attCalView))}・${day.items.length ? `${day.items.length} 班上課` : "沒有班上課"}</div></div>
    <div class="att-pop-col">
      ${day.hols.map(({h, n}) => `<div class="att-pop-holline">🏖 ${escapeHtml(attHolidayLabel(h))}<small>${n} 班停課・${escapeHtml(attScopeText(h))}</small></div>`).join("")}
      ${day.away.map(x => `<div class="att-pop-holline">↪ ${escapeHtml(x.c.name)} 調到 ${escapeHtml(attMd(x.to))}${showSchool ? `<small>${escapeHtml(schoolName(x.c.schoolId))}</small>` : ""}</div>`).join("")}
      ${day.items.map(x => `<button class="att-pop-btn att-pop-cls" onclick="attCalSwitchClass('${x.c.id}')"><span class="att-cls-dot" style="background:${x.color}"></span><span class="att-pop-cls-name">${escapeHtml(x.c.name)}${x.who ? `（${escapeHtml(x.who)}）` : ""}${showSchool ? `<small>${escapeHtml(schoolName(x.c.schoolId))}</small>` : ""}</span>${x.mk ? `<span class="att-makeup-tag">補</span>` : ""}${x.ex ? `<span class="att-exam-tag">📝 ${escapeHtml(x.ex)}</span>` : ""}<span class="att-pop-go">切到這班 ›</span></button>`).join("")}
      ${attNotesPopHtml(classContext.classId, date, day.notes, "all")}
    </div>`);
}

try{ attDatesOpen = localStorage.getItem("bt_att_cal_open") === "1"; }catch(e){}
function attCalToggle(open){ attDatesOpen = open; try{ localStorage.setItem("bt_att_cal_open", open ? "1" : "0"); }catch(e){} }
function attMd(date){ return `${Number(date.slice(5,7))}/${Number(date.slice(8,10))}`; }
function attNotesList(){
  if(!Array.isArray(state.calendarNotes)) state.calendarNotes = [];
  return state.calendarNotes;
}
function attNotesFor(classId, date){
  return (Array.isArray(state.calendarNotes) ? state.calendarNotes : [])
    .filter(n => n && n.date === date && (n.scope === "all" || n.classId === classId))
    .sort((a, b) => (a.scope === "all") - (b.scope === "all") || String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
}
function attNotesTitle(notes){ return notes.map(n => `📌 ${n.text}`).join("\n"); }
function attNotesPopHtml(classId, date, list, defScope){
  const notes = list || attNotesFor(classId, date);
  const many = !!list;
  return `${notes.length ? `<div class="att-pop-notes">${notes.map(n => `<button type="button" class="att-pop-note" onclick="attNoteDialog('${date}','${n.id}')"><span>📌 ${escapeHtml(n.text)}</span><small>${many && n.scope !== "all" ? `${escapeHtml(className(n.classId))}・` : ""}${Number(n.remindDays) > 0 ? `🔔${ATT_REMIND_OPTS.find(o => o[0] === Number(n.remindDays))?.[1] || n.remindDays + " 天前"} ` : ""}${n.scope === "all" ? "所有班" : many ? "" : "這班"} ✏️</small></button>`).join("")}</div>` : ""}
    <button class="att-pop-btn att-pop-note-btn" onclick="attNoteDialog('${date}','','${defScope || "class"}')">📌 寫記事</button>`;
}
function attNoteDialog(date, noteId, defScope){
  attClosePop();
  const cid = classContext.classId;
  const n = noteId ? attNotesList().find(x => x.id === noteId) : null;
  const scope = n?.scope || (defScope === "all" ? "all" : "class");
  const m = document.createElement("div");
  m.id = "attModal";
  m.className = "att-modal";
  m.innerHTML = `
    <div class="att-modal-box" role="dialog" aria-label="記事">
      <h3>📌 ${escapeHtml(attMd(date))}（星期${SCHEDULE_WEEKDAY_NAMES[attWeekday(date)] || ""}）記事</h3>
      <textarea id="attNoteText" rows="3" maxlength="200" placeholder="例如：借音樂教室、交成績、帶譜架">${escapeHtml(n?.text || "")}</textarea>
      <label>給哪些班看</label>
      <div class="att-scopes">
        <label><input type="radio" name="attNoteScope" value="class" ${scope==="class"?"checked":""}> 只有${escapeHtml(className(n?.classId || cid))}</label>
        <label><input type="radio" name="attNoteScope" value="all" ${scope==="all"?"checked":""}> 所有班（每一班的行事曆都看得到）</label>
      </div>
      <label>🔔 提醒我</label>
      <div class="att-remind-opts">
        ${ATT_REMIND_OPTS.map(([v, t]) => `<label><input type="radio" name="attNoteRemind" value="${v}" ${Number(n?.remindDays || 0) === v ? "checked" : ""}> ${t}</label>`).join("")}
      </div>
      <div class="small-muted">到了提醒的日子，上課介面最上面會出現提醒（例如期末考前 2 週：準備考卷）。</div>
      <div class="att-modal-actions">
        ${n ? `<button class="btn ghost att-note-del" onclick="attDeleteNote('${n.id}')">🗑 刪除</button><span style="flex:1"></span>` : ""}
        <button class="btn ghost" onclick="attClosePop()">取消</button>
        <button class="btn primary" onclick="attSaveNote('${date}','${n?.id || ""}')">確定</button>
      </div>
    </div>`;
  m.addEventListener("pointerdown", ev => { if(ev.target === m) attClosePop(); });
  document.body.appendChild(m);
  setTimeout(() => m.querySelector("#attNoteText")?.focus(), 0);
}
function attSaveNote(date, noteId){
  const m = document.getElementById("attModal");
  if(!m) return;
  const text = (m.querySelector("#attNoteText")?.value || "").trim().slice(0, 200);
  const scope = m.querySelector('input[name="attNoteScope"]:checked')?.value === "all" ? "all" : "class";
  const remindDays = Number(m.querySelector('input[name="attNoteRemind"]:checked')?.value) || 0;
  const list = attNotesList();
  let n = noteId ? list.find(x => x.id === noteId) : null;
  if(!text){
    if(n) state.calendarNotes = list.filter(x => x !== n);
    else return attClosePop();
  }else{
    if(!n){ n = {id:makeId(), date, classId:classContext.classId, createdAt:new Date().toISOString()}; list.push(n); }
    if(Number(n.remindDays || 0) !== remindDays || n.date !== date) n.remindDone = false;   /* 改了提醒天數就重新提醒 */
    Object.assign(n, {text, scope, remindDays});
  }
  attClosePop();
  saveState();
  try{ markDirty("行事曆記事"); }catch(e){}
  render();
  const remindOn = remindDays ? attAddDays(date, -remindDays) : "";
  try{ showToast(text ? `📌 ${attMd(date)} 記好了${scope === "all" ? "（所有班）" : ""}${remindOn ? `，${remindOn <= today() ? "現在就會" : attMd(remindOn) + " 開始"}提醒` : ""}` : `已刪除 ${attMd(date)} 的記事`); }catch(e){}
}
function attDeleteNote(noteId){
  const n = attNotesList().find(x => x.id === noteId);
  attClosePop();
  if(!n) return;
  state.calendarNotes = attNotesList().filter(x => x !== n);
  saveState();
  try{ markDirty("行事曆記事"); }catch(e){}
  render();
  try{ showToast(`已刪除 ${attMd(n.date)} 的記事`); }catch(e){}
}
/* 2026-12-12 預設只看「這週＋下週」兩排（整個月太高，會把出席表推到很下面）；可以切「整個月」，記在這台裝置 */
let attCalSpan = "2w", attCalWeek = "";
try{ attCalSpan = localStorage.getItem("bt_att_cal_span") === "month" ? "month" : "2w"; }catch(e){}
function attSunday(date){ return attAddDays(date, -attWeekday(date)); }
function attCalSetSpan(span){
  const t = today();
  if(span === "month") attCalMonth = (attCalWeek && !(t >= attCalWeek && t <= attAddDays(attCalWeek, 13)) ? attCalWeek : t).slice(0, 7);
  else attCalWeek = attSunday(attCalMonth === t.slice(0, 7) || !attCalMonth ? t : `${attCalMonth}-01`);
  attCalSpan = span;
  try{ localStorage.setItem("bt_att_cal_span", span); }catch(e){}
  render();
}
function attCalShift(step){
  if(attCalSpan === "2w"){ attCalWeek = attAddDays(attCalWeek || attSunday(today()), 14 * step); render(); return; }
  const [y, m] = attCalMonth.split("-").map(Number);
  const d = new Date(y, m - 1 + step, 1);
  attCalMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  render();
}
function attCalToday(){ attCalMonth = today().slice(0, 7); attCalWeek = attSunday(today()); render(); }
/* 點月曆的一天 */
function attCalDayTap(btn, date){
  if(attCalView !== "class") return attCalMultiTap(btn, date);
  const tid = classContext.termId, cid = classContext.classId;
  const dates = getClassDates(tid, cid);
  const isClass = dates.includes(date);
  const h = attHasAttendance(cid, date) ? null : attHolidayOn(cid, date);
  const ex = attExamName(tid, cid, date);
  const mk = isClass && attIsMakeup(tid, cid, date);
  const mvTo = isClass && attMoveTo(tid, cid, date), mvAway = !isClass && attMoveFrom(tid, cid, date);
  const head = `<div class="att-pop-title">${escapeHtml(attMd(date))}（星期${SCHEDULE_WEEKDAY_NAMES[attWeekday(date)] || ""}）${
    h ? `<div class="att-pop-sub">🏖 ${escapeHtml(attHolidayLabel(h))}・${escapeHtml(attScopeText(h))}</div>`
      : isClass ? `<div class="att-pop-sub">${mvTo ? `調課（原本 ${escapeHtml(attMd(mvTo.from))}）` : mk ? "補課" : "上課日"}</div>` : `<div class="att-pop-sub">${mvAway ? `沒有課・↪ 調到 ${escapeHtml(attMd(mvAway.to))}` : "沒有課"}</div>`}${ex ? `<div class="att-pop-exam">📝 ${escapeHtml(ex)}</div>` : ""}</div>`;
  let acts = "";
  if(h){
    acts = `<button class="att-pop-btn" onclick="attHolidayDialog('${date}','${h.id}')">✏️ 修改放假</button>
      <button class="att-pop-btn" onclick="attUnHoliday('${h.id}', false)">↩️ ${h.scope !== "class" ? "只有這班改回上課" : "改回上課"}</button>
      ${h.scope !== "class" ? `<button class="att-pop-btn att-pop-clear" onclick="attUnHoliday('${h.id}', true)">🗑 刪除這個假日（${escapeHtml(attScopeText(h))}）</button>` : ""}`;
  }else{
    acts = `${isClass ? `<button class="att-pop-btn" onclick="attCalGoColumn('${date}')">👉 到出席表這一欄</button>`
                      : `<button class="att-pop-btn status-present" onclick="attClosePop();attAddExtraDate('${date}')">＋ 加成上課日（補課）</button>`}
      ${attMoveBtnsHtml(tid, cid, date, isClass)}
      <button class="att-pop-btn att-pop-exam-btn" onclick="attSetExamDay('${date}')">📝 ${ex ? "改考試名稱" : "標成考試日"}</button>
      ${ex ? `<button class="att-pop-btn" onclick="attClearExamDay('${date}')">取消考試日</button>` : ""}
      <button class="att-pop-btn att-pop-hol" onclick="attHolidayDialog('${date}')">🏖 這天放假…</button>
      ${isClass ? `<button class="att-pop-btn att-pop-clear" onclick="attCalRemoveDate('${date}')">🗑 刪除這個日期（這天不上課）</button>
      <button class="att-pop-btn att-pop-trim" onclick="attTrimAfterDialog('${date}')">✂️ 刪除這天以後的日期（這天是最後一堂）</button>` : ""}`;
  }
  attOpenPop(btn, `${head}<div class="att-pop-col">${attNotesPopHtml(cid, date)}${acts}</div>`);
}
function attCalRemoveDate(date){
  attClosePop();
  const cid = classContext.classId;
  const n = (state.attendance || []).filter(a => a.classId === cid && a.date === date && a.status).length;
  if(n && !confirm(`${attMd(date)} 已經有 ${n} 位學生的點名紀錄。\n\n確定刪除這個日期？出席表會拿掉這一欄（點名紀錄還留著，之後加回這天就會出現）。`)) return;
  const key = classDateKey(classContext.termId, cid);
  if(state.examDays?.[key]?.[date]){ const m = {...state.examDays[key]}; delete m[date]; state.examDays[key] = m; }   /* 考試標記一起拿掉 */
  attDropMovesTo(classContext.termId, cid, [date]);
  removeClassDate(classContext.termId, cid, date);
  try{ markDirty("上課日期"); }catch(e){}
  try{ showToast(`已刪除 ${attMd(date)}，出席表少了那一欄`, {icon:"🗑 "}); }catch(e){}
}
function attCalGoColumn(date){
  attClosePop();
  const wrap = document.getElementById("attWrap");
  const th = wrap?.querySelector(`th[data-date="${date}"]`);
  if(!th) return;
  const nameW = wrap.querySelector(".att-name-h")?.offsetWidth || 130;
  const x = th.getBoundingClientRect().left - wrap.getBoundingClientRect().left + wrap.scrollLeft;
  wrap.scrollLeft = Math.max(0, x - nameW - th.offsetWidth * 2);
  wrap.scrollIntoView({block:"nearest", behavior:"smooth"});
  th.classList.add("att-flash");
  setTimeout(() => th.classList.remove("att-flash"), 1600);
}
/* 學校簡稱：「豐裡國小」→「豐裡」，全部學校的格子裡放在班名前面，分得出是哪一校的五年級 */
function attSchoolShort(schoolId){
  const n = String(schoolName(schoolId) || "").replace(/(國民)?(國小|國中|小學|中學|高中)$/, "");
  return n.slice(0, 2);
}
/* 2026-12-12 多班的格子：平常上課只寫「● N 班上課」，特別的事（放假、補課、考試、記事）才一條一條列出來 */
function attCalMultiCell(info, termId, d, day, now){
  const {hols, items, notes, away} = attCalMultiDay(info, termId, d);
  const showSchool = attCalView === "all";
  const special = items.filter(x => x.mk || x.ex || x.mv || x.who);
  const lines = [
    ...(items.length ? [`<span class="cal-tag cal-class">● ${items.length} 班上課</span>`] : []),
    ...hols.map(({h, n}) => `<span class="cal-tag cal-hol">🏖 ${escapeHtml(h.reason)}${info.length > 1 ? ` ${n}班` : ""}</span>`),
    ...special.map(x => `<span class="cal-cls" style="--dot:${x.color}" title="${escapeHtml((showSchool ? schoolName(x.c.schoolId) + " " : "") + x.c.name + (x.ex ? " " + x.ex : ""))}">${showSchool ? `<i>${escapeHtml(attSchoolShort(x.c.schoolId))}</i>` : ""}${escapeHtml(x.c.name)}${x.who ? `（${escapeHtml(x.who)}）` : ""}${x.mv ? `<b class="cal-mini mv">調</b>` : x.mk ? `<b class="cal-mini mk">補</b>` : ""}${x.ex ? `<b class="cal-mini ex">考</b>` : ""}</span>`),
    ...away.map(x => `<span class="cal-cls is-away" style="--dot:${x.color}" title="${escapeHtml(x.c.name + " 調到 " + attMd(x.to))}">${showSchool ? `<i>${escapeHtml(attSchoolShort(x.c.schoolId))}</i>` : ""}${escapeHtml(x.c.name)}<b class="cal-mini mv">↪${escapeHtml(attMd(x.to))}</b></span>`),
    ...notes.map(n => `<span class="cal-note ${n.scope === "all" ? "is-all" : ""}">${Number(n.remindDays) > 0 ? "🔔" : "📌"} ${escapeHtml(n.text)}</span>`)
  ];
  const max = 4;
  const label = [attMd(d), ...hols.map(({h}) => `放假 ${attHolidayLabel(h)}`), ...items.map(x => `${x.c.name}上課${x.ex ? ` 考試 ${x.ex}` : ""}${x.mv ? " 調課" : x.mk ? " 補課" : ""}`), ...away.map(x => `${x.c.name}調到 ${attMd(x.to)}`), ...notes.map(n => `記事 ${n.text}`)].join("，");
  return `<button type="button" class="att-cal-cell is-multi ${items.length ? "is-class" : ""} ${hols.length && !items.length ? "is-hol" : ""} ${items.some(x => x.ex) ? "is-exam" : ""} ${d === now ? "is-today" : ""} ${d < now ? "is-past" : ""}" data-date="${d}" aria-label="${escapeHtml(label)}" onclick="attCalDayTap(this,'${d}')">
    <span class="cal-num">${day}</span>${lines.slice(0, max).join("")}${lines.length > max ? `<span class="cal-more">＋${lines.length - max}</span>` : ""}
  </button>`;
}
function attCalendarHtml(termId, cid, dates, N){
  if(attCalFor !== termId || !/^\d{4}-\d{2}$/.test(attCalMonth)){   /* 換學期才跳回這個月；換班不跳（看全部學校時切班很常用） */
    attCalFor = termId;
    const [from, to] = attTermRange(termId);
    const t = today();
    const base = t >= from && t <= to ? t : (dates.find(d => d >= t) || dates[dates.length - 1] || from);
    attCalMonth = base.slice(0, 7);
    attCalWeek = attSunday(base);
  }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(attCalWeek)) attCalWeek = attSunday(today());
  const two = attCalSpan === "2w";
  const [y, m] = attCalMonth.split("-").map(Number);
  const now = today(), dset = new Set(dates);
  const students = attCurrentStudents;
  const cells = [];
  let days = [];
  if(two){
    days = Array.from({length:14}, (_, i) => attAddDays(attCalWeek, i));
  }else{
    const first = new Date(y, m - 1, 1).getDay(), last = new Date(y, m, 0).getDate();
    for(let i = 0; i < first; i++) cells.push(`<div class="att-cal-cell is-blank"></div>`);
    days = Array.from({length:last}, (_, i) => `${attCalMonth}-${String(i + 1).padStart(2, "0")}`);
  }
  const multi = attCalView !== "class" ? attCalMultiInfo(termId, attCalView) : null;
  days.forEach((d, i) => {
    const dn = Number(d.slice(8, 10));
    const day = two && (i === 0 || dn === 1) ? attMd(d) : String(dn);
    if(multi){ cells.push(attCalMultiCell(multi, termId, d, day, now)); return; }
    const isClass = dset.has(d);
    const h = attHasAttendance(cid, d) ? null : attHolidayOn(cid, d);
    const ex = attExamName(termId, cid, d);
    const notes = attNotesFor(cid, d);
    const marked = isClass ? students.filter(s => attendanceStatus(s.id, cid, d)).length : 0;
    const came = marked ? students.filter(s => attIsAttended(attendanceStatus(s.id, cid, d))).length : 0;
    const tags = [];
    if(h) tags.push(`<span class="cal-tag cal-hol">🏖 ${escapeHtml(h.reason)}</span>`);
    else if(isClass){
      const mv = attMoveTo(termId, cid, d);
      const who = classIsIndividual(cid) ? attExpected(cid, d, students).map(x => x.name) : [];
      tags.push(`<span class="cal-tag cal-class">${marked ? `● ${came}/${N}` : "● 上課"}</span>${who.length && who.length < N ? `<span class="cal-who">${escapeHtml(who.join("、"))}</span>` : ""}${mv ? `<span class="att-move-tag">調</span><span class="cal-move-src">原 ${escapeHtml(attMd(mv.from))}</span>` : attIsMakeup(termId, cid, d) ? `<span class="att-makeup-tag">補</span>` : ""}`);
    }else{
      const away = attMoveFrom(termId, cid, d);
      if(away) tags.push(`<span class="cal-tag cal-moved">↪ 調到 ${escapeHtml(attMd(away.to))}</span>`);
    }
    if(ex) tags.push(`<span class="cal-tag cal-exam">📝 ${escapeHtml(ex)}</span>`);
    const label = [attMd(d), h ? `放假 ${attHolidayLabel(h)}` : isClass ? (attMoveTo(termId, cid, d) ? "調課" : "上課") : (attMoveFrom(termId, cid, d) ? `調到 ${attMd(attMoveFrom(termId, cid, d).to)}` : ""), ex ? `考試 ${ex}` : "", ...notes.map(n => `記事 ${n.text}`)].filter(Boolean).join("，");
    cells.push(`<button type="button" class="att-cal-cell ${isClass && !h ? "is-class" : ""} ${h ? "is-hol" : ""} ${ex ? "is-exam" : ""} ${d === now ? "is-today" : ""} ${d < now ? "is-past" : ""}" data-date="${d}" aria-label="${escapeHtml(label)}" onclick="attCalDayTap(this,'${d}')">
      <span class="cal-num">${day}</span>${tags.join("")}
      ${notes.slice(0, 2).map(n => `<span class="cal-note ${n.scope === "all" ? "is-all" : ""}">${Number(n.remindDays) > 0 ? "🔔" : "📌"} ${escapeHtml(n.text)}</span>`).join("")}${notes.length > 2 ? `<span class="cal-more">＋${notes.length - 2}</span>` : ""}
    </button>`);
  });
  const end = two ? attAddDays(attCalWeek, 13) : "";
  const isNow = two ? now >= attCalWeek && now <= end : attCalMonth === now.slice(0, 7);
  return `
    <div class="att-cal-views" role="group" aria-label="行事曆看哪些班">
      ${ATT_CAL_VIEWS.map(([v, t]) => `<button type="button" class="att-cal-view ${attCalView === v ? "on" : ""}" aria-pressed="${attCalView === v}" onclick="attCalSetView('${v}')">${v === "school" ? escapeHtml(schoolName(attClassSchoolId(cid))) : t}</button>`).join("")}
      ${multi ? `<span class="small-muted">${multi.length} 班${attCalView === "all" ? `・${[...new Set(multi.map(x => x.c.schoolId))].map(sid => `<span class="att-cls-dot" style="background:${attSchoolColor(sid)}"></span>${escapeHtml(schoolName(sid))}`).join(" ")}` : ""}</span>` : ""}
    </div>
    <div class="att-cal-bar">
      <button type="button" class="att-cal-nav" aria-label="${two ? "前兩週" : "上個月"}" onclick="attCalShift(-1)">◀</button>
      <b class="att-cal-title">${two ? `${attMd(attCalWeek)}～${attMd(end)}` : `${y} 年 ${m} 月`}</b>
      <button type="button" class="att-cal-nav" aria-label="${two ? "後兩週" : "下個月"}" onclick="attCalShift(1)">▶</button>
      ${isNow ? "" : `<button type="button" class="att-cal-nav att-cal-now" onclick="attCalToday()">${two ? "回到這週" : "回到這個月"}</button>`}
      <span class="att-cal-span" role="group" aria-label="顯示範圍"><button type="button" class="att-cal-view att-span-btn ${two ? "on" : ""}" aria-pressed="${two}" onclick="attCalSetSpan('2w')">兩週</button><button type="button" class="att-cal-view att-span-btn ${two ? "" : "on"}" aria-pressed="${!two}" onclick="attCalSetSpan('month')">整個月</button></span>
      <span class="att-cal-hint small-muted">${multi ? "點任何一天：看各班狀況、寫記事、切到那一班" : "點任何一天：寫記事、加補課、標考試、設放假"}</span>
      <button type="button" class="att-cal-nav att-cal-tw" onclick="attImportTwDialog()">📥 匯入國定假日</button>
    </div>
    <div class="att-cal-grid" role="grid">
      ${SCHEDULE_WEEKDAY_NAMES.map(w => `<div class="att-cal-wd">${w}</div>`).join("")}
      ${cells.join("")}
    </div>
    <details class="att-cal-gen">
      <summary>⚙️ 一次產生每週上課日期（學期初用）</summary>
      ${attGenExtraHtml(termId, cid)}
      <div class="att-gen-row">
        <label>從 <input id="attendanceStartDate" type="date" value="${attGenDefaultStart(termId, cid)}"></label>
        <label>起，每週一堂，共 <input id="attendanceWeeks" type="number" min="1" max="60" value="20"> 週</label>
        <button class="btn primary small" onclick="generateWeeklyClassDates(classContext.termId,classContext.classId,document.getElementById('attendanceStartDate').value,document.getElementById('attendanceWeeks').value)">產生每週日期</button>
      </div>
      <div class="small-muted att-gen-tip">還不知道最後一堂是哪天？先排 20 週就好。確定以後，在行事曆點最後一堂 →「✂️ 刪除這天以後的日期」。</div>
    </details>`;
}
/* ---------- 2026-12-28 產生上課日期：一次所有班（依課表）、往後加幾週、刪除某天以後的日期 ---------- */
/* 課表上這班星期幾上課（沒有課表＝空的） */
function attScheduleDays(classId, since){
  const set = new Set();
  try{ ensureClassSchedule().forEach(e => { if(e && e.active !== false && e.classId === classId && e.dayOfWeek !== "" && e.dayOfWeek != null && !(since && e.until && e.until < since)) set.add(Number(e.dayOfWeek)); }); }catch(e){}
  return [...set].filter(d => d >= 0 && d <= 6).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
}
function attDaysText(days){ return days.map(d => "星期" + SCHEDULE_WEEKDAY_NAMES[d]).join("、"); }
/* 這學期範圍內這班的上課日期 */
function attTermDates(termId, classId){
  const [from, to] = attTermRange(termId);
  return getClassDates(termId, classId).filter(d => d >= from && d <= to);
}
/* 從 start 起 weeks 週，每週在 days 這幾天各一堂；不超過學期結束 */
function attWeeklyDates(termId, start, weeks, days){
  const to = attTermRange(termId)[1], out = [];
  if(!/^\d{4}-\d{2}-\d{2}$/.test(start || "")) return out;
  const n = Math.max(1, Math.min(60, Number(weeks) || 0));
  days.forEach(w => {
    const first = attAddDays(start, (w - attWeekday(start) + 7) % 7);
    for(let i = 0; i < n; i++){ const d = attAddDays(first, i * 7); if(d <= to) out.push(d); }
  });
  return [...new Set(out)].sort();
}
/* 照課表每一筆時段排（個別學生的時段、從某天起改的時段都照它有效的期間） */
function attScheduleWeekly(termId, classId, start, weeks){
  const to = attTermRange(termId)[1], out = [];
  if(!/^\d{4}-\d{2}-\d{2}$/.test(start || "")) return out;
  const n = Math.max(1, Math.min(60, Number(weeks) || 0));
  ensureClassSchedule().filter(e => e && e.active !== false && e.classId === classId && e.dayOfWeek !== "" && e.dayOfWeek != null).forEach(e => {
    const w = Number(e.dayOfWeek);
    const first = attAddDays(start, (w - attWeekday(start) + 7) % 7);
    for(let i = 0; i < n; i++){
      const d = attAddDays(first, i * 7);
      if(d > to) break;
      if((e.from && d < e.from) || (e.until && d > e.until)) continue;
      out.push(d);
    }
  });
  return [...new Set(out)].sort();
}
/* 單一班的第一堂：這學期開始後第一個「課表上這班上課的星期幾」；沒有課表就照舊用目前日期 */
function attGenDefaultStart(termId, classId){
  const days = attScheduleDays(classId);
  if(!days.length) return classContext.date;
  const from = attTermRange(termId)[0];
  return days.map(w => attAddDays(from, (w - attWeekday(from) + 7) % 7)).sort()[0];
}
function attSaveGenerated(termId, classId, list){
  const key = classDateKey(termId, classId);
  if(!state.classDateLists) state.classDateLists = {};
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  state.hiddenDateLists[key] = (state.hiddenDateLists[key] || []).filter(d => !list.includes(d));
  state.classDateLists[key] = [...new Set([...(state.classDateLists[key] || []), ...list])].sort();
}
/* 「⚙️ 產生每週上課日期」上面兩行：所有班一次產生、這班往後加幾週 */
function attGenExtraHtml(termId, classId){
  const dates = attTermDates(termId, classId);
  const last = dates[dates.length - 1];
  return `<div class="att-gen-row att-gen-bulk"><button type="button" class="btn small" onclick="attBulkGenDialog()">📅 一次產生所有班的日期（依課表）…</button><span class="small-muted">填一次開學日，每一班照課表的星期幾排</span></div>
    ${last ? `<div class="att-gen-row att-gen-extend"><label>從最後一堂（${escapeHtml(attMd(last))}）往後再加 <input id="attExtendWeeks" type="number" min="1" max="30" value="4"> 週</label><button type="button" class="btn small" onclick="attExtendWeeks(document.getElementById('attExtendWeeks').value)">＋ 往後加</button></div>` : ""}`;
}
function attExtendWeeks(weeks){
  const tid = classContext.termId, cid = classContext.classId;
  const dates = attTermDates(tid, cid);
  const last = dates[dates.length - 1];
  if(!last) return;
  let list;
  if(attScheduleDays(cid).length) list = attScheduleWeekly(tid, cid, attAddDays(last, 1), weeks);
  else{ const normal = dates.filter(d => !attIsMakeup(tid, cid, d)); list = attWeeklyDates(tid, attAddDays(last, 1), weeks, [attWeekday(normal[normal.length - 1] || last)]); }
  if(!list.length) return showToast("已經排到學期最後了，沒有再往後加", {icon:"📅 "});
  attSaveGenerated(tid, cid, list);
  saveState();
  try{ markDirty("上課日期"); }catch(e){}
  render();
  try{ showToast(`往後加了 ${list.length} 堂（${attMd(list[0])}～${attMd(list[list.length - 1])}）`, {icon:"📅 "}); }catch(e){}
}
/* 一次產生所有班 */
function attBulkGenRows(termId, start, weeks){
  return activeClasses().map(c => {
    const days = attScheduleDays(c.id, start), have = attTermDates(termId, c.id);
    const list = have.length || !days.length ? [] : attScheduleWeekly(termId, c.id, start, weeks);
    const off = list.filter(d => attHolidayOn(c.id, d)).length;
    return {c, days, have:have.length, list, off};
  });
}
function attBulkGenListHtml(termId, start, weeks){
  const rows = attBulkGenRows(termId, start, weeks);
  const bySchool = new Map();
  rows.forEach(r => { if(!bySchool.has(r.c.schoolId)) bySchool.set(r.c.schoolId, []); bySchool.get(r.c.schoolId).push(r); });
  return [...bySchool.entries()].map(([sid, list]) => `<div class="att-bulk-school"><b>${escapeHtml(schoolName(sid))}</b>
    ${list.map(r => {
      const ok = r.list.length > 0;
      const info = r.have ? `已經有 ${r.have} 堂，不動` : !r.days.length ? "課表沒有這班，跳過（到設定中心 → 課表補上）" : !ok ? "開學日超過學期了" :
        `${attDaysText(r.days)}｜${r.list.length - r.off} 堂（${attMd(r.list[0])}～${attMd(r.list[r.list.length - 1])}）${r.off ? `，扣掉放假 ${r.off} 天` : ""}`;
      return `<label class="att-bulk-row ${ok ? "" : "is-skip"}"><input type="checkbox" value="${escapeHtml(r.c.id)}" ${ok ? "checked" : "disabled"}> <span class="att-bulk-name">${escapeHtml(r.c.name)}</span><span class="att-bulk-info">${escapeHtml(info)}</span></label>`;
    }).join("")}</div>`).join("") || `<div class="small-muted">還沒有班級。</div>`;
}
function attBulkGenDialog(){
  attClosePop();
  const tid = classContext.termId;
  const start = attTermRange(tid)[0];
  const m = document.createElement("div");
  m.id = "attModal";
  m.className = "att-modal";
  m.innerHTML = `
    <div class="att-modal-box att-bulk-box" role="dialog" aria-label="一次產生所有班的上課日期">
      <h3>📅 一次產生${escapeHtml(termName(tid))}所有班的上課日期</h3>
      <div class="small-muted">每一班照設定中心「課表」上的星期幾排；已經有日期的班不會動。不知道最後一堂是哪天也沒關係，先排 20 週，之後在行事曆點最後一堂 →「✂️ 刪除這天以後的日期」。</div>
      <div class="att-gen-row att-bulk-form">
        <label>開學日 <input id="attBulkStart" type="date" value="${start}"></label>
        <label>共 <input id="attBulkWeeks" type="number" min="1" max="60" value="20"> 週</label>
      </div>
      <div class="att-bulk-list">${attBulkGenListHtml(tid, start, 20)}</div>
      <div class="att-modal-actions">
        <button class="btn ghost" onclick="attClosePop()">取消</button>
        <button class="btn primary" onclick="attBulkGen()">產生</button>
      </div>
    </div>`;
  const count = () => { const n = m.querySelectorAll(".att-bulk-list input:checked").length; const b = m.querySelector(".att-modal-actions .btn.primary"); b.textContent = n ? `產生勾選的 ${n} 班` : "產生"; b.disabled = !n; };
  const redo = () => { m.querySelector(".att-bulk-list").innerHTML = attBulkGenListHtml(tid, m.querySelector("#attBulkStart").value, m.querySelector("#attBulkWeeks").value); count(); };
  m.querySelector("#attBulkStart").addEventListener("change", redo);
  m.querySelector("#attBulkWeeks").addEventListener("input", redo);
  m.querySelector(".att-bulk-list").addEventListener("change", count);
  m.addEventListener("pointerdown", ev => { if(ev.target === m) attClosePop(); });
  document.body.appendChild(m);
  count();
}
function attBulkGen(){
  const m = document.getElementById("attModal");
  if(!m) return;
  const tid = classContext.termId;
  const start = m.querySelector("#attBulkStart").value, weeks = m.querySelector("#attBulkWeeks").value;
  const picked = new Set([...m.querySelectorAll(".att-bulk-list input:checked")].map(i => i.value));
  const rows = attBulkGenRows(tid, start, weeks).filter(r => picked.has(r.c.id) && r.list.length);
  attClosePop();
  if(!rows.length) return;
  rows.forEach(r => attSaveGenerated(tid, r.c.id, r.list));
  saveState();
  try{ markDirty("上課日期"); }catch(e){}
  render();
  try{ showToast(`已幫 ${rows.length} 班產生上課日期`, {icon:"📅 "}); }catch(e){}
}
/* ✂️ 刪除這天以後的日期：只這班或這所學校所有班；點過名的日子留著 */
function attTrimPlan(date, scope){
  const tid = classContext.termId, cid = classContext.classId, sid = attClassSchoolId(cid);
  const classes = scope === "school" ? activeClasses().filter(c => c.schoolId === sid) : activeClasses().filter(c => c.id === cid);
  return classes.map(c => {
    const later = attTermDates(tid, c.id).filter(d => d > date);
    return {c, del:later.filter(d => !attHasAttendance(c.id, d)), kept:later.filter(d => attHasAttendance(c.id, d))};
  });
}
function attTrimSummaryHtml(date, scope){
  const plan = attTrimPlan(date, scope);
  const n = plan.reduce((s, p) => s + p.del.length, 0);
  const short = list => list.slice(0, 6).map(attMd).join("、") + (list.length > 6 ? `…共 ${list.length} 天` : "");
  return {n, html:plan.map(p => `<div class="att-trim-row"><b>${escapeHtml(p.c.name)}</b>${p.del.length ? `刪掉 ${p.del.length} 個日期（${escapeHtml(short(p.del))}）` : "這天之後沒有要刪的日期"}${p.kept.length ? `<span class="att-trim-kept">已經點過名、會留著：${escapeHtml(short(p.kept))}</span>` : ""}</div>`).join("")};
}
function attTrimAfterDialog(date){
  attClosePop();
  const cid = classContext.classId, sid = attClassSchoolId(cid);
  const many = activeClasses().filter(c => c.schoolId === sid).length > 1;
  const m = document.createElement("div");
  m.id = "attModal";
  m.className = "att-modal";
  m.innerHTML = `
    <div class="att-modal-box" role="dialog" aria-label="刪除這天以後的日期">
      <h3>✂️ ${escapeHtml(attMd(date))} 是最後一堂</h3>
      <div class="small-muted">把 ${escapeHtml(attMd(date))} 之後排好的上課日期刪掉（這學期內）。已經點過名的日子不會刪。</div>
      ${many ? `<div class="att-remind-opts att-trim-scope" role="radiogroup">
        <label><input type="radio" name="attTrimScope" value="class" checked> 只有這班</label>
        <label><input type="radio" name="attTrimScope" value="school"> ${escapeHtml(schoolName(sid))}所有班</label>
      </div>` : ""}
      <div class="att-trim-list"></div>
      <div class="att-modal-actions">
        <button class="btn ghost" onclick="attClosePop()">取消</button>
        <button class="btn red" onclick="attTrimAfter('${date}')">刪除</button>
      </div>
    </div>`;
  const redo = () => {
    const scope = m.querySelector('input[name="attTrimScope"]:checked')?.value || "class";
    const {n, html} = attTrimSummaryHtml(date, scope);
    m.querySelector(".att-trim-list").innerHTML = html;
    const b = m.querySelector(".att-modal-actions .btn.red"); b.textContent = n ? `刪除 ${n} 個日期` : "沒有要刪的日期"; b.disabled = !n;
  };
  m.addEventListener("change", redo);
  m.addEventListener("pointerdown", ev => { if(ev.target === m) attClosePop(); });
  document.body.appendChild(m);
  redo();
}
function attTrimAfter(date){
  const m = document.getElementById("attModal");
  const scope = m?.querySelector('input[name="attTrimScope"]:checked')?.value || "class";
  const tid = classContext.termId;
  const plan = attTrimPlan(date, scope);
  attClosePop();
  let n = 0;
  if(!state.classDateLists) state.classDateLists = {};
  if(!state.hiddenDateLists) state.hiddenDateLists = {};
  plan.forEach(p => {
    if(!p.del.length) return;
    const key = classDateKey(tid, p.c.id);
    state.classDateLists[key] = (state.classDateLists[key] || []).filter(d => !p.del.includes(d));
    state.hiddenDateLists[key] = [...new Set([...(state.hiddenDateLists[key] || []), ...p.del])];
    if(state.makeupDates?.[key]) state.makeupDates[key] = state.makeupDates[key].filter(d => !p.del.includes(d));
    if(state.examDays?.[key]){ const e = {...state.examDays[key]}; p.del.forEach(d => delete e[d]); state.examDays[key] = e; }
    attDropMovesTo(tid, p.c.id, p.del);
    if(p.c.id === classContext.classId && p.del.includes(classContext.date)) classContext.date = date;
    n += p.del.length;
  });
  if(!n) return;
  saveState();
  try{ markDirty("上課日期"); }catch(e){}
  render();
  const kept = plan.reduce((s, p) => s + p.kept.length, 0);
  try{ showToast(`已刪除 ${attMd(date)} 以後的 ${n} 個日期${kept ? `（點過名的 ${kept} 天留著）` : ""}`, {icon:"✂️ "}); }catch(e){}
}
/* ---------- 2026-12-11 匯入國定假日 ----------
   資料來源：行政院人事行政總處「中華民國115年／116年政府行政機關辦公日曆表」（dgpa.gov.tw 附表 PDF 的放假日）
   平日放假 2026 年 16 天、2027 年 17 天，加上週末與官方總放假日數 120／121 天相符；
   落在週末的節日本身也列進來（例如星期六的國慶日），只有那天上課的班（社團）才會看到。
   每年人事總處公布新年度（約 5～6 月）後，要在這裡加上新的一年。 */
const ATT_TW_HOLIDAYS = {
  "2026-01-01":"開國紀念日",
  "2026-02-15":"除夕前一日","2026-02-16":"除夕","2026-02-17":"春節","2026-02-18":"春節","2026-02-19":"春節","2026-02-20":"春節補假",
  "2026-02-27":"和平紀念日補假","2026-02-28":"和平紀念日",
  "2026-04-03":"兒童節補假","2026-04-04":"兒童節","2026-04-05":"清明節","2026-04-06":"清明節補假",
  "2026-05-01":"勞動節","2026-06-19":"端午節","2026-09-25":"中秋節","2026-09-28":"教師節",
  "2026-10-09":"國慶日補假","2026-10-10":"國慶日","2026-10-25":"光復節","2026-10-26":"光復節補假","2026-12-25":"行憲紀念日",
  "2027-01-01":"開國紀念日",
  "2027-02-04":"除夕前一日","2027-02-05":"除夕","2027-02-06":"春節","2027-02-07":"春節","2027-02-08":"春節","2027-02-09":"春節補假","2027-02-10":"春節補假",
  "2027-02-28":"和平紀念日","2027-03-01":"和平紀念日補假",
  "2027-04-04":"兒童節","2027-04-05":"清明節","2027-04-06":"兒童節補假",
  "2027-04-30":"勞動節補假","2027-05-01":"勞動節","2027-06-09":"端午節","2027-09-15":"中秋節","2027-09-28":"教師節",
  "2027-10-10":"國慶日","2027-10-11":"國慶日補假","2027-10-25":"光復節","2027-12-24":"行憲紀念日補假","2027-12-25":"行憲紀念日","2027-12-31":"開國紀念日補假"
};
/* 這學期還沒加過的國定假日（同一天已經有任何會套到這班的假就不重複加） */
function attTwHolidaysToAdd(termId, classId){
  const [from, to] = attTermRange(termId);
  return Object.entries(ATT_TW_HOLIDAYS)
    .filter(([d]) => d >= from && d <= to)
    .filter(([d]) => !attHolidayList().some(h => h.date === d && (h.scope === "all" || attHolidayCovers(h, classId) || h.source === "tw-gov")))
    .map(([date, name]) => ({date, name}));
}
/* 學期裡還沒有國定假日資料的年份（例如上學期跨到隔年 1 月，但隔年的辦公日曆表還沒公布） */
function attTwMissing(termId){
  const [from, to] = attTermRange(termId);
  const have = new Set(Object.keys(ATT_TW_HOLIDAYS).map(d => d.slice(0, 4)));
  const out = [];
  for(let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++){
    if(have.has(String(y))) continue;
    const a = from > `${y}-01-01` ? from : `${y}-01-01`, b = to < `${y}-12-31` ? to : `${y}-12-31`;
    out.push({year:y, from:a, to:b});
  }
  return out;
}
function attTwMissingText(termId){
  return attTwMissing(termId).map(x => `${x.year} 年的國定假日還沒有資料（人事總處大約 6 月公布），${x.year}/${attMd(x.from)}～${attMd(x.to)} 的假日要自己在行事曆點那天「🏖 這天放假」補上`).join("；");
}
function attImportTwDialog(){
  attClosePop();
  const tid = classContext.termId, cid = classContext.classId;
  const [from, to] = attTermRange(tid);
  if(!Object.keys(ATT_TW_HOLIDAYS).some(d => d >= from && d <= to)) return showToast(`還沒有${termName(tid)}的國定假日資料（人事總處每年 6 月左右公布隔年的，要更新程式）`, {icon:"📅 ", ms:5000});
  const list = attTwHolidaysToAdd(tid, cid);
  const miss = attTwMissingText(tid);
  if(!list.length) return showToast(`${termName(tid)}的國定假日都已經加過了${miss ? `。注意：${miss}` : ""}`, {icon: miss ? "⚠️ " : "✅ ", ms: miss ? 8000 : undefined});
  const days = attClassWeekdays(tid, cid, getClassDates(tid, cid));
  const wd = d => SCHEDULE_WEEKDAY_NAMES[attWeekday(d)] || "";
  const m = document.createElement("div");
  m.id = "attModal";
  m.className = "att-modal";
  m.innerHTML = `
    <div class="att-modal-box" role="dialog" aria-label="匯入國定假日">
      <h3>📥 匯入${escapeHtml(termName(tid))}的國定假日</h3>
      <div class="small-muted">依人事行政總處公布的辦公日曆表。會設成「所有學校的課都放假」，每一班只在自己上課的星期幾看到。已經點過名的日子照樣算上課。</div>
      ${miss ? `<div class="att-tw-warn" role="note">⚠️ ${escapeHtml(miss)}。</div>` : ""}
      <div class="att-tw-list">
        ${list.map(x => `<label class="att-tw-row ${days.has(attWeekday(x.date)) ? "is-hit" : ""}"><input type="checkbox" value="${x.date}" checked> <b>${escapeHtml(attMd(x.date))}（${wd(x.date)}）</b> ${escapeHtml(x.name)}${days.has(attWeekday(x.date)) ? `<span class="att-tw-hit">這班停課</span>` : ""}</label>`).join("")}
      </div>
      <div class="att-modal-actions">
        <button class="btn ghost" onclick="attClosePop()">取消</button>
        <button class="btn primary" onclick="attImportTw()">匯入勾選的 ${list.length} 天</button>
      </div>
    </div>`;
  m.addEventListener("pointerdown", ev => { if(ev.target === m) attClosePop(); });
  m.addEventListener("change", () => { const n = m.querySelectorAll(".att-tw-list input:checked").length; const b = m.querySelector(".btn.primary"); b.textContent = `匯入勾選的 ${n} 天`; b.disabled = !n; });
  document.body.appendChild(m);
}
function attImportTw(){
  const m = document.getElementById("attModal");
  if(!m) return;
  const cid = classContext.classId;
  const picked = [...m.querySelectorAll(".att-tw-list input:checked")].map(i => i.value).filter(d => ATT_TW_HOLIDAYS[d]);
  const list = attHolidayList();
  picked.forEach(date => list.push({id:makeId(), date, reason:"國定假日", note:ATT_TW_HOLIDAYS[date], scope:"all", schoolId:attClassSchoolId(cid), classId:cid, exceptClassIds:[], source:"tw-gov"}));
  attClosePop();
  if(!picked.length) return;
  saveState();
  try{ markDirty("國定假日"); }catch(e){}
  render();
  try{ showToast(`已匯入 ${picked.length} 天國定假日（所有學校的課）`, {icon:"🏖 "}); }catch(e){}
}

/* ---------- 2026-12-11 記事提醒 ----------
   記事可以設「前幾天提醒」（例如期末考前 2 週提醒準備考卷）：
   到了提醒的日子，上課介面最上面出現提醒列（不管現在選哪一班都看得到），按「✓ 知道了」就收起來；過了那天自動不見。 */
const ATT_REMIND_OPTS = [[0,"不用"],[1,"前 1 天"],[3,"前 3 天"],[7,"前 1 週"],[14,"前 2 週"],[30,"前 1 個月"]];
function attAddDays(date, n){ const x = new Date(date + "T00:00:00"); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; }
function attDueReminders(){
  const now = today();
  return (Array.isArray(state.calendarNotes) ? state.calendarNotes : [])
    .filter(n => n && Number(n.remindDays) > 0 && !n.remindDone && n.date >= now && attAddDays(n.date, -Number(n.remindDays)) <= now)
    .sort((a, b) => a.date.localeCompare(b.date));
}
function attRemindersHtml(){
  const list = attDueReminders();
  if(!list.length) return "";
  const now = today();
  const left = d => { const n = Math.round((new Date(d + "T00:00:00") - new Date(now + "T00:00:00")) / 864e5); return n === 0 ? "就是今天" : n === 1 ? "明天" : `還有 ${n} 天`; };
  return `<section class="card col-12 att-remind" aria-label="提醒">
    ${list.map(n => `<div class="att-remind-row"><span class="att-remind-ic">🔔</span>
      <span class="att-remind-text"><b>${escapeHtml(attMd(n.date))}</b>${n.scope === "all" ? "" : `<span class="att-remind-cls">${escapeHtml(className(n.classId))}</span>`} ${escapeHtml(n.text)}<small>（${left(n.date)}）</small></span>
      <button class="btn small ghost" onclick="attRemindDone('${n.id}')">✓ 知道了</button></div>`).join("")}
  </section>`;
}
function attRemindDone(noteId){
  const n = attNotesList().find(x => x.id === noteId);
  if(!n) return;
  n.remindDone = true;
  saveState();
  try{ markDirty("行事曆提醒"); }catch(e){}
  render();
}

/* 收起來時，標題列寫接下來的記事和考試 */
function attCalUpcoming(termId, cid){
  const now = today();
  const ids = new Set(attCalView === "class" ? [cid] : attCalClasses(attCalView).map(c => c.id));
  const notes = (Array.isArray(state.calendarNotes) ? state.calendarNotes : []).filter(n => n && n.date >= now && (n.scope === "all" || ids.has(n.classId))).map(n => ({date:n.date, t:`${Number(n.remindDays) > 0 ? "🔔" : "📌"} ${attMd(n.date)} ${n.text}`}));
  const exams = [...ids].flatMap(id => Object.entries(attExamDays(termId, id)).filter(([d]) => d >= now).map(([d, name]) => ({date:d, t:`📝 ${attMd(d)} ${ids.size > 1 ? className(id) + " " : ""}${name}`})));
  return [...notes, ...exams].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2);
}

/* ---------- 出席表 ---------- */
let attCurrentStudents = [];

function renderClassroomAttendanceTable(students){
  attClosePop();
  attCurrentStudents = students || [];
  const termId = classContext.termId, cid = classContext.classId;
  const dates = getClassDates(termId, cid);
  const holidays = attHolidaysFor(termId, cid, dates);
  const holByDate = new Map(holidays.map(h => [h.date, h]));
  const cols = [...new Set([...dates, ...holidays.map(h => h.date)])].sort();
  const now = today();
  const N = students.length;
  const ind = classIsIndividual(cid);

  const rows = students.map(s => {
    let present = 0, marked = 0;
    dates.forEach(d => { const st = attendanceStatus(s.id, cid, d); if(st){ marked++; if(attIsAttended(st)) present++; } });
    return {s, present, marked, rate: marked ? Math.round(present / marked * 100) : null};
  });
  const span = cols.length ? `${cols[0].slice(5)}～${cols[cols.length-1].slice(5)}` : "";
  const upcoming = attCalUpcoming(termId, cid);
  /* 上面的點名數字：只在選的日期是上課日時顯示（不是上課日會變成「全班都未點名」，容易誤會） */
  const sd = classContext.date, sdIsClass = dates.includes(sd);

  const headCell = d => {
    const h = holByDate.get(d);
    const cls = `${d === now ? "att-today" : ""} ${d > now ? "att-future" : ""} ${h ? "att-hol-head" : ""}`;
    if(h) return `<th class="${cls}" data-date="${d}"><button class="att-head" onclick="attHolidayTap(this,'${h.id}')">${escapeHtml(d.slice(5))}<small>🏖 放假</small></button></th>`;
    const mk = attIsMakeup(termId, cid, d), ex = attExamName(termId, cid, d), notes = attNotesFor(cid, d), mv = attMoveTo(termId, cid, d);
    const tip = [mv ? `調課（原本 ${attMd(mv.from)}）` : "", ex, attNotesTitle(notes)].filter(Boolean).join("\n");
    return `<th class="${cls} ${mk ? "att-makeup" : ""} ${mv ? "att-moved" : ""} ${ex ? "att-exam" : ""}" data-date="${d}"><button class="att-head" onclick="attHeadTap(this,'${d}')" ${tip ? `title="${escapeHtml(tip)}"` : ""}>${escapeHtml(d.slice(5))}<small>${d === now ? "今天" : "星期" + (SCHEDULE_WEEKDAY_NAMES[attWeekday(d)] || "")}</small>${mk || mv || ex || notes.length ? `<span class="att-tags">${mv ? `<span class="att-move-tag" title="調課（原本 ${escapeHtml(attMd(mv.from))}）">調</span>` : ""}${mk ? `<span class="att-makeup-tag" title="補課／加課">補</span>` : ""}${ex ? `<span class="att-exam-tag">考</span>` : ""}${notes.length ? `<span class="att-note-tag" title="${escapeHtml(attNotesTitle(notes))}">📌</span>` : ""}</span>` : ""}</button></th>`;
  };
  const bodyCell = (s, d, ri) => {
    const h = holByDate.get(d);
    if(h){
      if(ri) return "";
      return `<td class="att-hol-td" rowspan="${N + 1}"><div class="att-hol" onclick="attHolidayTap(this,'${h.id}')"><span class="att-hol-ic">🏖</span><span class="att-hol-text">${escapeHtml(attHolidayLabel(h))}</span></div></td>`;
    }
    const status = attendanceStatus(s.id, cid, d);
    const exp = !ind || studentExpectedOn(cid, s.id, d);
    const cls = `${d === now ? "att-today" : ""} ${d > now ? "att-future" : ""} ${exp ? "" : "att-off"}`;
    if(!exp && !status) return `<td class="${cls}"><button class="btn small attendance-cell att-off-cell" aria-label="${escapeHtml(s.name)} ${d} 不用上" onclick="attCellTap(this,'${s.id}','${d}')">不用上</button></td>`;
    return `<td class="${cls}"><button class="btn small ${statusClass(status)} attendance-cell" aria-label="${escapeHtml(s.name)} ${d} ${status ? statusText(status) : "未點名"}${exp ? "" : " 補課"}" onclick="attCellTap(this,'${s.id}','${d}')">${attendanceShortText(status)}${exp ? "" : `<span class="att-cell-mk">補</span>`}</button></td>`;
  };
  const totalCell = d => {
    if(holByDate.has(d)) return "";
    const p = students.filter(s => attIsAttended(attendanceStatus(s.id, cid, d))).length;
    const m = students.filter(s => attendanceStatus(s.id, cid, d)).length;
    const due = ind ? students.filter(s => studentExpectedOn(cid, s.id, d) || attendanceStatus(s.id, cid, d)).length : N;
    return `<td class="att-total ${d === now ? "att-today" : ""}">${m ? `${p}/${due}` : ""}</td>`;
  };

  document.getElementById("classroomBody").innerHTML = `
    <div class="attendance-summary att-sum-line">
      ${sdIsClass ? `<b class="att-sum-day">${sd === now ? "今天" : attMd(sd)}</b><span class="att-sum-n">${ind ? `該來 ${attExpected(cid, sd, students).map(x => x.name).join("、") || "0 人"}` : `全班 ${N} 人`}</span>
      ${[["present","出席"],["leave","請假"],["sick","病假"],["late","遲到"],["absent","缺席"]].map(([v, t]) => { const c = students.filter(s => attendanceStatus(s.id, cid, sd) === v).length; return `<span class="att-sum-item ${statusClass(v)} ${c ? "" : "is-zero"}">${t} ${c}</span>`; }).join("")}
      ${(() => { const c = attExpected(cid, sd, students).filter(s => !attendanceStatus(s.id, cid, sd)).length; return `<span class="att-sum-item att-sum-unset ${c ? "" : "is-zero"}">未點名 ${c}</span>`; })()}` : `<span class="att-sum-off">${sd === now ? "今天" : attMd(sd)}沒有課</span>`}
    </div>

    <details class="card att-dates att-cal" ${attDatesOpen ? "open" : ""} ontoggle="attCalToggle(this.open)">
      <summary><span class="att-cal-sum">📅 行事曆${attCalView !== "class" ? `（${escapeHtml(attCalViewLabel(attCalView))}・${attCalClasses(attCalView).length} 班）` : `｜上課 ${dates.length} 堂${span ? `（${span}）` : ""}${holidays.length ? `、放假 ${holidays.length} 天` : ""}`}</span>${upcoming.map(u => `<span class="att-cal-up">${escapeHtml(u.t)}</span>`).join("")}<span class="att-dates-edit"><span class="when-closed">打開月曆</span><span class="when-open">收起來</span></span></summary>
      ${attCalendarHtml(termId, cid, dates, N)}
    </details>

    ${N && cols.length ? `
      <div class="att-hint small-muted">點空白格打勾；點已經點過的格子可以改成假、病、遲、缺；點日期可以「全班到齊」或設成放假。</div>
      <div class="att-wrap" id="attWrap" onscroll="attClosePop()">
        <table class="table attendance-table attendance-grid">
          <thead><tr>
            <th class="att-name-h">姓名 / 出席率</th>
            ${cols.map(headCell).join("")}
          </tr></thead>
          <tbody>
          ${rows.map((r, ri) => `
            <tr>
              <td class="att-name">
                <b>${escapeHtml(r.s.name)}</b><br>
                <span class="small-muted">${escapeHtml(seatOf(r.s, cid) || "-")}號｜${r.rate === null ? "還沒點名" : `出席率 ${r.rate}%`}</span>
              </td>
              ${cols.map(d => bodyCell(r.s, d, ri)).join("")}
            </tr>`).join("")}
            <tr class="att-total-row">
              <td class="att-name"><b>出席人數</b></td>
              ${cols.map(totalCell).join("")}
            </tr>
          </tbody>
        </table>
      </div>
    ` : `<div class="note">請先在「📅 上課日期」產生每週日期，或確認此課程有學生。</div>`}
  `;
  attRestoreScroll(`${termId}__${cid}`, cols, now);
}

/* 同一班重畫時維持原本捲動位置（點完格子不會跳走）；換班或第一次打開時捲到今天 */
function attRestoreScroll(key, cols, now){
  const wrap = document.getElementById("attWrap");
  if(!wrap) return;
  const apply = () => {
    if(attLastScroll.key === key){ wrap.scrollLeft = attLastScroll.left; }
    else{
      const target = cols.find(d => d >= now) || cols[cols.length - 1];
      const th = target && wrap.querySelector(`th[data-date="${target}"]`);
      const nameW = wrap.querySelector(".att-name-h")?.offsetWidth || 130;
      if(th){
        const x = th.getBoundingClientRect().left - wrap.getBoundingClientRect().left + wrap.scrollLeft;
        wrap.scrollLeft = Math.max(0, x - nameW - th.offsetWidth * 2);
      }
    }
    attLastScroll = {key, left: wrap.scrollLeft};
  };
  apply();
  wrap.addEventListener("scroll", () => { attLastScroll = {key, left: wrap.scrollLeft}; }, {passive:true});
}

/* 切換上課介面分頁或左邊選單後再回到出席表＝重新打開，要捲到今天
   （整頁重畫時表格也會被換掉，所以不能用「畫面上有沒有表格」判斷） */
document.addEventListener("click", ev => {
  try{ if(ev.target.closest?.(".classroom-tabs button, .nav button")) attLastScroll = {key:"", left:0}; }catch(e){}
}, true);
