import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},170000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-09
   1. 開始上課學生面板按鍵：資料多（4000 筆成長日誌）也不卡——以前每按一下，防重複的程式把每筆跟前面全部比一次，要卡十幾秒
      防重複結果不變：3.5 秒內同一筆重複的刪掉，隔久的、不同的留著
   2. 面板裡加點數＝外面點名操作的點數，同一個數字
   3. 課程紀錄：照片分「學習單照片」和「譜／習作那一項的照片」，張數分開算；學習單照片可以改歸到今天的某一項 */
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
classroomTab="progress";render();${W}300${E}
const t=document.getElementById("materialTitle");t.value="一番星";t.dispatchEvent(new Event("input"));t.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));${W}300${E}
const enterAdded=state.classMaterials.length;document.querySelector(".mat-add").click();${W}300${E}const m=state.classMaterials[0];
state.lessonImages.push({id:"sh1",classId:cid,schoolId:sch,date:today(),url:"${PNG}",caption:"節奏學習單",at:"1"},{id:"sc1",classId:cid,schoolId:sch,date:today(),url:"${PNG}#2",caption:"一番星",at:"2",materialId:m.id},{id:"sh2",classId:cid,schoolId:sch,date:today(),url:"${PNG}#3",caption:"線上音學習",at:"3"});saveState();render();${W}300${E}
const head=document.querySelector("#lessonImagesCard h3").innerText;const sheetN=document.querySelectorAll("#lessonImagesCard .lesson-image-item").length;
const rowPhotos=document.querySelectorAll('.mat-today .mat-item[data-mid="'+m.id+'"] .mat-photo').length;const quick=!!document.querySelector('.mat-today .mat-item[data-mid="'+m.id+'"] .mat-photo-quick input[type=file]');
const sel=document.querySelectorAll("#lessonImagesCard .lesson-image-assign")[1];const opts=[...sel.options].map(o=>o.text);sel.value=m.id;sel.dispatchEvent(new Event("change"));${W}400${E}
const head2=document.querySelector("#lessonImagesCard h3").innerText;const rowPhotos2=document.querySelectorAll('.mat-today .mat-item[data-mid="'+m.id+'"] .mat-photo').length;
const cnt=[...document.querySelectorAll(".prog-img-count")].map(x=>x.innerText).join("|");const strip=lessonProgressStripHtml().replace(/<[^>]+>/g,"");
return JSON.stringify({enterAdded,head,sheetN,rowPhotos,quick,opts,head2,rowPhotos2,cnt,strip,moved:state.lessonImages.find(x=>x.id==="sh2").materialId===m.id})`));
ok("名稱欄按 Enter 不會馬上記（來得及加照片），按「＋ 記錄」才記",r3.enterAdded===0&&r3.rowPhotos>=0,r3);
ok("學習單照片只算沒掛在譜上的（2 張）；譜的照片跟「一番星」放一起，旁邊有 📷 可以再加",/今天 2 張/.test(r3.head)&&r3.sheetN===2&&r3.rowPhotos===1&&r3.quick,r3);
ok("學習單照片可以改歸到今天的「一番星」：學習單變 1 張、一番星變 2 張",r3.opts.some(o=>/一番星/.test(o))&&r3.moved&&/今天 1 張/.test(r3.head2)&&r3.rowPhotos2===2,r3);
ok("每堂紀錄、課程紀錄摘要的張數分開寫：學習單照片 1 張、譜／習作照片 2 張",/學習單照片 1 張/.test(r3.cnt)&&/譜／習作照片 2 張/.test(r3.cnt)&&/一番星（📷2）/.test(r3.strip)&&/學習單照片 1 張/.test(r3.strip),r3);
console.log("errs",d.errs,"fails",fail);done(fail?1:0);
