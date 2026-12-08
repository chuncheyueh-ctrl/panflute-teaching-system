import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},120000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-09
   - 今天課堂流程：按住 ⠿ 上下拖拉調整順序（滑鼠、iPad 手指），鍵盤上下鍵也可以；分鐘、勾選跟著任務走，時間重算，存起來重新整理還在
   - 成長日誌右邊的七大魔法能力七角形：七個角、數字跟魔法能力系統一致、主屬性、班平均虛線、沒紀錄時的提示；完整成長檔案裡也有；深色模式 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const d=await device("new.html",{w:1180,h:820});
const titles=`[...document.querySelectorAll("#lessonTodayTasks .lesson-flow-row")].map(r=>r.querySelector(".lesson-today-title").value)`;
const rec=`lessonRecord().todayFlow.tasks.map(t=>t.title+":"+t.minutes+":"+(t.done?1:0)).join(",")`;
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}window.confirm=()=>true;
document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="notes";render();${W}500${E}
const f=lessonRecord().todayFlow;f.startTime="09:20";f.tasks=[{title:"呼吸健身房",minutes:3,done:false},{title:"長音",minutes:10,done:false},{title:"節奏書",minutes:10,done:true},{title:"一番星",minutes:7,done:false}];lessonSave();lessonRenderTodayFlow();${W}200${E}
document.getElementById("lessonTodayTasks").scrollIntoView({block:"center"});${W}300${E}`);
const pos=async i=>JSON.parse(await d.ev(`const r=document.querySelectorAll("#lessonTodayTasks .lesson-flow-row")[${i}];const h=r.querySelector(".lesson-drag").getBoundingClientRect();const b=r.getBoundingClientRect();return JSON.stringify({x:h.left+h.width/2,y:h.top+h.height/2,top:b.top,bottom:b.bottom})`));
const mouse=(type,x,y)=>d.send("Input.dispatchMouseEvent",{type,x,y,button:"left",buttons:type==="mouseReleased"?0:1,clickCount:1});

// 1. 滑鼠：把第 4 個「一番星」拉到第 2 個前面
const r0=JSON.parse(await d.ev(`return JSON.stringify({h:document.querySelectorAll("#lessonTodayTasks .lesson-drag").length,label:document.querySelector("#lessonTodayTasks .lesson-drag").getAttribute("aria-label"),ta:getComputedStyle(document.querySelector("#lessonTodayTasks .lesson-drag")).touchAction})`));
const a=await pos(3), b=await pos(1);
await mouse("mouseMoved",a.x,a.y);await mouse("mousePressed",a.x,a.y);
const mid=JSON.parse(await d.ev(`return JSON.stringify(document.querySelector("#lessonTodayTasks .lesson-flow-row.is-dragging")?.querySelector(".lesson-today-title").value||"")`));
for(let k=1;k<=8;k++) await mouse("mouseMoved",a.x,a.y+(b.top+4-a.y)*k/8);
await mouse("mouseReleased",a.x,b.top+4);
const r1=JSON.parse(await d.ev(`${W}300${E}return JSON.stringify({dom:${titles},rec:${rec},times:[...document.querySelectorAll("#lessonTodayTasks .lesson-time-preview")].map(x=>x.textContent),drag:!!document.querySelector(".lesson-flow-row.is-dragging"),total:document.getElementById("lessonTodayTotal").textContent})`));
ok("每一列左邊有 ⠿ 拖拉把手（iPad 拖的時候不會捲動頁面）",r0.h===4&&/拖拉/.test(r0.label)&&r0.ta==="none",r0);
ok("滑鼠按住 ⠿ 把「一番星」拉到第 2 個：順序變了，分鐘和勾選跟著任務走，時間重算，存進紀錄",mid==="一番星"&&JSON.stringify(r1.dom)===JSON.stringify(["呼吸健身房","一番星","長音","節奏書"])&&r1.rec==="呼吸健身房:3:0,一番星:7:0,長音:10:0,節奏書:10:1"&&r1.times[1]==="09:23 - 09:30"&&r1.times[3]==="09:40 - 09:50"&&!r1.drag&&/30 分鐘/.test(r1.total),{mid,...r1});

// 2. iPad 手指：把第 1 個拉到最後
const c=await pos(0), e=await pos(3);
const touch=(type,x,y)=>d.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1}]});
await d.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
const sy0=JSON.parse(await d.ev(`return String(scrollY)`));
await touch("touchStart",c.x,c.y);for(let k=1;k<=10;k++) await touch("touchMove",c.x,c.y+(e.bottom-6-c.y)*k/10);await touch("touchEnd",c.x,e.bottom-6);
await d.send("Emulation.setTouchEmulationEnabled",{enabled:false});
const r2=JSON.parse(await d.ev(`${W}300${E}return JSON.stringify({dom:${titles},rec:${rec},sy:scrollY})`));
ok("手指按住 ⠿ 拉到最後：「呼吸健身房」移到最後一個，頁面沒有跟著捲",JSON.stringify(r2.dom)===JSON.stringify(["一番星","長音","節奏書","呼吸健身房"])&&r2.rec==="一番星:7:0,長音:10:0,節奏書:10:1,呼吸健身房:3:0"&&Math.abs(r2.sy-Number(sy0))<30,{...r2,sy0});

// 3. 鍵盤：點 ⠿ 後按上鍵
const r3=JSON.parse(await d.ev(`const h=document.querySelectorAll("#lessonTodayTasks .lesson-drag")[2];h.focus();h.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowUp",bubbles:true}));${W}200${E}
return JSON.stringify({dom:${titles},rec:${rec},focus:document.activeElement?.closest(".lesson-flow-row")?.querySelector(".lesson-today-title").value})`));
ok("鍵盤上下鍵也能移動（「節奏書」往上一格，焦點還在它的 ⠿ 上）",JSON.stringify(r3.dom)===JSON.stringify(["一番星","節奏書","長音","呼吸健身房"])&&r3.rec.startsWith("一番星:7:0,節奏書:10:1,長音")&&r3.focus==="節奏書",r3);

// 4. 改完名字再拖：名字跟著；新增任務後也能拖；重新整理順序還在
const r4=JSON.parse(await d.ev(`const t=document.querySelectorAll("#lessonTodayTasks .lesson-today-title")[3];t.value="呼吸 2";t.dispatchEvent(new Event("input",{bubbles:true}));lessonAddTodayTask("新曲子",5);${W}200${E}return JSON.stringify(${rec})`));
const n1=await pos(4), n0=await pos(0);
await mouse("mouseMoved",n1.x,n1.y);await mouse("mousePressed",n1.x,n1.y);for(let k=1;k<=8;k++) await mouse("mouseMoved",n1.x,n1.y+(n0.top+4-n1.y)*k/8);await mouse("mouseReleased",n1.x,n0.top+4);
await d.ev(`${W}300${E}LessonSync.flush();saveState();${W}300${E}`);
const before=JSON.parse(await d.ev(`return JSON.stringify(${rec})`));
await d.go();await d.ev(`${W}1500${E}`);
const r4b=JSON.parse(await d.ev(`hideDeviceLockWarning?.();return JSON.stringify(${rec})`));
ok("改過名字、新增的任務也能拖；重新整理後順序還在",/呼吸 2:3:0,新曲子:5:0$/.test(r4)&&before.startsWith("新曲子:5:0,一番星")&&r4b===before,{r4,before,r4b});

// 5. 七角形
const r5=JSON.parse(await d.ev(`${W}300${E}document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";render();${W}300${E}
const ids=studentsByClass(classContext.classId).map(s=>s.id);const L=(sid,type,xp)=>({id:makeId(),studentId:sid,classId:classContext.classId,type,xp,feedback:"",date:new Date().toISOString()});
state.growthLogs=[L(ids[0],"共鳴魔法",15),L(ids[0],"時間魔法",10),L(ids[0],"風之魔法",30),L(ids[0],"星辰魔法",5),L(ids[1],"定心魔法",20),L(ids[1],"風之魔法",10)];saveState();render();${W}300${E}
const box=[...document.querySelectorAll("details.growth-box")];box.forEach(b=>b.open=true);${W}200${E}
const fig=box[0].querySelector(".ability-radar");const empty=box[2]?.querySelector(".ability-radar");
const main=box[0].querySelector(".growth-top-main").getBoundingClientRect(),fr=fig.getBoundingClientRect();
const sc=st111AbilityScores(ids[0]);
return JSON.stringify({n:document.querySelectorAll("details.growth-box .ability-radar").length,boxes:box.length,labels:[...fig.querySelectorAll(".ar-label")].map(t=>t.textContent.trim()),
 xps:[...fig.querySelectorAll(".ar-xp")].map(t=>t.textContent.trim()),pts:fig.querySelector(".ar-mine")?.getAttribute("points").trim().split(/\\s+/).length,
 avg:!!fig.querySelector(".ar-avg"),prim:fig.querySelector(".ar-primary")?.textContent,aria:fig.getAttribute("aria-label"),sc:MAGIC_ABILITIES.map(a=>sc[a.id]),
 side:fr.left>=main.right-2&&fr.top<main.bottom,emptyTxt:empty?.querySelector(".ar-empty")?.textContent,emptyMine:!!empty?.querySelector(".ar-mine"),scale:fig.querySelector(".ar-scale")?.textContent,legend:fig.querySelector(".ar-legend").textContent})`));
ok("每位學生的成長日誌裡都有七角形，放在右邊（等級、能力洞察在左邊）",r5.n===r5.boxes&&r5.n>0&&r5.side,r5);
ok("七個角：Do 定心、Re 共鳴、Mi 時間、Fa 符文、Sol 風之、La 靈魂、Si 星辰；圖形有 7 個點",JSON.stringify(r5.labels)===JSON.stringify(["Do 定心","Re 共鳴","Mi 時間","Fa 符文","Sol 風之","La 靈魂","Si 星辰"])&&r5.pts===7,r5);
ok("數字跟魔法能力系統一致（自己／班平均），主屬性是風之，刻度取整到 30，有班平均虛線",JSON.stringify(r5.sc)==="[0,15,10,0,30,0,5]"&&r5.xps[4]==="30／20"&&r5.xps[1]==="15／8"&&r5.prim==="主屬性 Sol 風之"&&r5.scale==="30"&&r5.avg&&/班平均/.test(r5.legend)&&/Sol風之 30 XP/.test(r5.aria),r5);
ok("沒有成長紀錄的學生：七角形顯示「還沒有成長紀錄」，不畫圖形",r5.emptyTxt==="還沒有成長紀錄"&&!r5.emptyMine,r5);

// 6. 完整成長檔案、深色模式、iPad 直立
const r6=JSON.parse(await d.ev(`showGrowthProfile(studentsByClass(classContext.classId)[0].id);${W}300${E}const m=document.querySelector(".modal-backdrop .ability-radar");const res={inProfile:!!m&&m.querySelectorAll(".ar-label").length===7};document.querySelector(".modal-backdrop")?.remove();
toggleThemeMode();${W}200${E}render();${W}300${E}document.querySelector("details.growth-box").open=true;${W}100${E}const fig=document.querySelector("details.growth-box .ability-radar");
const bg=getComputedStyle(fig).backgroundColor.match(/\\d+/g).map(Number);const lab=getComputedStyle(fig.querySelector(".ar-label")).fill.match(/\\d+/g).map(Number);
res.darkBg=(bg[0]+bg[1]+bg[2])/3;res.darkLabel=(lab[0]+lab[1]+lab[2])/3;toggleThemeMode();${W}200${E}return JSON.stringify(res)`));
ok("完整成長檔案裡也有七角形；深色模式底色是暗的、字是亮的",r6.inProfile&&r6.darkBg<90&&r6.darkLabel>150,r6);
const p=await device("new.html",{w:820,h:1180});
const r7=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}300${E}document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";render();${W}300${E}document.querySelector("details.growth-box").open=true;${W}200${E}
const fig=document.querySelector("details.growth-box .ability-radar").getBoundingClientRect();return JSON.stringify({w:fig.width,fit:fig.right<=innerWidth+1&&fig.left>=0,scroll:document.documentElement.scrollWidth>innerWidth+1})`));
ok("iPad 直立：七角形排到下面、置中，不超出畫面",r7.fit&&!r7.scroll&&r7.w<=345,r7);
await d.ev(`document.querySelector("details.growth-box").scrollIntoView({block:"start"})`);await d.shot("dr-radar");

