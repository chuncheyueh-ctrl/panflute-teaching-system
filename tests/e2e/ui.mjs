import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12 介面整理：
   - iPad 直立：選單收成上方一排可左右滑，第一個畫面就看得到篩選列；同步列在下方
   - 電腦／iPad 橫放：同步列不蓋住頁面標題；左側選單可收合（重新整理後記得）
   - 篩選列下拉選單不再被縮成一半寬（橫放、直立都檢查）
   - 點名「精簡」版面：一個畫面看得到更多學生；按鈕照常能用；記得選擇
   - 設定中心分頁分成常用／進階；課程紀錄標題不再寫左上右上
   - 深色切換在同步列裡；深色時「尚未點名」看得到字
   - 開始上課模式直立時不會跑出選單 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const prep=`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));`;
const overlap=(a,b)=>`(()=>{const x=${a}.getBoundingClientRect(),y=${b}.getBoundingClientRect();return !(x.right<=y.left||y.right<=x.left||x.bottom<=y.top||y.bottom<=x.top)})()`;
const selFill=`[...document.querySelectorAll("#app .card .row > .f3 > select, #app .card .row > .f3 > input[type=date]")].map(s=>Math.round(s.getBoundingClientRect().width/s.parentElement.getBoundingClientRect().width*100))`;

