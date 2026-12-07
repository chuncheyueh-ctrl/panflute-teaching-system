import {start,device,S} from "./lib.mjs"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-07 課程紀錄匯出 Excel
   - 課程紀錄上方「📤 匯出學期紀錄」：學期（上學期 8/1～1/31，日期可改）、範圍（這個班／同年級／整間學校，可再勾）
   - 逐堂紀錄：一堂課一列，含本週主線、流程完成情況、教材（發了什麼、學會什麼）、回家功課、固定課綱週次、升級考試人數；
     成長亮點和需要關心要勾才有；學期外、沒內容的日期不算
   - 進度對照：兩班以上才有，第幾堂 × 各班；曲目進度：同一首在各班的狀態
   - 檔案本身：zip 的 CRC 正確、每個 XML 都是合法的、有凍結窗格和自動換行 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const d=await device("new.html",{w:1180,h:820});
await d.send("Emulation.setTimezoneOverride",{timezoneId:"Asia/Taipei"});

// 0. 準備資料：A 校三年級（目前的班）、A 校三年級乙、B 校三年級、A 校五年級
const r0=JSON.parse(await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
const cA=findById(state.classes,classContext.classId);const sch=cA.schoolId;cA.name="三年級";
state.schools.push({id:"leSchB",name:"匯出B校",active:true});
state.classes.push({id:"leA2",schoolId:sch,name:"三年級乙",order:5,active:true},{id:"leB3",schoolId:"leSchB",name:"三年級",order:1,active:true},{id:"leA5",schoolId:sch,name:"五年級",order:6,active:true});
const sts=studentsByClass(cA.id);window.__cid=cA.id;window.__sch=sch;
classContext.termId="115-1";
// 第 1 堂 10/5：只有點名＋發譜、開始練一首曲目
setAttendance(sts[0].id,cA.id,"2026-10-05","present");
state.classMaterials=ensureArray(state.classMaterials);
state.classMaterials.push({id:"m1",classId:cA.id,schoolId:sch,termId:"115-1",date:"2026-10-05",type:"song",title:"小蜜蜂",status:"learned",learnedDate:"2026-10-12",at:"1"},
 {id:"m2",classId:cA.id,schoolId:sch,termId:"115-1",date:"2026-10-05",type:"score",title:"節奏譜一",note:"第1張",status:"given",at:"2"},
 {id:"m3",classId:"leA2",schoolId:sch,termId:"115-1",date:"2026-10-07",type:"song",title:"小蜜蜂",status:"practice",at:"3"},
 {id:"m4",classId:cA.id,schoolId:sch,termId:"115-1",date:"",type:"workbook",title:"習作二",status:"prepared",at:"4"});
// 第 2 堂 10/12：課程紀錄（主線、流程、作業、提醒、備註、成長亮點）
classContext.classId=cA.id;classContext.date="2026-10-12";
const rec=lessonRecord();rec.weeklyPlan.title="認識全音符";rec.weeklyPlan.goal="會數四拍";rec.weeklyPlan.taskText="拍手\\n吹長音";rec.weeklyPlan.sideQuest="自創節奏";
rec.todayFlow.tasks=[{title:"暖身",minutes:5,done:true,status:"done"},{title:"本週主線",minutes:20,done:true,status:"done"},{title:"個別檢查",minutes:10,done:false,status:"pending"}];
rec.todayFlow.homework="練小蜜蜂三次";rec.todayFlow.reminder="帶譜夾";rec.todayFlow.note="氣息進步";rec.growthHighlights.text="任琪第一次吹完整首";
// 升級考試：10/12 兩人通過（其中一筆是台灣凌晨、UTC 前一天）、一人沒過；別天的不算
state.examLogs.push({id:"e1",studentId:sts[0].id,type:"pass",to:{stageId:sts[0].stageId,level:2},date:"2026-10-12T02:00:00.000Z"},
 {id:"e2",studentId:sts[1].id,type:"pass",to:{stageId:sts[1].stageId,level:2},date:"2026-10-11T17:00:00.000Z"},
 {id:"e3",studentId:sts[2].id,type:"fail",date:"2026-10-12T03:00:00.000Z"},{id:"e4",studentId:sts[2].id,type:"pass",date:"2026-10-20T03:00:00.000Z"});
state.careNotes=ensureArray(state.careNotes);state.careNotes.push({id:"c1",studentId:sts[1].id,classId:cA.id,termId:"115-1",date:"2026-10-12",reason:"不專心",note:"坐前面",at:"x"});
// 學期外（7/20）的點名不算
setAttendance(sts[0].id,cA.id,"2026-07-20","present");
// 其他班：三年級乙 10/7 有點名；B 校三年級 10/8 有點名
setAttendance(sts[0].id,"leA2","2026-10-07","present");setAttendance(sts[0].id,"leB3","2026-10-08","present");
// 固定課綱：第 1 週 = 10/5
state.curriculumTemplates=ensureArray(state.curriculumTemplates);state.curriculumTemplates.push({id:"leTpl",name:"測試課綱",weeks:[{week:1,title:"認識排笛",goal:"拿法",items:""},{week:2,title:"全音符",goal:"四拍",items:""}]});
state.curriculumBindings=state.curriculumBindings||{};state.curriculumBindings["115-1__"+sch+"__"+cA.id]={templateId:"leTpl",week1Date:"2026-10-05",termId:"115-1",classId:cA.id};
saveState();classContext.date=today();
return JSON.stringify({cid:cA.id,names:sts.slice(0,3).map(s=>s.name),range:lessonExportTermRange("115-1"),range2:lessonExportTermRange("115-2")})`));
ok("學期日期：上學期 8/1～隔年 1/31，下學期 2/1～7/31",r0.range.from==="2026-08-01"&&r0.range.to==="2027-01-31"&&r0.range2.from==="2027-02-01"&&r0.range2.to==="2027-07-31",r0);

// 1. 介面：課程紀錄上方有按鈕；範圍切換
const r1=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="notes";render();${W}500${E}
const btn=[...document.querySelectorAll("#classroomBody .lesson-export-bar button")].find(b=>/匯出學期紀錄/.test(b.innerText));btn.click();${W}200${E}
const box=document.getElementById("lessonExportBox");const sc=()=>[...box.querySelectorAll(".lx-class-list input:checked")].map(i=>i.value);
const s0={term:box.querySelector("#lxTerm").value,from:box.querySelector("#lxFrom").value,to:box.querySelector("#lxTo").value,checked:sc(),labels:[...box.querySelectorAll(".lx-scope")].map(b=>b.innerText.replace(/\\s+/g," "))};
box.querySelector('.lx-scope[data-scope="grade"]').click();${W}100${E}const g=sc();
document.querySelector('#lessonExportBox .lx-scope[data-scope="school"]').click();${W}100${E}const s=sc();
document.querySelector('#lessonExportBox .lx-scope[data-scope="class"]').click();${W}100${E}const h1=document.getElementById("lxSheets").innerText;
document.querySelector('#lessonExportBox .lx-class-list input[value="leB3"]').click();${W}50${E}const h2=document.getElementById("lxSheets").innerText,sum=document.querySelector("#lessonExportBox .lx-classes summary").innerText;
return JSON.stringify({btn:!!btn,s0,g,s,h1,h2,sum,wide:document.documentElement.scrollWidth>innerWidth+1})`));
ok("課程紀錄上方有「📤 匯出學期紀錄」；預設這學期 8/1～1/31、只有這個班",r1.btn&&r1.s0.term==="115-1"&&r1.s0.from==="2026-08-01"&&r1.s0.to==="2027-01-31"&&r1.s0.checked.length===1&&r1.s0.checked[0]===r0.cid,r1);
ok("自己再勾一個班：數字和「幾張工作表」跟著變",/2 張/.test(r1.h1)&&/3 張.*進度對照/.test(r1.h2)&&/（2）/.test(r1.sum),r1);
ok("同年級＝各校的三年級（不含五年級）；整間學校＝A 校全部班（不含 B 校）",r1.g.length===3&&r1.g.includes("leA2")&&r1.g.includes("leB3")&&!r1.g.includes("leA5")&&r1.s.includes("leA5")&&r1.s.includes("leA2")&&!r1.s.includes("leB3"),r1);

