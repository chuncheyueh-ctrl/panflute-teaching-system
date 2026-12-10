import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-03 班級進度統整
   - 新狀態「印好還沒發」：上這個班時上方提醒，按「今天發了 ✓」日期改成那天；統整裡不算「發過的」
   - 學習單照片併進班級進度；課程紀錄頁只留一行「今天發了什麼」
   - 下課提醒可以直接記譜／習作（打了沒按記錄，結束時也會存）、可以把印好的標成今天發了
   - 上次上課提醒列出上一堂發了／學了什麼；練習中的可以一鍵「學會了」 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const dayStr=off=>`(()=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+(${off}));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")})()`;
const T=sel=>`(document.querySelector(${JSON.stringify(sel)})?.innerText||"").replace(/\\s+/g," ")`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
window.__cid=classContext.classId;window.confirm=()=>true;state.classMaterials=[];state.lessonImages=[];state.lessonReminderDone=[];saveState();
document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}`);

// 1. 14 天前：印好兩份還沒發（譜、習作），上一堂（7 天前）記了一些 → 統整不把印好的算成發過
const r1=JSON.parse(await d.ev(`classContext.date=${dayStr(-14)};classroomTab="progress";render();${W}300${E}
document.querySelector(".mat-card-score .mat-draft-st").click();${W}200${E}const sts=[...document.querySelectorAll('.mat-card-score .mat-form-bottom .mat-st')].map(b=>b.innerText);
document.getElementById("materialTitle_score").value="老鷹之歌";document.querySelector('.mat-card-score .mat-form-bottom .mat-st[data-st="prepared"]').click();${W}200${E}const chip=document.querySelector(".mat-card-score .mat-draft-st").innerText;
document.getElementById("materialTitle_score").value="老鷹之歌";document.querySelector(".mat-card-score .mat-add").click();${W}300${E}
document.querySelector('.mat-card-sheet .mat-type[data-type="workbook"]').click();${W}200${E}document.querySelector(".mat-card-sheet .mat-draft-st").click();${W}200${E}document.querySelector('.mat-card-sheet .mat-form-bottom .mat-st[data-st="prepared"]').click();${W}200${E}
document.getElementById("materialTitle_sheet").value="習作第 4 課";document.querySelector(".mat-card-sheet .mat-add").click();${W}300${E}
const prep=${T(".mat-prepared")};const todayList=document.querySelectorAll(".mat-cards .mat-item").length;
const counts=[...document.querySelectorAll(".prog-filter")].map(b=>b.innerText.replace(/\s+/g," ").trim()).join("|");const cols=${T(".prog-summary .prog-list")};const days=document.querySelectorAll(".prog-day").length;const text=classProgressText(__cid,classContext.termId);
return JSON.stringify({sts,chip,prep,todayList,counts,cols,days,text,st:state.classMaterials.map(m=>m.status)})`));
ok("進度多一個「印好還沒發」（在發下去了前面）；選了之後收起來，標籤寫「狀態：印好還沒發」",r1.sts.join(",")==="印好還沒發,發下去了,練習中,學會了"&&/狀態：印好還沒發/.test(r1.chip),r1);
ok("記成印好還沒發：列在「🖨️ 印好還沒發（2）」，不算今天記錄的",r1.st.join(",")==="prepared,prepared"&&/印好還沒發（2）/.test(r1.prep)&&/老鷹之歌/.test(r1.prep)&&/習作第 4 課/.test(r1.prep)&&r1.todayList===0,r1);
ok("清單：印好的不算在「全部」、沒有譜／習作的篩選、不出現在每堂紀錄；另外有「🖨️ 印好還沒發 2」；複製文字有「印好還沒發（2）」",r1.counts==="全部 0|🖨️ 印好還沒發 2"&&!r1.cols&&r1.days===0&&/印好還沒發（2）：老鷹之歌、習作第 4 課/.test(r1.text)&&/發過的譜（0）/.test(r1.text),r1);

// 2. 7 天前上課：上方提醒「印好還沒發」，按「今天發了 ✓」→ 日期變那天、原本日期記著；再記練習中的曲目
const r2=JSON.parse(await d.ev(`classContext.date=${dayStr(-7)};classroomTab="rollcall";render();${W}300${E}
const rem=${T("#preparedReminder")};const order=(()=>{const a=document.getElementById("preparedReminder"),t=document.querySelector(".classroom-tabs");return !!(a&&t&&(a.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING))})();
syncStatus.dirty=false;document.querySelector('#preparedReminder .mat-prep .mat-give').click();${W}300${E}
const m=state.classMaterials.find(x=>x.title==="老鷹之歌");const rem2=${T("#preparedReminder")};const dirty=syncStatus.dirty;
classroomTab="progress";render();${W}300${E}
document.querySelector('.mat-card-score .mat-type[data-type="song"]').click();${W}200${E}document.getElementById("materialTitle_score").value="半音";document.querySelector(".mat-card-score .mat-add").click();${W}300${E}
const tl=${T(".mat-cards")};
return JSON.stringify({rem,order,m,rem2,dirty,today:tl,d7:${dayStr(-7)},d14:${dayStr(-14)}})`));
ok("上這個班時，分頁上方提醒「🖨️ 印好還沒發（2）」，每份有「今天發了 ✓」",/印好還沒發（2）/.test(r2.rem)&&/老鷹之歌/.test(r2.rem)&&/今天發了/.test(r2.rem)&&r2.order,r2);
ok("按「今天發了 ✓」：變成發下去了，日期改成這堂課、原本印好的日期記著；提醒剩 1 份；標成要上傳",r2.m.status==="given"&&r2.m.date===r2.d7&&r2.m.preparedDate===r2.d14&&/印好還沒發（1）/.test(r2.rem2)&&!/老鷹之歌/.test(r2.rem2)&&r2.dirty,r2);
ok("今天記錄的有老鷹之歌（發下去了）和半音（練習中）",/老鷹之歌/.test(r2.today)&&/半音/.test(r2.today),r2);

// 3. 課程紀錄頁：一行摘要寫今天發了什麼、印好還沒發幾份
const r3=JSON.parse(await d.ev(`state.lessonImages.push({id:"pm_i1",classId:__cid,date:${dayStr(-7)},url:"${PNG}",caption:"節奏學習單",at:"1"});saveState();
classroomTab="notes";render();${W}300${E}return JSON.stringify({s:${T("#lessonProgressStrip")}})`));
ok("課程紀錄最上方一行：「📚 今天發了什麼 🎼 老鷹之歌、🎵 半音 📎 其他照片 1 張 🖨️ 印好還沒發 1 份」",/今天發了什麼/.test(r3.s)&&/🎼 老鷹之歌、🎵 半音/.test(r3.s)&&/其他照片 1 張/.test(r3.s)&&/印好還沒發 1 份/.test(r3.s)&&/去記錄／拍學習單/.test(r3.s),r3);

// 4. 今天：上次上課提醒列出上一堂發了／學了什麼；練習中的按「學會了 ✓」記今天
const r4=JSON.parse(await d.ev(`classContext.date=today();classroomTab="rollcall";render();${W}300${E}
const b=${T("#lastLessonReminder")};const learnedBtns=document.querySelectorAll("#lastLessonReminder .llr-learned").length;
document.querySelector("#lastLessonReminder .llr-learned").click();${W}300${E}const m=state.classMaterials.find(x=>x.title==="半音");
return JSON.stringify({b,learnedBtns,m,b2:${T("#lastLessonReminder")},prep:${T("#preparedReminder")},t:today()})`));
ok("今天：上次上課提醒有「📚 發了／學了：🎼 老鷹之歌 發下去了、🎵 半音 練習中」和照片",/上次上課（\d+\/\d+，7 天前）/.test(r4.b)&&/發了／學了/.test(r4.b)&&/老鷹之歌 ?發下去了/.test(r4.b)&&/半音 ?練習中/.test(r4.b)&&/其他照片 1 張/.test(r4.b),r4);
ok("只有練習中的有「學會了 ✓」；按了記成今天學會",r4.learnedBtns===1&&r4.m.status==="learned"&&r4.m.learnedDate===r4.t&&/半音 ?學會了/.test(r4.b2),r4);
ok("印好還沒發的習作還是每次提醒",/習作第 4 課/.test(r4.prep),r4);

// 5. 上一堂只記了班級進度（沒點名、沒照片、沒功課）也會提醒
const r5=JSON.parse(await d.ev(`const cid=makeId();const sch=findById(state.classes,__cid).schoolId;state.classes.push({id:cid,schoolId:sch,name:"進度測試班",order:9,active:true});
const s0=studentsByClass(__cid)[0];state.enrollments.push({id:makeId(),studentId:s0.id,classId:cid});
state.classMaterials.push({id:"pm_x",classId:cid,schoolId:sch,termId:currentAcademicTermId(${dayStr(-3)}),date:${dayStr(-3)},type:"score",title:"歡樂頌",note:"",status:"given",learnedDate:"",at:"1"});saveState();
classContext.classId=cid;render();${W}300${E}const b=${T("#lastLessonReminder")};classContext.classId=__cid;render();${W}300${E}return JSON.stringify({b})`));
ok("上一堂只記了「發了歡樂頌」也會出現上次上課提醒",/3 天前/.test(r5.b)&&/歡樂頌/.test(r5.b),r5);

// 6. 開始上課 → 下課提醒：印好的標今天發了；快速記譜（Enter）；打了沒按記錄，按結束也會存
const r6=JSON.parse(await d.ev(`document.querySelectorAll(".bt-toast").forEach(t=>t.remove());enterStartClassMode();${W}900${E}
const left=document.querySelector(".v1529-left");const kids=[...left.children].map(c=>c.id||c.className.split(" ")[0]);const stPrep=${T(".v1529-left #preparedReminder")};
[...document.querySelectorAll("#app button")].find(b=>/儲存並結束課堂/.test(b.innerText)).click();${W}300${E}
const stepT=id=>(document.querySelector('#endClassPrompt .ecq-step[data-step="'+id+'"]')?.textContent||"").replace(/\s+/g," ");
const t0=stepT("mats");
document.querySelector('#endClassPrompt .mat-prep .mat-give').click();${W}300${E}const t1=stepT("mats");const wb=state.classMaterials.find(x=>x.title==="習作第 4 課");
document.getElementById("endClassHomework").value="老鷹之歌吹 3 次";
document.querySelector('#endClassPrompt .mat-type[data-type="score"]').click();${W}200${E}
const i=document.getElementById("ecMatTitle");i.value="小蜜蜂";i.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));${W}300${E}const enterNoAdd=!state.classMaterials.some(x=>x.title==="小蜜蜂")&&document.getElementById("ecMatTitle").value==="小蜜蜂";document.querySelector("#endClassPrompt .ec-mat-go").click();${W}300${E}
const t2=stepT("mats");const hwKept=document.getElementById("endClassHomework").value;const cleared=document.getElementById("ecMatTitle").value;
document.querySelector('#endClassPrompt .mat-type[data-type="workbook"]').click();${W}200${E}
document.getElementById("ecMatTitle").value="習作第 5 課";document.querySelector("#endClassPrompt .ec-go").click();${W}800${E}
const td=state.classMaterials.filter(x=>x.classId===__cid&&x.date===today()).map(x=>x.type+":"+x.title+":"+x.status);
return JSON.stringify({kids,stPrep,t0,t1,wb,t2,hwKept,cleared,enterNoAdd,td,hw:lessonRecord().todayFlow?.homework,closed:!document.getElementById("endClassPrompt"),t:today()})`));
ok("開始上課左邊：上次上課提醒在最上面，下面是印好還沒發",r6.kids[0]==="lastLessonReminder"&&r6.kids[1]==="preparedReminder"&&/習作第 4 課/.test(r6.stPrep),r6);
ok("下課提醒：「📚 今天發了什麼？」列出印好還沒發、可以直接記",/今天發了什麼？/.test(r6.t0)&&/印好還沒發/.test(r6.t0)&&/習作第 4 課/.test(r6.t0)&&/＋ 記錄/.test(r6.t0)&&/記錄＋照片/.test(r6.t0),r6);
ok("在下課提醒按「今天發了 ✓」：習作變發下去了、日期今天，視窗裡列在今天發的",r6.wb.status==="given"&&r6.wb.date===r6.t&&!/印好還沒發/.test(r6.t1)&&/習作第 4 課 ?發下去了/.test(r6.t1),r6);
ok("下課提醒裡打譜名按 Enter 不會馬上記，按「＋ 記錄」才記；已經打的回家功課不會不見",r6.enterNoAdd&&/小蜜蜂 ?發下去了/.test(r6.t2)&&r6.hwKept==="老鷹之歌吹 3 次"&&r6.cleared==="",r6);
ok("打了名稱沒按記錄，直接按「儲存並結束課堂」也會存；功課也存",r6.closed&&r6.hw==="老鷹之歌吹 3 次"&&r6.td.includes("score:小蜜蜂:given")&&r6.td.includes("workbook:習作第 5 課:given")&&r6.td.includes("workbook:習作第 4 課:given"),r6);
await d.ev(`try{st1063CloseSummary()}catch(e){}${W}300${E}try{exitStartClassMode()}catch(e){}${W}400${E}document.querySelectorAll(".bt-toast").forEach(t=>t.remove());`);

// 7. 班級進度：每堂紀錄寫學習單張數和說明；只有照片的那天也列出來
const r7=JSON.parse(await d.ev(`state.lessonImages.push({id:"pm_i2",classId:__cid,date:${dayStr(-10)},url:"${PNG}",caption:"指法圖",at:"2"});saveState();
classroomTab="progress";materialScope="all";render();${W}300${E}
const D7=${dayStr(-7)},D10=${dayStr(-10)};const q=x=>document.querySelector('.prog-day[data-date="'+x+'"]');
const d7=(q(D7)?.innerText||"").replace(/\s+/g," ");const d10=q(D10);
const text=classProgressText(__cid,"");return JSON.stringify({d7,d10:(d10?.innerText||"").replace(/\s+/g," "),d10thumb:d10?.querySelectorAll(".prog-thumb").length||0,text,counts:${T(".prog-img-count")}})`));
ok("每堂紀錄：那天寫「📎 其他照片 1 張：節奏學習單」（還沒取名的照片）",/其他照片 1 張：節奏學習單/.test(r7.d7)&&/老鷹之歌/.test(r7.d7),r7);
ok("只拍了照片、沒記譜的那天也列在每堂紀錄（有縮圖）",/指法圖/.test(r7.d10)&&r7.d10thumb===1,r7);
ok("複製文字的每堂紀錄也寫學習單；數字有「其他照片 2 張」",/其他照片 1 張（節奏學習單）/.test(r7.text)&&/其他照片 1 張（指法圖）/.test(r7.text)&&/其他照片 2 張/.test(r7.counts),r7);
await d.ev(`document.querySelector(".prog-add").scrollIntoView({block:"start"})`);await d.shot("pm-progress");

// 8. 深色模式：新加的區塊沒有大塊亮底
await d.ev(`state.classMaterials.push({id:"pm_p",classId:__cid,schoolId:"",termId:classContext.termId,date:today(),type:"score",title:"印好的譜",note:"",status:"prepared",learnedDate:"",at:"9"});saveState();toggleThemeMode();${W}200${E}classroomTab="progress";render();${W}300${E}`);
const r8=JSON.parse(await d.ev(`const bright=el=>{if(!el)return "missing";const m=getComputedStyle(el).backgroundColor.match(/\\d+(\\.\\d+)?/g)||[];const [r,g,b,a]=m.map(Number);const img=getComputedStyle(el).backgroundImage;return (a===undefined||a>0.5)&&(r+g+b)/3>200||/rgb\\((2[0-4]\\d|25[0-5]), (2[0-4]\\d|25[0-5]), (2[0-4]\\d|25[0-5])\\)/.test(img)&&!/var/.test(img)};
const res={};[[".mat-prepared .mat-prep","prep"],["#lessonImagesCard","images"]].forEach(([s,k])=>{const v=bright(document.querySelector(s));if(v)res[k]=v;});if(document.getElementById("preparedReminder"))res.dupOnProgress=true;classroomTab="rollcall";render();${W}300${E}{const v=bright(document.getElementById("preparedReminder"));if(v)res.rem=v;}
classroomTab="notes";render();${W}300${E}const v=bright(document.getElementById("lessonProgressStrip"));if(v)res.strip=v;return JSON.stringify(res)`));
ok("深色模式：印好還沒發、照片區、提醒（點名頁）、課程紀錄摘要都沒有大塊亮底；班級進度頁不重複顯示上方的「印好還沒發」提醒",Object.keys(r8).length===0,r8);
await d.ev(`classroomTab="progress";render();${W}300${E}document.querySelector(".prog-add").scrollIntoView({block:"start"})`);await d.shot("pm-dark");
await d.ev(`toggleThemeMode();`);

// 8b. 每堂紀錄只顯示最近 3 堂；音樂小老師在最下面一行；照片掛在某一項
const r8b=JSON.parse(await d.ev(`window.uploadImageToImgBB=async f=>"${PNG}#"+f.name;
const cls=findById(state.classes,__cid);[-21,-28].forEach((o,k)=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+o);const dd=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
state.classMaterials.push({id:"old"+k,classId:__cid,schoolId:cls.schoolId,termId:currentAcademicTermId(dd),date:dd,type:"score",title:"更早的譜"+k,note:"",status:"given",learnedDate:"",at:"0"+k});});saveState();
classroomTab="progress";materialScope="all";render();${W}300${E}
const sec=document.querySelector(".prog-days");const shown=[...sec.querySelectorAll(":scope > .prog-timeline > .prog-day")].length;const more=sec.querySelector(".prog-more");const moreTxt=more?.querySelector("summary").innerText;const hidden=more?[...more.querySelectorAll(".prog-day")].length:0;
const last=[...document.querySelectorAll(".progress-wrap > section")].pop();const helperLast=last.classList.contains("prog-helpers");const helperH=last.offsetHeight;
const file=n=>new File([new Uint8Array([137,80,78,71])],n,{type:"image/png"});
const it=[...document.querySelectorAll(".prog-summary .prog-list .mat-item")].find(x=>x.innerText.includes("小蜜蜂"));const mid=it.dataset.mid;
await addMaterialPhotos(mid,[file("p1.png")]);${W}300${E}
const ph=lessonImagesList().filter(x=>x.materialId===mid);const it2=[...document.querySelectorAll(".prog-summary .prog-list .mat-item")].find(x=>x.dataset.mid===mid);
const thumbs=it2?.querySelectorAll(".mat-photo").length||0;const pid=ph[0]?.id;const dayThumb=[...document.querySelectorAll(".prog-days .prog-thumb")].find(b=>(b.getAttribute("onclick")||"").includes(pid));const todayThumb=document.querySelectorAll(".mat-cards .mat-photo").length;dayThumb.click();${W}200${E}const viewer=!!document.getElementById("lessonImageViewer");closeLessonImage();
__alerts.length=0;document.getElementById("materialTitle_score").value="";await addClassMaterialWithPhotos([file("x.png")]);${W}200${E}const noTitle=lessonImagesList().length;
document.querySelector('.mat-card-score .mat-type[data-type="score"]').click();${W}200${E}const ti=document.getElementById("materialTitle_score");ti.value="望春風";ti.dispatchEvent(new Event("input"));
const before=lessonImagesList().length;await addClassMaterialWithPhotos([file("q.png")]);${W}300${E}const nm=state.classMaterials.find(x=>x.title==="望春風");const np=lessonImagesList().filter(x=>x.materialId===nm?.id);
const delId=nm.id;const askQ=[true,false],asked=[];window.confirm=q=>{asked.push(q);return askQ.shift()};deleteClassMaterial(delId);${W}300${E}const kept=lessonImagesList().find(x=>x.id===np[0]?.id);
const t2=document.getElementById("materialTitle_score");t2.value="記錯日期";t2.dispatchEvent(new Event("input"));await addClassMaterialWithPhotos([file("w1.png"),file("w2.png")]);${W}300${E}
const wm=state.classMaterials.find(x=>x.title==="記錯日期");const wn=lessonImagesList().length;askQ.push(true,true);deleteClassMaterial(wm.id);${W}300${E}
const dropped={gone:!state.classMaterials.some(x=>x.id===wm.id),photos:wn-lessonImagesList().length,left:lessonImagesList().some(x=>x.materialId===wm.id)};window.confirm=()=>true;
return JSON.stringify({shown,moreTxt,hidden,helperLast,helperH,ph:ph.map(x=>({cap:x.caption,date:x.date})),thumbs,dayThumb:!!dayThumb,todayThumb,viewer,noTitle,before,nm:nm&&{st:nm.status,date:nm.date},np:np.map(x=>x.caption),kept:kept&&!kept.materialId,asked,dropped,t:today()})`));
ok("每堂紀錄只顯示最近 3 堂，其他收在「看全部（還有 N 堂）」",r8b.shown===3&&/看全部（還有 2 堂）/.test(r8b.moreTxt)&&r8b.hidden===2,r8b);
ok("音樂小老師在最下面，只佔一小塊",r8b.helperLast&&r8b.helperH<120,r8b);
ok("「⋯ → 📷 加照片」：照片掛在那一項（說明是名稱、日期是那堂）；曲目清單裡不放照片，照片在「每堂紀錄」那天，點了放大",r8b.ph.length===1&&r8b.ph[0].cap==="小蜜蜂"&&r8b.thumbs===0&&r8b.dayThumb&&r8b.viewer,r8b);
ok("記錄時按「📷」：沒寫名稱先提醒、不上傳；寫了名稱就記一筆並掛上照片",r8b.noTitle===r8b.before&&r8b.nm&&r8b.nm.st==="given"&&r8b.nm.date===r8b.t&&r8b.np.join()==="望春風",r8b);
ok("刪掉有照片的一項：再問一次要不要一起刪照片；選取消＝照片留著（變成那天還沒取名的照片）",r8b.kept&&r8b.asked.length===4&&/刪除「望春風」/.test(r8b.asked[0])&&/有 1 張照片，要一起刪掉嗎/.test(r8b.asked[1])&&/還沒取名的照片/.test(r8b.asked[1]),r8b);
ok("選確定＝紀錄和它的照片一起刪掉（日期記錯重記時，不會留下舊日期的照片）",r8b.dropped.gone&&r8b.dropped.photos===2&&!r8b.dropped.left,r8b.dropped);

// 9. iPad 直立：不超出畫面
const p=await device("new.html",{w:820,h:1180});
const r9=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}300${E}const cid=classContext.classId;state.classMaterials=[{id:"q1",classId:cid,schoolId:"",termId:classContext.termId,date:today(),type:"score",title:"印好的很長很長的譜名稱第一首",note:"第 1-4 行",status:"prepared",learnedDate:"",at:"1"}];saveState();
document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="progress";render();${W}300${E}const w1=document.documentElement.scrollWidth>innerWidth+1;
classroomTab="notes";render();${W}300${E}const w2=document.documentElement.scrollWidth>innerWidth+1;
enterStartClassMode();${W}900${E}[...document.querySelectorAll("#app button")].find(b=>/儲存並結束課堂/.test(b.innerText)).click();${W}300${E}const w3=document.documentElement.scrollWidth>innerWidth+1;const mr=document.querySelector("#endClassPrompt .bt-modal").getBoundingClientRect();
return JSON.stringify({w1,w2,w3,fit:mr.right<=innerWidth+1&&mr.left>=-1})`));
ok("iPad 直立：班級進度、課程紀錄、下課提醒都不超出畫面",!r9.w1&&!r9.w2&&!r9.w3&&r9.fit,r9);
await p.shot("pm-ipad-end");

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
