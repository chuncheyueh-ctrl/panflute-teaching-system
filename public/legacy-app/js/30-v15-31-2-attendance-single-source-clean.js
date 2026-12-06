/* =========================================================
   V15.31.2 ATTENDANCE SINGLE SOURCE CLEAN CORE
   Base: V15.30.2 stable clean core
   Purpose: make state.attendance the only attendance source.
   Classroom rollcall already writes state.attendance via setAttendance().
   Start Class / compact cards now read and write the same source.
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.31.2 Attendance Single Source Clean Core';
  const FILE = 'index_v15_31_2_attendance_single_source_clean_core.html';
  if(window.__V15312_ATTENDANCE_SINGLE_SOURCE__) return;
  window.__V15312_ATTENDANCE_SINGLE_SOURCE__ = true;

  const raw = {
    prepareStartClassData: typeof window.prepareStartClassData === 'function' ? window.prepareStartClassData : null,
    st106AttendanceMeta: typeof window.st106AttendanceMeta === 'function' ? window.st106AttendanceMeta : null,
    st106SetAttendance: typeof window.st106SetAttendance === 'function' ? window.st106SetAttendance : null,
    st106StudentCard: typeof window.st106StudentCard === 'function' ? window.st106StudentCard : null,
    startClassSetAttendance: typeof window.startClassSetAttendance === 'function' ? window.startClassSetAttendance : null,
    renderStartClassMode: typeof window.renderStartClassMode === 'function' ? window.renderStartClassMode : null
  };

  const metrics = {
    version: VERSION,
    file: FILE,
    installedAt: new Date().toISOString(),
    hydrateCount: 0,
    writeCount: 0,
    removeCount: 0,
    lastWrite: null,
    lastHydrate: null
  };

  function esc(v){
    try{ return typeof escapeHtml === 'function' ? escapeHtml(v) : String(v ?? '').replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
    catch(e){ return String(v ?? ''); }
  }
  function curClassId(){
    try{ return classContext?.classId || state?.currentClassId || ''; }catch(e){ return ''; }
  }
  function curDate(){
    try{ return classContext?.date || new Date().toISOString().slice(0,10); }catch(e){ return new Date().toISOString().slice(0,10); }
  }
  function students(){
    try{
      if(typeof studentsByClass === 'function' && curClassId()) return studentsByClass(curClassId()) || [];
      return Array.isArray(state?.students) ? state.students : [];
    }catch(e){ return []; }
  }
  function findStudent(nameOrId){
    const key = String(nameOrId || '').trim();
    return students().find(s=>s && (s.id === key || String(s.name||'').includes(key))) ||
           (Array.isArray(state?.students) ? state.students.find(s=>s && (s.id === key || String(s.name||'').includes(key))) : null) || null;
  }
  function ensureAttendanceArray(){
    try{ if(!Array.isArray(state.attendance)) state.attendance = []; }catch(e){}
  }
  function recordFor(studentId, classId=curClassId(), date=curDate()){
    ensureAttendanceArray();
    try{ return btAttendanceRecord(studentId, classId, date); }
    catch(e){ return null; }
  }
  function coreStatus(studentId, classId=curClassId(), date=curDate()){
    return recordFor(studentId, classId, date)?.status || '';
  }
  function uiFromCore(status){
    const s = String(status || '');
    if(s === 'present') return 'arrived';
    if(s === 'late') return 'late';
    if(s === 'leave') return 'leave';
    if(s === 'sick') return 'sick';
    if(s === 'absent') return 'absent';
    return 'none';
  }
  function coreFromUi(value){
    const v = String(value || '');
    if(v === 'arrived' || v === '出席' || v === '已到' || v === 'present') return 'present';
    if(v === 'late' || v === '遲到') return 'late';
    if(v === 'leave' || v === '請假') return 'leave';
    if(v === 'sick' || v === '病假') return 'sick';
    if(v === 'absent' || v === '缺席') return 'absent';
    return '';
  }
  function labelFromCore(status){
    return ({present:'出席', late:'遲到', leave:'請假', sick:'病假', absent:'缺席'})[status] || '未到';
  }
  function uiLabel(value){
    const core = coreFromUi(value);
    return core ? labelFromCore(core) : '未到';
  }
  function colorFromCore(status){
    return ({present:'#25b45b', late:'#f59e0b', leave:'#e3b341', sick:'#8467c4', absent:'#d9534f'})[status] || '#9a9a9a';
  }
  function metaFromCoreStatus(status){
    const core = String(status || '');
    return {label: labelFromCore(core), color: colorFromCore(core), coreStatus: core, uiValue: uiFromCore(core)};
  }
  function syncLegacyMirrors(studentId){
    const ui = uiFromCore(coreStatus(studentId));
    try{ window.st106Attendance = window.st106Attendance || {}; window.st106Attendance[studentId] = ui; }catch(e){}
    try{ if(typeof st106Attendance !== 'undefined'){ st106Attendance[studentId] = ui; } }catch(e){}
    try{ window.sc939Attendance = window.sc939Attendance || {}; window.sc939Attendance[studentId] = ui; }catch(e){}
    try{ if(typeof sc939Attendance !== 'undefined'){ sc939Attendance[studentId] = ui; } }catch(e){}
    try{ window.startClassAttendance = window.startClassAttendance || {}; window.startClassAttendance[studentId] = labelFromCore(coreStatus(studentId)); }catch(e){}
    try{ if(typeof startClassAttendance !== 'undefined'){ startClassAttendance[studentId] = labelFromCore(coreStatus(studentId)); } }catch(e){}
  }
  function hydrateAttendanceMirrors(){
    const list = students();
    list.forEach(st=>syncLegacyMirrors(st.id));
    metrics.hydrateCount++;
    metrics.lastHydrate = {at:new Date().toISOString(), classId:curClassId(), date:curDate(), count:list.length};
    return list.length;
  }
  function removeCoreAttendance(studentId){
    ensureAttendanceArray();
    const classId = curClassId();
    const date = curDate();
    const existing = recordFor(studentId, classId, date);
    if(existing && existing.status === 'present'){
      const rollback = Number(existing.pointValue || state?.settings?.attendPoint || 0) || 0;
      try{
        state.points = state.points || {};
        state.points[studentId] = (Number(state.points[studentId]) || 0) - rollback;
        state.pointLogs = Array.isArray(state.pointLogs) ? state.pointLogs : [];
        state.pointLogs.push({id:typeof makeId==='function'?makeId():`att_${Date.now()}`, studentId, amount:-rollback, reason:'取消出席', date:new Date().toISOString()});
      }catch(e){}
    }
    try{ state.attendance = state.attendance.filter(a => !(a && a.studentId === studentId && a.classId === classId && a.date === date)); }catch(e){}
    metrics.removeCount++;
    metrics.lastWrite = {at:new Date().toISOString(), studentId, classId, date, coreStatus:'', action:'remove'};
    syncLegacyMirrors(studentId);
    try{ if(typeof markDirty === 'function') markDirty('出席資料：未到'); }catch(e){}
    try{ if(typeof saveState === 'function') saveState(); }catch(e){}
  }
  function writeCoreAttendance(studentId, value){
    const core = coreFromUi(value);
    const classId = curClassId();
    const date = curDate();
    ensureAttendanceArray();
    const before = coreStatus(studentId, classId, date);
    if(!core){
      removeCoreAttendance(studentId);
      return {ok:true, before, after:'', coreStatus:'', uiValue:'none', removed:true};
    }
    if(typeof setAttendance === 'function'){
      setAttendance(studentId, classId, date, core);
    }else{
      const existing = recordFor(studentId, classId, date);
      const pointValue = Number(state?.settings?.attendPoint || 0) || 0;
      if(existing) existing.status = core;
      else state.attendance.push({id:typeof makeId==='function'?makeId():`att_${Date.now()}`, studentId, classId, date, status:core, pointValue});
      try{ if(typeof saveState === 'function') saveState(); }catch(e){}
    }
    metrics.writeCount++;
    metrics.lastWrite = {at:new Date().toISOString(), studentId, classId, date, before, coreStatus:core, uiValue:uiFromCore(core)};
    syncLegacyMirrors(studentId);
    return {ok:true, before, after:core, coreStatus:core, uiValue:uiFromCore(core)};
  }


  window.prepareStartClassData = function(){
    if(raw.prepareStartClassData) raw.prepareStartClassData.apply(this, arguments);
    hydrateAttendanceMirrors();
  };
  try{ prepareStartClassData = window.prepareStartClassData; }catch(e){}

  window.st106AttendanceMeta = function(id){
    return metaFromCoreStatus(coreStatus(id));
  };
  try{ st106AttendanceMeta = window.st106AttendanceMeta; }catch(e){}

  window.st106SetAttendance = function(id, value){
    const result = writeCoreAttendance(id, value);
    try{ hydrateAttendanceMirrors(); }catch(e){}
    try{ if(typeof renderStartClassMode === 'function') renderStartClassMode(); }catch(e){}
    return result;
  };
  try{ st106SetAttendance = window.st106SetAttendance; }catch(e){}

  window.startClassSetAttendance = function(studentId, status){
    const result = writeCoreAttendance(studentId, status);
    try{ hydrateAttendanceMirrors(); }catch(e){}
    try{ if(typeof renderStartClassMode === 'function') renderStartClassMode(); }catch(e){}
    return result;
  };
  try{ startClassSetAttendance = window.startClassSetAttendance; }catch(e){}

  if(raw.st106StudentCard){
    window.st106StudentCard = function(st){
      syncLegacyMirrors(st.id);
      let html = raw.st106StudentCard.apply(this, arguments);
      const ui = uiFromCore(coreStatus(st.id));
      const options = [
        ['arrived','已到'],
        ['late','遲到'],
        ['leave','請假'],
        ['sick','病假'],
        ['absent','缺席'],
        ['none','未到']
      ].map(([value,label])=>`<option value="${value}" ${ui===value?'selected':''}>${label}</option>`).join('');
      const select = `<select onchange="st106SetAttendance('${esc(st.id)}',this.value)">${options}</select>`;
      html = html.replace(/<select\s+onchange="st106SetAttendance\('[^']+',this\.value\)">[\s\S]*?<\/select>/, select);
      const meta = metaFromCoreStatus(coreStatus(st.id));
      html = html.replace(/<span class="st106-att-dot" style="background:[^";]+;?"[^>]*><\/span>/, `<span class="st106-att-dot" style="background:${esc(meta.color)}" title="${esc(meta.label)}"></span>`);
      return html;
    };
    try{ st106StudentCard = window.st106StudentCard; }catch(e){}
  }

  // Wrap renderStartClassMode after V15.30.2 route owner. This only hydrates attendance mirrors and then delegates.
  if(raw.renderStartClassMode && !raw.renderStartClassMode.__v15312AttendanceWrapped){
    const wrappedRenderStart = function(){
      hydrateAttendanceMirrors();
      return raw.renderStartClassMode.apply(this, arguments);
    };
    wrappedRenderStart.__v15312AttendanceWrapped = true;
    window.renderStartClassMode = wrappedRenderStart;
    try{ renderStartClassMode = wrappedRenderStart; }catch(e){}
  }

  window.AttendanceSingleSourceProbe = function(nameOrId){
    const st = findStudent(nameOrId);
    const result = {
      version: VERSION,
      file: FILE,
      found: !!st,
      nameOrId,
      student: st ? {id:st.id, name:st.name} : null,
      classId: curClassId(),
      date: curDate(),
      coreRecord: st ? recordFor(st.id) : null,
      coreStatus: st ? coreStatus(st.id) : null,
      uiValue: st ? uiFromCore(coreStatus(st.id)) : null,
      uiLabel: st ? labelFromCore(coreStatus(st.id)) : null,
      st106Mirror: st ? (window.st106Attendance || {})[st.id] : null,
      startClassMirror: st ? (window.startClassAttendance || {})[st.id] : null,
      classroomPillTexts: [...document.querySelectorAll('.status-pill,.attendance-cell,.student-meta')].filter(el=>el.innerText && (!st || el.innerText.includes(st.name) || /出席|已到|請假|遲到|缺席|未到|尚未點名/.test(el.innerText))).slice(0,10).map(el=>el.innerText.slice(0,120)),
      startCardText: st ? ([...document.querySelectorAll('[data-v1529-card],.st106-card,[data-student-id]')].find(el=>el.innerText?.includes(st.name))?.innerText || null) : null,
      metrics: {...metrics}
    };
    console.log('V15.31.2 AttendanceSingleSourceProbe', result);
    return result;
  };

  window.AttendanceSingleWriteProbe = function(nameOrId, value){
    const st = findStudent(nameOrId);
    if(!st){ const r={ok:false,error:'student-not-found',nameOrId}; console.warn('V15.31.2 AttendanceSingleWriteProbe',r); return r; }
    const before = window.AttendanceSingleSourceProbe(st.id);
    const write = writeCoreAttendance(st.id, value);
    hydrateAttendanceMirrors();
    try{ if(document.body.classList.contains('start-class-mode') && typeof renderStartClassMode === 'function') renderStartClassMode(); else if(typeof render === 'function') render(); }catch(e){}
    const after = window.AttendanceSingleSourceProbe(st.id);
    const result = {ok:true, version:VERSION, before, write, after};
    console.log('V15.31.2 AttendanceSingleWriteProbe', result);
    return result;
  };

  window.AttendanceHydrateProbe = function(){
    const count = hydrateAttendanceMirrors();
    const result = {ok:true, version:VERSION, count, classId:curClassId(), date:curDate(), metrics:{...metrics}};
    console.log('V15.31.2 AttendanceHydrateProbe', result);
    return result;
  };

  hydrateAttendanceMirrors();
  console.info(`${VERSION} loaded. 可用：AttendanceSingleSourceProbe('學生姓名') / AttendanceSingleWriteProbe('學生姓名','leave') / AttendanceHydrateProbe()`);
})();
