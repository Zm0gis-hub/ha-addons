/* Ūkis – namų užduočių programa */
'use strict';

// ============================================================ pagalbinės
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let view = $('#view');   // kur piešiama (plačiame ekrane užduotis piešiama į #pane)
const mainView = view;
let S = null;   // visa būsena iš serverio
let I = {};     // id -> įrašas kiekvienai lentelei
const UI = (() => { try { return JSON.parse(localStorage.getItem('ukis_ui') || '{}'); } catch (e) { return {}; } })();
UI.col = UI.col || {}; UI.showDone = UI.showDone || {};
function saveUI() { try { localStorage.setItem('ukis_ui', JSON.stringify(UI)); } catch (e) { } }
// tema (Auto / Šviesi / Tamsi) – kiekviename įrenginyje atskirai; perjungia @media (prefers-color-scheme) taisykles
function applyTheme() {
  const t = UI.theme || 'auto';
  const walk = rules => { for (const r of rules) {
    if (r.media && r.cssRules) {
      if (r._orig === undefined) r._orig = r.media.mediaText;
      const o = r._orig;
      if (/prefers-color-scheme/.test(o)) {
        const rest = o.replace(/\(prefers-color-scheme:\s*\w+\)\s*(and\s*)?/i, '').replace(/\s*and\s*$/i, '').trim();
        const on = t === 'auto' ? null : (t === 'dark') === /dark/i.test(o);
        r.media.mediaText = on === null ? o : on ? (rest || 'all') : 'not all';
      }
      walk(r.cssRules);
    }
  } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (e) { } }
  document.documentElement.style.colorScheme = t === 'auto' ? '' : t;
  $$('meta[name=theme-color]').forEach(m => { if (!m.dataset.m) m.dataset.m = m.media; m.media = t === 'auto' ? m.dataset.m : (/dark/.test(m.dataset.m) === (t === 'dark') ? 'all' : 'not all'); });
}
applyTheme();
const fileUrl = fn => window.UKIS_FILE_URL ? window.UKIS_FILE_URL(fn) : 'files/' + encodeURIComponent(fn);

const MONTHS_G = ['sausio', 'vasario', 'kovo', 'balandžio', 'gegužės', 'birželio', 'liepos', 'rugpjūčio', 'rugsėjo', 'spalio', 'lapkričio', 'gruodžio'];
const MONTHS_S = ['saus.', 'vas.', 'kov.', 'bal.', 'geg.', 'birž.', 'liep.', 'rugp.', 'rugs.', 'spal.', 'lapkr.', 'gruod.'];
const DAYS = ['Sekmadienis', 'Pirmadienis', 'Antradienis', 'Trečiadienis', 'Ketvirtadienis', 'Penktadienis', 'Šeštadienis'];
const DAYS_S = ['Sk', 'Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št'];

function toast(msg, action, ms = 3200) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
  t.hidden = false;
  if (action) $('button', t).onclick = () => { t.hidden = true; action.fn(); };
  clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, ms);
}

async function api(path, data) {
  const opt = data === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
  let r;
  try { r = await fetch(path, opt); } catch (e) { toast('Nėra ryšio su serveriu'); throw e; }
  if (r.status === 401) { location.href = 'login.html'; throw new Error('auth'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { toast(j.error || 'Klaida'); throw new Error(j.error || r.status); }
  return j;
}
async function act(name, data, noRender) {
  const h0 = location.hash;
  const res = await api('api/do/' + name, data || {});
  await load(noRender);
  // jei kol buvo saugoma, jau grįžta į kitą langą (pvz. pakeitus pavadinimą ir paspaudus ‹) – perpiešti jį su naujais duomenimis
  if (noRender && location.hash !== h0) { const y = scrollY; render(); scrollTo(0, y); }
  return res;
}
const saveRow = (t, row, noRender) => act('save', { t, row }, noRender);
const delRow = (t, id) => act('delete', { t, id });

async function load(noRender) {
  S = await api('api/state');
  I = {};
  for (const k of Object.keys(S)) if (Array.isArray(S[k])) { I[k] = {}; S[k].forEach(r => I[k][r.id] = r); }
  S.tasks.forEach(t => {
    try { t.tagIds = JSON.parse(t.tags || '[]').map(Number); } catch (e) { t.tagIds = []; }
    try { t.rep = t.repeat ? JSON.parse(t.repeat) : null; } catch (e) { t.rep = null; }
    try { t.rem = JSON.parse(t.remind || '[]') || []; } catch (e) { t.rem = []; }
  });
  if (!noRender) render();
}

// sinchronizacija tarp telefonų
// renkant failą (galerija / kamera) ekrano neperpiešiam
let PICK_AT = 0;
document.addEventListener('click', e => { if (e.target.matches?.('input[type=file]')) PICK_AT = Date.now(); }, true);
['change', 'cancel'].forEach(ev => document.addEventListener(ev, e => { if (e.target.matches?.('input[type=file]')) PICK_AT = 0; }, true));
const busy = () => Date.now() - PICK_AT < 120000 || !$('#sheet').hidden || (document.activeElement && (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable)) || DRAGGING || !!$('.rt-menu');
setInterval(async () => {
  if (!S || document.hidden || busy()) return;
  try {
    const v = await (await fetch('api/version')).json();
    if (v.version !== S.version) { const y = scrollY; await load(); scrollTo(0, y); }
  } catch (e) { }
}, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !busy()) load().catch(() => { }); });

// ---- datos
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ds = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const T = () => S.today;
const diffDays = (a, b) => Math.round((pd(b) - pd(a)) / 86400000);
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const shortDate = s => { const d = pd(s); return `${MONTHS_S[d.getMonth()]} ${d.getDate()}`; };
const longDate = s => { const d = pd(s); return `${DAYS[d.getDay()]}, ${MONTHS_G[d.getMonth()]} ${d.getDate()} d.`; };
const isoWd = s => pd(s).getDay() || 7;
function stamp(iso) { // „spal. 20, 21:30“ / „šiandien 21:30“
  if (!iso) return '';
  const [d, t] = iso.split('T'); const hm = (t || '').slice(0, 5);
  const n = diffDays(d, T());
  return (n === 0 ? 'šiandien' : n === 1 ? 'vakar' : shortDate(d) + (d.slice(0, 4) !== T().slice(0, 4) ? ' ' + d.slice(0, 4) : '')) + (hm ? ' ' + hm : '');
}
function dueInfo(due) {
  if (!due) return null;
  const n = diffDays(T(), due);
  if (n < 0) return { cls: 'over', txt: `Vėluoja ${-n} d.` };
  if (n === 0) return { cls: 'today', txt: 'Šiandien' };
  if (n === 1) return { cls: 'soon', txt: 'Rytoj' };
  if (n < 7) return { cls: 'week', txt: `Po ${n} d. · ${DAYS_S[pd(due).getDay()]}` };
  return { cls: '', txt: shortDate(due) + (due.slice(0, 4) !== T().slice(0, 4) ? ' ' + due.slice(0, 4) : '') };
}

// ---- duomenys
const sectionsSorted = () => [...S.sections].sort((a, b) => a.pos - b.pos || a.id - b.id);
const tagsSorted = () => [...S.tags].sort((a, b) => a.pos - b.pos || a.name.localeCompare(b.name, 'lt'));
const tasksOf = sid => S.tasks.filter(t => t.section_id === sid).sort((a, b) => a.pos - b.pos || a.id - b.id);
const subsOf = tid => S.subtasks.filter(s => s.task_id === tid).sort((a, b) => a.pos - b.pos || a.id - b.id);
const commentsOf = tid => S.comments.filter(c => c.task_id === tid).sort((a, b) => (a.created || '').localeCompare(b.created || '') || a.id - b.id);
const filesOf = tid => S.files.filter(f => f.task_id === tid).sort((a, b) => a.id - b.id);
const secLabel = s => s ? `${s.emoji ? s.emoji + ' ' : ''}${s.name}` : '—';
const tagLabel = g => `${g.emoji ? g.emoji + ' ' : ''}${g.name}`;
function doneVisible(t) {
  if (!t.done) return true;
  if (!t.done_at) return false;
  return diffDays(t.done_at.slice(0, 10), T()) <= (S.settings.done_keep_days ?? 1);
}

const WD_ACC = ['pirmadienį', 'antradienį', 'trečiadienį', 'ketvirtadienį', 'penktadienį', 'šeštadienį', 'sekmadienį'];
const UNITS = { d: ['dieną', 'd.'], w: ['savaitę', 'sav.'], m: ['mėnesį', 'mėn.'], y: ['metus', 'm.'] };
function repText(r) {
  if (!r) return '';
  const u = UNITS[r.unit] || UNITS.w;
  return (r.every == 1 ? 'Kas ' + u[0] : `Kas ${r.every} ${u[1]}`) + (r.unit === 'm' && r.wd != null ? `, pirmą ${WD_ACC[r.wd]}` : '') + (r.type === 'after' ? ' nuo atlikimo' : '');
}
const logsOf = tid => S.task_log.filter(l => l.task_id === tid).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id - a.id);

// ============================================================ maršrutai
const routes = {};
let route = { name: 'list', arg: null };
function go(hash) { location.hash = hash; }
window.addEventListener('hashchange', () => {
  // dar neišsaugotą lauką (pavadinimas, aprašymas) išsaugoti prieš uždarant langą
  const ae = document.activeElement; if (ae && (mainView.contains(ae) || $('#pane').contains(ae)) && (/INPUT|TEXTAREA/.test(ae.tagName) || ae.isContentEditable)) ae.blur();
  const wasSplit = document.body.classList.contains('split');
  closeSheet(); render();
  if (!wasSplit && !document.body.classList.contains('split')) scrollTo(0, 0);
});

function setTop(title, opts = {}) {
  if (PANE) return; // užduotis dešinėje turi savo viršų
  $('#title').textContent = title;
  $('#back').hidden = !opts.back;
  $('#back').onclick = () => opts.back === true ? (history.length > 1 ? history.back() : go('#list')) : go(opts.back);
  $('#top-actions').innerHTML = opts.actions || '';
}
// plačiame ekrane (kompiuteris): visas plotis, o atidaryta užduotis rodoma dešinėje, šalia sąrašo
const WIDE = matchMedia('(min-width: 1000px)');
const TABS = ['list', 'soon', 'find', 'well', 'house'];
let PANE = false;
function render() {
  if (!S) return;
  flushNotes();
  const h = (location.hash || '#list').slice(1).split('/');
  route = { name: h[0] || 'list', arg: h[1] };
  const fn = routes[route.name] || routes.list;
  const tab = { soon: 'soon', find: 'find', list: 'list', well: 'well', wellset: 'well', house: 'house', houseset: 'house' }[route.name] || UI.lastTab || 'list';
  if (TABS.includes(route.name)) { UI.lastTab = route.name; saveUI(); }
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  const pane = $('#pane');
  const split = WIDE.matches && route.name === 'task' && !!I.tasks[route.arg];
  document.body.classList.toggle('split', split);
  if (split) {
    const lt = TABS.includes(UI.lastTab) ? UI.lastTab : 'list';
    const same = pane.dataset.task === route.arg, py = pane.scrollTop;
    routes[lt]();
    $$('[data-task]', mainView).forEach(el => el.classList.toggle('sel', el.dataset.task === route.arg));
    pane.hidden = false;
    PANE = true; view = pane;
    try { routes.task(route.arg); } finally { PANE = false; view = mainView; }
    pane.dataset.task = route.arg;
    if (same) pane.scrollTop = py; else pane.scrollTop = 0;
  } else {
    if (!pane.hidden) { pane.hidden = true; pane.innerHTML = ''; pane.dataset.task = ''; }
    fn(route.arg);
  }
  $$('[data-go]').forEach(el => el.onclick = e => { e.stopPropagation(); go(el.dataset.go); });
}
WIDE.addEventListener('change', () => render());
new ResizeObserver(() => document.documentElement.style.setProperty('--top-h', $('#top').offsetHeight + 'px')).observe($('#top'));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !document.body.classList.contains('split') || !$('#sheet').hidden || $('.rt-menu')) return;
  const ae = document.activeElement;
  if (ae && (ae.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) { ae.blur(); return; }
  go('#' + (UI.lastTab || 'list'));
});

// ---- užduoties eilutė (naudojama visur)
function taskRow(t, o = {}) {
  const di = !t.done && dueInfo(t.due);
  const subs = subsOf(t.id), sd = subs.filter(s => s.done).length;
  const nf = filesOf(t.id).length, nc = commentsOf(t.id).length;
  const tags = t.tagIds.map(id => I.tags[id]).filter(Boolean);
  const meta = [];
  if (o.section) meta.push(`<span class="tk-sec">${esc(secLabel(I.sections[t.section_id]))}</span>`);
  const inHouse = isHouse(t);
  if (inHouse && t.hc === 'butina' && !o.house) meta.push('<span class="tg must">❗ Būtina</span>');
  if (inHouse && t.kind === 'pirkinys') meta.push('<span class="ico">🛒</span>');
  if (inHouse && t.zone && !(o.house && UI.hZone)) meta.push(`<span class="ico">📍 ${esc(t.zone)}</span>`);
  if (di) meta.push(`<span class="due ${di.cls}">📅 ${esc(di.txt)}${t.time ? ' ' + esc(t.time) : ''}</span>`);
  if (t.rem && t.rem.length && !t.done) meta.push('<span class="ico">🔔</span>');
  else if (t.due && t.done) meta.push(`<span class="due">📅 ${esc(shortDate(t.due))}</span>`);
  tags.forEach(g => meta.push(`<span class="tg">${esc(tagLabel(g))}</span>`));
  if (subs.length) meta.push(`<span class="ico ${sd === subs.length ? 'all' : ''}">${sd}/${subs.length}</span>`);
  if (t.rep) meta.push(`<span class="ico" title="${esc(repText(t.rep))}">🔁</span>`);
  if (nf) meta.push(`<span class="ico">📎 ${nf}</span>`);
  if (nc) meta.push(`<span class="ico">💬 ${nc}</span>`);
  if (inHouse && (t.cost_real != null || t.cost_plan != null)) meta.push(`<span class="ico">💶 ${t.cost_real != null ? eurR(t.cost_real) : '~' + eurR(t.cost_plan)}</span>`);
  const pc = subs.length ? Math.round(sd / subs.length * 100) : 0;
  const bar = subs.length ? `<div class="tk-pb ${pc === 100 ? 'full' : ''}" title="${sd}/${subs.length}"><span><i style="width:${pc}%"></i></span><b>${pc}%</b></div>` : '';
  return `<div class="tk ${t.done ? 'done' : ''} ${di ? 'd-' + di.cls : ''} ${subs.length ? 'has-pb' : ''}" ${o.sortable ? 'data-sort' : ''} data-task="${t.id}">
    <button class="ck" data-ck="${t.id}" aria-label="Atlikta"></button>
    <div class="grow tk-b" data-open="${t.id}"><div class="tk-t">${esc(t.title)}</div>${notesText(t.notes).trim() ? `<div class="tk-n">${esc(notesText(t.notes).replace(/\s+/g, ' ').trim())}</div>` : ''}${meta.length ? `<div class="tk-m">${meta.join('')}</div>` : ''}</div>
    <div class="tk-side" data-open="${t.id}">${meta.join('')}</div>
    ${o.sortable && UI.sortMode ? `<span class="mv2"><button data-mv="${t.id}:-1" aria-label="Aukštyn">▲</button><button data-mv="${t.id}:1" aria-label="Žemyn">▼</button></span>` : ''}
    ${bar}
  </div>`;
}
function bindTaskRows(root = view) {
  $$('[data-ck]', root).forEach(b => b.onclick = e => { e.stopPropagation(); toggleDone(I.tasks[b.dataset.ck]); });
  $$('[data-open]', root).forEach(el => el.onclick = () => go('#task/' + el.dataset.open));
}
async function toggleDone(t, skip) {
  if (t.done) { t.done = 0; render(); await saveRow('tasks', { id: t.id, done: 0 }); return; }
  if (!t.rep) { t.done = 1; t.done_at = new Date().toISOString().slice(0, 19); render(); } // greitas atsakas
  const r = await act('task_complete', { id: t.id, skip: !!skip });
  const undo = { label: 'Atšaukti', fn: () => act('task_undo', r.undo) };
  if (r.next) toast(`${skip ? '⏭' : '✓'} ${t.title} · kitas kartas ${dueWord(r.next)}`, undo, 5000);
  else toast('✓ ' + t.title, undo);
  if (!skip && S.well && t.id === S.well.well_read_task) roundSheet();
  else if (!skip && S.well && t.id === S.well.well_salt_buy) costSheet(null, 'druska');
}
function dueWord(d) { const n = diffDays(T(), d); return n === 0 ? 'šiandien' : n === 1 ? 'rytoj' : shortDate(d); }

// ============================================================ UŽDUOTYS (sąrašas su sekcijomis)
let addingIn = null; // sekcija, kurioje atidarytas įvedimo laukelis
routes.list = () => {
  setTop('Ūkis', { actions: `<button class="icon-btn" data-go="#settings" aria-label="Nustatymai">⚙️</button>` });
  const secs = sectionsSorted();
  if (!secs.some(s => s.id === UI.qaSec)) UI.qaSec = secs[0]?.id;
  let h = UI.sortMode ? `<div class="sortbar"><span class="grow">↕️ <b>Tvarkos keitimas</b><br><span class="small">▲ ▼ perkelia užduotį; iš sekcijos krašto – į kaimyninę sekciją</span></span><button class="btn small primary" id="sort-done">Baigti</button></div><div id="tlist" class="sorting">` : `<form id="qa" class="qa" autocomplete="off"><input type="text" id="qa-in" placeholder="＋ Nauja užduotis…" enterkeyhint="done">
    <button type="button" class="qa-sec" id="qa-sec">${esc(secLabel(I.sections[UI.qaSec]))} ▾</button></form>
    <div id="tlist">`;
  if (!UI.sortMode) h = houseBanner() + h;
  for (const s of secs) {
    const all = tasksOf(s.id), vis = all.filter(t => UI.showDone[s.id] || doneVisible(t));
    const open = all.filter(t => !t.done).length, hidden = all.length - vis.length;
    const col = !!UI.col[s.id];
    h += `<div class="sec-h ${col ? 'col' : ''}" data-sort data-sec="${s.id}">
      <button class="sec-tg" data-tg="${s.id}"><span class="chev">›</span><b>${esc(secLabel(s))}</b><span class="cnt">${open || ''}</span></button>
      <button class="icon-btn" data-secm="${s.id}" aria-label="Sekcijos meniu">⋯</button></div>`;
    if (col) continue;
    h += `<div class="tk-card">${vis.map(t => taskRow(t, { sortable: true })).join('')}`;
    if (UI.sortMode) { h += `</div>`; continue; }
    h += addingIn === s.id
      ? `<form class="tk-new" data-newf="${s.id}"><span class="ck ghost"></span><input type="text" placeholder="Užduoties pavadinimas" enterkeyhint="done"></form>`
      : `<div class="tk-add" data-addin="${s.id}">＋ Pridėti užduotį</div>`;
    if (hidden || UI.showDone[s.id]) {
      const nd = all.filter(t => t.done).length;
      h += `<div class="tk-more" data-showdone="${s.id}">${UI.showDone[s.id] ? 'Slėpti senas atliktas' : `✓ Rodyti atliktas (${hidden})`}</div>`;
      void nd;
    }
    h += `</div>`;
  }
  h += `</div><button class="btn block" id="add-sec" style="margin-top:18px">＋ Nauja sekcija</button>`;
  view.innerHTML = h;
  bindTaskRows();

  const qa = $('#qa');
  if (qa) qa.onsubmit = async e => {
    e.preventDefault();
    const inp = $('#qa-in'), title = inp.value.trim();
    if (!title) return;
    inp.value = '';
    await saveRow('tasks', { title, section_id: UI.qaSec }, true);
    render(); $('#qa-in').focus();
    toast(`Pridėta į „${I.sections[UI.qaSec]?.name}“`);
  };
  if ($('#qa-sec')) $('#qa-sec').onclick = () => pickSection(UI.qaSec, sid => { UI.qaSec = sid; saveUI(); render(); });

  $$('[data-tg]').forEach(b => b.onclick = () => { const id = b.dataset.tg; UI.col[id] = !UI.col[id]; saveUI(); render(); });
  $$('[data-secm]').forEach(b => b.onclick = () => sectionMenu(I.sections[b.dataset.secm]));
  $$('[data-showdone]').forEach(b => b.onclick = () => { const id = b.dataset.showdone; UI.showDone[id] = !UI.showDone[id]; saveUI(); render(); });
  $$('[data-addin]').forEach(b => b.onclick = () => { addingIn = +b.dataset.addin; render(); });
  const nf = $('[data-newf]');
  if (nf) {
    const inp = $('input', nf); inp.focus();
    nf.onsubmit = async e => {
      e.preventDefault();
      const title = inp.value.trim();
      if (!title) { addingIn = null; render(); return; }
      await saveRow('tasks', { title, section_id: +nf.dataset.newf }, true);
      render();
    };
    inp.onblur = () => setTimeout(() => { if (addingIn && !inp.value.trim() && document.activeElement !== inp) { addingIn = null; render(); } }, 150);
  }
  $('#add-sec').onclick = () => sectionSheet();

  // tvarka: ilgas paspaudimas (naršyklėje) ir ▲▼ mygtukai (veikia ir HA programėlėje)
  const commitOrder = order => {
    const items = [], seen = new Set();
    let sid = null;
    for (const el of order) {
      if (el.dataset.sec) { sid = +el.dataset.sec; continue; }
      if (sid == null) sid = secs[0].id;
      items.push([+el.dataset.task, sid]); seen.add(+el.dataset.task);
    }
    // paslėptos (atliktos / suskleistos) užduotys lieka savo sekcijų gale
    const bySec = {};
    for (const [tid, s] of items) (bySec[s] = bySec[s] || []).push(tid);
    const full = [];
    for (const s of secs) {
      (bySec[s.id] || []).forEach(tid => full.push([tid, s.id]));
      tasksOf(s.id).filter(t => !seen.has(t.id)).forEach(t => full.push([t.id, s.id]));
    }
    const cnt = {};
    full.forEach(([tid, s]) => { cnt[s] = (cnt[s] ?? -1) + 1; Object.assign(I.tasks[tid], { section_id: s, pos: cnt[s] }); });
    render();
    act('order_tasks', { items: full }, true);
  };
  longPressSort($('#tlist'), '[data-sort]', el => el.matches('.tk'), commitOrder);
  if ($('#sort-done')) $('#sort-done').onclick = () => { UI.sortMode = false; saveUI(); render(); };
  $$('[data-mv]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const [tid, d] = b.dataset.mv.split(':').map(Number);
    const order = $$('#tlist [data-sort]'), el = order.find(x => +x.dataset.task === tid), i = order.indexOf(el);
    const j = i + d, other = order[j];
    if (!other) return;
    if (other.dataset.sec && d < 0 && j === 0) return; // jau pačiame viršuje
    order.splice(i, 1); order.splice(j, 0, el);
    if (other.dataset.sec && d > 0) UI.col[other.dataset.sec] = false;
    commitOrder(order);
    requestAnimationFrame(() => { const n = $(`#tlist [data-task="${tid}"]`); if (n) { n.classList.add('moved'); const r = n.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 90) n.scrollIntoView({ block: 'center' }); } });
  });
};

