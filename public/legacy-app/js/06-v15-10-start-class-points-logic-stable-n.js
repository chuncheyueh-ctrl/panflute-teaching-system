/* =========================================================
   V15.10 START CLASS POINTS LOGIC STABLE NOTE
   整理範圍：只整理並標記「開始上課點數邏輯」的穩定結論，不改版面。

   穩定資料流：
   1. 正式點數來源：state.points[studentId]
   2. pointLogs：只作為歷史紀錄，不作為畫面分數來源
   3. 上課介面加點：寫入 state.points → 儲存 → 其他畫面讀取
   4. 開始上課加點：寫入 state.points → 儲存 → v1591StartPointUIBridge 即時刷新開始上課卡片
   5. startClassMode：必須正確掛上，避免開始上課 UI bridge 無法判斷目前畫面

   不要再做的事：
   - 不要回到 student.points 作為正式分數
   - 不要用 pointLogs 反推當前點數
   - 不要大改 renderStartClassMode() 來處理點數
   - 不要用會影響版面的 render/snapshot 大補丁

   保留探針：
   - v155PointProbe('學生姓名')：檢查正式點數
   - v1591StartPointProbe('學生姓名')：檢查開始上課點數 UI bridge
   - v1510PointLogicProbe('學生姓名')：整理版健康檢查
   ========================================================= */
(function(){
  const VERSION = 'V15.10 Start Class Points Logic Stable';
  window.v1510PointLogicProbe = function(nameOrId){
    const stateObj = window.state || {};
    const students = Array.isArray(stateObj.students) ? stateObj.students : [];
    const key = String(nameOrId || '').trim();
    const st = students.find(s => s && (s.id === key || String(s.name || '').includes(key))) || null;
    const official = st ? Number((stateObj.points || {})[st.id] || 0) : null;
    const result = {
      version: VERSION,
      student: st ? { id: st.id, name: st.name } : null,
      officialPoints: official,
      legacyStudentPoints: st ? Number(st.points || 0) : null,
      pointLogsCount: Array.isArray(stateObj.pointLogs) ? stateObj.pointLogs.length : 0,
      startClassActive: document.body.classList.contains('start-class-mode') || !!window.startClassMode || !!window.__startClassMode,
      hasV155Probe: typeof window.v155PointProbe === 'function',
      hasV1591Probe: typeof window.v1591StartPointProbe === 'function',
      recommendation: '正式點數以 state.points[studentId] 為準；開始上課即時畫面由 V15.9.1 UI bridge 更新。'
    };
    console.log('V15.10 point logic probe', result);
    return result;
  };
  console.info(`${VERSION} loaded. 可用：v1510PointLogicProbe('學生姓名')`);
})();
