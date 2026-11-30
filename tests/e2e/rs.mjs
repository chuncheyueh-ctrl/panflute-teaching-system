import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 獎品兌換依考試成績排序：成績高的先換，不用切到考試成績頁
   - 選項：座號／點數多的先／最近一次考試／指定某次考試／學期總成績；沒有成績的班只有前兩個並提示
   - 名次規則跟考試成績頁一樣（缺考、沒成績排最後；同分同名次）；小卡顯示名次與分數
   - 預設選第一名；「下一位 ▶」照排序往下；兌換後不跳位；這台裝置記住選擇；不影響考試成績頁的選擇 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const chips=`[...document.querySelectorAll(".reward-student-chip")].map(c=>c.dataset.sid)`;
const opts=`[...document.querySelectorAll('.reward-sort select option')].map(o=>o.textContent)`;
const pick=v=>`(()=>{const s=document.querySelector('.reward-sort select');s.value=${v};s.dispatchEvent(new Event("change",{bubbles:true}))})();${W}300${E}`;
const d=await device("new.html",{w:1180,h:820});

// 1. 還沒有成績：只有座號、點數，並提示
const r0=JSON.parse(await d.ev(`hideDeviceLockWarning?.();localStorage.removeItem("bt_reward_sort");rewardShopSort="seat";
state.scoreExams=[];state.scoreRecords=[];saveState();${go("rewards")}rewardTabMode="shop";rewardRedeemContext.studentId="";renderRewards();${W}300${E}
return JSON.stringify({opts:${opts},hint:document.querySelector(".reward-sort-wrap").innerText})`));
ok("沒有成績：只有「座號／點數多的先」並提示登記後可排序",r0.opts.join("|")==="座號|點數多的先"&&/還沒有考試成績/.test(r0.hint),r0);

// 2. 登記兩次考試後依最近一次排序
const seed=`const cid=RewardCore.selectedClassId(),cls=findById(state.classes,cid);
if(studentsByClass(cid).length<4){const base=studentsByClass(cid)[0];state.students.push({...base,id:"rs4",name:"林小安",seat:"30"});state.enrollments.push({id:makeId(),studentId:"rs4",classId:cid});}
const st=studentsByClass(cid);window.__st=st.map(s=>s.id);
const term=currentAcademicTermId();state.scoreExams=[{id:"exA",termId:term,schoolId:cls.schoolId,name:"第一次期中考",order:1,writtenWeight:50},{id:"exB",termId:term,schoolId:cls.schoolId,name:"期末考",order:2,writtenWeight:50}];
state.scoreRecords=[];const rec=(examId,i,w,p,mark)=>state.scoreRecords.push(Object.assign({examId,classId:cid,studentId:st[i].id,written:w,practical:p},mark?{mark}:{}));
rec("exA",0,100,100);rec("exA",1,60,60);rec("exA",2,70,70);rec("exA",3,80,80);
rec("exB",0,80,80);rec("exB",1,90,100,"absent");rec("exB",2,94,96);rec("exB",3,80,80);
scoreContext.classId="keep-me";scoreContext.examId="keep-exam";saveState();renderRewards();${W}300${E}`;
const r1=JSON.parse(await d.ev(`${seed}${pick(`"latest"`)}
const first=document.querySelector(".reward-student-chip");
return JSON.stringify({n:__st.length,opts:${opts},order:${chips},sel:RewardCore.selectedStudentId(),firstTxt:first.innerText.replace(/\\s+/g," "),
cur:document.querySelector(".reward-current").innerText.replace(/\\s+/g," "),absentTxt:document.querySelector(\`.reward-student-chip[data-sid="\${__st[1]}"]\`).innerText.replace(/\\s+/g," "),
saved:localStorage.getItem("bt_reward_sort"),scoreCtx:[scoreContext.classId,scoreContext.examId]})`));
console.log(r1);
ok("選項包含最近一次、每次考試、學期總成績",r1.opts.includes("成績高的先：最近一次（期末考）")&&r1.opts.includes("成績高的先：第一次期中考")&&r1.opts.includes("成績高的先：學期總成績"),r1.opts);
const st=JSON.parse(await d.ev(`return JSON.stringify(__st)`));
ok("最近一次（期末考）：95 分第一，同分 80 並列，缺考排最後",r1.order[0]===st[2]&&r1.order.slice(1,3).sort().join()===[st[0],st[3]].sort().join()&&r1.order.indexOf(st[1])>2,r1.order);
ok("小卡顯示名次與分數；缺考寫「沒有成績」",/🥇 1｜95 分/.test(r1.firstTxt)&&/沒有成績/.test(r1.absentTxt),r1);
ok("自動選第一名，上方寫「期末考 第 1 名（95 分）」",r1.sel===st[2]&&/期末考 第 1 名（95 分）/.test(r1.cur),r1);
ok("這台裝置記住排序；考試成績頁的選擇不受影響",r1.saved==="latest"&&r1.scoreCtx.join()==="keep-me,keep-exam",r1);

