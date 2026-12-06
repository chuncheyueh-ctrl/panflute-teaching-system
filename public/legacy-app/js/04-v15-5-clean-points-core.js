/* =========================================================
   V15.5 CLEAN POINTS CORE
   目的：只整理「點數系統」，不重構學生、時段、Firebase、課程流程。
   原則：
   1. 唯一正式點數來源：state.points[studentId]
   2. pointLogs 只當歷史紀錄，不再當即時餘額來源
   3. 所有上課介面、開始上課、學生端、獎品兌換、統計排行都讀 getStudentPoints()
   4. 所有加點/扣點都走 adjustStudentPoints()
   ========================================================= */
(function(){
  const CORE_VERSION = "V15.5 Clean Points Core";

  function nowText(){
    try{ if(typeof localIsoLikeString === "function") return localIsoLikeString(); }catch(e){}
    return new Date().toISOString();
  }
  function uid(){
    try{ if(typeof makeId === "function") return makeId(); }catch(e){}
    try{ if(typeof st106Id === "function") return st106Id(); }catch(e){}
    return "pt_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2,8);
  }
  function normalizePointsCore(){
    if(!window.state || typeof window.state !== "object") return false;
    if(!state.points || typeof state.points !== "object" || Array.isArray(state.points)) state.points = {};
    if(!Array.isArray(state.pointLogs)) state.pointLogs = [];
    if(!Array.isArray(state.redeemLogs)) state.redeemLogs = [];
    return true;
  }
  function getStudent(studentId){
    return (window.state?.students || []).find(s => s && s.id === studentId) || null;
  }
  function studentByNameOrId(nameOrId){
    const key = String(nameOrId || "");
    return (window.state?.students || []).find(s => s && (s.id === key || String(s.name || "").includes(key))) || null;
  }
  function numberPoint(v){
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  function getStudentPointsCore(studentId){
    if(!normalizePointsCore()) return 0;
    return numberPoint(state.points?.[studentId]);
  }
  function setStudentPointsCore(studentId, value, reason){
    if(!normalizePointsCore() || !studentId) return false;
    const before = getStudentPointsCore(studentId);
    const after = numberPoint(value);
    state.points[studentId] = after;
    try{ if(typeof markDirty === "function") markDirty(reason || `設定點數：${before}→${after}`); }catch(e){}
    try{ if(typeof saveState === "function") saveState(); }catch(e){ console.error("V15.5 saveState failed", e); }
    return {studentId,before,after,diff:after-before};
  }
  function renderAfterPointChange(){
    try{
      if(typeof startClassMode !== "undefined" && startClassMode && typeof renderStartClassMode === "function"){
        renderStartClassMode();
        return;
      }
    }catch(e){}
    try{ if(typeof render === "function") render(); }catch(e){}
  }
  function adjustStudentPointsCore(studentId, amount, reason, options){
    if(!normalizePointsCore() || !studentId) return false;
    const value = numberPoint(amount);
    if(!value) return false;
    const before = getStudentPointsCore(studentId);
    const after = before + value;
    const student = getStudent(studentId);
    const finalReason = reason || `點數調整：${value >= 0 ? "+" : ""}${value}`;

    state.points[studentId] = after;

    if(options?.log !== false){
      state.pointLogs.push({
        id: uid(),
        studentId,
        classId: btClassContext().classId || "",
        schoolId: btClassContext().schoolId || "",
        amount: value,
        points: value,
        reason: finalReason,
        date: nowText(),
        source: "v15.5_clean_points_core"
      });
    }

    try{
      if(typeof recordActivity === "function"){
        recordActivity("points", `${student?.name || "學生"} ${value >= 0 ? "+" : ""}${value}｜${finalReason}`, {
          studentId, amount:value, reason:finalReason, source:"v15.5"
        });
      }
    }catch(e){}

    try{ if(typeof markDirty === "function") markDirty(`${CORE_VERSION}：${student?.name || studentId} ${value >= 0 ? "+" : ""}${value}`); }catch(e){}
    try{ if(typeof saveState === "function") saveState(); }catch(e){ console.error("V15.5 saveState failed", e); }

    console.log(`V15.5 points: ${student?.name || studentId} ${value >= 0 ? "+" : ""}${value}，${before} → ${after}`);
    if(options?.render !== false) renderAfterPointChange();
    return {studentId,before,after,amount:value,reason:finalReason};
  }

  /* 對外正式 API */
  window.normalizePointsCore = normalizePointsCore;
  window.getStudentPoints = getStudentPointsCore;
  window.studentPoints = getStudentPointsCore;
  window.setStudentPoints = function(studentId,value,reason){
    const result = setStudentPointsCore(studentId,value,reason || "V15.5 手動設定點數");
    renderAfterPointChange();
    return result;
  };
  window.adjustStudentPoints = adjustStudentPointsCore;

  /* 舊上課介面加點入口統一 */
  window.addPoints = function(studentId, amount, reason){
    return adjustStudentPointsCore(studentId, amount, reason || "上課介面點數調整");
  };

  /* 開始上課歷代入口統一 */
  window.v153AddGiftPoints = function(studentId, amount, reason){
    return adjustStudentPointsCore(studentId, amount, reason || `開始上課禮物點數：${numberPoint(amount) >= 0 ? "+" : ""}${numberPoint(amount)}`);
  };
  window.st115AddGiftPoints = function(studentId, amount){ return window.v153AddGiftPoints(studentId, amount, `開始上課禮物點數：+${numberPoint(amount)}`); };
  window.st113AddGiftPoints = function(studentId, amount){ return window.v153AddGiftPoints(studentId, amount, `開始上課禮物點數：+${numberPoint(amount)}`); };
  window.st112AddGiftPoints = function(studentId, amount){ return window.v153AddGiftPoints(studentId, amount, `開始上課禮物點數：+${numberPoint(amount)}`); };
  window.st106AddPoints = function(studentId, points){ return adjustStudentPointsCore(studentId, points, `開始上課點數調整：${numberPoint(points)>0?"+":""}${numberPoint(points)}`); };
  window.sc939AddPoints = function(studentId, points){ return adjustStudentPointsCore(studentId, points, `開始上課點數調整：${numberPoint(points)>0?"+":""}${numberPoint(points)}`); };
  window.start933AddPoints = function(studentId, points){ return adjustStudentPointsCore(studentId, points, `開始上課點數調整：${numberPoint(points)>0?"+":""}${numberPoint(points)}`); };

  /* 舊讀取函式全部只讀 state.points */
  window.rewardStudentPoints = getStudentPointsCore;
  window.st106Points = getStudentPointsCore;
  window.sc939StudentPoints = getStudentPointsCore;
  window.start933StudentPoints = getStudentPointsCore;

  try{
    /* RewardCore 是 const 宣告，不在 window 上；以前只檢查 window.RewardCore，這段從來沒生效，
       結果兌換只寫紀錄、沒有扣 state.points。改成直接取用全域的 RewardCore。 */
    const RC = window.RewardCore || (typeof RewardCore !== "undefined" ? RewardCore : null);
    if(RC){
      RC.studentPoints = getStudentPointsCore;
      RC.redeem = function(rewardId){
        this.ensure?.();
        const reward = state.rewards.find(r=>r.id===rewardId);
        const studentId = this.selectedStudentId();
        if(!reward || !studentId) return alert("請先選擇學生。");
        const info = this.discountInfo ? this.discountInfo(reward) : {price:Number(reward.cost || reward.price || 0), label:""};
        const price = numberPoint(info.price);
        const points = getStudentPointsCore(studentId);
        const student = getStudent(studentId);
        if(Number(reward.stock ?? 0) <= 0) return alert("庫存不足，無法兌換。");
        if(points < price) return alert(`點數不足，目前 ${points} 點，需要 ${price} 點。`);
        if(!confirm(`確定讓「${student?.name || "學生"}」兌換「${reward.name}」？\n將扣除 ${price} 點。`)) return;

        adjustStudentPointsCore(studentId, -price, `兌換：${reward.name}`, {render:false});
        state.redeemLogs.push({
          id:uid(),
          studentId,
          rewardId,
          rewardName:reward.name,
          cost:price,
          originalCost:Number(reward.cost ?? reward.price ?? 0)||0,
          date:nowText(),
          categoryId:reward.categoryId || "",
          discountLabel:info.label || "",
          source:"v15.5_clean_points_core",
          deducted:true
        });
        reward.stock = Math.max(0, Number(reward.stock ?? 0) - 1);
        try{ if(typeof saveState === "function") saveState(); }catch(e){}
        try{ if(typeof markDirty === "function") markDirty("獎品兌換"); }catch(e){}
        showToast("兌換完成");
        try{ if(typeof renderRewards === "function") renderRewards(); else renderAfterPointChange(); }catch(e){ renderAfterPointChange(); }
      };
      RC.cancelRedeem = function(logId){
        this.ensure?.();
        const log = state.redeemLogs.find(x=>x.id===logId);
        if(!log) return alert("找不到這筆兌換紀錄。");
        const student = getStudent(log.studentId);
        if(!confirm(`確定取消「${student?.name || "未知學生"}」兌換「${log.rewardName || "獎品"}」？\n會還原點數與庫存。`)) return;
        const reward = state.rewards.find(r=>r.id===log.rewardId);
        const cost = numberPoint(log.cost ?? log.points);
        if(reward) reward.stock = Number(reward.stock || 0) + 1;
        /* 修正前的兌換沒有扣點，取消時也不能加回，否則會多出點數。
           （更早的舊兌換流程有扣點，會留下「兌換：」點數紀錄，這種要加回） */
        const wasDeducted = log.deducted || (typeof redeemDeductionAudit === "function" ? !redeemDeductionAudit().ids.has(log.id) : false);
        state.redeemLogs = state.redeemLogs.filter(x=>x.id!==logId);
        if(wasDeducted) adjustStudentPointsCore(log.studentId, cost, `${log.backfilled ? "取消兌換（補扣）" : "取消兌換"}：${log.rewardName || reward?.name || "獎品"}`, {render:false});
        try{ if(typeof saveState === "function") saveState(); }catch(e){}
        try{ if(typeof markDirty === "function") markDirty("取消獎品兌換"); }catch(e){}
        showToast("已取消兌換");
        try{ if(typeof renderRewards === "function") renderRewards(); else renderAfterPointChange(); }catch(e){ renderAfterPointChange(); }
      };
    }
  }catch(e){ console.warn("V15.5 RewardCore patch skipped", e); }

  /* 修正前沒扣到點的兌換：一次全部補扣。每筆寫一筆「補扣兌換：」點數紀錄，並把兌換紀錄標成已扣點。 */
  window.redeemBackfillAll = function(){
    if(typeof redeemDeductionAudit !== "function") return;
    const audit = redeemDeductionAudit();
    if(!audit.undeducted.length){ showToast("沒有需要補扣的兌換"); return; }
    const lines = audit.students.map(g=>{
      const name = getStudent(g.studentId)?.name || "未知學生";
      const before = getStudentPointsCore(g.studentId);
      return `${name}：${before} → ${before - g.total} 點（-${g.total}）`;
    });
    const negative = audit.students.filter(g=>getStudentPointsCore(g.studentId) - g.total < 0).length;
    const msg = `確定補扣 ${audit.students.length} 位學生、${audit.undeducted.length} 筆兌換，共 ${audit.total} 點？\n\n${lines.join("\n")}`
      + (negative ? `\n\n注意：有 ${negative} 位學生補扣後會變成負點數。` : "");
    if(!confirm(msg)) return;
    let safetyId = null;
    try{ safetyId = createLocalSafetyBackup("before-redeem-backfill"); }catch(e){}
    for(const log of audit.undeducted){
      const cost = numberPoint(log.cost ?? log.points);
      if(cost) adjustStudentPointsCore(log.studentId, -cost, `補扣兌換：${log.rewardName || "獎品"}`, {render:false});
      log.deducted = true;
      log.backfilled = true;
      log.backfilledAt = nowText();
    }
    try{ if(typeof saveState === "function") saveState(); }catch(e){}
    try{ if(typeof markDirty === "function") markDirty("補扣兌換點數"); }catch(e){}
    Promise.resolve(safetyId).catch(()=>null).then(sid=>{
      if(typeof sid === "string") showToast(`已補扣 ${audit.undeducted.length} 筆、共 ${audit.total} 點`, {ms:8000, actionLabel:"復原", onAction:()=>restoreSafetyBackup(sid)});
      else showToast(`已補扣 ${audit.undeducted.length} 筆、共 ${audit.total} 點`);
    });
    try{ if(typeof renderRewards === "function") renderRewards(); else renderAfterPointChange(); }catch(e){ renderAfterPointChange(); }
  };

  try{
    if(window.StudentPortal){
      window.StudentPortal.points = getStudentPointsCore;
    }
  }catch(e){ console.warn("V15.5 StudentPortal patch skipped", e); }

  try{
    if(window.ST1062_StudentActions){
      window.ST1062_StudentActions.addPoints = function(studentId, points){
        return adjustStudentPointsCore(studentId, points, `開始上課點數調整：${numberPoint(points)>0?"+":""}${numberPoint(points)}`);
      };
    }
  }catch(e){ console.warn("V15.5 ST1062 patch skipped", e); }

  /* 探針：檢查正式點數與歷史紀錄，不自動改資料 */
  window.v155PointProbe = function(nameOrId){
    if(!normalizePointsCore()) return null;
    const st = studentByNameOrId(nameOrId);
    if(!st){ console.warn("V15.5 point probe: 找不到學生", nameOrId); return null; }
    const logTotal = (state.pointLogs || [])
      .filter(l=>l && l.studentId===st.id)
      .reduce((sum,l)=>sum + numberPoint(l.amount ?? l.points),0);
    const redeemTotal = (state.redeemLogs || [])
      .filter(l=>l && l.studentId===st.id)
      .reduce((sum,l)=>sum + numberPoint(l.cost ?? l.points),0);
    const result = {
      name:st.name,
      id:st.id,
      formalPoints:getStudentPointsCore(st.id),
      pointLogsTotal:logTotal,
      redeemLogsTotal:redeemTotal,
      note:"V15.5 正式餘額只看 formalPoints/state.points；pointLogs/redeemLogs 僅供歷史稽核。",
      lastPointLogs:(state.pointLogs || []).filter(l=>l.studentId===st.id).slice(-10),
      lastRedeemLogs:(state.redeemLogs || []).filter(l=>l.studentId===st.id).slice(-10)
    };
    console.table([{name:result.name, formalPoints:result.formalPoints, pointLogsTotal:logTotal, redeemLogsTotal:redeemTotal}]);
    console.log("V15.5 point probe detail:", result);
    return result;
  };

  window.v155SetPointByName = function(nameOrId, value){
    if(!normalizePointsCore()) return null;
    const st = studentByNameOrId(nameOrId);
    if(!st){ console.warn("V15.5 set point: 找不到學生", nameOrId); return null; }
    const result = window.setStudentPoints(st.id, numberPoint(value), `V15.5 手動校正：${st.name}`);
    console.warn(`V15.5 manual set: ${st.name} ${result.before} → ${result.after}`);
    return result;
  };

  normalizePointsCore();
  console.info(`${CORE_VERSION} loaded. 可用：v155PointProbe('學生姓名') / v155SetPointByName('學生姓名', 點數)`);
})();