// 1. iPad 直立
const p=await device("new.html",{w:820,h:1180});
const r1=JSON.parse(await p.ev(`${prep}${W}300${E}scrollTo(0,0);const sb=document.querySelector(".sidebar"),nav=document.querySelector(".nav"),sync=document.getElementById("syncStatusBar");
const firstSel=document.querySelector("#app select").getBoundingClientRect();
return JSON.stringify({sideH:Math.round(sb.getBoundingClientRect().height),navScroll:nav.scrollWidth>nav.clientWidth,navOverflow:getComputedStyle(nav).overflowX,selTop:Math.round(firstSel.top),
syncBottom:Math.round(innerHeight-sync.getBoundingClientRect().bottom),wide:document.documentElement.scrollWidth>innerWidth+1,fill:${selFill}})`));
ok("直立：選單只佔上方一小條（< 130px），可以左右滑",r1.sideH<130&&r1.navOverflow==="auto",r1);
ok("直立：第一個畫面就看得到篩選列",r1.selTop<400,r1);
ok("直立：同步列在畫面下方；畫面不超出寬度",r1.syncBottom>=0&&r1.syncBottom<40&&!r1.wide,r1);
ok("直立：篩選欄位填滿自己的格子（兩個一排）",r1.fill.length===4&&r1.fill.every(v=>v>=95),r1);
const r1b=JSON.parse(await p.ev(`const nav=document.querySelector(".nav");const b=document.querySelector('.nav button[data-page="guide"]');nav.scrollLeft=nav.scrollWidth;${W}100${E}b.click();${W}400${E}
return JSON.stringify({page:currentPage,title:document.getElementById("pageTitle").innerText,sticky:getComputedStyle(document.querySelector(".sidebar")).position})`));
ok("直立：滑到最右邊點「教學手冊」能切頁；選單黏在上方",r1b.page==="guide"&&/教學手冊/.test(r1b.title)&&r1b.sticky==="sticky",r1b);
const r1c=JSON.parse(await p.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}enterStartClassMode();${W}1200${E}hideDeviceLockWarning?.();
const r=JSON.stringify({side:getComputedStyle(document.querySelector(".sidebar")).display});exitStartClassMode();${W}400${E}return r`));
ok("直立：開始上課模式不會跑出選單",r1c.side==="none",r1c);
await p.ev(`scrollTo(0,0)`);await p.shot("ui-portrait");

// 2. iPad 橫放
const d=await device("new.html",{w:1180,h:820});
const r2=JSON.parse(await d.ev(`${prep}${W}300${E}scrollTo(0,0);const sync=document.getElementById("syncStatusBar");
return JSON.stringify({h1:${overlap(`document.getElementById("pageTitle")`,"sync")},badge:getComputedStyle(document.querySelector(".topbar .badge")).display,theme:getComputedStyle(document.getElementById("themeToggleBtn")||document.body).display,
inSync:!!sync.querySelector(".sync-theme"),fill:${selFill},filterHit:${overlap(`document.querySelector("#app .card")`,"sync")}})`));
ok("橫放：同步列不蓋住標題，也不蓋住篩選列",!r2.h1&&!r2.filterHit,r2);
ok("橫放：拿掉「資料在本機」標籤和浮動的深色按鈕，深色切換在同步列裡",r2.badge==="none"&&r2.theme==="none"&&r2.inSync,r2);
ok("橫放：篩選欄位填滿自己的格子（以前只有一半寬）",r2.fill.length===4&&r2.fill.every(v=>v>=95),r2);
// 待上傳時同步列變長，標題仍然不被蓋住
const r2b=JSON.parse(await d.ev(`addPoints(state.students[0].id,1,"測試");${W}300${E}const sync=document.getElementById("syncStatusBar");return JSON.stringify({dirty:syncStatus.dirty,h1:${overlap(`document.getElementById("pageTitle")`,"sync")}})`));
ok("有變更待上傳（同步列變長）時，標題仍不被蓋住",r2b.dirty&&!r2b.h1,r2b);

// 3. 左側選單收合，重新整理後記得
const r3=JSON.parse(await d.ev(`const before=document.querySelector(".main").getBoundingClientRect().width;document.getElementById("sidebarCollapseBtn").click();${W}300${E}
const sb=document.querySelector(".sidebar");return JSON.stringify({w:Math.round(sb.getBoundingClientRect().width),gain:Math.round(document.querySelector(".main").getBoundingClientRect().width-before),txt:getComputedStyle(document.querySelector(".nav .nav-txt")).display,saved:localStorage.getItem("bt_sidebar_collapsed")})`));
ok("收合選單：只剩圖示，內容區變寬",r3.w<=90&&r3.gain>150&&r3.txt==="none"&&r3.saved==="1",r3);
await d.ev(`document.querySelector('.nav button[data-page="stats"]').click();${W}300${E}`);
const r3b=JSON.parse(await d.ev(`return JSON.stringify({page:currentPage})`));
ok("收合時點圖示一樣能切頁",r3b.page==="stats",r3b);
await d.go();
const r3c=JSON.parse(await d.ev(`${prep}return JSON.stringify({c:document.body.classList.contains("sidebar-collapsed"),btn:document.getElementById("sidebarCollapseBtn").textContent})`));
ok("重新整理後還是收合",r3c.c&&r3c.btn==="»",r3c);
await d.ev(`document.getElementById("sidebarCollapseBtn").click();${W}200${E}`);

// 4. 點名精簡版面
const r4=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";
const base=state.students[0];for(let i=0;i<20;i++){const id=makeId();state.students.push({...base,id,name:"精簡測試"+i,seat:String(i+10)});state.enrollments.push({id:makeId(),studentId:id,classId:classContext.classId});}saveState();render();${W}400${E}
const h=()=>Math.round(document.querySelectorAll("#studentCards .rc-card")[1].getBoundingClientRect().height);const normal=h();
[...document.querySelectorAll(".rc-view-switch button")].find(b=>/精簡/.test(b.innerText)).click();${W}400${E}const compact=h();
const sid=document.querySelectorAll("#studentCards .rc-card")[0];const before=Number(state.points[state.students[0].id]||0);
sid.querySelector(".rc-btn.rc-present").click();${W}300${E}
const card0=document.querySelectorAll("#studentCards .rc-card")[0];
return JSON.stringify({normal,compact,cls:document.getElementById("studentCards").className,saved:localStorage.getItem("bt_rollcall_compact"),on:!!card0.querySelector(".rc-btn.rc-present.on"),
forgotTitle:card0.querySelector(".forgot-btn").title,labelHidden:getComputedStyle(card0.querySelector(".forgot-label")).display})`));
ok("精簡版面：每位學生的卡片高度少一半以上",r4.compact*2<=r4.normal&&r4.cls==="rc-compact",r4);
ok("精簡版面：出席按鈕照常能用；忘帶只顯示圖示（名字在提示文字）",r4.on&&r4.labelHidden==="none"&&/沒帶資料夾/.test(r4.forgotTitle),r4);
const r4b=JSON.parse(await d.ev(`const g=document.querySelector("#studentCards .rc-card .growth-box");g.open=true;${W}200${E}const w=g.getBoundingClientRect().width,cw=g.closest(".rc-card").getBoundingClientRect().width;g.open=false;
classroomTab="notes";render();${W}300${E}classroomTab="rollcall";render();${W}300${E}return JSON.stringify({wide:w/cw,still:document.getElementById("studentCards").className})`));
ok("精簡版面：打開成長日誌會佔滿整張卡片；換頁回來還是精簡",r4b.wide>0.9&&r4b.still==="rc-compact",r4b);
await d.ev(`scrollTo(0,document.getElementById("studentCards").getBoundingClientRect().top+scrollY-20)`);await d.shot("ui-compact");

