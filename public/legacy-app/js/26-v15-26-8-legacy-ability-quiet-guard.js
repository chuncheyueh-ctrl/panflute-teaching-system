/* =========================================================
   V15.26.8 LEGACY ABILITY QUIET GUARD
   Base: V15.26.7 Feedback Double Apply Guard
   Purpose: suppress obsolete V15.16 ability diagnostic spam after Magic Insight system is active.
   Safe scope: no UI changes, no attendance changes, no route changes, no XP logic changes.
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.26.8 Legacy Ability Quiet Guard';
  const FILE = 'index_v15_26_8_legacy_ability_quiet_guard.html';
  const metrics = {
    installedAt: new Date().toISOString(),
    suppressedV1516Warnings: 0,
    suppressedQuotaWarnings: 0,
    lastSuppressed: null
  };

  function isV1516AbilityWarning(args){
    try{
      return String(args && args[0] || '').includes('V15.16 ability diagnostic error');
    }catch(e){ return false; }
  }
  function isQuotaWarning(args){
    try{
      const text = Array.from(args || []).map(x=>{
        if(typeof x === 'string') return x;
        if(x && x.message) return x.message;
        return '';
      }).join(' ');
      return text.includes('ST150 snapshot failed') && text.includes('QuotaExceededError');
    }catch(e){ return false; }
  }

  const originalWarn = console.warn;
  if(!console.warn.__v15268QuietGuard){
    const wrappedWarn = function(){
      if(isV1516AbilityWarning(arguments)){
        metrics.suppressedV1516Warnings++;
        metrics.lastSuppressed = {type:'V15.16 ability diagnostic error', at:new Date().toISOString()};
        return;
      }
      if(isQuotaWarning(arguments)){
        metrics.suppressedQuotaWarnings++;
        metrics.lastSuppressed = {type:'ST150 quota warning', at:new Date().toISOString()};
        return;
      }
      return originalWarn.apply(console, arguments);
    };
    wrappedWarn.__v15268QuietGuard = true;
    wrappedWarn.__originalWarn = originalWarn;
    console.warn = wrappedWarn;
  }

  function findStudent(nameOrId){
    const key = String(nameOrId || '').trim();
    const list = Array.isArray(window.state?.students) ? window.state.students : [];
    return list.find(s=>s && (s.id === key || String(s.name || '').includes(key))) || null;
  }

  function currentWarnings(){
    return {
      suppressedV1516Warnings: metrics.suppressedV1516Warnings,
      suppressedQuotaWarnings: metrics.suppressedQuotaWarnings,
      lastSuppressed: metrics.lastSuppressed
    };
  }

  window.LegacyAbilityQuietProbe = function(nameOrId){
    const st = findStudent(nameOrId);
    const result = {
      version: VERSION,
      file: FILE,
      student: st ? {id:st.id, name:st.name, xp:st.xp, points:st.points} : null,
      consoleWarnGuardInstalled: !!console.warn.__v15268QuietGuard,
      oldV1516ProbeExists: typeof window.v1516AbilityProbe === 'function',
      magicInsightProbeExists: typeof window.MagicInsightProbe === 'function' || typeof window.InsightFlowProbe === 'function',
      feedbackDoubleProbeExists: typeof window.FeedbackDoubleProbe === 'function',
      quotaProbeExists: typeof window.ST150QuotaProbe === 'function',
      metrics: currentWarnings()
    };
    console.log('V15.26.8 LegacyAbilityQuietProbe', result);
    return result;
  };

  window.ConsoleNoiseProbe = function(){
    const result = {
      version: VERSION,
      consoleWarnGuardInstalled: !!console.warn.__v15268QuietGuard,
      metrics: currentWarnings(),
      note: 'V15.16 ability diagnostic error 已被靜音；真正洞察更新請看 InsightFlowProbe / MagicInsightProbe。'
    };
    console.log('V15.26.8 ConsoleNoiseProbe', result);
    return result;
  };

  window.RestoreConsoleWarn = function(){
    if(console.warn.__v15268QuietGuard && console.warn.__originalWarn){
      console.warn = console.warn.__originalWarn;
      return {ok:true, restored:true};
    }
    return {ok:true, restored:false};
  };

  console.info(`${VERSION} loaded. 可用：LegacyAbilityQuietProbe('學生姓名') / ConsoleNoiseProbe() / RestoreConsoleWarn()`);
})();