// 7. 點名操作的「評語」：每位學生都有；點一則寫進成長日誌（這班），跳提示，卡片 XP 更新
const r8=JSON.parse(await d.ev(`document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";render();${W}400${E}
const n=document.querySelectorAll(".rc-feedback").length,cards=document.querySelectorAll("details.growth-box").length;
const card=document.querySelectorAll(".rc-feedback")[0];const sid=card.querySelector(".st140-feedback-panel").dataset.studentId;
const xp0=growthLogsOf(sid).reduce((a,l)=>a+(Number(l.xp)||0),0);const sum0=document.querySelector("details.growth-box summary").innerText;
const tabs=card.querySelectorAll(".st140-tab").length;const chip=card.querySelector(".st140-chip");const text=chip.dataset.feedbackText,x=Number(chip.dataset.xp);
document.querySelector("details.growth-box").open=true;chip.click();${W}900${E}
const log=state.growthLogs.at(-1);const sum1=document.querySelector("details.growth-box summary").innerText;
return JSON.stringify({n,cards,tabs,text,x,ok:log.studentId===sid&&log.feedback===text&&Number(log.xp)===x&&log.classId===classContext.classId,toast:document.getElementById("btToastBox")?.innerText||"",xp0,sum0,sum1,open:document.querySelector("details.growth-box").open,dirty:syncStatus.dirty})`));
ok("點名操作每位學生都有「評語」（七大魔法分類＋快捷評語）",r8.n===r8.cards&&r8.n>0&&r8.tabs===7,r8);
ok("點一則評語：寫進這位學生的成長日誌（這班、XP 對），跳出提示，卡片上的累積 XP 更新，成長日誌保持打開",r8.ok&&r8.toast.includes(r8.text)&&r8.sum1.includes(`累積 ${r8.xp0+r8.x} XP`)&&r8.open&&r8.dirty,r8);

