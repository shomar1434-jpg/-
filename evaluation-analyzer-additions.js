/* RL254 additive extension: no local database, cloud persistence, identity or archive replacement. */
(function(){
'use strict';if(window.EvaluationAnalyzerAdditions||window.SCHOOL_SECTION_ADDITIONS_DISABLED)return;
let SP_MODE = 'f';
const spOf = it => SP_MODE === 'b' ? !!it.spb : SP_MODE === 'n' ? false : !!it.sp;
const STD_NAMES = [...Object.entries(STANDARDS), ['1-5','حقوق الطفل وحمايته'], ['1-5','حماية الطفل وحقوقه'], ['3-1','التحصيل الدراسي']];
const SWOT_LAB = [['S','نقاط القوه'],['W','نقاط الضعف'],['O','الفرص'],['T','التهديدات'],['T','التحديات'],['T','المخاطر']];
const swotItems = c => (c.paras || [c.text]).flatMap(p => String(p).split(/(?:^|\s)[-–•]\s*(?=\S)/)).map(x => undouble(x).replace(/^[-–•\s]+/, '').trim()).filter(x => x.length > 2);
const FUZZY_MEMO = new Map();
const rasm = s => N(s).replace(/[بتثنيى]/g, 'ٮ').replace(/[جحخ]/g, 'ح').replace(/[دذ]/g, 'د').replace(/[رز]/g, 'ر').replace(/[سش]/g, 'س').replace(/[صض]/g, 'ص').replace(/[طظ]/g, 'ط').replace(/[عغ]/g, 'ع').replace(/[فق]/g, 'ف').replace(/\s+/g, '');
let PLAN_SRC = 'text';
const opStatus = t => { OP.status = t; const el = document.querySelector('.op-busy span'); if(el) el.textContent = t; if(window.__opStatus) window.__opStatus(t); };
const PLAN_VISION_PROMPT = (fname, from, to, total) => `You are transcribing page images ${from}-${to} of ${total} from a Saudi school operational plan (الخطة التشغيلية المدرسية). File: "${fname}".
Transcribe ALL visible text faithfully, in reading order, preserving every table. Reply with ONE JSON object, no prose:
{"pages":[{"page":${from},"blocks":[{"type":"text","text":"الأهداف العامة"},{"type":"table","rows":[[{"text":"اسم البرنامج"},{"text":"زمن التنفيذ","span":2},{"text":"مسؤول التنفيذ"}],[{"text":"تنافس بتميز"},{"text":"من 3/10"},{"text":"إلى 12/1"},{"text":"معلمات المواد"}]]}]}]}
Rules: each table row lists its cells RIGHT-TO-LEFT (first cell = rightmost column). "span" = number of grid columns a horizontally merged cell covers (omit when 1). A cell merged vertically with the cell above it is {"text":"","cont":true}. Separate lines or bullet items inside one cell with "\\n". If a table continues from the previous page without repeating its header row, repeat that header row as its first row. Text inside shapes, circles or diagrams is "text" blocks, one block per item. Skip the ministry header/logo and decoration repeated on every page. Copy the Arabic exactly (numbers and dates as printed); never summarize, translate, or invent. Omit checkbox symbols; write "■" for a shaded timeline cell.`;
const fixOcr = t => oclean(String(t || '').replace(/(نسب[ةه]|بنسب[ةه]|بتسب[ةه]|بنسبه)\s*(?:96|16|٩٦|١٦)(\d{1,3})(?![\d%])/g, '$1 $2%').replace(/(\d{1,3})\s*(?:96|٩٦)(?=\s|$)/g, '$1%').replace(/[|©®¢{}\[\]_~]+/g, ' '));
const ocrWordy = t => (N(t).split(' ').filter(w => w.length >= 3).length >= 2);
const nfStat = t => { NF.status = t; const el = document.querySelector('.op-busy span'); if(el) el.textContent = t; if(window.__opStatus) window.__opStatus(t); };
const NFC = {school:[105,182,245], admin:[125,90,152], kingdom:[98,106,116], target:[135,215,175], vlow:[162,65,55], low:[248,219,102], medium:[197,234,212], high:[55,140,100]};
const nfNear = (list, x) => list.slice().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
const FIELD_DEF = [
  ['mainProg', '^', ['البرنامج الرئيس','البرنامج الرئيسي','المبادرة الرئيسية']],
  ['baseline', '^', ['خط الأساس','خط الاساس','الوضع الحالي','القيمة الحالية','القياس القبلي']],
  ['domain', '=', ['المجال','مجال الخطة','المجال الرئيسي','المحور']],
  ['standard', '=', ['المعيار','المعيار الفرعي','المعايير']],
  ['strategic', '^', ['الهدف الاستراتيجي','الأهداف الاستراتيجية','الهدف العام','الأهداف العامة','الغاية','الهدف الاستراتيجي للوزارة']],
  ['opGoal', '^', ['الهدف التشغيلي','الأهداف التشغيلية','الهدف التفصيلي','الأهداف التفصيلية','الهدف الإجرائي','الأهداف الإجرائية','الهدف الخاص','الهدف','الأهداف']],
  ['name', '^', ['اسم البرنامج','اسم المبادرة','اسم المشروع','اسم النشاط','عنوان البرنامج','البرنامج المقترح','البرامج والأنشطة','البرامج والمشاريع','البرامج والمبادرات','مسمى البرنامج','مسمى المشروع','مسمى المبادرة','مسمى النشاط','البرامج والمشروعات','اسم البرنامج أو المبادرة','البرنامج أو المبادرة','البرنامج التنفيذي','البرامج التنفيذية','المبادرات والبرامج','المشاريع والبرامج']],
  ['name', '=', ['البرنامج','المبادرة','المشروع','النشاط','البرامج','المبادرات','المشاريع','المشروعات','الأنشطة والبرامج']],
  ['desc', '^', ['وصف البرنامج','وصف المبادرة','وصف النشاط','الوصف','فكرة البرنامج','نبذة عن البرنامج']],
  ['methods', '^', ['أساليب التنفيذ','أسلوب التنفيذ','آليات التنفيذ','آلية التنفيذ','طرق التنفيذ','خطوات التنفيذ','الإجراءات التنفيذية','الإجراءات','الأنشطة','الأساليب']],
  ['period', '^', ['تاريخ التنفيذ','زمن التنفيذ','مدة التنفيذ','موعد التنفيذ','الفترة الزمنية','المدة الزمنية','الإطار الزمني','تاريخ التفعيل','التوقيت','المدة','الزمن']],
  ['from', '=', ['من','تاريخ البدء','بداية التنفيذ','البداية','يبدأ']],
  ['to', '=', ['إلى','الى','حتى','تاريخ الانتهاء','نهاية التنفيذ','النهاية','ينتهي']],
  ['audience', '^', ['الفئة المستهدفة','الفئات المستهدفة','المستهدفون','المستهدفين','المستفيدون','المستفيدين','الفئة','المستهدف']],
  ['reqs', '^', ['المتطلبات','متطلبات التنفيذ','الموارد','الموارد المطلوبة','الإمكانات','الاحتياجات','التكلفة','التكلفة التقديرية','الميزانية','الدعم المادي']],
  ['support', '^', ['الجهة المساندة','الجهات المساندة','المساندة','الجهات المشاركة','المساند','المشاركون']],
  ['external', '^', ['الدعم الخارجي','الشراكات','الشريك','الجهات الخارجية','الشراكة المجتمعية']],
  ['main', '^', ['الجهة المنفذة','الرئيسية','المسؤول عن التنفيذ','المسؤولة عن التنفيذ','مسؤول التنفيذ','مسؤولة التنفيذ','الجهة المسؤولة','المسؤول المنفذ','فريق التنفيذ','المنفذ','المسؤول','المسؤولة']],
  ['kpi', '^', ['مؤشرات تحقيق الهدف','مؤشر تحقيق الهدف','مؤشرات تحقق الهدف','مؤشر تحقق الهدف','مؤشرات القياس','مؤشرات النجاح','مخرجات البرنامج','النواتج المتوقعة','المخرجات','مؤشر تحقق البرنامج','مؤشر التحقق','مؤشرات التحقق','مؤشر الأداء','مؤشرات الأداء','مؤشر القياس','مؤشر الإنجاز','مؤشرات الإنجاز','مؤشر النجاح','المؤشر']],
  ['evidence', '^', ['الشواهد','أدوات التحقق','أدوات القياس','أداة القياس','وسائل التحقق','الأدلة','الشواهد والأدلة']],
  ['no', '=', ['م','الرقم','رقم']]
];
const nameMatch = (a, b) => { const x = N(a).replace(/برنامج /g, ''), y = N(b).replace(/برنامج /g, ''); return !!x && !!y && (x === y || (y.length >= 4 && x.includes(y)) || (x.length >= 4 && y.includes(x)) || dice(x, y) >= 0.72 || (PLAN_SRC === 'ocr' && Math.min(x.length, y.length) >= 6 && levSim(rasm(x), rasm(y)) >= 0.75)); };
let FIELD_N=null;

function buildLines(items){
  const sorted = [...items].sort((a,b)=>b.y-a.y), lines=[];
  for(const it of sorted){
    const ln = lines.find(l => Math.abs(l.y-it.y) <= Math.max(2, it.h*0.45));
    ln ? ln.items.push(it) : lines.push({y:it.y, items:[it]});
  }
  return lines.map(l => {
    const its = l.items.sort((a,b)=>b.x-a.x); let s='', prev=null; const segs=[]; let seg=null;
    for(const it of its){
      let t = it.str.normalize('NFKC').replace(/\u0000/g,''); if(LIG_MODE && t.length===2 && LIG_FIX.test(t)) t = t[1]+t[0];
      const gap = prev ? prev.x - (it.x+it.w) : 0;
      if(prev && (gap > it.h*SPACE_K || spOf(it))) s += ' ';
      s += t;
      if(!seg || gap > it.h*1.6){ seg = {text:'', x0:it.x, x1:it.x+it.w, y:it.y}; segs.push(seg); }
      else if(gap > it.h*SPACE_K || spOf(it)) seg.text += ' ';
      seg.text += t; seg.x0 = Math.min(seg.x0, it.x); seg.x1 = Math.max(seg.x1, it.x+it.w);
      prev = it;
    }
    const fixT = t => t.replace(/(^|\s)([ً-ْ]+)(ال[^\sً-ْ]+)/g,'$1$3$2').replace(/\s+([ً-ْ])/g,'$1').replace(/\s+/g,' ').trim();
    segs.forEach(g => { g.text = fixT(g.text); g.cx = (g.x0+g.x1)/2; });
    return {y:l.y, text:fixT(s), items:its, segs: segs.filter(g => !/^[ً-ْ]$/.test(g.text))};
  });
}
function parseTextPages(pages){
  const out = {indicators:{}, school:{}, overall:null, gauges:[], domains:{}, standards:{}, domainNames:{}};
  const hasCode = pg => pg.items.some(i => CODE_RE.test(i.str));
  // 1) بنية المجالات والمعايير من صفحات الرسوم (قبل صفحات المؤشرات)
  pages.slice(0,6).forEach(pg => {
    if(hasCode(pg)) return;
    const st = chartStructure(pg);
    Object.entries(st.domains).forEach(([k,d]) => { if(d.v!=null && out.domains[k]==null) out.domains[k] = d.v; if(!out.domainNames[k]) out.domainNames[k] = d.name; });
    Object.entries(st.standards).forEach(([k,s]) => { if(!out.standards[k]) out.standards[k] = {name:s.name, percent:s.v}; });
  });
  const allText = pages.map(p => p.lines.map(l=>l.text).join('\n')).join('\n');
  // الترويسة والتذييل المتكرران في الصفحات
  const freq = {}; pages.forEach(p => new Set(p.lines.map(l => nrm(l.text).replace(/\d+/g,''))).forEach(t => freq[t] = (freq[t]||0)+1));
  const running = t => pages.length > 2 && (freq[nrm(t).replace(/\d+/g,'')]||0) >= Math.max(3, pages.length*0.5);
  const isTblHead = t => /رقم المؤشر|المؤشرات ومقترحات التحسين/.test(nrm(t));
  const isLevelTxt = t => LV.some(L => nrm(t) === nrm(L.name));
  let curDomain = '', pending = null;
  // 2) المؤشرات: الرمز والدرجة ونص المؤشر ومقترحات التحسين كما وردت في البطاقة
  pages.forEach((pg, pi) => {
    const codes = [], pcts = [];
    for(const it of pg.items){
      const m = it.str.match(CODE_RE); if(m){ const c = normCode(m.slice(1)); if(c && STANDARDS[c.split('-').slice(0,2).join('-')]) codes.push({c, ...it}); continue; }
      const p = it.str.match(PCT_RE); if(p){ const v = parseFloat(p[1]||p[2]); if(v>=0 && v<=100) pcts.push({v, ...it}); continue; }
      const bare = it.str.trim().match(/^(\d{2,3}(?:\.\d{1,4})?)$/); if(bare){ const v = parseFloat(bare[1]); if(v>=0 && v<=100) pcts.push({v, weak:true, ...it}); }
    }
    const body = pg.lines.filter(l => !running(l.text));
    // تتمة مقترحات المؤشر الأخير من الصفحة السابقة، والمجال الذي تنتمي إليه الصفحة
    const firstCodeY = codes.length ? Math.max(...codes.map(c=>c.y)) : -Infinity;
    const lead = [];
    for(const l of body){
      if(l.y <= firstCodeY + 20) break;
      if(isTblHead(l.text)) break;
      if(isDomainName(l.text) && l.text.length < 30){ curDomain = l.text; pending = null; continue; }
      lead.push(l.text);
    }
    const th = body.findIndex(l => isTblHead(l.text));
    if(th > 0 && !isDomainName(curDomain)){ const h = body[th-1]; if(h.text.length < 40) curDomain = h.text; }
    if(pending && lead.length && codes.length && !/[.:]$/.test(pending.feedback||'')) pending.feedback = ((pending.feedback||'') + ' ' + lead.join(' ')).trim();
    if(!codes.length){
      if(out.overall==null && pcts.length && pi < 8){ const v = overallOf(pg, pcts); if(v != null) out.overall = v; }
      return;
    }
    codes.sort((a,b) => b.y - a.y);
    const used = new Set();
    codes.forEach((cd, ci) => {
      let best=null, bd=Infinity;
      pcts.forEach((p,i) => { if(used.has(i)) return; const dy = Math.abs(p.y-cd.y) + (p.weak ? Math.max(cd.h,p.h)*0.8 : 0); if(Math.abs(p.y-cd.y) < Math.max(cd.h,p.h)*3.2 && dy < bd){ bd=dy; best=i; } });
      if(best!=null) used.add(best);
      const band = cd.h * 1.9, pctX = best!=null ? pcts[best].x + pcts[best].w : 0;
      const rowLines = body.filter(l => Math.abs(l.y - cd.y) <= band);
      const text = rowLines.map(l => l.segs.filter(s => s.x1 < cd.x - 2 && s.x0 > pctX && !PCT_RE.test(s.text) && !CODE_RE.test(s.text) && !isLevelTxt(s.text)).map(s=>s.text).join(' ')).filter(Boolean).join(' ').trim();
      const nextY = codes[ci+1] ? codes[ci+1].y + codes[ci+1].h*1.9 : -Infinity;
      const fbLines = body.filter(l => l.y < cd.y - band && l.y > nextY && !isTblHead(l.text) && !(isDomainName(l.text) && l.text.length<30) && !PCT_RE.test(l.text.trim()) && !isLevelTxt(l.text));
      const feedback = fbLines.map(l => l.text).join(' ').trim();
      const rec = {code:cd.c, score: best!=null ? pcts[best].v : null, text, feedback, domainName: curDomain, page: pi+1};
      if(!out.indicators[cd.c] || out.indicators[cd.c].score==null) out.indicators[cd.c] = rec;
      const dk = cd.c.split('-')[0]; if(curDomain && !out.domainNames[dk] && dice(curDomain, DOMAINS[dk]||'') > 0.5) out.domainNames[dk] = curDomain;
      pending = rec;
    });
    if(out.overall==null && pcts.length && !codes.length && pi < 8){
      const v = overallOf(pg, pcts); if(v != null) out.overall = v;
    }
  });
  // تقارير المقاييس (من 0 إلى 4) دون رموز
  if(!Object.keys(out.indicators).length){
    pages.forEach((pg, pi) => {
      const hs = pg.items.map(i=>i.h).sort((a,b)=>a-b), med = hs[Math.floor(hs.length/2)] || 8;
      pg.items.filter(i => /^\d(\.\d{1,3})?$/.test(i.str.trim()) && i.h >= med*1.8 && parseFloat(i.str) <= 4).forEach(v => {
        const isLevel = t => LV.some(L => dice(t, L.name) > 0.7);
        const vcx = v.x + v.w/2;
        const above = pg.lines.filter(l => l.y > v.y && l.y - v.y < v.h*9)
          .map(l => { const sg = l.segs.filter(s => Math.abs(s.cx - vcx) < 230); return {y:l.y, items:l.items, text: sg.map(s=>s.text).join(' ').trim()}; })
          .filter(l => new RegExp('['+AR+']').test(l.text) && !isLevel(l.text) && nrm(l.text).length>3)
          .sort((a,b)=>a.y-b.y);
        let title = null;
        if(above.length){ const parts=[above[0]]; for(let k=1;k<above.length && k<3;k++){ if(above[k].y - parts[parts.length-1].y < above[k].items[0].h*2.4) parts.push(above[k]); else break; } title = parts.reverse().map(l=>l.text).join(' '); }
        if(title) out.gauges.push({title, score: parseFloat(v.str)*25, page: pi+1});
      });
    });
  }
  // بيانات المدرسة
  const p1 = pages.slice(0,8).flatMap(p=>p.items);
  for(const it of p1){
    let m = it.str.match(/\b([A-Z])\s*-\s*([A-Z]?\d{4,})\b/) || it.str.match(/-\s*([A-Z]?\d{4,})\s*([A-Z])\b/);
    if(m){ out.school.ministry = /^\d/.test(m[1]) || m[1].length>1 ? (m[2]+'-'+m[1]) : (m[1]+'-'+m[2]); break; }
  }
  const lines = pages.slice(0,8).flatMap(p=>p.lines);
  const findAfter = (re) => { const i = lines.findIndex(l => re.test(nrm(l.text))); return i>=0 ? lines[i] : null; };
  const nameLine = lines.find(l => /الرقم الوزاري/.test(nrm(l.text)));
  if(nameLine){ out.school.name = nameLine.text.replace(/الرقم\s*الوزاري\s*:?/,'').replace(/[A-Z]?-?[A-Z]?\d{4,}[A-Z]?/,'').replace(/[:\-]+/g,' ').trim(); }
  const nm2 = lines.find(l => /اسم المدرسه/.test(nrm(l.text))); if(!out.school.name && nm2) out.school.name = nm2.text.replace(/اسم\s*المدرسة/,'').trim();
  const adm = lines.find(l => /(الادار[هة] العامه للتعليم|اداره التعليم ب)/.test(nrm(l.text)) && !/^اداره التعليم$/.test(nrm(l.text)));
  if(adm){ const mm = adm.text.match(/(الإدارة العامة للتعليم\s*ب\S+(?:\s+\S+)?|إدارة التعليم\s*ب\S+(?:\s+\S+)?)/); out.school.admin = (mm?mm[1]:adm.text).replace(/(تعليمي|أهلي|بنين|بنات|\d+).*$/,'').trim();
    const nx = lines[lines.indexOf(adm)+1]; if(nx && /^[؀-ۿ]{3,12}$/.test(nx.text.trim()) && /بمحافظة$|بمنطقة$/.test(out.school.admin)) out.school.admin += ' '+nx.text.trim();
    const g = adm.text.match(/بنين|بنات/); if(g) out.school.gender = g[0];
    const a = adm.text.match(/تعليمي|أهلي|حكومي|أجنبي/); if(a) out.school.authority = a[0];
    const st = adm.text.match(/(\d{2,5})\s*$/); if(st) out.school.students = st[1];
  }
  ['الجنس','جنس المدرسة'].forEach(()=>{});
  const gl = lines.find(l => /جنس المدرسه/.test(nrm(l.text))); if(gl && !out.school.gender){ const g = gl.text.match(/بنين|بنات/); if(g) out.school.gender=g[0]; }
  const al = lines.find(l => /سلطه المدرسه/.test(nrm(l.text))); if(al && !out.school.authority){ const a = al.text.match(/تعليمي|أهلي|حكومي/); if(a) out.school.authority=a[0]; }
  const sl = lines.find(l => /عدد (الطلاب|الطلبه)/.test(nrm(l.text))); if(sl && !out.school.students){ const s = sl.text.match(/\d{2,5}/); if(s) out.school.students=s[0]; }
  const cyc = lines.find(l => /دوره التقويم/.test(nrm(l.text))); if(cyc){ const c = cyc.text.match(/دورة التقويم\s*\S+/); out.school.cycle = c ? c[0] : 'دورة التقويم'; }
  const T = nrm(allText);
  const head = nrm(pages[0] ? pages[0].lines.slice(0,6).map(l=>l.text).join(' ') : '');
  if(/الذاتي|الذايت|للتقويم الذاتي/.test(head) || (/الذاتي|الذايت/.test(T) && !/الخارجي/.test(head))) out.school.evalType='ذاتي';
  else if(/الخارجي/.test(T)) out.school.evalType='خارجي';
  if(out.school.name) out.school.name = out.school.name.replace(/[\s\d\-–:.|]+$/,'').replace(/^[\s\d\-–:.|]+/,'').trim();
  out.school.stage = detectStage((out.school.name||'')+' '+allText.slice(0,3000));
  const names = [['principal',/(?:مدير|مديرة|قائد|قائدة)\s+المدرسة\s*[:：]\s*([ء-ي ]{6,40})/],['coordinator',/(?:منسق|منسقة)\s+التقويم(?:\s+الذاتي)?\s*[:：]\s*([ء-ي ]{6,40})/],['supervisor',/(?:المشرف|المشرفة)(?:\s+التربوي|\s+التربوية)?\s*[:：]\s*([ء-ي ]{6,40})/]];
  const allLines = pages.flatMap(p=>p.lines).map(l=>l.text);
  for(const [k,re] of names){ for(const t of allLines){ const m = t.match(re); if(m){ out.school[k] = m[1].trim(); break; } } }
  return out;
}
async function renderPageBlob(page, maxW=1150){
  const vp1 = page.getViewport({scale:1}); const scale = Math.min(maxW > 1500 ? 3.4 : 2.2, maxW/vp1.width);
  const vp = page.getViewport({scale}); const c = document.createElement('canvas');
  c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const ctx = c.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:ctx, viewport:vp, intent:'print'}).promise;
  return {blob: await new Promise(r => c.toBlob(r,'image/jpeg',0.86)), canvas:c};
}
async function readScoreCell(digits, canvas, b){
  const h = b.y1 - b.y0, y0 = Math.max(0, b.y0 - h*1.8), y1 = Math.min(canvas.height, b.y1 + h*1.8);
  const x0 = 0, x1 = Math.round(canvas.width * 0.3), k = 2.5;
  const c = document.createElement('canvas'); c.width = Math.round((x1-x0)*k); c.height = Math.round((y1-y0)*k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,c.width,c.height);
  g.drawImage(canvas, x0, y0, x1-x0, y1-y0, 0, 0, c.width, c.height);
  /* الخلية الملونة (نص أبيض على لون المستوى): تُقتطع ثم تُعكس ليصبح النص أسود على أبيض */
  const W = c.width, H = c.height, im = g.getImageData(0,0,W,H), d = im.data;
  const px = i => { const r=d[i], gg=d[i+1], bb=d[i+2]; return {lum:0.299*r+0.587*gg+0.114*bb, sat:Math.max(r,gg,bb)-Math.min(r,gg,bb)}; };
  let mnx=W, mny=H, mxx=-1, mxy=-1, n=0;
  for(let y=0;y<H;y+=2) for(let x=0;x<W;x+=2){ const p = px((y*W+x)*4); if(p.sat > 70){ n++; if(x<mnx)mnx=x; if(x>mxx)mxx=x; if(y<mny)mny=y; if(y>mxy)mxy=y; } }
  let src = c;
  if(n > 400 && mxx-mnx > 40 && mxy-mny > 20){
    const cw = mxx-mnx+1, ch = mxy-mny+1, o = document.createElement('canvas'); o.width = cw + 40; o.height = ch + 40;
    const og = o.getContext('2d'); og.fillStyle = '#fff'; og.fillRect(0,0,o.width,o.height);
    const sub = g.getImageData(mnx, mny, cw, ch), sd = sub.data;
    for(let i=0;i<sd.length;i+=4){ const r=sd[i], gg=sd[i+1], bb=sd[i+2], lum=0.299*r+0.587*gg+0.114*bb, sat=Math.max(r,gg,bb)-Math.min(r,gg,bb); const v = (lum > 175 && sat < 70) ? 0 : 255; sd[i]=sd[i+1]=sd[i+2]=v; sd[i+3]=255; }
    /* الزوايا خارج الشارة المستديرة (خلفية فاتحة) تصير سوداء بعد العكس فتربك القراءة: يُبيَّض كل أسود متصل بالحافة */
    { const q = [], seen = new Uint8Array(cw * ch), blk = i => sd[i * 4] === 0;
      for(let x = 0; x < cw; x++){ q.push(x, (ch - 1) * cw + x); } for(let y = 0; y < ch; y++){ q.push(y * cw, y * cw + cw - 1); }
      while(q.length){ const i = q.pop(); if(i < 0 || i >= cw * ch || seen[i] || !blk(i)) continue; seen[i] = 1; sd[i*4] = sd[i*4+1] = sd[i*4+2] = 255;
        const x = i % cw; if(x > 0) q.push(i - 1); if(x < cw - 1) q.push(i + 1); q.push(i - cw, i + cw); } }
    og.putImageData(sub, 20, 20); src = o;
  } else {
    for(let i=0;i<d.length;i+=4){ const v = px(i).lum < 150 ? 0 : 255; d[i]=d[i+1]=d[i+2]=v; }
    g.putImageData(im,0,0);
  }
  try{
    if(window.__dbgScore) window.__dbgScore.push(src.toDataURL('image/png'));
    const {data} = await digits.recognize(src); if(window.__dbgScore) window.__dbgScore.push('TXT:' + data.text); freeCanvas(c); if(src !== c) freeCanvas(src);
    const toks = (data.text||'').replace(/\s+/g,' ').match(/\d{1,3}(?:\.\d{1,4})?\s*%?/g) || [];
    const vals = toks.map(s => ({v: parseFloat(s), pct: /%/.test(s), dot: /\./.test(s)})).filter(o => o.v >= 0 && o.v <= 100);
    const best = vals.find(o => o.pct) || vals.find(o => o.dot) || vals.find(o => o.v >= 10);
    return best ? best.v : null;
  }catch(e){ return null; }
}
async function runAnalysis(){
  S.step='process'; S.log=[]; S.progress=0; S.demo=false; render(true);
  const acc = {school:{}, ind:{}, loose:[], domains:{}, standards:[], stdByKey:{}, domainNames:{}, overall:null, ov2:true};
  try{
    if(!window.pdfjsLib){
      try{ await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js'); await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js'); }catch(e){}
      if(!window.pdfjsLib) throw Object.assign(new Error('pdf.js'), {code:'nopdfjs'});
    }
    const sample = await getSample();
    const total = S.files.length;
    setProgress(0.03);
    for(let fi=0; fi<total; fi++){
      const f = S.files[fi];
      logLine('فتح الملف: '+f.name);
      const pdf = await pdfjsLib.getDocument({data: await f.arrayBuffer()}).promise;
      const textPages = [], imgPages = [];
      for(let i=1;i<=pdf.numPages;i++){
        const page = await pdf.getPage(i); const items = itemsOf(await page.getTextContent());
        /* الأشكال المرسومة لقراءة مخططات المعايير بنسبها الرسمية */
        if(items.length >= 25){ let shapes = null; try{ shapes = nfShapes(await page.getOperatorList()); }catch(e){} textPages.push({no:i, items, shapes}); } else imgPages.push(i);
        setProgress((fi + 0.15 + i/pdf.numPages*0.3)/total);
      }
      chooseLigMode(textPages.map(p => p.items));
      textPages.forEach(p => p.lines = buildLines(p.items));
      logLine(`عدد الصفحات ${pdf.numPages}: ${textPages.length} نصية، و${imgPages.length} مصوّرة.`);
      if(textPages.length){
        const r = parseTextPages(textPages);
        Object.values(r.indicators).forEach(x => { const ex = acc.ind[x.code]; if(!ex || ex.score==null) acc.ind[x.code] = {...x, src:f.name}; });
        mergeGauges(acc, r.gauges, f.name);
        Object.entries(r.school).forEach(([k,v]) => { if(v && !acc.school[k]) acc.school[k]=v; });
        Object.entries(r.domains).forEach(([k,v]) => { if(acc.domains[k]==null) acc.domains[k]=v; });
        Object.entries(r.standards).forEach(([k,s]) => { if(!acc.stdByKey[k]) acc.stdByKey[k] = s; });
        /* نسب المعايير المطبوعة في مخطط كل مجال (تقارير التقويم الحديثة) */
        let nBars = 0;
        textPages.forEach(p => { const sb = stdBarsFromPage(p); if(sb) sb.std.forEach(([k, v]) => { if(!acc.stdByKey[k]){ acc.stdByKey[k] = {name: STANDARDS[k], percent: v}; nBars++; } }); });
        if(nBars) logLine(`قُرئت نسب ${nBars} معايير من مخططات المجالات.`, 'ok');
        Object.entries(r.domainNames).forEach(([k,n]) => { if(!acc.domainNames[k]) acc.domainNames[k] = n; });
        if(r.overall!=null && acc.overall==null) acc.overall = r.overall;
        logLine(`قُرئت درجات ${Object.keys(r.indicators).length || r.gauges.length} عنصرًا من الصفحات النصية.`, 'ok');
        setProgress((fi + 0.55)/total);
      }
      let pagesForVision = imgPages.slice();
      const headerWeak = !acc.school.name || !acc.school.ministry || !acc.school.admin;
      if(sample && sampleImgs && textPages.length && !imgPages.length && fi===0 && headerWeak) pagesForVision = [1];
      if(pagesForVision.length){
        if(sample && sampleImgs){
          const per = Math.max(1, Math.min(sampleImgs.maxCount||5, 5));
          for(let b=0; b<pagesForVision.length; b+=per){
            const batch = pagesForVision.slice(b, b+per);
            logLine(`قراءة الصفحات ${batch[0]}-${batch[batch.length-1]} بواسطة Claude…`);
            const blobs = []; for(const n of batch){ const rp = await renderPageBlob(await pdf.getPage(n)); blobs.push(rp.blob); freeCanvas(rp.canvas); }
            try{
              const j = await sample.json(VISION_PROMPT(f.name, batch[0], batch[batch.length-1], pdf.numPages), {images:blobs, modelTier:'default'});
              mergeVision(acc, j, f.name); logLine('تمت قراءة الصفحات '+batch.join('، '), 'ok');
            }catch(e){
              if(['not_granted','sampling_disabled','not_declared','capability_disabled','images_unavailable'].includes(e.code)){ logLine('لم يُسمح بقراءة الصفحات المصوّرة عبر Claude. يمكنك إدخال الدرجات يدويًّا في الخطوة التالية.', 'warn'); sampleImgs=false; break; }
              logLine('تعذرت قراءة الصفحات '+batch.join('، ')+(e.code==='rate_limited'?' بسبب كثرة الطلبات، أعد المحاولة بعد قليل.':'.'), 'warn');
            }
            setProgress((fi + 0.45 + (b+per)/pagesForVision.length*0.5)/total);
          }
        } else if(imgPages.length){
          try{
            logLine('تشغيل التعرف الضوئي على النص للصفحات المصوّرة…');
            if(!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
            const timeout = new Promise((_,rej) => setTimeout(() => rej(new Error('timeout')), 120000));
            const worker = await Promise.race([ Tesseract.createWorker('ara+eng', 1), timeout ]);
            /* قارئ ثانٍ للأرقام فقط: يعيد قراءة عمود النسبة لكل صف لم تُقرأ نسبته */
            const digits = await Promise.race([ Tesseract.createWorker('eng', 1), timeout ]);
            await digits.setParameters({tessedit_char_whitelist:'0123456789.%', tessedit_pageseg_mode:'6'});
            const ocrPages = [], found = {}, seq = [];
            for(const n of imgPages){
              const {canvas} = await renderPageBlob(await pdf.getPage(n), 1900);
              const {data} = await worker.recognize(canvas);
              const words = data.words||[];
              /* نسب الأداء العام والمجالات والمعايير من مخططات الصفحة المصوّرة */
              try{ const ch = ocrCharts(words);
                if(ch.overall == null && acc.overall == null){ const box = ch.levelBox || (ch.pillBand && findPill(canvas, ch.pillBand)); if(box){ const v = await readScoreCell(digits, canvas, box); if(v != null) ch.overall = v; } }
                for(const m of ch.missing){ const v = await readRegion(digits, canvas, m.x - m.h * 5, m.y - m.h * 3, m.x + m.h * 5, m.y + m.h * 14); if(v != null) (m.kind === 'd' ? ch.domains : ch.std)[m.key] = v; }
                if(ch.overall != null && acc.overall == null){ acc.overall = ch.overall; acc.overallSrc = 'ocr'; }
                if(ch.levelName && !acc.levelName) acc.levelName = ch.levelName;
                Object.entries(ch.domains).forEach(([k, v]) => { if(acc.domains[k] == null) acc.domains[k] = v; });
                Object.entries(ch.std).forEach(([k, v]) => { if(!acc.stdByKey[k]) acc.stdByKey[k] = {name: STANDARDS[k], percent: v}; });
              }catch(e){ console.warn(e); }
              const items = words.map(w => ({str:w.text, x:w.bbox.x0, y:canvas.height-w.bbox.y1, w:w.bbox.x1-w.bbox.x0, h:w.bbox.y1-w.bbox.y0}));
              LIG_MODE = false; const pg = {no:n, items, lines:buildLines(items)}; ocrPages.push(pg);
              const one = parseTextPages([pg]).indicators;
              for(const x of Object.values(one)){
                const cw = words.find(w => { const m = w.text.match(CODE_RE); return m && normCode(m.slice(1)) === x.code; });
                if(cw){ const v = await readScoreCell(digits, canvas, cw.bbox); if(v != null) x.score = v; }
                if(!found[x.code] || found[x.code].score == null) found[x.code] = x;
              }
              /* صناديق النسب الملونة: كل صندوق مؤشر؛ وما لم يُقرأ رمزه يُستدل عليه بترتيبه بين المؤشرات المقروءة */
              if(Object.keys(one).length || seq.length){
                const cws = words.filter(w => CODE_RE.test(w.text)).map(w => ({c:normCode(w.text.match(CODE_RE).slice(1)), cy:(w.bbox.y0 + w.bbox.y1) / 2}));
                for(const b of scoreBoxes(canvas)){
                  const cw = cws.find(w => w.c && w.cy >= b.y0 - 6 && w.cy <= b.y1 + 6);
                  const row = {code: cw ? cw.c : null, score:null};
                  if(!row.code){ const cy = (b.y0 + b.y1) / 2, hh = Math.max(8, (b.y1 - b.y0) * 0.14); row.score = await readScoreCell(digits, canvas, {y0:cy - hh, y1:cy + hh}); }
                  seq.push(row);
                }
              }
              freeCanvas(canvas);
              logLine('تمت قراءة الصفحة '+n, 'ok'); setProgress((fi + 0.45 + ocrPages.length/imgPages.length*0.5)/total);
            }
            await worker.terminate(); await digits.terminate();
            const inferred = inferCodes(seq, found, acc.school);
            if(inferred) logLine(`استُدل على رموز ${inferred} مؤشرات لم تُقرأ رموزها ضوئيًّا من ترتيبها في البطاقة.`, 'ok');
            const r = parseTextPages(ocrPages);
            /* من التعرف الضوئي تؤخذ الرموز والنسب فقط؛ أما الصياغة فمن المرجع لأن قراءتها الضوئية غير موثوقة */
            Object.values(found).forEach(x => { if(!acc.ind[x.code] || acc.ind[x.code].score==null) acc.ind[x.code] = {code:x.code, score:x.score, text:'', feedback:'', domainName:x.domainName, ocr:true, src:f.name}; });
            Object.entries(r.school).forEach(([k,v]) => { if(typeof v === 'string' && k !== 'ministry') v = v.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/(^|\s)[A-Za-z]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(); if(v && !acc.school[k]) acc.school[k]=v; });
            const miss = Object.values(found).filter(x => x.score == null).length;
            if(miss) logLine(`تعذرت قراءة نسبة ${miss} من المؤشرات ضوئيًّا؛ أدخلها في الخطوة التالية.`, 'warn');
          }catch(e){ logLine('تعذر التعرف الضوئي في هذه البيئة. أدخل الدرجات يدويًّا في الخطوة التالية.', 'warn'); }
        }
      }
      try{ pdf.destroy(); }catch(e){}
      setProgress((fi+0.97)/total);
    }
    if(S.evalType!=='auto') acc.school.evalType = S.evalType;
    if(!acc.school.stage) acc.school.stage = detectStage(acc.school.name||'');
    checkOverall(acc);
    enrich(acc);
    setProgress(1);
    logLine(`اكتملت القراءة: ${acc.list.length} مؤشرًا.`, 'ok');
    acc.id = 'a' + Date.now().toString(36); acc.createdAt = Date.now(); acc.files = S.files.map(f => f.name);
    S.acc = acc; store(); setTimeout(() => go('review'), 650);
  }catch(e){
    console.error(e);
    const msg = e && e.code === 'nopdfjs' ? 'تعذر تحميل قارئ ملفات PDF. تأكد من اتصالك بالإنترنت، وحدّث المتصفح أو نظام الجهاز إلى إصدار حديث ثم أعد المحاولة.'
              : 'تعذر فتح الملف. تأكد أنه ملف PDF سليم وغير محمي بكلمة مرور.' + (e && e.message ? ' (' + e.message + ')' : '');
    logLine(msg, 'err');
    const p = $('.process'); if(p) p.insertAdjacentHTML('beforeend',`<div class="perr">${I('alert',18)}<span>${esc(msg)}</span><button class="btn sm" data-act="new">${I('chevR',15)} العودة واختيار ملف آخر</button></div>`);
  }
}
function docBlocks(doc){
  const body = doc.getElementsByTagNameNS(W_NS, 'body')[0], blocks = [];
  const walk = n => { for(const c of n.childNodes){ if(c.nodeType !== 1) continue;
    if(c.localName === 'p'){ const t = oclean(runText(c)); if(t) blocks.push({t:'p', text:t, li:c.getElementsByTagNameNS(W_NS, 'numPr').length > 0}); boxesOf(c).forEach(b => blocks.push({t:'box', paras:b})); }
    else if(c.localName === 'tbl') blocks.push({t:'tbl', rows:readTable(c)});
    else if(['sdt','sdtContent','customXml'].includes(c.localName)) walk(c); } };
  if(body) walk(body);
  return blocks;
}
function fieldOf(t){
  if(!FIELD_N) FIELD_N = FIELD_DEF.map(([f, mode, syns]) => [f, mode, syns.map(s => N(s))]);
  t = N(t); if(!t || t.length > 40) return null;
  for(const [f, mode, syns] of FIELD_N) for(const s of syns){
    if(t === s) return f;
    if(mode === '^' && t.startsWith(s + ' ') && t.length <= s.length + 14) return f;
  }
  /* النص المقروء ضوئيًّا تقع فيه أخطاء حروف (الهذف ← الهدف، التثفيذ ← التنفيذ): يُقبل التشابه العالي مع المسمى */
  if(PLAN_SRC === 'ocr' && t.length >= 5 && t.length <= 34){
    if(FUZZY_MEMO.has(t)) return FUZZY_MEMO.get(t);
    let best = null, bs = 0; const rt = rasm(t);
    for(const [f, mode, syns] of FIELD_N) for(const s of syns){ if(s.length < 5 || Math.abs(s.length - t.length) > 4) continue; const d = Math.max(dice(t, s), levSim(rt, rasm(s))); if(d > bs){ bs = d; best = f; } }
    const r = bs >= 0.8 ? best : null; FUZZY_MEMO.set(t, r); return r;
  }
  return null;
}
function splitPeriod(v){
  const s = oclean(toLat(v)).replace(/^(من|بداية من|ابتداء من)\s+/, ''); const m = s.split(/\s+(?:الى|إلى|الي|حتى|لى|-|–)\s+|\s*(?:الى|إلى)\s*/);
  return m.length >= 2 ? {from:m[0], to:m.slice(1).join(' ')} : {from:s, to:''};
}
function extractPlan(blocks, fileName){
  const P = {programs:[], orphans:[], swot:{S:[],W:[],O:[],T:[]}, invest:[], sources:[], criteria:[], issues:[],
    gantt:{present:false, rows:0, filled:0}, assign:{present:false, total:0, named:0}, results:{tables:0, cells:0, filled:0}, basic:{total:0, empty:0},
    school:{}, vision:'', mission:'', values:'', hasVisionLabel:false, hasMissionLabel:false, file:fileName, followPresent:false};
  const recs = []; let ctx = {}, ctxFresh = 0, ti = 0;
  const texts = [], boxTexts = [], plines = [], nameless = [];
  const pushRec = (fields, own, t, kind) => { if(!fields.name || isJunkName(fields.name)) return; recs.push({fields, own, t, kind}); };
  let vcard = null;
  const flushCard = t => { if(vcard && vcard.name){ const own = {...vcard}; pushRec({...ctx, ...vcard}, own, t, 'card'); } vcard = null; };
  const textLine = (raw, idx) => {
    const t = undouble(raw); if(!t) return; texts.push(t);
    const m = t.match(/^([^:：]{2,30})[:：]\s*(.+)$/); if(!m) return;
    const f = fieldOf(m[1]); if(!f) return;
    if(CTX_F.includes(f)){ if(f === 'domain'){ ctx = {}; } ctx[f] = oclean(m[2]); ctxFresh = 2; }
    else { if(f === 'name' && vcard && vcard.name) flushCard(idx); (vcard ||= {})[f] = oclean(m[2]); }
  };
  for(const b of blocks){
    if(b.t === 'p'){ plines.push(b.li ? '• ' + b.text : b.text); textLine(b.text, ti); continue; }
    if(b.t === 'box'){ const ps = b.paras.map(undouble); texts.push(ps.join(' ')); boxTexts.push(ps.join(' '));
      if(/^القضايا/.test(N(ps[0]))) ps.slice(1).forEach(x => { if(x && !P.issues.some(y => dice(y, x) > 0.9)) P.issues.push(x); }); continue; }
    if(b.t !== 'tbl') continue;
    const rows = b.rows; ti++; if(!rows.length) continue;
    const flat = rows.map(r => r.map(c => N(c.text)));
    const has = re => flat.some(r => r.some(x => re.test(x)));
    /* الجداول الخاصة: سوات، والاستثمار والمعالجة، والمصادر، ونتائج المواد، والبيانات الأساسية، والبرنامج الزمني، واستمارة التقييم */
    if(has(/^نقاط القوه/) && has(/البرامج المستثمر|البرامج المعالجه/)){ P.invest.push(...parseInvest(rows)); continue; }
    if(has(/^نقاط القوه/) && has(/^نقاط الضعف/)){ const s = parseSwot(rows); ['S','W','O','T'].forEach(k => P.swot[k].push(...s[k])); if(Object.values(s).some(x => x.length)) continue; }
    if(!has(/البرامج/) && rows.flat().filter(c => swotKind(c.text)).length >= 2){ const s = parseSwotPairs(rows); if(Object.values(s).filter(x => x.length).length >= 2){ ['S','W','O','T'].forEach(k => P.swot[k].push(...s[k])); continue; } }
    if(rows.slice(0, 2).some(r => r.some(c => /^مصادر الخطه$/.test(N(c.text)))) && rows.every(r => r.length <= 3)){ rows.forEach(r => { const t = oclean(r[r.length-1]?.text || ''); if(t && !/^مصادر الخطه$/.test(N(t))) P.sources.push(t); }); continue; }
    if(has(/^ممتاز$/) && has(/^ضعيف$/)){ P.results.tables++;
      rows.forEach(r => { if(/^(الاول|الثاني|الثالث|الرابع|الخامس|السادس|الصف)/.test(N(r[0]?.text || '')) && !/^الصف$/.test(N(r[0]?.text||''))) r.slice(1).forEach(c => { P.results.cells++; if(/\d/.test(toLat(c.text))) P.results.filled++; }); }); continue; }
    if(has(/^اسم المدرسه$/) && has(/^الرقم الوزاري$/)){
      rows.forEach(r => { for(let k = 0; k + 1 < r.length; k += 2){ const L = N(r[k].text); if(!L || r[k].span > 2) continue; P.basic.total++; const v = oclean(r[k+1].text); if(!v) P.basic.empty++;
        if(L === 'اسم المدرسه' && v && (PLAN_SRC !== 'ocr' || /(مدرسه|ابتداي|متوسط|ثانوي|روضه|مجمع)/.test(N(v)))) P.school.name = v; if(L === 'الرقم الوزاري' && v) P.school.ministry = v; } }); continue; }
    const hiC = rows.findIndex(r => r.some(c => /^المعيار$/.test(N(c.text))) && r.some(c => /الدرجه/.test(N(c.text))));
    if(hiC >= 0){ rows.slice(hiC + 1).forEach(r => { const t = oclean(r.find(c => !/^\d+$/.test(N(c.text)) && N(c.text))?.text || ''); if(t && !/المجموع/.test(N(t))) P.criteria.push(t); }); continue; }
    const isGantt = flat.some(r => r.filter(x => MONTHS_RE.test(x)).length >= 3);
    if(isGantt) P.gantt.present = true;
    if(has(/نظام المتابعه|متابعه التنفيذ|مستوي التنفيذ/)) P.followPresent = true;
    /* جداول البرامج: صفوف عناوين وصفوف قيم، أو أزواج «عنصر | قيمة» */
    let tableCtx = false;
    for(let i = 0; i < rows.length; i++){
      const row = rows[i];
      if(headerRow(row)){
        const {lab, start} = colLabels(rows, i);
        const fsHead = lab.filter(Boolean);
        const assignT = fsHead.includes('main') && !fsHead.some(f => ['desc','methods','kpi','audience','opGoal'].includes(f)) && has(/التوقيع|المسمي الوظيفي|الصفه الاداريه/);
        if(assignT) P.assign.present = true;
        if(isGantt) P.gantt.present = true;
        const useCtx = tableCtx || ctxFresh > 0;
        let j = start;
        for(; j < rows.length; j++){
          const r = rows[j];
          if(headerRow(r)) break;
          const pr = pairsOf(r); if(pr.some(x => CTX_F.includes(x.f) && x.v)) break;
          const own = {}; let any = false;
          r.forEach(c => { if(c.cont) return; const f = lab[c.g]; if(!f || f[0] === '?' || own[f] != null) return; const v = oclean(c.text); own[f] = v; if(v) any = true; });
          if(isGantt && own.name){ P.gantt.rows++; if(r.some(c => c.g >= 2 && (c.fill || (oclean(c.text) && !lab[c.g]) || (lab[c.g] && lab[c.g][0] === '?' && oclean(c.text))))) P.gantt.filled++; }
          if(!any) continue;
          if(own.period && !own.from){ const sp = splitPeriod(own.period); own.from = sp.from; own.to = own.to || sp.to; }
          delete own.period; delete own.no;
          if(!own.name && RICH_F.filter(f => own[f]).length >= 4 && !assignT && !isGantt){ nameless.push({fields: useCtx ? {...ctx, ...own} : {...own}, own, t:ti}); }
          if(assignT && own.name){ P.assign.total++; if(own.main) P.assign.named++; }
          const nRich = RICH_F.filter(f => own[f]).length;
          const kind = assignT || isGantt ? 'list' : nRich >= 3 ? 'card' : 'list';
          /* خلية تجمع أسماء عدة برامج (جدول الأهداف وبرامجها): يُفصل كل اسم سجلًّا مستقلًّا */
          const nc = r.find(c => !c.cont && lab[c.g] === 'name');
          const cntC = r.find(c => !c.cont && lab[c.g] && /^\?عدد/.test(lab[c.g])), cnt = cntC ? +toLat(cntC.text).replace(/\D/g, '') : 0;
          const okN = x => { const n = N(x); return n.length >= 4 && n.length <= 50; };
          let names = null;
          if(nc && nc.paras && nc.paras.length >= 2 && nc.paras.every(okN)) names = nc.paras;
          else if(nc && nc.lines && nc.lines.length >= 2 && nc.lines.every(okN) && (nc.lines.length === cnt || (!cnt && nc.lines.length >= 3 && nc.lines.every(x => N(x).split(' ').length >= 2) && r.every(c => c === nc || c.cont || !c.lines || c.lines.length <= 1)))) names = nc.lines;
          if(kind === 'list' && names) names.forEach(x => { const o = {...own, name:oclean(x.replace(MARK_RE, ''))}; pushRec(useCtx ? {...ctx, ...o} : o, o, ti, 'list'); });
          else pushRec(useCtx ? {...ctx, ...own} : {...own}, own, ti, kind);
        }
        if(useCtx) ctxFresh = 0;
        i = j - 1; continue;
      }
      const pr = pairsOf(row); if(!pr.length) continue;
      for(const {f, v} of pr){
        if(CTX_F.includes(f)){ if(!tableCtx){ ctx = {}; tableCtx = true; } if(v || !ctx[f]) ctx[f] = v; }
        else if(f !== 'no' && v){ if(f === 'name' && vcard && vcard.name) flushCard(ti); if(f === 'period'){ const sp = splitPeriod(v); (vcard ||= {}).from = sp.from; vcard.to = sp.to; } else (vcard ||= {})[f] = v; }
      }
    }
    flushCard(ti);
    if(tableCtx) ctxFresh = 1; else if(ctxFresh) ctxFresh--;
  }
  flushCard(ti);
  /* خطة مكتوبة فقرات وقوائم بلا جداول برامج: تُلتقط أسماء البرامج من السطور «برنامج …» أو البنود المرقمة تحت عنوان البرامج */
  if(!recs.length){
    const lines = plines.flatMap(t => String(t).split(/\n+/)).map(oclean).filter(Boolean);
    let under = false;
    lines.forEach((t, k) => {
      const n = N(t);
      if(/^(البرامج|برامج الخطه|برامج ومشروعات|البرامج والمشروعات|البرامج والمبادرات|المبادرات|المشروعات|المشاريع)/.test(n) && t.length < 60){ under = true; return; }
      const m = t.match(/^\s*(?:[\d٠-٩]{1,2}\s*[-.)–]\s*|[•●▪◦\-–]\s*)?((?:برنامج|مبادرة|مبادره|مشروع)\s+[^:：]{3,60})$/);
      const bul = t.match(/^\s*(?:[\d٠-٩]{1,2}\s*[-.)–]|[•●▪◦\-–])\s*(.{4,60})$/);
      if(m) recs.push({fields:{...ctx, name:oclean(m[1].replace(/^برنامج\s+/, ''))}, own:{name:oclean(m[1])}, t:0, kind:'list'});
      else if(under && bul && !fieldOf(bul[1])) recs.push({fields:{name:oclean(bul[1])}, own:{name:oclean(bul[1])}, t:0, kind:'list'});
      else if(under && t.length > 80) under = false;
    });
    for(let k = recs.length - 1; k >= 0; k--) if(isJunkName(recs[k].fields.name)) recs.splice(k, 1);
  }
  /* دمج المعلومات الواردة عن البرنامج نفسه من مواضع مختلفة، ورصد الاختلاف بينها */
  /* البطاقات تُجمع أولًا (بطاقتان في الجدول نفسه برنامجان مختلفان)، ثم تُلحق كل قائمة بأقرب بطاقة إليها اسمًا */
  const groups = [];
  const nameSim = (a, b) => { const x = N(a).replace(/برنامج /g, ''), y = N(b).replace(/برنامج /g, ''); if(!x || !y) return 0; if(x === y) return 1;
    const r = Math.min(x.length, y.length) / Math.max(x.length, y.length); if((x.includes(y) || y.includes(x)) && r >= 0.5) return 0.9;
    return Math.max(dice(x, y), PLAN_SRC === 'ocr' && Math.min(x.length, y.length) >= 6 ? levSim(rasm(x), rasm(y)) : 0); };
  recs.filter(r => r.kind === 'card').forEach(r => { const g = groups.find(g => g.recs.some(x => x.t !== r.t && nameMatch(x.fields.name, r.fields.name))); g ? g.recs.push(r) : groups.push({recs:[r]}); });
  const nCardG = groups.length;
  recs.filter(r => r.kind !== 'card').forEach(r => {
    let best = null, bs = 0; groups.slice(0, nCardG).forEach(g => g.recs.forEach(x => { const v = nameSim(x.fields.name, r.fields.name); if(v > bs){ bs = v; best = g; } }));
    if(best && bs >= 0.72) return best.recs.push(r);
    const g = groups.slice(nCardG).find(g => g.recs.some(x => nameMatch(x.fields.name, r.fields.name))); g ? g.recs.push(r) : groups.push({recs:[r]}); });
  const CMP = [['kpi','مؤشر التحقق'],['from','تاريخ البدء'],['to','تاريخ الانتهاء'],['standard','المعيار'],['domain','المجال'],['strategic','الهدف الاستراتيجي'],['opGoal','الهدف التشغيلي'],['main','الجهة المنفذة']];
  const same = (f, a, b) => { if(['from','to'].includes(f)) return N(toLat(a)).replace(/\s/g,'') === N(toLat(b)).replace(/\s/g,'');
    const na = (toLat(a).match(/\d+(?:\.\d+)?/g) || []).join(), nb = (toLat(b).match(/\d+(?:\.\d+)?/g) || []).join();
    return dice(a, b) >= 0.8 && na === nb; };
  /* بطاقة سقط اسمها (خلية الاسم فارغة أو لم تُقرأ): تُسمى من قائمة البرامج إن طابقتها في المسؤول أو الموعد */
  if(nameless.length){
    const cardG = g => g.recs.some(r => r.kind === 'card');
    nameless.forEach(nl => {
      let best = null, bs = 0;
      groups.filter(g => !cardG(g)).forEach(g => g.recs.forEach(r => { let v = 0;
        if(r.own.main && nl.own.main) v += dice(r.own.main, nl.own.main);
        if(r.own.from && nl.own.from && N(toLat(r.own.from)).replace(/\D/g, '') === N(toLat(nl.own.from)).replace(/\D/g, '').slice(0, 4)) v += 0.5;
        if(r.own.kpi && nl.own.kpi) v += dice(r.own.kpi, nl.own.kpi);
        const body = N([nl.own.kpi, nl.own.methods, nl.own.desc, nl.own.reqs].join(' ')); if(N(r.fields.name).split(' ').some(w => w.length >= 4 && body.includes(w))) v += 0.35;
        if(v > bs){ bs = v; best = g; } }));
      if(best && bs >= 0.6){ const name = best.recs[0].fields.name; best.recs.push({fields:{...nl.fields, name}, own:{...nl.own, name}, t:nl.t, kind:'card'}); }
    });
  }
  /* خطة بلا بطاقات تفصيلية (قائمة أو جدول مختصر بالبرامج): تُعامل كل قائمة برنامجًا، وتُرصد العناصر الناقصة فيه */
  P.listOnly = groups.length > 0 && !groups.some(g => g.recs.some(r => r.kind === 'card'));
  if(P.listOnly) groups.forEach(g => g.recs.forEach(r => r.kind = 'card'));
  groups.forEach(g => {
    const cards = g.recs.filter(r => r.kind === 'card');
    if(!cards.length){ P.orphans.push(g.recs[0].fields.name); return; }
    const prim = cards.slice().sort((a, b) => Object.values(b.fields).filter(Boolean).length - Object.values(a.fields).filter(Boolean).length)[0];
    const p = {...prim.fields}; const conflicts = [];
    g.recs.forEach(r => { if(r === prim) return;
      Object.entries(r.own).forEach(([f, v]) => { if(!v) return; if(!p[f]) p[f] = v;
        else if(CMP.some(c => c[0] === f) && prim.own[f] && !same(f, p[f], v) && !conflicts.some(c => c.f === f && c.b === v)) conflicts.push({f, label:CMP.find(c => c[0] === f)[1], a:p[f], b:v}); }); });
    ['name','desc','methods','from','to','audience','reqs','main','support','external','kpi','domain','standard','strategic','opGoal','mainProg','baseline','evidence','no'].forEach(f => p[f] = oclean(p[f] || ''));
    p.conflicts = conflicts; p.sources = g.recs.length;
    if(PLAN_SRC === 'ocr'){ p.name = oclean(p.name.replace(/(^|\s)[\d٠-٩]{1,3}(?=\s|$)/g, ' ')); ['opGoal','strategic','methods','main'].forEach(f => p[f] = p[f].replace(/^[-–•\s]+/, '')); p.kpi = p.kpi.replace(/(^|\s|[^\d\s])(?:96|16|36|90|94|95|9|6)(\d{1,2})[؟?"]?\s*$/, '$1 $2%').replace(/"(\d{1,3})\s*$/, '$1%').trim(); ['from','to'].forEach(f => { let v = p[f].replace(/^(من|الى|إلى)\s+/, '').replace(/\s+(ا|ى|لى|\d)$/, '');
      /* شرطة التاريخ تسقط في القراءة الضوئية (310 ← 3/10): تُعاد في الموضع الذي يعطي تاريخًا صحيحًا */
      const m = toLat(v).match(/^(\d{2,3})$/);
      if(m){ const d = m[1], ok = (a, b) => +a >= 1 && +a <= 30 && +b >= 1 && +b <= 12; const c = [[d.slice(0, 1), d.slice(1)], [d.slice(0, 2), d.slice(2)]].filter(([a, b]) => b && ok(a, b)); if(c.length === 1) v = c[0][0] + '/' + c[0][1]; }
      p[f] = v; }); }
    P.programs.push(p);
  });
  /* أسماء وردت في الجداول دون بطاقة: قد تكون بتسمية مختلفة لبرنامج موجود */
  /* ويُستبعد السطر الذي يجمع أسماء عدة برامج موجودة (قائمة البرامج تحت هدف) */
  const wordsOf = t => N(t).split(' ').filter(w => w.length >= 3).map(rasm);
  const holds = (big, small) => { const B = wordsOf(big), S = wordsOf(small); return S.length && N(big).length > N(small).length * 1.5 && S.filter(w => B.some(b => b === w || levSim(b, w) >= 0.75)).length >= Math.ceil(S.length * 0.6); };
  const partOf = (small, big) => { const S = wordsOf(small), B = wordsOf(big); return S.length >= 2 && S.every(w => B.some(b => b === w || levSim(b, w) >= 0.75)); };
  P.orphans = P.orphans.filter(n => !P.programs.some(p => nameMatch(p.name, n) || holds(n, p.name) || partOf(n, p.name)));
  /* بيانات المدرسة والرؤية والرسالة والقضايا من نصوص الملف */
  const allT = texts.filter(Boolean);
  if(!P.issues.length){ const k = allT.findIndex(t => /^القضايا/.test(N(t)) && t.length < 40);
    if(k >= 0) for(let j = k + 1; j < Math.min(allT.length, k + 14); j++){ const t = allT[j]; if(t.length > 140 || /^(مصادر|مجالات|اساليب|الاهداف|برامج|تحليل|رويتنا|رسالتنا|قيمنا|القضايا)/.test(N(t))) break; if(!P.issues.some(y => dice(y, t) > 0.9)) P.issues.push(t); } }
  if(!P.school.name) P.school.name = allT.slice(0, 30).flatMap(t => [t, ...t.split(/\s[-–—|]\s|[:：]/).map(oclean)]).find(t => t.length < 70 && /(ابتداييه|متوسطه|ثانويه|روضه|رياض|مجمع|مدرسه)/.test(N(t)) && !/(مدير|اهداف|المرحله|الخطه|اداره التعليم|بمنطقه|منطقه الرياض|وزاره|المملكه)/.test(N(t))) || '';
  const pr = allT.slice(0, 60).find(t => /^مدير[هة]? المدرسه/.test(N(t)) && t.length < 70);
  if(pr){ const m = pr.split(/[\/:]/); P.school.principal = oclean(m.length > 1 ? m.slice(1).join(' ') : pr.replace(/مدير[ةه]? المدرسة/, '')).replace(/^أ\.\s*/, ''); }
  const y = allT.map(toLat).join(' ').match(/(14\d\d)\s*هـ/); if(y) P.school.year = y[1];
  P.school.stage = detectStage(P.school.name);
  const joined = N(allT.join(' '));
  P.hasVisionLabel = /رويتنا|الرويه/.test(joined); P.hasMissionLabel = /رسالتنا|الرساله/.test(joined);
  const VAL = /(المسووليه|الاتقان|الامانه|التميز|الانضباط|المشاركه|المواطنه|التسامح|الابداع|الجوده)/g;
  /* الرؤية والرسالة والقيم: تُعرف من مضمونها لا من موضعها، لأن مربعات النص تُرسم في أي مكان من الصفحة */
  const okC = t => t.length >= 30 && t.length <= 300 && !/\d/.test(toLat(t)) && !/(المدرسه|مدرستنا|الخطه|برنامج|تحليل|الاهداف|فريق|مدير|الحمد|بسم|مرفق|نحن|سايله)/.test(N(t)) && !/^(في|من|الي|علي|عن)\s/.test(N(t)) && !/^و(?!طن)/.test(N(t));
  const boxC = [...new Set(boxTexts.map(undouble))].filter(okC);
  const cand = boxC.length >= 2 ? boxC : [...new Set(allT.map(undouble))].filter(okC);
  const vals = cand.find(t => (N(t).match(VAL) || []).length >= 3); if(vals) P.values = vals;
  const VM = /(تعليم|تعلم|متميز|رايد|ريادي|مواطن|عالميا|منافس|جيل|بييه|جوده|القيم|مهارات|محفزه|مبدع|متعلم)/g;
  const vm = cand.filter(t => t !== vals && (N(t).match(VM) || []).length >= 2);
  const MIS = /^(توفير|تقديم|بناء|تنميه|تحقيق|نسعي|تسعي|نلتزم|الارتقاء|اعداد|تهيئه|نعمل)/;
  const mis = vm.filter(t => MIS.test(N(t))).sort((a, b) => b.length - a.length)[0];
  const vis = vm.filter(t => t !== mis && !MIS.test(N(t)) && t.length <= 170).sort((a, b) => a.length - b.length)[0];
  if(P.hasVisionLabel && vis) P.vision = vis;
  if(P.hasMissionLabel && mis) P.mission = mis;
  P.issues = P.issues.map(t => t.replace(/^\s*[\d٠-٩]+\s*[-.)–]\s*/, '').trim()).filter(Boolean);
  P.programs.forEach((p, i) => p.id = 'p' + i);
  return P;
}
function pdfPageBlocks(items, shapes){
  const H = mergeSegs(shapes.H, 'y', 'x0', 'x1', 1.2), V = mergeSegs(shapes.V, 'x', 'y0', 'y1', 1.2);
  /* مكونات الجداول: خطوط أفقية ورأسية متقاطعة */
  const all = [...H.map(h => ({h})), ...V.map(v => ({v}))], par = all.map((_, i) => i);
  const find = i => par[i] === i ? i : (par[i] = find(par[i]));
  H.forEach((h, i) => V.forEach((v, j) => { if(v.x >= h.x0 - 3 && v.x <= h.x1 + 3 && h.y >= v.y0 - 3 && h.y <= v.y1 + 3) par[find(i)] = find(H.length + j); }));
  const comps = {}; all.forEach((s, i) => (comps[find(i)] ||= []).push(s));
  const tables = Object.values(comps).map(c => ({H:c.filter(s => s.h).map(s => s.h), V:c.filter(s => s.v).map(s => s.v)})).filter(t => t.H.length >= 2 && t.V.length >= 2);
  const uniq = (vals, tol) => { const s = vals.slice().sort((a, b) => b - a), o = []; s.forEach(v => { if(!o.length || Math.abs(o[o.length-1] - v) > tol) o.push(v); }); return o; };
  const used = new Set(), blocks = [];
  tables.forEach(t => {
    const Ys = uniq(t.H.map(h => h.y), 2.5), Xs = uniq(t.V.map(v => v.x), 2.5);
    const top = Ys[0], bot = Ys[Ys.length-1], R = Xs[0], L = Xs[Xs.length-1];
    const xi = x => { let b = 0, d = 1e9; Xs.forEach((X, k) => { const e = Math.abs(X - x); if(e < d){ d = e; b = k; } }); return b; };
    const rows = [];
    for(let i = 0; i + 1 < Ys.length; i++){
      const yT = Ys[i], yB = Ys[i+1]; if(yT - yB < 3) continue;
      const bnd = [...new Set(t.V.filter(v => v.y0 <= yB + 2.5 && v.y1 >= yT - 2.5).map(v => xi(v.x)))].sort((a, b) => a - b);
      if(bnd.length < 2) continue;
      const cells = [];
      for(let k = 0; k + 1 < bnd.length; k++){
        const cR = Xs[bnd[k]], cL = Xs[bnd[k+1]];
        const topLine = t.H.filter(h => Math.abs(h.y - yT) <= 2.5).reduce((s, h) => s + Math.max(0, Math.min(h.x1, cR) - Math.max(h.x0, cL)), 0);
        const cont = rows.length > 0 && topLine < (cR - cL) * 0.5;
        const fill = shapes.F.some(f => f.x0 >= cL - 2 && f.x1 <= cR + 2 && f.y0 >= yB - 2 && f.y1 <= yT + 2 && (f.x1 - f.x0) * (f.y1 - f.y0) >= (cR - cL) * (yT - yB) * 0.5);
        cells.push({g:bnd[k], span:bnd[k+1] - bnd[k], cont, fill, R:cR, L:cL, T:yT, B:yB, items:[]});
      }
      rows.push(cells);
    }
    if(!rows.length) return;
    items.forEach((it, idx) => { if(used.has(idx)) return; const cx = it.x + it.w/2, cy = it.y + it.h * 0.35;
      if(cx > R + 2 || cx < L - 2 || cy > top + 2 || cy < bot - 2) return;
      for(const r of rows) for(const c of r) if(cx <= c.R + 1 && cx >= c.L - 1 && cy <= c.T + 1 && cy >= c.B - 1){ c.items.push(it); used.add(idx); return; } });
    rows.forEach((r, ri) => r.forEach(c => { c.lines = buildLines(c.items).map(l => fixLam(l.text)).filter(Boolean); c.paras = cellParas(c.lines);
      if(c.cont && c.paras.length){ for(let up = ri - 1; up >= 0; up--){ const o = rows[up].find(x => x.g === c.g); if(o && !o.cont){ o.paras.push(...c.paras); (o.lines ||= []).push(...(c.lines || [])); o.text = o.paras.join(' / '); break; } } c.paras = []; c.lines = []; }
      c.text = c.paras.join(' / '); }));
    rows.forEach(r => r.forEach(c => { c.text = c.paras.join(' / '); delete c.items; }));
    blocks.push({t:'tbl', rows, y:top, xs:Xs});
  });
  const free = items.filter((_, i) => !used.has(i));
  buildLines(free).forEach(l => { const t = fixLam(l.text); if(t) blocks.push({t:'p', text:t, y:l.y}); });
  return blocks.sort((a, b) => b.y - a.y);
}
function itemsSp(tc){
  const out = []; let sp = false;
  tc.items.forEach(i => {
    const last = out[out.length - 1];
    if(!i.str || !i.str.trim()){ if(i.str !== undefined){ sp = true; if(last) last.spb = true; } return; }
    if(/^\s/.test(i.str) && last) last.spb = true;
    out.push({str:i.str, x:i.transform[4], y:i.transform[5], w:i.width || 0, h:Math.abs(i.height || Math.hypot(i.transform[2], i.transform[3])) || 8, sp: sp || /^\s/.test(i.str), spb:/\s$/.test(i.str)});
    sp = /\s$/.test(i.str) || !!i.hasEOL;
  });
  return out;
}
async function readPlanPdf(file){
  if(!window.pdfjsLib){ try{ await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js'); await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js'); }catch(e){} }
  if(!window.pdfjsLib) throw Object.assign(new Error('pdf.js'), {code:'nopdfjs'});
  const pdf = await pdfjsLib.getDocument({data: await file.arrayBuffer()}).promise;
  let pages = [];
  for(let n = 1; n <= pdf.numPages; n++){ const pg = await pdf.getPage(n); pages.push({items:itemsSp(await pg.getTextContent()), shapes:pdfShapes(await pg.getOperatorList())}); }
  /* ملف مصوّر (صفحات ممسوحة أو صور شرائح): تُقرأ صفحاته ضوئيًّا ثم تُعاد بناء جداوله من خطوطها المرسومة */
  const textual = pages.filter(p => p.items.length >= 15).length;
  let scanned = false;
  if(pages.reduce((a, p) => a + p.items.length, 0) < 40 || textual < pages.length * 0.3){
    try{ const ocr = await ocrPlanPages(pdf, file.name, pages); PLAN_SRC = ocr.blocks ? 'vision' : 'ocr'; if(ocr.blocks){ try{ pdf.destroy(); }catch(e){} return ocr.blocks; } pages = ocr.pages; scanned = true; }
    catch(e){ try{ pdf.destroy(); }catch(x){} if(e.code) throw e; console.warn(e); throw Object.assign(new Error('scan'), {code:'scan'}); }
  }
  try{ pdf.destroy(); }catch(e){}
  SPACE_K = scanned ? 0.22 : 0.09;
  try{
  if(scanned){ LIG_MODE = false; LAM_ON = false; }
  else {
  /* اتجاه الحروف المركبة: يُختار الأقل تشويهًا للكلمات */
  const garble = mode => { LIG_MODE = mode; return (pages.flatMap(p => buildLines(p.items).map(l => l.text)).join(' ').match(/(^|\s)(امل|اىل)|ىل(\s|$)|التمزي/g) || []).length; };
  const gT = garble(true), gF = garble(false);
  if(gT !== gF) LIG_MODE = gT < gF; else chooseLigMode(pages.map(p => p.items));
  /* حد المسافة بين الكلمات: يُختار الأقل تقطيعًا للكلمات (حروف منفردة) */
  const broken = k => { SPACE_K = k; const ws = pages.slice(0, 12).flatMap(p => buildLines(p.items).flatMap(l => l.text.split(' '))); return ws.filter(w => (/^[ء-ي]$/.test(w) && !/^[وب]$/.test(w)) || /^[ء-ي]{13,}$/.test(w)).length / Math.max(1, ws.length); };
  const best = ['f', 'b', 'n'].flatMap(m => [0.09, 0.16, 0.24, 0.34].map(k => { SP_MODE = m; return [m, k, broken(k)]; })).reduce((a, b) => b[2] < a[2] - 0.004 ? b : a);
  SP_MODE = best[0]; SPACE_K = best[1];
  const words = pages.flatMap(p => buildLines(p.items).map(l => l.text)).join(' ');
  LAM_ON = (words.match(/(^|\s)(اال|األ|اإل)/g) || []).length >= 3;
  }
  const blocks = []; let last = null;
  pages.forEach(p => {
    const bl = pdfPageBlocks(p.items, p.shapes);
    bl.forEach((b, k) => {
      /* جدول ممتد من الصفحة السابقة بالأعمدة نفسها */
      if(b.t === 'tbl' && k === 0 && last && last.t === 'tbl' && last.xs.length === b.xs.length && last.xs.every((x, i) => Math.abs(x - b.xs[i]) < 3)){
        const r0 = b.rows[0].map(c => N(c.text)).join('|'), h0 = last.rows[0].map(c => N(c.text)).join('|');
        last.rows.push(...(r0 === h0 ? b.rows.slice(1) : b.rows)); return; }
      blocks.push(b); last = b;
    });
    if(bl.length && bl[bl.length-1].t !== 'tbl') last = null;
  });
  return scanned ? cleanOcrBlocks(blocks) : blocks;
  } finally { LAM_ON = false; SPACE_K = 0.22; LIG_MODE = true; SP_MODE = 'f'; }
}
async function readPlanFile(file){
  PLAN_SRC = 'text';
  if(/\.pdf$/i.test(file.name) || file.type === 'application/pdf'){ const blocks = await readPlanPdf(file); const P = extractPlan(blocks, file.name); if(PLAN_SRC !== 'text') P.ocr = PLAN_SRC; return P; }
  if(/\.(xlsx|xlsm|xls|csv)$/i.test(file.name)) return extractPlan(await readPlanSheet(file), file.name);
  if(/\.doc$/i.test(file.name)) throw Object.assign(new Error('doc'), {code:'doc'});
  if(!/\.docx$/i.test(file.name)) throw Object.assign(new Error('type'), {code:'type'});
  if(!window.JSZip) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const f = zip.file('word/document.xml'); if(!f) throw Object.assign(new Error('nodoc'), {code:'type'});
  const doc = new DOMParser().parseFromString(await f.async('string'), 'application/xml');
  return extractPlan(docBlocks(doc), file.name);
}
function opUpload(){
  const list = OP.list.map((p, k) => { let A; try{ A = opAnalyze(p); }catch(e){ A = {total:0, level:null}; } return `<article class="lib-card reveal" style="--i:${Math.min(k,8)}">
    <div class="lib-top"><div class="ring-wrap sm">${ring(A.total, 64, 7)}<div class="ring-c"><b>${Math.round(A.total)}</b></div></div><div class="lib-t"><b title="${esc(p.school.name || '')}">${esc(p.school.name || 'خطة تشغيلية')}</b><span>${esc(p.file || '')}</span></div></div>
    <div class="lib-tags"><span>${I('clipboard',12)} خطة تشغيلية ${p.school.year ? esc(p.school.year) + 'هـ' : ''}</span>${A.level ? `<span class="lv lv-${A.level.k}">${A.level.name}</span>` : ''}${p.evalId ? `<span>${I('link',12)} مرتبطة بالتقويم</span>` : ''}</div>
    <div class="lib-nums"><span>${I('clipboard',13)} ${p.programs.length} برنامجًا</span></div>
    <div class="lib-foot"><span class="lib-date">${I('history',12)} ${hijri(p.updatedAt || p.createdAt)}</span>
      <div class="btns"><button class="btn sm primary" data-act="op-open" data-id="${p.id}">${I('eye',14)} فتح التحليل</button><button class="btn sm ${OP.confirm === p.id ? 'danger' : 'ghost'}" data-act="op-del" data-id="${p.id}" aria-label="حذف الخطة">${I('trash',14)}${OP.confirm === p.id ? ' تأكيد الحذف' : ''}</button></div></div></article>`; }).join('');
  return `<section class="hero op-hero reveal">
    <div class="hero-txt"><span class="pill">${I('clipboard',14)} نافذة تحليل الخطط التشغيلية</span>
      <h1>حلّل الخطة التشغيلية<br><em>واربطها بنتائج التقويم المدرسي</em></h1>
      <p>ارفع ملف الخطة التشغيلية (Word أو PDF نصي أو مصوّر أو Excel). يبحث النموذج في الملف عن عناصر كل برنامج — المجال والمعيار والأهداف والمؤشرات والتواريخ والمسؤولين — أيًّا كان شكل البطاقة، ويربط كل برنامج بمؤشر التقويم الذي يخدمه، ثم يقيّم الخطة وفق معايير استمارة تقييمها، ويبني واقع المدرسة (سوات)، ويقترح ما يرفع جودتها.</p>
      <ul class="hero-stats"><li>${I('gauge',18)}<b>10</b><span>معايير تقييم</span></li><li>${I('target',18)}<b>47</b><span>مؤشرًا للربط</span></li><li>${I('layers',18)}<b>4</b><span>أرباع سوات</span></li><li>${I('route',18)}<b>3</b><span>مستويات أولوية</span></li></ul></div>
    <div class="upload-card">
      <label class="drop" id="opDrop" for="opIn"><span class="drop-ic"><span class="pulse"></span>${I('upload',30)}</span><strong>اسحب ملف الخطة هنا</strong><span class="muted">أو <u>اختر من جهازك</u> · Word أو PDF (نصي أو مصوّر) أو Excel</span>
        <span class="tags"><span>${I('clipboard',13)} بطاقات البرامج</span><span>${I('layers',13)} تحليل سوات</span><span>${I('calendar',13)} جداول المتابعة</span></span>
        <input id="opIn" type="file" accept=".docx,.pdf,.xlsx,.xls,.xlsm,.csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"></label>
      ${OP.busy ? `<div class="op-busy">${I('scan',18)} <span>${esc(OP.status || 'جارٍ قراءة الخطة وتحليلها…')}</span></div>` : ''}
      ${OP.err ? `<div class="perr">${I('alert',18)}<span>${esc(OP.err)}</span></div>` : ''}
      <p class="muted small">${I('info',13)} يقرأ النموذج عناصر الخطة أيًّا كان شكلها: بطاقات برامج، أو جداول، أو قوائم. ملفات PDF المصوّرة (الممسوحة ضوئيًّا أو المحفوظة صورًا) تُقرأ ضوئيًّا وتستغرق دقيقة إلى بضع دقائق، ودقتها أقل من الملفات النصية فراجع أسماء البرامج بعد القراءة. ملفات Word القديمة (doc) تُحفظ بصيغة docx أولًا.</p>
    </div></section>
  <section class="lib reveal" style="--i:2"><div class="lib-head"><div><span class="eyebrow">${I('history',14)} ذاكرة النموذج</span><h2>الخطط المحللة <span class="count">${OP.list.length}</span></h2><p class="muted">تُحفظ كل خطة تُحلل هنا مع ربطها ببطاقة التقويم وما عدلته من ربط البرامج بالمؤشرات.</p></div></div>
    <div class="lib-grid">${OP.ready ? (list || `<div class="lib-empty">${I('history',26)}<b>لا توجد خطط محللة بعد</b><span>ارفع ملف الخطة التشغيلية لبدء التحليل.</span></div>`) : `<div class="lib-empty">${I('history',22)}<span>جارٍ التحميل…</span></div>`}</div></section>`;
}
function viewOPlan(){
  const P = S.plan; if(!P) return opUpload();
  const A = OP.A = opAnalyze(P), sc = P.school;
  const ev = A.ev, hi = A.progs.reduce((a, p) => a + p.iss.filter(x => x.sev === 'h').length, 0);
  const exportBtns = sec => HOSTED
    ? `<button class="btn sm" data-act="pdf" data-sec="${sec}">${I('download',16)} حفظ PDF</button><button class="btn sm" data-act="html" data-sec="${sec}">${I('printer',16)} ملف للطباعة</button>`
    : `<button class="btn sm" data-act="print" data-sec="${sec}">${I('printer',16)} طباعة</button><button class="btn sm" data-act="pdf" data-sec="${sec}">${I('download',16)} حفظ PDF</button>`;
  const body = {ov:opTabOv, prog:opTabProg, swot:opTabSwot, cov:opTabCov, fix:opTabFix, imp:opTabImp, model:opTabModel}[OP.tab](A);
  const cnt = {ov:A.crit.length, prog:A.progs.length, swot:Object.values(opSwot(A).Q).reduce((a, x) => a + x.length, 0), cov: A.cov.weak ? A.cov.weak.length : A.cov.stds.length, fix: A.progs.length + (A.cov.uncovered ? A.cov.uncovered.length : 0), model: A.progs.length + (A.cov.uncovered ? A.cov.uncovered.length : 0), imp: Object.values(opSuggest(A)).reduce((a, x) => a + x.length, 0)};
  return `<section class="school-band reveal">
    <div class="sb-main"><span class="pill">${I('clipboard',14)} تحليل الخطة التشغيلية ${sc.year ? esc(sc.year) + 'هـ' : ''}</span><h1>${esc(sc.name || 'الخطة التشغيلية')}</h1>
      <ul class="sb-meta">${[['user','مدير المدرسة',sc.principal],['cap','المرحلة',sc.stage],['clipboard','البرامج',A.progs.length + ' برنامجًا'],['file','الملف',P.file]].filter(x => x[2]).map(([ic,k,v]) => `<li>${I(ic,15)}<span>${k}</span><b>${esc(v)}</b></li>`).join('')}</ul>
      <div class="op-link"><label for="opEval">${I('link',15)} ربط بنتائج بطاقة التقويم</label><select id="opEval">${evalOptions(P)}</select></div>
      <div class="sb-actions"><button class="btn on-dark" data-act="${HOSTED ? 'html' : 'print'}" data-sec="op-full">${I('printer',15)} التقرير الكامل</button><button class="btn on-dark" data-act="op-home">${I('upload',15)} تحليل خطة أخرى</button></div></div>
    <div class="sb-score"><div class="ring-wrap">${ring(A.total, 170, 13, 'on-dark')}<div class="ring-c"><span class="rl">جودة الخطة</span><b>${num(A.total)}<small>%</small></b>${chip(A.level)}</div></div></div>
  </section>
  ${P.ocr === 'ocr' ? `<div class="insight reveal">${I('scan',20)}<p>قُرئت هذه الخطة <b>ضوئيًّا</b> لأن ملفها مصوّر، فقد تقع أخطاء في بعض الحروف أو الأرقام. راجع أسماء البرامج ومؤشراتها في تبويب «برامج الخطة»، وللحصول على أدق نتيجة ارفع نسخة Word أو PDF نصية من الخطة.</p></div>` : ''}
  ${P.listOnly ? `<div class="insight reveal">${I('info',20)}<p>لم تتضمن الخطة بطاقات تفصيلية للبرامج، فعُدّ كل برنامج مذكور فيها برنامجًا مستقلًّا، وظهرت عناصره الناقصة (الأهداف والمؤشرات والتواريخ والمسؤولون) نقاطَ ضعف تعالجها مقترحات التحسين.</p></div>` : ''}
  ${!ev ? `<div class="insight reveal">${I('info',20)}<p>اربط الخطة بتحليل بطاقة التقويم للمدرسة (من القائمة أعلاه) ليقارن النموذج برامجها بمؤشرات الضعف الفعلية، ويستكمل خطوط الأساس، ويضيف نتائج التقويم إلى تحليل سوات.</p></div>` : ''}
  <section class="kpis fk">${[['k-ad','clipboard','برامج الخطة',A.progs.length],['k-ex','target','مرتبطة بمؤشرات',A.progs.filter(p => p.match.conf !== 'l' || p.manual).length],ev ? ['k-st','alert','مؤشرات ضعف مغطاة',`${A.cov.nCovered}/${A.cov.weak.length}`] : ['k-st','layers','معايير مغطاة',`${A.cov.stds.filter(s => s.progs.length).length}/${A.cov.stds.length}`],['k-pr','flag','ملاحظات جوهرية',hi]].map(([c,ic,t,v],k) => `<div class="kpi ${c} reveal" style="--i:${k}"><span class="kpi-ic">${I(ic,18)}</span><b>${v}</b><span>${t}</span></div>`).join('')}</section>
  <nav class="tabs" role="tablist">${OP_TABS.map(([k,t,ic]) => `<button role="tab" aria-selected="${OP.tab===k}" class="tab ${OP.tab===k?'on':''}" data-act="op-tab" data-tab="${k}">${I(ic,17)}<span class="tt">${t}</span><span class="tn">${cnt[k]}</span></button>`).join('')}</nav>
  <section class="tab-body"><div class="tab-tools"><span class="tt-l">${I('printer',15)} طباعة «${OP_TABS.find(t => t[0] === OP.tab)[1]}» نموذجًا مستقلًا</span><div class="btns">${OP.tab === 'model' ? '' : OP.tab === 'fix' ? `<button class="btn sm primary" data-act="op-to-model">${I('layers',16)} عكسها على الخطة النموذجية</button><button class="btn sm" data-act="op-cards" data-fmt="${HOSTED ? 'pdf' : 'print'}">${I('clipboard',16)} ${HOSTED ? 'حفظ جميع البطاقات PDF' : 'طباعة جميع البطاقات'}</button>` : ''}${exportBtns('op-' + OP.tab)}</div></div>${body}</section>`;
}
async function opRun(file){
  OP.busy = true; OP.err = ''; OP.status = ''; render(false, true);
  try{
    const P = await readPlanFile(file);
    if(!P.programs.length) throw Object.assign(new Error('noprog'), {code:'noprog'});
    P.id = 'pl' + Date.now().toString(36); P.createdAt = Date.now(); P.links = {};
    P.evalId = autoLink(P);
    S.plan = P; OP.tab = 'ov'; OP.filter = 'all'; opPut(P);
    toast(`قُرئت الخطة: ${P.programs.length} برنامجًا${P.evalId ? '، ورُبطت ببطاقة التقويم للمدرسة نفسها' : ''}.`);
  }catch(e){
    console.error(e);
    OP.err = e.code === 'type' ? 'صيغة الملف غير مدعومة. ارفع الخطة بصيغة Word (docx) أو PDF أو Excel (xlsx).' : e.code === 'doc' ? 'ملفات Word القديمة (doc) لا تُقرأ مباشرة. افتح الملف في Word واحفظه بصيغة docx ثم ارفعه.' : e.code === 'noxlsx' ? 'تعذر تحميل قارئ ملفات Excel. تحقق من الاتصال بالإنترنت.' : e.code === 'scan' ? 'تعذرت قراءة صفحات الملف المصوّر. تأكد من الاتصال بالإنترنت (يُحمَّل قارئ النصوص الضوئي أول مرة) ومن وضوح الصور، أو ارفع نسخة Word من الخطة.' : e.code === 'nopdfjs' ? 'تعذر تحميل قارئ ملفات PDF. تحقق من الاتصال بالإنترنت.' : e.code === 'noprog' ? 'لم يُعثر في الملف على برامج. يبحث النموذج عن عناصر مثل «اسم البرنامج» أو «البرنامج» مع الهدف ومؤشر التحقق وتاريخ التنفيذ والمسؤول؛ فتأكد أن الخطة تتضمن هذه العناصر.' : 'تعذرت قراءة الملف. تأكد أنه ملف Word سليم.';
  }
  OP.busy = false; render(true);
}
function nfSection(pages, subject){
  const S0 = {name:subject, levels:{}, pass:{school:{}, admin:{}, kingdom:{}}, avg:{school:{}, admin:{}, kingdom:{}}, targets:{}, domains:[], passChange:null, avgChange:null};
  const all = pages.flatMap(pg => pg.lines.map(l => ({...l, pg})));
  /* 1) توزيع الطلبة على مستويات الأداء: القيم الأربع من اليمين إلى اليسار (مرتفع ← منخفض جدًّا) */
  const lv = all.find(l => /مرتفع/.test(l.n) && /متوسط/.test(l.n) && /منخفض/.test(l.n));
  if(lv){
    const segs = lv.pg.lines.filter(l => l.y > lv.y + 12 && l.y < lv.y + 85).flatMap(l => l.segs).filter(s => /\d/.test(s.text) && !/20\d\d/.test(s.text));
    const nums = segs.map(s => ({x:s.cx, y:s.y, v:nfNum(s.text)})).filter(o => o.v != null && o.v <= 100).sort((a, b) => b.x - a.x).slice(0, 4);
    /* المستوى الذي نسبته صفر لا يُرسم، فتقل القيم عن أربع: يُعرف مستوى كل قيمة من لون شريطها مطابقًا لون نقطة المفتاح */
    const F = lv.pg.shapes ? lv.pg.shapes.F : [];
    const legend = {};
    lv.segs.forEach(sg => { const n = sg.n; const k = /منخفض جدا/.test(n) ? 'vlow' : /مرتفع/.test(n) ? 'high' : /متوسط/.test(n) ? 'medium' : /منخفض/.test(n) ? 'low' : null; if(!k) return;
      const dot = F.filter(f => f.w >= 2 && f.w <= 10 && f.h <= 10 && Math.abs((f.y0 + f.y1) / 2 - (lv.y + 3)) < 9 && (f.x0 + f.x1) / 2 >= sg.x1 - 4 && (f.x0 + f.x1) / 2 <= sg.x1 + 30)
        .sort((a, b) => (a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2)[0];
      if(dot && !legend[dot.c]) legend[dot.c] = k; });
    const byColor = {};
    if(Object.keys(legend).length >= 3) nums.forEach(o => { const bar = F.filter(f => f.w > 12 && f.h > 6 && o.x >= f.x0 - 1 && o.x <= f.x1 + 1 && o.y >= f.y0 - 6 && o.y <= f.y1 + 2 && legend[f.c])
      .sort((a, b) => a.w * a.h - b.w * b.h)[0]; if(bar && byColor[legend[bar.c]] == null) byColor[legend[bar.c]] = o.v; });
    if(Object.keys(byColor).length === nums.length && nums.length){ NF_LEVELS.forEach(([k]) => S0.levels[k] = byColor[k] ?? 0); }
    else if(nums.length === 4) NF_LEVELS.forEach(([k], i) => S0.levels[k] = nums[i].v);
  }
  /* 2) مخططا نسبة الاجتياز ومتوسط الدرجة */
  const hd = all.find(l => /اجتازوا/.test(l.n) && /متوسط درجه/.test(l.n) && !/الفرعيه/.test(l.n)) || all.find(l => /اجتازوا/.test(l.n) && !/الفرعيه|معا/.test(l.n));
  const cmap = pages.cmap;
  if(hd){
    const pg = hd.pg, W = pg.w, mid = W / 2;
    hd.segs.forEach(s => { if(/^[+-]?\s*\d+(\.\d+)?\s*\*?$/.test(s.text.replace(/\s/g, '')) || /[+-]\d/.test(s.text)){ const v = nfNum(s.text); if(v == null) return; if(s.cx > mid) S0.passChange = v; else S0.avgChange = v; } });
    const yl = pg.lines.filter(l => l.y < hd.y).find(l => l.segs.filter(s => /^20\d\d$/.test(s.text.trim())).length >= 2);
    if(yl){
      const yearsR = yl.segs.filter(s => /^20\d\d$/.test(s.text.trim()) && s.cx > mid), yearsL = yl.segs.filter(s => /^20\d\d$/.test(s.text.trim()) && s.cx <= mid);
      /* خلفية القيمة الملونة: الأقرب مركزًا عند تداخل الخلفيات */
      const box = (x, y) => pg.shapes.F.filter(f => f.w >= 12 && f.w <= 45 && f.h >= 7 && f.h <= 16 && x >= f.x0 - 1 && x <= f.x1 + 1 && y >= f.y0 - 3 && y <= f.y1 + 3 && cmap && cmap[f.c])
        .sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - x, (a.y0 + a.y1) / 2 - y) - Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y))[0];
      const pts = { pass:[], avg:[] };
      pg.items.forEach(it => {
        if(it.y <= yl.y + 4 || it.y >= hd.y - 2) return;
        const t = it.str.replace(/\s/g, ''); if(!/^\d+(\.\d+)?%?$/.test(t)) return;
        const cx = it.x + it.w / 2, isPass = cx > mid, years = isPass ? yearsR : yearsL; if(!years.length) return;
        if(isPass && /%$/.test(t) === false && !/\./.test(t) && t.length < 3) return;
        const yr = years.slice().sort((a, b) => Math.abs(a.cx - cx) - Math.abs(b.cx - cx))[0];
        if(Math.abs(yr.cx - cx) > 45) return;
        const b = box(cx, it.y + it.h * 0.35);
        pts[isPass ? 'pass' : 'avg'].push({v: parseFloat(t), year: yr.text.trim(), ent: b ? cmap[b.c] : null, y: it.y, x: cx, c: b && b.c});
      });
      /* ما لم يُعرف لونه: المدرسة من مقدار التغير، والبقية بالترتيب */
      ['pass', 'avg'].forEach(k => {
        const P = pts[k], tgt = S0[k], chg = k === 'pass' ? S0.passChange : S0.avgChange;
        const left = [];
        P.forEach(p => { if(p.ent && tgt[p.ent][p.year] == null) tgt[p.ent][p.year] = p.v; else left.push(p); });
        /* قيمة واحدة متبقية لسنة ينقصها جهة واحدة: تُسند إليها */
        [...new Set(P.map(p => p.year))].forEach(y => {
          const miss = NF_ENT.map(e => e[0]).filter(e => tgt[e][y] == null), rest = left.filter(p => p.year === y && !NF_ENT.some(([e]) => tgt[e][y] === p.v));
          if(miss.length === 1 && rest.length === 1) tgt[miss[0]][y] = rest[0].v;
        });
        if(P.some(p => !p.ent)){
          const yrs = [...new Set(P.map(p => p.year))].sort();
          if(yrs.length >= 2 && chg != null){ const a = P.filter(p => p.year === yrs[yrs.length - 2]), b = P.filter(p => p.year === yrs[yrs.length - 1]);
            for(const pa of a) for(const pb of b) if(Math.abs(pb.v - pa.v - chg) < 0.06 && !tgt.school[yrs[yrs.length - 1]]){ tgt.school[pa.year] = pa.v; tgt.school[pb.year] = pb.v; } }
        }
      });
      /* المستهدفات الوطنية لنسبة الاجتياز: من نص الخط، وإن كان ناقصًا فمن موضع الخط على مقياس المخطط */
      const fit = (() => { const P = pts.pass.filter(p => p.c); const xs = [], ys = [];
        P.forEach(p => { const dot = pg.shapes.F.find(f => f.c === p.c && f.w <= 10 && f.h <= 10 && Math.abs((f.x0 + f.x1) / 2 - p.x) < 14 && Math.abs((f.y0 + f.y1) / 2 - p.y) < 22); if(dot){ xs.push(p.v); ys.push((dot.y0 + dot.y1) / 2); } });
        if(xs.length < 2) return null; const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
        const sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0); if(!sxx) return null;
        const b = sxy / sxx; return {a: my - b * mx, b}; })();
      pg.lines.filter(l => l.y > yl.y && l.y < hd.y).forEach(l => l.segs.forEach(s => {
        const m = s.text.match(/(20\d\d)\s*\*\*/); if(!m || s.cx <= mid) return;
        /* نص المستهدف يقع يسار نقاط المخطط */
        const minYear = Math.min(...yearsR.map(y => y.cx));
        const pct = pg.items.filter(o => /%/.test(o.str) && Math.abs(o.y - l.y) < 5 && o.x + o.w / 2 < minYear - 8 && o.x + o.w / 2 > mid - 40).map(o => nfNum(o.str)).find(v => v != null);
        /* موضع خط المستهدف: مركز خلفية عنوانه، وإلا أقرب خط أفقي */
        const lab = pg.items.find(o => /20\d\d\s*\*\*/.test(o.str) && Math.abs(o.y - l.y) < 6);
        const lbox = lab && pg.shapes.F.filter(f => f.w >= 15 && f.w <= 60 && f.h >= 7 && f.h <= 18 && lab.x + lab.w / 2 >= f.x0 && lab.x + lab.w / 2 <= f.x1 && lab.y + 3 >= f.y0 - 3 && lab.y + 3 <= f.y1 + 3)[0];
        const line = pg.shapes.L.filter(ln => Math.abs(ln.y - l.y) < 14 && ln.x1 > mid).sort((a, b) => Math.abs(a.y - l.y) - Math.abs(b.y - l.y))[0];
        const lineY = line ? line.y : lbox ? (lbox.y0 + lbox.y1) / 2 : null;
        const est = fit && lineY != null ? Math.round((lineY - fit.a) / fit.b) : null;
        const ok = v => v != null && v >= 10 && v <= 100;
        S0.targets[m[1]] = ok(pct) && (est == null || Math.abs(pct - est) <= 4) ? pct : ok(est) ? est : ok(pct) ? pct : null;
      }));
    }
  }
  /* 3) المجالات الفرعية: كل قيمة لعمودها بالموضع الأفقي، ولون العمود يحدد الجهة، وأقرب اسم مجال لمجموعة الأعمدة */
  const dh = all.find(l => /اجتازوا/.test(l.n) && /الفرعيه/.test(l.n));
  if(dh){
    const startPg = dh.pg.i;
    const sec = pages.filter(pg => pg.i >= startPg && pg.i <= startPg + 1);
    const vals = [], bars = [], labels = [];
    sec.forEach(pg => {
      const top = pg.i === startPg ? dh.y : Infinity;
      const legend = pg.lines.find(l => /مدرس/.test(l.n) && /مملك/.test(l.n));
      pg.items.forEach(it => { if(it.y >= top) return; if(legend && it.y < legend.y - 2) return; const t = it.str.replace(/\s/g, ''); if(/^\d+(\.\d+)?%$/.test(t) || (/^\d+(\.\d+)?$/.test(t) && pg.items.some(o => o !== it && o.str.trim() === '%' && Math.abs(o.y - it.y) < 3 && Math.abs(o.x - (it.x + it.w)) < 8)) || /^\d+\.$/.test(t)) vals.push({pg:pg.i, x:it.x, x1:it.x + it.w, y:it.y, t}); });
      /* الأعمدة تقف على خط قاعدة مشترك؛ فيُقبل العمود القصير (قيمة منخفضة) إذا وقف عليه */
      const cand = pg.shapes.F.filter(f => cmap && cmap[f.c] && f.w >= 8 && f.w <= 60 && f.h > 0.5 && (pg.i > startPg || f.y1 < dh.y));
      const tall = cand.filter(f => f.h > 14), base = {};
      tall.forEach(f => { const k = Math.round(f.y0); base[k] = (base[k] || 0) + 1; });
      const b0 = +Object.keys(base).sort((a, b) => base[b] - base[a])[0];
      cand.forEach(f => { if(f.h > 14 || (!isNaN(b0) && Math.abs(f.y0 - b0) < 3)) bars.push({...f, pg:pg.i, ent:cmap[f.c]}); });
      if(legend){ const ll = pg.lines.filter(l => l.y > legend.y && l.y < legend.y + 120 && !/مدرس.*مملك/.test(l.n) && !/اجتازوا/.test(l.n) && l.segs.some(s => /[ء-ي]{3}/.test(s.text)) && !l.segs.some(s => /\d/.test(s.text))).sort((a, b) => a.y - b.y)[0]; if(ll) ll.segs.forEach(s => labels.push({x:s.cx, text:s.text})); }
    });
    /* الأرقام المجزأة (48. و1%) تُضم */
    const nums = []; vals.sort((a, b) => a.pg - b.pg || b.y - a.y || a.x - b.x).forEach(v => {
      const prev = nums[nums.length - 1];
      if(prev && prev.pg === v.pg && Math.abs(prev.y - v.y) < 2 && v.x - prev.x1 < 3 && /\.$/.test(prev.t)){ prev.t += v.t; prev.x1 = v.x1; return; }
      nums.push({...v}); });
    nums.forEach(n => n.v = nfNum(n.t));
    if(bars.length){
      /* المخطط الممتد على صفحتين يُرسم مرتين: يُبقى عمود واحد لكل جهة وموضع */
      const seen = new Set();
      for(let k = bars.length - 1; k >= 0; k--){ const key = bars[k].ent + '|' + Math.round(bars[k].x0); if(seen.has(key)) bars.splice(k, 1); else seen.add(key); }
      bars.sort((a, b) => a.x0 - b.x0);
      const groups = []; bars.forEach(b => { const g = groups[groups.length - 1]; if(g && b.x0 - g.x1 < 6 && g.bars.length < 3){ g.bars.push(b); g.x1 = b.x1; } else groups.push({x0:b.x0, x1:b.x1, bars:[b]}); });
      groups.forEach(g => {
        const cx = (g.x0 + g.x1) / 2, lab = labels.slice().sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
        const d = {name: lab ? nfDomainName(lab.text, subject) : '', school:null, admin:null, kingdom:null};
        g.bars.forEach(b => { const n = nums.filter(n => n.v != null && (n.x + n.x1) / 2 >= b.x0 - 2 && (n.x + n.x1) / 2 <= b.x1 + 2).sort((p, q) => Math.abs(p.y - b.y1) - Math.abs(q.y - b.y1))[0]; if(n) d[b.ent] = n.v; });
        if(d.name && d.school != null) S0.domains.push(d);
      });
    }
  }
  return S0;
}

