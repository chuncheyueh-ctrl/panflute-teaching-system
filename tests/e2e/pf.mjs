import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},180000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 演出中心整理：
   - 首頁：沒有工程用語；即將到來依日期排、已結束收起；整張卡片點了就進去
   - 工作台 4 個分頁（總覽／曲目與名單／任務與流程／匯出），目前分頁有標示
   - 曲目平常一行、點開才編輯；勾學生不會收起來；聲部用下拉選；全選／全部設為；加入整班／整個學校
   - 舊資料：打過的聲部整理成聲部清單（去空白、去重複），每位學生的聲部不變
   - 刪除曲目、班級、聲部（有人用時）、任務、流程前會先問；iPad 下載 CSV 網址不會立刻失效 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const txt=sel=>`(document.querySelector(${JSON.stringify(sel)})?.innerText||"").replace(/\\s+/g," ")`;
const song=id=>`document.querySelector('.perf-song[data-song="${id}"]')`;
const row=(sid)=>`document.querySelector('.perf-group[data-aid="a1"] .perf-roster-row[data-sid="'+${sid}+'"]')`;
const d=await device("new.html",{w:1180,h:820});

// 舊格式資料：組的預設聲部「第一部」，其中一人個別填「第二部 」（多一個空白）
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));
const cid=classContext.classId;const st=studentsByClass(cid);const sch=findById(state.classes,cid).schoolId;window.__st=st.map(s=>s.id);window.__cid=cid;
const t=today();const add=n=>{const x=new Date(t+"T00:00:00");x.setDate(x.getDate()+n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
state.performances=[
 {id:"p2",title:"期末成果發表",date:add(40),songs:[],tasks:[],flow:[]},
 {id:"p1",title:"聖誕音樂會",date:add(10),location:"學校禮堂",songs:[{id:"s1",title:"小星星",status:"練習中",assignments:[{id:"a1",schoolId:sch,classId:cid,part:"第一部",studentIds:st.map(s=>s.id),studentParts:{[st[1].id]:"第二部 "}}]},{id:"s2",title:"平安夜",assignments:[]}],
  tasks:[{id:"t1",text:"確認服裝",done:false},{id:"t2",text:"借譜架",done:false}],flow:[{id:"f1",time:"08:30",title:"集合",note:""}]},
 {id:"p0",title:"校慶表演",date:add(-30),songs:[],tasks:[],flow:[]}];
saveState();await firebaseUploadAll(true,true);${W}400${E}`);
await d.go();

// 1. 首頁
const h1=JSON.parse(await d.ev(`hideDeviceLockWarning?.();${W}600${E}window.__cid=classContext.classId;window.__st=studentsByClass(__cid).map(s=>s.id);document.querySelector('.nav button[data-page="performance"]').click();${W}400${E}
const list=[...document.querySelectorAll(".perf-home > .perf-event-list .perf-event")].map(e=>e.dataset.pid);const past=document.querySelector(".perf-past");
return JSON.stringify({list,pastOpen:past?.open,pastHas:!!past?.querySelector('[data-pid="p0"]'),pastTxt:past?.querySelector("summary").innerText,jargon:/v8|工作台/.test(document.getElementById("app").innerText),card:${txt('.perf-event[data-pid="p1"]')}})`));
ok("首頁沒有工程用語；即將到來依日期排（近的在上）",!h1.jargon&&h1.list.join()==="p1,p2",h1);
ok("已結束的演出收起來",h1.pastOpen===false&&h1.pastHas&&/已結束的演出（1）/.test(h1.pastTxt),h1);
ok("卡片顯示日期、倒數、地點、曲目、學生與提醒",/倒數 10 天/.test(h1.card)&&/學校禮堂/.test(h1.card)&&/曲目 2｜學生 3/.test(h1.card)&&/第二部 只有 1 人/.test(h1.card),h1.card);

// 2. 點整張卡片進入；4 個分頁、目前分頁有標示；舊資料整理
const h2=JSON.parse(await d.ev(`document.querySelector('.perf-event[data-pid="p1"] .perf-event-title').click();${W}400${E}
const tabs=[...document.querySelectorAll(".perf-tabs button")].map(b=>b.innerText.trim());const active=document.querySelector(".perf-tabs button.active")?.dataset.tab;
const s1=state.performances.find(p=>p.id==="p1").songs[0];
return JSON.stringify({tabs,active,parts:PerformanceCore.songParts(s1),stored:s1.parts===undefined&&!s1.assignments[0].partFilled,part1:PerformanceCore.studentPart(s1.assignments[0],__st[1]),part0:PerformanceCore.studentPart(s1.assignments[0],__st[0]),dirty:syncStatus.dirty})`));
ok("點卡片就進入，4 個分頁，總覽有標示",h2.tabs.join("|")==="📋 總覽|🎼 曲目與名單|✅ 任務與流程|📤 匯出"&&h2.active==="overview",h2);
ok("舊資料：聲部清單整理成「第一部、第二部」（去空白），每人聲部不變；只是看不改寫資料",h2.stored&&h2.parts.join()==="第一部,第二部"&&h2.part1==="第二部"&&h2.part0==="第一部",h2);
ok("只是打開看，不會算成「尚未上傳」",h2.dirty===false,h2);

// 3. 總覽：點曲目跳到曲目與名單並展開那首
const h3=JSON.parse(await d.ev(`[...document.querySelectorAll(".perf-ov-song")].find(b=>/小星星/.test(b.innerText)).click();${W}400${E}
return JSON.stringify({active:document.querySelector(".perf-tabs button.active")?.dataset.tab,open1:${song("s1")}.open,open2:${song("s2")}.open,sum:${txt('.perf-song[data-song="s1"] > summary')}})`));
ok("總覽點曲目：跳到曲目與名單，只展開那一首",h3.active==="songs"&&h3.open1&&!h3.open2,h3);
ok("曲目一行摘要：狀態、人數、各聲部人數",/小星星 練習中 3 人｜第一部 2・第二部 1/.test(h3.sum),h3.sum);

// 4. 勾學生：不會收起來、捲動位置不跳；取消勾選後聲部下拉不能選；再勾回來帶預設聲部
const h4=JSON.parse(await d.ev(`${song("s1")}.scrollIntoView({block:"start"});${W}100${E}const y0=scrollY;
const cb=()=>${row("__st[2]")}.querySelector("input[type=checkbox]");cb().click();${W}300${E}
const r={open:${song("s1")}.open,y:Math.abs(scrollY-y0),dis:${row("__st[2]")}.querySelector("select").disabled,ids:state.performances.find(p=>p.id==="p1").songs[0].assignments[0].studentIds.length,head:${txt('.perf-group[data-aid="a1"] .perf-group-head')}};
cb().click();${W}300${E}r.back=PerformanceCore.studentPart(PerformanceCore.group("s1","a1"),__st[2]);r.open2=${song("s1")}.open;return JSON.stringify(r)`));
ok("勾選／取消學生：曲目不會收起來，畫面不跳",h4.open&&h4.open2&&h4.y<5,h4);
ok("取消勾選：人數更新、聲部不能選；勾回來帶「第一部」",h4.dis&&h4.ids===2&&/勾選 2\/3/.test(h4.head)&&h4.back==="第一部",h4);

// 5. 聲部下拉、未選聲部提醒、全部設為、全不選／全選
const h5=JSON.parse(await d.ev(`const sel=()=>${row("__st[0]")}.querySelector("select");
const opts=[...sel().options].map(o=>o.textContent);sel().value="";sel().dispatchEvent(new Event("change",{bubbles:true}));${W}300${E}
const g=()=>PerformanceCore.group("s1","a1");const none=PerformanceCore.studentPart(g(),__st[0]);const warn=PerformanceCore.warningList(PerformanceCore.current()).join("|");
const all=document.querySelector('.perf-group[data-aid="a1"] .perf-mini-select');all.value="第二部";all.dispatchEvent(new Event("change",{bubbles:true}));${W}300${E}
const allParts=__st.map(id=>PerformanceCore.studentPart(g(),id));
[...document.querySelectorAll('.perf-group[data-aid="a1"] .perf-mini')].find(b=>b.innerText==="全不選").click();${W}300${E}const n0=g().studentIds.length;
[...document.querySelectorAll('.perf-group[data-aid="a1"] .perf-mini')].find(b=>b.innerText==="全選").click();${W}300${E}
return JSON.stringify({opts,none,warn,allParts,n0,n1:g().studentIds.length,after:__st.map(id=>PerformanceCore.studentPart(g(),id)),open:${song("s1")}.open})`));
ok("聲部用下拉選：未選聲部／第一部／第二部",h5.opts.join("|")==="未選聲部|第一部|第二部",h5);
ok("選「未選聲部」：提醒「有 1 人還沒選聲部」",h5.none==="未指定聲部"&&/小星星》有 1 人還沒選聲部/.test(h5.warn),h5);
ok("勾選的人全部設為第二部",h5.allParts.every(x=>x==="第二部"),h5);
ok("全不選→0 人；全選→全班，帶這組的預設聲部",h5.n0===0&&h5.n1===3&&h5.after.every(x=>x==="第二部")&&h5.open,h5);

// 6. 新增聲部（Enter、全形空白、重複不加）、刪除有人用的聲部要確認
const h6=JSON.parse(await d.ev(`__confirms.length=0;const inp=()=>${song("s1")}.querySelector(".perf-part-input");
inp().value="  低音 ";inp().dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));${W}300${E}
inp().value="第一部";inp().dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));${W}300${E}
const parts=[...PerformanceCore.song("s1").parts];const focus=document.activeElement?.classList.contains("perf-part-input");
window.__confirmAnswer=false;[...${song("s1")}.querySelectorAll(".perf-part-chip button")].find(b=>/第二部/.test(b.getAttribute("aria-label"))).click();${W}300${E}
const kept=PerformanceCore.song("s1").parts.includes("第二部");window.__confirmAnswer=true;
[...${song("s1")}.querySelectorAll(".perf-part-chip button")].find(b=>/第二部/.test(b.getAttribute("aria-label"))).click();${W}300${E}
return JSON.stringify({parts,focus,kept,confirm:__confirms[0]||"",after:PerformanceCore.song("s1").parts,who:__st.map(id=>PerformanceCore.studentPart(PerformanceCore.group("s1","a1"),id))})`));
ok("新增聲部：Enter 加入、去掉空白、重複的不加，游標留在輸入框",h6.parts.join()==="第一部,第二部,低音"&&h6.focus,h6);
ok("刪除有人用的聲部：先問「有 3 位學生是第二部」，按取消不刪",h6.kept&&/有 3 位學生是「第二部」/.test(h6.confirm),h6);
ok("確定刪除：那些學生變成未選聲部",!h6.after.includes("第二部")&&h6.who.every(x=>x==="未指定聲部"),h6);

// 7. 加入整班／整個學校（第二首曲子沒有學生）
const h7=JSON.parse(await d.ev(`${song("s2")}.open=true;${W}100${E}const sel=${song("s2")}.querySelector(".perf-add-group select");
const opts=[...sel.options].map(o=>o.textContent);const school=[...sel.options].find(o=>o.value.startsWith("school:"));
sel.value=school?.value||"";${song("s2")}.querySelector(".perf-add-group .btn").click();${W}300${E}
const s2=PerformanceCore.song("s2");const want=activeClasses().filter(c=>c.schoolId===findById(state.classes,__cid).schoolId);
return JSON.stringify({opts,groups:s2.assignments.length,want:want.length,students:PerformanceCore.songStudentCount(s2),wantSt:new Set(want.flatMap(c=>studentsByClass(c.id).map(x=>x.id))).size,allChecked:s2.assignments.every(a=>a.studentIds.length===studentsByClass(a.classId).length),open:${song("s2")}.open,
left:${song("s2")}.querySelector(".perf-add-group")?1:0,s1open:${song("s1")}.open})`));
ok("加入選單有「整個學校（N 班）」和各班人數",h7.opts.some(o=>/整個學校（\d+ 班）/.test(o))&&h7.opts.some(o=>/（\d+ 人）/.test(o)),h7.opts);
ok("加入整個學校：每班一組、全部勾選，曲目保持展開",h7.groups===h7.want&&h7.students===h7.wantSt&&h7.allChecked&&h7.open&&h7.s1open,h7);

// 8. 刪除前都會先問；按取消不刪
const h8=JSON.parse(await d.ev(`__confirms.length=0;window.__confirmAnswer=false;
const aid=PerformanceCore.song("s2").assignments[0].id;document.querySelector('.perf-group[data-aid="'+aid+'"] .perf-mini-x').click();${W}200${E}
${song("s2")}.querySelector(".perf-song-foot .btn").click();${W}200${E}
const kept={groups:PerformanceCore.song("s2").assignments.length,song:!!PerformanceCore.song("s2")};
window.__confirmAnswer=true;${song("s2")}.querySelector(".perf-song-foot .btn").click();${W}300${E}
return JSON.stringify({c:__confirms,kept,gone:!PerformanceCore.song("s2")})`));
ok("移除班級、刪除曲目前先問，按取消不刪",h8.c.length>=2&&/移除/.test(h8.c[0])&&/刪除曲目「平安夜」/.test(h8.c[1])&&h8.kept.song&&h8.kept.groups>0,h8);
ok("確定後才刪除曲目",h8.gone,h8);

// 9. 新增曲目：自動展開、游標在名稱；改名摘要跟著變
const h9=JSON.parse(await d.ev(`document.querySelector(".perf-section-head .btn").click();${W}400${E}
const s=PerformanceCore.current().songs.at(-1);const el=${'document.querySelector(\'.perf-song[data-song="\'+s.id+\'"]\')'};const f=document.activeElement;
f.value="鈴兒響叮噹";f.dispatchEvent(new Event("input",{bubbles:true}));
return JSON.stringify({open:el.open,focus:f.closest(".perf-song-name")!==null,title:s.title,sum:el.querySelector(".perf-song-title").innerText,s1:${song("s1")}.open})`));
ok("新增曲目：自動展開、游標在名稱，改名摘要跟著變",h9.open&&h9.focus&&h9.title==="鈴兒響叮噹"&&h9.sum==="鈴兒響叮噹",h9);

// 10. 任務與流程：刪除前先問
const h10=JSON.parse(await d.ev(`perfGoTab("todo");${W}300${E}__confirms.length=0;window.__confirmAnswer=false;
document.querySelector(".perf-task .perf-x").click();${W}200${E}const kept=PerformanceCore.current().tasks.length;window.__confirmAnswer=true;
document.querySelector(".perf-task .perf-x").click();${W}200${E}document.querySelector(".perf-flow .perf-x").click();${W}200${E}
return JSON.stringify({c:__confirms,kept,tasks:PerformanceCore.current().tasks.length,flow:PerformanceCore.current().flow.length,active:document.querySelector(".perf-tabs button.active")?.dataset.tab})`));
ok("任務、流程刪除前先問",h10.active==="todo"&&h10.c.length===3&&/刪除任務「確認服裝」/.test(h10.c[0])&&h10.kept===2&&h10.tasks===1&&h10.flow===0&&/刪除流程「集合」/.test(h10.c[2]),h10);

// 11. 學生端看到的聲部、匯出 CSV（iPad：網址不會立刻失效）
const h11=JSON.parse(await d.ev(`const g=PerformanceCore.group("s1","a1");PerformanceCore.setStudentPart("s1","a1",__st[0],"低音");${W}200${E}
const portal=StudentPortal.performances(__st[0]).find(r=>r.song.id==="s1")?.part;
perfGoTab("export");${W}300${E}const got=[];const oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){got.push(this.download)};
const rv=[];const orv=URL.revokeObjectURL;URL.revokeObjectURL=u=>rv.push(u);perfV82ExportCsv("song");${W}200${E}
HTMLAnchorElement.prototype.click=oc;URL.revokeObjectURL=orv;
const rows=perfV82RowsBySong(PerformanceCore.current());
return JSON.stringify({portal,got,rv:rv.length,row:rows.find(r=>r[5]===findById(state.students,__st[0]).name&&r[2]==="小星星")})`));
ok("學生端看到自己的聲部（低音）",h11.portal==="低音",h11);
ok("下載 CSV：檔名正確、網址不會立刻失效、名單帶聲部",h11.got[0]==="聖誕音樂會_曲目名單.csv"&&h11.rv===0&&h11.row?.[6]==="低音",h11);
await d.ev(`perfGoTab("songs");${W}200${E}${song("s1")}.open=true;${W}100${E}${song("s1")}.scrollIntoView({block:"start"})`);
await d.shot("pf-songs");

// 12. iPad 直立：每個分頁都不撐寬
const p=await device("new.html",{w:820,h:1180});
const h12=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}600${E}await firebaseDownloadAll();${W}600${E}document.querySelector('.nav button[data-page="performance"]').click();${W}300${E}
const wide=()=>document.documentElement.scrollWidth>innerWidth+1;const r={home:wide()};PerformanceCore.select("p1");${W}300${E}
for(const t of ["overview","songs","todo","export"]){perfGoTab(t);${W}300${E}if(t==="songs")document.querySelectorAll(".perf-song").forEach(x=>x.open=true);${W}100${E}r[t]=wide();}
${W}800${E}const dirty=syncStatus.dirty;return JSON.stringify({r,dirty})`));
ok("iPad 直立：首頁與 4 個分頁都不超出畫面",Object.values(h12.r).every(v=>v===false),h12);
ok("另一台讀取雲端後打開演出、切換分頁：不算成「尚未上傳」（兩台不會互相衝突）",h12.dirty===false,h12);
await p.ev(`perfGoTab("songs");${W}200${E}document.querySelector(".perf-song").open=true;document.querySelector(".perf-song").scrollIntoView({block:"start"})`);
await p.shot("pf-songs-ipad");

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
