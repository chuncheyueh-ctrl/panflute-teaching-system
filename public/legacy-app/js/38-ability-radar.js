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
