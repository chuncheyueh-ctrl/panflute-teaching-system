import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 學習單與照片（2026-12-03 起併進「📚 班級進度」，課程紀錄頁只留一行摘要＋按鈕）
   - 每堂課（班級＋日期）可以拍照／選圖片，加說明；點縮圖放大
   - 換一天：「📅 每堂紀錄」看得到這個班之前的學習單與照片（日期＋說明）
   - 上傳雲端後另一台看得到；刪除前先問；以前那堂的照片放大後也能刪；沒網路不上傳；上傳失敗會說哪張
   - PDF：每頁轉圖片（pdf.js 由 cdnjs 載入），說明預填「檔名 第N頁」，最多 10 頁
   - 不連外部圖床：測試把 uploadImageToImgBB 換成假的 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const stub=`window.__uploads=[];window.uploadImageToImgBB=async(f,max,q)=>{__uploads.push({name:f.name,max});${W}50${E}if(/bad/.test(f.name))throw new Error("壞掉");return "${PNG}#"+f.name;};`;
const file=n=>`new File([new Uint8Array([137,80,78,71])],"${n}",{type:"image/png"})`;
const notes=`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="progress";render();${W}500${E}`;
const notesTab=`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="notes";render();${W}500${E}`;
const card=`(document.getElementById("lessonImagesCard")?.innerText||"").replace(/\\s+/g," ")`;
const d=await device("new.html",{w:1180,h:820});

