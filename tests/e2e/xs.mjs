import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-05 跨校學生
   - 設定中心 → 學生：「➕ 加入現有學生（別班／別校）」把別校的學生加進這班，不新增學生、沿用點數與紀錄
   - 座號每間學校可以不同（enrollment.seat）；課程歸屬也列出別校的班；名單標「🔁 也在 某校」
   - 兌換紀錄、學生端用對的學校／班級；刪除跨校學生時提醒會連別校一起刪 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const settings=`${go("settings")}settingsTab="students";render();${W}300${E}`;
const d=await device("new.html",{w:1180,h:820});

// 0. 準備：A 校原本的班 + 新建 B 校、B 班
const r0=JSON.parse(await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
const cA=findById(state.classes,classContext.classId);const st=studentsByClass(cA.id)[0];st.seat="3";state.points[st.id]=42;
const sB={id:"xsSchoolB",name:"跨校測試B校",active:true};state.schools.push(sB);
state.classes.push({id:"xsClassB",schoolId:sB.id,name:"B四年級",order:1,active:true});saveState();
window.__st=st.id;window.__cA=cA.id;window.__sA=cA.schoolId;
return JSON.stringify({sid:st.id,cA:cA.id,st:st.name,n:state.students.length,ea:state.enrollments.filter(e=>e.studentId===st.id).length,schoolA:schoolName(cA.schoolId)})`));
const NAME=r0.st, SCHOOL_A=r0.schoolA, SID=r0.sid, CA=r0.cA;

// 1. 到 B 校 B 班，用「加入現有學生」搜尋、填座號、加入
const r1=JSON.parse(await d.ev(`${settings}window.studentSettingSchoolId="xsSchoolB";window.studentSettingClassId="xsClassB";render();${W}300${E}
const btn=document.querySelector(".join-student-btn");const empty=document.querySelector("#settingsBody .table").innerText.includes("這個課程目前沒有學生");
btn.click();${W}200${E}const box=document.getElementById("joinStudentBox");const n0=box.querySelectorAll(".js-row").length;
const inp=box.querySelector("#joinStudentSearch");inp.value=${JSON.stringify(NAME)};inp.dispatchEvent(new Event("input"));${W}150${E}
const rows=[...document.querySelectorAll("#joinStudentBox .js-row")];const row=rows.find(r=>r.dataset.sid===__st);
const info=row?.innerText.replace(/\\s+/g," ");const focusKept=document.activeElement?.id==="joinStudentSearch";
row.querySelector(".js-seat-in").value="7";row.querySelector(".js-go").click();${W}300${E}
const after=document.getElementById("joinStudentBox");const still=!!after?.querySelector('.js-row[data-sid="'+__st+'"]');
return JSON.stringify({btn:btn?.innerText,empty,n0,nRows:rows.length,info,focusKept,open:!!after,still,toast:document.getElementById("btToastBox")?.innerText||""})`));
ok("B 班學生列表有「➕ 加入現有學生（別班／別校）」，打開後列出別班的學生",/加入現有學生/.test(r1.btn)&&r1.empty&&r1.n0>0,r1);
ok("搜尋名字只留符合的；每列寫出原本的學校｜班級、等級、點數",r1.nRows>=1&&r1.info.includes(SCHOOL_A)&&r1.info.includes("42")&&r1.focusKept,r1);
ok("按「加入」後跳提示、視窗留著（可以繼續加別人），剛加的人從清單消失",r1.toast.includes(NAME)&&r1.toast.includes("跨校測試B校")&&r1.open&&!r1.still,r1);

const r2=JSON.parse(await d.ev(`document.getElementById("joinStudentBox")?.remove();
const st=findById(state.students,__st);
return JSON.stringify({n:state.students.length,cls:classesOfStudent(__st).map(c=>c.id),pts:state.points[__st],inB:studentsByClass("xsClassB").map(s=>s.id),
 seatA:seatOf(st,__cA),seatB:seatOf(st,"xsClassB"),own:st.seat,cross:isCrossSchool(__st),dirty:!!(state.backupMeta||{}).dirty||/加入現有學生/.test(JSON.stringify(state.backupMeta||{}))})`));
ok("沒有新增學生：同一個人同時在 A 校和 B 班，點數 42 沿用",r2.n===r0.n&&r2.cls.length===r0.ea+1&&r2.cls.includes(CA)&&r2.cls.includes("xsClassB")&&r2.pts===42&&r2.inB.join()===SID,r2);
ok("座號兩校各自：A 校 3 號、B 校 7 號",r2.seatA==="3"&&r2.seatB==="7"&&r2.cross,r2);

// 2b. 注音輸入：組字中搜尋框不能被換掉（之前每打一個字就重建輸入框，只能打出注音、選不了字）
await d.ev(`window.studentSettingSchoolId="xsSchoolB";window.studentSettingClassId="xsClassB";render();${W}200${E}
const other=state.students.find(s=>s.id!==__st&&s.active!==false);window.__other=other.id;window.__otherName=other.name;
openJoinStudent("xsClassB");${W}200${E}window.__inp=document.getElementById("joinStudentSearch");__inp.focus();return 1`);
await d.send("Input.imeSetComposition",{text:"ㄖㄣˋ",selectionStart:3,selectionEnd:3});
await d.send("Input.imeSetComposition",{text:"ㄖㄣˋㄑ",selectionStart:4,selectionEnd:4});
const ime1=JSON.parse(await d.ev(`${W}150${E}const i=document.getElementById("joinStudentSearch");
return JSON.stringify({same:i===__inp,focus:document.activeElement===__inp,val:i.value,rows:document.querySelectorAll("#joinStudentBox .js-row").length})`));
const firstChar=JSON.parse(await d.ev(`return JSON.stringify(__otherName)`)).slice(0,1);
await d.send("Input.insertText",{text:firstChar});
const ime2=JSON.parse(await d.ev(`${W}200${E}const i=document.getElementById("joinStudentSearch");
const ids=[...document.querySelectorAll("#joinStudentBox .js-row")].map(r=>r.dataset.sid);
const r=JSON.stringify({same:i===__inp,val:i.value,has:ids.includes(__other),all:ids.every(id=>findById(state.students,id).name.includes(i.value))});
document.getElementById("joinStudentBox")?.remove();return r`));
ok("打注音組字時，搜尋框還是同一個、游標還在、注音留著，名單先不動",ime1.same&&ime1.focus&&ime1.val==="ㄖㄣˋㄑ"&&ime1.rows>0,ime1);
ok("選完字（「"+firstChar+"」）才搜尋：搜尋框沒被換掉，名單只留名字有這個字的人",ime2.same&&ime2.val===firstChar&&ime2.has&&ime2.all,ime2);

// 3. B 校名單：標「也在 A 校」、課程歸屬列出 A 校的班、改座號只改 B 校
const r3=JSON.parse(await d.ev(`render();${W}300${E}
const tr=[...document.querySelectorAll("#settingsBody .table tr")].find(t=>t.querySelector('input[onchange*="toggleEnrollment(\\''+__st+'\\'"]'));
const badge=tr?.querySelector(".cross-badge")?.innerText||"";const chips=[...tr.querySelectorAll(".check-chip")].map(c=>({t:c.innerText.trim(),on:c.querySelector("input").checked,other:c.classList.contains("other-school")}));
const seatIn=tr.querySelectorAll("td")[2].querySelector("input");const seat0=seatIn.value;seatIn.value="8";seatIn.dispatchEvent(new Event("change"));${W}100${E}
const st=findById(state.students,__st);
return JSON.stringify({badge,chips,seat0,seatA:seatOf(st,__cA),seatB:seatOf(st,"xsClassB")})`));
ok("B 校名單標「🔁 也在 "+SCHOOL_A+"」",r3.badge.includes("也在")&&r3.badge.includes(SCHOOL_A),r3);
ok("課程歸屬：B 校的班 + A 校的班（寫「學校｜班級」、已勾、虛線）",r3.chips.some(c=>c.t==="B四年級"&&c.on&&!c.other)&&r3.chips.some(c=>c.other&&c.on&&c.t.startsWith(SCHOOL_A+"｜")),r3);
ok("B 校座號欄顯示 7，改成 8 只改 B 校，A 校還是 3",r3.seat0==="7"&&r3.seatB==="8"&&r3.seatA==="3",r3);
await d.ev(`document.querySelector(".stu-list-head")?.scrollIntoView();document.getElementById("btToastBox")?.remove()`);await d.shot("xs-settings");

// 4. A 校名單：標「也在 B 校」、座號 3；上課名單和學生資訊用這班的座號
const r4=JSON.parse(await d.ev(`window.studentSettingSchoolId=__sA;window.studentSettingClassId=__cA;render();${W}300${E}
const tr=[...document.querySelectorAll("#settingsBody .table tr")].find(t=>t.querySelector('input[onchange*="toggleEnrollment(\\''+__st+'\\'"]'));
const badge=tr?.querySelector(".cross-badge")?.innerText||"";const seat=tr.querySelectorAll("td")[2].querySelector("input").value;
const st=findById(state.students,__st);const lineA=studentLine(st,__cA),lineB=studentLine(st,"xsClassB");
return JSON.stringify({badge,seat,lineA,lineB})`));
ok("A 校名單標「也在 跨校測試B校」，座號 3",r4.badge.includes("跨校測試B校")&&r4.seat==="3",r4);
ok("學生資訊：A 校寫 3 號、B 校寫 8 號",/3號/.test(r4.lineA)&&r4.lineA.includes(SCHOOL_A)&&/8號/.test(r4.lineB)&&r4.lineB.includes("跨校測試B校"),r4);

// 5. 兌換紀錄、學生端
const r5=JSON.parse(await d.ev(`const reward=rewardLogClassNameByStudent(__st);
studentPortalSession={studentId:__st,schoolId:"xsSchoolB"};const pB=StudentPortal.studentClass(__st)?.id,schB=StudentPortal.studentSchool(__st)?.id;
studentPortalSession={studentId:__st,schoolId:__sA};const pA=StudentPortal.studentClass(__st)?.id;studentPortalSession=null;
const loginB=StudentPortal.schoolStudents("xsSchoolB").map(s=>s.id);
return JSON.stringify({reward,pB,schB,pA,loginB})`));
ok("兌換紀錄的「學校｜課程」列出兩間學校",r5.reward.includes(SCHOOL_A+"｜")&&r5.reward.includes("跨校測試B校｜B四年級"),r5);
ok("學生端：從 B 校登入看到 B 班，從 A 校登入看到 A 校的班；B 校登入名單有她",r5.pB==="xsClassB"&&r5.schB==="xsSchoolB"&&r5.pA===CA&&r5.loginB.join()===SID,r5);

// 6. 上 B 班的課：名單有她、座號 8
const r6=JSON.parse(await d.ev(`classContext.schoolId="xsSchoolB";classContext.classId="xsClassB";${go("classroom")}enterStartClassMode();${W}1500${E}hideDeviceLockWarning?.();setStartCompact(true);${W}400${E}
const names=[...document.querySelectorAll(".v1529-cname")].map(x=>x.innerText.replace(/\\s+/g," ").trim());
const r=JSON.stringify({names});setStartCompact(false);exitStartClassMode?.();${W}300${E}classContext.schoolId=__sA;classContext.classId=__cA;return r`));
ok("上 B 班的課（精簡小卡）：名單有她，座號顯示 8",r6.names.some(n=>n.includes(NAME)&&/^8\s?/.test(n)),r6);

// 7. 刪除跨校學生：提醒會連別校一起刪（按取消，不刪）；取消勾選只移出那一班
const r7=JSON.parse(await d.ev(`${settings}window.studentSettingSchoolId=__sA;window.studentSettingClassId=__cA;render();${W}300${E}
window.__confirmAnswer=false;__confirms.length=0;deleteStudent(__st);window.__confirmAnswer=undefined;const msg=__confirms[0]||"";const still=!!findById(state.students,__st);
const tr=[...document.querySelectorAll("#settingsBody .table tr")].find(t=>t.querySelector('input[onchange*="toggleEnrollment(\\''+__st+'\\'"]'));
const other=tr.querySelector(".check-chip.other-school input");other.checked=false;other.dispatchEvent(new Event("change"));${W}200${E}
const st=findById(state.students,__st);
return JSON.stringify({msg,still,cls:classesOfStudent(__st).map(c=>c.id),cross:isCrossSchool(__st),pts:state.points[__st],seatA:seatOf(st,__cA)})`));
ok("刪除跨校學生時提醒「也在 B 校，刪除會連這些學校的紀錄一起刪掉」，按取消不刪",r7.msg.includes("跨校測試B校｜B四年級")&&/只想移出某一班/.test(r7.msg)&&r7.still,r7);
ok("在 A 校取消勾選 B 班：只移出 B 班，A 校、點數、座號都在",r7.cls.length===r0.ea&&!r7.cls.includes("xsClassB")&&!r7.cross&&r7.pts===42&&r7.seatA==="3",r7);

// 8. 一般學生（只在一間學校）改座號照舊寫在學生身上
const r8=JSON.parse(await d.ev(`const other=studentsByClass(__cA).find(s=>s.id!==__st);
const tr=[...document.querySelectorAll("#settingsBody .table tr")].find(t=>t.querySelector('input[onchange*="toggleEnrollment(\\''+other.id+'\\'"]'));
const inp=tr.querySelectorAll("td")[2].querySelector("input");inp.value="15";inp.dispatchEvent(new Event("change"));${W}100${E}
return JSON.stringify({own:other.seat,seat:seatOf(other,__cA),badge:!!tr.querySelector(".cross-badge"),extra:state.enrollments.filter(e=>e.studentId===other.id&&"seat" in e).length})`));
ok("只在一間學校的學生：沒有標記，座號照舊存在學生身上",r8.own==="15"&&r8.seat==="15"&&!r8.badge&&r8.extra===0,r8);

// 9. iPad 直立、深色：加入視窗
const p=await device("new.html",{w:820,h:1180});
const r9=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}300${E}toggleThemeMode();${W}200${E}${settings}
const cid=window.studentSettingClassId||classesBySchool(window.studentSettingSchoolId)[0].id;openJoinStudent(cid);${W}300${E}
const m=document.querySelector("#joinStudentBox .bt-modal").getBoundingClientRect();
const bright=el=>{if(!el)return "missing";const x=(getComputedStyle(el).backgroundColor.match(/\\d+(\\.\\d+)?/g)||[]).map(Number);return (x[3]===undefined||x[3]>0.5)&&(x[0]+x[1]+x[2])/3>200};
const chips=[...document.querySelectorAll("#settingsBody .check-chip")];const lum=c=>{const x=(c.match(/\\d+(\\.\\d+)?/g)||[]).map(Number);return (x[0]+x[1]+x[2])/3};
const chipBright=chips.filter(c=>bright(c)!==false).length,chipText=chips.length?Math.min(...chips.map(c=>lum(getComputedStyle(c).color))):0;
return JSON.stringify({fit:m.left>=-1&&m.right<=innerWidth+1&&m.bottom<=innerHeight+1,w:document.documentElement.scrollWidth>innerWidth+1,modal:bright(document.querySelector("#joinStudentBox .bt-modal")),chips:chips.length,chipBright,chipText,rows:document.querySelectorAll("#joinStudentBox .js-row").length})`));
await p.shot("xs-ipad-dark");
ok("iPad 直立、深色：加入視窗在畫面內、沒有亮底",r9.fit&&!r9.w&&r9.modal===false,r9);
ok("深色模式：課程歸屬的勾選格不是白底、字看得清楚",r9.chips>0&&r9.chipBright===0&&r9.chipText>180,r9);

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