// 2. 這個班：逐堂紀錄的內容
const r2=JSON.parse(await d.ev(`const x=lessonExportData({termId:"115-1",from:"2026-08-01",to:"2027-01-31",classIds:[__cid],private:false});
return JSON.stringify({names:x.sheets.map(s=>s.name),head:x.sheets[0].rows[0],rows:x.sheets[0].rows.slice(1),songs:x.sheets[x.sheets.length-1].rows})`));
const H=r2.head, col=n=>H.indexOf(n), R=r2.rows;
const row2=R.find(r=>r[col("日期")]==="2026-10-12")||[], row1=R.find(r=>r[col("日期")]==="2026-10-05")||[];
ok("一個班：2 張工作表（逐堂紀錄、曲目進度），沒有進度對照",r2.names.join()==="逐堂紀錄,曲目進度",r2.names);
ok("只算學期內、有內容的那 2 堂（7/20 不算），第幾堂、星期正確",R.length===2&&row1[col("第幾堂")]===1&&row2[col("第幾堂")]===2&&row1[col("星期")]==="一",R.map(r=>r.slice(0,5)));
ok("本週主線、目標、任務、支線、回家功課、提醒、備註都在",row2[col("本週主線")]==="認識全音符"&&row2[col("目標")]==="會數四拍"&&/拍手\n吹長音/.test(row2[col("任務")])&&row2[col("支線")]==="自創節奏"&&row2[col("回家功課")]==="練小蜜蜂三次"&&row2[col("提醒")]==="帶譜夾"&&row2[col("備註")]==="氣息進步",row2);
ok("課堂流程：✓暖身 ✓本週主線 ✗個別檢查，完成 2/3；沒填流程的那堂空白",row2[col("課堂流程")]==="✓暖身　✓本週主線　✗個別檢查"&&row2[col("流程完成")]==="2/3"&&row1[col("課堂流程")]==="",{a:row2[col("課堂流程")],b:row1[col("課堂流程")]});
ok("教材紀錄：10/5 發的譜和曲目；10/12 寫「⭐ 學會了：小蜜蜂」；印好還沒發的不算",/🎼譜：節奏譜一（第1張）（發下去了）/.test(row1[col("教材紀錄")])&&/小蜜蜂/.test(row1[col("教材紀錄")])&&/⭐ 學會了：小蜜蜂/.test(row2[col("教材紀錄")])&&!/習作二/.test(R.map(r=>r[col("教材紀錄")]).join()),{a:row1[col("教材紀錄")],b:row2[col("教材紀錄")]});
ok("固定課綱：10/5 第 1 週、10/12 第 2 週（含主題）",/^第 1 週｜認識排笛/.test(row1[col("固定課綱")])&&/^第 2 週｜全音符/.test(row2[col("固定課綱")]),{a:row1[col("固定課綱")],b:row2[col("固定課綱")]});
ok("升級考試：10/12 通過 2 人（台灣時間凌晨那筆也算這天）、未通過 1 人，只寫人數不寫名字",/^通過 2 人/.test(row2[col("升級考試")])&&/未通過 1 人/.test(row2[col("升級考試")])&&!r0.names.some(n=>row2[col("升級考試")].includes(n))&&row1[col("升級考試")]==="",row2[col("升級考試")]);
ok("沒勾的話不放成長亮點和需要關心（沒有學生名字）",col("成長亮點")<0&&col("需要關心")<0&&!JSON.stringify(R).includes("坐前面"),H);
ok("曲目進度：小蜜蜂「學會了 10/12」、節奏譜一「發下去了 10/5 發」、印好還沒發的習作二",JSON.stringify(r2.songs).includes("學會了 10/12")&&r2.songs.some(r=>r[1]==="節奏譜一"&&/發下去了 10\/5 發/.test(r[2]))&&r2.songs.some(r=>r[1]==="習作二"&&r[2]==="印好還沒發"),r2.songs);