function pickSection(cur, cb) {
  sheet(`<h3>Į kurią sekciją?</h3><div class="card list">${sectionsSorted().map(s => `<div class="li" data-ps="${s.id}"><span class="grow t">${esc(secLabel(s))}</span>${s.id === cur ? '<b style="color:var(--accent)">✓</b>' : ''}</div>`).join('')}</div>`, () => {
    $$('[data-ps]').forEach(el => el.onclick = () => { closeSheet(); cb(+el.dataset.ps); });
  });
}

function sectionMenu(s) {
  const secs = sectionsSorted(), i = secs.findIndex(x => x.id === s.id);
  sheet(`<h3>${esc(secLabel(s))}</h3><div class="card list">
    <div class="li" id="sm-add"><span class="ic">＋</span><span class="grow t">Pridėti užduotį</span></div>
    <div class="li" id="sm-edit"><span class="ic">✏️</span><span class="grow t">Pervadinti</span></div>
    ${i > 0 ? '<div class="li" id="sm-up"><span class="ic">⬆️</span><span class="grow t">Perkelti aukščiau</span></div>' : ''}
    ${i < secs.length - 1 ? '<div class="li" id="sm-down"><span class="ic">⬇️</span><span class="grow t">Perkelti žemiau</span></div>' : ''}
    ${secs.length > 1 && s.id !== houseSid() ? '<div class="li" id="sm-del" style="color:var(--danger)"><span class="ic">🗑️</span><span class="grow t">Ištrinti sekciją</span></div>' : ''}
  </div>`, () => {
    $('#sm-add').onclick = () => { closeSheet(); UI.col[s.id] = false; saveUI(); addingIn = s.id; render(); };
    $('#sm-edit').onclick = () => sectionSheet(s);
    const mv = d => { const ids = secs.map(x => x.id); ids.splice(i, 1); ids.splice(i + d, 0, s.id); closeSheet(); act('order', { t: 'sections', ids }); };
    if ($('#sm-up')) $('#sm-up').onclick = () => mv(-1);
    if ($('#sm-down')) $('#sm-down').onclick = () => mv(1);
    if ($('#sm-del')) $('#sm-del').onclick = () => sectionDelete(s);
  });
}

// emoji ir pavadinimas vienoje eilutėje (emoji – iš telefono klaviatūros)
function nameRow(v, ph) {
  return `<div class="name-row"><input type="text" name="emoji" class="emo" value="${esc(v?.emoji || '')}" placeholder="emoji" autocomplete="off" aria-label="Emoji">
    <input type="text" name="name" value="${esc(v?.name || '')}" placeholder="${esc(ph)}" aria-label="Pavadinimas"></div>`;
}
// paliekamas tik vienas (paskutinis įvestas) emoji
function oneEmoji(str) {
  str = (str || '').trim();
  if (!str) return '';
  try { const seg = [...new Intl.Segmenter('lt', { granularity: 'grapheme' }).segment(str)].map(x => x.segment).filter(x => x.trim()); return seg[seg.length - 1] || ''; }
  catch (e) { return [...str].slice(-2).join(''); }
}
function bindEmoji(form) {
  const inp = form.elements.emoji;
  inp.addEventListener('input', () => { const one = oneEmoji(inp.value); if (one !== inp.value) inp.value = one; });
}

function sectionSheet(s) {
  formSheet({
    title: s ? 'Sekcija' : 'Nauja sekcija', fields: [],
    pre: nameRow(s, 'Pavadinimas, pvz. Darbai'),
    bind: f => { bindEmoji(f); if (!s) setTimeout(() => f.elements.name.focus(), 50); },
    onSave: async (v, f) => { await saveRow('sections', { id: s?.id, name: f.elements.name.value, emoji: oneEmoji(f.elements.emoji.value) }); },
  });
}
function sectionDelete(s) {
  const n = tasksOf(s.id).length;
  const others = sectionsSorted().filter(x => x.id !== s.id);
  if (!n) { if (confirm(`Ištrinti sekciją „${s.name}“?`)) { closeSheet(); delRow('sections', s.id); } return; }
  sheet(`<h3>Ištrinti „${esc(s.name)}“?</h3><p class="muted">Sekcijoje yra užduočių: ${n}. Ką su jomis daryti?</p>
    <label class="field"><span>Perkelti į</span><select id="sd-to">${others.map(o => `<option value="${o.id}">${esc(secLabel(o))}</option>`).join('')}</select></label>
    <button class="btn primary block" id="sd-move" style="margin-top:14px">Perkelti ir ištrinti sekciją</button>
    <button class="btn danger block" id="sd-all" style="margin-top:10px">Ištrinti kartu su užduotimis</button>`, () => {
    $('#sd-move').onclick = async () => { const to = +$('#sd-to').value; closeSheet(); await act('delete', { t: 'sections', id: s.id, move_to: to }); };
    $('#sd-all').onclick = async () => { if (!confirm(`Tikrai ištrinti ${n} užduotis? To atšaukti negalima.`)) return; closeSheet(); await delRow('sections', s.id); };
  });
}

// ============================================================ ARTIMIAUSI
routes.soon = () => {
  setTop('Artimiausi', { actions: `<button class="icon-btn" data-go="#settings" aria-label="Nustatymai">⚙️</button>` });
  const t0 = T(), sunday = addDays(t0, 7 - isoWd(t0)), nextSunday = addDays(sunday, 7);
  const groups = [
    ['over', 'Pavėluota', d => d < t0],
    ['today', 'Šiandien', d => d === t0],
    ['soon', 'Rytoj', d => d === addDays(t0, 1)],
    ['week', 'Šią savaitę', d => d > addDays(t0, 1) && d <= sunday],
    ['next', 'Kitą savaitę', d => d > sunday && d <= nextSunday],
    ['later', 'Vėliau', d => d > nextSunday],
  ];
  const dated = S.tasks.filter(t => t.due && (!t.done || (doneVisible(t) && t.due >= addDays(t0, -1))))
    .sort((a, b) => a.due.localeCompare(b.due) || (a.time || '99').localeCompare(b.time || '99') || a.done - b.done || a.pos - b.pos);
  let h = '';
  for (const [cls, name, fn] of groups) {
    const list = dated.filter(t => fn(t.due));
    if (!list.length) continue;
    h += `<h2 class="grp-${cls}">${esc(name)}${cls === 'today' || cls === 'soon' ? ` <span class="muted small" style="font-weight:600">${esc(longDate(cls === 'today' ? t0 : addDays(t0, 1)))}</span>` : ''}</h2>
      <div class="tk-card">${list.map(t => taskRow(t, { section: true })).join('')}</div>`;
  }
  view.innerHTML = houseBanner() + (h || `<div class="empty"><span class="big">🌤️</span>Nėra užduočių su data.<br><span class="small">Užduotys be datos čia nerodomos – jos lieka tik sąraše.</span></div>`);
  bindTaskRows();
};

// ============================================================ ŽYMOS IR PAIEŠKA
routes.find = () => {
  setTop('Žymos', { actions: `<button class="icon-btn" id="tags-edit" aria-label="Tvarkyti žymas">✏️</button>` });
  const tags = tagsSorted();
  const q = UI.q || '';
  if (UI.tag && !I.tags[UI.tag]) UI.tag = null;
  view.innerHTML = `<input type="search" id="f-q" placeholder="🔍 Ieškoti užduočių…" value="${esc(q)}">
    <div class="chips" style="margin-top:10px">${tags.map(g => `<button class="chip ${UI.tag === g.id ? 'on' : ''}" data-tag="${g.id}">${esc(tagLabel(g))} <span class="n">${S.tasks.filter(t => !t.done && t.tagIds.includes(g.id)).length}</span></button>`).join('')}
      <button class="chip" id="tag-new">＋ Nauja žyma</button></div>
    <div id="f-res"></div>`;
  const draw = () => {
    const qq = (UI.q || '').trim().toLowerCase();
    if (!UI.tag && !qq) { $('#f-res').innerHTML = `<div class="empty"><span class="big">🏷️</span>Pasirinkite žymą arba įrašykite paieškos žodį.<br><span class="small">Žymos tinka vietoms – pvz. „Senukai“: parduotuvėje iškart matysite, ką ten pirkti.</span></div>`; return; }
    const res = S.tasks.filter(t => (!UI.tag || t.tagIds.includes(UI.tag)) && (!qq || (t.title + ' ' + notesText(t.notes)).toLowerCase().includes(qq)) && (!t.done || doneVisible(t)))
      .sort((a, b) => a.done - b.done || (I.sections[a.section_id]?.pos ?? 0) - (I.sections[b.section_id]?.pos ?? 0) || a.pos - b.pos);
    $('#f-res').innerHTML = res.length ? `<div class="tk-card" style="margin-top:6px">${res.map(t => taskRow(t, { section: true })).join('')}</div>` : '<div class="empty">Nieko nerasta</div>';
    bindTaskRows($('#f-res'));
  };
  draw();
  $('#f-q').oninput = e => { UI.q = e.target.value; saveUI(); draw(); };
  $$('[data-tag]').forEach(b => b.onclick = () => { UI.tag = UI.tag === +b.dataset.tag ? null : +b.dataset.tag; saveUI(); render(); });
  $('#tag-new').onclick = () => tagSheet();
  $('#tags-edit').onclick = () => go('#settings');
};

function tagSheet(g, after) {
  formSheet({
    title: g ? 'Žyma' : 'Nauja žyma', fields: [],
    pre: nameRow(g, 'Pavadinimas, pvz. Senukai'),
    bind: f => { bindEmoji(f); if (!g) setTimeout(() => f.elements.name.focus(), 50); },
    onSave: async (v, f) => { const r = await saveRow('tags', { id: g?.id, name: f.elements.name.value, emoji: oneEmoji(f.elements.emoji.value) }); after && after(r.id); },
    onDelete: g ? async () => { await delRow('tags', g.id); } : null,
  });
}

// ============================================================ UŽDUOTIS
routes.task = id => {
  const t = I.tasks[id]; if (!t) return go('#' + (UI.lastTab || 'list'));
  setTop('', { back: true, actions: `<button class="icon-btn" id="tk-menu" aria-label="Daugiau">⋯</button>` });
  const subs = subsOf(t.id), files = filesOf(t.id), coms = commentsOf(t.id);
  const tags = tagsSorted().filter(g => t.tagIds.includes(g.id));
  const extra = [];
  if (t.rep) extra.push('🔁 ' + esc(repText(t.rep)));
  if (t.due && t.rem.length) extra.push('🔔 ' + (t.rem.length === 1 ? esc(remLabel(t.rem[0].n, t.rem[0].u, !!t.time)) : `${t.rem.length} priminimai`));
  const moved = t.rep && t.rep.type === 'cal' && t.rep.next && t.due && t.rep.next !== t.due;
  const L = t.rep ? logsOf(t.id) : [];
  view.innerHTML = `${PANE ? `<div class="pane-head"><button class="icon-btn" id="pane-x" aria-label="Uždaryti" title="Uždaryti (Esc)">✕</button><span class="grow muted small">${esc(secLabel(I.sections[t.section_id]))}</span><button class="icon-btn" id="tk-menu" aria-label="Daugiau">⋯</button></div>` : ''}
  <div class="td-head ${t.done ? 'done' : ''}">
    <button class="ck big" id="td-ck" aria-label="Atlikta"></button>
    <textarea id="td-title" rows="1" placeholder="Užduoties pavadinimas">${esc(t.title)}</textarea>
  </div>
  ${t.done ? `<div class="donebar">✓ Atlikta ${esc(stamp(t.done_at))}</div>` : ''}
  <div class="td-meta">
    <button class="td-pill" id="td-sec"><span class="grow"><small>Sekcija</small><b>${esc(secLabel(I.sections[t.section_id]))}</b></span></button>
    <button class="td-pill" id="td-date"><span class="pi ${t.due ? '' : 'nodate'}">📅</span><span class="grow"><small>Terminas</small><b class="${!t.done && t.due ? (dueInfo(t.due).cls || '') : ''}">${t.due ? esc(dueShort(t)) : '<span class="muted">Be datos</span>'}</b></span></button>
  </div>
  ${extra.length || moved ? `<div class="td-extra" id="td-extra">${extra.join('<span class="dot">·</span>')}${moved ? `<div class="warnline">Šį kartą perkelta (pagal grafiką – ${esc(shortDate(t.rep.next))})</div>` : ''}</div>` : ''}
  <div class="td-tags" id="td-tags">${tags.map(g => `<span class="chip on">${esc(tagLabel(g))}</span>`).join('')}<span class="chip add">🏷️ ${tags.length ? '＋' : 'Pridėti žymą'}</span></div>
  ${t.rep ? `<div class="row" style="margin-top:12px"><button class="btn primary grow" id="td-done-rep">✓ Atlikta</button><button class="btn grow" id="td-skip">⏭ Praleisti šį kartą</button></div>` : ''}

  ${isHouse(t) ? houseCard(t) : ''}
  <h2>📝 Aprašymas</h2>
  <div class="card rt">${rtToolbar()}<div id="td-notes" class="rt-ed" contenteditable="true" spellcheck="true" data-ph="Smulkesnė informacija, telefonai, matmenys…">${notesHtml(t.notes)}</div></div>

  <h2>☑ Sub-užduotys${subs.length ? ` <span class="muted small">${subs.filter(s => s.done).length}/${subs.length}</span>` : ''}${subs.length > 1 ? `<button class="btn small ${UI.sortMode ? 'primary' : ''}" id="sub-sort">${UI.sortMode ? 'Baigti' : '↕️ Tvarka'}</button>` : ''}</h2>
  <div class="card" id="subs">${subs.map(s => `<div class="sub ${s.done ? 'done' : ''}" data-sub="${s.id}"><button class="ck sm" data-sck="${s.id}"></button>
      <input type="text" class="plain" value="${esc(s.title)}" data-sti="${s.id}">${UI.sortMode ? `<span class="mv2"><button data-smv="${s.id}:-1">▲</button><button data-smv="${s.id}:1">▼</button></span>` : `<button class="x-btn" data-sdel="${s.id}" aria-label="Ištrinti">×</button>`}</div>`).join('')}
    <form id="sub-new" class="sub"><span class="ck sm ghost"></span><input type="text" class="plain" placeholder="＋ Pridėti sub-užduotį" enterkeyhint="done"></form>
  </div>

  <h2>📎 Failai ir nuotraukos</h2>
  <div class="card pad">
    ${files.length ? `<div class="thumbs" style="margin-bottom:12px">${files.map(thumbHtml).join('')}</div>` : ''}
    <label class="btn block">📷 Pridėti nuotrauką ar failą<input type="file" id="td-file" accept="image/*,application/pdf,video/*,.doc,.docx,.xls,.xlsx,.txt" hidden></label>
  </div>

  <h2>💬 Komentarai</h2>
  <div class="card">${coms.map(c => `<div class="com" data-com="${c.id}"><div class="when">${esc(stamp(c.created))}</div><div class="pre">${esc(c.text)}</div></div>`).join('')}
    <form id="com-new" class="com-new"><textarea placeholder="Komentaras…" rows="1"></textarea><button class="btn primary small">Rašyti</button></form>
  </div>
  ${L.length ? `<details class="card fold-card"><summary class="li"><span class="ic">🕘</span><div class="grow"><div class="t">Atlikta paskutinį kartą ${esc(stamp(L[0].date))}</div><div class="s">Istorija: ${L.length} kart.</div></div><span class="chev">›</span></summary>
    ${L.slice(0, 30).map(l => `<div class="li" data-log="${l.id}"><span class="ic">✓</span><div class="grow"><div class="t">${esc(longDate(l.date))}</div>${l.due && l.due !== l.date ? `<div class="s">buvo numatyta ${esc(shortDate(l.due))}</div>` : ''}</div></div>`).join('')}</details>` : ''}
  <p class="muted small center" style="margin-top:18px">Sukurta ${esc(stamp(t.created))}</p>`;

  // pavadinimas
  const ti = $('#td-title');
  autosize(ti); ti.oninput = () => autosize(ti);
  ti.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ti.blur(); } };
  ti.onblur = async () => { const v = ti.value.trim(); if (!v) { ti.value = t.title; return; } if (v !== t.title) { await saveRow('tasks', { id: t.id, title: v }, true); } };
  $('#td-ck').onclick = () => toggleDone(t);
  $('#tk-menu').onclick = () => taskMenu(t);
  if ($('#pane-x')) $('#pane-x').onclick = () => go('#' + (UI.lastTab || 'list'));
  $('#td-sec').onclick = () => pickSection(t.section_id, async sid => {
    if (sid === t.section_id) return;
    if (sid !== houseSid()) return saveRow('tasks', { id: t.id, section_id: sid, pos: '' });
    // perkeliant į namo pabaigimą – paklausti, ar būtina pridavimui
    const kind = t.kind || (/pirk/i.test(I.sections[t.section_id]?.name || '') ? 'pirkinys' : 'darbas');
    hcAskSheet(hc => saveRow('tasks', { id: t.id, section_id: sid, pos: '', hc, kind }));
  });
  bindHouseCard(t);
  // terminas, laikas, kartojimas, priminimai – atskirame lange
  $('#td-date').onclick = () => dateSheet(t);
  if ($('#td-extra')) $('#td-extra').onclick = () => dateSheet(t);
  $('#td-tags').onclick = () => tagPickSheet(t);
  if ($('#td-done-rep')) { $('#td-done-rep').onclick = () => toggleDone(t); $('#td-skip').onclick = () => toggleDone(t, true); }
  $$('[data-log]').forEach(el => el.onclick = () => { const l = I.task_log[el.dataset.log]; if (confirm(`Ištrinti įrašą „atlikta ${l.date}“ iš istorijos?`)) delRow('task_log', l.id); });
  // aprašymas
  rtBind($('.rt'), t);
  // sub-užduotys
  $$('[data-sck]').forEach(b => b.onclick = () => { const s = I.subtasks[b.dataset.sck]; saveRow('subtasks', { id: s.id, done: s.done ? 0 : 1 }); });
  $$('[data-sti]').forEach(inp => {
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } };
    inp.onblur = () => { const s = I.subtasks[inp.dataset.sti], v = inp.value.trim(); if (!v) { inp.value = s.title; return; } if (v !== s.title) saveRow('subtasks', { id: s.id, title: v }, true); };
  });
  $$('[data-sdel]').forEach(b => b.onclick = async () => { const s = I.subtasks[b.dataset.sdel]; await delRow('subtasks', s.id); toast('Ištrinta: ' + s.title, { label: 'Atšaukti', fn: () => saveRow('subtasks', { task_id: s.task_id, title: s.title, done: s.done, pos: s.pos }) }); });
  $('#sub-new').onsubmit = async e => {
    e.preventDefault();
    const inp = $('input', e.target), v = inp.value.trim(); if (!v) return;
    await saveRow('subtasks', { task_id: t.id, title: v });
    $('#sub-new input').focus();
  };
  longPressSort($('#subs'), '[data-sub]', () => true, order => act('order', { t: 'subtasks', ids: order.map(el => +el.dataset.sub) }));
  $$('[data-smv]').forEach(b => b.onclick = () => {
    const [sid, d] = b.dataset.smv.split(':').map(Number), ids = subs.map(x => x.id), i = ids.indexOf(sid), j = i + d;
    if (j < 0 || j >= ids.length) return;
    ids.splice(i, 1); ids.splice(j, 0, sid); act('order', { t: 'subtasks', ids });
  });
  if ($('#sub-sort')) $('#sub-sort').onclick = () => { UI.sortMode = !UI.sortMode; saveUI(); render(); };
  // failai
  $('#td-file').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; attachFiles(t, fs); };
  $$('[data-file]').forEach(el => el.onclick = () => fileViewer(I.files[el.dataset.file]));
  // komentarai
  const cn = $('#com-new'), ct = $('textarea', cn);
  ct.oninput = () => autosize(ct);
  cn.onsubmit = async e => { e.preventDefault(); const v = ct.value.trim(); if (!v) return; await saveRow('comments', { task_id: t.id, text: v }); };
  $$('[data-com]').forEach(el => el.onclick = () => commentSheet(I.comments[el.dataset.com]));
};