// 5. 設定分頁分組、課程紀錄標題
const r5=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="settings"]').click();${W}300${E}
const groups=[...document.querySelectorAll(".settings-tabs")].map(g=>g.innerText.replace(/\\s+/g," ").trim());
[...document.querySelectorAll(".settings-tabs button")].find(b=>b.innerText==="能力欄位").click();${W}300${E}
const r={groups,tab:settingsTab,active:document.querySelector(".settings-tabs button.active")?.innerText};
document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="notes";render();${W}600${E}
r.heads=[...document.querySelectorAll(".lesson-core-card > h3")].map(h=>h.innerText);r.flowEditors=document.querySelectorAll("#lessonTodayFlowCard .v940-today-editor, #lessonTodayFlowCard #lessonTodayFlowCore").length;return JSON.stringify(r)`));
ok("設定中心：分成「常用」「進階」兩排，12 個分頁都在",r5.groups.length===2&&/^常用 學生 課程/.test(r5.groups[0])&&/^進階 分級制度/.test(r5.groups[1])&&(r5.groups.join(" ").match(/ /g)||[]).length>=12,r5);
ok("設定中心：點進階分頁能切換",r5.tab==="fields"&&r5.active==="能力欄位",r5);
ok("課程紀錄四張卡片標題不再寫左上／右上（2026-12-05 順序：今天→本週→課綱→成長亮點）",r5.heads.join("|")==="⏱ 今天課堂流程|📌 本週主線|📚 固定課綱|🌟 成長亮點",r5);

// 6. 深色切換
const r6=JSON.parse(await d.ev(`classroomTab="rollcall";render();${W}300${E}document.querySelector("#syncStatusBar .sync-theme").click();${W}300${E}
const pill=[...document.querySelectorAll(".rc-tags .status-pill")].find(x=>x.className.trim()==="status-pill");const cs=getComputedStyle(pill);
const lum=c=>{const [r,g,b]=c.match(/\\d+/g).map(Number);return (0.299*r+0.587*g+0.114*b)};
const r={dark:document.body.classList.contains("dark-mode"),icon:document.querySelector("#syncStatusBar .sync-theme").innerText,contrast:Math.abs(lum(cs.color)-lum(cs.backgroundColor))};
document.querySelector("#syncStatusBar .sync-theme").click();${W}200${E}r.back=!document.body.classList.contains("dark-mode");return JSON.stringify(r)`));
ok("同步列的🌙切換深色，圖示變☀️；再按一次回淺色",r6.dark&&r6.icon==="☀️"&&r6.back,r6);
ok("深色時「尚未點名」看得到字",r6.contrast>100,r6);

// 7. 統計排行「選擇班級」不再被擠成一個字（f5 以前沒有寬度）；橫放、直立都檢查
const statsSel=`document.querySelector('.nav button[data-page="stats"]').click();${W}400${E}scrollTo(0,0);
const ss=[...document.querySelectorAll("#app .card .row > div")].map(c=>{const s=c.querySelector("select");return {label:c.querySelector("label")?.innerText,w:Math.round(s.getBoundingClientRect().width),fill:Math.round(s.getBoundingClientRect().width/c.getBoundingClientRect().width*100),lh:Math.round(c.querySelector("label").getBoundingClientRect().height)}});return JSON.stringify(ss)`;
const s7L=JSON.parse(await d.ev(statsSel)), s7P=JSON.parse(await p.ev(statsSel));
const clsSel=a=>a.find(x=>/班級/.test(x.label));
ok("統計排行：「選擇班級」下拉選單夠寬（橫放、直立），標題不換行",[s7L,s7P].every(a=>a.length===3&&clsSel(a).w>=180&&clsSel(a).fill>=95&&clsSel(a).lh<24),{s7L,s7P});
await d.shot("ui-stats");

// 8. 教學手冊（2026-12-28 重寫）：搜尋、目錄、可收合；只寫現有功能；「👉 打開這個畫面」；每學期開始的勾選
const r8=JSON.parse(await d.ev(`localStorage.removeItem("bt_guide_open");guideOpen=null;document.querySelector('.nav button[data-page="guide"]').click();${W}400${E}
const app=document.getElementById("app");const secs=[...document.querySelectorAll(".guide-sec")];
const r={toc:[...document.querySelectorAll(".guide-toc button")].map(b=>b.innerText),open:secs.filter(x=>x.open).map(x=>x.dataset.id),
 txt:app.textContent,search:!!document.getElementById("guideSearchInput")};