// 3. 同年級、勾成長亮點與需要關心
const r3=JSON.parse(await d.ev(`const x=lessonExportData({termId:"115-1",from:"2026-08-01",to:"2027-01-31",classIds:lessonExportScope("grade",__cid),private:true});
return JSON.stringify({names:x.sheets.map(s=>s.name),head:x.sheets[0].rows[0],rows:x.sheets[0].rows.slice(1),cmp:x.sheets[1].rows,songs:x.sheets[2].rows})`));
const H3=r3.head, c3=n=>H3.indexOf(n);
const care=r3.rows.find(r=>r[c3("日期")]==="2026-10-12");
ok("同年級：3 張工作表，逐堂紀錄有 3 個班共 4 堂",r3.names.join()==="逐堂紀錄,進度對照,曲目進度"&&r3.rows.length===4&&new Set(r3.rows.map(r=>r[0]+r[1])).size===3,r3.rows.map(r=>r.slice(0,4)));
ok("勾了：有成長亮點、需要關心（名字＋原因＋一句話）",care[c3("成長亮點")]==="任琪第一次吹完整首"&&care[c3("需要關心")]===`${r0.names[1]}：不專心，坐前面`,care.slice(-2));
ok("進度對照：第 1 堂各班並排（日期＋教材），同名的班會加學校名",r3.cmp[0].length===4&&r3.cmp[0].some(h=>/匯出B校 三年級/.test(h))&&r3.cmp.length===3&&/^10\/5（一）/.test(r3.cmp[1][1])&&/小蜜蜂/.test(r3.cmp[1][1])&&/^10\/7/.test(r3.cmp[1][2])&&/主線：認識全音符/.test(r3.cmp[2][1])&&r3.cmp[2][2]==="",r3.cmp);
ok("曲目進度：小蜜蜂一列，A 班學會了、乙班練習中",(()=>{const s=r3.songs.find(r=>r[1]==="小蜜蜂");return s&&/學會了/.test(s[2])&&/練習中 10\/7 發/.test(s[3])&&s[4]===""})(),r3.songs);

