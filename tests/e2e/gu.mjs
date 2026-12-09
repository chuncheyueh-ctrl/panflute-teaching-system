import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},170000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-04 成績解鎖兌換
   - 作業評分：習作「📝 評分」、手動新增、回家功課「📝 評分」；等第／分數並存、免交、沒交 0、補交最高 85、全部設成
   - 學期成績 =（紙筆×30＋術科×40＋作業×30）÷ 有分數項目的比例；紙筆、術科取每次考試平均
   - 兌換：四捨五入查門檻（59↓ 不能、60–70 → 10、71–80 → 30、81–90 → 40、91–94 → 50、95↑ 不限）；
     沒成績看上學期，都沒有 → 10 點以下；鎖住的可以「特別開放」
   - 設定中心「成績與兌換」：全部 → 學校 → 班級，跟著上一層／自訂；套用到同校其他班；第二項是平時的班自動用平時 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const T=sel=>`(document.querySelector(${JSON.stringify(sel)})?.innerText||"").replace(/\\s+/g," ")`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
window.__confirmAnswer=true;state.assignments=[];state.gradeSettings={};state.scoreExams=[];state.scoreRecords=[];state.classMaterials=[];state.lessonReminderDone=[];
window.__cid=classContext.classId;const cls=findById(state.classes,__cid);delete cls.scoreSecondKind;
const base=studentsByClass(__cid)[0];while(studentsByClass(__cid).length<4){const id="gu"+studentsByClass(__cid).length;state.students.push({...base,id,name:"成績"+id,seat:String(40+studentsByClass(__cid).length)});state.enrollments.push({id:makeId(),studentId:id,classId:__cid});}
window.__s=studentsByClass(__cid).slice(0,4).map(s=>s.id);saveState();${go("classroom")}`);

// 1. 設定中心：預設比例與門檻
const r1=JSON.parse(await d.ev(`settingsTab="grading";${go("settings")}
const w=[...document.querySelectorAll('.gs-weights input')].map(i=>i.dataset.item+":"+i.value).join(",");
const pct=[...document.querySelectorAll('.gs-weights small')].map(x=>x.innerText).join(",");
const tiers=[...document.querySelectorAll('.gs-tiers tbody tr')].map(r=>r.innerText.replace(/\\s+/g," ").trim()+"["+[...r.querySelectorAll("input")].map(i=>i.value).join("/")+"]");
return JSON.stringify({tab:[...document.querySelectorAll(".settings-tabs button")].some(b=>b.innerText==="成績與兌換"&&b.classList.contains("active")),w,pct,tiers,map:[...document.querySelectorAll('.gs-map input')].map(i=>i.value).join(","),late:document.querySelector('[data-key="lateMax"]').value,none:document.querySelector('[data-key="noScoreMax"]').value})`));
ok("設定中心有「成績與兌換」：預設紙筆 30、術科 40、平時 0、作業 30",r1.tab&&r1.w==="written:30,practical:40,regular:0,homework:30"&&r1.pct==="30%,40%,0%,30%",r1);
ok("門檻：59 分以下不能兌換、60/10、71/30、81/40、91/50、95/不限；等第 100/85/70/55/0；補交 85；沒成績 10 點",/^59 分以下 不能兌換/.test(r1.tiers[0])&&r1.tiers.slice(1).map(t=>t.match(/\[(.*)\]$/)[1]).join(" ")==="60/10 71/30 81/40 91/50 95/"&&/不限/.test(r1.tiers[5])&&r1.map==="100,85,70,55,0"&&r1.late==="85"&&r1.none==="10",r1);

// 2. 習作「📝 評分」：等第、全部設成、免交、沒交、自訂分數、補交
const r2=JSON.parse(await d.ev(`${go("classroom")}classroomTab="progress";render();${W}300${E}
document.querySelector('.mat-card-sheet .mat-type[data-type="workbook"]').click();${W}200${E}document.getElementById("materialTitle_sheet").value="習作第 2 課";document.querySelector(".mat-card-sheet .mat-add").click();${W}300${E}
document.querySelector(".mat-cards .mat-grade").click();${W}300${E}
const m=document.getElementById("gradeAssign");const head=(m?.innerText||"").replace(/\\s+/g," ");const a0=state.assignments[0];
const row=i=>document.querySelector('#gradeAssign .ga-row[data-sid="'+__s[i]+'"]');const g=(i,x)=>row(i).querySelector('.ga-g[data-g="'+x+'"]').click();
document.querySelector('#gradeAssign .ga-fill-btn[data-g="good"]').click();${W}200${E}const filled=Object.values(state.assignments[0].scores).every(e=>e.g==="good");
g(0,"excellent");${W}100${E}g(1,"missing");${W}100${E}g(2,"exempt");${W}100${E}
const inp=row(3).querySelector(".ga-score");inp.value="92";inp.dispatchEvent(new Event("change",{bubbles:true}));${W}150${E}
const v3=row(3).querySelector(".ga-val").innerText;
row(3).querySelector(".ga-late input").click();${W}150${E}const v3late=row(3).querySelector(".ga-val").innerText;row(3).querySelector(".ga-late input").click();${W}150${E}
const missTxt=${T("#gradeAssign .ga-sum")};
g(1,"good");${W}150${E}const v1=row(1).querySelector(".ga-val").innerText;const late1=row(1).querySelector(".ga-late input")?.checked;
g(0,"excellent");${W}100${E}const cleared=!state.assignments[0].scores[__s[0]];g(0,"excellent");${W}100${E}
const sum=${T("#gradeAssign .ga-sum")};const vals=__s.map(id=>assignmentEntryValue(state.assignments[0],id,gradeConfig(__cid)));
document.querySelector("#gradeAssign .ga-close").click();${W}300${E}
const closedNow=!document.getElementById("gradeAssign");const btn=document.querySelector(".mat-cards .mat-grade")?.innerText;classroomTab="grades";render();${W}300${E}const sec=${T(".prog-assign")};classroomTab="progress";render();${W}200${E}
return JSON.stringify({head,src:a0.source.kind,title:a0.title,mode:a0.mode,filled,v3,v3late,missTxt,v1,late1,cleared,sum,vals,closed:closedNow,
sec,btn,dirty:syncStatus.dirty})`));
ok("習作旁邊按「📝 評分」：開作業評分視窗，名稱是習作名稱，預設等第",/作業評分/.test(r2.head)&&r2.src==="material"&&r2.title==="習作第 2 課"&&r2.mode==="grade",r2);
ok("「還沒評的全部設成：好」每位都變好",r2.filled,r2);
ok("自訂分數 92 以分數為準（標自訂）；勾補交變 85、取消回 92",/^92（自訂）$/.test(r2.v3)&&/^85（自訂）（補交）$/.test(r2.v3late),r2);
ok("沒交算 0，摘要寫「1 位沒交」；沒交改成好 → 自動勾補交，最高 85",/1 位沒交/.test(r2.missTxt)&&r2.v1==="85（補交）"&&r2.late1===true,r2);
ok("再按一次同一個等第可以取消；免交不列入平均",r2.cleared&&JSON.stringify(r2.vals)==="[100,85,null,92]"&&/平均 92\.3 分/.test(r2.sum),r2);
ok("關掉後：「📝 作業成績」分頁列出這份（已評 4/4、平均 92.3），習作按鈕顯示（4/4）；標成要上傳",r2.closed&&/作業成績/.test(r2.sec)&&/習作第 2 課/.test(r2.sec)&&/已評 4\/4/.test(r2.sec)&&/平均 92\.3/.test(r2.sec)&&/（4\/4）/.test(r2.btn)&&r2.dirty,r2);

// 3. 手動新增（分數打法）；回家功課「📝 評分」
const r3=JSON.parse(await d.ev(`classroomTab="grades";render();${W}300${E}window.prompt=()=>"學習單：認識排笛";document.querySelector(".ga-new").click();${W}300${E}
document.querySelector('#gradeAssign .ga-mode [data-mode="score"]').click();${W}150${E}const scoreFirst=document.querySelector("#gradeAssign .ga-row").children[1].classList.contains("ga-score");
[60,70,80,90].forEach((v,i)=>{const el=document.querySelector('#gradeAssign .ga-row[data-sid="'+__s[i]+'"] .ga-score');el.value=String(v);el.dispatchEvent(new Event("change",{bubbles:true}));});${W}200${E}
const bad=document.querySelector('#gradeAssign .ga-row .ga-score');__alerts.length=0;bad.value="120";bad.dispatchEvent(new Event("change",{bubbles:true}));${W}150${E}
const badAlert=__alerts.join("|");const a1=state.assignments[1];closeAssignment();${W}300${E}
const prev=(()=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()-7);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")})();
const keep=classContext.date;classContext.date=prev;const rec=lessonRecord();rec.todayFlow=rec.todayFlow||{};rec.todayFlow.homework="長音 4 拍每天 3 次";saveState();
const sid=__s[0];state.attendance.push({id:"gu_att",studentId:sid,classId:__cid,date:prev,status:"present"});classContext.date=keep;classroomTab="rollcall";render();${W}300${E}
document.querySelector("#lastLessonReminder .llr-hw-grade").click();${W}300${E}const t=${T("#gradeAssign .ga-top")};
document.querySelector('#gradeAssign .ga-fill-btn[data-g="ok"]').click();${W}150${E}closeAssignment();${W}300${E}
document.querySelector("#lastLessonReminder .llr-hw-grade").click();${W}300${E}const n=state.assignments.length;closeAssignment();${W}200${E}
return JSON.stringify({title:a1.title,mode:a1.mode,scoreFirst,s:__s.map(id=>a1.scores[id]?.s),badAlert,t,n,hw:state.assignments[2]?.source,hwTitle:state.assignments[2]?.title,date:state.assignments[2]?.date,prev})`));
ok("手動新增作業；改成分數打法：分數格在前面，打 60/70/80/90",r3.title==="學習單：認識排笛"&&r3.mode==="score"&&r3.scoreFirst&&JSON.stringify(r3.s)==="[60,70,80,90]",r3);
ok("打 120 會提醒不是 0～100、不存",/不是 0～100/.test(r3.badAlert)&&r3.s[0]===60,r3);
ok("上次上課提醒的回家功課按「📝 評分」：作業名稱「回家功課：…」、日期是出功課那天；再按一次開同一份",r3.hwTitle==="回家功課：長音 4 拍每天 3 次"&&/11\/26|\d+\/\d+/.test(r3.t)&&r3.hw?.kind==="homework"&&r3.date===r3.prev&&r3.n===3,r3);

// 4. 考試＋作業 → 學期成績（考試成績頁學期總表）
await d.ev(`const cls=findById(state.classes,__cid);const term=currentAcademicTermId();window.__term=term;
state.scoreExams=[{id:"guA",termId:term,schoolId:cls.schoolId,name:"期中考",order:1,writtenWeight:50},{id:"guB",termId:term,schoolId:cls.schoolId,name:"期末考",order:2,writtenWeight:50},{id:"guP",termId:previousTermId(term),schoolId:cls.schoolId,name:"上學期期末",order:1,writtenWeight:50}];
const rec=(e,i,w,p,mark)=>state.scoreRecords.push(Object.assign({examId:e,classId:__cid,studentId:__s[i],written:w,practical:p},mark?{mark}:{}));
rec("guA",0,80,90);rec("guB",0,90,70);rec("guA",1,40,50);rec("guB",1,40,50);rec("guB",3,100,100,"absent");
/* 後來加入的兩位：一位只有上學期成績、一位完全沒有 */
const base=state.students.find(s=>s.id===__s[0]);["guPrev","guNone"].forEach((id,k)=>{state.students.push({...base,id,name:k?"沒成績":"上學期",seat:String(60+k)});state.enrollments.push({id:makeId(),studentId:id,classId:__cid});});
state.scoreRecords.push({examId:"guP",classId:__cid,studentId:"guPrev",written:96,practical:96});saveState();`);
const r4=JSON.parse(await d.ev(`${go("scores")}scoreContext.classId=__cid;scoreContext.termId=__term;scoreContext.examId="summary";render();${W}400${E}
const c=document.querySelector(".semester-grade-card");const head=[...c.querySelectorAll("thead th")].map(t=>t.innerText.replace(/\\s+/g," ")).join("|");
const row=id=>[...c.querySelector('tr[data-sid="'+id+'"]').children].slice(2).map(td=>td.innerText.replace(/\\s+/g," ")).join("|");
const g=__s.map(id=>semesterGrade(__cid,id,__term));
return JSON.stringify({head,note:c.querySelector(".small-muted").innerText,r0:row(__s[0]),r1:row(__s[1]),r2:row(__s[2]),r3:row(__s[3]),none:row("guNone"),g:g.map(x=>[x.items,x.total,x.rounded])})`));
ok("學期總表下面有「🎯 學期成績（兌換用）」：欄位紙筆 30%、術科 40%、作業 30%、學期成績、可以換",r4.head==="座號|姓名|紙筆 30%|術科 40%|作業 30%|學期成績|可以換"&&/紙筆 30%＋術科 40%＋作業 30%/.test(r4.note),r4);
ok("取平均：紙筆 (80+90)/2=85、術科 (90+70)/2=80、作業 (100+60+70)/3=76.7 → 80.5，四捨五入 81 → 40 點以下",r4.r0==="85|80|76.7|80.5|40 點以下",r4);
ok("54.5 → 55 分：不能兌換",r4.r1==="40|50|75|54.5|不能兌換",r4);
ok("還沒考試的只看作業（標「目前」）；缺考不算",r4.r2==="—|—|75|75（目前）|30 點以下"&&r4.r3==="—|—|84|84（目前）|40 點以下",r4);
ok("完全沒有分數：學期成績空白",r4.none==="—|—|—|—|—",r4);
await d.ev(`document.querySelector(".semester-grade-card").scrollIntoView({block:"start"})`);await d.shot("gu-semester");

// 5. 兌換：上限、鎖頭、特別開放、上學期、沒成績、不及格
const r5=JSON.parse(await d.ev(`state.rewards=[5,10,30,40,50,80].map(c=>({id:"rw"+c,name:"獎品"+c,cost:c,stock:9,active:true}));state.rewardCategories=[];
[...__s,"guPrev","guNone"].forEach(id=>state.points[id]=300);saveState();${go("rewards")}rewardTabMode="shop";currentRewardCategoryId="all";
RewardCore.setRedeemContext("classId",__cid);RewardCore.setRedeemContext("studentId",__s[0]);${W}300${E}
const card=c=>document.querySelector('.reward-shop-card[data-rid="rw'+c+'"]');const state0={cur:${T(".reward-current")},locked:[5,10,30,40,50,80].filter(c=>card(c).classList.contains("is-locked")),b50:card(50).querySelector(".reward-lock")?.innerText,sp:!!card(50).querySelector(".reward-special")};
const p0=state.points[__s[0]];card(40).querySelector(".reward-redeem-button.can").click();${W}300${E}const paid40=p0-state.points[__s[0]];
__confirms.length=0;card(80).querySelector(".reward-special").click();${W}300${E}const log=state.redeemLogs[state.redeemLogs.length-1];const spConfirm=__confirms[0]||"";
__alerts.length=0;gradeRedeem("rw50");${W}200${E}const blockAlert=__alerts.join("|");const nLogs=state.redeemLogs.length;
const look=sid=>{RewardCore.setRedeemContext("studentId",sid);return {cur:${T(".reward-current")},locked:[5,10,30,40,50,80].filter(c=>card(c).classList.contains("is-locked"))};};
await new Promise(r=>setTimeout(r,50));const s1=look(__s[1]);${W}200${E}const prev=look("guPrev");${W}200${E}const none=look("guNone");
return JSON.stringify({state0,paid40,log:{name:log.rewardName,sp:log.specialUnlock},spConfirm,blockAlert,nLogs,s1,prev,none})`));
ok("選學生後顯示「🎯 學期成績 81 分｜可換 40 點以下」；50、80 點鎖住，寫「🔒 成績 91 分可換」，有「特別開放」",/學期成績 81 分｜可換 40 點以下/.test(r5.state0.cur)&&r5.state0.locked.join()==="50,80"&&/成績 91 分可換/.test(r5.state0.b50)&&r5.state0.sp,r5);
ok("40 點以下照常兌換；鎖住的直接兌換會擋下並說要幾分",r5.paid40===40&&/成績到 91 分就能換/.test(r5.blockAlert),r5);
ok("按「特別開放」先確認，兌換紀錄標 specialUnlock",/特別開放/.test(r5.spConfirm)&&r5.log.name==="獎品80"&&r5.log.sp===true,r5);
ok("55 分：寫「還不能兌換」，全部鎖住",/55 分｜還不能兌換/.test(r5.s1.cur)&&r5.s1.locked.length===6,r5);
ok("這學期沒成績：用上學期成績（96 分，不限）",/上學期成績 96 分｜獎品不限/.test(r5.prev.cur)&&r5.prev.locked.length===0,r5);
ok("完全沒有成績：先開放 10 點以下",/還沒有成績｜先開放 10 點以下/.test(r5.none.cur)&&r5.none.locked.join()==="30,40,50,80",r5);
const r5b=JSON.parse(await d.ev(`const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+3);const exp=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
state.rewards.push({id:"rwD",name:"快到期",cost:50,stock:9,active:true,expiryDate:exp},{id:"rwD2",name:"快到期大獎",cost:100,stock:9,active:true,expiryDate:exp});saveState();
RewardCore.setRedeemContext("studentId",__s[0]);${W}300${E}const c=id=>document.querySelector('.reward-shop-card[data-rid="'+id+'"]');
return JSON.stringify({price:RewardCore.discountInfo(state.rewards.find(r=>r.id==="rwD")).price,d1:c("rwD").classList.contains("is-locked"),d2:c("rwD2").classList.contains("is-locked"),need:c("rwD2").querySelector(".reward-lock")?.innerText})`));
ok("用折扣後的價格比：原價 50、打 5 折 25 點 → 40 點以下可以換；原價 100 打折 50 點 → 鎖住，要 91 分",r5b.price===25&&!r5b.d1&&r5b.d2&&/成績 91 分可換/.test(r5b.need),r5b);
await d.ev(`RewardCore.setRedeemContext("studentId",__s[0]);${W}200${E}document.querySelector(".reward-current").scrollIntoView({block:"start"})`);await d.shot("gu-shop");

// 6. 三層設定：學校改比例 → 班級跟著；班級自訂平時 → 考試頁多一欄；跟著上一層；套用到同校其他班；關掉門檻
const r6=JSON.parse(await d.ev(`const cls=findById(state.classes,__cid);settingsTab="grading";${go("settings")}
document.querySelector('.gs-target [data-level="school"]').click();${W}200${E}const sch=document.querySelector(".gs-school");sch.value=cls.schoolId;sch.dispatchEvent(new Event("change",{bubbles:true}));${W}200${E}
const fw=document.querySelector('[data-key="weights"] .gs-follow input');fw.click();${W}200${E}
const wi=document.querySelector('.gs-weights input[data-item="written"]');wi.value="50";wi.dispatchEvent(new Event("change",{bubbles:true}));${W}200${E}
const schoolW=JSON.stringify(state.gradeSettings.schools[cls.schoolId]?.weights);const clsCfg=gradeConfig(__cid);
document.querySelector('.gs-target [data-level="class"]').click();${W}200${E}const cs=document.querySelector(".gs-class");cs.value=__cid;cs.dispatchEvent(new Event("change",{bubbles:true}));${W}200${E}
const followTxt=document.querySelector('[data-key="weights"] .gs-follow').innerText;const disabled=document.querySelector('.gs-weights input').disabled;
document.querySelector('[data-key="weights"] .gs-follow input').click();${W}200${E}
const ri=document.querySelector('.gs-weights input[data-item="regular"]');ri.value="20";ri.dispatchEvent(new Event("change",{bubbles:true}));${W}200${E}
const clsW=JSON.stringify(state.gradeSettings.classes[__cid]?.weights);
const other=makeId();state.classes.push({id:other,schoolId:cls.schoolId,name:"同校另一班",order:8,active:true});saveState();render();${W}200${E}
__confirms.length=0;document.querySelector(".gs-copy").click();${W}200${E}const copied=JSON.stringify(state.gradeSettings.classes[other]?.weights);
${go("scores")}scoreContext.classId=__cid;scoreContext.examId="guA";render();${W}400${E}
const th=[...document.querySelectorAll(".score-table thead th")].map(t=>t.innerText.replace(/\\s+/g," "));
const ex=document.querySelector('.score-input[data-field="extra"][data-student="'+__s[0]+'"]');ex.focus();ex.value="88";ex.dispatchEvent(new Event("input",{bubbles:true}));ex.blur();${W}600${E}
const extraVal=state.scoreRecords.find(r=>r.examId==="guA"&&r.studentId===__s[0]).extra;const sg=semesterGrade(__cid,__s[0],__term);
settingsTab="grading";${go("settings")}document.querySelector('[data-key="weights"] .gs-follow input').click();${W}200${E}const back=gradeConfig(__cid).weights;
document.querySelector('.gs-target [data-level="global"]').click();${W}200${E}document.querySelector('[data-key="unlockOn"]').click();${W}200${E}const off=gradeConfig(__cid).unlockOn;
${go("rewards")}RewardCore.setRedeemContext("studentId",__s[1]);${W}200${E}const offLocked=document.querySelectorAll(".reward-shop-card.is-locked").length;const offTxt=!!document.querySelector(".reward-unlock");
state.gradeSettings.global.unlockOn=true;window.__confirmAnswer=true;deleteClassForever(other);${W}200${E}
return JSON.stringify({schoolW,clsW:clsCfg.weights,from:clsCfg.from.weights,followTxt,disabled,clsOwn:clsW,copied,th,extraVal,sg:[sg.items.regular,sg.total],back,off,offLocked,offTxt,cleaned:!state.gradeSettings.classes[other]})`));
ok("學校層：取消「跟著上一層」改紙筆 50 → 存在學校；班級跟著學校",r6.schoolW==='{"written":50,"practical":40,"regular":0,"homework":30}'&&r6.clsW.written===50&&r6.from===2,r6);
ok("班級層：顯示「跟著上一層（目前來自「學校」）」且欄位不能改",/目前來自「學校」/.test(r6.followTxt)&&r6.disabled,r6);
ok("班級自訂平時 20：考試頁多一欄「平時（學期成績用）」，分數存進去並算進學期成績",r6.clsOwn==='{"written":50,"practical":40,"regular":20,"homework":30}'&&r6.th.some(t=>/^平時（學期成績用）/.test(t))&&r6.extraVal===88&&r6.sg[0]===88&&r6.sg[1]===Math.round((85*50+80*40+88*20+76.7*30)/140*10)/10,r6);
ok("「套用到同校其他班」複製設定；重新勾「跟著上一層」回到學校的比例",r6.copied===r6.clsOwn&&r6.back.written===50&&r6.back.regular===0,r6);
ok("全部層關掉「依學期成績限制」：兌換區不再鎖、不顯示成績",r6.off===false&&r6.offLocked===0&&!r6.offTxt,r6);
ok("刪除班級時，那班的成績設定一起刪",r6.cleaned,r6);

// 7. 第二項是平時的班：術科比例自動給平時，設定頁有說明
const r7=JSON.parse(await d.ev(`const cls=findById(state.classes,__cid);delete state.gradeSettings.schools[cls.schoolId];delete state.gradeSettings.classes[__cid];cls.scoreSecondKind="regular";saveState();
const cfg=gradeConfig(__cid);settingsTab="grading";gradeSetLevel="class";gradeSetSchool=cls.schoolId;gradeSetClass=__cid;${go("settings")}
const note=${T(".gs-auto")};const extra=gradeExtraItem(__cid);const reg=gradeExamAvg(__cid,__s[0],__term,"regular");delete cls.scoreSecondKind;saveState();
return JSON.stringify({w:cfg.weights,auto:cfg.autoRegular,note,extra,reg})`));
ok("考試第二項設成平時的班（比例跟著上一層）：術科 40 自動算給平時，考試頁不多欄，平時分數取第二項",r7.w.practical===0&&r7.w.regular===40&&r7.auto&&/「第二項」是平時成績/.test(r7.note)&&r7.extra===null&&r7.reg===80,r7);

// 8. 深色模式、iPad 直立
await d.ev(`toggleThemeMode();${W}200${E}${go("classroom")}classroomTab="grades";render();${W}300${E}openAssignment(state.assignments[0].id);${W}300${E}`);
const r8=JSON.parse(await d.ev(`const bright=el=>{if(!el)return "missing";const m=getComputedStyle(el).backgroundColor.match(/\\d+(\\.\\d+)?/g)||[];const [r,g,b,a]=m.map(Number);return (a===undefined||a>0.5)&&(r+g+b)/3>200};
const res={};[["#gradeAssign .ga-modal","modal"],["#gradeAssign .ga-row","row"],[".prog-assign","sec"]].forEach(([s,k])=>{const v=bright(document.querySelector(s));if(v)res[k]=v;});
closeAssignment();settingsTab="grading";${go("settings")}[[".gs-block","gs"]].forEach(([s,k])=>{const v=bright(document.querySelector(s));if(v)res[k]=v;});return JSON.stringify(res)`));
ok("深色模式：作業評分視窗、作業成績、設定頁沒有亮底",Object.keys(r8).length===0,r8);
await d.ev(`${go("classroom")}classroomTab="grades";render();${W}300${E}openAssignment(state.assignments[0].id);${W}300${E}`);await d.shot("gu-grade-dark");
await d.ev(`closeAssignment();toggleThemeMode();`);
const p=await device("new.html",{w:820,h:1180});
const r9=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}300${E}const cid=classContext.classId;state.assignments=[];saveState();${go("classroom")}classroomTab="grades";render();${W}300${E}
window.prompt=()=>"直立測試作業";document.querySelector(".ga-new").click();${W}300${E}const m=document.querySelector("#gradeAssign .ga-modal").getBoundingClientRect();
const rowsFit=[...document.querySelectorAll("#gradeAssign .ga-row")].every(r=>r.scrollWidth<=r.clientWidth+2);const w1=document.documentElement.scrollWidth>innerWidth+1;closeAssignment();
settingsTab="grading";${go("settings")}const w2=document.documentElement.scrollWidth>innerWidth+1;return JSON.stringify({fit:m.left>=-1&&m.right<=innerWidth+1,rowsFit,w1,w2})`));
ok("iPad 直立：作業評分視窗、設定頁不超出畫面",r9.fit&&r9.rowsFit&&!r9.w1&&!r9.w2,r9);
await p.ev(`${go("classroom")}classroomTab="grades";render();${W}300${E}window.prompt=()=>"直立測試作業";document.querySelector(".ga-new").click();${W}300${E}`);await p.shot("gu-ipad-grade");

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