const inp=document.getElementById("guideSearchInput");inp.value="遲到";inp.dispatchEvent(new Event("input",{bubbles:true}));${W}100${E}
r.hitSecs=secs.filter(x=>!x.hidden).map(x=>x.dataset.id);r.hitItems=[...document.querySelectorAll(".guide-item")].filter(x=>!x.hidden).length;r.hitOpen=secs.filter(x=>!x.hidden).every(x=>x.open);
inp.value="沒有這個字";inp.dispatchEvent(new Event("input",{bubbles:true}));${W}100${E}r.noHit=!document.getElementById("guideNoHit").hidden;
inp.value="";inp.dispatchEvent(new Event("input",{bubbles:true}));${W}100${E}r.back=secs.every(x=>!x.hidden)&&secs.filter(x=>x.open).map(x=>x.dataset.id).join()==="term";
[...document.querySelectorAll(".guide-toc button")].find(b=>/常見問題/.test(b.innerText)).click();${W}200${E}r.faqOpen=document.getElementById("guide-faq").open;r.stored=localStorage.getItem("bt_guide_open");
const cb=document.querySelector("#guide-term .guide-cb");cb.click();${W}50${E}r.count=document.getElementById("guideCount-term").innerText;guideOpen=null;render();${W}200${E}r.kept=document.querySelector("#guide-term .guide-cb").checked&&document.getElementById("guide-faq").open;
document.querySelector("#guide-term .guide-cb").click();
const go=[...document.querySelectorAll("#guide-term .guide-item")].find(x=>/匯入國定假日/.test(x.innerText)).querySelector(".guide-go");go.click();${W}400${E}
r.page=currentPage;r.tab=classroomTab;r.calOpen=document.querySelector("details.att-cal")?.open;
return JSON.stringify(r)`));
ok("教學手冊：上面有搜尋框和 10 個目錄按鈕（第二個是學期結束）；預設只打開「每學期開始要做的事」",r8.search&&r8.toc.length===10&&/每學期開始/.test(r8.toc[0])&&/學期結束/.test(r8.toc[1])&&/常見問題/.test(r8.toc[9])&&r8.open.join()==="term",r8);
ok("教學手冊：只寫系統裡有的功能（沒有教學快照、班級狀態專注度、開發筆記），有行事曆／國定假日／教學標籤／遲到規則／XP 修正／每月備份",!/教學快照|專注度|建議未來/.test(r8.txt)&&["匯入國定假日","教學標籤","遲到不加出席點數","修正 -5","每個月下載備份檔","主線世界觀","40 分鐘課堂流程"].every(k=>r8.txt.includes(k)),r8.txt.slice(0,200));
ok("教學手冊：搜尋「遲到」只留相關的段落並打開；找不到會說；清空後回到原本",r8.hitSecs.includes("cal")&&r8.hitSecs.includes("faq")&&r8.hitSecs.length<=3&&r8.hitItems>=2&&r8.hitOpen&&r8.noHit&&r8.back,r8);
ok("教學手冊：點目錄打開那一段；打開哪些段、每學期勾了哪些記在這台裝置",r8.faqOpen&&/faq/.test(r8.stored)&&r8.count==="1/5"&&r8.kept,r8);
ok("教學手冊：「👉 打開這個畫面」直接跳到上課介面的出席表，行事曆是打開的",r8.page==="classroom"&&r8.tab==="attendance"&&r8.calOpen===true,r8);

// 8b. 學期結束清單：勾選跟「每學期開始」分開記；「看學期摘要」跳到統計排行的學期摘要；班級進度說明在教學標籤段
const r8b=JSON.parse(await d.ev(`const tid=classContext.termId;localStorage.removeItem("bt_guide_check_end_"+tid);document.querySelector('.nav button[data-page="guide"]').click();${W}400${E}
const r={items:[...document.querySelectorAll("#guide-end .guide-item b")].map(b=>b.textContent),termBefore:document.getElementById("guideCount-term").innerText};
document.getElementById("guide-end").open=true;${W}100${E}
document.querySelectorAll("#guide-end .guide-cb")[2].click();${W}50${E}
r.endCount=document.getElementById("guideCount-end").innerText;r.termAfter=document.getElementById("guideCount-term").innerText;
r.endStored=localStorage.getItem("bt_guide_check_end_"+tid);r.termStored=localStorage.getItem("bt_guide_check_"+tid);
guideOpen=null;render();${W}200${E}r.kept=document.querySelectorAll("#guide-end .guide-cb")[2].checked;
document.querySelectorAll("#guide-end .guide-cb")[2].click();
r.tagStatsDoc=[...document.querySelectorAll("#guide-tags .guide-item")].some(x=>/這學期練了什麼/.test(x.textContent)&&x.querySelector(".guide-go"));
[...document.querySelectorAll("#guide-end .guide-item")].find(x=>/學期摘要/.test(x.textContent)).querySelector(".guide-go").click();${W}500${E}
r.page=currentPage;r.statsTab=statsTab;r.card=/列印期末小卡/.test(document.getElementById("app").innerText);
statsTab="points";
return JSON.stringify(r)`));
ok("教學手冊：「學期結束要做的事」有 5 項（學期紀錄、考試成績、學期摘要／期末小卡、備份、建立下學期）",r8b.items.length===5&&["匯出學期紀錄","匯出考試成績","期末小卡","備份","建立下學期"].every((k,i)=>r8b.items[i].includes(k)),r8b.items);
ok("教學手冊：學期結束的勾選跟每學期開始分開記，重畫後還在",r8b.endCount==="1/5"&&r8b.termAfter===r8b.termBefore&&r8b.endStored==='{"2":1}'&&r8b.termStored!==r8b.endStored&&r8b.kept,r8b);
ok("教學手冊：「看學期摘要」的「👉 打開這個畫面」跳到統計排行 →🧾 學期摘要，看得到「列印期末小卡」；教學標籤段有「這學期練了什麼」",r8b.page==="stats"&&r8b.statsTab==="summary"&&r8b.card&&r8b.tagStatsDoc,r8b);

// 9. 開始上課：深色切換改成圖示圓鈕（不再是一顆「🌙 深色」）；「沒做完、下次接著做」
const r9=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}enterStartClassMode();${W}900${E}
const t=document.querySelector(".v1529-head-actions .v1529-theme");const vis=()=>[...t.children].filter(x=>getComputedStyle(x).display!=="none").map(x=>x.innerText).join("");
const r={has:!!t,word:[...document.querySelectorAll("#app button")].some(b=>/深色/.test(b.innerText)),icon1:vis(),w:Math.round(t.getBoundingClientRect().width),comp:(document.querySelector(".st106-completion")?.innerText||"")};
t.click();${W}300${E}r.dark=document.body.classList.contains("dark-mode");r.icon2=vis();t.click();${W}200${E}r.back=!document.body.classList.contains("dark-mode");
return JSON.stringify(r)`));
ok("開始上課：右上角是🌙圓鈕（沒有「深色」兩個字），按了變深色、圖示變☀️，再按回來",r9.has&&!r9.word&&r9.icon1==="🌙"&&r9.w<=48&&r9.dark&&r9.icon2==="☀️"&&r9.back,r9);
ok("開始上課：完成率旁寫「沒做完、下次接著做：N 項」",/沒做完、下次接著做：\d+ 項/.test(r9.comp)&&!/保留至下次：/.test(r9.comp),r9);
await d.ev(`exitStartClassMode();${W}300${E}`);

