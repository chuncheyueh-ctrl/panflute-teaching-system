(function(){
  const VERSION = 'V15.26.1 Magic Insight Binding';
  function safeArr(v){ return Array.isArray(v) ? v : []; }
  function findStudentByName(name){
    if(!name) return null;
    const pools = [
      window.state?.students,
      window.students,
      window.appState?.students,
      window.ST150_STATE?.students,
      window.__state?.students
    ].filter(Array.isArray);
    for(const list of pools){
      const hit = list.find(s => String(s?.name || s?.studentName || '').trim() === String(name).trim());
      if(hit) return hit;
    }
    return null;
  }
  function getCurrentStudent(name){
    return window.currentStudent ||
      window.selectedStudent ||
      window.activeStudent ||
      window.feedbackRuntime?.student ||
      window.feedbackState?.student ||
      findStudentByName(name) ||
      null;
  }
  window.StudentRuntimeProbe = function(name){
    const current = getCurrentStudent(name);
    const feedbackStudent = window.feedbackRuntime?.student || window.feedbackState?.student || null;
    const classLogs = safeArr(window.classLogs || window.lessonLogs || window.state?.classLogs || window.state?.growthLogs);
    const studentLogs = safeArr(current?.logs || current?.feedbackLogs || current?.growthLogs);
    const result = {
      version: VERSION,
      name: name || null,
      currentStudent: current,
      feedbackStudent,
      sameStudent: !!(current && feedbackStudent && String(current.id || current.studentId || current.name) === String(feedbackStudent.id || feedbackStudent.studentId || feedbackStudent.name)),
      xp: current?.xp ?? current?.XP ?? current?.totalXp ?? current?.growthXp ?? null,
      points: current?.points ?? current?.giftPoints ?? null,
      classLogsCount: classLogs.length,
      studentLogsCount: studentLogs.length,
      lastStudentLog: studentLogs[studentLogs.length - 1] || null,
      runtimeStudent: window.feedbackRuntime?.student || null,
      runtimePreset: window.feedbackRuntime?.activePresetObject || window.feedbackRuntime?.preset || null,
      timestamp: new Date().toISOString()
    };
    console.log('V15.23.3 StudentRuntimeProbe', result);
    return { current, feedbackStudent, classLogs, studentLogs, result };
  };
  window.v15233StudentRuntimeProbe = window.StudentRuntimeProbe;
  // 補上前版沒有 expose 的 snapshot flush 別名，避免測試時 ReferenceError。
  if(!window.v15232FlushSnapshotNow){
    window.v15232FlushSnapshotNow = function(){
      try{
        if(typeof window.v1520FlushAll === 'function') return window.v1520FlushAll();
        if(typeof window.v1519FlushSnapshotNow === 'function') return window.v1519FlushSnapshotNow();
        if(typeof window.ST150_SaveCore?.flush === 'function') return window.ST150_SaveCore.flush();
        if(typeof window.ST150_saveNow === 'function') return window.ST150_saveNow();
        console.warn('V15.23.3 flush alias: no flush function found');
        return {ok:false, error:'no-flush-function'};
      }catch(err){
        console.error('V15.23.3 flush alias failed', err);
        return {ok:false, error:String(err?.message || err)};
      }
    };
  }
  console.log('V15.26.1 Magic Insight Binding loaded. 可用：StudentRuntimeProbe("學生姓名") / v15233StudentRuntimeProbe("學生姓名")');
})();
