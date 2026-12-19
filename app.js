/* Tableau de bord — bibliothèque Iqraa Ma3i (TP 6). Aucune dépendance : tout est local.
   Données : window.DATA (site/data.js, produit par build_site.py à partir de dashboard_data/). */
'use strict';
const D = window.DATA;
const CREDITS = 'إعداد: Mareim mohamed tfeil';          // à remplacer par les noms du binôme
const PAGES = [['p1', 'الملخص'], ['p2', 'الرصيد'], ['p3', 'الاستخدام'], ['p4', 'الإعارات عبر الزمن'], ['p5', 'الرفوف'], ['p6', 'الفهرس'], ['p7', 'الجودة']];
const FAM = { 'أدب': '#285e8c', 'علوم شرعية': '#3a9a7e', 'علوم إنسانية واجتماعية': '#c27c2c', 'تنمية بشرية': '#a63d50', 'كتب بلغات أجنبية': '#8e78bf', 'مراجع ومتنوعات': '#8a96a3' };
const C = { petrole: '#284a5d', clair: '#bfd7e3', moy: '#6f9bb3', alerte: '#b91c1c', sec: '#64748b', bord: '#e2e8f0', texte: '#020817' };
const SEQ = ['#eef4f7', '#bfd7e3', '#6f9bb3', '#284a5d', '#0f2a38'];

/* ---------- utilitaires ---------- */
const nf = (x, d = 0) => { if (x === null || x === undefined || isNaN(x)) return '–'; const [i, f] = (Math.round((Math.abs(x) + 1e-9) * 10 ** d) / 10 ** d).toFixed(d).split('.'); const s = i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); return (x < 0 ? '−' : '') + (f ? s + ',' + f : s); };
const pct = (x, d = 1) => nf(x * 100, d) + '%';
const ltr = s => `<bdi dir="ltr">${s}</bdi>`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sum = (a, f) => a.reduce((s, r) => s + (f ? f(r) : r), 0);
const lerp = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const seq = t => { t = Math.max(0, Math.min(1, t)) * 4; const i = Math.min(3, Math.floor(t)); return lerp(SEQ[i], SEQ[i + 1], t - i); };
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b; };
const KEY = Object.fromEntries(D.chiffres_cles.map(r => [r.indicateur, r.valeur]));
const num = k => Number(KEY[k]);
const CU = D.categories_usage, CATBY = Object.fromEntries(CU.map(r => [r.categorie_ar, r]));
const MOY = sum(CU, r => r.prets) / sum(CU, r => r.livres);
const DATE_DONNEES = KEY.date_donnees || '';
const [DY, DM, DD] = DATE_DONNEES.split('-').map(Number);
const MOIS_COMPLETS = D.prets_mois.filter(r => !r.mois_incomplet).length;
const MOIS_2026 = (D.prets_mois.filter(r => r.annee === 2026 && !r.mois_incomplet).length) + (DD || 15) / new Date(Date.UTC(DY || 2026, DM || 10, 0)).getUTCDate();
const DATE_AR = d => { const [y, m, j] = d.split('-').map(Number); return `${j} ${['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][m - 1]} ${y}`; };
const MOTIF_AR = Object.fromEntries(D.anomalies.map(r => [r.motif_verification, r.motif_ar]));
const shortCat = s => s.replace(/^ال/, 'ال');

/* ---------- normalisation (même règles que prep.py) ---------- */
const TASHKIL = /[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g;
function normaliser(t) {
  let s = String(t ?? '').normalize('NFKC').replace(TASHKIL, '');
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  s = s.replace(/[^\p{L}\p{N}_\s]/gu, ' ');
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
}
if (typeof window !== 'undefined') window.normaliser = normaliser;
D.catalogue.forEach(r => { r._a = normaliser(r.author + ' ' + r.auteur_reference); r.n = Number(r.exemplaires_du_titre); });

/* ---------- état ---------- */
const S = { page: 'p1', famille: null, categorie: null, langue: null, q: '', qa: '', max: 100, motif: '', tousTitres: false, toutesSeries: false };
const G = {};                                   // dessinateurs de graphiques : id -> fonction(largeur)
let gid = 0;
const famOf = c => CATBY[c]?.famille_ar;
const inScope = c => (!S.famille || famOf(c) === S.famille) && (!S.categorie || c === S.categorie);
const att = c => (S.famille || S.categorie) && !inScope(c);   // à atténuer
const graph = (fn, h) => { const id = 'g' + (++gid); G[id] = fn; return `<div class="graph" data-g="${id}"${h ? ` style="min-height:${h}px"` : ''}></div>`; };
const carte = (cls, titre, note, corps) => `<section class="carte ${cls}"><h2>${titre}</h2>${note ? `<p class="note">${note}</p>` : ''}${corps}</section>`;
const legFam = () => `<div class="leg">${Object.entries(FAM).map(([f, c]) => `<button class="chip${S.famille === f ? '' : ' off'}" data-act="fam" data-v="${esc(f)}"><span class="sw" style="background:${c}"></span>${f}</button>`).join('')}</div>`;

/* ---------- barres HTML génériques ---------- */
function rangs(rows, o) {
  const max = o.max ?? Math.max(...rows.map(o.v));
  return `<div class="rangs">${rows.map((r, i) => {
    const v = o.v(r), w = Math.max(0.5, v / max * 100), cl = o.clic ? ' clic' : '';
    const sel = o.sel && o.sel(r) ? ' sel' : '', at = o.att && o.att(r) ? ' att' : '';
    const col = o.col ? o.col(r) : null, mis = o.mis && o.mis(r) ? ' mis' : '';
    const tag = o.clic ? 'button' : 'div';
    return `<${tag} class="rang${cl}${sel}${at}" ${o.clic ? `data-act="${o.clic}" data-v="${esc(o.key(r))}"` : ''}>
      <span class="nom">${o.nom(r)}</span>
      <span class="piste"><span class="b${mis}" style="width:calc(${w.toFixed(2)}% - 90px * ${(w / 100).toFixed(3)});${col ? `background:${col}` : ''}"></span><span class="val">${o.val(r)}</span></span></${tag}>`;
  }).join('')}</div>`;
}

/* ---------- moteur de rendu ---------- */
function render() {
  document.getElementById('menu').innerHTML = PAGES.map(([id, t], i) => `<a href="#${id}" class="${S.page === id ? 'on' : ''}" ${S.page === id ? 'aria-current="page"' : ''}>${i + 1} · ${t}</a>`).join('');
  const f = document.getElementById('filtres'), ch = [];
  if (S.famille) ch.push(`<button class="chip" data-act="fam" data-v="${esc(S.famille)}">العائلة: ${S.famille} ✕</button>`);
  if (S.categorie) ch.push(`<button class="chip" data-act="cat" data-v="${esc(S.categorie)}">القسم: ${S.categorie} ✕</button>`);
  if (S.langue) ch.push(`<button class="chip" data-act="lang" data-v="${esc(S.langue)}">اللغة: ${S.langue} ✕</button>`);
  f.hidden = !ch.length; f.innerHTML = ch.length ? `<span class="note" style="margin:0">التصفية نشطة في كل الصفحات:</span>${ch.join('')}<button class="chip off" data-act="clear">مسح التصفية</button>` : '';
  for (const k in G) delete G[k]; gid = 0;
  document.getElementById('page').innerHTML = PAGE[S.page]();
  document.getElementById('pied').innerHTML = `المصدر: مكتبة اقرأ معي، نواكشوط · البيانات حتى ${DATE_AR(DATE_DONNEES)} · الرخصة CC BY 4.0 · ${CREDITS}`;
  hydrate(); if (S.page === 'p6') majCatalogue(); if (S.page === 'p7') majFiches();
  document.title = `${PAGES.find(p => p[0] === S.page)[1]} · لوحة متابعة مكتبة اقرأ معي`;
}
function hydrate() { document.querySelectorAll('.graph').forEach(el => { const w = Math.floor(el.clientWidth) || 600; el.innerHTML = G[el.dataset.g](w); }); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v;
  if (a === 'fam') { S.famille = S.famille === v ? null : v; if (S.categorie && famOf(S.categorie) !== S.famille && S.famille) S.categorie = null; }
  else if (a === 'cat') { S.categorie = S.categorie === v ? null : v; if (S.categorie) S.famille = null; }
  else if (a === 'lang') S.langue = S.langue === v ? null : v;
  else if (a === 'clear') { S.famille = S.categorie = S.langue = null; S.q = S.qa = ''; }
  else if (a === 'toggle') S[v] = !S[v];
  else if (a === 'motif') S.motif = S.motif === v ? '' : v;
  else if (a === 'more') { S.max += 150; majCatalogue(); return; }
  else if (a === 'search') { S.q = document.getElementById('q').value; S.qa = document.getElementById('qa').value; majCatalogue(); return; }
  else if (a === 'reset') { S.q = S.qa = ''; S.famille = S.categorie = S.langue = null; render(); return; }
  else if (a === 'export') { exporter(); return; }
  render();
});
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (PAGE[h]) { S.page = h; S.max = 100; render(); window.scrollTo(0, 0); } });
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(hydrate, 150); });
document.addEventListener('input', e => {
  if (e.target.id === 'q' || e.target.id === 'qa') { S.q = document.getElementById('q').value; S.qa = document.getElementById('qa').value; S.max = 100; majCatalogue(); }
  else if (e.target.id === 'sf') { S.famille = e.target.value || null; if (S.categorie && S.famille && famOf(S.categorie) !== S.famille) S.categorie = null; S.max = 100; render(); }
  else if (e.target.id === 'sc') { S.categorie = e.target.value || null; if (S.categorie) S.famille = null; S.max = 100; render(); }
  else if (e.target.id === 'sl') { S.langue = e.target.value || null; S.max = 100; render(); }
  else if (e.target.id === 'sm') { S.motif = e.target.value; majFiches(); }
});