// ---- failų pridėjimas prie užduoties (mygtukas, įklijavimas Ctrl+V, nutempimas)
async function attachFiles(t, fs) {
  fs = fs.filter(Boolean); if (!fs.length) return;
  flushNotes();
  for (const f of fs) { const uid = await uploadFile(f, 'Įkeliama: ' + f.name); await api('api/do/file_add', { upload: uid, orig_name: f.name, mime: f.type, task_id: t.id }); }
  await load(); toast(fs.length > 1 ? `Įkelta failų: ${fs.length}` : (fs[0].pasted ? '📎 Nuotrauka pridėta prie failų' : 'Įkelta'));
}
function clipName(f, i) {
  if (f.name && !/^image\.(png|jpe?g|gif|webp|bmp)$/i.test(f.name)) return f;
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const ext = ((f.type || 'image/png').split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/\W.*/, '');
  const nf = new File([f], `Iškarpa ${ds(d)} ${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}${i ? '-' + (i + 1) : ''}.${ext}`, { type: f.type || 'image/png' });
  nf.pasted = true; return nf;
}
const curTask = () => route.name === 'task' ? I.tasks[route.arg] : null;
document.addEventListener('paste', e => {
  const t = curTask(); if (!t || !$('#sheet').hidden) return;
  const fs = [...(e.clipboardData?.items || [])].filter(it => it.kind === 'file').map(it => it.getAsFile()).filter(Boolean);
  if (!fs.length) return;
  e.preventDefault();
  attachFiles(t, fs.map(clipName));
});
document.addEventListener('dragover', e => { if (curTask() && [...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); document.body.classList.add('dropping'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
document.addEventListener('drop', e => {
  document.body.classList.remove('dropping');
  const t = curTask(); if (!t || !e.dataTransfer?.files?.length) return;
  e.preventDefault(); attachFiles(t, [...e.dataTransfer.files]);
});

// ---- aprašymas su formatavimu (paryškinta, pasvirę, sąrašai, nuorodos…). Saugoma kaip švarus HTML.
const RT_TAGS = { P: 'p', DIV: 'p', BR: 'br', B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', A: 'a', MARK: 'mark', CODE: 'code', PRE: 'pre', UL: 'ul', OL: 'ol', LI: 'li', H1: 'h3', H2: 'h3', H3: 'h3', H4: 'h4', H5: 'h4', H6: 'h4', BLOCKQUOTE: 'blockquote', HR: 'hr' };
const RT_DROP = /^(SCRIPT|STYLE|META|LINK|TITLE|HEAD|IMG|SVG|VIDEO|AUDIO|IFRAME|OBJECT|EMBED|CANVAS|INPUT|BUTTON|SELECT|TEXTAREA|NOSCRIPT|TEMPLATE)$/;
const isHtmlNotes = s => /<\/?(p|br|b|i|u|s|a|ul|ol|li|h3|h4|mark|code|pre|blockquote|hr)\b[^>]*>/i.test(s || '');
function rtClean(html) {
  const src = document.createElement('template'); src.innerHTML = html || '';
  const out = document.createElement('div');
  const copy = (from, to) => {
    for (const n of [...from.childNodes]) {
      if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.nodeValue.replace(/\u200b/g, ''))); continue; }
      if (n.nodeType !== 1 || RT_DROP.test(n.tagName)) continue;
      let tag = RT_TAGS[n.tagName];
      if ((tag === 'p' || /^h\d$/.test(tag || '')) && n.querySelector('ul,ol,p,div,h1,h2,h3,h4,h5,h6,blockquote,pre,li,table')) tag = null; // blokas bloke – išskleisti
      const st = n.getAttribute('style') || '';
      let target = to;
      // stiliai iš įklijuoto teksto (Word, naršyklė) → paprastos žymės
      const wrap = [];
      if (n.tagName === 'SPAN' || n.tagName === 'FONT' || tag === 'p') {
        if (/font-weight:\s*(bold|[6-9]00)/i.test(st)) wrap.push('b');
        if (/font-style:\s*italic/i.test(st)) wrap.push('i');
        if (/text-decoration[^;]*underline/i.test(st)) wrap.push('u');
        if (/text-decoration[^;]*line-through/i.test(st)) wrap.push('s');
        if (/background(-color)?:\s*(?!transparent|initial|inherit|none|rgba\(0,\s*0,\s*0,\s*0\)|#fff\b|#ffffff|white|rgb\(255,\s*255,\s*255\))[^;]+/i.test(st)) wrap.push('mark');
      }
      if (tag) {
        const el = document.createElement(tag);
        if (tag === 'a') { const h = n.getAttribute('href') || ''; if (/^(https?:|mailto:|tel:)/i.test(h)) { el.setAttribute('href', h); el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); } else { copy(n, to); continue; } }
        to.appendChild(el); target = el;
      }
      for (const w of wrap) { const el = document.createElement(w); target.appendChild(el); target = el; }
      if (tag !== 'br' && tag !== 'hr') copy(n, target);
    }
  };
  copy(src.content, out);
  // tušti elementai lauk (bet ne <br>, <hr>)
  $$('b,i,u,s,mark,code,a', out).forEach(el => { if (!el.textContent) el.replaceWith(...el.childNodes); });
  let h = out.innerHTML.replace(/<p><\/p>/g, '<p><br></p>').trim().replace(/^(<p><br><\/p>)+|(<p><br><\/p>)+$/g, '');
  if (!out.textContent.trim() && !out.querySelector('hr')) h = '';
  return h;
}
function notesHtml(notes) {
  if (!notes) return '';
  if (isHtmlNotes(notes)) return rtClean(notes);
  return notes.split('\n').map(l => `<p>${esc(l) || '<br>'}</p>`).join(''); // senas paprastas tekstas
}
const NT_CACHE = new Map();
function notesText(notes) {
  if (!notes || !isHtmlNotes(notes)) return notes || '';
  if (NT_CACHE.has(notes)) return NT_CACHE.get(notes);
  const d = document.createElement('div'); d.innerHTML = rtClean(notes.replace(/<(br|\/p|\/li|\/h\d|\/blockquote|\/pre|hr)\b[^>]*>/gi, '$& '));
  if (NT_CACHE.size > 500) NT_CACHE.clear();
  NT_CACHE.set(notes, d.textContent); return d.textContent;
}
const RT_SVG = {
  plus: 'M12 5v14M5 12h14', undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'm15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  bold: 'M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8', italic: 'M19 4h-9M14 20H5M15 4 9 20',
  strike: 'M16 4H9a3 3 0 0 0-2.83 4M14 12a4 4 0 0 1 0 8H6M4 12h16', underline: 'M6 4v6a6 6 0 0 0 12 0V4M4 20h16',
  link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
  mark: 'm9 11-6 6v3h9l3-3m7-5-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4', code: 'm16 18 6-6-6-6M8 6l-6 6 6 6',
  list: 'M3 6h.01M3 12h.01M3 18h.01M8 6h13M8 12h13M8 18h13', more: 'M5 12h.01M12 12h.01M19 12h.01', down: 'm6 9 6 6 6-6',
  style: 'M4 20 9 6l5 14M6 15h6M16 8h5M16 12h5M16 16h5',
};
const rtIco = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${RT_SVG[k]}"/></svg>`;
const RT_BLOCKS = [['p', 'Įprastas tekstas'], ['h3', 'Antraštė'], ['h4', 'Paantraštė'], ['blockquote', 'Citata'], ['pre', 'Kodo blokas']];
function rtToolbar() {
  const b = (cmd, ico, title, cls = '') => `<button type="button" class="rt-b ${cls}" data-rt="${cmd}" title="${title}" aria-label="${title}">${rtIco(ico)}</button>`;
  return `<div class="rt-bar" role="toolbar" aria-label="Teksto formatavimas">
    ${b('insert', 'plus', 'Įterpti')}<i class="rt-sep"></i>
    ${b('undo', 'undo', 'Atšaukti (Ctrl+Z)')}${b('redo', 'redo', 'Grąžinti (Ctrl+Y)')}<i class="rt-sep"></i>
    <button type="button" class="rt-b rt-style" data-rt="block" title="Teksto stilius">${rtIco('style')}<span>Įprastas tekstas</span>${rtIco('down')}</button><i class="rt-sep"></i>
    ${b('bold', 'bold', 'Paryškinti (Ctrl+B)')}${b('italic', 'italic', 'Pasvirasis (Ctrl+I)')}${b('strikeThrough', 'strike', 'Perbraukti')}${b('underline', 'underline', 'Pabraukti (Ctrl+U)')}
    ${b('link', 'link', 'Nuoroda (Ctrl+K)')}${b('mark', 'mark', 'Žymeklis')}${b('code', 'code', 'Kodas')}${b('insertUnorderedList', 'list', 'Sąrašas')}
    ${b('more', 'more', 'Daugiau')}
  </div>`;
}
let NOTES_SAVE = null; // neišsaugoto aprašymo įrašymas (prieš perpiešiant)
function flushNotes() { if (NOTES_SAVE) NOTES_SAVE(); }
function rtBind(box, t) {
  const ed = $('.rt-ed', box), bar = $('.rt-bar', box);
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { }
  let savedRange = null;
  const cur = () => rtClean(ed.innerHTML);
  let saved = cur();
  const save = (quiet) => {
    const v = cur(); if (v === saved) return;
    saved = v;
    const live = I.tasks[t.id]; if (live) live.notes = v; t.notes = v;
    saveRow('tasks', { id: t.id, notes: v }, true).then(() => { if (!quiet) toast('Aprašymas išsaugotas'); if (document.body.classList.contains('split') && !busy()) render(); });
  };
  NOTES_SAVE = () => { if (document.body.contains(ed)) save(true); else NOTES_SAVE = null; };
  let tmr = null;
  const exec = (cmd, val = null) => { ed.focus(); document.execCommand(cmd, false, val); fixBlocks(); fixSpans(); upd(); kick(); };
  const keepSel = () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); };
  const restoreSel = () => { ed.focus(); if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } };
  const inside = tag => { const s = getSelection(); let n = s.anchorNode; while (n && n !== ed) { if (n.nodeType === 1 && n.tagName === tag) return n; n = n.parentNode; } return null; };
  const blockOf = () => { const s = getSelection(); let n = s.anchorNode; while (n && n.parentNode !== ed) n = n.parentNode; return n && n.nodeType === 1 ? n.tagName.toLowerCase() : 'p'; };
  const upd = () => {
    const s = getSelection(); if (!s.anchorNode || !ed.contains(s.anchorNode)) return;
    ['bold', 'italic', 'strikeThrough', 'underline', 'insertUnorderedList'].forEach(c => { let on = false; try { on = document.queryCommandState(c); } catch (e) { } $(`[data-rt="${c}"]`, bar).classList.toggle('on', on); });
    $('[data-rt="link"]', bar).classList.toggle('on', !!inside('A'));
    $('[data-rt="mark"]', bar).classList.toggle('on', !!inside('MARK'));
    $('[data-rt="code"]', bar).classList.toggle('on', !!inside('CODE'));
    const bl = inside('LI') ? 'p' : blockOf();
    $('.rt-style span', bar).textContent = (RT_BLOCKS.find(x => x[0] === bl) || RT_BLOCKS[0])[1];
    keepSel();
  };
  // apgaubti pažymėtą tekstą žyme (žymeklis, kodas) arba nuimti ją
  // žymeklis / kodas: apgaubti pažymėtą tekstą arba nuimti (veikia ir dalinai pažymėjus)
  const tagOf = (n, TAG) => { while (n && n !== ed) { if (n.nodeType === 1 && n.tagName === TAG) return n; n = n.parentNode; } return null; };
  const unwrapEl = el => el.replaceWith(...el.childNodes);
  const textNodesIn = r => {
    let sc = r.startContainer, so = r.startOffset, ec = r.endContainer, eo = r.endOffset;
    if (ec.nodeType === 3 && eo > 0 && eo < ec.length) ec.splitText(eo);
    if (sc.nodeType === 3 && so > 0 && so < sc.length) { const nn = sc.splitText(so); if (ec === sc) ec = nn; sc = nn; so = 0; }
    const rr = document.createRange();
    if (sc.nodeType === 3) rr.setStart(sc, so); else rr.setStart(sc, so);
    if (ec.nodeType === 3) rr.setEnd(ec, ec === r.endContainer || ec.length <= eo ? Math.min(eo, ec.length) : ec.length); else rr.setEnd(ec, eo);
    const out = [], tw = document.createTreeWalker(ed, 4); let n;
    while (n = tw.nextNode()) {
      if (!n.length || !rr.intersectsNode(n)) continue;
      if (n === rr.endContainer && rr.endOffset === 0) continue;
      if (n === rr.startContainer && rr.startOffset >= n.length) continue;
      out.push(n);
    }
    return out;
  };
  const toggleInline = (tag, mode) => { // mode: undefined – perjungti, 'off' – tik nuimti
    const TAG = tag.toUpperCase(), s = getSelection();
    if (!s.rangeCount || !ed.contains(s.anchorNode)) { ed.focus(); return; }
    const r = s.getRangeAt(0);
    if (r.collapsed) {
      const el = tagOf(s.anchorNode, TAG);
      if (el) { unwrapEl(el); ed.normalize(); }
      else if (!mode) toast('Pirma pažymėkite tekstą');
      upd(); kick(); return;
    }
    const nodes = textNodesIn(r); if (!nodes.length) return;
    const wrap = n => { const m = document.createElement(tag); n.parentNode.insertBefore(m, n); m.appendChild(n); };
    if (mode === 'off' || nodes.every(n => tagOf(n, TAG))) {
      const set = new Set(nodes);
      new Set(nodes.map(n => tagOf(n, TAG)).filter(Boolean)).forEach(m => {
        const keep = [], tw = document.createTreeWalker(m, 4); let n;
        while (n = tw.nextNode()) if (!set.has(n) && n.length) keep.push(n);
        unwrapEl(m); keep.forEach(wrap);
      });
    } else nodes.filter(n => !tagOf(n, TAG)).forEach(wrap);
    $$(`${tag} ${tag}`, ed).forEach(unwrapEl);
    $$(tag, ed).forEach(el => { let nx; while ((nx = el.nextSibling) && nx.nodeType === 1 && nx.tagName === TAG) { el.append(...nx.childNodes); nx.remove(); } });
    const nr = document.createRange(); nr.setStart(nodes[0], 0); const last = nodes[nodes.length - 1]; nr.setEnd(last, last.length);
    s.removeAllRanges(); s.addRange(nr);
    upd(); kick();
  };
  // naršyklė kartais įdeda sąrašą ar antraštę į <p> viduje – ištaisyti, kad struktūra būtų teisinga
  const BLOCK_SEL = 'ul,ol,p,div,h1,h2,h3,h4,h5,h6,blockquote,pre,hr,li';
  const textPos = (node, off) => { let pos = 0; const tw = document.createTreeWalker(ed, 4); let n; while (n = tw.nextNode()) { if (n === node) return pos + off; pos += n.length; } return null; };
  const posTo = pos => { const tw = document.createTreeWalker(ed, 4); let n, last = null; while (n = tw.nextNode()) { if (pos <= n.length) return [n, pos]; pos -= n.length; last = n; } return last ? [last, last.length] : [ed, 0]; };
  const fixBlocks = () => {
    const bad = $$('p,h3,h4,blockquote,pre', ed).filter(el => [...el.children].some(c => c.matches(BLOCK_SEL)));
    if (!bad.length) return;
    const s = getSelection(); let a = null, z = null;
    if (s.rangeCount && ed.contains(s.anchorNode)) { const r = s.getRangeAt(0); a = r.startContainer.nodeType === 3 ? textPos(r.startContainer, r.startOffset) : null; z = r.endContainer.nodeType === 3 ? textPos(r.endContainer, r.endOffset) : null; }
    bad.reverse().forEach(el => {
      const frag = []; let run = null;
      for (const c of [...el.childNodes]) {
        if (c.nodeType === 1 && c.matches(BLOCK_SEL)) { run = null; frag.push(c); }
        else { if (!run) { run = document.createElement(el.tagName === 'P' ? 'p' : el.tagName.toLowerCase()); frag.push(run); } run.appendChild(c); }
      }
      el.replaceWith(...frag.filter(f => !(f.tagName === 'P' && !f.textContent.trim() && !f.querySelector('br,hr'))));
    });
    if (a != null) { const r = document.createRange(); const [sn, so] = posTo(a); r.setStart(sn, so); const [en, eo] = posTo(z ?? a); r.setEnd(en, eo); s.removeAllRanges(); s.addRange(r); }
  };
  const kick = () => { clearTimeout(tmr); tmr = setTimeout(() => save(true), 2000); };
  // naršyklė rašant kartais prideda <span style=…> (pvz. baltą foną) – sutvarkyti iškart, išlaikant žymeklį
  const fixSpans = () => {
    const sp = $$('span,font', ed); if (!sp.length) return;
    const s = getSelection(); let a = null, z = null;
    if (s.rangeCount && ed.contains(s.anchorNode)) { const r = s.getRangeAt(0); a = r.startContainer.nodeType === 3 ? textPos(r.startContainer, r.startOffset) : null; z = r.endContainer.nodeType === 3 ? textPos(r.endContainer, r.endOffset) : null; }
    sp.reverse().forEach(el => {
      const st = el.getAttribute('style') || '';
      const bg = /background(-color)?:\s*(?!transparent|initial|inherit|none|rgba\(0,\s*0,\s*0,\s*0\)|#fff\b|#ffffff|white|rgb\(255,\s*255,\s*255\))[^;]+/i.test(st) && !tagOf(el.parentNode, 'MARK');
      if (bg) { const m = document.createElement('mark'); el.replaceWith(m); m.append(...el.childNodes); } else unwrapEl(el);
    });
    ed.normalize();
    if (a != null) { const r = document.createRange(); const [sn, so] = posTo(a); r.setStart(sn, so); const [en, eo] = posTo(z ?? a); r.setEnd(en, eo); s.removeAllRanges(); s.addRange(r); }
  };
  const addLink = () => {
    restoreSel();
    const a = inside('A');
    const url = prompt('Nuorodos adresas (https://…). Tuščia – pašalinti nuorodą:', a ? a.getAttribute('href') : 'https://');
    restoreSel();
    if (url === null) return;
    if (a && !url.trim()) { const r = document.createRange(); r.selectNode(a); const s = getSelection(); s.removeAllRanges(); s.addRange(r); exec('unlink'); return; }
    let u = url.trim(); if (!u || u === 'https://') return;
    if (!/^(https?:|mailto:|tel:)/i.test(u)) u = (/^[^\s@]+@[^\s@]+$/.test(u) ? 'mailto:' : 'https://') + u;
    const s = getSelection();
    if (a) { a.setAttribute('href', u); save(true); return; }
    if (s.isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(url.trim())}</a>&nbsp;`);
    else exec('createLink', u);
    $$('a', ed).forEach(x => { x.target = '_blank'; x.rel = 'noopener'; });
    upd();
  };
  // mažas išskleidžiamas meniu po mygtuku
  const menu = (btn, items) => {
    closeMenu();
    const m = document.createElement('div'); m.className = 'rt-menu';
    m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button type="button" data-i="${i}" class="${it.on ? 'on' : ''}">${it.html}</button>`).join('');
    document.body.appendChild(m);
    const r = btn.getBoundingClientRect();
    m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8) + 'px';
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
    m.addEventListener('mousedown', e => e.preventDefault());
    m.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; closeMenu(); items[+b.dataset.i].fn(); };
    setTimeout(() => document.addEventListener('pointerdown', closeMenuOut, true), 0);
  };
  const ACT = {
    undo: () => exec('undo'), redo: () => exec('redo'),
    bold: () => exec('bold'), italic: () => exec('italic'), strikeThrough: () => exec('strikeThrough'), underline: () => exec('underline'),
    insertUnorderedList: () => exec('insertUnorderedList'),
    link: addLink, mark: () => toggleInline('mark'), code: () => toggleInline('code'),
    block: btn => { const cur = blockOf(); menu(btn, RT_BLOCKS.map(([tg, l]) => ({ html: `<span class="rt-pv-${tg}">${l}</span>`, on: tg === cur, fn: () => { restoreSel(); exec('formatBlock', `<${tg}>`); } }))); },
    insert: btn => menu(btn, [
      { html: '📷 Nuotrauka ar failas', fn: () => $('#td-file').click() },
      { html: '📋 Įklijuoti nuotrauką <small>Ctrl+V</small>', fn: () => { restoreSel(); toast('Nukopijuokite nuotrauką ar ekrano iškarpą ir paspauskite Ctrl+V – ji atsiras prie „Failai ir nuotraukos“', null, 6000); } },
      { html: '☑ Sub-užduotis', fn: () => { $('#sub-new input').focus(); } },
      { html: '📅 Šiandienos data', fn: () => { restoreSel(); exec('insertText', longDate(T())); } },
      { html: '— Skiriamoji linija', fn: () => { restoreSel(); exec('insertHorizontalRule'); } },
    ]),
    more: btn => menu(btn, [
      { html: '1. Numeruotas sąrašas', fn: () => { restoreSel(); exec('insertOrderedList'); } },
      { html: '→ Atitraukti', fn: () => { restoreSel(); exec('indent'); } },
      { html: '← Grąžinti atitraukimą', fn: () => { restoreSel(); exec('outdent'); } },
      { html: '— Skiriamoji linija', fn: () => { restoreSel(); exec('insertHorizontalRule'); } },
      '-',
      { html: '🧹 Išvalyti formatavimą', fn: () => { restoreSel(); exec('removeFormat'); exec('unlink'); restoreSel(); toggleInline('mark', 'off'); keepSel(); restoreSel(); toggleInline('code', 'off'); } },
    ]),
  };
  bar.addEventListener('mousedown', e => { if (e.target.closest('.rt-b')) e.preventDefault(); }); // žymeklis lieka tekste
  bar.onclick = e => { const b = e.target.closest('[data-rt]'); if (!b) return; if (!['insert', 'more', 'block', 'link'].includes(b.dataset.rt) && !ed.contains(getSelection().anchorNode)) { ed.focus(); } ACT[b.dataset.rt](b); };
  ed.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); keepSel(); addLink(); }
  });
  ed.addEventListener('paste', e => {
    const cd = e.clipboardData; if (!cd || [...cd.items].some(it => it.kind === 'file')) return; // nuotraukos – į failus (žr. document paste)
    const h = cd.getData('text/html');
    if (h) { e.preventDefault(); document.execCommand('insertHTML', false, rtClean(h.replace(/<!--[\s\S]*?-->/g, ''))); }
  });
  ed.addEventListener('input', () => { fixSpans(); kick(); });
  ed.addEventListener('keyup', upd); ed.addEventListener('mouseup', upd); ed.addEventListener('focus', () => setTimeout(upd, 0));
  document.addEventListener('selectionchange', function f() { if (!document.body.contains(ed)) return document.removeEventListener('selectionchange', f); if (document.activeElement === ed) upd(); });
  ed.addEventListener('blur', () => { clearTimeout(tmr); if (!$('.rt-menu')) save(); });
  // nuoroda: Ctrl+paspaudimas atidaro; telefone – pasiūlymas atidaryti
  ed.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) return window.open(a.href, '_blank', 'noopener');
    toast('🔗 ' + a.getAttribute('href'), { label: 'Atidaryti', fn: () => window.open(a.href, '_blank', 'noopener') }, 5000);
  });
}
function closeMenu() { $$('.rt-menu').forEach(m => m.remove()); document.removeEventListener('pointerdown', closeMenuOut, true); }
function closeMenuOut(e) { if (!e.target.closest('.rt-menu')) closeMenu(); }

