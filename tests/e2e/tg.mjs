import {start,device,sleep} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},200000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-28 教學標籤（課程紀錄 → 今天課堂流程）
   - 點預設標籤加上／拿掉，也可以自己打；存在 todayFlow.tags，跟著那一格同步到另一台
   - 沒有標籤的舊紀錄，比對用的內容跟以前一樣（不會被當成有修改而重傳）
   - 「🔎 找以前的課」：所有班、所有日期用過這個標籤的課，點一筆跳到那班那天 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const A=await device("new.html");
await A.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));await firebaseUploadAll(true,true)`);
const B=await device("new.html");await B.ev(`hideDeviceLockWarning?.();await firebaseDownloadAll()`);await sleep(800);
const open=(d,cls=0,date="2026-11-23")=>d.ev(`V15341RouteTo("classroom");classContext.schoolId=state.classes[${cls}].schoolId;classContext.classId=state.classes[${cls}].id;classContext.date="${date}";classContext.__manualOverride=true;classroomTab="notes";render();${W}1200${E}return !!document.getElementById("lessonTodayTags")`);
ok("課程紀錄的今天課堂流程下面有「🏷 教學標籤」",await open(A)&&await open(B));

// 1. 預設標籤、點一下加上／再點拿掉、自己打
const r1=JSON.parse(await A.ev(`const chips=[...document.querySelectorAll(".lesson-tags-field .lesson-tag")].map(b=>b.dataset.tag);
const canonOld=(()=>{const r=lessonRecord();return JSON.stringify(r.todayFlow.tags||"")})();
const b=t=>document.querySelector('.lesson-tags-field .lesson-tag[data-tag="'+t+'"]');
b("#節奏").click();b("#高音").click();${W}100${E}const on=[...document.querySelectorAll(".lesson-tags-field .lesson-tag.is-on")].map(x=>x.dataset.tag);const v1=document.getElementById("lessonTodayTags").value;
b("#高音").click();${W}100${E}const v2=document.getElementById("lessonTodayTags").value;
const inp=document.getElementById("lessonTodayTags");inp.value=inp.value+" 同步、#節奏 ＃專注";inp.dispatchEvent(new Event("input",{bubbles:true}));${W}1500${E}
return JSON.stringify({chips,canonOld,on,v1,v2,stored:lessonRecord().todayFlow.tags})`));
ok("預設標籤：#節奏 #音準 #呼吸 #長音 #音色 #運舌 #高音 #視譜 #合奏 #專注",["#節奏","#音準","#呼吸","#長音","#音色","#運舌","#高音","#視譜","#合奏","#專注"].every(t=>r1.chips.includes(t)),r1);
ok("點一下加上（變綠色）、再點一次拿掉；輸入框跟著變",JSON.stringify(r1.on)==='["#節奏","#高音"]'&&r1.v1==="#節奏 #高音"&&r1.v2==="#節奏",r1);
ok("自己打的標籤：沒打 # 會補上、全形＃也可以、重複的只留一個",r1.stored==="#節奏 #同步 #專注",r1);

// 2. 同步到另一台
await sleep(2000);
const vb=await B.ev(`${W}500${E}return document.getElementById("lessonTodayTags")?.value`);
ok("另一台（B）不用按儲存就看到同一份標籤",vb==="#節奏 #同步 #專注",vb);

// 3. 舊紀錄沒有標籤：比對內容跟以前一樣；兩台各加不同標籤 → 合起來，不算衝突
const r3=JSON.parse(await A.ev(`const st=LessonSync.probe();const rec=lessonEnsureStore().find(r=>!r.todayFlow?.tags);
return JSON.stringify({pend:st.pending.length,blankOld:rec?JSON.stringify(Object.keys(rec.todayFlow)).includes("tags")?"has-key":"ok":"none"})`));
await B.offline(true);
await B.ev(`const i=document.getElementById("lessonTodayTags");i.value=i.value+" #視譜";i.dispatchEvent(new Event("input",{bubbles:true}));${W}1500${E}`);
await A.ev(`const i=document.getElementById("lessonTodayTags");i.value=i.value+" #合奏";i.dispatchEvent(new Event("input",{bubbles:true}));${W}2500${E}`);
await B.offline(false);await sleep(19000);
const m3=JSON.parse(await A.ev(`${W}500${E}const r=lessonRecord();return JSON.stringify({tags:r.todayFlow.tags,conflict:!!r.sync?.todayFlow?.conflict})`));
const m3b=JSON.parse(await B.ev(`${W}500${E}const r=lessonRecord();return JSON.stringify({tags:r.todayFlow.tags,conflict:!!r.sync?.todayFlow?.conflict})`));
console.log("merge",JSON.stringify(m3),JSON.stringify(m3b));
ok("B 離線時加 #視譜、A 同時加 #合奏：B 連線後不會出現「兩個版本」，兩台都變成兩個標籤都有",!m3.conflict&&!m3b.conflict&&[m3,m3b].every(x=>["#節奏","#同步","#專注","#合奏","#視譜"].every(t=>x.tags.includes(t))),{m3,m3b,r3});
/* 除了標籤還有別的不一樣：照舊讓老師選 */
await B.offline(true);
await B.ev(`const n=document.getElementById("lessonTodayNote");n.value="B離線備註";n.dispatchEvent(new Event("input",{bubbles:true}));const i=document.getElementById("lessonTodayTags");i.value=i.value+" #呼吸";i.dispatchEvent(new Event("input",{bubbles:true}));${W}1500${E}`);
await A.ev(`const n=document.getElementById("lessonTodayNote");n.value="A線上備註";n.dispatchEvent(new Event("input",{bubbles:true}));${W}2500${E}`);
await B.offline(false);await sleep(19000);
const c3=JSON.parse(await B.ev(`${W}300${E}const r=lessonRecord();return JSON.stringify({conflict:!!r.sync?.todayFlow?.conflict,box:!!document.querySelector("#lessonTodayFlowCore .lesson-conflict")})`));
ok("除了標籤還有別的地方不一樣（備註），照舊出現「兩個版本」讓老師選",c3.conflict&&c3.box,c3);
await B.ev(`LessonSync.resolve("todayFlow","mine");${W}2500${E}`);

// 4. 找以前的課：別班、別天也找得到；點一筆跳過去
const r4=JSON.parse(await A.ev(`${W}300${E}if(state.classes.length<2){const c={...state.classes[0],id:makeId(),name:"標籤別班"};state.classes.push(c);saveState();}
classContext.classId=state.classes[1].id;classContext.schoolId=state.classes[1].schoolId;classContext.date="2026-11-30";render();${W}800${E}
document.querySelector('.lesson-tags-field .lesson-tag[data-tag="#節奏"]').click();${W}1500${E}
const link=[...document.querySelectorAll(".lesson-tag-link")].find(b=>b.innerText.startsWith("#節奏"));const linkTxt=link?.innerText;link.click();${W}200${E}
const m=document.getElementById("lessonTagModal");const rows=[...m.querySelectorAll(".lesson-tag-row")].map(r=>r.innerText.replace(/\\s+/g," "));const head=m.querySelector("h3").innerText;
const target=[...m.querySelectorAll(".lesson-tag-row")].find(r=>r.innerText.includes("2026-11-23"));target.click();${W}800${E}
return JSON.stringify({linkTxt,head,rows,gone:!document.getElementById("lessonTagModal"),cls:classContext.classId===state.classes[0].id,date:classContext.date,tab:classroomTab,val:document.getElementById("lessonTodayTags")?.value,c0:className(state.classes[0].id),c1:className(state.classes[1].id)})`));
ok("「🔎 找以前的課」列出用過的標籤和次數；點 #節奏 列出所有班、所有日期的課（新的在上面）",r4.linkTxt==="#節奏（2）"&&/#節奏（2 堂課）/.test(r4.head)&&r4.rows.length===2&&r4.rows[0].includes("2026-11-30")&&r4.rows[0].includes(r4.c1)&&r4.rows[1].includes("2026-11-23")&&r4.rows[1].includes(r4.c0),r4);
ok("點一筆就跳到那班那天的課程紀錄",r4.gone&&r4.cls&&r4.date==="2026-11-23"&&r4.tab==="notes"&&/#節奏/.test(r4.val||""),r4);

// 5. 上週課堂回顧也顯示標籤
const r5=await A.ev(`classContext.date="2026-11-30";classContext.classId=state.classes[0].id;classContext.schoolId=state.classes[0].schoolId;render();${W}800${E}return [...document.querySelectorAll(".v1537-prev-review .lesson-tag")].map(b=>b.innerText).join(" ")`);
ok("下週打開課程紀錄，「📚 上週課堂回顧」也看得到上次的標籤，點了可以找",/#節奏/.test(r5)&&/#同步/.test(r5),r5);

// 6. 班級進度：這學期練了什麼（只算這班；次數、上次、超過 4 週標出來；沒練過的預設標籤；點一列只列這班的課）
const r6=JSON.parse(await A.ev(`const c0=state.classes[0].id;classContext.classId=c0;classContext.schoolId=state.classes[0].schoolId;classContext.date="2026-11-30";materialScope="term";classroomTab="progress";render();${W}800${E}
const recs=(Array.isArray(state.lessonRecords)?state.lessonRecords:Object.values(state.lessonRecords||{})).filter(r=>r&&r.classId===c0);
const exp={};recs.forEach(r=>LessonSync.parseTags(r.todayFlow?.tags).forEach(t=>{exp[t]=exp[t]||{n:0,last:""};exp[t].n++;if(r.date>exp[t].last)exp[t].last=r.date;}));
const sec=document.querySelector(".prog-tags");const rows=[...sec.querySelectorAll(".tag-stat")].map(b=>({tag:b.dataset.tag,n:b.querySelector(".tag-stat-n").innerText,last:b.querySelector("small").innerText,old:b.querySelector("small").classList.contains("is-old")}));
const zero=[...sec.querySelectorAll(".tag-stat-zero .lesson-tag")].map(x=>x.innerText);
const r={head:sec.querySelector("h3").innerText,rows,zero,exp};
sec.querySelector('.tag-stat[data-tag="#節奏"]').click();${W}200${E}const m=document.getElementById("lessonTagModal");r.mHead=m.querySelector("h3").innerText;r.mRows=m.querySelectorAll(".lesson-tag-row").length;m.remove();
materialScope="all";classroomTab="notes";
return JSON.stringify(r)`));
const today=new Date(new Date().toLocaleDateString("sv")+"T00:00:00");
const wk=d=>Math.floor((today-new Date(d+"T00:00:00"))/604800000);
const md=d=>`${+d.slice(5,7)}/${+d.slice(8,10)}`;
const expRows=Object.entries(r6.exp).sort((a,b)=>b[1].n-a[1].n||b[1].last.localeCompare(a[1].last));
ok("班級進度「🏷 這學期練了什麼」：只算這班，每個標籤幾堂、上次哪天，照次數排",/這學期練了什麼/.test(r6.head)&&r6.rows.length===expRows.length&&expRows.length>=3&&r6.rows.every((x,i)=>x.tag===expRows[i][0]&&x.n===`${expRows[i][1].n} 堂`&&x.last.startsWith(`上次 ${md(expRows[i][1].last)}`))&&r6.rows.find(x=>x.tag==="#節奏")?.n==="1 堂",{r6,expRows});
ok("超過 4 週沒練會標「N 週前」；沒用過的預設標籤列在「還沒練」",r6.rows.every(x=>{const w=wk(r6.exp[x.tag].last);return x.old===(w>=4)&&(w>=4?x.last.endsWith(`${w} 週前`):!/週前/.test(x.last));})&&r6.zero.includes("#音準")&&!r6.zero.includes("#節奏")&&r6.zero.every(t=>!r6.exp[t]),r6);
ok("點一列只列這班用過這個標籤的課（別班的不算）",/#節奏（.+ 1 堂課）/.test(r6.mHead)&&r6.mRows===1,r6);

console.log("errs",A.errs,B.errs,"fails",fail);done(fail?1:0);