// 3. 下一位、兌換後不跳位
const r2=JSON.parse(await d.ev(`const order=${chips};document.querySelector(".reward-next").click();${W}300${E}const s2=RewardCore.selectedStudentId();
state.points[s2]=100;const rw=state.rewards[0];rw.stock=5;saveState();renderRewards();${W}200${E}
[...document.querySelectorAll(".reward-redeem-button.can")].find(b=>b.getAttribute("onclick").includes(rw.id)).click();${W}400${E}
return JSON.stringify({order,s2,after:RewardCore.selectedStudentId(),orderAfter:${chips},pts:state.points[s2]})`));
ok("下一位 ▶：照成績順序換到第二名",r2.s2===r2.order[1],r2);
ok("兌換後仍停在同一位、順序不變、點數扣掉",r2.after===r2.s2&&r2.orderAfter.join()===r2.order.join()&&r2.pts<100,r2);
const r3=JSON.parse(await d.ev(`const order=${chips};RewardCore.setRedeemContext("studentId",order[order.length-1]);${W}300${E}
return JSON.stringify({dis:document.querySelector(".reward-next").disabled})`));
ok("最後一位時「下一位」不能按",r3.dis,r3);

// 4. 指定某次考試、學期總成績、點數
const r4=JSON.parse(await d.ev(`${pick(`"exam:exA"`)}const a=${chips};const aSel=RewardCore.selectedStudentId();
${pick(`"summary"`)}const sum=${chips};const sumTxt=document.querySelector(".reward-student-chip").innerText.replace(/\\s+/g," ");
const cid=RewardCore.selectedClassId();studentsByClass(cid).forEach((s,i)=>state.points[s.id]=i*10);saveState();
${pick(`"points"`)}const pts=${chips};const ptsHasRank=!!document.querySelector(".reward-chip-rank");
return JSON.stringify({a,aSel,sum,sumTxt,pts,ptsHasRank})`));
ok("第一次期中考：100、80、70、60",r4.a.slice(0,4).join()===[st[0],st[3],st[2],st[1]].join()&&r4.aSel===st[0],r4);
ok("學期總成績：兩次平均 90、82.5、80，缺考那位不列入",r4.sum.slice(0,3).join()===[st[0],st[2],st[3]].join()&&/🥇 1｜90 分/.test(r4.sumTxt)&&r4.sum[3]===st[1],r4);
ok("點數多的先：最多點的在最前，不顯示名次",r4.pts[0]===st[st.length-1]&&!r4.ptsHasRank,r4);

