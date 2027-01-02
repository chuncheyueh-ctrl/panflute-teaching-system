import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-02 四項補強
   1. 下課提醒：按「儲存並結束課堂」先問有沒有發學習單（可直接拍照／選 PDF）、回家功課
   2. 檢查回家功課：下一堂的上次上課提醒裡一位一位 ✓／✗；可選做了加 1 點；累計沒做 2 次以上會標出來
   3. 好久沒被注意到：出席 3 堂以上都沒有成長紀錄，小卡上標「🌱 N 堂沒紀錄」
   4. 今天的課：上課介面最上方列出課表上今天的課，一鍵開始上課
   - 不連外部圖床：測試把 uploadImageToImgBB 換成假的 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const stub=`window.__uploads=[];window.uploadImageToImgBB=async(f,max,q)=>{__uploads.push({name:f.name,max});${W}50${E}return "${PNG}#"+f.name;};`;
const dayStr=off=>`(()=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+(${off}));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")})()`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${stub}${W}300${E}
window.__cid=classContext.classId;window.__sch=classContext.schoolId;
const oc=makeId();state.classes.push({id:oc,schoolId:__sch,name:"排笛隊B",order:5,active:true});window.__oc=oc;
const dow=new Date().getDay();
state.classSchedule=[{id:"s_later",schoolId:__sch,classId:oc,dayOfWeek:dow,startTime:"23:58",endTime:"23:59",active:true},
 {id:"s_now",schoolId:__sch,classId:__cid,dayOfWeek:dow,startTime:"00:00",endTime:"23:58",active:true},
 {id:"s_off",schoolId:__sch,classId:__cid,dayOfWeek:dow,startTime:"07:00",endTime:"07:40",active:false},
 {id:"s_other",schoolId:__sch,classId:__cid,dayOfWeek:(dow+1)%7,startTime:"09:00",endTime:"09:40",active:true}];saveState();`);

// 4. 今天的課
const r4=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";render();${W}300${E}scrollTo(0,0);
const card=document.querySelector(".today-schedule");const rows=[...document.querySelectorAll(".today-schedule .ts-row")].map(r=>r.innerText.replace(/\\s+/g," "));
const top=card?.getBoundingClientRect().top,filters=document.querySelector("#app select")?.getBoundingClientRect().top;
return JSON.stringify({rows,before:top<filters,seen:top<innerHeight-100,sel:document.querySelector(".ts-row.is-selected")?.dataset.entry})`));
ok("今天的課：上課介面最上方列出課表上今天的課（照時間排；停用的、別天的不列）",r4.rows.length===2&&/^00:00–23:58 .*三年級.*上課中/.test(r4.rows[0])&&/^23:58–23:59 .*排笛隊B.*還沒開始/.test(r4.rows[1])&&r4.before&&r4.seen,r4);
ok("今天的課：目前選的那一班有標出來",r4.sel==="s_now",r4);
await d.shot("hw-today");
const r4b=JSON.parse(await d.ev(`document.querySelector('.ts-row[data-entry="s_later"] .ts-start').click();${W}900${E}
const r={cls:classContext.classId===__oc,date:classContext.date===today(),start:!!document.querySelector(".v1529-shell"),head:document.querySelector(".v1529-sub")?.innerText||""};
exitStartClassMode();${W}400${E}document.querySelector('.ts-row[data-entry="s_now"] .ts-pick').click();${W}300${E}r.back=classContext.classId===__cid;r.sel=document.querySelector(".ts-row.is-selected")?.dataset.entry;
state.classSchedule=state.classSchedule.filter(e=>e.id==="s_other");render();${W}300${E}r.none=!document.querySelector(".today-schedule")&&state.classSchedule.length===1;
state.classSchedule=[];render();${W}300${E}r.empty=!document.querySelector(".today-schedule");return JSON.stringify(r)`));
ok("今天的課：按「開始上課」直接進那一班的開始上課（今天日期）",r4b.cls&&r4b.date&&r4b.start&&/排笛隊B/.test(r4b.head),r4b);
ok("今天的課：點那一列就切換到那一班",r4b.back&&r4b.sel==="s_now",r4b);
ok("今天沒排課（課表有別天的課）：不顯示卡片；完全沒設定課表：也不顯示",r4b.none===true&&r4b.empty,r4b);