// 1. 課程紀錄頁最上方：一行「今天發了什麼」＋按鈕；按了到「班級進度」，學習單與照片在「今天發了什麼」那一區
const r1=JSON.parse(await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${stub}
await firebaseUploadAll(true,true);${W}300${E}classContext.date=today();${notesTab}
const strip=document.getElementById("lessonProgressStrip");const first=document.querySelector(".lesson-core-card");
const r={noCard:!document.getElementById("lessonImagesCard"),strip:(strip?.innerText||"").replace(/\s+/g," "),four:document.querySelectorAll(".lesson-core-card").length,
 top:!!(strip&&first&&(strip.compareDocumentPosition(first)&Node.DOCUMENT_POSITION_FOLLOWING)),sh:strip?.offsetHeight||0};
strip.querySelector(".lps-go").click();${W}500${E}
const c=document.getElementById("lessonImagesCard");r.tab=classroomTab;r.inAdd=!!c?.closest(".prog-add");r.inSheet=!!c?.closest(".mat-card-sheet");r.t=${card};r.accept=c?.querySelector("input[type=file]")?.accept;r.h=c?.offsetHeight||0;
const cr=c?.getBoundingClientRect();r.seen=!!cr&&cr.bottom>0&&cr.top<innerHeight;return JSON.stringify(r)`));
ok("課程紀錄最上方是一行「📚 今天發了什麼」（在四格前面、不佔大位置），原本四格還在，不再有大張照片卡",r1.noCard&&r1.top&&r1.sh<140&&/今天發了什麼/.test(r1.strip)&&/還沒記/.test(r1.strip)&&r1.four===4,r1);
ok("按「去記錄／拍學習單」：到班級進度，「📄 學習單」卡片裡有「＋ 只存照片（之後再取名）」、看得到；沒照片時不佔大位置",r1.tab==="progress"&&r1.inAdd&&r1.seen&&r1.h<200&&r1.inSheet&&/只存照片（之後再取名）/.test(r1.t)&&r1.accept==="image/*,application/pdf,.pdf",r1);

// 2. 選 3 張，其中 1 張失敗：成功的加進來，失敗的說是哪張；游標停在最後一張的說明
const r2=JSON.parse(await d.ev(`__alerts.length=0;await addLessonImages([${file("a.png")},${file("bad.png")},${file("b.png")}]);${W}200${E}
const imgs=lessonImagesFor(classContext.classId,today());const caps=document.querySelectorAll("#lessonImagesCard .lesson-image-caption");
return JSON.stringify({head:document.querySelector("#lessonImagesCard .lesson-loose-title")?.innerText||"",n:imgs.length,max:__uploads.map(u=>u.max),alert:__alerts.join("|"),focus:document.activeElement===caps[caps.length-1],thumbs:document.querySelectorAll("#lessonImagesCard .lesson-image-grid .lesson-image").length,dirty:syncStatus.dirty,bar:(document.querySelector(".sync-status,#syncStatusBar,.sync-bar")?.innerText||document.body.innerText).includes("學生照片"),date:imgs[0]?.date,cls:imgs[0]?.classId===classContext.classId})`));
ok("成功的 2 張加入這堂課，用 1600px 上傳；標題顯示「還沒取名的照片 2 張」",/還沒取名的照片\s*2 張/.test(r2.head)&&r2.n===2&&r2.thumbs===2&&r2.max.every(m=>m===1600)&&r2.cls,r2);
ok("失敗的那張會說「bad.png」沒有上傳成功",/1 個沒有上傳成功：bad\.png/.test(r2.alert),r2);
ok("加入後游標停在說明欄；算成要上傳的修改",r2.focus&&r2.dirty,r2);
ok("同步列寫「課堂照片」，不是「學生照片」",!r2.bar,r2);

// 3. 寫說明、點縮圖放大
const r3=JSON.parse(await d.ev(`const caps=document.querySelectorAll("#lessonImagesCard .lesson-image-caption");caps[0].value="節奏學習單 第3張";caps[0].dispatchEvent(new Event("input",{bubbles:true}));${W}700${E}
document.querySelector("#lessonImagesCard .lesson-image-open").click();${W}200${E}const v=document.getElementById("lessonImageViewer");
const r={cap:lessonImagesFor(classContext.classId,today())[0].caption,viewer:v?.innerText.replace(/\\s+/g," ")||"",img:!!v?.querySelector("img")};
[...v.querySelectorAll("button")].find(b=>/關閉/.test(b.innerText)).click();${W}100${E}r.closed=!document.getElementById("lessonImageViewer");return JSON.stringify(r)`));
ok("寫說明會存起來",r3.cap==="節奏學習單 第3張",r3);
ok("點縮圖放大，上方寫班級、日期、說明；可以關閉",r3.img&&/節奏學習單 第3張/.test(r3.viewer)&&r3.closed,r3);
await d.ev(`document.getElementById("lessonImagesCard").scrollIntoView({block:"start"})`);
await d.shot("li-today");

// 4. 下個禮拜：上方自動出現「上次上課」提醒（學習單縮圖＋回家功課）；班級進度的「每堂紀錄」有上次的學習單（張數、說明、縮圖）
const setDate=off=>`{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+${off});const nd=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
const di=document.querySelector('#app input[type=date]');di.value=nd;di.dispatchEvent(new Event("change",{bubbles:true}));}${W}500${E}`;
const banner=`(document.getElementById("lastLessonReminder")?.innerText||"").replace(/\\s+/g," ")`;
const r4=JSON.parse(await d.ev(`document.activeElement?.blur();const noneToday=!document.getElementById("lastLessonReminder");
const rec=lessonRecord();rec.todayFlow=rec.todayFlow||{};rec.todayFlow.homework="長音4拍每天3次";rec.todayFlow.reminder="";saveState();
${setDate(7)}
const last=document.querySelector('.prog-day[data-date="'+today()+'"]');const b=document.getElementById("lastLessonReminder");
const tabs=document.querySelector(".classroom-tabs");scrollTo(0,0);const br=b?.getBoundingClientRect();
return JSON.stringify({noneToday,t:${card},lastHead:(last?.innerText||"").replace(/\s+/g," "),lastN:last?.querySelectorAll(".prog-thumb").length||0,lastShown:!!last&&last.offsetHeight>0&&!last.closest("details"),
cap:(last?.querySelector(".prog-day-imgcap")?.innerText||""),old:!!document.querySelector(".lesson-image-earlier"),more:!!document.querySelector("#lessonImagesCard .lesson-image-more"),
b:${banner},bThumbs:b?.querySelectorAll(".llr-thumb").length||0,before:!!(b&&tabs&&(b.compareDocumentPosition(tabs)&Node.DOCUMENT_POSITION_FOLLOWING)),seen:!!br&&br.top>=0&&br.top<innerHeight-100})`));
ok("這堂課（第一次發）不會出現「上次上課」提醒",r4.noneToday,r4);
ok("下個禮拜：上方自動出現「🔔 上次上課（7 天前）」，有 2 張照片縮圖和回家功課",/上次上課（\d+\/\d+，7 天前）/.test(r4.b)&&/其他照片 2 張/.test(r4.b)&&r4.bThumbs===2&&/長音4拍每天3次/.test(r4.b)&&/節奏學習單 第3張/.test(r4.b)&&!/提醒事項/.test(r4.b),r4);
ok("提醒在分頁上方、一進來就看得到",r4.before&&r4.seen,r4);
ok("「每堂紀錄」直接看得到上次那天的學習單（2 張縮圖），不用點；今天的照片區還沒有照片，並說以前的在每堂紀錄",r4.lastShown&&r4.lastN===2&&/其他照片 2 張/.test(r4.lastHead)&&/只存照片/.test(r4.t)&&/以前的照片在「📅 每堂紀錄」/.test(r4.t)&&r4.more&&!r4.old,r4);
ok("上次的學習單有說明（文字寫在每堂紀錄裡）",r4.cap.includes("節奏學習單 第3張"),r4);
await d.ev(`scrollTo(0,0)`);
await d.shot("li-remind");

const r4b=JSON.parse(await d.ev(`classroomTab="rollcall";render();${W}300${E}const onRoll=!!document.getElementById("lastLessonReminder");
document.querySelector("#lastLessonReminder .llr-thumb").click();${W}200${E}const viewer=!!document.getElementById("lessonImageViewer");closeLessonImage();
syncStatus.dirty=false;const btn=document.querySelector("#lastLessonReminder .llr-ok").innerText;document.querySelector("#lastLessonReminder .llr-ok").click();${W}100${E}
const gone=!document.getElementById("lastLessonReminder");const dirty=syncStatus.dirty;
render();${W}300${E}const stayGone=!document.getElementById("lastLessonReminder");
${setDate(14)}const next=!document.getElementById("lastLessonReminder");
return JSON.stringify({onRoll,viewer,btn,gone,dirty,stayGone,next,done:state.lessonReminderDone})`));
ok("點名操作分頁也看得到提醒；點縮圖可以放大",r4b.onRoll&&r4b.viewer,r4b);
ok("按「✓ 已檢查」就收起來，重畫也不會再出現；算成要上傳的修改",/已檢查/.test(r4b.btn)&&r4b.gone&&r4b.stayGone&&r4b.dirty&&Array.isArray(r4b.done)&&r4b.done.length===1,r4b);
ok("按過之後，再下一堂（中間沒有上課）也不會再跳同一份",r4b.next,r4b);

// 4c. 沒按「已檢查」、中間上了一堂沒發新東西 → 不往前翻舊的
const r4c=JSON.parse(await d.ev(`classroomTab="progress";state.lessonReminderDone=[];const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+7);const d7=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
const sid=studentsByClass(classContext.classId)[0].id;state.attendance.push({id:"att_t7",studentId:sid,classId:classContext.classId,date:d7,status:"present"});render();${W}300${E}
const skip=!document.getElementById("lastLessonReminder");const card7=document.querySelector('.prog-day[data-date="'+today()+'"]')?.querySelectorAll(".prog-thumb").length||0;
state.attendance=state.attendance.filter(a=>a.id!=="att_t7");render();${W}300${E}const back=${banner};
${setDate(7)}const at7=${banner};
enterStartClassMode();${W}900${E}const sb=document.querySelector(".v1529-left #lastLessonReminder");const st=(sb?.innerText||"").replace(/\\s+/g," ");
const stFirst=document.querySelector(".v1529-left")?.firstElementChild?.id;const stThumbs=sb?.querySelectorAll(".llr-thumb").length||0;
sb?.querySelector(".llr-ok").click();${W}100${E}const stGone=!document.getElementById("lastLessonReminder");renderStartClassMode();${W}300${E}const stStay=!document.getElementById("lastLessonReminder");
exitStartClassMode();${W}400${E}classroomTab="progress";render();${W}300${E}const clsGone=!document.getElementById("lastLessonReminder");
return JSON.stringify({skip,card7,back,at7,st,stFirst,stThumbs,stGone,stStay,clsGone,done:state.lessonReminderDone.length})`));
ok("沒按、中間上了一堂（有點名、沒發新學習單）：不再提醒更早那份",r4c.skip,r4c);
ok("「每堂紀錄」還是安靜地顯示最早那天（14 天前）的學習單",r4c.card7===2,r4c);
ok("直接按「開始上課」：左邊最上面也有上次上課提醒（學習單縮圖、回家功課）",r4c.stFirst==="lastLessonReminder"&&r4c.stThumbs===2&&/7 天前/.test(r4c.st)&&/長音4拍每天3次/.test(r4c.st),r4c);
ok("在開始上課按「已檢查」：收起來，回到上課介面也不會再跳",r4c.stGone&&r4c.stStay&&r4c.clsGone&&r4c.done===1,r4c);
ok("中間那堂沒上課（沒點名）：還是提醒上一堂發的",/14 天前/.test(r4c.back)&&/其他照片 2 張/.test(r4c.back),r4c);

// 5. 上傳雲端 → 另一台讀取後看得到
await d.ev(`const di=document.querySelector('#app input[type=date]');di.value=today();di.dispatchEvent(new Event("change",{bubbles:true}));${W}400${E}await firebaseUploadAll(true,true);${W}400${E}`);
const p=await device("new.html",{w:820,h:1180});
const r5=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}500${E}await firebaseDownloadAll();${W}800${E}classContext.date=today();${notes}
return JSON.stringify({n:document.querySelectorAll("#lessonImagesCard .lesson-image-grid .lesson-image").length,cap:[...document.querySelectorAll("#lessonImagesCard .lesson-image-caption")].map(i=>i.value),wide:document.documentElement.scrollWidth>innerWidth+1})`));
ok("另一台（iPad）讀取雲端後看得到照片和說明",r5.n===2&&r5.cap.includes("節奏學習單 第3張"),r5);
const r5b=JSON.parse(await p.ev(`const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+7);classContext.date=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");render();${W}400${E}
const hidden=!document.getElementById("lastLessonReminder");state.lessonReminderDone=[];render();${W}300${E}const shows=!!document.getElementById("lastLessonReminder");
await firebaseDownloadAll();${W}800${E}classContext.date=today();render();${W}300${E}return JSON.stringify({hidden,shows})`));
ok("在電腦按了「已檢查」，iPad 讀取雲端後也不會跳（沒按的話會跳）",r5b.hidden&&r5b.shows,r5b);
ok("iPad 直立不超出畫面",!r5.wide,r5);
await p.ev(`document.getElementById("lessonImagesCard").scrollIntoView({block:"start"})`);
await p.shot("li-ipad");

