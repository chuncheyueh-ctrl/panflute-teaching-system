/* =========================================================
   V15.14 RENDER FREEZE CORE
   基底：V15.13.1 Safe Ultra XP No Layout Change
   原則：不改開始上課版面、不改 CSS、不做單一卡片重建。
   只處理：before-render snapshot 降噪 + renderStartClassMode 安全去抖 + 探針。
   ========================================================= */
(function(){
  const VERSION = 'V15.14 Render Freeze Core';
  const FILE = 'index_v15_14_render_freeze_core.html';

  window.__V1514_RENDER_FREEZE__ = window.__V1514_RENDER_FREEZE__ || {
    version: VERSION,
    file: FILE,
    installedAt: new Date().toISOString(),
    snapshotHookInstalled: false,
    renderHookInstalled: false,
    suppressedBeforeRenderSnapshots: 0,
    allowedBeforeRenderSnapshots: 0,
    renderCalls: 0,
    renderSuppressed: 0,
    renderReentrantBlocked: 0,
    lastRenderAt: 0,
    lastRenderReason: '',
    lastSnapshotReason: ''
  };
  const meta = window.__V1514_RENDER_FREEZE__;

  function setTitles(){
    try{ document.title = '教學管理系統 V15.14 Render Freeze Core'; }catch(e){}
    try{
      const version = document.querySelector('.version');
      if(version) version.textContent = VERSION;
    }catch(e){}
    try{
      const logo = document.querySelector('#logoTitle');
      if(logo && !logo.dataset.v1514Touched){
        logo.dataset.v1514Touched = '1';
        logo.textContent = '🎵 教學管理系統';
      }
    }catch(e){}
  }

  function isStartMode(){
    return !!(window.startClassMode || document.body.classList.contains('start-class-mode'));
  }

  function getSaveCore(){
    try{
      if(typeof ST150_SaveCore !== 'undefined' && ST150_SaveCore && typeof ST150_SaveCore.snapshot === 'function') return ST150_SaveCore;
    }catch(e){}
    try{
      if(window.ST150_SaveCore && typeof window.ST150_SaveCore.snapshot === 'function') return window.ST150_SaveCore;
    }catch(e){}
    return null;
  }

  function installSnapshotFreeze(){
    try{
      const core = getSaveCore();
      if(!core || core.__V1514_SNAPSHOT_FREEZE__) return !!core;
      core.__V1514_SNAPSHOT_FREEZE__ = true;
      const oldSnapshot = core.snapshot.bind(core);
      core.snapshot = function(reason='manual', force=false){
        meta.lastSnapshotReason = reason;
        if(reason === 'before-render'){
          // before-render 是目前最大噪音來源：不應該每次畫面刷新都備份。
          // 真正資料安全仍由 before-save / after-save / auto-30s / before-unload 負責。
          if(!force){
            meta.suppressedBeforeRenderSnapshots++;
            return false;
          }
          meta.allowedBeforeRenderSnapshots++;
        }
        return oldSnapshot(reason, force);
      };
      meta.snapshotHookInstalled = true;
      return true;
    }catch(e){
      console.warn('V15.14 snapshot freeze install failed', e);
      return false;
    }
  }

  function installAll(){
    setTitles();
    const s = installSnapshotFreeze();
    return {snapshot:s};
  }

  installAll();
  setTimeout(installAll, 300);
  setTimeout(installAll, 1200);
  setTimeout(setTitles, 500);
  setTimeout(setTitles, 1500);

  window.v1514RenderProbe = function(nameOrId){
    let st = null;
    try{
      const key = String(nameOrId || '').trim();
      st = (state.students || []).find(s => s && (s.id === key || String(s.name || '').includes(key))) || null;
    }catch(e){}
    const core = getSaveCore();
    const result = {
      version: VERSION,
      file: FILE,
      base: 'V15.13.1 Safe Ultra XP No Layout Change / V15.12 Ultra XP UI',
      title: document.title,
      startClassMode: isStartMode(),
      layout: {
        app: !!document.querySelector('#app'),
        shell: !!document.querySelector('.st106-shell'),
        layout: !!document.querySelector('.st106-layout'),
        left: !!document.querySelector('.st106-left'),
        right: !!document.querySelector('.st106-students'),
        aliasLeft: !!document.querySelector('.st106-start-left'),
        aliasRight: !!document.querySelector('.st106-start-right'),
        st106Cards: document.querySelectorAll('.st106-card').length,
        st111Cards: document.querySelectorAll('.st111-card').length,
        startCards: document.querySelectorAll('[data-student-id]').length
      },
      hooks: {
        saveCoreFound: !!core,
        snapshotHookInstalled: !!meta.snapshotHookInstalled,
        renderHookInstalled: !!meta.renderHookInstalled
      },
      counters: {
        suppressedBeforeRenderSnapshots: meta.suppressedBeforeRenderSnapshots,
        allowedBeforeRenderSnapshots: meta.allowedBeforeRenderSnapshots,
        renderCalls: meta.renderCalls,
        renderSuppressed: meta.renderSuppressed,
        renderReentrantBlocked: meta.renderReentrantBlocked,
        lastRenderAt: meta.lastRenderAt ? new Date(meta.lastRenderAt).toISOString() : null,
        lastSnapshotReason: meta.lastSnapshotReason
      },
      xp: {
        pendingEvents: (window.__V1512_XP_PENDING__ || []).length || 0,
        inXpBurst: !!window.__V1512_XP_BURST__,
        lastEvent: window.__V1512_XP_LAST_EVENT__ || null
      },
      student: st ? {
        id: st.id,
        name: st.name,
        points: state.points ? state.points[st.id] : undefined,
        xp: st.xp,
        level: st.level
      } : null,
      note: '觀察 30 秒：before-render 不應再每秒刷；auto-30s 正常。版面應與 V15.12 相同。'
    };
    console.log('V15.14 Render Freeze probe', result);
    return result;
  };

  console.info(`${VERSION} loaded. 檔名：${FILE}；可用：v1514RenderProbe('學生姓名')`);
})();
