import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2027-01-01 個別上課的班（例如晚上的鋼琴學生，每位學生時間不同）
   - 課表：勾「是個別上課」後，時段可以選學生；「⏭ 從某天起改」舊的時段到前一天、新的從那天開始
   - 出席表：那天不用來的學生標「不用上」（不算未點名）、別天來上課那格標「補」；出席人數只算該來的人；全班到齊只替該來的人打勾
   - 行事曆寫那天是誰的課；點名頁不用上的排後面；開始上課只列現在這個時段的學生（可以顯示全班）
   - 產生日期照每一筆時段有效的期間排 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
const sch={id:"indSch",name:"小窩測試",active:true};state.schools.push(sch);
const c={id:"indCls",name:"鋼琴學生",schoolId:sch.id,active:true};state.classes.push(c);
[["indA","子瑜"],["indB","朱萍"]].forEach(([id,name],i)=>{state.students.push({id,name,active:true,seat:String(i+1)});state.enrollments.push({id:makeId(),studentId:id,classId:c.id});});
window.__keepSched=JSON.stringify(state.classSchedule||[]);
saveState();document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}`);

// 1. 課表設定：勾個別上課、選學生新增時段
const r1=JSON.parse(await d.ev(`settingsTab="schedule";window.__scheduleSchoolPick="indSch";window.__scheduleClassPick="indCls";document.querySelector('.nav button[data-page="settings"]').click();${W}300${E}
const r={noStudentSel:!document.getElementById("newScheduleStudent"),ind:!!document.querySelector(".sched-ind input")};
document.querySelector(".sched-ind input").click();${W}300${E}
r.flag=classIsIndividual("indCls");const sel=document.getElementById("newScheduleStudent");r.opts=[...(sel?.options||[])].map(o=>o.text);
const add=(sid,day,sh,eh)=>{document.getElementById("newScheduleStudent").value=sid;document.getElementById("newScheduleDay").value=String(day);document.getElementById("newScheduleStartHour").value=sh;document.getElementById("newScheduleStartMin").value="00";document.getElementById("newScheduleEndHour").value=eh;document.getElementById("newScheduleEndMin").value="40";addScheduleEntry();};
add("indA",3,"19","19");${W}200${E}add("indB",1,"20","20");${W}200${E}
const mine=state.classSchedule.filter(e=>e.classId==="indCls");r.entries=mine.map(e=>[e.studentId,e.dayOfWeek,e.startTime,e.endTime]);
const rows=[...document.querySelectorAll("#settingsBody table tr")].filter(tr=>/鋼琴學生/.test(tr.innerText)).map(tr=>tr.innerText.replace(/\\s+/g," "));r.rows=rows;
return JSON.stringify(r)`));
ok("課表：一般班沒有「學生」欄；勾「鋼琴學生是個別上課」後可以選學生（整班、子瑜、朱萍）",r1.noStudentSel&&r1.ind&&r1.flag&&JSON.stringify(r1.opts)==='["（整班）","子瑜","朱萍"]',r1);
ok("選學生新增時段：記下是哪位學生；課表列出學生和「一直」有效、有「⏭ 從某天起改」",JSON.stringify(r1.entries)==='[["indA",3,"19:00","19:40"],["indB",1,"20:00","20:40"]]'&&r1.rows.length===2&&r1.rows.some(x=>/星期三.*子瑜.*一直/.test(x))&&r1.rows.some(x=>/星期一.*朱萍.*一直/.test(x))&&r1.rows.every(x=>/從某天起改/.test(x)),r1);

// 2. 出席表
const r2=JSON.parse(await d.ev(`const T="116-2";classContext.termId=T;classContext.schoolId="indSch";classContext.classId="indCls";classContext.date="2028-03-08";classContext.__manualOverride=true;
saveClassDates(T,"indCls",["2028-03-06","2028-03-08","2028-03-13","2028-03-15"]);
document.querySelector('.nav button[data-page="classroom"]').click();${W}200${E}classroomTab="attendance";render();${W}300${E}
const cellTxt=(sid,dt)=>[...document.querySelectorAll("#attWrap .attendance-cell")].find(b=>(b.getAttribute("onclick")||"").includes("'"+sid+"','"+dt+"'"))?.innerText.trim();
const tot=dt=>{const i=[...document.querySelectorAll("#attWrap thead th")].findIndex(th=>th.dataset.date===dt);return document.querySelector("#attWrap .att-total-row").children[i]?.innerText.trim();};
const r={a06:cellTxt("indA","2028-03-06"),b06:cellTxt("indB","2028-03-06"),a08:cellTxt("indA","2028-03-08"),b08:cellTxt("indB","2028-03-08"),
 sum:document.querySelector(".att-sum-line").innerText.replace(/\\s+/g," "),mk08:!!document.querySelector('#attWrap th[data-date="2028-03-08"] .att-makeup-tag'),mk06:!!document.querySelector('#attWrap th[data-date="2028-03-06"] .att-makeup-tag')};