// 6. 刪除先問；沒網路不上傳
const r6=JSON.parse(await d.ev(`__confirms.length=0;window.__confirmAnswer=false;document.querySelector("#lessonImagesCard .lesson-image-del").click();${W}200${E}const kept=lessonImagesFor(classContext.classId,today()).length;
window.__confirmAnswer=true;document.querySelector("#lessonImagesCard .lesson-image-del").click();${W}200${E}const after=lessonImagesFor(classContext.classId,today()).length;
__alerts.length=0;__uploads.length=0;Object.defineProperty(navigator,"onLine",{configurable:true,get:()=>false});await addLessonImages([${file("c.png")}]);
Object.defineProperty(navigator,"onLine",{configurable:true,get:()=>true});
return JSON.stringify({c:__confirms,kept,after,offline:__alerts.join("|"),calls:__uploads.length})`));
ok("刪除前先問（寫出班級、日期、說明），取消不刪、確定才刪",r6.c.length===2&&/刪除這張照片？\n.+｜\d{4}-\d\d-\d\d｜節奏學習單 第3張/.test(r6.c[0])&&r6.kept===2&&r6.after===1,r6);

// 6b. 以前那堂課的照片：放大後可以刪（2026-12-07）；今天照片的刪除鈕夠大
const r6b=JSON.parse(await d.ev(`const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()-7);const old=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
const cid=classContext.classId;state.lessonImages.push({id:"oldImg1",classId:cid,schoolId:findById(state.classes,cid).schoolId,date:old,url:"${PNG}#old",caption:"上週節奏單",at:new Date().toISOString()});saveState();
classContext.date=today();${notes}document.querySelector("#app details.prog-more")?.setAttribute("open","");
const del=document.querySelector("#lessonImagesCard .lesson-image-del").getBoundingClientRect();
const thumb=document.querySelector('.prog-thumb[onclick="openLessonImage(\\'oldImg1\\')"]');const hadThumb=!!thumb;thumb.click();${W}200${E}
const btn=document.querySelector("#lessonImageViewer .liv-del");const btnText=btn?.innerText;
__confirms.length=0;window.__confirmAnswer=false;btn.click();${W}200${E}const kept=!!findById(state.lessonImages,"oldImg1")&&!!document.getElementById("lessonImageViewer");
window.__confirmAnswer=true;document.querySelector("#lessonImageViewer .liv-del").click();${W}500${E}
return JSON.stringify({delW:Math.round(del.width),delH:Math.round(del.height),hadThumb,btnText,c:__confirms,kept,gone:!findById(state.lessonImages,"oldImg1"),viewer:!!document.getElementById("lessonImageViewer"),
 thumbLeft:!!document.querySelector('[onclick="openLessonImage(\\'oldImg1\\')"]'),today:lessonImagesFor(cid,today()).length,dirty:syncStatus.dirty})`));