function nfAnalyzeCard(c){
  const subjects = c.subjects.map(s => {
    /* المقارنة بالسنة نفسها: قيمة الإدارة أو المملكة لسنة أخرى لا تُقارن بقيمة المدرسة */
    const sameY = (o, ref) => ref ? (o && o[ref.y] != null ? {y:ref.y, v:o[ref.y], py:ref.py, pv:ref.py != null && o[ref.py] != null ? o[ref.py] : null} : null) : nfLast(o);
    const ps = nfLast(s.pass.school), pa = sameY(s.pass.admin, ps), pk = sameY(s.pass.kingdom, ps);
    const as = nfLast(s.avg.school), aa = sameY(s.avg.admin, as), ak = sameY(s.avg.kingdom, as);
    const tgt = ps ? (s.targets[ps.y] ?? null) : null;
    const doms = s.domains.map(d => { const gap = d.admin != null ? nfR(d.school - d.admin) : null, gapK = d.kingdom != null ? nfR(d.school - d.kingdom) : null; return {...d, subject:s.name, gap, gapK, st:nfStatus(gap ?? gapK)}; });
    const vsK = ps && pk ? nfR(ps.v - pk.v) : null, vsA = ps && pa ? nfR(ps.v - pa.v) : null, vsT = ps && tgt != null ? nfR(ps.v - tgt) : null;
    /* إن لم تتوفر نسبة اجتياز الإدارة أو المملكة (مخفية في البطاقة المصوّرة) يُحكم بمتوسط الدرجة */
    const avK = as && ak ? nfR(as.v - ak.v) : as && aa ? nfR(as.v - aa.v) : null;
    return {...s, ps, pa, pk, as, aa, ak, tgt, vsK, vsA, vsT, doms, st:nfStatus(vsK ?? vsA ?? avK)};
  });
  const doms = subjects.flatMap(s => s.doms);
  const weak = doms.filter(d => (d.gap ?? d.gapK)!=null && (d.gap ?? d.gapK) < 0).sort((a, b) => (a.gap ?? a.gapK) - (b.gap ?? b.gapK));
  const strong = doms.filter(d => (d.gap ?? d.gapK)!=null && (d.gap ?? d.gapK) >= 0).sort((a, b) => (b.gap ?? b.gapK) - (a.gap ?? a.gapK));
  const ov = c.overall ? nfLast(c.overall.values) : null;
  return {card:c, subjects, doms, weak, strong, pri:weak.slice(0, 3), ov, part: c.total && c.tested != null ? Math.round(c.tested / c.total * 1000) / 10 : null};
}
async function nfRun(files){
  NF.busy = true; NF.err = ''; NF.status = ''; render(false, true);
  const cards = [], fails = [];
  for(const f of files){
    try{ const c = await readNafsPdf(f); if(!c.subjects.length) throw Object.assign(new Error('nosub'), {code:'notnafs'}); cards.push(c); }
    catch(e){ console.error(e); fails.push(f.name + (e.code === 'scan' ? ' (تعذرت القراءة الضوئية للصور)' : e.code === 'notnafs' ? ' (ليست بطاقة نافس)' : '')); }
  }
  if(cards.length){
    /* البطاقات تُجمع حسب المدرسة؛ وبطاقة الصف نفسه تحل محل القديمة */
    const key = c => c.school.ministry || N(c.school.name || '');
    const groups = {}; cards.forEach(c => (groups[key(c)] ||= []).push(c));
    let first = null;
    Object.values(groups).forEach(cs => {
      let N0 = (S.nafs && key(S.nafs) === key(cs[0])) ? S.nafs : NF.list.find(x => key(x) === key(cs[0]));
      N0 = N0 ? JSON.parse(JSON.stringify(N0)) : {id:'nf' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), createdAt:Date.now(), cards:[], school:{...cs[0].school}};
      cs.forEach(c => { const k = N0.cards.findIndex(x => N(x.grade) === N(c.grade)); if(k >= 0) N0.cards[k] = c; else N0.cards.push(c); });
      N0.cards.sort((a, b) => N(a.grade).localeCompare(N(b.grade)));
      N0.school = {...N0.school, ...cs[0].school}; N0.year = cs[0].year;
      if(!N0.evalId) N0.evalId = nfAutoLink(N0);
      nfPut(N0); if(!first) first = N0;
    });
    S.nafs = first; NF.grade = 0; NF.tab = 'ov'; NF.subj = 0;
    toast(`قُرئت ${cards.length} بطاقة نافس${fails.length ? `، وتعذرت قراءة ${fails.length}` : ''}.`);
  }
  if(fails.length) NF.err = 'تعذرت قراءة: ' + fails.join('، ') + '. تأكد أن الملف بطاقة نافس كما تُنزل من منصة تميز، وأن الاتصال بالإنترنت متاح عند قراءة البطاقات المصوّرة أول مرة.';
  NF.busy = false; render(true);
}
function nfUpload(){
  const list = NF.list.map((n, k) => `<article class="lib-card reveal" style="--i:${Math.min(k,8)}">
    <div class="lib-top"><span class="nf-lib-ic">${I('chart',22)}</span><div class="lib-t"><b title="${esc(n.school.name || '')}">${esc(n.school.name || 'مدرسة')}</b><span>${esc([n.school.ministry, n.school.admin].filter(Boolean).join(' · '))}</span></div></div>
    <div class="lib-tags">${n.cards.map(c => `<span>${I('cap',12)} ${esc(c.grade)}</span>`).join('')}<span>${I('calendar',12)} ${esc(nfYearLabel(n.year))}</span></div>
    <div class="lib-foot"><span class="lib-date">${I('history',12)} ${hijri(n.updatedAt || n.createdAt)}</span>
      <div class="btns"><button class="btn sm primary" data-act="nf-open" data-id="${n.id}">${I('eye',14)} فتح التحليل</button><button class="btn sm ${NF.confirm === n.id ? 'danger' : 'ghost'}" data-act="nf-del" data-id="${n.id}" aria-label="حذف التحليل">${I('trash',14)}${NF.confirm === n.id ? ' تأكيد الحذف' : ''}</button></div></div></article>`).join('');
  return `<section class="hero nf-hero reveal">
    <div class="hero-txt"><span class="pill">${I('chart',14)} نافذة تحليل نتائج نافس</span>
      <h1>حلّل بطاقات نافس<br><em>واربطها بنتائج التقويم وخطة المدرسة</em></h1>
      <p>ارفع بطاقة نافس لصف أو أكثر كما نزّلتها من منصة تميز. يقرأ النموذج نسب اجتياز الحد الأدنى للإتقان ومتوسطات الدرجات ومستويات الأداء والمجالات الفرعية، ويقارنها بإدارة التعليم والمملكة والمستهدفات الوطنية، ثم يحدد الأولويات ويبني خطة معالجة.</p>
      <ul class="hero-stats"><li>${I('cap',18)}<b>3</b><span>صفوف</span></li><li>${I('listCheck',18)}<b>3</b><span>مواد</span></li><li>${I('layers',18)}<b>9</b><span>مجالات فرعية</span></li><li>${I('target',18)}<b>3</b><span>جهات مقارنة</span></li></ul></div>
    <div class="upload-card">
      <label class="drop" id="nfDrop" for="nfIn"><span class="drop-ic"><span class="pulse"></span>${I('upload',30)}</span><strong>اسحب بطاقات نافس هنا</strong><span class="muted">أو <u>اختر من جهازك</u> · PDF · بطاقة أو أكثر</span>
        <span class="tags"><span>${I('cap',13)} الثالث والسادس الابتدائي</span><span>${I('cap',13)} الثالث المتوسط</span></span>
        <input id="nfIn" type="file" accept="application/pdf,.pdf" multiple></label>
      ${NF.busy ? `<div class="op-busy">${I('scan',18)} <span>${esc(NF.status || 'جارٍ قراءة البطاقات وتحليلها…')}</span></div>` : ''}
      ${NF.err ? `<div class="perr">${I('alert',18)}<span>${esc(NF.err)}</span></div>` : ''}
      <p class="muted small">${I('info',13)} بطاقات الصفوف المختلفة للمدرسة نفسها تُجمع في تحليل واحد، ويُربط التحليل تلقائيًّا بتحليل بطاقة التقويم المحفوظ للمدرسة. البطاقات المصوّرة (صور الصفحات) تُقرأ ضوئيًّا في دقيقة تقريبًا، والقيم المخفية تحت غيرها في المخطط تبقى فارغة.</p>
    </div></section>
  <section class="lib reveal" style="--i:2"><div class="lib-head"><div><span class="eyebrow">${I('history',14)} ذاكرة النموذج</span><h2>تحليلات نافس المحفوظة <span class="count">${NF.list.length}</span></h2><p class="muted">يُحفظ كل تحليل هنا محليًّا في هذا المتصفح لتعود إليه متى شئت.</p></div></div>
    <div class="lib-grid">${NF.ready ? (list || `<div class="lib-empty">${I('history',26)}<b>لا توجد تحليلات نافس بعد</b><span>ارفع بطاقة نافس لبدء التحليل.</span></div>`) : `<div class="lib-empty">${I('history',22)}<span>جارٍ التحميل…</span></div>`}</div></section>`;
}
function viewNafs(){
  const N0 = S.nafs; if(!N0) return nfUpload();
  NF.grade = Math.min(NF.grade, N0.cards.length - 1);
  const A = NF.A = nfAnalyzeCard(N0.cards[NF.grade]), c = A.card, sc = N0.school;
  const exportBtns = sec => HOSTED
    ? `<button class="btn sm" data-act="pdf" data-sec="${sec}">${I('download',16)} حفظ PDF</button><button class="btn sm" data-act="html" data-sec="${sec}">${I('printer',16)} ملف للطباعة</button>`
    : `<button class="btn sm" data-act="print" data-sec="${sec}">${I('printer',16)} طباعة</button><button class="btn sm" data-act="pdf" data-sec="${sec}">${I('download',16)} حفظ PDF</button>`;
  const body = {ov:nfTabOv, dom:nfTabDom, sw:nfTabSw, plan:nfTabPlan, link:nfTabLink}[NF.tab](A, N0);
  const urgent = A.doms.filter(d => d.st.k === 'pr').length, aboveK = A.subjects.filter(s => s.vsK != null && s.vsK >= 0).length;
  return `${(c.readingWarnings||[]).length?`<div class="insight reveal"><p>ملاحظات القراءة: ${c.readingWarnings.map(x=>esc(x)).join(" • ")}</p></div>`:""}<section class="school-band reveal">
    <div class="sb-main"><span class="pill">${I('chart',14)} تحليل نتائج نافس ${N0.year ? esc(nfYearLabel(N0.year)) : ''}</span><h1>${esc(sc.name || 'المدرسة')}</h1>
      <ul class="sb-meta">${[['hash','الرقم الوزاري',sc.ministry],['pin','إدارة التعليم',sc.admin],['cap','المرحلة',sc.stage],['users','الجنس',sc.gender]].filter(x => x[2]).map(([ic,k,v]) => `<li>${I(ic,15)}<span>${k}</span><b>${esc(v)}</b></li>`).join('')}</ul>
      <div class="op-link"><label for="nfEval">${I('link',15)} ربط بنتائج بطاقة التقويم</label><select id="nfEval">${nfEvalOptions(N0)}</select></div>
      <div class="sb-actions"><button class="btn on-dark" data-act="${HOSTED ? 'html' : 'print'}" data-sec="nf-full">${I('printer',15)} التقرير الكامل</button><label class="btn on-dark" for="nfAdd">${I('plus',15)} إضافة بطاقة صف آخر<input id="nfAdd" type="file" accept="application/pdf,.pdf" multiple hidden></label><button class="btn on-dark" data-act="nafs-home">${I('upload',15)} مدرسة أخرى</button></div></div>
    <div class="sb-score"><div class="ring-wrap">${ring(A.ov ? A.ov.v : 0, 170, 13, 'on-dark')}<div class="ring-c"><span class="rl">اجتياز جميع المجالات</span><b>${A.ov ? num(A.ov.v) : '—'}<small>%</small></b>${A.ov && A.ov.pv != null ? `<span class="nf-chg ${A.ov.v >= A.ov.pv ? 'up' : 'down'}">${A.ov.v >= A.ov.pv ? '▲' : '▼'} ${fmt(Math.abs(nfR(A.ov.v - A.ov.pv)))} عن ${A.ov.py}</span>` : ''}</div></div></div>
  </section>
  ${N0.cards.length > 1 ? `<div class="fchips nf-grades" role="group" aria-label="الصف">${N0.cards.map((g, k) => `<button class="fchip ${k === NF.grade ? 'on' : ''}" data-act="nf-grade" data-k="${k}">${I('cap',14)} ${esc(g.grade)}<span>${g.subjects.length}</span></button>`).join('')}</div>` : ''}
  ${c.ocr ? `<div class="insight reveal">${I('scan',20)}<p>هذه البطاقة <b>مصوّرة</b> فقُرئت ضوئيًّا من صور المخططات. القيم المخفية تحت قيم أخرى في المخطط لا تظهر في الصورة فتبقى «—»، وما استُنتج منها (من مقدار التغير أو من موضع نقطته على المخطط) معدود تقديرًا. راجع الأرقام مع البطاقة الأصلية قبل اعتماد التحليل.</p></div>` : ''}
  <section class="kpis fk">${[['k-ad','users','نسبة المختبرين',A.part != null ? A.part + '%' : '—', c.tested != null ? `${c.tested} من ${c.total}` : ''],['k-ex','award','مواد فوق مستوى المملكة',A.subjects.some(s => s.vsK != null) ? `${aboveK}/${A.subjects.filter(s => s.vsK != null).length}` : '—',''],['k-st','alert','مجالات دون إدارة التعليم',A.weak.length,''],['k-pr','flag','أولويات عاجلة',urgent,'']].map(([cl,ic,t,v,s],k) => `<div class="kpi ${cl} reveal" style="--i:${k}"><span class="kpi-ic">${I(ic,18)}</span><b>${v}</b><span>${t}${s ? ` · ${s}` : ''}</span></div>`).join('')}</section>
  <nav class="tabs" role="tablist">${NF_TABS.map(([k,t,ic]) => `<button role="tab" aria-selected="${NF.tab===k}" class="tab ${NF.tab===k?'on':''}" data-act="nf-tab" data-tab="${k}">${I(ic,17)}<span class="tt">${t}</span></button>`).join('')}</nav>
  <section class="tab-body"><div class="tab-tools"><span class="tt-l">${I('printer',15)} طباعة «${NF_TABS.find(t => t[0] === NF.tab)[1]}» نموذجًا مستقلًا</span><div class="btns">${exportBtns('nf-' + NF.tab)}</div></div>${body}</section>`;
}
function overallOf(pg, pcts){
  const txt = nrm(pg.lines.map(l=>l.text).join(' '));
  if(!/الاداء العام|ملخص نتائج|اداء المدرسه العام|التقدم/.test(txt)) return null;
  const strong = pcts.filter(p => !p.weak);
  const lab = pg.lines.find(l => /^(التقدم|الاداء العام للمدرسه|النتيجه العامه|الاداء العام)$/.test(nrm(l.text).replace(/[\d.%]+/g,'').trim()) || /(^| )التقدم( |$)/.test(nrm(l.text)));
  if(lab){ const same = strong.filter(p => Math.abs(p.y - lab.y) < Math.max(10, p.h * 1.5)); if(same.length) return same[0].v; }
  const head = pg.lines.find(l => /الاداء العام|ملخص نتائج|اداء المدرسه العام/.test(nrm(l.text)));
  const below = strong.filter(p => !head || p.y < head.y).sort((a,b)=>b.y-a.y);
  return below.length ? below[0].v : null;
}
function checkOverall(acc){
  const ds = Object.values(acc.domains || {}).filter(v => v != null && !isNaN(v)); if(ds.length < 3) return;
  const mean = ds.reduce((a, b) => a + b, 0) / ds.length;
  const L = acc.levelName ? LV.findIndex(l => l.name === acc.levelName) : -1;
  const lo = L >= 0 ? LV[L].min : -Infinity, hi = L > 0 ? LV[L - 1].min : Infinity;
  const ok = v => v != null && !isNaN(v) && v >= lo && v < hi && Math.abs(v - mean) <= 3;
  if(ok(acc.overall)) return;
  if(acc.overallSrc !== 'ocr' && acc.overall != null && Math.abs(acc.overall - mean) <= 6 && (L < 0 || (acc.overall >= lo && acc.overall < hi))) return;
  const C = {'0':'869','1':'74','2':'7','3':'85','4':'91','5':'63','6':'58','7':'19','8':'963','9':'748'};
  const str = acc.overall == null ? '' : String(acc.overall), cands = [];
  for(let i = 0; i < str.length; i++) (C[str[i]] || '').split('').forEach(r => cands.push(parseFloat(str.slice(0, i) + r + str.slice(i + 1))));
  const c = cands.filter(ok).sort((a, b) => Math.abs(a - mean) - Math.abs(b - mean))[0];
  const was = acc.overall;
  acc.overall = c != null ? c : Math.round(mean * 100) / 100;
  if(was !== acc.overall) logLine(`صُححت النسبة العامة المقروءة (${was ?? '—'}%) إلى ${fmt(acc.overall)}% لتوافق نسب المجالات${acc.levelName ? ' ومستوى «' + acc.levelName + '» المطبوع في البطاقة' : ''}.`, 'warn');
}
function stdBarsFromPage(p){
  if(!p.shapes || !p.lines) return null;
  const head = p.lines.find(l => isDomainName(l.text) && l.text.length < 30);
  if(!head) return null;
  const d = domainNoOf(head.text);
  const vals = p.items.map(it => ({it, v: /^\s*\d{1,3}(?:\.\d+)?\s*%\s*$/.test(it.str) ? parseFloat(it.str) : null})).filter(o => o.v != null && o.v <= 100);
  const cand = p.shapes.F.filter(f => f.w >= 8 && f.w <= 45 && f.h > 3 && f.c !== '255,255,255');
  /* الأعمدة: لكل قيمة عمود تحتها مباشرة، وكل الأعمدة على خط قاعدة واحد */
  const pairs = vals.map(o => { const cx = o.it.x + o.it.w / 2; const b = cand.filter(f => cx >= f.x0 - 3 && cx <= f.x1 + 3 && o.it.y >= f.y1 - 2 && o.it.y - f.y1 < 22).sort((a, b) => (o.it.y - a.y1) - (o.it.y - b.y1))[0]; return b ? {v:o.v, b} : null; }).filter(Boolean);
  if(pairs.length < 1) return null;
  const base = {}; pairs.forEach(x => { const k = Math.round(x.b.y0); base[k] = (base[k] || 0) + 1; });
  const b0 = +Object.keys(base).sort((a, b) => base[b] - base[a])[0];
  const bars = pairs.filter(x => Math.abs(x.b.y0 - b0) < 3).sort((a, b) => a.b.x0 - b.b.x0);
  const keys = Object.keys(STANDARDS).filter(k => k.startsWith(d + '-'));
  /* إن كُتب اسم المعيار تحت عموده فالربط بالاسم (يصلح للمخطط من اليمين أو من اليسار) */
  const named = bars.map(x => { const cx = (x.b.x0 + x.b.x1) / 2;
    const txt = p.lines.filter(l => l.y < x.b.y0 && x.b.y0 - l.y < 60).flatMap(l => l.segs).filter(s => Math.abs(s.cx - cx) < 45).map(s => s.text).join(' ');
    return txt ? stdKeyByName(txt, d) : null; });
  if(named.every(Boolean) && new Set(named).size === named.length) return {d, std: bars.map((x, i) => [named[i], x.v])};
  /* وإلا فترتيب الأعمدة من اليسار هو ترتيب المعايير في مفتاح الرسم */
  if(bars.length !== keys.length && !(d === 3 && bars.length === 1)) return null;
  return {d, std: bars.map((x, i) => [keys[i], x.v])};
}
function stdKeyByName(txt, d){
  const t = nrm(txt); if(t.length < 4) return null;
  const best = STD_NAMES.filter(([k]) => !d || k.startsWith(d + '-')).map(([k, n]) => [k, Math.max(dice(t, n), nrm(n).includes(t) && t.length > 6 ? 0.8 : 0)]).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= 0.5 ? best[0] : null;
}
function ocrCharts(words){
  const W = (words || []).map(w => ({t:String(w.text || '').trim(), x0:w.bbox.x0, x1:w.bbox.x1, y0:w.bbox.y0, y1:w.bbox.y1})).filter(w => w.t)
    .map(w => ({...w, cx:(w.x0 + w.x1) / 2, cy:(w.y0 + w.y1) / 2, h:Math.max(8, w.y1 - w.y0)}));
  const lat = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٪/g, '%');
  /* القيم: «98.25%» أو «98.25» يليها «%» */
  const vals = [];
  W.forEach((w, i) => { const t = lat(w.t); let m = t.match(/^%?(\d{1,3}(?:[.,]\d{1,2})?)%$|^%(\d{1,3}(?:[.,]\d{1,2})?)$/);
    if(!m && /^\d{1,3}(?:[.,]\d{1,2})?$/.test(t)){ const nx = W.find(o => o !== w && /^[%٪]$/.test(o.t) && Math.abs(o.cy - w.cy) < w.h * 0.6 && Math.abs(o.x0 - w.x1) < w.h * 1.5 || /^[%٪]$/.test(o.t) && Math.abs(o.cy - w.cy) < w.h * 0.6 && Math.abs(w.x0 - o.x1) < w.h * 1.5); if(nx) m = [t, t]; }
    if(!m) return; const v = parseFloat(String(m[1] || m[2]).replace(',', '.')); if(v >= 0 && v <= 100) vals.push({...w, v}); });
  const out = {overall:null, levelBox:null, domains:{}, std:{}, missing:[]};
  const sameRow = (a, b) => Math.abs(a.cy - b.cy) < Math.max(a.h, b.h) * 0.9;
  const rowHas = (re1, re2) => W.some(w => re1.test(w.t) && W.some(o => re2.test(o.t) && sameRow(o, w)));
  /* الأداء العام: قيمة في سطر اسم المستوى؛ وإن لم تُقرأ (نص أبيض على خلفية ملونة) يُعاد موضعها لقراءة الأرقام */
  if(rowHas(/الاداء|الأداء/, /العام/)){
    const lvw = W.filter(w => LV.some(l => nrm(l.name) === nrm(w.t)));
    for(const l of lvw){ if(!out.levelName) out.levelName = LV.find(L => nrm(L.name) === nrm(l.t)).name; const v = vals.filter(x => sameRow(x, l)).sort((a, b) => Math.abs(a.cx - l.cx) - Math.abs(b.cx - l.cx))[0];
      if(v){ out.overall = v.v; v.used = true; break; } if(!out.levelBox) out.levelBox = {x0:l.x0, x1:l.x1, y0:l.y0, y1:l.y1}; }
    /* إن لم يُقرأ اسم المستوى: الشريط بين عنوان «الأداء العام» وعنوان «أداء المدرسة وفق المجالات» */
    if(out.overall == null && !out.levelBox){
      const hd = W.find(w => /الاداء|الأداء/.test(w.t) && W.some(o => /العام/.test(o.t) && sameRow(o, w)));
      const nx = hd && W.filter(w => /وفق|وفـق/.test(w.t) && w.cy > hd.cy).sort((a, b) => a.cy - b.cy)[0];
      if(hd && nx){ const Y0 = hd.y1 + hd.h * 2, Y1 = nx.y0 - hd.h * 0.5; if(Y1 > Y0) out.pillBand = {y0:Y0, y1:Y1}; }
    }
  }
  /* نوع المخططات في الصفحة من عنوانها: «وفق المجالات» أو «وفق المعايير» */
  const mode = rowHas(/وفق|وفـق/, /عايير|معاي|عاير/) ? 's' : rowHas(/وفق|وفـق/, /جالات|مجال/) ? 'd' : null;
  if(!mode) return out;
  const heads = W.filter(w => /[ء-ي]/.test(w.t));
  /* صفوف القيم: قيم كل مخطط على ارتفاع متقارب */
  const free = vals.filter(v => !v.used).sort((a, b) => a.cy - b.cy), clusters = [];
  free.forEach(v => { const c = clusters.find(c => Math.abs(c.y - v.cy) < v.h * 3); c ? (c.vals.push(v), c.y = (c.y + v.cy) / 2) : clusters.push({y:v.cy, h:v.h, vals:[v]}); });
  clusters.forEach(c => {
    const maxY = Math.max(...c.vals.map(v => v.cy));
    /* سطر الأسماء: أول صف عربي تحت القيم */
    const below = heads.filter(w => w.cy > maxY + c.h && w.cy < maxY + c.h * 45).sort((a, b) => a.cy - b.cy);
    if(!below.length) return;
    const y0 = below[0].cy, row = below.filter(w => w.cy < y0 + below[0].h * 2.6).sort((a, b) => b.cx - a.cx);
    /* تقسيم السطر إلى أسماء بحسب الفراغات بين الكلمات */
    const groups = []; row.forEach(w => { const g = groups.find(g => Math.abs(g.cx - w.cx) < c.h * 5.5); g ? (g.ws.push(w), g.cx = g.ws.reduce((s, x) => s + x.cx, 0) / g.ws.length) : groups.push({cx:w.cx, ws:[w]}); });
    /* عناوين المجالات فوق المخطط: قد يتجاور مخططان، فلكل عنوان موضعه الأفقي */
    const titles = [];
    if(mode === 's'){
      const hs = heads.filter(w => w.cy < c.y - c.h).sort((a, b) => b.cy - a.cy);
      for(const h of hs){
        const rowW = heads.filter(o => sameRow(o, h)).sort((a, b) => b.cx - a.cx), phr = [];
        rowW.forEach(o => { const p = phr[phr.length - 1]; if(p && p.x0 - o.x1 < o.h * 2.5){ p.ws.push(o); p.x0 = Math.min(p.x0, o.x0); } else phr.push({ws:[o], x0:o.x0, x1:o.x1}); });
        phr.forEach(p => { const t = p.ws.map(o => o.t).join(' '); const dn = Object.entries(DOMAINS).map(([k, n]) => [+k, dice(t, n)]).sort((a, b) => b[1] - a[1])[0]; if(dn && dn[1] >= 0.5) titles.push({d:dn[0], x1:p.x1, cy:h.cy}); });
        if(titles.length) break;
      }
    }
    /* عنوان كل اسم: أقرب عنوان يقع عند الطرف الأيمن لمخططه */
    const dOf = cx => { const t = titles.filter(t => t.x1 >= cx - 30).sort((a, b) => (a.x1 - cx) - (b.x1 - cx))[0] || titles[0]; return t ? t.d : null; };
    groups.forEach(g => {
      const d = dOf(g.cx);
      const txt = g.ws.sort((a, b) => a.cy - b.cy || b.cx - a.cx).map(w => w.t).join(' ');
      let key = null;
      if(mode === 'd'){ const dn = Object.entries(DOMAINS).map(([k, n]) => [+k, dice(txt, n)]).sort((a, b) => b[1] - a[1])[0]; if(dn && dn[1] >= 0.4) key = dn[0]; }
      else key = stdKeyByName(txt, d) || stdKeyByName(txt);
      if(key == null) return;
      const v = c.vals.filter(v => Math.abs(v.cx - g.cx) < c.h * 6).sort((a, b) => Math.abs(a.cx - g.cx) - Math.abs(b.cx - g.cx))[0];
      const tgt = mode === 'd' ? out.domains : out.std;
      if(v && tgt[key] == null){ tgt[key] = v.v; v.used = true; }
      else if(!v) out.missing.push({kind:mode, key, x:g.cx, y:c.y, h:c.h});
    });
  });
  return out;
}
function scoreBoxes(canvas){
  const W = canvas.width, H = canvas.height, w = Math.round(W * 0.3);
  const d = canvas.getContext('2d').getImageData(0, 0, w, H).data, rows = new Uint16Array(H);
  for(let y = 0; y < H; y++){ let n = 0; for(let x = 0; x < w; x += 2){ const i = (y * w + x) * 4, s = Math.max(d[i], d[i+1], d[i+2]) - Math.min(d[i], d[i+1], d[i+2]); if(s > 70) n++; } rows[y] = n; }
  const min = W * 0.04 / 2, out = []; let y0 = -1, gap = 0;
  for(let y = 0; y <= H; y++){
    const on = y < H && rows[y] >= min;
    if(on){ if(y0 < 0) y0 = y; gap = 0; }
    else if(y0 >= 0 && (++gap > 3 || y === H)){ const y1 = y - gap; const h = y1 - y0; if(h >= H * 0.025 && h <= H * 0.12) out.push({y0, y1}); y0 = -1; gap = 0; }
  }
  return out;
}
function inferCodes(seq, found, school){
  if(!seq.length || !seq.some(r => !r.code)) return 0;
  const cat = CATALOGS[catalogKey(school || {}, Object.keys(found))]; if(!cat) return 0;
  const order = Object.keys(cat).sort((a, b) => { const p = a.split('-').map(Number), q = b.split('-').map(Number); for(let i = 0; i < 4; i++) if(p[i] !== q[i]) return p[i] - q[i]; return 0; });
  let n = 0;
  for(let i = 0; i < seq.length; i++){
    if(seq[i].code) continue;
    let j = i; while(j < seq.length && !seq[j].code) j++;
    const prev = i > 0 ? seq[i - 1].code : null, next = j < seq.length ? seq[j].code : null;
    const a = prev ? order.indexOf(prev) : -1, b = next ? order.indexOf(next) : order.length;
    if(a >= -1 && b >= 0 && b > a){
      const between = order.slice(a + 1, b).filter(c => !found[c]);
      if(between.length === j - i) between.forEach((c, k) => { const r = seq[i + k]; r.code = c; if(r.score != null){ found[c] = {code:c, score:r.score, domainName:''}; n++; } });
    }
    i = j - 1;
  }
  return n;
}
function findPill(canvas, band){
  const y0 = Math.max(0, Math.round(band.y0)), y1 = Math.min(canvas.height, Math.round(band.y1)), w = Math.round(canvas.width * 0.35);
  if(y1 - y0 < 8) return null;
  const d = canvas.getContext('2d').getImageData(0, y0, w, y1 - y0).data; let mny = 1e9, mxy = -1, n = 0;
  for(let y = 0; y < y1 - y0; y += 2) for(let x = 0; x < w; x += 2){ const i = (y * w + x) * 4, s = Math.max(d[i], d[i+1], d[i+2]) - Math.min(d[i], d[i+1], d[i+2]); if(s > 70){ n++; mny = Math.min(mny, y); mxy = Math.max(mxy, y); } }
  if(n < 150) return null;
  const cy = y0 + (mny + mxy) / 2;
  return {y0: cy - 10, y1: cy + 10};
}
async function readRegion(digits, canvas, x0, y0, x1, y1){
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(canvas.width, Math.round(x1)); y1 = Math.min(canvas.height, Math.round(y1));
  if(x1 - x0 < 10 || y1 - y0 < 10) return null;
  const k = 2.5, c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * k); c.height = Math.round((y1 - y0) * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for(let i = 0; i < d.length; i += 4){ const lum = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2], sat = Math.max(d[i], d[i+1], d[i+2]) - Math.min(d[i], d[i+1], d[i+2]); const v = lum < 140 && sat < 90 ? 0 : 255; d[i] = d[i+1] = d[i+2] = v; }
  g.putImageData(im, 0, 0);
  try{ const {data} = await digits.recognize(c); freeCanvas(c);
    const m = (data.text || '').replace(/\s+/g, ' ').match(/\d{1,3}(?:\.\d{1,2})?\s*%/) || (data.text || '').match(/\d{1,3}\.\d{1,2}/);
    const v = m ? parseFloat(m[0]) : null; return v != null && v <= 100 ? v : null; }catch(e){ return null; }
}
function swotKind(t){
  const n = N(t); if(!n || n.length > 16) return null;
  for(const [k, l] of SWOT_LAB) if(n === l || n.startsWith(l)) return k;
  if(PLAN_SRC === 'ocr') for(const [k, l] of SWOT_LAB) if(levSim(rasm(n), rasm(l)) >= 0.75) return k;
  return null;
}
function parseSwotPairs(rows){
  const out = {S:[], W:[], O:[], T:[]}, empty = [];
  rows.forEach(r => { const cs = r.filter(c => !c.cont || c.text);
    cs.forEach((c, k) => { const nx = cs[k + 1]; if(!nx || !nx.text || swotKind(nx.text)) return; const kd = swotKind(c.text);
      if(kd) out[kd].push(...swotItems(nx)); else if(!N(c.text) && cs.some(x => swotKind(x.text))) empty.push(nx); }); });
  const miss = ['S','W','O','T'].filter(k => !out[k].length);
  if(miss.length === 1 && empty.length === 1) out[miss[0]].push(...swotItems(empty[0]));
  return out;
}
function levSim(a, b){
  if(a === b) return 1; const m = a.length, n = b.length; if(!m || !n) return 0;
  let prev = Array.from({length:n + 1}, (_, j) => j);
  for(let i = 1; i <= m; i++){ const cur = [i]; for(let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); prev = cur; }
  return 1 - prev[n] / Math.max(m, n);
}
function visionBlocks(j){
  const out = [];
  (j && Array.isArray(j.pages) ? j.pages : []).forEach(pg => (pg && Array.isArray(pg.blocks) ? pg.blocks : []).forEach(b => {
    if(!b) return;
    if(b.type === 'table' && Array.isArray(b.rows)){
      const rows = b.rows.map(r => { let g = 0; return (Array.isArray(r) ? r : []).map(c => {
        const o = typeof c === 'string' ? {text:c} : (c || {}); const span = Math.max(1, Math.min(40, +o.span || 1));
        const paras = String(o.text ?? '').split(/\n+/).map(oclean).filter(Boolean);
        const cell = {g, span, cont:!!o.cont, paras, fill:/■/.test(String(o.text || '')), text:paras.join(' / ')}; g += span; return cell; }); }).filter(r => r.length);
      if(rows.length) out.push({t:'tbl', rows});
    } else if(b.text) String(b.text).split(/\n+/).map(oclean).filter(Boolean).forEach(t => out.push({t:'p', text:t}));
  }));
  return out;
}
function gridLines(g, W, H, scale){
  const DARK = 205, gapT = Math.max(1, Math.round(scale * 0.6)), maxT = Math.max(3, Math.round(scale * 2.6));
  const minH = Math.round(scale * 24), minV = Math.round(scale * 7);
  const scan = (outer, inner, at, minLen) => {
    const done = []; let open = [];
    for(let a = 0; a < outer; a++){
      const runs = []; let s = -1, gap = 0;
      for(let b = 0; b <= inner; b++){
        const dk = b < inner && g[at(a, b)] < DARK;
        if(dk){ if(s < 0) s = b; gap = 0; }
        else if(s >= 0){ if(++gap > gapT || b === inner){ const e = b - gap; if(e - s + 1 >= minLen) runs.push([s, e]); s = -1; gap = 0; } }
      }
      const next = [];
      runs.forEach(([s, e]) => {
        const o = open.find(o => !o.u && Math.min(o.e, e) - Math.max(o.s, s) >= Math.max(o.e - o.s, e - s) * 0.6);
        if(o){ o.u = true; o.s = Math.min(o.s, s); o.e = Math.max(o.e, e); o.a1 = a; next.push(o); }
        else next.push({s, e, a0:a, a1:a, u:true});
      });
      open.forEach(o => { if(!o.u) done.push(o); });
      next.forEach(o => o.u = false); open = next;
    }
    done.push(...open);
    /* الخط الحقيقي تحيط به خلفية فاتحة من الجانبين؛ أما الفراغات بين الحروف في الأشرطة الداكنة فلا */
    const off = Math.max(2, Math.round(scale * 1.3)), outerN = outer;
    const light = (a, o) => { if(a < 0 || a >= outerN) return 1; let n = 0, k = 0; for(let b = o.s; b <= o.e; b += 2){ k++; if(g[at(a, b)] >= DARK) n++; } return k ? n / k : 0; };
    return done.filter(o => o.a1 - o.a0 + 1 <= maxT && light(o.a0 - off, o) >= 0.55 && light(o.a1 + off, o) >= 0.55);
  };
  const hb = scan(H, W, (y, x) => y * W + x, minH), vb = scan(W, H, (x, y) => y * W + x, minV);
  return {hb, vb,
    H: hb.map(o => ({y:(H - (o.a0 + o.a1) / 2) / scale, x0:o.s / scale, x1:o.e / scale})),
    V: vb.map(o => ({x:(o.a0 + o.a1) / 2 / scale, y0:(H - o.e) / scale, y1:(H - o.s) / scale})), F:[]};
}
async function ocrPage(worker, page){
  /* أجهزة iPhone وiPad تحد ذاكرة اللوحات، فتُقرأ الصفحة بدقة أقل */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const vp1 = page.getViewport({scale:1}); const scale = Math.min(4, (IOS ? 1700 : 2400) / vp1.width), vp = page.getViewport({scale});
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const ctx = c.getContext('2d', {willReadFrequently:true}); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({canvasContext:ctx, viewport:vp, intent:'print'}).promise;
  const W = c.width, H = c.height, d = ctx.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H);
  let top = H, bot = 0, left = W, right = 0;
  for(let i = 0, y = 0; y < H; y++) for(let x = 0; x < W; x++, i++){ const v = (d[i*4] * 299 + d[i*4+1] * 587 + d[i*4+2] * 114) / 1000; g[i] = v; if(v < 225){ if(y < top) top = y; if(y > bot) bot = y; if(x < left) left = x; if(x > right) right = x; } }
  const L = gridLines(g, W, H, scale);
  if(window.__dbgLines){ ctx.strokeStyle = 'red'; ctx.lineWidth = 3; L.hb.forEach(o => ctx.strokeRect(o.s, o.a0, o.e - o.s, o.a1 - o.a0 + 1)); ctx.strokeStyle = 'blue'; L.vb.forEach(o => ctx.strokeRect(o.a0, o.s, o.a1 - o.a0 + 1, o.e - o.s)); window.__dbgLines.push(c.toDataURL('image/jpeg', 0.7)); }
  if(bot <= top) { freeCanvas(c); return {items:[], shapes:{H:[], V:[], F:[]}}; }
  /* تُمحى خطوط الجداول قبل القراءة الضوئية لأنها تربك تقطيع السطور */
  ctx.fillStyle = '#fff';
  L.hb.forEach(o => ctx.fillRect(o.s - 1, o.a0 - 2, o.e - o.s + 3, o.a1 - o.a0 + 5));
  L.vb.forEach(o => ctx.fillRect(o.a0 - 2, o.s - 1, o.a1 - o.a0 + 5, o.e - o.s + 3));
  /* تُقتص منطقة المحتوى في لوحة مستقلة (خيار الاقتصاص في القارئ الضوئي يفسد القراءة في بعض الصفحات) */
  const ox = Math.max(0, left - 6), oy = Math.max(0, top - 6), cw = Math.min(W, right + 7) - ox, ch = Math.min(H, bot + 7) - oy;
  const cc = document.createElement('canvas'); cc.width = cw; cc.height = ch;
  const cx = cc.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); cx.drawImage(c, ox, oy, cw, ch, 0, 0, cw, ch);
  freeCanvas(c);
  if(window.__dbgErased) window.__dbgErased.push(cc.toDataURL('image/png'));
  const {data} = await worker.recognize(cc);
  freeCanvas(cc);
  const items = [];
  (data.lines || []).forEach(ln => { const bl = ln.baseline && isFinite(ln.baseline.y0) ? (ln.baseline.y0 + ln.baseline.y1) / 2 : null;
    (ln.words || []).forEach(w => { const t = String(w.text || '').trim(); if(!t || w.confidence < 20 || !/[ء-ي0-9٠-٩A-Za-z%]/.test(t)) return;
      const yb = (bl != null && Math.abs(bl - w.bbox.y1) < (w.bbox.y1 - w.bbox.y0) ? bl : w.bbox.y1) + oy;
      items.push({str:t, x:(w.bbox.x0 + ox) / scale, y:(H - yb) / scale, w:(w.bbox.x1 - w.bbox.x0) / scale, h:Math.max(4, (w.bbox.y1 - w.bbox.y0) / scale * 0.8), sp:true}); }); });
  return {items, shapes:{H:L.H, V:L.V, F:L.F}};
}
async function ocrPlanPages(pdf, fname, textPages){
  const N = pdf.numPages;
  const sample = await getSample().catch(() => null);
  if(sample && sampleImgs){
    const per = Math.max(1, Math.min(sampleImgs.maxCount || 4, 4)), blocks = []; let ok = 0;
    for(let b = 1; b <= N; b += per){
      const nums = []; for(let n = b; n < b + per && n <= N; n++) nums.push(n);
      opStatus(`قراءة الصفحات ${nums[0]}–${nums[nums.length-1]} من ${N} بواسطة Claude…`);
      const blobs = []; for(const n of nums){ const rp = await renderPageBlob(await pdf.getPage(n), 1600); blobs.push(rp.blob); freeCanvas(rp.canvas); }
      try{ const j = await sample.json(PLAN_VISION_PROMPT(fname, nums[0], nums[nums.length-1], N), {images:blobs, modelTier:'default'}); blocks.push(...visionBlocks(j)); ok++; }
      catch(e){ console.warn(e); if(['not_granted','sampling_disabled','not_declared','capability_disabled','images_unavailable'].includes(e.code)){ sampleImgs = false; break; } }
    }
    if(ok && blocks.some(b => b.t === 'tbl')) return {blocks};
  }
  opStatus('تحميل قارئ النصوص الضوئي (أول مرة قد تستغرق دقيقة)…');
  if(!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
  if(!window.Tesseract) throw Object.assign(new Error('ocr'), {code:'scan'});
  const worker = await Promise.race([Tesseract.createWorker('ara', 1), new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('ocr'), {code:'scan'})), 180000))]);
  await worker.setParameters({preserve_interword_spaces:'1', user_defined_dpi:'300', tessedit_pageseg_mode:'11'});
  const pages = [];
  try{
    for(let n = 1; n <= N; n++){
      if(textPages[n-1] && textPages[n-1].items.length >= 15){ pages.push(textPages[n-1]); continue; }
      opStatus(`القراءة الضوئية للصفحة ${n} من ${N}…`);
      pages.push(await ocrPage(worker, await pdf.getPage(n)));
    }
  } finally { await worker.terminate().catch(() => {}); }
  if(pages.reduce((a, p) => a + p.items.length, 0) < 40) throw Object.assign(new Error('scan'), {code:'scan'});
  return {pages};
}
function cleanOcrBlocks(blocks){
  return blocks.filter(b => b.t !== 'p' || ocrWordy(b.text)).map(b => {
    if(b.t === 'p') return {...b, text:fixOcr(b.text)};
    if(b.t === 'tbl') b.rows.forEach(r => r.forEach(c => { c.paras = (c.paras || []).map(fixOcr).filter(Boolean); c.lines = (c.lines || []).map(fixOcr).filter(Boolean); c.text = c.paras.join(' / '); }));
    return b;
  });
}
async function readPlanSheet(file){
  if(!window.XLSX){ try{ await loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'); }catch(e){} }
  if(!window.XLSX) throw Object.assign(new Error('xlsx'), {code:'noxlsx'});
  const wb = XLSX.read(await file.arrayBuffer(), {type:'array', cellDates:false});
  const blocks = [];
  wb.SheetNames.forEach(name => {
    const ws = wb.Sheets[name]; if(!ws || !ws['!ref']) return;
    const rows = XLSX.utils.sheet_to_json(ws, {header:1, raw:false, defval:'', blankrows:true});
    const merges = ws['!merges'] || [], cover = {};
    merges.forEach(m => { for(let r = m.s.r; r <= m.e.r; r++) for(let c = m.s.c; c <= m.e.c; c++) cover[r + ',' + c] = m; });
    const range = XLSX.utils.decode_range(ws['!ref']);
    const off = range.s.r, offC = range.s.c;
    blocks.push({t:'p', text:oclean(name)});
    let cur = [];
    const flush = () => {
      const rs = cur.filter(r => r.some(c => c.text)); cur = [];
      if(!rs.length) return;
      const wide = rs.filter(r => r.filter(c => c.text && !c.cont).length >= 2).length;
      if(!wide){ rs.forEach(r => r.forEach(c => { if(c.text) blocks.push({t:'p', text:c.text}); })); return; }
      blocks.push({t:'tbl', rows:rs});
    };
    rows.forEach((row, i) => {
      const R = i + off; const cells = [];
      const n = Math.max(row.length, ...merges.filter(m => m.s.r <= R && m.e.r >= R).map(m => m.e.c - offC + 1), 0);
      for(let k = 0; k < n; k++){
        const C = k + offC, m = cover[R + ',' + C];
        if(m && (m.s.r !== R || m.s.c !== C)){ if(m.s.r !== R && m.s.c === C) cells.push({g:k, span:m.e.c - m.s.c + 1, cont:true, paras:[], fill:false, text:''}); continue; }
        const raw = String(row[k] ?? ''); const paras = raw.split(/\r?\n+/).map(oclean).filter(Boolean);
        cells.push({g:k, span:m ? m.e.c - m.s.c + 1 : 1, cont:false, paras, fill:false, text:paras.join(' / ')});
      }
      if(!cells.some(c => c.text || c.cont)) flush(); else cur.push(cells);
    });
    flush();
  });
  return blocks;
}
function nfBlobs(img, ref, tol, r, erode = 0){
  const {W, d} = img, s = 2;
  const x0 = Math.max(0, Math.floor(r.x0 / s)), y0 = Math.max(0, Math.floor(r.y0 / s)), x1 = Math.min(Math.floor(W / s) - 1, Math.floor(r.x1 / s)), y1 = Math.min(Math.floor(img.H / s) - 1, Math.floor(r.y1 / s));
  const gw = x1 - x0 + 1, gh = y1 - y0 + 1; if(gw < 2 || gh < 2) return [];
  const m = new Uint8Array(gw * gh);
  for(let y = 0; y < gh; y++) for(let x = 0; x < gw; x++){ const i = (((y + y0) * s) * W + (x + x0) * s) * 4; if(Math.abs(d[i] - ref[0]) + Math.abs(d[i+1] - ref[1]) + Math.abs(d[i+2] - ref[2]) <= tol) m[y * gw + x] = 1; }
  /* تآكل القناع يفصل صناديق القيم عن الخطوط الرفيعة الملتصقة بها، ثم يُعاد الهامش إلى حدود الصندوق */
  if(erode){
    /* إغلاق (يملأ فراغات الأرقام البيضاء داخل الصندوق) ثم فتح (يزيل الخطوط الرفيعة) */
    const morph = (src, k, mode) => { const I = new Int32Array((gw + 1) * (gh + 1)); for(let y = 0; y < gh; y++){ let row = 0; for(let x = 0; x < gw; x++){ row += src[y * gw + x] ? 1 : 0; I[(y + 1) * (gw + 1) + x + 1] = I[y * (gw + 1) + x + 1] + row; } }
      const o = new Uint8Array(gw * gh), full = (2 * k + 1) ** 2;
      for(let y = 0; y < gh; y++) for(let x = 0; x < gw; x++){ const ax = Math.max(0, x - k), ay = Math.max(0, y - k), bx = Math.min(gw, x + k + 1), by = Math.min(gh, y + k + 1);
        const sm = I[by * (gw + 1) + bx] - I[ay * (gw + 1) + bx] - I[by * (gw + 1) + ax] + I[ay * (gw + 1) + ax];
        o[y * gw + x] = mode === 'd' ? (sm > 0 ? 1 : 0) : (sm === full ? 1 : 0); }
      return o; };
    let c = morph(morph(m, 2, 'd'), 2, 'e'); c = morph(morph(c, erode, 'e'), erode, 'd');
    m.set(c);
  }
  const out = [], st = [];
  for(let k = 0; k < m.length; k++){
    if(m[k] !== 1) continue;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1, n = 0; st.push(k); m[k] = 2;
    while(st.length){ const q = st.pop(), x = q % gw, y = (q - x) / gw; n++;
      if(x < bx0) bx0 = x; if(x > bx1) bx1 = x; if(y < by0) by0 = y; if(y > by1) by1 = y;
      if(x > 0 && m[q-1] === 1){ m[q-1] = 2; st.push(q-1); } if(x < gw - 1 && m[q+1] === 1){ m[q+1] = 2; st.push(q+1); }
      if(y > 0 && m[q-gw] === 1){ m[q-gw] = 2; st.push(q-gw); } if(y < gh - 1 && m[q+gw] === 1){ m[q+gw] = 2; st.push(q+gw); } }
    if(n < 6) continue;
    const b = {x0:(bx0 + x0) * s, y0:(by0 + y0) * s, x1:(bx1 + x0) * s + s, y1:(by1 + y0) * s + s, n};
    b.w = b.x1 - b.x0; b.h = b.y1 - b.y0; b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2; b.fill = n / ((bx1 - bx0 + 1) * (by1 - by0 + 1));
    out.push(b);
  }
  return out;
}
async function nfReadNum(digits, canvas, b, opt = {}){
  const x0 = Math.max(0, Math.round(b.x0)), y0 = Math.max(0, Math.round(b.y0)), x1 = Math.min(canvas.width, Math.round(b.x1)), y1 = Math.min(canvas.height, Math.round(b.y1));
  const w = x1 - x0, h = y1 - y0; if(w < 6 || h < 6) return null;
  const k = Math.max(1.5, Math.min(4, 64 / h)), c = document.createElement('canvas'); c.width = Math.round(w * k) + 40; c.height = Math.round(h * k) + 40;
  const g = c.getContext('2d', {willReadFrequently:true}); g.imageSmoothingEnabled = true; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(canvas, x0, y0, w, h, 20, 20, w * k, h * k);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, CW = c.width, CH = c.height;
  /* لون الخلفية: الأكثر تكرارًا في حواف المستطيل */
  const cnt = {}; const edge = (x, y) => { const i = (y * CW + x) * 4, key = (d[i] >> 4) + ',' + (d[i+1] >> 4) + ',' + (d[i+2] >> 4); cnt[key] = (cnt[key] || 0) + 1; };
  const ex0 = 22, ey0 = 22, ex1 = CW - 23, ey1 = CH - 23;
  for(let x = ex0; x <= ex1; x += 2){ edge(x, ey0); edge(x, ey1); } for(let y = ey0; y <= ey1; y += 2){ edge(ex0, y); edge(ex1, y); }
  const bg = opt.bg || Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0].split(',').map(v => v * 16 + 8);
  for(let i = 0; i < d.length; i += 4){ const y = Math.floor(i / 4 / CW), x = (i / 4) % CW; const inside = x >= 20 && y >= 20 && x < CW - 20 && y < CH - 20;
    const dist = Math.abs(d[i] - bg[0]) + Math.abs(d[i+1] - bg[1]) + Math.abs(d[i+2] - bg[2]), t0 = (opt.tol || 150) * 0.55;
    /* تدرج رمادي لا أبيض وأسود: حواف الأرقام الناعمة تبقى فلا يلتبس 5 بـ 9 */
    const v = inside ? Math.max(0, Math.min(255, 255 - (dist - t0) * 255 / (t0 * 1.4))) : 255; d[i] = d[i+1] = d[i+2] = v; d[i+3] = 255; }
  /* ما يتصل بحافة المستطيل ليس نصًّا (زوايا الصندوق المستديرة أو حدود مجاورة) */
  const seen = new Uint8Array(CW * CH), q = [];
  for(let x = 20; x < CW - 20; x++){ q.push(20 * CW + x, (CH - 21) * CW + x); } for(let y = 20; y < CH - 20; y++){ q.push(y * CW + 20, y * CW + CW - 21); }
  while(q.length){ const p = q.pop(); if(p < 0 || p >= CW * CH || seen[p] || d[p*4] > 140) continue; seen[p] = 1; d[p*4] = d[p*4+1] = d[p*4+2] = 255; const x = p % CW; if(x > 0) q.push(p - 1); if(x < CW - 1) q.push(p + 1); q.push(p - CW, p + CW); }
  g.putImageData(im, 0, 0);
  if(window.__dbgNf) window.__dbgNf.push(c.toDataURL('image/png'));
  try{
    const {data} = await digits.recognize(c);
    const t = (data.text || '').replace(/\s+/g, ' ').trim();
    if(opt.year){ freeCanvas(c); const m = t.match(/20\d\d/); return m ? m[0] : null; }
    if(opt.raw){ freeCanvas(c); return t; }
    /* قراءة ثانية بوضع «سطر خام»: أدق في الأرقام (لا يلتبس 5 بـ 9) لكنها قد تُسقط الفاصلة العشرية؛
       فتؤخذ الأرقام من الثانية وموضع الفاصلة من الأولى */
    let t2 = '';
    try{ await digits.setParameters({tessedit_pageseg_mode:'13'}); t2 = ((await digits.recognize(c)).data.text || '').replace(/\s+/g, ''); }
    finally{ await digits.setParameters({tessedit_pageseg_mode:'7'}); freeCanvas(c); }
    const m = t.replace(/(\d)\s+\.\s*(\d)/g, '$1.$2').match(opt.dec === 1 ? /[-+]?\d{1,3}(?:\.\d)?/ : /[-+]?\d{1,3}(?:\.\d{1,3})?/);
    if(!m) return null;
    let txt = m[0];
    const dA = txt.replace(/\D/g, ''); let dB = (t2.match(/[-+]?[\d.]+/) || [''])[0].replace(/\D/g, '');
    if(dB.length === dA.length + 1 && dB[0] === '1') dB = dB.slice(1);
    /* يُعتمد رقم القراءة الثانية في موضع الخلاف فقط إذا كان الالتباس بين 5 و9 */
    if(dB.length === dA.length && dB !== dA){ let k = 0; txt = txt.replace(/\d/g, ch => { const b = dB[k++]; return (ch === '9' && b === '5') || (ch === '5' && b === '9') ? b : ch; }); }
    const v = parseFloat(txt); if(opt.meta) opt.meta.nd = txt.replace(/\D/g, '').length;
    return isNaN(v) || Math.abs(v) > 100 ? null : v;
  }catch(e){ freeCanvas(c); return null; }
}
async function nfLineChart(digits, canvas, img, r, years, ents, cal = []){
  const out = {school:{}, admin:{}, kingdom:{}};
  const yrs = years.filter(y => y.x >= r.x0 && y.x <= r.x1);
  for(const e of ents){
    const shape = b => b.w >= 34 && b.h >= 16 && b.h <= 60 && b.w / b.h >= 1.4 && b.w <= 160;
    const raw = nfBlobs(img, NFC[e], e === 'kingdom' ? 40 : 60, r).filter(b => shape(b) && b.fill >= 0.45);
    /* صندوق ملتصق بخط المخطط لا يظهر منفردًا: يُستخرج بالتآكل ويُقرأ جزؤه العلوي بارتفاع صندوق عادي */
    const bh = raw.length ? raw.map(b => b.h).sort((a, b) => a - b)[Math.floor(raw.length / 2)] : 32;
    nfBlobs(img, NFC[e], e === 'kingdom' ? 40 : 60, r, 2).filter(b => b.w >= 34 && b.w <= 160 && b.h >= 16 && b.h <= 70 && !raw.some(o => o.x0 < b.x1 && o.x1 > b.x0 && o.y0 < b.y1 && o.y1 > b.y0))
      .forEach(b => raw.push({...b, y1:b.y0 + bh, h:bh, cy:b.y0 + bh / 2, fill:0.7, eroded:true}));
    const boxes = raw.filter(b => b.w >= 34 && b.h >= 16 && b.h <= 60 && b.w / b.h >= 1.4 && b.w <= 160 && b.fill >= 0.45);
    for(const b of boxes){
      const covered = boxes.some(o => o !== b && o.x0 < b.x1 && o.x1 > b.x0 && o.y0 < b.y1 && o.y1 > b.y0) || b.fill < 0.55;
      if(b.fill < 0.5) continue;
      const meta = {}, v = await nfReadNum(digits, canvas, {x0:b.x0 + 2, y0:b.y0 + 2, x1:b.x1 - 2, y1:b.y1 - 2}, {bg:NFC[e], meta});
      if(v == null || v < 0) continue;
      /* صندوق عريض قُرئ منه رقم قصير: قراءة لجزء ظاهر من صندوق مغطى، فتُهمل */
      if(meta.nd < Math.round(b.w / 22) - 2) continue;
      const yr = nfNear(yrs, b.cx); if(!yr || Math.abs(yr.x - b.cx) > (r.x1 - r.x0) / 4) continue;
      if(out[e][yr.t] == null) out[e][yr.t] = v;
    }
  }
  /* قيمة تبتعد كثيرًا عن قيم الجهتين الأخريين في السنة نفسها: قراءة خاطئة */
  const yset = new Set(ents.flatMap(e => Object.keys(out[e])));
  yset.forEach(y => { const vs = ents.map(e => out[e][y]).filter(v => v != null); if(vs.length < 2) return; ents.forEach(e => { const v = out[e][y]; if(v == null) return; const o = ents.filter(x => x !== e).map(x => out[x][y]).filter(x => x != null); if(o.length && o.every(x => Math.abs(x - v) > 25)) delete out[e][y]; }); });
  /* القيم المخفية تحت صناديق أخرى: تُقدَّر من ارتفاع نقطتها على مقياس المخطط المستنتج من القيم المقروءة */
  if(yrs.length >= 2){
    const yb = Math.min(...yrs.map(y => y.y)) - 10, tolX = (r.x1 - r.x0) / 6;
    /* النقطة تقع على محور سنتها تمامًا: يُمسح عمود السنة بحثًا عن مقطع بعرض النقطة (لا بعرض صندوق القيمة ولا رفيع كالخط) */
    const best = {};
    const isC = (x, y, ref, tol) => { const i = (y * img.W + x) * 4; return Math.abs(img.d[i] - ref[0]) + Math.abs(img.d[i+1] - ref[1]) + Math.abs(img.d[i+2] - ref[2]) <= tol; };
    ents.forEach(e => { const ref = NFC[e], tol = e === 'kingdom' ? 40 : 60;
      yrs.forEach(yr => { for(let dx = -3; dx <= 3; dx++){ const x = Math.round(yr.x + dx); let run = null; const segs = [];
        for(let y = Math.round(r.y0); y < yb; y++){
          if(isC(x, y, ref, tol)){ if(run && y - run.y1 <= 1) run.y1 = y; else { run = {y0:y, y1:y}; segs.push(run); } }
        }
        segs.filter(g => g.y1 - g.y0 >= 9 && g.y1 - g.y0 <= 26 && !isC(x, g.y0 - 3, ref, tol) && !isC(x, g.y1 + 3, ref, tol) && isC(x - 5, Math.round((g.y0 + g.y1) / 2), ref, tol) && isC(x + 5, Math.round((g.y0 + g.y1) / 2), ref, tol) && (() => { const y = g.y0 + 3; let a = x, b = x; while(a > x - 40 && isC(a - 1, y, ref, tol)) a--; while(b < x + 40 && isC(b + 1, y, ref, tol)) b++; return b - a + 1 >= 5 && b - a + 1 <= 20; })()).forEach(g => { const k = e + ':' + yr.t, y = (g.y0 + g.y1) / 2; if(!best[k] || Math.abs(dx) < best[k].dx) best[k] = {e, yr:yr.t, y, dx:Math.abs(dx)}; });
        if(best[e + ':' + yr.t]) break; } }); });
    const pts = Object.values(best);
    let pairs = pts.filter(p => out[p.e][p.yr] != null).map(p => [p.y, out[p.e][p.yr]]).concat(cal);
    const fit = ps => { const n = ps.length, my = ps.reduce((a, p) => a + p[0], 0) / n, mv = ps.reduce((a, p) => a + p[1], 0) / n; const sxx = ps.reduce((a, p) => a + (p[0] - my) ** 2, 0); if(sxx < 100) return null; const b = ps.reduce((a, p) => a + (p[0] - my) * (p[1] - mv), 0) / sxx; return {a:mv - b * my, b}; };
    let f = pairs.length >= 2 ? fit(pairs) : null;
    if(window.__dbgNfFit) console.log('[D] ' + JSON.stringify({r:[Math.round(r.x0), Math.round(r.y0)], yrs, pts:pts.map(p => [p.e, p.yr, Math.round(p.y)]), pairs, f, vals:out}));
    for(let it = 0; f && it < 3 && pairs.length > 3; it++){ const res = pairs.map(p => Math.abs(f.a + f.b * p[0] - p[1])); const mx = Math.max(...res); if(mx < 1.5) break; pairs = pairs.filter((p, i) => res[i] !== mx); f = fit(pairs); }
    const tight = f && pairs.length >= 3 && Math.max(...pairs.map(p => Math.abs(f.a + f.b * p[0] - p[1]))) <= 0.8;
    if(tight && f.b < 0){
      /* قيمة مقروءة تخالف موضع نقطتها كثيرًا: قراءة خاطئة لصندوق مغطى، فتُستبدل بالتقدير */
      pts.forEach(p => { if(out[p.e][p.yr] != null) return; const v = f.a + f.b * p.y; if(v >= 0 && v <= 100){ out[p.e][p.yr] = Math.round(v * 10) / 10; (out.__est ||= []).push(p.e + ':' + p.yr); } });
    }
  }
  return out;
}
function nfOcrHeader(words, W){
  const lines = []; words.slice().sort((a, b) => a.y - b.y).forEach(w => { const l = lines.find(l => Math.abs(l.y - w.y) < Math.max(10, (w.y1 - w.y0) * 0.6)); l ? (l.ws.push(w), l.y = (l.y + w.y) / 2) : lines.push({y:w.y, ws:[w]}); });
  lines.sort((a, b) => a.y - b.y);
  if(window.__dbgNfFit) lines.forEach(l => console.log('[D] L ' + Math.round(l.y) + ' ' + l.ws.slice().sort((a, b) => b.x - a.x).map(w => w.t + '@' + Math.round(w.x0) + '-' + Math.round(w.x1)).join(' ')));
  const KEYS = [['ministry', /الوزاري|الوزار/], ['name', /^اسم$/], ['gender', /^جنس$/], ['admin', /^اداره$/], ['region', /^المنطقه$/], ['stage', /^المرحله$/], ['grade', /^الصف$/], ['year', /^العام$/], ['total', /^عدد$/], ['tested', /مختبر/]];
  const H = {school:{}};
  KEYS.forEach(([k, re]) => {
    for(let i = 0; i < lines.length - 1; i++){
      if(lines[i].ws.some(w => /بيانات/.test(w.n))) continue;
      const lw = lines[i].ws.find(w => re.test(w.n)); if(!lw) continue;
      /* عرض العنوان: كلماته المتجاورة */
      const lab = lines[i].ws.filter(w => Math.abs(w.x - lw.x) < W * 0.12 && Math.abs(w.x1 - lw.x1) < W * 0.12);
      const lx0 = Math.min(...lab.map(w => w.x0)), lx1 = Math.max(...lab.map(w => w.x1));
      /* حد القيمة من اليسار: العنوان المجاور في السطر نفسه */
      const others = lines[i].ws.filter(w => !lab.includes(w) && w.x1 < lx0 - 4);
      const leftB = others.length ? Math.max(...others.map(w => w.x1)) + 6 : 0;
      const lh = Math.max(14, lw.y1 - lw.y0);
      const nxt = lines.slice(i + 1, i + 3).find(l => l.y - lines[i].y < lh * 4 && l.ws.some(w => w.x1 > leftB && w.x1 > lx0 - W * 0.3 && w.x0 < lx1 + W * 0.04));
      if(!nxt) continue;
      const v = nxt.ws.filter(w => w.x0 >= leftB - 4 && w.x1 > lx0 - W * 0.3 && w.x0 < lx1 + W * 0.04).sort((a, b) => b.x - a.x).map(w => w.t).join(' ');
      const val = oclean(v.replace(/[A-Za-z|\[\]{}_~]+/g, ' ')); if(val){ H[k] = k === 'ministry' ? v : val; H['_' + k] = {i, x0:Math.min(...nxt.ws.map(w => w.x0)), line:nxt}; break; }
    }
  });
  /* «المختبرين»: عنوانه قد لا يُقرأ؛ قيمته رقم منفرد في سطر تحت سطر الصف في الموضع نفسه */
  if(!H.tested && H._grade){ const gi = lines.indexOf(H._grade.line); const l = lines.slice(gi + 1, gi + 4).find(l => l.ws.length <= 3 && l.ws.some(w => /^\d{1,4}$/.test(toLat(w.t)))); if(l) H.tested = l.ws.map(w => toLat(w.t)).find(t => /^\d{1,4}$/.test(t)); }
  if(H.stage && !/ابتداي|متوسط|ثانوي|رياض/.test(N(H.stage))){ const g = N(H.grade || ''); H.stage = /ابتداي/.test(g) ? 'المرحلة الابتدائية' : /متوسط/.test(g) ? 'المرحلة المتوسطة' : /ثانوي/.test(g) ? 'المرحلة الثانوية' : H.stage; }
  if(!H.region && H.admin){ const m = H.admin.match(/بمنطقة\s+(\S+(?:\s+المنورة|\s+المكرمة)?)/); if(m) H.region = m[1]; }
  const sc = H.school;
  const mn = toLat(H.ministry || words.filter(w => /\d{5,7}/.test(toLat(w.t))).map(w => w.t).find(t => /S|\d{6}/i.test(t)) || '').match(/\d{4,7}/); if(mn) sc.ministry = 'S-' + mn[0];
  ['name', 'gender', 'admin', 'region', 'stage'].forEach(k => { if(H[k]) sc[k] = H[k]; });
  const mb = H._ministry && H._ministry.line.ws.filter(w => /\d/.test(toLat(w.t)) || /^s/i.test(w.t));
  const mBox = mb && mb.length ? {x0:Math.min(...mb.map(w => w.x0)) - 30, y0:Math.min(...mb.map(w => w.y0)) - 6, x1:Math.max(...mb.map(w => w.x1)) + 6, y1:Math.max(...mb.map(w => w.y1)) + 6} : null;
  return {_mBox:mBox, school:sc, grade:(H.grade || '').replace(/ابتدايئ/g, 'ابتدائي'), year:(toLat(H.year || '').match(/14\d\d/) || [''])[0], total:nfNum(H.total || ''), tested:nfNum(H.tested || '')};
}
function nfDots(img, ref, tol, r){
  const {W, d} = img, x0 = Math.max(0, Math.round(r.x0)), y0 = Math.max(0, Math.round(r.y0)), x1 = Math.min(W - 1, Math.round(r.x1)), y1 = Math.min(img.H - 1, Math.round(r.y1));
  const gw = x1 - x0 + 1, gh = y1 - y0 + 1; if(gw < 10 || gh < 10) return [];
  const I = new Int32Array((gw + 1) * (gh + 1));
  for(let y = 0; y < gh; y++){ let row = 0; for(let x = 0; x < gw; x++){ const i = ((y + y0) * W + x + x0) * 4; row += (Math.abs(d[i] - ref[0]) + Math.abs(d[i+1] - ref[1]) + Math.abs(d[i+2] - ref[2]) <= tol) ? 1 : 0; I[(y + 1) * (gw + 1) + x + 1] = I[y * (gw + 1) + x + 1] + row; } }
  const R = 3, full = (2 * R + 1) ** 2, sum = (ax, ay, bx, by) => I[by * (gw + 1) + bx] - I[ay * (gw + 1) + bx] - I[by * (gw + 1) + ax] + I[ay * (gw + 1) + ax];
  const core = new Uint8Array(gw * gh);
  for(let y = R; y < gh - R; y++) for(let x = R; x < gw - R; x++) if(sum(x - R, y - R, x + R + 1, y + R + 1) >= full - 2) core[y * gw + x] = 1;
  const out = [], st = [];
  for(let k = 0; k < core.length; k++){ if(core[k] !== 1) continue; let n = 0, sx = 0, sy = 0, mnx = 1e9, mxx = -1, mny = 1e9, mxy = -1; st.push(k); core[k] = 2;
    while(st.length){ const q = st.pop(), x = q % gw, y = (q - x) / gw; n++; sx += x; sy += y; mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y);
      [q - 1, q + 1, q - gw, q + gw].forEach(o => { if(o >= 0 && o < core.length && core[o] === 1 && Math.abs((o % gw) - x) <= 1){ core[o] = 2; st.push(o); } }); }
    /* النقطة صغيرة مستديرة؛ أما صناديق القيم فأعرض بكثير */
    const cw = mxx - mnx + 1, ch = mxy - mny + 1;
    if(cw >= 2 && ch >= 2 && cw <= 14 && ch <= 14 && Math.abs(cw - ch) <= 5) out.push({x:x0 + sx / n, y:y0 + sy / n}); }
  /* النقطة دائرة يحيط بها لون مختلف؛ أما بقايا صندوق قيمة بين أرقامه فيحيط بها لون الصندوق نفسه */
  const isC = (x, y) => { x = Math.round(x); y = Math.round(y); if(x < 0 || y < 0 || x >= W || y >= img.H) return false; const i = (y * W + x) * 4; return Math.abs(d[i] - ref[0]) + Math.abs(d[i+1] - ref[1]) + Math.abs(d[i+2] - ref[2]) <= tol; };
  return out.filter(p => { let inner = 0, ring = 0, N = 24; for(let k = 0; k < N; k++){ const a = k / N * Math.PI * 2; if(isC(p.x + Math.cos(a) * 4, p.y + Math.sin(a) * 4)) inner++; if(isC(p.x + Math.cos(a) * 11, p.y + Math.sin(a) * 11)) ring++; } return inner >= N * 0.85 && ring <= N * 0.4; });
}
async function readNafsOcr(pdf, file){
  nfStat('البطاقة مصوّرة؛ تحميل قارئ النصوص الضوئي…');
  if(!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
  if(!window.Tesseract) throw Object.assign(new Error('ocr'), {code:'scan'});
  let closed=false;const workers=[],timers=[];
  const dispose=async w=>{try{await w.terminate()}catch(_){}};
  const makeWorker=async lang=>{const pending=Promise.resolve(Tesseract.createWorker(lang,1));pending.then(w=>{if(closed)void dispose(w);else workers.push(w)}).catch(()=>{});return await Promise.race([pending,new Promise((_,reject)=>timers.push(setTimeout(()=>reject(Object.assign(new Error('ocr timeout'),{code:'scan'})),180000)))]);};
  const card={school:{},subjects:[],ocr:true};let years=[],worker,digits;
  try{
    worker=await makeWorker('ara+eng');digits=await makeWorker('eng');await digits.setParameters({tessedit_char_whitelist:'0123456789.%-+',tessedit_pageseg_mode:'7'});
    for(let n = 1; n <= pdf.numPages; n++){
      nfStat(`القراءة الضوئية لصفحة البطاقة ${n} من ${pdf.numPages}…`);
      const page = await pdf.getPage(n), pw = page.getViewport({scale:1}).width;
      const {canvas} = await renderPageBlob(page, 1700);
      const W = canvas.width, H = canvas.height, img = {W, H, d:canvas.getContext('2d').getImageData(0, 0, W, H).data};
      const {data} = await worker.recognize(canvas);
      const words = (data.words || []).map(w => ({t:String(w.text || '').trim(), n:N(w.text || ''), x0:w.bbox.x0, x1:w.bbox.x1, y0:w.bbox.y0, y1:w.bbox.y1})).filter(w => w.t).map(w => ({...w, x:(w.x0 + w.x1) / 2, y:(w.y0 + w.y1) / 2}));
      const has = re => words.find(w => re.test(w.n));
      const yearW = words.filter(w => /^20\d\d$/.test(toLat(w.t).replace(/[^\d]/g, '')) && toLat(w.t).replace(/[^\d]/g, '').length === 4).map(w => ({x:w.x, y:w.y, t:toLat(w.t).replace(/[^\d]/g, '')}));
      /* الصفحة الأولى: بيانات المدرسة والنسبة العامة */
      if(has(/بيانات|المدرسه/) && has(/الوزاري|الوزار/) && !card.school.name){
        const hd = nfOcrHeader(words, W); const mBox = hd._mBox; delete hd._mBox; Object.assign(card, hd);
        /* الرقم الوزاري بقارئ الأرقام: الحرف S خارج قائمته فتُقرأ الأرقام وحدها */
        if(mBox){ const t = await nfReadNum(digits, canvas, mBox, {raw:true, tol:200}); const m = toLat(t || '').match(/\d{5,7}/); if(m) card.school.ministry = 'S-' + m[0]; }
        const ov = words.filter(w => /معا|معأ/.test(w.n) || /اجتازوا/.test(w.n)).sort((a, b) => b.y - a.y)[0];
        if(ov){
          const r = {x0:0, y0:ov.y, x1:W, y1:H * 0.95};
          const yrs = yearW.filter(y => y.y > ov.y);
          const vals = {};
          for(const b of nfBlobs(img, NFC.school, 60, r).filter(b => b.w >= 34 && b.h >= 16 && b.h <= 60 && b.w / b.h >= 1.4 && b.fill >= 0.45)){
            const v = await nfReadNum(digits, canvas, {x0:b.x0 + 2, y0:b.y0 + 2, x1:b.x1 - 2, y1:b.y1 - 2}); const yr = nfNear(yrs, b.cx);
            if(v != null && yr && vals[yr.t] == null) vals[yr.t] = v; }
          years = [...new Set(yrs.map(y => y.t))];
          const oh = ov.y1 - ov.y0, ch = await nfReadNum(digits, canvas, {x0:W * 0.05, y0:ov.y0 - oh * 1.2, x1:W * 0.22, y1:ov.y1 + oh * 1.2}, {tol:200, dec:1});
          card.overall = {label: /الثلاثه/.test(N(words.filter(w => Math.abs(w.y - ov.y) < 20).map(w => w.t).join(' '))) || card.subjects.length >= 3 ? 'نسبة الطلبة الذين اجتازوا الحد الأدنى للإتقان في المجالات الثلاثة معًا' : 'نسبة الطلبة الذين اجتازوا الحد الأدنى للإتقان في المجالات معًا', values:vals, change:ch};
        }
      }
      /* صفحة مادة: اسمها في أعلى الصفحة */
      const topW = words.filter(w => w.y < H * 0.14);
      const subj = topW.map(w => nfSubjOf(w.n)).find(Boolean) || nfSubjOf(N(topW.map(w => w.t).join(' ')));
      if(!subj || card.subjects.some(s => s.name === subj)) continue;
      const S0 = {name:subj, levels:{}, pass:{school:{}, admin:{}, kingdom:{}}, avg:{school:{}, admin:{}, kingdom:{}}, targets:{}, domains:[], passChange:null, avgChange:null};
      /* 1) شريط المستويات: نسبة كل مستوى من طول مقطعه، ويُفضَّل الرقم المقروء إن قاربه */
      const lvR = {x0:0, y0:H * 0.08, x1:W, y1:H * 0.3}, segs = [];
      NF_LEVELS.forEach(([k]) => nfBlobs(img, NFC[k], 45, lvR).filter(b => b.h >= 20 && b.h <= 90 && b.fill >= 0.6 && b.w >= 6).forEach(b => segs.push({...b, k})));
      if(segs.length){
        const row = segs.sort((a, b) => b.w - a.w)[0].cy, bar = segs.filter(b => Math.abs(b.cy - row) < 12);
        const tot = bar.reduce((a, b) => a + b.w, 0);
        const got = {};
        for(const b of bar){ const est = Math.round(b.w / tot * 1000) / 10; const v = b.w > 70 ? await nfReadNum(digits, canvas, {x0:b.x0 + 3, y0:b.y0 + 3, x1:b.x1 - 3, y1:b.y1 - 3}) : null;
          const ok = v != null && Math.abs(v - est) <= 1.5; if(ok) got[b.k] = true;
          S0.levels[b.k] = (S0.levels[b.k] || 0) + (ok ? v : est); }
        /* مقطع ضيق لم يُقرأ رقمه: نسبته المتبقية من المئة */
        const un = bar.filter(b => !got[b.k]); if(un.length === 1 && bar.length >= 2){ const rest = bar.filter(b => got[b.k]).reduce((a, b) => a + S0.levels[b.k], 0); S0.levels[un[0].k] = Math.round((100 - rest) * 10) / 10; }
        NF_LEVELS.forEach(([k]) => { if(S0.levels[k] == null) S0.levels[k] = 0; });
      }
      /* 2) مخططا نسبة الاجتياز (يمين) ومتوسط الدرجة (يسار) */
      const domHead = words.filter(w => /الفرعيه|الفرعية/.test(w.n)).sort((a, b) => a.y - b.y)[0];
      const chTop = (segs.length ? Math.max(...segs.map(b => b.y1)) : H * 0.25) + H * 0.02, chBot = domHead ? domHead.y - H * 0.02 : H * 0.56;
      const passR = {x0:W * 0.5, y0:chTop, x1:W, y1:chBot}, avgR = {x0:0, y0:chTop, x1:W * 0.5, y1:chBot};
      const yrsC = yearW.filter(y => y.y > chTop && y.y < chBot);
      /* المستهدفات: صندوق النسبة يسار المخطط وصندوق السنة يمينه على الارتفاع نفسه */
      /* صندوقان متلاصقان رأسيًّا (مستهدفان متقاربان) يظهران كتلة واحدة: تُقسم بارتفاع الصندوق المفرد */
      const tg0 = nfBlobs(img, NFC.target, 50, passR).filter(b => b.w >= 30 && b.w <= 200 && b.h >= 14 && b.h <= 120 && b.fill >= 0.45);
      const th = tg0.length ? Math.min(...tg0.map(b => b.h)) : 34, tg = [];
      tg0.forEach(b => { const n = Math.max(1, Math.round(b.h / th)); for(let k = 0; k < n; k++){ const y0 = b.y0 + k * b.h / n, y1 = y0 + b.h / n; tg.push({...b, y0, y1, h:y1 - y0, cy:(y0 + y1) / 2}); } });
      /* صندوق المستهدف يتصل بخطه الأفقي أحيانًا: يُفصل عنه بالتآكل */
      nfBlobs(img, NFC.target, 50, passR, 2).filter(b => b.w >= 30 && b.w <= 200 && b.h >= 14 && b.h <= th * 1.4 && !tg.some(o => o.x0 < b.x1 && o.x1 > b.x0 && o.y0 < b.y1 && o.y1 > b.y0)).forEach(b => tg.push(b));
      const mid = (passR.x0 + passR.x1) / 2, L = tg.filter(b => b.cx < mid), R = tg.filter(b => b.cx >= mid);
      const pairs = [];
      for(const l of L){ const rr = R.slice().sort((x, y) => Math.abs(x.cy - l.cy) - Math.abs(y.cy - l.cy))[0];
        const v = await nfReadNum(digits, canvas, {x0:l.x0 + 2, y0:l.y0 + 2, x1:l.x1 - 2, y1:l.y1 - 2}, {bg:NFC.target});
        const yr = rr && Math.abs(rr.cy - l.cy) < 20 ? await nfReadNum(digits, canvas, {x0:rr.x0 + 2, y0:rr.y0 + 2, x1:rr.x1 - 2, y1:rr.y1 - 2}, {year:true, bg:NFC.target}) : null;
        if(v != null && v >= 5) pairs.push({v, yr, y:l.cy}); }
      /* خطوط المستهدفات الأفقية: موضعها يطابق قيمتها على مقياس المخطط (أدق من موضع صندوقها) */
      const lineYs = []; { const xa = Math.round(passR.x0 + (passR.x1 - passR.x0) * 0.2), xb = Math.round(passR.x1 - (passR.x1 - passR.x0) * 0.2);
        for(let y = Math.round(passR.y0); y < passR.y1; y++){ let n = 0; for(let x = xa; x < xb; x += 2){ const i = (y * W + x) * 4; if(Math.abs(img.d[i] - NFC.target[0]) + Math.abs(img.d[i+1] - NFC.target[1]) + Math.abs(img.d[i+2] - NFC.target[2]) <= 70) n++; }
          if(n > (xb - xa) / 2 * 0.3){ const l = lineYs[lineYs.length - 1]; if(l && y - l.y1 <= 2){ l.y1 = y; } else lineYs.push({y0:y, y1:y}); } } }
      const tl = lineYs.map(l => (l.y0 + l.y1) / 2);
      const pv = pairs.slice().sort((a, b) => b.v - a.v);
      const cal = tl.length === pv.length ? tl.map((y, i) => [y, pv[i].v]) : [];
      /* سنة لم تُقرأ: الأعلى موضعًا مستهدف أبعد سنة */
      Object.assign(S0.targets,nfReadTargets(pairs));if(pairs.some(q=>!nfYearValue(String(q.yr||''))))(card.readingWarnings||=[]).push('لم تُقرأ سنة بعض المستهدفات؛ لم تُفترض لها سنة.');
      const p = await nfLineChart(digits, canvas, img, passR, yrsC, ['school', 'admin', 'kingdom'], cal);
      const a = await nfLineChart(digits, canvas, img, avgR, yrsC, ['school', 'admin', 'kingdom']);
      S0.estimated = [...(p.__est || []).map(x => 'pass:' + x), ...(a.__est || []).map(x => 'avg:' + x)]; delete p.__est; delete a.__est;
      S0.pass = p; S0.avg = a;
      /* مقدار التغير بجانب عنوان كل مخطط */
      const hdr = words.filter(w => w.y > chTop - H * 0.03 && w.y < chTop + H * 0.14 && /اجتازوا|درجه|للاتقان/.test(w.n)).sort((a, b) => a.y - b.y).slice(0, 2);
      const hy = hdr.length ? Math.min(...hdr.map(w => w.y0)) : chTop;
      const pc = await nfReadNum(digits, canvas, {x0:W * 0.52, y0:hy - 10, x1:W * 0.66, y1:hy + H * 0.025}, {tol:200, dec:1});
      const ac = await nfReadNum(digits, canvas, {x0:W * 0.05, y0:hy - 10, x1:W * 0.19, y1:hy + H * 0.025}, {tol:200});
      if(pc != null) S0.passChange = pc; if(ac != null) S0.avgChange = ac;
      /* 3) المجالات الفرعية: أعمدة متجاورة بألوان الجهات، وقيمة كل عمود فوقه، واسم المجال تحت المجموعة */
      if(domHead){
        const dR = {x0:0, y0:domHead.y1 + 10, x1:W * 0.9, y1:H * 0.93}, bars = [];
        ['school', 'admin', 'kingdom'].forEach(e => nfBlobs(img, NFC[e], e === 'kingdom' ? 40 : 55, dR).filter(b => b.w >= 30 && b.w <= 200 && b.h >= 3 && b.fill >= 0.8).forEach(b => bars.push({...b, e})));
        const base = {}; bars.forEach(b => { const k = Math.round(b.y1 / 6); base[k] = (base[k] || 0) + 1; });
        const b0 = +Object.keys(base).sort((x, y) => base[y] - base[x])[0] * 6;
        const onBase = bars.filter(b => Math.abs(b.y1 - b0) < 14).sort((x, y) => x.x0 - y.x0);
        const groups = []; onBase.forEach(b => { const g = groups[groups.length - 1]; if(g && b.x0 - g.x1 < 30 && g.bars.length < 3 && !g.bars.some(o => o.e === b.e)){ g.bars.push(b); g.x1 = b.x1; } else groups.push({x0:b.x0, x1:b.x1, bars:[b]}); });
        for(const g of groups){
          const lab = words.filter(w => w.y > b0 + 5 && w.y < b0 + H * 0.05 && w.x > g.x0 - 60 && w.x < g.x1 + 60 && /[ء-ي]/.test(w.t)).sort((x, y) => (Math.round(x.y / 20) - Math.round(y.y / 20)) || y.x - x.x).map(w => w.t).join(' ');
          let lab2 = lab;
          /* اسم قصير لم يُقرأ في قراءة الصفحة كاملة (مثل «الجبر»): يُعاد قراءته من منطقته مكبّرة */
          if(!lab2){ const cx0 = Math.max(0, g.x0 - 60), cy0 = b0 + 4, cw = Math.min(W, g.x1 + 60) - cx0, chh = Math.round(H * 0.05), c2 = document.createElement('canvas'); c2.width = cw * 2; c2.height = chh * 2;
            const g2 = c2.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, c2.width, c2.height); g2.drawImage(canvas, cx0, cy0, cw, chh, 0, 0, cw * 2, chh * 2);
            try{ lab2 = oclean(((await worker.recognize(c2)).data.text || '').replace(/[^ء-ي\s]/g, ' ')); }catch(e){} freeCanvas(c2); }
          const dm = {name: lab2 ? nfDomainName(lab2, subj) : '', school:null, admin:null, kingdom:null};
          for(const b of g.bars){ const v = await nfReadNum(digits, canvas, {x0:b.x0 - 14, y0:b.y0 - H * 0.02, x1:b.x1 + 14, y1:b.y0 - 2}); if(v != null && v >= 0) dm[b.e] = v; }
          if(dm.school != null) S0.domains.push(dm);
        }
        /* مجال بقي بلا اسم: يُسمى بالاسم الوحيد الباقي من مجالات المادة */
        const known = (NF_DOMAINS[subj] || []).filter(n => !(/ثانوي/.test(card.grade || '') ? /^الجبر$/ : /الدوال/).test(n));
        const nameless = S0.domains.filter(d => !d.name || !known.includes(d.name)), left = known.filter(n => !S0.domains.some(d => d.name === n));
        if(nameless.length === 1 && left.length === 1) nameless[0].name = left[0];
        S0.domains = S0.domains.filter(d => d.name);
      }
      card.subjects.push(S0);
      freeCanvas(canvas);
    }
  } finally { closed=true;timers.forEach(clearTimeout);await Promise.allSettled(workers.map(dispose)); }
  /* مقدار التغير (مقارنة بالعام الماضي) يحسم قيمة المدرسة في إحدى السنتين الأخيرتين إذا لم تُقرأ */
  card.subjects.forEach(s => [['pass', 'passChange', 10], ['avg', 'avgChange', 100]].forEach(([k, ck, r]) => {
    const o = s[k].school, chg = s[ck]; if(chg == null) return;
    const ys = [...new Set([...years, ...Object.keys(s[k].school), ...Object.keys(s[k].admin), ...Object.keys(s[k].kingdom)])].sort();
    if(ys.length < 2) return; const last = ys[ys.length - 1], prev = ys[ys.length - 2];
    if(o[last] != null && o[prev] == null){ o[prev] = Math.round((o[last] - chg) * r) / r; (s.estimated ||= []).push(k + ':school:' + prev); }
    else if(o[prev] != null && o[last] == null){ o[last] = Math.round((o[prev] + chg) * r) / r; (s.estimated ||= []).push(k + ':school:' + last); }
  }));
  card.file = file.name; card.legendOk = true;
  return card;
}
function enrich(acc){
  /* تحليلات محفوظة من إصدار سابق قرأ عدد الطلبة نسبةً عامة للمدرسة: تُلغى القيمة ويُحسب الأداء العام من المجالات */
  if(!acc.ov2 && acc.overall != null && acc.school && acc.school.students && +acc.school.students === +acc.overall && Object.keys(acc.domains || {}).length) acc.overall = null;
  const codes = Object.keys(acc.ind);
  const key = catalogKey(acc.school, codes); acc.catKey = key;
  const cat = CATALOGS[key];
  // مؤشرات بلا رموز (تقارير المقاييس): مطابقة بالنص
  for(const r of acc.loose){
    let best=null, bs=0; for(const [c,[,t]] of Object.entries(cat)){ const d=dice(r.text,t); if(d>bs){bs=d;best=c;} }
    if(best && bs>=0.5 && !acc.ind[best]) acc.ind[best] = Object.assign({}, r, {code:best});
  }
  acc.domainNames ||= {}; acc.stdByKey ||= {}; acc.standards ||= [];
  const list = Object.values(acc.ind).filter(r => r.code).map(r => {
    const c = cat[r.code];
    let topic = c ? c[0] : null, text = c ? c[1] : '';
    // نص المؤشر كما ورد في البطاقة نفسها، والمرجع احتياطٌ عند تعذر القراءة
    const fromCard = !r.ocr && cardTextOk(r.text, c ? c[1] : '', 0.6) && (r.viaVision || isClean(r.text)) ? r.text.trim() : '';
    if(fromCard){ text = fromCard; if(!c || dice(fromCard, c[1]) < 0.5) topic = topicByText(fromCard) || topic; }
    const kb = KB[topic] || null;
    const p = r.code.split('-'), sk = p[0]+'-'+p[1];
    const cardFb = !r.ocr && cardTextOk(r.feedback, kb ? kb.fb : '', 0.3) && (r.viaVision || isClean(r.feedback)) ? r.feedback : '';
    return {
      code:r.code, text: learnerize(text||'مؤشر '+r.code), topic, kb, fromCard: !!fromCard,
      domainNo:+p[0], domain: learnerize(acc.domainNames[p[0]] || DOMAINS[p[0]] || ('المجال '+p[0])),
      stdKey: sk, standard: learnerize((acc.stdByKey[sk]||{}).name || (r.standardName ? snapStd(r.standardName) : '') || stdName(r.code,key)),
      sup: kb ? SUP[kb.sup] : SUP[{1:'A',2:'T',3:'O',4:'E'}[p[0]]],
      score: r.score, level: levelOf(r.score),
      feedback: cardFb ? learnerize(cleanFb(cardFb)) : (kb ? kb.fb : ''),
      cardFb: !!cardFb, src: r.src||''
    };
  }).sort((a,b) => cmpCode(a.code,b.code));
  acc.list = list;
  acc.missing = Object.keys(cat).filter(c => !acc.ind[c]).sort(cmpCode);
  return acc;
}
function indicatorTerms(value){
  const map={'الطفل':'المتعلم','طفل':'متعلم','الطفلة':'المتعلمة','طفلة':'متعلمة','الطفلات':'المتعلمات','طفلات':'متعلمات','الأطفال':'المتعلمين','الاطفال':'المتعلمين','االاطفال':'المتعلمين','أطفال':'متعلمين','اطفال':'متعلمين','أطفالها':'متعلميها','اطفالها':'متعلميها','أطفالهم':'متعلميهم','أطفالنا':'متعلمينا','للطفل':'للمتعلم','للأطفال':'للمتعلمين','للاطفال':'للمتعلمين','لأطفال':'لمتعلمين','لاطفال':'لمتعلمين'};
  return String(value??'').replace(/الأطفال\s+والطفلات/g,'المتعلمين').replace(/أطفالها\s+وطفلاتها/g,'متعلميها').replace(/الطفل\/الطفلة/g,'المتعلم').replace(/طفل\/طفلة/g,'متعلم').replace(/[\p{L}\p{M}]+/gu,word=>{const clean=word.replace(/[\u064B-\u065F\u0670]/g,'');if(map[clean])return map[clean];for(const prefix of ['و','ف','ب','ك','وب','وك','فب','فك'])if(clean.startsWith(prefix)&&map[clean.slice(prefix.length)])return prefix+map[clean.slice(prefix.length)];return word;}).replace(/(يظهر|يحقق|يلتزم|يشارك|يمارس|يحافظ|يكتسب|يطبق|يتفاعل|يتحلى|يحترم|يتعاون)\s+المتعلمين/g,'$1 المتعلمون');
}
function normalizeIndicatorCatalog(value){
  if(typeof value==='string')return indicatorTerms(value);
  if(Array.isArray(value)){for(let i=0;i<value.length;i++)value[i]=normalizeIndicatorCatalog(value[i]);}
  else if(value&&typeof value==='object')for(const key of Object.keys(value))value[key]=normalizeIndicatorCatalog(value[key]);
  return value;
}
window.SchoolIndicatorTerms=window.SchoolIndicatorTerms||Object.freeze({normalize:indicatorTerms});