// 8. 開始上課的學生面板：只剩一組禮物點數；左下是七角形；按魔法 XP 後七角形馬上更新
const r9=JSON.parse(await d.ev(`enterStartClassMode();${W}800${E}document.querySelector('[data-student-id]')?.click();${W}1200${E}
const card=document.querySelector(".v1529-detail-wrap .st106-card");const sid=card.querySelector('textarea[id^="st106Remark_"]').id.slice(12);
const gifts=[...card.querySelectorAll(".st112-gift-section,.st113-gift-section,.st115-gift-section")];
const fig=card.querySelector(".st106-insight .ability-radar");const doXp=()=>document.querySelector(".v1529-detail-wrap .st106-card .ability-radar .ar-xp")?.textContent.split("／")[0];
const before=doXp();const btn=[...card.querySelectorAll("button")].find(b=>/Do 定心魔法 \\+10/.test(b.innerText));btn.click();${W}1300${E}
const res={gifts:gifts.length,giftTitle:gifts[0]?.innerText.replace(/\\s+/g," ").slice(0,20),radar:!!fig&&fig.dataset.sid===sid,bars:card.querySelector(".st111-insight")?.offsetParent===null,before,after:doXp(),focus:st111AbilityScores(sid).focus};
exitStartClassMode?.();return JSON.stringify(res)`));
ok("開始上課的學生面板只剩一組「🎁 禮物點數」",r9.gifts===1&&/禮物點數/.test(r9.giftTitle),r9);
ok("面板左下是這位學生的七角形（原本的長條圖收起來），按「Do 定心魔法 +10」後七角形的數字馬上更新",r9.radar&&r9.bars&&Number(r9.after)===Number(r9.before)+10&&Number(r9.after)===r9.focus,r9);

console.log("errs",d.errs,p.errs,"fails",fail);done(fail?1:0);
