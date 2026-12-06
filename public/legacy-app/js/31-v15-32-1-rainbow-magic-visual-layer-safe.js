(function(){
  const VERSION='V15.32.1 Rainbow Magic Visual Layer SAFE';
  const FILE='index_v15_32_1_rainbow_magic_visual_layer_safe.html';
  const COLORS={focus:'#e84b4b',resonance:'#f39a28',time:'#f5c542',rune:'#35b86b',wind:'#2f80ed',soul:'#4f5bd5',star:'#8e44ad'};
  const NOTE={focus:'Do',resonance:'Re',time:'Mi',rune:'Fa',wind:'Sol',soul:'La',star:'Si'};
  const MAGIC_RE={
    focus:/(Do\s*定心|定心魔法)/i,
    resonance:/(Re\s*共鳴|共鳴魔法)/i,
    time:/(Mi\s*時間|時間魔法)/i,
    rune:/(Fa\s*符文|符文魔法)/i,
    wind:/(Sol\s*風之|風之魔法)/i,
    soul:/(La\s*靈魂|靈魂魔法)/i,
    star:/(Si\s*星辰|星辰魔法)/i
  };
  const metrics={decorated:0,cleanedRedPollution:0,floatCount:0,lastDecoratedAt:null};
  const safe=(fn,fb=null)=>{try{return fn()}catch(e){console.warn('V15.32.1 safe visual error',e);return fb}};
  function normalize(id){ return window.normalizeMagicAbilityType ? window.normalizeMagicAbilityType(id) : id; }
  function detectMagic(text){
    const t=String(text||'').trim();
    for(const id of Object.keys(MAGIC_RE)) if(MAGIC_RE[id].test(t)) return id;
    return '';
  }
  function updateMagicSystemColors(){
    const pools=[window.MAGIC_ABILITIES, window.MagicAbilityMap, window.magicAbilitySystem?.abilities].filter(Array.isArray);
    pools.forEach(arr=>arr.forEach(a=>{ const id=normalize(a?.id); if(a && COLORS[id]){ a.color=COLORS[id]; a.note=NOTE[id] || a.note; }}));
    if(window.magicAbilitySystem) window.magicAbilitySystem.rainbowColors={...COLORS};
  }
  function unpolluteGenericRed(){
    // Remove the too-broad V15.32 class from non-magic buttons if user tested the previous file in the same tab.
    let n=0;
    document.querySelectorAll('.v1532-magic-visual').forEach(el=>{
      const id=detectMagic(el.innerText||el.textContent||'');
      if(!id){ el.classList.remove('v1532-magic-visual','v1532-pop','v1532-ring'); el.removeAttribute('data-v1532-magic'); n++; }
    });
    metrics.cleanedRedPollution+=n;
    return n;
  }
  function decorate(root=document){
    updateMagicSystemColors();
    unpolluteGenericRed();
    let count=0;
    const targets=root.querySelectorAll?.('button,.btn,.st140-chip,.st140-tab,[data-magic-type],[data-cat],.v1526-magic-row,.v15261-magic-row,.st111-ability-row,.st106-row') || [];
    targets.forEach(el=>{
      const raw=el.dataset?.magicType || el.dataset?.cat || detectMagic(el.innerText||el.textContent||'');
      const id=normalize(raw);
      if(!COLORS[id]) return;
      el.dataset.v1532sMagic=id;
      el.style.setProperty('--v1532-magic',COLORS[id]);
      const txt=String(el.innerText||el.textContent||'');
      if(el.matches('button,.btn,.st140-chip,.st140-tab') && detectMagic(txt)){
        el.classList.add('v1532s-magic-chip');
      }
      if(el.matches('.v1526-magic-row,.v15261-magic-row,.st111-ability-row,.st106-row,[data-magic-type]')){
        el.classList.add('v1532s-ability-row');
        el.querySelectorAll('.st111-ability-fill,.st106-rowfill,.start933-rowfill,.sc939-rowfill,.bar-fill,.progress-fill').forEach(fill=>{ fill.style.background=COLORS[id]; });
      }
      count++;
    });
    metrics.decorated+=count; metrics.lastDecoratedAt=new Date().toISOString();
    return count;
  }
  let timer=null;
  function schedule(){ clearTimeout(timer); timer=setTimeout(()=>decorate(document),140); }
  function floatText(target,text,id){
    if(!target || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect=target.getBoundingClientRect();
    const span=document.createElement('span');
    span.className='v1532s-xp-float';
    span.textContent=text;
    span.style.left=(rect.left+rect.width/2)+'px';
    span.style.top=(rect.top+6)+'px';
    span.style.setProperty('--v1532-magic',COLORS[id]||'#35b86b');
    document.body.appendChild(span);
    metrics.floatCount++;
    setTimeout(()=>span.remove(),850);
  }
  function installClickFx(){
    if(window.__V15321_SAFE_CLICK_FX__) return;
    window.__V15321_SAFE_CLICK_FX__=true;
    document.addEventListener('click',ev=>{
      const el=ev.target?.closest?.('.v1532s-magic-chip,.st106-card,.v1530-card,[data-v1529-card]');
      if(!el) return;
      el.classList.remove('v1532s-pop'); void el.offsetWidth; el.classList.add('v1532s-pop');
      const id=el.dataset?.v1532sMagic || detectMagic(el.innerText||'');
      const txt=String(el.innerText||'');
      const xp=txt.match(/\+(\d+)\s*(XP|點)?/i);
      if(xp && id) floatText(el,`+${xp[1]}${/點/.test(txt)?'點':' XP'}`,id);
      setTimeout(()=>el.classList.remove('v1532s-pop'),500);
    },true);
  }
  function install(){
    decorate(document); installClickFx();
    if(!window.__V15321_RAINBOW_SAFE_OBSERVER__){
      const obs=new MutationObserver(()=>schedule());
      obs.observe(document.documentElement,{childList:true,subtree:true});
      window.__V15321_RAINBOW_SAFE_OBSERVER__=obs;
    }
    [0,250,900,1800,3600].forEach(ms=>setTimeout(()=>decorate(document),ms));
  }
  window.RainbowMagicSafeProbe=function(){
    const genericRed=[...document.querySelectorAll('button,.btn')].filter(el=>{
      const cs=getComputedStyle(el); const txt=String(el.innerText||'').slice(0,80);
      const isMagic=!!el.dataset.v1532sMagic || !!detectMagic(txt);
      return !isMagic && (cs.backgroundColor.includes('232') || cs.backgroundColor.includes('228') || cs.backgroundColor.includes('239'));
    }).slice(0,20).map(el=>({text:String(el.innerText||'').slice(0,80),className:String(el.className),bg:getComputedStyle(el).backgroundColor}));
    const result={version:VERSION,file:FILE,colors:{...COLORS},decorated:document.querySelectorAll('[data-v1532s-magic]').length,oldV1532:document.querySelectorAll('.v1532-magic-visual,[data-v1532-magic]').length,genericRedCount:genericRed.length,genericRed,metrics:{...metrics}};
    console.log('V15.32.1 RainbowMagicSafeProbe',result); return result;
  };
  window.RainbowRedPollutionProbe=function(){
    const nodes=[...document.querySelectorAll('button,.btn,.nav button,.side button')].map(el=>({text:String(el.innerText||'').slice(0,80),className:String(el.className),markedOld:el.classList.contains('v1532-magic-visual'),markedSafe:!!el.dataset.v1532sMagic,bg:getComputedStyle(el).backgroundColor}));
    const result={version:VERSION,count:nodes.length,nodes:nodes.slice(0,80)};
    console.log('V15.32.1 RainbowRedPollutionProbe',result); return result;
  };
  window.RainbowMagicSafeDecorateNow=function(){const c=decorate(document); return {ok:true,version:VERSION,count:c,metrics:{...metrics}};};
  window.RainbowMagicSafeFloatTest=function(note='Do'){ const id=Object.keys(MAGIC_RE).find(k=>MAGIC_RE[k].test(note)) || 'focus'; const target=document.querySelector(`[data-v1532s-magic="${id}"]`) || document.querySelector('.v1532s-magic-chip'); floatText(target,'+10 XP',id); return {ok:!!target,id}; };
  install();
  console.info(`${VERSION} loaded. 可用：RainbowMagicSafeProbe() / RainbowRedPollutionProbe() / RainbowMagicSafeDecorateNow() / RainbowMagicSafeFloatTest('Do')`);
})();