// 10. 深色模式：每一頁都沒有大塊亮底，字都看得到（掃描畫面上所有元素）
const scan=`(()=>{const lum=c=>{const m=c.match(/[\\d.]+/g);if(!m)return null;const [r,g,b,a]=m.map(Number);if(a!==undefined&&a<0.5)return null;return 0.299*r+0.587*g+0.114*b};
const bgOf=e=>{for(let x=e;x;x=x.parentElement){const cs=getComputedStyle(x);if(cs.backgroundImage!=="none")return null;const l=lum(cs.backgroundColor);if(l!==null)return l;}return 0};
const out={bright:[],dim:[]};
for(const e of document.querySelectorAll("body *")){const r=e.getBoundingClientRect();if(r.width<20||r.height<14||r.bottom<0||r.top>innerHeight)continue;const cs=getComputedStyle(e);if(cs.visibility==="hidden"||cs.display==="none"||e.closest(".bt-toast"))continue;
const k=e.tagName+"."+[...e.classList].join(".");
const l=lum(cs.backgroundColor);if(l!==null&&l>185&&r.width*r.height>600&&!/^(IMG|CANVAS)$/.test(e.tagName)&&!e.classList.contains("badge")&&![...e.classList].some(c=>/^status-/.test(c)))out.bright.push(k);
if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())){const t=lum(cs.color);const b=bgOf(e);if(t!==null&&b!==null&&Math.abs(t-b)*(parseFloat(cs.opacity)||1)<70)out.dim.push(k+" '"+e.textContent.trim().slice(0,12)+"'");}}
return out})()`;
await d.ev(`if(!document.body.classList.contains("dark-mode"))document.querySelector("#syncStatusBar .sync-theme").click();${W}300${E}`);
const darkRes={};
for(const [n,js] of [["上課介面-點名",`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";render();`],["上課介面-課程紀錄",`classroomTab="notes";render();`],["上課介面-出席表",`classroomTab="attendance";render();${W}200${E}generateWeeklyClassDates(classContext.termId,classContext.classId,today(),4);`],
  ...["performance","exam","scores","rewards","stats","history","settings","guide"].map(pg=>[pg,`document.querySelector('.nav button[data-page="${pg}"]').click();`]),
  ["開始上課",`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}enterStartClassMode();${W}600${E}`],["開始上課-下方",`scrollTo(0,700);`],["開始上課-學生面板",`scrollTo(0,0);v1529SelectStudent(state.students[0].id);${W}400${E}`]]){
  const r=JSON.parse(await d.ev(`${js}${W}500${E}${n.startsWith("開始上課-下方")?"":"scrollTo(0,0);"}return JSON.stringify(${scan})`));
  if(r.bright.length||r.dim.length)darkRes[n]=r;
}
/* 出席狀態（綠/黃/紅）、到課人數徽章是刻意的強調色，字是深色、看得清楚，不算；提示泡泡在淡入淡出，不算 */
ok("深色模式：每一頁（含開始上課、學生面板、出席表）沒有大塊亮底、沒有看不清楚的字",Object.keys(darkRes).length===0,darkRes);
await d.shot("ui-dark-start");
await d.ev(`exitStartClassMode();${W}300${E}document.querySelector('.nav button[data-page="settings"]').click();${W}400${E}scrollTo(0,0)`);await d.shot("ui-dark-settings");
await d.ev(`document.querySelector("#syncStatusBar .sync-theme").click();${W}200${E}`);

