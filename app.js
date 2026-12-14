'use strict';

/* ==================== Constantes ==================== */
const STORAGE_KEY = 'listaCompra.v1';
const QUICK_ID = 'quick';

const CATEGORIES = [
  { id: 'fruta', name: 'Fruta y verdura', icon: '🥦' },
  { id: 'carne', name: 'Carne', icon: '🥩' },
  { id: 'pescado', name: 'Pescado', icon: '🐟' },
  { id: 'lacteos', name: 'Lácteos y huevos', icon: '🥛' },
  { id: 'panaderia', name: 'Panadería', icon: '🥖' },
  { id: 'despensa', name: 'Despensa', icon: '🥫' },
  { id: 'congelados', name: 'Congelados', icon: '🧊' },
  { id: 'bebidas', name: 'Bebidas', icon: '🥤' },
  { id: 'limpieza', name: 'Limpieza', icon: '🧽' },
  { id: 'higiene', name: 'Higiene', icon: '🧴' },
  { id: 'bebe', name: 'Bebé', icon: '👶' },
  { id: 'mascotas', name: 'Mascotas', icon: '🐾' },
  { id: 'otros', name: 'Otros', icon: '🛒' },
];

// def = cantidad al añadir por primera vez; step = lo que suman/restan los botones +/−
const UNITS = [
  { id: 'ud', name: 'ud', label: 'Unidades', def: 1, step: 1 },
  { id: 'kg', name: 'kg', label: 'Kilos', def: 1, step: 0.5 },
  { id: 'g', name: 'g', label: 'Gramos', def: 250, step: 50 },
  { id: 'l', name: 'L', label: 'Litros', def: 1, step: 1 },
  { id: 'paq', name: 'paq', label: 'Paquetes', def: 1, step: 1 },
];

const COLORS = ['#4ade80', '#60a5fa', '#f472b6', '#facc15', '#fb923c', '#a78bfa', '#2dd4bf', '#f87171'];
const RECURRENCE = { none: 'Sin repetición', weekly: 'Cada semana', biweekly: 'Cada 2 semanas', monthly: 'Cada mes' };
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const TITLES = { calendar: 'Calendario', products: 'Productos', lists: 'Mis listas', settings: 'Ajustes' };