// 4b. 指定某次考試的單一項目：紙筆、術科（班級設定為平時成績時顯示「平時」）
const fsel=v=>`(()=>{const s=document.querySelector('.reward-sort-field');s.value="${v}";s.dispatchEvent(new Event("change",{bubbles:true}))})();${W}300${E}`;
const r4b=JSON.parse(await d.ev(`const cid=RewardCore.selectedClassId();const st=studentsByClass(cid);
[50,90,70,80].forEach((p,i)=>{state.scoreRecords.find(r=>r.examId==="exA"&&r.studentId===st[i].id).practical=p;});saveState();
${pick(`"exam:exA"`)}const fieldOpts=[...document.querySelectorAll('.reward-sort-field option')].map(o=>o.textContent);
${fsel("written")}const w=${chips};const wCur=document.querySelector(".reward-current").innerText.replace(/\\s+/g," ");const wChip=document.querySelector(".reward-student-chip").innerText.replace(/\\s+/g," ");
${fsel("practical")}const p=${chips};const pSel=RewardCore.selectedStudentId();const saved=localStorage.getItem("bt_reward_sort_field");
findById(state.classes,cid).scoreSecondKind="regular";renderRewards();${W}200${E}const regular=[...document.querySelectorAll('.reward-sort-field option')].map(o=>o.textContent);const rCur=document.querySelector(".reward-current").innerText.replace(/\\s+/g," ");
delete findById(state.classes,cid).scoreSecondKind;${pick(`"seat"`)}const hidden=!document.querySelector('.reward-sort-field');
rewardShopSetSortField("total");${W}200${E}
return JSON.stringify({fieldOpts,w,wCur,wChip,p,pSel,saved,regular,rCur,hidden})`));
ok("成績排序時多一個「總分／紙筆／術科」選單",r4b.fieldOpts.join("|")==="總分|紙筆|術科",r4b);
ok("第一次期中考＋紙筆：100、80、70、60，上方寫「第一次期中考 紙筆 第 1 名（100 分）」",r4b.w.join()===[st[0],st[3],st[2],st[1]].join()&&/第一次期中考 紙筆 第 1 名（100 分）/.test(r4b.wCur)&&/🥇 1｜100 分/.test(r4b.wChip),r4b);
ok("第一次期中考＋術科：90、80、70、50，自動選第一名，記住選擇",r4b.p.join()===[st[1],st[3],st[2],st[0]].join()&&r4b.pSel===st[1]&&r4b.saved==="practical",r4b);
ok("第二項是平時成績的班顯示「平時」",r4b.regular.join("|")==="總分|紙筆|平時"&&/第一次期中考 平時 第 1 名（90 分）/.test(r4b.rCur),r4b);
ok("照座號排序時不顯示項目選單",r4b.hidden,r4b);

// 5. 重新整理後還記得；換班時選該班排序後第一位
await d.ev(`${pick(`"latest"`)}`);
await d.go();
const r5=JSON.parse(await d.ev(`hideDeviceLockWarning?.();${go("rewards")}rewardTabMode="shop";renderRewards();${W}300${E}
const sel=document.querySelector('.reward-sort select').value;const first=${chips}[0];
const other=activeClasses().find(c=>c.schoolId===RewardCore.selectedSchoolId()&&c.id!==RewardCore.selectedClassId());
let sw=null;if(other){RewardCore.setRedeemContext("classId",other.id);${W}300${E}sw={sel:RewardCore.selectedStudentId(),first:${chips}[0]};}
return JSON.stringify({sel,first,sw})`));
ok("重新整理後仍依最近一次考試排序",r5.sel==="latest"&&r5.first===st[2],r5);
ok("換班：自動選該班排序後的第一位",!r5.sw||r5.sw.sel===r5.sw.first,r5);
await d.ev(`RewardCore.setRedeemContext("classId",classContext.classId);${W}300${E}document.querySelector(".reward-shop").scrollIntoView({block:"start"})`);
await d.shot("rs-shop");

// 6. iPad 直立不超出畫面
const p=await device("new.html",{w:820,h:1180});
const r6=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${go("rewards")}rewardTabMode="shop";renderRewards();${W}300${E}${seed.replace("scoreContext.classId=\"keep-me\";scoreContext.examId=\"keep-exam\";","")}${pick(`"latest"`)}
return JSON.stringify({wide:document.documentElement.scrollWidth>innerWidth+1,ranks:document.querySelectorAll(".reward-chip-rank").length})`));
ok("iPad 直立：排序與名次顯示不撐寬畫面",!r6.wide&&r6.ranks>0,r6);
await p.shot("rs-shop-ipad");

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