// 11. iPad 直立的開始上課：上次上課提醒在最上面（學生名單上方），學生很多也看得到
const r11=JSON.parse(await p.ev(`const cid=classContext.classId;const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()-7);const pd=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
state.lessonImages=[{id:"ui_i1",classId:cid,date:pd,url:"data:image/gif;base64,R0lGODlhAQABAAAAACw=",caption:"節奏學習單",at:"1"}];
const base=state.students[0];for(let i=0;i<24;i++){const id=makeId();state.students.push({...base,id,name:"直立測試"+i,seat:String(i+30)});state.enrollments.push({id:makeId(),studentId:id,classId:cid});}saveState();
enterStartClassMode();${W}900${E}scrollTo(0,0);const rem=document.getElementById("lastLessonReminder"),main=document.querySelector(".v1529-main"),flow=document.querySelector(".v1529-panel");
const rr=rem?.getBoundingClientRect();return JSON.stringify({has:!!rem,top:Math.round(rr?.top??-1),bottom:Math.round(rr?.bottom??-1),mainTop:Math.round(main.getBoundingClientRect().top),flowTop:Math.round(flow.getBoundingClientRect().top),wide:document.documentElement.scrollWidth>innerWidth+1})`));
ok("iPad 直立開始上課：上次上課提醒在學生名單上方、一進來就看得到（25 位學生也一樣）",r11.has&&r11.bottom<r11.mainTop+4&&r11.bottom<1180&&r11.mainTop<r11.flowTop&&!r11.wide,r11);
await p.shot("ui-P-start-remind");
await p.ev(`exitStartClassMode();${W}300${E}`);

