/* =========================================================
   V15.9.1 START CLASS POINT UI BRIDGE
   Base: V15.9 StartClass State Fixed
   目的：不動版面，只修「開始上課內點數 state 已增加，但卡片數字不即時更新」。
   原因：開始上課的點數顯示仍可能讀舊 st106Points / 被 ST180 render throttle 擋住。
   ========================================================= */
(function(){
  const VERSION = 'V15.9.1 StartClass Point UI Bridge';
  if(window.__V1591_START_POINT_UI__) return;
  window.__V1591_START_POINT_UI__ = true;

  function n(v){ const x = Number(v); return Number.isFinite(x) ? x : 0; }
  function officialPoints(studentId){
    try{ if(typeof window.getStudentPoints === 'function') return n(window.getStudentPoints(studentId)); }catch(e){}
    try{ if(typeof getStudentPoints === 'function') return n(getStudentPoints(studentId)); }catch(e){}
    try{ return n(window.state?.points?.[studentId]); }catch(e){}
    return 0;
  }
  function studentByNameOrId(nameOrId){
    const key = String(nameOrId || '').trim();
    return (window.state?.students || []).find(s => s && (s.id === key || String(s.name || '').includes(key))) || null;
  }

  // 讓開始上課所有舊卡片讀點數時，都回到 V15.5 正式來源 state.points。
  try{
    window.st106Points = function(studentId){ return officialPoints(studentId); };
    st106Points = window.st106Points;
  }catch(e){
    console.warn('V15.9.1 st106Points override skipped', e);
  }

  // 讓學生卡片有穩定 data-id，方便只更新該學生，不整頁重繪。
  try{
    if(typeof st106StudentCard === 'function' && !st106StudentCard.__v1591Wrapped){
      const oldCard = st106StudentCard;
      const wrappedCard = function(st){
        let html = oldCard.apply(this, arguments);
        if(st?.id && typeof html === 'string' && !html.includes('data-v1591-card')){
          html = html.replace('<article ', `<article data-v1591-card="1" data-id="${String(st.id).replace(/"/g,'&quot;')}" data-student-id="${String(st.id).replace(/"/g,'&quot;')}" `);
        }
        return html;
      };
      wrappedCard.__v1591Wrapped = true;
      window.st106StudentCard = wrappedCard;
      try{ st106StudentCard = wrappedCard; }catch(e){}
    }
  }catch(e){ console.warn('V15.9.1 card data-id patch skipped', e); }

  // 把點數數字包成可精準更新的 span。
  try{
    if(typeof st111ProfileBlock === 'function' && !st111ProfileBlock.__v1591Wrapped){
      const oldProfile = st111ProfileBlock;
      const wrappedProfile = function(st){
        let html = oldProfile.apply(this, arguments);
        const pts = officialPoints(st?.id);
        if(st?.id && typeof html === 'string' && !html.includes('v1591-start-point-num')){
          html = html.replace(/<small>🎁 點數<\/small>\s*[-]?\d+/,
            `<small>🎁 點數</small><span class="v1591-start-point-num" data-point-student-id="${String(st.id).replace(/"/g,'&quot;')}">${pts}</span>`);
        }
        return html;
      };
      wrappedProfile.__v1591Wrapped = true;
      window.st111ProfileBlock = wrappedProfile;
      try{ st111ProfileBlock = wrappedProfile; }catch(e){}
    }
  }catch(e){ console.warn('V15.9.1 profile point span patch skipped', e); }

  function updateStartPointUI(studentId){
    if(!studentId) return false;
    const pts = officialPoints(studentId);
    let touched = 0;

    // 新版精準 span
    document.querySelectorAll(`.v1591-start-point-num[data-point-student-id="${CSS.escape(studentId)}"]`).forEach(el=>{
      el.textContent = String(pts);
      touched++;
    });

    // 如果目前畫面是舊 DOM，尚未被包 span，就在學生卡片文字層做保守替換。
    const cards = document.querySelectorAll(`[data-id="${CSS.escape(studentId)}"], [data-student-id="${CSS.escape(studentId)}"]`);
    cards.forEach(card=>{
      const stats = card.querySelectorAll('.st111-stat');
      stats.forEach(stat=>{
        if((stat.textContent || '').includes('🎁') || (stat.innerHTML || '').includes('點數')){
          if(!stat.querySelector('.v1591-start-point-num')){
            stat.innerHTML = `<small>🎁 點數</small><span class="v1591-start-point-num" data-point-student-id="${studentId}">${pts}</span>`;
          }else{
            stat.querySelector('.v1591-start-point-num').textContent = String(pts);
          }
          touched++;
        }
      });
    });

    // 若卡片還沒有 data-id，但畫面文字含學生姓名，仍可盡量找。
    if(!touched){
      const st = (window.state?.students || []).find(s=>s.id===studentId);
      if(st?.name){
        document.querySelectorAll('.st106-card,.st111-card').forEach(card=>{
          if((card.textContent || '').includes(st.name)){
            const stats = card.querySelectorAll('.st111-stat');
            stats.forEach(stat=>{
              if((stat.textContent || '').includes('🎁') || (stat.innerHTML || '').includes('點數')){
                stat.innerHTML = `<small>🎁 點數</small><span class="v1591-start-point-num" data-point-student-id="${studentId}">${pts}</span>`;
                touched++;
              }
            });
          }
        });
      }
    }

    if(touched){
      console.info(`V15.9.1 start point UI updated: ${studentId} -> ${pts} (${touched})`);
      return true;
    }
    return false;
  }


  function wrapPointFn(name){
    try{
      const old = window[name];
      if(typeof old !== 'function' || old.__v1591Wrapped) return;
      const wrapped = function(studentId){
        const result = old.apply(this, arguments);
        setTimeout(()=>updateStartPointUI(studentId), 0);
        setTimeout(()=>updateStartPointUI(studentId), 80);
        return result;
      };
      wrapped.__v1591Wrapped = true;
      window[name] = wrapped;
      try{ eval(name + ' = window["' + name + '"]'); }catch(e){}
    }catch(e){ console.warn('V15.9.1 wrap failed', name, e); }
  }

  ['addPoints','adjustStudentPoints','v153AddGiftPoints','st115AddGiftPoints','st113AddGiftPoints','st112AddGiftPoints','st106AddPoints','sc939AddPoints','start933AddPoints'].forEach(wrapPointFn);

  try{
    if(window.ST1062_StudentActions?.addPoints && !window.ST1062_StudentActions.addPoints.__v1591Wrapped){
      const old = window.ST1062_StudentActions.addPoints.bind(window.ST1062_StudentActions);
      const wrapped = function(studentId){
        const result = old.apply(this, arguments);
        setTimeout(()=>updateStartPointUI(studentId), 0);
        setTimeout(()=>updateStartPointUI(studentId), 80);
        return result;
      };
      wrapped.__v1591Wrapped = true;
      window.ST1062_StudentActions.addPoints = wrapped;
    }
  }catch(e){ console.warn('V15.9.1 ST1062 addPoints wrap skipped', e); }

  window.v1591StartPointProbe = function(nameOrId){
    const st = studentByNameOrId(nameOrId);
    const result = {
      version: VERSION,
      student: st ? {id:st.id,name:st.name,officialPoints:officialPoints(st.id),legacyStudentPoints:n(st.points)} : null,
      active: typeof window.isStartClassActive === 'function' ? window.isStartClassActive() : document.body.classList.contains('start-class-mode'),
      cards: st ? Array.from(document.querySelectorAll(`[data-id="${CSS.escape(st.id)}"], [data-student-id="${CSS.escape(st.id)}"]`)).map(el=>el.innerText.slice(0,160)) : [],
      pointSpans: st ? Array.from(document.querySelectorAll(`.v1591-start-point-num[data-point-student-id="${CSS.escape(st.id)}"]`)).map(el=>el.textContent) : []
    };
    console.log('V15.9.1 start point probe', result);
    return result;
  };

  console.info(`${VERSION} loaded. 可用：v1591StartPointProbe('學生姓名')`);
})();
