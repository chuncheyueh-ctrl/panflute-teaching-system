import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-05 學生照片、獎品圖、課堂照片存在這台裝置（課堂照片只存最近 60 天）
   ImgBB 忙的時候會回「service unavailable」藍色圖，縮圖就變成那張。
   - 載入成功過的照片存進 Cache Storage，之後先用這台的，不再下載
   - 503、不是圖片、副檔名和格式對不上：不存，先顯示預設圖示，稍後再試
   - 連不上：照舊直接載入網址；換照片後舊的會清掉 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const settings=`${go("settings")}settingsTab="students";window.studentSettingSchoolId=classContext.schoolId;window.studentSettingClassId=classContext.classId;render();${W}300${E}`;

// 假的 ImgBB：mode 控制回什麼，記下每個網址被要了幾次
let JPG=null, PNG=null, mode="ok"; const hits={};
const ibb=url=>{hits[url]=(hits[url]||0)+1;
  if(mode==="down") return null;
  if(mode==="unavailable") return {status:503,type:"image/png",body:PNG};      /* ImgBB 的藍色替代圖 */
  if(mode==="wrongtype") return {status:200,type:"image/png",body:PNG};       /* .jpg 卻回 png */
  if(mode==="jpgtype") return {status:200,type:"image/jpg",body:JPG};         /* 有的伺服器寫 image/jpg */
  return {status:200,type:"image/jpeg",body:JPG};};
const d=await device("new.html",{w:1180,h:820,ibb});

// 用畫布做一張真的 jpg 和一張 png
const imgs=JSON.parse(await d.ev(`const c=document.createElement("canvas");c.width=40;c.height=40;const x=c.getContext("2d");x.fillStyle="#c33";x.fillRect(0,0,40,40);
const j=c.toDataURL("image/jpeg").split(",")[1];x.fillStyle="#38c";x.fillRect(0,0,40,40);const p=c.toDataURL("image/png").split(",")[1];return JSON.stringify({j,p})`));
JPG=Buffer.from(imgs.j,"base64"); PNG=Buffer.from(imgs.p,"base64");
const U1="https://i.ibb.co/ph1/a.jpg", U2="https://i.ibb.co/ph2/b.jpg", U3="https://i.ibb.co/ph3/c.jpg", U4="https://i.ibb.co/ph4/d.jpg", U5="https://i.ibb.co/ph5/e.jpg";

const look=`const sid=window.__sid||[];const cache=await caches.open("bt-student-photos-v1");const keys=(await cache.keys()).map(r=>r.url);
const im=u=>{const i=[...document.querySelectorAll("#settingsBody img[data-pc]")].find(x=>x.dataset.pc===u);return i?{blob:i.src.startsWith("blob:"),w:i.naturalWidth,direct:!!i.dataset.pcDirect}:null};`;