function nfPortableNumber(text){
  const value=String(text??'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').replace(/٬/g,'').replace(/[٪%]/g,'').replace(/[−–]/g,'-').replace(/\s+/g,'');
  if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value))return null;
  const number=Number(value);return Number.isFinite(number)?number:null;
}
function nfFlexibleHeader(pages){
  const all=pages.flatMap(p=>p.lines),card=nfHeader(all),labels=[['name',/^(?:اسم المدرس[ةه]|school name)\s*[:：]\s*(.+)$/i],['ministry',/^(?:الرقم الوزاري|school (?:id|code))\s*[:：]\s*(.+)$/i],['grade',/^(?:الصف|grade)\s*[:：]\s*(.+)$/i],['year',/^(?:العام(?: الدراسي)?|السنة|year)\s*[:：]\s*(.+)$/i]];
  for(const line of all)for(const [key,re]of labels){const m=line.text.trim().match(re);if(!m)continue;if(key==='name'||key==='ministry'){if(!card.school[key])card.school[key]=m[1].trim()}else if(!card[key])card[key]=m[1].trim()}
  if(!card.year)card.year=all.filter(l=>/العام|السنه|year|سنة/i.test(N(l.text))).map(l=>nfYearValue(l.text)).find(Boolean)||'';
  return card;
}
function nfSubjectLabel(value){
  const text=N(value||'');return nfSubjOf(text)||(/mathematics|\bmath\b/i.test(text)?'الرياضيات':/reading/i.test(text)?'القراءة':/science/i.test(text)?'العلوم':null);
}
function nfMetricLabel(text){text=N(text||'');return /متوسط.*درج|average|mean score/i.test(text)?'avg':/اجتياز|اجتاز|اتقان|pass|proficien/i.test(text)?'pass':null}
function nfEntityLabel(text){text=N(text||'').replace(/[:：()%٪]/g,'').trim();return /^(?:المستهدف|مستهدف|target)$/i.test(text)?'target':/^(?:المملكه|المملكة|national|kingdom)$/i.test(text)?'kingdom':/^(?:اداره التعليم|اداره|education (?:administration|directorate)|district)$/i.test(text)?'admin':/^(?:المدرسه|المدرسة|مدرسه|school)$/i.test(text)?'school':null}
function nfBlankSubject(name){return{name,levels:{},pass:{school:{},admin:{},kingdom:{}},avg:{school:{},admin:{},kingdom:{}},targets:{},domains:[],passChange:null,avgChange:null}}
function nfYearValue(text){const m=String(text||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/(?:^|[^\d])((?:20|14)\d\d)(?!\d)/);return m?.[1]||null}
function nfYearLabel(value){const text=String(value??'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));return /^14\d\d$/.test(text)?text+'هـ':/^20\d\d$/.test(text)?text+'م':text}
function nfReadTargets(pairs){const targets={};for(const pair of pairs||[]){const year=nfYearValue(String(pair.yr||'')),value=nfPortableNumber(pair.v);if(year&&value!=null&&value>=0&&value<=100&&targets[year]==null)targets[year]=value}return targets}
function nfReadLabeledTables(pages){
  const found=new Map(),warnings=[];let subject=null,metric=null,header=null,year=null,read=0;
  const title=pages.flatMap(p=>p.lines).some(l=>/نافس|nafis|nafs/i.test(l.text));
  if(!title)return{subjects:[],warnings,read:0};
  const put=(name,kind,entity,yr,value)=>{
    if(!name||!kind||!yr||value==null||value<0||(kind==='pass'&&value>100))return;
    if(!found.has(name))found.set(name,nfBlankSubject(name));const s=found.get(name),target=entity==='target'?s.targets:s[kind][entity];if(!target)return;
    if(target[yr]!=null&&target[yr]!==value){warnings.push('قيم مختلفة للخانة نفسها؛ راجع بطاقة '+name);return}
    if(target[yr]==null){target[yr]=value;read++}
  };
  for(const pg of pages){
    const years=[...new Set(pg.lines.map(l=>nfYearValue(l.text)).filter(Boolean))];
    for(const l of pg.lines){
      const clean=l.text.trim(),label=nfSubjectLabel(clean),kind=nfMetricLabel(clean);
      if(label&&(/^(?:مادة\s*)?(?:الرياضيات|رياضيات|القراءة|قراءه|العلوم|علوم|mathematics|math|reading|science)$/i.test(clean)||N(clean).length<28))subject=label;
      if(kind)metric=kind;
      if(/العام|السنه|year|سنة/.test(N(clean))){const y=nfYearValue(clean);if(y)year=y}
      const cols=l.segs.map(s=>({entity:nfEntityLabel(s.text),x:s.cx,text:s.text,n:s.n})).filter(s=>s.entity);
      if(new Set(cols.map(c=>c.entity)).size>=2&&cols.every(c=>!/[0-9٠-٩]/.test(c.text))){
        header={columns:cols,yearColumn:l.segs.find(s=>/^(العام|السنه|السنة|عام|year)$/i.test(s.text.trim()))};continue;
      }
      const rowSubject=l.segs.map(s=>nfSubjectLabel(s.text)).find(Boolean)||subject;
      const rowMetric=l.segs.map(s=>nfMetricLabel(s.text)).find(Boolean)||metric;
      const rowYear=l.segs.map(s=>nfYearValue(s.text)).find(Boolean)||year||(years.length===1?years[0]:null);
      if(!rowSubject||!rowMetric)continue;
      if(header){
        const columns=header.columns.slice().sort((a,b)=>a.x-b.x);
        for(let i=0;i<columns.length;i++){
          const col=columns[i],left=i?((columns[i-1].x+col.x)/2):-Infinity,right=i<columns.length-1?((col.x+columns[i+1].x)/2):Infinity;
          const values=l.segs.filter(s=>s.cx>left&&s.cx<=right&&!nfYearValue(s.text)).map(s=>nfPortableNumber(s.text)).filter(v=>v!=null);
          if(values.length===1)put(rowSubject,rowMetric,col.entity,rowYear,values[0]);
        }
      }
      // Inline labels are independent of column order or chart colours.
      const text=clean.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.');
      for(const match of text.matchAll(/(إدارة التعليم|ادارة التعليم|المدرسة|المملكة|المستهدف|school|district|national|target)\s*[:：=]\s*([+-]?\d+(?:\.\d+)?)\s*[%٪]?/gi))put(rowSubject,rowMetric,nfEntityLabel(match[1]),rowYear,nfPortableNumber(match[2]));
    }
  }
  if(read===0&&header)warnings.push('لم تُحدد سنوات وقيم كافية؛ لم تُفترض نتائج غير موجودة');
  return{subjects:[...found.values()],warnings:[...new Set(warnings)],read};
}
function nfHasValues(subjects){return(subjects||[]).some(s=>['pass','avg'].some(k=>Object.values(s[k]||{}).some(series=>Object.values(series||{}).some(v=>v!=null)))||(s.domains||[]).some(d=>d.school!=null)||Object.values(s.levels||{}).some(v=>v!=null))}
function nfMergeSubjectRows(chart,table){
  const out=chart||nfBlankSubject(table.name);
  for(const kind of ['pass','avg'])for(const entity of ['school','admin','kingdom'])for(const [y,v]of Object.entries(table[kind]?.[entity]||{}))if(out[kind][entity][y]==null)out[kind][entity][y]=v;
  for(const [y,v]of Object.entries(table.targets||{}))if(out.targets[y]==null)out.targets[y]=v;
  return out;
}
async function readNafsPdf(file){
  if(!window.pdfjsLib){await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js')}
  if(!window.pdfjsLib)throw Object.assign(new Error('pdf.js'),{code:'nopdfjs'});
  const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,raw=[];const previousLig=LIG_MODE;
  try{
    for(let n=1;n<=pdf.numPages;n++){
      const pg=await pdf.getPage(n),vp=pg.getViewport({scale:1});let shapes={F:[],L:[]},items=[];
      try{items=nfItems(await pg.getTextContent())}catch(_){}
      try{shapes=nfShapes(await pg.getOperatorList())}catch(_){}
      raw.push({i:n-1,w:vp.width,h:vp.height,items,shapes});
    }
    const count=raw.reduce((n,p)=>n+p.items.length,0);
    if(count<5)return await window.readNafsOcr(pdf,file);
    const garble=mode=>{LIG_MODE=mode;return(raw.flatMap(p=>buildLines(p.items).map(l=>l.text)).join(' ').match(/(^|\s)(امل|اىل)|ىل(\s|$)/g)||[]).length};
    LIG_MODE=garble(true)<=garble(false);raw.forEach(p=>p.lines=nfLines(p.items));
    const tables=nfReadLabeledTables(raw),card=nfFlexibleHeader(raw);card.subjects=[];card.file=file.name;card.readingWarnings=tables.warnings;
    const heads=raw.filter(p=>p.lines.some(l=>/بيانات المدرس/.test(l.n))),last=heads.length>1?heads[1].i:raw.length;
    const pages=raw.slice(heads.length?heads[0].i:0,last);pages.cmap=nfLegend(pages);card.legendOk=!!pages.cmap;
    const first=pages[0],ov=first?.lines.findIndex(l=>/اجتازوا/.test(l.n)&&/معا/.test(l.n))??-1;
    if(ov>=0)card.overall={label:'نسبة الطلبة الذين اجتازوا الحد الأدنى للإتقان في المجالات معًا',values:nfYearBars(first.lines,ov),change:null};
    const starts=[];
    for(const pg of pages)for(const l of pg.lines)if(/توزيع طلبه المدرسه|توز يع طلبه المدرسه/.test(l.n)){
      const name=pg.lines.filter(x=>x.y>l.y&&x.y<l.y+90).map(x=>nfSubjectLabel(x.n.trim())).find(Boolean);if(name)starts.push({pg:pg.i,name});
    }
    for(let i=0;i<starts.length;i++){
      const start=starts[i];if(card.subjects.some(s=>s.name===start.name))continue;
      const to=i+1<starts.length?starts[i+1].pg:pages[pages.length-1].i+1,section=pages.filter(p=>p.i>=start.pg&&p.i<Math.max(to,start.pg+1));section.cmap=pages.cmap;
      card.subjects.push(nfSection(section,start.name));
    }
    for(const table of tables.subjects){const existing=card.subjects.find(s=>s.name===table.name);if(existing)nfMergeSubjectRows(existing,table);else card.subjects.push(table)}
    card.sourceLayout=tables.read?'labeled-tables':'charts';
    if(!nfHasValues(card.subjects))return await window.readNafsOcr(pdf,file);
    return card;
  }finally{LIG_MODE=previousLig;try{await pdf.destroy()}catch(_){}}
}

const baseLearnerize=window.learnerize;window.learnerize=function(value){return baseLearnerize(indicatorTerms(value))};for(const catalog of [STANDARDS,STANDARDS_KG,KB])normalizeIndicatorCatalog(catalog);window.NafsReaderLayouts={parseTables:nfReadLabeledTables,parseHeader:nfFlexibleHeader,number:nfPortableNumber,hasValues:nfHasValues,targets:nfReadTargets,yearLabel:nfYearLabel};const originalNafsDocHead=window.nfDocHead;window.nfDocHead=function(...a){const html=originalNafsDocHead.apply(this,a),year=String(S.nafs?.year||'');return /^20\d\d$/.test(year)?html.replaceAll(esc(year)+'هـ',esc(nfYearLabel(year))):html};

const originalTemplateSource=window.tplSource;window.tplSource=function(...args){return originalTemplateSource.apply(this,args)+'<script>'+"(function(){function indicatorTerms(value){\n  const map={'الطفل':'المتعلم','طفل':'متعلم','الطفلة':'المتعلمة','طفلة':'متعلمة','الطفلات':'المتعلمات','طفلات':'متعلمات','الأطفال':'المتعلمين','الاطفال':'المتعلمين','االاطفال':'المتعلمين','أطفال':'متعلمين','اطفال':'متعلمين','أطفالها':'متعلميها','اطفالها':'متعلميها','أطفالهم':'متعلميهم','أطفالنا':'متعلمينا','للطفل':'للمتعلم','للأطفال':'للمتعلمين','للاطفال':'للمتعلمين','لأطفال':'لمتعلمين','لاطفال':'لمتعلمين'};\n  return String(value??'').replace(/الأطفال\\s+والطفلات/g,'المتعلمين').replace(/أطفالها\\s+وطفلاتها/g,'متعلميها').replace(/الطفل\\/الطفلة/g,'المتعلم').replace(/طفل\\/طفلة/g,'متعلم').replace(/[\\p{L}\\p{M}]+/gu,word=>{const clean=word.replace(/[\\u064B-\\u065F\\u0670]/g,'');if(map[clean])return map[clean];for(const prefix of ['و','ف','ب','ك','وب','وك','فب','فك'])if(clean.startsWith(prefix)&&map[clean.slice(prefix.length)])return prefix+map[clean.slice(prefix.length)];return word;}).replace(/(يظهر|يحقق|يلتزم|يشارك|يمارس|يحافظ|يكتسب|يطبق|يتفاعل|يتحلى|يحترم|يتعاون)\\s+المتعلمين/g,'$1 المتعلمون');\n}\nfunction normalizeIndicatorCatalog(value){\n  if(typeof value==='string')return indicatorTerms(value);\n  if(Array.isArray(value)){for(let i=0;i<value.length;i++)value[i]=normalizeIndicatorCatalog(value[i]);}\n  else if(value&&typeof value==='object')for(const key of Object.keys(value))value[key]=normalizeIndicatorCatalog(value[key]);\n  return value;\n}\nwindow.SchoolIndicatorTerms=window.SchoolIndicatorTerms||Object.freeze({normalize:indicatorTerms});\n\nfunction normalizeIndicatorDOM(root){\n  const normalizeNode=node=>{if(!node)return;const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let text;while((text=walker.nextNode()))text.nodeValue=indicatorTerms(text.nodeValue)};\n  for(const table of root.querySelectorAll('table')){\n    const rows=[...table.rows];if(!rows.length)continue;\n    const fields=[];let col=0;\n    for(const cell of rows[0].cells){const label=cell.textContent;fields.push({col,span:cell.colSpan||1,indicator:/مؤشر|معيار/.test(label),owner:/منفذ|مسؤول.*التنفيذ|المسؤول.*التنفيذ/.test(label),support:/مساند/.test(label)});col+=cell.colSpan||1;}\n    for(const row of rows){\n      for(const cell of row.cells)if(cell.tagName==='TH'&&/مؤشر|معيار/.test(cell.textContent)){normalizeNode(cell);if(cell.nextElementSibling?.tagName==='TD')normalizeNode(cell.nextElementSibling)}\n      if(![...row.cells].some(c=>c.tagName==='TD'))continue;\n      const matching=(state.programs||[]).filter(p=>[...row.cells].some(c=>c.textContent.trim()===p.name));const program=matching.length===1?matching[0]:null;\n      let index=0;for(const cell of row.cells){const rule=fields.find(f=>index>=f.col&&index<f.col+f.span);if(cell.tagName==='TD'&&rule?.indicator)normalizeNode(cell);if(program&&cell.tagName==='TD'&&rule?.owner)cell.textContent=ownerLabel(program);if(program&&cell.tagName==='TD'&&rule?.support)cell.textContent=supportLabel(program);index+=cell.colSpan||1;}\n    }\n  }\n  const labels=new Set(['مؤشر الأداء','مؤشر قياس الأداء','مؤشر التحقق','مؤشر تحقق البرنامج','المؤشر المرجعي','المعيار','المعيار المرجعي']);\n  for(const label of root.querySelectorAll('b,strong,h3,h4,h5,label,small'))if(labels.has(label.textContent.trim().replace(/[:：]$/,''))){normalizeNode(label);const value=label.nextElementSibling;if(value?.matches('p,.textblock'))normalizeNode(value)}\n  return root.innerHTML;\n}\nconst ownerLabel=p=>(p.owners||[{id:p.ownerId,text:p.ownerText}]).map(o=>(o.id&&personName(o.id))||o.text||'').filter(Boolean).join('، ');const supportLabel=p=>(p.supports||[{id:p.supportId,text:p.supportText}]).map(o=>(o.id&&personName(o.id))||o.text||'').filter(Boolean).join('، ');\nif(typeof REFERENCE_INDICATORS!=='undefined')for(const r of REFERENCE_INDICATORS){r.indicator=indicatorTerms(r.indicator);r.standard=indicatorTerms(r.standard)}\nif(typeof stageAwareIndicator==='function'){const original=window.stageAwareIndicator;window.stageAwareIndicator=v=>indicatorTerms(original(v));}\nif(typeof openProgram==='function'){const original=window.openProgram;window.openProgram=function(...a){const r=original.apply(this,a);for(const id of ['pIndicator','pRefIndicator']){const el=document.getElementById(id);if(el)el.value=indicatorTerms(el.value)}return r}}\nconst print=window.print;window.print=function(...a){const area=document.getElementById('printArea');if(area)normalizeIndicatorDOM(area);return print.apply(this,a)};\nif(typeof initGuide==='function')initGuide();if(typeof renderPrograms==='function')renderPrograms();for(const id of ['programList','indicatorTable','guideResult']){const el=document.getElementById(id);if(el)normalizeIndicatorDOM(el)}\n})();"+'</scr'+'ipt>';};

Object.assign(window,{buildLines,parseTextPages,renderPageBlob,readScoreCell,runAnalysis,docBlocks,fieldOf,splitPeriod,extractPlan,pdfPageBlocks,itemsSp,readPlanPdf,readPlanFile,opUpload,viewOPlan,opRun,nfSection,readNafsPdf,nfAnalyzeCard,nfRun,nfUpload,viewNafs,overallOf,checkOverall,stdBarsFromPage,stdKeyByName,ocrCharts,scoreBoxes,inferCodes,findPill,readRegion,swotKind,parseSwotPairs,levSim,visionBlocks,gridLines,ocrPage,ocrPlanPages,cleanOcrBlocks,readPlanSheet,nfBlobs,nfReadNum,nfLineChart,nfOcrHeader,nfDots,readNafsOcr});
window.EvaluationAnalyzerAdditions={version:'RL255-additive',changed:["buildLines","parseTextPages","renderPageBlob","readScoreCell","runAnalysis","docBlocks","fieldOf","splitPeriod","extractPlan","pdfPageBlocks","itemsSp","readPlanPdf","readPlanFile","opUpload","viewOPlan","opRun","nfSection","readNafsPdf","nfAnalyzeCard","nfRun","nfUpload","viewNafs"],added:["overallOf","checkOverall","stdBarsFromPage","stdKeyByName","ocrCharts","scoreBoxes","inferCodes","findPill","readRegion","swotKind","parseSwotPairs","levSim","visionBlocks","gridLines","ocrPage","ocrPlanPages","cleanOcrBlocks","readPlanSheet","nfBlobs","nfReadNum","nfLineChart","nfOcrHeader","nfDots","readNafsOcr"]};
})();

