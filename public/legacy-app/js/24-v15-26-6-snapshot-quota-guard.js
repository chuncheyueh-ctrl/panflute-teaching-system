/* =========================================================
   V15.26.6 SNAPSHOT QUOTA GUARD
   Base: V15.26.5 State Bridge Magic Insight Fix
   目的：修 QuotaExceededError，避免 ST150 snapshot 塞爆 localStorage 造成讀條變慢。
   不動：點名、路由、開始上課、魔法 XP、洞察資料邏輯。
   ========================================================= */
(function(){
  const VERSION = 'V15.26.6 Snapshot Quota Guard';
  const FILE = 'index_v15_26_6_snapshot_quota_guard.html';
  if(window.__V15266_SNAPSHOT_QUOTA_GUARD__) return;
  window.__V15266_SNAPSHOT_QUOTA_GUARD__ = true;

  const metrics = {
    installedAt: new Date().toISOString(),
    cleanupRuns: 0,
    removedSnapshots: 0,
    quotaErrors: 0,
    saveRetries: 0,
    snapshotSkipped: 0,
    latestKept: null,
    lastError: null
  };

  function snapshotKeys(){
    try{
      return Object.keys(localStorage)
        .filter(k => k.startsWith('ST150_SNAPSHOT_'))
        .sort();
    }catch(e){ return []; }
  }

  function storageEstimate(){
    let total = 0;
    let snapshots = 0;
    let snapshotBytes = 0;
    try{
      for(let i=0;i<localStorage.length;i++){
        const k = localStorage.key(i);
        const v = localStorage.getItem(k) || '';
        const bytes = (String(k).length + String(v).length) * 2;
        total += bytes;
        if(String(k).startsWith('ST150_SNAPSHOT_')){
          snapshots++;
          snapshotBytes += bytes;
        }
      }
    }catch(e){}
    return {
      totalBytes: total,
      totalMB: +(total/1024/1024).toFixed(2),
      snapshotCount: snapshots,
      snapshotMB: +(snapshotBytes/1024/1024).toFixed(2)
    };
  }

  function cleanupSnapshots(keep=2){
    metrics.cleanupRuns++;
    // 舊版留在 localStorage 的安全備份與快照先搬去 IndexedDB（寫入成功才刪），搬移中不直接刪
    try{ window.BTBackupStore?.freeLegacyLocalCopies(); }catch(e){}
    try{
      const keys = snapshotKeys();
      const latest = localStorage.getItem('ST150_LATEST_SNAPSHOT');
      const keepSet = new Set();
      if(latest) keepSet.add(latest);
      (keep>0 ? keys.slice(-keep) : []).forEach(k => keepSet.add(k));
      let removed = 0;
      for(const k of keys){
        if(!keepSet.has(k) && !window.BTBackupStore?.isMigrating()){
          try{ localStorage.removeItem(k); removed++; }catch(e){}
        }
      }
      if(latest && !localStorage.getItem(latest) && !window.BTBackupStore?.snapshotKeys().includes(latest)){
        const newest = snapshotKeys().slice(-1)[0] || '';
        if(newest) localStorage.setItem('ST150_LATEST_SNAPSHOT', newest);
      }
      metrics.removedSnapshots += removed;
      metrics.latestKept = localStorage.getItem('ST150_LATEST_SNAPSHOT') || null;
      return {ok:true, removed, kept:snapshotKeys().length, estimate:storageEstimate()};
    }catch(e){
      metrics.lastError = String(e?.message || e);
      return {ok:false, error:metrics.lastError, estimate:storageEstimate()};
    }
  }

  function isQuotaError(e){
    const s = String(e?.name || '') + ' ' + String(e?.message || e || '');
    return /QuotaExceeded|quota|exceeded/i.test(s);
  }

  function installSaveStateGuard(){
    try{
      if(typeof saveState !== 'function' || saveState.__v15266QuotaGuard) return false;
      const oldSaveState = saveState;
      saveState = function(){
        try{
          return oldSaveState.apply(this, arguments);
        }catch(e){
          if(!isQuotaError(e)) throw e;
          metrics.quotaErrors++;
          cleanupSnapshots(1);
          metrics.saveRetries++;
          try{
            return oldSaveState.apply(this, arguments);
          }catch(e2){
            BTBackupStore.retryAfterFree(()=>oldSaveState.apply(this, arguments), ()=>{
              metrics.lastError = String(e2?.message || e2);
              console.warn('V15.26.6 saveState retry failed', e2);
              if(!window.__V15266_QUOTA_ALERT_SHOWN__){
                window.__V15266_QUOTA_ALERT_SHOWN__ = true;
                alert('⚠️ 裝置儲存空間已滿，剛剛的修改可能沒有存進去！\n請立刻到「設定中心 → 備份」匯出一份備份，並清除一些舊資料或改用雲端同步。');
              }
            });
            return false;
          }
        }
      };
      saveState.__v15266QuotaGuard = true;
      return true;
    }catch(e){
      metrics.lastError = String(e?.message || e);
      return false;
    }
  }

  function installSnapshotGuard(){
    try{
      const core = window.ST150_SaveCore;
      if(!core || typeof core.snapshot !== 'function' || core.snapshot.__v15266QuotaGuard) return false;
      core.maxSnapshots = Math.min(Number(core.maxSnapshots || 30), 3);
      const oldSnapshot = core.snapshot.bind(core);
      core.snapshot = function(reason='manual', force=false){
        reason = String(reason || 'manual');
        try{
          // 非手動、非離開頁面的 snapshot 只保留很低頻，避免讀條每次更新都寫大備份。
          if(!force && reason !== 'manual' && reason !== 'before-unload'){
            const t = Date.now();
            const last = core.__v15266LastSnapshotAt || 0;
            if(t - last < 45000){
              metrics.snapshotSkipped++;
              return false;
            }
            core.__v15266LastSnapshotAt = t;
          }
          cleanupSnapshots(2);
          return oldSnapshot(reason, force);
        }catch(e){
          if(!isQuotaError(e)){
            metrics.lastError = String(e?.message || e);
            console.warn('V15.26.6 snapshot error', e);
            return false;
          }
          metrics.quotaErrors++;
          cleanupSnapshots(0);
          try{
            // 只讓手動 / 離開頁面重試；一般背景 snapshot 直接略過。
            if(force || reason === 'manual' || reason === 'before-unload') return oldSnapshot(reason, force);
          }catch(e2){
            metrics.lastError = String(e2?.message || e2);
          }
          metrics.snapshotSkipped++;
          return false;
        }
      };
      core.snapshot.__v15266QuotaGuard = true;
      return true;
    }catch(e){
      metrics.lastError = String(e?.message || e);
      return false;
    }
  }

  function install(){
    const saveGuard = installSaveStateGuard();
    const snapshotGuard = installSnapshotGuard();
    const cleanup = cleanupSnapshots(2);
    return {version:VERSION, file:FILE, saveGuard, snapshotGuard, cleanup, metrics};
  }

  window.ST150QuotaProbe = function(){
    const result = {
      version: VERSION,
      file: FILE,
      estimate: storageEstimate(),
      snapshotKeys: snapshotKeys().slice(-8),
      latest: localStorage.getItem('ST150_LATEST_SNAPSHOT'),
      saveStateGuard: !!saveState?.__v15266QuotaGuard,
      snapshotGuard: !!window.ST150_SaveCore?.snapshot?.__v15266QuotaGuard,
      metrics
    };
    console.log('V15.26.6 ST150QuotaProbe', result);
    return result;
  };

  window.ST150QuotaCleanupNow = function(keep=1){
    const result = cleanupSnapshots(Number(keep)||0);
    console.log('V15.26.6 quota cleanup', result);
    return result;
  };


  window.InsightFastProbe = function(name){
    const before = window.ST150QuotaProbe();
    let flow = null, refresh = null;
    try{ flow = window.InsightFlowProbe?.(name); }catch(e){ flow = {error:String(e?.message||e)}; }
    try{ refresh = window.InsightRefreshProbe?.(name); }catch(e){ refresh = {error:String(e?.message||e)}; }
    const after = window.ST150QuotaProbe();
    const result = {version:VERSION, before, flow, refresh, after};
    console.log('V15.26.6 InsightFastProbe', result);
    return result;
  };

  const installed = install();
  setTimeout(install, 500);
  setTimeout(()=>cleanupSnapshots(1), 1500);

  console.info(`${VERSION} loaded. 可用：ST150QuotaProbe() / ST150QuotaCleanupNow(1) / InsightFastProbe('學生姓名')`, installed);
})();