// trumpas termino užrašas: „Šiandien 13:00“, „Rytoj“, „Št lapkr. 7“
function dueShort(t) {
  const n = diffDays(T(), t.due);
  const w = n === 0 ? 'Šiandien' : n === 1 ? 'Rytoj' : n === -1 ? 'Vakar' : `${DAYS_S[pd(t.due).getDay()]} ${shortDate(t.due)}${t.due.slice(0, 4) !== T().slice(0, 4) ? ' ' + t.due.slice(0, 4) : ''}`;
  return w + (t.time ? ' ' + t.time : '');
}

// Žymos – atskirame lange; pakeitimai išsaugomi uždarant
function tagPickSheet(t) {
  let ids = [...t.tagIds];
  const done = () => { closeSheet(); if (ids.join() !== t.tagIds.join()) saveRow('tasks', { id: t.id, tags: ids }); };
  sheet(`<h3>🏷️ Žymos</h3><div class="tagpick">${tagsSorted().map(g => `<button class="chip ${ids.includes(g.id) ? 'on' : ''}" data-tt="${g.id}">${esc(tagLabel(g))}</button>`).join('')}<button class="chip" id="tp-new">＋ Nauja žyma</button></div>
    <div class="sheet-actions"><button class="btn primary" id="tp-ok">Atlikta</button></div>`, () => {
    $$('[data-tt]').forEach(b => b.onclick = () => { const gid = +b.dataset.tt; ids = ids.includes(gid) ? ids.filter(x => x !== gid) : [...ids, gid]; b.classList.toggle('on', ids.includes(gid)); });
    $('#tp-new').onclick = () => tagSheet(null, nid => saveRow('tasks', { id: t.id, tags: [...ids, nid] }));
    $('#tp-ok').onclick = done;
    $('#sheet-bg').onclick = done;
  });
}

// Terminas: data (kalendorius), laikas, kartojimas, priminimai – kaip Asana apatinis langas.
// Viskas keičiama juodraštyje ir išsaugoma tik paspaudus „Atlikta“.
const MONTHS_N = ['sausis', 'vasaris', 'kovas', 'balandis', 'gegužė', 'birželis', 'liepa', 'rugpjūtis', 'rugsėjis', 'spalis', 'lapkritis', 'gruodis'];
function dateSheet(t, d) {
  d = d || { due: t.due || '', time: t.time || '', end_time: t.end_time || '', rem: t.rem.map(r => ({ ...r })), rep: t.rep ? { ...t.rep } : null, repDirty: false };
  const base = d.due || T();
  let vy = d.vy ?? pd(base).getFullYear(), vm = d.vm ?? pd(base).getMonth();
  const t0 = T(), wd = isoWd(t0);
  const sat = wd < 6 ? addDays(t0, 6 - wd) : wd === 6 ? t0 : addDays(t0, 6);
  const mon = addDays(t0, 8 - wd);
  const quick = [['Šiandien', t0], ['Rytoj', addDays(t0, 1)], ['Šeštadienį', sat], ['Kitą pirmadienį', mon], ['Po savaitės', addDays(t0, 7)]];
  const conv = (list, timed) => list.map(r => timed
    ? (r.u === 'd' && r.n === 0 ? { n: 30, u: 'min' } : { n: r.n, u: r.u })
    : (r.u === 'd' || r.u === 'sav' ? { n: r.n, u: r.u, at: r.at || '13:00' } : { n: 0, u: 'd', at: '13:00' }));
  const calHtml = () => {
    const first = new Date(vy, vm, 1), lead = (first.getDay() + 6) % 7, days = new Date(vy, vm + 1, 0).getDate();
    let h = '';
    for (let i = 0; i < lead; i++) h += '<span></span>';
    for (let i = 1; i <= days; i++) {
      const s = ds(new Date(vy, vm, i));
      h += `<button type="button" class="${s === d.due ? 'sel' : ''} ${s === t0 ? 'today' : ''} ${s < t0 ? 'past' : ''}" data-dd="${s}">${i}</button>`;
    }
    return `<div class="dp-head"><b>${vy} m. ${MONTHS_N[vm]}</b><span class="grow"></span><button type="button" class="icon-btn" id="dp-prev" aria-label="Ankstesnis mėnuo">‹</button><button type="button" class="icon-btn" id="dp-next" aria-label="Kitas mėnuo">›</button></div>
      <div class="dp-grid dp-wd">${['P', 'A', 'T', 'K', 'P', 'Š', 'S'].map(x => `<span>${x}</span>`).join('')}</div><div class="dp-grid">${h}</div>`;
  };
  const draw = () => {
    const di = d.due && dueInfo(d.due);
    const timed = !!d.time;
    $('#sheet').innerHTML = `<div class="grab"></div>
    <div class="dp-top"><button type="button" class="link" id="dp-cancel">Atšaukti</button><b>Terminas</b><span style="width:70px"></span></div>
    <div class="qdates chips">${quick.map(([l, x]) => `<button type="button" class="chip ${d.due === x ? 'on' : ''}" data-qd="${x}">${l}</button>`).join('')}</div>
    <div class="dp">${calHtml()}</div>
    <div class="dp-sum ${di ? di.cls : ''}">${d.due ? `${esc(longDate(d.due))} · ${esc(di.txt)}` : 'Data nepasirinkta'}</div>
    <div class="card list" style="margin-top:12px">
      ${d.due ? `<div class="li" style="align-items:flex-start"><span class="ic">🕐</span><div class="grow"><label class="row allday"><span class="grow t">Visa diena</span><span class="switch"><input type="checkbox" id="dp-allday" ${timed ? '' : 'checked'}><i></i></span></label>
        ${timed ? `<div class="row tm-row"><input type="time" id="dp-t1" value="${esc(d.time)}"><span>–</span><input type="time" id="dp-t2" value="${esc(d.end_time)}"></div>` : ''}</div></div>` : ''}
      <div class="li" id="dp-rep"><span class="ic">🔁</span><div class="grow"><div class="s">Kartojimas</div><div class="t ${d.rep ? '' : 'muted'}">${d.rep ? esc(repText(d.rep)) : 'Nesikartoja'}</div></div><span class="muted">›</span></div>
      ${d.due ? `<div class="li" style="align-items:flex-start"><span class="ic">🔔</span><div class="grow"><div class="s">Priminimai telefone</div>
        <div id="rems">${d.rem.map((r, i) => remRow(d, r, i)).join('')}</div>
        <button type="button" class="chip" id="rem-add" style="margin-top:8px">＋ Pridėti priminimą</button>
        ${S.settings.notify_services?.length ? '' : '<div class="s" style="margin-top:6px">Telefonas dar nepasirinktas – ⚙️ Nustatymai → Priminimai telefone</div>'}</div></div>` : ''}
    </div>
    <div class="sheet-actions sticky">${d.due ? '<button type="button" class="btn danger" id="dp-clear">Be datos</button>' : ''}<button type="button" class="btn primary" id="dp-ok">Atlikta</button></div>`;
    const keep = () => { const y = $('#sheet').scrollTop; draw(); $('#sheet').scrollTop = y; };
    $$('[data-qd]', $('#sheet')).forEach(b => b.onclick = () => { d.due = b.dataset.qd; vy = pd(d.due).getFullYear(); vm = pd(d.due).getMonth(); keep(); });
    $$('[data-dd]').forEach(b => b.onclick = () => { d.due = b.dataset.dd; keep(); });
    $('#dp-prev').onclick = () => { vm--; if (vm < 0) { vm = 11; vy--; } keep(); };
    $('#dp-next').onclick = () => { vm++; if (vm > 11) { vm = 0; vy++; } keep(); };
    if ($('#dp-allday')) $('#dp-allday').onchange = e => {
      if (e.target.checked) { d.time = ''; d.end_time = ''; d.rem = conv(d.rem, false); }
      else { const [h, m] = (S.settings.task_time || '09:00').split(':').map(Number), p2 = n => String(n).padStart(2, '0'); d.time = p2(h) + ':' + p2(m); d.end_time = p2(Math.min(23, h + 1)) + ':' + p2(m); d.rem = conv(d.rem, true); }
      keep();
    };
    if ($('#dp-t1')) $('#dp-t1').onchange = e => { if (!e.target.value) return; d.time = e.target.value;
      if (d.end_time && d.end_time <= d.time) { const [hh, mm] = d.time.split(':').map(Number); d.end_time = String(Math.min(23, hh + 1)).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }
      keep(); };
    if ($('#dp-t2')) $('#dp-t2').onchange = e => { d.end_time = e.target.value || ''; };
    const remRead = () => { d.rem = $$('#rems .rem').map(el => { const [n, u] = $('.rsel', el).value.split(':'); const r = { n: Math.max(0, parseInt(n) || 0), u }; const a = $('.ra', el); if (a) r.at = a.value || '13:00'; return r; }); keep(); };
    $$('#rems .rsel, #rems .ra').forEach(el => el.onchange = remRead);
    $$('#rems [data-rdel]').forEach(b => b.onclick = () => { b.closest('.rem').remove(); remRead(); });
    if ($('#rem-add')) $('#rem-add').onclick = () => { d.rem.push(d.time ? { n: d.rem.length ? 1 : 30, u: d.rem.length ? 'd' : 'min' } : d.rem.length ? { n: 1, u: 'd', at: '19:00' } : { n: 0, u: 'd', at: '13:00' }); keep(); };
    $('#dp-rep').onclick = () => { d.vy = vy; d.vm = vm; repeatSheet({ ...t, due: d.due, rep: d.rep }, rp => {
      if (rp !== undefined) { d.rep = rp; d.repDirty = true; if (rp) d.due = rp.next; }
      d.vy = d.vm = undefined; dateSheet(t, d);
    }); };
    $('#dp-cancel').onclick = closeSheet;
    if ($('#dp-clear')) $('#dp-clear').onclick = () => { d.due = ''; apply(); };
    $('#dp-ok').onclick = apply;
  };
  const apply = () => {
    const row = { id: t.id, due: d.due };
    if (d.due) { row.time = d.time; row.end_time = d.time ? d.end_time : ''; row.remind = d.rem; }
    const rep = d.repDirty ? d.rep : t.rep;
    if (rep && !d.due) return toast('Kartojamai užduočiai data būtina');
    if (d.repDirty) { row.repeat = d.rep ? { ...d.rep, next: d.due } : ''; if (d.rep) row.done = 0; }
    else if (t.rep && d.due !== t.due) {
      if (t.rep.type === 'after') row.repeat = { ...t.rep, next: d.due };
      else {
        // kalendorinis kartojimas: paklausti, ar keisti tik šį kartą, ar visą grafiką
        return sheet(`<h3>Keisti datą į ${esc(longDate(d.due))}?</h3><div class="card list">
          <div class="li" id="dd-once"><span class="ic">1️⃣</span><div class="grow"><div class="t">Tik šį kartą</div><div class="s">Kiti kartai lieka pagal grafiką (${esc(repText(t.rep).toLowerCase())})</div></div></div>
          <div class="li" id="dd-all"><span class="ic">🔁</span><div class="grow"><div class="t">Perkelti visą grafiką</div><div class="s">Toliau bus skaičiuojama nuo ${esc(shortDate(d.due))}</div></div></div></div>`, () => {
          $('#dd-once').onclick = () => { closeSheet(); saveRow('tasks', { ...row, repeat: { ...t.rep, next: t.rep.next || t.due } }); };
          $('#dd-all').onclick = () => { closeSheet(); saveRow('tasks', { ...row, repeat: { ...t.rep, next: d.due } }); };
        });
      }
    }
    closeSheet(); saveRow('tasks', row);
  };
  sheet('', draw);
}

