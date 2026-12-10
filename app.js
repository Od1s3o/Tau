/* Tau 1.2 — calendario laboral por turnos.
   Todo se guarda en localStorage; nada sale del dispositivo. */
'use strict';
(function () {

  const APP_VERSION = '1.2';
  const STORE_KEY = 'tau.v1';
  const SCHEMA = 3;
  const DAY_MS = 86400000;
  const MAX_PER_DAY = 2;

  const CARD_COLORS = [
    { id: 'nebulosa',      name: 'Nebulosa',      group: 'Universo', from: '#3B1F5C', to: '#0B0614', accent: '#9C7BD0' },
    { id: 'galaxia',       name: 'Galaxia',       group: 'Universo', from: '#1B2A5A', to: '#05081A', accent: '#6C8BE0' },
    { id: 'aurora',        name: 'Aurora',        group: 'Universo', from: '#1F5C55', to: '#0A1430', accent: '#6FD0B8' },
    { id: 'eclipse',       name: 'Eclipse',       group: 'Universo', from: '#2A2A35', to: '#000000', accent: '#C9C9D6' },
    { id: 'quasar',        name: 'Quásar',        group: 'Universo', from: '#5A2A6E', to: '#120A24', accent: '#D08BD8' },
    { id: 'polvo-estelar', name: 'Polvo estelar', group: 'Universo', from: '#4A4560', to: '#14121E', accent: '#D8C89A' },
    { id: 'abisal',        name: 'Abisal',        group: 'Océano',   from: '#0A2A44', to: '#020B14', accent: '#3D8BC9' },
    { id: 'arrecife',      name: 'Arrecife',      group: 'Océano',   from: '#1F6B73', to: '#0A2A2E', accent: '#6FC8C8' },
    { id: 'marea',         name: 'Marea',         group: 'Océano',   from: '#235A8C', to: '#0B1E33', accent: '#8FC0EA' },
    { id: 'laguna',        name: 'Laguna',        group: 'Océano',   from: '#2E7D74', to: '#0E2B28', accent: '#8FE0C8' },
    { id: 'tormenta',      name: 'Tormenta',      group: 'Océano',   from: '#3A4A5C', to: '#12181F', accent: '#A9BCD0' },
    { id: 'coral',         name: 'Coral',         group: 'Océano',   from: '#9A4E46', to: '#2E1210', accent: '#F0A090' },
    { id: 'brasa',         name: 'Brasa',         group: 'Fuego',    from: '#8A2A12', to: '#2A0A04', accent: '#F08A4B' },
    { id: 'llama',         name: 'Llama',         group: 'Fuego',    from: '#B0561E', to: '#3A1406', accent: '#F5B860' },
    { id: 'magma',         name: 'Magma',         group: 'Fuego',    from: '#6E1A1A', to: '#1F0505', accent: '#E0604A' },
    { id: 'ascua',         name: 'Ascua',         group: 'Fuego',    from: '#9A4A1A', to: '#2E1406', accent: '#F0C070' },
    { id: 'ceniza',        name: 'Ceniza',        group: 'Fuego',    from: '#4A3F3A', to: '#161210', accent: '#D08A5A' },
    { id: 'volcan',        name: 'Volcán',        group: 'Fuego',    from: '#3A1A14', to: '#0A0504', accent: '#C8502A' },
    { id: 'selva',         name: 'Selva',         group: 'Jungla',   from: '#1F4A2A', to: '#07170C', accent: '#6FBF7A' },
    { id: 'jade',          name: 'Jade',          group: 'Jungla',   from: '#1F6B57', to: '#08241D', accent: '#7ED8B8' },
    { id: 'musgo',         name: 'Musgo',         group: 'Jungla',   from: '#4F5A2A', to: '#1A1F0A', accent: '#C0CC6A' },
    { id: 'helecho',       name: 'Helecho',       group: 'Jungla',   from: '#3E6B3A', to: '#132412', accent: '#A8D88A' },
    { id: 'liana',         name: 'Liana',         group: 'Jungla',   from: '#2F5A3A', to: '#0C1F14', accent: '#D8C06A' },
    { id: 'umbria',        name: 'Umbría',        group: 'Jungla',   from: '#1A2E24', to: '#050C08', accent: '#5FA080' }
  ];
  const GROUPS = ['Universo', 'Océano', 'Fuego', 'Jungla'];
  const DEFAULT_CARD = 'galaxia';
  const THEMES = [
    { id: 'light', name: 'Claro',     meta: '#F4F3EF', tint: 0.14 },
    { id: 'dark',  name: 'Oscuro',    meta: '#121314', tint: 0.6 },
    { id: 'noir',  name: 'Pure noir', meta: '#000000', tint: 0.5 }
  ];
  const TAG_PALETTE = ['#D9A441', '#C8693B', '#4A5D8C', '#6B8F5E', '#8C6BA8', '#B0505A',
                       '#4F7EB8', '#6E9A9F', '#3E7C6B', '#A3A35A', '#C8935A', '#8E949B'];

  const WD_LONG  = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const WD_SHORT = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
  const WD_INIT  = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const MONTHS   = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
                    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  /* ================= Fechas y horas ================= */

  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`; // m empieza en 0
  function todayKey() { const d = new Date(); return keyOf(d.getFullYear(), d.getMonth(), d.getDate()); }
  function idxOf(key) { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY_MS); }
  function keyOfIdx(i) { const d = new Date(i * DAY_MS); return keyOf(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
  function partsOf(i) {
    const d = new Date(i * DAY_MS);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: (d.getUTCDay() + 6) % 7 };
  }
  function todayIdx() { return idxOf(todayKey()); }
  function nowAbsMin() { const d = new Date(); return todayIdx() * 1440 + d.getHours() * 60 + d.getMinutes(); }
  function monthStartIdx(y, m) { return Math.round(Date.UTC(y, m, 1) / DAY_MS); }

  function isValidKey(k) { return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && keyOfIdx(idxOf(k)) === k; }
  function isValidTime(t) { return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t); }
  function toMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
  function hasSchedule(tag) { return !!tag && isValidTime(tag.start) && isValidTime(tag.end); }
  /** Duración en minutos. Si la salida es anterior a la entrada, termina al día siguiente;
      si es igual, es una jornada de 24 h. */
  function shiftMin(tag) {
    if (!hasSchedule(tag)) return 0;
    let d = toMin(tag.end) - toMin(tag.start);
    if (d <= 0) d += 1440;
    return d;
  }
  const fmtNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  function fmtDur(min) {
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    if (!h && m) return `${m} min`;
    return m ? `${fmtNum(h)} h ${m} min` : `${fmtNum(h)} h`;
  }
  /** Horas grandes y minutos pequeños, para las cifras destacadas. */
  function durHTML(min) {
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    return `${fmtNum(h)} h${m ? `<small> ${m} min</small>` : ''}`;
  }
  function scheduleText(tag) {
    if (!hasSchedule(tag)) return 'Sin horario';
    const d = shiftMin(tag);
    return d === 1440 ? `${tag.start} – ${tag.end} · 24 h` : `${tag.start} – ${tag.end} · ${fmtDur(d)}`;
  }
  function endsNextDay(tag) { return hasSchedule(tag) && toMin(tag.end) <= toMin(tag.start); }
  function fmtLongDate(i) { const p = partsOf(i); return `${cap(WD_LONG[p.wd])}, ${p.d} de ${MONTHS[p.m]} de ${p.y}`; }
  function fmtShort(i) { const p = partsOf(i); return `${WD_SHORT[p.wd]} ${p.d} ${MONTHS_SHORT[p.m]}`; }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /** Para comparar nombres sin tildes ni mayúsculas. */
  const normName = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ================= Utilidades ================= */

  const $ = (sel, root = document) => root.querySelector(sel);
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
  /** Texto oscuro o claro según el color de fondo. */
  function inkOn(hex) {
    const lin = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    const L = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#1C1D1F' : '#FFFFFF';
  }
  function chip(tag, cls = '') {
    if (!tag) return `<span class="chip chip-empty ${cls}">–</span>`;
    return `<span class="chip ${cls}" style="background:${tag.color};color:${inkOn(tag.color)}">${esc(tag.abbr)}</span>`;
  }
  /** Una o dos etiquetas de un día. */
  function chips(tags, cls = '', vertical = false) {
    if (!tags.length) return chip(null, cls);
    if (tags.length === 1) return chip(tags[0], cls);
    return `<span class="chips2${vertical ? ' v' : ''}">${tags.map((t) => chip(t)).join('')}</span>`;
  }
  const uid = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const sameIds = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  /* ================= Estado ================= */

  function defaultTags() {
    return [
      { id: 'm', name: 'Mañana',               abbr: 'M',  color: '#D9A441', start: '06:00', end: '14:00' },
      { id: 't', name: 'Tarde',                abbr: 'T',  color: '#C8693B', start: '14:00', end: '22:00' },
      { id: 'n', name: 'Noche',                abbr: 'N',  color: '#4A5D8C', start: '22:00', end: '06:00' },
      { id: 'g', name: 'Guardia 24 h',         abbr: 'G',  color: '#B0505A', start: '08:00', end: '08:00' },
      { id: 'l', name: 'Libre',                abbr: 'L',  color: '#6B8F5E', start: null,    end: null },
      { id: 'v', name: 'Vacaciones',           abbr: 'V',  color: '#8C6BA8', start: null,    end: null },
      { id: 'ap', name: 'Asuntos particulares', abbr: 'AP', color: '#4F7EB8', start: null,   end: null },
      { id: 'pn', name: 'Permiso de Navidad',  abbr: 'PN', color: '#6E9A9F', start: null,    end: null }
    ];
  }
  function defaultSpecial() {
    return {
      link: true,
      cats: [
        { id: 'c-vac', name: 'Vacaciones', total: 22 },
        { id: 'c-ap',  name: 'Asuntos particulares', total: 6 },
        { id: 'c-pn',  name: 'Permiso de Navidad', total: 2 }
      ],
      used: {}
    };
  }
  function defaultCar() { return { people: [], start: null, events: {}, settled: {} }; }
  function defaultState() {
    return {
      schema: SCHEMA,
      tags: defaultTags(),
      pattern: { cycle: [], start: todayKey() },
      overrides: {},
      notes: {},
      special: defaultSpecial(),
      car: defaultCar(),
      appearance: { theme: 'dark', card: DEFAULT_CARD, name: '', hoyRange: 'week' },
      lastBackup: null
    };
  }

  /** Lista de 1 o 2 etiquetas válidas, sin repetir. Acepta el formato de la 1.0 (una cadena). */
  function normIds(v, ids) {
    const arr = Array.isArray(v) ? v : (typeof v === 'string' ? [v] : []);
    const out = [];
    for (const x of arr) if (ids.has(x) && !out.includes(x) && out.length < MAX_PER_DAY) out.push(x);
    return out;
  }
  const cleanText = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  /** Comprueba y limpia unos datos (del almacenamiento o de una copia de la 1.0, 1.1 o 1.2).
      Devuelve null si no son válidos. */
  function normalize(raw) {
    if (!isObj(raw) || !Array.isArray(raw.tags)) return null;
    const tags = [], ids = new Set();
    for (const t of raw.tags) {
      if (!isObj(t) || typeof t.id !== 'string' || !t.id || t.id.length > 40 || ids.has(t.id) || typeof t.name !== 'string') continue;
      const sched = isValidTime(t.start) && isValidTime(t.end);
      tags.push({
        id: t.id,
        name: cleanText(t.name, 30) || 'Sin nombre',
        abbr: cleanText(String(t.abbr || t.name.charAt(0) || '?'), 3) || '?',
        color: /^#[0-9a-fA-F]{6}$/.test(t.color) ? t.color.toUpperCase() : '#8E949B',
        start: sched ? t.start : null,
        end: sched ? t.end : null
      });
      ids.add(t.id);
      if (tags.length >= 60) break;
    }
    const p = isObj(raw.pattern) ? raw.pattern : {};
    const cycle = (Array.isArray(p.cycle) ? p.cycle : []).map((e) => normIds(e, ids)).filter((e) => e.length).slice(0, 366);
    const start = isValidKey(p.start) ? p.start : todayKey();
    const overrides = {};
    if (isObj(raw.overrides)) {
      for (const [k, v] of Object.entries(raw.overrides)) {
        if (!isValidKey(k)) continue;
        const list = normIds(v, ids);
        if (list.length) overrides[k] = list;
      }
    }
    const notes = {};
    if (isObj(raw.notes)) {
      for (const [k, v] of Object.entries(raw.notes)) {
        const txt = cleanText(v, 500);
        if (isValidKey(k) && txt) notes[k] = txt;
      }
    }
    // Días especiales (1.2). Si la copia es antigua, se ponen los predeterminados.
    let special = defaultSpecial();
    if (isObj(raw.special) && Array.isArray(raw.special.cats)) {
      const cats = [], cids = new Set();
      for (const c of raw.special.cats) {
        if (!isObj(c) || typeof c.id !== 'string' || !c.id || cids.has(c.id)) continue;
        const total = Math.max(0, Math.min(366, Math.round(Number(c.total) || 0)));
        cats.push({ id: c.id.slice(0, 40), name: cleanText(c.name, 40) || 'Sin nombre', total });
        cids.add(c.id);
        if (cats.length >= 30) break;
      }
      const used = {};
      if (isObj(raw.special.used)) {
        for (const [cid, years] of Object.entries(raw.special.used)) {
          if (!cids.has(cid) || !isObj(years)) continue;
          used[cid] = {};
          for (const [y, n] of Object.entries(years)) {
            if (/^\d{4}$/.test(y)) used[cid][y] = Math.max(0, Math.min(366, Math.round(Number(n) || 0)));
          }
        }
      }
      special = { link: raw.special.link !== false, cats, used };
    }
    // Coche compartido (1.2).
    const car = defaultCar();
    if (isObj(raw.car)) {
      const pids = new Set();
      if (Array.isArray(raw.car.people)) {
        for (const pp of raw.car.people) {
          if (!isObj(pp) || typeof pp.id !== 'string' || !pp.id || pids.has(pp.id)) continue;
          const name = cleanText(pp.name, 24);
          if (!name) continue;
          car.people.push({ id: pp.id.slice(0, 40), name });
          pids.add(pp.id);
          if (car.people.length >= 8) break;
        }
      }
      car.start = isValidKey(raw.car.start) ? raw.car.start : null;
      if (isObj(raw.car.events)) {
        for (const [k, ev] of Object.entries(raw.car.events)) {
          if (!isValidKey(k) || !isObj(ev)) continue;
          if (ev.type === 'skip') car.events[k] = { type: 'skip' };
          else if (ev.type === 'fail' && pids.has(ev.actual)) car.events[k] = { type: 'fail', actual: ev.actual, mode: ev.mode === 'auto' ? 'auto' : 'note' };
        }
      }
      if (isObj(raw.car.settled)) {
        for (const [k, v] of Object.entries(raw.car.settled)) if (isValidKey(k) && isValidKey(v)) car.settled[k] = v;
      }
    }
    const a = isObj(raw.appearance) ? raw.appearance : {};
    const appearance = {
      theme: THEMES.some((t) => t.id === a.theme) ? a.theme : 'dark',
      card: CARD_COLORS.some((c) => c.id === a.card) ? a.card : DEFAULT_CARD,
      name: typeof a.name === 'string' ? a.name.slice(0, 28) : '',
      hoyRange: a.hoyRange === 'month' ? 'month' : 'week'
    };
    const lastBackup = typeof raw.lastBackup === 'string' && !isNaN(Date.parse(raw.lastBackup)) ? raw.lastBackup : null;
    return { schema: SCHEMA, tags, pattern: { cycle, start }, overrides, notes, special, car, appearance, lastBackup };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) { const s = normalize(JSON.parse(raw)); if (s) return s; }
    } catch (e) { /* datos dañados: se empieza de cero */ }
    return defaultState();
  }
  let state = load();

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
    catch (e) { toast('No se han podido guardar los datos en este dispositivo.'); return false; }
  }

  /* ================= Cálculo de turnos ================= */

  const tagById = (id) => state.tags.find((t) => t.id === id) || null;
  /** Ordena las jornadas de un día: primero las de horario, por hora de entrada. */
  function sortIds(ids) {
    const key = (id) => { const t = tagById(id); return hasSchedule(t) ? toMin(t.start) : 9999; };
    return ids.slice().sort((a, b) => key(a) - key(b));
  }

  /** Etiquetas que da el turno fijo para un día (vale para fechas pasadas y futuras). */
  function patternIds(i) {
    const c = state.pattern.cycle;
    if (!c.length) return [];
    const n = c.length, s = idxOf(state.pattern.start);
    return c[(((i - s) % n) + n) % n];
  }
  function overrideOf(i) { const k = keyOfIdx(i); return hasOwn(state.overrides, k) ? state.overrides[k] : undefined; }
  function idsFor(i) { const o = overrideOf(i); return o !== undefined ? o : patternIds(i); }
  function tagsFor(i) { return idsFor(i).map(tagById).filter(Boolean); }
  function noteOf(i) { return state.notes[keyOfIdx(i)] || ''; }
  function isOffDay(i) { const t = tagsFor(i); return t.length > 0 && t.every((x) => !hasSchedule(x)); }
  function isWorkDay(i) { return tagsFor(i).some(hasSchedule); }

  /** Minutos de servicio dentro de [a, b) (minutos absolutos). Los turnos que cruzan la
      medianoche reparten sus horas entre los dos días y los solapes no se cuentan dos veces. */
  function minutesInRange(a, b) {
    if (b <= a) return 0;
    const iv = [];
    const first = Math.floor(a / 1440) - 1, last = Math.floor((b - 1) / 1440);
    for (let i = first; i <= last; i++) {
      for (const t of tagsFor(i)) {
        const d = shiftMin(t);
        if (!d) continue;
        const s = i * 1440 + toMin(t.start);
        const cs = Math.max(s, a), ce = Math.min(s + d, b);
        if (ce > cs) iv.push([cs, ce]);
      }
    }
    iv.sort((x, y) => x[0] - y[0]);
    let total = 0, cs = null, ce = null;
    for (const [s, e] of iv) {
      if (cs === null) { cs = s; ce = e; }
      else if (s <= ce) ce = Math.max(ce, e);
      else { total += ce - cs; cs = s; ce = e; }
    }
    if (cs !== null) total += ce - cs;
    return total;
  }
  function rangeMinutes(a, b) {
    const now = nowAbsMin();
    return { total: minutesInRange(a, b), worked: minutesInRange(a, Math.min(b, now)) };
  }
  const monthMinutes = (y, m) => rangeMinutes(monthStartIdx(y, m) * 1440, monthStartIdx(y, m + 1) * 1440);
  const yearMinutes = (y) => rangeMinutes(monthStartIdx(y, 0) * 1440, monthStartIdx(y + 1, 0) * 1440);

  /** Próximo día sin servicio a partir de mañana. */
  function nextDayOff(from) {
    for (let i = from + 1; i <= from + 400; i++) if (isOffDay(i)) return i;
    return null;
  }
  function dayName(tags) { return tags.length ? tags.map((t) => t.name).join(' + ') : 'Sin turno'; }
  function dayTime(tags) {
    if (!tags.length) return 'Configura el turno fijo';
    const sch = tags.filter(hasSchedule);
    if (!sch.length) return 'Sin servicio';
    const total = sch.reduce((s, t) => s + shiftMin(t), 0);
    // Con dos jornadas, cada horario va en su línea.
    return `${sch.map((t) => `${t.start} – ${t.end}`).join('\n')} · ${fmtDur(total)}`;
  }

  /* ================= Días especiales ================= */

  const catById = (id) => state.special.cats.find((c) => c.id === id) || null;
  /** Etiqueta del calendario con el mismo nombre que la categoría (sin tildes ni mayúsculas). */
  function linkedTag(cat) {
    if (!state.special.link) return null;
    const n = normName(cat.name);
    return state.tags.find((t) => normName(t.name) === n) || null;
  }
  /** Días gastados de una categoría en un año: del calendario si está asociada, si no, a mano. */
  function catUsage(cat, y) {
    const tag = linkedTag(cat);
    if (tag) {
      const a = monthStartIdx(y, 0), b = monthStartIdx(y + 1, 0), t = todayIdx();
      let past = 0, future = 0;
      for (let i = a; i < b; i++) {
        if (idsFor(i).includes(tag.id)) { if (i <= t) past++; else future++; }
      }
      return { linked: tag, used: past + future, past, future, left: cat.total - past - future };
    }
    const used = (state.special.used[cat.id] && state.special.used[cat.id][y]) || 0;
    return { linked: null, used, past: used, future: 0, left: cat.total - used };
  }

  /* ================= Coche compartido ================= */

  const personById = (id) => state.car.people.find((p) => p.id === id) || null;
  const personName = (id) => (personById(id) || { name: '?' }).name;
  function carReady() { return state.car.people.length >= 2 && !!state.car.start; }

  /** Recorre los días de trabajo desde el inicio y calcula quién conduce cada uno.
      - Cada día de trabajo le toca al siguiente de la lista.
      - Si alguien falla y se elige «cambiar la cadencia», el que falló conduce en el
        siguiente turno de quien le cubrió (devuelve el viaje).
      - Si se elige «anotar», la cadencia sigue igual y queda una deuda pendiente. */
  function carSim(until) {
    const res = { trips: new Map(), debts: [], pending: [] };
    if (!carReady()) return res;
    const order = state.car.people.map((p) => p.id);
    const n = order.length;
    let ptr = 0;
    const pending = [];
    for (let i = idxOf(state.car.start); i <= until; i++) {
      if (!isWorkDay(i)) continue;
      const key = keyOfIdx(i);
      const ev = state.car.events[key];
      if (ev && ev.type === 'skip') { res.trips.set(i, { skip: true }); continue; }
      const owner = order[ptr];
      ptr = (ptr + 1) % n;
      let planned = owner, repayTo = null;
      const k = pending.findIndex((d) => d.creditor === owner);
      if (k >= 0) { planned = pending[k].debtor; repayTo = owner; pending.splice(k, 1); }
      const trip = { owner, planned, driver: planned, repayTo, failed: null, mode: null };
      if (ev && ev.type === 'fail' && ev.actual !== planned && personById(ev.actual)) {
        trip.failed = planned;
        trip.driver = ev.actual;
        trip.mode = ev.mode;
        if (ev.mode === 'auto') pending.push({ debtor: planned, creditor: ev.actual, from: i });
        else res.debts.push({ debtor: planned, creditor: ev.actual, from: i, key, settled: state.car.settled[key] || null });
      }
      res.trips.set(i, trip);
    }
    res.pending = pending;
    return res;
  }

  /* ================= Tarjeta ================= */

  const colorById = (id) => CARD_COLORS.find((c) => c.id === id) || CARD_COLORS.find((c) => c.id === DEFAULT_CARD);

  /** Símbolo τ de la tarjeta. */
  function tauSVG(accent) {
    return `<svg class="tcard-print" viewBox="0 0 350 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <text x="272" y="92" text-anchor="middle" dominant-baseline="central" font-family="Georgia, 'Noto Serif', 'Times New Roman', serif" font-weight="700" font-size="178" fill="${accent}" opacity="0.88">τ</text>
    </svg>`;
  }

  function cardHTML(i, opts = {}) {
    const ap = state.appearance;
    const col = colorById(opts.card || ap.card);
    const tags = opts.tags !== undefined ? opts.tags : tagsFor(i);
    const style = `--from:${col.from};--to:${col.to}`;
    const p = partsOf(i);
    const top = i === todayIdx() ? `Hoy · ${WD_LONG[p.wd]} ${p.d}` : `${cap(WD_LONG[p.wd])} ${p.d} ${MONTHS_SHORT[p.m]}`;
    const name = dayName(tags);
    const user = (opts.name !== undefined ? opts.name : ap.name).trim();
    const el = opts.button ? 'button' : 'div';
    const attrs = opts.button ? ` data-action="day" data-idx="${i}" aria-label="${esc(top)}: ${esc(name)}. Cambiar este día"` : '';
    return `<${el} class="tcard${tags.length > 1 ? ' two' : ''}" style="${style}"${attrs}>
      ${tauSVG(col.accent)}
      <div class="tcard-top">${esc(top)}</div>
      <div class="tcard-name">${esc(name)}</div>
      <div class="tcard-time">${esc(dayTime(tags))}</div>
      <div class="tcard-user">${esc(user.toLocaleUpperCase('es-ES'))}</div>
      <div class="tcard-abbr">${tags.length ? esc(tags.map((t) => t.abbr).join('·')) : '–'}</div>
    </${el}>`;
  }

  /* ================= Vistas ================= */

  const VIEWS = { hoy: 'Hoy', mes: 'Mes', ano: 'Año', dias: 'Días', coche: 'Coche', ajustes: 'Ajustes' };
  let current = 'hoy';
  let monthView = (() => { const p = partsOf(todayIdx()); return { y: p.y, m: p.m }; })();
  let yearView = partsOf(todayIdx()).y;
  let diasYear = partsOf(todayIdx()).y;
  let ajustesTab = 'turno';
  let installPrompt = null;

  const NOTE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h10l4 4v12H5z"/><path d="M8 12h8M8 16h5"/></svg>';
  const ARROW_L = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';

  function dayMarks(i) {
    return (overrideOf(i) !== undefined ? '<i class="mark" title="Cambio de un día"></i>' : '') +
           (noteOf(i) ? '<i class="nmark" title="Tiene nota"></i>' : '');
  }
  function dayLabel(i) {
    const t = tagsFor(i);
    return `${fmtLongDate(i)}${t.length ? ': ' + dayName(t) : ''}${overrideOf(i) !== undefined ? ' (cambio de un día)' : ''}${noteOf(i) ? '. Nota: ' + noteOf(i) : ''}`;
  }

  /** Notas de un intervalo, a la vista. */
  function notesListHTML(a, b, title) {
    const t = todayIdx();
    let rows = '';
    for (let i = a; i < b; i++) {
      const note = noteOf(i);
      if (!note) continue;
      const p = partsOf(i);
      rows += `<button class="note-row${i === t ? ' is-today' : ''}" data-action="day" data-idx="${i}">
        <span class="when">${WD_SHORT[p.wd]}<b class="num">${p.d}</b>${MONTHS_SHORT[p.m]}</span>
        <span class="txt">${esc(note)}</span>
      </button>`;
    }
    if (!rows) return '';
    return `<div class="panel"><h2 class="label">${esc(title)}</h2><div class="notes-list">${rows}</div></div>`;
  }

  function weekHTML(t) {
    const mon = t - partsOf(t).wd;
    let html = '';
    for (let i = mon; i < mon + 7; i++) {
      const q = partsOf(i);
      html += `<button class="wday${i === t ? ' is-today' : ''}" data-action="day" data-idx="${i}" aria-label="${esc(dayLabel(i))}">
        ${dayMarks(i)}
        <span class="wday-n">${WD_INIT[q.wd]}</span>
        <span class="wday-d num">${q.d}</span>
        ${chips(tagsFor(i), '', true)}
      </button>`;
    }
    return `<div class="week">${html}</div>`;
  }

  function monthGridHTML(y, m, opts = {}) {
    const first = monthStartIdx(y, m), next = monthStartIdx(y, m + 1);
    const t = todayIdx();
    let cells = WD_INIT.map((d) => `<div class="cal-h">${d}</div>`).join('');
    for (let k = 0; k < partsOf(first).wd; k++) cells += '<div class="mday is-other" aria-hidden="true"></div>';
    for (let i = first; i < next; i++) {
      const tags = tagsFor(i);
      const c = tags[0];
      const bg = c ? `background:${rgba(c.color, 0.16)};border-color:${rgba(c.color, 0.38)}` : '';
      const cls = (i === t ? ' is-today' : '') + (opts.dimPast && i < t ? ' is-past' : '');
      cells += `<button class="mday${cls}" style="${bg}" data-action="day" data-idx="${i}" aria-label="${esc(dayLabel(i))}">
        ${dayMarks(i)}
        <span class="mday-d num">${partsOf(i).d}</span>
        ${chips(tags)}
      </button>`;
    }
    return `<div class="cal${opts.compact ? ' compact' : ''}">${cells}</div>`;
  }

  function statHours(mm, label) {
    const pct = mm.total ? Math.min(100, (mm.worked / mm.total) * 100) : 0;
    return `<div class="stat-value num">${durHTML(mm.worked)}</div>
      <div class="stat-sub">trabajadas de <span class="num">${esc(fmtDur(mm.total))}</span> ${label}</div>
      <div class="bar" aria-hidden="true"><span style="width:${pct.toFixed(1)}%"></span></div>`;
  }

  function renderHoy() {
    const t = todayIdx();
    const p = partsOf(t);
    const off = nextDayOff(t);
    const offHTML = off === null
      ? `<div class="stat-value">—</div><div class="stat-sub">${state.pattern.cycle.length ? 'Ninguno en el próximo año' : 'Sin turno fijo configurado'}</div>`
      : `<div class="stat-value">${esc(cap(WD_SHORT[partsOf(off).wd]))} <span class="num">${partsOf(off).d}</span> <small>${MONTHS_SHORT[partsOf(off).m]}</small></div>
         <div class="stat-sub">${off - t === 1 ? 'Mañana' : `En <span class="num">${off - t}</span> días`} · ${esc(dayName(tagsFor(off)))}</div>`;
    const range = state.appearance.hoyRange;
    const setup = state.pattern.cycle.length ? '' :
      `<div class="notice"><span>Configura tu turno fijo para rellenar el calendario.</span><button class="btn" data-action="goto-turno">Configurar</button></div>`;
    let carLine = '';
    if (carReady() && isWorkDay(t)) {
      const trip = carSim(t).trips.get(t);
      if (trip && !trip.skip) {
        carLine = `<div class="panel row-between" style="padding:12px 16px"><span class="muted">Coche hoy</span><button class="btn btn-ghost" data-action="nav" data-view="coche" style="min-height:30px;padding:0;color:var(--text)"><b>${esc(personName(trip.driver))}</b></button></div>`;
      }
    }
    const mon = t - p.wd;
    const notes = range === 'month'
      ? notesListHTML(monthStartIdx(p.y, p.m), monthStartIdx(p.y, p.m + 1), `Notas de ${MONTHS[p.m]}`)
      : notesListHTML(mon, mon + 7, 'Notas de la semana');

    $('#view-hoy').innerHTML = `
      ${cardHTML(t, { button: true })}
      ${setup}
      ${carLine}
      <div class="panel">
        <div class="row-between" style="margin-bottom:12px">
          <h2 class="label" style="margin:0">${range === 'month' ? esc(cap(MONTHS[p.m])) : 'Esta semana'}</h2>
          <div class="seg" role="group" aria-label="Mostrar semana o mes">
            <button data-action="hoy-range" data-id="week" aria-pressed="${range === 'week'}">Semana</button>
            <button data-action="hoy-range" data-id="month" aria-pressed="${range === 'month'}">Mes</button>
          </div>
        </div>
        ${range === 'month' ? monthGridHTML(p.y, p.m, { compact: true, dimPast: true }) : weekHTML(t)}
      </div>
      ${notes}
      <div class="grid-2">
        <div class="panel"><h2 class="label">Próximo libre</h2>${offHTML}</div>
        <div class="panel"><h2 class="label">Horas del mes</h2>${statHours(monthMinutes(p.y, p.m), `en ${MONTHS[p.m]}`)}</div>
      </div>
      <div class="panel"><h2 class="label">Horas del año</h2>${statHours(yearMinutes(p.y), `en <span class="num">${p.y}</span>`)}</div>`;
  }

  function legendHTML(first, next) {
    const counts = {};
    for (let i = first; i < next; i++) for (const tag of tagsFor(i)) counts[tag.id] = (counts[tag.id] || 0) + 1;
    return state.tags.map((tag) => `
      <div class="legend-row">
        ${chip(tag, 'chip-lg')}
        <div class="legend-name"><div>${esc(tag.name)}</div><div class="small muted num">${esc(scheduleText(tag))}</div></div>
        <div class="legend-count"><span class="num">${fmtNum(counts[tag.id] || 0)}</span> ${counts[tag.id] === 1 ? 'día' : 'días'}</div>
      </div>`).join('') || '<p class="muted small">No hay etiquetas.</p>';
  }

  function renderMes() {
    const { y, m } = monthView;
    const first = monthStartIdx(y, m), next = monthStartIdx(y, m + 1);
    let changes = 0, notes = 0;
    for (let i = first; i < next; i++) { if (overrideOf(i) !== undefined) changes++; if (noteOf(i)) notes++; }
    const mm = monthMinutes(y, m);
    $('#view-mes').innerHTML = `
      <div class="page-head">
        <div>
          <p class="kicker">Mes</p>
          <h1 class="page-title">${MONTHS[m]} <button class="year-link num" data-action="goto-year" data-y="${y}" aria-label="Ver el año ${y}">${y}</button></h1>
        </div>
        <div class="nav-btns">
          <button class="btn" data-action="month-today">Hoy</button>
          <button class="btn btn-icon" data-action="month-prev" aria-label="Mes anterior">${ARROW_L}</button>
          <button class="btn btn-icon" data-action="month-next" aria-label="Mes siguiente">${ARROW_R}</button>
        </div>
      </div>
      ${monthGridHTML(y, m)}
      ${notesListHTML(first, next, `Notas de ${MONTHS[m]}`)}
      <div class="panel">
        <div class="kv">
          <div class="kv-item"><div class="k">Previstas</div><div class="v num">${durHTML(mm.total)}</div></div>
          <div class="kv-item"><div class="k">Trabajadas</div><div class="v num">${durHTML(mm.worked)}</div></div>
          <div class="kv-item"><div class="k">Cambios · notas</div><div class="v num">${changes} · ${notes}</div></div>
        </div>
      </div>
      <div class="panel"><h2 class="label">Leyenda</h2>${legendHTML(first, next)}</div>
      <p class="hint">Toca un día para sustituir su jornada, poner dos o escribir una nota. Un punto indica un cambio; una raya, una nota.</p>`;
  }

  function miniMonthHTML(y, m) {
    const first = monthStartIdx(y, m), next = monthStartIdx(y, m + 1);
    const t = todayIdx();
    const p = partsOf(t);
    let cells = '';
    for (let k = 0; k < partsOf(first).wd; k++) cells += '<span class="mini-blank"></span>';
    for (let i = first; i < next; i++) {
      const tags = tagsFor(i);
      let style = '';
      if (tags.length === 1) style = `background:${tags[0].color};color:${inkOn(tags[0].color)}`;
      else if (tags.length > 1) style = `background:linear-gradient(135deg,${tags[0].color} 50%,${tags[1].color} 50%);color:${inkOn(tags[0].color)}`;
      cells += `<button class="mini-d${i === t ? ' is-today' : ''}" style="${style}" data-action="day" data-idx="${i}" aria-label="${esc(dayLabel(i))}">${partsOf(i).d}</button>`;
    }
    const isCur = p.y === y && p.m === m;
    return `<div class="mini">
      <button class="mini-title${isCur ? ' is-current' : ''}" data-action="goto-month" data-y="${y}" data-m="${m}">${MONTHS[m]}</button>
      <div class="mini-grid">${cells}</div>
    </div>`;
  }

  function renderAno() {
    const y = yearView;
    const first = monthStartIdx(y, 0), next = monthStartIdx(y + 1, 0);
    const ym = yearMinutes(y);
    let months = '';
    for (let m = 0; m < 12; m++) months += miniMonthHTML(y, m);
    $('#view-ano').innerHTML = `
      <div class="page-head">
        <div><p class="kicker">Año</p><h1 class="page-title num">${y}</h1></div>
        <div class="nav-btns">
          <button class="btn" data-action="year-today">Este año</button>
          <button class="btn btn-icon" data-action="year-prev" aria-label="Año anterior">${ARROW_L}</button>
          <button class="btn btn-icon" data-action="year-next" aria-label="Año siguiente">${ARROW_R}</button>
        </div>
      </div>
      <div class="year">${months}</div>
      <div class="panel">
        <div class="kv">
          <div class="kv-item"><div class="k">Previstas</div><div class="v num">${durHTML(ym.total)}</div></div>
          <div class="kv-item"><div class="k">Trabajadas</div><div class="v num">${durHTML(ym.worked)}</div></div>
          <div class="kv-item"><div class="k">Días</div><div class="v num">${next - first}</div></div>
        </div>
      </div>
      <div class="panel"><h2 class="label">Días por etiqueta en ${y}</h2>${legendHTML(first, next)}</div>
      <p class="hint">Toca un mes para verlo entero o un día para cambiarlo.</p>`;
  }

  /* ----- Días especiales ----- */

  function renderDias() {
    const y = diasYear;
    const sp = state.special;
    const cats = sp.cats.map((cat) => {
      const u = catUsage(cat, y);
      const pct = cat.total ? Math.min(100, (u.used / cat.total) * 100) : (u.used ? 100 : 0);
      const wantsLink = sp.link && !u.linked;
      const foot = u.linked
        ? `<span class="linked">${chip(u.linked)} Se descuenta del calendario</span>`
        : `<span class="stepper">
             <button class="btn" data-action="cat-minus" data-id="${esc(cat.id)}" aria-label="Quitar un día usado">−</button>
             <span class="num">${u.used}</span>
             <button class="btn" data-action="cat-plus" data-id="${esc(cat.id)}" aria-label="Añadir un día usado">+</button>
           </span>
           ${wantsLink ? `<button class="btn btn-ghost" data-action="cat-make-tag" data-id="${esc(cat.id)}">Crear etiqueta «${esc(cat.name)}»</button>` : ''}`;
      const meta = u.linked
        ? `<span class="num">${u.used}</span> marcados en el calendario (<span class="num">${u.past}</span> disfrutados, <span class="num">${u.future}</span> previstos)`
        : `<span class="num">${u.used}</span> usados (contados a mano)`;
      return `<div class="panel">
        <div class="cat-head">
          <button class="cat-name" data-action="cat-edit" data-id="${esc(cat.id)}">${esc(cat.name)}</button>
          <div class="cat-left num${u.left < 0 ? ' over' : ''}">${u.left}<small> de ${cat.total}</small></div>
        </div>
        <div class="cat-meta">${meta}${u.left < 0 ? ` · <b style="color:var(--danger)">te pasas en ${-u.left}</b>` : ''}</div>
        <div class="bar" aria-hidden="true"><span style="width:${pct.toFixed(1)}%"></span></div>
        <div class="cat-foot">${foot}</div>
      </div>`;
    }).join('');

    $('#view-dias').innerHTML = `
      <div class="page-head">
        <div><p class="kicker">Permisos y vacaciones</p><h1 class="page-title">Días <span class="num">${y}</span></h1></div>
        <div class="nav-btns">
          <button class="btn btn-icon" data-action="dias-prev" aria-label="Año anterior">${ARROW_L}</button>
          <button class="btn btn-icon" data-action="dias-next" aria-label="Año siguiente">${ARROW_R}</button>
        </div>
      </div>
      <div class="panel">
        <label class="switch" style="margin-top:0"><span><b>Asociar con el calendario</b><br><span class="small muted">Las categorías con el mismo nombre que una etiqueta se descuentan solas al marcar esos días.</span></span>
          <input type="checkbox" id="specialLink" ${sp.link ? 'checked' : ''}></label>
      </div>
      ${cats || '<p class="hint">No hay categorías.</p>'}
      <div class="btn-row"><button class="btn" data-action="cat-new">Añadir categoría</button></div>
      <p class="hint">Los totales son los días que te corresponden cada año; tócalos para cambiarlos. Revisa que coincidan con lo que te reconoce tu unidad.</p>`;
  }

  function openCatSheet(id) {
    const cat = id ? catById(id) : { id: null, name: '', total: 0 };
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${id ? 'Editar categoría' : 'Nueva categoría'}</h2>
      <form id="catForm" novalidate>
        <label class="field"><span>Nombre (igual que la etiqueta del calendario para asociarla)</span>
          <input class="input" name="name" maxlength="40" required value="${esc(cat.name)}" placeholder="Asuntos particulares" autocomplete="off"></label>
        <label class="field"><span>Días al año</span>
          <input class="input num" name="total" type="number" inputmode="numeric" min="0" max="366" step="1" value="${cat.total}"></label>
        <p class="error" id="catError" role="alert"></p>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Guardar</button>
          <button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
          ${id ? '<button type="button" class="btn btn-danger" data-action="cat-delete" style="margin-left:auto">Borrar</button>' : ''}
        </div>
      </form>`, { type: 'cat', id });
  }

  function saveCat(form) {
    const name = form.name.value.trim().slice(0, 40);
    const total = Math.round(Number(form.total.value));
    if (!name) { $('#catError').textContent = 'Escribe un nombre.'; return; }
    if (!Number.isFinite(total) || total < 0 || total > 366) { $('#catError').textContent = 'Indica un número de días entre 0 y 366.'; return; }
    const id = sheetCtx && sheetCtx.id;
    if (id) Object.assign(catById(id), { name, total });
    else state.special.cats.push({ id: 'c-' + uid(), name, total });
    save(); closeSheet(); render();
    toast(id ? 'Categoría guardada' : 'Categoría creada');
  }

  /* ----- Coche compartido ----- */

  function renderCoche() {
    const car = state.car;
    if (!carReady()) {
      $('#view-coche').innerHTML = `
        <div class="page-head"><div><p class="kicker">Coche compartido</p><h1 class="page-title">Coche</h1></div></div>
        <div class="panel">
          <p style="margin-top:0">Lleva la cuenta de quién se lleva el coche en cada turno.</p>
          <p class="hint">Cada día de trabajo (con horario en tu calendario) conduce el siguiente de la lista. Si alguien falla, marcas quién se llevó el coche y eliges entre cambiar la cadencia para que devuelva el viaje o seguir igual y anotar que lo debe.</p>
          <div class="btn-row"><button class="btn btn-primary" data-action="car-setup">Configurar el grupo</button></div>
        </div>`;
      return;
    }
    const t = todayIdx();
    const sim = carSim(t + 120);
    const days = [...sim.trips.keys()];
    const past = days.filter((i) => i < t).slice(-4);
    const next = days.filter((i) => i >= t).slice(0, 10);
    const nextTrip = days.find((i) => i >= t && !sim.trips.get(i).skip);
    let hero = '<p class="muted" style="margin:0">No hay días de trabajo próximos en el calendario.</p>';
    if (nextTrip !== undefined) {
      const tr = sim.trips.get(nextTrip);
      hero = `<p class="kicker">${nextTrip === t ? 'Hoy conduce' : `Próximo viaje · ${esc(fmtShort(nextTrip))}`}</p>
        <div class="driver-big">${esc(personName(tr.driver))}</div>
        ${tr.repayTo && !tr.failed ? `<p class="hint" style="margin-top:6px">Devuelve el viaje a ${esc(personName(tr.repayTo))}.</p>` : ''}`;
    }
    const row = (i) => {
      const tr = sim.trips.get(i);
      let who, st = '';
      if (tr.skip) { who = '<span class="muted">Sin coche compartido</span>'; }
      else {
        who = esc(personName(tr.driver));
        if (tr.failed) st = `<span class="st warn">Falló ${esc(personName(tr.failed))} · ${tr.mode === 'auto' ? 'devolverá el viaje' : 'debe un viaje'}</span>`;
        else if (tr.repayTo) st = `<span class="st">Devuelve el viaje a ${esc(personName(tr.repayTo))}</span>`;
      }
      const p = partsOf(i);
      return `<button class="trip${i === t ? ' is-today' : ''}${i < t ? ' is-past' : ''}" data-action="trip" data-idx="${i}">
        <span class="d">${WD_SHORT[p.wd]} <b class="num">${p.d}</b> ${MONTHS_SHORT[p.m]}</span>
        ${chips(tagsFor(i))}
        <span class="who">${who}${st}</span>
      </button>`;
    };
    const debts = sim.debts.filter((d) => !d.settled);
    const debtHTML = debts.length || sim.pending.length
      ? debts.map((d) => `<div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--line)">
            <span><b>${esc(personName(d.debtor))}</b> debe un viaje a <b>${esc(personName(d.creditor))}</b><br><span class="small muted">Falló el ${esc(fmtShort(d.from))}</span></span>
            <button class="btn" data-action="car-settle" data-key="${d.key}">Saldado</button>
          </div>`).join('') +
        sim.pending.map((d) => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(personName(d.debtor))}</b> devolverá el viaje a <b>${esc(personName(d.creditor))}</b> en su próximo turno</div>`).join('')
      : '<p class="muted small" style="margin:0">No hay viajes pendientes.</p>';
    const counts = {};
    for (const [i, tr] of sim.trips) if (i <= t && !tr.skip) counts[tr.driver] = (counts[tr.driver] || 0) + 1;
    const countHTML = car.people.map((p) => `<div class="count-row"><span>${esc(p.name)}</span><b class="num">${counts[p.id] || 0}</b></div>`).join('');

    $('#view-coche').innerHTML = `
      <div class="page-head"><div><p class="kicker">Coche compartido</p><h1 class="page-title">Coche</h1></div>
        <div class="nav-btns"><button class="btn" data-action="car-setup">Editar grupo</button></div></div>
      <div class="panel">${hero}</div>
      <div class="panel">
        <h2 class="label">Viajes</h2>
        ${past.map(row).join('')}${next.map(row).join('') || '<p class="muted small">Sin viajes próximos.</p>'}
        <p class="hint">Toca un viaje para marcar que alguien falló o que ese día no se compartió coche.</p>
      </div>
      <div class="panel"><h2 class="label">Viajes debidos</h2>${debtHTML}</div>
      <div class="panel"><h2 class="label">Viajes hechos desde el ${esc(fmtShort(idxOf(car.start)))}</h2>${countHTML}</div>`;
  }

  function openCarSetup(names) {
    const car = state.car;
    const list = names || (car.people.length ? car.people.map((p) => p.name) : ['', '']);
    const rows = list.map((n, k) => `<div class="person-row">
        <span class="n num">${k + 1}</span>
        <input class="input" name="person" maxlength="24" value="${esc(n)}" placeholder="${['Pedro', 'Antonio', 'Juan', 'Luis'][k] || 'Nombre'}" autocomplete="off">
        <button type="button" class="btn btn-icon" data-action="car-del-person" data-pos="${k}" aria-label="Quitar persona ${k + 1}">×</button>
      </div>`).join('');
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Grupo del coche</h2>
      <form id="carForm" novalidate>
        <p class="hint" style="margin-top:6px">En el orden en que se turnan el coche. El primero conduce el primer día de trabajo a partir de la fecha de inicio.</p>
        <div class="people" style="margin-top:12px">${rows}</div>
        <div class="btn-row" style="margin-top:8px">${list.length < 8 ? '<button type="button" class="btn" data-action="car-add-person">Añadir persona</button>' : ''}</div>
        <label class="field"><span>Primer día de la cadencia</span>
          <input class="input" type="date" name="start" value="${esc(car.start || todayKey())}"></label>
        <p class="error" id="carError" role="alert"></p>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Guardar</button>
          <button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
          ${car.people.length ? '<button type="button" class="btn btn-danger" data-action="car-reset" style="margin-left:auto">Borrar grupo</button>' : ''}
        </div>
      </form>`, { type: 'car' });
  }
  const carFormNames = () => [...document.querySelectorAll('#carForm [name="person"]')].map((x) => x.value);

  function saveCar(form) {
    const names = carFormNames().map((n) => n.trim().slice(0, 24)).filter(Boolean);
    if (names.length < 2) { $('#carError').textContent = 'Hacen falta al menos dos personas.'; return; }
    const lower = names.map(normName);
    if (new Set(lower).size !== lower.length) { $('#carError').textContent = 'Hay nombres repetidos.'; return; }
    if (!isValidKey(form.start.value)) { $('#carError').textContent = 'Elige el primer día.'; return; }
    const old = state.car.people;
    // Se conservan los identificadores de las personas que siguen (por nombre).
    const people = names.map((name) => {
      const prev = old.find((p) => normName(p.name) === normName(name));
      return { id: prev ? prev.id : 'p-' + uid(), name };
    });
    const ids = new Set(people.map((p) => p.id));
    for (const [k, ev] of Object.entries(state.car.events)) if (ev.type === 'fail' && !ids.has(ev.actual)) delete state.car.events[k];
    state.car.people = people;
    state.car.start = form.start.value;
    save(); closeSheet(); render();
    toast('Grupo guardado');
  }

  function openTripSheet(i, step, actual) {
    const sim = carSim(i);
    const tr = sim.trips.get(i);
    if (!tr) return;
    const key = keyOfIdx(i);
    const ev = state.car.events[key];
    const title = `<h2 class="sheet-title" id="sheetTitle">${esc(fmtLongDate(i))}</h2>`;
    let body = '';
    if (tr.skip) {
      body = `<p class="sheet-sub">Ese día no se compartió coche.</p>
        <div class="btn-row"><button class="btn btn-primary" data-action="trip-clear">Quitar la marca</button><button class="btn btn-ghost" data-action="close-sheet">Cerrar</button></div>`;
    } else if (tr.failed) {
      body = `<p class="sheet-sub">Le tocaba a ${esc(personName(tr.failed))}, que falló. Se llevó el coche ${esc(personName(tr.driver))}.</p>
        <p class="hint">${tr.mode === 'auto' ? `Cadencia cambiada: ${esc(personName(tr.failed))} conducirá en el próximo turno de ${esc(personName(tr.driver))}.` : `Anotado: ${esc(personName(tr.failed))} debe un viaje a ${esc(personName(tr.driver))}.`}</p>
        <div class="btn-row"><button class="btn btn-primary" data-action="trip-clear">Quitar la marca</button><button class="btn btn-ghost" data-action="close-sheet">Cerrar</button></div>`;
    } else if (step === 'who') {
      const others = state.car.people.filter((p) => p.id !== tr.planned);
      body = `<p class="sheet-sub">Falló ${esc(personName(tr.planned))}. ¿Quién se llevó el coche?</p>
        ${others.map((p) => `<button class="opt" data-action="trip-who" data-id="${esc(p.id)}"><b>${esc(p.name)}</b></button>`).join('')}
        <div class="btn-row"><button class="btn btn-ghost" data-action="trip-back">Atrás</button></div>`;
    } else if (step === 'mode') {
      const f = esc(personName(tr.planned)), a = esc(personName(actual));
      body = `<p class="sheet-sub">${a} se llevó el coche en lugar de ${f}. ${f} tiene que devolver el viaje.</p>
        <button class="opt" data-action="trip-mode" data-mode="auto"><b>Cambiar la cadencia</b><span>${f} conducirá en el próximo turno de ${a}, y después todo sigue como siempre.</span></button>
        <button class="opt" data-action="trip-mode" data-mode="note"><b>Seguir con la cadencia normal</b><span>Se anota que ${f} debe un viaje a ${a}; lo marcarás como saldado cuando lo devuelva.</span></button>
        <div class="btn-row"><button class="btn btn-ghost" data-action="trip-back">Atrás</button></div>`;
    } else {
      body = `<p class="sheet-sub">Le toca a <b>${esc(personName(tr.planned))}</b>${tr.repayTo ? ` (devuelve el viaje a ${esc(personName(tr.repayTo))})` : ''}.</p>
        <button class="opt" data-action="trip-fail"><b>Falló ${esc(personName(tr.planned))}</b><span>Marcar quién se llevó el coche.</span></button>
        <button class="opt" data-action="trip-skip"><b>No se compartió coche</b><span>Ese día no cuenta y la cadencia no avanza.</span></button>
        <div class="btn-row"><button class="btn btn-ghost" data-action="close-sheet">Cerrar</button></div>`;
    }
    void ev;
    const wasOpen = !$('#sheet').hidden && sheetCtx && sheetCtx.type === 'trip';
    if (wasOpen) {
      $('#sheetBody').innerHTML = '<div class="sheet-grip"></div>' + title + body;
      sheetCtx = { type: 'trip', idx: i, step, actual };
    } else {
      openSheet(title + body, { type: 'trip', idx: i, step, actual });
    }
  }

  function setCarEvent(i, ev) {
    const key = keyOfIdx(i);
    const prev = state.car.events[key];
    if (ev) state.car.events[key] = ev; else delete state.car.events[key];
    save(); closeSheet(); render();
    toast(ev ? 'Viaje marcado' : 'Marca quitada', {
      label: 'Deshacer',
      fn: () => { if (prev) state.car.events[key] = prev; else delete state.car.events[key]; save(); render(); }
    });
  }

  /* ----- Ajustes (turno, apariencia y datos) ----- */

  function turnoHTML() {
    const c = state.pattern.cycle;
    const cycle = c.length
      ? c.map((ids, k) => {
          const tags = ids.map(tagById).filter(Boolean);
          return `<button class="cycle-item" data-action="cycle-edit" data-pos="${k}" aria-label="Día ${k + 1} del ciclo: ${esc(dayName(tags))}">
            ${chips(tags, 'chip-lg', true)}<span class="pos num">${k + 1}</span></button>`;
        }).join('')
      : '<span class="cycle-empty">El ciclo está vacío. Añade etiquetas en orden.</span>';
    const add = state.tags.map((tag) => `<button class="add-tag" data-action="cycle-add" data-id="${esc(tag.id)}">${chip(tag)}${esc(tag.name)}</button>`).join('');
    const t = todayIdx();
    let strip = '';
    if (c.length) {
      for (let i = t; i < t + 14; i++) {
        const q = partsOf(i);
        strip += `<div class="strip-day"><span>${WD_INIT[q.wd]} <span class="num">${q.d}</span></span>${chips(patternIds(i).map(tagById).filter(Boolean), '', true)}</div>`;
      }
    }
    const tags = state.tags.map((tag) => `
      <button class="tag-row" data-action="tag-edit" data-id="${esc(tag.id)}">
        ${chip(tag, 'chip-lg')}
        <div class="info"><div>${esc(tag.name)}</div><div class="num">${esc(scheduleText(tag))}${endsNextDay(tag) && shiftMin(tag) < 1440 ? ' · termina al día siguiente' : ''}</div></div>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </button>`).join('');
    return `
      <div class="panel">
        <h2 class="label">Turno fijo</h2>
        <div class="cycle">${cycle}</div>
        <p class="hint">${c.length ? `Ciclo de <span class="num">${c.length}</span> ${c.length === 1 ? 'día' : 'días'}. Toca un día del ciclo para cambiarlo, ponerle dos jornadas o quitarlo.` : ''}</p>
        <div class="field"><span>Añadir al final del ciclo</span><div class="add-tags">${add}</div></div>
        <div class="btn-row">
          ${c.length ? '<button class="btn" data-action="cycle-pop">Quitar el último</button><button class="btn btn-ghost" data-action="cycle-clear">Vaciar</button>'
                     : '<button class="btn" data-action="cycle-example">Usar ejemplo: M M T T N N L L L L</button>'}
        </div>
        <label class="field"><span>Primer día del ciclo</span>
          <input class="input" type="date" id="patternStart" value="${esc(state.pattern.start)}" required>
        </label>
      </div>
      ${c.length ? `<div class="panel"><h2 class="label">Próximos 14 días según el turno fijo</h2><div class="strip">${strip}</div></div>` : ''}
      <div class="panel">
        <div class="row-between"><h2 class="label" style="margin:0">Etiquetas</h2><button class="btn" data-action="tag-new">Nueva etiqueta</button></div>
        <div style="margin-top:8px">${tags || '<p class="muted small">No hay etiquetas.</p>'}</div>
      </div>`;
  }

  function aparienciaHTML() {
    const ap = state.appearance;
    const t = todayIdx();
    const swatches = GROUPS.map((g) => `
      <h3 class="group-name">${g}</h3>
      <div class="swatches">${CARD_COLORS.filter((c) => c.group === g).map((c) => `
        <button class="swatch" data-action="set-card" data-id="${c.id}" aria-pressed="${ap.card === c.id}">
          <span class="swatch-dot" style="background:linear-gradient(135deg,${c.from},${c.to})"><i style="background:${c.accent}"></i></span>
          ${esc(c.name)}
        </button>`).join('')}</div>`).join('');
    const themes = THEMES.map((th) => `<button data-action="set-theme" data-id="${th.id}" aria-pressed="${ap.theme === th.id}">${th.name}</button>`).join('');
    return `
      <div id="previewCard">${cardHTML(t)}</div>
      <div class="panel">
        <label class="field" style="margin-top:0"><span>Nombre grabado en la tarjeta</span>
          <input class="input" id="userName" type="text" maxlength="28" autocomplete="off" placeholder="Á. García" value="${esc(ap.name)}">
        </label>
      </div>
      <div class="panel">
        <h2 class="label">Tema</h2>
        <div class="seg full" role="group" aria-label="Tema">${themes}</div>
        <p class="hint">Pure noir usa negro puro: en pantallas OLED ahorra batería.</p>
      </div>
      <div class="panel"><h2 class="label">Color de la tarjeta</h2>${swatches}</div>`;
  }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function installHTML() {
    if (isStandalone()) return '<p class="muted" style="margin:0">Tau ya está instalada en este dispositivo.</p>';
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (installPrompt) return '<button class="btn btn-primary" data-action="install">Instalar Tau</button><p class="hint">Se añade como una app más, con su icono, y funciona sin conexión.</p>';
    if (ios) return '<p style="margin:0">En iPhone o iPad: abre esta página en <b>Safari</b>, toca <b>Compartir</b> (el cuadrado con la flecha) y elige <b>Añadir a pantalla de inicio</b>.</p>';
    if (/Android/.test(ua)) return '<p style="margin:0">En Android: abre esta página en <b>Chrome</b>, toca el menú <b>⋮</b> y elige <b>Instalar aplicación</b> (o «Añadir a pantalla de inicio»).</p>';
    return '<p style="margin:0">En el ordenador: abre esta página en <b>Chrome</b> o <b>Edge</b> y pulsa el icono de instalar a la derecha de la barra de direcciones (o menú → <b>Instalar Tau</b>).</p>';
  }

  function datosHTML() {
    const last = state.lastBackup
      ? new Date(state.lastBackup).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      : 'Nunca';
    const offline = 'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'Disponible sin conexión.' : 'Preparando el modo sin conexión…';
    return `
      <div class="panel"><h2 class="label">Instalar la app</h2>${installHTML()}</div>
      <div class="panel">
        <h2 class="label">Copia de seguridad</h2>
        <div class="row-between"><span>Última copia</span><span class="muted num" id="lastBackup">${esc(last)}</span></div>
        <div class="btn-row">
          <button class="btn btn-primary" data-action="export">Exportar copia</button>
          <button class="btn" data-action="import">Importar copia</button>
        </div>
        <p class="hint">Los datos se guardan solo en este dispositivo y nunca salen de él. Exporta una copia (archivo JSON) para conservarlos o pasarlos a otro móvil. Importar una copia sustituye todos los datos actuales.</p>
        <p class="warn-hint">La copia no va cifrada: guárdala en un sitio de confianza y no la compartas.</p>
      </div>
      <div class="panel">
        <h2 class="label">Aviso legal</h2>
        <div class="legal">
          <p>Tau es una herramienta personal y orientativa, de uso privado. No es una aplicación oficial ni está vinculada a la Policía Nacional, a la Guardia Civil ni a ningún organismo público.</p>
          <p>No sustituye al cuadrante oficial ni a los cómputos de horas, vacaciones y permisos de tu unidad. Se ofrece tal cual, sin garantía de ningún tipo.</p>
          <p>No anotes información operativa ni datos de terceros. Los datos se guardan solo en este dispositivo y la app no se conecta a ningún servidor.</p>
          <p>Tipografía Plus Jakarta Sans, con licencia SIL Open Font License 1.1.</p>
        </div>
      </div>
      <div class="panel">
        <h2 class="label">Borrar</h2>
        <button class="btn btn-danger" data-action="wipe">Borrar todos los datos</button>
      </div>
      <div class="about"><span class="logo">Tau</span><br>Versión ${APP_VERSION} · ${offline}</div>`;
  }

  function renderAjustes() {
    const tabs = [['turno', 'Turno'], ['apariencia', 'Apariencia'], ['datos', 'Datos']];
    const body = ajustesTab === 'apariencia' ? aparienciaHTML() : ajustesTab === 'datos' ? datosHTML() : turnoHTML();
    $('#view-ajustes').innerHTML = `
      <div class="page-head"><div><p class="kicker">Configuración</p><h1 class="page-title">Ajustes</h1></div></div>
      <div class="seg full" role="group" aria-label="Apartado de ajustes">
        ${tabs.map(([id, name]) => `<button data-action="ajustes-tab" data-id="${id}" aria-pressed="${ajustesTab === id}">${name}</button>`).join('')}
      </div>
      ${body}`;
  }

  function render() {
    applyTheme();
    const p = partsOf(todayIdx());
    $('#topDate').textContent = `${WD_SHORT[p.wd]} ${p.d} ${MONTHS_SHORT[p.m]}`;
    if (current === 'hoy') renderHoy();
    else if (current === 'mes') renderMes();
    else if (current === 'ano') renderAno();
    else if (current === 'dias') renderDias();
    else if (current === 'coche') renderCoche();
    else renderAjustes();
  }

  function show(view, push = true) {
    if (view === 'turno') { ajustesTab = 'turno'; view = 'ajustes'; }
    if (!VIEWS[view]) view = 'hoy';
    current = view;
    for (const v of Object.keys(VIEWS)) $('#view-' + v).hidden = v !== view;
    document.querySelectorAll('.tab').forEach((b) => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (push && location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
    render();
    window.scrollTo(0, 0);
  }

  function applyTheme() {
    const ap = state.appearance;
    const th = THEMES.find((x) => x.id === ap.theme) || THEMES[1];
    const col = colorById(ap.card);
    const root = document.documentElement;
    root.dataset.theme = th.id;
    root.style.setProperty('--tint', rgba(col.from, th.tint));
    root.style.setProperty('--accent', col.accent);
    root.style.setProperty('--on-accent', inkOn(col.accent));
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', th.meta);
  }

  /* ================= Hoja inferior, confirmación y avisos ================= */

  let sheetCtx = null, lastFocus = null;
  function openSheet(html, ctx) {
    sheetCtx = ctx || null;
    lastFocus = document.activeElement;
    $('#sheetBody').innerHTML = '<div class="sheet-grip"></div>' + html;
    const sheet = $('#sheet');
    sheet.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('open')));
  }
  function closeSheet() {
    const sheet = $('#sheet');
    if (sheet.hidden) return;
    sheet.classList.remove('open');
    sheetCtx = null;
    setTimeout(() => { if (!sheet.classList.contains('open')) sheet.hidden = true; }, 230);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  function confirmDialog({ title, text, ok = 'Aceptar', cancel = 'Cancelar', danger = false, alertOnly = false }) {
    return new Promise((resolve) => {
      const modal = $('#modal'), okB = $('#modalOk'), cancelB = $('#modalCancel');
      $('#modalTitle').textContent = title;
      $('#modalText').textContent = text || '';
      okB.textContent = ok;
      okB.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
      cancelB.textContent = cancel;
      cancelB.hidden = alertOnly;
      modal.hidden = false;
      const prev = document.activeElement;
      const done = (v) => {
        modal.hidden = true;
        okB.onclick = cancelB.onclick = null;
        document.removeEventListener('keydown', onKey, true);
        if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
        resolve(v);
      };
      const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
      okB.onclick = () => done(true);
      cancelB.onclick = () => done(false);
      document.addEventListener('keydown', onKey, true);
      (alertOnly ? okB : cancelB).focus();
    });
  }

  let toastTimer = null;
  function toast(text, action) {
    const el = $('#toast'), btn = $('#toastAction');
    $('#toastText').textContent = text;
    if (action) {
      btn.textContent = action.label;
      btn.hidden = false;
      btn.onclick = () => { el.hidden = true; clearTimeout(toastTimer); action.fn(); };
    } else {
      btn.hidden = true;
      btn.onclick = null;
    }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, action ? 6000 : 3200);
  }

  /* ================= Selector de jornadas (día y ciclo) ================= */

  function choicesHTML(sel) {
    return `<div class="choice-grid">${state.tags.map((tag) => {
      const k = sel.indexOf(tag.id);
      return `<button class="choice" data-action="pick" data-id="${esc(tag.id)}" aria-pressed="${k >= 0}">
        ${chip(tag, 'chip-lg')}
        <div class="info"><div>${esc(tag.name)}</div><div class="num">${esc(!hasSchedule(tag) ? 'Sin horario' : shiftMin(tag) === 1440 ? `${tag.start} · 24 h` : `${tag.start} – ${tag.end}`)}</div></div>
        ${k >= 0 && sel.length > 1 ? `<span class="order">${k + 1}</span>` : ''}
      </button>`;
    }).join('')}</div>`;
  }
  function refreshPicks() {
    const grid = $('#sheetBody .choice-grid');
    if (!grid || !sheetCtx) return;
    grid.outerHTML = choicesHTML(sheetCtx.sel);
    const err = $('#pickError');
    if (err) err.textContent = '';
  }
  function togglePick(id) {
    const sel = sheetCtx.sel;
    const k = sel.indexOf(id);
    if (k >= 0) sel.splice(k, 1);
    else if (sel.length < MAX_PER_DAY) sel.push(id);
    else sel[MAX_PER_DAY - 1] = id;
    refreshPicks();
  }

  /* ================= Cambios de un día y notas ================= */

  function openDaySheet(i) {
    const pTags = patternIds(i).map(tagById).filter(Boolean);
    const ov = overrideOf(i);
    const cur = idsFor(i);
    const quick = state.tags.map((tag) => `<button data-action="quick" data-id="${esc(tag.id)}" aria-pressed="${cur.length === 1 && cur[0] === tag.id}">${chip(tag)}${esc(tag.name)}</button>`).join('');
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${esc(fmtLongDate(i))}</h2>
      <p class="sheet-sub">Turno fijo: ${pTags.length ? esc(dayName(pTags)) : 'sin turno'}${ov !== undefined ? ` · <strong>Cambiado a ${esc(dayName(ov.map(tagById).filter(Boolean)))}</strong>` : ''}</p>
      <h3 class="label" style="margin:16px 0 0">Sustituir por</h3>
      <div class="quick">${quick}</div>
      ${ov !== undefined ? '<div class="btn-row" style="margin-top:10px"><button class="btn" data-action="day-reset">Volver al turno fijo</button></div>' : ''}
      <hr class="sep">
      <h3 class="label" style="margin:12px 0 0">Doble jornada y nota</h3>
      <p class="hint" style="margin-top:6px">Elige una jornada, o dos si ese día trabajas dos (por ejemplo, mañana y noche).</p>
      ${choicesHTML(cur.slice())}
      <p class="error" id="pickError" role="alert"></p>
      <label class="field" style="margin-top:6px"><span>Nota (opcional)</span>
        <textarea class="input" id="dayNote" maxlength="500" placeholder="Cambio con Martínez, curso a las 10:00…">${esc(noteOf(i))}</textarea>
      </label>
      <p class="warn-hint">No anotes información operativa ni datos de terceros.</p>
      <div class="btn-row">
        <button class="btn btn-primary" data-action="day-save">Guardar</button>
        <button class="btn btn-ghost" data-action="close-sheet">Cerrar</button>
      </div>`, { type: 'day', idx: i, sel: cur.slice() });
  }

  /** Guarda las jornadas y la nota de un día, con opción de deshacer. */
  function saveDay(i, sel, noteText) {
    const k = keyOfIdx(i);
    const prevOv = overrideOf(i);
    const prevNote = hasOwn(state.notes, k) ? state.notes[k] : undefined;
    const ids = sortIds(sel);
    const nextOv = sameIds(ids, patternIds(i)) || !ids.length ? undefined : ids;
    const note = (noteText || '').trim().slice(0, 500);
    const nextNote = note ? note : undefined;
    const ovSame = (prevOv === undefined && nextOv === undefined) || (prevOv && nextOv && sameIds(prevOv, nextOv));
    if (ovSame && prevNote === nextNote) { closeSheet(); return; }
    if (nextOv === undefined) delete state.overrides[k]; else state.overrides[k] = nextOv;
    if (nextNote === undefined) delete state.notes[k]; else state.notes[k] = nextNote;
    save();
    closeSheet();
    render();
    const p = partsOf(i);
    const what = ovSame ? 'nota guardada' : (nextOv === undefined ? 'vuelve al turno fijo' : dayName(nextOv.map(tagById)));
    toast(`${cap(WD_SHORT[p.wd])} ${p.d}: ${what}`, {
      label: 'Deshacer',
      fn: () => {
        if (prevOv === undefined) delete state.overrides[k]; else state.overrides[k] = prevOv;
        if (prevNote === undefined) delete state.notes[k]; else state.notes[k] = prevNote;
        save(); render(); toast('Cambio deshecho');
      }
    });
  }
  /** Para pruebas y depuración: pone las jornadas de un día sin pasar por la hoja. */
  function setDay(i, ids) { saveDay(i, ids === null ? patternIds(i).slice() : [].concat(ids), noteOf(i)); }

  /* ================= Ciclo ================= */

  function openCycleSheet(pos) {
    const ids = state.pattern.cycle[pos];
    if (!ids) return;
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Día ${pos + 1} del ciclo</h2>
      <p class="sheet-sub">Elige una jornada, o dos para un día con doble jornada.</p>
      ${choicesHTML(ids.slice())}
      <p class="error" id="pickError" role="alert"></p>
      <div class="btn-row">
        <button class="btn btn-primary" data-action="cycle-save">Guardar</button>
        <button class="btn btn-danger" data-action="cycle-remove">Quitar del ciclo</button>
        <button class="btn btn-ghost" data-action="close-sheet">Cerrar</button>
      </div>`, { type: 'cycle', pos, sel: ids.slice() });
  }

  /* ================= Etiquetas ================= */

  function openTagSheet(id) {
    const tag = id ? tagById(id) : { id: null, name: '', abbr: '', color: TAG_PALETTE[state.tags.length % TAG_PALETTE.length], start: '08:00', end: '15:00' };
    const sched = id ? hasSchedule(tag) : true;
    const is24 = sched && tag.start === tag.end;
    const palette = TAG_PALETTE.map((c) => `<button type="button" data-action="tag-color" data-color="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${c === tag.color}"></button>`).join('');
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${id ? 'Editar etiqueta' : 'Nueva etiqueta'}</h2>
      <form id="tagForm" novalidate>
        <div class="time-row">
          <label class="field"><span>Nombre</span><input class="input" name="name" maxlength="30" required value="${esc(tag.name)}" placeholder="Guardia" autocomplete="off"></label>
          <label class="field"><span>Abreviatura</span><input class="input" name="abbr" maxlength="3" required value="${esc(tag.abbr)}" placeholder="G" autocomplete="off"></label>
        </div>
        <div class="field"><span>Color</span>
          <div class="color-pick">${palette}<input type="color" name="color" value="${tag.color.toLowerCase()}" aria-label="Otro color"></div>
        </div>
        <label class="switch"><span>Con horario (cuenta horas de servicio)</span><input type="checkbox" name="sched" ${sched ? 'checked' : ''}></label>
        <label class="switch" id="row24"><span>Jornada especial de 24 h</span><input type="checkbox" name="h24" ${is24 ? 'checked' : ''}></label>
        <div class="time-row" id="timeRow">
          <label class="field"><span>Entrada</span><input class="input" type="time" name="start" value="${esc(tag.start || '08:00')}"></label>
          <label class="field" id="endField"><span>Salida</span><input class="input" type="time" name="end" value="${esc(tag.end || '15:00')}"></label>
        </div>
        <p class="hint num" id="durHint"></p>
        <p class="error" id="tagError" role="alert"></p>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Guardar</button>
          <button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
          ${id ? '<button type="button" class="btn btn-danger" data-action="tag-delete" style="margin-left:auto">Borrar</button>' : ''}
        </div>
      </form>`, { type: 'tag', id });
    updateDurHint();
  }

  function updateDurHint() {
    const f = $('#tagForm');
    if (!f) return;
    const sched = f.sched.checked, h24 = f.h24.checked;
    $('#timeRow').hidden = !sched;
    $('#row24').hidden = !sched;
    $('#endField').hidden = h24;
    const tmp = { start: f.start.value, end: h24 ? f.start.value : f.end.value };
    let txt = 'Día sin servicio: no suma horas y cuenta como día libre.';
    if (sched) {
      txt = hasSchedule(tmp)
        ? (h24 ? `Jornada de 24 h: de ${tmp.start} a ${tmp.start} del día siguiente.`
               : `Duración: ${fmtDur(shiftMin(tmp))}${endsNextDay(tmp) ? ' · termina al día siguiente' : ''}`)
        : 'Indica la hora de entrada y la de salida.';
    }
    $('#durHint').textContent = txt;
  }

  function saveTag(form) {
    const name = form.name.value.trim();
    const abbr = form.abbr.value.trim();
    const sched = form.sched.checked, h24 = form.h24.checked;
    const err = $('#tagError');
    if (!name) { err.textContent = 'Escribe un nombre.'; form.name.focus(); return; }
    if (!abbr) { err.textContent = 'Escribe una abreviatura (1 a 3 caracteres).'; form.abbr.focus(); return; }
    const start = form.start.value, end = h24 ? form.start.value : form.end.value;
    if (sched && (!isValidTime(start) || !isValidTime(end))) { err.textContent = 'Indica la hora de entrada y la de salida.'; return; }
    if (sched && !h24 && start === end) { err.textContent = 'La salida es igual a la entrada. Si es una jornada de 24 h, marca esa opción.'; return; }
    const data = {
      name: name.slice(0, 30), abbr: abbr.slice(0, 3),
      color: /^#[0-9a-fA-F]{6}$/.test(form.color.value) ? form.color.value.toUpperCase() : '#8E949B',
      start: sched ? start : null, end: sched ? end : null
    };
    const id = sheetCtx && sheetCtx.id;
    if (id) Object.assign(tagById(id), data);
    else state.tags.push(Object.assign({ id: uid() }, data));
    save();
    closeSheet();
    render();
    toast(id ? 'Etiqueta guardada' : 'Etiqueta creada');
  }

  async function deleteTag(id) {
    const tag = tagById(id);
    if (!tag) return;
    if (state.pattern.cycle.some((e) => e.includes(id))) {
      await confirmDialog({ title: 'No se puede borrar', text: `«${tag.name}» forma parte del turno fijo. Quítala del ciclo antes de borrarla.`, ok: 'Entendido', alertOnly: true });
      return;
    }
    const used = Object.values(state.overrides).filter((v) => v.includes(id)).length;
    const ok = await confirmDialog({
      title: `¿Borrar «${tag.name}»?`,
      text: used
        ? (used === 1 ? 'También se quitará de 1 día cambiado que la usa.'
                      : `También se quitará de ${used} días cambiados que la usan.`) + ' Si un día se queda sin jornadas, vuelve al turno fijo.'
        : 'Esta acción no se puede deshacer.',
      ok: 'Borrar', danger: true
    });
    if (!ok) return;
    state.tags = state.tags.filter((t) => t.id !== id);
    for (const [k, v] of Object.entries(state.overrides)) {
      const rest = v.filter((x) => x !== id);
      if (rest.length) state.overrides[k] = rest; else delete state.overrides[k];
    }
    save();
    closeSheet();
    render();
    toast('Etiqueta borrada');
  }

  /* ================= Copia de seguridad ================= */

  const fmtWhen = (iso) => new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  async function exportBackup() {
    const now = new Date();
    const snapshot = Object.assign({}, state, { lastBackup: now.toISOString() });
    const payload = { app: 'Tau', version: APP_VERSION, schema: SCHEMA, exportedAt: now.toISOString(), data: snapshot };
    const json = JSON.stringify(payload, null, 2);
    const name = `tau-copia-${todayKey()}.json`;
    const blob = new Blob([json], { type: 'application/json' });
    let done = false;
    // En móviles se ofrece la hoja de compartir del sistema (guardar en Archivos, Drive…).
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse && navigator.canShare) {
      try {
        const file = new File([blob], name, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Copia de Tau' });
          done = true;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return; // el usuario canceló
      }
    }
    if (!done) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    state.lastBackup = now.toISOString();
    save();
    render();
    toast('Copia exportada');
  }

  async function importBackup(file) {
    const fail = () => confirmDialog({ title: 'No se puede importar', text: 'El archivo no es una copia de Tau válida.', ok: 'Entendido', alertOnly: true });
    let parsed;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('size');
      parsed = JSON.parse(await file.text());
    } catch (e) { await fail(); return; }
    const raw = parsed && parsed.app === 'Tau' && parsed.data ? parsed.data : parsed;
    const data = normalize(raw);
    if (!data) { await fail(); return; }
    const when = parsed.exportedAt && !isNaN(Date.parse(parsed.exportedAt)) ? fmtWhen(parsed.exportedAt) : 'fecha desconocida';
    const nOv = Object.keys(data.overrides).length, nNotes = Object.keys(data.notes).length;
    const ok = await confirmDialog({
      title: '¿Sustituir los datos actuales?',
      text: `La copia (${when}) contiene ${data.tags.length} etiquetas, un ciclo de ${data.pattern.cycle.length} días, ${nOv} ${nOv === 1 ? 'día cambiado' : 'días cambiados'} y ${nNotes} ${nNotes === 1 ? 'nota' : 'notas'}.\n\nAl importarla se sustituirán todos los datos actuales de este dispositivo. Esta acción no se puede deshacer.`,
      ok: 'Importar', danger: true
    });
    if (!ok) return;
    if (!data.lastBackup && parsed.exportedAt && !isNaN(Date.parse(parsed.exportedAt))) data.lastBackup = parsed.exportedAt;
    state = data;
    save();
    render();
    toast('Copia importada');
  }

  /* ================= Eventos ================= */

  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const idx = el.dataset.idx !== undefined ? Number(el.dataset.idx) : null;
    const id = el.dataset.id;
    switch (a) {
      case 'nav': closeSheet(); show(el.dataset.view); break;
      case 'goto-turno': ajustesTab = 'turno'; show('ajustes'); break;
      case 'ajustes-tab': ajustesTab = id; render(); break;
      case 'day': openDaySheet(idx); break;
      case 'quick':
        if (sheetCtx && sheetCtx.type === 'day') saveDay(sheetCtx.idx, [id], noteOf(sheetCtx.idx));
        break;
      case 'pick': if (sheetCtx && sheetCtx.sel) togglePick(id); break;
      case 'day-save':
        if (sheetCtx && sheetCtx.type === 'day') {
          if (!sheetCtx.sel.length && patternIds(sheetCtx.idx).length) { $('#pickError').textContent = 'Elige al menos una jornada.'; break; }
          saveDay(sheetCtx.idx, sheetCtx.sel, $('#dayNote').value);
        }
        break;
      case 'day-reset':
        if (sheetCtx && sheetCtx.type === 'day') saveDay(sheetCtx.idx, patternIds(sheetCtx.idx).slice(), $('#dayNote').value);
        break;
      case 'close-sheet': closeSheet(); break;

      case 'hoy-range': state.appearance.hoyRange = id === 'month' ? 'month' : 'week'; save(); render(); break;

      case 'month-prev': monthView = monthView.m === 0 ? { y: monthView.y - 1, m: 11 } : { y: monthView.y, m: monthView.m - 1 }; render(); break;
      case 'month-next': monthView = monthView.m === 11 ? { y: monthView.y + 1, m: 0 } : { y: monthView.y, m: monthView.m + 1 }; render(); break;
      case 'month-today': { const p = partsOf(todayIdx()); monthView = { y: p.y, m: p.m }; render(); break; }
      case 'goto-year': yearView = Number(el.dataset.y); show('ano'); break;
      case 'goto-month': monthView = { y: Number(el.dataset.y), m: Number(el.dataset.m) }; show('mes'); break;
      case 'year-prev': yearView--; render(); break;
      case 'year-next': yearView++; render(); break;
      case 'year-today': yearView = partsOf(todayIdx()).y; render(); break;

      /* Días especiales */
      case 'dias-prev': diasYear--; render(); break;
      case 'dias-next': diasYear++; render(); break;
      case 'cat-plus': case 'cat-minus': {
        const u = state.special.used;
        u[id] = u[id] || {};
        const cur = u[id][diasYear] || 0;
        u[id][diasYear] = Math.max(0, Math.min(366, cur + (a === 'cat-plus' ? 1 : -1)));
        save(); render();
        break;
      }
      case 'cat-new': openCatSheet(null); break;
      case 'cat-edit': openCatSheet(id); break;
      case 'cat-delete': {
        const cat = sheetCtx && catById(sheetCtx.id);
        if (!cat) break;
        const ok = await confirmDialog({ title: `¿Borrar «${cat.name}»?`, text: 'Se borra la categoría y lo contado a mano. Las etiquetas y los días del calendario no cambian.', ok: 'Borrar', danger: true });
        if (!ok) break;
        state.special.cats = state.special.cats.filter((c) => c.id !== cat.id);
        delete state.special.used[cat.id];
        save(); closeSheet(); render(); toast('Categoría borrada');
        break;
      }
      case 'cat-make-tag': {
        const cat = catById(id);
        if (!cat || state.tags.some((t) => normName(t.name) === normName(cat.name))) break;
        const abbr = cat.name.split(/\s+/).filter((w) => w.length > 2).map((w) => w[0].toUpperCase()).join('').slice(0, 3) || cat.name.slice(0, 2).toUpperCase();
        state.tags.push({ id: uid(), name: cat.name.slice(0, 30), abbr, color: TAG_PALETTE[state.tags.length % TAG_PALETTE.length], start: null, end: null });
        save(); render(); toast(`Etiqueta «${cat.name}» creada`);
        break;
      }

      /* Coche */
      case 'car-setup': openCarSetup(); break;
      case 'car-add-person': { const names = carFormNames(); if (names.length < 8) names.push(''); openCarSetup(names); break; }
      case 'car-del-person': { const names = carFormNames(); names.splice(Number(el.dataset.pos), 1); while (names.length < 2) names.push(''); openCarSetup(names); break; }
      case 'car-reset': {
        const ok = await confirmDialog({ title: '¿Borrar el grupo del coche?', text: 'Se borran las personas, la cadencia y las marcas de viajes. El calendario no cambia.', ok: 'Borrar', danger: true });
        if (ok) { state.car = defaultCar(); save(); closeSheet(); render(); toast('Grupo borrado'); }
        break;
      }
      case 'trip': openTripSheet(idx, 'main'); break;
      case 'trip-fail': if (sheetCtx) openTripSheet(sheetCtx.idx, 'who'); break;
      case 'trip-back': if (sheetCtx) openTripSheet(sheetCtx.idx, sheetCtx.step === 'mode' ? 'who' : 'main'); break;
      case 'trip-who': if (sheetCtx) openTripSheet(sheetCtx.idx, 'mode', id); break;
      case 'trip-mode':
        if (sheetCtx && sheetCtx.actual) setCarEvent(sheetCtx.idx, { type: 'fail', actual: sheetCtx.actual, mode: el.dataset.mode === 'auto' ? 'auto' : 'note' });
        break;
      case 'trip-skip': if (sheetCtx) setCarEvent(sheetCtx.idx, { type: 'skip' }); break;
      case 'trip-clear': if (sheetCtx) setCarEvent(sheetCtx.idx, null); break;
      case 'car-settle': {
        const key = el.dataset.key;
        state.car.settled[key] = todayKey();
        save(); render();
        toast('Viaje saldado', { label: 'Deshacer', fn: () => { delete state.car.settled[key]; save(); render(); } });
        break;
      }

      /* Ciclo */
      case 'cycle-add': if (tagById(id) && state.pattern.cycle.length < 366) { state.pattern.cycle.push([id]); save(); render(); } break;
      case 'cycle-edit': openCycleSheet(Number(el.dataset.pos)); break;
      case 'cycle-save':
        if (sheetCtx && sheetCtx.type === 'cycle') {
          if (!sheetCtx.sel.length) { $('#pickError').textContent = 'Elige al menos una jornada, o quita este día del ciclo.'; break; }
          state.pattern.cycle[sheetCtx.pos] = sortIds(sheetCtx.sel);
          save(); closeSheet(); render();
        }
        break;
      case 'cycle-remove':
        if (sheetCtx && sheetCtx.type === 'cycle') { state.pattern.cycle.splice(sheetCtx.pos, 1); save(); closeSheet(); render(); }
        break;
      case 'cycle-pop': state.pattern.cycle.pop(); save(); render(); break;
      case 'cycle-clear': {
        const prev = state.pattern.cycle.map((x) => x.slice());
        state.pattern.cycle = []; save(); render();
        toast('Ciclo vaciado', { label: 'Deshacer', fn: () => { state.pattern.cycle = prev.map((x) => x.filter((y) => tagById(y))).filter((x) => x.length); save(); render(); } });
        break;
      }
      case 'cycle-example': {
        const want = ['m', 'm', 't', 't', 'n', 'n', 'l', 'l', 'l', 'l'];
        const byAbbr = (ab) => state.tags.find((t) => t.abbr.toUpperCase() === ab);
        const cyc = want.map((w) => (tagById(w) || byAbbr(w.toUpperCase()) || {}).id).filter(Boolean);
        if (cyc.length !== want.length) { toast('Faltan las etiquetas M, T, N o L para el ejemplo.'); break; }
        state.pattern.cycle = cyc.map((x) => [x]); save(); render();
        break;
      }

      /* Etiquetas */
      case 'tag-new': openTagSheet(null); break;
      case 'tag-edit': openTagSheet(id); break;
      case 'tag-delete': if (sheetCtx && sheetCtx.id) deleteTag(sheetCtx.id); break;
      case 'tag-color': {
        const f = $('#tagForm');
        f.color.value = el.dataset.color.toLowerCase();
        f.querySelectorAll('[data-action="tag-color"]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
        break;
      }

      /* Apariencia y datos */
      case 'set-card': state.appearance.card = id; save(); render(); break;
      case 'set-theme': state.appearance.theme = THEMES.some((t) => t.id === id) ? id : 'dark'; save(); render(); break;
      case 'install':
        if (installPrompt) {
          installPrompt.prompt();
          try { await installPrompt.userChoice; } catch (err) { /* sin respuesta */ }
          installPrompt = null;
          render();
        }
        break;
      case 'export': exportBackup(); break;
      case 'import': $('#importFile').value = ''; $('#importFile').click(); break;
      case 'wipe': {
        const ok = await confirmDialog({
          title: '¿Borrar todos los datos?',
          text: 'Se borrarán las etiquetas, el turno fijo, los cambios de día, las notas, los días especiales, el coche y la apariencia de este dispositivo. Si no tienes una copia exportada, no podrás recuperarlos.',
          ok: 'Borrar todo', danger: true
        });
        if (ok) { state = defaultState(); save(); render(); toast('Datos borrados'); }
        break;
      }
    }
  });

  document.addEventListener('submit', (e) => {
    const id = e.target.id;
    if (id === 'tagForm') { e.preventDefault(); saveTag(e.target); }
    else if (id === 'catForm') { e.preventDefault(); saveCat(e.target); }
    else if (id === 'carForm') { e.preventDefault(); saveCar(e.target); }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'userName') {
      state.appearance.name = t.value.slice(0, 28);
      save();
      $('#previewCard').innerHTML = cardHTML(todayIdx());
    } else if (t.closest && t.closest('#tagForm')) {
      if (t.name === 'color') document.querySelectorAll('#tagForm [data-action="tag-color"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color.toLowerCase() === t.value.toLowerCase())));
      updateDurHint();
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'patternStart') {
      if (isValidKey(t.value)) { state.pattern.start = t.value; save(); render(); }
      else t.value = state.pattern.start;
    } else if (t.id === 'specialLink') {
      state.special.link = t.checked; save(); render();
    } else if (t.id === 'importFile' && t.files && t.files[0]) {
      importBackup(t.files[0]);
    } else if (t.closest && t.closest('#tagForm')) {
      updateDurHint();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheet').hidden && $('#modal').hidden) closeSheet();
  });

  // Evita el zoom por doble toque en iOS (que ignora parte de las reglas del viewport).
  let lastTouch = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouch < 350 && !e.target.closest('input, textarea, select')) e.preventDefault();
    lastTouch = now;
  }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    if (current === 'ajustes') render();
  });
  window.addEventListener('appinstalled', () => { installPrompt = null; if (current === 'ajustes') render(); toast('Tau instalada'); });

  window.addEventListener('hashchange', () => show(location.hash.slice(1), false));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#modal').hidden && $('#sheet').hidden) render(); });
  // Cambio de día y horas trabajadas: se refresca cada minuto si no hay nada abierto.
  setInterval(() => { if (!document.hidden && $('#sheet').hidden && $('#modal').hidden && (current === 'hoy' || current === 'mes')) render(); }, 60000);
  // Si otra pestaña cambia los datos.
  window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) { state = load(); render(); } });

  /* ================= Arranque ================= */

  save(); // guarda ya el formato 1.2 si venía de una versión anterior
  show(location.hash.slice(1) || 'hoy', false);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (current === 'ajustes') render(); });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // Acceso para depuración y pruebas desde la consola.
  window.Tau = {
    get state() { return state; },
    tagsFor, idsFor, patternIds, minutesInRange, monthMinutes, yearMinutes, shiftMin, nextDayOff, isOffDay, isWorkDay,
    idxOf, keyOfIdx, todayIdx, setDay, saveDay, normalize, carSim, catUsage, CARD_COLORS, THEMES, render, show, save
  };
})();
