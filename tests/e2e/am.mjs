import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-08 出席表重新設計
   - 點空白格打勾；點有狀態的格子跳出小選單（出席／假／病／遲／缺／清除）；還沒到的日期點了也是跳選單
   - 點日期標題：全班到齊、設成放假
   - 放假日：整欄直排寫原因；可以只套這班／整間學校／所有課；學校和全部的假只出現在這班上課的星期幾；
     那天已經點過名就不能設成放假；可以只有這班改回上課，或整個假日刪除；放假日不算上課日
   - 出席率只算已點名的課；今天欄標色、打開時捲到今天；同一班重畫時捲動位置不跳走；日期設定收起來 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const dayStr=off=>`(()=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+(${off}));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")})()`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
window.__cid=classContext.classId;window.__ids=studentsByClass(__cid).map(s=>s.id);window.__D=k=>({m70:${dayStr(-70)},m14:${dayStr(-14)},m7:${dayStr(-7)},t:today(),p7:${dayStr(7)},p14:${dayStr(14)}})[k];
document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}
classContext.date=today();generateWeeklyClassDates(classContext.termId,__cid,__D("m14"),4);classroomTab="attendance";render();${W}300${E}`);
const cell=(sid,date)=>`[...document.querySelectorAll("#attWrap .attendance-cell")].find(b=>(b.getAttribute("onclick")||"").includes("'"+${sid}+"','"+${date}+"'"))`;
const head=date=>`document.querySelector('#attWrap th[data-date="'+${date}+'"] .att-head')`;
const pop=`document.getElementById("attPop")`;
/* 行事曆：切到那個月、回傳那一天的格子 */
const calCell=date=>`(()=>{attCalSpan="month";attCalMonth=(${date}).slice(0,7);render();return document.querySelector('.att-cal-cell[data-date="'+(${date})+'"]')})()`;
const popBtn=re=>`[...document.querySelectorAll("#attPop .att-pop-btn")].find(b=>${re}.test(b.innerText))`;

// 1. 版面
const r1=JSON.parse(await d.ev(`const det=document.querySelector("details.att-dates");
return JSON.stringify({oldNote:/整學期出席表/.test(document.getElementById("classroomBody").innerText),detOpen:det?.open,sum:det?.querySelector("summary")?.innerText,
 cols:document.querySelectorAll("#attWrap th[data-date]").length,todayTh:!!document.querySelector('#attWrap th.att-today[data-date="'+today()+'"]'),
 todayTd:document.querySelectorAll("#attWrap td.att-today").length,chips:document.querySelector(".attendance-summary").innerText,rate:document.querySelector("#attWrap td.att-name .small-muted").innerText,
 future:document.querySelectorAll('#attWrap td.att-future .attendance-cell').length,n:__ids.length})`));
ok("版面：黃色說明拿掉；行事曆收成一行「📅 行事曆｜上課 4 堂」；今天那一欄標色；還沒到的日期變淡；上面今天的點名數字縮成一行（今天 全班 N 人 … 未點名 N）",!r1.oldNote&&r1.detOpen===false&&/行事曆｜上課 4 堂/.test(r1.sum)&&r1.cols===4&&r1.todayTh&&r1.todayTd===r1.n+1&&r1.future===r1.n&&new RegExp(`今天[\\s\\S]*全班 ${r1.n} 人[\\s\\S]*未點名 ${r1.n}`).test(r1.chips)&&!/學期/.test(r1.chips)&&/還沒點名/.test(r1.rate),r1);

// 1b. 行事曆預設只看「這週＋下週」兩排；可以切整個月（記在這台裝置）；◀ ▶ 一次兩週；產生每週日期縮成一行
const r1b=JSON.parse(await d.ev(`document.querySelector("details.att-dates").open=true;${W}150${E}
const cells=()=>[...document.querySelectorAll(".att-cal-grid .att-cal-cell:not(.is-blank)")].map(c=>c.dataset.date);
const c0=cells();const title0=document.querySelector(".att-cal-title").innerText;const on0=document.querySelector(".att-cal-span .on")?.innerText;const noNow0=!document.querySelector(".att-cal-now");
document.querySelector('.att-cal-nav[aria-label="後兩週"]').click();${W}150${E}const c1=cells();const now1=document.querySelector(".att-cal-now")?.innerText;
document.querySelector(".att-cal-now").click();${W}150${E}const back=cells()[0]===c0[0];
[...document.querySelectorAll(".att-cal-span button")].find(b=>b.innerText==="整個月").click();${W}150${E}const cm=cells();const stored=localStorage.getItem("bt_att_cal_span");const titleM=document.querySelector(".att-cal-title").innerText;
const gen=!!document.querySelector(".att-cal-gen .att-gen-row #attendanceStartDate")&&!!document.querySelector(".att-gen-row #attendanceWeeks");
[...document.querySelectorAll(".att-cal-span button")].find(b=>b.innerText==="兩週").click();${W}150${E}const stored2=localStorage.getItem("bt_att_cal_span");
document.querySelector("details.att-dates").open=false;${W}100${E}
const t=today(),dim=new Date(Number(t.slice(0,4)),Number(t.slice(5,7)),0).getDate();
return JSON.stringify({c0,title0,on0,noNow0,c1,now1,back,cm:cm.length,dim,stored,titleM,gen,stored2,t,sun:attWeekday(c0[0])})`));
ok("行事曆預設「兩週」：14 格、從星期日開始、包含今天，標題寫「m/d～m/d」",r1b.on0==="兩週"&&r1b.c0.length===14&&r1b.sun===0&&r1b.c0.includes(r1b.t)&&/～/.test(r1b.title0)&&r1b.noNow0,r1b);
ok("▶ 一次往後兩週，出現「回到這週」可以回來；切「整個月」顯示整個月、記在這台裝置；產生每週日期縮成一行",r1b.c1[0]===(()=>{const x=new Date(r1b.c0[0]+"T00:00:00");x.setDate(x.getDate()+14);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")})()&&r1b.now1==="回到這週"&&r1b.back&&r1b.cm===r1b.dim&&r1b.stored==="month"&&/年.*月/.test(r1b.titleM)&&r1b.gen&&r1b.stored2==="2w",r1b);

// 2. 點空白格 → 直接打勾；點已打勾 → 選單 → 假；再點 → 清除（點數還原）
const r2=JSON.parse(await d.ev(`const sid=__ids[0];const p0=Number(state.points[sid])||0;
${cell("sid",'__D("m14")')}.click();${W}200${E}const st1=attendanceStatus(sid,__cid,__D("m14"));const p1=Number(state.points[sid])||0;const noPop1=!${pop};
const rate1=document.querySelector("#attWrap td.att-name .small-muted").innerText;
${cell("sid",'__D("m14")')}.click();${W}100${E}const pp=${pop};const btns=[...pp.querySelectorAll(".att-pop-btn")].map(b=>b.innerText.trim());const on=pp.querySelector(".att-pop-btn.on")?.innerText.trim();
[...pp.querySelectorAll(".att-pop-btn")].find(b=>b.innerText.trim()==="假").click();${W}200${E}const st2=attendanceStatus(sid,__cid,__D("m14"));const p2=Number(state.points[sid])||0;const gone=!${pop};
const txt2=${cell("sid",'__D("m14")')}.innerText;const rate2=document.querySelector("#attWrap td.att-name .small-muted").innerText;
${cell("sid",'__D("m14")')}.click();${W}100${E}[...${pop}.querySelectorAll(".att-pop-btn")].find(b=>b.innerText.trim()==="清除").click();${W}200${E}
return JSON.stringify({p0,st1,p1,noPop1,rate1,btns,on,st2,p2,gone,txt2,rate2,st3:attendanceStatus(sid,__cid,__D("m14")),p3:Number(state.points[sid])||0,dirty:syncStatus.dirty,ap:Number(state.settings.attendPoint||0)})`));
ok("點空白格直接打勾（不跳選單），點數加上去，出席率只算已點名的課（100%）",r2.st1==="present"&&r2.noPop1&&r2.p1===r2.p0+r2.ap&&/出席率 100%/.test(r2.rate1),r2);
ok("點已打勾的格子跳出選單：✓出席 假 病 遲 缺 清除，目前狀態有標示",JSON.stringify(r2.btns)===JSON.stringify(["✓ 出席","假","病","遲","缺","清除"])&&r2.on==="✓ 出席",r2);
ok("選「假」：改成請假、選單關掉、格子顯示「假」、出席點數收回",r2.st2==="leave"&&r2.gone&&r2.txt2==="假"&&r2.p2===r2.p0&&/出席率 0%/.test(r2.rate2),r2);
ok("選「清除」：回到未點名，點數跟原本一樣，標成要上傳",r2.st3===""&&r2.p3===r2.p0&&r2.dirty,r2);

// 3. 還沒到的日期：點了跳選單（可以先記請假），不會直接打勾；點選單外面會關掉
const r3=JSON.parse(await d.ev(`const sid=__ids[1];${cell("sid",'__D("p7")')}.click();${W}100${E}const opened=!!${pop};const st0=attendanceStatus(sid,__cid,__D("p7"));
document.body.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));${W}50${E}const closed=!${pop};
${cell("sid",'__D("p7")')}.click();${W}100${E}[...${pop}.querySelectorAll(".att-pop-btn")].find(b=>b.innerText.trim()==="假").click();${W}200${E}
return JSON.stringify({opened,st0,closed,st:attendanceStatus(sid,__cid,__D("p7"))})`));
ok("還沒到的日期點了跳選單、不會直接打勾，可以先記請假；點外面選單關掉",r3.opened&&r3.st0===""&&r3.closed&&r3.st==="leave",r3);

// 4. 日期標題 → 全班到齊
const r4=JSON.parse(await d.ev(`setAttendance(__ids[2],__cid,__D("m7"),"sick");${W}200${E}${head('__D("m7")')}.click();${W}100${E}
const t=${pop}.innerText;[...${pop}.querySelectorAll(".att-pop-btn")].find(b=>/全班到齊/.test(b.innerText)).click();${W}300${E}
const sts=__ids.map(id=>attendanceStatus(id,__cid,__D("m7")));const i=[...document.querySelectorAll("#attWrap th[data-date]")].findIndex(th=>th.dataset.date===__D("m7"));
const tot=document.querySelectorAll("#attWrap .att-total-row td")[i+1]?.innerText;
${head('__D("p7")')}.click();${W}100${E}const futTxt=${pop}.innerText;
return JSON.stringify({t,sts,tot,futTxt,n:__ids.length})`));
ok("點日期標題 →「✓ 全班到齊（N 人還沒點）」：還沒點的都打勾，已經記病假的不動，最下面出席人數更新",new RegExp(`全班到齊（${r4.n-1} 人還沒點）`).test(r4.t)&&r4.sts.filter(s=>s==="present").length===r4.n-1&&r4.sts[2]==="sick"&&r4.tot===`${r4.n-1}/${r4.n}`,r4);
ok("還沒到的日期，標題選單沒有「全班到齊」，只能設放假",!/全班到齊/.test(r4.futTxt)&&/這天放假/.test(r4.futTxt),r4);

// 5. 設成放假（颱風假 → 預設整間學校）
await d.ev(`window.__cid2=state.classes.find(c=>c.id!==__cid&&c.schoolId===state.classes.find(x=>x.id===__cid).schoolId)?.id;
 if(!__cid2){const c=state.classes.find(x=>x.id===__cid);const n={...c,id:makeId(),name:"同校別班"};state.classes.push(n);window.__cid2=n.id;}
 const sch={id:makeId(),name:"別的學校",active:true};state.schools.push(sch);const c3={...state.classes.find(x=>x.id===__cid),id:makeId(),name:"別校班",schoolId:sch.id};state.classes.push(c3);window.__cid3=c3.id;
 generateWeeklyClassDates(classContext.termId,__cid2,__D("m14"),4);generateWeeklyClassDates(classContext.termId,__cid3,__D("m14"),4);
 const c4={...state.classes.find(x=>x.id===__cid),id:makeId(),name:"別天上課班"};state.classes.push(c4);window.__cid4=c4.id;generateWeeklyClassDates(classContext.termId,__cid4,${dayStr(-13)},4);
 classContext.classId=__cid;classroomTab="attendance";render();${W}300${E}`);
const r5=JSON.parse(await d.ev(`setAttendance(__ids[0],__cid,__D("t"),"present");${W}200${E}${head('__D("t")')}.click();${W}100${E}[...${pop}.querySelectorAll(".att-pop-btn")].find(b=>/這天放假/.test(b.innerText)).click();${W}200${E}
const refused=!document.getElementById("attModal");
${head('__D("m14")')}.click();${W}100${E}[...${pop}.querySelectorAll(".att-pop-btn")].find(b=>/這天放假/.test(b.innerText)).click();${W}200${E}
const m=document.getElementById("attModal");const reasons=[...m.querySelectorAll(".att-reason")].map(b=>b.innerText);const def=m.querySelector('input[name="attHolScope"]:checked').value;
const ty=[...m.querySelectorAll(".att-reason")].find(b=>b.innerText==="颱風假");ty.click();const sc=m.querySelector('input[name="attHolScope"]:checked').value;
m.querySelector("#attHolNote").value="凱米颱風";[...m.querySelectorAll("button")].find(b=>b.innerText==="確定").click();${W}300${E}
const td=document.querySelector("#attWrap td.att-hol-td");const thH=document.querySelector('#attWrap th.att-hol-head[data-date="'+__D("m14")+'"]');
return JSON.stringify({refused,reasons,def,sc,txt:td?.innerText.replace(/\\s+/g,""),rs:td?.getAttribute("rowspan"),wm:td&&getComputedStyle(td.querySelector(".att-hol-text")).writingMode,thH:thH?.innerText,
 cells:document.querySelectorAll('#attWrap .attendance-cell').length,cols:document.querySelectorAll("#attWrap th[data-date]").length,
 inDates:getClassDates(classContext.termId,__cid).includes(__D("m14")),c2:getClassDates(classContext.termId,__cid2).includes(__D("m14")),c3:getClassDates(classContext.termId,__cid3).includes(__D("m14")),
 c2show:attHolidaysFor(classContext.termId,__cid2,getClassDates(classContext.termId,__cid2)).length,sum:document.querySelector("details.att-dates summary").innerText,chips:document.querySelector(".attendance-summary").innerText,
 h:state.classHolidays[0],n:__ids.length,dirty:syncStatus.dirty})`));
ok("那天已經點過名就不能設成放假（不會打開設定）",r5.refused,r5);
ok("放假原因有：國定假日、颱風假、學校活動、補假、老師請假、其他；選颱風假自動改成「整間學校」",JSON.stringify(r5.reasons)===JSON.stringify(["國定假日","颱風假","學校活動","補假","老師請假","其他"])&&r5.def==="all"&&r5.sc==="school",r5);
ok("設好後那一欄整欄合併、直排寫「🏖 颱風假・凱米颱風」，標題寫放假，不能點名；日期沒有被刪掉",r5.txt==="🏖颱風假・凱米颱風"&&Number(r5.rs)===r5.n+1&&/vertical/.test(r5.wm)&&/放假/.test(r5.thH)&&r5.cols===4&&r5.cells===r5.n*3&&r5.h.reason==="颱風假"&&r5.h.note==="凱米颱風"&&r5.h.scope==="school"&&r5.dirty,r5);
ok("放假日不算上課日：這班和同校別班都不算；別的學校照常上課",!r5.inDates&&!r5.c2&&r5.c2show===1&&r5.c3,r5);
ok("日期列寫出放假天數",/上課 3 堂.*放假 1 天/.test(r5.sum),r5);

// 6. 點放假欄：只有這班改回上課 → 這班回來、同校別班還是放假；再設回來後整個刪除
const r6=JSON.parse(await d.ev(`document.querySelector("#attWrap .att-hol").click();${W}100${E}const t=${pop}.innerText;
[...${pop}.querySelectorAll(".att-pop-btn")].find(b=>/只有這班改回上課/.test(b.innerText)).click();${W}300${E}
const back=getClassDates(classContext.termId,__cid).includes(__D("m14"));const hol=!!document.querySelector("#attWrap td.att-hol-td");const c2=getClassDates(classContext.termId,__cid2).includes(__D("m14"));
classContext.classId=__cid2;render();${W}200${E}const c2td=document.querySelector("#attWrap td.att-hol-td")?.innerText.replace(/\\s+/g,"");
document.querySelector("#attWrap .att-hol").click();${W}100${E}[...${pop}.querySelectorAll(".att-pop-btn")].find(b=>/刪除這個假日/.test(b.innerText)).click();${W}300${E}
const c2after=getClassDates(classContext.termId,__cid2).includes(__D("m14"));classContext.classId=__cid;render();${W}200${E}
return JSON.stringify({t,back,hol,c2,c2td,c2after,left:state.classHolidays.length})`));
ok("點放假欄看到原因和範圍；「只有這班改回上課」→ 這班恢復上課，同校別班還是放假",/颱風假・凱米颱風/.test(r6.t)&&/放假範圍：.*全部班級/.test(r6.t)&&r6.back&&!r6.hol&&!r6.c2&&r6.c2td==="🏖颱風假・凱米颱風",r6);
ok("「刪除這個假日」→ 整個假日拿掉，別班也恢復上課",r6.c2after&&r6.left===0,r6);

// 7. 國定假日（所有課）只出現在這班上課的星期幾；刪掉的日期可以在行事曆點那天補成放假
const r7=JSON.parse(await d.ev(`removeClassDate(classContext.termId,__cid,__D("p14"));${W}200${E}
document.querySelector("details.att-dates summary").click();${W}100${E}const open1=document.querySelector("details.att-dates").open;
${calCell('__D("p7")')}.click();${W}100${E}${popBtn("/這天放假/")}.click();${W}200${E}
let m=document.getElementById("attModal");const blockP7=!m;
${calCell('__D("p14")')}.click();${W}100${E}const p14pop=${pop}.innerText;${popBtn("/這天放假/")}.click();${W}200${E}
m=document.getElementById("attModal");m.querySelector("#attHolNote").value="元旦";[...m.querySelectorAll("button")].find(b=>b.innerText==="確定").click();${W}300${E}
const open2=document.querySelector("details.att-dates").open;const td=document.querySelector("#attWrap td.att-hol-td")?.innerText.replace(/\\s+/g,"");
const show=id=>attHolidaysFor(classContext.termId,id,getClassDates(classContext.termId,id)).map(h=>h.date).includes(__D("p14"));
const cal=document.querySelector('.att-cal-cell[data-date="'+__D("p14")+'"]');
return JSON.stringify({open1,blockP7,open2,td,p14pop,scope:state.classHolidays[0]?.scope,c3:show(__cid3),c4:show(__cid4),calHol:cal?.classList.contains("is-hol")&&cal.querySelector(".cal-hol")?.innerText,calLabel:cal?.getAttribute("aria-label"),stored:localStorage.getItem("bt_att_cal_open")})`));
ok("行事曆打開後重畫還是開著（記在這台裝置）；已有請假紀錄的日子不能設放假；刪掉的日期在行事曆點那天（寫「沒有課」）可以補成放假（國定假日 → 所有課），月曆那格標 🏖",r7.open1&&r7.blockP7&&r7.open2&&r7.stored==="1"&&/沒有課/.test(r7.p14pop)&&r7.td==="🏖國定假日・元旦"&&r7.scope==="all"&&r7.calHol==="🏖 國定假日"&&/國定假日・元旦/.test(r7.calLabel),r7);
ok("「所有課」的假：別的學校同一天上課的班也顯示；不是那天上課的班不會出現",r7.c3&&!r7.c4,r7);

// 7b. 補課：在行事曆點任何一天加進上課日期（不用先改最上方的日期）
const r7b=JSON.parse(await d.ev(`const top=classContext.date;const tid=classContext.termId;const pick=${dayStr(10)};
const toasts=[];const st=window.showToast;window.showToast=(m,o)=>{toasts.push(m);return st(m,o)};
document.querySelector("details.att-dates").open=true;const noOld=![...document.querySelectorAll("details.att-dates button")].some(b=>/加入目前日期|加這天|加放假日/.test(b.innerText))&&!document.getElementById("attExtraDate")&&!document.querySelector(".att-date-chips");
const def=classContext.date;${calCell("pick")}.click();${W}100${E}${popBtn("/加成上課日/")}.click();${W}300${E}
const added=getClassDates(tid,__cid).includes(pick);const col=[...document.querySelectorAll("#attWrap thead th")].some(th=>(th.getAttribute("data-date")||th.innerHTML).includes(pick)||th.innerText.includes(Number(pick.slice(5,7))+"/"+Number(pick.slice(8,10))));
${calCell("pick")}.click();${W}100${E}const noAddAgain=!${popBtn("/加成上課日/")};attClosePop();attAddExtraDate(pick);${W}200${E}
window.showToast=st;const th=document.querySelector('#attWrap th[data-date="'+pick+'"]');const mk=th?.classList.contains("att-makeup")&&/補/.test(th.innerText);
const chipMk=(()=>{const c=${calCell("pick")};return c.classList.contains("is-class")&&/補/.test(c.innerText)})();
const regular=getClassDates(classContext.termId,__cid).find(x=>x!==pick&&!attIsMakeup(classContext.termId,__cid,x));const regTh=document.querySelector('#attWrap th[data-date="'+regular+'"]');const regNo=regTh&&!regTh.classList.contains("att-makeup")&&!/補/.test(regTh.innerText);
/* 不是課表上的星期幾 → 自動標補（有排課表才判斷）：先把課表設成只有 regular 那天的星期幾 */
const keepSch=state.classSchedule;state.classSchedule=[{id:"amS",classId:__cid,dayOfWeek:attWeekday(regular),startTime:"08:00",endTime:"08:40",active:true}];
const fmt=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");const nx=new Date(regular+"T00:00:00");nx.setDate(nx.getDate()+2);const off=fmt(nx);
const auto={sameDay:attIsMakeup(classContext.termId,__cid,regular),offDay:attIsMakeup(classContext.termId,__cid,off)};state.classSchedule=[];auto.noSched=attIsMakeup(classContext.termId,__cid,off);state.classSchedule=keepSch;
removeClassDate(classContext.termId,__cid,pick);${W}200${E}const mkGone=!(state.makeupDates?.[classDateKey(classContext.termId,__cid)]||[]).includes(pick);
return JSON.stringify({noOld,noAddAgain,def,top,pick,added,col,topSame:classContext.date===top,toasts,dirty:syncStatus.dirty,mk,chipMk,regular,regNo,auto,mkGone})`));
ok("補課／加課：行事曆點那天按「＋ 加成上課日（補課）」就加進上課日期（舊的日期欄、日期清單都拿掉了）；已經是上課日就沒有這個按鈕，出席表多那一欄；最上方的日期不會被改；重複加會提醒",r7b.noOld&&r7b.noAddAgain&&r7b.def===r7b.top&&r7b.added&&r7b.col&&r7b.topSame&&/已加入/.test(r7b.toasts[0])&&/已經在上課日期裡/.test(r7b.toasts[1])&&r7b.dirty,r7b);
ok("補課那一欄日期下面標「補」（行事曆那格也標）；平常的上課日不標；刪掉那天補的標記也拿掉",r7b.mk&&r7b.chipMk&&r7b.regNo&&r7b.mkGone,r7b);
ok("有排課表時，不是課表上星期幾的日子也自動標「補」；課表上的星期幾不標；沒排課表不自動標",r7b.auto.sameDay===false&&r7b.auto.offDay===true&&r7b.auto.noSched===false,r7b.auto);

// 7c. 遲到也是有來：最下面出席人數、出席率都算進去
const r7c=JSON.parse(await d.ev(`const day=__D("m7");const ids=studentsByClass(__cid).map(s=>s.id);
ids.forEach(id=>setAttendance(id,__cid,day,"present",{noRender:true}));setAttendance(ids[0],__cid,day,"late",{noRender:true});if(ids[1])setAttendance(ids[1],__cid,day,"absent",{noRender:true});render();${W}300${E}
const th=[...document.querySelectorAll("#attWrap thead th")];const ci=th.findIndex(x=>x.dataset.date===day);
const total=document.querySelector("#attWrap tbody tr:last-child")?.children[ci]?.innerText.trim();
const row=[...document.querySelectorAll("#attWrap tbody tr")].find(r=>r.querySelector(".att-name")?.innerText.includes(findById(state.students,ids[0]).name));
const lateRate=row?.querySelector(".att-name .small-muted")?.innerText;const marked=getClassDates(classContext.termId,__cid).filter(x=>attendanceStatus(ids[0],__cid,x)).length;
const stat=attendanceRateForStudent(ids[0],classContext.termId,__cid);
return JSON.stringify({total,n:ids.length,lateRate,marked,stat,lateSt:attendanceStatus(ids[0],__cid,day)})`));
ok("遲到算有出席：最下面出席人數＝全班−缺席 1 人；遲到的學生出席率不會被扣；統計頁的出席率也一樣",r7c.lateSt==="late"&&r7c.total===`${r7c.n-1}/${r7c.n}`&&r7c.stat.present===r7c.stat.total&&/出席率 100%/.test(r7c.lateRate),r7c);

// 7d. 考試日：點日期標題 →「📝 標成考試日」，填名稱；那一欄標「考」，日期清單寫名稱；可以改名、取消
const r7d=JSON.parse(await d.ev(`const day=__D("m7");const tid=classContext.termId;const pop=()=>document.querySelector(".att-pop");
const head=()=>document.querySelector('#attWrap th[data-date="'+day+'"]');
head().querySelector(".att-head").click();${W}150${E}const btn=[...pop().querySelectorAll(".att-pop-btn")].map(b=>b.innerText);
const answers=["第一次期中考","術科考"];const asked=[];window.prompt=(q,def)=>{asked.push(def);return answers.shift()};
[...pop().querySelectorAll(".att-pop-btn")].find(b=>/標成考試日/.test(b.innerText)).click();${W}300${E}
const th=head();const tag=th.classList.contains("att-exam")&&/考/.test(th.querySelector(".att-tags")?.innerText||"");const title=th.querySelector(".att-head").title;
const chip=${calCell("day")}.querySelector(".cal-exam")?.innerText;
head().querySelector(".att-head").click();${W}150${E}const popTitle=pop().querySelector(".att-pop-exam")?.innerText;const btn2=[...pop().querySelectorAll(".att-pop-btn")].map(b=>b.innerText);
[...pop().querySelectorAll(".att-pop-btn")].find(b=>/改考試名稱/.test(b.innerText)).click();${W}300${E}const renamed=attExamName(tid,__cid,day);
head().querySelector(".att-head").click();${W}150${E}[...pop().querySelectorAll(".att-pop-btn")].find(b=>/取消考試日/.test(b.innerText)).click();${W}300${E}
const cleared=!attExamName(tid,__cid,day)&&!head().classList.contains("att-exam");
/* 還沒在上課日期裡的日子標成考試日 → 也加進上課日 */
const fut=${dayStr(12)};answers.push("期末考");attSetExamDay(fut);${W}300${E}const futAdded=getClassDates(tid,__cid).includes(fut)&&attExamName(tid,__cid,fut)==="期末考";attClearExamDay(fut);removeClassDate(tid,__cid,fut);${W}200${E}
return JSON.stringify({btn,asked,tag,title,chip,popTitle,btn2,renamed,cleared,futAdded,dirty:syncStatus.dirty})`));
ok("點日期標題有「📝 標成考試日」；填「第一次期中考」→ 那一欄標「考」（游標停留看得到名稱），行事曆那格寫「📝 第一次期中考」",r7d.btn.some(b=>/標成考試日/.test(b))&&r7d.tag&&r7d.title==="第一次期中考"&&/📝 第一次期中考/.test(r7d.chip),r7d);
ok("再點標題：選單上方寫考試名稱，可以「改考試名稱」（預設帶原本的名稱）、「取消考試日」；還沒排進上課日的日子標成考試日也會加進上課日",r7d.popTitle==="📝 第一次期中考"&&r7d.btn2.some(b=>/改考試名稱/.test(b))&&r7d.btn2.some(b=>/取消考試日/.test(b))&&r7d.asked[1]==="第一次期中考"&&r7d.renamed==="術科考"&&r7d.cleared&&r7d.futAdded&&r7d.dirty,r7d);

// 7e. 行事曆記事：點一天 →「📌 寫記事」；只有這班／所有班；月曆那格、出席表日期（📌）、收起來的標題列都看得到；可以改、刪
const r7e=JSON.parse(await d.ev(`const day=__D("m7"),fut=__D("p7"),tid=classContext.termId;const md=x=>Number(x.slice(5,7))+"/"+Number(x.slice(8,10));
const write=(text,scope)=>{const m=document.getElementById("attModal");m.querySelector("#attNoteText").value=text;m.querySelector('input[name="attNoteScope"][value="'+scope+'"]').checked=true;[...m.querySelectorAll("button")].find(b=>b.innerText==="確定").click()};
document.querySelector("details.att-dates").open=false;${W}100${E}
${calCell("fut")}.click();${W}100${E}${popBtn("/寫記事/")}.click();${W}100${E}const modal=!!document.querySelector("#attModal #attNoteText");write("借音樂教室","class");${W}300${E}
const cell=document.querySelector('.att-cal-cell[data-date="'+fut+'"]');const calNote=cell?.querySelector(".cal-note")?.textContent.trim();
const th=document.querySelector('#attWrap th[data-date="'+fut+'"]');const thTag=!!th?.querySelector(".att-note-tag");const thTitle=th?.querySelector(".att-head").title;
const sumUp=[...document.querySelectorAll("details.att-dates summary .att-cal-up")].map(x=>x.innerText);const scope1=state.calendarNotes[0]?.scope;const dirty=syncStatus.dirty;
/* 從出席表的日期標題也能寫記事 → 所有班 */
${head("day")}.click();${W}100${E}${popBtn("/寫記事/")}.click();${W}100${E}write("交成績","all");${W}300${E}
const other=attNotesFor(__cid2,day).map(n=>n.text);const otherFut=attNotesFor(__cid2,fut).map(n=>n.text);
classContext.classId=__cid2;attCalSpan="month";attCalMonth=day.slice(0,7);render();${W}200${E}const otherTh=!!document.querySelector('#attWrap th[data-date="'+day+'"] .att-note-tag');const otherAll=document.querySelector('.att-cal-cell[data-date="'+day+'"] .cal-note.is-all')?.textContent.trim();classContext.classId=__cid;render();${W}200${E}
${head("day")}.click();${W}100${E}const headPop=[...document.querySelectorAll("#attPop .att-pop-note")].map(b=>b.innerText.replace(/\\s+/g," "));attClosePop();
/* 改：點記事 → 原本的字帶進來 */
${calCell("fut")}.click();${W}100${E}document.querySelector("#attPop .att-pop-note").click();${W}100${E}const pre=document.querySelector("#attNoteText").value;write("借音樂教室（3F）","class");${W}300${E}
const edited=attNotesFor(__cid,fut).map(n=>n.text);
/* 空白不會新增；刪除 */
const n0=state.calendarNotes.length;${calCell("fut")}.click();${W}100${E}${popBtn("/寫記事/")}.click();${W}100${E}write("  ","class");${W}200${E}const noEmpty=state.calendarNotes.length===n0;
${calCell("fut")}.click();${W}100${E}document.querySelector("#attPop .att-pop-note").click();${W}100${E}[...document.querySelectorAll("#attModal button")].find(b=>/刪除/.test(b.innerText)).click();${W}300${E}
const deleted=!attNotesFor(__cid,fut).length&&!document.querySelector('#attWrap th[data-date="'+fut+'"] .att-note-tag');
/* 到出席表這一欄；這天不上課 */
${calCell("day")}.click();${W}100${E}${popBtn("/到出席表這一欄/")}.click();${W}100${E}const flash=document.querySelector('#attWrap th[data-date="'+day+'"]')?.classList.contains("att-flash");
const f2=${dayStr(21)};addClassDate(tid,__cid,f2);${W}200${E}${calCell("f2")}.click();${W}100${E}${popBtn("/刪除這個日期（這天不上課）/")}.click();${W}300${E}const removed=!getClassDates(tid,__cid).includes(f2)&&!document.querySelector('#attWrap th[data-date="'+f2+'"]');
/* 出席表日期標題也能刪除日期；有點名紀錄要先確認，取消就不刪；考試標記一起拿掉 */
const f3=${dayStr(28)};addClassDate(tid,__cid,f3);state.examDays[classDateKey(tid,__cid)]={...(state.examDays[classDateKey(tid,__cid)]||{}),[f3]:"期末考"};render();${W}200${E}
${head("f3")}.click();${W}100${E}${popBtn("/刪除這個日期/")}.click();${W}300${E}const headRemoved=!getClassDates(tid,__cid).includes(f3)&&!attExamName(tid,__cid,f3);
const f4=__D("m7");const asked=[];const oc=window.confirm;window.confirm=q=>{asked.push(q);return false};${head("f4")}.click();${W}100${E}${popBtn("/刪除這個日期/")}.click();${W}300${E}const kept=getClassDates(tid,__cid).includes(f4);window.confirm=oc;
/* 上面的點名數字：選的日期不是上課日就寫「沒有課」，不會變成「全班未點名」 */
const keep=classContext.date;classContext.date=${dayStr(1)};render();${W}200${E}const offChips=document.querySelector(".attendance-summary").innerText;classContext.date=keep;render();${W}200${E}
state.calendarNotes=[];saveState();render();
return JSON.stringify({headRemoved,kept,asked,modal,calNote,thTag,thTitle,sumUp,scope1,dirty,other,otherFut,otherTh,otherAll,headPop,pre,edited,noEmpty,deleted,flash,removed,offChips,fmd:md(fut)})`));
ok("行事曆點一天 →「📌 寫記事」（只有這班）：月曆那格寫「📌 借音樂教室」、出席表那天標 📌（游標停留看得到內容）、收起來的標題列寫「📌 日期 借音樂教室」",r7e.modal&&r7e.calNote==="📌 借音樂教室"&&r7e.thTag&&/借音樂教室/.test(r7e.thTitle)&&r7e.sumUp.includes(`📌 ${r7e.fmd} 借音樂教室`)&&r7e.scope1==="class"&&r7e.dirty,r7e);
ok("出席表日期標題也能寫記事；選「所有班」別班也看得到（月曆、出席表都有），「只有這班」的別班看不到；標題選單列出這天的記事",JSON.stringify(r7e.other)==='["交成績"]'&&r7e.otherFut.length===0&&r7e.otherTh&&r7e.otherAll==="📌 交成績"&&r7e.headPop.some(t=>/交成績.*所有班/.test(t)),r7e);
ok("點記事可以修改（原本的字帶進來）、刪除；空白不會新增",r7e.pre==="借音樂教室"&&JSON.stringify(r7e.edited)==='["借音樂教室（3F）"]'&&r7e.noEmpty&&r7e.deleted,r7e);
ok("行事曆點上課日：「👉 到出席表這一欄」會閃一下那一欄；「🗑 刪除這個日期（這天不上課）」拿掉那天",r7e.flash&&r7e.removed,r7e);
ok("出席表點日期標題也有「🗑 刪除這個日期」：那天的考試標記一起拿掉；已經點過名的日子會先問，按取消就不刪",r7e.headRemoved&&r7e.kept&&/已經有 \d+ 位學生的點名紀錄/.test(r7e.asked[0]||""),r7e);
ok("上面的點名數字：選的日期不是上課日時寫「沒有課」，不顯示「未點名 N」",/沒有課/.test(r7e.offChips)&&!/未點名/.test(r7e.offChips),r7e);

// 7f. 匯入國定假日（人事總處辦公日曆表）；記事提醒
const r7f=JSON.parse(await d.ev(`const tid=classContext.termId;const [from,to]=attTermRange(tid);
const wk=y=>Object.keys(ATT_TW_HOLIDAYS).filter(x=>x.startsWith(y)&&![0,6].includes(attWeekday(x))).length;
const expect=Object.keys(ATT_TW_HOLIDAYS).filter(x=>x>=from&&x<=to);
state.classHolidays=[{id:"man",date:expect[0],reason:"其他",note:"手動",scope:"class",classId:__cid,schoolId:"",exceptClassIds:[]}];saveState();render();${W}200${E}
document.querySelector("details.att-dates").open=true;${W}100${E}[...document.querySelectorAll(".att-cal button")].find(b=>/匯入國定假日/.test(b.innerText)).click();${W}150${E}
const m=document.getElementById("attModal");const rows=[...m.querySelectorAll(".att-tw-row")].map(r=>r.innerText.replace(/\\s+/g," "));const btn0=m.querySelector(".btn.primary").innerText;
m.querySelector('.att-tw-list input[value="'+expect[1]+'"]').click();const btn1=m.querySelector(".btn.primary").innerText;m.querySelector(".btn.primary").click();${W}300${E}
const added=state.classHolidays.filter(h=>h.source==="tw-gov");const sample=added[0];
const cell=${calCell("expect[2]")};const calHol=cell?.classList.contains("is-hol");
[...document.querySelectorAll(".att-cal button")].find(b=>/匯入國定假日/.test(b.innerText)).click();${W}150${E}const again=[...document.querySelectorAll("#attModal .att-tw-list input")].map(i=>i.value);attClosePop();
const toasts=[];const st=window.showToast;window.showToast=(msg,o)=>{toasts.push(msg);};
attImportTw();state.classHolidays.push({id:"x2",date:expect[1],reason:"國定假日",note:"",scope:"all",exceptClassIds:[],source:"tw-gov"});attImportTwDialog();
const keep=classContext.termId;classContext.termId="130-1";attImportTwDialog();classContext.termId=keep;window.showToast=st;
state.classHolidays=[];saveState();render();${W}200${E}
const warnOf=t=>{classContext.termId=t;attImportTwDialog();const w=document.querySelector("#attModal .att-tw-warn")?.innerText||"";attClosePop();return w;};
const warn={cur:warnOf(keep),next2:warnOf("115-2"),next1:warnOf("116-1")};classContext.termId=keep;
const toasts2=[];window.showToast=(msg,o)=>{toasts2.push([msg,o?.icon]);};
classContext.termId="116-1";state.classHolidays=attTwHolidaysToAdd("116-1",__cid).map((x,i)=>({id:"p"+i,date:x.date,reason:"國定假日",note:x.name,scope:"all",exceptClassIds:[],source:"tw-gov"}));attImportTwDialog();
classContext.termId=keep;window.showToast=st;state.classHolidays=[];saveState();render();${W}200${E}
return JSON.stringify({w26:wk("2026"),w27:wk("2027"),n:expect.length,rows,btn0,btn1,added:added.length,sample,calHol,again,toasts,dirty:syncStatus.dirty,warn,toasts2})`));
ok("國定假日資料：2026 年平日放假 16 天、2027 年 17 天（加週末＝官方總放假日 120／121 天）",r7f.w26===16&&r7f.w27===17,r7f);
ok("「📥 匯入國定假日」列出這學期的假日（已經有放假的那天不重複），可以取消勾選；匯入成「國定假日・名稱」、所有學校的課；月曆那格標放假；再開只剩沒匯入的；都加過了會提醒；沒有資料的學期會說還沒有資料",r7f.n>2&&r7f.rows.length===r7f.n-1&&new RegExp(`匯入勾選的 ${r7f.n-1} 天`).test(r7f.btn0)&&new RegExp(`匯入勾選的 ${r7f.n-2} 天`).test(r7f.btn1)&&r7f.added===r7f.n-2&&r7f.sample.reason==="國定假日"&&r7f.sample.scope==="all"&&!!r7f.sample.note&&r7f.calHol&&r7f.again.length===1&&/都已經加過了/.test(r7f.toasts[0])&&/還沒有.*國定假日資料/.test(r7f.toasts[1])&&r7f.dirty,r7f);
ok("學期有一部分沒有國定假日資料（116 上學期跨到 2028 年 1 月）：匯入畫面用 ⚠️ 說 2028/1/1～1/31 要自己補；資料齊全的學期不會出現",!r7f.warn.cur&&!r7f.warn.next2&&/2028 年的國定假日還沒有資料/.test(r7f.warn.next1)&&r7f.warn.next1.includes("2028/1/1～1/31")&&!/2027 年/.test(r7f.warn.next1),r7f.warn);
ok("有資料的假日都加過了、但還有一部分沒資料：提醒「都已經加過了」也會說要自己補（⚠️）",r7f.toasts2.length===1&&/都已經加過了/.test(r7f.toasts2[0][0])&&/2028 年的國定假日還沒有資料/.test(r7f.toasts2[0][0])&&r7f.toasts2[0][1]==="⚠️ ",r7f.toasts2);

const r7g=JSON.parse(await d.ev(`const soon=${dayStr(5)},later=${dayStr(20)};
const write=(text,remind)=>{const m=document.getElementById("attModal");m.querySelector("#attNoteText").value=text;m.querySelector('input[name="attNoteRemind"][value="'+remind+'"]').checked=true;[...m.querySelectorAll("button")].find(b=>b.innerText==="確定").click()};
document.querySelector("details.att-dates").open=true;
${calCell("soon")}.click();${W}100${E}${popBtn("/寫記事/")}.click();${W}100${E}const opts=[...document.querySelectorAll('#attModal input[name="attNoteRemind"]')].map(i=>i.parentElement.innerText.trim());write("準備期末考卷","7");${W}300${E}
${calCell("later")}.click();${W}100${E}${popBtn("/寫記事/")}.click();${W}100${E}write("印學習單","3");${W}300${E}
const bar=document.querySelector(".att-remind")?.innerText.replace(/\\s+/g," ");const cellTxt=${calCell("soon")}.querySelector('.cal-note')?.textContent.trim();
classContext.classId=__cid2;render();${W}200${E}const other=document.querySelector(".att-remind")?.innerText.replace(/\\s+/g," ");classContext.classId=__cid;render();${W}200${E}
[...document.querySelectorAll(".att-remind button")].find(b=>/知道了/.test(b.innerText)).click();${W}300${E}const gone=!document.querySelector(".att-remind");const done=state.calendarNotes.find(n=>n.date===soon)?.remindDone;
${calCell("soon")}.click();${W}100${E}document.querySelector("#attPop .att-pop-note").click();${W}100${E}const pre=document.querySelector('#attModal input[name="attNoteRemind"]:checked')?.value;write("準備期末考卷","14");${W}300${E}const back=!!document.querySelector(".att-remind");
state.calendarNotes=[];saveState();render();${W}200${E}
return JSON.stringify({opts,bar,cellTxt,other,gone,done,pre,back,cname:className(__cid)})`));
ok("記事可以選「🔔 提醒我」：不用／前 1 天／前 3 天／前 1 週／前 2 週／前 1 個月",JSON.stringify(r7g.opts)==='["不用","前 1 天","前 3 天","前 1 週","前 2 週","前 1 個月"]',r7g);
ok("到了提醒的日子，上課介面最上面出現「🔔 日期 班名 準備期末考卷（還有 5 天）」；還沒到的不出現；換別班也看得到；月曆那格用 🔔",/準備期末考卷（還有 5 天）/.test(r7g.bar)&&r7g.bar.includes(r7g.cname)&&!/印學習單/.test(r7g.bar)&&/準備期末考卷/.test(r7g.other)&&r7g.cellTxt==="🔔 準備期末考卷",r7g);
ok("按「✓ 知道了」提醒列收起來；改了提醒天數會重新提醒",r7g.gone&&r7g.done===true&&r7g.pre==="7"&&r7g.back,r7g);

// 7h. 行事曆切「這班／這所學校／全部學校」
const r7h=JSON.parse(await d.ev(`const tid=classContext.termId,day=__D("p7");const sid=findById(state.classes,__cid).schoolId;
state.examDays[classDateKey(tid,__cid3)]={[day]:"別校期末考"};
state.calendarNotes=[{id:"nb",date:day,text:"借禮堂",scope:"class",classId:__cid3,createdAt:"1"}];
state.classHolidays=[{id:"hs",date:day,reason:"颱風假",note:"",scope:"school",schoolId:sid,classId:__cid,exceptClassIds:[]}];
saveState();render();${W}200${E}document.querySelector("details.att-dates").open=true;${W}100${E}
const views=[...document.querySelectorAll(".att-cal-views .att-cal-view")].map(b=>b.innerText.trim());const def=document.querySelector(".att-cal-views .att-cal-view.on")?.innerText.trim();
const lab=()=>{attCalSpan="month";attCalMonth=day.slice(0,7);render();return document.querySelector('.att-cal-cell[data-date="'+day+'"]').getAttribute("aria-label")};
const classLab=lab();
[...document.querySelectorAll(".att-cal-views .att-cal-view")].find(b=>b.innerText.trim()==="全部學校").click();${W}200${E}
const allLab=lab();const sumAll=document.querySelector("details.att-dates summary").innerText;const stored=localStorage.getItem("bt_att_cal_view");
const chip=[...document.querySelectorAll('.att-cal-cell[data-date="'+day+'"] .cal-cls')].map(x=>x.innerText);const cnt=document.querySelector('.att-cal-cell[data-date="'+day+'"] .cal-class')?.innerText;const nClass=activeClasses().filter(c=>getClassDates(tid,c.id).includes(day)&&!attHolidaysFor(tid,c.id,getClassDates(tid,c.id)).some(h=>h.date===day)).length;
[...document.querySelectorAll(".att-cal-views .att-cal-view")].find(b=>b.innerText.trim()===schoolName(sid)).click();${W}200${E}const schLab=lab();
[...document.querySelectorAll(".att-cal-views .att-cal-view")].find(b=>b.innerText.trim()==="全部學校").click();${W}200${E}
document.querySelector('.att-cal-cell[data-date="'+day+'"]').click();${W}100${E}const pp=document.getElementById("attPop");const popTxt=pp.innerText.replace(/\\s+/g," ");
const btn3=[...pp.querySelectorAll(".att-pop-cls")].find(b=>b.innerText.includes(className(__cid3)));const btnTxt=btn3?.innerText.replace(/\\s+/g," ");
const monthBefore=attCalMonth;btn3.click();${W}300${E}const switched=classContext.classId===__cid3;const viewKept=attCalView==="all";const monthKept=attCalMonth===monthBefore;
document.querySelector('.att-cal-cell[data-date="'+day+'"]').click();${W}100${E}${popBtn("/寫記事/")}.click();${W}100${E}const defScope=document.querySelector('#attModal input[name="attNoteScope"]:checked')?.value;attClosePop();
attCalSetView("class");classContext.classId=__cid;classContext.schoolId=sid;state.examDays[classDateKey(tid,__cid3)]={};state.calendarNotes=[];state.classHolidays=[];saveState();render();${W}200${E}
return JSON.stringify({cnt,nClass,views,def,classLab,allLab,schLab,sumAll,stored,chip,popTxt,btnTxt,switched,viewKept,monthKept,defScope,n:activeClasses().length,c1:className(__cid),c2:className(__cid2),c3:className(__cid3),s3:schoolName(findById(state.classes,__cid3).schoolId),sname:schoolName(sid)})`));
ok("行事曆上方有「這班｜（學校名）｜全部學校」，預設這班；這班只看到自己的事",JSON.stringify(r7h.views)===JSON.stringify(["這班",r7h.sname,"全部學校"])&&r7h.def==="這班"&&!r7h.classLab.includes("借禮堂")&&!r7h.classLab.includes(r7h.c3),r7h);
ok("全部學校：格子裡平常上課只寫「● N 班上課」，有考試的班才列出來（學校簡稱＋班名＋考）；點開看完整（別校班＋考試）、別班的記事、同校別班放颱風假都列出來；標題寫「全部學校・N 班」；記在這台裝置",r7h.allLab.includes(`${r7h.c3}上課 考試 別校期末考`)&&r7h.allLab.includes(`${r7h.c1}上課`)&&!r7h.allLab.includes(`${r7h.c2}上課`)&&/放假 颱風假/.test(r7h.allLab)&&r7h.allLab.includes("記事 借禮堂")&&r7h.chip.some(x=>x.includes(r7h.c3)&&/考/.test(x))&&!r7h.chip.some(x=>x.includes(r7h.c1))&&r7h.cnt===`● ${r7h.nClass} 班上課`&&r7h.sumAll.includes(`全部學校・${r7h.n} 班`)&&r7h.stored==="all",r7h);
ok("這所學校：只有同校的班（別校班和它的記事不出現）",r7h.schLab.includes(`${r7h.c1}上課`)&&!r7h.schLab.includes(r7h.c3)&&!r7h.schLab.includes("借禮堂")&&/放假 颱風假/.test(r7h.schLab),r7h);
ok("多班時點一天：列出各班（學校名、📝 考試）和放假範圍；按「切到這班」換班，月份和檢視不變；在這裡寫記事預設「所有班」",r7h.popTxt.includes("颱風假")&&/1 班停課/.test(r7h.popTxt)&&r7h.btnTxt.includes(r7h.s3)&&/📝 別校期末考/.test(r7h.btnTxt)&&/切到這班/.test(r7h.btnTxt)&&r7h.switched&&r7h.viewKept&&r7h.monthKept&&r7h.defScope==="all",r7h);

// 7i. 產生上課日期（2026-12-28）：一次產生所有班（依課表；已有日期／沒課表的跳過；扣掉放假）、單一班預設第一堂、往後加幾週（不超過學期）、✂️ 刪除這天以後（只這班／整間學校；點過名的留著；考試標記一起拿掉）
const r7i=JSON.parse(await d.ev(`const keepT=classContext.termId,keepS=JSON.stringify(state.classSchedule||[]),keepH=JSON.stringify(state.classHolidays||[]);
const T="116-2";classContext.termId=T;classContext.classId=__cid;classContext.date="2028-03-01";attCalView="class";
const toasts=[];const st=window.showToast;window.showToast=(m,o)=>{toasts.push(m)};
state.classSchedule=[{id:"s1",schoolId:"",classId:__cid,dayOfWeek:1,startTime:"08:00",endTime:"08:40"},{id:"s2",schoolId:"",classId:__cid,dayOfWeek:4,startTime:"09:00",endTime:"09:40"},{id:"s3",classId:__cid2,dayOfWeek:3,startTime:"10:00",endTime:"10:40"},{id:"s4",classId:__cid4,dayOfWeek:2,startTime:"10:00",endTime:"10:40"},{id:"s5",classId:__cid3,dayOfWeek:5,active:false}];
state.classHolidays=[{id:"h9",date:"2028-02-21",reason:"其他",note:"",scope:"all",exceptClassIds:[],classId:__cid,schoolId:""}];
saveClassDates(T,__cid4,["2028-02-15"]);saveClassDates(T,__cid3,[]);
render();${W}300${E}
const r={otherTerm:getClassDates(T,__cid).filter(x=>x<"2028-02-01"),defStart:document.getElementById("attendanceStartDate")?.value,tip:/先排 20 週/.test(document.querySelector(".att-cal-gen")?.textContent||""),noExtend:!document.querySelector(".att-gen-extend")};
document.querySelector(".att-gen-bulk button").click();${W}150${E}
const m=document.getElementById("attModal");const row=id=>m.querySelector('.att-bulk-list input[value="'+id+'"]')?.closest(".att-bulk-row");const info=id=>row(id)?.querySelector(".att-bulk-info").innerText;
const s=m.querySelector("#attBulkStart"),w=m.querySelector("#attBulkWeeks");
r.startDef=s.value;s.value="2028-02-14";s.dispatchEvent(new Event("change",{bubbles:true}));w.value="2";w.dispatchEvent(new Event("input",{bubbles:true}));${W}50${E}
r.info2=info(__cid);w.value="20";w.dispatchEvent(new Event("input",{bubbles:true}));${W}50${E}
r.info={a:info(__cid),b:info(__cid2),c3:info(__cid3),c4:info(__cid4)};r.dis={a:row(__cid).querySelector("input").disabled,c3:row(__cid3).querySelector("input").disabled,c4:row(__cid4).querySelector("input").disabled};
r.schools=[...m.querySelectorAll(".att-bulk-school>b")].map(b=>b.innerText);
const btn=m.querySelector(".att-modal-actions .btn.primary");const nOn=m.querySelectorAll(".att-bulk-list input:checked").length;r.btn0=btn.innerText;r.nOn=nOn;
row(__cid2).querySelector("input").click();${W}30${E}r.btn1=btn.innerText;row(__cid2).querySelector("input").click();${W}30${E}
btn.click();${W}300${E}
const key=c=>classDateKey(T,c);const lst=c=>state.classDateLists[key(c)]||[];
r.a=lst(__cid);r.aShown=getClassDates(T,__cid);r.b=lst(__cid2);r.c3=lst(__cid3);r.c4=lst(__cid4);r.dirty=syncStatus.dirty;r.t0=toasts[0];
render();${W}200${E}
r.extTxt=document.querySelector(".att-gen-extend")?.textContent;
attExtendWeeks(2);r.ext1=lst(__cid).slice(-4);attExtendWeeks(10);r.ext2=lst(__cid).filter(x=>x>"2028-07-13");attExtendWeeks(2);r.tExt=toasts.slice(-3);
state.attendance.push({id:"tA",studentId:__ids[0],classId:__cid,date:"2028-06-26",status:"present"});
state.examDays=state.examDays||{};state.examDays[key(__cid)]={"2028-07-03":"期末考","2028-06-12":"期中考"};
attCalDayTap(document.querySelector(".att-cal-bar")||document.body,"2028-06-15");${W}100${E}
r.trimBtn=[...document.querySelectorAll("#attPop .att-pop-btn")].some(b=>/刪除這天以後的日期/.test(b.innerText));
[...document.querySelectorAll("#attPop .att-pop-btn")].find(b=>/刪除這天以後/.test(b.innerText)).click();${W}100${E}
const tm=document.getElementById("attModal");r.trimRows1=[...tm.querySelectorAll(".att-trim-row")].map(x=>x.innerText.replace(/\\s+/g," "));r.trimBtn1=tm.querySelector(".btn.red").innerText;
const expDel=lst(__cid).filter(x=>x>"2028-06-15"&&x!=="2028-06-26").length;r.expDel=expDel;
tm.querySelector('input[name="attTrimScope"][value="school"]').click();${W}50${E}
r.trimRows2=[...tm.querySelectorAll(".att-trim-row")].map(x=>x.innerText.replace(/\\s+/g," "));r.trimBtn2=tm.querySelector(".btn.red").innerText;r.expDelB=lst(__cid2).filter(x=>x>"2028-06-15").length;
tm.querySelector(".btn.red").click();${W}300${E}
r.after={a:getClassDates(T,__cid).filter(x=>x>"2028-06-15"),b:getClassDates(T,__cid2).filter(x=>x>"2028-06-15"),aBefore:getClassDates(T,__cid).filter(x=>x<="2028-06-15").length,ex:state.examDays[key(__cid)],c3:getClassDates(T,__cid3).length};r.tTrim=toasts[toasts.length-1];
state.attendance=state.attendance.filter(a=>a.id!=="tA");[__cid,__cid2,__cid3,__cid4].forEach(c=>{delete state.classDateLists[key(c)];delete (state.hiddenDateLists||{})[key(c)];delete state.examDays[key(c)];});
state.classSchedule=JSON.parse(keepS);state.classHolidays=JSON.parse(keepH);window.showToast=st;classContext.termId=keepT;classContext.date=today();classContext.classId=__cid;saveState();render();${W}200${E}
return JSON.stringify(r)`));
const wk=(a,n)=>{const x=new Date(a+"T00:00:00");x.setDate(x.getDate()+n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const expA=[...Array(20)].flatMap((_,i)=>[wk("2028-02-14",i*7),wk("2028-02-17",i*7)]).sort();
ok("換學期：上學期點過名的日子不會跑進下學期的上課日期",r7i.otherTerm.length===0,r7i.otherTerm);
ok("單一班「產生每週日期」：第一堂預設是這學期開始後第一個課表上的星期幾（116 下學期 2/1 是星期二 → 星期四 2/3）；有「先排 20 週」的提示；還沒有日期時沒有「往後加」",r7i.defStart==="2028-02-03"&&r7i.tip&&r7i.noExtend,r7i);
ok("「📅 一次產生所有班的日期」：照學校分組，開學日預設學期開始；每班照課表的星期幾算堂數和起訖、扣掉放假；改開學日／週數會重算；已經有日期的班、課表沒有的班（停用的課表不算）跳過不能勾",r7i.startDef==="2028-02-01"&&r7i.info2==="星期一、星期四｜3 堂（2/14～2/24），扣掉放假 1 天"&&r7i.info.a==="星期一、星期四｜39 堂（2/14～6/29），扣掉放假 1 天"&&r7i.info.b==="星期三｜20 堂（2/16～6/28）"&&/已經有 1 堂，不動/.test(r7i.info.c4)&&/課表沒有這班，跳過/.test(r7i.info.c3)&&!r7i.dis.a&&r7i.dis.c3&&r7i.dis.c4&&r7i.schools.length>=2,r7i);
ok("勾幾班按鈕就寫幾班；產生後每班照課表排滿 20 週、放假那天不在出席表；跳過的班沒被動；會上傳；提醒產生了幾班",r7i.btn0===`產生勾選的 ${r7i.nOn} 班`&&r7i.btn1===`產生勾選的 ${r7i.nOn-1} 班`&&JSON.stringify(r7i.a)===JSON.stringify(expA)&&r7i.aShown.length===39&&!r7i.aShown.includes("2028-02-21")&&r7i.b.length===20&&r7i.b[0]==="2028-02-16"&&r7i.c3.length===0&&JSON.stringify(r7i.c4)==='["2028-02-15"]'&&r7i.dirty&&new RegExp(`已幫 ${r7i.nOn} 班產生`).test(r7i.t0),r7i);
ok("「＋ 往後加 N 週」：從最後一堂（6/29）照課表往後排；不會超過學期結束（7/31）；排到底了會說",/從最後一堂（6\/29）往後再加/.test(r7i.extTxt)&&JSON.stringify(r7i.ext1)==='["2028-07-03","2028-07-06","2028-07-10","2028-07-13"]'&&JSON.stringify(r7i.ext2)==='["2028-07-17","2028-07-20","2028-07-24","2028-07-27","2028-07-31"]'&&/往後加了 4 堂/.test(r7i.tExt[0])&&/往後加了 5 堂/.test(r7i.tExt[1])&&/已經排到學期最後/.test(r7i.tExt[2]),r7i);
ok("行事曆點一天有「✂️ 刪除這天以後的日期」；先預覽只這班要刪幾個、點過名的 6/26 會留著；切「整間學校」把同校別班也列進來",r7i.trimBtn&&r7i.expDel>5&&r7i.trimBtn1===`刪除 ${r7i.expDel} 個日期`&&r7i.trimRows1.length===1&&/會留著：6\/26/.test(r7i.trimRows1[0])&&r7i.trimRows2.length>=2&&r7i.trimBtn2===`刪除 ${r7i.expDel+r7i.expDelB} 個日期`&&r7i.expDelB>0,r7i);
ok("刪除後：這班 6/15 以後只剩點過名的 6/26，之前的不動；同校別班 6/15 以後清空；別校的班沒被動；被刪的考試標記拿掉、之前的留著；提醒刪了幾個、點過名的留著",JSON.stringify(r7i.after.a)==='["2028-06-26"]'&&r7i.after.aBefore===expA.filter(x=>x<="2028-06-15"&&x!=="2028-02-21").length&&r7i.after.b.length===0&&r7i.after.c3===0&&JSON.stringify(r7i.after.ex)==='{"2028-06-12":"期中考"}'&&new RegExp(`已刪除 6/15 以後的 ${r7i.expDel+r7i.expDelB} 個日期（點過名的 1 天留著）`).test(r7i.tTrim),r7i);

// 7j. 調課（2027-01-01）：🔁 調到別天（只這班／同校這天所有班；考試日、記事一起搬；點過名、已經有課、放假、跨學期不能調）、行事曆與出席表標示、取消調課、連續調、補課改成調課、刪掉調過去的那天
const r7j=JSON.parse(await d.ev(`const keepSpan=attCalSpan,keepMonth=attCalMonth,keepT=classContext.termId,keepS=JSON.stringify(state.classSchedule||[]),keepH=JSON.stringify(state.classHolidays||[]),keepN=JSON.stringify(state.calendarNotes||[]);
const T="116-2";classContext.termId=T;classContext.classId=__cid;classContext.date="2028-03-06";attCalView="class";
const toasts=[];const st=window.showToast;window.showToast=(m,o)=>{toasts.push(m)};
state.classSchedule=[{id:"s1",classId:__cid,dayOfWeek:1},{id:"s2",classId:__cid2,dayOfWeek:1},{id:"s4",classId:__cid4,dayOfWeek:2},{id:"s3",classId:__cid3,dayOfWeek:1}];
state.classHolidays=[{id:"h8",date:"2028-03-17",reason:"其他",note:"",scope:"all",exceptClassIds:[],classId:__cid,schoolId:""}];
saveClassDates(T,__cid,["2028-03-06","2028-03-13","2028-03-20"]);saveClassDates(T,__cid2,["2028-03-06","2028-03-13"]);saveClassDates(T,__cid4,["2028-03-07"]);saveClassDates(T,__cid3,["2028-03-13"]);
const key=c=>classDateKey(T,c);state.examDays=state.examDays||{};state.examDays[key(__cid)]={"2028-03-13":"期中考"};
state.calendarNotes=[{id:"nC",date:"2028-03-13",text:"帶譜架",scope:"class",classId:__cid,createdAt:"1"},{id:"nA",date:"2028-03-13",text:"全校週會",scope:"all",classId:__cid,createdAt:"2"}];
state.attendance.push({id:"tB",studentId:__ids[0],classId:__cid2,date:"2028-03-13",status:"present"});
render();${W}200${E}
const pb=()=>[...document.querySelectorAll("#attPop .att-pop-btn")].map(b=>b.innerText);
const r={};attCalDayTap(document.querySelector(".att-cal-bar"),"2028-03-13");${W}80${E}r.pop1=pb();
[...document.querySelectorAll("#attPop .att-pop-btn")].find(b=>/調到別天/.test(b.innerText)).click();${W}100${E}
const m=document.getElementById("attModal");const inp=m.querySelector("#attMoveTo");const btn=m.querySelector(".att-modal-actions .btn.primary");
const setTo=v=>{inp.value=v;inp.dispatchEvent(new Event("input",{bubbles:true}));return {rows:[...m.querySelectorAll(".att-move-list .att-trim-row")].map(x=>x.innerText.replace(/\\s+/g," ")),btn:btn.innerText,dis:btn.disabled}};
r.hasScope=!!m.querySelector('input[name="attMoveScope"][value="school"]');r.scopeTxt=m.querySelector(".att-move-scope")?.innerText;r.exam=!!m.querySelector("#attMoveExam")?.checked;r.notes=m.querySelector(".att-move-opts")?.innerText;
r.v0={btn:btn.innerText,dis:btn.disabled};r.vOk=setTo("2028-03-15");r.vHas=setTo("2028-03-20");r.vHol=setTo("2028-03-17");r.vOut=setTo("2028-09-01");r.vSame=setTo("2028-03-13");
setTo("2028-03-15");m.querySelector('input[name="attMoveScope"][value="school"]').click();${W}30${E}
r.vSch={rows:[...m.querySelectorAll(".att-move-list .att-trim-row")].map(x=>x.innerText.replace(/\\s+/g," ")),btn:btn.innerText};
btn.click();${W}300${E}
r.after={a:getClassDates(T,__cid),b:getClassDates(T,__cid2),c3:getClassDates(T,__cid3),moves:JSON.parse(JSON.stringify(state.classMoves[key(__cid)]||[])),ex:state.examDays[key(__cid)],nC:state.calendarNotes.find(n=>n.id==="nC").date,nA:state.calendarNotes.find(n=>n.id==="nA").date,dirty:syncStatus.dirty,t:toasts[toasts.length-1]};
const c13=${calCell('"2028-03-13"')};r.cell13=c13.innerText.replace(/\\s+/g," ");const c15=document.querySelector('.att-cal-cell[data-date="2028-03-15"]');
r.cell15={tag:c15.querySelector(".att-move-tag")?.innerText,txt:c15.innerText.replace(/\\s+/g," "),mk:!!c15.querySelector(".att-makeup-tag")};
const th=document.querySelector('#attWrap th[data-date="2028-03-15"]');r.th={moved:th?.classList.contains("att-moved"),tag:th?.querySelector(".att-move-tag")?.innerText,mk:!!th?.querySelector(".att-makeup-tag"),title:th?.querySelector(".att-head")?.title,no13:!document.querySelector('#attWrap th[data-date="2028-03-13"]')};
attCalView="school";render();${W}150${E}r.multi15=document.querySelector('.att-cal-cell[data-date="2028-03-15"]').innerHTML.includes('cal-mini mv">調<');r.multi13=document.querySelector('.att-cal-cell[data-date="2028-03-13"]').innerText.includes("↪3/15");
attCalMultiTap(document.querySelector(".att-cal-bar"),"2028-03-13");${W}80${E}r.multiPop=document.getElementById("attPop").innerText.includes("調到 3/15");attClosePop();
attCalView="class";render();${W}150${E}
attCalDayTap(document.querySelector(".att-cal-bar"),"2028-03-13");${W}80${E}r.pop13=pb();r.sub13=document.querySelector("#attPop .att-pop-sub")?.innerText;attClosePop();
attCalDayTap(document.querySelector(".att-cal-bar"),"2028-03-15");${W}80${E}r.pop15=pb();r.sub15=document.querySelector("#attPop .att-pop-sub")?.innerText;attClosePop();
state.attendance.push({id:"tC",studentId:__ids[0],classId:__cid,date:"2028-03-15",status:"present"});const mid=state.classMoves[key(__cid)][0].id;attUndoMove(mid);r.undoRefused=/已經點過名，不能取消調課/.test(toasts[toasts.length-1])&&getClassDates(T,__cid).includes("2028-03-15");
state.attendance=state.attendance.filter(a=>a.id!=="tC");
attCalDayTap(document.querySelector(".att-cal-bar"),"2028-03-15");${W}80${E}[...document.querySelectorAll("#attPop .att-pop-btn")].find(b=>/取消調課/.test(b.innerText)).click();${W}200${E}
r.undo={a:getClassDates(T,__cid),moves:(state.classMoves[key(__cid)]||[]).length,ex:state.examDays[key(__cid)],nC:state.calendarNotes.find(n=>n.id==="nC").date,t:toasts[toasts.length-1]};
const go=(f,t)=>{attMoveDialog(f);const mm=document.getElementById("attModal");const i=mm.querySelector("#attMoveTo");i.value=t;i.dispatchEvent(new Event("input",{bubbles:true}));attMoveGo(f);};
go("2028-03-13","2028-03-15");go("2028-03-15","2028-03-16");
r.chain={a:getClassDates(T,__cid),moves:JSON.parse(JSON.stringify(state.classMoves[key(__cid)])).map(x=>[x.from,x.to,x.exam]),ex:state.examDays[key(__cid)]};
attUndoMove(state.classMoves[key(__cid)][0].id);r.chainUndo=getClassDates(T,__cid);
attAddExtraDate("2028-03-22");${W}100${E}r.mkBefore=attIsMakeup(T,__cid,"2028-03-22");
attCalDayTap(document.querySelector(".att-cal-bar"),"2028-03-22");${W}80${E}r.pop22=pb();[...document.querySelectorAll("#attPop .att-pop-btn")].find(b=>/其實是調課/.test(b.innerText)).click();${W}100${E}
const mm=document.getElementById("attModal");const fi=mm.querySelector("#attMoveFrom");const mb=mm.querySelector(".att-modal-actions .btn.primary");
state.attendance.push({id:"tD",studentId:__ids[0],classId:__cid,date:"2028-03-06",status:"present"});
fi.value="2028-03-06";fi.dispatchEvent(new Event("input",{bubbles:true}));r.markBad={txt:mm.querySelector(".att-move-list").innerText,dis:mb.disabled};
fi.value="2028-03-20";fi.dispatchEvent(new Event("input",{bubbles:true}));r.markOk={txt:mm.querySelector(".att-move-list").innerText,dis:mb.disabled};mb.click();${W}200${E}
r.mark={a:getClassDates(T,__cid),mv:attMoveTo(T,__cid,"2028-03-22")?.from,mk:attIsMakeup(T,__cid,"2028-03-22"),mkList:(state.makeupDates[key(__cid)]||[]).includes("2028-03-22")};
attCalRemoveDate("2028-03-22");${W}100${E}r.dropped=!attMoveFrom(T,__cid,"2028-03-20")&&!getClassDates(T,__cid).includes("2028-03-22");
attHeadTap(document.querySelector(".att-cal-bar"),"2028-03-06");${W}80${E}r.head=pb();attClosePop();
state.attendance=state.attendance.filter(a=>!["tB","tD"].includes(a.id));[__cid,__cid2,__cid3,__cid4].forEach(c=>{delete state.classDateLists[key(c)];delete (state.hiddenDateLists||{})[key(c)];delete state.examDays[key(c)];delete state.classMoves[key(c)];delete (state.makeupDates||{})[key(c)];});
state.classSchedule=JSON.parse(keepS);state.classHolidays=JSON.parse(keepH);state.calendarNotes=JSON.parse(keepN);window.showToast=st;classContext.termId=keepT;classContext.date=today();classContext.classId=__cid;attCalSpan=keepSpan;attCalMonth=keepMonth;saveState();render();${W}200${E}
return JSON.stringify(r)`));
ok("調課：行事曆點上課那天有「🔁 調到別天…」；對話框可選只這班或同校這天所有班；這天有考試日和這班的記事，預設一起搬",r7j.pop1.some(t=>/調到別天/.test(t))&&r7j.hasScope&&/這天的所有班（2 班）/.test(r7j.scopeTxt)&&r7j.exam&&/記事（1 則）/.test(r7j.notes),r7j);
ok("調課預覽：沒選日期不能按；選好寫「3/13 → 3/15（星期三）」；已經有課、放假、跨學期、同一天都不能調",r7j.v0.dis&&r7j.vOk.rows[0].includes("3/13 → 3/15（星期三）")&&!r7j.vOk.dis&&/3\/20 已經有課/.test(r7j.vHas.rows[0])&&r7j.vHas.dis&&r7j.vHas.btn==="不能調"&&/3\/17 放假/.test(r7j.vHol.rows[0])&&/這學期裡/.test(r7j.vOut.rows[0])&&/一樣/.test(r7j.vSame.rows[0]),r7j);
ok("同校所有班：點過名的那班列出「已經點過名，不能調」不動，其他班照調（按鈕寫調幾班）；別校的班不受影響",r7j.vSch.rows.length===2&&r7j.vSch.rows.some(x=>/已經點過名，不能調/.test(x))&&r7j.vSch.btn==="調 1 班"&&r7j.after.b.includes("2028-03-13")&&JSON.stringify(r7j.after.c3)==='["2028-03-13"]',r7j.vSch);
ok("調好後：3/13 從出席表拿掉、3/15 加進來；記住從哪天調過來；考試日和這班的記事搬過去，「所有班」的記事不動；會上傳；提醒調到哪天",!r7j.after.a.includes("2028-03-13")&&r7j.after.a.includes("2028-03-15")&&r7j.after.moves.length===1&&r7j.after.moves[0].from==="2028-03-13"&&r7j.after.moves[0].to==="2028-03-15"&&JSON.stringify(r7j.after.ex)==='{"2028-03-15":"期中考"}'&&r7j.after.nC==="2028-03-15"&&r7j.after.nA==="2028-03-13"&&r7j.after.dirty&&/已把 3\/13 的課調到 3\/15/.test(r7j.after.t),r7j.after);
ok("標示：行事曆原本那天寫「↪ 調到 3/15」、新的那天標「調」和「原 3/13」（不會變成「補」）；出席表日期標題標「調」、滑過寫原本哪天；看整間學校時也標「調」和「↪3/15」",/↪ 調到 3\/15/.test(r7j.cell13)&&r7j.cell15.tag==="調"&&/原 3\/13/.test(r7j.cell15.txt)&&!r7j.cell15.mk&&r7j.th.moved&&r7j.th.tag==="調"&&!r7j.th.mk&&/原本 3\/13/.test(r7j.th.title)&&r7j.th.no13&&r7j.multi15&&r7j.multi13&&r7j.multiPop,r7j);
ok("點原本那天和新的那天都能「↩️ 取消調課」；新的那天已經點過名就不能取消",r7j.pop13.some(t=>/取消調課（3\/15 的課調回這天）/.test(t))&&/調到 3\/15/.test(r7j.sub13)&&r7j.pop15.some(t=>/取消調課（回到 3\/13）/.test(t))&&/調課（原本 3\/13）/.test(r7j.sub15)&&r7j.undoRefused,r7j);
ok("取消調課：回到 3/13，考試日和記事搬回去，調課紀錄拿掉",r7j.undo.a.includes("2028-03-13")&&!r7j.undo.a.includes("2028-03-15")&&r7j.undo.moves===0&&JSON.stringify(r7j.undo.ex)==='{"2028-03-13":"期中考"}'&&r7j.undo.nC==="2028-03-13"&&/回到 3\/13/.test(r7j.undo.t),r7j.undo);
ok("調過去的那天再調一次：還是一筆「原本 3/13 → 3/16」，取消就直接回到 3/13",r7j.chain.a.includes("2028-03-16")&&!r7j.chain.a.includes("2028-03-15")&&!r7j.chain.a.includes("2028-03-13")&&JSON.stringify(r7j.chain.moves)==='[["2028-03-13","2028-03-16","期中考"]]'&&JSON.stringify(r7j.chain.ex)==='{"2028-03-16":"期中考"}'&&r7j.chainUndo.includes("2028-03-13")&&!r7j.chainUndo.includes("2028-03-16"),r7j.chain);
ok("以前用補課加的那天：「🔁 其實是調課」填原本哪天（點過名的不行；還在出席表上的會一起拿掉），之後標「調」不是「補」",r7j.mkBefore&&r7j.pop22.some(t=>/其實是調課/.test(t))&&/已經點過名/.test(r7j.markBad.txt)&&r7j.markBad.dis&&/現在還在出席表上，會一起拿掉/.test(r7j.markOk.txt)&&!r7j.markOk.dis&&!r7j.mark.a.includes("2028-03-20")&&r7j.mark.mv==="2028-03-20"&&!r7j.mark.mk&&!r7j.mark.mkList,r7j);
ok("刪掉調過去的那天，調課紀錄一起拿掉；出席表日期標題的選單也有「🔁 調到別天」",r7j.dropped&&r7j.head.some(t=>/調到別天/.test(t)),r7j);

// 8. 打開時捲到今天；點格子後捲動位置不跳走
const r8=JSON.parse(await d.ev(`state.classHolidays=[];generateWeeklyClassDates(classContext.termId,__cid,__D("m70"),20);const tb=t=>[...document.querySelectorAll(".classroom-tabs button")].find(b=>b.innerText.trim()===t);tb("點名操作").click();${W}200${E}tb("出席表").click();${W}300${E}
const w=document.getElementById("attWrap");const th=w.querySelector('th.att-today');const wr=w.getBoundingClientRect(),tr=th.getBoundingClientRect();
const first=w.scrollLeft;const visible=tr.left>=wr.left&&tr.right<=wr.right;
w.scrollLeft=0;w.dispatchEvent(new Event("scroll"));${W}50${E}${cell("__ids.at(-1)",'__D("m70")')}.click();${W}300${E}
const w2=document.getElementById("attWrap");
return JSON.stringify({first,visible,after:w2.scrollLeft,overflow:w2.scrollWidth>w2.clientWidth,st:attendanceStatus(__ids.at(-1),__cid,__D("m70"))})`));
ok("日期多到要捲動時，打開會自動捲到今天；點了最左邊的格子，畫面不會跳回今天",r8.overflow&&r8.first>0&&r8.visible&&r8.st==="present"&&r8.after===0,r8);

// 8b. 往下捲時右上角同步列縮成小膠囊（不蓋住按鈕）；點一下展開；捲回最上面恢復
const r8b=JSON.parse(await d.ev(`classroomTab="attendance";render();${W}200${E}document.querySelector("details.att-dates").open=true;${W}150${E}
const bar=()=>document.getElementById("syncStatusBar");const vis=e=>!!e&&getComputedStyle(e).display!=="none";
scrollTo(0,0);dispatchEvent(new Event("scroll"));${W}100${E}const top={mini:bar().classList.contains("is-mini"),btn:vis(bar().querySelector(".sync-actions"))};
const h=document.documentElement.scrollHeight;scrollTo(0,400);dispatchEvent(new Event("scroll"));${W}100${E}
const down={y:scrollY,mini:bar().classList.contains("is-mini"),btn:vis(bar().querySelector(".sync-actions")),txt:bar().innerText.trim(),w:bar().offsetWidth};
let clicked=false;const g=window.guardedFirebaseUpload;window.guardedFirebaseUpload=()=>{clicked=true};
bar().click();${W}100${E}const open={mini:bar().classList.contains("is-mini"),btn:vis(bar().querySelector(".sync-actions")),clicked};window.guardedFirebaseUpload=g;
render();${W}150${E}const keepOpen=!bar().classList.contains("is-mini");
scrollTo(0,0);dispatchEvent(new Event("scroll"));${W}100${E}const back=!bar().classList.contains("is-mini");
return JSON.stringify({h,top,down,open,keepOpen,back})`));
ok("往下捲：同步列縮成只剩狀態字（上傳、讀取按鈕先收起來）；點一下展開（不會誤按到上傳）；重畫後還是展開；捲回最上面恢復完整",r8b.h>1200&&!r8b.top.mini&&r8b.top.btn&&r8b.down.y>=300&&r8b.down.mini&&!r8b.down.btn&&r8b.down.w<260&&!r8b.open.mini&&r8b.open.btn&&!r8b.open.clicked&&r8b.keepOpen&&r8b.back,r8b);

// 9. 放假資料存在本機、重新整理後還在
const r9=JSON.parse(await d.ev(`state.classHolidays=[{id:"h1",date:__D("m14"),reason:"補假",note:"運動會",scope:"school",schoolId:state.classes.find(x=>x.id===__cid).schoolId,classId:__cid,exceptClassIds:[]}];saveState();${W}300${E}return JSON.stringify(1)`));
await d.go();await d.ev(`${W}1500${E}`);
const r9b=JSON.parse(await d.ev(`hideDeviceLockWarning?.();return JSON.stringify({h:state.classHolidays?.[0]?.note})`));
ok("放假日存起來，重新整理後還在",r9&&r9b.h==="運動會",r9b);

console.log("errs",d.errs,"fails",fail);done(fail?1:0);