/* ======================================================================= PAGES */
const PAGE = {};
const entete = (t, s) => `<div class="entete"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div>`;

/* ---------- 1 · الملخص ---------- */
PAGE.p1 = () => {
  const m24 = num('prets_mois_2024'), m25 = num('prets_mois_2025'), m26 = num('prets_mois_2026');
  const d = (m26 / m25 - 1), nex = num('exemplaires'), fiches = num('fiches_a_verifier');
  const total = num('prets_total_mois'), par_mois = total / MOIS_2026_DEPUIS_2024();
  const rom = CU.find(r => r.categorie_fr === 'Romans') || CU[0];
  const bas = CU.filter(r => r.prets_par_livre < 0.1).sort((a, b) => a.prets_par_livre - b.prets_par_livre);
  const motifs = {}; D.anomalies.forEach(r => motifs[r.motif_ar] = (motifs[r.motif_ar] || 0) + 1);
  const mot1 = Object.entries(motifs).sort((a, b) => b[1] - a[1])[0];
  const tuiles = [
    ['grand', nf(m26, 1), 'إعارة شهريا في 2026', `${d >= 0 ? '▲' : '▼'} ${ltr((d >= 0 ? '+' : '−') + nf(Math.abs(d) * 100, 1) + '%')} مقابل ${nf(m25, 1)} في 2025`],
    ['', nf(total), 'إعارة منذ يناير 2024', `بمعدل ${nf(par_mois, 1)} شهريا`],
    ['', nf(nex), `نسخة في ${num('categories')} قسما`, `${pct(num('part_arabe'), 0)} منها بالعربية`],
    ['', nf(num('titres')), 'عنوانا مختلفا', `منها ${nf(num('titres_3_exemplaires_plus'))} بثلاث نسخ أو أكثر`],
    ['', nf(num('auteurs')), 'مؤلفا', 'بعد توحيد أشكال كتابة الأسماء'],
    ['alerte', nf(fiches), 'بطاقة تحتاج مراجعة', `⚠ ${pct(fiches / nex, 1)} من ${nf(nex)} بطاقة`],
  ];
  return entete('ملخص مكتبة اقرأ معي', `بيانات حتى ${DATE_AR(DATE_DONNEES)}`) + `<div class="grille tuiles">
    ${tuiles.map((t, i) => `<div class="tuile ${t[0]} s4"><div class="v">${t[1]}</div><div class="l">${t[2]}</div><span class="c">${t[3]}</span></div>`).join('')}
    ${carte('s8', 'ما الذي تقوله الأرقام؟', '', `<ol class="conclusions">
      <li>الإعارات تعاود الارتفاع: ${nf(m26, 1)} إعارة شهريا في 2026 مقابل ${nf(m25, 1)} في 2025، لكن المستوى ما زال ${m26 < m24 ? 'دون' : 'فوق'} ${nf(m24, 1)} في 2024.</li>
      <li>${rom.categorie_ar} ${pct(rom.part_fonds, 1)} من الرصيد و${pct(rom.part_prets, 1)} من الإعارات، بينما ${bas.length} أقسام (${bas.slice(0, 3).map(r => r.categorie_ar).join('، ')}…) أقل من 0,1 إعارة لكل كتاب.</li>
      <li>${nf(fiches)} بطاقة (${pct(fiches / nex, 1)}) تحتاج مراجعة، وأكثر الأخطاء شيوعا: «${mot1[0]}» (${mot1[1]}) — القائمة جاهزة في صفحة «الجودة».</li></ol>`)}
    ${carte('s4', 'الإعارات الشهرية', `${MOIS_COMPLETS} شهرا مكتملا، والأخير (باللون الأحمر) غير مكتمل`, graph(w => sparkline(w)))}
    ${carte('s12', 'حدود هذه البيانات', '', `<ul class="limites">
      <li>لا توجد أي بيانات عن المستعيرين: لا نعرف من يستعير ولا كم مرة يعود نفس الشخص.</li>
      <li>الإعارات معروفة <b>حسب القسم</b> وليس حسب العنوان: لا يمكن القول أي كتاب بعينه هو الأكثر طلبا.</li>
      <li>سنة 2026 تنتهي في ${DATE_AR(DATE_DONNEES)} وشهر أكتوبر 2026 غير مكتمل: لذلك نقارن الأعوام بالمتوسط الشهري، ولا نفسّر انخفاض أكتوبر على أنه تراجع.</li>
      <li>المجاميع الثلاثة للإعارات تختلف لأنها تقيس أشياء مختلفة قليلا: <b>${nf(num('prets_total_categories'))}</b> حسب الأقسام (فقط الكتب المصنّفة حاليا، وقد تكون كتب أُخرجت أو ضاعت غير محسوبة)، و<b>${nf(num('prets_total_mois'))}</b> حسب الأشهر والأيام (المرجع)، و<b>${nf(durTotal())}</b> حسب المدة (المدة معروفة للإعارات التي أُعيدت فقط). هذه تفسيرات محتملة وليست مؤكدة.</li></ul>
      <p class="source">المصدر: مكتبة اقرأ معي، نواكشوط · تاريخ البيانات: ${DATE_AR(DATE_DONNEES)} · الرخصة CC BY 4.0 · ${CREDITS}</p>`)}</div>`;
};
const durTotal = () => sum(D.durees, r => r.prets);
function MOIS_2026_DEPUIS_2024() { return MOIS_COMPLETS + (DD || 15) / new Date(Date.UTC(DY || 2026, DM || 10, 0)).getUTCDate(); }

function sparkline(w) {
  const rows = D.prets_mois, n = rows.length, H = 110, p = 8, max = Math.max(...rows.map(r => r.prets)) * 1.05;
  const x = i => w - p - i * (w - 2 * p) / (n - 1), y = v => H - p - v / max * (H - 2 * p);
  const ok = rows.filter(r => !r.mois_incomplet), last = rows[n - 1], iL = n - 1;
  const path = ok.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.prets).toFixed(1)}`).join('');
  const inc = last.mois_incomplet ? `<line x1="${x(iL - 1)}" y1="${y(rows[iL - 1].prets)}" x2="${x(iL)}" y2="${y(last.prets)}" stroke="${C.alerte}" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="${x(iL)}" cy="${y(last.prets)}" r="4" fill="#fff" stroke="${C.alerte}" stroke-width="2"/>` : '';
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="الإعارات الشهرية"><path d="${path}" fill="none" stroke="${C.petrole}" stroke-width="2.5"/>${inc}
   <text x="${w - p}" y="${H - 1}" text-anchor="end" font-size="12" fill="${C.sec}">${rows[0].mois_ar} ${rows[0].annee}</text><text x="${p}" y="${H - 1}" text-anchor="start" font-size="12" fill="${last.mois_incomplet ? C.alerte : C.sec}">${last.mois_ar} ${last.annee}${last.mois_incomplet ? ' (غير مكتمل)' : ''}</text></svg>`;
}