ok("今天照片的刪除鈕至少 44px（iPad 好按）",r6b.delW>=44&&r6b.delH>=44,r6b);
ok("以前那堂課的照片：放大後有「🗑 刪除這張」，取消不刪",r6b.hadThumb&&/刪除這張/.test(r6b.btnText)&&r6b.kept&&/上週節奏單/.test(r6b.c[0]),r6b);
ok("確定後刪掉、關閉放大畫面、縮圖消失、今天的照片不受影響、標記要上傳",r6b.gone&&!r6b.viewer&&!r6b.thumbLeft&&r6b.today===1&&r6b.dirty,r6b);
ok("沒網路：提醒要連上網路，不嘗試上傳",/沒有網路/.test(r6.offline)&&r6.calls===0,r6);

// 7. 刪除班級：那班的照片紀錄一起刪
const r7=JSON.parse(await d.ev(`const sch=findById(state.classes,classContext.classId).schoolId;const cid=makeId();state.classes.push({id:cid,schoolId:sch,name:"照片測試班",order:9,active:true});
state.lessonImages.push({id:"x1",classId:cid,schoolId:sch,date:today(),url:"${PNG}",caption:"",at:new Date().toISOString()});saveState();
window.__confirmAnswer=true;deleteClassForever(cid);${W}200${E}return JSON.stringify({left:state.lessonImages.filter(x=>x.classId===cid).length,others:state.lessonImages.length})`));
ok("刪除班級時，那班的照片紀錄一起刪，其他班不受影響",r7.left===0&&r7.others===1,r7);