// 4. 按下載：產生的 .xlsx 檔本身
const r4=JSON.parse(await d.ev(`const box=document.getElementById("lessonExportBox");box.querySelector('.lx-scope[data-scope="grade"]').click();${W}100${E}
document.querySelector("#lessonExportBox #lxPrivate").click();document.querySelector("#lessonExportBox #lxGo").click();${W}300${E}
const L=window.__lessonExportLast;const b=L.bytes;let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));
return JSON.stringify({name:L.name,lessons:L.lessons,classes:L.classes,toast:document.getElementById("btToastBox")?.innerText||"",b64:btoa(s)})`));
const buf=Buffer.from(r4.b64,"base64");fs.writeFileSync(path.join(S,"le-export.xlsx"),buf);const files={};let crcOk=true;
for(let p=0;buf.readUInt32LE(p)===0x04034b50;){const crc=buf.readUInt32LE(p+14),size=buf.readUInt32LE(p+18),nl=buf.readUInt16LE(p+26),el=buf.readUInt16LE(p+28);const name=buf.toString("utf8",p+30,p+30+nl);const data=buf.subarray(p+30+nl+el,p+30+nl+el+size);if(zlib.crc32(data)!==crc)crcOk=false;files[name]=data.toString("utf8");p+=30+nl+el+size}
ok("下載：檔名有學期和年級、提示匯出幾班幾堂",/^課程紀錄_115學年上學期_三年級（3 班）\.xlsx$/.test(r4.name)&&r4.lessons===4&&/已匯出 3 班、4 堂課/.test(r4.toast),{name:r4.name,toast:r4.toast});
ok("xlsx 檔：zip 結構和 CRC 正確，必要的檔案都在",crcOk&&["[Content_Types].xml","_rels/.rels","xl/workbook.xml","xl/_rels/workbook.xml.rels","xl/styles.xml","xl/worksheets/sheet1.xml","xl/worksheets/sheet2.xml","xl/worksheets/sheet3.xml"].every(n=>files[n]),Object.keys(files));
const xmlOk=JSON.parse(await d.ev(`const f=${JSON.stringify(files)};const bad=Object.entries(f).filter(([n,t])=>new DOMParser().parseFromString(t,"application/xml").querySelector("parsererror")).map(([n])=>n);return JSON.stringify(bad)`));
const s1=files["xl/worksheets/sheet1.xml"]||"";
ok("每個 XML 都合法；工作表名稱、凍結第一列、自動換行、篩選、中文和換行都寫進去",xmlOk.length===0&&/name="逐堂紀錄"/.test(files["xl/workbook.xml"])&&/state="frozen"/.test(s1)&&/wrapText="1"/.test(files["xl/styles.xml"])&&/<autoFilter/.test(s1)&&s1.includes("認識全音符")&&s1.includes("拍手\n吹長音"),{xmlOk});

console.log("errs",d.errs,"fails",fail);done(fail?1:0);
