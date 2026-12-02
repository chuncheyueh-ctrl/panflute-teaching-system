import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-02 第二批
   5. 抽人：只抽今天有到的；可以不重複；抽到的可以 +1 點
   6. 全班加點：只加今天有到的（請假、病假、缺席不加），可以復原
   7. 開始上課精簡小卡：只有座號、名字、點數；16 人以上自動精簡，可切換
   8. 學期摘要／期末小卡：多了回家功課、忘帶、病假
   9. 需要關心：統計排行新分頁，列出常缺席、常忘帶、功課常沒做、好幾堂沒紀錄的同學
   + 病假：出席狀態多一種，不算出席、不加點、不算缺席 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const dayStr=off=>`(()=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+(${off}));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")})()`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
window.__cid=classContext.classId;classContext.date=today();
const base=state.students[0];window.__mk=(name,seat)=>{const id=makeId();state.students.push({...base,id,name,seat:String(seat)});state.enrollments.push({id:makeId(),studentId:id,classId:__cid});return id;};
window.__x=[__mk("病假生",21),__mk("請假生",22),__mk("缺席生",23)];saveState();
window.__ids=studentsByClass(__cid).map(s=>s.id);window.__pt=id=>Number(state.points[id]||0);`);

// 病假：點名頁
const r0=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";render();${W}300${E}
const card=n=>[...document.querySelectorAll("#studentCards .rc-card")].find(c=>c.innerText.includes(n));
const btns=[...card("病假生").querySelectorAll(".rc-btn")].map(b=>b.innerText.trim()).slice(0,5);
const p0=__pt(__x[0]);card("病假生").querySelector(".rc-btn.rc-sick").click();${W}300${E}
const r={btns,status:attendanceStatus(__x[0],__cid,today()),pill:card("病假生").querySelector(".status-pill").innerText,on:card("病假生").querySelector(".rc-btn.rc-sick").classList.contains("on"),pts:__pt(__x[0])-p0};
setAttendance(__x[0],__cid,today(),"present");${W}200${E}r.p1=__pt(__x[0])-p0;setAttendance(__x[0],__cid,today(),"sick");${W}200${E}r.p2=__pt(__x[0])-p0;
setAttendance(__x[1],__cid,today(),"leave");setAttendance(__x[2],__cid,today(),"absent");${W}200${E}
classroomTab="attendance";render();${W}300${E}r.chips=document.querySelector(".attendance-summary")?.innerText.replace(/\\s+/g," ");
r.cell=[...document.querySelectorAll(".attendance-cell.status-sick")].length;r.short=attendanceShortText("sick");
cycleAttendance(__x[1],__cid,today());${W}200${E}r.cyc1=attendanceStatus(__x[1],__cid,today());cycleAttendance(__x[1],__cid,today());${W}200${E}r.cyc2=attendanceStatus(__x[1],__cid,today());
setAttendance(__x[1],__cid,today(),"leave");${W}200${E}classroomTab="rollcall";render();${W}200${E}return JSON.stringify(r)`));
ok("點名按鈕多了「病假」（在請假和缺席中間）",r0.btns.join(",").includes("請假,病假,缺席"),r0);
ok("按病假：狀態是病假、按鈕亮起、不加出席點；從出席改病假會把出席點收回",r0.status==="sick"&&r0.pill==="病假"&&r0.on&&r0.pts===0&&r0.p1>0&&r0.p2===0,r0);
ok("出席表：上方有「病假 1」，格子顯示「病」；點格子的順序是 請假 → 病假 → 遲到",/病假 1/.test(r0.chips)&&r0.cell>=1&&r0.short==="病"&&r0.cyc1==="sick"&&r0.cyc2==="late",r0);

