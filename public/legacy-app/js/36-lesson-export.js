/* =========================================================
   課程紀錄匯出 Excel（2026-12-07）
   ---------------------------------------------------------
   課程紀錄 → 「📤 匯出學期紀錄」：選學期（日期可改）和範圍（這個班／同年級／整間學校，可再勾選），
   下載一個 .xlsx（直接在這裡產生，不需要網路）：
     1. 逐堂紀錄：一堂課一列（課程紀錄＋當天教材、流程完成情況、回家功課、固定課綱週次、升級考試人數；
        成長亮點和需要關心的同學要勾選才放，因為會有學生名字）
     2. 進度對照：第幾堂 × 各班（兩班以上才有）
     3. 曲目進度：曲目／譜 × 各班的狀態
   「一堂課」＝這個班在那天有點名、課程紀錄、教材紀錄或學習單照片其中之一。
   ========================================================= */
(function(){
  'use strict';
  const WEEKDAY = ['日','一','二','三','四','五','六'];
  const DEFAULT_TASKS = ['暖身','本週主線','個別檢查','收尾回饋'];
  const arr = v=>Array.isArray(v) ? v : [];
  const str = v=>String(v ?? '');
  const isoOf = d=>{ const m = str(d).match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}` : ''; };
  /* 升級考試的時間是 ISO（UTC），換成這台裝置的當地日期 */
  const localDay = v=>{ const s = str(v); if(/^\d{4}-\d\d-\d\d$/.test(s)) return s; const d = new Date(s); if(isNaN(d)) return isoOf(s); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const md = d=>`${Number(d.slice(5,7))}/${Number(d.slice(8,10))}`;
  const wd = d=>WEEKDAY[new Date(d+'T00:00:00').getDay()];

  /* ---------- 學期日期：上學期 8/1～隔年 1/31，下學期 2/1～7/31 ---------- */
  function termRange(termId){
    const m = str(termId).match(/^(\d+)-([12])$/);
    if(!m) return {from:'', to:''};
    const y = Number(m[1]) + 1911;
    return m[2] === '1' ? {from:`${y}-08-01`, to:`${y+1}-01-31`} : {from:`${y+1}-02-01`, to:`${y+1}-07-31`};
  }

  /* ---------- 年級：從班級名稱看（三年級、3年甲班…） ---------- */
  const CN = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6};
  function gradeOf(cls){
    const m = str(cls?.name).match(/([一二三四五六1-6])\s*年/);
    return m ? (CN[m[1]] || Number(m[1])) : 0;
  }
  function classSortKey(c){
    const si = state.schools.findIndex(s=>s.id===c.schoolId);
    return [si < 0 ? 999 : si, Number(c.order) || 0, str(c.name)];
  }
  function sortClasses(list){
    return list.slice().sort((a,b)=>{ const x = classSortKey(a), y = classSortKey(b); return x[0]-y[0] || x[1]-y[1] || x[2].localeCompare(y[2]); });
  }
  function scopeClasses(scope, cid){
    const cur = findById(state.classes, cid);
    const all = activeClasses();
    if(!cur) return [];
    if(scope === 'grade'){ const g = gradeOf(cur); return sortClasses(g ? all.filter(c=>gradeOf(c)===g) : [cur]); }
    if(scope === 'school') return sortClasses(all.filter(c=>c.schoolId===cur.schoolId));
    return [cur];
  }

  /* ---------- 每堂課的資料 ---------- */
  function recordsIndex(){
    const map = new Map();
    let list = [];
    try{ list = window.lessonEnsureStore ? window.lessonEnsureStore() : arr(state.lessonRecords); }catch(e){ list = arr(state.lessonRecords); }
    arr(list).forEach(r=>{ if(r && r.classId && isoOf(r.date)) map.set(r.classId+'|'+isoOf(r.date), r); });
    return map;
  }
  function tasksFilled(tasks){
    return arr(tasks).some(t=>!DEFAULT_TASKS.includes(str(t.title).trim()) || t.done || (t.status && t.status !== 'pending'));
  }
  function recordFilled(r){
    if(!r) return false;
    const w = r.weeklyPlan || {}, t = r.todayFlow || {};
    return [w.title, w.goal, w.taskText, w.sideQuest, t.reminder, t.homework, t.note, r.growthHighlights?.text, r.fixedCurriculum?.text].some(x=>str(x).trim()) || tasksFilled(t.tasks);
  }
  function inRange(d, from, to){ return d && (!from || d >= from) && (!to || d <= to); }

  function lessonDates(cid, from, to, recs){
    const set = new Set();
    arr(state.attendance).forEach(a=>{ if(a && a.classId===cid){ const d = isoOf(a.date); if(inRange(d,from,to)) set.add(d); } });
    recs.forEach((r,k)=>{ if(r.classId===cid && recordFilled(r)){ const d = isoOf(r.date); if(inRange(d,from,to)) set.add(d); } });
    arr(state.classMaterials).forEach(m=>{
      if(!m || m.classId!==cid || m.status==='prepared') return;
      [isoOf(m.date), m.status==='learned' ? isoOf(m.learnedDate) : ''].forEach(d=>{ if(inRange(d,from,to)) set.add(d); });
    });
    arr(state.lessonImages).forEach(x=>{ if(x && x.classId===cid){ const d = isoOf(x.date); if(inRange(d,from,to)) set.add(d); } });
    return [...set].sort();
  }

  function flowText(r){
    const tasks = arr(r?.todayFlow?.tasks).filter(t=>str(t.title).trim());
    if(!tasks.length || !tasksFilled(tasks)) return {text:'', done:''};
    const mark = t=>{ const s = t.status || (t.done ? 'done' : 'pending'); return s==='done' ? '✓' : s==='carry' ? '↪' : '✗'; };
    const n = tasks.filter(t=>(t.status || (t.done ? 'done' : 'pending'))==='done').length;
    return {text:tasks.map(t=>`${mark(t)}${str(t.title).trim()}`).join('　'), done:`${n}/${tasks.length}`};
  }
  function materialsText(cid, d){
    const list = arr(state.classMaterials).filter(m=>m && m.classId===cid && m.status!=='prepared');
    const given = list.filter(m=>isoOf(m.date)===d).map(m=>`${materialType(m.type).icon}${materialType(m.type).name}：${materialLine(m)}（${materialStatus(m.status).name}）`);
    const learned = list.filter(m=>m.status==='learned' && isoOf(m.learnedDate)===d).map(m=>m.title);
    if(learned.length) given.push(`⭐ 學會了：${learned.join('、')}`);
    return given.join('\n');
  }
  function materialsShort(cid, d){
    const list = arr(state.classMaterials).filter(m=>m && m.classId===cid && m.status!=='prepared');
    const given = list.filter(m=>isoOf(m.date)===d).map(m=>`${materialType(m.type).icon}${m.title}`);
    const learned = list.filter(m=>m.status==='learned' && isoOf(m.learnedDate)===d).map(m=>m.title);
    return [given.length ? given.join('、') : '', learned.length ? `⭐學會：${learned.join('、')}` : ''].filter(Boolean).join('\n');
  }
  function examText(cid, d){
    const ids = new Set(arr(state.enrollments).filter(e=>e.classId===cid).map(e=>e.studentId));
    const logs = arr(state.examLogs).filter(l=>l && ids.has(l.studentId) && localDay(l.date)===d);
    const pass = logs.filter(l=>l.type==='pass'), fail = logs.filter(l=>l.type==='fail');
    if(!pass.length && !fail.length) return '';
    const parts = [];
    if(pass.length){
      const by = new Map();
      pass.forEach(l=>{ let lb = ''; try{ lb = l.to ? levelLabel(l.to) : ''; }catch(e){} by.set(lb, (by.get(lb)||0)+1); });
      parts.push(`通過 ${pass.length} 人（${[...by].map(([k,n])=>`${k || '升級'}${n>1 ? `×${n}` : ''}`).join('、')}）`);
    }
    if(fail.length) parts.push(`未通過 ${fail.length} 人`);
    return parts.join('；');
  }

  /* 固定課綱：照課程紀錄的算法（第 1 週日期之後的第幾堂），只有這個班真的綁了課綱才填 */
  function curriculumFor(cls, termId, d, dates){
    const binds = state.curriculumBindings || {};
    const b = binds[[termId, cls.schoolId, cls.id].join('__')] || Object.values(binds).find(x=>x && x.classId===cls.id && (!termId || x.termId===termId)) || null;
    const tid = b?.templateId || cls.curriculumTemplateId || '';
    if(!tid) return '';
    const t = arr(state.curriculumTemplates || state.curriculums || state.fixedCurriculums).find(x=>x.id===tid);
    if(!t) return '';
    let all = dates;
    try{ all = [...new Set([...getClassDates(termId, cls.id).map(isoOf), ...dates])].filter(Boolean).sort(); }catch(e){}
    const week1 = isoOf(b?.week1Date) || all[0] || d;
    const after = all.filter(x=>x >= week1);
    let no = after.indexOf(d) + 1;
    if(!no){ no = Math.max(1, Math.floor((new Date(d+'T00:00:00') - new Date(week1+'T00:00:00')) / 604800000) + 1); }
    if(d < week1) return '';
    const weeks = arr(t.weeks);
    const w = weeks.find(x=>Number(x.week)===no) || weeks[no-1];
    if(!w) return `第 ${no} 週`;
    return `第 ${no} 週｜${str(w.title || w.name).trim() || '未命名'}${str(w.goal).trim() ? `\n目標：${str(w.goal).trim()}` : ''}`;
  }
  function careText(cid, d){
    return arr(state.careNotes).filter(x=>x && x.classId===cid && isoOf(x.date)===d).map(x=>{
      const name = findById(state.students, x.studentId)?.name || '';
      return `${name}：${[x.reason, x.note].map(v=>str(v).trim()).filter(Boolean).join('，')}`;
    }).join('\n');
  }

  /* ---------- 整理成 3 張表 ---------- */
  function buildData(opts){
    const from = opts.from || '', to = opts.to || '';
    const classes = sortClasses(arr(opts.classIds).map(id=>findById(state.classes,id)).filter(Boolean));
    const recs = recordsIndex();
    const termId = opts.termId || currentAcademicTermId(from || today());
    const label = c=>classes.filter(x=>x.name===c.name).length > 1 || new Set(classes.map(x=>x.schoolId)).size > 1 ? `${schoolName(c.schoolId)} ${c.name}` : c.name;

    const head = ['學校','班級','第幾堂','日期','星期','固定課綱','本週主線','目標','任務','支線','課堂流程','流程完成','教材紀錄','回家功課','提醒','備註','升級考試'];
    if(opts.private) head.push('成長亮點','需要關心');
    const rows = [];
    const perClass = classes.map(c=>{
      const dates = lessonDates(c.id, from, to, recs);
      const lessons = dates.map((d,i)=>{
        const r = recs.get(c.id+'|'+d);
        const w = r?.weeklyPlan || {}, t = r?.todayFlow || {};
        const flow = flowText(r);
        const row = [schoolName(c.schoolId), c.name, i+1, d, wd(d), curriculumFor(c, termId, d, dates),
          str(w.title).trim(), str(w.goal).trim(), str(w.taskText).trim(), str(w.sideQuest).trim(),
          flow.text, flow.done, materialsText(c.id, d), str(t.homework).trim(), str(t.reminder).trim(), str(t.note).trim(), examText(c.id, d)];
        if(opts.private) row.push(str(r?.growthHighlights?.text).trim(), careText(c.id, d));
        rows.push(row);
        return {d, title:str(w.title).trim(), mats:materialsShort(c.id, d)};
      });
      return {c, lessons};
    });
    const sheets = [{name:'逐堂紀錄', rows:[head, ...rows], widths:[12,12,7,11,5,22,20,22,22,16,30,8,34,22,22,26,20, ...(opts.private ? [28,24] : [])], freeze:{rows:1, cols:4}, filter:true}];

    if(classes.length > 1){
      const max = Math.max(0, ...perClass.map(p=>p.lessons.length));
      const h = ['第幾堂', ...perClass.map(p=>label(p.c))];
      const body = [];
      for(let i=0;i<max;i++) body.push([i+1, ...perClass.map(p=>{
        const l = p.lessons[i]; if(!l) return '';
        return [`${md(l.d)}（${wd(l.d)}）`, l.title ? `主線：${l.title}` : '', l.mats].filter(Boolean).join('\n') || `${md(l.d)}（${wd(l.d)}）`;
      })]);
      sheets.push({name:'進度對照', rows:[h, ...body], widths:[7, ...perClass.map(()=>30)], freeze:{rows:1, cols:1}});
    }

    /* 曲目進度：同一種類、同一個名稱算同一項 */
    const items = new Map();
    classes.forEach(c=>arr(state.classMaterials).forEach(m=>{
      if(!m || m.classId!==c.id) return;
      const d = isoOf(m.date), ld = isoOf(m.learnedDate);
      if(!(inRange(d,from,to) || (m.status==='learned' && inRange(ld,from,to)) || (m.status==='prepared' && (!d || d <= to)))) return;
      const key = m.type + '|' + str(m.title).trim();
      if(!items.has(key)) items.set(key, {type:m.type, title:str(m.title).trim(), first:d || '9999', by:new Map()});
      const it = items.get(key);
      if(d && d < it.first) it.first = d;
      const rank = {prepared:0, given:1, practice:2, learned:3};
      const old = it.by.get(c.id);
      if(!old || (rank[m.status] ?? 1) > (rank[old.status] ?? 1)) it.by.set(c.id, m);
    }));
    const order = {song:0, score:1, workbook:2, other:3};
    const itemRows = [...items.values()].sort((a,b)=>(order[a.type] ?? 9)-(order[b.type] ?? 9) || a.first.localeCompare(b.first)).map(it=>[
      materialType(it.type).name, it.title, ...classes.map(c=>{
        const m = it.by.get(c.id); if(!m) return '';
        const d = isoOf(m.date);
        if(m.status==='learned') return `學會了 ${md(isoOf(m.learnedDate) || d)}`;
        if(m.status==='prepared') return '印好還沒發';
        let lb = ''; try{ const n = learnedByCount(m); if(n.n) lb = `（${n.n}/${n.total} 人學會）`; }catch(e){}
        return `${materialStatus(m.status).name}${d ? ` ${md(d)} 發` : ''}${lb}`;
      })]);
    sheets.push({name:'曲目進度', rows:[['種類','名稱', ...classes.map(label)], ...itemRows], widths:[10,24, ...classes.map(()=>20)], freeze:{rows:1, cols:2}, filter:true});
    return {sheets, lessons:rows.length, classes:classes.length};
  }

  /* ---------- .xlsx 產生器（不壓縮的 zip＋SpreadsheetML） ---------- */
  const enc = new TextEncoder();
  const xml = v=>str(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  function colName(i){ let s = ''; i++; while(i){ const r = (i-1) % 26; s = String.fromCharCode(65+r) + s; i = Math.floor((i-1)/26); } return s; }
  function sheetXml(sh){
    const ncol = Math.max(1, ...sh.rows.map(r=>r.length));
    const cols = (sh.widths||[]).map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('');
    const f = sh.freeze || {};
    const pane = (f.rows || f.cols) ? `<pane${f.cols ? ` xSplit="${f.cols}"` : ''}${f.rows ? ` ySplit="${f.rows}"` : ''} topLeftCell="${colName(f.cols||0)}${(f.rows||0)+1}" activePane="${f.rows && f.cols ? 'bottomRight' : f.rows ? 'bottomLeft' : 'topRight'}" state="frozen"/>` : '';
    const data = sh.rows.map((r,ri)=>`<row r="${ri+1}">${r.map((v,ci)=>{
      const ref = colName(ci) + (ri+1), s = ri===0 ? 1 : 2;
      if(typeof v === 'number') return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
      const t = str(v).slice(0, 32000);
      return t ? `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(t)}</t></is></c>` : `<c r="${ref}" s="${s}"/>`;
    }).join('')}</row>`).join('');
    const filter = sh.filter && sh.rows.length > 1 ? `<autoFilter ref="A1:${colName(ncol-1)}${sh.rows.length}"/>` : '';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/>${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${data}</sheetData>${filter}</worksheet>`;
  }
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="12"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="12"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDFF2E8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD0D0D0"/></left><right style="thin"><color rgb="FFD0D0D0"/></right><top style="thin"><color rgb="FFD0D0D0"/></top><bottom style="thin"><color rgb="FFD0D0D0"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  function sheetName(n, used){
    let s = str(n).replace(/[\[\]:*?\/\\]/g,'').slice(0,31) || 'Sheet';
    let k = s, i = 2; while(used.has(k)) k = s.slice(0,28) + ' ' + (i++);
    used.add(k); return k;
  }
  let crcTable = null;
  function crc32(b){
    if(!crcTable){ crcTable = new Uint32Array(256); for(let n=0;n<256;n++){ let c = n; for(let k=0;k<8;k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; } }
    let c = 0xFFFFFFFF; for(let i=0;i<b.length;i++) c = crcTable[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(files){
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth()+1) << 5) | now.getDate();
    const parts = [], central = []; let off = 0;
    files.forEach(f=>{
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,0,true);
      h.setUint16(10,time,true); h.setUint16(12,date,true); h.setUint32(14,crc,true); h.setUint32(18,data.length,true); h.setUint32(22,data.length,true);
      h.setUint16(26,name.length,true); h.setUint16(28,0,true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(10,0,true);
      c.setUint16(12,time,true); c.setUint16(14,date,true); c.setUint32(16,crc,true); c.setUint32(20,data.length,true); c.setUint32(24,data.length,true);
      c.setUint16(28,name.length,true); c.setUint32(42,off,true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    });
    const csize = central.reduce((s,p)=>s+p.length,0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,csize,true); e.setUint32(16,off,true);
    const all = [...parts, ...central, new Uint8Array(e.buffer)];
    const out = new Uint8Array(all.reduce((s,p)=>s+p.length,0)); let p = 0; all.forEach(a=>{ out.set(a,p); p += a.length; });
    return out;
  }
  function xlsx(sheets){
    const used = new Set();
    const names = sheets.map(s=>sheetName(s.name, used));
    const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
    const defined = sheets.map((s,i)=>s.filter && s.rows.length > 1 ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xml(names[i]).replace(/'/g,"''")}'!$A$1:$${colName(Math.max(1,...s.rows.map(r=>r.length))-1)}$${s.rows.length}</definedName>` : '').join('');
    const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${names.map((n,i)=>`<sheet name="${xml(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>${defined ? `<definedNames>${defined}</definedNames>` : ''}</workbook>`;
    const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
    return zip([
      {name:'[Content_Types].xml', data:ct}, {name:'_rels/.rels', data:rels},
      {name:'xl/workbook.xml', data:wb}, {name:'xl/_rels/workbook.xml.rels', data:wbRels}, {name:'xl/styles.xml', data:STYLES},
      ...sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`, data:sheetXml(s)}))
    ]);
  }

  /* ---------- 畫面 ---------- */
  let opt = null;
  function fileName(o){
    const cls = o.classIds.map(id=>findById(state.classes,id)).filter(Boolean);
    const cur = findById(state.classes, o.baseClassId);
    const where = o.scope === 'school' ? schoolName(cur?.schoolId) : o.scope === 'grade' ? `${gradeOf(cur) ? ['','一','二','三','四','五','六'][gradeOf(cur)] + '年級' : cur?.name || ''}（${cls.length} 班）` : `${schoolName(cur?.schoolId)}_${cur?.name || ''}`;
    return `課程紀錄_${termName(o.termId).replace(/\s+/g,'')}_${where}.xlsx`.replace(/[\\/:*?"<>|]/g,'_');
  }
  function openLessonExport(){
    const cid = classContext.classId;
    if(!cid) return alert('請先選擇班級。');
    const termId = classContext.termId || currentAcademicTermId(classContext.date);
    opt = {termId, ...termRange(termId), scope:'class', baseClassId:cid, classIds:[cid], private:false};
    document.getElementById('lessonExportBox')?.remove();
    const box = document.createElement('div');
    box.id = 'lessonExportBox'; box.className = 'bt-modal-wrap';
    box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true');
    box.onclick = e=>{ if(e.target === box) box.remove(); };
    document.body.appendChild(box);
    renderExport();
  }
  function sheetsHint(){ const many = opt.classIds.length > 1; return `檔案有 ${many ? '3' : '2'} 張工作表：逐堂紀錄${many ? '、進度對照（各班第幾堂並排）' : ''}、曲目進度。`; }
  function renderExport(){
    const box = document.getElementById('lessonExportBox'); if(!box || !opt) return;
    const cur = findById(state.classes, opt.baseClassId);
    const g = gradeOf(cur);
    const n = s=>scopeClasses(s, opt.baseClassId).length;
    const pool = sortClasses(activeClasses());
    const scopes = [['class','這個班',`${cur?.name || ''}`], ['grade','同年級', g ? `${n('grade')} 班，可以比較進度` : '班級名稱看不出年級'], ['school','整間學校',`${schoolName(cur?.schoolId)}，${n('school')} 班`]];
    const terms = activeTerms();
    box.innerHTML = `<div class="bt-modal lx-modal">
      <h3>📤 匯出學期紀錄（Excel）</h3>
      <div class="lx-row"><label>學期 <select id="lxTerm">${terms.map(t=>`<option value="${escapeHtml(t.id)}" ${t.id===opt.termId ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}</select></label></div>
      <div class="lx-row lx-dates"><label>從 <input type="date" id="lxFrom" value="${escapeHtml(opt.from)}"></label><label>到 <input type="date" id="lxTo" value="${escapeHtml(opt.to)}"></label></div>
      <div class="lx-scopes" role="radiogroup" aria-label="範圍">${scopes.map(([id,name,sub])=>`<button type="button" class="lx-scope ${opt.scope===id ? 'on' : ''}" data-scope="${id}" ${id==='grade' && !g ? 'disabled' : ''}><b>${name}</b><small>${escapeHtml(sub)}</small></button>`).join('')}</div>
      <details class="lx-classes" ${opt.scope !== 'class' ? 'open' : ''}><summary>包含的班級（${opt.classIds.length}）</summary>
        <div class="lx-class-list">${pool.map(c=>`<label class="check-chip"><input type="checkbox" value="${escapeHtml(c.id)}" ${opt.classIds.includes(c.id) ? 'checked' : ''}> ${escapeHtml(schoolName(c.schoolId))} ${escapeHtml(c.name)}</label>`).join('')}</div></details>
      <label class="lx-private"><input type="checkbox" id="lxPrivate" ${opt.private ? 'checked' : ''}> 加入「成長亮點」和「需要關心」<small>（會有學生名字，自己看的話可以勾）</small></label>
      <div class="small-muted" id="lxSheets">${sheetsHint()}</div>
      <div class="lx-foot"><button type="button" class="btn ghost" id="lxClose">關閉</button><button type="button" class="btn primary" id="lxGo">⬇️ 下載 Excel</button></div>
    </div>`;
    box.querySelector('#lxTerm').onchange = e=>{ opt.termId = e.target.value; Object.assign(opt, termRange(opt.termId)); renderExport(); };
    box.querySelector('#lxFrom').onchange = e=>{ opt.from = e.target.value; };
    box.querySelector('#lxTo').onchange = e=>{ opt.to = e.target.value; };
    box.querySelectorAll('.lx-scope').forEach(b=>b.onclick = ()=>{ opt.scope = b.dataset.scope; opt.classIds = scopeClasses(opt.scope, opt.baseClassId).map(c=>c.id); renderExport(); });
    box.querySelectorAll('.lx-class-list input').forEach(i=>i.onchange = ()=>{
      opt.classIds = [...box.querySelectorAll('.lx-class-list input:checked')].map(x=>x.value);
      box.querySelector('.lx-classes summary').textContent = `包含的班級（${opt.classIds.length}）`;
      box.querySelector('#lxSheets').textContent = sheetsHint();
    });
    box.querySelector('#lxPrivate').onchange = e=>{ opt.private = e.target.checked; };
    box.querySelector('#lxClose').onclick = ()=>box.remove();
    box.querySelector('#lxGo').onclick = ()=>downloadExport();
  }
  function downloadExport(){
    if(!opt) return;
    if(!opt.classIds.length) return alert('請至少勾一個班級。');
    if(opt.from && opt.to && opt.from > opt.to) return alert('開始日期在結束日期之後，請檢查一下。');
    const data = buildData(opt);
    if(!data.lessons) return alert('這段日期裡沒有上課紀錄。');
    const bytes = xlsx(data.sheets);
    const name = fileName(opt);
    const url = URL.createObjectURL(new Blob([bytes], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 30000);
    window.__lessonExportLast = {name, bytes, lessons:data.lessons, classes:data.classes};
    showToast(`已匯出 ${data.classes} 班、${data.lessons} 堂課`);
  }

  const st = document.createElement('style');
  st.textContent = `.lesson-export-bar{display:flex;justify-content:flex-end;margin:0 0 8px}
    .lesson-export-bar .btn{width:auto}
    .lx-modal{max-width:620px;width:calc(100vw - 32px);overflow:auto}
    .lx-modal h3{margin:0}
    .lx-row label,.lx-dates label{display:flex;align-items:center;gap:8px;font-weight:800}
    .lx-row select{flex:1;font-size:16px}
    .lx-dates{display:flex;gap:12px;flex-wrap:wrap}.lx-dates input{font-size:16px}
    .lx-scopes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    .lx-scope{display:flex;flex-direction:column;gap:2px;align-items:flex-start;text-align:left;padding:10px 12px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);cursor:pointer;min-height:56px}
    .lx-scope small{color:var(--muted);font-weight:600}
    .lx-scope.on{border-color:var(--mint-dark);background:rgba(127,200,169,.18);box-shadow:inset 0 0 0 1px var(--mint-dark)}
    .lx-scope:disabled{opacity:.5;cursor:not-allowed}
    .lx-classes summary{cursor:pointer;font-weight:800}
    .lx-class-list{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;max-height:200px;overflow:auto}
    .lx-private{display:flex;gap:8px;align-items:flex-start;font-weight:700}.lx-private small{color:var(--muted);font-weight:600}
    .lx-foot{display:flex;justify-content:flex-end;gap:8px}.lx-foot .btn{width:auto}
    @media(max-width:560px){.lx-scopes{grid-template-columns:1fr}}`;
  document.head.appendChild(st);

  window.openLessonExport = openLessonExport;
  window.lessonExportData = buildData;
  window.lessonExportXlsx = xlsx;
  window.lessonExportTermRange = termRange;
  window.lessonExportScope = (scope, cid)=>scopeClasses(scope, cid).map(c=>c.id);
})();
