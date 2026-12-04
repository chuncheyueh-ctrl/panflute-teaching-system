import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},200000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-04 兩台裝置自動合併
   情境：iPad 上課後忘了上傳，隔天學校桌機又改又上傳 → iPad 上傳時自動把兩邊合在一起，不再二選一
   - 規則（直接測 syncMerge）：兩邊新增都留、只改一邊用那邊、刪除、點數與庫存相加、兩邊都改用比較晚的、刪掉又被改的保留、出席與成績重複只留一筆
   - 流程：沒衝突直接合併上傳；成績兩邊都改要老師選；一邊刪一邊改會列出來；沒有基準時退回原本的二選一
   （假雲端在測試伺服器裡，不碰正式 Firebase） */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const status=`document.getElementById("syncStatusBar")?.innerText.replace(/\\s+/g," ")||""`;
const nextDay=`await firebaseDb.ref("battleSystem/sessionLock").set(null);`; /* 隔天：上一台的編輯鎖早就過期 */
const P=await device("new.html",{w:1366,h:900}), I=await device("new.html",{w:1180,h:820});

// 1. 規則
const r1=JSON.parse(await I.ev(`hideDeviceLockWarning?.();
const base={points:{a:10,b:5},rewards:[{id:"r1",name:"貼紙",stock:10},{id:"r2",name:"筆",stock:3}],pointLogs:[{id:"p1",v:1}],
 students:[{id:"a",name:"小明",seat:"1"},{id:"b",name:"小華",seat:"2"},{id:"c",name:"小美",seat:"3"}],settings:{x:1,y:1,tags:["甲","乙"]},
 attendance:[],scoreRecords:[{id:"s1",examId:"e1",classId:"k",studentId:"a",written:80}],scoreExams:[{id:"e1",name:"期中考"}],classMaterials:[{id:"m1",title:"小星星",status:"given"}]};
const L=JSON.parse(JSON.stringify(base)),C=JSON.parse(JSON.stringify(base));
L.points.a=13;C.points.a=12;C.points.b=7;                  /* 點數：a 兩邊各加 → 相加；b 只有雲端改 */
L.rewards[0].stock=9;C.rewards[0].stock=9;                 /* 庫存：各兌換 → 相加 */
L.pointLogs.push({id:"p2",v:3});C.pointLogs.push({id:"p3",v:2});  /* 兩邊新增 */
L.students[0].name="小明明";                                /* 只有這台改 */
C.students[1].seat="20";                                   /* 只有雲端改 */
L.students[2].name="小美美";C.students[2].name="美美";      /* 兩邊都改（不是成績）→ 用比較晚的 */
C.students=C.students.filter(s=>s.id!=="a");               /* 雲端刪掉 a，但這台改了 a 的名字 → 保留 */
L.classMaterials=[];                                       /* 這台刪掉、雲端沒動 → 刪掉 */
L.settings.tags.push("丙");C.settings.tags=C.settings.tags.filter(t=>t!=="甲");C.settings.y=2;
L.scoreRecords[0].written=85;C.scoreRecords[0].written=88; /* 成績兩邊都改 → 問老師 */
L.attendance.push({id:"aL",studentId:"b",classId:"k",date:"2026-12-03",status:"present"});C.attendance.push({id:"aC",studentId:"b",classId:"k",date:"2026-12-03",status:"late"});
L.scoreRecords.push({id:"sL",examId:"e1",classId:"k",studentId:"b",written:70});C.scoreRecords.push({id:"sC",examId:"e1",classId:"k",studentId:"b",written:75});
L.scoreRecords.push({id:"sL2",examId:"e1",classId:"k",studentId:"c",written:90});C.scoreRecords.push({id:"sC2",examId:"e1",classId:"k",studentId:"c",written:90});
const {merged:M,ctx}=syncMerge(base,L,C,{newer:"cloud"});
const st=id=>M.students.find(s=>s.id===id);
return JSON.stringify({pa:M.points.a,pb:M.points.b,stock:M.rewards[0].stock,logs:M.pointLogs.map(x=>x.id).join(),a:st("a")?.name,bSeat:st("b")?.seat,c:st("c")?.name,
 mats:M.classMaterials.length,tags:M.settings.tags.join(),y:M.settings.y,
 att:M.attendance.map(x=>x.id).join(),srA:M.scoreRecords.find(x=>x.id==="s1")?.written,srB:M.scoreRecords.filter(x=>x.studentId==="b").map(x=>x.id).join(),srC:M.scoreRecords.filter(x=>x.studentId==="c").length,
 ask:ctx.ask.map(x=>syncItemLabel(x,M)+"="+syncValueText(x.l,x)+"/"+syncValueText(x.c,x)),auto:ctx.auto.map(x=>x.pat),kept:ctx.kept.map(x=>x.pat+":"+x.side)})`));