const r4c=JSON.parse(await d.ev(`const dow=new Date().getDay(),t=today(),k=id=>classDateKey(currentAcademicTermId(t+"T00:00:00"),id);
const keep={h:JSON.stringify(state.classHolidays||[]),hd:JSON.stringify(state.hiddenDateLists||{}),mv:JSON.stringify(state.classMoves||{}),att:(state.attendance||[]).length};
state.classSchedule=[{id:"s_a",schoolId:__sch,classId:__cid,dayOfWeek:dow,startTime:"08:00",endTime:"09:00",active:true},{id:"s_b",schoolId:__sch,classId:__oc,dayOfWeek:dow,startTime:"10:00",endTime:"11:00",active:true}];
const ids=()=>[...document.querySelectorAll(".today-schedule .ts-row")].map(r=>r.dataset.entry).join(",");const r={};
if(!Array.isArray(state.classHolidays))state.classHolidays=[];state.classHolidays.push({id:"h_t",date:t,scope:"class",classId:__cid,reason:"國定假日"});render();${W}200${E}r.hol=ids();
const sid=studentsByClass(__cid)[0]?.id;state.attendance.push({id:"a_t",studentId:sid,classId:__cid,date:t,status:"present"});render();${W}200${E}r.holAtt=ids();
state.attendance=state.attendance.filter(a=>a.id!=="a_t");
if(!state.hiddenDateLists)state.hiddenDateLists={};state.hiddenDateLists[k(__oc)]=[t];render();${W}200${E}r.hid=ids();
state.hiddenDateLists[k(__oc)]=[];if(!state.classMoves)state.classMoves={};state.classMoves[k(__oc)]=[{id:"m_t",from:t,to:"2099-01-01"}];render();${W}200${E}r.mv=ids();
state.classMoves[k(__oc)]=[];state.classHolidays=state.classHolidays.filter(h=>h.id!=="h_t");render();${W}200${E}r.back=ids();
state.classHolidays=JSON.parse(keep.h);state.hiddenDateLists=JSON.parse(keep.hd);state.classMoves=JSON.parse(keep.mv);state.classSchedule=[];saveState();render();${W}200${E}
r.attN=state.attendance.length===keep.att;r.sid=!!sid;return JSON.stringify(r)`));
ok("今天的課：課表有課但今天放假 → 那班不列；放假那天已經點過名 → 照列",r4c.sid&&r4c.hol==="s_b"&&r4c.holAtt==="s_a,s_b",r4c);
ok("今天的課：今天的日期被刪掉、或今天的課調到別天 → 那班不列；全部沒課就整張不顯示",r4c.hid===""&&r4c.mv===""&&r4c.back==="s_a,s_b"&&r4c.attN,r4c);

// 1. 下課提醒
const r1=JSON.parse(await d.ev(`classContext.classId=__cid;classContext.date=today();render();${W}300${E}enterStartClassMode();${W}900${E}
[...document.querySelectorAll("#app button")].find(b=>/儲存並結束課堂/.test(b.innerText)).click();${W}300${E}
const m=document.getElementById("endClassPrompt");const stepT=id=>(document.querySelector('#endClassPrompt .ecq-step[data-step="'+id+'"]')?.textContent||"").replace(/\\s+/g," ");
const t0=(m?.querySelector(".ec-title")?.innerText||"")+" | "+stepT("mats")+" | "+stepT("hw");
await addLessonImages([new File([new Uint8Array([137,80,78,71])],"sheet.png",{type:"image/png"})]);${W}300${E}
const ta=document.getElementById("endClassHomework");ta.value="長音4拍每天3次";
const t1=stepT("mats");const thumbs=document.querySelectorAll("#endClassPrompt .llr-thumb").length;
[...document.querySelectorAll("#endClassPrompt button")].find(b=>/回去上課/.test(b.innerText)).click();${W}200${E}
const closed=!document.getElementById("endClassPrompt");const still=!!document.querySelector(".v1529-shell");const notSaved=!String(lessonRecord().todayFlow?.homework||"").includes("長音");
return JSON.stringify({t0,t1,thumbs,closed,still,notSaved,imgs:lessonImagesFor(__cid,today()).length})`));
ok("按「儲存並結束課堂」先跳出：今天發了什麼（譜、習作、學習單；提示先打名稱再按 📷）＋回家功課",/下課前，記一下這堂課/.test(r1.t0)&&/今天發了什麼？（譜、習作、學習單）/.test(r1.t0)&&/先打名稱再按 📷/.test(r1.t0)&&/回家功課/.test(r1.t0),r1);
ok("在視窗裡沒打名稱就拍照／選檔：先存進這堂課，視窗顯示「還沒取名的照片 1 張」和縮圖",r1.imgs===1&&/還沒取名的照片 1 張/.test(r1.t1)&&r1.thumbs===1,r1);
ok("按「回去上課」：視窗關掉，還在開始上課，功課還沒存",r1.closed&&r1.still&&r1.notSaved,r1);
await d.ev(`[...document.querySelectorAll("#app button")].find(b=>/儲存並結束課堂/.test(b.innerText)).click();${W}300${E}document.getElementById("endClassHomework").value="長音4拍每天3次";`);
await d.shot("hw-end-prompt");
const r1b=JSON.parse(await d.ev(`document.querySelector("#endClassPrompt .ec-go").click();${W}800${E}
const txt=document.body.innerText.replace(/\\s+/g," ");return JSON.stringify({hw:lessonRecord().todayFlow?.homework,closed:!document.getElementById("endClassPrompt"),summary:/長音4拍每天3次/.test(txt),dirty:syncStatus.dirty})`));
ok("按「儲存並結束課堂」：功課存進這堂課，接著照原本的下課流程（總結裡看得到功課）",r1b.hw==="長音4拍每天3次"&&r1b.closed&&r1b.summary&&r1b.dirty,r1b);
await d.ev(`try{st1063CloseSummary()}catch(e){}${W}300${E}try{exitStartClassMode()}catch(e){}${W}400${E}document.querySelectorAll(".bt-toast").forEach(t=>t.remove());`);

