import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 刪除畢業班後資料殘留：
   - 統計「全部我學生」只算還在啟用班級裡的學生（刪掉或停用的班級不算）
   - 刪除班級／學校時，不在其他班級的學生會問要不要一起刪（連點數、紀錄）；同時在別班的學生不受影響
   - 設定 → 學生：列出「沒有班級的學生」，可以單獨或全部刪除（清掉以前殘留的）
   - 刪除學生會把點數、成長、兌換、忘帶等紀錄一起刪掉 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const d=await device("new.html",{w:1180,h:820});
/* confirm 依序回答 */
const answers=a=>`window.__ans=${JSON.stringify(a)};window.__asked=[];window.confirm=m=>{__asked.push(String(m));return __ans.length?__ans.shift():true};`;
const statsIds=`(()=>{statsScope="all";return statsFilteredStudents().map(s=>s.id)})()`;
const logs=id=>`["pointLogs","growthLogs","redeemLogs","forgotLogs","attendance","examLogs","scoreRecords"].reduce((n,k)=>n+ensureArray(state[k]).filter(x=>x.studentId===${id}).length,0)+(state.points[${id}]!==undefined?1:0)`;

const seed=`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));
const sch=findById(state.classes,classContext.classId).schoolId;const other=classContext.classId;
window.__mk=(clsName,people)=>{const cid=makeId();state.classes.push({id:cid,schoolId:sch,name:clsName,order:9,active:true});
 const base=state.students[0];const ids=people.map(([name,alsoOther])=>{const id=makeId();state.students.push({...base,id,name,seat:"1"});state.enrollments.push({id:makeId(),studentId:id,classId:cid});if(alsoOther)state.enrollments.push({id:makeId(),studentId:id,classId:other});
 state.points[id]=12;const iso=new Date().toISOString();state.pointLogs.push({id:makeId(),studentId:id,amount:12,reason:"x",date:iso});state.growthLogs.push({id:makeId(),studentId:id,date:iso,type:"attitude",xp:5});
 state.redeemLogs.push({id:makeId(),studentId:id,rewardName:"貼紙",cost:1,date:iso});state.attendance.push({id:makeId(),studentId:id,classId:cid,date:today(),status:"present"});return id;});
 saveState();return {cid,ids};};`;

// 1. 畢業班：一位只在畢業班（g1），一位同時在別班（g2）
const r1=JSON.parse(await d.ev(`${seed}const {cid,ids}=__mk("六年級畢業班",[["畢業生甲",false],["跨班生乙",true]]);window.__g=ids;window.__gc=cid;
const before=${statsIds};${answers([true,false])}deleteClassForever(cid);${W}300${E}
const after=${statsIds};return JSON.stringify({before:ids.every(i=>before.includes(i)),asked:__asked,classGone:!findById(state.classes,cid),g1:!!findById(state.students,ids[0]),g2:!!findById(state.students,ids[1]),
inG1:after.includes(ids[0]),inG2:after.includes(ids[1]),g1logs:${logs("ids[0]")},orphans:orphanStudents().map(s=>s.id)})`));
console.log(r1.asked);
ok("刪除前兩人都在統計裡",r1.before,r1);
ok("刪除班級：只問不在其他班級的那一位（列出名字）",r1.asked.length===2&&/有 1 位學生不在其他班級：畢業生甲/.test(r1.asked[1])&&!/跨班生乙/.test(r1.asked[1]),r1.asked);
ok("確認訊息是真的換行（不是顯示 \\n）",!r1.asked.some(m=>m.includes("\\n"))&&r1.asked[0].includes("\n"),r1.asked);
ok("按取消：只刪班級，學生先留著",r1.classGone&&r1.g1&&r1.g2&&r1.g1logs>0,r1);
ok("統計「全部我學生」：沒有班級的學生不再出現；同時在別班的還在",!r1.inG1&&r1.inG2,r1);
ok("沒有班級的學生清單只有畢業生甲",r1.orphans.length===1&&r1.orphans[0]===JSON.parse(await d.ev(`return JSON.stringify(__g[0])`)),r1);

