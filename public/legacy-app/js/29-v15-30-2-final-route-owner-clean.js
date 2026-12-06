/* =========================================================
   V15.30.2 FINAL ROUTE OWNER CLEAN
   Clean fix: route gate is installed AFTER compact core, so compact cannot overwrite it.
   This replaces the misplaced pre-compact route owner instead of stacking another active owner.
   ========================================================= */
(function(){
  'use strict';
  const VERSION = 'V15.30.2 Final Route Owner Clean';
  const FILE = 'index_v15_30_2_final_route_owner_clean.html';
  if(window.__V15302_FINAL_ROUTE_OWNER__) return;
  window.__V15302_FINAL_ROUTE_OWNER__ = true;
  const stateBox = {version:VERSION,file:FILE,installedAt:new Date().toISOString(),manualStart:false,enterCount:0,exitCount:0,blockedRenderCount:0,cleanupCount:0,lastEvent:'install'};
  const raw = {renderStart:typeof window.renderStartClassMode==='function'?window.renderStartClassMode:null,enterStart:typeof window.enterStartClassMode==='function'?window.enterStartClassMode:null,exitStart:typeof window.exitStartClassMode==='function'?window.exitStartClassMode:null,render:typeof window.render==='function'?window.render:null};
  function text(){return document.getElementById('app')?.innerText||'';}
  function lexicalStart(){try{return typeof startClassMode!=='undefined'?!!startClassMode:false;}catch(e){return false;}}
  function setLexicalStart(v){try{if(typeof startClassMode!=='undefined')startClassMode=!!v;}catch(e){} try{window.startClassMode=!!v;}catch(e){}}
  function setClassroomRoute(){try{if(typeof currentPage!=='undefined')currentPage='classroom';}catch(e){} try{window.currentPage='classroom';}catch(e){}}
  function isManualStart(){return !!stateBox.manualStart && lexicalStart();}
  function cleanStartRoot(reason){stateBox.cleanupCount++;stateBox.lastEvent=reason||'clean';try{document.body.classList.remove('start-class-mode');}catch(e){} try{document.body.classList.remove('quick-mode');}catch(e){} if(!isManualStart()){try{document.body.classList.remove('v1529-clean-compact');}catch(e){} try{document.body.classList.remove('v1528-compact-mode','v1528-drawer-mode','v1528-isolation-mode');}catch(e){}}}
  function renderClassroomOnce(reason){stateBox.lastEvent=reason||'render-classroom'; if(window.__V15302_RENDERING_CLASSROOM__)return false; window.__V15302_RENDERING_CLASSROOM__=true; try{setLexicalStart(false);setClassroomRoute();cleanStartRoot(reason||'before-classroom-render'); if(raw.render)raw.render(); cleanStartRoot((reason||'after-classroom-render')+'-after'); return true;}catch(e){console.warn('V15.30.2 classroom render failed',e);return false;}finally{window.__V15302_RENDERING_CLASSROOM__=false;}}
  stateBox.beforeInstall={bodyClass:document.body?.className||'',bodyStartMode:!!document.body?.classList?.contains('start-class-mode'),lexicalStart:lexicalStart(),appHasStart:text().includes('開始上課'),appHasClassroom:text().includes('上課介面')};
  setLexicalStart(false); stateBox.manualStart=false; setClassroomRoute(); cleanStartRoot('install-root-clean');
  function gatedRenderStartClassMode(){if(!isManualStart()){stateBox.blockedRenderCount++; cleanStartRoot('blocked-renderStart-without-manual'); if(text().includes('開始上課')&&!text().includes('上課介面')) renderClassroomOnce('blocked-renderStart-recover-classroom'); return false;} try{document.body.classList.add('start-class-mode');document.body.classList.add('v1529-clean-compact');}catch(e){} return raw.renderStart?raw.renderStart.apply(this,arguments):false;}
  gatedRenderStartClassMode.__v15302FinalRouteOwner=true;
  function cleanEnterStartClassMode(){stateBox.manualStart=true;stateBox.enterCount++;stateBox.lastEvent='manual-enter';setLexicalStart(true);try{document.body.classList.add('start-class-mode');document.body.classList.add('v1529-clean-compact');}catch(e){} return raw.renderStart?raw.renderStart.apply(this,arguments):false;}
  cleanEnterStartClassMode.__v15302FinalRouteOwner=true;
  function cleanExitStartClassMode(){stateBox.manualStart=false;stateBox.exitCount++;stateBox.lastEvent='manual-exit';setLexicalStart(false);setClassroomRoute();cleanStartRoot('manual-exit-clean');return renderClassroomOnce('manual-exit-render-classroom');}
  cleanExitStartClassMode.__v15302FinalRouteOwner=true;
  function gatedRender(){if(!isManualStart()){setLexicalStart(false);setClassroomRoute();cleanStartRoot('render-clean-before');const r=raw.render?raw.render.apply(this,arguments):false;cleanStartRoot('render-clean-after');return r;} return raw.render?raw.render.apply(this,arguments):false;}
  gatedRender.__v15302FinalRouteOwner=true;
  window.renderStartClassMode=gatedRenderStartClassMode; window.enterStartClassMode=cleanEnterStartClassMode; window.exitStartClassMode=cleanExitStartClassMode; window.render=gatedRender;
  try{renderStartClassMode=gatedRenderStartClassMode;}catch(e){} try{enterStartClassMode=cleanEnterStartClassMode;}catch(e){} try{exitStartClassMode=cleanExitStartClassMode;}catch(e){} try{render=gatedRender;}catch(e){}
  if(stateBox.beforeInstall.bodyStartMode||stateBox.beforeInstall.lexicalStart||stateBox.beforeInstall.appHasStart){renderClassroomOnce('install-recover-first-run-start-jump');}else{cleanStartRoot('install-final-clean-no-recover-needed');}
  window.FinalRouteOwnerProbe=function(){const t=text();const result={version:VERSION,file:FILE,state:{...stateBox},bodyStartMode:!!document.body?.classList?.contains('start-class-mode'),bodyClass:document.body?.className||'',lexicalStartClassMode:lexicalStart(),currentPageLexical:(function(){try{return typeof currentPage!=='undefined'?currentPage:null;}catch(e){return null;}})(),currentPageWindow:window.currentPage||null,hasStartTitle:t.includes('開始上課'),hasClassroomTitle:t.includes('上課介面'),renderStartWrapped:!!window.renderStartClassMode?.__v15302FinalRouteOwner,enterWrapped:!!window.enterStartClassMode?.__v15302FinalRouteOwner,exitWrapped:!!window.exitStartClassMode?.__v15302FinalRouteOwner,old28Markers:[...document.querySelectorAll('[class*="v1528"],.compact-battle-card,.v1528-card,.v1528-drawer')].length,compactCards:document.querySelectorAll('[data-v1529-card]').length,drawerFound:!!document.querySelector('[data-v1529-drawer]')};console.log('V15.30.2 FinalRouteOwnerProbe',result);return result;};
  window.FirstRunStorageProbe=function(){const keys=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/start|route|page|class|snapshot|ST150/i.test(k||'')){let v='';try{v=String(localStorage.getItem(k)||'').slice(0,220);}catch(e){} keys.push({key:k,sample:v});}}}catch(e){} const result={version:VERSION,keyCount:keys.length,keys};console.log('V15.30.2 FirstRunStorageProbe',result);return result;};
  window.StartBootFirstFrameProbe=window.FinalRouteOwnerProbe; window.StartRouteGateProbe=window.FinalRouteOwnerProbe;
  console.info(`${VERSION} loaded. 可用：FinalRouteOwnerProbe() / FirstRunStorageProbe() / CompactCleanProbe()`);
})();