/* ==================== Utilidades ==================== */
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => toKey(new Date());
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const isNum = (v) => typeof v === 'number' && isFinite(v);
const parseNum = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : NaN; };
const money = (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const fmtQty = (q) => String(Math.round(q * 100) / 100).replace('.', ',');
const fmtDate = (k, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString('es-ES', opts);
const longDate = (k) => fmtDate(k, { weekday: 'long', day: 'numeric', month: 'long' });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ==================== Datos ==================== */
function quickList() {
  return {
    id: QUICK_ID, name: 'Lista rápida', color: COLORS[0], note: '',
    items: [], dates: [], skip: [], builtin: true,
    recurrence: { type: 'none', start: '', until: '' },
  };
}

function seed() {
  const supermarkets = ['Mercadona', 'Lidl', 'Carrefour', 'Dia', 'Alcampo'].map((name) => ({ id: uid(), name }));
  const base = [
    ['Leche', 'lacteos', 'l'], ['Huevos', 'lacteos', 'paq'], ['Yogures', 'lacteos', 'paq'],
    ['Pan', 'panaderia', 'ud'], ['Plátanos', 'fruta', 'kg'], ['Tomates', 'fruta', 'kg'],
    ['Cebollas', 'fruta', 'kg'], ['Patatas', 'fruta', 'kg'], ['Pechuga de pollo', 'carne', 'kg'],
    ['Arroz', 'despensa', 'paq'], ['Pasta', 'despensa', 'paq'], ['Aceite de oliva', 'despensa', 'l'],
    ['Café', 'despensa', 'paq'], ['Agua', 'bebidas', 'paq'], ['Papel higiénico', 'higiene', 'paq'],
    ['Detergente', 'limpieza', 'ud'],
  ];
  const products = base.map(([name, category, unit]) => ({ id: uid(), name, category, unit, favorite: true, note: '', prices: {} }));
  return { version: 1, supermarkets, products, lists: [quickList()], checks: {} };
}

function normalize(d) {
  const s = Object.assign({ version: 1, supermarkets: [], products: [], lists: [], checks: {} }, d);
  s.supermarkets = (Array.isArray(s.supermarkets) ? s.supermarkets : []).filter((x) => x && x.name).map((x) => ({ id: x.id || uid(), name: String(x.name) }));
  s.products = (Array.isArray(s.products) ? s.products : []).filter((p) => p && p.name).map((p) => Object.assign(
    { id: uid(), category: 'otros', unit: 'ud', favorite: false, note: '' }, p, { prices: p.prices && typeof p.prices === 'object' ? p.prices : {} }
  ));
  s.lists = (Array.isArray(s.lists) ? s.lists : []).filter(Boolean).map((l) => Object.assign(
    { id: uid(), name: 'Lista', color: COLORS[1], note: '', builtin: false }, l,
    {
      items: Array.isArray(l.items) ? l.items.filter((i) => i && i.productId && isNum(i.qty)) : [],
      dates: Array.isArray(l.dates) ? l.dates : [],
      skip: Array.isArray(l.skip) ? l.skip : [],
      recurrence: Object.assign({ type: 'none', start: '', until: '' }, l.recurrence || {}),
    }
  ));
  if (!s.lists.some((l) => l.id === QUICK_ID)) s.lists.unshift(quickList());
  if (!s.checks || typeof s.checks !== 'object') s.checks = {};
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { console.warn(e); }
  return normalize(seed());
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (e) { toast('⚠️ No se pudo guardar'); }
}

let state = load();
const ui = {
  tab: 'calendar',
  month: monthStart(new Date()),
  search: '',
  filter: 'fav',
  targetListId: QUICK_ID,
  pickerSearch: '',
  sheets: [],
  shop: null,
  lastSuper: '',
  pendingImport: null,
  pendingInvite: null,
};

/* ==================== Consultas ==================== */
const getProduct = (id) => state.products.find((p) => p.id === id);
const getList = (id) => state.lists.find((l) => l.id === id);
const catOf = (p) => (CATEGORIES.some((c) => c.id === p.category) ? p.category : 'otros');
const unitOf = (p) => UNITS.find((u) => u.id === p.unit) || UNITS[0];
const superName = (id) => (state.supermarkets.find((s) => s.id === id) || {}).name || '';
const checkKey = (listId, date) => `${listId}|${date || '-'}`;

function bestPrice(p) {
  let best = null;
  for (const s of state.supermarkets) {
    const v = p.prices[s.id];
    if (isNum(v) && (!best || v < best.price)) best = { price: v, superId: s.id };
  }
  return best;
}

function itemsOf(l) {
  return l.items
    .map((it) => Object.assign({}, it, { p: getProduct(it.productId) }))
    .filter((it) => it.p)
    .sort((a, b) => a.p.name.localeCompare(b.p.name, 'es'));
}

function estimate(l) {
  let total = 0, missing = 0;
  for (const it of itemsOf(l)) {
    const b = bestPrice(it.p);
    if (b) total += b.price * it.qty; else missing++;
  }
  return { total, missing };
}

function superTotals(l) {
  const items = itemsOf(l);
  return state.supermarkets.map((s) => {
    let total = 0, missing = 0;
    for (const it of items) {
      const v = it.p.prices[s.id];
      if (isNum(v)) total += v * it.qty; else missing++;
    }
    return { s, total, missing };
  });
}

function getQty(l, pid) {
  const it = l.items.find((i) => i.productId === pid);
  return it ? it.qty : 0;
}

function setQty(l, pid, q) {
  q = Math.round(q * 100) / 100;
  const i = l.items.findIndex((x) => x.productId === pid);
  if (q <= 0) { if (i >= 0) l.items.splice(i, 1); }
  else if (i >= 0) l.items[i].qty = q;
  else l.items.push({ productId: pid, qty: q });
}

/* ==================== Calendario / repeticiones ==================== */
function occursOn(l, k) {
  if (l.skip.includes(k)) return false;
  if (l.dates.includes(k)) return true;
  const r = l.recurrence;
  if (!r || r.type === 'none' || !r.start || k < r.start) return false;
  if (r.until && k > r.until) return false;
  const diff = daysBetween(r.start, k);
  if (r.type === 'weekly') return diff % 7 === 0;
  if (r.type === 'biweekly') return diff % 14 === 0;
  if (r.type === 'monthly') return fromKey(k).getDate() === fromKey(r.start).getDate();
  return false;
}

const listsOn = (k) => state.lists.filter((l) => occursOn(l, k));

function nextOccurrence(l, from = todayKey()) {
  if (!l.dates.length && l.recurrence.type === 'none') return null;
  for (let i = 0; i < 400; i++) {
    const k = addDays(from, i);
    if (occursOn(l, k)) return k;
  }
  return null;
}

function relDay(k) {
  const d = daysBetween(todayKey(), k);
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  return fmtDate(k);
}

function scheduleText(l) {
  const parts = [];
  const r = l.recurrence;
  const short = { day: 'numeric', month: 'short' };
  if (r.type !== 'none' && r.start) {
    parts.push(`${RECURRENCE[r.type]} desde ${fmtDate(r.start, short)}${r.until ? ` hasta ${fmtDate(r.until, short)}` : ''}`);
  }
  const next = nextOccurrence(l);
  if (next) parts.push(`Próxima: ${relDay(next)}`);
  return parts.length ? parts.join(' · ') : 'Sin fecha asignada';
}

/* ==================== Fragmentos HTML ==================== */
function groupByCategory(items, catFn, rowFn) {
  return CATEGORIES.map((c) => {
    const g = items.filter((x) => catFn(x) === c.id);
    if (!g.length) return '';
    return `<h3 class="cat">${c.icon} ${c.name}</h3><div class="card rows">${g.map((x) => rowFn(x)).join('')}</div>`;
  }).join('');
}

function stepper(listId, pid, qty, u) {
  if (!qty) {
    return `<button class="add-btn" data-action="qty" data-list="${listId}" data-id="${pid}" data-d="1" aria-label="Añadir">+</button>`;
  }
  return `<div class="stepper">
      <button data-action="qty" data-list="${listId}" data-id="${pid}" data-d="-1" aria-label="Menos">−</button>
      <button class="q" data-action="qty-edit" data-list="${listId}" data-id="${pid}">${fmtQty(qty)}<small>${u.name}</small></button>
      <button data-action="qty" data-list="${listId}" data-id="${pid}" data-d="1" aria-label="Más">+</button>
    </div>`;
}

function productRow(p, qty, listId) {
  const b = bestPrice(p);
  const u = unitOf(p);
  const sub = [
    b ? `${money(b.price)}/${u.name} en ${esc(superName(b.superId))}` : 'Sin precio',
    p.note ? esc(p.note) : '',
  ].filter(Boolean).join(' · ');
  return `<div class="row ${qty ? 'inlist' : ''}">
      <button class="star ${p.favorite ? 'on' : ''}" data-action="toggle-fav" data-id="${p.id}" aria-label="Favorito">★</button>
      <button class="grow plain" data-action="edit-product" data-id="${p.id}">
        <span class="name">${esc(p.name)}</span><span class="sub">${sub}</span>
      </button>
      ${stepper(listId, p.id, qty, u)}
    </div>`;
}

function productRowsHTML(listId, search, filter) {
  const l = getList(listId);
  if (!l) return '';
  const qtyMap = new Map(l.items.map((i) => [i.productId, i.qty]));
  const q = norm(search);
  let ps = state.products.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
  if (q) ps = ps.filter((p) => norm(p.name).includes(q));
  else if (filter === 'fav') ps = ps.filter((p) => p.favorite);
  else if (filter === 'inlist') ps = ps.filter((p) => qtyMap.has(p.id));

  let html = '';
  if (q && !state.products.some((p) => norm(p.name) === q)) {
    const name = search.trim();
    html += `<button class="btn ghost block" data-action="new-product" data-name="${esc(name)}" data-add="${listId}">+ Crear «${esc(name)}»</button>`;
  }
  html += groupByCategory(ps, catOf, (p) => productRow(p, qtyMap.get(p.id) || 0, listId));
  if (!ps.length && !q) {
    html += filter === 'fav'
      ? '<p class="empty">Aún no tienes favoritos. Ve a «Todos» y toca la ★.</p>'
      : filter === 'inlist'
        ? '<p class="empty">Esta lista está vacía. Toca + en cualquier producto.</p>'
        : '<p class="empty">No hay productos. Crea uno con «+ Nuevo».</p>';
  }
  return html;
}

/* ==================== Vistas principales ==================== */
function renderView() {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
  $('#title').textContent = TITLES[ui.tab];
  const top = { calendar: ['Hoy', 'today'], products: ['+ Nuevo', 'new-product'], lists: ['+ Nueva', 'new-list'] }[ui.tab];
  renderSyncDot();
  const btn = $('#topAction');
  btn.hidden = !top;
  if (top) { btn.textContent = top[0]; btn.dataset.action = top[1]; }
  ({ calendar: renderCalendar, products: renderProducts, lists: renderLists, settings: renderSettings })[ui.tab]();
}

function renderCalendar() {
  const y = ui.month.getFullYear(), m = ui.month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = new Date(y, m + 1, 0).getDate();
  const cells = Math.ceil((offset + dim) / 7) * 7;
  const t = todayKey();

  let grid = '';
  for (let i = 0; i < cells; i++) {
    const d = new Date(y, m, 1 - offset + i);
    const k = toKey(d);
    const ls = listsOn(k);
    const cls = ['day'];
    if (d.getMonth() !== m) cls.push('other');
    if (k < t) cls.push('past');
    if (k === t) cls.push('today');
    if (ls.length) cls.push('has');
    grid += `<button class="${cls.join(' ')}" data-action="open-day" data-date="${k}">
        <span class="num">${d.getDate()}</span>
        <span class="dots">${ls.slice(0, 4).map((l) => `<i style="background:${esc(l.color)}"></i>`).join('')}</span>
      </button>`;
  }

  const upcoming = [];
  for (let i = 0; i < 60 && upcoming.length < 8; i++) {
    const k = addDays(t, i);
    for (const l of listsOn(k)) if (upcoming.length < 8) upcoming.push({ k, l });
  }

  const quick = getList(QUICK_ID);
  const qe = estimate(quick);
  const qn = itemsOf(quick).length;
  const monthName = cap(ui.month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));

  $('#view').innerHTML = `
    <div class="card hero">
      <span class="big">🛒</span>
      <button class="grow plain" data-action="open-list" data-id="${QUICK_ID}">
        <span class="name">${esc(quick.name)}</span>
        <span class="sub">${qn ? plural(qn, 'producto', 'productos') : 'Vacía'}${qe.total ? ' · ~' + money(qe.total) : ''}</span>
      </button>
      <button class="btn primary small" data-action="shop" data-id="${QUICK_ID}" data-date="">Comprar</button>
    </div>
    <div class="card cal">
      <div class="cal-head">
        <button class="icon-btn" data-action="month" data-d="-1" aria-label="Mes anterior">‹</button>
        <h2>${monthName}</h2>
        <button class="icon-btn" data-action="month" data-d="1" aria-label="Mes siguiente">›</button>
      </div>
      <div class="cal-grid wk">${WEEKDAYS.map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="cal-grid">${grid}</div>
    </div>
    <h3 class="section">Próximas compras</h3>
    ${upcoming.length
      ? `<div class="card rows">${upcoming.map(({ k, l }) => {
          const e = estimate(l);
          return `<button class="row" data-action="open-day" data-date="${k}">
              <span class="dot" style="background:${esc(l.color)}"></span>
              <span class="grow"><span class="name">${esc(l.name)}</span>
              <span class="sub">${cap(relDay(k))} · ${plural(itemsOf(l).length, 'producto', 'productos')}${e.total ? ' · ~' + money(e.total) : ''}</span></span>
              <span class="chev">›</span>
            </button>`;
        }).join('')}</div>`
      : '<p class="empty">No hay compras programadas.<br>Toca un día del calendario para asignarle una lista.</p>'}
  `;
}

function renderProducts() {
  if (!getList(ui.targetListId)) ui.targetListId = QUICK_ID;
  const opts = state.lists.map((l) => `<option value="${l.id}" ${l.id === ui.targetListId ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  const chips = [['fav', '⭐ Favoritos'], ['all', 'Todos'], ['inlist', '🛒 En la lista']];
  $('#view').innerHTML = `
    <div class="card target"><span>Añadir a</span><select data-change="target">${opts}</select></div>
    <input class="search" type="search" placeholder="🔍 Buscar o crear producto…" value="${esc(ui.search)}" data-input="search" autocomplete="off">
    <div class="chips">${chips.map(([v, t]) => `<button class="chip ${ui.filter === v ? 'on' : ''}" data-action="filter" data-v="${v}">${t}</button>`).join('')}</div>
    <div id="productRows"></div>`;
  renderProductRows();
}

function renderProductRows() {
  const el = $('#productRows');
  if (el) el.innerHTML = productRowsHTML(ui.targetListId, ui.search, ui.filter);
}

function renderLists() {
  $('#view').innerHTML = state.lists.map((l) => {
    const e = estimate(l);
    const n = itemsOf(l).length;
    return `<button class="card list-card" style="border-left-color:${esc(l.color)}" data-action="open-list" data-id="${l.id}">
        <span class="lc-top"><span class="name">${esc(l.name)}</span>${l.builtin ? '<span class="tag">rápida</span>' : ''}${l.recurrence.type !== 'none' ? '<span class="tag">🔁</span>' : ''}</span>
        <span class="sub">${plural(n, 'producto', 'productos')}${e.total ? ` · ~${money(e.total)}` : ''}</span>
        <span class="sub">📅 ${esc(scheduleText(l))}</span>
      </button>`;
  }).join('') + '<p class="sub center">Crea listas como «Compra semanal», «Barbacoa» o «Desayunos» y asígnalas a días del calendario.</p>';
}

function renderSettings() {
  $('#view').innerHTML = `
    ${syncSectionHTML()}
    <h3 class="section">🏪 Supermercados</h3>
    <div class="card rows">${state.supermarkets.map((s) => `
      <div class="row">
        <span class="grow name">${esc(s.name)}</span>
        <button class="btn small ghost" data-action="rename-super" data-id="${s.id}">Renombrar</button>
        <button class="btn small danger" data-action="del-super" data-id="${s.id}" aria-label="Eliminar">✕</button>
      </div>`).join('') || '<p class="empty">Sin supermercados</p>'}</div>
    <form data-form="super" class="inline">
      <input name="name" placeholder="Añadir supermercado…" required autocomplete="off">
      <button class="btn" type="submit">Añadir</button>
    </form>
    <p class="sub">Apunta en cada producto lo que cuesta en cada súper (toca su nombre para editarlo) y la app te dirá dónde te sale más barata cada lista.</p>

    <h3 class="section">💾 Copia de seguridad y compartir</h3>
    <div class="card pad">
      <p class="sub">Los datos se guardan solo en este móvil. Exporta una copia para no perderlos o envíasela a otra persona para que la importe (puede combinarla con sus datos).</p>
      <div class="btn-row wrap">
        <button class="btn" data-action="export">⬇️ Descargar</button>
        ${navigator.canShare ? '<button class="btn" data-action="send-backup">📤 Enviar</button>' : ''}
        <label class="btn">⬆️ Importar<input type="file" accept=".json,application/json" data-change="import" hidden></label>
      </div>
    </div>

    <h3 class="section">📱 Instalar como app</h3>
    <div class="card pad sub">
      <p><b>Android (Chrome):</b> menú ⋮ → «Instalar aplicación» o «Añadir a pantalla de inicio».</p>
      <p><b>iPhone (Safari):</b> botón Compartir → «Añadir a pantalla de inicio».</p>
    </div>

    <h3 class="section">⚠️ Zona peligrosa</h3>
    <button class="btn danger block" data-action="reset">Borrar todos los datos</button>
    <p class="footer">Lista de la compra · v1.0</p>`;
}

/* ==================== Hojas inferiores ==================== */
const SHEETS = {
  day(s) {
    const k = s.date;
    const ls = listsOn(k);
    const others = state.lists.filter((l) => !ls.includes(l));
    return `<h2>${cap(longDate(k))}</h2>
      ${ls.length ? ls.map((l) => {
        const items = itemsOf(l);
        const e = estimate(l);
        const done = (state.checks[checkKey(l.id, k)] || []).length;
        return `<div class="card day-list" style="border-left-color:${esc(l.color)}">
            <div class="dl-head"><b>${esc(l.name)}</b>
              <span class="sub">${plural(items.length, 'producto', 'productos')}${e.total ? ' · ~' + money(e.total) : ''}${done ? ` · ${done} en el carro` : ''}</span>
            </div>
            ${items.length
              ? `<p class="preview">${items.slice(0, 10).map((it) => `${esc(it.p.name)} <small>${fmtQty(it.qty)} ${unitOf(it.p).name}</small>`).join(', ')}${items.length > 10 ? '…' : ''}</p>`
              : '<p class="preview muted">Lista vacía</p>'}
            <div class="btn-row">
              <button class="btn primary" data-action="shop" data-id="${l.id}" data-date="${k}">🛒 Comprar</button>
              <button class="btn" data-action="open-list" data-id="${l.id}">Ver</button>
              <button class="btn ghost" data-action="remove-from-day" data-id="${l.id}" data-date="${k}">Quitar</button>
            </div>
          </div>`;
      }).join('') : '<p class="empty">No hay ninguna compra este día.</p>'}
      <h3 class="section">Añadir una lista a este día</h3>
      ${others.length ? `<div class="inline">
          <select id="dayListSel">${others.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select>
          <button class="btn" data-action="add-list-to-day" data-date="${k}">Añadir</button>
        </div>` : ''}
      <button class="btn ghost block" data-action="new-list" data-date="${k}">+ Crear lista nueva para este día</button>`;
  },

  list(s) {
    const l = getList(s.id);
    if (!l) return null;
    const items = itemsOf(l);
    const e = estimate(l);
    const t = todayKey();
    const dates = l.dates.filter((d) => d >= t).sort();
    const totals = superTotals(l).filter((x) => x.total > 0).sort((a, b) => (a.missing - b.missing) || (a.total - b.total));
    return `<div class="sheet-title">
        <span class="dot big" style="background:${esc(l.color)}"></span>
        <h2>${esc(l.name)}</h2>
        <button class="btn small" data-action="edit-list" data-id="${l.id}">Editar</button>
      </div>
      ${l.note ? `<p class="note">📝 ${esc(l.note)}</p>` : ''}
      <div class="btn-row">
        <button class="btn primary" data-action="shop" data-id="${l.id}" data-date="${occursOn(l, t) ? t : ''}">🛒 Comprar</button>
        <button class="btn" data-action="pick" data-id="${l.id}">+ Productos</button>
        <button class="btn" data-action="share-list" data-id="${l.id}" aria-label="Compartir">📤</button>
      </div>
      ${items.length
        ? groupByCategory(items, (it) => catOf(it.p), (it) => productRow(it.p, it.qty, l.id))
        : '<p class="empty">Lista vacía. Pulsa «+ Productos» para añadir.</p>'}
      ${items.length ? `<div class="card totals">
          <div class="tot-row main"><span>Estimado (mejor precio)</span><b>${money(e.total)}</b></div>
          ${e.missing ? `<div class="sub">${plural(e.missing, 'producto', 'productos')} sin precio</div>` : ''}
          ${totals.map((x, i) => `<div class="tot-row"><span>${i === 0 && !x.missing ? '🏆 ' : ''}${esc(x.s.name)}</span><span>${money(x.total)}${x.missing ? ` <small class="muted">(faltan ${x.missing})</small>` : ''}</span></div>`).join('')}
        </div>` : ''}
      <h3 class="section">📅 Fechas</h3>
      <p class="sub">${esc(scheduleText(l))}</p>
      ${dates.length ? `<div class="chips">${dates.map((d) => `<span class="chip on">${fmtDate(d)} <button class="x" data-action="remove-date" data-id="${l.id}" data-date="${d}" aria-label="Quitar fecha">✕</button></span>`).join('')}</div>` : ''}
      <div class="inline">
        <input type="date" id="newDate" value="${t}">
        <button class="btn" data-action="add-date" data-id="${l.id}">Añadir fecha</button>
      </div>
      <p class="sub">Para que se repita (cada semana, cada mes…) pulsa «Editar».</p>
      <div class="btn-row wrap">
        <button class="btn ghost" data-action="dup-list" data-id="${l.id}">Duplicar</button>
        <button class="btn ghost" data-action="clear-list" data-id="${l.id}">Vaciar</button>
        ${l.builtin ? '' : `<button class="btn danger" data-action="del-list" data-id="${l.id}">Eliminar</button>`}
      </div>`;
  },

  pick(s) {
    const l = getList(s.id);
    if (!l) return null;
    return `<h2>Añadir a «${esc(l.name)}»</h2>
      <input class="search" type="search" placeholder="🔍 Buscar o crear producto…" value="${esc(ui.pickerSearch)}" data-input="picker-search" autocomplete="off">
      <div id="pickerRows">${productRowsHTML(l.id, ui.pickerSearch, 'all')}</div>
      <button class="btn primary block sticky" data-action="back">Hecho</button>`;
  },

  productForm(s) {
    const p = s.id ? getProduct(s.id) : { name: s.name || '', category: 'otros', unit: 'ud', favorite: true, note: '', prices: {} };
    if (!p) return null;
    return `<h2>${s.id ? 'Editar producto' : 'Nuevo producto'}</h2>
      <form data-form="product" data-id="${s.id || ''}" data-add="${s.add || ''}" class="form">
        <label>Nombre<input name="name" required value="${esc(p.name)}" autocomplete="off"></label>
        <div class="two">
          <label>Categoría<select name="category">${CATEGORIES.map((c) => `<option value="${c.id}" ${catOf(p) === c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}</select></label>
          <label>Unidad<select name="unit">${UNITS.map((u) => `<option value="${u.id}" ${unitOf(p).id === u.id ? 'selected' : ''}>${u.label}</option>`).join('')}</select></label>
        </div>
        <label class="check"><input type="checkbox" name="favorite" ${p.favorite ? 'checked' : ''}> ⭐ Favorito</label>
        <label>Nota<input name="note" value="${esc(p.note)}" placeholder="Marca, tamaño, sin lactosa…" autocomplete="off"></label>
        <fieldset>
          <legend>Precio por unidad en cada súper (€)</legend>
          ${state.supermarkets.length
            ? state.supermarkets.map((sp) => `<label class="price-row"><span>${esc(sp.name)}</span><input name="price_${sp.id}" inputmode="decimal" placeholder="—" value="${isNum(p.prices[sp.id]) ? fmtQty(p.prices[sp.id]) : ''}" autocomplete="off"></label>`).join('')
            : '<p class="sub">Añade supermercados en Ajustes para comparar precios.</p>'}
        </fieldset>
        <button class="btn primary block" type="submit">Guardar</button>
        ${s.id ? `<button class="btn danger block" type="button" data-action="del-product" data-id="${s.id}">Eliminar producto</button>` : ''}
      </form>`;
  },

  listForm(s) {
    const l = s.id ? getList(s.id) : { name: '', color: COLORS[state.lists.length % COLORS.length], note: '', recurrence: { type: 'none', start: '', until: '' } };
    if (!l) return null;
    const r = l.recurrence;
    const color = COLORS.includes(l.color) ? l.color : COLORS[0];
    return `<h2>${s.id ? 'Editar lista' : 'Nueva lista'}</h2>
      ${s.date ? `<p class="sub">Se asignará al ${longDate(s.date)}</p>` : ''}
      <form data-form="list" data-id="${s.id || ''}" data-date="${s.date || ''}" class="form">
        <label>Nombre<input name="name" required value="${esc(l.name)}" placeholder="Compra semanal, Barbacoa…" autocomplete="off"></label>
        <div class="field"><span class="lbl">Color</span>
          <div class="swatches">${COLORS.map((c) => `<label class="swatch"><input type="radio" name="color" value="${c}" ${c === color ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div>
        </div>
        <label>Nota<textarea name="note" rows="2" placeholder="Ideas, recordatorios…">${esc(l.note)}</textarea></label>
        <label>Repetir<select name="rtype" data-change="rtype">${Object.entries(RECURRENCE).map(([k, v]) => `<option value="${k}" ${r.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <div id="recurFields" class="two ${r.type === 'none' ? 'hidden' : ''}">
          <label>Desde<input type="date" name="rstart" value="${r.start || s.date || todayKey()}"></label>
          <label>Hasta (opcional)<input type="date" name="runtil" value="${r.until || ''}"></label>
        </div>
        <button class="btn primary block" type="submit">Guardar</button>
      </form>`;
  },

  joinChoice() {
    const inv = ui.pendingInvite;
    if (!inv) return null;
    return `<h2>Unirte a un hogar compartido</h2>
      <p class="sub">A partir de ahora verás las mismas listas y productos que el resto del hogar, y lo que cambies les aparecerá al momento.</p>
      <button class="btn primary block" data-action="join-merge">Unirme y añadir mis datos actuales</button>
      <button class="btn block" data-action="join-clean">Unirme usando solo los datos del hogar</button>
      <p class="sub">Con la segunda opción, las listas que tengas ahora en este móvil se sustituyen por las del hogar.</p>
      <button class="btn ghost block" data-action="close-all">Cancelar</button>`;
  },

  importChoice() {
    const d = ui.pendingImport;
    if (!d) return null;
    return `<h2>Importar copia</h2>
      <p class="sub">La copia contiene ${plural(d.products.length, 'producto', 'productos')} y ${plural(d.lists.length, 'lista', 'listas')}.</p>
      <button class="btn primary block" data-action="import-merge">Combinar con mis datos</button>
      <p class="sub">Une productos con el mismo nombre, añade las listas nuevas y suma lo que falte a la lista rápida.</p>
      <button class="btn danger block" data-action="import-replace">Sustituir todos mis datos</button>`;
  },
};

const sheetKey = (s) => `${s.type}:${s.id || s.date || ''}`;

function openSheet(s) { ui.sheets.push(s); renderSheet(); }
function closeSheet() { ui.sheets.pop(); renderSheet(); }

function syncScrollLock() {
  document.body.classList.toggle('noscroll', ui.sheets.length > 0 || !!ui.shop);
}

function renderSheet() {
  const root = $('#sheet');
  const panel = $('#sheetPanel');
  if (!ui.sheets.length) {
    root.classList.remove('open');
    panel.innerHTML = '';
    panel.dataset.key = '';
    syncScrollLock();
    return;
  }
  const s = ui.sheets[ui.sheets.length - 1];
  const html = SHEETS[s.type](s);
  if (html == null) { ui.sheets.pop(); renderSheet(); return; }
  const key = sheetKey(s);
  const scroll = panel.dataset.key === key ? panel.scrollTop : 0;
  panel.innerHTML = `<div class="sheet-bar">
      ${ui.sheets.length > 1 ? '<button class="link" data-action="back">‹ Atrás</button>' : '<span></span>'}
      <span class="handle"></span>
      <button class="icon-btn" data-action="close-all" aria-label="Cerrar">✕</button>
    </div>${html}`;
  panel.dataset.key = key;
  panel.scrollTop = scroll;
  root.classList.add('open');
  syncScrollLock();
}

/* ==================== Modo supermercado ==================== */
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* no soportado */ }
}
function releaseWake() {
  try { if (wakeLock) wakeLock.release(); } catch (e) { /* ignorar */ }
  wakeLock = null;
}

function openShop(listId, date) {
  ui.shop = { listId, date: date || '', superId: ui.lastSuper };
  renderShop();
  keepAwake();
}

function shopRow(it, isDone, cost) {
  const c = cost(it);
  return `<button class="row shop-item ${isDone ? 'done' : ''}" data-action="shop-toggle" data-id="${it.productId}">
      <span class="check">${isDone ? '✓' : ''}</span>
      <span class="grow"><span class="name">${esc(it.p.name)}</span>${it.p.note ? `<span class="sub">${esc(it.p.note)}</span>` : ''}</span>
      <span class="qty">${fmtQty(it.qty)} ${unitOf(it.p).name}</span>
      <span class="price">${c != null ? money(c) : ''}</span>
    </button>`;
}

function renderShop() {
  const el = $('#shop');
  const l = ui.shop && getList(ui.shop.listId);
  if (!l) {
    ui.shop = null;
    el.classList.remove('open');
    el.innerHTML = '';
    syncScrollLock();
    return;
  }
  const prevBody = el.querySelector('.shop-body');
  const scroll = prevBody ? prevBody.scrollTop : 0;

  const { date, superId } = ui.shop;
  const checked = new Set(state.checks[checkKey(l.id, date)] || []);
  const items = itemsOf(l);
  const cost = (it) => {
    const v = superId ? it.p.prices[superId] : (bestPrice(it.p) || {}).price;
    return isNum(v) ? v * it.qty : null;
  };
  const pending = items.filter((i) => !checked.has(i.productId));
  const done = items.filter((i) => checked.has(i.productId));
  const sum = (arr) => arr.reduce((a, i) => a + (cost(i) || 0), 0);
  const pct = items.length ? Math.round((done.length / items.length) * 100) : 0;

  el.innerHTML = `
    <div class="shop-head">
      <button class="icon-btn" data-action="close-shop" aria-label="Cerrar">✕</button>
      <div class="grow"><b>${esc(l.name)}</b><span class="sub">${date ? cap(longDate(date)) : 'Modo supermercado'}</span></div>
      <button class="btn primary small" data-action="finish-shop">Terminar</button>
    </div>
    <div class="shop-sub">
      <select data-change="shop-super">
        <option value="">💡 Mejor precio de cada producto</option>
        ${state.supermarkets.map((s) => `<option value="${s.id}" ${s.id === superId ? 'selected' : ''}>🏪 Estoy en ${esc(s.name)}</option>`).join('')}
      </select>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <div class="sub">${done.length} de ${items.length} en el carro</div>
    </div>
    <div class="shop-body">
      ${!items.length
        ? '<p class="empty">Esta lista está vacía.</p>'
        : pending.length
          ? groupByCategory(pending, (it) => catOf(it.p), (it) => shopRow(it, false, cost))
          : '<p class="empty big">¡Todo en el carro! 🎉</p>'}
      ${done.length ? `<h3 class="cat">✅ En el carro (${done.length})</h3><div class="card rows">${done.map((it) => shopRow(it, true, cost)).join('')}</div>` : ''}
    </div>
    <div class="shop-foot">
      <span>En el carro: <b>${money(sum(done))}</b></span>
      <span>Falta: <b>${money(sum(pending))}</b></span>
    </div>`;
  el.classList.add('open');
  const body = el.querySelector('.shop-body');
  if (body) body.scrollTop = scroll;
  syncScrollLock();
}

/* ==================== Compartir / copias ==================== */
function listText(l) {
  const items = itemsOf(l);
  let out = `🛒 ${l.name}\n`;
  for (const c of CATEGORIES) {
    const g = items.filter((it) => catOf(it.p) === c.id);
    if (!g.length) continue;
    out += `\n${c.icon} ${c.name}\n`;
    for (const it of g) out += `• ${it.p.name} — ${fmtQty(it.qty)} ${unitOf(it.p).name}${it.p.note ? ` (${it.p.note})` : ''}\n`;
  }
  if (!items.length) out += '\n(lista vacía)\n';
  const e = estimate(l);
  if (e.total) out += `\nTotal estimado: ${money(e.total)}`;
  if (l.note) out += `\n📝 ${l.note}`;
  return out;
}

async function shareText(title, text) {
  if (navigator.share) {
    try { await navigator.share({ title, text }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); toast('Lista copiada al portapapeles'); }
  catch (e) { prompt('Copia la lista:', text); }
}

function exportData(share) {
  const name = `lista-compra-${todayKey()}.json`;
  const file = new File([JSON.stringify(state, null, 2)], name, { type: 'application/json' });
  if (share && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: 'Copia de la lista de la compra' }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Copia descargada');
}

function importFile(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.products) || !Array.isArray(d.lists)) throw new Error('formato');
      ui.pendingImport = normalize(d);
      openSheet({ type: 'importChoice' });
    } catch (e) {
      alert('El archivo no es una copia válida de esta app.');
    }
  };
  r.readAsText(file);
}

function mergeData(inc) {
  const superMap = {};
  for (const s of inc.supermarkets) {
    const ex = state.supermarkets.find((x) => x.id === s.id || norm(x.name) === norm(s.name));
    if (ex) superMap[s.id] = ex.id;
    else { state.supermarkets.push(s); superMap[s.id] = s.id; }
  }
  const prodMap = {};
  for (const p of inc.products) {
    const prices = {};
    for (const [k, v] of Object.entries(p.prices)) if (superMap[k] && isNum(v)) prices[superMap[k]] = v;
    const ex = state.products.find((x) => x.id === p.id || norm(x.name) === norm(p.name));
    if (ex) {
      prodMap[p.id] = ex.id;
      ex.prices = Object.assign({}, ex.prices, prices);
      ex.favorite = ex.favorite || p.favorite;
      if (!ex.note) ex.note = p.note;
    } else {
      state.products.push(Object.assign({}, p, { prices }));
      prodMap[p.id] = p.id;
    }
  }
  for (const l of inc.lists) {
    const items = l.items.filter((i) => prodMap[i.productId]).map((i) => ({ productId: prodMap[i.productId], qty: i.qty }));
    const ex = state.lists.find((x) => x.id === l.id);
    if (ex) {
      for (const it of items) if (!ex.items.some((i) => i.productId === it.productId)) ex.items.push(it);
      ex.dates = Array.from(new Set(ex.dates.concat(l.dates)));
    } else {
      state.lists.push(Object.assign({}, l, { items, builtin: false }));
    }
  }
}

/* ==================== Aviso ==================== */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ==================== Ciclo de render ==================== */
function refresh() { renderView(); renderSheet(); renderShop(); }
function commit() { save(); pushSync(); refresh(); }

/* ==================== Acciones ==================== */
const actions = {
  tab(el) {
    ui.tab = el.dataset.tab;
    ui.sheets = [];
    renderSheet();
    renderView();
    window.scrollTo(0, 0);
  },
  today() { ui.month = monthStart(new Date()); renderView(); },
  month(el) { ui.month = new Date(ui.month.getFullYear(), ui.month.getMonth() + Number(el.dataset.d), 1); renderView(); },
  filter(el) { ui.filter = el.dataset.v; renderView(); },

  'open-day': (el) => openSheet({ type: 'day', date: el.dataset.date }),
  'open-list': (el) => openSheet({ type: 'list', id: el.dataset.id }),
  'new-list': (el) => openSheet({ type: 'listForm', date: el.dataset.date || '' }),
  'edit-list': (el) => openSheet({ type: 'listForm', id: el.dataset.id }),
  'new-product': (el) => openSheet({ type: 'productForm', name: el.dataset.name || '', add: el.dataset.add || '' }),
  'edit-product': (el) => openSheet({ type: 'productForm', id: el.dataset.id }),
  pick(el) { ui.pickerSearch = ''; openSheet({ type: 'pick', id: el.dataset.id }); },
  back: () => closeSheet(),
  'close-all': () => { ui.sheets = []; renderSheet(); },

  'toggle-fav': (el) => {
    const p = getProduct(el.dataset.id);
    if (!p) return;
    p.favorite = !p.favorite;
    commit();
  },
  qty(el) {
    const l = getList(el.dataset.list), p = getProduct(el.dataset.id);
    if (!l || !p) return;
    const u = unitOf(p);
    const cur = getQty(l, p.id);
    const d = Number(el.dataset.d);
    const next = cur === 0 ? (d > 0 ? u.def : 0) : cur + d * u.step;
    setQty(l, p.id, Math.max(0, next));
    commit();
  },
  'qty-edit': (el) => {
    const l = getList(el.dataset.list), p = getProduct(el.dataset.id);
    if (!l || !p) return;
    const v = prompt(`Cantidad de ${p.name} (${unitOf(p).name}):`, fmtQty(getQty(l, p.id)));
    if (v === null) return;
    const n = parseNum(v);
    if (isNaN(n)) { toast('Cantidad no válida'); return; }
    setQty(l, p.id, Math.max(0, n));
    commit();
  },

  'remove-from-day': (el) => {
    const l = getList(el.dataset.id), k = el.dataset.date;
    if (!l) return;
    l.dates = l.dates.filter((d) => d !== k);
    if (occursOn(l, k)) l.skip.push(k);
    commit();
    toast('Quitada de este día');
  },
  'add-list-to-day': (el) => {
    const sel = $('#dayListSel');
    const l = sel && getList(sel.value);
    if (!l) return;
    const k = el.dataset.date;
    l.skip = l.skip.filter((d) => d !== k);
    if (!occursOn(l, k)) l.dates.push(k);
    commit();
  },
  'add-date': (el) => {
    const l = getList(el.dataset.id);
    const input = $('#newDate');
    const v = input && input.value;
    if (!l || !v) return;
    l.skip = l.skip.filter((d) => d !== v);
    if (!l.dates.includes(v)) l.dates.push(v);
    commit();
    toast(`Añadida al ${fmtDate(v)}`);
  },
  'remove-date': (el) => {
    const l = getList(el.dataset.id);
    if (!l) return;
    l.dates = l.dates.filter((d) => d !== el.dataset.date);
    commit();
  },
  'dup-list': (el) => {
    const l = getList(el.dataset.id);
    if (!l) return;
    const copy = {
      id: uid(), name: `${l.name} (copia)`, color: l.color, note: l.note, builtin: false,
      items: l.items.map((i) => Object.assign({}, i)), dates: [], skip: [],
      recurrence: { type: 'none', start: '', until: '' },
    };
    state.lists.push(copy);
    ui.sheets[ui.sheets.length - 1] = { type: 'list', id: copy.id };
    commit();
    toast('Lista duplicada');
  },
  'clear-list': (el) => {
    const l = getList(el.dataset.id);
    if (!l || !confirm(`¿Vaciar «${l.name}»?`)) return;
    l.items = [];
    commit();
  },
  'del-list': (el) => {
    const l = getList(el.dataset.id);
    if (!l || l.builtin || !confirm(`¿Eliminar la lista «${l.name}»?`)) return;
    state.lists = state.lists.filter((x) => x !== l);
    for (const k of Object.keys(state.checks)) if (k.indexOf(l.id + '|') === 0) delete state.checks[k];
    if (ui.targetListId === l.id) ui.targetListId = QUICK_ID;
    ui.sheets.pop();
    commit();
    toast('Lista eliminada');
  },
  'share-list': (el) => {
    const l = getList(el.dataset.id);
    if (l) shareText(l.name, listText(l));
  },
  'del-product': (el) => {
    const p = getProduct(el.dataset.id);
    if (!p || !confirm(`¿Eliminar «${p.name}»? Se quitará de todas las listas.`)) return;
    state.products = state.products.filter((x) => x !== p);
    state.lists.forEach((l) => { l.items = l.items.filter((i) => i.productId !== p.id); });
    ui.sheets.pop();
    commit();
  },

  shop: (el) => openShop(el.dataset.id, el.dataset.date),
  'shop-toggle': (el) => {
    const s = ui.shop;
    if (!s) return;
    const key = checkKey(s.listId, s.date);
    const arr = state.checks[key] || [];
    const id = el.dataset.id;
    state.checks[key] = arr.includes(id) ? arr.filter((x) => x !== id) : arr.concat(id);
    if (navigator.vibrate) navigator.vibrate(15);
    commit();
  },
  'close-shop': () => { ui.shop = null; releaseWake(); refresh(); },
  'finish-shop': () => {
    const s = ui.shop;
    if (!s) return;
    const l = getList(s.listId);
    const key = checkKey(s.listId, s.date);
    const done = state.checks[key] || [];
    if (l && done.length && l.recurrence.type === 'none' && confirm('¿Quitar de la lista los productos que has comprado?')) {
      l.items = l.items.filter((i) => !done.includes(i.productId));
      delete state.checks[key];
    }
    ui.shop = null;
    releaseWake();
    commit();
    toast('¡Compra terminada! 🎉');
  },

  'rename-super': (el) => {
    const s = state.supermarkets.find((x) => x.id === el.dataset.id);
    if (!s) return;
    const name = prompt('Nuevo nombre:', s.name);
    if (name && name.trim()) { s.name = name.trim(); commit(); }
  },
  'del-super': (el) => {
    const s = state.supermarkets.find((x) => x.id === el.dataset.id);
    if (!s || !confirm(`¿Eliminar «${s.name}» y sus precios?`)) return;
    state.supermarkets = state.supermarkets.filter((x) => x !== s);
    state.products.forEach((p) => { delete p.prices[s.id]; });
    if (ui.lastSuper === s.id) ui.lastSuper = '';
    commit();
  },
  'export': () => exportData(false),
  'send-backup': () => exportData(true),
  'import-merge': () => {
    if (!ui.pendingImport) return;
    mergeData(ui.pendingImport);
    ui.pendingImport = null;
    ui.sheets = [];
    commit();
    toast('Datos combinados');
  },
  'import-replace': () => {
    if (!ui.pendingImport || !confirm('Se borrarán tus datos actuales. ¿Seguro?')) return;
    state = ui.pendingImport;
    ui.pendingImport = null;
    ui.targetListId = QUICK_ID;
    ui.sheets = [];
    commit();
    toast('Datos importados');
  },
  invite: () => {
    if (!sync.cfg || !sync.code) return;
    const code = inviteCode();
    const url = `${location.origin}${location.pathname}#hogar=${code}`;
    const text = `🛒 Únete a nuestra lista de la compra compartida:\n${url}\n\n`
      + `Si tienes la app instalada en iPhone, ábrela, ve a Ajustes → «Unirme al hogar» y pega este código:\n${code}`;
    shareText('Invitación a la lista de la compra', text);
  },
  'sync-retry': async () => {
    await stopSync(false);
    startSync('resume');
  },
  'sync-leave': async () => {
    if (!confirm('¿Salir del hogar compartido? Tus datos se quedan en este móvil, pero dejarán de sincronizarse.')) return;
    await stopSync(true);
    toast('Has salido del hogar');
  },
  'join-merge': () => startJoin(true),
  'join-clean': () => startJoin(false),
  reset: () => {
    const msg = sync.status === 'on'
      ? '¿Borrar TODOS los datos? Estás en un hogar compartido: se borrarán también para el resto de personas.'
      : '¿Borrar TODOS los datos? Esta acción no se puede deshacer.';
    if (!confirm(msg)) return;
    state = normalize(seed());
    ui.targetListId = QUICK_ID;
    ui.sheets = [];
    ui.shop = null;
    commit();
    toast('Datos borrados');
  },
};

/* ==================== Formularios ==================== */
const forms = {
  join(f) {
    const inv = parseInvite(new FormData(f).get('invite'));
    if (!inv) { alert('El código de invitación no es válido. Cópialo completo.'); return; }
    ui.pendingInvite = inv;
    openSheet({ type: 'joinChoice' });
  },

  'create-home': (f) => {
    const cfg = parseFirebaseConfig(new FormData(f).get('cfg'));
    if (!cfg) { alert('No encuentro apiKey, projectId y appId en lo que has pegado. Copia el bloque firebaseConfig completo.'); return; }
    createHome(cfg);
  },

  product(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    const prices = {};
    for (const s of state.supermarkets) {
      const raw = String(fd.get('price_' + s.id) || '').trim();
      if (raw === '') continue;
      const v = parseNum(raw);
      if (!isNaN(v) && v >= 0) prices[s.id] = Math.round(v * 100) / 100;
    }
    const data = {
      name,
      category: String(fd.get('category') || 'otros'),
      unit: String(fd.get('unit') || 'ud'),
      favorite: fd.get('favorite') === 'on',
      note: String(fd.get('note') || '').trim(),
      prices,
    };
    const id = f.dataset.id;
    if (id) {
      const p = getProduct(id);
      if (p) Object.assign(p, data);
    } else {
      if (state.products.some((p) => norm(p.name) === norm(name)) && !confirm('Ya existe un producto con ese nombre. ¿Crear otro igualmente?')) return;
      const p = Object.assign({ id: uid() }, data);
      state.products.push(p);
      const l = getList(f.dataset.add);
      if (l) setQty(l, p.id, unitOf(p).def);
      ui.search = '';
      ui.pickerSearch = '';
    }
    ui.sheets.pop();
    commit();
    toast('Producto guardado');
  },

  list(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    const rtype = String(fd.get('rtype') || 'none');
    const data = {
      name,
      color: String(fd.get('color') || COLORS[0]),
      note: String(fd.get('note') || '').trim(),
      recurrence: {
        type: rtype,
        start: rtype === 'none' ? '' : String(fd.get('rstart') || todayKey()),
        until: rtype === 'none' ? '' : String(fd.get('runtil') || ''),
      },
    };
    const id = f.dataset.id;
    if (id) {
      const l = getList(id);
      if (l) Object.assign(l, data);
      ui.sheets.pop();
    } else {
      const l = Object.assign({ id: uid(), items: [], dates: [], skip: [], builtin: false }, data);
      const d = f.dataset.date;
      if (d && !occursOn(l, d)) l.dates.push(d);
      state.lists.push(l);
      ui.sheets[ui.sheets.length - 1] = { type: 'list', id: l.id };
    }
    commit();
    toast('Lista guardada');
  },

  'super': (f) => {
    const name = String(new FormData(f).get('name') || '').trim();
    if (!name) return;
    state.supermarkets.push({ id: uid(), name });
    commit();
    toast('Supermercado añadido');
  },
};

const changes = {
  target(el) { ui.targetListId = el.value; renderProductRows(); },
  'shop-super': (el) => {
    if (!ui.shop) return;
    ui.shop.superId = el.value;
    ui.lastSuper = el.value;
    renderShop();
  },
  rtype(el) {
    const f = $('#recurFields');
    if (f) f.classList.toggle('hidden', el.value === 'none');
  },
  'import': (el) => {
    importFile(el.files && el.files[0]);
    el.value = '';
  },
};

const inputs = {
  search(el) { ui.search = el.value; renderProductRows(); },
  'picker-search': (el) => {
    ui.pickerSearch = el.value;
    const rows = $('#pickerRows');
    const top = ui.sheets[ui.sheets.length - 1];
    if (rows && top && top.type === 'pick') rows.innerHTML = productRowsHTML(top.id, ui.pickerSearch, 'all');
  },
};

/* ==================== Eventos ==================== */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = forms[f.dataset.form];
  if (fn) fn(f);
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const fn = changes[el.dataset.change];
  if (fn) fn(el);
});

