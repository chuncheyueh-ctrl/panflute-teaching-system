/* =========================================================
   2026-12-09 七大魔法能力七角形（雷達圖）
   - 點名卡「🌱 成長日誌」右邊、「查看完整成長檔案」裡顯示
   - 七個角：Do 定心、Re 共鳴、Mi 時間、Fa 符文、Sol 風之、La 靈魂、Si 星辰（顏色、分類跟魔法能力系統同一份：
     window.MAGIC_ABILITIES、window.st111AbilityScores）
   - 實線＝這位學生；虛線＝同班平均（班上有 2 人以上有紀錄才畫），一眼看出比班上強或弱的地方
   - 刻度：自己和班平均裡最大的值往上取整（10、15、20、30、40、50…），不是固定上限，剛開始累積的學生也看得出形狀
   ========================================================= */
function abilityRadarHtml(studentId, opts){
  opts = opts || {};
  const AB = Array.isArray(window.MAGIC_ABILITIES) ? window.MAGIC_ABILITIES : [];
  if(AB.length < 3 || typeof window.st111AbilityScores !== "function") return "";
  const score = id => { try{ return window.st111AbilityScores(id) || {}; }catch(e){ return {}; } };
  const mine = score(studentId);
  const total = AB.reduce((s, a) => s + (Number(mine[a.id]) || 0), 0);

  let avg = null;
  const classId = opts.classId !== undefined ? opts.classId : (typeof classContext !== "undefined" ? classContext.classId : "");
  try{
    const peers = classId && typeof studentsByClass === "function" ? studentsByClass(classId) : [];
    const rows = peers.map(s => score(s.id)).filter(m => AB.some(a => Number(m[a.id]) > 0));
    if(rows.length >= 2) avg = Object.fromEntries(AB.map(a => [a.id, rows.reduce((s, m) => s + (Number(m[a.id]) || 0), 0) / rows.length]));
  }catch(e){}

  const peak = Math.max(...AB.map(a => Number(mine[a.id]) || 0), ...(avg ? AB.map(a => avg[a.id]) : [0]));
  const nice = v => { if(v <= 10) return 10; const p = Math.pow(10, Math.floor(Math.log10(v))); for(const m of [1, 1.5, 2, 3, 4, 5, 6, 8, 10]) if(v <= m * p) return m * p; return 10 * p; };
  const max = nice(peak);

  const W = 280, H = 262, cx = W / 2, cy = 136, R = 84, n = AB.length;
  const pt = (i, r) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)]; };
  const poly = vals => AB.map((a, i) => pt(i, R * Math.min(1, (Number(vals[a.id]) || 0) / max)).map(v => v.toFixed(1)).join(",")).join(" ");
  const rings = [0.25, 0.5, 0.75, 1].map(f => `<polygon class="ar-ring" points="${AB.map((a, i) => pt(i, R * f).map(v => v.toFixed(1)).join(",")).join(" ")}"/>`).join("");
  const spokes = AB.map((a, i) => { const [x, y] = pt(i, R); return `<line class="ar-spoke" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join("");
  const sorted = AB.map(a => ({a, xp: Number(mine[a.id]) || 0})).sort((x, y) => y.xp - x.xp);
  const primary = sorted[0].xp > 0 ? sorted[0].a : null;
  const color = primary ? primary.color : "#7fc8a9";
  const labels = AB.map((a, i) => {
    const [x, y] = pt(i, R + 22);
    const anchor = Math.abs(x - cx) < 6 ? "middle" : (x > cx ? "start" : "end");
    const xp = Math.round(Number(mine[a.id]) || 0);
    return `<text class="ar-label" x="${x.toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="${anchor}"><tspan fill="${a.color}" class="ar-note">${a.note}</tspan> ${a.short}</text>
      <text class="ar-xp" x="${x.toFixed(1)}" y="${(y + 11).toFixed(1)}" text-anchor="${anchor}">${xp}${avg ? `<tspan class="ar-avg-num">／${Math.round(avg[a.id])}</tspan>` : ""}</text>`;
  }).join("");
  const dots = total ? AB.map((a, i) => { const [x, y] = pt(i, R * Math.min(1, (Number(mine[a.id]) || 0) / max)); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${a.color}" class="ar-dot"/>`; }).join("") : "";
  const name = (() => { try{ return findById(state.students, studentId)?.name || ""; }catch(e){ return ""; } })();

  return `<figure class="ability-radar" style="--ar-color:${color}" data-sid="${escapeHtml(studentId)}" aria-label="${escapeHtml(name)} 七大魔法能力：${AB.map(a => `${a.note}${a.short} ${Math.round(Number(mine[a.id]) || 0)} XP`).join("、")}">
    <figcaption class="ar-title">✨ 七大魔法能力${primary ? `<span class="ar-primary" style="background:${primary.color}">主屬性 ${primary.note} ${primary.short}</span>` : ""}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">
      ${rings}${spokes}
      ${avg ? `<polygon class="ar-avg" points="${poly(avg)}"/>` : ""}
      ${total ? `<polygon class="ar-mine" points="${poly(mine)}" fill="${color}" stroke="${color}"/>` : ""}
      ${dots}${labels}
      ${total ? "" : `<text class="ar-empty" x="${cx}" y="${cy + 4}" text-anchor="middle">還沒有成長紀錄</text>`}
      <text class="ar-scale" x="${cx + 4}" y="${(cy - R + 11).toFixed(1)}">${max}</text>
    </svg>
    <div class="ar-legend"><span class="ar-key ar-key-mine"></span>${escapeHtml(name || "自己")}${avg ? `<span class="ar-key ar-key-avg"></span>班平均（數字：自己／班平均）` : ""}</div>
  </figure>`;
}
window.abilityRadarHtml = abilityRadarHtml;