// 病假：開始上課小卡
const r0b=JSON.parse(await d.ev(`enterStartClassMode();${W}900${E}
const c=sid=>document.querySelector('.v1529-card[data-student-id="'+sid+'"]');const r={label:c(__x[0]).querySelector(".v1529-att").innerText,muted:c(__x[0]).classList.contains("muted")};
v1529CycleAttendance(__x[1]);${W}300${E}r.c1=attendanceStatus(__x[1],__cid,today());v1529CycleAttendance(__x[1]);${W}300${E}r.c2=attendanceStatus(__x[1],__cid,today());
setAttendance(__x[1],__cid,today(),"leave");renderStartClassMode();${W}300${E}
v1529SelectStudent(__x[0]);${W}500${E}r.opt=[...document.querySelectorAll(".v1529-sheet select option")].map(o=>o.textContent).join(",");r.sel=document.querySelector(".v1529-sheet select")?.value;v1529ClearSelection();${W}300${E}
return JSON.stringify(r)`));
ok("開始上課小卡：顯示「病假」、變灰；點狀態的順序 請假 → 病假 → 缺席",r0b.label==="病假"&&r0b.muted&&r0b.c1==="sick"&&r0b.c2==="absent",r0b);
ok("學生詳細面板的出席選單也有病假（目前選著病假）",/病假/.test(r0b.opt)&&r0b.sel==="sick",r0b);

// 6. 全班加點
const r6=JSON.parse(await d.ev(`v1529AllPresent();${W}400${E}document.querySelectorAll(".bt-toast").forEach(t=>t.remove());const here=__ids.filter(id=>["present","late"].includes(attendanceStatus(id,__cid,today())));
const p0=Object.fromEntries(__ids.map(id=>[id,__pt(id)]));
[...document.querySelectorAll("#app button")].find(b=>/全班加點/.test(b.innerText)).click();${W}300${E}
const m=document.getElementById("classPoints");const t0=m.innerText.replace(/\\s+/g," ");
m.querySelectorAll(".cp-amt")[1].click();${W}100${E}document.getElementById("classPointsReason").value="合奏很整齊";
const go=document.querySelector("#classPoints .cp-go").innerText;document.querySelector("#classPoints .cp-go").click();${W}400${E}
const diff=Object.fromEntries(__ids.map(id=>[id,__pt(id)-p0[id]]));const log=state.pointLogs.at(-1);
const toast=[...document.querySelectorAll(".bt-toast")].map(t=>t.innerText).join("|");const cardPts=document.querySelector('.v1529-card[data-student-id="'+here[0]+'"]')?.innerText||"";
return JSON.stringify({here:here.length,t0,go,diff,reason:log.reason,cls:log.classId===__cid,toast,closed:!document.getElementById("classPoints"),dirty:syncStatus.dirty,hereIds:here,cardPts,p0:p0[here[0]]})`));
ok("全班加點視窗：列出不加的人（請假、病假、缺席）",/病假生（病假）/.test(r6.t0)&&/請假生（請假）/.test(r6.t0)&&/缺席生（缺席）/.test(r6.t0),r6.t0);
ok("選 +2：今天有到的每人 +2，請假／病假／缺席的不加；紀錄寫原因和班級",r6.go===`全班 +2 點（${r6.here} 位）`&&r6.hereIds.every(id=>r6.diff[id]===2)&&r6.diff[JSON.parse(await d.ev(`return JSON.stringify(__x[0])`))]===0&&/合奏很整齊/.test(r6.reason)&&r6.cls&&r6.closed&&r6.dirty,r6);
ok("加完小卡上的點數馬上更新，下方提示可以復原",r6.cardPts.includes(`🎁 ${r6.p0+2}`)&&/已幫 \d+ 位各加 2 點/.test(r6.toast),r6);
const r6b=JSON.parse(await d.ev(`const p=Object.fromEntries(__ids.map(id=>[id,__pt(id)]));[...document.querySelectorAll(".bt-toast")].find(t=>/已幫/.test(t.innerText)).querySelector("button").click();${W}300${E}
return JSON.stringify(Object.fromEntries(__ids.map(id=>[id,p[id]-__pt(id)])))`));
ok("按復原：加過的每人收回 2 點，其他人不變",Object.keys(r6b).length===Object.keys(r6.diff).length&&Object.entries(r6b).every(([id,v])=>v===r6.diff[id]),{r6b,diff:r6.diff});

