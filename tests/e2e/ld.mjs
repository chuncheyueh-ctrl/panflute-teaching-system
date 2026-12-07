import {start,device,TEST_DIR} from "./lib.mjs"; import fs from "node:fs"; import path from "node:path"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},120000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-07 程式拆成 js/、css/ 檔案
   - 正常開啟：每個 js/ 檔都執行、順序和 id 跟以前一樣，樣式有套用
   - 下載一時失敗：自動重試，App 照常開啟
   - 一直下載不到：停在「程式沒有下載完成」，不會用空白資料開啟、主資料沒被改動；網路好了重新整理就正常 */
const N=(fs.readFileSync(path.join(TEST_DIR,"../../public/legacy-app/index.html"),"utf8").match(/data-src="js\//g)||[]).length;
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const d=await device("new.html",{w:1180,h:820});

// 1. 正常開啟
console.log("js 檔數",N);
const r1=JSON.parse(await d.ev(`const tags=[...document.querySelectorAll("script")];
return JSON.stringify({pending:document.querySelectorAll('script[type="text/bt-app"]').length,
 ids:["st1063-module","v15-3-point-sync-fix","v1534-magic-ability-single-source-clean-core"].map(i=>document.getElementById(i)?.tagName==="SCRIPT"&&!document.getElementById(i).type),
 urls:tags.filter(s=>/sourceURL=.*\\/js\\/\\d\\d-/.test(s.textContent)).length,
 render:typeof enterStartClassMode,store:typeof BTMainStore.snapshot,cards:document.querySelectorAll("#app .card").length,
 css:!!document.querySelector('link[href="css/app.css"]').sheet?.cssRules.length,
 n:state.students.length})`));
ok("正常開啟：每個 js/ 檔都執行（沒有留下沒跑的），id 保留，樣式檔有套用，畫面有內容",r1.pending===0&&r1.ids.every(Boolean)&&r1.urls===N&&N>=35&&r1.render==="function"&&r1.css&&r1.cards>0&&r1.n>0,r1);
await d.ev(`hideDeviceLockWarning?.();state.points[state.students[0].id]=77;saveState();${W}500${E}`);
const before=await d.ev(`return String(state.points[state.students[0].id])`);

// 2. 一時下載失敗（第一次被擋，0.4 秒後恢復）→ 重試後照常開啟
await d.send("Network.setBlockedURLs",{urls:["*js/05-*"]});
setTimeout(()=>d.send("Network.setBlockedURLs",{urls:[]}),400);
await d.go();await d.ev(`${W}2500${E}`);
const r2=JSON.parse(await d.ev(`return JSON.stringify({pending:document.querySelectorAll('script[type="text/bt-app"]').length,err:!!document.getElementById("btLoadErrMsg"),pts:String(state?.points?.[state.students[0].id])})`));
ok("一時下載失敗：自動重試，App 照常開啟、資料還在",r2.pending===0&&!r2.err&&r2.pts==="77",r2);

// 3. 一直下載不到 → 停在錯誤畫面，不跑 App、主資料不變
await d.send("Network.setBlockedURLs",{urls:["*js/20-*"]});
await d.go();await d.ev(`${W}4000${E}`);
const r3=JSON.parse(await d.ev(`const app=document.getElementById("app");return JSON.stringify({h:app.querySelector("h3")?.innerText,msg:document.getElementById("btLoadErrMsg")?.innerText,pending:document.querySelectorAll('script[type="text/bt-app"]').length,
 ran:typeof enterStartClassMode,btn:!!document.getElementById("btLoadErrReload")})`));
ok("一直下載不到：顯示「程式沒有下載完成」和重新整理鈕，沒有執行任何 App 程式",/程式沒有下載完成/.test(r3.h)&&/js\/20-/.test(r3.msg)&&r3.pending===N&&r3.ran==="undefined"&&r3.btn,r3);

// 4. 網路恢復 → 按重新整理就正常，資料沒被改動
await d.send("Network.setBlockedURLs",{urls:[]});
await d.ev(`document.getElementById("btLoadErrReload").click()`);await d.ev(`${W}4500${E}`).catch(()=>{});
const r4=JSON.parse(await d.ev(`${W}500${E}return JSON.stringify({pending:document.querySelectorAll('script[type="text/bt-app"]').length,pts:String(state.points[state.students[0].id]),cards:document.querySelectorAll("#app .card").length})`));
ok("網路恢復後重新整理：App 正常，點數還是原本的",r4.pending===0&&r4.pts===before&&r4.cards>0,{...r4,before});

console.log("errs",d.errs,"fails",fail);done(fail?1:0);