/* ---------- 開始上課的學生面板：左下「能力洞察」換成七角形 ----------
   面板是舊版模組一層層組出來的（st106/st111/st115…），會常常整塊重畫；
   所以用 MutationObserver：畫面上出現 .st106-card 的 .st106-insight 就把七角形放進去，
   原本的長條圖藏起來（資料一樣，七角形多了班平均）。 */
function arCardStudentId(card){
  const ta = card.querySelector('textarea[id^="st106Remark_"]');
  if(ta) return ta.id.replace(/^st106Remark_/, "");
  return card.closest("[data-student-id]")?.dataset.studentId || card.querySelector(".st140-feedback-panel")?.dataset.studentId || "";
}
function arMountStartClass(root){
  (root || document).querySelectorAll(".st106-card .st106-insight").forEach(box => {
    const card = box.closest(".st106-card");
    const sid = card && arCardStudentId(card);
    if(!sid) return;
    const cur = box.querySelector(":scope > .ability-radar");
    const html = abilityRadarHtml(sid);
    if(!html) return;
    if(cur && cur.dataset.sid === sid && cur.dataset.sig === arSig(sid)) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    const fig = tmp.firstElementChild;
    fig.dataset.sig = arSig(sid);
    if(cur) cur.replaceWith(fig); else box.prepend(fig);
    box.classList.add("has-radar");
  });
  /* 面板整塊重畫時，舊程式會在七角形放進來「之前」還原捲動位置，內容較短被截掉；放好後補回原本位置 */
  const sheet = document.querySelector(".v1529-sheet");
  if(sheet && arSheetTop.el && Date.now() - arSheetTop.t < 2000 && sheet.scrollTop < arSheetTop.top - 2){
    sheet.scrollTop = arSheetTop.top;
    arSheetTop.el = null; /* 每次點擊只補一次，不會跟老師自己捲動打架 */
  }
}
let arSheetTop = {el:null, top:0, t:0};
["pointerdown","click"].forEach(type => window.addEventListener(type, ev => {
  const sheet = ev.target?.closest?.(".v1529-sheet");
  if(sheet) arSheetTop = {el:sheet, top:sheet.scrollTop, t:Date.now()};
}, true));
function arSig(sid){
  try{ const m = window.st111AbilityScores(sid) || {}; return Object.values(m).join(","); }catch(e){ return ""; }
}
/* 成長日誌裡的七角形也一起更新（點了快捷評語、魔法 XP 之後） */
function arRefreshAll(){
  try{ arMountStartClass(document); }catch(e){}
  document.querySelectorAll(".growth-box .ability-radar[data-sid]").forEach(fig => {
    const sid = fig.dataset.sid, sig = arSig(sid);
    if(fig.dataset.sig === sig) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = abilityRadarHtml(sid);
    const nf = tmp.firstElementChild;
    if(nf){ nf.dataset.sig = sig; fig.replaceWith(nf); }
  });
}
(function(){
  /* MutationObserver 的回呼在畫面重畫、捲動位置還原之前就會跑，直接放進去，面板高度不會晚一拍才改變（捲動位置不跳） */
  const schedule = () => { try{ arMountStartClass(document); }catch(e){} };
  try{
    new MutationObserver(muts => {
      for(const m of muts){ for(const n of m.addedNodes){ if(n.nodeType === 1 && (n.matches?.(".st106-card,.st106-insight") || n.querySelector?.(".st106-insight"))){ schedule(); return; } } }
    }).observe(document.documentElement, {childList:true, subtree:true});
  }catch(e){}
  /* 點了按鈕（魔法 XP、快捷評語）後，資料變了就更新七角形 */
  window.addEventListener("click", ev => {
    if(!ev.target?.closest?.(".st106-card, .growth-box, .rc-feedback, .st140-feedback-panel")) return;
    setTimeout(arRefreshAll, 350);
    setTimeout(arRefreshAll, 1000);
  }, true);
})();

/* ---------- 點名操作的「評語」：點了快捷評語後告訴老師記好了，並更新卡片上的 XP ---------- */
window.addEventListener("click", ev => {
  const chip = ev.target?.closest?.(".rc-feedback .st140-chip");
  if(!chip) return;
  const panel = chip.closest(".st140-feedback-panel");
  const sid = panel?.dataset.studentId;
  const before = (state.growthLogs || []).length;
  setTimeout(() => {
    const added = (state.growthLogs || []).length > before;
    const name = findById(state.students, sid)?.name || "";
    try{ showToast(added ? `${name}：${chip.dataset.feedbackText || ""}${Number(chip.dataset.xp) ? ` +${chip.dataset.xp} XP` : ""}` : `${name}：這則剛剛已經記過了`); }catch(e){}
    if(added){
      try{ saveState(); }catch(e){}
      try{ markDirty("成長評語"); }catch(e){}
      if(typeof classroomTab !== "undefined" && classroomTab === "rollcall"){
        const open = [...document.querySelectorAll("details.growth-box")].map(d => d.open);
        renderClassroomBodyKeepScroll();
        requestAnimationFrame(() => document.querySelectorAll("details.growth-box").forEach((d, i) => { if(open[i]) d.open = true; }));
      }
    }
  }, 300);
}, true);
