import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},150000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-03 班級進度
   - 上課介面「📚 班級進度」分頁：記錄今天發了哪些譜、習作，學了哪些曲目／技巧（發下去了／練習中／學會了）
   - 統整：學會了、練習中、發過的譜、發過的習作、每堂紀錄（文字為主，那天的學習單縮圖為輔），可以複製文字
   - 音樂小老師：可以指定多位，點名卡片和開始上課小卡上標「🎵 小老師」 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const dayStr=off=>`(()=>{const x=new Date(today()+"T00:00:00");x.setDate(x.getDate()+(${off}));return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")})()`;
const d=await device("new.html",{w:1180,h:820});
await d.ev(`hideDeviceLockWarning?.();localStorage.setItem("bt_backup_file_snooze_until",String(Date.now()+864e6));${W}300${E}
window.__cid=classContext.classId;window.__ids=studentsByClass(__cid).map(s=>s.id);window.confirm=()=>true;
document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}`);

// 上一堂（7 天前）先記一些，再回到今天
const r1=JSON.parse(await d.ev(`classContext.date=${dayStr(-7)};classroomTab="progress";render();${W}300${E}
const tab=[...document.querySelectorAll(".classroom-tabs button")].find(b=>b.innerText.includes("班級進度"));
const head=document.querySelector(".prog-add h3")?.innerText;
const noteHidden=!document.getElementById("materialNote_score");const stHidden=!document.querySelector(".prog-add .mat-form-bottom .mat-st");const chip0=document.querySelector(".mat-card-score .mat-draft-st")?.innerText;
const t0=document.getElementById("materialTitle_score");t0.value="小星星";t0.dispatchEvent(new Event("input"));document.querySelector(".mat-card-score .mat-note-btn").click();${W}300${E}
const keptTitle=document.getElementById("materialTitle_score").value;const nt=document.getElementById("materialNote_score");nt.value="第 1-2 行";nt.dispatchEvent(new Event("input"));
const t=document.getElementById("materialTitle_score");t.focus();t.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));${W}400${E}
const afterEnter=document.querySelectorAll(".mat-cards .mat-item").length;const titleAfterEnter=document.getElementById("materialTitle_score").value;
document.querySelector(".mat-card-score .mat-add").click();${W}400${E}const noteAfter=!document.getElementById("materialNote_score");const afterAdd=document.querySelectorAll(".mat-cards .mat-item").length;
document.querySelector('.mat-card-sheet .mat-type[data-type="workbook"]').click();${W}200${E}const ph=document.getElementById("materialTitle_sheet").placeholder;
document.getElementById("materialTitle_sheet").value="習作第 1 課";document.querySelector(".mat-card-sheet .mat-add").click();${W}300${E}
document.querySelector('.mat-card-score .mat-type[data-type="song"]').click();${W}200${E}const songDefault=document.querySelector('.mat-card-score .mat-draft-st')?.innerText;
document.getElementById("materialTitle_score").value="長音 4 拍";document.querySelector(".mat-card-score .mat-add").click();${W}300${E}
const keptSong=document.querySelector('.mat-card-score .mat-type.on')?.dataset.type;document.querySelector('.mat-card-score .mat-type[data-type="score"]').click();${W}200${E}
const m=state.classMaterials;return JSON.stringify({keptSong,tab:tab?.classList.contains("active"),head,afterEnter,afterAdd,titleAfterEnter,ph,songDefault,n:m.length,noteHidden,stHidden,chip0,keptTitle,noteAfter,
 first:m[0],types:m.map(x=>x.type+":"+x.status).join(","),today:document.querySelectorAll(".mat-cards .mat-item").length,dirty:syncStatus.dirty,inputCleared:document.getElementById("materialTitle_score").value})`));