/* ---------- 2 · الرصيد ---------- */
PAGE.p2 = () => {
  const cats = [...CU].sort((a, b) => b.livres - a.livres), tot = sum(CU, r => r.livres);
  let c = 0, k = 0; for (const r of cats) { c += r.livres; k++; if (c / tot >= 0.5) break; }
  const fam = [...D.familles].sort((a, b) => b.livres - a.livres), lg = D.langues;
  const ar = lg.find(l => l.langue === 'ar'), fr = lg.find(l => l.langue === 'fr'), en = lg.find(l => l.langue === 'en');
  const au = D.auteurs_top.slice(0, 15);
  return entete('الرصيد: ' + nf(num('exemplaires')) + ' كتابا في ' + CU.length + ' قسما', 'انقر على قسم أو عائلة لتصفية كل الصفحات.') + `<div class="grille">
   ${carte('s7', `${cats[0].categorie_ar} وحدها ${pct(cats[0].livres / tot, 0)} من الرصيد، وأكبر ${k} أقسام تضم نصفه`, 'عدد الكتب في كل قسم، ملوّنة حسب العائلة.' + (tot !== num('exemplaires') ? ` (مجموع جدول الأقسام ${nf(tot)} والفهرس ${nf(num('exemplaires'))} نسخة: الفرق ${nf(num('exemplaires') - tot)} بطاقات برقم تصنيف مكرر.)` : ''), legFam() + rangs(cats, {
    v: r => r.livres, nom: r => r.categorie_ar, val: r => `${nf(r.livres)} <small>(${pct(r.livres / tot, 1)})</small>`, col: r => FAM[r.famille_ar], clic: 'cat', key: r => r.categorie_ar, sel: r => S.categorie === r.categorie_ar, att: r => att(r.categorie_ar)
  }))}
   <div class="s5" style="display:grid;gap:16px;align-content:start">
   ${carte('', `${fam[0].famille_ar} أكبر العائلات (${pct(fam[0].part_fonds, 0)})، تليها ${fam[1].famille_ar} (${pct(fam[1].part_fonds, 0)})`, 'العائلات الست: حصة كل عائلة من الرصيد.', rangs(fam, {
    v: r => r.livres, nom: r => r.famille_ar, val: r => `${nf(r.livres)} <small>(${pct(r.part_fonds, 1)})</small>`, col: r => FAM[r.famille_ar], clic: 'fam', key: r => r.famille_ar, sel: r => S.famille === r.famille_ar, att: r => S.famille && S.famille !== r.famille_ar
  }))}
   ${carte('', `${pct(ar.part, 0)} من الكتب بالعربية؛ الفرنسية ${pct(fr.part, 1)} والإنجليزية ${pct(en.part, 1)}`, 'لغة العنوان (الأخرى: عناوين بحروف لاتينية).', rangs(lg, {
    v: r => r.livres, nom: r => r.langue_ar, val: r => `${nf(r.livres)} <small>(${pct(r.part, 1)})</small>`, mis: r => r.langue === 'ar', clic: 'lang', key: r => r.langue_ar, sel: r => S.langue === r.langue_ar
  }))}</div>
   ${carte('s12', `${au[0].auteur_reference}: ${nf(au[0].titres)} عنوانا، المؤلف الأكثر حضورا في الرصيد`, 'أكثر 15 مؤلفا حضورا (عدد العناوين). ملاحظة: أشكال كتابة الاسم المختلفة جُمعت تحت اسم واحد، وتحت كل اسم عدد الصيغ التي وُجدت.', rangs(au, {
    v: r => r.titres, nom: r => `${r.auteur_reference}<small>${esc(r.categorie_principale)} · ${nf(r.exemplaires)} نسخة · ${r.ecritures.split(' | ').length} صيغ كتابة</small>`, val: r => `${nf(r.titres)} عنوانا`, mis: (r) => r === au[0]
  }))}</div>`;
};