document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-input]');
  if (!el) return;
  const fn = inputs[el.dataset.input];
  if (fn) fn(el);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && ui.shop) keepAwake();
});

/* ==================== Sincronización (Firebase) ==================== */
const SYNC_KEY = 'listaCompra.sync';
const SYNC_LAST_KEY = 'listaCompra.syncLast';
const FB_URL = 'https://www.gstatic.com/firebasejs/10.12.2';
const FB_FIELDS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'];

// last = último estado que ya se ha entregado a Firebase (en formato remoto).
const sync = { cfg: null, code: '', status: 'off', error: '', fb: null, ref: null, unsub: null, last: null, pendingRender: false };

function loadSyncSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null');
    if (s && s.cfg && s.code) { sync.cfg = s.cfg; sync.code = s.code; }
  } catch (e) { /* ignorar */ }
}

function saveSyncSettings() {
  if (sync.cfg && sync.code) localStorage.setItem(SYNC_KEY, JSON.stringify({ cfg: sync.cfg, code: sync.code }));
  else localStorage.removeItem(SYNC_KEY);
}

function setLast(r) {
  sync.last = r;
  try { localStorage.setItem(SYNC_LAST_KEY, JSON.stringify(r)); } catch (e) { /* ignorar */ }
}

function loadLast() {
  try { return JSON.parse(localStorage.getItem(SYNC_LAST_KEY) || 'null'); } catch (e) { return null; }
}