// 2. 設定 → 學生：看到「沒有班級的學生」，可以刪除
const r2=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="settings"]').click();${W}300${E}settingsTab="students";renderSettings();${W}400${E}
const card=document.querySelector(".orphan-card");const t=card?.innerText.replace(/\\s+/g," ")||"";
${answers([true])}card.querySelector('.orphan-chip[data-sid="'+__g[0]+'"] button').click();${W}300${E}
return JSON.stringify({t,asked:__asked,gone:!findById(state.students,__g[0]),logs:${logs("__g[0]")},card:!!document.querySelector(".orphan-card"),dirty:syncStatus.dirty})`));
ok("設定 → 學生：顯示「沒有班級的學生（1）」、名字和點數",/沒有班級的學生（1）/.test(r2.t)&&/畢業生甲 ?12 點/.test(r2.t)&&/全部刪除/.test(r2.t),r2.t);
ok("刪除：先問，學生和點數、紀錄全部刪掉，清單消失",r2.asked.length===1&&r2.gone&&r2.logs===0&&!r2.card&&r2.dirty,r2);
await d.shot("cl-orphans-empty");

// 3. 刪除班級時選「一起刪除」：學生與紀錄一起刪，跨班生不受影響
const r3=JSON.parse(await d.ev(`const {cid,ids}=__mk("六年二班",[["畢業生丙",false],["畢業生丁",false],["跨班生戊",true]]);
${answers([true,true])}deleteClassForever(cid);${W}300${E}
return JSON.stringify({asked:__asked,gone:[ids[0],ids[1]].every(i=>!findById(state.students,i)),logs:${logs("ids[0]")}+${logs("ids[1]")},keep:!!findById(state.students,ids[2]),keepLogs:${logs("ids[2]")},orphans:orphanStudents().length})`));
ok("選「一起刪除」：兩位畢業生和他們的點數、紀錄都刪除",/有 2 位學生不在其他班級：畢業生丙、畢業生丁/.test(r3.asked[1]||"")&&r3.gone&&r3.logs===0&&r3.orphans===0,r3);
ok("同時在別班的學生和紀錄不受影響",r3.keep&&r3.keepLogs>0,r3);

// 4. 停用畢業班：統計也不算；再啟用就回來
const r4=JSON.parse(await d.ev(`const {cid,ids}=__mk("停用測試班",[["停用班生己",false]]);toggleClass(cid);${W}200${E}const off=${statsIds}.includes(ids[0]);
toggleClass(cid);${W}200${E}const on=${statsIds}.includes(ids[0]);window.__h=ids[0];window.__hc=cid;
return JSON.stringify({off,on,orphan:orphanStudents().some(s=>s.id===ids[0])})`));
ok("停用班級：學生不出現在統計；啟用後回來；停用不算「沒有班級」",!r4.off&&r4.on&&!r4.orphan,r4);

// 5. 刪除學校：一樣會問；統計畫面也看不到
const r5=JSON.parse(await d.ev(`const sid=makeId();state.schools.push({id:sid,name:"已畢業國小",active:true});const cid=makeId();state.classes.push({id:cid,schoolId:sid,name:"六年級",order:1,active:true});
const base=state.students[0];const id=makeId();state.students.push({...base,id,name:"外校畢業生",seat:"1"});state.enrollments.push({id:makeId(),studentId:id,classId:cid});state.points[id]=3;saveState();
${answers([true,true])}deleteSchoolForever(sid);${W}300${E}
document.querySelector('.nav button[data-page="stats"]').click();${W}300${E}statsScope="all";statsTab="points";render();${W}300${E}
return JSON.stringify({asked:__asked,gone:!findById(state.students,id),pts:state.points[id]})`));
ok("刪除學校：問要不要一起刪，確定後學生和點數都刪除",/有 1 位學生不在其他班級：外校畢業生/.test(r5.asked[1]||"")&&r5.gone&&r5.pts===undefined,r5);

// 6. 統計畫面（全部我學生）不再顯示已刪班級的學生
const r6=JSON.parse(await d.ev(`const {cid,ids}=__mk("畫面測試班",[["殘留測試庚",false]]);${answers([true,false])}deleteClassForever(cid);${W}200${E}
document.querySelector('.nav button[data-page="stats"]').click();${W}300${E}statsScope="all";statsTab="points";render();${W}400${E}
const txt=document.getElementById("app").innerText;return JSON.stringify({shown:txt.includes("殘留測試庚"),stillThere:!!findById(state.students,ids[0]),anyone:statsFilteredStudents().length})`));
ok("統計畫面看不到已刪班級的學生（資料還在、只是不顯示）",!r6.shown&&r6.stillThere&&r6.anyone>0,r6);

// 7. 從學生設定刪除學生：點數、成長、兌換等紀錄一起刪
const r7=JSON.parse(await d.ev(`${answers([true])}deleteStudent(__h);${W}200${E}return JSON.stringify({asked:__asked,gone:!findById(state.students,__h),logs:${logs("__h")}})`));
ok("刪除學生：連點數、成長、兌換、點名紀錄一起刪",r7.gone&&r7.logs===0&&/停用班生己/.test(r7.asked[0]||""),r7);

// 8. 設定頁「沒有班級的學生」全部刪除
const r8=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="settings"]').click();${W}300${E}settingsTab="students";renderSettings();${W}300${E}
const before=orphanStudents().length;document.querySelector(".orphan-card").scrollIntoView({block:"start"});${W}100${E}
return JSON.stringify({before,t:document.querySelector(".orphan-card").innerText.replace(/\\s+/g," ")})`));
await d.shot("cl-orphans");
const r9=JSON.parse(await d.ev(`${answers([true])}[...document.querySelectorAll(".orphan-head .btn")][0].click();${W}300${E}return JSON.stringify({asked:__asked,after:orphanStudents().length})`));
ok("全部刪除：先問，之後清單清空",r8.before>=1&&/殘留測試庚/.test(r8.t)&&r9.asked.length===1&&r9.after===0,{r8,r9});

console.log("errs",d.errs,"fails",fail);done(fail||d.errs.length?1:0);
