/* =========================================================
   V15.3 POINT SYNC FIX
   目標：
   1. 開始上課的禮物點數 +1/+3/+5/+10，統一寫入 state.points
   2. 同步保留 state.pointLogs 紀錄
   3. 上課介面與開始上課讀取一致
   4. 提供點數探針 v153PointProbe()
   ========================================================= */
(function(){
  function nowText(){
    try{
      if(typeof localIsoLikeString === "function") return localIsoLikeString();
    }catch(e){}
    return new Date().toISOString();
  }

  function uid(){
    try{
      if(typeof makeId === "function") return makeId();
    }catch(e){}
    try{
      if(typeof st106Id === "function") return st106Id();
    }catch(e){}
    return "pt_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2,8);
  }

  function getStudent(studentId){
    return (window.state?.students || []).find(s => s.id === studentId) || null;
  }

  function normalize(){
    if(!window.state || typeof window.state !== "object") return false;
    if(!state.points || typeof state.points !== "object" || Array.isArray(state.points)) state.points = {};
    if(!Array.isArray(state.pointLogs)) state.pointLogs = [];
    return true;
  }

  function getLogTotal(studentId){
    if(!normalize()) return 0;
    return (state.pointLogs || [])
      .filter(l => l && l.studentId === studentId)
      .reduce((sum,l)=>sum + (Number(l.amount ?? l.points ?? 0) || 0), 0);
  }

  function getStatePoint(studentId){
    if(!normalize()) return 0;
    return Number(state.points?.[studentId] || 0) || 0;
  }

  function renderAfterPointChange(){
    try{
      if(typeof startClassMode !== "undefined" && startClassMode && typeof renderStartClassMode === "function"){
        renderStartClassMode();
        return;
      }
    }catch(e){}
    try{
      if(typeof render === "function"){
        render();
        return;
      }
    }catch(e){}
  }

  window.v153AddGiftPoints = function(studentId, amount, reason){
    if(!normalize()) return false;

    const value = Number(amount) || 0;
    const before = getStatePoint(studentId);
    const after = before + value;
    const student = getStudent(studentId);
    const finalReason = reason || `開始上課禮物點數：${value >= 0 ? "+" : ""}${value}`;

    state.points[studentId] = after;

    state.pointLogs.push({
      id: uid(),
      studentId,
      classId: btClassContext().classId || "",
      schoolId: btClassContext().schoolId || "",
      amount: value,
      points: value,
      reason: finalReason,
      date: nowText(),
      source: "v15.3_start_class_gift"
    });

    try{
      if(typeof recordActivity === "function"){
        recordActivity(
          "points",
          `${student?.name || "學生"} ${value >= 0 ? "+" : ""}${value}｜${finalReason}`,
          {studentId, amount:value, reason:finalReason, source:"v15.3"}
        );
      }
    }catch(e){}

    try{ if(typeof markDirty === "function") markDirty(`V15.3 禮物點數同步：${value >= 0 ? "+" : ""}${value}`); }catch(e){}
    try{ if(typeof saveState === "function") saveState(); }catch(e){ console.error("V15.3 saveState failed", e); }

    console.log(
      `V15.3 point sync: ${student?.name || studentId} ${value >= 0 ? "+" : ""}${value}，state.points ${before} → ${after}，logTotal=${getLogTotal(studentId)}`
    );

    renderAfterPointChange();
    return true;
  };

  /* 開始上課歷代入口全部導向同一個資料來源 */
  window.st115AddGiftPoints = function(studentId, amount){
    return window.v153AddGiftPoints(studentId, amount, `開始上課禮物點數：+${Number(amount)||0}`);
  };

  window.st112AddGiftPoints = function(studentId, amount){
    return window.v153AddGiftPoints(studentId, amount, `開始上課禮物點數：+${Number(amount)||0}`);
  };

  window.st106AddPoints = function(studentId, points){
    return window.v153AddGiftPoints(studentId, points, `開始上課點數調整：${Number(points)>0?"+":""}${Number(points)||0}`);
  };

  window.sc939AddPoints = function(studentId, points){
    return window.v153AddGiftPoints(studentId, points, `開始上課點數調整：${Number(points)>0?"+":""}${Number(points)||0}`);
  };

  window.start933AddPoints = function(studentId, points){
    return window.v153AddGiftPoints(studentId, points, `開始上課點數調整：${Number(points)>0?"+":""}${Number(points)||0}`);
  };

  try{
    if(window.ST1062_StudentActions){
      window.ST1062_StudentActions.addPoints = function(studentId, points){
        return window.v153AddGiftPoints(studentId, points, `開始上課點數調整：${Number(points)>0?"+":""}${Number(points)||0}`);
      };
    }
  }catch(e){
    console.warn("V15.3 ST1062 override failed", e);
  }

  /* 點數探針：可直接在 Console 打 v153PointProbe("學生姓名") */
  window.v153PointProbe = function(nameOrId){
    normalize();
    const key = String(nameOrId || "");
    const student = (state.students || []).find(s => s.id === key || String(s.name || "").includes(key));
    if(!student){
      console.warn("V15.3 point probe: 找不到學生", nameOrId);
      return null;
    }
    const logs = (state.pointLogs || []).filter(l => l.studentId === student.id);
    const result = {
      name: student.name,
      id: student.id,
      statePoints: getStatePoint(student.id),
      logTotal: getLogTotal(student.id),
      lastLogs: logs.slice(-10)
    };
    console.table([{
      name: result.name,
      id: result.id,
      statePoints: result.statePoints,
      logTotal: result.logTotal,
      diff: result.statePoints - result.logTotal,
      logCount: logs.length
    }]);
    console.log("V15.3 point probe detail:", result);
    return result;
  };

  console.info("V15.3 point sync fix loaded. Console 可用：v153PointProbe('學生姓名')");
})();