const phoneName = sv => sv.replace(/^mobile_app_/, '').replace(/_/g, ' ');
// priminimų pasirinkimai: visos dienos užduočiai – dienomis prieš + valanda; su laiku – prieš pradžią
const REM_DAY = [[0, 'd'], [1, 'd'], [2, 'd'], [3, 'd'], [4, 'd'], [5, 'd'], [6, 'd'], [1, 'sav'], [2, 'sav']];
const REM_TIME = [[0, 'min'], [5, 'min'], [10, 'min'], [15, 'min'], [30, 'min'], [1, 'val'], [2, 'val'], [3, 'val'], [6, 'val'], [12, 'val'], [1, 'd'], [2, 'd'], [1, 'sav']];
function remLabel(n, u, timed) {
  if (n === 0) return timed ? 'Užduoties pradžioje' : 'Tą pačią dieną';
  if (u === 'd') return n === 1 ? 'Dieną prieš' : `${n} d. prieš`;
  if (u === 'sav') return n === 1 ? 'Savaitę prieš' : `${n} sav. prieš`;
  return `${n} ${u === 'val' ? 'val.' : 'min.'} prieš`;
}
const REM_MIN = { min: 1, val: 60, d: 1440, sav: 10080 };
function remWhen(t, r) { // kada tiksliai ateis priminimas
  let d;
  if (t.time) { d = new Date(pd(t.due).getTime()); const [h, m] = t.time.split(':').map(Number); d.setHours(h, m - r.n * REM_MIN[r.u], 0, 0); }
  else { d = pd(addDays(t.due, -r.n * (r.u === 'sav' ? 7 : 1))); const [h, m] = (r.at || '13:00').split(':').map(Number); d.setHours(h, m, 0, 0); }
  return `${DAYS[d.getDay()]}, ${MONTHS_G[d.getMonth()]} ${d.getDate()} d. ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function remRow(t, r, i) {
  const timed = !!t.time, opts = [...(timed ? REM_TIME : REM_DAY)];
  if (!opts.some(([n, u]) => n === r.n && u === r.u)) opts.push([r.n, r.u]);
  return `<div class="rem"><select class="rsel">${opts.map(([n, u]) => `<option value="${n}:${u}" ${n === r.n && u === r.u ? 'selected' : ''}>${remLabel(n, u, timed)}</option>`).join('')}</select>
    ${timed ? '' : `<span class="muted">,</span><input type="time" class="ra" value="${esc(r.at || '13:00')}">`}
    <button class="x-btn" data-rdel="${i}" aria-label="Pašalinti">×</button>
    <div class="rem-when">🔔 ${esc(remWhen(t, r))}</div></div>`;
}
function repeatSheet(t, cb) { // cb – grąžinti pasirinkimą (iš termino lango), o ne išsaugoti
  const r = t.rep || { type: 'cal', every: 1, unit: 'w' };
  const first = t.due || T();
  sheet(`<h3>🔁 Kartojimas</h3><form id="rp" autocomplete="off">
    <div class="seg" id="rp-type"><button type="button" data-v="cal" class="${r.type !== 'after' ? 'on' : ''}">Pagal kalendorių</button><button type="button" data-v="after" class="${r.type === 'after' ? 'on' : ''}">Nuo atlikimo</button></div>
    <div class="muted small" id="rp-hint" style="margin:-4px 4px 12px"></div>
    <div class="row"><span style="font-weight:700">Kas</span><input type="text" inputmode="numeric" name="every" value="${esc(r.every)}" style="width:80px;text-align:center;font-weight:800">
      <select name="unit">${Object.entries({ d: 'dienas', w: 'savaites', m: 'mėnesius', y: 'metus' }).map(([k, l]) => `<option value="${k}" ${r.unit === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <label class="field" id="rp-wdl" style="margin-top:10px"><span>Kurią mėnesio dieną</span><select name="wd"><option value="">Tą pačią datą</option>${WD_ACC.map((w, i) => `<option value="${i}" ${r.wd === i ? 'selected' : ''}>Pirmą ${w}</option>`).join('')}</select></label>
    <div class="chips" style="margin-top:10px">${[['1', 'd', 'Kasdien'], ['1', 'w', 'Kas savaitę'], ['2', 'w', 'Kas 2 sav.'], ['1', 'm', 'Kas mėnesį'], ['1', 'y', 'Kas metus']].map(([e, u, l]) => `<button type="button" class="chip" data-pre="${e}:${u}">${l}</button>`).join('')}</div>
    <label class="field" style="margin-top:12px"><span id="rp-dl">Kita data</span><input type="date" name="next" value="${esc(first)}"></label>
    <div class="card pad small" id="rp-prev" style="margin-top:12px"></div>
    <div class="sheet-actions">${t.rep ? '<button type="button" class="btn danger" id="rp-off">Nebekartoti</button>' : ''}<button class="btn primary">${cb ? 'Gerai' : '💾 Išsaugoti'}</button></div>
  </form>`, () => {
    const f = $('#rp'); let type = r.type === 'after' ? 'after' : 'cal';
    const prev = () => {
      $('#rp-wdl').hidden = f.elements.unit.value !== 'm';
      $('#rp-hint').textContent = type === 'cal' ? 'Fiksuotas grafikas, pvz. šiukšlių išvežimas – nesvarbu, kada pažymėsite.' : 'Kitas kartas skaičiuojamas nuo tos dienos, kai pažymėsite atlikta (pvz. filtro keitimas).';
      const ev = Math.max(1, parseInt(f.elements.every.value) || 1), u = f.elements.unit.value, d0 = f.elements.next.value;
      if (!d0) { $('#rp-prev').innerHTML = ''; return; }
      if (type === 'after') { $('#rp-prev').innerHTML = `Pirmą kartą: <b>${esc(longDate(d0))}</b>, vėliau – ${esc(repText({ type, every: ev, unit: u }).toLowerCase())}.`; return; }
      const ds_ = [d0]; let d = d0;
      const wd = u === 'm' && f.elements.wd.value !== '' ? +f.elements.wd.value : null;
      for (let i = 0; i < 4; i++) { d = u === 'd' ? addDays(d, ev) : u === 'w' ? addDays(d, 7 * ev) : addMonthsS(d, u === 'm' ? ev : 12 * ev, wd); ds_.push(d); }
      $('#rp-prev').innerHTML = 'Artimiausios datos:<br>' + ds_.map(x => `<b>${esc(DAYS_S[pd(x).getDay()])} ${esc(shortDate(x))}</b>`).join(' · ');
    };
    $$('#rp-type button').forEach(b => b.onclick = () => { type = b.dataset.v; $$('#rp-type button').forEach(x => x.classList.toggle('on', x === b)); prev(); });
    $$('[data-pre]').forEach(b => b.onclick = () => { const [e, u] = b.dataset.pre.split(':'); f.elements.every.value = e; f.elements.unit.value = u; prev(); });
    ['every', 'unit', 'next', 'wd'].forEach(k => f.elements[k].addEventListener('input', prev));
    prev();
    f.onsubmit = async e => {
      e.preventDefault();
      const next = f.elements.next.value; if (!next) { toast('Nurodykite datą'); return; }
      const every = Math.max(1, parseInt(f.elements.every.value) || 1);
      const unit = f.elements.unit.value, rp = { type, every, unit, next };
      if (unit === 'm' && f.elements.wd.value !== '') rp.wd = +f.elements.wd.value;
      if (cb) return cb(rp);
      await saveRow('tasks', { id: t.id, due: next, done: 0, repeat: rp });
      closeSheet();
    };
    if (cb) $('#sheet-bg').onclick = () => cb(undefined);
    if ($('#rp-off')) $('#rp-off').onclick = async () => { if (cb) return cb(null); closeSheet(); await saveRow('tasks', { id: t.id, repeat: '' }); };
  });
}
const firstWd = (y, m, wd) => { const d = new Date(y, m, 1); d.setDate(1 + ((wd - ((d.getDay() + 6) % 7)) + 7) % 7); return ds(d); };
const addMonthsS = (s, n, wd) => { if (wd != null) { const d = pd(s); return firstWd(d.getFullYear(), d.getMonth() + n, wd); } const d = pd(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return ds(d); };

function autosize(el, min = 0) { el.style.height = 'auto'; el.style.height = Math.max(min, el.scrollHeight + 2) + 'px'; }

function taskMenu(t) {
  sheet(`<h3>${esc(t.title)}</h3><div class="card list">
    <div class="li" id="tm-dup"><span class="ic">📄</span><span class="grow t">Kopijuoti užduotį</span></div>
    <div class="li" id="tm-del" style="color:var(--danger)"><span class="ic">🗑️</span><span class="grow t">Ištrinti užduotį</span></div></div>`, () => {
    $('#tm-dup').onclick = async () => {
      closeSheet();
      const r = await saveRow('tasks', { title: t.title + ' (kopija)', section_id: t.section_id, notes: t.notes, due: t.due || '', tags: t.tagIds }, true);
      for (const s of subsOf(t.id)) await api('api/do/save', { t: 'subtasks', row: { task_id: r.id, title: s.title, pos: s.pos } });
      await load(true); go('#task/' + r.id); toast('Nukopijuota');
    };
    $('#tm-del').onclick = async () => {
      if (!confirm('Ištrinti užduotį kartu su sub-užduotimis, failais ir komentarais?')) return;
      closeSheet(); await act('delete', { t: 'tasks', id: t.id }, true); go('#' + (UI.lastTab || 'list')); toast('Užduotis ištrinta');
    };
  });
}

function commentSheet(c) {
  formSheet({
    title: 'Komentaras · ' + stamp(c.created), values: c,
    fields: [{ k: 'text', label: 'Tekstas', type: 'textarea' }],
    onSave: async v => { await saveRow('comments', { id: c.id, text: v.text }); },
    onDelete: async () => { await delRow('comments', c.id); },
  });
}

// ---- failai
const isImg = f => /image\/(jpe?g|png|webp|gif)|\.(jpe?g|png|webp|gif)$/i.test((f.mime || '') + ' ' + f.filename);
const isVid = f => /video|\.(mp4|mov|webm)$/i.test((f.mime || '') + ' ' + f.filename);
const isPdf = f => /pdf/i.test((f.mime || '') + f.filename);
function fileIcon(f) { return isPdf(f) ? '📄' : isVid(f) ? '🎬' : isImg(f) ? '🖼️' : '📎'; }
function thumbHtml(f) {
  return `<div class="thumb" data-file="${f.id}" ${isImg(f) ? `style="background-image:url('${esc(fileUrl(f.filename))}')"` : ''}>${isImg(f) ? '' : `<span class="ft">${fileIcon(f)}</span>`}<span class="cap">${esc(f.orig_name || f.filename)}</span></div>`;
}
function fileViewer(f) {
  const url = fileUrl(f.filename);
  let body;
  if (isImg(f)) body = `<img src="${esc(url)}" alt="">`;
  else if (isVid(f)) body = `<video src="${esc(url)}" controls playsinline></video>`;
  else if (isPdf(f)) body = `<div id="pdfbox"><div class="muted center">Kraunama…</div></div>`;
  else body = `<div class="empty"><span class="big">${fileIcon(f)}</span>${esc(f.orig_name)}</div>`;
  sheet(`<h3>${esc(f.orig_name || f.filename)}</h3><div class="viewer">${body}</div>
    <div class="row"><a class="btn grow" href="${esc(url)}${url.includes('?') ? '&' : '?'}dl=1" download="${esc(f.orig_name || f.filename)}">⬇ Atsisiųsti</a><a class="btn grow" href="${esc(url)}" target="_blank" rel="noopener">↗ Atidaryti</a></div>
    <button class="btn danger block" id="fv-del" style="margin-top:10px">Ištrinti failą</button>`, () => {
    if (isPdf(f)) renderPdf(url, $('#pdfbox'));
    $('#fv-del').onclick = async () => { if (!confirm('Ištrinti failą?')) return; closeSheet(); await delRow('files', f.id); };
  });
}
let pdfjsLib = null;
async function renderPdf(url, el) {
  try {
    if (!pdfjsLib) {
      pdfjsLib = await import('./pdf/pdf.min.mjs');
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdf/pdf.worker.min.mjs', location.href.split('#')[0]).href;
    }
    const doc = await pdfjsLib.getDocument({ url: new URL(url, location.href.split('#')[0]).href }).promise;
    el.innerHTML = doc.numPages > 1 ? `<div class="muted small center" style="margin-bottom:6px">${doc.numPages} psl.</div>` : '';
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    for (let i = 1; i <= doc.numPages; i++) {
      if (!document.body.contains(el)) return;
      const page = await doc.getPage(i);
      const vp0 = page.getViewport({ scale: 1 });
      const scale = Math.min(4, (el.clientWidth || 360) * dpr / vp0.width);
      const vp = page.getViewport({ scale });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      el.appendChild(c);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
  } catch (e) {
    el.innerHTML = `<div class="empty"><span class="big">📄</span>PDF nepavyko parodyti čia. Spauskite „Atidaryti“ arba „Atsisiųsti“.<div class="small">${esc(e.message || e)}</div></div>`;
  }
}

function progress(label, frac) {
  const p = $('#progress');
  if (frac == null) { p.hidden = true; return; }
  p.hidden = false; $('span', p).textContent = label; $('i', p).style.width = Math.round(frac * 100) + '%';
}
async function uploadFile(file, label) {
  const uid = [...Array(32)].map(() => '0123456789abcdef'[Math.random() * 16 | 0]).join('');
  const CH = 4 * 1024 * 1024, n = Math.max(1, Math.ceil(file.size / CH));
  try {
    for (let i = 0; i < n; i++) {
      progress(label || 'Įkeliama…', i / n);
      let ok = false, err = '';
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        try {
          const r = await fetch(`api/upload?u=${uid}&i=${i}`, { method: 'POST', body: file.slice(i * CH, (i + 1) * CH) });
          if (r.ok) ok = true; else { err = (await r.json().catch(() => ({}))).error || r.status; if (r.status < 500) break; }
        } catch (e) { err = 'nėra ryšio'; }
      }
      if (!ok) { toast('Įkelti nepavyko: ' + err); throw new Error(err); }
    }
    progress(label, 1);
    return uid;
  } finally { progress(null); }
}

// ============================================================ GRĘŽINYS
const W_TYPES = { druska: ['🧂', 'Druska'], aptarnavimas: ['🛠️', 'Aptarnavimas'], remontas: ['🔧', 'Remontas'], dalys: ['⚙️', 'Dalys, filtrai'], kita: ['📦', 'Kita'] };
const fmt = (n, d = 2) => (Math.round((+n || 0) * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',');
const eur = n => fmt(n, 2) + ' €';
const numIn = v => { const x = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isNaN(x) ? null : x; };
const mUnit = m => m.kind === 'power' ? 'kWh' : 'm³';
const mDec = m => m.kind === 'power' ? 1 : 3;
const nbName = () => S.settings.well_neighbor || 'Kaimynas';
const ownerName = o => o === 'kaimynas' ? nbName() : 'Aš';
const metersSorted = () => [...S.well_meters].sort((a, b) => a.pos - b.pos || a.id - b.id);
const splitOf = c => c.split || (S.settings.well_split || {})[c.type] || 'half';
const nbFrom = () => S.settings.well_nb_from || '';
// ar kaimynas tuo metu jau naudojo gręžinį (iki nurodytos datos viskas tenka man)
const nbUses = date => !nbFrom() || (date || '') >= nbFrom();

// visi skaičiavimai: laikotarpiai tarp nurašymų
function wellCalc() {
  const meters = metersSorted();
  const rounds = [...S.well_rounds].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const rd = {}; S.well_readings.forEach(r => { (rd[r.round_id] = rd[r.round_id] || {})[r.meter_id] = r.value; });
  const last = {};
  const periods = rounds.map(r => {
    const vals = rd[r.id] || {}, p = { round: r, vals, delta: {}, from: null, m3: { as: 0, kaimynas: 0 }, kwh: 0, warn: [] };
    for (const m of meters) {
      if (vals[m.id] == null) continue;
      if (last[m.id]) {
        const dlt = vals[m.id] - last[m.id].v;
        p.delta[m.id] = dlt;
        if (dlt < 0) p.warn.push(m.name);
        if (!p.from || last[m.id].date < p.from) p.from = last[m.id].date;
        if (m.kind === 'power') p.kwh += Math.max(0, dlt);
        else p.m3[m.owner === 'kaimynas' ? 'kaimynas' : 'as'] += Math.max(0, dlt);
      }
      last[m.id] = { v: vals[m.id], date: r.date };
    }
    const tot = p.m3.as + p.m3.kaimynas;
    p.price = r.price ?? S.settings.well_price;
    p.el = p.kwh * p.price;
    p.shareK = tot > 0 && nbUses(r.date) ? p.m3.kaimynas / tot : 0;
    p.before = !nbUses(r.date);
    p.elK = p.el * p.shareK;
    return p;
  });
  return { meters, rounds, periods, last };
}
function wellYear(C, y) {
  const ps = C.periods.filter(p => p.round.date.startsWith(y) && p.from);
  const o = { kwh: 0, el: 0, elK: 0, m3: { as: 0, kaimynas: 0 }, costs: [], byType: {}, total: 0, totalK: 0 };
  ps.forEach(p => { o.kwh += p.kwh; o.el += p.el; o.elK += p.elK; o.m3.as += p.m3.as; o.m3.kaimynas += p.m3.kaimynas; });
  // dalis pagal m³ skaičiuojama tik iš laikotarpių, kai kaimynas jau naudojo gręžinį
  const sh = { as: 0, kaimynas: 0 };
  ps.filter(p => !p.before).forEach(p => { sh.as += p.m3.as; sh.kaimynas += p.m3.kaimynas; });
  const tot = sh.as + sh.kaimynas, shareK = tot > 0 ? sh.kaimynas / tot : 0;
  o.shareK = shareK;
  o.nbFrom = nbFrom() && nbFrom().slice(0, 4) >= y ? nbFrom() : '';
  o.mine = 0;
  o.costs = S.well_costs.filter(c => (c.date || '').startsWith(y)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  o.costs.forEach(c => {
    const k = !nbUses(c.date) ? 0 : splitOf(c) === 'm3' ? shareK : 0.5, t = (o.byType[c.type] = o.byType[c.type] || { sum: 0, k: 0, split: splitOf(c), mine: 0 });
    t.sum += +c.amount || 0; t.k += (+c.amount || 0) * k;
    if (!nbUses(c.date)) { t.mine += +c.amount || 0; o.mine += +c.amount || 0; }
  });
  o.total = o.el + Object.values(o.byType).reduce((s, t) => s + t.sum, 0);
  o.totalK = o.elK + Object.values(o.byType).reduce((s, t) => s + t.k, 0);
  o.periods = ps;
  return o;
}

routes.well = () => {
  setTop('💧 Gręžinys', { actions: `<button class="icon-btn" data-go="#wellset" aria-label="Nustatymai">⚙️</button>` });
  const C = wellCalc();
  const years = [...new Set([T().slice(0, 4), ...S.well_rounds.map(r => r.date.slice(0, 4)), ...S.well_costs.map(c => (c.date || '').slice(0, 4))])].filter(Boolean).sort().reverse();
  if (!UI.wYear || !years.includes(UI.wYear)) UI.wYear = years[0];
  const y = UI.wYear, Y = wellYear(C, y), paid = (S.well_paid || {})[y];
  const sid = S.well?.well_section, secTasks = sid && I.sections[sid] ? tasksOf(sid).filter(t => doneVisible(t)) : [];
  const hasK = C.meters.some(m => m.kind === 'water' && m.owner === 'kaimynas' && m.active);
  let h = `${years.length > 1 ? `<div class="chips">${years.map(x => `<button class="chip ${x === y ? 'on' : ''}" data-wy="${x}">${x}</button>`).join('')}</div>` : ''}
  <div class="stats" style="margin-top:4px">
    <div class="card stat"><div class="k">⚡ Siurblys ${esc(y)}</div><div class="v">${fmt(Y.kwh, 1)} kWh</div><div class="s">${eur(Y.el)}</div></div>
    <div class="card stat"><div class="k">💧 Vanduo ${esc(y)}</div><div class="v">${fmt(Y.m3.as + Y.m3.kaimynas, 1)} m³</div><div class="s">Aš ${fmt(Y.m3.as, 1)}${hasK || Y.m3.kaimynas ? ` · ${esc(nbName())} ${fmt(Y.m3.kaimynas, 1)}` : ''}</div></div>
    <div class="card stat"><div class="k">🧾 Viso išlaidų</div><div class="v">${eur(Y.total)}</div><div class="s">su elektra</div></div>
    <div class="card stat" id="w-sum"><div class="k">🤝 ${esc(nbName())} moka</div><div class="v" style="color:var(--accent)">${eur(Y.totalK)}</div><div class="s">${paid ? `✓ atsiskaityta ${esc(shortDate(paid.date))}` : 'suvestinė ›'}</div></div>
  </div>
  <div class="row" style="margin-top:12px"><button class="btn primary grow" id="w-read">📝 Nurašyti skaitiklius</button><button class="btn grow" id="w-cost">＋ Išlaida</button></div>`;

  if (sid && I.sections[sid]) h += `<h2>✅ Darbai <button class="btn small" data-go="#list">Visi ›</button></h2>
    <div class="tk-card">${secTasks.map(t => taskRow(t)).join('') || '<div class="empty" style="padding:14px">Darbų nėra</div>'}</div>`;

  // nurašymai
  const list = [...C.periods].reverse();
  h += `<h2>📟 Nurašymai</h2>`;
  if (!list.length) h += `<div class="card pad muted">Dar nėra nė vieno nurašymo. Spauskite <b>📝 Nurašyti skaitiklius</b> ir įrašykite dabartinius rodmenis – nuo jų bus skaičiuojamas sunaudojimas.</div>`;
  else {
    const maxM3 = Math.max(0.001, ...list.map(p => p.m3.as + p.m3.kaimynas));
    h += `<div class="card list">${list.slice(0, UI.wAll ? 999 : 8).map(p => {
      const nf = S.files.filter(f => f.round_id === p.round.id).length;
      const lines = C.meters.filter(m => p.vals[m.id] != null).map(m => `<div class="w-ln"><span class="grow">${esc(m.name)}</span><b>${fmt(p.vals[m.id], mDec(m))}</b>${p.delta[m.id] != null ? `<span class="w-d ${p.delta[m.id] < 0 ? 'neg' : ''}">${p.delta[m.id] >= 0 ? '+' : ''}${fmt(p.delta[m.id], mDec(m))} ${mUnit(m)}</span>` : `<span class="w-d muted">pradžia</span>`}</div>`).join('');
      const tot = p.m3.as + p.m3.kaimynas;
      return `<div class="li w-round" data-wr="${p.round.id}" style="align-items:flex-start"><span class="ic">📟</span><div class="grow">
        <div class="t">${esc(longDate(p.round.date))}${nf ? ` <span class="muted small">📷 ${nf}</span>` : ''}</div>
        ${p.from ? `<div class="s">${esc(shortDate(p.from))} – ${esc(shortDate(p.round.date))} · ${diffDays(p.from, p.round.date)} d. · ⚡ ${fmt(p.kwh, 1)} kWh = <b>${eur(p.el)}</b></div>
          <div class="w-bar"><i style="width:${Math.round(p.m3.as / maxM3 * 100)}%"></i><i class="k" style="width:${Math.round(p.m3.kaimynas / maxM3 * 100)}%"></i><span>${fmt(tot, 2)} m³</span></div>` : '<div class="s">Pradiniai rodmenys</div>'}
        <div class="w-lines">${lines}</div>${p.warn.length ? `<div class="s" style="color:var(--danger)">⚠️ Mažesnis rodmuo nei anksčiau: ${esc(p.warn.join(', '))}</div>` : ''}${p.round.note ? `<div class="s">📝 ${esc(p.round.note)}</div>` : ''}</div></div>`;
    }).join('')}${list.length > 8 && !UI.wAll ? `<div class="tk-more" id="w-all">Rodyti visus (${list.length})</div>` : ''}</div>`;
  }

  // išlaidos
  h += `<h2>🧾 Išlaidos ${esc(y)}</h2>`;
  h += Y.costs.length ? `<div class="card list">${Y.costs.map(c => { const [e, n] = W_TYPES[c.type] || W_TYPES.kita; return `<div class="li" data-wc="${c.id}"><span class="ic">${e}</span><div class="grow"><div class="t">${esc(n)}${c.note ? ` · <span style="font-weight:500">${esc(c.note)}</span>` : ''}</div><div class="s">${esc(shortDate(c.date))} · ${!nbUses(c.date) ? `tik man (iki ${esc(nbName())} pradžios)` : splitOf(c) === 'm3' ? 'dalinama pagal m³' : 'dalinama per pusę'}</div></div><span class="r"><b>${eur(c.amount)}</b></span></div>`; }).join('')}</div>`
    : `<div class="card pad muted small">Šiais metais išlaidų dar neįrašyta (druska, aptarnavimas, remontas…).</div>`;

  // suvestinė
  h += `<h2>🤝 Suvestinė ${esc(y)}</h2><div class="card pad" id="w-summary">${wellSummaryHtml(Y)}
    <div class="row" style="margin-top:12px"><button class="btn grow" id="w-text">📋 Tekstas žinutei</button><button class="btn grow ${paid ? '' : 'primary'}" id="w-paid">${paid ? '↩ Atšaukti „atsiskaityta“' : '✓ Atsiskaityta'}</button></div>
    ${paid ? `<div class="muted small" style="margin-top:8px">✓ Atsiskaityta ${esc(longDate(paid.date))}: ${eur(paid.amount)}</div>` : ''}</div>`;
  view.innerHTML = h;
  bindTaskRows();
  $$('[data-wy]').forEach(b => b.onclick = () => { UI.wYear = b.dataset.wy; saveUI(); render(); });
  $('#w-read').onclick = () => roundSheet();
  $('#w-cost').onclick = () => costSheet();
  $('#w-sum').onclick = () => $('#w-summary').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $$('[data-wr]').forEach(el => el.onclick = () => roundSheet(I.well_rounds[el.dataset.wr]));
  $$('[data-wc]').forEach(el => el.onclick = () => costSheet(I.well_costs[el.dataset.wc]));
  if ($('#w-all')) $('#w-all').onclick = () => { UI.wAll = true; render(); };
  $('#w-paid').onclick = () => act('well_paid', { year: y, paid: !paid, amount: Math.round(Y.totalK * 100) / 100 });
  $('#w-text').onclick = () => copySheet('Tekstas žinutei', 'Galite nusiųsti kaimynui žinute:', wellText(Y, y));
};

function wellSummaryHtml(Y) {
  const nb = esc(nbName()), sh = Math.round(Y.shareK * 1000) / 10;
  const row = (l, sum, k, note) => `<tr><td>${l}${note ? `<div class="muted small">${note}</div>` : ''}</td><td>${eur(sum)}</td><td><b>${eur(k)}</b></td></tr>`;
  const fromTxt = Y.nbFrom ? ` (nuo ${esc(shortDate(Y.nbFrom))})` : '';
  let r = row('⚡ Siurblio elektra', Y.el, Y.elK, `${fmt(Y.kwh, 1)} kWh · pagal m³ kiekviename laikotarpyje${fromTxt}`);
  for (const [tp, t] of Object.entries(Y.byType)) { const [e, n] = W_TYPES[tp] || W_TYPES.kita; r += row(`${e} ${esc(n)}`, t.sum, t.k, (t.split === 'm3' ? `pagal m³ (${nb} ${fmt(sh, 1)} %)` : 'per pusę') + (t.mine ? `; ${eur(t.mine)} iki ${esc(shortDate(Y.nbFrom))} – tik man` : '')); }
  return `<table class="w-tbl"><thead><tr><td></td><td>Viso</td><td>${nb}</td></tr></thead><tbody>${r}</tbody>
    <tfoot><tr><td>Iš viso</td><td>${eur(Y.total)}</td><td>${eur(Y.totalK)}</td></tr></tfoot></table>
    <div class="muted small" style="margin-top:8px">Vanduo: aš ${fmt(Y.m3.as, 2)} m³, ${nb} ${fmt(Y.m3.kaimynas, 2)} m³ (${fmt(sh, 1)} %${Y.nbFrom ? ` nuo ${esc(shortDate(Y.nbFrom))}` : ''}).</div>
    ${Y.nbFrom ? `<div class="muted small">${nb} naudoja nuo ${esc(longDate(Y.nbFrom).split(', ')[1])} Iki tos dienos visos išlaidos ir elektra tenka tik man.</div>` : ''}`;
}
function wellText(Y, y) {
  const L = [`Gręžinys ${y} m.`, `Elektra (siurblys): ${fmt(Y.kwh, 1)} kWh = ${eur(Y.el)}, tavo dalis ${eur(Y.elK)}`];
  for (const [tp, t] of Object.entries(Y.byType)) L.push(`${(W_TYPES[tp] || W_TYPES.kita)[1]}: ${eur(t.sum)}, tavo dalis ${eur(t.k)} (${t.split === 'm3' ? 'pagal m³' : 'per pusę'})`);
  if (Y.nbFrom) L.push(`Skaičiuojama nuo ${longDate(Y.nbFrom).split(', ')[1]} (kai pradėjai naudoti)`);
  L.push(`Vanduo: mano ${fmt(Y.m3.as, 2)} m³, tavo ${fmt(Y.m3.kaimynas, 2)} m³`, `Iš viso tau: ${eur(Y.totalK)}`);
  return L.join('\n');
}

// ---- nurašymo langas
function roundSheet(r) {
  const C = wellCalc();
  const meters = C.meters.filter(m => m.active || (r && S.well_readings.some(x => x.round_id === r.id && x.meter_id === m.id)));
  const cur = {}; if (r) S.well_readings.filter(x => x.round_id === r.id).forEach(x => cur[x.meter_id] = x.value);
  // ankstesnis rodmuo iki šios datos
  const prevOf = (mid, date) => { let best = null; C.periods.forEach(p => { if (p.vals[mid] != null && p.round.date <= date && (!r || p.round.id !== r.id)) best = { v: p.vals[mid], date: p.round.date }; }); return best; };
  const date0 = r ? r.date : T();
  const files = r ? S.files.filter(f => f.round_id === r.id) : [];
  sheet(`<h3>📟 ${r ? 'Nurašymas' : 'Nurašyti skaitiklius'}</h3><form id="wr" autocomplete="off">
    <label class="field"><span>Data</span><input type="date" name="date" value="${esc(date0)}"></label>
    <div class="stack" style="margin-top:10px">${meters.map(m => { const pv = prevOf(m.id, date0); return `<label class="field"><span>${m.kind === 'power' ? '⚡' : '💧'} ${esc(m.name)}${m.kind === 'water' ? ` <span class="muted">(${esc(ownerName(m.owner))})</span>` : ''}</span>
      <div class="row"><input type="text" inputmode="decimal" data-mv="${m.id}" value="${cur[m.id] != null ? esc(fmt(cur[m.id], mDec(m))) : ''}" placeholder="${pv ? esc(fmt(pv.v, mDec(m))) : '0'}" style="font-size:19px;font-weight:700;font-variant-numeric:tabular-nums"><span class="muted" style="min-width:34px">${mUnit(m)}</span></div>
      <span class="muted small" data-mh="${m.id}">${pv ? `Praeitą kartą ${esc(shortDate(pv.date))}: ${fmt(pv.v, mDec(m))}` : 'Pirmas rodmuo'}</span></label>`; }).join('')}</div>
    <details style="margin-top:10px"><summary class="muted small">Elektros kaina ir pastaba</summary>
      <label class="field" style="margin-top:8px"><span>Kaina, €/kWh</span><input type="text" inputmode="decimal" name="price" value="${esc(fmt(r ? r.price : S.settings.well_price, 4))}"></label>
      <label class="field"><span>Pastaba</span><input type="text" name="note" value="${esc(r?.note || '')}"></label></details>
    ${r ? `<div class="thumbs" style="margin-top:12px">${files.map(thumbHtml).join('')}</div>` : ''}
    <label class="btn block" style="margin-top:12px">📷 ${r ? 'Pridėti nuotrauką' : 'Pridėti skaitiklių nuotraukas'}<input type="file" id="wr-file" accept="image/*,application/pdf" hidden></label>
    <div class="muted small" id="wr-fn"></div>
    <div class="sheet-actions">${r ? '<button type="button" class="btn danger" id="wr-del">Ištrinti</button>' : ''}<button class="btn primary">💾 Išsaugoti</button></div></form>`, () => {
    const f = $('#wr'); let pending = [];
    const vv = () => { const o = {}; $$('[data-mv]', f).forEach(i => { const x = numIn(i.value); if (x != null) o[i.dataset.mv] = x; }); return o; };
    const hint = () => $$('[data-mv]', f).forEach(i => {
      const m = I.well_meters[i.dataset.mv], pv = prevOf(m.id, f.elements.date.value), x = numIn(i.value), el = $(`[data-mh="${m.id}"]`, f);
      if (!pv) return;
      el.innerHTML = `Praeitą kartą ${esc(shortDate(pv.date))}: ${fmt(pv.v, mDec(m))}` + (x != null ? ` · <b style="color:${x < pv.v ? 'var(--danger)' : 'var(--ok)'}">${x >= pv.v ? '+' : ''}${fmt(x - pv.v, mDec(m))} ${mUnit(m)}</b>` : '');
    });
    $$('[data-mv]', f).forEach(i => i.oninput = hint); f.elements.date.onchange = hint; hint();
    // po vieną (HA programėlė telefone negrąžina kelių iš karto), bet galima pridėti kelis kartus
    const drawPend = () => {
      $('#wr-fn').innerHTML = pending.length ? `<div class="pick-list">${pending.map((x, i) => `<span class="pick">${/^image\//.test(x.type) ? `<img src="${URL.createObjectURL(x)}" alt="">` : '📄'}<span>${esc(x.name)}</span><button type="button" data-pk="${i}" aria-label="Pašalinti">✕</button></span>`).join('')}</div><div>Galite pridėti dar – spauskite mygtuką dar kartą.</div>` : '';
      $$('[data-pk]', f).forEach(b => b.onclick = () => { pending.splice(+b.dataset.pk, 1); drawPend(); });
    };
    $('#wr-file').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; pending.push(...fs); drawPend(); };
    $$('[data-file]', f).forEach(el => el.onclick = () => fileViewer(I.files[el.dataset.file]));
    f.onsubmit = async e => {
      e.preventDefault();
      const values = vv(); if (!Object.keys(values).length) return toast('Įrašykite rodmenis');
      const low = Object.entries(values).filter(([mid, x]) => { const pv = prevOf(+mid, f.elements.date.value); return pv && x < pv.v; }).map(([mid]) => I.well_meters[mid].name);
      if (low.length && !confirm(`Rodmuo mažesnis nei praeitą kartą: ${low.join(', ')}.\nAr tikrai teisingai įrašyta?`)) return;
      const res = await api('api/do/well_round', { id: r?.id, date: f.elements.date.value, price: numIn(f.elements.price.value), note: f.elements.note.value, values });
      for (const fl of pending) { const uid = await uploadFile(fl, 'Įkeliama: ' + fl.name); await api('api/do/file_add', { upload: uid, orig_name: fl.name, mime: fl.type, round_id: res.id }); }
      closeSheet(); await load(); toast('Išsaugota');
    };
    if ($('#wr-del')) $('#wr-del').onclick = async () => { if (!confirm('Ištrinti šį nurašymą?')) return; closeSheet(); await act('well_round_delete', { id: r.id }); };
  });
}

function costSheet(c, preType) {
  const v = c || { date: T(), type: preType || 'druska', amount: '', note: '' };
  formSheet({
    title: c ? 'Išlaida' : 'Nauja išlaida', values: { ...v, amount: c ? fmt(c.amount, 2) : '' },
    fields: [
      { k: 'type', label: 'Tipas', type: 'select', opts: Object.entries(W_TYPES).map(([k, [e, n]]) => [k, `${e} ${n}`]) },
      { k: 'amount', label: 'Suma, €', ph: 'pvz. 12,50' },
      { k: 'date', label: 'Data', type: 'date' },
      { k: 'note', label: 'Pastaba', ph: 'pvz. 2 maišai po 25 kg' },
      { k: 'split', label: 'Kaip dalinti', type: 'select', opts: [['', 'Pagal tipą (nustatymuose)'], ['m3', 'Pagal sunaudotus m³'], ['half', 'Per pusę']] },
    ],
    bind: f => { f.elements.amount.setAttribute('inputmode', 'decimal'); if (!c) setTimeout(() => f.elements.amount.focus(), 80); },
    onSave: async val => {
      const a = numIn(val.amount); if (a == null || a < 0) { toast('Įrašykite sumą'); return false; }
      await saveRow('well_costs', { id: c?.id, type: val.type, amount: a, date: val.date || T(), note: val.note, split: val.split });
    },
    onDelete: c ? async () => { await delRow('well_costs', c.id); } : null,
  });
}

// ---- gręžinio nustatymai
routes.wellset = () => {
  setTop('Gręžinio nustatymai', { back: '#well' });
  const sp = S.settings.well_split || {};
  view.innerHTML = `<h2>📟 Skaitikliai <button class="btn small" id="ws-new">＋ Skaitiklis</button></h2>
  <div class="card list">${metersSorted().map(m => `<div class="li" data-wm="${m.id}"><span class="ic">${m.kind === 'power' ? '⚡' : '💧'}</span><div class="grow"><div class="t">${esc(m.name)}${m.active ? '' : ' <span class="muted small">· nenaudojamas</span>'}</div>
    <div class="s">${m.kind === 'power' ? 'Siurblio elektra, kWh' : 'Vanduo, m³ · ' + esc(ownerName(m.owner))}</div></div><span class="muted">›</span></div>`).join('')}</div>
  <div class="muted small" style="margin:6px 4px 0">Vandens skaitiklių m³ sumuojami pagal savininką – pvz. namo ir laistymo skaitikliai abu „Aš“.</div>
  <h2>⚡ Elektros kaina</h2>
  <div class="card pad"><label class="field"><span>Sutarta kaina, €/kWh</span><input type="text" inputmode="decimal" id="ws-price" value="${esc(fmt(S.settings.well_price, 4))}"></label>
    <div class="muted small" style="margin-top:6px">Naudojama naujiems nurašymams. Senų nurašymų kaina nesikeičia (ją galima pakeisti atidarius nurašymą).</div></div>
  <h2>🤝 Dalinimas</h2>
  <div class="card pad stack"><label class="field"><span>Kaimyno vardas</span><input type="text" id="ws-nb" value="${esc(nbName())}"></label>
    <div class="field"><span>Kaimynas naudoja nuo</span><div class="row"><input type="date" id="ws-from" class="grow" value="${esc(nbFrom())}" style="min-width:0">${nbFrom() ? '<button class="icon-btn" id="ws-from-x" aria-label="Pašalinti datą">✕</button>' : ''}</div></div>
    <div class="muted small" style="margin-top:-6px">Iki šios dienos visos išlaidos ir siurblio elektra tenka tik jums. Jei tuščia – dalinama visada.</div>
    ${Object.entries(W_TYPES).map(([k, [e, n]]) => `<label class="row"><span class="grow">${e} ${esc(n)}</span><select data-wsp="${k}" style="width:auto;flex:none;min-width:140px"><option value="m3" ${sp[k] === 'm3' ? 'selected' : ''}>pagal m³</option><option value="half" ${sp[k] !== 'm3' ? 'selected' : ''}>per pusę</option></select></label>`).join('')}
    <div class="muted small">Siurblio elektra visada dalinama pagal m³ kiekviename laikotarpyje.</div></div>`;
  $('#ws-new').onclick = () => meterSheet();
  $$('[data-wm]').forEach(el => el.onclick = () => meterSheet(I.well_meters[el.dataset.wm]));
  $('#ws-price').onchange = e => { const x = numIn(e.target.value); if (x == null) return toast('Bloga kaina'); act('settings_save', { well_price: x }).then(() => toast('Išsaugota')); };
  $('#ws-nb').onchange = e => act('settings_save', { well_neighbor: e.target.value.trim() || 'Kaimynas' });
  $('#ws-from').onchange = e => act('settings_save', { well_nb_from: e.target.value || '' }).then(() => toast('Išsaugota'));
  if ($('#ws-from-x')) $('#ws-from-x').onclick = () => act('settings_save', { well_nb_from: '' });
  $$('[data-wsp]').forEach(s => s.onchange = () => { const o = {}; $$('[data-wsp]').forEach(x => o[x.dataset.wsp] = x.value); act('settings_save', { well_split: o }); });
};
function meterSheet(m) {
  const used = m && S.well_readings.some(r => r.meter_id === m.id);
  formSheet({
    title: m ? 'Skaitiklis' : 'Naujas skaitiklis', values: m || { kind: 'water', owner: 'as', active: 1 },
    fields: [
      { k: 'name', label: 'Pavadinimas', ph: 'pvz. Laistymas' },
      { k: 'kind', label: 'Tipas', type: 'select', opts: [['water', '💧 Vanduo, m³'], ['power', '⚡ Elektra, kWh']] },
      { k: 'owner', label: 'Kieno vanduo', type: 'select', opts: [['as', 'Aš'], ['kaimynas', nbName()]] },
      { k: 'active', label: 'Būsena', type: 'select', opts: [['1', 'Naudojamas'], ['0', 'Nenaudojamas (nerodomas nurašant)']] },
    ],
    onSave: async v => { if (!v.name.trim()) { toast('Įrašykite pavadinimą'); return false; } await saveRow('well_meters', { id: m?.id, ...v, active: +v.active, owner: v.kind === 'power' ? '' : v.owner }); },
    onDelete: m && !used ? async () => { await delRow('well_meters', m.id); } : null,
  });
}

// ============================================================ NAMO PABAIGIMAS
// Atskira sekcija (kaip Gręžinys): užduotys ir pirkiniai su kategorija (Būtina pridavimui / Kita),
// patalpa ir kaina. Viena bendra pridavimo data visai skilčiai.
const houseSid = () => S.house && S.house.section;
const isHouse = t => !!t && t.section_id === houseSid() && !!I.sections[houseSid()];
const eurR = n => Math.round(+n || 0).toLocaleString('lt-LT').replace(/ |,/g, ' ') + ' €';
const hcOf = t => t.hc === 'butina' ? 'butina' : 'kita';
const HC = { butina: ['❗', 'Būtina pridavimui'], kita: ['🛋️', 'Kita (nebūtina)'] };
const KIND = { darbas: ['🔨', 'Darbas'], pirkinys: ['🛒', 'Pirkinys'] };
const zonesList = () => S.settings.house_zones || [];
const houseTasks = () => houseSid() ? tasksOf(houseSid()) : [];
// užduoties dalis: atlikta = 1, kitaip – atliktų sub-užduočių dalis
const taskFrac = t => { if (t.done) return 1; const s = subsOf(t.id); return s.length ? s.filter(x => x.done).length / s.length : 0; };
function hStat(list) {
  const n = list.length, done = list.filter(t => t.done).length, f = list.reduce((a, t) => a + taskFrac(t), 0);
  const plan = list.reduce((a, t) => a + (+t.cost_plan || 0), 0), real = list.reduce((a, t) => a + (+t.cost_real || 0), 0);
  const left = list.filter(t => !t.done).reduce((a, t) => a + (t.cost_real != null ? 0 : (+t.cost_plan || 0)), 0);
  return { n, done, pc: n ? Math.round(f / n * 100) : 0, plan, real, left };
}
// pridavimo būklė: liko dienų ir tempas
function housePace() {
  const due = S.settings.house_due || '', all = houseTasks().filter(t => hcOf(t) === 'butina');
  const st = hStat(all), left = due ? diffDays(T(), due) : null, rest = st.n - st.done;
  const lim = addDays(T(), -28);
  const rate = all.filter(t => t.done && t.done_at && t.done_at.slice(0, 10) > lim).length / 4; // per savaitę, paskutinės 4 sav.
  const need = left != null && left >= 0 ? rest / Math.max(left / 7, 1 / 7) : 0;
  const late = due ? all.filter(t => !t.done && t.due && t.due > due) : [];
  let warn = '';
  if (due && rest > 0) {
    if (left < 0) warn = `Pridavimo data praėjo prieš ${-left} d., liko ${rest} būtin${rest === 1 ? 'as darbas' : 'i darbai'}.`;
    else if (rate < need) warn = `Tokiu tempu nespėsite: reikia ~${fmtN(need, 1)} per savaitę, o per 4 sav. vidutiniškai ${fmtN(rate)}.`;
  }
  return { due, left, st, rest, rate, need, warn, late };
}
const fmtN = (n, up) => ((up ? Math.ceil : Math.floor)(n * 10 + (up ? -1e-9 : 1e-9)) / 10).toString().replace('.', ',');
const leftTxt = n => n == null ? '' : n > 0 ? `liko ${n} d.` : n === 0 ? 'šiandien!' : `praėjo ${-n} d.`;
const dueDateTxt = d => { const x = pd(d); return `${x.getFullYear()} m. ${MONTHS_G[x.getMonth()]} ${x.getDate()} d.`; };
const dueWithLeft = P => P.due ? `${esc(dueDateTxt(P.due))} <span class="h-dl ${P.left < 0 ? 'over' : P.left <= 14 ? 'soon' : ''}">(${esc(leftTxt(P.left))})</span>` : '';
function hBar(pc, cls = '') { return `<div class="h-bar ${cls} ${pc >= 100 ? 'full' : ''}"><i style="width:${pc}%"></i></div>`; }

// juosta Užduočių ir Artimiausių viršuje
function houseBanner() {
  if (!S.settings.house_banner || !I.sections[houseSid()]) return '';
  const P = housePace();
  if (!P.st.n && !P.due) return '';
  return `<div class="card h-banner ${P.warn ? 'warn' : ''}" data-go="#house">
    <div class="row"><b class="grow">🏠 ${esc(S.settings.house_name || 'Pridavimas')}</b><span class="h-left">${dueWithLeft(P)}</span></div>
    <div class="row h-line">${hBar(P.st.pc)}<b>${P.st.pc}%</b></div>
    <div class="s">Būtina: ${P.st.done}/${P.st.n}${P.warn ? ' · ⚠️ tempas per lėtas' : ''}</div></div>`;
}

routes.house = () => {
  setTop('🏠 Namo pabaigimas', { actions: `<button class="icon-btn" data-go="#houseset" aria-label="Nustatymai">⚙️</button>` });
  const sid = houseSid();
  if (!I.sections[sid]) { view.innerHTML = `<div class="empty"><span class="big">🏠</span>Skilties sekcija nerasta.</div>`; return; }
  const P = housePace(), all = houseTasks();
  const zones = zonesList();
  if (UI.hZone && !zones.includes(UI.hZone)) UI.hZone = '';
  const kf = UI.hKind || '', zf = UI.hZone || '';
  const match = t => (!kf || (t.kind || 'darbas') === kf) && (!zf || t.zone === zf);
  const B = all.filter(t => hcOf(t) === 'butina'), K = all.filter(t => hcOf(t) === 'kita');
  const sB = hStat(B), sK = hStat(K);
  const kindSt = (list, k) => hStat(list.filter(t => (t.kind || 'darbas') === k));
  let h = `<div class="card h-top ${P.warn ? 'warn' : ''}" id="h-due">
    <div class="row h-head"><span class="k">🏦 ${esc(S.settings.house_name || 'Pridavimas')}</span><span class="grow t">${P.due ? dueWithLeft(P) : '<span class="muted">data nenustatyta</span>'}</span></div>
    <div class="row h-line">${hBar(sB.pc, 'big')}<b>${sB.pc}%</b></div>
    <div class="s">Būtina atlikta ${sB.done} iš ${sB.n}${P.due && P.rest ? ` · reikia ~${fmtN(P.need, 1)}/sav., dabar ${fmtN(P.rate)}/sav.` : ''}</div>
    ${P.warn ? `<div class="h-warn">⚠️ ${esc(P.warn)}</div>` : P.due && P.st.n && !P.rest ? '<div class="h-ok">✓ Visi būtini darbai atlikti</div>' : ''}
    ${P.late.length ? `<div class="h-warn">📅 ${P.late.length} būtin${P.late.length === 1 ? 'os užduoties' : 'ų užduočių'} terminas vėlesnis nei pridavimas</div>` : ''}
    <div class="h-mini">${[['butina', '🔨', 'Būtini', kindSt(B, 'darbas')], ['butina', '🛒', 'Būtini', kindSt(B, 'pirkinys')], ['kita', '🔨', 'Kiti', kindSt(K, 'darbas')], ['kita', '🛒', 'Kiti', kindSt(K, 'pirkinys')]]
      .map(([c, i, l, x]) => `<div class="h-m ${c}"><div class="l">${i} ${l}</div><b>${x.done}/${x.n}</b>${hBar(x.pc, c === 'kita' ? 'alt' : '')}</div>`).join('')}</div>
  </div>
  <div class="seg h-seg" id="h-kind">${[['', 'Visi'], ['darbas', '🔨 Darbai'], ['pirkinys', '🛒 Pirkiniai']].map(([v, l]) => `<button data-hk="${v}" class="${kf === v ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="chips h-chips">${['', ...zones].map(z => { const x = z ? hStat(all.filter(t => t.zone === z)) : null; return `<button class="chip ${zf === z ? 'on' : ''}" data-hz="${esc(z)}">${z ? '📍 ' + esc(z) + (x.n ? ` <span class="n">${x.pc}%</span>` : '') : 'Visos patalpos'}</button>`; }).join('')}</div>`;
  for (const [c, list, st] of [['butina', B, sB], ['kita', K, sK]]) {
    const vis = list.filter(match), shown = vis.filter(t => UI.showDone['h' + c] || doneVisible(t)), hidden = vis.length - shown.length;
    h += `<h2>${HC[c][0]} ${HC[c][1]} <span class="muted small">${st.done}/${st.n}</span></h2>
    ${c === 'kita' && st.n ? `<div class="h-sub">${hBar(st.pc, 'alt')}<b>${st.pc}%</b></div>` : ''}
    <div class="tk-card">${shown.map(t => taskRow(t, { house: true })).join('')}
      <form class="tk-new h-add" data-hadd="${c}"><span class="ck ghost"></span><input type="text" placeholder="＋ ${kf === 'pirkinys' ? 'Pirkinys' : 'Darbas'}${zf ? ' · ' + esc(zf) : ''}" enterkeyhint="done"></form>
      ${hidden || UI.showDone['h' + c] ? `<div class="tk-more" data-hsd="${c}">${UI.showDone['h' + c] ? 'Slėpti senas atliktas' : `✓ Rodyti atliktas (${hidden})`}</div>` : ''}</div>`;
  }
  // patalpos
  const zs = zones.map(z => [z, hStat(all.filter(t => t.zone === z)), hStat(B.filter(t => t.zone === z))]).filter(([, x]) => x.n);
  const noz = all.filter(t => !t.zone || !zones.includes(t.zone));
  if (zs.length) h += `<h2>📍 Pagal patalpas</h2><div class="card list">${zs.map(([z, x, b]) => `<div class="li" data-hz="${esc(z)}"><div class="grow"><div class="row"><span class="t grow">${esc(z)}</span><b>${x.pc}%</b></div>${hBar(x.pc)}<div class="s">${x.done}/${x.n} atlikta${b.n ? ` · būtina ${b.done}/${b.n}` : ''}</div></div></div>`).join('')}
    ${noz.length ? `<div class="li"><div class="grow"><div class="t muted">Be patalpos: ${noz.length}</div></div></div>` : ''}</div>`;
  // biudžetas
  const sT = hStat(all);
  const brow = (l, x) => `<tr><td>${l}</td><td>${eurR(x.plan)}</td><td>${eurR(x.real)}</td><td>${eurR(x.left)}</td></tr>`;
  h += `<h2>💶 Biudžetas</h2><div class="card pad"><table class="w-tbl"><thead><tr><td></td><td>Planuota</td><td>Išleista</td><td>Dar reikės</td></tr></thead>
    <tbody>${brow('❗ Būtina', sB)}${brow('🛋️ Kita', sK)}</tbody><tfoot>${brow('Iš viso', sT)}</tfoot></table>
    <div class="muted small" style="margin-top:8px">Kainos įrašomos užduoties lange. „Dar reikės“ – neatliktų užduočių planuota kaina (jei faktinė dar neįrašyta).</div></div>
    <p class="muted small center" style="margin-top:16px">Esamą užduotį ar pirkinį čia perkelsite atidarę jį ir paspaudę <b>Sekcija</b> → <b>🏠 Namo pabaigimas</b>.</p>`;
  view.innerHTML = h;
  bindTaskRows();
  $('#h-due').onclick = () => go('#houseset');
  $$('[data-hk]').forEach(b => b.onclick = () => { UI.hKind = b.dataset.hk; saveUI(); render(); });
  $$('[data-hz]').forEach(b => b.onclick = () => { UI.hZone = UI.hZone === b.dataset.hz ? '' : b.dataset.hz; saveUI(); render(); if (b.classList.contains('li')) scrollTo(0, 0); });
  $$('[data-hsd]').forEach(b => b.onclick = () => { const k = 'h' + b.dataset.hsd; UI.showDone[k] = !UI.showDone[k]; saveUI(); render(); });
  $$('[data-hadd]').forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    const inp = $('input', f), title = inp.value.trim(); if (!title) return;
    inp.value = '';
    const y = scrollY;
    await saveRow('tasks', { title, section_id: sid, hc: f.dataset.hadd, kind: kf || 'darbas', zone: zf }, true);
    render(); scrollTo(0, y); $(`[data-hadd="${f.dataset.hadd}"] input`).focus();
  });
};

// užduoties lange – namo pabaigimo laukai
function houseCard(t) {
  const zones = zonesList(), z = t.zone && !zones.includes(t.zone) ? [...zones, t.zone] : zones;
  const n = v => v == null ? '' : fmt(v, 2).replace(/,00$/, '');
  return `<h2>🏠 Namo pabaigimas</h2><div class="card pad stack" id="hc-card">
    <div class="seg" id="hc-hc">${Object.entries(HC).map(([k, [e, l]]) => `<button type="button" data-v="${k}" class="${hcOf(t) === k ? 'on' : ''}">${e} ${k === 'butina' ? 'Būtina' : 'Nebūtina'}</button>`).join('')}</div>
    <div class="seg" id="hc-kind">${Object.entries(KIND).map(([k, [e, l]]) => `<button type="button" data-v="${k}" class="${(t.kind || 'darbas') === k ? 'on' : ''}">${e} ${l}</button>`).join('')}</div>
    <label class="field"><span>Patalpa</span><select id="hc-zone"><option value="">—</option>${z.map(x => `<option ${x === t.zone ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    <div class="row"><label class="field grow"><span>Planuota kaina, €</span><input type="text" inputmode="decimal" id="hc-plan" value="${esc(n(t.cost_plan))}" placeholder="0"></label>
      <label class="field grow"><span>Faktinė kaina, €</span><input type="text" inputmode="decimal" id="hc-real" value="${esc(n(t.cost_real))}" placeholder="0"></label></div>
  </div>`;
}
function bindHouseCard(t) {
  if (!$('#hc-card')) return;
  const seg = (id, k) => $$(`#${id} button`).forEach(b => b.onclick = () => { $$(`#${id} button`).forEach(x => x.classList.toggle('on', x === b)); saveRow('tasks', { id: t.id, [k]: b.dataset.v }, true); });
  seg('hc-hc', 'hc'); seg('hc-kind', 'kind');
  $('#hc-zone').onchange = e => saveRow('tasks', { id: t.id, zone: e.target.value }, true);
  [['hc-plan', 'cost_plan'], ['hc-real', 'cost_real']].forEach(([id, k]) => $('#' + id).onchange = e => {
    const v = e.target.value.trim(), x = numIn(v);
    if (v && (x == null || x < 0)) return toast('Bloga suma');
    saveRow('tasks', { id: t.id, [k]: v ? x : '' }, true).then(() => toast('Išsaugota'));
  });
}
function hcAskSheet(cb) {
  sheet(`<h3>🏠 Ar tai būtina pridavimui?</h3><div class="card list">
    <div class="li" data-hca="butina"><span class="ic">❗</span><div class="grow"><div class="t">Būtina</div><div class="s">Įskaičiuojama į pridavimo progresą</div></div></div>
    <div class="li" data-hca="kita"><span class="ic">🛋️</span><div class="grow"><div class="t">Nebūtina</div><div class="s">Plintusai, užuolaidos, įrenginiai ir pan.</div></div></div></div>`, () => {
    $$('[data-hca]').forEach(el => el.onclick = () => { closeSheet(); cb(el.dataset.hca); });
  });
}

// ---- namo pabaigimo nustatymai
routes.houseset = () => {
  setTop('Namo pabaigimas', { back: '#house' });
  const s = S.settings, zones = zonesList();
  view.innerHTML = `<h2>🏦 Pridavimas</h2>
  <div class="card pad stack">
    <label class="field"><span>Pavadinimas</span><input type="text" id="hs-name" value="${esc(s.house_name || '')}" placeholder="Pridavimas bankui"></label>
    <div class="field"><span>Data</span><div class="row"><input type="date" id="hs-due" class="grow" value="${esc(s.house_due || '')}" style="min-width:0">${s.house_due ? '<button class="icon-btn" id="hs-due-x" aria-label="Pašalinti datą">✕</button>' : ''}</div></div>
    <div class="muted small">Viena data visai skilčiai. Ji matoma ir HA kalendoriuje.</div>
    <label class="row"><span class="grow"><b>Rodyti juostą visur</b><br><span class="muted small">Užduočių ir Artimiausių viršuje</span></span><span class="switch"><input type="checkbox" id="hs-banner" ${s.house_banner ? 'checked' : ''}><i></i></span></label>
  </div>
  <h2>📍 Patalpos <button class="btn small" id="hs-znew">＋ Nauja</button></h2>
  <div class="card list">${zones.map((z, i) => `<div class="li"><span class="grow t" data-zedit="${i}">${esc(z)} <span class="muted small">${houseTasks().filter(t => t.zone === z).length}</span></span>
    <button class="icon-btn mv" data-zmv="${i}:-1" ${i === 0 ? 'disabled style="opacity:.25"' : ''}>▲</button><button class="icon-btn mv" data-zmv="${i}:1" ${i === zones.length - 1 ? 'disabled style="opacity:.25"' : ''}>▼</button></div>`).join('') || '<div class="empty" style="padding:16px">Patalpų nėra</div>'}</div>
  <h2>🏠 Home Assistant</h2>
  <div class="card pad stack"><div class="muted small">Jutiklis <b>sensor.ukis_pridavimas</b> rodo būtinų darbų procentą, likusias dienas ir biudžetą.</div>
    <button class="btn block" id="hs-card">📋 Kortelė pagrindiniam langui</button></div>`;
  const save = o => act('settings_save', o).then(() => toast('Išsaugota'));
  $('#hs-name').onchange = e => save({ house_name: e.target.value.trim() || 'Pridavimas bankui' });
  $('#hs-due').onchange = e => save({ house_due: e.target.value || '' });
  if ($('#hs-due-x')) $('#hs-due-x').onclick = () => save({ house_due: '' });
  $('#hs-banner').onchange = e => save({ house_banner: e.target.checked });
  const zsave = (list, rename) => act('house_zones', { zones: list, rename });
  $('#hs-znew').onclick = () => zoneSheet(null);
  $$('[data-zedit]').forEach(el => el.onclick = () => zoneSheet(+el.dataset.zedit));
  $$('[data-zmv]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.zmv.split(':').map(Number), l = [...zones]; const [x] = l.splice(i, 1); l.splice(i + d, 0, x); zsave(l); });
  $('#hs-card').onclick = () => copySheet('Kortelė pagrindiniam langui', `HA skydelyje: <b>✏️ Redaguoti → ＋ Pridėti kortelę → Žymėjimas (Markdown) → Rodyti kodo redaktorių</b>, ištrinkite viską ir įklijuokite:`, HOUSE_CARD);
  function zoneSheet(i) {
    const old = i == null ? '' : zones[i];
    formSheet({
      title: i == null ? 'Nauja patalpa' : 'Patalpa', values: { name: old },
      fields: [{ k: 'name', label: 'Pavadinimas', ph: 'pvz. Vaikų kambarys' }],
      bind: f => setTimeout(() => f.elements.name.focus(), 50),
      onSave: async v => {
        const n = v.name.trim(); if (!n) { toast('Įrašykite pavadinimą'); return false; }
        const l = [...zones]; if (i == null) l.push(n); else l[i] = n;
        await zsave(l, i != null && n !== old ? { [old]: n } : null);
      },
      onDelete: i != null ? async () => { const l = [...zones]; l.splice(i, 1); await zsave(l); } : null,
    });
  }
};
const HOUSE_CARD = `type: markdown
title: 🏠 Namo pabaigimas
content: |
  {% set a = states.sensor.ukis_pridavimas.attributes %}
  {% set p = states('sensor.ukis_pridavimas') | int(0) %}
  **{{ a.pavadinimas }}**{% if a.data %} · **{{ a.data }}** ({% if a.liko_dienu >= 0 %}liko {{ a.liko_dienu }} d.{% else %}praėjo {{ -a.liko_dienu }} d.{% endif %}){% endif %}

  {{ '🟩' * (p // 10) }}{{ '⬜' * (10 - p // 10) }} **{{ p }} %**

  Būtina: {{ a.butina_atlikta }}/{{ a.butina_viso }} · Kita: {{ a.kita_atlikta }}/{{ a.kita_viso }}
  {% if a.nespeja %}

  ⚠️ **Tempas per lėtas** – reikia ~{{ a.reikia_per_sav }} per savaitę{% endif %}`;

// ============================================================ NUSTATYMAI
routes.settings = () => {
  setTop('Nustatymai', { back: true });
  const keep = S.settings.done_keep_days ?? 1;
  view.innerHTML = `
  <h2>🎨 Išvaizda</h2>
  <div class="card pad"><div class="muted small" style="margin:0 2px 8px">Tema šiame įrenginyje (kompiuteryje ir telefone galima skirtinga).</div>
    <div class="seg" id="st-theme" style="margin-bottom:0">${[['auto', 'Automatiškai'], ['light', '☀️ Šviesi'], ['dark', '🌙 Tamsi']].map(([k, l]) => `<button type="button" data-th="${k}" class="${(UI.theme || 'auto') === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>

  <h2>📁 Sekcijos <button class="btn small" id="st-sec-new">＋ Nauja</button></h2>
  <div class="card list">${sectionsSorted().map((s, i, a) => `<div class="li"><span class="grow t" data-sedit="${s.id}">${esc(secLabel(s))} <span class="muted small">${tasksOf(s.id).filter(t => !t.done).length}</span></span>
    <button class="icon-btn mv" data-smv="${s.id}:-1" ${i === 0 ? 'disabled style="opacity:.25"' : ''}>▲</button><button class="icon-btn mv" data-smv="${s.id}:1" ${i === a.length - 1 ? 'disabled style="opacity:.25"' : ''}>▼</button></div>`).join('')}</div>

  <h2>🏷️ Žymos <button class="btn small" id="st-tag-new">＋ Nauja</button></h2>
  <div class="card list">${tagsSorted().map((g, i, a) => `<div class="li"><span class="grow t" data-tedit="${g.id}">${esc(tagLabel(g))}</span>
    <button class="icon-btn mv" data-tmv="${g.id}:-1" ${i === 0 ? 'disabled style="opacity:.25"' : ''}>▲</button><button class="icon-btn mv" data-tmv="${g.id}:1" ${i === a.length - 1 ? 'disabled style="opacity:.25"' : ''}>▼</button></div>`).join('') || '<div class="empty" style="padding:16px">Žymų dar nėra</div>'}</div>

  <h2>✓ Atliktos užduotys</h2>
  <div class="card pad"><label class="field"><span>Kiek laiko rodyti perbrauktas sąraše</span><select id="st-keep">
    ${[[0, 'Tik tą dieną'], [1, 'Iki kitos dienos pabaigos'], [3, '3 dienas'], [7, 'Savaitę']].map(([v, l]) => `<option value="${v}" ${keep == v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="muted small" style="margin-top:6px">Vėliau jos pasislepia, bet visada pasiekiamos sekcijos apačioje („Rodyti atliktas“).</div></div>

  <h2>🕐 Užduoties laikas</h2>
  <div class="card pad"><label class="field"><span>Numatytasis laikas, kai išjungiate „Visa diena“</span><input type="time" id="st-ttime" value="${esc(S.settings.task_time || '09:00')}"></label>
    <div class="muted small" style="margin-top:6px">Pabaiga nustatoma valanda vėliau. Konkrečiai užduočiai laiką visada galima pakeisti.</div></div>

  <h2>🔔 Priminimai telefone</h2>
  <div class="card pad stack" id="st-nt">
    <div class="muted small">Kada priminti, nustatote kiekvienai užduočiai atskirai – užduoties lange <b>🔔 Priminimai telefone</b>. Pranešime yra mygtukas <b>✓ Atlikta</b>, o užduočiai tą dieną – ir <b>Rytoj</b> (atidėti dienai).</div>
    <div><div class="muted small" style="margin:0 2px 6px">Į kuriuos telefonus siųsti</div><div id="st-phones" class="muted small">Ieškoma telefonų…</div></div>
    <label class="row"><span class="grow"><b>Priminti pavėluotas</b><br><span class="muted small">kasdien užduoties laiku (arba 13:00), kol nepažymėsite; tik užduotims su priminimais</span></span><span class="switch"><input type="checkbox" id="st-ov" ${S.settings.notify_overdue !== false ? 'checked' : ''}><i></i></span></label>
    <button class="btn block" id="st-test">📨 Išbandyti pranešimą</button>
    <div class="muted small" id="st-ntstat"></div>
  </div>

  <h2>🏠 Home Assistant</h2>
  <div class="card pad stack" id="st-ha">
    <label class="field"><span>Kiek dienų į priekį rodyti HA kortelėje</span><select id="st-hadays">${[3, 7, 14, 30].map(v => `<option value="${v}" ${(S.settings.ha_days ?? 7) == v ? 'selected' : ''}>${v} d.</option>`).join('')}</select></label>
    <div class="muted small" id="st-hastat">Tikrinama…</div>
    <button class="btn block" id="st-card">📋 Kortelė pagrindiniam langui</button>
    <button class="btn block" id="st-cal">📅 Rodyti HA kalendoriuje</button>
  </div>

  <h2>💾 Duomenys</h2>
  <div class="card list">
    <a class="li go" href="api/export" download><span class="ic">⬇️</span><div class="grow"><div class="t">Atsisiųsti atsarginę kopiją</div><div class="s">Viskas su failais, ZIP</div></div></a>
    <label class="li go"><span class="ic">♻️</span><div class="grow"><div class="t">Atkurti iš kopijos</div><div class="s">Dabartiniai duomenys bus pakeisti</div></div><input type="file" id="st-restore" accept=".zip" hidden></label>
    <label class="li go"><span class="ic">📥</span><div class="grow"><div class="t">Importuoti užduotis (.json)</div><div class="s">Tik papildo, nieko netrina</div></div><input type="file" id="st-import" accept=".json,application/json" hidden></label>
  </div>
  <p class="muted small center" style="margin-top:18px">Ūkis 1.9.2 · Duomenys patenka į Home Assistant atsargines kopijas</p>`;
  $$('[data-th]', view).forEach(b => b.onclick = () => { UI.theme = b.dataset.th; saveUI(); applyTheme(); $$('[data-th]', view).forEach(x => x.classList.toggle('on', x === b)); });
  $('#st-sec-new').onclick = () => sectionSheet();
  $('#st-tag-new').onclick = () => tagSheet();
  $$('[data-sedit]').forEach(el => el.onclick = () => sectionMenu(I.sections[el.dataset.sedit]));
  $$('[data-tedit]').forEach(el => el.onclick = () => tagSheet(I.tags[el.dataset.tedit]));
  const mover = (list, t) => b => b.onclick = () => {
    const [id, d] = b.dataset[t === 'sections' ? 'smv' : 'tmv'].split(':').map(Number);
    const ids = list().map(x => x.id), i = ids.indexOf(id); ids.splice(i, 1); ids.splice(i + d, 0, id);
    act('order', { t, ids });
  };
  $$('[data-smv]').forEach(mover(sectionsSorted, 'sections'));
  $$('[data-tmv]').forEach(mover(tagsSorted, 'tags'));
  $('#st-keep').onchange = e => act('settings_save', { done_keep_days: +e.target.value });
  $('#st-ttime').onchange = e => { if (e.target.value) act('settings_save', { task_time: e.target.value }, true).then(() => toast('Išsaugota')); };
  $('#st-hadays').onchange = e => act('settings_save', { ha_days: +e.target.value });
  // priminimai
  const ntSave = o => act('settings_save', o, true).then(() => toast('Išsaugota'));
  $('#st-ov').onchange = e => ntSave({ notify_overdue: e.target.checked });
  api('api/notify_status').then(n => {
    const sel = S.settings.notify_services || [];
    const all = [...new Set([...n.services, ...sel])];
    $('#st-phones').innerHTML = !n.ha ? 'Veikia ne Home Assistant viduje.' : all.length
      ? `<div class="chips" style="flex-wrap:wrap">${all.map(sv => `<button type="button" class="chip ${sel.includes(sv) ? 'on' : ''}" data-ph="${esc(sv)}">📱 ${esc(phoneName(sv))}</button>`).join('')}</div>`
      : 'Telefonų nerasta. Įsidiekite Home Assistant programėlę telefone ir prisijunkite.';
    $$('[data-ph]').forEach(b => b.onclick = () => {
      const v = b.dataset.ph, cur = S.settings.notify_services || [];
      const next = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
      S.settings.notify_services = next; b.classList.toggle('on', next.includes(v)); ntSave({ notify_services: next });
    });
    $('#st-ntstat').innerHTML = n.error ? `⚠️ ${esc(n.error)}` : (n.ws ? '✓ Mygtukai pranešimuose veikia' : '') + (n.last_sent ? ` · paskutinis pranešimas ${esc(stamp(n.last_sent))}` : '');
  }).catch(() => { $('#st-phones').textContent = ''; });
  $('#st-test').onclick = async () => {
    if (!(S.settings.notify_services || []).length) return toast('Pirma pasirinkite telefoną');
    await api('api/do/notify_test', {}); toast('Išsiųsta – pažiūrėkite telefoną');
  };
  let HA = null;
  api('api/ha').then(h => {
    HA = h;
    $('#st-hastat').innerHTML = !h.ha ? 'Veikia ne Home Assistant viduje.' : h.error ? `⚠️ Klaida: ${esc(h.error)}` : `✓ Jutiklis <b>sensor.ukis_artimiausi</b> atnaujintas ${esc(stamp(h.last))}`;
  }).catch(() => { $('#st-hastat').textContent = ''; });
  $('#st-card').onclick = () => copySheet('Kortelė pagrindiniam langui', `HA skydelyje: <b>✏️ Redaguoti → ＋ Pridėti kortelę → Žymėjimas (Markdown) → Rodyti kodo redaktorių</b>, ištrinkite viską ir įklijuokite:`, CARD_YAML);
  $('#st-cal').onclick = () => {
    const path = HA ? HA.ics : 'calendar/….ics';
    copySheet('Rodyti HA kalendoriuje', `Visos užduotys su data (ir būsimi kartojimai) atsiras HA <b>Kalendoriuje</b>.<br><br>HA: <b>Nustatymai → Įrenginiai ir paslaugos → ＋ Pridėti integraciją → „Remote calendar“</b>. Pavadinimas – <b>Ūkis</b>, adresas:`, 'http://' + (HA && HA.host ? HA.host : 'local-ukis') + ':8099/' + path,
      `Jei nepriima, bandykite <b>http://&lt;HA IP&gt;:8767/${esc(path)}</b>. Kalendorius atsinaujina maždaug kas valandą.`);
  };
  $('#st-restore').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Atkurti iš kopijos? Dabartiniai duomenys bus pakeisti.')) return;
    const uid = await uploadFile(f, 'Įkeliama kopija…'); await act('restore', { upload: uid }); toast('Atkurta');
  };
  $('#st-import').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const r = await act('import', { data: await f.text() }); toast(`Importuota: ${r.imported.uzduotys} užd., ${r.imported.sekcijos} nauj. sekc.`); }
    catch (err) { }
  };
};

const CARD_YAML = `type: markdown
title: 🏡 Ūkis
content: |
  {% set items = state_attr('sensor.ukis_artimiausi', 'items') or [] %}
  {% for i in items %}
  {{ '🔴' if i.dienos < 0 else '🟠' if i.dienos == 0 else '🟡' if i.dienos == 1 else '⚪' }} **{{ i.tekstas }}{{ ' ' ~ i.laikas if i.laikas }}** · {{ i.emoji }} {{ i.pavadinimas }}

  {% else %}
  ✓ Artimiausiu metu nieko nėra
  {% endfor %}`;
function copySheet(title, intro, text, after) {
  sheet(`<h3>${esc(title)}</h3><p>${intro}</p><textarea id="cp-t" readonly wrap="off" style="white-space:pre;overflow-x:auto;font-family:monospace;font-size:13px;min-height:${text.includes('\n') ? 220 : 70}px">${esc(text)}</textarea>
    <button class="btn primary block" id="cp-b" style="margin-top:10px">📋 Kopijuoti</button>${after ? `<p class="muted small">${after}</p>` : ''}`, () => {
    $('#cp-b').onclick = async () => {
      const ta = $('#cp-t');
      try { await navigator.clipboard.writeText(text); } catch (e) { ta.select(); document.execCommand('copy'); }
      toast('Nukopijuota');
    };
  });
}

// ============================================================ tempimas (ilgas paspaudimas)
// Automatinis slinkimas tempiant prie ekrano krašto: lėtai pradeda, greitėja tik arčiau krašto.
// Slenka ir laikant pirštą vietoje; tempiamas elementas lieka po pirštu.
function dragScroller(box, onScroll, topZone = 90, bottomZone = 150) {
  const MIN = 0.06, MAX = 0.5; // px per ms: krašto pradžioje ~60 px/s, pačiame krašte ~500 px/s
  let sc = null, y = null, raf = 0, last = 0, carry = 0;
  const parent = () => {
    for (let p = box.parentElement; p && p !== document.body; p = p.parentElement) {
      const o = getComputedStyle(p).overflowY;
      if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
    }
    return null;
  };
  const pos = () => sc ? sc.scrollTop : window.scrollY;
  const speed = d => MIN + (MAX - MIN) * Math.min(1, d) ** 2;
  const step = now => {
    if (y == null) { raf = 0; return; }
    const dt = Math.min(50, last ? now - last : 16); last = now;
    const r = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const tz = Math.min(topZone, (r.bottom - r.top) / 4), bz = Math.min(bottomZone, (r.bottom - r.top) / 4);
    let v = 0;
    if (y < r.top + tz) v = -speed((r.top + tz - y) / tz);
    else if (y > r.bottom - bz) v = speed((y - r.bottom + bz) / bz);
    carry += v * dt; const px = Math.trunc(carry); carry -= px;
    if (px) { const b = pos(); if (sc) sc.scrollTop += px; else window.scrollBy(0, px); if (pos() !== b) onScroll(); }
    raf = requestAnimationFrame(step);
  };
  return {
    start() { sc = parent(); return pos(); },
    pos,
    at(ny) { y = ny; if (!raf) raf = requestAnimationFrame(step); },
    stop() { y = null; cancelAnimationFrame(raf); raf = 0; last = 0; carry = 0; },
  };
}

let DRAGGING = false;
function longPressSort(box, sel, canDrag, onDone) {
  if (!box) return;
  let timer = null, drag = null, idx = 0, target = 0, startY = 0, sx = 0, sy = 0, items = [], centers = [], h = 0, suppress = false, lastY = 0, s0 = 0;
  const auto = dragScroller(box, () => drag && move(lastY));
  const begin = el => {
    items = $$(sel, box); idx = items.indexOf(el); target = idx; drag = el; DRAGGING = true; s0 = auto.start();
    centers = items.map(r => { const b = r.getBoundingClientRect(); return b.top + s0 + b.height / 2; });
    h = el.offsetHeight; startY = sy; el.classList.add('dragging'); navigator.vibrate && navigator.vibrate(20);
  };
  const move = y => {
    lastY = y; const dy = y - startY + auto.pos() - s0, c = centers[idx] + dy;
    drag.style.transform = `translateY(${dy}px)`;
    target = items.reduce((n, r, j) => n + (j !== idx && centers[j] < c ? 1 : 0), 0);
    if (items[0] && items[0].dataset.sec) target = Math.max(1, target); // ne virš pirmos sekcijos
    items.forEach((r, j) => { if (j === idx) return; let sh = 0; if (j > idx && j <= target) sh = -h; if (j < idx && j >= target) sh = h; r.style.transform = sh ? `translateY(${sh}px)` : ''; r.style.transition = 'transform .12s'; });
    auto.at(y);
  };
  const finish = () => {
    clearTimeout(timer); timer = null; auto.stop();
    if (!drag) return;
    items.forEach(r => { r.style.transform = ''; r.style.transition = ''; }); drag.classList.remove('dragging');
    const order = [...items]; const [m] = order.splice(idx, 1); order.splice(target, 0, m);
    const changed = target !== idx; drag = null; DRAGGING = false; suppress = true; setTimeout(() => suppress = false, 400);
    if (changed) onDone(order);
  };
  const press = (x, y, t) => {
    if (t.closest('button, select, input, textarea, form')) return;
    const el = t.closest(sel); if (!el || !box.contains(el) || !canDrag(el)) return;
    sx = x; sy = y; clearTimeout(timer); timer = setTimeout(() => begin(el), 420);
  };
  // rankenėlė: tempimas prasideda iš karto (patikima ir HA programėlėje)
  const grab = (x, y, t) => {
    const g = t.closest('.grip'); if (!g || !box.contains(g)) return false;
    const el = g.closest(sel); if (!el || !canDrag(el)) return false;
    sx = x; sy = y; clearTimeout(timer); timer = null; begin(el); return true;
  };
  box.addEventListener('touchstart', e => { if (grab(e.touches[0].clientX, e.touches[0].clientY, e.target)) { e.preventDefault(); return; } press(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: false });
  box.addEventListener('touchmove', e => {
    const t = e.touches[0];
    if (!drag) { if (Math.abs(t.clientY - sy) > 8 || Math.abs(t.clientX - sx) > 8) { clearTimeout(timer); timer = null; } return; }
    e.preventDefault(); move(t.clientY);
  }, { passive: false });
  box.addEventListener('touchend', finish); box.addEventListener('touchcancel', finish);
  box.addEventListener('mousedown', e => {
    if (grab(e.clientX, e.clientY, e.target)) e.preventDefault(); else press(e.clientX, e.clientY, e.target);
    const mm = ev => { if (!drag) { if (Math.abs(ev.clientY - sy) > 6) clearTimeout(timer); return; } ev.preventDefault(); move(ev.clientY); };
    const mu = () => { document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); finish(); };
    document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu);
  });
  box.addEventListener('contextmenu', e => { if (e.target.closest(sel) && !e.target.closest('input, textarea')) e.preventDefault(); });
  box.addEventListener('click', e => { if (suppress) { e.stopPropagation(); e.preventDefault(); } }, true);
}

// ============================================================ formos ir apatinis langas
function fieldHtml(f, v) {
  const val = v ?? '';
  const cls = f.half ? '' : 'full';
  const name = `name="${f.k}"`;
  let inner;
  if (f.type === 'select') inner = `<select ${name}>${f.opts.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(val) ? 'selected' : ''}>${esc(ol || '—')}</option>`; }).join('')}</select>`;
  else if (f.type === 'textarea') inner = `<textarea ${name} placeholder="${esc(f.ph || '')}">${esc(val)}</textarea>`;
  else inner = `<input type="${f.type || 'text'}" ${name} value="${esc(val)}" placeholder="${esc(f.ph || '')}">`;
  return `<label class="field ${cls}"><span>${esc(f.label)}</span>${inner}</label>`;
}
function formSheet(o) {
  const vals = o.values || {};
  sheet(`<h3>${esc(o.title)}</h3><form id="fs" autocomplete="off">${o.pre || ''}<div class="fgrid">${o.fields.map(f => fieldHtml(f, vals[f.k])).join('')}</div>
    ${o.extra ? `<div class="stack" style="margin-top:12px">${o.extra}</div>` : ''}
    <div class="sheet-actions">${o.onDelete ? '<button type="button" class="btn danger" id="fs-del">Ištrinti</button>' : ''}<button class="btn primary">${esc(o.saveLabel || '💾 Išsaugoti')}</button></div></form>`, () => {
    const form = $('#fs');
    o.bind && o.bind(form);
    form.onsubmit = async e => {
      e.preventDefault();
      const out = {};
      for (const f of o.fields) { const el = form.elements[f.k]; if (el) out[f.k] = el.value; }
      const btn = $('button.primary', form); btn.disabled = true;
      try { const r = await o.onSave(out, form); if (r !== false) closeSheet(); }
      catch (err) { console.error(err); }
      finally { btn.disabled = false; }
    };
    const del = $('#fs-del');
    if (del) del.onclick = async () => { if (!confirm('Tikrai ištrinti?')) return; const r = await o.onDelete(); if (r !== false) closeSheet(); };
  });
}
function sheet(html, bind) {
  $('#sheet').innerHTML = '<div class="grab"></div>' + html;
  $('#sheet').hidden = false; $('#sheet-bg').hidden = false;
  $('#sheet').scrollTop = 0;
  $('#sheet-bg').onclick = closeSheet; // atskiri langai gali tai pakeisti savo bind()
  bind && bind();
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet-bg').hidden = true; $('#sheet').innerHTML = ''; }
$('#sheet-bg').onclick = closeSheet;

// ============================================================ klaviatūra neuždengia laukelio
(() => {
  const vv = window.visualViewport;
  const setH = () => document.documentElement.style.setProperty('--vvh', Math.round(vv ? vv.height : innerHeight) + 'px');
  const isField = el => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !['checkbox', 'radio', 'file', 'button', 'submit', 'date', 'time'].includes(el.type);
  const keepVisible = () => {
    const el = document.activeElement; if (!isField(el)) return;
    const r = el.getBoundingClientRect(), top = (vv ? vv.offsetTop : 0) + 64, bottom = (vv ? vv.offsetTop + vv.height : innerHeight) - 16;
    if (r.bottom > bottom || r.top < top) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  setH();
  (vv || window).addEventListener('resize', () => { setH(); keepVisible(); });
  document.addEventListener('focusin', e => {
    if (!isField(e.target)) return;
    document.body.classList.add('typing');
    [250, 600, 1000].forEach(ms => setTimeout(keepVisible, ms)); // klaviatūra atsidaro ne iš karto
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('typing'); }, 150));
})();

// ============================================================ paleidimas
load().catch(e => { view.innerHTML = `<div class="empty"><span class="big">⚠️</span>Nepavyko prisijungti prie serverio.<br><button class="btn" onclick="location.reload()">Bandyti dar kartą</button></div>`; });

// ============================================================ iššokantys langai telefone (vienodai visuose prieduose)
// 1) kol atidarytas langas, fono sąrašas nejuda;  2) telefono „Atgal“ uždaro langą, o ne išeina iš priedo.
// Langas atidarius įdeda vieną įrašą į naršyklės istoriją; „Atgal“ jį nuima ir uždaro langą.
// Uždarius kitaip (✕, Išsaugoti, paspaudus šalia) – tas įrašas nuimamas patiems.
(() => {
  const TOK = 'm' + Math.random().toString(36).slice(2);
  const sheetEl = () => document.getElementById('sheet');
  const isOpen = () => { const s = sheetEl(); return !!(s && !s.hidden) || !!document.getElementById('pop'); };
  let pushed = false;   // istorijoje yra mūsų įrašas
  let backing = false;  // laukiama, kol baigsis mūsų pačių history.back()
  const sync = () => {
    const open = isOpen();
    document.documentElement.classList.toggle('modal-open', open);
    if (backing) return;
    if (open && !pushed) { try { history.pushState({ modal: TOK }, ''); pushed = true; } catch (e) { /* nieko */ } }
    else if (!open && pushed) {
      pushed = false;
      if (history.state && history.state.modal === TOK) { backing = true; history.back(); }
    }
  };
  const closeTop = () => {
    const pb = document.getElementById('pop-bg');
    if (pb) { pb.click(); return; }
    const bg = document.getElementById('sheet-bg');
    if (bg && !bg.hidden) bg.click();
  };
  addEventListener('popstate', e => {
    if (backing) { backing = false; sync(); return; }
    if (pushed && isOpen()) { pushed = false; closeTop(); sync(); return; } // „Atgal“ – uždaryti langą
    pushed = false;
    // likęs senas lango įrašas (pvz. iš lango buvo pereita į kitą puslapį) – praleisti
    if (e.state && e.state.modal && !isOpen()) { backing = true; history.back(); }
  });
  const mo = new MutationObserver(sync);
  if (sheetEl()) mo.observe(sheetEl(), { attributes: true, attributeFilter: ['hidden'] });
  mo.observe(document.body, { childList: true });
  sync();
})();