// 5. 抽人
const r5=JSON.parse(await d.ev(`localStorage.removeItem("bt_pick_done");localStorage.removeItem("bt_pick_repeat");
[...document.querySelectorAll("#app button")].find(b=>/抽人/.test(b.innerText)).click();${W}1200${E}
const m=document.getElementById("pickStudent");const first=m.querySelector(".pick-name")?.innerText;const info=m.querySelector(".pick-info").innerText;
const names=[first];for(let i=0;i<10;i++){const b=document.querySelector("#pickStudent .pick-again");if(!b)break;b.click();${W}1000${E}names.push(document.querySelector("#pickStudent .pick-name")?.innerText);}
const end=document.querySelector("#pickStudent .pick-info").innerText;const reset=!!document.querySelector("#pickStudent .pick-reset");
const allowed=__ids.filter(id=>["present","late"].includes(attendanceStatus(id,__cid,today()))).map(id=>findById(state.students,id).name);
return JSON.stringify({names:names.filter(Boolean),info,end,reset,allowed})`));
ok("抽人：只抽今天有到的；不重複，全部抽完顯示「每位都抽過了」",r5.names.length===r5.allowed.length&&new Set(r5.names).size===r5.names.length&&r5.names.every(n=>r5.allowed.includes(n))&&/每位都抽過了/.test(r5.end)&&r5.reset&&new RegExp(`從今天有到的 ${r5.allowed.length} 位裡抽`).test(r5.info),r5);
const r5b=JSON.parse(await d.ev(`document.querySelector("#pickStudent .pick-reset").click();${W}1200${E}
const name=document.querySelector("#pickStudent .pick-name").innerText;const st=state.students.find(s=>s.name===name);const p0=__pt(st.id);
document.querySelector("#pickStudent .pick-point").click();${W}200${E}const b=document.querySelector("#pickStudent .pick-point");
const r={once:__pt(st.id)-p0,dis:b.disabled,label:b.innerText,done:document.querySelector("#pickStudent .pick-done")?.innerText||""};b.click();${W}100${E}r.twice=__pt(st.id)-p0;
document.querySelector("#pickStudent .hw-bonus input").click();${W}200${E}r.rep=localStorage.getItem("bt_pick_repeat");r.again=!!document.querySelector("#pickStudent .pick-again");
closePickStudent();${W}300${E}r.closed=!document.getElementById("pickStudent");r.card=document.querySelector('.v1529-card[data-student-id="'+st.id+'"]').innerText.includes("🎁 "+__pt(st.id));
document.querySelector("#app .v1529-tool").click();${W}1200${E}r.reopen=!!document.querySelector("#pickStudent .pick-name");return JSON.stringify(r)`));
ok("抽到的人按「+1 點」：加 1 點、按鈕變「已 +1 點 ✓」不能再按；下方列出今天抽過的",r5b.once===1&&r5b.dis&&/已 \+1 點/.test(r5b.label)&&r5b.twice===1&&/今天抽過/.test(r5b.done),r5b);
ok("取消「不重複」後可以一直抽；關掉後小卡點數更新",r5b.rep==="1"&&r5b.again&&r5b.closed&&r5b.card&&r5b.reopen,r5b);
await d.shot("bt-pick");
await d.ev(`closePickStudent();localStorage.removeItem("bt_pick_repeat");${W}300${E}`);

