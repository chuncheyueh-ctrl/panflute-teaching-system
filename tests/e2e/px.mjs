import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-04 班級進度：跨班比較、作業沒交名單、個別學生學會了沒
   - 跨班比較（2026-12-09 改版）：預設比同年級（班名判斷、跨校），只比歌；長條＋別班教了這班還沒教＋這班先教的，表格用 ✅●· 收在下面
   - 作業沒交：每份作業列出沒交的名字；這學期沒交 2 份以上列在上面；補交的不算；「需要關心」也列出
   - 誰學會了：「⋯ → 👥 誰學會了」一位一位打勾，清單顯示 👥 n/全班；全部學會了可以整班標成學會了；複製文字寫出來 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const go=pg=>`document.querySelector('.nav button[data-page="${pg}"]').click();${W}500${E}`;
const T=sel=>`(document.querySelector(${JSON.stringify(sel)})?.innerText||"").replace(/\\s+/g," ")`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}window.__confirmAnswer=true;
window.__cid=classContext.classId;const cls=findById(state.classes,__cid);window.__sch=cls.schoolId;
const base=studentsByClass(__cid)[0];while(studentsByClass(__cid).length<4){const id="px"+studentsByClass(__cid).length;state.students.push({...base,id,name:"同學"+id,seat:String(50+studentsByClass(__cid).length)});state.enrollments.push({id:makeId(),studentId:id,classId:__cid});}
window.__s=studentsByClass(__cid).map(s=>s.id);window.__n=__s.length;
state.classMaterials=[];state.assignments=[];
const otherSch=state.schools.find(s=>s.id!==__sch)?.id||(()=>{const id=makeId();state.schools.push({id,name:"別校",active:true,order:9});return id})();
window.__otherSch=otherSch;if(!classGradeOf(__cid))cls.name="三年級";const G=["","一","二","三","四","五","六","七","八","九"][classGradeOf(__cid)];const G2=classGradeOf(__cid)===5?"六":"五";
state.classes.push({id:"pxB",schoolId:__sch,name:G+"年B班",order:20,active:true},{id:"pxC",schoolId:otherSch,name:G+"年C班",order:21,active:true},{id:"pxD",schoolId:__sch,name:G2+"年D班",order:22,active:true});
const term=currentAcademicTermId(today());const mk=(cid,type,title,status,at)=>({id:makeId(),classId:cid,schoolId:findById(state.classes,cid).schoolId,termId:term,date:today(),type,title,note:"",status,learnedDate:status==="learned"?today():"",at});
state.classMaterials.push(mk(__cid,"score","小星星","learned","1"),mk(__cid,"score","老鷹之歌","practice","2"),mk("pxB","score","小星星","given","3"),mk("pxB","score","小星星","practice","4"),mk("pxB","workbook","習作第 1 課","given","5"),mk("pxB","score","皇后的貓","given","5b"),mk("pxB","score","印好的譜","prepared","5c"),mk("pxC","score","小星星","learned","6"),mk("pxC","song","皇后 的貓","practice","6b"),mk("pxD","score","歡樂頌","given","7"));
saveState();${go("classroom")}classroomTab="progress";render();${W}300${E}`);

// 1. 跨班比較
const r1=JSON.parse(await d.ev(`const c=document.querySelector(".prog-compare");const tx=el=>(el?.innerText||"").replace(/\\s+/g," ").trim();
const view=()=>{const c=document.querySelector(".prog-compare");const t=c.querySelector(".prog-compare-table");return {head:tx(c.querySelector(".pc-head h4")),on:c.querySelector(".pc-scope .on")?.dataset.scope,
 bars:[...c.querySelectorAll(".pc-bar-row")].map(r=>tx(r.querySelector(".pc-bar-name"))+"="+tx(r.querySelector(".pc-bar-num"))+(r.classList.contains("is-me")?"*":"")),
 meWidth:c.querySelector(".pc-bar-row.is-me .pc-bar-fill")?.style.width,learnedWidth:c.querySelector(".pc-bar-row.is-me .pc-bar-learned")?.style.width,
 missing:[...c.querySelectorAll(".pc-missing .pc-song")].map(tx),ahead:[...c.querySelectorAll(".pc-ahead .pc-song")].map(tx),
 open:c.querySelector(".pc-table-more")?.open,more:tx(c.querySelector(".pc-table-more summary")),
 thead:t?[...t.querySelectorAll("thead th")].map(tx):[],rows:t?[...t.querySelectorAll("tbody tr")].map(r=>[...r.children].map(tx).join("|")):[],me:t?[...t.querySelectorAll("thead th")].findIndex(x=>x.classList.contains("is-me")):-1}};