/* ---------- 3 · الاستخدام ---------- */
const reco = () => {
  const ren = CU.filter(r => r.quadrant === 'à renforcer').sort((a, b) => b.prets_par_livre - a.prets_par_livre);
  const gros = [...CU].sort((a, b) => b.livres - a.livres)[0];
  const piliers = CU.filter(r => r.quadrant === 'pilier' && r !== gros).sort((a, b) => b.prets_par_livre - a.prets_par_livre);
  const A = [...ren, ...piliers].slice(0, 3);
  const B = CU.filter(r => r.quadrant === 'à réévaluer').map(r => ({ ...r, manque: r.livres * (MOY - r.prets_par_livre) })).sort((a, b) => b.manque - a.manque).slice(0, 3);
  return { A, B };
};
PAGE.p3 = () => {
  const ecart = [...CU].sort((a, b) => b.ecart_points - a.ecart_points), top = ecart[0], bas = ecart[ecart.length - 1];
  const ppl = [...CU].sort((a, b) => b.prets_par_livre - a.prets_par_livre), au = ppl.filter(r => r.prets_par_livre > MOY).length;
  const nq = q => CU.filter(r => r.quadrant === q).length;
  const t8 = [...CU].sort((a, b) => b.prets - a.prets).slice(0, 8);
  const rise = [...t8].sort((a, b) => (b.prets_mois_2026 / (b.prets_mois_2025 || 1)) - (a.prets_mois_2026 / (a.prets_mois_2025 || 1)))[0];
  const { A, B } = reco();
  const li = (r, extra) => `<li><b>${r.categorie_ar}</b>: ${extra}</li>`;
  return entete('الاستخدام: أين نشتري وماذا نطلب كهدية؟', 'تقارن هذه الصفحة حجم القسم في الرفوف بإقبال القرّاء عليه.') + `<div class="grille">
   ${carte('s12', 'التوصيات', 'القاعدة: التعزيز = الأقسام الصغيرة ذات الإعارة المرتفعة ثم أعلى الأقسام الكبيرة إعارة لكل كتاب (دون الروايات)؛ المراجعة = الأقسام الكبيرة التي تقل إعارتها عن المتوسط بأكبر قدر من الكتب.', `<div class="reco">
     <div class="r1"><h3>أقسام تستحق التعزيز</h3><ol>${A.map(r => li(r, `${nf(r.prets_par_livre, 2)} إعارة لكل كتاب (المتوسط ${nf(MOY, 2)}) على ${nf(r.livres)} كتابا فقط، و${nf(r.prets_mois_2026, 1)} إعارة شهريا في 2026 مقابل ${nf(r.prets_mois_2025, 1)} في 2025.`)).join('')}</ol></div>
     <div class="r2"><h3>أقسام تحتاج مراجعة قبل أي شراء</h3><ol>${B.map(r => li(r, `${nf(r.livres)} كتابا لكن ${nf(r.prets)} إعارة فقط (${nf(r.prets_par_livre, 2)} لكل كتاب): الفارق عن المتوسط يعادل نحو ${nf(r.manque)} إعارة مفقودة.${r.prets_mois_2026 > 1.5 * r.prets_mois_2025 ? ` (لكن إعاراتها ترتفع في 2026: ${nf(r.prets_mois_2026, 1)} مقابل ${nf(r.prets_mois_2025, 1)} شهريا، فالمتابعة قبل القرار.)` : ''}`)).join('')}</ol></div></div>`)}
   ${carte('s7', `أقسام تستحق التعزيز: ${nq('à renforcer')}، وأقسام تحتاج مراجعة: ${nq('à réévaluer')}`, 'مصفوفة القرار: عدد الكتب (مقياس لوغاريتمي) مقابل الإعارات لكل كتاب. الخطان: 100 كتاب والمتوسط ' + nf(MOY, 2) + '.', legFam() + `<div class="defil">${graph(w => matrice(w))}</div>`)}
   ${carte('s5', `${au} قسما فقط يتجاوز متوسط المكتبة (${nf(MOY, 2)} إعارة لكل كتاب)`, 'الإعارات لكل كتاب في الرفوف؛ الأقسام فوق المتوسط بلون أغمق.', rangs(ppl, {
    v: r => r.prets_par_livre, nom: r => r.categorie_ar, val: r => nf(r.prets_par_livre, 2), mis: r => r.prets_par_livre > MOY, clic: 'cat', key: r => r.categorie_ar, sel: r => S.categorie === r.categorie_ar, att: r => att(r.categorie_ar)
  }))}
   ${carte('s7', `${top.categorie_ar}: ${pct(top.part_fonds, 0)} من الرصيد و${pct(top.part_prets, 0)} من الإعارات؛ أكبر عجز عند ${bas.categorie_ar} (${nf(bas.ecart_points, 1)} نقطة)`, 'حصة القسم من الرصيد (دائرة بيضاء) وحصته من الإعارات (دائرة داكنة)، مرتبة حسب الفارق بالنقاط المئوية.',
    `<div class="leg"><span><i style="background:#fff;border:2px solid ${C.petrole}"></i>حصة الرصيد</span><span><i style="background:${C.petrole}"></i>حصة الإعارات</span></div>` + dumbbell(ecart))}
   ${carte('s5', `${rise.categorie_ar} تقفز في 2026 (${nf(rise.prets_mois_2026, 1)} مقابل ${nf(rise.prets_mois_2025, 1)} شهريا في 2025)`, 'متوسط الإعارات الشهري لأكثر 8 أقسام إعارة، 2024 ثم 2025 ثم 2026 (من اليمين إلى اليسار). 2026 مقسومة على ' + nf(MOIS_2026, 1) + ' شهرا لأنها غير مكتملة.', `<div class="petits p2c">${t8.map(r => `<div class="petit"><h3>${r.categorie_ar}</h3>${graph(w => mini(r, w), 104)}</div>`).join('')}</div>`)}
  </div>`;
};
function dumbbell(rows) {
  const max = Math.max(...rows.map(r => Math.max(r.part_fonds, r.part_prets))) * 1.08;
  return `<div class="rangs">${rows.map(r => {
    const a = r.part_fonds / max * 100, b = r.part_prets / max * 100, lo = Math.min(a, b), hi = Math.max(a, b);
    return `<button class="rang clic${S.categorie === r.categorie_ar ? ' sel' : ''}${att(r.categorie_ar) ? ' att' : ''}" data-act="cat" data-v="${esc(r.categorie_ar)}" title="${esc(r.categorie_ar)}: ${pct(r.part_fonds)} ← ${pct(r.part_prets)}">
      <span class="nom">${r.categorie_ar}</span>
      <span class="piste"><span class="hal" style="flex:1"><span class="axe"></span><span class="seg" style="right:${lo}%;width:${hi - lo}%"></span><span class="pt f" style="right:${a}%"></span><span class="pt p" style="right:${b}%"></span></span><span class="val" style="min-width:48px;direction:ltr;text-align:right">${r.ecart_points > 0 ? '+' : ''}${nf(r.ecart_points, 1)}</span></span></button>`;
  }).join('')}</div>`;
}
function mini(r, w) {
  const H = 104, p = 26, v = [r.prets_mois_2024, r.prets_mois_2025, r.prets_mois_2026], max = Math.max(...v, 1) * 1.15;
  const x = i => w - p - i * (w - 2 * p) / 2, y = t => 66 - t / max * 46;
  const pts = v.map((t, i) => `${x(i).toFixed(1)},${y(t).toFixed(1)}`).join(' ');
  const rr = att(r.categorie_ar) ? 0.3 : 1;
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" opacity="${rr}" role="img" aria-label="${esc(r.categorie_ar)}"><line x1="${p - 10}" x2="${w - p + 10}" y1="66" y2="66" stroke="${C.bord}"/><polyline points="${pts}" fill="none" stroke="${C.petrole}" stroke-width="2.5"/>
   ${v.map((t, i) => `<circle cx="${x(i)}" cy="${y(t)}" r="4" fill="${C.petrole}"/><text x="${x(i)}" y="${y(t) - 8}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${C.texte}">${nf(t, 1)}</text><text x="${x(i)}" y="86" text-anchor="middle" font-size="12" fill="${C.sec}">${2024 + i}${i === 2 ? '*' : ''}</text>`).join('')}
   <text x="${w / 2}" y="${H - 5}" text-anchor="middle" font-size="11.5" fill="${C.sec}">* حتى 17 أكتوبر</text></svg>`;
}
function matrice(w) {
  w = Math.max(w, 640); const H = 640, m = { t: 12, r: 46, b: 42, l: 12 }, iw = w - m.l - m.r, ih = H - m.t - m.b;
  const x0 = 14, x1 = 1400, ymax = Math.ceil(Math.max(...CU.map(r => r.prets_par_livre)) * 5) / 5 + 0.1;
  const X = v => m.l + (Math.log(v) - Math.log(x0)) / (Math.log(x1) - Math.log(x0)) * iw, Y = v => m.t + ih - v / ymax * ih;
  const xs = X(100), ys = Y(MOY);
  const pts = CU.map(r => ({ r, x: X(r.livres), y: Y(r.prets_par_livre) }));
  const lab = pts.map(p => ({ p, w: p.r.categorie_ar.length * 6.8 + 4, h: 15, pri: p.r.prets })).sort((a, b) => b.pri - a.pri), placed = [];
  const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  lab.forEach(L => {
    const { x, y } = L.p, c = [[9, -7], [-9 - L.w, -7], [-L.w / 2, -24], [-L.w / 2, 11], [9, 8], [-9 - L.w, 8], [9, -22], [-9 - L.w, -22], [-L.w / 2, -38], [-L.w / 2, 25], [9, -36], [-9 - L.w, -36], [9, 22], [-9 - L.w, 22], [-L.w / 2, -52], [-L.w / 2, 39], [9, -50], [-9 - L.w, -50], [9, 36], [-9 - L.w, 36]];
    let best = null;
    for (const [dx, dy] of c) { const r = { x: x + dx, y: y + dy, w: L.w, h: L.h }; if (r.x < 2 || r.x + r.w > w - 2 || r.y < 2 || r.y + r.h > H - m.b) continue; if (placed.some(q => ov(q, r))) continue; if (pts.some(q => ov({ x: q.x - 6, y: q.y - 6, w: 12, h: 12 }, r))) continue; best = r; break; }
    L.box = best || { x: x + 9, y: y - 7, w: L.w, h: L.h }; placed.push(L.box);
  });
  const tx = [20, 50, 100, 200, 500, 1000], ty = []; for (let t = 0; t <= ymax; t += 0.5) ty.push(t);
  const qt = (tx_, ty_, t, a) => `<text x="${tx_}" y="${ty_}" text-anchor="${a}" font-size="13" font-weight="600" fill="${C.sec}">${t}</text>`;
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="مصفوفة القرار">
   <rect x="${m.l}" y="${m.t}" width="${xs - m.l}" height="${ys - m.t}" fill="#f1f5f9"/><rect x="${xs}" y="${ys}" width="${w - m.r - xs}" height="${m.t + ih - ys}" fill="#f1f5f9"/>
   ${ty.map(t => `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="${C.bord}"/><text x="${w - m.r + 6}" y="${Y(t) + 4}" font-size="12" fill="${C.sec}">${nf(t, 1)}</text>`).join('')}
   ${tx.map(t => `<text x="${X(t)}" y="${H - m.b + 16}" text-anchor="middle" font-size="12" fill="${C.sec}">${nf(t)}</text>`).join('')}
   <line x1="${xs}" x2="${xs}" y1="${m.t}" y2="${m.t + ih}" stroke="${C.sec}" stroke-dasharray="5 4"/><line x1="${m.l}" x2="${w - m.r}" y1="${ys}" y2="${ys}" stroke="${C.sec}" stroke-dasharray="5 4"/>
   <text x="${xs + 5}" y="${H - m.b - 6}" font-size="12" fill="${C.sec}">100 كتاب</text><text x="${m.l + 4}" y="${ys - 5}" font-size="12" fill="${C.sec}">المتوسط ${nf(MOY, 2)}</text>
   ${qt(m.l + 8, m.t + 16, 'يستحق التعزيز', 'start')}${qt(w - m.r - 8, m.t + 16, 'ركيزة', 'end')}${qt(m.l + 8, ys + 20, 'قسم صغير قليل الإعارة', 'start')}${qt(w - m.r - 8, ys + 20, 'يحتاج مراجعة', 'end')}
   <text x="${(m.l + w - m.r) / 2}" y="${H - 6}" text-anchor="middle" font-size="13" fill="${C.sec}">عدد الكتب في الرفوف (مقياس لوغاريتمي) ←</text>
   ${lab.map(L => `<text x="${L.box.x}" y="${L.box.y + 12}" font-size="12.5" fill="${C.texte}" opacity="${att(L.p.r.categorie_ar) ? 0.3 : 1}">${L.p.r.categorie_ar}</text>`).join('')}
   ${pts.map(p => `<circle data-act="cat" data-v="${esc(p.r.categorie_ar)}" cx="${p.x}" cy="${p.y}" r="${S.categorie === p.r.categorie_ar ? 9 : 6}" fill="${FAM[p.r.famille_ar]}" stroke="${S.categorie === p.r.categorie_ar ? C.texte : '#fff'}" stroke-width="2" opacity="${att(p.r.categorie_ar) ? 0.3 : 1}" style="cursor:pointer"><title>${esc(p.r.categorie_ar)} · ${nf(p.r.livres)} كتابا · ${nf(p.r.prets_par_livre, 2)} إعارة لكل كتاب · ${p.r.quadrant_ar}</title></circle>`).join('')}
  </svg>`;
}