// 8. PDF：每一頁轉成圖片上傳，說明先填「檔名 第N頁」；超過 10 頁只加前 10 頁並提醒；壞掉的 PDF 會說
/* 在瀏覽器裡做一個 n 頁的小 PDF（每頁一行字） */
const mkpdf=(name,n)=>`(()=>{const o=[];const pages=[];for(let i=0;i<${n};i++)pages.push(3+i*2);
o[1]="<< /Type /Catalog /Pages 2 0 R >>";o[2]="<< /Type /Pages /Kids ["+pages.map(p=>p+" 0 R").join(" ")+"] /Count ${n} >>";
for(let i=0;i<${n};i++){const st="BT /F1 48 Tf 72 700 Td (Worksheet page "+(i+1)+") Tj ET";o[3+i*2]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents "+(4+i*2)+" 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>";o[4+i*2]="<< /Length "+st.length+" >>\\nstream\\n"+st+"\\nendstream";}
let out="%PDF-1.4\\n";const off=[];for(let k=1;k<o.length;k++){off[k]=out.length;out+=k+" 0 obj\\n"+o[k]+"\\nendobj\\n";}
const x=out.length;out+="xref\\n0 "+o.length+"\\n0000000000 65535 f \\n"+off.slice(1).map(v=>String(v).padStart(10,"0")+" 00000 n \\n").join("")+"trailer\\n<< /Size "+o.length+" /Root 1 0 R >>\\nstartxref\\n"+x+"\\n%%EOF";
return new File([out],"${name}",{type:"application/pdf"});})()`;
const r8raw=(await d.ev(`__alerts.length=0;__uploads.length=0;window.__shots=[];const real=uploadImageToImgBB;
window.uploadImageToImgBB=async(f,max)=>{__uploads.push({name:f.name,max,type:f.type});const u=URL.createObjectURL(f);__shots.push(u);return u;};
const before=lessonImagesFor(classContext.classId,today()).length;
await addLessonImages([${mkpdf("節奏學習單.pdf",2)},${mkpdf("單頁.pdf",1)},new File([new Uint8Array([1,2,3])],"壞掉.pdf",{type:"application/pdf"})]);${W}300${E}
const imgs=lessonImagesFor(classContext.classId,today()).slice(before);
const dim=await new Promise(r=>{const im=new Image();im.onload=()=>r([im.naturalWidth,im.naturalHeight]);im.onerror=()=>r(null);im.src=imgs[0]?.url||"";});
/* 確認真的畫出字：取中間偏上的區域有深色像素 */
const ink=!imgs[0]?0:await new Promise(r=>{const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext("2d");x.drawImage(im,0,0);const dd=x.getImageData(0,0,c.width,Math.round(c.height*.25)).data;let k=0;for(let i=0;i<dd.length;i+=4)if(dd[i]<100)k++;r(k)};im.src=imgs[0]?.url||"";});
const t=${card};
return JSON.stringify({caps:imgs.map(i=>i.caption),up:__uploads,alert:__alerts.join("|"),dim,ink,label:t.includes("拍照／選圖片／PDF")})`));if(/^EX/.test(r8raw))console.log(r8raw);const r8=JSON.parse(r8raw);
ok("PDF 每一頁變成一張，說明先填「檔名 第N頁」；單頁 PDF 就是檔名",JSON.stringify(r8.caps)===JSON.stringify(["節奏學習單 第1頁","節奏學習單 第2頁","單頁"]),r8);
ok("PDF 頁面轉成 JPEG 上傳，長邊 1600px，字有畫出來",r8.up.every(u=>u.type==="image/jpeg"&&u.max===1600)&&r8.dim&&Math.max(...r8.dim)===1600&&r8.ink>50,r8);
ok("壞掉的 PDF 會說是哪一個",/1 個沒有上傳成功：壞掉\.pdf/.test(r8.alert),r8);
await d.ev(`document.getElementById("lessonImagesCard").scrollIntoView({block:"start"})`);
await d.shot("li-pdf");
const r9=JSON.parse(await d.ev(`__alerts.length=0;__uploads.length=0;const before=lessonImagesFor(classContext.classId,today()).length;
await addLessonImages([${mkpdf("長講義.pdf",12)}]);${W}200${E}const imgs=lessonImagesFor(classContext.classId,today()).slice(before);
return JSON.stringify({n:imgs.length,last:imgs[imgs.length-1]?.caption,alert:__alerts.join("|")})`));
ok("超過 10 頁只加前 10 頁，並告訴老師",r9.n===10&&r9.last==="長講義 第10頁"&&/「長講義\.pdf」有 12 頁，只加入前 10 頁/.test(r9.alert),r9);

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