ok("上課介面有「📚 班級進度」分頁，標題寫今天日期",r1.tab&&/今天（\d+\/\d+）發了什麼、學了什麼/.test(r1.head),r1);
ok("新增區精簡：備註和狀態平常收起來，只顯示「狀態：發下去了 ▾」；按「＋ 備註」才出現備註欄，已打的名稱不會不見；記完備註欄收起來",r1.noteHidden&&r1.stHidden&&/狀態：發下去了/.test(r1.chip0)&&r1.keptTitle==="小星星"&&r1.noteAfter,r1);
ok("在名稱欄按 Enter 不會記錄（電腦打字來得及加照片）、名稱還在；按「＋ 記錄」才記（譜，預設「發下去了」，備註也存）",r1.afterEnter===0&&r1.titleAfterEnter==="小星星"&&r1.afterAdd===1&&r1.first.title==="小星星"&&r1.first.note==="第 1-2 行"&&r1.first.type==="score"&&r1.first.status==="given"&&r1.first.classId===JSON.parse(await d.ev(`return JSON.stringify(__cid)`)),r1);
ok("換成習作、曲目：提示字跟著換；曲目預設「練習中」；記完輸入框清空、標成要上傳",/習作第 3 課/.test(r1.ph)&&/狀態：練習中/.test(r1.songDefault)&&r1.types==="score:given,workbook:given,song:practice"&&r1.today===3&&r1.inputCleared===""&&r1.dirty&&r1.keptSong==="song",r1);

// 今天：再發一份譜、一份學會的曲目，並放一張學習單
const r2=JSON.parse(await d.ev(`classContext.date=today();state.lessonImages=ensureArray(state.lessonImages);state.lessonImages.push({id:"img1",classId:__cid,date:today(),url:"${PNG}",at:new Date().toISOString()});render();${W}300${E}
const before=document.querySelectorAll(".mat-cards .mat-item").length;
const sug=[...document.querySelectorAll("#materialTitleList_score option")].map(o=>o.value);
document.getElementById("materialTitle_score").value="歡樂頌";document.querySelector(".mat-card-score .mat-add").click();${W}300${E}
document.querySelector('.mat-card-score .mat-type[data-type="song"]').click();${W}200${E}document.querySelector(".mat-card-score .mat-draft-st").click();${W}200${E}document.querySelector('.mat-card-score .mat-form-bottom .mat-st[data-st="learned"]').click();${W}200${E}
document.getElementById("materialTitle_score").value="Do Re Mi";document.querySelector(".mat-card-score .mat-add").click();${W}300${E}
document.querySelector('.mat-card-score .mat-type[data-type="score"]').click();${W}200${E}
const empty=document.getElementById("materialTitle_score");empty.value="";document.querySelector(".mat-card-score .mat-add").click();${W}200${E}
const dm=state.classMaterials.find(x=>x.title==="Do Re Mi");
return JSON.stringify({before,sug,n:state.classMaterials.length,dm:{status:dm.status,learned:dm.learnedDate===today()},today:document.querySelectorAll(".mat-cards .mat-item").length})`));
ok("換一天：「今天記錄的」只列今天的；之前輸入過的名稱會出現在建議清單",r2.before===0&&r2.sug.includes("小星星")&&r2.today===2,r2);
ok("可以直接記「學會了」（記下學會的日期）；名稱空白不會新增",r2.dm.status==="learned"&&r2.dm.learned&&r2.n===5,r2);