/* ---------- 4 · الإعارات عبر الزمن ---------- */
PAGE.p4 = () => {
  const pm = D.prets_mois, ok = pm.filter(r => !r.mois_incomplet), m25 = num('prets_mois_2025'), m26 = num('prets_mois_2026');
  const sem = D.prets_jour_semaine, best = [...sem].sort((a, b) => b.moyenne_par_jour_avec_pret - a.moyenne_par_jour_avec_pret)[0], worst = [...sem].sort((a, b) => a.moyenne_par_jour_avec_pret - b.moyenne_par_jour_avec_pret)[0];
  const pj = D.prets_jour, nz = pj.filter(r => r.jour_sans_pret).length;
  const top = a => { const r = ok.filter(x => x.annee === a).sort((p, q) => q.prets - p.prets)[0]; return `${r.mois_ar} ${a} (${r.prets})`; };
  const med = num('duree_mediane_jours'), p30 = num('part_plus_30_jours');
  return entete('الإعارات عبر الزمن', `من يناير 2024 إلى ${DATE_AR(DATE_DONNEES)}`) + `<div class="grille">
   ${carte('s12', `الإعارات تعاود الارتفاع: ${nf(m26, 1)} شهريا في 2026 مقابل ${nf(m25, 1)} في 2025 (أكتوبر 2026 غير مكتمل)`, 'الأعمدة: الإعارات في كل شهر (من اليمين إلى اليسار)؛ الخط الرمادي: المتوسط على 3 أشهر.', `<div class="defil">${graph(w => serie(w))}</div>`)}
   ${carte('s6', `أعلى شهر: ${top(2024)} في 2024، ${top(2025)} في 2025، ${top(2026)} في 2026`, 'كل سنة بخط: لمقارنة المواسم. أكتوبر 2026 غير مكتمل ولا يظهر.', `<div class="defil">${graph(w => annees(w))}</div>`)}
   ${carte('s6', `${best.jour_ar} أنشط الأيام: ${nf(best.moyenne_par_jour_avec_pret, 1)} إعارة في اليوم، مقابل ${nf(worst.moyenne_par_jour_avec_pret, 1)} يوم ${worst.jour_ar}`, 'متوسط الإعارات في الأيام التي سُجلت فيها إعارة واحدة على الأقل، من السبت إلى الجمعة.', rangs(sem, { v: r => r.moyenne_par_jour_avec_pret, nom: r => r.jour_ar, val: r => nf(r.moyenne_par_jour_avec_pret, 1), mis: r => r === best }))}
   ${carte('s12', `${pct(nz / pj.length, 0)} من الأيام (${nf(nz)} من ${nf(pj.length)}) لا تسجل أي إعارة`, 'كل مربع يوم؛ الأسبوع في عمود (الأقدم إلى اليمين). المربع الأبيض ذو الإطار الرمادي = يوم بلا إعارة (قد تكون المكتبة مغلقة في بعض هذه الأيام).', `<div class="defil">${graph(w => calendrier(w))}</div>`)}
   ${carte('s12', `المدة الوسيطة للإعارة ${nf(med)} يوما، وذروتان عند 7 و14 يوما؛ ${pct(p30, 0)} من الإعارات تتجاوز 30 يوما`, `عدد الإعارات حسب مدتها بالأيام (الأقصر إلى اليمين). ملاحظة: المدة معروفة لـ ${nf(durTotal())} إعارة فقط من ${nf(num('prets_total_mois'))}، على الأرجح لأن بقية الكتب لم تُعَد بعد.`, `<div class="defil">${graph(w => durees(w))}</div>`)}
  </div>`;
};
const niceMax = v => { const s = [20, 50, 100, 150, 200, 250, 300, 400, 500, 1000]; return s.find(x => x >= v * 1.05) || Math.ceil(v / 100) * 100; };
function serie(w) {
  w = Math.max(w, 760); const rows = D.prets_mois, n = rows.length, H = 330, m = { t: 14, r: 40, b: 62, l: 10 }, iw = w - m.l - m.r, st = iw / n, bw = st * 0.72;
  const ymax = niceMax(Math.max(...rows.map(r => r.prets))), X = i => w - m.r - (i + 0.5) * st, Y = v => H - m.b - v / ymax * (H - m.t - m.b);
  const ok = rows.map((r, i) => [r, i]).filter(([r]) => !r.mois_incomplet), rec = ok.reduce((a, b) => b[0].prets > a[0].prets ? b : a), cre = ok.reduce((a, b) => b[0].prets < a[0].prets ? b : a);
  const line = ok.filter(([r]) => r.moyenne_3_mois != null).map(([r, i], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)},${Y(r.moyenne_3_mois).toFixed(1)}`).join('');
  const ticks = []; for (let t = 0; t <= ymax; t += ymax / 4) ticks.push(t);
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="الإعارات الشهرية">
   <defs><pattern id="hach" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><rect width="3" height="6" fill="${C.alerte}"/></pattern></defs>
   ${ticks.map(t => `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="${C.bord}"/><text x="${w - m.r + 6}" y="${Y(t) + 4}" font-size="12" fill="${C.sec}">${nf(t)}</text>`).join('')}
   ${rows.map((r, i) => `<rect x="${X(i) - bw / 2}" y="${Y(r.prets)}" width="${bw}" height="${Y(0) - Y(r.prets)}" rx="2" fill="${r.mois_incomplet ? 'url(#hach)' : (r === rec[0] ? C.petrole : C.clair)}" ${r.mois_incomplet ? `stroke="${C.alerte}" stroke-width="1.5"` : ''}><title>${r.mois_ar} ${r.annee}: ${r.prets} إعارة${r.mois_incomplet ? ' (غير مكتمل)' : ''}</title></rect>
     ${r.mois_num % 3 === 1 ? `<text x="${X(i)}" y="${H - m.b + 16}" text-anchor="middle" font-size="12" fill="${C.sec}">${r.mois_ar}</text>` : ''}${r.mois_num === 1 ? `<text x="${X(i)}" y="${H - m.b + 33}" text-anchor="middle" font-size="13" font-weight="700" fill="${C.petrole}">${r.annee}</text>` : ''}`).join('')}
   <path d="${line}" fill="none" stroke="#64748b" stroke-width="2.5"/>
   <text x="${X(rec[1]) - bw / 2 - 6}" y="${Y(rec[0].prets) + 12}" text-anchor="end" font-size="13" font-weight="700" fill="${C.petrole}">الأعلى: ${rec[0].prets} (${rec[0].mois_ar} ${rec[0].annee})</text>
   <line x1="${X(cre[1])}" x2="${X(cre[1])}" y1="${Y(cre[0].prets) - 3}" y2="${Y(ymax * 0.86) + 6}" stroke="${C.sec}"/><text x="${X(cre[1])}" y="${Y(ymax * 0.86)}" text-anchor="middle" font-size="13" font-weight="700" fill="${C.sec}">الأدنى: ${cre[0].prets} (${cre[0].mois_ar} ${cre[0].annee})</text>
   ${rows[rows.length - 1].mois_incomplet ? `<text x="${m.l}" y="${H - 6}" font-size="13" font-weight="600" fill="${C.alerte}">▨ ${rows[n - 1].mois_ar} ${rows[n - 1].annee}: غير مكتمل (حتى ${DATE_AR(DATE_DONNEES)})</text>` : ''}
   <line x1="${w - m.r - 24}" x2="${w - m.r}" y1="${H - 8}" y2="${H - 8}" stroke="#64748b" stroke-width="2.5"/><text x="${w - m.r - 30}" y="${H - 4}" text-anchor="end" font-size="12.5" fill="${C.sec}">المتوسط على 3 أشهر</text></svg>`;
}
function annees(w) {
  w = Math.max(w, 560); const H = 290, m = { t: 14, r: 38, b: 30, l: 90 }, iw = w - m.l - m.r, ys = [2024, 2025, 2026];
  const ok = D.prets_mois.filter(r => !r.mois_incomplet), ymax = niceMax(Math.max(...ok.map(r => r.prets)));
  const X = mn => w - m.r - (mn - 1) / 11 * iw, Y = v => H - m.b - v / ymax * (H - m.t - m.b), stl = { 2024: ['#6f9bb3', '2 5', 2.5], 2025: ['#6f9bb3', '9 5', 2.5], 2026: [C.petrole, '', 3.5] };
  const mois = D.prets_mois.slice(0, 12), ticks = []; for (let t = 0; t <= ymax; t += ymax / 4) ticks.push(t);
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="الإعارات الشهرية حسب السنة">
   ${ticks.map(t => `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="${C.bord}"/><text x="${w - m.r + 6}" y="${Y(t) + 4}" font-size="12" fill="${C.sec}">${nf(t)}</text>`).join('')}
   ${mois.map(r => `<text x="${X(r.mois_num)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="${C.sec}">${r.mois_ar}</text>`).join('')}
   ${ys.map(a => { const pts = ok.filter(r => r.annee === a); const d = pts.map((r, i) => `${i ? 'L' : 'M'}${X(r.mois_num).toFixed(1)},${Y(r.prets).toFixed(1)}`).join(''), l = pts[pts.length - 1];
    return `<path d="${d}" fill="none" stroke="${stl[a][0]}" stroke-width="${stl[a][2]}" stroke-dasharray="${stl[a][1]}"/>${pts.map(r => `<circle cx="${X(r.mois_num)}" cy="${Y(r.prets)}" r="3" fill="${stl[a][0]}"><title>${r.mois_ar} ${a}: ${r.prets}</title></circle>`).join('')}<text x="${X(l.mois_num) - 8}" y="${Y(l.prets) + 4}" text-anchor="end" font-size="13.5" font-weight="700" fill="${a === 2026 ? C.petrole : '#4f7a91'}">${a}</text>`; }).join('')}</svg>`;
}
function calendrier(w) {
  const cell = 14, gap = 2, st = cell + gap, lab = 64, jours = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const rows = D.prets_jour, vals = rows.filter(r => r.prets > 0).map(r => r.prets).sort((a, b) => a - b), q = p => vals[Math.floor(p * (vals.length - 1))];
  const th = [q(0.2), q(0.4), q(0.6), q(0.8)], bin = v => v === 0 ? -1 : th.filter(t => v > t).length;
  const cols = ['#dbe9f0', SEQ[1], SEQ[2], SEQ[3], SEQ[4]], W = lab + 54 * st + 8;
  const years = [...new Set(rows.map(r => r.annee))], bloc = 7 * st + 48; let out = '';
  years.forEach((a, k) => {
    const y0 = k * bloc + 38, d0 = Date.UTC(a, 0, 1), r0 = (new Date(d0).getUTCDay() + 1) % 7;
    out += `<text x="${W - 4}" y="${y0 - 24}" text-anchor="end" font-size="15" font-weight="700" fill="${C.petrole}">${a}</text>`;
    jours.forEach((j, r) => out += `<text x="${W - 4}" y="${y0 + r * st + 11.5}" text-anchor="end" font-size="12" fill="${C.sec}">${j}</text>`);
    let lastM = -1;
    rows.filter(r => r.annee === a).forEach(r => {
      const [yy, mm, dd] = r.date.split('-').map(Number), t = Date.UTC(yy, mm - 1, dd), doy = Math.round((t - d0) / 864e5), row = (new Date(t).getUTCDay() + 1) % 7, col = Math.floor((doy + r0) / 7);
      const x = W - lab - (col + 1) * st + gap, b = bin(r.prets);
      if (mm !== lastM) { lastM = mm; out += `<text x="${x + cell}" y="${y0 - 6}" text-anchor="end" font-size="12" fill="${C.sec}">${D.prets_mois[mm - 1].mois_ar}</text>`; }
      out += `<rect x="${x}" y="${y0 + row * st}" width="${cell}" height="${cell}" rx="2" fill="${b < 0 ? '#fff' : cols[b]}" stroke="${b < 0 ? '#cbd5e1' : 'none'}"><title>${r.date} · ${r.jour_ar}: ${r.prets} إعارة</title></rect>`;
    });
  });
  const leg = [['بلا إعارة', '#fff', '#cbd5e1'], [`1–${th[0]}`, cols[0]], [`${th[0] + 1}–${th[1]}`, cols[1]], [`${th[1] + 1}–${th[2]}`, cols[2]], [`${th[2] + 1}–${th[3]}`, cols[3]], [`${th[3] + 1}+`, cols[4]]];
  const H = years.length * bloc + 40, ly = H - 22;
  out += leg.map((l, i) => `<rect x="${W - 6 - i * 92 - 14}" y="${ly}" width="14" height="14" rx="2" fill="${l[1]}" stroke="${l[2] || 'none'}"/><text x="${W - 6 - i * 92 - 20}" y="${ly + 12}" text-anchor="end" font-size="12" fill="${C.sec}">${l[0]}</text>`).join('');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="تقويم الإعارات اليومية">${out}</svg>`;
}
function durees(w) {
  w = Math.max(w, 640); const d = D.durees, n = d.length, H = 300, m = { t: 20, r: 40, b: 46, l: 10 }, iw = w - m.l - m.r, st = iw / n, bw = st * 0.8;
  const ymax = niceMax(Math.max(...d.map(r => r.prets))), X = i => w - m.r - (i + 0.5) * st, Y = v => H - m.b - v / ymax * (H - m.t - m.b);
  const med = num('duree_mediane_jours'), iMed = d.findIndex(r => r.jours === med), p30 = num('part_plus_30_jours'), ticks = []; for (let t = 0; t <= ymax; t += ymax / 4) ticks.push(t);
  const dernier = d[n - 1], pics = [7, 14];
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="توزيع مدد الإعارة">
   <defs><pattern id="hach2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><rect width="3" height="6" fill="${C.moy}"/></pattern></defs>
   ${ticks.map(t => `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="${C.bord}"/><text x="${w - m.r + 6}" y="${Y(t) + 4}" font-size="12" fill="${C.sec}">${nf(t)}</text>`).join('')}
   ${d.map((r, i) => `<rect x="${X(i) - bw / 2}" y="${Y(r.prets)}" width="${bw}" height="${Y(0) - Y(r.prets)}" fill="${i === n - 1 ? 'url(#hach2)' : pics.includes(r.jours) ? C.petrole : C.clair}" ${i === n - 1 ? `stroke="${C.moy}"` : ''}><title>${r.jours}${i === n - 1 ? ' يوما فأكثر' : ' يوما'}: ${r.prets} إعارة</title></rect>`).join('')}
   ${[0, 7, 14, 30, 60].map(j => `<text x="${X(j)}" y="${H - m.b + 16}" text-anchor="middle" font-size="12" fill="${C.sec}">${j}</text>`).join('')}
   <text x="${X(n - 1)}" y="${H - m.b + 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${C.petrole}">+91</text>
   <text x="${(m.l + w - m.r) / 2}" y="${H - 6}" text-anchor="middle" font-size="13" fill="${C.sec}">مدة الإعارة (بالأيام)</text>
   ${pics.map(j => { const r = d.find(x => x.jours === j); return `<text x="${X(j) - 6}" y="${Y(r.prets) - 6}" text-anchor="middle" font-size="13" font-weight="700" fill="${C.petrole}">${j} يوما: ${r.prets}</text>`; }).join('')}
   <line x1="${X(iMed)}" x2="${X(iMed)}" y1="${m.t - 8}" y2="${Y(0)}" stroke="${C.texte}" stroke-dasharray="4 3"/><text x="${X(iMed) - 6}" y="${m.t}" text-anchor="start" font-size="13" font-weight="700" fill="${C.texte}">◂ الوسيط: ${med} يوما</text>
   <line x1="${X(30.5 - 0.5) + st / 2}" x2="${X(30.5 - 0.5) + st / 2}" y1="${Y(ymax * 0.55)}" y2="${Y(0)}" stroke="${C.sec}" stroke-dasharray="2 3"/><text x="${X(30) - st}" y="${Y(ymax * 0.55) - 4}" text-anchor="end" font-size="13" font-weight="600" fill="${C.sec}">بعد 30 يوما: ${pct(p30, 1)} من الإعارات ◂</text>
   <text x="${m.l}" y="${Y(dernier.prets) - 8}" text-anchor="start" font-size="12.5" font-weight="700" fill="${C.petrole}">91 يوما فأكثر: ${dernier.prets}</text></svg>`;
}

/* ---------- 5 · الرفوف ---------- */
PAGE.p5 = () => {
  const ex = D.exemplaires.map(r => ({ ...r, n: Number(r.exemplaires) })).filter(r => inScope(r.categorie_ar)), ex3 = ex.filter(r => r.n >= 3), mx = ex[0] ? [...ex].sort((a, b) => b.n - a.n)[0] : null;
  const dist = D.exemplaires_distribution.map(r => ({ ...r, titres: Number(r.titres) })), tt = sum(dist, r => r.titres), p3 = dist.filter(r => !['1', '2'].includes(r.exemplaires)).reduce((s, r) => s + r.titres, 0);
  const se = D.series.filter(r => inScope(r.categorie_ar)), inc = se.filter(r => r.complete !== 'True').sort((a, b) => b.nb_manquants - a.nb_manquants), pire = inc[0];
  const liste = S.tousTitres ? ex3 : ex3.slice(0, 20);
  const cotes = r => { const c = r.cotes.split(' '); return c.slice(0, 3).join('، ') + (c.length > 3 ? ' …' : ''); };
  const f = S.famille || S.categorie ? ' (التصفية نشطة)' : '';
  return entete('الرفوف: ماذا نسحب وماذا نكمل؟', 'عناوين متكررة تشغل مكانا، وسلاسل ناقصة تنتظر مجلداتها.') + `<div class="grille">
   ${carte('s7', mx ? `${nf(ex3.length)} عنوانا له 3 نسخ أو أكثر${f}؛ أكثرها تكرارا «${mx.titre_oeuvre}» بـ ${nf(mx.n)} نسخة` : 'لا توجد عناوين متعددة النسخ ضمن التصفية', 'عدد النسخ لكل عنوان مع أرقام التصنيف (الأولى فقط).', rangs(liste, { v: r => r.n, max: mx?.n, nom: r => `${esc(r.titre_oeuvre)}${r.volume ? ' ج' + r.volume : ''}<small class="cote">${esc(cotes(r))}</small>`, val: r => nf(r.n), mis: r => r === ex3[0] }) + (ex3.length > 20 ? `<p><button class="btn sec" data-act="toggle" data-v="tousTitres">${S.tousTitres ? 'عرض الأعلى 20 فقط' : `عرض الكل (${ex3.length})`}</button></p>` : ''))}
   ${carte('s5', `${pct(dist[0].titres / tt, 0)} من العناوين بنسخة واحدة، و${nf(p3)} فقط بثلاث نسخ أو أكثر`, 'عدد العناوين حسب عدد نسخها (كل المكتبة).', rangs(dist, { v: r => r.titres, nom: r => r.exemplaires === '1' ? 'نسخة واحدة' : (r.exemplaires === '2' ? 'نسختان' : r.exemplaires + (r.exemplaires.includes('و') ? '' : ' نسخ')).replace('5 et plus', '5 نسخ فأكثر'), val: r => nf(r.titres), mis: r => !['1', '2'].includes(r.exemplaires) && false }))}
   ${carte('s12', pire ? `${nf(inc.length)} سلسلة من ${nf(se.length)} ناقصة (${pct(inc.length / se.length, 0)}): أكثرها نقصا «${pire.titre_oeuvre}» ينقصها ${nf(pire.nb_manquants)} مجلدات` : 'كل السلاسل مكتملة ضمن التصفية', 'مربع ممتلئ داكن = المجلد موجود؛ مربع بإطار أحمر متقطع = المجلد ناقص (الرقم مكتوب داخله).', `<div class="series-liste">${(S.toutesSeries ? inc : inc.slice(0, 15)).map(r => { const pres = new Set(r.volumes_presents.split(' ').map(Number)), tot = Number(r.dernier); return `<div class="serie"><div class="t">${esc(r.titre_oeuvre)}</div><div class="m">${esc(r.categorie_ar)}${r.auteur ? ' · ' + esc(r.auteur) : ''} · موجود ${r.nb_presents} من ${tot}، <span class="alerte-txt">ناقص ${r.nb_manquants}</span></div><div class="cases">${Array.from({ length: tot }, (_, i) => i + 1).map(v => `<span class="${pres.has(v) ? 'p' : 'm'}" title="${pres.has(v) ? 'موجود' : 'ناقص'}">${v}</span>`).join('')}</div></div>`; }).join('')}</div>` + (inc.length > 15 ? `<p><button class="btn sec" data-act="toggle" data-v="toutesSeries">${S.toutesSeries ? 'عرض الأولى 15 فقط' : `عرض كل السلاسل (${inc.length})`}</button></p>` : ''))}
  </div>`;
};

/* ---------- 6 · الفهرس ---------- */
PAGE.p6 = () => {
  const fams = Object.keys(FAM), cats = CU.filter(r => !S.famille || r.famille_ar === S.famille).sort((a, b) => a.categorie_ar.localeCompare(b.categorie_ar, 'ar')), langs = D.langues;
  const opt = (v, t, s) => `<option value="${esc(v)}"${s ? ' selected' : ''}>${esc(t)}</option>`;
  return entete('الفهرس: أين هذا الكتاب؟', 'اكتب العنوان أو المؤلف أو رقم التصنيف؛ الإملاء التقريبي مقبول (بدون همزات ولا تشكيل).') + `<div class="carte"><div class="form">
    <div class="f4"><label for="q">العنوان أو رقم التصنيف</label><input id="q" type="search" value="${esc(S.q)}" placeholder="مثال: الايام  أو  810.367" autocomplete="off"></div>
    <div class="f3"><label for="qa">المؤلف</label><input id="qa" type="search" value="${esc(S.qa)}" placeholder="مثال: طه حسين" autocomplete="off"></div>
    <div class="f3"><label for="sc">القسم</label><select id="sc">${opt('', 'كل الأقسام', !S.categorie)}${cats.map(r => opt(r.categorie_ar, r.categorie_ar, S.categorie === r.categorie_ar)).join('')}</select></div>
    <div class="f2"><button class="btn" style="width:100%" data-act="search">بحث</button></div>
    <div class="f4"><label for="sf">العائلة</label><select id="sf">${opt('', 'كل العائلات', !S.famille)}${fams.map(f => opt(f, f, S.famille === f)).join('')}</select></div>
    <div class="f3"><label for="sl">اللغة</label><select id="sl">${opt('', 'كل اللغات', !S.langue)}${langs.map(l => opt(l.langue_ar, l.langue_ar, S.langue === l.langue_ar)).join('')}</select></div>
    <div class="f3"><button class="btn sec" style="width:100%" data-act="reset">مسح الكل</button></div></div>
    <div class="resume"><span id="nres"></span><span class="note" id="tol" style="margin:0"></span></div>
    <div class="cadre"><div id="res"></div></div><p id="plus"></p></div>`;
};
function cherche() {
  const toks = String(S.q).trim().split(/\s+/).filter(Boolean), cotes = [], mots = [];
  toks.forEach(t => /^\d+(\.\d+)?(-b)?$/.test(t) ? cotes.push(t) : normaliser(t).split(' ').filter(Boolean).forEach(x => mots.push(x)));
  const aut = normaliser(S.qa).split(' ').filter(Boolean);
  return D.catalogue.filter(r =>
    (!S.famille || r.famille_ar === S.famille) && (!S.categorie || r.categorie_ar === S.categorie) && (!S.langue || r.langue_ar === S.langue) &&
    cotes.every(c => c.includes('.') ? (r.book_id === c || r.id_unique === c) : r.classe === c) &&
    mots.every(x => r.recherche.includes(x)) && aut.every(x => r._a.includes(x)));
}
function majCatalogue() {
  const rs = cherche().sort((a, b) => a.title.localeCompare(b.title, 'ar')), el = document.getElementById('res'); if (!el) return;
  document.getElementById('nres').textContent = `${nf(rs.length)} نتيجة من ${nf(D.catalogue.length)} نسخة`;
  document.getElementById('tol').textContent = S.q && normaliser(S.q) !== S.q.trim().toLowerCase() ? `بحثنا عن: ${normaliser(S.q)}` : '';
  const vis = rs.slice(0, S.max);
  el.innerHTML = rs.length ? `<table class="t cartes"><thead><tr><th>رقم التصنيف</th><th>العنوان</th><th>المؤلف</th><th>القسم</th><th>نسخ العنوان</th></tr></thead><tbody>${vis.map(r => `<tr><td class="cote" data-l="رقم التصنيف">${esc(r.id_unique)}</td><td class="titre" data-l="العنوان">${esc(r.title) || '<span class="alerte-txt">⚠ بلا عنوان</span>'}</td><td data-l="المؤلف">${esc(r.auteur_reference) || '<span class="alerte-txt">⚠ غير مذكور</span>'}</td><td data-l="القسم">${esc(r.categorie_ar)}</td><td data-l="النسخ">${nf(r.n)}</td></tr>`).join('')}</tbody></table>` : `<div class="vide">لا توجد نتائج. جرّب كلمة أقصر أو امسح التصفية.</div>`;
  document.getElementById('plus').innerHTML = rs.length > S.max ? `<button class="btn sec" data-act="more">عرض 150 نتيجة أخرى (${nf(rs.length - S.max)} متبقية)</button>` : '';
}

/* ---------- 7 · الجودة ---------- */
PAGE.p7 = () => {
  const an = D.anomalies, nex = num('exemplaires'), fiches = an.length, motifs = {}; an.forEach(r => motifs[r.motif_verification] = (motifs[r.motif_verification] || 0) + 1);
  const ms = Object.entries(motifs).sort((a, b) => b[1] - a[1]), cols = ms.map(m => m[0]);
  const hm = D.anomalies_par_categorie.map(r => ({ cat: r.categorie_ar, v: cols.map(c => Number(r[c] || 0)), t: sum(cols, c => Number(r[c] || 0)) })).filter(r => r.t > 0).sort((a, b) => b.t - a.t), mx = Math.max(...hm.flatMap(r => r.v), 1);
  const c1 = hm[0], c2 = hm[1];
  return entete('جودة الفهرس: ماذا يصحّح المتطوعون؟', 'الأخطاء التي لا يمكن تصحيحها آليا: تُراجع والكتاب في اليد.') + `<div class="grille">
   <div class="tuile alerte s4"><div class="v">${nf(fiches)}</div><div class="l">بطاقة تحتاج مراجعة</div><span class="c">⚠ ${pct(fiches / nex, 1)} من ${nf(nex)} بطاقة</span></div>
   ${carte('s8', `«${MOTIF_AR[ms[0][0]]}» أكثر الأخطاء شيوعا: ${nf(ms[0][1])} بطاقة من ${nf(fiches)}`, 'عدد البطاقات حسب سبب المراجعة.', rangs(ms, { v: r => r[1], nom: r => MOTIF_AR[r[0]], val: r => nf(r[1]), mis: r => r === ms[0], col: r => r === ms[0] ? null : null, clic: 'motif', key: r => r[0], sel: r => S.motif === r[0] }))}
   ${carte('s12', c1 ? `تتركز الأخطاء في ${c1.cat} (${nf(c1.t)}) و${c2 ? c2.cat + ' (' + nf(c2.t) + ')' : ''}` : 'لا أخطاء', 'القسم × سبب المراجعة؛ الرقم في كل خلية هو عدد البطاقات، واللون الأغمق = أكثر.', `<div class="defil"><table class="h"><thead><tr><th class="r">القسم</th>${cols.map(c => `<th>${MOTIF_AR[c]}</th>`).join('')}<th>المجموع</th></tr></thead><tbody>${hm.map(r => `<tr><th class="r">${r.cat}</th>${r.v.map(v => { const bg = v ? seq(0.15 + 0.85 * v / mx) : '#fff'; return `<td style="background:${bg};color:${lum(bg.length === 7 ? bg : '#ffffff') < 140 ? '#fff' : C.texte}">${v || '·'}</td>`; }).join('')}<td><b>${r.t}</b></td></tr>`).join('')}</tbody></table></div>`)}
   ${carte('s12', 'قائمة البطاقات المطلوب تصحيحها', 'يمكن تصفيتها بالقسم أو العائلة (من الأعلى) أو بالسبب، ثم تصديرها كملف يفتحه Excel.', `<div class="form"><div class="f4"><label for="sm">سبب المراجعة</label><select id="sm"><option value="">كل الأسباب</option>${cols.map(c => `<option value="${esc(c)}"${S.motif === c ? ' selected' : ''}>${MOTIF_AR[c]}</option>`).join('')}</select></div><div class="f3"><button class="btn" data-act="export" style="width:100%">⬇ تصدير القائمة (CSV)</button></div></div><div class="resume"><span id="nfi"></span></div><div class="cadre"><div id="fiches"></div></div>`)}
   ${carte('s12', 'سجل التصحيحات الآلية', 'ما غيّره البرنامج تلقائيا في الفهرس قبل العرض (وليس ما يحتاج مراجعة): كل سطر قبل/بعد مع القاعدة.', `<div class="cadre"><table class="t cartes"><thead><tr><th>رقم التصنيف</th><th>الخانة</th><th>قبل</th><th>بعد</th><th>القاعدة</th></tr></thead><tbody>${D.journal_nettoyage.map(r => `<tr><td class="cote" data-l="رقم التصنيف">${esc(r.book_id)}</td><td data-l="الخانة">${r.champ === 'title' ? 'العنوان' : 'المؤلف'}</td><td data-l="قبل">${esc(r.avant)}</td><td data-l="بعد">${esc(r.apres) || '(فارغ)'}</td><td data-l="القاعدة">${esc(r.regle)}</td></tr>`).join('')}</tbody></table></div>`)}
  </div>`;
};
const fichesFiltrees = () => D.anomalies.filter(r => inScope(r.categorie_ar) && (!S.motif || r.motif_verification === S.motif));
function majFiches() {
  const rs = fichesFiltrees(), el = document.getElementById('fiches'); if (!el) return;
  document.getElementById('nfi').textContent = `${nf(rs.length)} بطاقة`;
  el.innerHTML = rs.length ? `<table class="t cartes"><thead><tr><th>رقم التصنيف</th><th>القسم</th><th>سبب المراجعة</th><th>المؤلف</th><th>العنوان</th></tr></thead><tbody>${rs.map(r => `<tr><td class="cote" data-l="رقم التصنيف">${esc(r.id_unique)}</td><td data-l="القسم">${esc(r.categorie_ar)}</td><td data-l="السبب"><span class="alerte-txt">⚠ ${esc(r.motif_ar)}</span></td><td data-l="المؤلف">${esc(r.author) || '—'}</td><td class="titre" data-l="العنوان">${esc(r.title) || '—'}</td></tr>`).join('')}</tbody></table>` : '<div class="vide">لا توجد بطاقات ضمن هذه التصفية.</div>';
}
function exporter() {
  const rs = fichesFiltrees(), q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const csv = '\uFEFF' + ['رقم التصنيف,القسم,سبب المراجعة,المؤلف,العنوان', ...rs.map(r => [r.id_unique, r.categorie_ar, r.motif_ar, r.author, r.title].map(q).join(','))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'fiches_a_verifier.csv'; document.body.appendChild(a); a.click(); a.remove();
}

/* ---------- démarrage ---------- */
const h0 = location.hash.slice(1); if (PAGE[h0]) S.page = h0;
render();
