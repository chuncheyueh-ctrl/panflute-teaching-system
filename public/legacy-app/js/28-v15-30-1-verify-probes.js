/* =========================================================
   V15.30.1 VERIFY PROBES
   ========================================================= */
(function(){
  window.InitialRootPurgeProbe = function(){
    const appText = document.getElementById('app')?.innerText || '';
    const result = {
      version:'V15.30.1 Initial Classroom Root Purge',
      purge: window.__V15301_INITIAL_ROOT_PURGE__ || null,
      bodyStartMode: !!document.body?.classList?.contains('start-class-mode'),
      bodyClass: document.body?.className || '',
      lexicalStartClassMode: (function(){try{return typeof startClassMode !== 'undefined' ? !!startClassMode : null;}catch(e){return null;}})(),
      currentPageLexical: (function(){try{return typeof currentPage !== 'undefined' ? currentPage : null;}catch(e){return null;}})(),
      hasStartTitle: appText.includes('開始上課'),
      hasClassroomTitle: appText.includes('上課介面'),
      old28Markers: [...document.querySelectorAll('[class*="v1528"],.compact-battle-card,.v1528-card,.v1528-drawer')].length,
      note:'開頁後應該 bodyStartMode=false、lexicalStartClassMode=false、currentPageLexical=classroom、hasClassroomTitle=true。'
    };
    console.log('V15.30.1 InitialRootPurgeProbe', result);
    return result;
  };
  console.info('V15.30.1 Initial Classroom Root Purge loaded. 可用：InitialRootPurgeProbe() / StartRouteGateProbe() / StartBootFirstFrameProbe() / CompactCleanProbe()');
})();
