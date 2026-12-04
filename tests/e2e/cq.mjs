import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-05 上課介面整理
   - 下課問卷：一頁一題（流程→發了什麼→表現好→需要關心→回家功課→備註），可以跳、可以隨時完成
   - 表現好寫進成長日誌；需要關心預設收起來，記在 careNotes，列在「需要關心」
   - 回家功課「同上次」；課堂備註和開始上課、課程紀錄是同一份
   - 開始上課左欄：時間、任務屬性、投影、備註收進「⚙️」
   - 課程紀錄分頁：今天→本週→課綱→成長亮點，可以收合（記住），模式模板收起來 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const T=sel=>`(document.querySelector(${JSON.stringify(sel)})?.innerText||"").replace(/\\s+/g," ")`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
window.__cid=classContext.classId;window.__s=studentsByClass(__cid).map(s=>s.id);state.careNotes=[];
const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()-7);const prev=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
classContext.date=prev;const rp=lessonRecord();rp.todayFlow=rp.todayFlow||{};rp.todayFlow.homework="長音 4 拍每天 3 次";rp.todayFlow.tasks=[{title:"暖身",minutes:5,status:"done",done:true}];saveState();
classContext.date=today();${go("classroom")}`);

// 1. 開始上課左欄瘦身
const r1=JSON.parse(await d.ev(`enterStartClassMode();${W}1500${E}hideDeviceLockWarning?.();
const panel=document.querySelector(".v1529-left .v1529-panel");const more=panel.querySelector(":scope > details.sc-more");
const inside=[".st106-time-row",".st120-quest-box",".st120-task-attr-picker",".st106-note-box",".st107-toolbar"].map(s=>!!more?.querySelector(s));
const outside=[".st106-flow",".st106-progress-head"].map(s=>!!panel.querySelector(":scope > "+s));
const open0=more.open;more.querySelector("summary").click();${W}100${E}renderStartClassMode();${W}400${E}const open1=document.querySelector(".v1529-left details.sc-more").open;
document.querySelector(".v1529-left details.sc-more summary").click();${W}100${E}
const memo=!!document.getElementById("startClassMemo");const h=document.querySelector(".v1529-left").scrollHeight;
return JSON.stringify({more:!!more,summary:more?.querySelector("summary").innerText,inside,outside,open0,open1,memo,h})`));
ok("開始上課左欄：時間、任務屬性、投影、課堂備註、回家功課收進「⚙️」，預設收起來",r1.more&&/⚙️/.test(r1.summary)&&r1.inside.every(Boolean)&&!r1.open0&&r1.memo,r1);
ok("流程、進度留在外面；打開「⚙️」重畫後還是打開的",r1.outside.every(Boolean)&&r1.open1,r1);

// 2. 下課問卷：一頁一題
const r2=JSON.parse(await d.ev(`[...document.querySelectorAll("#app button")].find(b=>/儲存並結束課堂/.test(b.innerText)).click();${W}300${E}
const v=document.getElementById("endClassPrompt");const vis=()=>[...v.querySelectorAll(".ecq-step")].filter(x=>!x.hidden&&x.offsetHeight>0).map(x=>x.dataset.step);
const dots=[...v.querySelectorAll(".ecq-dot")].map(x=>x.innerText.trim());const s0=vis();const title=${T("#endClassPrompt .ec-title")};
v.querySelector(".ecq-next").click();${W}200${E}const s1=vis();document.querySelector("#endClassPrompt .ecq-prev").click();${W}200${E}const s2=vis();
document.querySelector('#endClassPrompt .ecq-dot[data-step="hw"]').click();${W}200${E}const s3=vis();const goBtn=!!document.querySelector("#endClassPrompt .ec-go");
document.querySelector('#endClassPrompt .ecq-dot[data-step="note"]').click();${W}200${E}const noNext=!document.querySelector("#endClassPrompt .ecq-next");
document.querySelector('#endClassPrompt .ecq-dot[data-step="flow"]').click();${W}200${E}
return JSON.stringify({dots,s0,title,s1,s2,s3,goBtn,noNext})`));
ok("下課問卷 6 題：流程、發了什麼、表現好、需要關心、回家功課、備註；一次只顯示一題，寫「1／6，每一題都可以跳過」",r2.dots.join("|")==="流程|發了什麼|表現好|需要關心|回家功課|備註"&&r2.s0.join()==="flow"&&/1／6，每一題都可以跳過/.test(r2.title),r2);
ok("下一題／上一題／點上面的題目可以跳；最後一題沒有下一題；每一題都有「完成並結束課堂」",r2.s1.join()==="mats"&&r2.s2.join()==="flow"&&r2.s3.join()==="hw"&&r2.goBtn&&r2.noNext,r2);

// 3. 流程做到哪
const r3=JSON.parse(await d.ev(`const row=i=>document.querySelector('#endClassPrompt .ecq-task[data-i="'+i+'"]');
row(1).querySelector('.mat-st[data-st="carry"]').click();${W}200${E}document.querySelector("#endClassPrompt .ecq-alldone").click();${W}200${E}
const tasks=st106Tasks().map(t=>t.title+":"+t.status);const carry=st106CarryList().map(t=>t.title);const dot=document.querySelector('#endClassPrompt .ecq-dot[data-step="flow"]').innerText;
return JSON.stringify({tasks,carry,dot})`));
ok("流程：一項標「下次接著做」，按「全部完成」其他變完成、那一項保留；記進下次接著做；題目標 ✓",r3.tasks.filter(x=>/:done$/.test(x)).length===r3.tasks.length-1&&/:carry$/.test(r3.tasks[1])&&r3.carry.length===1&&/✓/.test(r3.dot),r3);

// 4. 表現特別好
const r4=JSON.parse(await d.ev(`document.querySelector('#endClassPrompt .ecq-dot[data-step="good"]').click();${W}200${E}
const before=state.growthLogs.length;const stus=[...document.querySelectorAll("#endClassPrompt .ecq-stu")].length;
document.querySelector('#endClassPrompt .ecq-stu[data-sid="'+__s[0]+'"]').click();${W}150${E}document.querySelector('#endClassPrompt .ecq-stu[data-sid="'+__s[1]+'"]').click();${W}150${E}
const btn=${T("#endClassPrompt .ecq-good-go")};const types=[...document.querySelectorAll("#endClassPrompt .ecq-gtypes .mat-type")];types[1].click();${W}150${E}const type=types[1].dataset.type;
[...document.querySelectorAll("#endClassPrompt .ecq-phrase")].find(b=>b.textContent==="很專心").click();
document.querySelector("#endClassPrompt .ecq-good-go").click();${W}600${E}
const logs=state.growthLogs.slice(before);const doneTxt=${T("#endClassPrompt .ecq-done")};const sel=document.querySelectorAll("#endClassPrompt .ecq-stu.on").length;const still=!!document.getElementById("endClassPrompt");
return JSON.stringify({stus,btn,type,logs:logs.map(l=>({sid:l.studentId,type:l.type,xp:l.xp,fb:l.feedback})),doneTxt,sel,still,n:__s.length})`));
ok("表現好：點兩位、選種類、點片語「很專心」→ 兩位都寫進成長日誌（有 XP、評語）",r4.stus===r4.n&&/記下來（2 位）/.test(r4.btn)&&r4.logs.length===2&&r4.logs.every(l=>l.type===r4.type&&l.xp>0&&l.fb==="很專心"),r4);
ok("記完列出「✓ 誰：種類 +XP」，選取清掉，問卷還開著",/✓ .+、.+：.+ \+\d+（很專心）/.test(r4.doneTxt)&&r4.sel===0&&r4.still,r4);

// 5. 需要關心：預設收起來
const r5=JSON.parse(await d.ev(`document.querySelector('#endClassPrompt .ecq-dot[data-step="care"]').click();${W}200${E}
const step=()=>document.querySelector('#endClassPrompt .ecq-step[data-step="care"]');const closedTxt=step().innerText.replace(/\\s+/g," ");const names=studentsByClass(__cid).map(s=>s.name);
const hidden=!names.some(n=>closedTxt.includes(n));step().querySelector(".ecq-care-open").click();${W}200${E}
step().querySelector('.ecq-stu[data-sid="'+__s[2]+'"]').click();${W}150${E}[...step().querySelectorAll(".ecq-reason")].find(b=>b.textContent==="不專心").click();${W}150${E}
document.getElementById("ecCareText").value="一直講話";step().querySelector(".ecq-care-go").click();${W}300${E}
const after=step().innerText.replace(/\\s+/g," ");const rec=state.careNotes.at(-1);
return JSON.stringify({closedTxt,hidden,rec,after,afterHidden:!names.some(n=>after.includes(n)),dirty:syncStatus.dirty,t:today()})`));
ok("需要關心：預設收起來，看不到學生名字（投影時學生看不到）",r5.hidden&&/點開來記/.test(r5.closedTxt)&&/投影時學生會看到畫面/.test(r5.closedTxt),r5);
ok("點開、選同學和原因、寫一句 → 存進老師紀錄；存完自動收起來",r5.rec?.studentId===JSON.parse(await d.ev(`return JSON.stringify(__s[2])`))&&r5.rec.reason==="不專心"&&r5.rec.note==="一直講話"&&r5.rec.date===r5.t&&r5.afterHidden&&/這堂已記 1 筆/.test(r5.after)&&r5.dirty,r5);

// 6. 回家功課、備註，完成
const r6=JSON.parse(await d.ev(`document.querySelector('#endClassPrompt .ecq-dot[data-step="hw"]').click();${W}200${E}
const chip=${T("#endClassPrompt .ecq-hw-prev")};document.querySelector("#endClassPrompt .ecq-hw-prev").click();const hw=document.getElementById("endClassHomework").value;
document.querySelector('#endClassPrompt .ecq-dot[data-step="note"]').click();${W}200${E}document.getElementById("ecNote").value="合奏速度還不穩";
document.querySelector('#endClassPrompt .ecq-dot[data-step="good"]').click();${W}200${E}const keptNote=document.getElementById("ecNote").value;const keptHw=document.getElementById("endClassHomework").value;
document.querySelector("#endClassPrompt .ec-go").click();${W}1000${E}
const rec=lessonRecord();return JSON.stringify({chip,hw,keptNote,keptHw,savedHw:rec.todayFlow?.homework,savedNote:rec.todayFlow?.note,closed:!document.getElementById("endClassPrompt")})`));
ok("回家功課「同上次：長音 4 拍每天 3 次」一鍵帶入",/同上次：長音 4 拍每天 3 次/.test(r6.chip)&&r6.hw==="長音 4 拍每天 3 次",r6);
ok("換題目打的字不會不見；完成後功課、課堂備註都存進這堂課",r6.keptNote==="合奏速度還不穩"&&r6.keptHw==="長音 4 拍每天 3 次"&&r6.savedHw==="長音 4 拍每天 3 次"&&r6.savedNote==="合奏速度還不穩"&&r6.closed,r6);
await d.ev(`document.querySelectorAll(".bt-modal-wrap,#st1063Overlay,#uploadReminderBox").forEach(x=>x.remove());try{exitStartClassMode()}catch(e){};${W}500${E}`);

// 7. 需要關心（統計排行）
const r7=JSON.parse(await d.ev(`${go("stats")}statsTab="care";render();${W}400${E}const row=[...document.querySelectorAll(".care-row")].find(x=>x.dataset.sid===__s[2]);
return JSON.stringify({row:row?.innerText.replace(/\\s+/g," ")||"",note:${T(".care-card .note")}})`));
ok("統計排行「需要關心」列出「💬 老師記 M/D：不專心，一直講話」",/💬 老師記 \d+\/\d+：不專心，一直講話/.test(r7.row)&&/下課問卷裡老師記下的/.test(r7.note),r7);

// 8. 課程紀錄分頁
const r8=JSON.parse(await d.ev(`localStorage.removeItem("bt_lc_folds");${go("classroom")}classroomTab="notes";render();${W}600${E}
const order=()=>[...document.querySelectorAll(".lc-fold")].map(c=>c.id);const folded=()=>[...document.querySelectorAll(".lc-fold.is-folded")].map(c=>c.id);
const o=order(),f0=folded();const note=document.getElementById("lessonTodayNote");const label=note?.closest("div")?.querySelector("label")?.innerText;const val=note?.value;
const mode=!!document.querySelector("details.lc-mode #lessonWeeklyModeTemplate");const modeOpen=document.querySelector("details.lc-mode")?.open;
document.querySelector("#lessonFixedCurriculumCard > h3").click();${W}100${E}const curHidden=getComputedStyle(document.getElementById("lessonFixedCurriculumCore")).display;
render();${W}600${E}const f1=folded();document.querySelector("#lessonFixedCurriculumCard > h3").click();${W}100${E}const f2=folded();
return JSON.stringify({o,f0,label,val,mode,modeOpen,curHidden,f1,f2})`));
ok("課程紀錄分頁順序：今天課堂流程 → 本週主線 → 固定課綱 → 成長亮點；成長亮點預設收起來",r8.o.join()==="lessonTodayFlowCard,lessonWeeklyPlanCard,lessonFixedCurriculumCard,lessonGrowthHighlightsCard"&&r8.f0.join()==="lessonGrowthHighlightsCard",r8);
ok("點標題收合（重畫後記得），再點打開；模式模板收進「🎛️」",r8.curHidden==="none"&&r8.f1.includes("lessonFixedCurriculumCard")&&!r8.f2.includes("lessonFixedCurriculumCard")&&r8.mode&&!r8.modeOpen,r8);
ok("課程紀錄的「今日課堂補充」改叫「課堂備註」，內容就是下課問卷寫的",r8.label==="課堂備註"&&r8.val==="合奏速度還不穩",r8);
await d.ev(`window.scrollTo(0,0)`);await d.shot("cq-notes");

// 9. iPad 直立、深色
const p=await device("new.html",{w:820,h:1180});
const r9=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}300${E}${go("classroom")}enterStartClassMode();${W}1500${E}hideDeviceLockWarning?.();toggleThemeMode();${W}200${E}
[...document.querySelectorAll("#app button")].find(b=>/儲存並結束課堂/.test(b.innerText)).click();${W}300${E}document.querySelector('#endClassPrompt .ecq-dot[data-step="good"]').click();${W}200${E}
document.querySelector("#endClassPrompt .ecq-stu").click();${W}150${E}
const m=document.querySelector("#endClassPrompt .bt-modal").getBoundingClientRect();
const bright=el=>{if(!el)return "missing";const x=(getComputedStyle(el).backgroundColor.match(/\\d+(\\.\\d+)?/g)||[]).map(Number);return (x[3]===undefined||x[3]>0.5)&&(x[0]+x[1]+x[2])/3>200};
const res={fit:m.left>=-1&&m.right<=innerWidth+1&&m.bottom<=innerHeight+1,w:document.documentElement.scrollWidth>innerWidth+1};
[["#endClassPrompt .bt-modal","modal"],["#endClassPrompt .ecq-stu:not(.on)","stu"],["#endClassPrompt .ecq-dot:not(.on)","dot"],[".sc-more","more"]].forEach(([s,k])=>{res[k]=bright(document.querySelector(s));});
return JSON.stringify(res)`));
await p.shot("cq-ipad-dark");
ok("iPad 直立、深色：下課問卷在畫面內、沒有亮底",r9.fit&&!r9.w&&r9.modal===false&&r9.stu===false&&r9.dot===false&&r9.more===false,r9);
await p.ev(`toggleThemeMode();document.querySelector('#endClassPrompt .ecq-dot[data-step="flow"]').click();`);await p.ev(`${W}200${E}`);await p.shot("cq-ipad");

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