// 1. 第一次：成功載入、存進這台
const r1=JSON.parse(await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
const ss=studentsByClass(classContext.classId);window.__sid=ss.map(s=>s.id);ss[0].photo=${JSON.stringify(U1)};ss[1].photo=${JSON.stringify(U2)};saveState();
${settings}${W}800${E}${look}return JSON.stringify({a:im(${JSON.stringify(U1)}),b:im(${JSON.stringify(U2)}),keys})`));
ok("第一次載入：照片顯示（用這台存的 blob），兩張都存進 Cache Storage",r1.a?.blob&&r1.a.w===40&&r1.b?.blob&&r1.keys.includes(U1)&&r1.keys.includes(U2),r1);
ok("每張照片只下載一次",hits[U1]===1&&hits[U2]===1,hits);

// 2. 重新開啟，ImgBB 這時候在回「service unavailable」：照片還是正常，而且根本不去要
mode="unavailable";
await d.go();
const r2=JSON.parse(await d.ev(`hideDeviceLockWarning?.();${W}300${E}window.__sid=studentsByClass(classContext.classId).map(s=>s.id);${settings}${W}800${E}${look}return JSON.stringify({a:im(${JSON.stringify(U1)}),b:im(${JSON.stringify(U2)}),keys})`));
ok("重新開啟、ImgBB 正在回藍色替代圖：照片還是正常顯示（用這台存的）",r2.a?.blob&&r2.a.w===40&&r2.b?.blob&&r2.b.w===40,r2);
ok("存過的照片不會再去 ImgBB 下載",hits[U1]===1&&hits[U2]===1,hits);

// 3. 新照片剛好遇到 ImgBB 忙：不存、顯示預設圖示；ImgBB 好了之後再試就存起來
const r3=JSON.parse(await d.ev(`const st=findById(state.students,__sid[2]);st.photo=${JSON.stringify(U3)};saveState();render();${W}800${E}${look}
const tr=[...document.querySelectorAll("#settingsBody .table tr")].find(t=>t.innerHTML.includes("toggleEnrollment('"+__sid[2]+"'"));
const fb=tr?.querySelector("td").innerText.trim();return JSON.stringify({c:im(${JSON.stringify(U3)}),keys,fb,retry:photoRetryCount(${JSON.stringify(U3)})})`));
ok("新照片遇到 ImgBB 回 503 替代圖：不存進這台、改顯示預設圖示 👦，排好稍後再試",!r3.c&&!r3.keys.includes(U3)&&r3.fb.startsWith("👦")&&r3.retry===1,r3);
mode="ok";
const r3b=JSON.parse(await d.ev(`await photoResolve(${JSON.stringify(U3)});render();${W}400${E}${look}return JSON.stringify({c:im(${JSON.stringify(U3)}),keys})`));
ok("再試一次（ImgBB 好了）：照片出現、存進這台",r3b.c?.blob&&r3b.c.w===40&&r3b.keys.includes(U3),r3b);

// 4. 回 200 但格式不對（.jpg 回 png）：當成替代圖，不存
mode="wrongtype";
const r4=JSON.parse(await d.ev(`findById(state.students,__sid[0]).photo=${JSON.stringify(U4)};saveState();render();${W}800${E}${look}return JSON.stringify({d:im(${JSON.stringify(U4)}),keys})`));
ok("回 200 但 .jpg 卻是 png：當成替代圖，不存、不顯示",!r4.d&&!r4.keys.includes(U4),r4);

// 5. 連不上：照舊直接載入網址（失敗就顯示預設圖示），不存
mode="down";
const r5=JSON.parse(await d.ev(`findById(state.students,__sid[1]).photo=${JSON.stringify(U5)};saveState();render();${W}800${E}${look}
const tr=[...document.querySelectorAll("#settingsBody .table tr")].find(t=>t.innerHTML.includes("toggleEnrollment('"+__sid[1]+"'"));
return JSON.stringify({e:im(${JSON.stringify(U5)}),keys,fb:tr?.querySelector("td").innerText.trim(),tries:0})`));
ok("連不上 ImgBB：改成直接載入網址，失敗就顯示預設圖示，不存",!r5.e&&!r5.keys.includes(U5)&&r5.fb.startsWith("👦")&&hits[U5]>=2,{r5,hits:hits[U5]});

// 6. 換過照片：舊的從這台清掉，還在用的留著
mode="ok";
const r6=JSON.parse(await d.ev(`const n=await photoCachePrune();const cache=await caches.open("bt-student-photos-v1");const keys=(await cache.keys()).map(r=>r.url);
const savedStudents=state.students;state.students=[];const n0=await photoCachePrune();state.students=savedStudents;
return JSON.stringify({n,keys,n0})`));
ok("換過照片：舊照片（a、b）清掉，還在用的（c）留著",r6.n===2&&r6.keys.join()===U3,r6);
ok("學生資料還沒載入（名單是空的）時不清",r6.n0===0,r6);

// 7. 開始上課的小卡也用這台存的照片
const r7=JSON.parse(await d.ev(`${go("classroom")}enterStartClassMode();${W}1500${E}hideDeviceLockWarning?.();
const i=[...document.querySelectorAll("img[data-pc]")].find(x=>x.dataset.pc===${JSON.stringify(U3)});return JSON.stringify({blob:!!i?.src.startsWith("blob:"),w:i?.naturalWidth})`));
ok("開始上課的學生卡也用這台存的照片",r7.blob&&r7.w===40,r7);

// 8. 獎品圖：一樣存在這台；載不到時藏起來（不顯示藍色圖或破圖），好了再出現
const U6="https://i.ibb.co/ph6/r.jpg", U7="https://i.ibb.co/ph7/r2.jpg";
mode="ok";
const r8=JSON.parse(await d.ev(`exitStartClassMode?.();${W}300${E}const rw=state.rewards.filter(r=>r.active!==false);rw[0].imageUrl=${JSON.stringify(U6)};rw[1].imageUrl=${JSON.stringify(U7)};saveState();
${go("rewards")}rewardTab="shop";render();${W}800${E}const cache=await caches.open("bt-student-photos-v1");const keys=(await cache.keys()).map(r=>r.url);
const i=[...document.querySelectorAll("img[data-pc]")].find(x=>x.dataset.pc===${JSON.stringify(U6)});return JSON.stringify({blob:!!i?.src.startsWith("blob:"),w:i?.naturalWidth,keys})`));
ok("獎品圖：顯示這台存的、存進 Cache Storage",r8.blob&&r8.w===40&&r8.keys.includes(U6),r8);
mode="unavailable";
const U8="https://i.ibb.co/ph8/r3.jpg";
const r8b=JSON.parse(await d.ev(`state.rewards.filter(r=>r.active!==false)[1].imageUrl=${JSON.stringify(U8)};saveState();render();${W}800${E}
const i=[...document.querySelectorAll("img[data-pc]")].find(x=>x.dataset.pc===${JSON.stringify(U8)});return JSON.stringify({has:!!i,broken:i?.classList.contains("pc-broken"),vis:i&&getComputedStyle(i).visibility})`));
ok("獎品圖遇到 ImgBB 回替代圖：藏起來（不顯示藍色圖）",r8b.has&&r8b.broken&&r8b.vis==="hidden",r8b);
mode="ok";
const r8c=JSON.parse(await d.ev(`await photoResolve(${JSON.stringify(U8)});${W}300${E}
const i=[...document.querySelectorAll("img[data-pc]")].find(x=>x.dataset.pc===${JSON.stringify(U8)});return JSON.stringify({broken:i?.classList.contains("pc-broken"),blob:!!i?.src.startsWith("blob:"),w:i?.naturalWidth})`));
ok("再試一次成功：同一張圖直接出現（不用重畫頁面）",!r8c.broken&&r8c.blob&&r8c.w===40,r8c);

// 9. 課堂照片：最近 60 天存、更早的照舊直接載入；捲到附近才下載
const U9="https://i.ibb.co/ph9/l.jpg", U10="https://i.ibb.co/ph10/old.jpg", U11="https://i.ibb.co/ph11/lazy.jpg";
const r9=JSON.parse(await d.ev(`const dd=n=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()-n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
state.lessonImages=state.lessonImages||[];
state.lessonImages.push({id:"phL1",classId:classContext.classId,schoolId:classContext.schoolId,date:dd(59),url:${JSON.stringify(U9)},caption:"近",at:new Date().toISOString()});
state.lessonImages.push({id:"phL2",classId:classContext.classId,schoolId:classContext.schoolId,date:dd(61),url:${JSON.stringify(U10)},caption:"舊",at:new Date().toISOString()});saveState();
openLessonImage("phL1");${W}600${E}const a=document.querySelector("#lessonImageViewer img");const A={pc:a?.dataset.pc,blob:!!a?.src.startsWith("blob:"),w:a?.naturalWidth};
openLessonImage("phL2");${W}600${E}const b=document.querySelector("#lessonImageViewer img");const B={pc:b?.dataset.pc||"",src:b?.src};closeLessonImage();
const cache=await caches.open("bt-student-photos-v1");const keys=(await cache.keys()).map(r=>r.url);return JSON.stringify({A,B,keys})`));
ok("59 天前的課堂照片：存進這台、顯示存的",r9.A.pc===U9&&r9.A.blob&&r9.A.w===40&&r9.keys.includes(U9),r9);
ok("61 天前的課堂照片：照舊直接載入網址，不存",r9.B.pc===""&&r9.B.src===U10&&!r9.keys.includes(U10),r9);
const before=hits[U11]||0;
const r9b=JSON.parse(await d.ev(`const box=document.createElement("div");box.id="phLazy";box.style.cssText="position:absolute;top:6000px;left:0;width:50px";
box.innerHTML='<img style="width:40px;height:40px" '+cachedImgAttrs(${JSON.stringify(U11)},{lazy:true,lessonDate:today()})+'>';document.body.appendChild(box);${W}600${E}
const cache=await caches.open("bt-student-photos-v1");const k0=(await cache.keys()).map(r=>r.url).includes(${JSON.stringify(U11)});
box.scrollIntoView();${W}800${E}const k1=(await cache.keys()).map(r=>r.url).includes(${JSON.stringify(U11)});const i=box.querySelector("img");
const r=JSON.stringify({k0,k1,blob:i.src.startsWith("blob:")});box.remove();window.scrollTo(0,0);return r`));
ok("班級進度這類很多張的地方：捲到附近才下載、存起來",!r9b.k0&&r9b.k1&&r9b.blob&&before===0&&hits[U11]===1,{r9b,hits:hits[U11]});
// 9b. 學習單遇到 ImgBB 回替代圖：顯示「圖片暫時載不到」（不是一片空白），好了就換成照片（2026-12-08）
mode="unavailable";
const U12="https://i.ibb.co/ph12/sheet.jpg", U13="https://i.ibb.co/ph13/jpg.jpg";
const r9w=JSON.parse(await d.ev(`state.lessonImages.push({id:"phL3",classId:classContext.classId,schoolId:classContext.schoolId,date:today(),url:${JSON.stringify(U12)},caption:"學習單",at:new Date().toISOString()});saveState();
openLessonImage("phL3");${W}800${E}const i=document.querySelector("#lessonImageViewer img");
return JSON.stringify({wait:i.classList.contains("pc-wait"),svg:i.getAttribute("src").startsWith("data:image/svg"),text:decodeURIComponent(i.getAttribute("src")).includes("圖片暫時載不到"),vis:getComputedStyle(i).visibility,w:i.naturalWidth,retry:photoRetryCount(${JSON.stringify(U12)})})`));
ok("學習單載不到：顯示「圖片暫時載不到」的圖（看得到、不是空白），排了自動重試",r9w.wait&&r9w.svg&&r9w.text&&r9w.vis==="visible"&&r9w.w>0&&r9w.retry>=1,r9w);
mode="ok";
const r9x=JSON.parse(await d.ev(`await photoResolve(${JSON.stringify(U12)});${W}300${E}const i=document.querySelector("#lessonImageViewer img");closeLessonImage();
return JSON.stringify({wait:i.classList.contains("pc-wait"),blob:i.src.startsWith("blob:"),w:i.naturalWidth})`));
ok("重試成功：直接換成學習單照片",!r9x.wait&&r9x.blob&&r9x.w===40,r9x);
mode="jpgtype";
const r9y=JSON.parse(await d.ev(`const b=await photoResolve(${JSON.stringify(U13)});return JSON.stringify({ok:!!b&&b.startsWith("blob:")})`));
ok("伺服器寫 image/jpg（不是 image/jpeg）也當成正常的 jpg",r9y.ok,r9y);
mode="ok";
const r9c=JSON.parse(await d.ev(`const cache=await caches.open("bt-student-photos-v1");await cache.put(${JSON.stringify(U10)},new Response(new Blob(["x"],{type:"image/jpeg"}),{headers:{"content-type":"image/jpeg"}}));
const n=await photoCachePrune();const keys=(await cache.keys()).map(r=>r.url);return JSON.stringify({n,keys})`));
ok("清理時：超過 60 天的課堂照片清掉；近的課堂照片、獎品圖、學生照片留著",!r9c.keys.includes(U10)&&r9c.keys.includes(U9)&&r9c.keys.includes(U6)&&r9c.keys.includes(U8)&&r9c.keys.includes(U3)&&!r9c.keys.includes(U11)&&r9c.keys.includes(U12),r9c);

console.log("errs",d.errs,"fails",fail);done(fail||d.errs.length?1:0);
