import {start,device} from "./lib.mjs"; const done=await start(); setTimeout(()=>{console.log("TIMEOUT");done(1)},90000);
let fail=0;const ok=(n,c,x="")=>{console.log(c?"PASS":"FAIL",n,c?"":JSON.stringify(x));if(!c)fail++};
/* 2026-12-08 混齡班照年級排
   - 社團、週六班這種混齡班：學生年級從他所在的年級班名稱判斷（四年級、五年孝班、七年級），照年級排、同年級照座號，判斷不出的排最後
   - 一般年級班照舊照座號；班名裡的「114年」不會被當成四年級；停用的舊年級班不算 */
const W=`await new Promise(r=>setTimeout(r,`, E=`));`;
const d=await device("new.html",{w:1180,h:820});
const r=JSON.parse(await d.ev(`hideDeviceLockWarning?.();${W}300${E}
const sch={id:"S1",name:"測試國小",active:true};state.schools.push(sch);
const C=(id,name,active=true)=>{state.classes.push({id,schoolId:"S1",name,order:1,active});return id};
C("G4","四年級");C("G5","五年孝班");C("G3","三年級",false);C("CLUB","115社團二");C("Y114","114年社團");
const S=(id,name,seat,classes)=>{state.students.push({id,name,seat:String(seat),active:true});classes.forEach(c=>state.enrollments.push({studentId:id,classId:c}))};
S("a","五年甲",1,["G5","CLUB","Y114"]);S("b","四年乙",2,["G4","CLUB","Y114"]);S("c","不知道",3,["CLUB","Y114"]);S("d","四年丁",4,["G4","CLUB","Y114"]);S("e","去年三年級",5,["G3","G5","CLUB","Y114"]);
S("f","五年己",0,["G5"]);
const names=id=>studentsByClass(id).map(s=>s.name);
classContext.schoolId="S1";classContext.classId="CLUB";document.querySelector('.nav button[data-page="classroom"]').click();${W}300${E}classroomTab="rollcall";render();${W}300${E}
const cards=[...document.querySelectorAll("#classroomBody h3, #classroomBody .student-name, #classroomBody b")].map(x=>x.innerText.trim()).filter(t=>["五年甲","四年乙","不知道","四年丁","去年三年級"].includes(t));
return JSON.stringify({club:names("CLUB"),g5:names("G5"),y114:classGradeOf("Y114"),club114:names("Y114"),cards:[...new Set(cards)]})`));
ok("混齡社團照年級排：四年級（同年級照座號）→ 五年級 → 判斷不出年級的排最後；停用的舊三年級班不算",JSON.stringify(r.club)===JSON.stringify(["四年乙","四年丁","五年甲","去年三年級","不知道"]),r);
ok("點名畫面也是這個順序",JSON.stringify(r.cards)===JSON.stringify(r.club),r);
ok("一般年級班照舊照座號排",JSON.stringify(r.g5)===JSON.stringify(["五年甲","去年三年級","五年己"].sort((x,y)=>({"五年甲":1,"去年三年級":5,"五年己":9999})[x]-({"五年甲":1,"去年三年級":5,"五年己":9999})[y])),r);
ok("班名「114年社團」的「4年」不會被當成四年級",r.y114===0&&JSON.stringify(r.club114)===JSON.stringify(r.club),r);
console.log("errs",d.errs,"fails",fail);done(fail?1:0);
