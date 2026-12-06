/* =========================================================
   V15.13.1 SAFE ULTRA XP - NO LAYOUT CHANGE
   基底：V15.12 Ultra XP UI
   原則：不碰開始上課 HTML / CSS / render 結構，只做安全降噪與探針。
   修正 V15.13 錯誤：不再使用不存在的 .st106-start-left / .st106-start-right 做局部 render。
   ========================================================= */
(function(){
  const VERSION = 'V15.13.1 Safe Ultra XP No Layout Change';
  const FILE = 'index_v15_13_1_safe_ultra_xp_no_layout_change.html';

  function setTitles(){
    try{ document.title = '教學管理系統 V15.13.1 Safe Ultra XP No Layout Change'; }catch(e){}
    try{
      const version = document.querySelector('.version');
      if(version) version.textContent = VERSION;
    }catch(e){}
  }
  setTitles();
  setTimeout(setTitles, 300);
  setTimeout(setTitles, 1000);

  // 只加 alias，不改 DOM 層級；避免以後 probe 找不到正式版 class。
  function markStartContainers(){
    try{
      const left = document.querySelector('.st106-left');
      const right = document.querySelector('.st106-students');
      if(left) left.classList.add('st106-start-left');
      if(right) right.classList.add('st106-start-right');
    }catch(e){}
  }

  // 降低 before-render snapshot 噪音：不重包 renderStartClassMode，只讓 ST150 在 before-render 時降頻。
  function installSnapshotQuiet(){
    try{
      if(!window.ST150_SaveCore || window.__V15131_SNAPSHOT_QUIET__) return false;
      window.__V15131_SNAPSHOT_QUIET__ = true;
      const core = window.ST150_SaveCore;
      const oldSnapshot = core.snapshot.bind(core);
      let lastBeforeRender = 0;
      let skipped = 0;
      core.snapshot = function(reason='manual', force=false){
        if(reason === 'before-render'){
          const now = Date.now();
          // 10 秒內最多保留一次 before-render snapshot；避免每秒刷爆。
          if(!force && now - lastBeforeRender < 10000){
            skipped++;
            window.__V15131_SKIPPED_BEFORE_RENDER__ = skipped;
            return false;
          }
          lastBeforeRender = now;
        }
        return oldSnapshot(reason, force);
      };
      return true;
    }catch(e){
      console.warn('V15.13.1 snapshot quiet install failed', e);
      return false;
    }
  }

  installSnapshotQuiet();
  setTimeout(installSnapshotQuiet, 500);
  setTimeout(installSnapshotQuiet, 1500);

  setTimeout(markStartContainers, 0);

  window.v15131Probe = function(nameOrId){
    let st = null;
    try{
      const key = String(nameOrId || '').trim();
      st = (state.students || []).find(s => s && (s.id === key || String(s.name || '').includes(key))) || null;
    }catch(e){}
    const result = {
      version: VERSION,
      file: FILE,
      base: 'V15.12 Ultra XP UI',
      startClassMode: !!(window.startClassMode || document.body.classList.contains('start-class-mode')),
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
      snapshotQuietInstalled: !!window.__V15131_SNAPSHOT_QUIET__,
      skippedBeforeRenderSnapshots: window.__V15131_SKIPPED_BEFORE_RENDER__ || 0,
      student: st ? {id:st.id, name:st.name} : null,
      note: '這版不做 V15.13 的單一卡片 partial render；保留 V15.12 XP 手感，只加 snapshot 降噪與版面安全探針。'
    };
    console.log('V15.13.1 Safe Ultra XP probe', result);
    return result;
  };

  console.info(`${VERSION} loaded. 檔名：${FILE}；可用：v15131Probe('學生姓名')`);
})();
