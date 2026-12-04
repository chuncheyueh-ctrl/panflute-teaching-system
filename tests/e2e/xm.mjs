import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-05 升級考試：全班同一天考
   - 全班表格依目標等級分組；點格子打勾；全勾完才能按通過；全勾／全清
   - 篩選：可以考了／差 1–2 項／上次沒過
   - 通過、未通過都跳評語視窗（快速片語）；未通過記下差哪幾項；考試紀錄寫等級和差哪幾項
   - 今天考試整理（可複製）；下次上課提醒可以重考
   - 投影時只顯示目前這位；沒設定項目的等級直接在這裡補
   - 一位一位模式也有片語；iPad 直立一位一張卡；深色 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const T=sel=>`(document.querySelector(${JSON.stringify(sel)})?.innerText||"").replace(/\\s+/g," ")`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));localStorage.removeItem("bt_exam_view");${W}300${E}
window.__cid=classContext.classId;const base=studentsByClass(__cid)[0];const stage=stageList()[0];stage.end=Math.max(Number(stage.end)||0,6);
window.__stage=stage.id;
state.enrollments=state.enrollments.filter(e=>e.classId!==__cid);
["甲生","乙生","丙生","丁生","戊生"].forEach((n,i)=>{const id="xm"+i;state.students.push({...base,id,name:n,seat:String(i+1),stageId:stage.id,level:i<3?Number(stage.start):Number(stage.start)+1});state.enrollments.push({id:makeId(),studentId:id,classId:__cid});});
const L1=Number(stage.start)+1,L2=Number(stage.start)+2;window.__L1=L1;window.__L2=L2;
state.levelContents[levelKey(stage.id,L1)]={name:"小星星",ability:"五個音",technique:"換音不斷",rhythm:"四分八分",teacherNote:"注意姿勢"};
delete state.levelContents[levelKey(stage.id,L2)];state.examLogs=[];state.examChecklists={};
saveState();examContext.schoolId=classContext.schoolId;examContext.classId=__cid;${go("exam")}`);

// 1. 全班表格
const r1=JSON.parse(await d.ev(`const groups=[...document.querySelectorAll(".exg")].map(g=>({key:g.dataset.key,head:g.querySelector("h3").innerText,rows:g.querySelectorAll(".exg-row[data-sid]").length,hcols:[...g.querySelectorAll(".exg-hrow span")].map(x=>x.innerText),editor:!!g.querySelector(".exg-editor")}));
const view=document.querySelector(".exam-view .mat-st.on")?.dataset.view;
const row=()=>document.querySelector('.exg-row[data-sid="xm0"]');
const pass0=row().querySelector(".exg-pass").disabled;
row().querySelector('.exg-cell[data-fid="ability"]').click();${W}250${E}const on1=row().querySelector('.exg-cell[data-fid="ability"]').classList.contains("on");const prog1=row().querySelector(".exg-prog").innerText;
const ck=state.examChecklists[examChecklistKey("xm0",__stage,__L1)];
row().querySelector(".exg-all").click();${W}250${E}const prog2=row().querySelector(".exg-prog").innerText;const pass1=!row().querySelector(".exg-pass").disabled;const ready=row().classList.contains("is-ready");
const allLabel=row().querySelector(".exg-all").innerText;
document.querySelector('.exg-row[data-sid="xm1"] .exg-cell[data-fid="ability"]').click();${W}250${E}
return JSON.stringify({view,groups,pass0,on1,prog1,ck:ck&&ck.ability,prog2,pass1,ready,allLabel,dirty:syncStatus.dirty,focus:examContext.studentId})`));
ok("升級考試預設是「📋 全班表格」，依目標等級分組（3 人考第 2 級、2 人考第 3 級）",r1.view==="class"&&r1.groups.length===2&&r1.groups[0].rows===3&&/小星星/.test(r1.groups[0].head),r1);
ok("表頭是檢核項目（名稱、老師備註不算項目）",r1.groups[0].hcols.join("|")==="學生|能力指標|技巧重點|節奏能力|進度|結果",r1.groups[0].hcols);
ok("點格子打勾、寫進檢核紀錄、進度 1/3；沒勾完不能按通過",r1.on1&&r1.prog1==="1/3"&&r1.ck===true&&r1.pass0,r1);
ok("「全勾」→ 3/3，可以按通過、整列變綠，按鈕變「全清」",r1.prog2==="3/3"&&r1.pass1&&r1.ready&&r1.allLabel==="全清"&&r1.dirty,r1);
ok("沒設定項目的等級：直接出現填寫欄位",r1.groups[1].editor&&r1.groups[1].rows===0,r1.groups[1]);

// 2. 篩選
const r2=JSON.parse(await d.ev(`const f=async id=>{document.querySelector('.exam-filters [data-f="'+id+'"]').click();await new Promise(r=>setTimeout(r,250));return [...document.querySelectorAll(".exg-row[data-sid]")].map(x=>x.dataset.sid).join()};
const ready=await f("ready"),near=await f("near");const all=await f("all");return JSON.stringify({ready,near,all})`));
ok("篩選：可以考了（全勾的甲生）、差 1–2 項（乙生差 2 項）",r2.ready==="xm0"&&r2.near==="xm1"&&r2.all==="xm0,xm1,xm2",r2);

// 3. 通過：評語視窗＋片語
const r3=JSON.parse(await d.ev(`document.querySelector('.exg-row[data-sid="xm0"] .exg-pass').click();${W}200${E}
const box=${T("#examResult")};[...document.querySelectorAll("#examResult .exr-phrase")].find(b=>b.textContent==="節奏穩定").click();[...document.querySelectorAll("#examResult .exr-phrase")].find(b=>b.textContent==="音色漂亮").click();[...document.querySelectorAll("#examResult .exr-phrase")].find(b=>b.textContent==="節奏穩定").click();
const ta=document.getElementById("examResultComment").value;document.querySelector("#examResult .exr-go").click();${W}500${E}
const st=findById(state.students,"xm0");const log=state.examLogs.find(l=>l.studentId==="xm0"&&l.type==="pass");
return JSON.stringify({box,ta,level:st.level,comment:log?.comment,inTable:!!document.querySelector('.exg-row[data-sid="xm0"]'),rest:${T(".exam-rest")},today:${T(".exam-today")}})`));
ok("按「✅ 通過」跳出評語視窗（學生、等級）；點片語會接在後面，同一個不重複",/通過升級：甲生/.test(r3.box)&&/→/.test(r3.box)&&r3.ta==="節奏穩定，音色漂亮",r3);
ok("確定通過：升一級、紀錄有評語；今天不再出現在表格，列在「今天已升級」",r3.level===Number(JSON.parse(await d.ev(`return JSON.stringify(__L1)`)))&&r3.comment==="節奏穩定，音色漂亮"&&!r3.inTable&&/今天已升級：甲生/.test(r3.rest),r3);

// 4. 未通過：記下差哪幾項
const r4=JSON.parse(await d.ev(`document.querySelector('.exg-row[data-sid="xm1"] .exg-fail-btn').click();${W}200${E}const miss=${T("#examResult .exr-missing")};
document.getElementById("examResultComment").value="再練";document.querySelector("#examResult .exr-go").click();${W}500${E}
const log=state.examLogs.find(l=>l.studentId==="xm1"&&l.type==="fail");
const rowFail=${T('.exg-row[data-sid="xm1"] .exg-fail')};const td=${T(".exam-today")};
const logRow=[...document.querySelectorAll(".exam-log-table tr")].map(r=>r.innerText.replace(/\\s+/g," ")).find(t=>/乙生/.test(t));
const copy=examTodayText(__cid);
return JSON.stringify({miss,missing:log?.missing,to:log?.to?.level,rowFail,today:td,logRow,copy,t:today()})`));
ok("未通過：視窗列出還沒過的項目",/還沒過的項目：技巧重點、節奏能力/.test(r4.miss),r4);
ok("考試紀錄記下差哪幾項和要考的等級；表格那一列寫「上次差：技巧重點、節奏能力」",JSON.stringify(r4.missing)==='["技巧重點","節奏能力"]'&&r4.to===JSON.parse(await d.ev(`return JSON.stringify(__L1)`))&&r4.rowFail==="上次差：技巧重點、節奏能力",r4);
ok("今天考試整理：通過 1 人（甲生 第1→第2級）、未通過 1 人（乙生 差：技巧重點、節奏能力）；紀錄表也寫",/通過 1 人/.test(r4.today)&&/甲生/.test(r4.today)&&/未通過 1 人/.test(r4.today)&&/差：技巧重點、節奏能力/.test(r4.today)&&/未通過/.test(r4.logRow)&&/技巧重點、節奏能力/.test(r4.logRow)&&/再練/.test(r4.logRow)&&r4.logRow.startsWith(r4.t),r4);
ok("複製文字",/升級考試】/.test(r4.copy)&&/通過 1 人：甲生（.+→.+）/.test(r4.copy)&&/未通過 1 人：乙生（差：技巧重點、節奏能力）/.test(r4.copy),r4.copy);
const r4b=JSON.parse(await d.ev(`document.querySelector('.exam-filters [data-f="retry"]').click();${W}250${E}const ids=[...document.querySelectorAll(".exg-row[data-sid]")].map(x=>x.dataset.sid).join();document.querySelector('.exam-filters [data-f="all"]').click();${W}250${E}return JSON.stringify({ids})`));
ok("篩選「上次沒過」：乙生",r4b.ids==="xm1",r4b);

// 5. 下次上課提醒可以重考
const r5=JSON.parse(await d.ev(`const todayHtml=examRetryReminderHtml(true);const log=state.examLogs.find(l=>l.studentId==="xm1"&&l.type==="fail");const x=new Date();x.setDate(x.getDate()-3);log.date=x.toISOString();saveState();
classContext.classId=__cid;${go("classroom")}enterStartClassMode();${W}1500${E}hideDeviceLockWarning?.();const rem=${T("#examRetryReminder")};exitStartClassMode();${W}500${E}
log.date=new Date(Date.now()-60*86400000).toISOString();const old=examRetryReminderHtml(true);log.date=x.toISOString();saveState();
return JSON.stringify({todayHtml,rem,old})`));
ok("下次上課（開始上課）提醒「🎓 可以重考：乙生 上次差：技巧重點、節奏能力」；考試當天和超過 45 天不提醒",/可以重考（1）/.test(r5.rem)&&/乙生/.test(r5.rem)&&/上次差：技巧重點、節奏能力/.test(r5.rem)&&r5.todayHtml===""&&r5.old==="",r5);

// 6. 投影時只顯示目前這位
const r6=JSON.parse(await d.ev(`${go("exam")}examContext.studentId="xm2";render();${W}300${E}document.querySelector(".exam-privacy input").click();${W}300${E}
const txt=[...document.querySelectorAll(".exg")].map(g=>g.innerText).join(" ");const masked=[...document.querySelectorAll(".exg-row.is-masked")].map(r=>r.dataset.sid).sort().join();
const cellsOff=[...document.querySelectorAll(".exg-row.is-masked .exg-cell")].every(c=>c.disabled);
document.querySelector(".exam-next2").click();${W}400${E}const next=examContext.studentId;const shown=[...document.querySelectorAll(".exg-row:not(.is-masked)[data-sid]")].map(r=>r.dataset.sid).join();
document.querySelector(".exam-privacy input").click();${W}300${E}
return JSON.stringify({see2:/丙生/.test(txt),hide:!/乙生/.test(txt)&&!/丁生/.test(txt),masked,cellsOff,next,shown,after:document.querySelectorAll(".exg-row.is-masked").length})`));
ok("投影模式：只看得到目前這位（丙生），其他人（乙生）名字、勾選都遮起來、不能點",r6.see2&&r6.hide&&r6.masked==="xm1"&&r6.cellsOff,r6);
ok("「下一位 ▶」換下一位；關掉投影模式恢復",r6.next!=="xm2"&&r6.shown===r6.next&&r6.after===0,r6);

// 7. 沒設定項目：直接補
const r7=JSON.parse(await d.ev(`const g=[...document.querySelectorAll(".exg")].find(x=>x.querySelector(".exg-editor"));const inp=g.querySelector('.exg-editor input[data-fid="ability"]');inp.value="七個音";inp.dispatchEvent(new Event("change"));${W}400${E}
const g2=document.querySelector('.exg[data-key="'+levelKey(__stage,__L2)+'"]');
return JSON.stringify({saved:state.levelContents[levelKey(__stage,__L2)]?.ability,rows:g2.querySelectorAll(".exg-row[data-sid]").length,editor:!!g2.querySelector(".exg-editor"),edit:!!g2.querySelector(".exg-edit")})`));
ok("沒設定的等級填了項目：存進等級內容，表格出現（2 人），可以再按「✏️ 編輯項目」",r7.saved==="七個音"&&r7.rows===2&&!r7.editor&&r7.edit,r7);
await d.ev(`window.scrollTo(0,0)`);await d.shot("xm-class");

// 8. 一位一位模式：片語；未通過也記差哪幾項
const r8=JSON.parse(await d.ev(`document.querySelector('.exam-view [data-view="single"]').click();${W}300${E}examPickStudent("xm2");${W}300${E}
const roster=document.querySelectorAll(".exam-roster-item").length;[...document.querySelectorAll(".exr-phrase")].find(b=>b.textContent==="姿勢正確").click();const ta=document.getElementById("examComment").value;
[...document.querySelectorAll(".exam-actions .btn")].find(b=>/未通過/.test(b.innerText)).click();${W}400${E}const log=state.examLogs.filter(l=>l.studentId==="xm2").at(-1);
const keep=localStorage.getItem("bt_exam_view");document.querySelector('.exam-view [data-view="class"]').click();${W}300${E}
return JSON.stringify({roster,ta,type:log?.type,missing:log?.missing,comment:log?.comment,keep})`));
ok("一位一位：學生名單照舊、片語接進評語；未通過記下差哪幾項；選的方式記在這台",r8.roster===5&&r8.ta==="姿勢正確"&&r8.type==="fail"&&r8.missing?.length===3&&r8.comment==="姿勢正確"&&r8.keep==="single",r8);

// 9. iPad 直立、深色
const p=await device("new.html",{w:820,h:1180});
const r9=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}300${E}const cid=classContext.classId;const st=studentsByClass(cid);st.forEach(s=>{const nx=nextLevel(s);if(nx)state.levelContents[levelKey(nx.stageId,nx.level)]={ability:"五個音",technique:"換音不斷",rhythm:"四分八分",tone:"音色",breath:"氣息"};});saveState();
examContext.schoolId=classContext.schoolId;examContext.classId=cid;${go("exam")}
const row=document.querySelector(".exg-row[data-sid]");const r=row.getBoundingClientRect();const cell=row.querySelector(".exg-cell").getBoundingClientRect();
const lab=getComputedStyle(row.querySelector(".exg-fname")).display;const head=getComputedStyle(document.querySelector(".exg-hrow")).display;
return JSON.stringify({w:document.documentElement.scrollWidth>innerWidth+1,fit:r.right<=innerWidth+1,cellH:Math.round(cell.height),lab,head})`));
ok("iPad 直立：一位一張卡（格子上寫項目名稱、沒有表頭）、不超出畫面、格子夠大",!r9.w&&r9.fit&&r9.lab==="block"&&r9.head==="none"&&r9.cellH>=50,r9);
await p.shot("xm-ipad");
await d.ev(`toggleThemeMode();${W}200${E}render();${W}300${E}`);
const r10=JSON.parse(await d.ev(`const bright=el=>{if(!el)return "missing";const m=(getComputedStyle(el).backgroundColor.match(/\\d+(\\.\\d+)?/g)||[]).map(Number);return (m[3]===undefined||m[3]>0.5)&&(m[0]+m[1]+m[2])/3>200};
const res={};[[".exg-row[data-sid]","row"],[".exg-cell:not(.on)","cell"],[".exam-today-name","today"],[".exg-name","name"]].forEach(([s,k])=>{const v=bright(document.querySelector(s));if(v)res[k]=v;});
openExamResult(document.querySelector(".exg-row[data-sid]").dataset.sid,"fail");${W}200${E}[["#examResult .exr-modal","modal"],["#examResult .exr-missing","miss"]].forEach(([s,k])=>{const v=bright(document.querySelector(s));if(v&&v!=="missing")res[k]=v;});document.getElementById("examResult")?.remove();toggleThemeMode();return JSON.stringify(res)`));
ok("深色模式：表格、格子、整理、評語視窗沒有亮底",Object.keys(r10).length===0,r10);

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