// Acepta tanto el bloque JS de la consola de Firebase como JSON.
function parseFirebaseConfig(text) {
  const cfg = {};
  const re = /([A-Za-z]+)["']?\s*:\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(String(text || '')))) if (FB_FIELDS.includes(m[1])) cfg[m[1]] = m[2];
  return cfg.apiKey && cfg.projectId && cfg.appId ? cfg : null;
}

function newCode() {
  const a = new Uint8Array(18);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => (b % 36).toString(36)).join('') + Date.now().toString(36);
}

const b64e = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return atob(s); };
const inviteCode = () => b64e(JSON.stringify({ c: sync.cfg, h: sync.code }));

function parseInvite(text) {
  try {
    let t = String(text || '').trim();
    const i = t.indexOf('hogar=');
    if (i >= 0) t = t.slice(i + 6);
    t = decodeURIComponent(t.split(/[\s&]/)[0]);
    const d = JSON.parse(b64d(t));
    if (d && d.c && d.c.apiKey && d.c.projectId && typeof d.h === 'string' && d.h.length >= 20) return { cfg: d.c, code: d.h };
  } catch (e) { /* inválido */ }
  return null;
}

/* --- Formato remoto: mapas por id para poder actualizar cada cosa por separado --- */
function toRemote(s) {
  const r = { v: 1, supermarkets: {}, products: {}, lists: {}, checks: {} };
  s.supermarkets.forEach((x, i) => { r.supermarkets[x.id] = { name: x.name, pos: i }; });
  for (const p of s.products) { const o = Object.assign({}, p); delete o.id; r.products[p.id] = o; }
  s.lists.forEach((l, i) => {
    const o = Object.assign({}, l, { pos: i, items: {} });
    delete o.id;
    for (const it of l.items) o.items[it.productId] = it.qty;
    r.lists[l.id] = o;
  });
  for (const [k, v] of Object.entries(s.checks)) if (Array.isArray(v) && v.length) r.checks[k] = v.slice();
  return r;
}