ok("點數兩邊各加：10 → 這台 +3、雲端 +2 = 15；只改一邊的照那邊",r1.pa===15&&r1.pb===7,r1);
ok("獎品庫存兩邊各兌換一個：10 → 8",r1.stock===8,r1);
const r1b=JSON.parse(await I.ev(`return JSON.stringify(syncMerge({rewards:[{id:"r",stock:2}]},{rewards:[{id:"r",stock:0}]},{rewards:[{id:"r",stock:1}]}).merged.rewards[0].stock)`));
ok("庫存相減不會變成負的",r1b===0,r1b);
const r1c=JSON.parse(await I.ev(`const m=syncMerge({points:{a:10},rewards:[{id:"r",stock:5}]},{points:{a:13},rewards:[{id:"r",stock:4}]},{points:{a:13},rewards:[{id:"r",stock:4}]}).merged;return JSON.stringify({p:m.points.a,s:m.rewards[0].stock})`));
const r1d=JSON.parse(await I.ev(`const m=syncMerge({a:{tags:[],note:""}},{a:{note:"",tags:[]}},{a:{}}).merged;const m2=syncMerge({x:[]},{x:[],y:""},{}).merged;return JSON.stringify({a:m.a,m2})`));
ok("空的清單、空白欄位（雲端存檔會丟掉）不算修改；資料本身保持原樣",JSON.stringify(r1d.a)==='{"note":"","tags":[]}'&&JSON.stringify(r1d.m2)==='{"x":[],"y":""}',r1d);
ok("兩邊剛好都 +3、都兌換一個：還是相加（16、庫存 3）",r1c.p===16&&r1c.s===3,r1c);
ok("兩邊各新增的紀錄都留下",r1.logs==="p1,p3,p2",r1);
ok("只有一邊改的欄位照那邊（這台改名字、雲端改座號）",r1.bSeat==="20"&&r1.c==="美美",r1);
ok("一邊刪掉、另一邊有改：保留並列出來",r1.a==="小明明"&&r1.kept.includes("students[]:local"),r1);
ok("這台刪掉、雲端沒動：刪掉",r1.mats===0,r1);
ok("清單（標籤）兩邊各加各刪都算進去；設定只改一邊照那邊",r1.tags==="乙,丙"&&r1.y===2,r1);
ok("同一位學生同一天兩邊各記一筆出席：只留一筆（用比較晚的那邊），列在自動處理",r1.att==="aC"&&r1.auto.includes("attendance[]"),r1);
ok("同一筆成績兩邊都改：問老師（標題寫學生、考試、欄位），先放比較晚的那邊",r1.srA===88&&r1.ask.includes("小明明｜期中考 紙筆=85/88"),r1);
ok("同一場考試兩邊各新增一筆成績：分數不同要問、分數相同只留一筆",r1.srB==="sC"&&r1.ask.includes("小華｜期中考=紙筆 70/紙筆 75")&&r1.srC===1&&r1.ask.length===2,r1);
ok("不是成績的兩邊都改（名字）：自動用比較晚的",r1.auto.includes("students[].name"),r1);

const r1e=JSON.parse(await I.ev(`const mk=n=>Array.from({length:n},(_, i)=>({id:"x"+i,studentId:"s"+(i%300),classId:"k"+(i%12),date:"2026-"+String(1+i%12).padStart(2,"0")+"-10",status:"present",note:"",v:i}));
const base={attendance:mk(8000),pointLogs:mk(6000),growthLogs:mk(3000),points:Object.fromEntries(Array.from({length:300},(_, i)=>["s"+i,i]))};
const L=JSON.parse(JSON.stringify(base)),C=JSON.parse(JSON.stringify(base));L.attendance.push({id:"nl",studentId:"s1",classId:"k1",date:"2026-12-04",status:"late"});C.pointLogs[5].v=-1;L.points.s1=99;
const t=performance.now();const {merged}=syncMerge(base,L,C,{newer:"cloud"});const ms=performance.now()-t;
console.log("mergeMs",ms);return JSON.stringify({ms:Math.round(ms),n:merged.attendance.length,v:merged.pointLogs[5].v,p:merged.points.s1})`));
ok("大量資料（1.7 萬筆）合併 1.5 秒內完成，結果正確",r1e.ms<1500&&r1e.n===8001&&r1e.v===-1&&r1e.p===99,r1e);

