import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},170000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-09
   1. 開始上課學生面板按鍵：資料多（4000 筆成長日誌）也不卡——以前每按一下，防重複的程式把每筆跟前面全部比一次，要卡十幾秒
      防重複結果不變：3.5 秒內同一筆重複的刪掉，隔久的、不同的留著
   2. 面板裡加點數＝外面點名操作的點數，同一個數字
   3. 課程紀錄：今天發了什麼分成兩張卡片（譜／曲目｜學習單／習作），學習單跟譜一樣有名稱、狀態、照片；照片張數依種類分開算；曲目清單上方統計教過的歌曲 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const d=await device("new.html",{w:1180,h:820});
await d.send("Emulation.setCPUThrottlingRate",{rate:4});
const r1=JSON.parse(await d.ev(`hideDeviceLockWarning?.();${W}300${E}
const cid=classContext.classId;const ids=studentsByClass(cid).map(s=>s.id);const T=["共鳴魔法","時間魔法","風之魔法","定心魔法","符文魔法"];
const t0=Date.now()-864e5*400;
for(let k=0;k<4000;k++)state.growthLogs.push({id:"g"+k,studentId:ids[k%ids.length],classId:cid,type:T[k%5],xp:10,feedback:"評語"+k,date:new Date(t0+k*36e5).toISOString()});
const dupBase=state.growthLogs[100];state.growthLogs.push({...dupBase,id:"dup1",date:new Date(Date.parse(dupBase.date)+1000).toISOString()});
state.growthLogs.push({...dupBase,id:"far1",date:new Date(Date.parse(dupBase.date)+60000).toISOString()});
const n0=state.growthLogs.length;const ta=performance.now();window.__dedupeGrowthLogs("test");const dedupeMs=performance.now()-ta;
const left=state.growthLogs.map(l=>l.id);saveState();
return JSON.stringify({n0,n1:left.length,dupGone:!left.includes("dup1"),farKept:left.includes("far1"),baseKept:left.includes(dupBase.id),dedupeMs:Math.round(dedupeMs)})`));
ok("防重複：3.5 秒內同一筆重複的刪掉，隔一分鐘的、原本那筆都留著，其他 4000 筆不動",r1.n1===r1.n0-1&&r1.dupGone&&r1.farKept&&r1.baseKept,r1);
ok("防重複檢查 4000 筆成長日誌在 iPad 等級的速度下 300ms 內做完（以前要十幾秒）",r1.dedupeMs<300,r1);
const r2=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}enterStartClassMode();${W}1500${E}
const card=document.querySelector('[data-v1529-card]');const sid=card.dataset.studentId;card.click();${W}1500${E}
const lt=[];const po=new PerformanceObserver(l=>l.getEntries().forEach(e=>lt.push(Math.round(e.duration))));po.observe({type:"longtask"});
const sheet=()=>document.querySelector(".v1529-sheet");const B=l=>[...sheet().querySelectorAll("button")].find(x=>x.innerText.trim()===l||x.innerText.includes(l));
const p0=st106Points(sid);B("+3 點").click();${W}1500${E}const shown=sheet().innerText.match(/點數\\s*(\\d+)/)?.[1];const small=document.querySelector('[data-v1529-card][data-student-id="'+sid+'"]').innerText.match(/🎁\\s*(\\d+)/)?.[1];
const x0=st111AbilityScores(sid).focus;B("Do 定心魔法 +10").click();${W}1500${E}const x1=st111AbilityScores(sid).focus;
sheet().querySelector(".st140-chip").click();${W}2000${E}po.disconnect();
exitStartClassMode();${W}600${E}classroomTab="rollcall";render();${W}400${E}
const rc=[...document.querySelectorAll("#classroomBody .card,#classroomBody article,#classroomBody .rc-card")].find(a=>a.querySelector('.st140-feedback-panel[data-student-id="'+sid+'"]'));
return JSON.stringify({p0,p1:st106Points(sid),shown,small,rcPts:rc?.innerText.match(/(\\d+) 點/)?.[1],xp:x1-x0,maxTask:Math.max(0,...lt),lt})`));
ok("面板裡按 +3 點：學生資料、小卡、外面點名操作都是同一個新數字",r2.p1===r2.p0+3&&Number(r2.shown)===r2.p1&&Number(r2.small)===r2.p1&&Number(r2.rcPts)===r2.p1,r2);
ok("資料多時按 +3 點、魔法 XP、快捷評語都不卡（主執行緒沒有超過 1.5 秒的停頓；以前每下 16 秒）",r2.xp===10&&r2.maxTask<1500,r2);
await d.send("Emulation.setCPUThrottlingRate",{rate:1});
const r3=JSON.parse(await d.ev(`window.confirm=()=>true;const cid=classContext.classId;const sch=findById(state.classes,cid).schoolId;state.classMaterials=[];state.lessonImages=[];saveState();
window.uploadImageToImgBB=async f=>"${PNG}#"+f.name;const file=n=>new File([new Uint8Array([137,80,78,71])],n,{type:"image/png"});
classroomTab="progress";render();${W}300${E}
const cards=[...document.querySelectorAll(".prog-add .mat-card")].map(c=>c.querySelector(".mat-card-head").innerText.replace(/\\s+/g," ").trim());
const typesIn=k=>[...document.querySelectorAll(".mat-card-"+k+" .mat-type")].map(b=>b.dataset.type).join(",");
const T=(k,v)=>{const i=document.getElementById("materialTitle_"+k);i.value=v;i.dispatchEvent(new Event("input"));return i;};
const t=T("score","一番星");t.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));${W}300${E}
const enterAdded=state.classMaterials.length;
T("sheet","節奏");document.querySelector(".mat-card-score .mat-add").click();${W}300${E}
const keptOther=[document.getElementById("materialTitle_sheet").value];
await addClassMaterialWithPhotos([file("s1.png"),file("s2.png")],"sheet");${W}300${E}
const sheet=state.classMaterials.find(m=>m.type==="sheet");const score=state.classMaterials.find(m=>m.type==="score");
state.lessonImages.push({id:"sc1",classId:cid,schoolId:sch,date:today(),url:"${PNG}#sc",caption:"一番星",at:"9",materialId:score.id},{id:"lo1",classId:cid,schoolId:sch,date:today(),url:"${PNG}#lo",caption:"線上音學習",at:"9z"});saveState();render();${W}300${E}
const inCard=(k,mid)=>document.querySelectorAll('.mat-card-'+k+' .mat-item[data-mid="'+mid+'"] .mat-photo').length;
const r={cards,scoreTypes:typesIn("score"),sheetTypes:typesIn("sheet"),enterAdded,keptOther,sheet:sheet&&{title:sheet.title,status:sheet.status},sheetPhotos:inCard("sheet",sheet?.id),scorePhotos:inCard("score",score.id),
 quick:!!document.querySelector('.mat-card-score .mat-item .mat-photo-quick input[type=file]'),loose:document.querySelectorAll(".mat-card-sheet #lessonImagesCard .lesson-image-item").length,
 filters:[...document.querySelectorAll(".prog-filter")].map(b=>b.innerText.replace(/\\s+/g," ").trim()).join("|"),
 cnt:[...document.querySelectorAll(".prog-img-count")].map(x=>x.innerText).join("|"),strip:lessonProgressStripHtml().replace(/<[^>]+>/g,""),text:classProgressText(cid,classContext.termId)};