function fromRemote(r) {
  const m = (o) => (o && typeof o === 'object' ? o : {});
  const byPos = (a, b) => ((a.pos || 0) - (b.pos || 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return normalize({
    supermarkets: Object.entries(m(r.supermarkets)).map(([id, x]) => Object.assign({}, x, { id })).sort(byPos),
    products: Object.entries(m(r.products)).map(([id, p]) => Object.assign({}, p, { id })),
    lists: Object.entries(m(r.lists))
      .map(([id, l]) => Object.assign({}, l, { id, items: Object.entries(m(l.items)).map(([productId, qty]) => ({ productId, qty })) }))
      .sort((a, b) => ((a.id === QUICK_ID ? 0 : 1) - (b.id === QUICK_ID ? 0 : 1)) || byPos(a, b)),
    checks: Object.assign({}, m(r.checks)),
  });
}

function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = sortKeys(v[k]);
    return o;
  }
  return v;
}
const same = (a, b) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));

// Cambios mínimos entre dos estados, para no pisar lo que haga otra persona a la vez.
function buildUpdates(prev, next, F) {
  const ups = [];
  const put = (path, val) => ups.push(new F.FieldPath(...path), val);

  for (const col of ['supermarkets', 'products']) {
    const a = prev[col] || {}, b = next[col];
    for (const id of Object.keys(b)) if (!a[id] || !same(a[id], b[id])) put([col, id], b[id]);
    for (const id of Object.keys(a)) if (!b[id]) put([col, id], F.deleteField());
  }

  const la = prev.lists || {}, lb = next.lists;
  for (const id of Object.keys(lb)) {
    const a = la[id], b = lb[id];
    if (!a) { put(['lists', id], b); continue; }
    for (const f of Object.keys(b)) {
      if (f === 'items') {
        const ia = a.items || {}, ib = b.items;
        for (const pid of Object.keys(ib)) if (ia[pid] !== ib[pid]) put(['lists', id, 'items', pid], ib[pid]);
        for (const pid of Object.keys(ia)) if (!(pid in ib)) put(['lists', id, 'items', pid], F.deleteField());
      } else if (!same(a[f], b[f])) {
        put(['lists', id, f], b[f]);
      }
    }
  }
  for (const id of Object.keys(la)) if (!lb[id]) put(['lists', id], F.deleteField());

  const ca = prev.checks || {}, cb = next.checks;
  const keys = new Set(Object.keys(ca).concat(Object.keys(cb)));
  for (const k of keys) {
    const a = ca[k] || [], b = cb[k] || [];
    const add = b.filter((x) => !a.includes(x));
    const rem = a.filter((x) => !b.includes(x));
    if (add.length && rem.length) put(['checks', k], b);
    else if (add.length) put(['checks', k], F.arrayUnion(...add));
    else if (rem.length) put(['checks', k], F.arrayRemove(...rem));
  }
  return ups;
}