const grade=view();document.querySelector('.prog-compare .pc-table-more').open=true;${W}100${E}
document.querySelector('.prog-compare [data-scope="school"]').click();${W}300${E}const school=view();
document.querySelector('.prog-compare [data-scope="all"]').click();${W}300${E}const all=view();
document.querySelector('.prog-compare [data-scope="grade"]').click();${W}300${E}
const keep=state.classMaterials;state.classMaterials=keep.filter(m=>m.classId===__cid);render();${W}300${E}const single={table:!!document.querySelector(".prog-compare-table"),txt:tx(document.querySelector(".prog-compare"))};state.classMaterials=keep;
const cls=findById(state.classes,__cid),nm=cls.name;cls.name="社團1";render();${W}300${E}const club=tx(document.querySelector(".prog-compare"));cls.name=nm;render();${W}300${E}
return JSON.stringify({grade,school,all,single,club,cname:className(__cid),gname:["","一","二","三","四","五","六","七","八","九"][classGradeOf(__cid)],B:className("pxB"),C:className("pxC"),D:className("pxD"),os:schoolName(__otherSch)})`));
const G=r1.grade;
ok("預設「同年級」：標題寫「跟同年級比（○年級，3 班）」，不同學校的同年級也算，別的年級不算；表格平常收起來",G.on==="grade"&&G.head===`🏫 跟同年級比（${r1.gname}年級，3 班）`&&G.open===false&&/看每首歌（3 首）/.test(G.more),r1);
ok("長條：這班排第一（標出來），寫「2 首（學會 1）」；長度照首數、學會的另外標",G.bars.join("|")===`${r1.cname}=2 首（學會 1）*|${r1.B}=2 首|${r1.os} ${r1.C}=2 首（學會 1）`&&parseFloat(G.meWidth)===100&&parseFloat(G.learnedWidth)===50,G);
ok("「👉 別班教了、這班還沒教」：皇后的貓（2 班，名稱空白不同算同一首）；「✨ 這班先教的」：老鷹之歌；習作、印好還沒發都不算",G.missing.join()==="皇后的貓 2 班"&&G.ahead.join()==="老鷹之歌"&&!JSON.stringify(G).includes("習作")&&!JSON.stringify(G).includes("印好的譜"),G);
ok("表格只放歌，用符號：✅ 學會、● 教過、· 還沒；照幾班教過排",r1.all.rows.length===4&&JSON.stringify(r1.all.thead)===JSON.stringify(["歌曲",r1.cname,r1.B,`${r1.os} ${r1.C}`,r1.D])&&r1.all.rows.slice(0,3).join("||")==="小星星|✅|●|✅|·||皇后的貓|·|●|●|·||老鷹之歌|●|·|·|·"&&r1.all.me===1,r1.all);
ok("切「同校」：同校的別年級也比（沒有別校），表格打開的狀態不會跳掉",r1.school.on==="school"&&r1.school.open===true&&JSON.stringify(r1.school.thead)===JSON.stringify(["歌曲",r1.cname,r1.B,r1.D])&&r1.school.rows.some(r=>r.startsWith("歡樂頌|·|·|●")),r1.school);
ok("只有這班有記歌：寫「其他班還沒有記歌曲」，沒有表格",!r1.single.table&&/年級的其他班還沒有記歌曲/.test(r1.single.txt),r1.single);
ok("班名看不出年級（社團）：同年級模式不比，提示切同校或全部",/看不出年級/.test(r1.club)&&/同校」或「全部/.test(r1.club),r1.club);

// 2. 作業沒交
const r2=JSON.parse(await d.ev(`classroomTab="grades";render();${W}300${E}const onProgress=(()=>{classroomTab="progress";render();return !!document.querySelector("#classroomBody .prog-assign")})();classroomTab="grades";render();${W}200${E}const tabBtn=[...document.querySelectorAll(".classroom-tabs button")].find(b=>/作業成績/.test(b.innerText))?.classList.contains("active");const a1=ensureAssignment({title:"作業一"}),a2=ensureAssignment({title:"作業二"}),a3=ensureAssignment({title:"作業三"});
a1.scores={[__s[0]]:{g:"missing"},[__s[1]]:{g:"missing"},[__s[2]]:{g:"good"}};a2.scores={[__s[0]]:{g:"missing"},[__s[1]]:{s:80,late:true},[__s[2]]:{g:"good"}};a3.scores={[__s[0]]:{g:"ok"},[__s[1]]:{g:"exempt"}};saveState();render();${W}300${E}
const sec=document.querySelector(".prog-assign");const often=${T(".prog-assign .ga-often")};
const row=t=>[...sec.querySelectorAll(".ga-assign")].find(x=>x.innerText.includes(t))?.querySelector(".ga-miss-names")?.innerText||"";
const name=id=>findById(state.students,id).name;
${go("stats")}statsTab="care";render();${W}300${E}const care=[...document.querySelectorAll(".care-row")].map(x=>x.dataset.sid+"="+x.innerText.replace(/\\s+/g," "));
return JSON.stringify({onProgress,tabBtn,often,r1:row("作業一"),r2:row("作業二"),r3:row("作業三"),n0:name(__s[0]),n1:name(__s[1]),care,s0:__s[0],s1:__s[1]})`));
ok("作業成績在自己的「📝 作業成績」分頁，不在班級進度裡",r2.tabBtn===true&&r2.onProgress===false,r2);
ok("每份作業列出沒交的名字；補交的不算沒交",r2.r1===`沒交：${r2.n0}、${r2.n1}`&&r2.r2===`沒交：${r2.n0}`&&r2.r3==="",r2);
ok("上面列出「這學期沒交 2 份以上：○○（2 份）」，只沒交 1 份的不列",r2.often===`⚠️ 這學期沒交 2 份以上：${r2.n0}（2 份）`,r2);
ok("「需要關心」也列出「作業沒交 2 份」",r2.care.some(x=>x.startsWith(r2.s0+"=")&&/作業沒交 2 份/.test(x))&&!r2.care.some(x=>x.startsWith(r2.s1+"=")&&/作業沒交/.test(x)),r2.care);

// 3. 誰學會了
const r3=JSON.parse(await d.ev(`${go("classroom")}classroomTab="progress";render();${W}300${E}
const item=()=>[...document.querySelectorAll(".prog-summary .prog-list .mat-item")].find(x=>x.innerText.includes("老鷹之歌"));
const noBadge=!item().querySelector(".mat-who");item().querySelector(".mat-who-add").click();${W}300${E}
const m=state.classMaterials.find(x=>x.title==="老鷹之歌"&&x.classId===__cid);const head=${T("#learnedBy .hw-head")};
const row=i=>document.querySelector('#learnedBy .lb-row[data-sid="'+__s[i]+'"]');
row(0).click();${W}150${E}row(1).click();${W}150${E}const sum=${T("#learnedBy .lb-sum")};const date=m.learnedBy[__s[0]];
row(1).click();${W}150${E}const un=!m.learnedBy[__s[1]];row(1).click();${W}150${E}
const noClassBtn=!document.querySelector("#learnedBy .lb-class");
document.querySelector("#learnedBy .lb-close").click();${W}300${E}const badge=item().querySelector(".mat-who")?.innerText;
const copy=classProgressText(__cid,classContext.termId);
document.querySelector(".prog-compare .pc-table-more").open=true;const cell=[...document.querySelectorAll(".prog-compare-table tbody tr")].find(r=>r.innerText.includes("老鷹之歌")).children[1].innerText.replace(/\\s+/g," ");
item().querySelector(".mat-who").click();${W}300${E}document.querySelector("#learnedBy .lb-all").click();${W}150${E}const allSum=${T("#learnedBy .lb-sum")};
document.querySelector("#learnedBy .lb-class").click();${W}300${E}const st=m.status;const btnGone=!document.querySelector("#learnedBy .lb-class");
document.querySelector("#learnedBy .lb-none").click();${W}150${E}const none=Object.keys(m.learnedBy).length;closeLearnedBy();${W}300${E}const badgeGone=!item().querySelector(".mat-who");
return JSON.stringify({noBadge,head,sum,date,un,noClassBtn,badge,copy,cell,allSum,st,btnGone,none,badgeGone,n:__n,names:__s.slice(2).map(id=>findById(state.students,id).name),t:today(),dirty:syncStatus.dirty})`));
ok("「⋯ → 👥 誰學會了」打開名單（標題寫項目名稱）",r3.noBadge&&/誰學會了：🎼 老鷹之歌/.test(r3.head),r3);
ok("點名字打勾＝學會了（記今天），摘要寫「2／N 位學會了｜還沒學會：…」；再點取消",new RegExp("2／"+r3.n+" 位學會了｜還沒學會："+r3.names.join("、")).test(r3.sum)&&r3.date===r3.t&&r3.un&&r3.noClassBtn,r3);
ok("清單那一項顯示「👥 2/N」；跨班比較的格子寫「● 2/N」；複製文字有「個別學會」",r3.badge===`👥 2/${r3.n}`&&r3.cell===`● 2/${r3.n}`&&new RegExp(`個別學會：老鷹之歌 2/${r3.n}（還沒：${r3.names.join("、")}）`).test(r3.copy),r3);
ok("「全部學會了」後可以「整班標成學會了」；「全部清掉」後清單不再顯示人數",new RegExp(`${r3.n}／${r3.n} 位學會了`).test(r3.allSum)&&r3.st==="learned"&&r3.btnGone&&r3.none===0&&r3.badgeGone&&r3.dirty,r3);
await d.ev(`document.querySelector(".prog-assign").scrollIntoView({block:"start"});`);await d.shot("px-assign");
await d.ev(`document.querySelector(".prog-compare .pc-table-more").open=true;document.querySelector(".prog-compare").scrollIntoView({block:"start"});scrollBy(0,-80)`);await d.shot("px-compare");

// 4. 深色、iPad
await d.ev(`toggleThemeMode();${W}200${E}render();${W}300${E}openLearnedBy(state.classMaterials.find(x=>x.title==="老鷹之歌"&&x.classId===__cid).id);${W}300${E}document.querySelector('#learnedBy .lb-row').click();${W}150${E}`);
const r4=JSON.parse(await d.ev(`const bright=el=>{if(!el)return "missing";const m=getComputedStyle(el).backgroundColor.match(/\\d+(\\.\\d+)?/g)||[];const [r,g,b,a]=m.map(Number);return (a===undefined||a>0.5)&&(r+g+b)/3>200};
const res={};[["#learnedBy .lb-modal","modal"],["#learnedBy .lb-row.on","on"],["#learnedBy .lb-row:not(.on)","off"],[".prog-compare","cmp"]].forEach(([s,k])=>{const v=bright(document.querySelector(s));if(v)res[k]=v;});closeLearnedBy();classroomTab="grades";render();${W}300${E}{const v=bright(document.querySelector(".prog-assign .ga-often"));if(v)res.often=v;}classroomTab="progress";render();${W}200${E}
closeLearnedBy();toggleThemeMode();return JSON.stringify(res)`));
ok("深色模式：誰學會了視窗、沒交提醒、跨班比較沒有亮底",Object.keys(r4).length===0,r4);
const p=await device("new.html",{w:820,h:1180});
const r5=JSON.parse(await p.ev(`hideDeviceLockWarning?.();${W}300${E}const cid=classContext.classId;const term=currentAcademicTermId(today());
state.classMaterials=[{id:"q1",classId:cid,schoolId:"",termId:term,date:today(),type:"score",title:"小星星",note:"",status:"practice",learnedDate:"",at:"1"}];saveState();${go("classroom")}classroomTab="progress";render();${W}300${E}
openLearnedBy("q1");${W}300${E}const m=document.querySelector("#learnedBy .lb-modal").getBoundingClientRect();const w=document.documentElement.scrollWidth>innerWidth+1;
return JSON.stringify({fit:m.left>=-1&&m.right<=innerWidth+1,w})`));
ok("iPad 直立：誰學會了視窗不超出畫面",r5.fit&&!r5.w,r5);
await p.shot("px-ipad-learned");

console.log("errs",d.errs,p.errs,"fails",fail);done(fail||d.errs.length||p.errs.length?1:0);