setAttendance("indA","indCls","2028-03-08","present");${W}200${E}r.t1=tot("2028-03-08");
setAttendance("indB","indCls","2028-03-08","present");${W}200${E}r.t2=tot("2028-03-08");r.b08b=cellTxt("indB","2028-03-08");r.b08mk=!![...document.querySelectorAll("#attWrap .attendance-cell")].find(b=>(b.getAttribute("onclick")||"").includes("'indB','2028-03-08'"))?.querySelector(".att-cell-mk");
state.attendance=state.attendance.filter(a=>!(a.studentId==="indB"&&a.date==="2028-03-08"));render();${W}200${E}
const t0=window.today;window.today=()=>"2028-12-31";attHeadTap(document.querySelector('#attWrap th[data-date="2028-03-13"] .att-head'),"2028-03-13");${W}80${E}r.headAll=[...document.querySelectorAll("#attPop .att-pop-btn")].map(b=>b.innerText).find(t=>/全班到齊/.test(t));window.today=t0;attClosePop();
attAllPresent("2028-03-13");${W}200${E}r.all13={a:attendanceStatus("indA","indCls","2028-03-13"),b:attendanceStatus("indB","indCls","2028-03-13")};
r.rates=[...document.querySelectorAll("#attWrap td.att-name .small-muted")].map(x=>x.innerText);
return JSON.stringify(r)`));
ok("出席表：那天不用來的學生寫「不用上」（星期一子瑜、星期三朱萍），該來的還是空白；日期不會整欄標「補」",r2.a06==="不用上"&&r2.b06==="—"&&r2.a08==="—"&&r2.b08==="不用上"&&!r2.mk08&&!r2.mk06,r2);
ok("上面的摘要寫「該來 子瑜」，未點名只算該來的人",/3\/8/.test(r2.sum)&&/該來 子瑜/.test(r2.sum)&&!/全班 2 人/.test(r2.sum)&&/未點名 1/.test(r2.sum),r2.sum);
ok("出席人數只算那天該來的人（1/1）；不用上的學生那天來了，那格標「補」，人數變 2/2",r2.t1==="1/1"&&r2.t2==="2/2"&&r2.b08mk&&/✓|出/.test(r2.b08b),r2);
ok("「全班到齊」只算、只替那天該來的人打勾（星期一只有朱萍）；出席率只算點過名的",/1 人還沒點/.test(r2.headAll||"")&&r2.all13.b==="present"&&!r2.all13.a&&r2.rates.every(x=>/100%/.test(x)),r2);

// 3. 行事曆、點名頁
const r3=JSON.parse(await d.ev(`attCalSpan="month";attCalMonth="2028-03";attCalView="class";render();${W}200${E}
const r={who08:document.querySelector('.att-cal-cell[data-date="2028-03-08"] .cal-who')?.textContent,who06:document.querySelector('.att-cal-cell[data-date="2028-03-06"] .cal-who')?.textContent};
attCalView="school";render();${W}200${E}r.multi08=document.querySelector('.att-cal-cell[data-date="2028-03-08"]').textContent.replace(/\\s+/g," ");
attCalMultiTap(document.querySelector(".att-cal-bar"),"2028-03-06");${W}80${E}r.pop06=document.getElementById("attPop").innerText.replace(/\\s+/g," ");attClosePop();
attCalView="class";classroomTab="rollcall";render();${W}300${E}
const cards=[...document.querySelectorAll("#studentCards .rc-card")];r.order=cards.map(c=>c.querySelector(".student-name").innerText);r.off=cards.map(c=>c.classList.contains("rc-off"));r.offTag=cards[1]?.querySelector(".rc-off-tag")?.innerText;
return JSON.stringify(r)`));
ok("行事曆寫那天是誰的課（3/8 子瑜、3/6 朱萍）；看整間學校時寫「鋼琴學生（子瑜）」",r3.who08==="子瑜"&&r3.who06==="朱萍"&&/鋼琴學生（子瑜）/.test(r3.multi08)&&/鋼琴學生（朱萍）/.test(r3.pop06),r3);
ok("點名頁：那天該來的排前面，不用來的變淡、標「今天不用上」",JSON.stringify(r3.order)==='["子瑜","朱萍"]'&&JSON.stringify(r3.off)==="[false,true]"&&r3.offTag==="今天不用上",r3);

// 4. 從某天起改時間；產生日期照時段有效的期間排
const r4=JSON.parse(await d.ev(`const T="116-2";const sa=state.classSchedule.find(e=>e.classId==="indCls"&&e.studentId==="indA");
settingsTab="schedule";document.querySelector('.nav button[data-page="settings"]').click();${W}300${E}
const r={};
[...document.querySelectorAll("#settingsBody table tr")].find(tr=>/子瑜/.test(tr.innerText)).querySelector('button[onclick^="scheduleChangeDialog"]').click();${W}100${E}
const m=document.getElementById("schedModal");r.title=m.querySelector("h3").innerText;
m.querySelector("#schedChFrom").value="2028-03-20";m.querySelector("#schedChDay").value="4";m.querySelector("#schedChSH").value="18";m.querySelector("#schedChSM").value="30";m.querySelector("#schedChEH").value="19";m.querySelector("#schedChEM").value="10";
m.querySelector(".btn.primary").click();${W}300${E}
const mine=state.classSchedule.filter(e=>e.classId==="indCls"&&e.studentId==="indA");r.entries=mine.map(e=>[e.dayOfWeek,e.startTime,e.endTime,e.from||"",e.until||""]);
r.rows=[...document.querySelectorAll("#settingsBody table tr")].filter(tr=>/子瑜/.test(tr.innerText)).map(tr=>tr.innerText.replace(/\\s+/g," "));
const nw=mine.find(e=>e.from);scheduleChangeDialog(nw.id);${W}80${E}const m2=document.getElementById("schedModal");m2.querySelector("#schedChFrom").value="2028-03-10";m2.querySelector(".btn.primary").click();${W}80${E}
r.bad=m2.querySelector("#schedChMsg").innerText;r.stillOpen=!!document.getElementById("schedModal");m2.remove();
r.exp={w15:studentExpectedOn("indCls","indA","2028-03-15"),w22:studentExpectedOn("indCls","indA","2028-03-22"),t23:studentExpectedOn("indCls","indA","2028-03-23"),t16:studentExpectedOn("indCls","indA","2028-03-16")};
r.mk={w22:attIsMakeup(T,"indCls","2028-03-22"),w15:attIsMakeup(T,"indCls","2028-03-15"),t23:attIsMakeup(T,"indCls","2028-03-23")};
r.gen=attScheduleWeekly(T,"indCls","2028-03-06",4);
return JSON.stringify(r)`));
ok("「⏭ 從某天起改」：子瑜從 3/20 起改星期四 18:30–19:10；舊的時段到 3/19 為止，課表列出兩段期間",/子瑜從某天起改時間/.test(r4.title)&&JSON.stringify(r4.entries)==='[[3,"19:00","19:40","","2028-03-19"],[4,"18:30","19:10","2028-03-20",""]]'&&r4.rows.length===2&&r4.rows.some(x=>/～3\/19/.test(x)&&!/從某天起改/.test(x))&&r4.rows.some(x=>/3\/20～/.test(x)&&/從某天起改/.test(x)),r4);
ok("改時間的日期不能早於這段時段開始的那天",/3\/20 以後/.test(r4.bad)&&r4.stillOpen,r4);
ok("改了以後：3/20 以前星期三、以後星期四是子瑜的課；星期三 3/22 沒人上課才算補課",r4.exp.w15&&!r4.exp.w22&&r4.exp.t23&&!r4.exp.t16&&r4.mk.w22&&!r4.mk.w15&&!r4.mk.t23,r4);
ok("產生日期照每一筆時段的期間排：朱萍每週一，子瑜 3/20 前星期三、之後星期四",JSON.stringify(r4.gen)==='["2028-03-06","2028-03-08","2028-03-13","2028-03-15","2028-03-20","2028-03-23","2028-03-27","2028-03-30"]',r4.gen);

// 5. 開始上課：只列現在這個時段的學生，可以顯示全班；今天的課寫是誰
const r5=JSON.parse(await d.ev(`const wd=new Date().getDay();const keep=JSON.stringify(state.classSchedule);
state.classSchedule=[{id:"nowA",schoolId:"indSch",classId:"indCls",studentId:"indA",dayOfWeek:wd,startTime:"00:00",endTime:"23:59",active:true},{id:"laterB",schoolId:"indSch",classId:"indCls",studentId:"indB",dayOfWeek:wd,startTime:"23:59",endTime:"23:59",active:true}];
classContext.termId=currentAcademicTermId();classContext.date=today();classContext.schoolId="indSch";classContext.classId="indCls";classContext.__manualOverride=true;
const r={today:todayScheduleHtml().includes("鋼琴學生（子瑜）")};
enterStartClassMode();${W}1200${E}hideDeviceLockWarning?.();
const names=()=>[...document.querySelectorAll("[data-v1529-card] .v1529-name")].map(x=>x.innerText);
r.n1=names();r.sub=document.querySelector(".v1529-sub")?.innerText.replace(/\\s+/g," ");
document.querySelector(".v1529-ind-btn").click();${W}500${E}r.n2=names();r.btn2=document.querySelector(".v1529-ind-btn")?.innerText;
document.querySelector(".v1529-ind-btn").click();${W}500${E}r.n3=names();
exitStartClassMode();${W}400${E}
setClassIndividual("indCls",false);${W}200${E}r.off={exp:studentExpectedOn("indCls","indA","2028-03-06"),st:st106Students().map(s=>s.name)};
state.classSchedule=JSON.parse(keep);
return JSON.stringify(r)`));
ok("今天的課寫「鋼琴學生（子瑜）」",r5.today,r5);
ok("開始上課：依現在的時間只列子瑜，上面寫「👤 子瑜」和「👥 顯示全班（2）」；按了列出全班，再按回來",JSON.stringify(r5.n1)==='["子瑜"]'&&/👤 子瑜/.test(r5.sub)&&/顯示全班（2）/.test(r5.sub)&&r5.n2.length===2&&/只看這時段的學生/.test(r5.btn2)&&JSON.stringify(r5.n3)==='["子瑜"]',r5);
ok("取消「個別上課」就回到一般班：每個人每堂都要上、開始上課列全班",r5.off.exp&&r5.off.st.length===2,r5.off);

await d.ev(`state.classSchedule=JSON.parse(__keepSched);state.attendance=state.attendance.filter(a=>a.classId!=="indCls");state.enrollments=state.enrollments.filter(e=>e.classId!=="indCls");state.students=state.students.filter(s=>!["indA","indB"].includes(s.id));state.classes=state.classes.filter(c=>c.id!=="indCls");state.schools=state.schools.filter(s=>s.id!=="indSch");saveState();`);
console.log("errs",d.errs,"fails",fail);done(fail?1:0);