async function loadFirebase(cfg) {
  const appMod = await import(`${FB_URL}/firebase-app.js`);
  const fs = await import(`${FB_URL}/firebase-firestore.js`);
  const name = 'compra-' + cfg.projectId;
  const app = appMod.getApps().find((a) => a.name === name) || appMod.initializeApp(cfg, name);
  let db;
  try {
    db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  } catch (e) {
    db = fs.getFirestore(app);
  }
  return {
    app, db, deleteApp: appMod.deleteApp, terminate: fs.terminate,
    doc: fs.doc, getDoc: fs.getDoc, setDoc: fs.setDoc, updateDoc: fs.updateDoc, onSnapshot: fs.onSnapshot,
    FieldPath: fs.FieldPath, deleteField: fs.deleteField, arrayUnion: fs.arrayUnion, arrayRemove: fs.arrayRemove,
  };
}

function syncError(e, msg) {
  console.warn(e);
  const code = String((e && e.code) || '');
  sync.status = 'error';
  sync.error = msg
    || (code.indexOf('permission-denied') >= 0 ? 'Permiso denegado. Revisa las reglas de Firestore (paso 3 de la guía).'
      : code.indexOf('not-found') >= 0 ? 'Ese hogar no existe. Pide una invitación nueva.'
        : code.indexOf('unavailable') >= 0 ? 'No hay conexión con Firebase.'
          : 'Error: ' + ((e && e.message) || e));
  if (sync.unsub) { sync.unsub(); sync.unsub = null; }
  renderSyncUI();
}