// 統整：一張曲目清單，每項只出現一次，用篩選切換
const r3=JSON.parse(await d.ev(`const sec=document.querySelector(".prog-summary");
const chips=[...sec.querySelectorAll(".prog-filter")].map(b=>b.innerText.replace(/\s+/g," ").trim());
const titles=()=>[...document.querySelectorAll(".prog-summary .prog-list .mat-title")].map(x=>x.innerText.replace(/\s+/g," "));
const pick=async f=>{document.querySelector('.prog-filter[data-f="'+f+'"]').click();await new Promise(r=>setTimeout(r,250));return titles();};
const all=titles();const learned=await pick("learned");const practice=await pick("practice");const scores=await pick("score");const wb=await pick("sheet");await pick("all");
const tags=[...document.querySelectorAll(".prog-summary .prog-list .mat-item")].map(x=>x.querySelector(".mat-title").innerText.replace(/\s+/g," ")+"="+x.querySelector(".mat-cycle").innerText);
const btns=document.querySelector(".prog-summary .prog-list .mat-item").querySelectorAll(":scope > button.mat-st").length;
const daysSec=document.querySelector(".prog-days");const days=[...daysSec.querySelectorAll(".prog-day")].map(x=>({date:x.dataset.date,text:x.querySelector(".prog-day-text").innerText.replace(/\s+/g," "),imgs:x.querySelectorAll(".prog-thumb").length}));
const listText=(()=>{const c=sec.cloneNode(true);c.querySelectorAll(".prog-filters").forEach(x=>x.remove());return c.innerText;})();
const tally=sec.querySelector(".song-tally");const tallyHead=tally?.querySelector(".song-tally-head")?.innerText.replace(/\\s+/g," ").trim();const tallySongs=[...(tally?.querySelectorAll(".song-chip")||[])].map(x=>x.querySelector("b").innerText+(x.classList.contains("is-learned")?"✅":""));
const tallyBeforeFilters=!!(tally&&sec.querySelector(".prog-filters")&&(tally.compareDocumentPosition(sec.querySelector(".prog-filters"))&Node.DOCUMENT_POSITION_FOLLOWING));
const txt=classProgressText(__cid,classContext.termId);
return JSON.stringify({chips,all,learned,practice,scores,wb,tags,btns,days,tallyHead,tallySongs,tallyBeforeFilters,txtSongs:(txt.match(/教過的歌曲.*$/m)||[""])[0],mixed:sec.querySelectorAll(".prog-day,.prog-thumb,.mat-photo,.prog-img-count").length+(/學習單/.test(listText)?1:0),today:${dayStr(0)},cols:!!sec.querySelector(".prog-cols")})`));
ok("篩選鈕帶數字：全部 5、學會了 1、練習中 1、譜／曲目 4、學習單／習作 1",r3.chips.join("|")==="全部 5|✅ 學會了 1|🔄 練習中 1|🎼 譜／曲目 4|📄 學習單／習作 1",r3.chips);
ok("曲目清單上方統計「教過的歌曲」：譜＋曲目共 4 首（照第一次教的順序），學會 1 首；複製文字也有",r3.tallyBeforeFilters&&/教過的歌曲 4 首/.test(r3.tallyHead)&&/學會 1 首/.test(r3.tallyHead)&&r3.tallySongs.join("|")==="小星星|長音 4 拍|歡樂頌|Do Re Mi✅"&&r3.txtSongs==="教過的歌曲（4）：小星星、長音 4 拍、歡樂頌、Do Re Mi✅",r3);
ok("「全部」每一項只出現一次（不再分好幾欄重複列出）",r3.all.length===5&&new Set(r3.all).size===5&&!r3.cols,r3);
ok("篩選：學會了／練習中／譜／曲目（含備註）／學習單／習作",r3.learned.join()==="🎵 Do Re Mi"&&r3.practice.join()==="🎵 長音 4 拍"&&r3.scores.slice().sort().join("|")==="🎵 Do Re Mi|🎵 長音 4 拍|🎼 小星星（第 1-2 行）|🎼 歡樂頌"&&r3.wb.join()==="📒 習作第 1 課",r3);
ok("每一項只有一個狀態標籤（不是四顆按鈕）",r3.tags.includes("🎵 長音 4 拍=練習中 ›")&&r3.tags.includes("🎵 Do Re Mi=學會了 ›")&&r3.btns===0,r3.tags);
ok("曲目清單裡只有曲目和譜：沒有每堂紀錄、學習單、照片",r3.mixed===0,r3);
ok("每堂紀錄（另一區）：新的日期在上面，文字列出每一項和進度；那天有學習單就附小縮圖",r3.days.length===2&&r3.days[0].date===r3.today&&/譜：歡樂頌 ?發下去了/.test(r3.days[0].text)&&/曲目／技巧：Do Re Mi ?學會了/.test(r3.days[0].text)&&r3.days[0].imgs===1&&r3.days[1].imgs===0&&/譜：小星星（第 1-2 行）/.test(r3.days[1].text),r3.days);