// 7. 精簡小卡
const r7=JSON.parse(await d.ev(`localStorage.removeItem("bt_start_compact");renderStartClassMode();${W}300${E}
const big=document.querySelectorAll(".v1529-card.is-compact").length,av=document.querySelectorAll(".v1529-card .v1529-avatar").length,h0=document.querySelector(".v1529-grid").offsetHeight;
for(let i=0;i<12;i++)__mk("加入生"+i,30+i);saveState();renderStartClassMode();${W}400${E}
const n=document.querySelectorAll(".v1529-card").length,auto=document.querySelectorAll(".v1529-card.is-compact").length;
const c=document.querySelector(".v1529-card.is-compact");const txt=c?.innerText.replace(/\\s+/g," ");const avC=document.querySelectorAll(".v1529-card .v1529-avatar").length;const hC=document.querySelector(".v1529-grid").offsetHeight;
setStartCompact(false);${W}300${E}const hB=document.querySelector(".v1529-grid").offsetHeight;const off=document.querySelectorAll(".v1529-card.is-compact").length;const saved=localStorage.getItem("bt_start_compact");
const view=[...document.querySelectorAll(".v1529-view button")].map(b=>b.innerText+(b.classList.contains("active")?"*":"")).join("|");
setStartCompact(true);${W}300${E}const on=document.querySelectorAll(".v1529-card.is-compact").length;
st106SetMode("points");${W}300${E}const sid=document.querySelector(".v1529-card.is-compact").dataset.studentId;const p0=__pt(sid);document.querySelector(".v1529-card.is-compact").click();${W}300${E}const tap=__pt(sid)-p0;
document.querySelector(".v1529-card.is-compact .v1529-more").click();${W}500${E}const sheet=!!document.querySelector(".v1529-sheet");v1529ClearSelection();st106SetMode("xp");${W}300${E}
document.querySelectorAll(".bt-toast").forEach(t=>t.remove());
return JSON.stringify({big,av,h0,n,auto,txt,avC,hC,hB,off,saved,view,on,tap,sheet})`));
ok("人少（6 位）預設大卡有照片；16 人以上自動變精簡小卡（沒有照片）",r7.big===0&&r7.av>0&&r7.n>=16&&r7.auto===r7.n&&r7.avC===0,r7);
ok("精簡小卡：出席狀態、座號、名字、點數、XP",/^(已到|出席|遲到|請假|病假|缺席|未到) (\S+ )?\S+ 🎁 -?\d+ ✨ \d+$/.test(r7.txt),r7.txt);
ok("精簡小卡整片高度比大卡少一半以上",r7.hC*2<r7.hB,r7);
ok("可以切回大卡、記住選擇；點數模式點精簡小卡一樣 +1、「⋯」打開面板",r7.off===0&&r7.saved==="0"&&/大卡（有照片）\*/.test(r7.view)&&r7.on===r7.n&&r7.tap===1&&r7.sheet,r7);
await d.shot("bt-compact");
await d.ev(`exitStartClassMode();${W}400${E}`);

// 點名頁也有抽人、全班加點
const rR=JSON.parse(await d.ev(`classroomTab="rollcall";render();${W}300${E}const tools=[...document.querySelectorAll(".rc-tools .btn")].map(b=>b.innerText).join(",");
document.querySelector(".rc-tools .btn:nth-child(2)").click();${W}300${E}const t=document.querySelector("#classPoints").innerText;closeClassPoints();${W}300${E}
const page=!!document.querySelector("#studentCards");return JSON.stringify({tools,t,page})`));
ok("上課介面的點名頁也有「🎲 抽人」「🎁 全班加點」",rR.tools==="🎲 抽人,🎁 全班加點"&&/全班 \+1 點/.test(rR.t)&&rR.page,rR);

// 9. 需要關心 ＋ 8. 學期摘要
const r9=JSON.parse(await d.ev(`const D=n=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()-n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const A=(sid,n,st)=>state.attendance.push({id:makeId(),studentId:sid,classId:__cid,date:D(n),status:st});
const ab=__mk("常缺席生",51),sk=__mk("常病假生",52),hw=__mk("功課生",53),qu=__mk("安靜生",54),fine=__mk("正常生",55);
[3,5,8].forEach(n=>{A(ab,n,"absent");A(sk,n,"sick");A(qu,n,"present");A(fine,n,"present");A(hw,n,"present");});
const G=sid=>state.growthLogs.push({id:makeId(),studentId:sid,classId:__cid,date:D(1)+"T10:00:00+08:00",xp:5,type:"x"});[ab,sk,hw,fine].forEach(G);
state.homeworkChecks=ensureArray(state.homeworkChecks);[[5,false],[8,false],[3,true]].forEach(([n,dn])=>state.homeworkChecks.push({id:makeId(),classId:__cid,date:D(n),studentId:hw,done:dn}));
state.homeworkChecks.push({id:makeId(),classId:__cid,date:D(5),studentId:fine,done:true});
const fi=forgotItems()[0].id;for(let i=0;i<forgotAlertThreshold();i++)state.forgotLogs.push({id:makeId(),studentId:fine,item:fi,classId:__cid,date:D(i+2)});
saveState();window.__care={ab,sk,hw,qu,fine};
document.querySelector('.nav button[data-page="stats"]').click();${W}300${E}statsScope="class";statsClassId=__cid;statsTab="care";render();${W}400${E}
const tab=[...document.querySelectorAll(".tabs button")].some(b=>b.innerText.includes("需要關心")&&b.classList.contains("active"));
const row=sid=>document.querySelector('.care-row[data-sid="'+sid+'"]')?.innerText.replace(/\\s+/g," ")||"";
return JSON.stringify({tab,ab:row(ab),sk:row(sk),hw:row(hw),qu:row(qu),fine:row(fine),note:document.querySelector(".care-card .note").innerText})`));
ok("統計排行有「💛 需要關心」分頁",r9.tab,r9);
ok("缺席 3 次列出；病假 3 次不算缺席、不列出",/常缺席生.*🚪 缺席 3 次/.test(r9.ab)&&r9.sk==="",r9);
ok("功課沒做 2 次列出；出席 3 堂以上沒成長紀錄列出",/🏠 功課沒做 2 次/.test(r9.hw)&&/🌱 \d+ 堂沒有成長紀錄/.test(r9.qu),r9);
ok("常忘帶列出（標項目和次數）",/🎒 常忘帶：\S+ \d+ 次/.test(r9.fine),r9);
await d.shot("bt-care");
const r9b=JSON.parse(await d.ev(`document.querySelector('.care-row[data-sid="'+__care.ab+'"] .care-go').click();${W}400${E}
return JSON.stringify({page:document.querySelector('.nav button[data-page="classroom"]').classList.contains("active"),cls:classContext.classId===__cid})`));
ok("按「去這班」：跳到上課介面、選好那個班",r9b.page&&r9b.cls,r9b);