async function startSync(mode, merge) {
  sync.status = 'connecting';
  sync.error = '';
  renderSyncUI();
  try {
    if (!sync.fb) sync.fb = await loadFirebase(sync.cfg);
    const F = sync.fb;
    sync.ref = F.doc(F.db, 'hogares', sync.code);
    if (mode === 'create') {
      const r = toRemote(state);
      await F.setDoc(sync.ref, r);
      setLast(r);
    } else if (mode === 'join') {
      const snap = await F.getDoc(sync.ref);
      if (!snap.exists()) throw { code: 'not-found' };
      const local = state;
      state = fromRemote(snap.data());
      setLast(toRemote(state));
      if (merge) mergeData(local);
    } else {
      sync.last = loadLast() || toRemote(state);
    }
  } catch (e) {
    syncError(e);
    return false;
  }
  sync.status = 'on';
  save();
  pushSync(); // envía lo que se cambió sin conexión
  sync.unsub = sync.fb.onSnapshot(sync.ref, onRemote, (e) => syncError(e));
  refresh();
  return true;
}

async function stopSync(forget) {
  if (sync.unsub) { sync.unsub(); sync.unsub = null; }
  const fb = sync.fb;
  sync.fb = null;
  sync.ref = null;
  sync.status = 'off';
  sync.error = '';
  if (fb) {
    try { await fb.terminate(fb.db); await fb.deleteApp(fb.app); } catch (e) { /* ignorar */ }
  }
  if (forget) {
    sync.cfg = null;
    sync.code = '';
    sync.last = null;
    saveSyncSettings();
    localStorage.removeItem(SYNC_LAST_KEY);
  }
  renderSyncUI();
}