// 2. 流程：iPad 上課記了東西沒上傳；隔天桌機又改、上傳；iPad 上傳時自動合併
await P.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_device_name","學校桌機");
window.__cid=classContext.classId;window.__s=studentsByClass(__cid).map(s=>s.id);
state.points[__s[0]]=10;state.points[__s[1]]=10;state.scoreExams=ensureArray(state.scoreExams);state.scoreExams.push({id:"mgE",name:"期中考",classId:__cid,termId:classContext.termId});
state.scoreRecords=ensureArray(state.scoreRecords);state.scoreRecords.push({id:"mgR",examId:"mgE",classId:__cid,studentId:__s[1],written:80});
state.rewards=ensureArray(state.rewards);state.rewards.push({id:"mgW",name:"橡皮擦",cost:3,stock:5,active:true});saveState();
await firebaseUploadAll(true,true);`);
await I.ev(`localStorage.setItem("bt_device_name","iPad");await firebaseDownloadAll();${W}600${E}window.__cid=classContext.classId;window.__s=studentsByClass(__cid).map(s=>s.id);`);
const i2=JSON.parse(await I.ev(`const base=await loadSyncBase();
setAttendance(__s[2],__cid,classContext.date,"present");addPoints(__s[0],3,"iPad 加點");addGrowthLog(__s[0],"attitude",5,"專心");${W}3500${E}
findById(state.rewards,"mgW").name="橡皮擦（新款）";saveState();${W}300${E}
return JSON.stringify({base:!!base&&base.ms===state.backupMeta.cloudBaseMs,dirty:syncStatus.dirty})`));
ok("讀取雲端後這台存了「上次同步」的基準",i2.base&&i2.dirty,i2);
const p2=JSON.parse(await P.ev(`${nextDay}addPoints(__s[0],2,"桌機加點");state.assignments=ensureArray(state.assignments);state.assignments.push({id:"mgA",classId:__cid,termId:classContext.termId,title:"習作第 2 課",date:today(),scores:{},mode:"grade"});
state.rewards=state.rewards.filter(r=>r.id!=="mgW");saveState();${W}300${E}const r=await guardedFirebaseUpload(true);return JSON.stringify({r})`));
ok("桌機改了東西照常上傳",p2.r===true,p2);
const i3=JSON.parse(await I.ev(`${W}1500${E}const sb=${status};const btn=document.querySelector("#syncStatusBar .sync-actions button")?.innerText;const box=document.getElementById("cloudNewerBox")?.innerText.replace(/\\s+/g," ")||"";
${nextDay}const r=await guardedFirebaseUpload(false);${W}600${E}
const att=state.attendance.find(a=>a.studentId===__s[2]&&a.date===classContext.date)?.status;
const cloud=(await firebaseDb.ref("battleSystem/main").once("value")).val();const cs=cloud.state;
const report=document.getElementById("syncMergeReport")?.innerText.replace(/\\s+/g," ")||"";
return JSON.stringify({sb,btn,box,r,att,pts:state.points[__s[0]],asg:!!findById(state.assignments,"mgA"),gl:state.growthLogs.some(g=>g.studentId===__s[0]&&g.feedback==="專心"),
 rw:findById(state.rewards,"mgW")?.name,cloudPts:cs.points[__s[0]],cloudAtt:ensureArray(cs.attendance).some(a=>a.studentId===__s[2]&&a.date===classContext.date),cloudAsg:ensureArray(cs.assignments).some(a=>a.id==="mgA"),
 dirty:syncStatus.dirty,newer:syncStatus.cloudIsNewer,toast:document.getElementById("btToastBox")?.innerText||"",merge:state.backupMeta.lastMerge,report,s:${status},dialog:!!document.getElementById("syncMergeBox"),
 base:(await loadSyncBase())?.ms===cloud.updatedAt,confirms:__confirms.length})`));
console.log(i3);
ok("iPad：狀態列和提醒都改成「🔀 合併兩邊」",/這台也有/.test(i3.sb)&&/合併兩邊/.test(i3.btn)&&/合併兩邊/.test(i3.box)&&/兩邊都不會不見/.test(i3.box),i3);
ok("iPad 按上傳：不用二選一，直接合併並上傳",i3.r===true&&!i3.dialog&&!i3.dirty&&!i3.newer&&/已同步/.test(i3.s),i3);
ok("合併後兩邊的修改都在：iPad 的出席、成長日誌＋桌機的作業；點數 10 +3 +2 = 15",i3.att==="present"&&i3.gl&&i3.asg&&i3.pts===15,i3);
ok("雲端也是合併後的版本，基準跟著更新",i3.cloudPts===15&&i3.cloudAtt&&i3.cloudAsg&&i3.base,i3);
ok("提示「已合併學校桌機的 N 筆修改」",/已合併學校桌機的 \d+ 筆修改/.test(i3.toast)&&i3.merge?.device==="學校桌機"&&i3.merge.fromCloud>0,i3);
ok("桌機刪掉的獎品 iPad 有改名：保留，合併後列出來請老師看",i3.rw==="橡皮擦（新款）"&&/橡皮擦（新款）/.test(i3.report)&&/先保留/.test(i3.report),i3);
await I.shot("mg-report");
const p3=JSON.parse(await P.ev(`${W}1500${E}const box=document.getElementById("cloudNewerBox")?.innerText||"";await firebaseDownloadAll();${W}500${E}
return JSON.stringify({box,pts:state.points[__s[0]],att:state.attendance.some(a=>a.studentId===__s[2]&&a.date===classContext.date)})`));
ok("桌機：沒有未上傳的，照常提醒可以讀取；讀取後看得到 iPad 的出席、點數 15",/可以放心讀取/.test(p3.box)&&p3.pts===15&&p3.att,p3);

// 3. 成績兩邊都改：要老師選
await I.ev(`document.getElementById("syncMergeReport")?.remove();await firebaseDownloadAll();${W}500${E}`);
await I.ev(`state.scoreRecords.find(r=>r.id==="mgR").written=85;saveState();${W}300${E}`);
await P.ev(`${nextDay}state.scoreRecords.find(r=>r.id==="mgR").written=88;saveState();${W}300${E}await guardedFirebaseUpload(true);`);
const i4=JSON.parse(await I.ev(`${W}1500${E}${nextDay}const silent=await guardedFirebaseUpload(true);${W}300${E}const silentDialog=!!document.getElementById("syncMergeBox");const notice=!!document.getElementById("cloudNewerBox");
const btn=[...document.querySelectorAll("#syncStatusBar .sync-actions button")].find(b=>/合併兩邊/.test(b.innerText));btn.click();${W}1200${E}
const box=document.getElementById("syncMergeBox");const txt=box?.innerText.replace(/\\s+/g," ")||"";
const rows=[...box.querySelectorAll(".sm-row")].map(r=>({label:r.querySelector(".sm-label").innerText,picks:[...r.querySelectorAll(".sm-pick")].map(b=>b.innerText.replace(/\\s+/g," ")+(b.classList.contains("on")?"*":""))}));
const beforeCloud=(await firebaseDb.ref("battleSystem/main/state/scoreRecords").once("value")).val().find(r=>r.id==="mgR").written;
box.querySelector('.sm-row .sm-pick[data-side="local"]').click();${W}150${E}const picked=document.querySelector('#syncMergeBox .sm-pick[data-side="local"]').classList.contains("on");
document.querySelector("#syncMergeBox .sm-go").click();${W}1500${E}
const cloud=(await firebaseDb.ref("battleSystem/main/state/scoreRecords").once("value")).val().find(r=>r.id==="mgR").written;
return JSON.stringify({silent,silentDialog,notice,txt,rows,beforeCloud,picked,local:state.scoreRecords.find(r=>r.id==="mgR").written,cloud,gone:!document.getElementById("syncMergeBox"),dirty:syncStatus.dirty,n:state.scoreRecords.filter(r=>r.id==="mgR").length,name:findById(state.students,__s[1]).name})`));
console.log(i4);
ok("自動上傳（不跳視窗的）遇到成績衝突：不自己決定、不跳視窗，留提醒",i4.silent===false&&!i4.silentDialog&&i4.notice,i4);
ok("摘要只算各自真的改的：桌機「成績 1 筆」、這台「成績 1 筆」",/學校桌機（今天 \d\d:\d\d 上傳）：成績 1 筆/.test(i4.txt)&&/這台（iPad）：成績 1 筆/.test(i4.txt),i4.txt);
ok("按「🔀 合併兩邊」：列出兩邊各改了什麼，成績那筆兩個都列、預設選比較晚改的（桌機）",/學校桌機/.test(i4.txt)&&/1 筆成績兩邊都改了/.test(i4.txt)&&i4.rows.length===1&&i4.rows[0].label===`${i4.name}｜期中考 紙筆`&&i4.rows[0].picks.join("|")==="這台：85|學校桌機：88*",i4);
ok("選之前不會動到雲端；選「這台：85」→ 合併上傳後兩邊都是 85",i4.beforeCloud===88&&i4.picked&&i4.local===85&&i4.cloud===85&&i4.gone&&!i4.dirty&&i4.n===1,i4);

// 4. 沒有基準（更新後第一次）：退回原本的二選一，不會亂合併
await I.ev(`state.points[__s[1]]=99;saveState();${W}300${E}`);
await P.ev(`${W}1500${E}await firebaseDownloadAll();${W}300${E}${nextDay}state.points[__s[1]]=1;saveState();${W}300${E}await guardedFirebaseUpload(true);`);
const i5=JSON.parse(await I.ev(`${W}1500${E}await BTMainStore.put(SYNC_BASE_KEY,"");__alerts.length=0;${nextDay}await syncMergeNow();${W}300${E}
const box=document.getElementById("cloudWarningBox");const btns=[...(box?.querySelectorAll("button")||[])].map(b=>b.innerText);
return JSON.stringify({alert:__alerts.at(-1)||"",btns,pts:state.points[__s[1]],cloud:(await firebaseDb.ref("battleSystem/main/state/points").once("value")).val()[__s[1]]})`));
ok("沒有基準：說明沒辦法自動合併，打開原本的「讀取雲端／強制上傳」，兩邊都沒被動",/沒辦法自動合併/.test(i5.alert)&&i5.btns.some(b=>/讀取雲端/.test(b))&&i5.btns.some(b=>/強制上傳/.test(b))&&!i5.btns.some(b=>/合併/.test(b))&&i5.pts===99&&i5.cloud===1,i5);

// 5. 深色、iPad 直立：選擇視窗不超出畫面
await I.ev(`hideCloudWarning();await firebaseDownloadAll();${W}800${E}state.scoreRecords.find(r=>r.id==="mgR").written=60;saveState();${W}300${E}`);
await P.ev(`${W}1500${E}await firebaseDownloadAll();${W}300${E}${nextDay}state.scoreRecords.find(r=>r.id==="mgR").written=61;saveState();${W}300${E}await guardedFirebaseUpload(true);`);
await I.ev(`${W}1500${E}${nextDay}`);
await I.send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
const r7=JSON.parse(await I.ev(`toggleThemeMode();${W}200${E}await syncMergeNow();${W}1200${E}const m=document.querySelector("#syncMergeBox .sm-modal");const r=m?.getBoundingClientRect();
const bright=el=>{if(!el)return "missing";const x=(getComputedStyle(el).backgroundColor.match(/\\d+(\\.\\d+)?/g)||[]).map(Number);return (x[3]===undefined||x[3]>0.5)&&(x[0]+x[1]+x[2])/3>200};
const res={fit:!!r&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,w:document.documentElement.scrollWidth>innerWidth+1,modal:bright(m),on:bright(document.querySelector("#syncMergeBox .sm-pick.on")),sides:bright(document.querySelector("#syncMergeBox .sm-sides"))};
return JSON.stringify(res)`));
await I.shot("mg-dialog-ipad-dark");
ok("iPad 直立、深色：合併視窗在畫面內、沒有亮底",r7.fit&&!r7.w&&r7.modal===false&&r7.on===false&&r7.sides===false,r7);
await I.ev(`toggleThemeMode();`);
await I.send("Emulation.setDeviceMetricsOverride",{width:1180,height:820,deviceScaleFactor:1,mobile:false});
await I.ev(`${W}200${E}`);await I.shot("mg-dialog");

console.log("errs",P.errs,I.errs,"fails",fail);done(fail||P.errs.length||I.errs.length?1:0);
