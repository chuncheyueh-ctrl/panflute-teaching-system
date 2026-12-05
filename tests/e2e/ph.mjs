import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-05 學生照片存在這台裝置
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

console.log("errs",d.errs,"fails",fail);done(fail||d.errs.length?1:0);