// 標籤點一下換下一個；「⋯」直接選、改、刪
const r4=JSON.parse(await d.ev(`const item=t=>[...document.querySelectorAll(".prog-summary .prog-list .mat-item")].find(x=>x.innerText.includes(t));
item("長音 4 拍").querySelector(".mat-cycle").click();${W}300${E}
const m=state.classMaterials.find(x=>x.title==="長音 4 拍");const st1=m.status,ld=m.learnedDate===today(),tag1=item("長音 4 拍").querySelector(".mat-cycle").innerText;
item("長音 4 拍").querySelector(".mat-cycle").click();${W}300${E}const st2=m.status;
item("長音 4 拍").querySelector(".mat-more summary").click();${W}100${E}const menuOpen=item("長音 4 拍").querySelector(".mat-more").open&&item("長音 4 拍").querySelector(".mat-more-menu").offsetHeight>0;
item("長音 4 拍").querySelector('.mat-more .mat-st[data-st="learned"]').click();${W}300${E}const st3=m.status;
document.querySelector('.prog-filter[data-f="learned"]').click();${W}250${E}const learnedNow=document.querySelector(".prog-summary .prog-list").innerText;document.querySelector('.prog-filter[data-f="all"]').click();${W}250${E}
const prompts=["歡樂頌（第一段）","第 5 頁"];window.prompt=()=>prompts.shift();
[...document.querySelectorAll(".mat-cards .mat-item")].find(x=>x.innerText.includes("歡樂頌")).querySelector(".mat-edit-btn").click();${W}300${E}
const ed=state.classMaterials.find(x=>x.title.startsWith("歡樂頌"));
[...document.querySelectorAll(".mat-cards .mat-item")].find(x=>x.innerText.includes("Do Re Mi")).querySelector(".mat-del-btn").click();${W}300${E}
return JSON.stringify({st1,ld,tag1,st2,menuOpen,st3,learnedNow:/長音 4 拍/.test(learnedNow),ed:{t:ed.title,n:ed.note},gone:!state.classMaterials.some(x=>x.title==="Do Re Mi"),n:state.classMaterials.length})`));
ok("標籤點一下：練習中 → 學會了（記下今天），再點 → 發下去了",r4.st1==="learned"&&r4.ld&&/學會了/.test(r4.tag1)&&r4.st2==="given",r4);
ok("「⋯」打開選單，可以直接選「學會了」，篩選「學會了」看得到",r4.menuOpen&&r4.st3==="learned"&&r4.learnedNow,r4);
ok("「⋯」裡可以修改名稱、備註，也可以刪除",r4.ed.t==="歡樂頌（第一段）"&&r4.ed.n==="第 5 頁"&&r4.gone&&r4.n===4,r4);

// 複製文字
const r5=JSON.parse(await d.ev(`let copied="";try{navigator.clipboard.writeText=t=>{copied=t;return Promise.resolve()}}catch(e){}
const text=copyClassProgress();${W}100${E}return JSON.stringify({text,copied:copied===text})`));
ok("複製文字：班名、學會了、練習中、發過的譜、習作、每堂紀錄",/班級進度/.test(r5.text)&&/學會了（1）：長音 4 拍/.test(r5.text)&&/練習中（0）：沒有/.test(r5.text)&&/發過的譜（2）：小星星（第 1-2 行） \d+\/\d+、歡樂頌（第一段）（第 5 頁）/.test(r5.text)&&/發過的習作（1）：習作第 1 課/.test(r5.text)&&/每堂紀錄：/.test(r5.text),r5.text);

// 音樂小老師
const r6=JSON.parse(await d.ev(`const sel=document.querySelector(".helper-add");sel.value=__ids[1];sel.dispatchEvent(new Event("change"));${W}300${E}
const s2=document.querySelector(".helper-add");s2.value=__ids[2];s2.dispatchEvent(new Event("change"));${W}300${E}
const chips=[...document.querySelectorAll(".helper-chip")].map(c=>c.innerText.replace(/[✕\\s]/g,""));const opts=document.querySelectorAll(".helper-add option").length;
const helpers=findById(state.classes,__cid).musicHelpers.slice();const r={chips,opts,helpers:helpers.length,dirty:syncStatus.dirty};
const text=copyClassProgress();r.copy=/音樂小老師：/.test(text);
classroomTab="rollcall";render();${W}300${E}r.rc=[...document.querySelectorAll("#studentCards .rc-card")].filter(c=>c.querySelector(".helper-badge")).length;
enterStartClassMode();${W}900${E}r.start=document.querySelectorAll(".v1529-card .helper-badge").length;r.badge=document.querySelector(".v1529-card .helper-badge")?.innerText;
setStartCompact(true);${W}300${E}r.compact=document.querySelectorAll(".v1529-card.is-compact .helper-badge").length;setStartCompact(false);${W}200${E}
exitStartClassMode();${W}400${E}classroomTab="progress";render();${W}300${E}
document.querySelector('.helper-chip[data-sid="'+__ids[1]+'"] button').click();${W}300${E}r.after=findById(state.classes,__cid).musicHelpers.length;
return JSON.stringify(r)`));
ok("指定兩位音樂小老師：顯示名字，選單只剩其他同學；標成要上傳；複製文字有小老師",r6.chips.length===2&&r6.helpers===2&&r6.opts===2&&r6.dirty&&r6.copy,r6);
ok("點名卡片、開始上課小卡（大卡、精簡）都標「🎵 小老師」",r6.rc===2&&r6.start===2&&r6.badge==="🎵 小老師"&&r6.compact===2,r6);
ok("按 ✕ 取消一位",r6.after===1,r6);
await d.ev(`window.scrollTo(0,document.querySelector(".classroom-tabs").getBoundingClientRect().top+scrollY-10);`);
await d.shot("pg-progress");