const sel=document.querySelector("#lessonImagesCard .lesson-image-assign");r.opts=[...sel.options].map(o=>o.text);sel.value="__sheet";sel.dispatchEvent(new Event("change"));${W}400${E}
const ns=state.classMaterials.find(m=>m.title==="線上音學習");r.newSheet=ns&&{type:ns.type,status:ns.status,photo:state.lessonImages.find(x=>x.id==="lo1").materialId===ns.id,inCard:inCard("sheet",ns.id)};r.looseAfter=document.querySelectorAll("#lessonImagesCard .lesson-image-item").length;
r.miniBtn=/只存照片/.test(document.getElementById("lessonImagesCard").innerText);
/* 下課提醒：打了名稱按 📷 → 記這一份並掛照片 */
endClassPrompt();${W}300${E}r.ec=!!document.getElementById("endClassPrompt");
if(r.ec){document.querySelector('#endClassPrompt .mat-type[data-type="sheet"]').click();${W}200${E}const ei=document.getElementById("ecMatTitle");ei.value="指法圖";await ecAddWithPhotos([file("e.png")]);${W}300${E}
const em=state.classMaterials.find(m=>m.title==="指法圖");r.ecSheet=em&&{type:em.type,photo:state.lessonImages.some(x=>x.materialId===em.id)};closeEndClassPrompt();}
return JSON.stringify(r)`));
ok("「今天發了什麼」分成兩張卡片：🎼 譜／曲目（譜、曲目／技巧）｜📄 學習單／習作（學習單、習作、其他）",JSON.stringify(r3.cards.map(c=>c.replace(/今天.*/,"").trim()))===JSON.stringify(["🎼 譜／曲目","📄 學習單／習作"])&&r3.scoreTypes==="score,song"&&r3.sheetTypes==="sheet,workbook,other",r3);
ok("名稱欄按 Enter 不會馬上記（來得及加照片）；在譜那張按「＋ 記錄」，另一張打到一半的字還在",r3.enterAdded===0&&JSON.stringify(r3.keptOther)===JSON.stringify(["節奏"]),r3);
ok("學習單跟譜一樣：有名稱、預設「發下去了」，「📷 記錄＋照片」的 2 張照片跟著那份學習單；譜的照片在譜那張卡片，旁邊有 📷 可以再加",r3.sheet?.title==="節奏"&&r3.sheet.status==="given"&&r3.sheetPhotos===2&&r3.scorePhotos===1&&r3.quick,r3);
ok("曲目清單有「📄 學習單／習作」篩選；複製文字有「發過的學習單（1）」",/📄 學習單／習作 1/.test(r3.filters)&&/發過的學習單（1）：節奏/.test(r3.text),r3);
ok("張數分開寫：每堂紀錄「🎼 譜照片 1 張｜📄 學習單照片 2 張｜📎 其他照片 1 張」；課程紀錄摘要「一番星（📷1）、節奏（📷2）」",/譜照片 1 張/.test(r3.cnt)&&/學習單照片 2 張/.test(r3.cnt)&&/其他照片 1 張/.test(r3.cnt)&&/一番星（📷1）/.test(r3.strip)&&/節奏（📷2）/.test(r3.strip)&&/其他照片 1 張/.test(r3.strip),r3);
ok("還沒取名的照片在學習單卡片裡，選「一份新的學習單」→ 用說明當名稱變成一份學習單（發下去了），照片跟著它",r3.loose===1&&r3.opts.some(o=>/新的學習單/.test(o))&&r3.opts.some(o=>/一番星/.test(o))&&r3.newSheet?.type==="sheet"&&r3.newSheet.status==="given"&&r3.newSheet.photo&&r3.newSheet.inCard===1&&r3.looseAfter===0&&r3.miniBtn,r3);
ok("下課提醒：選學習單、打名稱再按 📷 → 記一份學習單並掛上照片",r3.ec&&r3.ecSheet?.type==="sheet"&&r3.ecSheet.photo,r3);
/* 教過的歌曲：同一首（名稱大小寫、空白不同）在不同天教，算一首、記 2 堂；學習單／習作不算歌曲；印好還沒發不算 */
const r4=JSON.parse(await d.ev(`const cid=classContext.classId;const sch=findById(state.classes,cid).schoolId;const tid=classContext.termId;
const add=(type,title,date,status)=>state.classMaterials.push({id:"t"+Math.random(),classId:cid,schoolId:sch,termId:tid,date,type,title,note:"",status,at:date+title});
const d0=today(),d1=new Date(Date.now()-7*864e5).toISOString().slice(0,10);
state.classMaterials=[];add("score","一番星",d1,"given");add("song","一番 星",d0,"learned");add("song","長音",d0,"practice");add("sheet","節奏",d0,"given");add("workbook","習作第 1 課",d0,"given");add("score","還沒發的譜",d0,"prepared");
saveState();classroomTab="progress";render();${W}300${E}
const t=classSongTally(cid,tid);const head=document.querySelector(".prog-summary .song-tally-head")?.innerText.replace(/\\s+/g," ").trim();
const chips=[...document.querySelectorAll(".prog-summary .song-chip")].map(x=>x.innerText.replace(/\\s+/g," ").trim());
return JSON.stringify({t:t.map(x=>x.title+":"+x.dates.length+":"+x.learned),head,chips})`));
ok("教過的歌曲：同名（空白不同）算同一首、記 2 堂、有一次學會就算學會；學習單、習作、印好還沒發不算",r4.t.join("|")==="一番星:2:true|長音:1:false"&&/教過的歌曲 2 首/.test(r4.head)&&/學會 1 首/.test(r4.head)&&/✅ 一番星/.test(r4.chips[0])&&/2 堂/.test(r4.chips[0]),r4);
console.log("errs",d.errs,"fails",fail);done(fail?1:0);