const r8=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="stats"]').click();${W}300${E}statsScope="class";statsClassId=__cid;statsTab="summary";render();${W}400${E}
const t=document.getElementById("termSummaryTable");const head=[...t.rows[0].cells].map(c=>c.innerText);
const rowOf=n=>[...t.rows].find(r=>r.cells[0].innerText.includes(n));const col=h=>head.indexOf(h);
const r={head:head.join(","),hw:rowOf("功課生").cells[col("功課（做了／檢查）")].innerText,hot:rowOf("功課生").cells[col("功課（做了／檢查）")].classList.contains("forgot-hot"),sick:rowOf("常病假生").cells[col("病假")].innerText,absent:rowOf("常病假生").cells[col("缺席")].innerText};
openTermCards();${W}300${E}const card=n=>[...document.querySelectorAll(".term-card")].find(c=>c.innerText.includes(n))?.innerText.replace(/\\s+/g," ")||"";
r.c1=card("功課生");r.c2=card("常病假生");r.c3=card("正常生");r.tip=document.querySelector(".term-cards-toolbar").innerText;closeTermCards();return JSON.stringify(r)`));
ok("學期摘要表格多了「病假」「功課（做了／檢查）」；病假不算進缺席",/請假,病假,缺席/.test(r8.head)&&r8.hw==="1/3"&&r8.hot&&r8.sick==="3"&&r8.absent==="",r8);
ok("期末小卡：有回家功課完成率、忘帶次數、病假次數",/回家功課 檢查 3 次，做了 1 次（33%）/.test(r8.c1)&&/忘帶 沒有忘帶/.test(r8.c1)&&/病假 3 次/.test(r8.c2)&&/忘帶 3 次（資料夾 3）/.test(r8.c3),r8);
ok("期末小卡上方說明怎麼存成 PDF",/另存為 PDF/.test(r8.tip),r8.tip);

// 深色模式
const rD=JSON.parse(await d.ev(`toggleThemeMode();${W}200${E}statsTab="care";render();${W}300${E}openClassPoints();${W}200${E}
const lum=c=>{const [r,g,b]=c.match(/\\d+/g).map(Number);return 0.299*r+0.587*g+0.114*b};
const m=document.querySelector("#classPoints .bt-modal"),tag=document.querySelector(".care-tag");
const r={modal:Math.round(lum(getComputedStyle(m).backgroundColor)),text:Math.round(lum(getComputedStyle(m).color)),tagBg:Math.round(lum(getComputedStyle(tag).backgroundColor)),tagFg:Math.round(lum(getComputedStyle(tag).color))};
closeClassPoints(true);toggleThemeMode();${W}200${E}return JSON.stringify(r)`));
ok("深色模式：全班加點視窗、需要關心標籤都是深底淺字",rD.modal<80&&rD.text-rD.modal>100&&rD.tagBg<90&&rD.tagFg-rD.tagBg>90,rD);

console.log("errs",d.errs,"fails",fail);done(fail||d.errs.length?1:0);