// 2. 檢查回家功課（下一堂）
const r2=JSON.parse(await d.ev(`classContext.date=${dayStr(7)};classroomTab="rollcall";render();${W}400${E}
const b=document.querySelector("#lastLessonReminder .llr-hw-btn");const label0=b?.innerText;b.click();${W}300${E}
const m=document.getElementById("homeworkCheck");const rows=m.querySelectorAll(".hw-row").length;const task=m.querySelector(".hw-task")?.innerText;
const ids=studentsByClass(__cid).map(s=>s.id);window.__ids=ids;const p0=Number(state.points[ids[0]]||0),p1=Number(state.points[ids[1]]||0);
const bonus=m.querySelector(".hw-bonus input");if(!bonus.checked)bonus.click();
const q=(sid,cls)=>document.querySelector('#homeworkCheck .hw-row[data-sid="'+sid+'"] .'+cls);
q(ids[0],"hw-yes").click();${W}100${E}const on0=q(ids[0],"hw-yes").classList.contains("on");const pA=Number(state.points[ids[0]]||0);
q(ids[1],"hw-no").click();${W}100${E}const pB=Number(state.points[ids[1]]||0);
const sum=document.querySelector("#homeworkCheck .hw-sum").innerText;
q(ids[0],"hw-yes").click();${W}100${E}const cancel=!q(ids[0],"hw-yes").classList.contains("on");const pC=Number(state.points[ids[0]]||0);
q(ids[0],"hw-yes").click();${W}100${E}q(ids[0],"hw-no").click();${W}100${E}const pD=Number(state.points[ids[0]]||0);
return JSON.stringify({label0,rows,task,on0,p0,pA,p1,pB,sum,cancel,pC,pD,n:state.homeworkChecks.length,dirty:syncStatus.dirty})`));
ok("下一堂的提醒有「🏠 檢查功課」，打開列出全班、寫著功課內容",r2.label0==="🏠 檢查功課"&&r2.rows===3&&/長音4拍每天3次/.test(r2.task),r2);
ok("勾「做了的加 1 點」後按 ✓：加 1 點；按 ✗：不加點",r2.on0&&r2.pA===r2.p0+1&&r2.pB===r2.p1&&/已檢查 2／3 位，1 位沒做/.test(r2.sum),r2);
ok("同一顆再按一次＝取消（點數也退回）；從 ✓ 改 ✗ 會把加的點收回",r2.cancel&&r2.pC===r2.p0&&r2.pD===r2.p0&&r2.n===2&&r2.dirty,r2);
await d.shot("hw-check");
const r2b=JSON.parse(await d.ev(`closeHomeworkCheck();${W}300${E}const label=document.querySelector("#lastLessonReminder .llr-hw-btn")?.innerText;
state.homeworkChecks.push({id:"old1",classId:__cid,date:${dayStr(-7)},studentId:__ids[1],done:false});saveState();
document.querySelector("#lastLessonReminder .llr-hw-btn").click();${W}300${E}const miss=document.querySelector('#homeworkCheck .hw-row[data-sid="'+__ids[1]+'"]').innerText;
const one=document.querySelector('#homeworkCheck .hw-row[data-sid="'+__ids[0]+'"]').innerText;closeHomeworkCheck();${W}200${E}
enterStartClassMode();${W}900${E}const inStart=!!document.querySelector(".v1529-left .llr-hw-btn");exitStartClassMode();${W}300${E}
return JSON.stringify({label,miss,one,inStart})`));
ok("關掉後按鈕寫「檢查功課（2/3，2 位沒做）」",/檢查功課（2\/3，2 位沒做）/.test(r2b.label),r2b);
ok("累計沒做 2 次以上會標「⚠️ 沒做 2 次」；只沒做 1 次的不標",/沒做 2 次/.test(r2b.miss)&&!/沒做 \d 次/.test(r2b.one),r2b);
ok("開始上課左邊的提醒也有「檢查功課」",r2b.inStart,r2b);

