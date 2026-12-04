import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},200000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 升級考試、考試成績、獎品兌換的畫面整理：
   - 升級考試：全班名單＋進度、點名字切換、下一位；「名稱」不用勾；降級收在「⋯ 其他」
   - 考試成績：考試設定收合、分項名次預設隱藏可切換、缺考／補考用小「⋯」
   - 獎品兌換：沒有工程用語；學生小卡選人；點數不夠顯示「還差 N 點」；管理改成精簡清單；紀錄可篩選 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));
const cid=classContext.classId;const base=studentsByClass(cid)[0];
["王小明","李小華","陳怡君"].forEach((n,i)=>{const id="ux"+i;state.students.push({...base,id,name:n,seat:String(10+i)});state.enrollments.push({id:makeId(),studentId:id,classId:cid});});
studentsByClass(cid).forEach(s=>{const nx=nextLevel(s);if(nx)state.levelContents[levelKey(nx.stageId,nx.level)]={name:"小星星",ability:"五個音",technique:"換音不斷",rhythm:"四分八分",teacherNote:"注意姿勢"};});
saveState();`);

// ---------- 升級考試 ----------
const e1=JSON.parse(await d.ev(`${go("exam")}setExamView("single");await new Promise(r=>setTimeout(r,300));
const items=[...document.querySelectorAll(".exam-roster-item")];const st=studentsByClass(examContext.classId);
const checks=[...document.querySelectorAll(".exam-main .exam-check-card")].map(c=>c.innerText.replace(/\\s+/g," "));
const more=document.querySelector(".exam-more");const down=[...document.querySelectorAll(".exam-main button")].find(b=>/降級/.test(b.textContent));
return JSON.stringify({items:items.length,n:st.length,badge:items[0].querySelector(".exam-roster-badge").innerText,active:items[0].classList.contains("active"),
checks,head:document.querySelector(".exam-level-line").innerText,note:document.querySelector(".exam-teacher-note")?.innerText||"",
downHidden:!!more&&!more.open&&down&&!down.checkVisibility(),pass:document.querySelector(".exam-actions .btn.primary").disabled})`));
console.log(e1);
ok("名單列出全班，每人顯示進度",e1.items===e1.n&&e1.badge==="0/3"&&e1.active,e1);
ok("「名稱」「老師備註」不用勾：只勾 3 項；名稱放在目標等級旁，備註另外顯示",e1.checks.length===3&&!e1.checks.some(t=>/小星星|注意姿勢/.test(t))&&/「小星星」/.test(e1.head)&&/注意姿勢/.test(e1.note),e1);
ok("降級收在「⋯ 其他」裡，平常看不到；沒勾完不能通過",e1.downHidden&&e1.pass,e1);
const e2=JSON.parse(await d.ev(`const items=[...document.querySelectorAll(".exam-roster-item")];items[1].click();${W}300${E}
const sel1=examContext.studentId,name1=document.querySelector(".exam-student-name").innerText;
document.querySelector(".exam-next").click();${W}300${E}const sel2=examContext.studentId;
const st=studentsByClass(examContext.classId);
[...document.querySelectorAll(".exam-roster-item")].at(-1).click();${W}300${E}const lastDisabled=document.querySelector(".exam-next").disabled;
return JSON.stringify({ok1:sel1===st[1].id&&name1.includes(st[1].name),ok2:sel2===st[2].id,lastDisabled})`));
ok("點名字切換學生；「下一位」換到下一位；最後一位時不能再按",e2.ok1&&e2.ok2&&e2.lastDisabled,e2);
const e3=JSON.parse(await d.ev(`const first=document.querySelector(".exam-roster-item");first.click();${W}300${E}
for(let i=0;i<3;i++){const cb=[...document.querySelectorAll(".exam-main .exam-check-card input")].find(x=>!x.checked);cb.click();${W}250${E}}
const badge=document.querySelector(".exam-roster-item.active .exam-roster-badge").innerText;const btn=document.querySelector(".exam-actions .btn.primary");const enabled=!btn.disabled;
document.getElementById("examComment").value="很穩";btn.click();${W}500${E}
const sid=examContext.studentId;return JSON.stringify({badge,enabled,after:document.querySelector(\`.exam-roster-item[data-sid="\${sid}"] .exam-roster-badge\`).innerText,log:state.examLogs.filter(l=>l.studentId===sid&&l.type==="pass").length})`));
ok("勾完 3 項：名單顯示 3/3、可以按通過升級",e3.badge==="3/3"&&e3.enabled,e3);
ok("升級後名單顯示「✅ 今天升級」",e3.after==="✅ 今天升級"&&e3.log===1,e3);
// 只填名稱的等級：名稱照樣可勾，不會卡住
const e4=JSON.parse(await d.ev(`const s=findById(state.students,"ux0");const nx=nextLevel(s);state.levelContents[levelKey(nx.stageId,nx.level)]={name:"只有名稱"};
examPickStudent("ux0");${W}300${E}return JSON.stringify({checks:document.querySelectorAll(".exam-main .exam-check-card").length,badge:document.querySelector('.exam-roster-item[data-sid="ux0"] .exam-roster-badge').innerText})`));
ok("只填名稱的等級：名稱仍可勾，不會卡住",e4.checks===1&&e4.badge==="0/1",e4);
await d.shot("ux-exam");

// ---------- 考試成績 ----------
const s1=JSON.parse(await d.ev(`${go("scores")}scoreAddExam("期中考");${W}400${E}
const openNew=document.querySelector(".score-settings").open;
scoreSettingsOpen=false;render();${W}300${E}
const det=document.querySelector(".score-settings");const del=[...det.querySelectorAll("button")].some(b=>/刪除這次考試/.test(b.textContent));
const heads=[...document.querySelectorAll(".score-table thead th")].map(t=>t.innerText.trim());
return JSON.stringify({openNew,closed:!det.open,del,heads,delVisible:[...document.querySelectorAll("button")].some(b=>/刪除這次考試/.test(b.textContent)&&b.checkVisibility())})`));
ok("新增考試時設定自動打開（方便改名）；平常收合，刪除在設定裡面",s1.openNew&&s1.closed&&s1.del&&!s1.delVisible,s1);
ok("預設隱藏紙筆／術科名次：只剩 7 欄",s1.heads.length===7&&!s1.heads.includes("紙筆名次")&&s1.heads.includes("總名次"),s1.heads);
const s2=JSON.parse(await d.ev(`const st=studentsByClass(scoreContext.classId);
const inp=document.querySelector(\`.score-input[data-student="\${st[0].id}"][data-field="written"]\`);inp.focus();inp.value="80";inp.dispatchEvent(new Event("input",{bubbles:true}));inp.blur();${W}300${E}
const inp2=document.querySelector(\`.score-input[data-student="\${st[0].id}"][data-field="practical"]\`);inp2.focus();inp2.value="90";inp2.dispatchEvent(new Event("input",{bubbles:true}));inp2.blur();${W}300${E}
const sum=document.getElementById("score_sum_"+st[0].id).innerText;
scoreSetMark(scoreContext.examId,st[1].id,"absent");${W}300${E}
const mk=document.querySelector(\`.score-table tbody tr:nth-child(2) select.score-mark\`);
document.querySelector(".score-sub-toggle input").click();${W}300${E}const heads=document.querySelectorAll(".score-table thead th").length;
return JSON.stringify({sum,mark:mk?.selectedOptions[0]?.text,cls:mk?.className,heads,saved:localStorage.getItem("bt_score_sub_ranks")})`));
ok("輸入分數：總分即時更新（隱藏欄位不出錯）",s2.sum==="85",s2);
ok("缺考只在被標示時顯示「缺考」",s2.mark==="缺考"&&/score-mark-absent/.test(s2.cls),s2);
ok("打開「顯示分項名次」：變 9 欄，記在這台裝置",s2.heads===9&&s2.saved==="1",s2);
await d.go();
const s3=JSON.parse(await d.ev(`hideDeviceLockWarning?.();${go("scores")}const first=document.querySelector(".score-table tbody tr select.score-mark");
return JSON.stringify({heads:document.querySelectorAll(".score-table thead th").length,blank:first?.selectedOptions[0]?.text})`));
ok("重新整理後仍顯示分項名次；沒標示的是「⋯」",s3.heads===9&&s3.blank==="⋯",s3);
await d.ev(`scoreToggleSubRanks(false);`);
await d.shot("ux-scores");

// ---------- 獎品兌換 ----------
const r1=JSON.parse(await d.ev(`${go("rewards")}rewardTabMode="shop";renderRewards();${W}300${E}
const cid=RewardCore.selectedClassId();const st=studentsByClass(cid);
state.points[st[1].id]=100;state.points[st[0].id]=0;const rw=state.rewards[0];rw.stock=5;const rw2=state.rewards[1];rw2.stock=0;saveState();
document.querySelector(\`.reward-student-chip[data-sid="\${st[0].id}"]\`).click();${W}300${E}
const card=n=>[...document.querySelectorAll(".reward-shop-card")].find(c=>c.innerText.includes(n));
const poor={btn:card(rw.name).querySelector("button").innerText.trim(),dis:card(rw.name).querySelector("button").disabled};
document.querySelector(\`.reward-student-chip[data-sid="\${st[1].id}"]\`).click();${W}300${E}
const rich={btn:card(rw.name).querySelector("button").innerText.trim(),can:card(rw.name).querySelector("button").classList.contains("can"),out:card(rw2.name).querySelector("button").innerText.trim(),
pts:document.querySelector(".reward-student-points").innerText,active:document.querySelector(".reward-student-chip.active")?.dataset.sid===st[1].id};
return JSON.stringify({chips:document.querySelectorAll(".reward-student-chip").length,n:st.length,jargon:/RewardCore|v7\\.5/.test(document.getElementById("app").innerText),price:RewardCore.discountInfo(rw).price,poor,rich})`));
console.log(r1);
ok("沒有工程用語；學生用小卡列出",!r1.jargon&&r1.chips===r1.n,r1);
ok("點數不夠：按鈕灰色寫「還差 N 點」，不能按",r1.poor.dis&&r1.poor.btn===`還差 ${r1.price} 點`,r1);
ok("點學生小卡就選好；點數夠顯示「兌換」；換完的寫「已經換完了」",r1.rich.active&&r1.rich.can&&r1.rich.btn==="兌換"&&r1.rich.out==="已經換完了"&&/100/.test(r1.rich.pts),r1);
const r2=JSON.parse(await d.ev(`__confirms.length=0;const rw=state.rewards[0];const sid=RewardCore.selectedStudentId();
[...document.querySelectorAll(".reward-redeem-button.can")].find(b=>b.getAttribute("onclick").includes(rw.id)).click();${W}400${E}
return JSON.stringify({pts:state.points[sid],chip:document.querySelector(\`.reward-student-chip[data-sid="\${sid}"] span\`).innerText,price:RewardCore.discountInfo(rw).price,confirm:__confirms.length})`));
ok("兌換照常扣點，小卡上的點數跟著更新",r2.pts===100-r2.price&&r2.chip===`${100-r2.price} 點`&&r2.confirm===1,r2);
const r3=JSON.parse(await d.ev(`rewardTabMode="admin";renderRewards();${W}300${E}
const rows=document.querySelectorAll(".reward-admin-item").length;const detail0=document.querySelectorAll(".reward-admin-detail").length;
const rw=state.rewards[0];const row=document.querySelector(\`.reward-admin-row[data-rid="\${rw.id}"]\`);
const cost=row.querySelector('input[aria-label="點數"]');cost.value="7";cost.dispatchEvent(new Event("input",{bubbles:true}));
row.querySelector(".reward-more-btn").click();${W}300${E}const det=document.querySelector(".reward-admin-detail")?.innerText.replace(/\\s+/g," ")||"";
const n0=state.rewards.length;document.querySelector(".reward-admin-head .btn").click();${W}300${E}
const added=state.rewards.find(r=>r.name==="新獎品");const focus=document.activeElement?.closest(".reward-admin-row")?.dataset.rid;
return JSON.stringify({rows,n:state.rewards.length-1,detail0,cost:state.rewards.find(r=>r.id===rw.id).cost,det,addedOpen:document.querySelector(\`.reward-admin-row[data-rid="\${added?.id}"]\`)?.closest(".reward-admin-item").classList.contains("open"),focus:focus===added?.id,grew:state.rewards.length===n0+1})`));
ok("管理：一列一個獎品，期限和圖片平常收起",r3.rows===r3.n&&r3.detail0===0,r3);
ok("直接改點數會存；「更多」裡有期限、圖片、刪除",r3.cost===7&&/期限/.test(r3.det)&&/拍照/.test(r3.det)&&/刪除這個獎品/.test(r3.det),r3);
ok("新增獎品：直接打開並把游標放在名稱",r3.grew&&r3.addedOpen&&r3.focus,r3);
const r4=JSON.parse(await d.ev(`const sid=studentsByClass(RewardCore.selectedClassId())[2].id;const nm=findById(state.students,sid).name;
state.redeemLogs.push({id:"uxr1",studentId:sid,rewardId:"x",rewardName:"彩色筆",cost:2,date:new Date().toISOString(),deducted:true});saveState();
rewardTabMode="logs";renderRewards();${W}300${E}const all=document.querySelectorAll(".reward-log-item").length;
const q=document.getElementById("rewardLogSearch");q.value="彩色";q.dispatchEvent(new Event("input",{bubbles:true}));${W}300${E}
const items=[...document.querySelectorAll(".reward-log-item")].map(i=>i.innerText.replace(/\\s+/g," "));const focused=document.activeElement?.id==="rewardLogSearch";
rewardLogFilterSet("q","");const other=activeClasses().find(c=>!studentsByClass(c.id).some(s=>s.id===sid));if(other)rewardLogFilterSet("classId",other.id);${W}200${E}
const otherCount=document.querySelectorAll(".reward-log-item").length;rewardLogFilterSet("classId","");
return JSON.stringify({all,items,focused,otherCount,hasOther:!!other,nm,cancel:document.querySelector(".reward-log-item .reward-cancel-btn")?.innerText,red:!!document.querySelector(".reward-log-item .btn.red")})`));
ok("兌換紀錄：搜尋學生或獎品，打字時游標不跳走",r4.all>=2&&r4.items.length===1&&r4.items[0].includes("彩色筆")&&r4.focused,r4);
ok("依班級篩選",!r4.hasOther||r4.otherCount<r4.all,r4);
ok("取消按鈕改成灰色小按鈕",r4.cancel==="取消"&&!r4.red,r4);
await d.ev(`rewardTabMode="shop";renderRewards();`);await d.shot("ux-rewards");

// ---------- iPad 直立：三頁都不會被撐寬 ----------
const p=await device("new.html",{w:820,h:1180});
const pw={};
for(const pg of ["exam","scores","rewards"]){
  pw[pg]=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${go(pg)}if("${pg}"==="scores"&&!scoreExamList().length){scoreAddExam("期中考");${W}300${E}}return JSON.stringify(document.documentElement.scrollWidth<=innerWidth+1)`));
}
for(const t of ["admin","logs"]) pw[t]=JSON.parse(await p.ev(`rewardTabMode="${t}";renderRewards();${W}300${E}return JSON.stringify(document.documentElement.scrollWidth<=innerWidth+1)`));
ok("iPad 直立：三頁都不會左右超出",Object.values(pw).every(Boolean),pw);

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