function pushSync() {
  if (sync.status !== 'on' || !sync.fb || !sync.ref || !sync.last) return;
  const next = toRemote(state);
  const ups = buildUpdates(sync.last, next, sync.fb);
  setLast(next); // antes de enviar: el eco local de Firebase ya no cuenta como cambio
  if (!ups.length) return;
  sync.fb.updateDoc(sync.ref, ...ups).catch((e) => syncError(e));
}

function onRemote(snap) {
  if (!snap.exists()) { syncError({ code: 'not-found' }); return; }
  const incoming = fromRemote(snap.data());
  const remote = toRemote(incoming);
  if (sync.last && same(remote, sync.last)) return;
  state = incoming;
  setLast(remote);
  save();
  refreshFromRemote();
}

// No re-renderizar mientras se escribe en un campo o hay un formulario abierto.
function refreshFromRemote() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'radio') {
    sync.pendingRender = true;
    return;
  }
  sync.pendingRender = false;
  renderView();
  renderShop();
  const top = ui.sheets[ui.sheets.length - 1];
  if (!top || !/Form$/.test(top.type)) renderSheet();
}

document.addEventListener('focusout', () => {
  if (!sync.pendingRender) return;
  setTimeout(() => { if (sync.pendingRender) refreshFromRemote(); }, 100);
});

async function createHome(cfg) {
  if (sync.cfg) await stopSync(true);
  sync.cfg = cfg;
  sync.code = newCode();
  toast('Creando hogar…');
  const ok = await startSync('create');
  if (ok) {
    saveSyncSettings();
    toast('¡Hogar creado! Pulsa «Invitar» para compartirlo');
  } else {
    const msg = sync.error;
    await stopSync(true);
    alert('No se pudo crear el hogar.\n' + msg);
  }
}

async function startJoin(merge) {
  const inv = ui.pendingInvite;
  ui.pendingInvite = null;
  ui.sheets = [];
  renderSheet();
  if (!inv) return;
  if (sync.cfg) await stopSync(true);
  sync.cfg = inv.cfg;
  sync.code = inv.code;
  toast('Conectando…');
  const ok = await startSync('join', merge);
  if (ok) {
    saveSyncSettings();
    toast('¡Te has unido al hogar! 🎉');
  } else {
    const msg = sync.error;
    await stopSync(true);
    alert('No se pudo unir al hogar.\n' + msg);
  }
}

function checkInviteInUrl() {
  const h = location.hash;
  if (h.indexOf('#hogar=') !== 0) return;
  history.replaceState(null, '', location.pathname + location.search);
  const inv = parseInvite(h);
  if (!inv) { toast('Invitación no válida'); return; }
  if (sync.code === inv.code) { toast('Ya estás en este hogar'); return; }
  ui.pendingInvite = inv;
  openSheet({ type: 'joinChoice' });
}

function renderSyncDot() {
  const dot = $('#syncDot');
  if (!dot) return;
  const icons = { on: '☁️', connecting: '⏳', error: '⚠️' };
  dot.hidden = !sync.cfg || !icons[sync.status];
  dot.textContent = icons[sync.status] || '';
  dot.title = sync.status === 'error' ? sync.error : 'Hogar compartido';
}

function renderSyncUI() {
  if (ui.tab === 'settings') renderView();
  else renderSyncDot();
}

function syncSectionHTML() {
  const title = '<h3 class="section">👨‍👩‍👧 Compartir en tiempo real</h3>';
  if (!sync.cfg || !sync.code) {
    return `${title}
      <div class="card pad">
        <p class="sub">Comparte listas y productos con otras personas: lo que cualquiera añada o tache aparece al momento en los demás móviles.</p>
        <p><b>¿Te han invitado?</b></p>
        <form data-form="join" class="form">
          <textarea name="invite" rows="2" placeholder="Pega aquí el código o enlace de invitación" required></textarea>
          <button class="btn primary block" type="submit">Unirme al hogar</button>
        </form>
        <p style="margin-top:18px"><b>¿Quieres crear un hogar nuevo?</b></p>
        <p class="sub">Pega la configuración de tu proyecto de Firebase (ver guía).</p>
        <form data-form="create-home" class="form">
          <textarea name="cfg" rows="5" placeholder="const firebaseConfig = { apiKey: &quot;...&quot;, ... };" required></textarea>
          <button class="btn block" type="submit">Crear hogar compartido</button>
        </form>
      </div>`;
  }
  const status = {
    connecting: '🟡 Conectando…',
    on: '🟢 Sincronizado',
    error: '🔴 ' + esc(sync.error),
    off: '⚪ Desconectado',
  }[sync.status];
  return `${title}
    <div class="card pad">
      <p>${status}</p>
      <p class="sub">Proyecto: ${esc(sync.cfg.projectId)}</p>
      <div class="btn-row wrap">
        <button class="btn primary" data-action="invite">📨 Invitar</button>
        ${sync.status === 'error' || sync.status === 'off' ? '<button class="btn" data-action="sync-retry">🔄 Reintentar</button>' : ''}
        <button class="btn danger" data-action="sync-leave">Salir</button>
      </div>
      <p class="sub">Cualquiera que tenga la invitación puede ver y editar el hogar: compártela solo con quien quieras.</p>
    </div>`;
}

/* ==================== Inicio ==================== */
loadSyncSettings();
renderView();
if (sync.cfg) startSync('resume');
checkInviteInUrl();

if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