// 3. 好久沒被注意到
const r3=JSON.parse(await d.ev(`classContext.date=today();const base=state.students[0];
const mk=(name,n)=>{const id=makeId();state.students.push({...base,id,name,seat:"9"});state.enrollments.push({id:makeId(),studentId:id,classId:__cid});
 for(let i=1;i<=n;i++){const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()-7*i);const ds=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");state.attendance.push({id:makeId(),studentId:id,classId:__cid,date:ds,status:"present"});}return id;};
window.__q3=mk("安靜甲",3);window.__q2=mk("安靜乙",2);const q4=mk("安靜丙",4);
state.growthLogs.push({id:makeId(),studentId:q4,classId:__cid,date:${dayStr(-10)}+"T10:00:00+08:00",xp:10,type:"x"});saveState();
classroomTab="rollcall";render();${W}400${E}
const tag=n=>{const c=[...document.querySelectorAll("#studentCards .rc-card")].find(c=>c.innerText.includes(n));return c?.querySelector(".quiet-badge")?.innerText||""};
const r={a:tag("安靜甲"),b:tag("安靜乙"),c:tag("安靜丙")};
enterStartClassMode();${W}900${E}const sc=[...document.querySelectorAll(".v1529-card")].find(c=>c.innerText.includes("安靜甲"));r.start=sc?.querySelector(".quiet-badge")?.innerText||"";
v1529SelectStudent(__q3);${W}600${E}[...document.querySelectorAll("#app button")].find(b=>/定心魔法 \\+10/.test(b.innerText)).click();${W}500${E}v1529ClearSelection?.();${W}300${E}
const sc2=[...document.querySelectorAll(".v1529-card")].find(c=>c.innerText.includes("安靜甲"));r.after=!sc2?.querySelector(".quiet-badge");exitStartClassMode();${W}300${E}
return JSON.stringify(r)`));
ok("出席 3 堂都沒有成長紀錄：點名卡片標「🌱 3 堂沒紀錄」；只上了 2 堂的不標",/🌱 3 堂沒紀錄/.test(r3.a)&&r3.b==="",r3);
ok("10 天前有過成長紀錄、之後只上了 1 堂：不標",r3.c==="",r3);
ok("開始上課的小卡也有標；給了成長紀錄後標記就消失",/3 堂沒紀錄/.test(r3.start)&&r3.after,r3);

// 深色模式下新元件看得到
const r5=JSON.parse(await d.ev(`toggleThemeMode();${W}200${E}classContext.date=${dayStr(7)};render();${W}300${E}document.querySelector("#lastLessonReminder .llr-hw-btn").click();${W}300${E}
const lum=c=>{const [r,g,b]=c.match(/\\d+/g).map(Number);return 0.299*r+0.587*g+0.114*b};const m=document.querySelector("#homeworkCheck .bt-modal"),n=document.querySelector("#homeworkCheck .hw-name");
const r={modal:Math.round(lum(getComputedStyle(m).backgroundColor)),text:Math.round(lum(getComputedStyle(n).color))};closeHomeworkCheck();toggleThemeMode();${W}200${E}return JSON.stringify(r)`));
ok("深色模式：檢查功課視窗是深底淺字",r5.modal<80&&r5.text-r5.modal>100,r5);

console.log("errs",d.errs,"fails",fail);done(fail||d.errs.length?1:0);