// 12. 開始上課加的成長紀錄要記到班級、學校；標題日期跟目前選的日期一樣（以前讀不到 window.classContext）
const r12=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}
const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+3);classContext.date=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
enterStartClassMode();${W}800${E}const head=document.querySelector(".v1529-sub")?.innerText||"";
const sid=studentsByClass(classContext.classId)[0].id;v1529SelectStudent(sid);${W}600${E}
const n0=state.growthLogs.length;[...document.querySelectorAll("#app button")].find(b=>/定心魔法 \\+10/.test(b.innerText)).click();${W}400${E}
[...document.querySelectorAll("#app button")].find(b=>/坐姿穩定/.test(b.innerText))?.click();${W}400${E}
const logs=state.growthLogs.slice(n0).map(l=>({c:l.classId,s:l.schoolId,sid:l.studentId}));const r={head,want:classContext.date,cid:classContext.classId,sch:classContext.schoolId,logs};
exitStartClassMode();${W}300${E}classContext.date=today();return JSON.stringify(r)`));
ok("開始上課：標題日期就是目前選的日期",r12.head.includes(r12.want),r12);
ok("開始上課：按魔法 XP、快捷評語存下的成長紀錄，有記到班級和學校",r12.logs.length>=2&&r12.logs.every(l=>l.c===r12.cid&&l.s===r12.sch&&l.c),r12);

console.log("errs",p.errs,d.errs,"fails",fail);done(fail||p.errs.length||d.errs.length?1:0);