// 範圍：這學期／全部；其他班看不到；換班
const r7=JSON.parse(await d.ev(`state.classMaterials.push({id:"old",classId:__cid,termId:"oldterm",date:"2020-03-01",type:"score",title:"舊學期的譜",status:"learned",learnedDate:"2020-03-01",at:"2020"});render();${W}300${E}
const term=document.querySelector(".prog-summary").innerText.includes("舊學期的譜");
document.querySelector(".prog-sum-tools select").value="all";document.querySelector(".prog-sum-tools select").dispatchEvent(new Event("change"));${W}300${E}
const all=document.querySelector(".prog-summary").innerText.includes("舊學期的譜");
const oc=makeId();state.classes.push({id:oc,schoolId:classContext.schoolId,name:"別班",order:9,active:true});classContext.classId=oc;render();${W}300${E}
const other=document.querySelector(".prog-summary").innerText;materialScope="term";classContext.classId=__cid;render();${W}200${E}
return JSON.stringify({term,all,other:/還沒有曲目或譜的紀錄/.test(other)&&!other.includes("舊學期的譜")})`));
ok("統整預設只看這學期，可以切成「全部」；別班看不到這班的紀錄",!r7.term&&r7.all&&r7.other,r7);

// 刪除班級時一起清掉
const r8=JSON.parse(await d.ev(`const oc=makeId();state.classes.push({id:oc,schoolId:classContext.schoolId,name:"要刪的班",order:9,active:true});state.classMaterials.push({id:"del1",classId:oc,date:today(),type:"score",title:"x",status:"given",at:"x"});saveState();
deleteClassForever(oc);${W}300${E}return JSON.stringify({gone:!state.classMaterials.some(x=>x.id==="del1"),keep:state.classMaterials.some(x=>x.classId===__cid)})`));
ok("刪除班級：那班的進度紀錄一起刪，其他班不受影響",r8.gone&&r8.keep,r8);

// 深色模式
const rD=JSON.parse(await d.ev(`toggleThemeMode();${W}200${E}render();${W}300${E}
const lum=c=>{const [r,g,b]=c.match(/\\d+/g).map(Number);return 0.299*r+0.587*g+0.114*b};
const sec=document.querySelector(".prog-sec"),day=document.querySelector(".prog-day-text"),chip=document.querySelector(".helper-chip");
const r={sec:Math.round(lum(getComputedStyle(sec).backgroundColor)),secText:Math.round(lum(getComputedStyle(sec.querySelector("h3")).color)),day:Math.round(lum(getComputedStyle(day).color)),dayBg:Math.round(lum(getComputedStyle(document.querySelector(".prog-day")).backgroundColor)),chip:Math.round(lum(getComputedStyle(chip).backgroundColor))};
toggleThemeMode();${W}200${E}return JSON.stringify(r)`));
ok("深色模式：班級進度是深底淺字",rD.sec<80&&rD.secText-rD.sec>100&&rD.day-rD.dayBg>100&&rD.chip<90,rD);

console.log("errs",d.errs,"fails",fail);done(fail||d.errs.length?1:0);
