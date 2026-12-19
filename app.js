/* Tau 1.4 — calendario laboral por turnos.
   Todo se guarda en este dispositivo (localStorage); nada sale de él. */
'use strict';
(function () {

  const APP_VERSION = '2.2.1';
  const STORE_KEY = 'tau.v1';          // sin PIN: estado en claro
  const STORE_ENC_KEY = 'tau.v1.enc';  // con PIN: estado cifrado (AES-256-GCM); STORE_KEY no se usa entonces
  const SEC_KEY = 'tau.sec';
  const SCHEMA = 4;
  const DAY_MS = 86400000;
  const MAX_PER_DAY = 2;
  const BACKUP_DAYS = 30;

  /* 2.1 · Ocho colecciones sobrias, sin dibujos. Cada una tiene su composición (ver cardArt).
     from: color base para la interfaz · muestra: fondo CSS de la tarjeta · accent: acento de la app. */
  const CARD_COLORS = [];
  const CLARO = '#F1EEE8', OSCURO = '#1C1B19';
  function addCards(group, lista, build) {
    for (const [id, name, ...d] of lista) CARD_COLORS.push(Object.assign({ id, name, group, ink: CLARO, light: false }, build(...d)));
  }
  const liso = (bg, accent) => ({ from: bg, muestra: bg, accent, dot: accent });
  addCards('Universo', [['nebulosa', 'Nebulosa', '#34204F', '#B39AE0'], ['galaxia', 'Galaxia', '#1A2650', '#8AA4EA'], ['aurora', 'Aurora', '#163F42', '#7FD3BC'],
    ['eclipse', 'Eclipse', '#1A1A20', '#C9C9D6'], ['quasar', 'Quásar', '#451F56', '#D79BDD'], ['polvo-estelar', 'Polvo estelar', '#35313F', '#D8C89A']], liso);
  addCards('Océano', [['abisal', 'Abisal', '#0B2338', '#6FAFE0'], ['arrecife', 'Arrecife', '#17525A', '#8FDCDC'], ['marea', 'Marea', '#1D4770', '#A8CFF0'],
    ['laguna', 'Laguna', '#245F59', '#A0E8D4'], ['tormenta', 'Tormenta', '#2D3947', '#B9CBDD'], ['coral', 'Coral', '#7C423C', '#F6B6A8']], liso);
  addCards('Fuego', [['brasa', 'Brasa', '#3A140B', '#D9713A'], ['llama', 'Llama', '#47200D', '#E39A45'], ['magma', 'Magma', '#2E0B0B', '#C9503E'],
    ['ascua', 'Ascua', '#40200D', '#DDA458'], ['ceniza', 'Ceniza', '#25201E', '#B98562'], ['volcan', 'Volcán', '#1D0E0B', '#B54A28']],
    (bg, accent) => ({ from: bg, muestra: `linear-gradient(90deg,${accent} 26%,${bg} 26%)`, accent, dot: accent }));
  addCards('Jungla', [['selva', 'Selva', '#163820', '#84CC90'], ['jade', 'Jade', '#174F42', '#8FE0C4'], ['musgo', 'Musgo', '#3A431F', '#CDD683'],
    ['helecho', 'Helecho', '#2C4F2A', '#B4E096'], ['liana', 'Liana', '#213F2A', '#DEC877'], ['umbria', 'Umbría', '#122019', '#72B592']], liso);
  // Japón: [color, sello, acento]
  addCards('Japón', [['sakura', 'Sakura', '#7D5560', '#4A2A33', '#F2B5C4'], ['indigo', 'Índigo', '#1E2D4A', '#8C2F27', '#9DB8E8'], ['matcha', 'Matcha', '#49533A', '#232A18', '#CBD98E'],
    ['torii', 'Torii', '#7C2F25', '#3A120D', '#F2D2A0'], ['sumi', 'Sumi', '#1B1A19', '#8E2C22', '#D0553F'], ['fuji', 'Fuji', '#3C4262', '#83453C', '#F0A58C']],
    (bg, seal, accent) => ({ from: bg, muestra: bg, seal, accent, dot: seal }));
  // Desierto: [color, tinta, franja, tinta de la franja, acento]
  addCards('Desierto', [['duna', 'Duna', '#C2AB88', OSCURO, '#8A6F4C', CLARO, '#D9B57A'], ['oasis', 'Oasis', '#2D4A43', CLARO, '#A8956F', OSCURO, '#E8C87A'],
    ['arcilla', 'Arcilla', '#80503F', CLARO, '#4E2D23', CLARO, '#F0AE8A'], ['canon', 'Cañón', '#5C352A', CLARO, '#B08066', OSCURO, '#E89060'],
    ['espejismo', 'Espejismo', '#55515C', CLARO, '#A89C94', OSCURO, '#F0C9A8'], ['datil', 'Dátil', '#4B3726', CLARO, '#8F6B45', CLARO, '#D9A066']],
    (bg, ink, band, bink, accent) => ({ from: band, muestra: `linear-gradient(180deg,${bg} 72%,${band} 72%)`, bg, ink, band, bink, accent, dot: ink, light: ink === OSCURO }));
  // Glaciar: [color, tinta, barra, fondo de la interfaz, acento]
  addCards('Glaciar', [['tempano', 'Témpano', '#DCE6EA', '#15242C', '#3F7388', '#2F5A6E', '#8CC8DE'], ['ventisca', 'Ventisca', '#ECEDEE', '#1D2227', '#66727E', '#47515C', '#BCC9D6'],
    ['cumbre', 'Cumbre', '#1F324A', CLARO, '#8AAAD0', '#1F324A', '#A9CBF0'], ['escarcha', 'Escarcha', '#CBDAD7', '#13211F', '#3C716B', '#2E5955', '#8FD0C4'],
    ['boreal', 'Boreal', '#163534', CLARO, '#6FB3A0', '#163534', '#8DF0B4'], ['grieta', 'Grieta', '#0E1F2E', CLARO, '#5E9CBB', '#0E1F2E', '#5CC8E8']],
    (bg, ink, bar, from, accent) => ({ from, muestra: bg, ink, bar, accent, dot: bar, light: ink !== CLARO }));
  // Metales: [tres tonos, tinta, filete, acento]
  addCards('Metales', [['bronce', 'Bronce', '#705838', '#41311D', '#5E4A2F', '#F0E0C0', '#C9AA76', '#E3BC80'], ['cobre', 'Cobre', '#8A5543', '#4C2A20', '#754536', '#F6DDD0', '#D29A84', '#F2A886'],
    ['acero', 'Acero', '#C9CED3', '#989FA7', '#B8BEC4', '#1C2228', '#5E6872', '#C8D4DE'], ['grafito', 'Grafito', '#3A3D41', '#17191B', '#2C2F33', '#E4E6E8', '#6E747B', '#A8AEB8'],
    ['orviejo', 'Oro viejo', '#5E5030', '#2F2816', '#4C4126', '#EAD9A4', '#B79F5C', '#D4B35A'], ['titanio', 'Titanio', '#6A6D75', '#3C3E45', '#585B63', '#EDEEF2', '#9EA2AD', '#B8C0E0']],
    (a, b, c, ink, edge, accent) => ({ from: b, muestra: `linear-gradient(135deg,${a},${b},${c})`, ink, edge, accent, dot: ink, light: ink === '#1C2228' }));
  const GROUPS = ['Universo', 'Océano', 'Fuego', 'Jungla', 'Japón', 'Desierto', 'Glaciar', 'Metales'];
  const GRUPOS_BASE = ['Universo', 'Océano', 'Fuego', 'Jungla'];
  const FONDOS = [['none', 'Sin fondo'], ['aurora', 'Aurora'], ['halo', 'Halo'], ['grano', 'Grano de papel']];
  const DEFAULT_CARD = 'galaxia';
  const THEMES = [
    { id: 'light', name: 'Claro',     meta: '#F4F3EF', tint: 0.14 },
    { id: 'dark',  name: 'Oscuro',    meta: '#121314', tint: 0.6 },
    { id: 'noir',  name: 'Pure noir', meta: '#000000', tint: 0.5 }
  ];
  /* Paleta de etiquetas: 54 colores en 5 colecciones. */
  const TAG_PALETTES = {
    'Universo': ['#6C5BD8', '#8C6BA8', '#4A5D8C', '#2F3E7A', '#B48CE0', '#5B4E9E', '#7A86C8', '#C9A8E8', '#3C3466', '#9C7BD0', '#4F7EB8', '#D08BD8'],
    'Océano':   ['#1F6B73', '#2E7D74', '#3D8BC9', '#235A8C', '#6FC8C8', '#4A9FB8', '#0E4F66', '#8FC0EA', '#5FA8A0', '#26809A', '#A9BCD0', '#F0A090'],
    'Fuego':    ['#D9A441', '#C8693B', '#B0505A', '#E0604A', '#F08A4B', '#9A3B1E', '#F5B860', '#C8502A', '#8A2A12', '#E8C24A', '#D08A5A', '#A84040'],
    'Jungla':   ['#6B8F5E', '#3E7C6B', '#A3A35A', '#4F7A3A', '#7ED8B8', '#C0CC6A', '#2F5A3A', '#A8D88A', '#5FA080', '#8A9A3A', '#D8C06A', '#6E9A9F'],
    'Neutros':  ['#8E949B', '#5F6670', '#B5AFA4', '#3A3F47', '#D0CCC4', '#6E6259'],
    'Japón':    ['#E0B45A', '#D0553F', '#33528C', '#9B2D1F', '#8A9A5B', '#7A5A8C', '#6C90C0', '#F2B5C4', '#4F6B3A', '#C98A9A', '#35332F', '#CBD98E'],
    'Desierto': ['#E3B567', '#C2703D', '#5B5F86', '#9E3D2A', '#7E8A55', '#8A6A8E', '#3F7A70', '#F4D39A', '#8E4632', '#D9A066', '#6A4526', '#E89060'],
    'Glaciar':  ['#D8C27A', '#D0906E', '#35557A', '#B86A78', '#4F9A8C', '#7C7AB8', '#5CA8D0', '#B8E4F0', '#1C4C6E', '#8DC8A8', '#56677A', '#A9CBF0'],
    'Metales':  ['#D4B35A', '#C07450', '#4A6078', '#8A3E30', '#6E8A74', '#6E6488', '#8A98A8', '#E3BC80', '#33363B', '#A88A5A', '#C8D4DE', '#565A66']
  };
  const TAG_PALETTE = [].concat(...Object.values(TAG_PALETTES));
  /* Orden para colorear las etiquetas con una colección: tonos bien distintos entre sí. */
  const COLORIZE_ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const TAG_ICONS = {
    sol:       '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
    tarde:     '<path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 6v3M5 10.5l1.5 1M19 10.5l-1.5 1M7 20h10"/>',
    luna:      '<path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z"/>',
    escudo:    '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
    reloj:     '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    casa:      '<path d="M4 11l8-6 8 6M6 10v9h12v-9"/>',
    maleta:    '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 13h16"/>',
    estrella:  '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    libro:     '<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
    cruz:      '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
    regalo:    '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M12 9v11M4 13h16M12 9c-2-4-6-3-5 0M12 9c2-4 6-3 5 0"/>',
    bandera:   '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    coche:     '<path d="M4 16v-3.5l2-5h12l2 5V16M3 16h18v2.5H3z"/>'
  };
  const ICON_NAMES = { sol: 'Sol', tarde: 'Atardecer', luna: 'Luna', escudo: 'Escudo', reloj: 'Reloj', casa: 'Casa', maleta: 'Maleta',
    estrella: 'Estrella', libro: 'Curso', cruz: 'Baja', regalo: 'Regalo', bandera: 'Bandera', coche: 'Coche' };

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
  /** Suma k meses a (y, m), devolviendo un mes siempre entre 0 y 11. */
  function monthAdd(y, m, k) { const mm = m + k; return { y: y + Math.floor(mm / 12), m: ((mm % 12) + 12) % 12 }; }

  function isValidKey(k) { return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && keyOfIdx(idxOf(k)) === k; }
  function isValidTime(t) { return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t); }
  function toMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
  function hasSchedule(tag) { return !!tag && isValidTime(tag.start) && isValidTime(tag.end); }
  /** Duración en minutos. Salida anterior a la entrada: termina al día siguiente; igual: 24 h. */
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
  const normName = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ================= Utilidades ================= */

  const $ = (sel, root = document) => root.querySelector(sel);
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
  function inkOn(hex) {
    const lin = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    const L = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#1C1D1F' : '#FFFFFF';
  }
  const iconSVG = (name, cls = 'ci') => TAG_ICONS[name] ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${TAG_ICONS[name]}</svg>` : '';
  function chip(tag, cls = '') {
    if (!tag) return `<span class="chip chip-empty ${cls}">–</span>`;
    const inner = tag.icon && TAG_ICONS[tag.icon] ? iconSVG(tag.icon) : esc(tag.abbr);
    return `<span class="chip ${cls}" style="background:${tag.color};color:${inkOn(tag.color)}" title="${esc(tag.name)}">${inner}</span>`;
  }
  function chips(tags, cls = '', vertical = false) {
    if (!tags.length) return chip(null, cls);
    if (tags.length === 1) return chip(tags[0], cls);
    return `<span class="chips2${vertical ? ' v' : ''}">${tags.map((t) => chip(t)).join('')}</span>`;
  }
  const uid = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const sameIds = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= Estado ================= */

  function defaultTags() {
    return [
      { id: 'm',  name: 'Mañana',               abbr: 'M',  color: '#D9A441', start: '06:00', end: '14:00', icon: null },
      { id: 't',  name: 'Tarde',                abbr: 'T',  color: '#C8693B', start: '14:00', end: '22:00', icon: null },
      { id: 'n',  name: 'Noche',                abbr: 'N',  color: '#4A5D8C', start: '22:00', end: '06:00', icon: null },
      { id: 'g',  name: 'Guardia 24 h',         abbr: 'G',  color: '#B0505A', start: '08:00', end: '08:00', icon: null },
      { id: 'l',  name: 'Libre',                abbr: 'L',  color: '#6B8F5E', start: null,    end: null,    icon: null },
      { id: 'v',  name: 'Vacaciones',           abbr: 'V',  color: '#8C6BA8', start: null,    end: null,    icon: null },
      { id: 'ap', name: 'Asuntos particulares', abbr: 'AP', color: '#4F7EB8', start: null,    end: null,    icon: null },
      { id: 'pn', name: 'Permiso de Navidad',   abbr: 'PN', color: '#6E9A9F', start: null,    end: null,    icon: null }
    ];
  }
  function defaultSpecial() {
    return {
      link: true,
      cats: [
        // De fábrica en modo "Trabajo" con el primer y el último día de cada tramo contando doble:
        // así, al marcar SOLO los días que trabajas de un tramo de vacaciones (sin tocar los libres
        // de en medio), el gasto ya sale bien — por ejemplo, dos turnos de 2 noches seguidos con
        // descansos entre medias cuestan 6 días, no 8, aunque solo marques las 4 noches trabajadas.
        { id: 'c-vac', name: 'Vacaciones', total: 22, rule: normRule({ mode: 'work', firstX2: true, lastX2: true }), adjust: {} },
        { id: 'c-ap',  name: 'Asuntos particulares', total: 6, rule: normRule(), adjust: {} },
        { id: 'c-pn',  name: 'Permiso de Navidad', total: 2, rule: normRule(), adjust: {} }
      ],
      used: {},
      vacFix: true
    };
  }
  function defaultCar() { return { people: [], start: null, mode: 'day', block: 2, events: {}, settled: {} }; }
  function defaultHolidays() { return { national: true, thursday: true, easterMonday: false, custom: [] }; }
  function defaultAppearance() {
    return { theme: 'dark', card: DEFAULT_CARD, name: '', hoyRange: 'week', fontScale: 1, texture: 'none', fondo: 'none', hoyFull: false, onboarded: false, compare: null, mesesVista: 1 };
  }
  function defaultState() {
    return {
      schema: SCHEMA,
      tags: defaultTags(),
      pattern: { cycle: [], start: todayKey(), periods: [] },
      overrides: {}, notes: {}, extras: {}, swaps: {},
      holidays: defaultHolidays(),
      special: defaultSpecial(),
      car: defaultCar(),
      profile: { id: 'p-' + uid(), name: 'Mi turno' }, profiles: [], // 2.2: turnos propios; el que está en uso es tags/pattern/overrides
      shared: [],
      appearance: defaultAppearance(),
      countdowns: [], // 2.0: cuentas atrás propias { id, name, date }
      lastBackup: null,
      backupSnooze: null
    };
  }

  function normIds(v, ids) {
    const arr = Array.isArray(v) ? v : (typeof v === 'string' ? [v] : []);
    const out = [];
    for (const x of arr) if (ids.has(x) && !out.includes(x) && out.length < MAX_PER_DAY) out.push(x);
    return out;
  }
  const cleanText = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  function normTags(list) {
    const tags = [], ids = new Set();
    for (const t of Array.isArray(list) ? list : []) {
      if (!isObj(t) || typeof t.id !== 'string' || !t.id || t.id.length > 40 || ids.has(t.id) || typeof t.name !== 'string') continue;
      const sched = isValidTime(t.start) && isValidTime(t.end);
      tags.push({
        id: t.id,
        name: cleanText(t.name, 30) || 'Sin nombre',
        abbr: cleanText(String(t.abbr || t.name.charAt(0) || '?'), 3) || '?',
        color: /^#[0-9a-fA-F]{6}$/.test(t.color) ? t.color.toUpperCase() : '#8E949B',
        start: sched ? t.start : null,
        end: sched ? t.end : null,
        icon: typeof t.icon === 'string' && TAG_ICONS[t.icon] ? t.icon : null
      });
      ids.add(t.id);
      if (tags.length >= 60) break;
    }
    return { tags, ids };
  }
  function normPattern(p, ids) {
    p = isObj(p) ? p : {};
    return {
      cycle: (Array.isArray(p.cycle) ? p.cycle : []).map((e) => normIds(e, ids)).filter((e) => e.length).slice(0, 366),
      start: isValidKey(p.start) ? p.start : todayKey(),
      periods: (Array.isArray(p.periods) ? p.periods : []).filter((x) => isObj(x) && isValidKey(x.from)).map((x) => ({
        id: typeof x.id === 'string' && x.id ? x.id.slice(0, 40) : uid(), name: cleanText(x.name, 30), from: x.from,
        to: isValidKey(x.to) && x.to >= x.from ? x.to : null,
        cycle: (Array.isArray(x.cycle) ? x.cycle : []).map((e) => normIds(e, ids)).filter((e) => e.length).slice(0, 366)
      })).filter((x) => x.cycle.length).sort((x, y) => x.from.localeCompare(y.from)).slice(-24)
    };
  }
  function normOverrides(o, ids) {
    const out = {};
    if (isObj(o)) for (const [k, v] of Object.entries(o)) {
      if (!isValidKey(k)) continue;
      const list = normIds(v, ids);
      if (list.length) out[k] = list;
    }
    return out;
  }

  /** Comprueba y limpia unos datos (de cualquier versión). Devuelve null si no valen. */
  function normalize(raw) {
    if (!isObj(raw) || !Array.isArray(raw.tags)) return null;
    const { tags, ids } = normTags(raw.tags);
    const pattern = normPattern(raw.pattern, ids);
    const overrides = normOverrides(raw.overrides, ids);
    const notes = {};
    if (isObj(raw.notes)) for (const [k, v] of Object.entries(raw.notes)) {
      const txt = cleanText(v, 500);
      if (isValidKey(k) && txt) notes[k] = txt;
    }
    const extras = {};
    if (isObj(raw.extras)) for (const [k, v] of Object.entries(raw.extras)) {
      const n = Math.round(Number(v));
      if (isValidKey(k) && n > 0 && n <= 1440) extras[k] = n;
    }
    const swaps = {};
    if (isObj(raw.swaps)) for (const [k, v] of Object.entries(raw.swaps)) {
      if (!isValidKey(k) || !isObj(v)) continue;
      const name = cleanText(v.name, 30);
      if (!name) continue;
      swaps[k] = { name, dir: v.dir === 'cubre' ? 'cubre' : 'cubro', settled: v.settled === true };
    }
    const h = isObj(raw.holidays) ? raw.holidays : {};
    const holidays = {
      national: h.national !== false,
      thursday: h.thursday !== false,
      easterMonday: h.easterMonday === true,
      custom: (Array.isArray(h.custom) ? h.custom : []).filter((c) => isObj(c) && isValidKey(c.date)).slice(0, 60)
        .map((c) => ({ id: typeof c.id === 'string' && c.id ? c.id.slice(0, 40) : uid(), date: c.date, name: cleanText(c.name, 40) || 'Festivo', yearly: c.yearly !== false }))
    };
    let special = defaultSpecial();
    if (isObj(raw.special) && Array.isArray(raw.special.cats)) {
      const cats = [], cids = new Set();
      for (const c of raw.special.cats) {
        if (!isObj(c) || typeof c.id !== 'string' || !c.id || cids.has(c.id)) continue;
        const adjust = {};
        if (isObj(c.adjust)) for (const [y, n] of Object.entries(c.adjust)) {
          const v = Math.round(Number(n) * 2) / 2;
          if (/^\d{4}$/.test(y) && v && Math.abs(v) <= 366) adjust[y] = v;
        }
        // Migración de una vez (1.5.1): "Vacaciones" venía de fábrica en modo "Natural" sin doblar
        // extremos, lo que obligaba a marcar también los días libres de en medio para que el gasto
        // saliera bien. Si es la categoría de fábrica y nadie ha tocado su regla, se actualiza sola
        // al modo "Trabajo" (ver el nuevo valor por defecto en defaultSpecial). Si alguien la había
        // puesto así a propósito, puede volver a elegir "Natural" en Ajustes → Turno → Vacaciones.
        const reglaSinTocar = isObj(c.rule) ? c.rule : {};
        const esReglaDeFabricaAntigua = (reglaSinTocar.mode || 'natural') === 'natural'
          && !reglaSinTocar.firstX2 && !reglaSinTocar.lastX2 && (reglaSinTocar.perDay === undefined || reglaSinTocar.perDay === 1);
        // Solo la primera vez: con vacFix ya puesto se respeta lo que haya elegido el usuario.
        const rule = raw.special.vacFix !== true && c.id === 'c-vac' && esReglaDeFabricaAntigua
          ? normRule({ mode: 'work', firstX2: true, lastX2: true })
          : normRule(c.rule);
        cats.push({ id: c.id.slice(0, 40), name: cleanText(c.name, 40) || 'Sin nombre', total: Math.max(0, Math.min(366, Math.round(Number(c.total) || 0))),
                    rule, adjust, until: normUntil(c.until) });
        cids.add(c.id);
        if (cats.length >= 30) break;
      }
      const used = {};
      if (isObj(raw.special.used)) for (const [cid, years] of Object.entries(raw.special.used)) {
        if (!cids.has(cid) || !isObj(years)) continue;
        used[cid] = {};
        for (const [y, n] of Object.entries(years)) if (/^\d{4}$/.test(y)) used[cid][y] = Math.max(0, Math.min(366, Math.round(Number(n) || 0)));
      }
      special = { link: raw.special.link !== false, cats, used, vacFix: true };
    }
    const car = defaultCar();
    if (isObj(raw.car)) {
      const pids = new Set();
      for (const pp of Array.isArray(raw.car.people) ? raw.car.people : []) {
        if (!isObj(pp) || typeof pp.id !== 'string' || !pp.id || pids.has(pp.id)) continue;
        const name = cleanText(pp.name, 24);
        if (!name) continue;
        car.people.push({ id: pp.id.slice(0, 40), name });
        pids.add(pp.id);
        if (car.people.length >= 8) break;
      }
      car.start = isValidKey(raw.car.start) ? raw.car.start : null;
      car.mode = ['day', 'block', 'run'].includes(raw.car.mode) ? raw.car.mode : 'day';
      car.block = Math.max(2, Math.min(7, Math.round(Number(raw.car.block) || 2)));
      if (isObj(raw.car.events)) for (const [k, ev] of Object.entries(raw.car.events)) {
        if (!isValidKey(k) || !isObj(ev)) continue;
        if (ev.type === 'skip') car.events[k] = { type: 'skip' };
        else if (ev.type === 'fail' && pids.has(ev.actual)) car.events[k] = { type: 'fail', actual: ev.actual, mode: ev.mode === 'auto' ? 'auto' : 'note' };
      }
      if (isObj(raw.car.settled)) for (const [k, v] of Object.entries(raw.car.settled)) if (isValidKey(k) && isValidKey(v)) car.settled[k] = v;
    }
    const shared = [];
    for (const sp of Array.isArray(raw.shared) ? raw.shared.slice(0, 30) : []) {
      const s = normShared(sp);
      if (s) shared.push(s);
    }
    const rp = isObj(raw.profile) ? raw.profile : {};
    const profile = { id: typeof rp.id === 'string' && rp.id ? rp.id.slice(0, 40) : 'p-' + uid(), name: cleanText(rp.name, 30) || 'Mi turno' };
    const profiles = [], profIds = new Set([profile.id]);
    for (const x of Array.isArray(raw.profiles) ? raw.profiles.slice(0, 30) : []) {
      if (!isObj(x) || !Array.isArray(x.tags) || typeof x.id !== 'string' || !x.id || profIds.has(x.id)) continue;
      const n = normTags(x.tags);
      profIds.add(x.id);
      profiles.push({ id: x.id.slice(0, 40), name: cleanText(x.name, 30) || 'Turno', tags: n.tags, pattern: normPattern(x.pattern, n.ids), overrides: normOverrides(x.overrides, n.ids) });
    }
    const a = isObj(raw.appearance) ? raw.appearance : {};
    const appearance = {
      theme: THEMES.some((t) => t.id === a.theme) ? a.theme : 'dark',
      card: CARD_COLORS.some((c) => c.id === a.card) ? a.card : DEFAULT_CARD,
      name: typeof a.name === 'string' ? a.name.slice(0, 28) : '',
      hoyRange: a.hoyRange === 'month' ? 'month' : 'week',
      mesesVista: [1, 2, 3].includes(a.mesesVista) ? a.mesesVista : 1,
      fontScale: [1, 1.12, 1.25].includes(a.fontScale) ? a.fontScale : 1,
      texture: ['none', 'topo', 'relief', 'guilloche', 'sonar', 'stars'].includes(a.texture) ? a.texture : 'none',
      fondo: ['none', 'aurora', 'halo', 'grano'].includes(a.fondo) ? a.fondo : 'none',
      hoyFull: a.hoyFull === true,
      // Quien ya usaba la app no ve la bienvenida.
      onboarded: a.onboarded === true || pattern.cycle.length > 0 || Object.keys(overrides).length > 0,
      compare: typeof a.compare === 'string' && shared.some((s) => s.id === a.compare) ? a.compare : null,
      colorUndo: normColorUndo(a.colorUndo, tags)
    };
    const okDate = (v) => typeof v === 'string' && !isNaN(Date.parse(v)) ? v : null;
    // 2.0: cuentas atrás propias (las que ya pasaron hace más de un mes se limpian solas)
    const countdowns = (Array.isArray(raw.countdowns) ? raw.countdowns : [])
      .filter((c) => isObj(c) && isValidKey(c.date) && cleanText(c.name, 30) && idxOf(c.date) >= todayIdx() - 31).slice(0, 12)
      .map((c) => ({ id: typeof c.id === 'string' && c.id ? c.id.slice(0, 40) : uid(), name: cleanText(c.name, 30), date: c.date }));
    return { schema: SCHEMA, tags, pattern, overrides, notes, extras, swaps, holidays, special, car, shared, profile, profiles, appearance, countdowns,
             lastBackup: okDate(raw.lastBackup), backupSnooze: okDate(raw.backupSnooze) };
  }
  /** Prórroga: hasta qué día del año siguiente se pueden gastar los días de cada año. */
  function normUntil(u) {
    const out = {};
    if (isObj(u)) for (const [y, k] of Object.entries(u)) if (/^\d{4}$/.test(y) && isValidKey(k) && k.slice(0, 4) === String(Number(y) + 1)) out[y] = k;
    return out;
  }
  function normColorUndo(u, tags) {
    if (!isObj(u) || !isObj(u.colors)) return null;
    const colors = {};
    for (const t of tags) if (/^#[0-9a-fA-F]{6}$/.test(u.colors[t.id])) colors[t.id] = u.colors[t.id].toUpperCase();
    return Object.keys(colors).length ? { group: typeof u.group === 'string' ? u.group.slice(0, 20) : '', colors } : null;
  }
  /** Regla de gasto de una categoría de días especiales.
      natural: cada día marcado cuenta 1.
      work: solo gastan los días de trabajo del turno fijo; cada uno cuesta perDay, y el primero
      y el último de cada periodo pueden contar doble. */
  function normRule(r) {
    r = isObj(r) ? r : {};
    const per = Number(r.perDay);
    const num = (v) => (v !== '' && v !== null && v !== undefined && Number(v) >= 0 && Number(v) <= 366 ? Math.round(Number(v) * 2) / 2 : null);
    const raw = Array.isArray(r.costs) ? r.costs : [];
    const c1 = num(raw[0]);
    if (r.mode === 'turnos' && c1 !== null) {
      const c2 = num(raw[1]) ?? c1 * 2;
      const c3 = num(raw[2]) ?? Math.max(c2, c2 + (c2 - c1));
      return { mode: 'turnos', costs: [c1, c2, c3], loose: num(r.loose) ?? 1, perDay: 1, firstX2: false, lastX2: false };
    }
    return {
      mode: r.mode === 'work' ? 'work' : 'natural',
      perDay: [0.5, 1, 1.5, 2, 3].includes(per) ? per : 1,
      firstX2: r.firstX2 === true,
      lastX2: r.lastX2 === true
    };
  }
  function normShared(sp) {
    if (!isObj(sp) || !Array.isArray(sp.tags)) return null;
    const { tags, ids } = normTags(sp.tags);
    if (!tags.length) return null;
    return {
      id: typeof sp.id === 'string' && sp.id ? sp.id.slice(0, 40) : 's-' + uid(),
      name: cleanText(sp.name, 24) || 'Compañero',
      tags, pattern: normPattern(sp.pattern, ids), overrides: normOverrides(sp.overrides, ids),
      manual: sp.manual === true, origin: cleanText(sp.origin, 40), srcName: cleanText(sp.srcName, 24) || cleanText(sp.name, 24),
      importedAt: typeof sp.importedAt === 'string' ? sp.importedAt : new Date().toISOString()
    };
  }

  function loadPlain() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) { const s = normalize(JSON.parse(raw)); if (s) return s; }
    } catch (e) { /* datos dañados */ }
    return defaultState();
  }
  // Con PIN activo, los datos reales NO se cargan en memoria hasta introducirlo correctamente
  // (ver "Arranque", al final del archivo): hasta entonces `state` es solo un valor de relleno.
  let state = loadSec() ? defaultState() : loadPlain();
  let bootPending = true;

  let saveQueue = Promise.resolve();
  function save() {
    holidayCache = {};
    const sec = loadSec();
    if (sec && claveCripto) {
      // Con PIN: se cifra con la clave ya derivada (no hace falta volver a pedirlo) y no queda nada en claro.
      const copia = JSON.parse(JSON.stringify(state));
      saveQueue = saveQueue.then(async () => {
        try {
          const paquete = await cifrarEstado(copia, claveCripto);
          localStorage.setItem(STORE_ENC_KEY, JSON.stringify(paquete));
          localStorage.removeItem(STORE_KEY);
        } catch (e) { toast('No se han podido guardar los datos en este dispositivo.'); }
      });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      return true;
    }
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      localStorage.removeItem(STORE_ENC_KEY);
      return true;
    } catch (e) { toast('No se han podido guardar los datos en este dispositivo.'); return false; }
  }

  /* ================= Cálculo de turnos ================= */

  const tagById = (id) => state.tags.find((t) => t.id === id) || null;
  function sortIds(ids) {
    const key = (id) => { const t = tagById(id); return hasSchedule(t) ? toMin(t.start) : 9999; };
    return ids.slice().sort((a, b) => key(a) - key(b));
  }
  /** El ciclo que manda el dia i: un turno por fechas si lo cubre; si no, el turno fijo. */
  function patternAt(pattern, i) {
    const ps = pattern.periods || [];
    if (ps.length) {
      const k = keyOfIdx(i);
      for (let j = ps.length - 1; j >= 0; j--) if (ps[j].from <= k && (!ps[j].to || k <= ps[j].to)) return { cycle: ps[j].cycle, start: ps[j].from };
    }
    return pattern;
  }
  function cycleIds(pattern, i) {
    const at = patternAt(pattern, i), c = at.cycle;
    if (!c.length) return [];
    const n = c.length, s = idxOf(at.start);
    return c[(((i - s) % n) + n) % n];
  }
  const patternIds = (i) => cycleIds(state.pattern, i);
  function overrideOf(i) { const k = keyOfIdx(i); return hasOwn(state.overrides, k) ? state.overrides[k] : undefined; }
  function idsFor(i) { const o = overrideOf(i); return o !== undefined ? o : patternIds(i); }
  function tagsFor(i) { return idsFor(i).map(tagById).filter(Boolean); }
  const noteOf = (i) => state.notes[keyOfIdx(i)] || '';
  const extraOf = (i) => state.extras[keyOfIdx(i)] || 0;
  const swapOf = (i) => state.swaps[keyOfIdx(i)] || null;
  function isOffDay(i) { const t = tagsFor(i); return t.length > 0 && t.every((x) => !hasSchedule(x)); }
  function isWorkDay(i) { return tagsFor(i).some(hasSchedule); }

  /* Turno de otra persona (compartido) */
  function sharedTags(sp, i) {
    const k = keyOfIdx(i);
    const ids = hasOwn(sp.overrides, k) ? sp.overrides[k] : cycleIds(sp.pattern, i);
    return ids.map((id) => sp.tags.find((t) => t.id === id)).filter(Boolean);
  }
  const sharedById = (id) => state.shared.find((s) => s.id === id) || null;

  /** Intervalos de servicio dentro de [a, b) (minutos absolutos), unidos sin solapes. */
  function mergedIntervals(a, b) {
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
    const out = [];
    for (const [s, e] of iv) {
      const last2 = out[out.length - 1];
      if (last2 && s <= last2[1]) last2[1] = Math.max(last2[1], e); else out.push([s, e]);
    }
    return out;
  }
  function minutesInRange(a, b) { return b <= a ? 0 : mergedIntervals(a, b).reduce((s, [x, y]) => s + y - x, 0); }
  /** Minutos dentro del horario nocturno (22:00–06:00). */
  function nightOverlap(s, e) {
    let m = 0;
    for (let d = Math.floor(s / 1440); d <= Math.floor(e / 1440) + 1; d++) {
      const ws = d * 1440 - 120, we = d * 1440 + 360;
      m += Math.max(0, Math.min(e, we) - Math.max(s, ws));
    }
    return m;
  }

  /** Estadísticas de los días [a, b): horas, horas extra, nocturnidad, festivos y fines de semana. */
  function stats(a, b) {
    const now = nowAbsMin(), t = todayIdx();
    let shift = 0, shiftWorked = 0, nightMin = 0;
    for (const [s, e] of mergedIntervals(a * 1440, b * 1440)) {
      shift += e - s;
      shiftWorked += Math.max(0, Math.min(e, now) - s);
      nightMin += nightOverlap(s, e);
    }
    let extra = 0, extraWorked = 0, nights = 0, holWorked = 0, sat = 0, sun = 0, swapsN = 0;
    for (let i = a; i < b; i++) {
      const x = extraOf(i);
      if (x) { extra += x; if (i <= t) extraWorked += x; }
      if (swapOf(i)) swapsN++;
      const sched = tagsFor(i).filter(hasSchedule);
      if (!sched.length) continue;
      if (holidayOf(i)) holWorked++;
      const wd = partsOf(i).wd;
      if (wd === 5) sat++; else if (wd === 6) sun++;
      if (sched.some((tg) => { const s = i * 1440 + toMin(tg.start); return nightOverlap(s, s + shiftMin(tg)) >= 120; })) nights++;
    }
    return { total: shift + extra, worked: shiftWorked + extraWorked, extra, nightMin, nights, holWorked, sat, sun, swapsN };
  }
  const monthStats = (y, m) => stats(monthStartIdx(y, m), monthStartIdx(y, m + 1));
  const yearStats = (y) => stats(monthStartIdx(y, 0), monthStartIdx(y + 1, 0));

  function nextDayOff(from) {
    for (let i = from + 1; i <= from + 400; i++) if (isOffDay(i)) return i;
    return null;
  }

  /* ================= 2.0 · ¿Cuándo libramos juntos? ================= */
  // Un día «libre» es el que tiene etiquetas y ninguna con horario (Libre, Vacaciones, Baja…), igual que «Próximo libre».
  function sharedOffDay(sp, i) { const t = sharedTags(sp, i); return t.length > 0 && t.every((x) => !hasSchedule(x)); }
  let juntosCon = null; // id de la persona elegida, o 'all' (todas a la vez)
  function juntosIds() {
    if (!state.shared.length) return [];
    if (juntosCon === 'all' && state.shared.length > 1) return state.shared.map((s) => s.id);
    if (!sharedById(juntosCon)) juntosCon = state.shared[0].id;
    return [juntosCon];
  }
  /** Días libres en común desde `from` (incluido) durante `days` días, como mucho `max`. */
  function commonOffDays(ids, from, days, max) {
    const out = [];
    const people = ids.map(sharedById).filter(Boolean);
    if (!people.length) return out;
    for (let i = from; i < from + days && out.length < max; i++) {
      if (isOffDay(i) && people.every((sp) => sharedOffDay(sp, i))) out.push(i);
    }
    return out;
  }
  const juntosNombres = (ids) => {
    const n = ids.map((id) => (sharedById(id) || {}).name).filter(Boolean);
    return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0] || '';
  };
  function juntoRowHTML(i, ids) {
    const t = todayIdx(), p = partsOf(i), d = i - t;
    const finde = p.wd >= 5;
    const otros = ids.map(sharedById).filter(Boolean).map((sp) => chips(sharedTags(sp, i))).join('');
    return `<button class="junto" data-action="day" data-idx="${i}">
      <span class="j-d"><span>${WD_SHORT[p.wd]}</span><b class="num">${p.d}</b><span>${MONTHS_SHORT[p.m]}</span></span>
      <span class="j-chips">${chips(tagsFor(i))}<i aria-hidden="true">+</i>${otros}</span>
      <span class="j-cuando"><span>${d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `En <span class="num">${d}</span> días`}</span>${finde ? '<em>Finde</em>' : ''}${holidayOf(i) ? '<em>Festivo</em>' : ''}</span>
    </button>`;
  }
  function juntosHTML() {
    if (!state.shared.length) {
      return `<div class="panel"><h2 class="label">¿Cuándo libramos juntos?</h2>
        <p class="small muted" style="margin:0">Añade el turno de tu pareja, un familiar o un compañero y verás los días que libráis a la vez.</p>
        <div class="btn-row"><button class="btn" data-action="goto-personas">Añadir persona</button></div></div>`;
    }
    const ids = juntosIds();
    const t = todayIdx();
    const dias = commonOffDays(ids, t, 180, 5);
    // Con quién: cada turno recibido y, si hay varios, «Todos» (días que libráis todos a la vez)
    const sel = `<div class="seg seg-scroll" role="group" aria-label="Con quién">${state.shared.map((s) => `<button data-action="juntos-con" data-id="${esc(s.id)}" aria-pressed="${ids.length === 1 && ids[0] === s.id}">${esc(s.name)}</button>`).join('')}${state.shared.length > 1 ? `<button data-action="juntos-con" data-id="all" aria-pressed="${ids.length > 1}">Todos</button>` : ''}</div>`;
    const findes = commonOffDays(ids, t, 180, 400).filter((i) => partsOf(i).wd >= 5).length;
    return `<div class="panel">
      <div class="row-between" style="margin-bottom:10px"><h2 class="label" style="margin:0">¿Cuándo libramos juntos?</h2></div>
      ${sel}
      ${dias.length ? `<div class="juntos">${dias.map((i) => juntoRowHTML(i, ids)).join('')}</div>
        <div class="row-between" style="margin-top:10px"><span class="small muted">${findes ? `<span class="num">${findes}</span> ${findes === 1 ? 'día de fin de semana' : 'días de fin de semana'} juntos en 6 meses` : 'Ningún fin de semana juntos en 6 meses'}</span>
        <button class="btn btn-ghost" data-action="juntos-mas" style="min-height:30px;padding:0 4px;color:var(--accent)">Ver más</button></div>`
        : `<p class="small muted" style="margin:8px 0 0">No coincidís en ningún día libre en los próximos 6 meses${ids.length > 1 ? ' (todos a la vez)' : ''}.</p>`}
    </div>`;
  }
  function openJuntosSheet() {
    const ids = juntosIds();
    const t = todayIdx();
    const dias = commonOffDays(ids, t, 366, 120);
    let mes = -1, html = '';
    for (const i of dias) {
      const p = partsOf(i);
      if (p.m !== mes) { mes = p.m; html += `<h3 class="label" style="margin:16px 0 6px">${esc(cap(MONTHS[p.m]))} <span class="num">${p.y}</span></h3>`; }
      html += juntoRowHTML(i, ids);
    }
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Libres con ${esc(juntosNombres(ids))}</h2>
      <p class="sheet-sub">Los próximos 12 meses · <span class="num">${dias.length}</span> ${dias.length === 1 ? 'día' : 'días'}. Toca uno para verlo o cambiarlo.</p>
      <div class="juntos">${html || '<p class="muted small">No coincidís en ningún día libre.</p>'}</div>
      <div class="btn-row"><button type="button" class="btn" data-action="close-sheet">Cerrar</button></div>`, { type: 'juntos' });
  }

  /* ================= 2.0 · Cuenta atrás ================= */
  /** Lo que se cuenta en Hoy: turnos que te quedan para librar, tus próximos días especiales (vacaciones…) y tus fechas. */
  function countdownItems() {
    const t = todayIdx(), items = [];
    const hayTurno = hasAnyPattern() || Object.keys(state.overrides).length > 0;
    if (hayTurno && !isOffDay(t)) {
      const off = nextDayOff(t);
      if (off !== null) {
        let n = 0;
        for (let i = t; i < off; i++) {
          if (!isWorkDay(i)) continue;
          if (i === t && minutesInRange(nowAbsMin(), (t + 1) * 1440) === 0) continue; // el turno de hoy ya terminó
          n++;
        }
        if (n > 0) items.push({ kind: 'turnos', n, name: n === 1 ? 'turno para librar' : 'turnos para librar', sub: `Libras el ${fmtShort(off)}` });
      }
    }
    for (const cat of state.special.cats) {
      const tag = linkedTag(cat);
      if (!tag) continue;
      const tiene = (i) => tagsFor(i).some((x) => x.id === tag.id);
      if (tiene(t)) { items.push({ kind: 'auto', n: 0, name: cat.name, sub: 'Estás en ello' }); continue; }
      for (let i = t + 1; i <= t + 366; i++) if (tiene(i)) { items.push({ kind: 'auto', n: i - t, name: cat.name, sub: cap(fmtShort(i)) }); break; }
    }
    for (const c of state.countdowns) {
      const d = idxOf(c.date) - t;
      if (d >= 0) items.push({ kind: 'own', id: c.id, n: d, name: c.name, sub: cap(fmtShort(idxOf(c.date))) });
    }
    return items.sort((a, b) => (a.kind === 'turnos' ? -1 : b.kind === 'turnos' ? 1 : a.n - b.n));
  }
  function countdownHTML() {
    const items = countdownItems();
    const cell = (it) => {
      const unidad = it.kind === 'turnos' ? '' : it.n === 1 ? 'día' : 'días';
      const num = it.n === 0 && it.kind !== 'turnos' ? '<b class="cd-n">Hoy</b>' : `<b class="cd-n num">${it.n}</b>${unidad ? `<small>${unidad}</small>` : ''}`;
      const attrs = it.kind === 'own' ? `data-action="cd-edit" data-id="${esc(it.id)}"` : it.kind === 'auto' ? 'data-action="nav" data-view="dias"' : '';
      return `<${attrs ? 'button' : 'div'} class="cd${it.kind === 'turnos' ? ' cd-turnos' : ''}" ${attrs}>
        <span class="cd-num">${num}</span><span class="cd-name">${esc(it.name)}</span><span class="cd-sub">${esc(it.sub)}</span></${attrs ? 'button' : 'div'}>`;
    };
    return `<div class="panel">
      <div class="row-between" style="margin-bottom:10px"><h2 class="label" style="margin:0">Cuenta atrás</h2>
        <button class="btn btn-ghost" data-action="cd-new" style="min-height:30px;padding:0 4px;color:var(--accent)">Añadir fecha</button></div>
      ${items.length ? `<div class="cds">${items.map(cell).join('')}</div>`
        : '<p class="small muted" style="margin:0">Añade una fecha que estés esperando: un viaje, un examen, el fin de un contrato… Tus vacaciones salen solas cuando las marcas en el calendario.</p>'}
    </div>`;
  }
  function openCountdownSheet(id) {
    const c = id ? state.countdowns.find((x) => x.id === id) : null;
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${c ? 'Editar fecha' : 'Nueva cuenta atrás'}</h2>
      <form id="cdForm" novalidate>
        <input type="hidden" name="cid" value="${c ? esc(c.id) : ''}">
        <label class="field"><span>Nombre</span><input class="input" name="name" maxlength="30" placeholder="Viaje a Roma" autocomplete="off" value="${c ? esc(c.name) : ''}"></label>
        <label class="field"><span>Fecha</span><input class="input" type="date" name="date" min="${todayKey()}" value="${c ? c.date : keyOfIdx(todayIdx() + 30)}"></label>
        <p class="error" id="cdError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-primary">${c ? 'Guardar' : 'Añadir'}</button>
          ${c ? `<button type="button" class="btn btn-danger" data-action="cd-del" data-id="${esc(c.id)}">Quitar</button>` : '<button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>'}</div>
      </form>`, { type: 'cd' });
  }
  function saveCountdown(form) {
    const name = form.name.value.trim().slice(0, 30);
    if (!name) { $('#cdError').textContent = 'Escribe un nombre.'; return; }
    if (!isValidKey(form.date.value)) { $('#cdError').textContent = 'Elige la fecha.'; return; }
    if (idxOf(form.date.value) < todayIdx()) { $('#cdError').textContent = 'Elige hoy o una fecha futura.'; return; }
    const id = form.cid.value; // (no se llama «id»: taparía form.id y el formulario no se reconocería)
    const c = id && state.countdowns.find((x) => x.id === id);
    if (c) Object.assign(c, { name, date: form.date.value });
    else {
      if (state.countdowns.length >= 12) { $('#cdError').textContent = 'Has llegado al máximo de 12 fechas.'; return; }
      state.countdowns.push({ id: uid(), name, date: form.date.value });
    }
    save(); closeSheet(); render(); toast(c ? 'Fecha guardada' : 'Cuenta atrás añadida');
  }
  function dayName(tags) { return tags.length ? tags.map((t) => t.name).join(' + ') : 'Sin turno'; }
  function dayTime(tags) {
    if (!tags.length) return 'Configura el turno fijo';
    const sch = tags.filter(hasSchedule);
    if (!sch.length) return 'Sin servicio';
    const total = sch.reduce((s, t) => s + shiftMin(t), 0);
    return `${sch.map((t) => `${t.start} – ${t.end}`).join('\n')} · ${fmtDur(total)}`;
  }

  /* ================= Festivos ================= */

  let holidayCache = {};
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return Math.round(Date.UTC(y, month - 1, day) / DAY_MS);
  }
  function holidaysOfYear(y) {
    if (holidayCache[y]) return holidayCache[y];
    const map = {};
    const hs = state.holidays;
    const add = (i, name) => { map[keyOfIdx(i)] = name; };
    if (hs.national) {
      [[0, 1, 'Año Nuevo'], [0, 6, 'Epifanía del Señor'], [4, 1, 'Fiesta del Trabajo'], [7, 15, 'Asunción de la Virgen'],
       [9, 12, 'Fiesta Nacional de España'], [10, 1, 'Todos los Santos'], [11, 6, 'Día de la Constitución'],
       [11, 8, 'Inmaculada Concepción'], [11, 25, 'Navidad']].forEach(([m, d, n]) => add(monthStartIdx(y, m) + d - 1, n));
      add(easter(y) - 2, 'Viernes Santo');
    }
    if (hs.thursday) add(easter(y) - 3, 'Jueves Santo');
    if (hs.easterMonday) add(easter(y) + 1, 'Lunes de Pascua');
    for (const c of hs.custom) {
      const [cy, cm, cd] = c.date.split('-').map(Number);
      if (c.yearly) { const k = keyOf(y, cm - 1, cd); if (isValidKey(k)) map[k] = c.name; }
      else if (cy === y) map[c.date] = c.name;
    }
    holidayCache[y] = map;
    return map;
  }
  function holidayOf(i) { return holidaysOfYear(partsOf(i).y)[keyOfIdx(i)] || ''; }

  /* ================= Días especiales ================= */

  const catById = (id) => state.special.cats.find((c) => c.id === id) || null;
  function linkedTag(cat) {
    if (!state.special.link) return null;
    const n = normName(cat.name);
    return state.tags.find((t) => normName(t.name) === n) || null;
  }
  /** ¿Es día de trabajo según el turno fijo? (sin turno fijo, todos lo son) */
  function isPatternWork(i) {
    if (!patternAt(state.pattern, i).cycle.length) return true;
    return patternIds(i).some((id) => hasSchedule(tagById(id)));
  }
  /** Coste de un periodo (lista de días de trabajo seguidos) según la regla. */
  function periodCosts(run, rule) {
    if (rule.mode === 'turnos') return turnDayCosts(run, rule);
    return run.map((i, k) => {
      let mult = 1;
      if (k === 0 && rule.firstX2) mult++;
      if (k === run.length - 1 && rule.lastX2) mult++;
      return rule.perDay * mult;
    });
  }
  /** Días gastados de una categoría asociada a una etiqueta, en el año y.
      Un periodo es una serie de días de trabajo marcados con la etiqueta; los días libres
      del turno fijo que hay en medio no lo cortan (irse dos turnos seguidos es un solo periodo).
      Lo corta un día de trabajo que no está marcado. */
  /** Días marcados con la etiqueta entre a y b (sin incluir b), cada uno con lo que gasta. */
  function costList(cat, tag, a, b) {
    const rule = cat.rule, list = [];
    let periods = 0;
    if (rule.mode === 'natural') {
      for (let i = a; i < b; i++) if (idsFor(i).includes(tag.id)) list.push({ i, c: 1 });
      return { list, periods: null };
    }
    let run = [];
    const flush = () => {
      if (!run.length) return;
      const costs = periodCosts(run, rule);
      let inside = false;
      run.forEach((i, k) => { if (i >= a && i < b) { inside = true; list.push({ i, c: costs[k] }); } });
      if (inside) periods++;
      run = [];
    };
    // Se mira un margen antes y después para no partir periodos que cruzan el límite.
    for (let i = a - 60; i < b + 60; i++) {
      if (!isPatternWork(i)) continue;
      if (idsFor(i).includes(tag.id)) run.push(i); else flush();
    }
    flush();
    return { list, periods };
  }
  /** Con prórroga, los días del principio de y+1 (hasta la fecha fijada) gastan primero lo que
      le quede al año y. Devuelve lo que y se queda de y+1. */
  function carryOut(cat, tag, y, memo) {
    if (hasOwn(memo, y)) return memo[y];
    let res = { total: 0, past: 0 };
    const until = cat.until && cat.until[y];
    if (until && y > memo.from) {
      const own = costList(cat, tag, monthStartIdx(y, 0), monthStartIdx(y + 1, 0)).list.reduce((s, x) => s + x.c, 0);
      const base = own - carryOut(cat, tag, y - 1, memo).total + ((cat.adjust && cat.adjust[y]) || 0);
      let left = Math.max(0, cat.total - base);
      const t = todayIdx();
      for (const { i, c } of costList(cat, tag, monthStartIdx(y + 1, 0), idxOf(until) + 1).list) {
        if (left <= 0) break;
        const take = Math.min(c, left);
        left -= take; res.total += take; if (i <= t) res.past += take;
      }
    }
    memo[y] = res;
    return res;
  }
  function linkedCost(cat, tag, y) {
    const t = todayIdx(), memo = { from: y - 4 };
    const own = costList(cat, tag, monthStartIdx(y, 0), monthStartIdx(y + 1, 0));
    let past = 0, future = 0;
    for (const { i, c } of own.list) { if (i <= t) past += c; else future += c; }
    const inn = carryOut(cat, tag, y - 1, memo), out = carryOut(cat, tag, y, memo);
    // Lo que se lleva el año anterior sale de los primeros días del año: casi siempre ya disfrutados.
    const innPast = Math.min(inn.past, past);
    past += out.past - innPast; future += (out.total - out.past) - (inn.total - innPast);
    return { past, future, days: own.list.length, periods: own.periods, carryIn: inn.total, carryOut: out.total };
  }  function catUsage(cat, y) {
    const tag = linkedTag(cat);
    const adjust = (cat.adjust && cat.adjust[y]) || 0;
    if (tag) {
      const c = linkedCost(cat, tag, y);
      const used = c.past + c.future + adjust;
      return { linked: tag, used, past: c.past, future: c.future, days: c.days, periods: c.periods, adjust, left: cat.total - used, carryIn: c.carryIn, carryOut: c.carryOut };
    }
    const used = (state.special.used[cat.id] && state.special.used[cat.id][y]) || 0;
    return { linked: null, used, past: used, future: 0, days: used, periods: null, adjust: 0, left: cat.total - used };
  }
  /** Ejemplo con el turno fijo: cuánto cuesta irse 1 turno y 2 turnos seguidos. */
  function rulePreview(rule) {
    if (!patternAt(state.pattern, todayIdx()).cycle.length) return null;
    const t = todayIdx();
    let s = null;
    for (let i = t; i < t + 400; i++) if (isPatternWork(i) && !isPatternWork(i - 1)) { s = i; break; }
    if (s === null) return null;
    const runs = [];
    let i = s;
    for (let r = 0; r < 2; r++) {
      const run = [];
      while (isPatternWork(i) && run.length < 60) { run.push(i); i++; }
      runs.push(run);
      while (!isPatternWork(i) && i < s + 400) i++;
    }
    const cost = (list) => rule.mode === 'natural' ? null : periodCosts(list, rule).reduce((x, y) => x + y, 0);
    return { n1: runs[0].length, c1: cost(runs[0]), n2: runs[0].length + runs[1].length, c2: cost(runs[0].concat(runs[1])) };
  }
  const fmtDays = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));

  /* ================= 2.1.1 · Conteo por turnos ================= */

  /* Un «turno» es un bloque seguido de días de trabajo del turno fijo. Cuánto gasta irse 1, 2 o 3
     turnos lo dice cada persona en cada categoría (depende de su destino). */

  /** Primer y último día del turno (bloque) al que pertenece el día de trabajo i. */
  function turnoBlock(i) {
    let s = i, e = i;
    while (s > i - 60 && isPatternWork(s - 1)) s--;
    while (e < i + 60 && isPatternWork(e + 1)) e++;
    return [s, e];
  }
  /** Los próximos n turnos a partir de hoy (cada uno, la lista de sus días de trabajo). */
  function nextTurnos(n) {
    const out = [], t = todayIdx();
    if (!patternAt(state.pattern, t).cycle.length) return out;
    for (let i = t; i < t + 500 && out.length < n; i++) {
      if (!isPatternWork(i) || isPatternWork(i - 1)) continue;
      const [s, e] = turnoBlock(i);
      out.push(Array.from({ length: e - s + 1 }, (_, k) => s + k));
    }
    return out;
  }
  /** Coste de irse n turnos enteros. Más allá de 3, cada turno suma lo mismo que del 2.º al 3.º. */
  function turnCost(rule, n) {
    if (n <= 0) return 0;
    const [c1, c2, c3] = rule.costs;
    if (n === 1) return c1;
    if (n === 2) return c2;
    return c3 + (n - 3) * (c3 - c2);
  }
  /** Turnos enteros, días sueltos y coste de un periodo (días de trabajo marcados). */
  function periodTurns(days, rule) {
    const blocks = new Map();
    for (const i of days) {
      const [s, e] = turnoBlock(i);
      const b = blocks.get(s) || { len: e - s + 1, n: 0 };
      b.n++;
      blocks.set(s, b);
    }
    let full = 0, loose = 0, looseCost = 0;
    for (const b of blocks.values()) {
      if (b.n >= b.len) full++;
      else { loose += b.n; looseCost += Math.min(b.n * rule.loose, rule.costs[0]); }
    }
    return { full, loose, cost: turnCost(rule, full) + looseCost };
  }
  /** Reparte el coste del periodo día a día (para separar disfrutados, previstos y años). */
  function turnDayCosts(run, rule) {
    if (!patternAt(state.pattern, run[0]).cycle.length) return run.map(() => 1);
    let prev = 0;
    return run.map((_, k) => {
      const c = periodTurns(run.slice(0, k + 1), rule).cost;
      const d = c - prev;
      prev = c;
      return d;
    });
  }
  const turnRuleText = (r) => `1 turno: ${fmtDays(r.costs[0])} · 2: ${fmtDays(r.costs[1])} · 3: ${fmtDays(r.costs[2])} · día suelto: ${fmtDays(r.loose)}`;

  /** Las preguntas que van dentro de la hoja de la categoría. */
  function turnQuestionsHTML(cat) {
    const t = nextTurnos(3);
    if (!t.length) return '<p class="hint">Configura primero tu turno fijo (Ajustes → Turno): así Tau sabe cuántos días tiene cada turno tuyo.</p>';
    const r = cat.rule;
    let v = ['', '', ''], loose = 1;
    if (r.mode === 'turnos') { v = r.costs; loose = r.loose; }
    else if (r.mode === 'work') {
      // Propuesta a partir de la regla que ya tenías.
      v = [1, 2, 3].map((n) => periodCosts(t.slice(0, n).flat(), r).reduce((x, y) => x + y, 0));
    }
    const dias = (n) => { const d = t.slice(0, n).flat().length; return `${d} ${d === 1 ? 'día' : 'días'} de trabajo`; };
    const ejemplo = t[0].map((i) => chips(patternIds(i).map(tagById).filter(Boolean))).join('');
    const field = (name, label, sub, val) => `<label class="turn-q"><span><b>${label}</b><small>${sub}</small></span>
      <input class="input num" name="${name}" type="number" inputmode="decimal" min="0" max="366" step="0.5" value="${val}" placeholder="—"></label>`;
    return `
      <div class="turn-mine"><span class="small muted">Tu próximo turno, según tu ciclo</span><div class="turn-chips">${ejemplo}</div><span class="small">${dias(1)}</span></div>
      <p class="turn-ask">¿Cuántos días gastas?</p>
      ${field('c1', 'Si te vas 1 turno', dias(1), v[0])}
      ${field('c2', 'Si te vas 2 turnos seguidos', dias(2), v[1])}
      ${field('c3', 'Si te vas 3 turnos seguidos', dias(3), v[2])}
      ${field('loose', 'Un día suelto', 'sin llegar a un turno entero', loose)}
      <p class="hint">Los días libres que quedan en medio no gastan. Con más de 3 turnos, cada uno suma lo mismo que del 2.º al 3.º. Si dejas en blanco el 2.º o el 3.º, Tau lo calcula siguiendo la misma progresión.</p>`;
  }

  function createCatTag(cat) {
    if (state.tags.some((t) => normName(t.name) === normName(cat.name))) return;
    const abbr = cat.name.split(/\s+/).filter((w) => w.length > 2).map((w) => w[0].toUpperCase()).join('').slice(0, 3) || cat.name.slice(0, 2).toUpperCase();
    state.tags.push({ id: uid(), name: cat.name.slice(0, 30), abbr, color: TAG_PALETTE[(state.tags.length * 7) % TAG_PALETTE.length], start: null, end: null, icon: null });
  }

  /* ================= Cambios con compañeros ================= */

  /** Saldo por compañero: positivo, te deben días; negativo, los debes tú. */
  function swapBalances() {
    const bal = {};
    for (const [k, s] of Object.entries(state.swaps)) {
      if (s.settled) continue;
      const n = normName(s.name);
      bal[n] = bal[n] || { name: s.name, n: 0, items: [] };
      bal[n].n += s.dir === 'cubro' ? 1 : -1;
      bal[n].items.push(k);
    }
    return Object.values(bal).sort((x, y) => x.name.localeCompare(y.name, 'es'));
  }
  function swapNames() {
    const seen = new Map();
    for (const s of Object.values(state.swaps)) if (!seen.has(normName(s.name))) seen.set(normName(s.name), s.name);
    return [...seen.values()].slice(0, 30);
  }

  /* ================= Coche compartido ================= */

  const personById = (id) => state.car.people.find((p) => p.id === id) || null;
  const personName = (id) => (personById(id) || { name: '?' }).name;
  function carReady() { return state.car.people.length >= 2 && !!state.car.start; }
  function carModeText() {
    const c = state.car;
    return c.mode === 'run' ? 'Una persona por tanda de días seguidos'
         : c.mode === 'block' ? `Una persona cada ${c.block} días de trabajo`
         : 'Cada día de trabajo cambia';
  }

  /** Quién conduce cada día de trabajo desde el inicio.
      - La cadencia puede ser por día, por bloques de N días o por tandas de días seguidos.
      - «Cambiar la cadencia»: el que falló conduce en el siguiente turno de quien le cubrió.
      - «Anotar»: la cadencia sigue igual y queda una deuda pendiente. */
  function carSim(until) {
    const res = { trips: new Map(), debts: [], pending: [] };
    if (!carReady()) return res;
    const car = state.car;
    const order = car.people.map((p) => p.id);
    const n = order.length;
    let tripNo = 0, runNo = -1, lastWork = null;
    const pending = [];
    for (let i = idxOf(car.start); i <= until; i++) {
      if (!isWorkDay(i)) continue;
      if (lastWork === null || i - lastWork > 1) runNo++;
      lastWork = i;
      const key = keyOfIdx(i);
      const ev = car.events[key];
      if (ev && ev.type === 'skip') { res.trips.set(i, { skip: true }); continue; }
      const slot = car.mode === 'run' ? runNo : car.mode === 'block' ? Math.floor(tripNo / car.block) : tripNo;
      tripNo++;
      const owner = order[slot % n];
      let planned = owner, repayTo = null;
      const k = pending.findIndex((d) => d.creditor === owner);
      if (k >= 0) { planned = pending[k].debtor; repayTo = owner; pending.splice(k, 1); }
      const trip = { owner, planned, driver: planned, repayTo, failed: null, mode: null };
      if (ev && ev.type === 'fail' && ev.actual !== planned && personById(ev.actual)) {
        trip.failed = planned;
        trip.driver = ev.actual;
        trip.mode = ev.mode;
        if (ev.mode === 'auto') pending.push({ debtor: planned, creditor: ev.actual, from: i });
        else res.debts.push({ debtor: planned, creditor: ev.actual, from: i, key, settled: car.settled[key] || null });
      }
      res.trips.set(i, trip);
    }
    res.pending = pending;
    return res;
  }

  /* ================= Tarjeta ================= */

  const colorById = (id) => CARD_COLORS.find((c) => c.id === id) || CARD_COLORS.find((c) => c.id === DEFAULT_CARD);
  /* ---------- Texturas de la tarjeta (dibujadas aquí, sin imágenes externas) ---------- */
  const TEXTURES = [
    { id: 'none', name: 'Sin textura' },
    { id: 'topo', name: 'Curvas de nivel' },
    { id: 'relief', name: 'Relieve' },
    { id: 'guilloche', name: 'Guilloché' },
    { id: 'sonar', name: 'Sonar' },
    { id: 'stars', name: 'Constelaciones' }
  ];
  const texCache = {};
  let texUid = 0;
  function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function topoRings(cx, cy, levels, step, amp, ph) {
    let out = '';
    for (let l = 1; l <= levels; l++) {
      let d = '';
      for (let k = 0; k <= 72; k++) {
        const th = (k / 72) * Math.PI * 2;
        const r = l * step + amp * Math.sin(3 * th + ph + l * 0.3) + amp * 0.6 * Math.sin(5 * th - ph) + amp * 0.4 * Math.cos(2 * th + l * 0.5);
        d += (k ? 'L' : 'M') + (cx + r * Math.cos(th) * 1.35).toFixed(1) + ' ' + (cy + r * Math.sin(th)).toFixed(1);
      }
      const major = l % 4 === 0;
      out += `<path d="${d}Z" stroke-opacity="${major ? 0.26 : 0.12}" stroke-width="${major ? 1.3 : 0.8}"/>`;
    }
    return out;
  }
  /** Contenido SVG (350 × 200) de una textura. Los ids de los filtros son únicos por tarjeta. */
  function textureBody(id) {
    if (id === 'relief') {
      const f = 'tx' + (++texUid);
      return `<filter id="${f}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="5" seed="3"/>
        <feDiffuseLighting surfaceScale="6" lighting-color="#fff"><feDistantLight azimuth="235" elevation="38"/></feDiffuseLighting>
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.1 0 0 0 -0.55"/></filter>
        <rect width="350" height="200" filter="url(#${f})" opacity="0.5"/>`;
    }
    if (texCache[id]) return texCache[id];
    let s = '';
    if (id === 'topo') s = `<g fill="none" stroke="#fff">${topoRings(250, 70, 14, 13, 6, 0.4)}${topoRings(40, 200, 9, 14, 5, 2)}</g>`;
    else if (id === 'guilloche') {
      s = '<g fill="none" stroke="#fff" stroke-opacity="0.11" stroke-width="0.6">';
      for (let j = 0; j < 22; j++) {
        let d = '';
        for (let k = 0; k <= 180; k++) {
          const th = (k / 180) * Math.PI * 2, r = 46 + j * 2.2 + 10 * Math.sin(12 * th + j * 0.35);
          d += (k ? 'L' : 'M') + (260 + r * Math.cos(th)).toFixed(1) + ' ' + (95 + r * Math.sin(th)).toFixed(1);
        }
        s += `<path d="${d}Z"/>`;
      }
      for (let j = 0; j < 10; j++) {
        let d = '';
        for (let x = 0; x <= 350; x += 4) d += (x ? 'L' : 'M') + x + ' ' + (178 + j * 2 + 5 * Math.sin(x / 9 + j * 0.5)).toFixed(1);
        s += `<path d="${d}"/>`;
      }
      s += '</g>';
    } else if (id === 'sonar') {
      s = '<g fill="none" stroke="#fff">';
      for (let r = 14; r < 480; r += 14) s += `<circle cx="330" cy="20" r="${r}" stroke-opacity="${r % 56 === 0 ? 0.22 : 0.09}"/>`;
      s += '<path d="M330 20 L60 200" stroke-opacity="0.18"/></g>';
    } else if (id === 'stars') {
      const rnd = seeded(11);
      for (let k = 0; k < 70; k++) {
        const x = rnd() * 350, y = rnd() * 200;
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rnd() * 1.1 + 0.3).toFixed(2)}" fill="#fff" fill-opacity="${(rnd() * 0.5 + 0.2).toFixed(2)}"/>`;
      }
      const c = [[210, 40], [235, 62], [262, 55], [290, 80], [300, 118], [270, 130]];
      s += `<polyline points="${c.map((q) => q.join(',')).join(' ')}" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="0.7"/>` +
        c.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="1.8" fill="#fff" fill-opacity="0.7"/>`).join('');
    }
    return (texCache[id] = s);
  }
  function textureSVG(id, cls = 'tcard-tex') {
    if (!id || id === 'none') return '';
    return `<svg class="${cls}" viewBox="0 0 350 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${textureBody(id)}</svg>`;
  }

  /* ---------- Composiciones de la tarjeta (350 × 200), una por colección ---------- */
  function sv(x, y, texto, size, fill, weight = 400, o = {}) {
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.l ? ` letter-spacing="${o.l}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}${o.serif ? ' class="serif"' : ''}>${esc(texto)}</text>`;
  }
  const rc = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const tauT = (x, y, size, fill, o = {}) => sv(x, y, 'τ', size, fill, o.w || 700, { a: 'middle', serif: true, op: o.op });
  /** Cuerpo de letra que hace caber un texto en un ancho dado. */
  const fit = (texto, base, ancho) => Math.round(Math.min(base, ancho / (Math.max(1, texto.length) * 0.55)) * 10) / 10;
  let brushed = null;
  function brushedLines() {
    if (brushed) return brushed;
    const rnd = seeded(13);
    let out = '';
    for (let i = 0; i < 130; i++) out += rc((rnd() * 350 - 60).toFixed(1), (rnd() * 200).toFixed(1), (60 + rnd() * 140).toFixed(0), 0.6, i % 2 ? '#fff' : '#000', `opacity="${i % 2 ? 0.07 : 0.09}"`);
    return (brushed = out);
  }
  /** d: { name, time, abbr, user, day, wd, mes, hol, start, end, dur } */
  const COMPOSICIONES = {
    'Universo': (c, d) =>
      sv(175, 30, c.name.toUpperCase(), 10, c.accent, 700, { a: 'middle', l: 5 }) +
      sv(175, 96, d.name, fit(d.name, 36, 310), c.ink, 300, { a: 'middle' }) +
      sv(175, 120, d.time, fit(d.time, 13, 310), c.ink, 400, { a: 'middle', op: 0.8 }) +
      (d.hol ? sv(175, 140, d.hol, fit(d.hol, 10, 300), c.accent, 600, { a: 'middle' }) : '') +
      rc(40, 166, 108, 0.8, c.ink, 'opacity=".3"') + rc(202, 166, 108, 0.8, c.ink, 'opacity=".3"') + tauT(175, 176, 36, c.accent) +
      sv(40, 188, d.user, fit(d.user, 9, 108), c.ink, 600, { l: 2, op: 0.7 }) +
      sv(310, 188, `${d.wd3} ${d.day}`, 9, c.ink, 600, { a: 'end', l: 2, op: 0.7 }),
    'Océano': (c, d) => {
      const horas = d.start
        ? sv(22, 178, d.dur, 12, c.accent, 600) + sv(328, 152, d.start, 20, c.ink, 400, { a: 'end' }) + sv(328, 178, d.end, 20, c.ink, 400, { a: 'end', op: 0.65 })
        : sv(22, 178, d.time, 12, c.accent, 600);
      return tauT(36, 44, 40, c.accent) + sv(328, 34, c.name.toUpperCase(), 10, c.ink, 600, { a: 'end', l: 4, op: 0.7 }) +
        rc(22, 62, 306, 0.8, c.ink, 'opacity=".28"') + sv(22, 84, d.user, fit(d.user, 9, 170), c.ink, 600, { l: 3, op: 0.65 }) +
        sv(328, 84, d.hol ? d.hol.toUpperCase() : `${d.wd3} ${d.day} ${d.mes}`, d.hol ? fit(d.hol, 9, 130) : 9, c.ink, 600, { a: 'end', l: 1, op: 0.65 }) +
        sv(21, 152, d.name, fit(d.name, 42, 215), c.ink, 600) + horas;
    },
    'Fuego': (c, d) =>
      rc(0, 0, 92, 200, c.accent) + tauT(46, 108, 76, c.from) + sv(46, 176, d.abbr, fit(d.abbr, 20, 72), c.from, 700, { a: 'middle' }) +
      sv(116, 36, c.name.toUpperCase(), 10, c.accent, 700, { l: 4 }) +
      sv(115, 100, d.name, fit(d.name, 36, 215), c.ink, 600) + sv(116, 124, d.time, fit(d.time, 13, 215), c.ink, 400, { op: 0.85 }) +
      (d.hol ? sv(116, 140, d.hol, fit(d.hol, 10, 210), c.accent, 600) : '') +
      rc(116, 148, 212, 0.8, c.ink, 'opacity=".3"') + sv(116, 174, d.user, fit(d.user, 10, 140), c.ink, 600, { l: 3, op: 0.8 }) +
      sv(328, 174, `${d.wd3} ${d.day}`, 10, c.ink, 600, { a: 'end', l: 2, op: 0.8 }),
    'Jungla': (c, d) =>
      sv(72, 108, String(d.day), 72, c.accent, 300, { a: 'middle' }) + sv(72, 134, d.wd.toUpperCase(), 9, c.ink, 600, { a: 'middle', l: 3, op: 0.7 }) +
      rc(134, 28, 0.8, 144, c.ink, 'opacity=".3"') + sv(156, 42, c.name.toUpperCase(), 10, c.ink, 600, { l: 4, op: 0.7 }) +
      (d.hol ? sv(156, 62, d.hol, fit(d.hol, 10, 175), c.accent, 600) : '') +
      sv(155, 100, d.name, fit(d.name, 34, 180), c.ink, 600) + sv(156, 124, d.time, fit(d.time, 13, 180), c.ink, 400, { op: 0.85 }) +
      sv(156, 168, d.user, fit(d.user, 10, 135), c.ink, 600, { l: 3, op: 0.75 }) + tauT(314, 170, 34, c.accent),
    'Japón': (c, d) =>
      rc(268, 0, 0.8, 200, c.ink, 'opacity=".35"') + sv(24, 32, `${d.wd.toUpperCase()} ${d.day}`, 10, c.ink, 600, { l: 3, op: 0.7 }) +
      (d.hol ? sv(24, 50, d.hol, fit(d.hol, 10, 225), c.ink, 600, { op: 0.85 }) : '') +
      sv(23, 104, d.name, fit(d.name, 34, 232), c.ink, 400) + sv(24, 126, d.time, fit(d.time, 13, 232), c.ink, 400, { op: 0.8 }) +
      sv(24, 176, d.user, fit(d.user, 10, 220), c.ink, 600, { l: 3, op: 0.8 }) +
      rc(294, 22, 30, 30, c.seal) + tauT(309, 45, 24, '#F3EEE4') +
      `<text transform="translate(309 70) rotate(90)" font-size="10" font-weight="600" letter-spacing="4" fill="${c.ink}">${esc(c.name.toUpperCase())}</text>`,
    'Desierto': (c, d) =>
      rc(0, 144, 350, 56, c.band) + sv(24, 36, d.hol ? `${c.name} · ${d.hol}`.toUpperCase() : c.name.toUpperCase(), d.hol ? fit(`${c.name} · ${d.hol}`, 10, 240) : 10, c.ink, 700, { l: d.hol ? 1 : 4, op: 0.75 }) +
      sv(23, 96, d.name, fit(d.name, 36, 260), c.ink, 600) + sv(24, 120, d.time, fit(d.time, 13, 300), c.ink, 400, { op: 0.85 }) +
      tauT(314, 52, 44, c.ink) + sv(24, 177, d.user, fit(d.user, 11, 230), c.bink, 600, { l: 3 }) +
      sv(326, 181, d.abbr, fit(d.abbr, 24, 70), c.bink, 700, { a: 'end' }),
    'Glaciar': (c, d) =>
      rc(0, 0, 6, 200, c.bar) + sv(26, 34, 'Tau', 14, c.ink, 700) + sv(326, 34, c.name.toUpperCase(), 10, c.ink, 600, { a: 'end', l: 3, op: 0.7 }) +
      rc(26, 48, 300, 0.8, c.ink, 'opacity=".3"') + sv(25, 96, d.name, fit(d.name, 34, 245), c.ink, 300) + tauT(304, 100, 50, c.bar, { w: 400 }) +
      rc(26, 122, 300, 0.8, c.ink, 'opacity=".3"') +
      [['ENTRADA', d.start || '—', 26], ['SALIDA', d.end || '—', 116], ['HORAS', d.dur || '—', 206]].map(([k, v, x]) =>
        sv(x, 142, k, 9, c.ink, 600, { l: 2, op: 0.6 }) + sv(x, 162, v, 16, c.ink, 600)).join('') +
      sv(26, 188, d.user, fit(d.user, 9, 150), c.ink, 600, { l: 3, op: 0.65 }) +
      sv(326, 188, d.hol ? d.hol.toUpperCase() : `${d.wd3} ${d.day} ${d.mes}`, d.hol ? fit(d.hol, 9, 130) : 9, c.ink, 600, { a: 'end', l: 1, op: 0.65 }),
    'Metales': (c, d) =>
      brushedLines() + rc(10, 10, 330, 180, 'none', `stroke="${c.edge}" stroke-width=".9" rx="8"`) +
      tauT(280, 134, 108, '#000', { op: 0.3 }) + tauT(278.8, 132.8, 108, c.ink, { op: 0.9 }) +
      sv(28, 40, c.name.toUpperCase(), 10, c.ink, 700, { l: 5, op: 0.85 }) +
      (d.hol ? sv(28, 58, d.hol, fit(d.hol, 10, 200), c.ink, 600, { op: 0.85 }) : '') +
      sv(27, 106, d.name, fit(d.name, 34, 200), c.ink, 600) + sv(28, 128, d.time, fit(d.time, 13, 205), c.ink, 400, { op: 0.85 }) +
      sv(28, 172, d.user, fit(d.user, 10, 220), c.ink, 600, { l: 4, op: 0.85 }) +
      sv(322, 172, d.abbr, fit(d.abbr, 20, 60), c.ink, 700, { a: 'end' })
  };

  function cardHTML(i, opts = {}) {
    const ap = state.appearance;
    const col = colorById(opts.card || ap.card);
    const tags = opts.tags !== undefined ? opts.tags : tagsFor(i);
    const p = partsOf(i);
    const top = i === todayIdx() ? `Hoy · ${WD_LONG[p.wd]} ${p.d}` : `${cap(WD_LONG[p.wd])} ${p.d} ${MONTHS_SHORT[p.m]}`;
    const name = dayName(tags);
    const user = (opts.name !== undefined ? opts.name : ap.name).trim();
    const el = opts.button ? 'button' : 'div';
    const hol = holidayOf(i) || '';
    const time = dayTime(tags).replace(/\n/g, ' / ');
    const sch = tags.filter(hasSchedule);
    const d = {
      name, time, user: user.toLocaleUpperCase('es-ES'), hol,
      abbr: tags.length ? tags.map((t) => t.abbr).join('·') : '–',
      day: p.d, wd: WD_LONG[p.wd], wd3: WD_LONG[p.wd].slice(0, 3).toUpperCase(), mes: MONTHS_SHORT[p.m].toUpperCase(),
      start: sch.length ? sch[0].start : '', end: sch.length ? sch[sch.length - 1].end : '',
      dur: sch.length ? fmtDur(sch.reduce((s, t) => s + shiftMin(t), 0)) : ''
    };
    const label = `${top}${hol ? `, ${hol}` : ''}: ${name}. ${time}`;
    const attrs = opts.button ? ` data-action="day" data-idx="${i}" aria-label="${esc(label)}. Cambiar este día"` : ` role="img" aria-label="${esc(label)}"`;
    return `<${el} class="tcard${col.light ? ' clara' : ''}${opts.big ? ' big' : ''}" style="background:${col.muestra}"${attrs}>
      ${textureSVG(opts.texture !== undefined ? opts.texture : ap.texture)}
      <svg class="tcard-art" viewBox="0 0 350 200" aria-hidden="true">${COMPOSICIONES[col.group](col, d)}</svg>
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
  let slideDir = null;

  const ARROW_L = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
  const EXPAND = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  const slideCls = () => (slideDir && !reducedMotion() ? ` slide-${slideDir}` : '');

  function dayMarks(i) {
    return (overrideOf(i) !== undefined ? '<i class="mark" title="Cambio de un día"></i>' : '') +
           (noteOf(i) ? '<i class="nmark" title="Tiene nota"></i>' : '') +
           (extraOf(i) || swapOf(i) ? '<i class="xmark" title="Horas extra o cambio con compañero"></i>' : '');
  }
  function dayLabel(i) {
    const t = tagsFor(i);
    const hol = holidayOf(i);
    return `${fmtLongDate(i)}${hol ? ' (' + hol + ')' : ''}${t.length ? ': ' + dayName(t) : ''}${overrideOf(i) !== undefined ? ' (cambio de un día)' : ''}${extraOf(i) ? '. Horas extra: ' + fmtDur(extraOf(i)) : ''}${noteOf(i) ? '. Nota: ' + noteOf(i) : ''}`;
  }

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
    return rows ? `<div class="panel"><h2 class="label">${esc(title)}</h2><div class="notes-list">${rows}</div></div>` : '';
  }

  function weekHTML(t) {
    const mon = t - partsOf(t).wd;
    let html = '';
    for (let i = mon; i < mon + 7; i++) {
      const q = partsOf(i);
      html += `<button class="wday${i === t ? ' is-today' : ''}${holidayOf(i) ? ' is-hol' : ''}" data-action="day" data-idx="${i}" aria-label="${esc(dayLabel(i))}">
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
    const cmp = opts.compare ? sharedById(opts.compare) : null;
    let cells = WD_INIT.map((d) => `<div class="cal-h">${d}</div>`).join('');
    for (let k = 0; k < partsOf(first).wd; k++) cells += '<div class="mday is-other" aria-hidden="true"></div>';
    for (let i = first; i < next; i++) {
      const tags = tagsFor(i);
      const c = tags[0];
      const bg = c ? `background:${rgba(c.color, 0.16)};border-color:${rgba(c.color, 0.38)}` : '';
      let other = '', both = false;
      if (cmp) {
        const ot = sharedTags(cmp, i);
        other = `<span class="cmp">${chips(ot)}</span>`;
        both = isOffDay(i) && sharedOffDay(cmp, i);
      }
      const cls = (i === t ? ' is-today' : '') + (opts.dimPast && i < t ? ' is-past' : '') + (holidayOf(i) ? ' is-hol' : '') + (both ? ' both-off' : '') + (cmp ? ' has-cmp' : '');
      cells += `<button class="mday${cls}" style="${bg}" data-action="day" data-idx="${i}" aria-label="${esc(dayLabel(i))}">
        ${dayMarks(i)}
        <span class="mday-d num">${partsOf(i).d}</span>
        ${chips(tags)}${other}
      </button>`;
    }
    return `<div class="cal${opts.compact ? ' compact' : ''}${opts.anim ? slideCls() : ''}">${cells}</div>`;
  }

  function statHours(mm, label) {
    const pct = mm.total ? Math.min(100, (mm.worked / mm.total) * 100) : 0;
    return `<div class="stat-value num">${durHTML(mm.worked)}</div>
      <div class="stat-sub">trabajadas de <span class="num">${esc(fmtDur(mm.total))}</span> ${label}</div>
      <div class="bar" aria-hidden="true"><span style="width:${pct.toFixed(1)}%"></span></div>`;
  }

  function backupReminderHTML() {
    const hasData = hasAnyPattern() || Object.keys(state.overrides).length || Object.keys(state.notes).length;
    if (!hasData) return '';
    const now = Date.now();
    if (state.backupSnooze && now - Date.parse(state.backupSnooze) < 7 * DAY_MS) return '';
    const last = state.lastBackup ? Date.parse(state.lastBackup) : null;
    if (last && now - last < BACKUP_DAYS * DAY_MS) return '';
    const txt = last ? `Hace ${Math.floor((now - last) / DAY_MS)} días que no haces una copia de seguridad.` : 'Todavía no has hecho ninguna copia de seguridad.';
    return `<div class="notice"><span>${txt}</span><span class="nav-btns"><button class="btn btn-ghost" data-action="backup-snooze">Luego</button><button class="btn" data-action="export">Copia</button></span></div>`;
  }

  function renderHoy() {
    const t = todayIdx();
    const p = partsOf(t);
    const off = nextDayOff(t);
    const offHTML = off === null
      ? `<div class="stat-value">—</div><div class="stat-sub">${hasAnyPattern() ? 'Ninguno en el próximo año' : 'Sin turno fijo configurado'}</div>`
      : `<div class="stat-value">${esc(cap(WD_SHORT[partsOf(off).wd]))} <span class="num">${partsOf(off).d}</span> <small>${MONTHS_SHORT[partsOf(off).m]}</small></div>
         <div class="stat-sub">${off - t === 1 ? 'Mañana' : `En <span class="num">${off - t}</span> días`} · ${esc(dayName(tagsFor(off)))}</div>`;
    const range = state.appearance.hoyRange;
    const setup = hasAnyPattern() ? '' :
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
      <div class="card-wrap">${cardHTML(t, { button: true })}
        <button class="card-expand" data-action="focus-open" aria-label="Ver la tarjeta a pantalla completa">${EXPAND}<span>Pantalla completa</span></button></div>
      ${backupReminderHTML()}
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
      ${countdownHTML()}
      ${juntosHTML()}
      <div class="grid-2">
        <div class="panel"><h2 class="label">Próximo libre</h2>${offHTML}</div>
        <div class="panel"><h2 class="label">Horas del mes</h2>${statHours(monthStats(p.y, p.m), `en ${MONTHS[p.m]}`)}</div>
      </div>
      <div class="panel"><h2 class="label">Horas del año</h2>${statHours(yearStats(p.y), `en <span class="num">${p.y}</span>`)}</div>`;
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

  function turnicidadHTML(st) {
    return `<div class="kv kv-4">
      <div class="kv-item"><div class="k">Noches</div><div class="v num">${st.nights}</div></div>
      <div class="kv-item"><div class="k">H. nocturnas</div><div class="v num">${durHTML(st.nightMin)}</div></div>
      <div class="kv-item"><div class="k">Festivos trab.</div><div class="v num">${st.holWorked}</div></div>
      <div class="kv-item"><div class="k">Sáb · dom</div><div class="v num">${st.sat} · ${st.sun}</div></div>
    </div>
    <p class="hint">Horas nocturnas: entre las 22:00 y las 06:00. Noches: días con al menos 2 h en ese horario. Revisa siempre la nómina con los criterios de tu unidad.</p>`;
  }

  function renderMes() {
    const { y, m } = monthView;
    const n = state.appearance.mesesVista || 1;
    const last = monthAdd(y, m, n - 1);
    const first = monthStartIdx(y, m), next = monthStartIdx(last.y, last.m + 1);
    let changes = 0, notes = 0;
    for (let i = first; i < next; i++) { if (overrideOf(i) !== undefined) changes++; if (noteOf(i)) notes++; }
    const st = stats(first, next);
    const cmpId = state.appearance.compare;
    const cmp = cmpId ? sharedById(cmpId) : null;
    let compareHTML = '';
    if (cmp) {
      const off = [];
      for (let i = first; i < next; i++) if (isOffDay(i) && sharedOffDay(cmp, i)) off.push(i);
      const list = off.map((i) => (n > 1 ? `${partsOf(i).d} ${MONTHS_SHORT[partsOf(i).m]}` : partsOf(i).d)).join(', ');
      compareHTML = `<div class="cmp-key"><span><i class="k-me"></i>Grande: tú</span><span><i class="k-ot"></i>Pequeño: ${esc(cmp.name)}</span><span><i class="k-both"></i>Libráis los dos</span></div>
        <div class="panel"><h2 class="label">Libráis juntos</h2>${off.length ? `<b class="num">${days(off.length)}</b><span class="muted"> · ${list}</span>` : '<span class="muted">Ningún día en este periodo.</span>'}</div>`;
    }
    const titleHTML = n === 1
      ? `${MONTHS[m]} <button class="year-link num" data-action="goto-year" data-y="${y}" aria-label="Ver el año ${y}">${y}</button>`
      : last.y === y
        ? `${MONTHS[m]} – ${MONTHS[last.m]} <button class="year-link num" data-action="goto-year" data-y="${y}" aria-label="Ver el año ${y}">${y}</button>`
        : `${MONTHS[m]} <span class="num">${y}</span> – ${MONTHS[last.m]} <button class="year-link num" data-action="goto-year" data-y="${last.y}" aria-label="Ver el año ${last.y}">${last.y}</button>`;
    let grids = '';
    for (let k = 0; k < n; k++) {
      const mm = monthAdd(y, m, k);
      grids += n > 1 ? `<h3 class="sub-label">${cap(MONTHS[mm.m])}${mm.y !== y ? ` ${mm.y}` : ''}</h3>` : '';
      grids += monthGridHTML(mm.y, mm.m, { compare: cmp && cmp.id, anim: true });
    }
    const notesLabel = n === 1 ? `Notas de ${MONTHS[m]}` : `Notas de ${MONTHS[m]} a ${MONTHS[last.m]}`;
    $('#view-mes').innerHTML = `
      <div class="page-head">
        <div>
          <p class="kicker">Mes</p>
          <h1 class="page-title">${titleHTML}</h1>
        </div>
        <div class="nav-btns">
          <button class="btn" data-action="month-today">Hoy</button>
          <button class="btn btn-icon" data-action="month-prev" aria-label="Mes anterior">${ARROW_L}</button>
          <button class="btn btn-icon" data-action="month-next" aria-label="Mes siguiente">${ARROW_R}</button>
        </div>
      </div>
      <div class="row-between" style="margin-bottom:10px">
        <span class="muted small">Ver de una vez</span>
        <div class="seg" role="group" aria-label="Ver uno, dos o tres meses seguidos">
          <button data-action="mes-range" data-n="1" aria-pressed="${n === 1}">1 mes</button>
          <button data-action="mes-range" data-n="2" aria-pressed="${n === 2}">2 meses</button>
          <button data-action="mes-range" data-n="3" aria-pressed="${n === 3}">3 meses</button>
        </div>
      </div>
      ${compareBarHTML(cmp)}
      <div class="swipe-area">${grids}</div>
      ${compareHTML}
      <div class="btn-row">
        <button class="btn" data-action="fill-open">Rellenar varios días</button>
        <button class="btn" data-action="print-month">Imprimir o PDF</button>
      </div>
      ${notesListHTML(first, next, notesLabel)}
      <div class="panel">
        <div class="kv">
          <div class="kv-item"><div class="k">Previstas</div><div class="v num">${durHTML(st.total)}</div></div>
          <div class="kv-item"><div class="k">Trabajadas</div><div class="v num">${durHTML(st.worked)}</div></div>
          <div class="kv-item"><div class="k">Horas extra</div><div class="v num">${durHTML(st.extra)}</div></div>
        </div>
        <p class="hint">${changes} ${changes === 1 ? 'día cambiado' : 'días cambiados'} · ${notes} ${notes === 1 ? 'nota' : 'notas'}${n > 1 ? ' en todo el periodo mostrado' : ''}. Las horas extra están incluidas en las previstas.</p>
      </div>
      <div class="panel"><h2 class="label">Turnicidad y nocturnidad</h2>${turnicidadHTML(st)}</div>
      <div class="panel"><h2 class="label">Leyenda</h2>${legendHTML(first, next)}</div>
      <p class="hint">Toca un día para cambiarlo. Desliza a los lados para avanzar un mes${n > 1 ? ' (el grupo entero se desplaza)' : ''}. Punto: cambio · raya: nota · punto rojo: horas extra o cambio con compañero · número en rojo: festivo.</p>`;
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
      cells += `<button class="mini-d${i === t ? ' is-today' : ''}${holidayOf(i) ? ' is-hol' : ''}" style="${style}" data-action="day" data-idx="${i}" aria-label="${esc(dayLabel(i))}">${partsOf(i).d}</button>`;
    }
    return `<div class="mini">
      <button class="mini-title${p.y === y && p.m === m ? ' is-current' : ''}" data-action="goto-month" data-y="${y}" data-m="${m}">${MONTHS[m]}</button>
      <div class="mini-grid">${cells}</div>
    </div>`;
  }

  function renderAno() {
    const y = yearView;
    const first = monthStartIdx(y, 0), next = monthStartIdx(y + 1, 0);
    const st = yearStats(y);
    let months = '';
    for (let m = 0; m < 12; m++) months += miniMonthHTML(y, m);
    // Resumen anual
    const cats = state.special.cats.map((c) => { const u = catUsage(c, y); return `<div class="count-row"><span>${esc(c.name)}</span><b class="num">${fmtDays(u.used)} de ${c.total}</b></div>`; }).join('');
    let carRows = '';
    if (carReady()) {
      const sim = carSim(Math.min(next - 1, todayIdx()));
      const counts = {};
      for (const [i, tr] of sim.trips) if (i >= first && i < next && !tr.skip) counts[tr.driver] = (counts[tr.driver] || 0) + 1;
      carRows = `<h3 class="sub-label">Viajes de coche hasta hoy</h3>` + state.car.people.map((pp) => `<div class="count-row"><span>${esc(pp.name)}</span><b class="num">${counts[pp.id] || 0}</b></div>`).join('');
    }
    const hol = Object.entries(holidaysOfYear(y)).sort();
    $('#view-ano').innerHTML = `
      <div class="page-head">
        <div><p class="kicker">Año</p><h1 class="page-title num">${y}</h1></div>
        <div class="nav-btns">
          <button class="btn" data-action="year-today">Este año</button>
          <button class="btn btn-icon" data-action="year-prev" aria-label="Año anterior">${ARROW_L}</button>
          <button class="btn btn-icon" data-action="year-next" aria-label="Año siguiente">${ARROW_R}</button>
        </div>
      </div>
      <div class="swipe-area"><div class="year${slideCls()}">${months}</div></div>
      <div class="panel">
        <h2 class="label">Resumen de ${y}</h2>
        <div class="kv">
          <div class="kv-item"><div class="k">Previstas</div><div class="v num">${durHTML(st.total)}</div></div>
          <div class="kv-item"><div class="k">Trabajadas</div><div class="v num">${durHTML(st.worked)}</div></div>
          <div class="kv-item"><div class="k">Horas extra</div><div class="v num">${durHTML(st.extra)}</div></div>
        </div>
        <div style="margin-top:14px">${turnicidadHTML(st)}</div>
        <h3 class="sub-label">Días especiales</h3>${cats || '<p class="muted small">Sin categorías.</p>'}
        <h3 class="sub-label">Cambios con compañeros</h3><div class="count-row"><span>Días con cambio</span><b class="num">${st.swapsN}</b></div>
        ${carRows}
      </div>
      <div class="panel"><h2 class="label">Días por etiqueta en ${y}</h2>${legendHTML(first, next)}</div>
      <div class="panel"><h2 class="label">Festivos de ${y}</h2>
        ${hol.map(([k, n]) => `<div class="count-row"><span>${esc(n)}</span><span class="muted num">${esc(fmtShort(idxOf(k)))}</span></div>`).join('') || '<p class="muted small">Sin festivos. Actívalos en la pestaña Días.</p>'}
      </div>
      <p class="hint">Toca un mes para verlo entero o un día para cambiarlo. Desliza a los lados para cambiar de año.</p>`;
  }

  /* ----- Días: permisos, festivos y cambios con compañeros ----- */

  function renderDias() {
    const y = diasYear;
    const sp = state.special;
    const cats = sp.cats.map((cat) => {
      const u = catUsage(cat, y);
      const pct = cat.total ? Math.min(100, (u.used / cat.total) * 100) : (u.used ? 100 : 0);
      const wantsLink = sp.link && !u.linked;
      const r = cat.rule;
      const ask = r.mode !== 'turnos' && hasAnyPattern() && sp.link;
      const ruleTxt = r.mode === 'turnos' ? turnRuleText(r) : r.mode === 'work'
        ? `Gasta ${fmtDays(r.perDay)} por día de trabajo${r.firstX2 || r.lastX2 ? ` · ${[r.firstX2 && 'el primero', r.lastX2 && 'el último'].filter(Boolean).join(' y ')} de cada periodo ×2` : ''}`
        : 'Cada día marcado cuenta 1';
      const foot = u.linked
        ? `<span class="linked">${chip(u.linked)} ${esc(ruleTxt)}</span>
           <span class="stepper" title="Ajuste a mano">
             <span class="small muted">Ajuste</span>
             <button class="btn" data-action="cat-minus" data-id="${esc(cat.id)}" aria-label="Restar medio día al ajuste">−</button>
             <span class="num">${u.adjust > 0 ? '+' : ''}${fmtDays(u.adjust)}</span>
             <button class="btn" data-action="cat-plus" data-id="${esc(cat.id)}" aria-label="Sumar medio día al ajuste">+</button>
           </span>`
        : `<span class="stepper">
             <button class="btn" data-action="cat-minus" data-id="${esc(cat.id)}" aria-label="Quitar un día usado">−</button>
             <span class="num">${u.used}</span>
             <button class="btn" data-action="cat-plus" data-id="${esc(cat.id)}" aria-label="Añadir un día usado">+</button>
           </span>
           ${wantsLink ? `<button class="btn btn-ghost" data-action="cat-make-tag" data-id="${esc(cat.id)}">Crear etiqueta «${esc(cat.name)}»</button>` : ''}`;
      let meta;
      if (!u.linked) meta = `<span class="num">${u.used}</span> usados (contados a mano)`;
      else if (r.mode !== 'natural') {
        meta = `<span class="num">${u.days}</span> ${u.days === 1 ? 'día de trabajo marcado' : 'días de trabajo marcados'} en <span class="num">${u.periods}</span> ${u.periods === 1 ? 'periodo' : 'periodos'} · gastas <span class="num">${fmtDays(u.used)}</span> (<span class="num">${fmtDays(u.past)}</span> disfrutados, <span class="num">${fmtDays(u.future)}</span> previstos${u.adjust ? `, ajuste ${u.adjust > 0 ? '+' : ''}${fmtDays(u.adjust)}` : ''})`;
      } else {
        meta = `<span class="num">${fmtDays(u.used)}</span> gastados (<span class="num">${u.past}</span> disfrutados, <span class="num">${u.future}</span> previstos${u.adjust ? `, ajuste ${u.adjust > 0 ? '+' : ''}${fmtDays(u.adjust)}` : ''})`;
      }
      return `<div class="panel">
        <div class="cat-head">
          <button class="cat-name" data-action="cat-edit" data-id="${esc(cat.id)}">${esc(cat.name)}</button>
          <div class="cat-left num${u.left < 0 ? ' over' : ''}">${fmtDays(u.left)}<small> de ${cat.total}</small></div>
        </div>
        ${prorrogaHTML(cat, u, y)}
        <div class="cat-meta">${meta}${u.left < 0 ? ` · <b style="color:var(--danger)">te pasas en ${fmtDays(-u.left)}</b>` : ''}</div>
        <div class="bar" aria-hidden="true"><span style="width:${pct.toFixed(1)}%"></span></div>
        <div class="cat-foot">${foot}</div>
        ${ask ? `<button class="btn cat-ask" data-action="cat-turnos" data-id="${esc(cat.id)}">¿Cuánto gastas por turno?</button>` : ''}
      </div>`;
    }).join('');

    const hs = state.holidays;
    const custom = hs.custom.map((c) => `<div class="count-row"><span>${esc(c.name)}<br><span class="small muted">${esc(c.yearly ? `${partsOf(idxOf(c.date)).d} de ${MONTHS[partsOf(idxOf(c.date)).m]}, cada año` : fmtLongDate(idxOf(c.date)))}</span></span>
      <button class="btn btn-ghost" data-action="hol-del" data-id="${esc(c.id)}" aria-label="Quitar ${esc(c.name)}">Quitar</button></div>`).join('');

    const bal = swapBalances();
    const balHTML = bal.length ? bal.map((b) => {
      const txt = b.n > 0 ? `te debe ${b.n} ${b.n === 1 ? 'día' : 'días'}` : b.n < 0 ? `le debes ${-b.n} ${b.n === -1 ? 'día' : 'días'}` : 'estáis en paz';
      const items = b.items.sort().map((k) => {
        const s = state.swaps[k];
        return `<div class="swap-item"><span>${esc(fmtShort(idxOf(k)))} · ${s.dir === 'cubro' ? 'le cubriste tú' : 'te cubrió'}</span><button class="btn btn-ghost" data-action="swap-settle" data-key="${k}">Devuelto</button></div>`;
      }).join('');
      return `<div class="swap-person"><div class="row-between"><b>${esc(b.name)}</b><span class="${b.n < 0 ? 'warn' : 'muted'} small">${txt}</span></div>${items}</div>`;
    }).join('') : '<p class="muted small" style="margin:0">Sin cambios pendientes. Anótalos al tocar un día del calendario.</p>';

    $('#view-dias').innerHTML = `
      <div class="page-head">
        <div><p class="kicker">Permisos, festivos y cambios</p><h1 class="page-title">Días <span class="num">${y}</span></h1></div>
        <div class="nav-btns">
          <button class="btn btn-icon" data-action="dias-prev" aria-label="Año anterior">${ARROW_L}</button>
          <button class="btn btn-icon" data-action="dias-next" aria-label="Año siguiente">${ARROW_R}</button>
        </div>
      </div>
      <div class="tools">
        <button class="btn" data-action="finder-open">Cambios</button>
        <button class="btn" data-action="plan-open">Vacaciones</button>
        <button class="btn" data-action="search-open">Buscar</button>
      </div>
      <div class="panel">
        <label class="switch" style="margin-top:0"><span><b>Asociar con el calendario</b><br><span class="small muted">Las categorías con el mismo nombre que una etiqueta se descuentan solas al marcar esos días.</span></span>
          <input type="checkbox" id="specialLink" ${sp.link ? 'checked' : ''}></label>
      </div>
      ${cats || '<p class="hint">No hay categorías.</p>'}
      <div class="btn-row"><button class="btn" data-action="cat-new">Añadir categoría</button></div>

      <div class="panel" style="margin-top:22px">
        <h2 class="label">Cambios con compañeros</h2>
        ${balHTML}
      </div>

      <div class="panel">
        <h2 class="label">Festivos</h2>
        <label class="switch" style="margin-top:0"><span>Festivos nacionales</span><input type="checkbox" data-hol="national" ${hs.national ? 'checked' : ''}></label>
        <label class="switch"><span>Jueves Santo <span class="small muted">(casi todas las comunidades)</span></span><input type="checkbox" data-hol="thursday" ${hs.thursday ? 'checked' : ''}></label>
        <label class="switch"><span>Lunes de Pascua <span class="small muted">(Cataluña, C. Valenciana, Navarra, País Vasco, Baleares…)</span></span><input type="checkbox" data-hol="easterMonday" ${hs.easterMonday ? 'checked' : ''}></label>
        <h3 class="sub-label">Festivos de tu comunidad y tu localidad</h3>
        ${custom || '<p class="muted small" style="margin:0">Añade los autonómicos y locales de tu destino.</p>'}
        <div class="btn-row"><button class="btn" data-action="hol-new">Añadir festivo</button></div>
      </div>
      <p class="hint">Revisa que los totales coincidan con lo que te reconoce tu unidad. Desliza a los lados para cambiar de año.</p>`;
  }

  function prorrogaHTML(cat, u, y) {
    const lines = [];
    const until = cat.until && cat.until[y];
    if (until) lines.push(`Los días de ${y} se pueden gastar hasta el ${fmtShort(idxOf(until))} de ${y + 1}${u.carryOut ? `: ya gastas <b class="num">${fmtDays(u.carryOut)}</b> de esas fechas` : ''}.`);
    if (u.carryIn) lines.push(`<b class="num">${fmtDays(u.carryIn)}</b> de los días que gastas a principios de ${y} se descuentan de ${y - 1} (prórroga).`);
    return lines.length ? `<p class="cat-carry">${lines.join('<br>')}</p>` : '';
  }
  function openCatSheet(id, turnos) {
    const cat = id ? catById(id) : { id: null, name: '', total: 0, rule: normRule() };
    const r = cat.rule;
    // Una categoría nueva, o quien viene del botón, empieza en «por turnos».
    const mode = turnos || (!id && hasAnyPattern()) ? 'turnos' : r.mode;
    const per = [0.5, 1, 1.5, 2, 3].map((v) => `<option value="${v}" ${r.perDay === v ? 'selected' : ''}>${fmtDays(v)}</option>`).join('');
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${id ? 'Editar categoría' : 'Nueva categoría'}</h2>
      <form id="catForm" novalidate>
        <label class="field"><span>Nombre (igual que la etiqueta del calendario para asociarla)</span>
          <input class="input" name="name" maxlength="40" required value="${esc(cat.name)}" placeholder="Asuntos particulares" autocomplete="off"></label>
        <label class="field"><span>Días al año</span>
          <input class="input num" name="total" type="number" inputmode="numeric" min="0" max="366" step="1" value="${cat.total}"></label>
        <div class="prorroga">
          <label class="switch"><span>Mis días de ${diasYear} se pueden gastar en ${diasYear + 1} <span class="small muted">(prórroga, opcional)</span></span>
            <input type="checkbox" name="carry" ${cat.until && cat.until[diasYear] ? 'checked' : ''}></label>
          <div class="prorroga-date">
            <label class="field" style="margin-top:6px"><span>Hasta el día</span>
              <input class="input" name="until" type="date" min="${diasYear + 1}-01-01" max="${diasYear + 1}-12-31" value="${esc((cat.until && cat.until[diasYear]) || `${diasYear + 1}-03-31`)}"></label>
            <p class="hint" style="margin-top:6px">Lo que marques hasta ese día gasta primero lo que te quede de ${diasYear}; si ya no te queda nada, se descuenta de ${diasYear + 1} como siempre.</p>
          </div>
        </div>
        <h3 class="sub-label">Cuánto se gasta</h3>
        <label class="field" style="margin-top:4px"><span>Forma de contar</span>
          <select class="input" name="mode">
            <option value="turnos" ${mode === 'turnos' ? 'selected' : ''}>Por turnos: yo digo cuánto gasto</option>
            <option value="natural" ${mode === 'natural' ? 'selected' : ''}>Cada día marcado cuenta 1</option>
            <option value="work" ${mode === 'work' ? 'selected' : ''}>Por cada día de trabajo</option>
          </select></label>
        <div id="ruleTurnos" ${mode === 'turnos' ? '' : 'hidden'}>${turnQuestionsHTML(cat)}</div>
        <div id="ruleWork" ${mode === 'work' ? '' : 'hidden'}>
          <label class="field"><span>Días que gasta cada día de trabajo</span><select class="input" name="perDay">${per}</select></label>
          <label class="switch"><span>El primer día de cada periodo cuenta doble</span><input type="checkbox" name="firstX2" ${r.firstX2 ? 'checked' : ''}></label>
          <label class="switch"><span>El último día de cada periodo cuenta doble</span><input type="checkbox" name="lastX2" ${r.lastX2 ? 'checked' : ''}></label>
          <p class="hint">Solo gastan los días que según tu turno fijo son de trabajo; los libres no cuentan aunque los marques. Un periodo son los días de trabajo seguidos que te vas: si te vas dos turnos y en medio solo hay libres, es un solo periodo.</p>
        </div>
        <div class="rule-preview" id="rulePreview"></div>
        <p class="error" id="catError" role="alert"></p>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Guardar</button>
          <button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
          ${id ? '<button type="button" class="btn btn-danger" data-action="cat-delete" style="margin-left:auto">Borrar</button>' : ''}
        </div>
      </form>`, { type: 'cat', id });
    updateRulePreview();
  }
  function ruleFromForm(f) {
    const val = (n) => (f.elements[n] ? f.elements[n].value : '');
    return normRule({ mode: f.mode.value, perDay: Number(f.perDay.value), firstX2: f.firstX2.checked, lastX2: f.lastX2.checked,
      costs: [val('c1'), val('c2'), val('c3')], loose: val('loose') });
  }
  function updateRulePreview() {
    const f = $('#catForm');
    if (!f) return;
    const rule = ruleFromForm(f);
    $('#ruleWork').hidden = f.mode.value !== 'work';
    $('#ruleTurnos').hidden = f.mode.value !== 'turnos';
    const box = $('#rulePreview');
    if (rule.mode !== 'work') { box.innerHTML = ''; return; }
    const p = rulePreview(rule);
    box.innerHTML = p
      ? `<b>Con tu turno fijo</b>
         <div class="count-row"><span>Irte 1 turno (${p.n1} ${p.n1 === 1 ? 'día' : 'días'} de trabajo)</span><b class="num">gasta ${fmtDays(p.c1)}</b></div>
         <div class="count-row"><span>Irte 2 turnos seguidos (${p.n2} días de trabajo)</span><b class="num">gasta ${fmtDays(p.c2)}</b></div>`
      : '<span class="muted small">Configura tu turno fijo para ver un ejemplo.</span>';
  }
  function saveCat(form) {
    const name = form.name.value.trim().slice(0, 40);
    const total = Math.round(Number(form.total.value));
    if (!name) { $('#catError').textContent = 'Escribe un nombre.'; return; }
    if (!Number.isFinite(total) || total < 0 || total > 366) { $('#catError').textContent = 'Indica un número de días entre 0 y 366.'; return; }
    const id = sheetCtx && sheetCtx.id;
    const rule = ruleFromForm(form);
    if (form.mode.value === 'turnos' && rule.mode !== 'turnos') { $('#catError').textContent = 'Indica cuántos días gastas si te vas 1 turno.'; return; }
    const until = form.carry.checked ? form.until.value : '';
    if (form.carry.checked && (!isValidKey(until) || until.slice(0, 4) !== String(diasYear + 1))) { $('#catError').textContent = `Pon hasta qué día de ${diasYear + 1} se pueden gastar, o quita la prórroga.`; return; }
    const cat = id ? catById(id) : { id: 'c-' + uid(), adjust: {} };
    cat.until = Object.assign({}, cat.until);
    if (until) cat.until[diasYear] = until; else delete cat.until[diasYear];
    Object.assign(cat, { name, total, rule });
    if (!id) state.special.cats.push(cat);
    // Para contar por turnos hay que marcar los días: si falta la etiqueta, se crea.
    if (rule.mode === 'turnos' && state.special.link && !linkedTag(cat)) createCatTag(cat);
    save(); closeSheet(); render();
    toast(id ? 'Categoría guardada' : 'Categoría creada');
  }

  function openHolSheet() {
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Añadir festivo</h2>
      <form id="holForm" novalidate>
        <label class="field"><span>Nombre</span><input class="input" name="name" maxlength="40" placeholder="San Isidro" autocomplete="off"></label>
        <label class="field"><span>Fecha</span><input class="input" type="date" name="date" value="${todayKey()}"></label>
        <label class="switch"><span>Se repite cada año en la misma fecha</span><input type="checkbox" name="yearly" checked></label>
        <p class="hint">Los festivos que cambian de fecha (por ejemplo, los que dependen de la Semana Santa) añádelos sin repetir, uno por año.</p>
        <p class="error" id="holError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-primary">Añadir</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button></div>
      </form>`, { type: 'hol' });
  }
  function saveHol(form) {
    const name = form.name.value.trim().slice(0, 40);
    if (!name) { $('#holError').textContent = 'Escribe un nombre.'; return; }
    if (!isValidKey(form.date.value)) { $('#holError').textContent = 'Elige la fecha.'; return; }
    if (state.holidays.custom.length >= 60) { $('#holError').textContent = 'Has llegado al máximo de 60 festivos.'; return; }
    state.holidays.custom.push({ id: uid(), date: form.date.value, name, yearly: form.yearly.checked });
    save(); closeSheet(); render(); toast('Festivo añadido');
  }

  /* ----- Coche compartido ----- */

  function renderCoche() {
    const car = state.car;
    if (!carReady()) {
      $('#view-coche').innerHTML = `
        <div class="page-head"><div><p class="kicker">Coche compartido</p><h1 class="page-title">Coche</h1></div></div>
        <div class="panel">
          <p style="margin-top:0">Lleva la cuenta de quién se lleva el coche en cada turno.</p>
          <p class="hint">Eliges el orden y la cadencia: que cambie cada día, cada varios días o en cada tanda de días seguidos. Si alguien falla, marcas quién se llevó el coche y eliges entre cambiar la cadencia para que devuelva el viaje o seguir igual y anotar que lo debe.</p>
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
      if (tr.skip) who = '<span class="muted">Sin coche compartido</span>';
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
      <div class="panel">${hero}<p class="hint">${esc(carModeText())}.</p></div>
      <div class="panel">
        <h2 class="label">Viajes</h2>
        ${past.map(row).join('')}${next.map(row).join('') || '<p class="muted small">Sin viajes próximos.</p>'}
        <p class="hint">Toca un viaje para marcar que alguien falló o que ese día no se compartió coche.</p>
      </div>
      <div class="panel"><h2 class="label">Viajes debidos</h2>${debtHTML}</div>
      <div class="panel"><h2 class="label">Viajes hechos desde el ${esc(fmtShort(idxOf(car.start)))}</h2>${countHTML}</div>`;
  }

  function openCarSetup(names, draft) {
    const car = state.car;
    const list = names || (car.people.length ? car.people.map((p) => p.name) : ['', '']);
    const d = draft || { mode: car.mode, block: car.block, start: car.start || todayKey() };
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
        <label class="field"><span>Cadencia</span>
          <select class="input" name="mode">
            <option value="day" ${d.mode === 'day' ? 'selected' : ''}>Cada día de trabajo cambia</option>
            <option value="block" ${d.mode === 'block' ? 'selected' : ''}>Cada uno se lo lleva varios días seguidos</option>
            <option value="run" ${d.mode === 'run' ? 'selected' : ''}>Cada uno, una tanda completa de días de trabajo</option>
          </select></label>
        <label class="field" id="blockField" ${d.mode === 'block' ? '' : 'hidden'}><span>Días seguidos por persona</span>
          <input class="input num" type="number" name="block" min="2" max="7" step="1" inputmode="numeric" value="${d.block}"></label>
        <p class="hint" id="modeHint"></p>
        <label class="field"><span>Primer día de la cadencia</span>
          <input class="input" type="date" name="start" value="${esc(d.start)}"></label>
        <p class="error" id="carError" role="alert"></p>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Guardar</button>
          <button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
          ${car.people.length ? '<button type="button" class="btn btn-danger" data-action="car-reset" style="margin-left:auto">Borrar grupo</button>' : ''}
        </div>
      </form>`, { type: 'car' });
    updateCarHint();
  }
  function updateCarHint() {
    const f = $('#carForm');
    if (!f) return;
    const mode = f.mode.value;
    $('#blockField').hidden = mode !== 'block';
    const n = Math.max(2, Math.min(7, Math.round(Number(f.block.value) || 2)));
    $('#modeHint').textContent = mode === 'day' ? 'Ejemplo con dos personas: A, B, A, B…'
      : mode === 'block' ? `Ejemplo con dos personas: ${Array(n).fill('A').join(', ')}, ${Array(n).fill('B').join(', ')}…`
      : 'Cada bloque de días de trabajo seguidos (por ejemplo, dos mañanas) es para una persona; tras los días libres, le toca a la siguiente.';
  }
  const carFormNames = () => [...document.querySelectorAll('#carForm [name="person"]')].map((x) => x.value);
  const carFormDraft = () => { const f = $('#carForm'); return { mode: f.mode.value, block: Number(f.block.value) || 2, start: f.start.value }; };

  function saveCar(form) {
    const names = carFormNames().map((n) => n.trim().slice(0, 24)).filter(Boolean);
    if (names.length < 2) { $('#carError').textContent = 'Hacen falta al menos dos personas.'; return; }
    const lower = names.map(normName);
    if (new Set(lower).size !== lower.length) { $('#carError').textContent = 'Hay nombres repetidos.'; return; }
    if (!isValidKey(form.start.value)) { $('#carError').textContent = 'Elige el primer día.'; return; }
    const old = state.car.people;
    const people = names.map((name) => {
      const prev = old.find((p) => normName(p.name) === normName(name));
      return { id: prev ? prev.id : 'p-' + uid(), name };
    });
    const ids = new Set(people.map((p) => p.id));
    for (const [k, ev] of Object.entries(state.car.events)) if (ev.type === 'fail' && !ids.has(ev.actual)) delete state.car.events[k];
    state.car.people = people;
    state.car.start = form.start.value;
    state.car.mode = ['day', 'block', 'run'].includes(form.mode.value) ? form.mode.value : 'day';
    state.car.block = Math.max(2, Math.min(7, Math.round(Number(form.block.value) || 2)));
    save(); closeSheet(); render();
    toast('Grupo guardado');
  }

  function openTripSheet(i, step, actual) {
    const sim = carSim(i);
    const tr = sim.trips.get(i);
    if (!tr) return;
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
    const wasOpen = !$('#sheet').hidden && sheetCtx && sheetCtx.type === 'trip';
    if (wasOpen) {
      $('#sheetBody').innerHTML = '<div class="sheet-grip"></div>' + title + body;
      sheetCtx = { type: 'trip', idx: i, step, actual };
    } else openSheet(title + body, { type: 'trip', idx: i, step, actual });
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

  /* ----- Ajustes ----- */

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
    if (c.length) for (let i = t; i < t + 14; i++) {
      const q = partsOf(i);
      strip += `<div class="strip-day"><span>${WD_INIT[q.wd]} <span class="num">${q.d}</span></span>${chips(patternIds(i).map(tagById).filter(Boolean), '', true)}</div>`;
    }
    const tags = state.tags.map((tag) => `
      <button class="tag-row" data-action="tag-edit" data-id="${esc(tag.id)}">
        ${chip(tag, 'chip-lg')}
        <div class="info"><div>${esc(tag.name)}</div><div class="num">${esc(scheduleText(tag))}${endsNextDay(tag) && shiftMin(tag) < 1440 ? ' · termina al día siguiente' : ''}</div></div>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </button>`).join('');
    if (turnoSub === 'otros') return turnoTabsHTML() + personasHTML();
    return ` ${turnoTabsHTML()}${misTurnosHTML()}
      <div class="panel">
        <h2 class="label">Turno fijo</h2>
        <div class="cycle">${cycle}</div>
        <p class="hint">${c.length ? `Ciclo de <span class="num">${c.length}</span> ${c.length === 1 ? 'día' : 'días'}. Toca un día del ciclo para cambiarlo, ponerle dos jornadas o quitarlo.` : ''}</p>
        <div class="field"><span>Añadir al final del ciclo</span><div class="add-tags">${add}</div></div>
        <div class="btn-row">
          ${c.length ? '<button class="btn" data-action="cycle-pop">Quitar el último</button><button class="btn btn-ghost" data-action="cycle-clear">Vaciar</button>'
                     : ''}
        </div>
        <div class="field"><span>Plantillas (sustituyen el ciclo)</span>${tplButtons('tpl-apply')}</div>
        <label class="field"><span>Primer día del ciclo</span>
          <input class="input" type="date" id="patternStart" value="${esc(state.pattern.start)}" required></label>
      </div>
      ${periodsHTML()}
      ${c.length ? `<div class="panel"><h2 class="label">Próximos 14 días según el turno fijo</h2><div class="strip">${strip}</div></div>` : ''}
      <div class="panel">
        <div class="row-between"><h2 class="label" style="margin:0">Etiquetas</h2><button class="btn" data-action="tag-new">Nueva etiqueta</button></div>
        <div style="margin-top:8px">${tags || '<p class="muted small">No hay etiquetas.</p>'}</div>
      </div>`;
  }

  const vistaColeccion = () => GROUPS.includes(coleccionVista) ? coleccionVista : colorById(state.appearance.card).group;
  let coleccionVista = null; // colección de colores que se está mirando en Apariencia
  function aparienciaHTML() {
    const ap = state.appearance;
    const t = todayIdx();
    // Con 8 colecciones se enseña una cada vez: se elige arriba y debajo salen sus colores.
    const vista = vistaColeccion();
    const swatches = `
      <div class="col-grid" role="group" aria-label="Colección">${GROUPS.map((g) => {
        const tres = CARD_COLORS.filter((c) => c.group === g).slice(0, 3);
        return `<button class="col-opt" data-action="set-coleccion" data-id="${esc(g)}" aria-pressed="${g === vista}">
          <span class="col-muestra" aria-hidden="true">${tres.map((c) => `<i style="background:${c.muestra}"></i>`).join('')}</span>${esc(g)}</button>`;
      }).join('')}</div>
      <h3 class="group-name">${esc(vista)}</h3>
      <div class="swatches">${CARD_COLORS.filter((c) => c.group === vista).map((c) => `
        <button class="swatch" data-action="set-card" data-id="${c.id}" aria-pressed="${ap.card === c.id}">
          <span class="swatch-dot" style="background:${c.muestra}"><i style="background:${c.dot}"></i></span>
          ${esc(c.name)}
        </button>`).join('')}</div>`;
    const fondos = FONDOS.map(([v, n]) => `<button class="fondo-opt" data-action="set-fondo" data-id="${v}" aria-pressed="${(ap.fondo || 'none') === v}"><span class="fondo-thumb" data-fondo="${v}" aria-hidden="true"></span><span>${n}</span></button>`).join('');
    const themes = THEMES.map((th) => `<button data-action="set-theme" data-id="${th.id}" aria-pressed="${ap.theme === th.id}">${th.name}</button>`).join('');
    const sizes = [[1, 'Normal'], [1.12, 'Grande'], [1.25, 'Muy grande']].map(([v, n]) => `<button data-action="font-scale" data-id="${v}" aria-pressed="${ap.fontScale === v}">${n}</button>`).join('');
    const group = vista;
    return `
      <div id="previewCard">${cardHTML(t)}</div>
      <div class="panel">
        <label class="field" style="margin-top:0"><span>Nombre grabado en la tarjeta</span>
          <input class="input" id="userName" type="text" maxlength="28" autocomplete="off" placeholder="Á. García" value="${esc(ap.name)}"></label>
        <label class="switch"><span>Abrir Hoy con la tarjeta a pantalla completa</span><input type="checkbox" id="hoyFullToggle" ${ap.hoyFull ? 'checked' : ''}></label>
      </div>
      <div class="panel">
        <h2 class="label">Tema</h2>
        <div class="seg full" role="group" aria-label="Tema">${themes}</div>
        <p class="hint">Pure noir usa negro puro: en pantallas OLED ahorra batería.</p>
        <h2 class="label" style="margin-top:18px">Fondo de pantalla</h2>
        <div class="fondo-grid">${fondos}</div>
        <h2 class="label" style="margin-top:18px">Tamaño de letra</h2>
        <div class="seg full" role="group" aria-label="Tamaño de letra">${sizes}</div>
      </div>
      <div class="panel"><h2 class="label">Color de la tarjeta</h2>${swatches}</div>
      <div class="panel">
        <h2 class="label">Textura de la tarjeta</h2>
        <div class="tex-grid">${TEXTURES.map((x) => {
          const col = colorById(ap.card);
          return `<button class="tex-opt" data-action="set-texture" data-id="${x.id}" aria-pressed="${ap.texture === x.id}">
            <span class="tex-thumb${col.light ? ' clara' : ''}" style="background:${col.muestra}">${textureSVG(x.id, 'tex-svg')}</span>
            <span>${esc(x.name)}</span></button>`;
        }).join('')}</div>
      </div>
      <div class="panel">
        <h2 class="label">Etiquetas a juego</h2>
        <p style="margin:0">Colorea todas tus etiquetas con la colección <b>${esc(group)}</b>, la que tienes abierta arriba.</p>
        <div class="btn-row"><button class="btn" data-action="colorize">Colorear con ${esc(group)}</button>
          ${ap.colorUndo ? '<button class="btn" data-action="colorize-undo">Deshacer</button>' : ''}</div>
        ${ap.colorUndo ? '<p class="hint">«Deshacer» devuelve a tus etiquetas los colores que tenían antes de colorearlas.</p>' : ''}
      </div>`;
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
    const last = state.lastBackup ? fmtWhen(state.lastBackup) : 'Nunca';
    const offline = 'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'Disponible sin conexión.' : 'Preparando el modo sin conexión…';
    const sec = loadSec();
    const lockTxt = sec ? ({ 0: 'al salir de la app', 60: 'tras 1 minuto fuera', 300: 'tras 5 minutos fuera' }[sec.lockAfter] || 'al salir de la app') : '';
    return `
      <div class="panel"><h2 class="label">Instalar la app</h2>${installHTML()}</div>
      <div class="panel">
        <h2 class="label">Versión</h2>
        <div class="row-between"><span>Tau ${APP_VERSION}</span><button class="btn" data-action="update-check">Buscar actualizaciones</button></div>
        <p class="hint">Cuando se publica una versión nueva, Tau te avisa con una ventana para actualizar sin reinstalar. Tus datos no se tocan.</p>
      </div>
      <div class="panel">
        <h2 class="label">Bloqueo con PIN</h2>
        ${sec ? `<p style="margin:0">Activado. Se bloquea ${lockTxt}.</p>
          <div class="btn-row"><button class="btn" data-action="pin-setup">Cambiar</button><button class="btn btn-ghost" data-action="pin-off">Quitar el PIN</button></div>`
              : `<p style="margin:0">Pide un PIN de 6 cifras para abrir Tau y cifra los datos guardados con él.</p><div class="btn-row"><button class="btn" data-action="pin-setup">Activar PIN</button></div>`}
        <p class="hint">El PIN impide que otra persona vea tu calendario con el móvil desbloqueado. Si lo olvidas, la única salida es borrar los datos de Tau, así que ten una copia exportada.</p>
      </div>
      <div class="panel">
        <h2 class="label">Copia de seguridad</h2>
        <div class="row-between"><span>Última copia</span><span class="muted num" id="lastBackup">${esc(last)}</span></div>
        <div class="btn-row">
          <button class="btn btn-primary" data-action="export">Exportar copia</button>
          <button class="btn" data-action="import">Importar copia</button>
        </div>
        <p class="hint">Los datos se guardan solo en este dispositivo. Exporta una copia (archivo JSON) para conservarlos o pasarlos a otro móvil; puedes cifrarla con contraseña. Importar una copia sustituye todos los datos actuales; para añadir el turno de otra persona, usa Ajustes → Turno → Otra persona. Tau te recordará hacer una copia cada ${BACKUP_DAYS} días.</p>
      </div>
      <div class="panel">
        <h2 class="label">Aviso legal</h2>
        <div class="legal">
          <p>Tau es una herramienta personal y orientativa, de uso privado. No es una aplicación oficial ni está vinculada a la Policía Nacional, a la Guardia Civil ni a ningún organismo público.</p>
          <p>No sustituye al cuadrante oficial ni a los cómputos de horas, nocturnidad, festivos, vacaciones y permisos de tu unidad. Se ofrece tal cual, sin garantía de ningún tipo.</p>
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
    slideDir = null;
    if (!$('#focus').hidden) renderFocus();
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
    root.dataset.fondo = ap.fondo || 'none';
    root.style.setProperty('--tint', rgba(col.from, th.tint));
    root.style.setProperty('--accent', col.accent);
    root.style.setProperty('--on-accent', inkOn(col.accent));
    root.style.zoom = ap.fontScale === 1 ? '' : String(ap.fontScale);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', th.meta);
  }

  /* ================= Tarjeta a pantalla completa ================= */

  function renderFocus() {
    const t = todayIdx();
    const now = new Date();
    let next = '';
    for (let i = t + 1; i <= t + 4; i++) {
      const tags = tagsFor(i);
      next += `<div class="focus-day"><span>${esc(cap(fmtShort(i)))}</span>${chips(tags)}<span class="muted">${esc(tags.filter(hasSchedule).map((x) => x.start).join(' · ') || dayName(tags))}</span></div>`;
    }
    const note = noteOf(t);
    $('#focus').innerHTML = `
      <div class="focus-inner">
        <div class="focus-clock num">${pad(now.getHours())}:${pad(now.getMinutes())}</div>
        ${cardHTML(t, { big: true })}
        ${note ? `<p class="focus-note">${esc(note)}</p>` : ''}
        <div class="focus-next">${next}</div>
        <button class="btn" data-action="focus-close">Cerrar</button>
      </div>`;
  }
  function openFocus() { $('#focus').hidden = false; document.documentElement.classList.add('focus-on'); renderFocus(); }
  function closeFocus() { $('#focus').hidden = true; document.documentElement.classList.remove('focus-on'); }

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
    const panel = $('#sheet .sheet-panel');
    if (panel) { panel.style.transition = ''; panel.style.transform = ''; }
    const bd = $('#sheet .sheet-backdrop');
    if (bd) bd.style.opacity = '';
  }

  /* 2.0 · La hoja se cierra deslizándola hacia abajo (desde arriba del todo, o tirando del asa). */
  (function deslizarParaCerrar() {
    const panel = $('#sheet .sheet-panel'), bd = $('#sheet .sheet-backdrop');
    if (!panel) return;
    let y0 = 0, x0 = 0, dy = 0, t0 = 0, posible = false, arrastrando = false;
    panel.addEventListener('touchstart', (e) => {
      arrastrando = false; dy = 0;
      if (e.touches.length !== 1 || $('#sheet').hidden) { posible = false; return; }
      const t = e.touches[0]; y0 = t.clientY; x0 = t.clientX; t0 = Date.now();
      const area = e.target.closest('textarea');
      posible = !!e.target.closest('.sheet-grip, .sheet-title') || (panel.scrollTop <= 0 && !(area && area.scrollTop > 0));
    }, { passive: true });
    panel.addEventListener('touchmove', (e) => {
      if (!posible) return;
      const t = e.touches[0], ddy = t.clientY - y0, ddx = t.clientX - x0;
      if (!arrastrando) {
        if (Math.abs(ddy) < 8 && Math.abs(ddx) < 8) return;
        if (ddy <= 0 || Math.abs(ddx) > Math.abs(ddy)) { posible = false; return; } // hacia arriba o de lado: es scroll
        arrastrando = true;
        panel.style.transition = 'none';
        if (bd) bd.style.transition = 'none';
        if (document.activeElement && panel.contains(document.activeElement)) document.activeElement.blur();
      }
      e.preventDefault();
      dy = Math.max(0, ddy);
      panel.style.transform = `translateY(${dy}px)`;
      if (bd) bd.style.opacity = String(Math.max(0.2, 1 - dy / (panel.offsetHeight || 400)));
    }, { passive: false });
    const soltar = () => {
      if (!arrastrando) return;
      arrastrando = false; posible = false;
      const rapido = dy / Math.max(1, Date.now() - t0) > 0.6 && dy > 40;
      panel.style.transition = 'transform .22s cubic-bezier(.2, .8, .2, 1)';
      if (bd) bd.style.transition = '';
      if (dy > Math.min(140, panel.offsetHeight * 0.3) || rapido) {
        panel.style.transform = 'translateY(105%)';
        if (bd) bd.style.opacity = '0';
        setTimeout(closeSheet, reducedMotion() ? 0 : 200);
      } else {
        panel.style.transform = '';
        if (bd) bd.style.opacity = '';
        setTimeout(() => { panel.style.transition = ''; }, 240);
      }
    };
    panel.addEventListener('touchend', soltar);
    panel.addEventListener('touchcancel', soltar);
  })();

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
    } else { btn.hidden = true; btn.onclick = null; }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, action ? 6000 : 3200);
  }

  /* ================= Selector de jornadas ================= */

  function choicesHTML(sel) {
    return `<div class="choice-grid">${state.tags.map((tag) => {
      const k = sel.indexOf(tag.id);
      return `<button type="button" class="choice" data-action="pick" data-id="${esc(tag.id)}" aria-pressed="${k >= 0}">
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
    if (sheetCtx.type === 'fill') updateFillHint();
  }
  function togglePick(id) {
    const sel = sheetCtx.sel;
    const k = sel.indexOf(id);
    if (k >= 0) sel.splice(k, 1);
    else if (sel.length < MAX_PER_DAY) sel.push(id);
    else sel[MAX_PER_DAY - 1] = id;
    refreshPicks();
  }

  /* ================= Un día: jornadas, nota, horas extra y cambio ================= */

  function openDaySheet(i) {
    const pTags = patternIds(i).map(tagById).filter(Boolean);
    const ov = overrideOf(i);
    const cur = idsFor(i);
    const hol = holidayOf(i);
    const ex = extraOf(i), sw = swapOf(i);
    const quick = state.tags.map((tag) => `<button data-action="quick" data-id="${esc(tag.id)}" aria-pressed="${cur.length === 1 && cur[0] === tag.id}">${chip(tag)}${esc(tag.name)}</button>`).join('');
    const names = swapNames().map((n) => `<option value="${esc(n)}"></option>`).join('');
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${esc(fmtLongDate(i))}</h2>
      <p class="sheet-sub">${hol ? `<b class="hol-txt">${esc(hol)}</b> · ` : ''}Turno fijo: ${pTags.length ? esc(dayName(pTags)) : 'sin turno'}${ov !== undefined ? ` · <strong>Cambiado a ${esc(dayName(ov.map(tagById).filter(Boolean)))}</strong>` : ''}</p>
      <h3 class="label" style="margin:16px 0 0">Sustituir por</h3>
      <div class="quick">${quick}</div>
      ${isWorkDay(i) && i >= todayIdx() ? `<div class="btn-row" style="margin-top:10px"><button class="btn" data-action="finder-open" data-idx="${i}">Buscar quién me cubre</button></div>` : ''}
      ${ov !== undefined ? '<div class="btn-row" style="margin-top:10px"><button class="btn" data-action="day-reset">Volver al turno fijo</button></div>' : ''}
      <hr class="sep">
      <h3 class="label" style="margin:12px 0 0">Doble jornada</h3>
      <p class="hint" style="margin-top:6px">Elige una jornada, o dos si ese día trabajas dos (por ejemplo, mañana y noche).</p>
      ${choicesHTML(cur.slice())}
      <p class="error" id="pickError" role="alert"></p>
      <div class="time-row" style="margin-top:4px">
        <label class="field"><span>Horas extra</span><input class="input num" type="number" id="exH" min="0" max="24" step="1" inputmode="numeric" placeholder="0" value="${ex ? Math.floor(ex / 60) : ''}"></label>
        <label class="field"><span>Minutos</span><input class="input num" type="number" id="exM" min="0" max="59" step="5" inputmode="numeric" placeholder="0" value="${ex ? ex % 60 : ''}"></label>
      </div>
      <div class="time-row">
        <label class="field"><span>Cambio con compañero</span><input class="input" id="swName" list="swNames" maxlength="30" autocomplete="off" placeholder="Martínez" value="${sw ? esc(sw.name) : ''}"></label>
        <label class="field"><span>Quién cubre</span><select class="input" id="swDir">
          <option value="cubro" ${!sw || sw.dir === 'cubro' ? 'selected' : ''}>Le cubro yo</option>
          <option value="cubre" ${sw && sw.dir === 'cubre' ? 'selected' : ''}>Me cubre él o ella</option>
        </select></label>
      </div>
      <datalist id="swNames">${names}</datalist>
      ${sw && sw.settled ? '<p class="hint">Este cambio ya está marcado como devuelto.</p>' : ''}
      <label class="field" style="margin-top:6px"><span>Nota (opcional)</span>
        <textarea class="input" id="dayNote" maxlength="500" placeholder="Curso a las 10:00…">${esc(noteOf(i))}</textarea></label>
      <p class="warn-hint">No anotes información operativa ni datos de terceros.</p>
      <div class="btn-row">
        <button class="btn btn-primary" data-action="day-save">Guardar</button>
        <button class="btn btn-ghost" data-action="close-sheet">Cerrar</button>
      </div>`, { type: 'day', idx: i, sel: cur.slice() });
  }

  /** Lee el resto de campos de la hoja del día (nota, horas extra y cambio). */
  function dayExtrasFromForm(i) {
    const h = Math.max(0, Math.min(24, Math.round(Number($('#exH').value) || 0)));
    const m = Math.max(0, Math.min(59, Math.round(Number($('#exM').value) || 0)));
    const name = $('#swName').value.trim().slice(0, 30);
    const prevSw = swapOf(i);
    return {
      note: $('#dayNote').value,
      extra: Math.min(1440, h * 60 + m),
      swap: name ? { name, dir: $('#swDir').value === 'cubre' ? 'cubre' : 'cubro', settled: !!(prevSw && prevSw.settled && normName(prevSw.name) === normName(name)) } : null
    };
  }
  const currentExtras = (i) => ({ note: noteOf(i), extra: extraOf(i), swap: swapOf(i) });

  function setKey(obj, k, v) { if (v === undefined || v === null || v === '' || v === 0) delete obj[k]; else obj[k] = v; }

  /** Guarda un día, con opción de deshacer. */
  function saveDay(i, sel, extras) {
    const k = keyOfIdx(i);
    const prev = { ov: state.overrides[k], note: state.notes[k], extra: state.extras[k], swap: state.swaps[k] };
    const ids = sortIds(sel);
    const nextOv = sameIds(ids, patternIds(i)) || !ids.length ? undefined : ids;
    const note = (extras.note || '').trim().slice(0, 500);
    setKey(state.overrides, k, nextOv);
    setKey(state.notes, k, note || undefined);
    setKey(state.extras, k, extras.extra || undefined);
    setKey(state.swaps, k, extras.swap || undefined);
    const changed = JSON.stringify(prev) !== JSON.stringify({ ov: state.overrides[k], note: state.notes[k], extra: state.extras[k], swap: state.swaps[k] });
    closeSheet();
    if (!changed) return;
    save(); render();
    const p = partsOf(i);
    const ovChanged = JSON.stringify(prev.ov) !== JSON.stringify(state.overrides[k]);
    const what = !ovChanged ? 'guardado' : (nextOv === undefined ? 'vuelve al turno fijo' : dayName(nextOv.map(tagById)));
    toast(`${cap(WD_SHORT[p.wd])} ${p.d}: ${what}`, {
      label: 'Deshacer',
      fn: () => {
        setKey(state.overrides, k, prev.ov); setKey(state.notes, k, prev.note);
        setKey(state.extras, k, prev.extra); setKey(state.swaps, k, prev.swap);
        save(); render(); toast('Cambio deshecho');
      }
    });
  }
  function setDay(i, ids) { saveDay(i, ids === null ? patternIds(i).slice() : [].concat(ids), currentExtras(i)); }

  /* ================= Rellenar varios días ================= */

  function openFillSheet() {
    const { y, m } = monthView;
    const a = keyOfIdx(monthStartIdx(y, m)), b = keyOfIdx(monthStartIdx(y, m + 1) - 1);
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Rellenar varios días</h2>
      <p class="sheet-sub">Pon la misma jornada en un rango de fechas (por ejemplo, tus vacaciones).</p>
      <form id="fillForm" novalidate>
        <div class="time-row">
          <label class="field"><span>Desde</span><input class="input" type="date" name="from" value="${a}"></label>
          <label class="field"><span>Hasta</span><input class="input" type="date" name="to" value="${b}"></label>
        </div>
        <label class="switch"><span>Solo los días que según el turno fijo son de trabajo</span><input type="checkbox" name="onlyWork"></label>
        ${choicesHTML([])}
        <p class="error" id="pickError" role="alert"></p>
        <p class="hint" id="fillHint"></p>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Aplicar</button>
          <button type="button" class="btn" data-action="fill-reset">Volver al turno fijo</button>
          <button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
        </div>
      </form>`, { type: 'fill', sel: [] });
    updateFillHint();
  }
  function fillDays() {
    const f = $('#fillForm');
    if (!f || !isValidKey(f.from.value) || !isValidKey(f.to.value)) return null;
    const a = idxOf(f.from.value), b = idxOf(f.to.value);
    if (b < a || b - a > 365) return null;
    const out = [];
    for (let i = a; i <= b; i++) {
      if (f.onlyWork.checked && !patternIds(i).some((id) => hasSchedule(tagById(id)))) continue;
      out.push(i);
    }
    return out;
  }
  function updateFillHint() {
    const days = fillDays();
    const h = $('#fillHint');
    if (!h) return;
    h.textContent = days === null ? 'Revisa las fechas: «hasta» debe ser igual o posterior a «desde», y como mucho un año.'
      : `${days.length} ${days.length === 1 ? 'día' : 'días'} en el rango.`;
  }
  function applyFill(reset) {
    const days = fillDays();
    if (!days) { $('#pickError').textContent = 'Revisa las fechas.'; return; }
    if (!reset && !sheetCtx.sel.length) { $('#pickError').textContent = 'Elige la jornada que quieres poner.'; return; }
    const prev = {};
    for (const i of days) { const k = keyOfIdx(i); prev[k] = state.overrides[k]; }
    const ids = sortIds(sheetCtx.sel);
    for (const i of days) {
      const k = keyOfIdx(i);
      setKey(state.overrides, k, reset || sameIds(ids, patternIds(i)) ? undefined : ids.slice());
    }
    save(); closeSheet(); render();
    toast(`${days.length} ${days.length === 1 ? 'día cambiado' : 'días cambiados'}`, {
      label: 'Deshacer', fn: () => { for (const [k, v] of Object.entries(prev)) setKey(state.overrides, k, v); save(); render(); }
    });
  }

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
    const tag = id ? tagById(id) : { id: null, name: '', abbr: '', color: TAG_PALETTE[state.tags.length % TAG_PALETTE.length], start: '08:00', end: '15:00', icon: null };
    const sched = id ? hasSchedule(tag) : true;
    const is24 = sched && tag.start === tag.end;
    const grupoHTML = ([g, cols]) => `<div class="pal-group"><span>${g}</span><div class="color-pick">${cols.map((c) =>
      `<button type="button" data-action="tag-color" data-color="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${c === tag.color}"></button>`).join('')}</div></div>`;
    const todas = Object.entries(TAG_PALETTES);
    const esBase = ([g]) => GRUPOS_BASE.includes(g) || g === 'Neutros';
    const palette = todas.filter(esBase).map(grupoHTML).join('') +
      `<details class="mas-paletas"><summary>Más colecciones</summary>${todas.filter((x) => !esBase(x)).map(grupoHTML).join('')}</details>`;
    const icons = `<button type="button" class="icon-opt" data-action="tag-icon" data-icon="" aria-pressed="${!tag.icon}">Letras</button>` +
      Object.keys(TAG_ICONS).map((k) => `<button type="button" class="icon-opt" data-action="tag-icon" data-icon="${k}" aria-pressed="${tag.icon === k}" aria-label="${ICON_NAMES[k]}" title="${ICON_NAMES[k]}">${iconSVG(k, 'ii')}</button>`).join('');
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${id ? 'Editar etiqueta' : 'Nueva etiqueta'}</h2>
      <form id="tagForm" novalidate>
        <div class="time-row">
          <label class="field"><span>Nombre</span><input class="input" name="name" maxlength="30" required value="${esc(tag.name)}" placeholder="Guardia" autocomplete="off"></label>
          <label class="field"><span>Abreviatura</span><input class="input" name="abbr" maxlength="3" required value="${esc(tag.abbr)}" placeholder="G" autocomplete="off"></label>
        </div>
        <div class="field"><span>Color</span>${palette}
          <div class="color-pick" style="margin-top:6px"><input type="color" name="color" value="${tag.color.toLowerCase()}" aria-label="Otro color"><span class="small muted">Otro color</span></div>
        </div>
        <div class="field"><span>Icono (opcional, sustituye a las letras en el calendario)</span><div class="icon-pick">${icons}</div>
          <input type="hidden" name="icon" value="${esc(tag.icon || '')}"></div>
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
      start: sched ? start : null, end: sched ? end : null,
      icon: TAG_ICONS[form.icon.value] ? form.icon.value : null
    };
    const id = sheetCtx && sheetCtx.id;
    if (id) Object.assign(tagById(id), data);
    else state.tags.push(Object.assign({ id: uid() }, data));
    save(); closeSheet(); render();
    toast(id ? 'Etiqueta guardada' : 'Etiqueta creada');
  }
  async function deleteTag(id) {
    const tag = tagById(id);
    if (!tag) return;
    if (state.pattern.cycle.concat(...state.pattern.periods.map((p) => p.cycle)).some((e) => e.includes(id))) {
      await confirmDialog({ title: 'No se puede borrar', text: `«${tag.name}» forma parte del turno fijo. Quítala del ciclo antes de borrarla.`, ok: 'Entendido', alertOnly: true });
      return;
    }
    const used = Object.values(state.overrides).filter((v) => v.includes(id)).length;
    const ok = await confirmDialog({
      title: `¿Borrar «${tag.name}»?`,
      text: used ? (used === 1 ? 'También se quitará de 1 día cambiado que la usa.' : `También se quitará de ${used} días cambiados que la usan.`) + ' Si un día se queda sin jornadas, vuelve al turno fijo.'
                 : 'Esta acción no se puede deshacer.',
      ok: 'Borrar', danger: true
    });
    if (!ok) return;
    state.tags = state.tags.filter((t) => t.id !== id);
    for (const [k, v] of Object.entries(state.overrides)) {
      const rest = v.filter((x) => x !== id);
      if (rest.length) state.overrides[k] = rest; else delete state.overrides[k];
    }
    save(); closeSheet(); render();
    toast('Etiqueta borrada');
  }
  /** Colorea las etiquetas con la colección de la tarjeta. Los colores anteriores se guardan
      para poder deshacerlo con el botón, aunque se cierre la app. */
  function colorizeTags() {
    const group = vistaColeccion();
    const pal = TAG_PALETTES[group];
    const prev = {};
    for (const t of state.tags) prev[t.id] = t.color;
    // Si ya había un deshacer pendiente, se conservan los colores originales.
    state.appearance.colorUndo = state.appearance.colorUndo || { group, colors: prev };
    state.appearance.colorUndo.group = group;
    state.tags.forEach((t, k) => { t.color = pal[COLORIZE_ORDER[k % COLORIZE_ORDER.length]]; });
    save(); render();
    toast(`Etiquetas coloreadas con ${group}`, { label: 'Deshacer', fn: undoColorize });
  }
  function undoColorize() {
    const u = state.appearance.colorUndo;
    if (!u) return;
    for (const t of state.tags) if (u.colors[t.id]) t.color = u.colors[t.id];
    state.appearance.colorUndo = null;
    save(); render();
    toast('Colores anteriores recuperados');
  }

  /* ================= 2.1.1 · Turnos fijos por fechas ================= */

  /* [id, nombre, ciclo en abreviaturas]. «oficina» se cuadra con el día de la semana. */
  const PLANTILLAS = [
    ['mtn', '6 × 4', ['m', 'm', 't', 't', 'n', 'n', 'l', 'l', 'l', 'l']],
    ['cinco', '5 × 5', ['m', 'm', 'm', 'm', 'm', 'l', 'l', 'l', 'l', 'l']],
    ['corto', 'M-T-N', ['m', 't', 'n', 'l', 'l']],
    ['guardia', '24 × 72', ['g', 'l', 'l', 'l']],
    ['oficina', 'Lunes a viernes', ['m', 'm', 'm', 'm', 'm', 'l', 'l']]
  ];
  function templateCycle(id, startKey, tags) {
    const tpl = PLANTILLAS.find((x) => x[0] === id);
    if (!tpl) return null;
    const list = tags || state.tags;
    const work = tags && id === 'oficina' ? tags.find((t) => normName(t.name) === 'trabajo') : null;
    const find = (ab) => (ab === 'm' && work) || list.find((t) => t.id === ab) || list.find((t) => t.abbr.toLowerCase() === ab);
    let ids = tpl[2].map((ab) => (find(ab) || {}).id);
    if (ids.some((x) => !x)) return null;
    if (id === 'oficina') { const wd = partsOf(idxOf(startKey)).wd; ids = ids.map((_, k) => ids[(k + wd) % 7]); }
    return ids.map((x) => [x]);
  }
  const hasAnyPattern = () => state.pattern.cycle.length > 0 || state.pattern.periods.length > 0;
  const tplButtons = (action) => `<div class="tpl-row">${PLANTILLAS.map(([id, name]) => `<button type="button" class="btn" data-action="${action}" data-id="${id}">${name}</button>`).join('')}</div>`;

  function periodRange(p) {
    const d = (k) => { const q = partsOf(idxOf(k)); return `${q.d} ${MONTHS_SHORT[q.m]} ${q.y}`; };
    return p.to ? `Del ${d(p.from)} al ${d(p.to)}` : `Desde el ${d(p.from)}`;
  }
  function periodsHTML() {
    const list = state.pattern.periods.map((p) => `
      <button class="period-row" data-action="period-edit" data-id="${esc(p.id)}">
        <b>${esc(p.name || 'Turno')}</b><span class="small muted">${esc(periodRange(p))} · ciclo de ${p.cycle.length} ${p.cycle.length === 1 ? 'día' : 'días'}</span>
        <span class="period-chips">${p.cycle.slice(0, 14).map((ids) => chips(ids.map(tagById).filter(Boolean))).join('')}</span>
      </button>`).join('');
    return `<div class="panel">
      <h2 class="label">Turnos por fechas</h2>
      <p class="small muted" style="margin:0">Para un destino nuevo, un horario de verano… En esas fechas manda este turno; el resto del tiempo, el turno fijo de arriba. El pasado no se toca.</p>
      ${list}
      <div class="btn-row"><button class="btn" data-action="period-new">Añadir turno por fechas</button></div>
    </div>`;
  }
  function periodCycleHTML(draft) {
    return draft.cycle.length
      ? draft.cycle.map((ids, k) => `<button type="button" class="cycle-item" data-action="period-remove" data-pos="${k}" aria-label="Quitar el día ${k + 1}">${chips(ids.map(tagById).filter(Boolean), 'chip-lg', true)}<span class="pos num">${k + 1}</span></button>`).join('')
      : '<span class="cycle-empty">Elige una plantilla o añade jornadas.</span>';
  }
  function openPeriodSheet(id) {
    const p = state.pattern.periods.find((x) => x.id === id);
    const draft = p ? JSON.parse(JSON.stringify(p)) : { id: null, name: '', from: todayKey(), to: null, cycle: [] };
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${p ? 'Editar turno por fechas' : 'Nuevo turno por fechas'}</h2>
      <form id="periodForm" novalidate>
        <label class="field"><span>Nombre (opcional)</span><input class="input" name="name" maxlength="30" autocomplete="off" placeholder="Destino nuevo" value="${esc(draft.name)}"></label>
        <div class="time-row">
          <label class="field"><span>Desde</span><input class="input" type="date" name="from" value="${esc(draft.from)}"></label>
          <label class="field"><span>Hasta (opcional)</span><input class="input" type="date" name="to" value="${esc(draft.to || '')}"></label>
        </div>
        <div class="field"><span>Plantillas</span>${tplButtons('period-tpl')}</div>
        <div class="field"><span>Ciclo (toca un día para quitarlo)</span><div class="cycle" id="periodCycle">${periodCycleHTML(draft)}</div></div>
        <div class="field"><span>Añadir al final</span><div class="add-tags">${state.tags.map((t) => `<button type="button" class="add-tag" data-action="period-add" data-id="${esc(t.id)}">${chip(t)}${esc(t.name)}</button>`).join('')}</div></div>
        <p class="hint">El primer día del ciclo es la fecha «Desde».</p>
        <p class="error" id="periodError" role="alert"></p>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary">Guardar</button>
          ${p ? '<button type="button" class="btn btn-danger" data-action="period-delete">Borrar</button>' : ''}
          <button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
        </div>
      </form>`, { type: 'period', draft });
  }
  function savePeriod(form) {
    const d = sheetCtx.draft;
    const from = form.from.value, to = form.to.value || null;
    const err = (t) => { $('#periodError').textContent = t; };
    if (!isValidKey(from)) return err('Pon la fecha «Desde».');
    if (to && (!isValidKey(to) || to < from)) return err('«Hasta» debe ser igual o posterior a «Desde».');
    if (!d.cycle.length) return err('El ciclo está vacío: elige una plantilla o añade jornadas.');
    const data = { id: d.id || uid(), name: form.name.value.trim().slice(0, 30), from, to, cycle: d.cycle };
    state.pattern.periods = state.pattern.periods.filter((x) => x.id !== data.id).concat(data).sort((a, b) => a.from.localeCompare(b.from)).slice(-24);
    save(); closeSheet(); render(); toast('Turno guardado');
  }
  function replacePeriods(list, msg) {
    const prev = state.pattern.periods;
    state.pattern.periods = list;
    save(); closeSheet(); render();
    toast(msg, { label: 'Deshacer', fn: () => { state.pattern.periods = prev; save(); render(); } });
  }
  function applyTemplate(id) {
    const cyc = templateCycle(id, state.pattern.start);
    if (!cyc) { toast('Faltan etiquetas (M, T, N, G o L) para esa plantilla.'); return; }
    const prev = state.pattern.cycle;
    state.pattern.cycle = cyc; save(); render();
    toast('Plantilla aplicada', { label: 'Deshacer', fn: () => { state.pattern.cycle = prev; save(); render(); } });
  }

  /* ================= 2.2 · Mis turnos y turnos de otras personas ================= */

  /* Tu turno en uso vive en state.tags / pattern / overrides. Los demás turnos tuyos esperan en
     state.profiles. Los de otras personas van aparte, en state.shared: nada de lo que se haga con
     ellos escribe en tu turno. */
  const MAX_TURNOS = 30;
  const copyOf = (o) => JSON.parse(JSON.stringify(o));
  const days = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
  let turnoSub = 'mio'; // 'mio' | 'otros'
  let importTarget = 'todo'; // a dónde va el archivo: 'mio', 'persona' o 'todo' (copia completa)

  function uniqueName(name, taken) {
    const used = new Set(taken.map(normName));
    if (!used.has(normName(name))) return name;
    let n = 2;
    while (used.has(normName(`${name} (${n})`))) n++;
    return `${name} (${n})`;
  }
  function currentProfile() {
    return { id: state.profile.id, name: state.profile.name, tags: state.tags, pattern: state.pattern, overrides: state.overrides };
  }
  const myTurnoNames = (exceptId) => [state.profile].concat(state.profiles).filter((p) => p.id !== exceptId).map((p) => p.name);
  /** Cambia de turno propio: el actual se guarda entero y el elegido pasa a estar en uso. */
  function useProfile(id) {
    const k = state.profiles.findIndex((p) => p.id === id);
    if (k < 0) return;
    const next = state.profiles[k];
    state.profiles[k] = copyOf(currentProfile());
    state.profile = { id: next.id, name: next.name };
    state.tags = next.tags; state.pattern = next.pattern; state.overrides = next.overrides;
    state.appearance.colorUndo = null;
    save(); render(); toast(`En uso: ${next.name}`);
  }

  const cycleChips = (cycle, tags) => `<span class="period-chips">${cycle.slice(0, 14).map((ids) => chips(ids.map((x) => tags.find((t) => t.id === x)).filter(Boolean))).join('')}</span>`;
  function turnoTabsHTML() {
    const tab = (id, a, b) => `<button data-action="turno-sub" data-id="${id}" aria-pressed="${turnoSub === id}">${a}<small>${b}</small></button>`;
    return `<div class="seg full turno-tabs" role="group" aria-label="De quién es el turno">${tab('mio', 'Tu turno', 'principal')}${tab('otros', 'Otra persona', 'comparador')}</div>`;
  }
  function misTurnosHTML() {
    const all = [currentProfile()].concat(state.profiles).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const rows = all.map((p) => {
      const on = p.id === state.profile.id, n = p.pattern.cycle.length;
      return `<div class="turno-row${on ? ' on' : ''}">
        <button class="turno-main" data-action="profile-use" data-id="${esc(p.id)}" aria-pressed="${on}">
          <span class="dot-radio" aria-hidden="true"></span>
          <span class="turno-info"><b>${esc(p.name)}</b><small>${on ? 'En uso · ' : ''}${n ? `ciclo de ${days(n)}` : 'sin ciclo todavía'}</small>${cycleChips(p.pattern.cycle, p.tags)}</span></button>
        <button class="btn btn-ghost" data-action="profile-edit" data-id="${esc(p.id)}" aria-label="Editar ${esc(p.name)}">Editar</button></div>`;
    }).join('');
    return `<div class="panel">
      <h2 class="label">Tu turno (principal)</h2>
      <p class="small muted" style="margin:0 0 6px">Elige cuál usas. Solo tú lo cambias: los turnos de otras personas no lo tocan.</p>
      ${rows}
      <div class="btn-row">
        <button class="btn btn-primary" data-action="profile-new">Nuevo turno</button>
        <button class="btn" data-action="share-open">Exportar</button>
        <button class="btn" data-action="profile-import">Importar</button>
      </div>
      <p class="hint">Cada turno guarda su ciclo, sus etiquetas y sus días cambiados. Las notas, las horas extra y tus días de vacaciones son comunes.</p>
    </div>
    <h2 class="turno-edit-title">Ajustar «${esc(state.profile.name)}»</h2>`;
  }
  function openProfileSheet(id) {
    const p = id ? [state.profile].concat(state.profiles).find((x) => x.id === id) : null;
    if (id && !p) return;
    const active = !!p && p.id === state.profile.id;
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${p ? 'Editar turno' : 'Nuevo turno tuyo'}</h2>
      <form id="profileForm" novalidate>
        <label class="field"><span>Nombre</span><input class="input" name="name" maxlength="30" autocomplete="off" placeholder="Destino nuevo" value="${p ? esc(p.name) : ''}"></label>
        ${p ? '' : `<label class="field"><span>Empezar</span><select class="input" name="base"><option value="vacio">Vacío, con mis etiquetas</option><option value="copia">Copiando el que uso ahora</option></select></label>
        <p class="hint">Pasará a ser el turno en uso. El actual se queda guardado tal cual y puedes volver a él cuando quieras.</p>`}
        ${active ? '<p class="hint">Es el turno en uso. Para borrarlo, elige antes otro.</p>' : ''}
        <p class="error" id="profileError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-primary">${p ? 'Guardar' : 'Crear'}</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
          ${p && !active ? `<button type="button" class="btn btn-danger" data-action="profile-del" data-id="${esc(p.id)}" style="margin-left:auto">Borrar</button>` : ''}</div>
      </form>`, { type: 'profile', id: id || null });
  }
  function saveProfile(form) {
    const id = sheetCtx.id, name = form.elements.name.value.trim().slice(0, 30);
    const err = (t) => { $('#profileError').textContent = t; };
    if (!name) return err('Escribe un nombre.');
    if (myTurnoNames(id).some((n) => normName(n) === normName(name))) return err('Ya tienes un turno con ese nombre.');
    if (id) {
      (id === state.profile.id ? state.profile : state.profiles.find((p) => p.id === id)).name = name;
      save(); closeSheet(); render(); toast('Turno guardado');
      return;
    }
    if (state.profiles.length >= MAX_TURNOS) return err(`Has llegado al máximo de ${MAX_TURNOS + 1} turnos.`);
    const same = form.base.value === 'copia';
    const p = { id: 'p-' + uid(), name, tags: copyOf(state.tags), pattern: same ? copyOf(state.pattern) : { cycle: [], start: todayKey(), periods: [] }, overrides: same ? copyOf(state.overrides) : {} };
    state.profiles.push(p);
    closeSheet(); useProfile(p.id);
  }
  async function deleteProfile(id) {
    const p = state.profiles.find((x) => x.id === id);
    if (!p) return;
    const ok = await confirmDialog({ title: `¿Borrar «${p.name}»?`, text: 'Se borran su ciclo, sus etiquetas y sus días cambiados. Tu turno en uso no cambia.', ok: 'Borrar', danger: true });
    if (!ok) return;
    state.profiles = state.profiles.filter((x) => x.id !== id);
    save(); closeSheet(); render(); toast('Turno borrado');
  }

  function personasHTML() {
    const rows = state.shared.map((s) => {
      const on = state.appearance.compare === s.id;
      return `<div class="turno-row${on ? ' on' : ''}">
        <div class="turno-main"><span class="turno-info"><b>${esc(s.name)}</b><small>${s.manual ? 'Creado por ti' : `Recibido el ${esc(fmtWhen(s.importedAt))}`} · ciclo de ${days(s.pattern.cycle.length)}</small>${cycleChips(s.pattern.cycle, s.tags)}</span></div>
        <span class="turno-acts"><button class="btn${on ? ' btn-primary' : ''}" data-action="person-compare" data-id="${esc(s.id)}" aria-pressed="${on}">${on ? 'Comparando' : 'Comparar'}</button>
        <button class="btn btn-ghost" data-action="person-edit" data-id="${esc(s.id)}" aria-label="Editar ${esc(s.name)}">Editar</button></span></div>`;
    }).join('');
    return `<div class="panel">
      <h2 class="label">Turno de otra persona (comparador)</h2>
      <p class="small muted" style="margin:0 0 6px">Tu pareja, tus padres, un amigo… Crea su turno o importa el que te envíen. Se compara con una persona a la vez, en Mes.</p>
      ${rows || '<p class="muted" style="margin:12px 0 0">Todavía no hay nadie.</p>'}
      <div class="btn-row"><button class="btn btn-primary" data-action="person-new">Crear turno</button><button class="btn" data-action="person-import">Importar turno</button></div>
      <p class="hint">Para que te pasen el suyo: en su Tau, Ajustes → Turno → Tu turno → «Exportar».</p>
    </div>`;
  }
  /** Etiquetas para un turno creado a mano: las tuyas, más «Trabajo» y «Libre» si faltan. */
  function personTags() {
    const tags = copyOf(state.tags).slice(0, 58);
    if (!tags.some((t) => normName(t.name) === 'trabajo')) tags.unshift({ id: 'x-trabajo', name: 'Trabajo', abbr: 'TR', color: '#5F7FA8', start: '08:00', end: '15:00', icon: null });
    if (!tags.some((t) => !hasSchedule(t) && normName(t.name) === 'libre')) tags.splice(1, 0, { id: 'x-libre', name: 'Libre', abbr: 'L', color: '#6B8F5E', start: null, end: null, icon: null });
    return tags;
  }
  function personCycleHTML(d) {
    return d.pattern.cycle.length
      ? d.pattern.cycle.map((ids, k) => `<button type="button" class="cycle-item" data-action="person-remove" data-pos="${k}" aria-label="Quitar el día ${k + 1}">${chips(ids.map((x) => d.tags.find((t) => t.id === x)).filter(Boolean), 'chip-lg', true)}<span class="pos num">${k + 1}</span></button>`).join('')
      : '<span class="cycle-empty">Elige una plantilla o añade jornadas.</span>';
  }
  function openPersonSheet(id) {
    const s = id ? sharedById(id) : null;
    const draft = s ? copyOf(s) : { id: null, name: '', manual: true, tags: personTags(), pattern: { cycle: [], start: todayKey(), periods: [] }, overrides: {} };
    const builder = draft.manual ? `
        <div class="field"><span>Plantillas</span>${tplButtons('person-tpl')}</div>
        <div class="field"><span>Ciclo (toca un día para quitarlo)</span><div class="cycle" id="personCycle">${personCycleHTML(draft)}</div></div>
        <div class="field"><span>Añadir al final</span><div class="add-tags">${draft.tags.map((t) => `<button type="button" class="add-tag" data-action="person-add" data-id="${esc(t.id)}">${chip(t)}${esc(t.name)}</button>`).join('')}</div></div>
        <label class="field"><span>Primer día del ciclo</span><input class="input" type="date" name="start" value="${esc(draft.pattern.start)}"></label>`
      : `<p class="hint">Recibido el ${esc(fmtWhen(draft.importedAt))}. Si cambia su turno, pídele que te lo envíe otra vez e impórtalo: se actualiza aquí.</p>`;
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${s ? 'Editar turno de otra persona' : 'Turno de otra persona'}</h2>
      <form id="personForm" novalidate>
        <label class="field"><span>Nombre</span><input class="input" name="name" maxlength="24" autocomplete="off" placeholder="Mi pareja" value="${esc(draft.name)}"></label>
        ${builder}
        <p class="error" id="personError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-primary">Guardar</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button>
          ${s ? `<button type="button" class="btn btn-danger" data-action="shared-del" data-id="${esc(s.id)}" style="margin-left:auto">Quitar</button>` : ''}</div>
      </form>`, { type: 'person', draft });
  }
  function savePerson(form) {
    const d = sheetCtx.draft, name = form.elements.name.value.trim().slice(0, 24);
    const err = (t) => { $('#personError').textContent = t; };
    if (!name) return err('Escribe un nombre.');
    if (state.shared.some((x) => x.id !== d.id && normName(x.name) === normName(name))) return err('Ya tienes a alguien con ese nombre.');
    if (d.manual) {
      if (!d.pattern.cycle.length) return err('El ciclo está vacío: elige una plantilla o añade jornadas.');
      if (!isValidKey(form.start.value)) return err('Pon el primer día del ciclo.');
      d.pattern.start = form.start.value;
    }
    d.name = name;
    if (d.id) state.shared = state.shared.map((x) => (x.id === d.id ? d : x));
    else {
      if (state.shared.length >= MAX_TURNOS) return err(`Has llegado al máximo de ${MAX_TURNOS} personas.`);
      d.id = 's-' + uid(); d.importedAt = new Date().toISOString();
      state.shared.push(d);
      state.appearance.compare = d.id;
    }
    save(); closeSheet(); render();
    toast(`Turno de ${name} guardado`, { label: 'Ver en Mes', fn: () => show('mes') });
  }

  function pickImport(target) { importTarget = target; $('#importFile').value = ''; $('#importFile').click(); }
  /** Saca solo el turno de un archivo de Tau, sea un turno o una copia completa. */
  function turnoFromFile(p) {
    const src = isObj(p) && isObj(p.data) ? p.data : p;
    if (!isObj(src)) return null;
    const name = p.name || (isObj(src.appearance) && src.appearance.name) || (isObj(src.profile) && src.profile.name) || '';
    const origin = p.origin || (isObj(src.profile) && src.profile.id) || '';
    const sp = normShared({ name, tags: src.tags, pattern: src.pattern, overrides: src.overrides });
    if (!sp || !(sp.pattern.cycle.length || sp.pattern.periods.length || Object.keys(sp.overrides).length)) return null;
    sp.origin = typeof origin === 'string' ? origin.slice(0, 40) : '';
    sp.srcName = sp.name;
    return sp;
  }
  const badFile = () => confirmDialog({ title: 'No se puede importar', text: 'El archivo no contiene un turno de Tau.', ok: 'Entendido', alertOnly: true });
  async function importMine(parsed) {
    const sp = turnoFromFile(parsed);
    if (!sp) { await badFile(); return; }
    if (state.profiles.length >= MAX_TURNOS) { toast('Has llegado al máximo de turnos.'); return; }
    state.profiles.push({ id: 'p-' + uid(), name: uniqueName(sp.name, myTurnoNames()), tags: sp.tags, pattern: sp.pattern, overrides: sp.overrides });
    const p = state.profiles[state.profiles.length - 1];
    save(); turnoSub = 'mio'; ajustesTab = 'turno'; show('ajustes');
    toast(`«${p.name}» añadido a tus turnos`, { label: 'Usar', fn: () => useProfile(p.id) });
  }
  /** Añade el turno de otra persona. Solo sustituye a otro si es la misma persona que lo reenvía. */
  async function importShared(parsed) {
    const sp = turnoFromFile(parsed);
    if (!sp) { await badFile(); return; }
    const old = sp.origin ? state.shared.find((s) => s.origin === sp.origin && normName(s.srcName) === normName(sp.srcName)) : null;
    if (old) { sp.id = old.id; sp.name = old.name; state.shared = state.shared.map((s) => (s.id === old.id ? sp : s)); }
    else {
      if (state.shared.length >= MAX_TURNOS) { toast('Has llegado al máximo de personas.'); return; }
      sp.name = uniqueName(sp.name, state.shared.map((s) => s.name));
      state.shared.push(sp);
    }
    state.appearance.compare = sp.id;
    save(); turnoSub = 'otros'; ajustesTab = 'turno'; show('ajustes');
    toast(`Turno de ${sp.name} ${old ? 'actualizado' : 'añadido'}`, { label: 'Ver en Mes', fn: () => show('mes') });
  }
  async function routeImport(parsed) {
    const target = importTarget;
    importTarget = 'todo';
    if (target === 'mio') await importMine(parsed);
    else if (target === 'persona' || (isObj(parsed) && parsed.kind === 'turno')) await importShared(parsed);
    else await importBackupData(parsed);
  }

  /* Selector de persona, encima del calendario de Mes. */
  function compareBarHTML(cmp) {
    if (!state.shared.length) return '<div class="cmp-bar"><button class="btn btn-ghost" data-action="goto-personas">Comparar con otra persona</button></div>';
    const tab = (id, name, on) => `<button data-action="compare" data-id="${esc(id)}" aria-pressed="${on}">${esc(name)}</button>`;
    return `<div class="cmp-bar"><span class="muted small">Comparar con</span><div class="seg seg-scroll" role="group" aria-label="Comparar con">
      ${tab('', 'Nadie', !cmp)}${state.shared.map((s) => tab(s.id, s.name, !!cmp && cmp.id === s.id)).join('')}</div></div>`;
  }

  function personAction(a, el) {
    const c = sheetCtx, id = el.dataset.id, is = !!c && c.type === 'person';
    const redraw = () => { $('#personCycle').innerHTML = personCycleHTML(c.draft); };
    switch (a) {
      case 'turno-sub': turnoSub = id === 'otros' ? 'otros' : 'mio'; render(); break;
      case 'goto-personas': turnoSub = 'otros'; ajustesTab = 'turno'; show('ajustes'); break;
      case 'profile-use': if (id !== state.profile.id) useProfile(id); break;
      case 'profile-new': openProfileSheet(null); break;
      case 'profile-edit': openProfileSheet(id); break;
      case 'profile-del': deleteProfile(id); break;
      case 'profile-import': pickImport('mio'); break;
      case 'person-new': openPersonSheet(null); break;
      case 'person-edit': openPersonSheet(id); break;
      case 'person-import': pickImport('persona'); break;
      case 'person-compare': state.appearance.compare = state.appearance.compare === id ? null : id; save(); if (state.appearance.compare) show('mes'); else render(); break;
      case 'person-tpl': if (is) {
        const field = $('#personForm').start;
        // «Lunes a viernes» arranca en lunes, para que el ciclo se lea tal cual.
        if (id === 'oficina') { const i = isValidKey(field.value) ? idxOf(field.value) : todayIdx(); field.value = keyOfIdx(i - partsOf(i).wd); }
        const start = field.value;
        const cyc = templateCycle(id, isValidKey(start) ? start : todayKey(), c.draft.tags);
        if (!cyc) { $('#personError').textContent = 'Faltan etiquetas (M, T, N, G o L) para esa plantilla.'; break; }
        c.draft.pattern.cycle = cyc; c.tpl = id; redraw();
      } break;
      case 'person-add': if (is && c.draft.pattern.cycle.length < 366) { c.draft.pattern.cycle.push([id]); c.tpl = null; redraw(); } break;
      case 'person-remove': if (is) { c.draft.pattern.cycle.splice(Number(el.dataset.pos), 1); c.tpl = null; redraw(); } break;
      default: return false;
    }
    return true;
  }

  /* ================= 2.1.1 · Buscar ================= */

  const SEARCH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const monthFromWord = (w) => w.length >= 3 ? MONTHS.findIndex((m) => normName(m).startsWith(w)) : -1;
  /** «9 ene», «9 de enero de 2027», «9/1», «9-1-2027». Devuelve el día o null. */
  function parseDayQuery(q, year) {
    const m = q.replace(/\bde\b/g, ' ').replace(/\s+/g, ' ').trim().match(/^(\d{1,2})[ /.-]+(\d{1,2}|[a-z]+)(?:[ /.-]+(\d{4}))?$/);
    if (!m) return null;
    const month = /^\d+$/.test(m[2]) ? Number(m[2]) - 1 : monthFromWord(m[2]);
    if (month < 0 || month > 11) return null;
    const key = keyOf(Number(m[3] || year), month, Number(m[1]));
    if (!isValidKey(key)) return null;
    // Sin año escrito, una fecha de hace más de medio año se entiende como la del año que viene.
    if (!m[3] && year === partsOf(todayIdx()).y && idxOf(key) < todayIdx() - 183) {
      const next = keyOf(year + 1, month, Number(m[1]));
      if (isValidKey(next)) return idxOf(next);
    }
    return idxOf(key);
  }
  function searchRun(query, year, scope) {
    const q = normName(query);
    const out = { rows: [], minutes: 0, tagName: '' };
    if (!q) return out;
    const date = parseDayQuery(q, year);
    if (date !== null) { out.rows.push({ i: date, why: noteOf(date) || dayName(tagsFor(date)) }); return out; }
    if (scope === 'notas') {
      for (const [k, v] of Object.entries(state.notes)) if (normName(v).includes(q)) out.rows.push({ i: idxOf(k), why: v });
      out.rows.sort((a, b) => b.i - a.i);
      return out;
    }
    const month = monthFromWord(q);
    if (month >= 0) {
      for (let i = monthStartIdx(year, month); i < monthStartIdx(year, month + 1); i++) out.rows.push({ i, why: noteOf(i) || dayName(tagsFor(i)) });
      return out;
    }
    const tags = state.tags.filter((t) => normName(t.abbr) === q || (q.length >= 2 && normName(t.name).includes(q)));
    out.tagName = tags.map((t) => t.name).join(', ');
    for (let i = monthStartIdx(year, 0); i < monthStartIdx(year + 1, 0); i++) {
      const why = [];
      const found = tagsFor(i).filter((t) => tags.includes(t));
      if (found.length) { why.push(found.map((t) => t.name).join(' + ')); out.minutes += found.reduce((s, t) => s + shiftMin(t), 0); }
      if (q.length >= 2) {
        const note = noteOf(i), hol = holidayOf(i), sw = swapOf(i);
        if (note && normName(note).includes(q)) why.push(note);
        if (hol && normName(hol).includes(q)) why.push(hol);
        if (sw && normName(sw.name).includes(q)) why.push(`Cambio con ${sw.name}`);
        for (const c of state.countdowns) if (c.date === keyOfIdx(i) && normName(c.name).includes(q)) why.push(c.name);
      }
      if (why.length) out.rows.push({ i, why: why.join(' · ') });
    }
    return out;
  }
  function searchResultsHTML() {
    const c = sheetCtx;
    if (!normName(c.q)) return '<p class="hint">Escribe una nota, una jornada («guardia», «V»), un compañero, un festivo, un mes o una fecha («9 ene»).</p>';
    const r = searchRun(c.q, c.year, c.scope);
    if (!r.rows.length) return `<p class="hint">Nada encontrado${c.scope === 'todo' ? ` en ${c.year}` : ''}.</p>`;
    const rows = r.rows.slice(0, 120).map(({ i, why }) => `<button class="res-row" data-action="day" data-idx="${i}">
      <span><b>${esc(fmtShort(i))} ${partsOf(i).y}</b><small>${esc(why)}</small></span>${chips(tagsFor(i))}</button>`).join('');
    return `<p class="small muted res-sum">${r.rows.length} ${r.rows.length === 1 ? 'resultado' : 'resultados'}${r.minutes ? ` · ${esc(fmtDur(r.minutes))} de ${esc(r.tagName)}` : ''}${r.rows.length > 120 ? ' · se muestran los 120 primeros' : ''}</p>${rows}`;
  }
  function searchFiltersHTML() {
    const c = sheetCtx;
    return `<div class="seg" role="group" aria-label="Dónde buscar">
        <button data-action="search-scope" data-id="todo" aria-pressed="${c.scope === 'todo'}">Todo</button>
        <button data-action="search-scope" data-id="notas" aria-pressed="${c.scope === 'notas'}">Solo notas</button></div>
      ${c.scope === 'todo' ? `<span class="year-step"><button class="btn btn-icon" data-action="search-year" data-n="-1" aria-label="Año anterior">${ARROW_L}</button><b class="num">${c.year}</b><button class="btn btn-icon" data-action="search-year" data-n="1" aria-label="Año siguiente">${ARROW_R}</button></span>` : ''}`;
  }
  function refreshSearch() { $('#searchFilters').innerHTML = searchFiltersHTML(); $('#searchOut').innerHTML = searchResultsHTML(); }
  function openSearchSheet() {
    const ctx = { type: 'search', q: '', year: partsOf(todayIdx()).y, scope: 'todo' };
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Buscar</h2>
      <label class="field"><span class="sr-only">Buscar</span><input class="input" type="search" id="searchQ" autocomplete="off" placeholder="guardia, 9 ene, curso…"></label>
      <div class="row-between search-filters" id="searchFilters"></div>
      <div id="searchOut"></div>`, ctx);
    refreshSearch();
    $('#searchQ').focus({ preventScroll: true });
  }

  /* ================= 2.1.1 · Buscador de cambios ================= */

  function returnDays(need, sp) {
    const out = [], t = todayIdx();
    for (let i = t + 1; i < t + 150 && out.length < 8; i++) {
      if (i === need || swapOf(i) || !isOffDay(i)) continue;
      if (sp && !(sharedTags(sp, i).some(hasSchedule))) continue;
      out.push(i);
    }
    return out;
  }
  function finderMessage() {
    const c = sheetCtx, sp = c.who ? sharedById(c.who) : null;
    const sch = tagsFor(c.need).filter(hasSchedule);
    const turno = sch.length ? `el turno de ${sch.map((t) => `${t.name} (${t.start}–${t.end})`).join(' y ')} del ${fmtShort(c.need)}` : `el ${fmtShort(c.need)}`;
    const hello = sp ? `${sp.name}, ¿me cubres` : '¿Me cubres';
    return `${hello} ${turno}?${c.back !== null ? ` Te lo devuelvo el ${fmtShort(c.back)}.` : ''}`;
  }
  function finderHTML() {
    const c = sheetCtx, mine = tagsFor(c.need), sp = c.who ? sharedById(c.who) : null;
    const bal = swapBalances();
    const balText = (name) => {
      const b = bal.find((x) => normName(x.name) === normName(name));
      return !b || !b.n ? 'en paz' : b.n > 0 ? `te debe ${b.n} ${b.n === 1 ? 'día' : 'días'}` : `le debes ${-b.n} ${b.n === -1 ? 'día' : 'días'}`;
    };
    const free = state.shared.filter((s) => sharedOffDay(s, c.need));
    const busy = state.shared.filter((s) => !sharedOffDay(s, c.need));
    const people = !state.shared.length
      ? '<p class="small muted" style="margin:0">Para saber quién libra, añade su turno en Ajustes → Turno → Otra persona. Mientras, puedes preparar el mensaje.</p>'
      : `${free.map((s) => `<div class="finder-person"><span><b>${esc(s.name)}</b><small>${esc(balText(s.name))}</small></span>${chips(sharedTags(s, c.need))}<button class="btn${c.who === s.id ? ' btn-primary' : ''}" data-action="finder-who" data-id="${esc(s.id)}" aria-pressed="${c.who === s.id}">${c.who === s.id ? 'Elegido' : 'Elegir'}</button></div>`).join('') || '<p class="small muted" style="margin:0">Ninguno de tus compañeros libra ese día.</p>'}
         ${busy.length ? `<p class="hint">Trabajan o sin turno: ${esc(busy.map((s) => s.name).join(', '))}.</p>` : ''}`;
    const showBack = sp || !state.shared.length;
    const days = showBack ? returnDays(c.need, sp) : [];
    const back = !showBack ? '' : `<h3 class="label">${sp ? `Se lo devuelves a ${esc(sp.name)}` : 'Días que podrías devolverlo'}</h3>
      ${days.length ? `<div class="back-days">${days.map((i) => `<button class="btn${c.back === i ? ' btn-primary' : ''}" data-action="finder-back" data-idx="${i}" aria-pressed="${c.back === i}">${esc(fmtShort(i))}</button>`).join('')}</div>`
        : `<p class="small muted" style="margin:0">No hay días próximos en los que tú libres${sp ? ` y ${esc(sp.name)} trabaje` : ''}.</p>`}`;
    return `
      <p class="finder-mine">${mine.length ? `${chips(mine)} <span>${esc(dayName(mine))}${isWorkDay(c.need) ? '' : ' · ese día ya libras'}</span>` : '<span class="muted">Ese día no tienes turno.</span>'}</p>
      <h3 class="label">Libran ese día</h3>${people}
      ${back}
      <h3 class="label">Mensaje</h3>
      <textarea class="input" id="finderMsg" rows="3" maxlength="300">${esc(finderMessage())}</textarea>
      <div class="btn-row">
        <button class="btn btn-primary" data-action="finder-copy">Copiar</button>
        ${navigator.share ? '<button class="btn" data-action="finder-send">Enviar</button>' : ''}
        ${sp ? '<button class="btn" data-action="finder-note">Anotar el cambio</button>' : ''}
      </div>
      ${sp ? '<p class="hint">«Anotar el cambio» cuando te diga que sí: queda apuntado en los dos días y en tu saldo.</p>' : ''}`;
  }
  function refreshFinder() { $('#finderBody').innerHTML = finderHTML(); }
  function openFinderSheet(i) {
    if (i === null || i === undefined) {
      const t = todayIdx();
      i = t;
      for (let k = t + 1; k < t + 60; k++) if (isWorkDay(k)) { i = k; break; }
    }
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Necesito librar</h2>
      <label class="field"><span>Día</span><input class="input" type="date" id="finderDate" value="${keyOfIdx(i)}"></label>
      <div id="finderBody"></div>`, { type: 'finder', need: i, who: null, back: null });
    refreshFinder();
  }
  function noteSwap() {
    const c = sheetCtx, sp = sharedById(c.who);
    if (!sp) return;
    const days = [[c.need, 'cubre']];
    if (c.back !== null) days.push([c.back, 'cubro']);
    if (days.some(([i]) => swapOf(i))) { toast('Ese día ya tiene un cambio anotado.'); return; }
    for (const [i, dir] of days) state.swaps[keyOfIdx(i)] = { name: sp.name, dir, settled: false };
    save(); closeSheet(); render();
    toast(`Cambio con ${sp.name} anotado`, { label: 'Deshacer', fn: () => { for (const [i] of days) delete state.swaps[keyOfIdx(i)]; save(); render(); } });
  }

  /* ================= 2.1.1 · Planificador de vacaciones ================= */

  const planCats = () => state.special.cats.filter((c) => linkedTag(c));
  /** Calcula el plan marcando los días de forma provisional y dejándolo todo como estaba. */
  function planCompute(cat, a, b) {
    const tag = linkedTag(cat);
    const mark = [];
    for (let i = a; i <= b; i++) if (cat.rule.mode === 'natural' || isPatternWork(i)) mark.push(i);
    const years = [];
    for (let y = partsOf(a).y - 1; y <= partsOf(b).y; y++) years.push(y);
    const before = years.map((y) => catUsage(cat, y).used);
    const prev = mark.map((i) => state.overrides[keyOfIdx(i)]);
    let res;
    try {
      for (const i of mark) state.overrides[keyOfIdx(i)] = [tag.id];
      const spent = years.map((y, k) => { const u = catUsage(cat, y); return { y, cost: u.used - before[k], left: u.left }; });
      let s = a, e = b;
      while (s > a - 60 && isOffDay(s - 1)) s--;
      while (e < b + 60 && isOffDay(e + 1)) e++;
      const mates = state.shared.map((sp) => {
        let n = 0;
        for (let i = s; i <= e; i++) if (sharedOffDay(sp, i)) n++;
        return { name: sp.name, n };
      });
      const used = spent.filter((x) => x.cost !== 0);
      res = { y0: partsOf(a).y, mark, spent: used.length ? used : spent.filter((x) => x.y === partsOf(a).y), from: s, to: e, mates, turns: cat.rule.mode === 'turnos' && mark.length ? periodTurns(mark, cat.rule) : null };
    } finally {
      mark.forEach((i, k) => { const key = keyOfIdx(i); if (prev[k] === undefined) delete state.overrides[key]; else state.overrides[key] = prev[k]; });
    }
    return res;
  }
  function planHTML() {
    const c = sheetCtx, cat = catById(c.cat), tag = linkedTag(cat);
    const first = monthStartIdx(c.y, c.m), next = monthStartIdx(c.y, c.m + 1);
    const a = c.a, b = c.b === null ? c.a : c.b;
    let cells = WD_INIT.map((d) => `<div class="cal-h">${d}</div>`).join('');
    for (let k = 0; k < partsOf(first).wd; k++) cells += '<div></div>';
    for (let i = first; i < next; i++) {
      const sel = a !== null && i >= a && i <= b;
      const shown = sel && (cat.rule.mode === 'natural' || isPatternWork(i)) ? [tag] : tagsFor(i);
      cells += `<button class="plan-day${sel ? ' sel' : ''}${holidayOf(i) ? ' is-hol' : ''}" data-action="plan-day" data-idx="${i}" aria-pressed="${sel}" aria-label="${esc(fmtLongDate(i))}"><span class="num">${partsOf(i).d}</span>${chips(shown)}</button>`;
    }
    let summary = '<p class="hint">Toca el primer día y luego el último.</p>';
    if (a !== null) {
      const r = planCompute(cat, a, b);
      const short = (i) => fmtShort(i);
      summary = `<div class="panel plan-sum">
        <div class="count-row"><span>Elegido</span><b>${esc(a === b ? short(a) : `${short(a)} – ${short(b)}`)}</b></div>
        ${r.turns ? `<div class="count-row"><span>Son</span><b>${[r.turns.full && `${r.turns.full} ${r.turns.full === 1 ? 'turno' : 'turnos'}`, r.turns.loose && `${r.turns.loose} ${r.turns.loose === 1 ? 'día suelto' : 'días sueltos'}`].filter(Boolean).join(' y ')}</b></div>` : ''}
        ${r.spent.map((s) => `<div class="count-row"><span>Gastas${r.spent.length > 1 || s.y !== r.y0 ? ` de ${s.y}` : ''}</span><b class="num${s.left < 0 ? ' over' : ''}">${fmtDays(s.cost)} · te ${s.left < 0 ? `pasas en ${fmtDays(-s.left)}` : `quedan ${fmtDays(s.left)} de ${cat.total}`}</b></div>`).join('')}
        <div class="count-row"><span>Libras seguidos<br><small class="muted">${esc(short(r.from))} – ${esc(short(r.to))}</small></span><b class="num">${r.to - r.from + 1} ${r.to === r.from ? 'día' : 'días'}</b></div>
        ${r.mates.map((m) => `<div class="count-row"><span>${esc(m.name)} libra contigo</span><b class="num">${m.n} ${m.n === 1 ? 'día' : 'días'}</b></div>`).join('')}
      </div>
      <div class="btn-row"><button class="btn btn-primary" data-action="plan-apply">Marcar en el calendario</button><button class="btn btn-ghost" data-action="plan-clear">Borrar selección</button></div>`;
    }
    return `
      <div class="row-between plan-head">
        <button class="btn btn-icon" data-action="plan-month" data-n="-1" aria-label="Mes anterior">${ARROW_L}</button>
        <b>${esc(cap(MONTHS[c.m]))} <span class="num">${c.y}</span></b>
        <button class="btn btn-icon" data-action="plan-month" data-n="1" aria-label="Mes siguiente">${ARROW_R}</button>
      </div>
      <div class="cal plan-cal">${cells}</div>
      ${summary}`;
  }
  function refreshPlan() { $('#planBody').innerHTML = planHTML(); }
  function openPlanSheet() {
    const cats = planCats();
    if (!cats.length) {
      openSheet(`<h2 class="sheet-title" id="sheetTitle">Planificar vacaciones</h2>
        <p class="hint">Activa «Asociar con el calendario» en Días y crea una etiqueta con el mismo nombre que la categoría (por ejemplo, «Vacaciones»).</p>
        <div class="btn-row"><button class="btn btn-ghost" data-action="close-sheet">Cerrar</button></div>`, { type: 'info' });
      return;
    }
    const p = partsOf(todayIdx());
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Planificar vacaciones</h2>
      <label class="field"><span>Qué vas a gastar</span><select class="input" id="planCat">${cats.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
      <div id="planBody"></div>`, { type: 'plan', cat: cats[0].id, y: p.y, m: p.m, a: null, b: null });
    refreshPlan();
  }
  function planPick(i) {
    const c = sheetCtx;
    if (c.a === null || c.b !== null || i < c.a) { c.a = i; c.b = null; }
    else if (i - c.a > 90) { toast('Como mucho, 90 días seguidos.'); return; }
    else c.b = i;
    refreshPlan();
  }
  function planApply() {
    const c = sheetCtx, cat = catById(c.cat), tag = linkedTag(cat);
    if (c.a === null) return;
    const { mark } = planCompute(cat, c.a, c.b === null ? c.a : c.b);
    if (!mark.length) { toast('En esas fechas ya libras: no hay nada que marcar.'); return; }
    const prev = {};
    for (const i of mark) {
      const k = keyOfIdx(i);
      prev[k] = state.overrides[k];
      setKey(state.overrides, k, sameIds([tag.id], patternIds(i)) ? undefined : [tag.id]);
    }
    save(); closeSheet(); render();
    toast(`${mark.length} ${mark.length === 1 ? 'día marcado' : 'días marcados'}`, {
      label: 'Deshacer', fn: () => { for (const [k, v] of Object.entries(prev)) setKey(state.overrides, k, v); save(); render(); }
    });
  }

  /* Acciones de las cuatro funciones. Devuelve true si la acción era suya. */
  function featureAction(a, el) {
    const c = sheetCtx, is = (type) => !!c && c.type === type;
    const idx = Number(el.dataset.idx), id = el.dataset.id;
    switch (a) {
      case 'tpl-apply': applyTemplate(id); break;
      case 'period-new': openPeriodSheet(null); break;
      case 'period-edit': openPeriodSheet(id); break;
      case 'period-tpl': if (is('period')) {
        const from = $('#periodForm').from.value;
        const cyc = templateCycle(id, isValidKey(from) ? from : todayKey());
        if (!cyc) { $('#periodError').textContent = 'Faltan etiquetas (M, T, N, G o L) para esa plantilla.'; break; }
        c.draft.cycle = cyc; c.tpl = id; $('#periodCycle').innerHTML = periodCycleHTML(c.draft);
      } break;
      case 'period-add': if (is('period') && c.draft.cycle.length < 366) { c.draft.cycle.push([id]); c.tpl = null; $('#periodCycle').innerHTML = periodCycleHTML(c.draft); } break;
      case 'period-remove': if (is('period')) { c.draft.cycle.splice(Number(el.dataset.pos), 1); c.tpl = null; $('#periodCycle').innerHTML = periodCycleHTML(c.draft); } break;
      case 'period-delete': if (is('period')) replacePeriods(state.pattern.periods.filter((x) => x.id !== c.draft.id), 'Turno borrado'); break;
      case 'search-open': openSearchSheet(); break;
      case 'search-scope': if (is('search')) { c.scope = id; refreshSearch(); } break;
      case 'search-year': if (is('search')) { c.year += Number(el.dataset.n); refreshSearch(); } break;
      case 'finder-open': openFinderSheet(el.dataset.idx === undefined ? null : idx); break;
      case 'finder-who': if (is('finder')) { c.who = c.who === id ? null : id; c.back = null; refreshFinder(); } break;
      case 'finder-back': if (is('finder')) { c.back = c.back === idx ? null : idx; refreshFinder(); } break;
      case 'finder-copy': if (is('finder')) {
        const box = $('#finderMsg');
        const done = () => toast('Mensaje copiado');
        const manual = () => { box.focus(); box.select(); toast('Mantén pulsado el texto para copiarlo'); };
        if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(done, manual); else manual();
      } break;
      case 'finder-send': if (is('finder') && navigator.share) navigator.share({ text: $('#finderMsg').value }).catch(() => {}); break;
      case 'finder-note': if (is('finder')) noteSwap(); break;
      case 'plan-open': openPlanSheet(); break;
      case 'plan-month': if (is('plan')) { const n = monthAdd(c.y, c.m, Number(el.dataset.n)); c.y = n.y; c.m = n.m; refreshPlan(); } break;
      case 'plan-day': if (is('plan')) planPick(idx); break;
      case 'plan-clear': if (is('plan')) { c.a = c.b = null; refreshPlan(); } break;
      case 'plan-apply': if (is('plan')) planApply(); break;
      default: return false;
    }
    return true;
  }
  function featureInput(t) {
    const c = sheetCtx;
    if (!c) return;
    if (t.id === 'searchQ' && c.type === 'search') { c.q = t.value; $('#searchOut').innerHTML = searchResultsHTML(); }
    else if (t.id === 'finderDate' && c.type === 'finder' && isValidKey(t.value)) { c.need = idxOf(t.value); c.who = null; c.back = null; refreshFinder(); }
    else if (t.id === 'planCat' && c.type === 'plan') { c.cat = t.value; refreshPlan(); }
    else if (c.type === 'person' && t.name === 'start' && c.tpl === 'oficina' && isValidKey(t.value)) { c.draft.pattern.cycle = templateCycle('oficina', t.value, c.draft.tags) || c.draft.pattern.cycle; $('#personCycle').innerHTML = personCycleHTML(c.draft); }
    else if (c.type === 'period' && t.name === 'from' && c.tpl === 'oficina' && isValidKey(t.value)) { c.draft.cycle = templateCycle('oficina', t.value) || c.draft.cycle; $('#periodCycle').innerHTML = periodCycleHTML(c.draft); }
  }

  /* ================= Cifrado (copia y PIN) ================= */

  const enc = new TextEncoder(), dec = new TextDecoder();
  function b64(buf) {
    const bytes = new Uint8Array(buf);
    let s = '';
    for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
    return btoa(s);
  }
  function unb64(str) { const s = atob(str); const out = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) out[k] = s.charCodeAt(k); return out; }
  const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
  const canCrypt = () => !!(window.crypto && crypto.subtle);

  async function pbkdf2Bits(secret, salt, iterations) {
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  }
  async function aesKey(password, salt, iterations) {
    const bits = await pbkdf2Bits(password, salt, iterations);
    return crypto.subtle.importKey('raw', bits, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function encryptPayload(obj, password) {
    const salt = randomBytes(16), iv = randomBytes(12), iterations = 310000;
    const key = await aesKey(password, salt, iterations);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
    return { app: 'Tau', version: APP_VERSION, encrypted: true, exportedAt: obj.exportedAt,
             kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: b64(salt) }, cipher: { name: 'AES-GCM', iv: b64(iv) }, data: b64(ct) };
  }
  async function decryptPayload(p, password) {
    const it = Math.min(2000000, Math.max(100000, Number(p.kdf && p.kdf.iterations) || 310000));
    const key = await aesKey(password, unb64(p.kdf.salt), it);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p.cipher.iv) }, key, unb64(p.data));
    return JSON.parse(dec.decode(pt));
  }

  /* ================= PIN: cifra los datos guardados, no solo la pantalla ================= */

  let claveCripto = null; // clave AES-GCM derivada del PIN, solo en memoria mientras la app está desbloqueada
  const ITER_PIN = 600000; // vueltas de PBKDF2 (recomendación OWASP para SHA-256; igual que en la copia de seguridad)

  async function derivarClavePin(pin, salt, iteraciones = ITER_PIN) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iteraciones }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function cifrarEstado(obj, key) {
    const iv = randomBytes(12); // nuevo en cada guardado: repetir un IV con la misma clave rompe AES-GCM
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
    return { iv: b64(iv), data: b64(ct) };
  }
  async function descifrarEstado(paquete, key) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(paquete.iv) }, key, unb64(paquete.data));
    return JSON.parse(dec.decode(pt));
  }
  function loadSec() {
    try {
      const s = JSON.parse(localStorage.getItem(SEC_KEY));
      return s && s.salt && s.iter ? s : null;
    } catch (e) { return null; }
  }
  /** Prueba un PIN contra los datos cifrados guardados. Si acierta, devuelve la clave y los datos ya en claro. */
  async function unlockWithPin(pin) {
    const sec = loadSec();
    if (!sec) return null;
    if (sec.hash) return migrarPinAntiguo(pin, sec);
    try {
      const key = await derivarClavePin(pin, unb64(sec.salt), sec.iter);
      const raw = localStorage.getItem(STORE_ENC_KEY);
      if (!raw) return null;
      const datos = normalize(await descifrarEstado(JSON.parse(raw), key));
      return datos ? { key, data: datos } : null;
    } catch (e) { return null; } // PIN incorrecto o datos dañados: el descifrado falla (autenticación de AES-GCM)
  }
  /** PIN de la 1.3 o la 1.4: solo se guardaba su huella y los datos estaban en claro. Si el PIN es
      correcto, los datos se cifran con él y se guarda el formato nuevo. El texto en claro se borra
      lo último, así que un corte a medias no pierde nada. */
  async function migrarPinAntiguo(pin, sec) {
    try {
      const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(sec.salt), iterations: sec.iter }, base, 256);
      if (b64(new Uint8Array(bits)) !== sec.hash) return null;
      const datos = loadPlain();
      const salt = randomBytes(16);
      const key = await derivarClavePin(pin, salt, ITER_PIN);
      localStorage.setItem(STORE_ENC_KEY, JSON.stringify(await cifrarEstado(datos, key)));
      localStorage.setItem(SEC_KEY, JSON.stringify({ salt: b64(salt), iter: ITER_PIN, len: sec.len || pin.length, lockAfter: sec.lockAfter || 0 }));
      localStorage.removeItem(STORE_KEY);
      return { key, data: datos };
    } catch (e) { return null; }
  }
  async function checkPin(pin) { return !!(await unlockWithPin(pin)); }

  let lock = { on: false, entry: '', fails: 0, until: 0 };
  let hiddenAt = null;
  function showLock() {
    const sec = loadSec();
    if (!sec) { unlock(); return; }
    lock.on = true; lock.entry = '';
    closeSheet(); closeFocus();
    // Se descarta de la memoria todo lo que hubiera cargado: hasta que no se introduzca
    // el PIN correcto, no hay datos reales ni en `state` ni en la pantalla.
    state = defaultState(); claveCripto = null;
    document.querySelectorAll('#main .view').forEach((v) => { v.innerHTML = ''; });
    $('#printArea').innerHTML = '';
    document.documentElement.classList.add('locked');
    $('#lock').hidden = false;
    renderLock();
  }
  function unlock() {
    lock.on = false; lock.entry = ''; lock.fails = 0;
    $('#lock').hidden = true;
    document.documentElement.classList.remove('locked');
  }
  function renderLock(msg) {
    const sec = loadSec();
    const len = sec && sec.len ? sec.len : 6;
    const wait = Math.max(0, Math.ceil((lock.until - Date.now()) / 1000));
    const dots = Array.from({ length: len }, (_, k) => `<i class="${k < lock.entry.length ? 'on' : ''}"></i>`).join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((d) => d === '' ? '<span></span>'
      : d === 'del' ? '<button class="key" data-action="pin-del" aria-label="Borrar">⌫</button>'
      : `<button class="key num" data-action="pin-digit" data-d="${d}">${d}</button>`).join('');
    $('#lock').innerHTML = `<div class="lock-inner">
      <div class="lock-tau" aria-hidden="true">τ</div>
      <h2 class="lock-title">Introduce tu PIN</h2>
      <div class="pin-dots" aria-label="${lock.entry.length} de ${len} cifras">${dots}</div>
      <p class="lock-msg" role="alert">${wait ? `Demasiados intentos. Espera ${wait} s.` : esc(msg || '')}</p>
      <div class="keypad">${keys}</div>
      <button class="btn btn-ghost lock-forgot" data-action="pin-forgot">He olvidado el PIN</button>
    </div>`;
  }
  async function pinDigit(d) {
    const sec = loadSec();
    if (!sec || Date.now() < lock.until) { renderLock(); return; }
    if (lock.entry.length >= sec.len) return;
    lock.entry += d;
    renderLock();
    if (lock.entry.length === sec.len) {
      const resultado = await unlockWithPin(lock.entry);
      if (resultado) {
        state = resultado.data; claveCripto = resultado.key;
        unlock();
        if (bootPending) bootUnlocked(); else render();
        return;
      }
      lock.fails++;
      lock.entry = '';
      if (lock.fails % 5 === 0) {
        lock.until = Date.now() + 30000;
        const tick = setInterval(() => { if (!lock.on || Date.now() >= lock.until) clearInterval(tick); if (lock.on) renderLock(); }, 1000);
      }
      renderLock('PIN incorrecto');
      const el = $('.pin-dots');
      if (el && !reducedMotion()) el.classList.add('shake');
    }
  }

  function openPinSheet() {
    const sec = loadSec();
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${sec ? 'Cambiar el PIN' : 'Activar PIN'}</h2>
      <form id="pinForm" novalidate>
        ${sec ? '<label class="field"><span>PIN actual</span><input class="input num" name="old" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>' : ''}
        <label class="field"><span>PIN nuevo (6 cifras)</span><input class="input num" name="pin" type="password" inputmode="numeric" minlength="6" maxlength="6" autocomplete="off"></label>
        <label class="field"><span>Repite el PIN</span><input class="input num" name="pin2" type="password" inputmode="numeric" minlength="6" maxlength="6" autocomplete="off"></label>
        <label class="field"><span>Bloquear</span><select class="input" name="after">
          <option value="0" ${!sec || sec.lockAfter === 0 ? 'selected' : ''}>Cada vez que salgo de la app</option>
          <option value="60" ${sec && sec.lockAfter === 60 ? 'selected' : ''}>Tras 1 minuto fuera</option>
          <option value="300" ${sec && sec.lockAfter === 300 ? 'selected' : ''}>Tras 5 minutos fuera</option>
        </select></label>
        <p class="error" id="pinError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-primary">Guardar</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button></div>
      </form>`, { type: 'pin' });
  }
  async function savePin(form) {
    const err = $('#pinError');
    if (!canCrypt()) { err.textContent = 'Este navegador no permite el PIN (hace falta abrir la app desde https).'; return; }
    const sec = loadSec();
    if (sec && !(await checkPin(form.old.value))) { err.textContent = 'El PIN actual no es correcto.'; return; }
    const pin = form.pin.value;
    if (!/^\d{6}$/.test(pin)) { err.textContent = 'El PIN debe tener 6 cifras.'; return; }
    if (pin !== form.pin2.value) { err.textContent = 'Los dos PIN no coinciden.'; return; }
    const salt = randomBytes(16);
    const key = await derivarClavePin(pin, salt, ITER_PIN);
    try {
      // Se cifran ya los datos actuales con la clave nueva antes de activar el PIN: nunca queda
      // un momento en que el PIN esté puesto pero los datos sigan en claro en el disco.
      const paquete = await cifrarEstado(state, key);
      localStorage.setItem(STORE_ENC_KEY, JSON.stringify(paquete));
      localStorage.setItem(SEC_KEY, JSON.stringify({ salt: b64(salt), iter: ITER_PIN, len: 6, lockAfter: Number(form.after.value) || 0 }));
      localStorage.removeItem(STORE_KEY);
      claveCripto = key;
    } catch (e) { err.textContent = 'No se ha podido activar el cifrado en este dispositivo.'; return; }
    closeSheet(); render(); toast('PIN guardado');
  }
  function openPinOffSheet() {
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Quitar el PIN</h2>
      <form id="pinOffForm" novalidate>
        <label class="field"><span>PIN actual</span><input class="input num" name="old" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>
        <p class="error" id="pinError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-danger">Quitar el PIN</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button></div>
      </form>`, { type: 'pinoff' });
  }

  /* ================= Copia de seguridad y turnos compartidos ================= */

  const fmtWhen = (iso) => new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  async function deliverFile(obj, name, title) {
    const json = JSON.stringify(obj, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse && navigator.canShare) {
      try {
        const file = new File([blob], name, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); return true; }
      } catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  }

  function openExportSheet() {
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Exportar copia</h2>
      <form id="exportForm" novalidate>
        <label class="switch"><span>Cifrar con contraseña</span><input type="checkbox" name="crypt" ${canCrypt() ? '' : 'disabled'}></label>
        <div id="cryptFields" hidden>
          <label class="field"><span>Contraseña (mínimo 8 caracteres)</span><input class="input" name="pass" type="password" autocomplete="new-password"></label>
          <label class="field"><span>Repite la contraseña</span><input class="input" name="pass2" type="password" autocomplete="new-password"></label>
          <p class="warn-hint">Si olvidas la contraseña, la copia no se podrá abrir. Nadie puede recuperarla.</p>
        </div>
        <p class="hint">Sin cifrar, cualquiera que tenga el archivo puede leer tu calendario y tus notas.</p>
        <p class="error" id="exportError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-primary">Exportar</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button></div>
      </form>`, { type: 'export' });
  }
  async function exportBackup(form) {
    const crypt = form.crypt.checked;
    if (crypt) {
      if (form.pass.value.length < 8) { $('#exportError').textContent = 'La contraseña debe tener al menos 8 caracteres.'; return; }
      if (form.pass.value !== form.pass2.value) { $('#exportError').textContent = 'Las contraseñas no coinciden.'; return; }
    }
    const now = new Date();
    const snapshot = Object.assign({}, state, { lastBackup: now.toISOString() });
    let payload = { app: 'Tau', version: APP_VERSION, schema: SCHEMA, exportedAt: now.toISOString(), data: snapshot };
    if (crypt) payload = await encryptPayload(payload, form.pass.value);
    closeSheet();
    const ok = await deliverFile(payload, `tau-copia-${todayKey()}${crypt ? '-cifrada' : ''}.json`, 'Copia de Tau');
    if (!ok) return;
    state.lastBackup = now.toISOString();
    state.backupSnooze = null;
    save(); render();
    toast(crypt ? 'Copia cifrada exportada' : 'Copia exportada');
  }

  function openShareSheet() {
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">Exportar «${esc(state.profile.name)}»</h2>
      <form id="shareForm" novalidate>
        <label class="field"><span>Tu nombre (lo verá quien lo reciba)</span><input class="input" name="name" maxlength="24" value="${esc(state.appearance.name)}" placeholder="Álvaro" autocomplete="off"></label>
        <label class="switch"><span>Incluir los cambios de día (vacaciones, permisos…)</span><input type="checkbox" name="ov" checked></label>
        <p class="hint">Se comparte un archivo con tus etiquetas y tu turno fijo. No incluye notas, horas extra, cambios con compañeros ni coche.</p>
        <p class="error" id="shareError" role="alert"></p>
        <div class="btn-row"><button type="submit" class="btn btn-primary">Exportar</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button></div>
      </form>`, { type: 'share' });
  }
  async function shareTurno(form) {
    const name = form.name.value.trim().slice(0, 24);
    if (!name) { $('#shareError').textContent = 'Escribe tu nombre.'; return; }
    save(); // deja guardado el identificador del turno, para que quien lo reciba pueda actualizarlo
    const payload = { app: 'Tau', kind: 'turno', version: APP_VERSION, name, origin: state.profile.id, exportedAt: new Date().toISOString(),
      tags: state.tags.map((t) => ({ id: t.id, name: t.name, abbr: t.abbr, color: t.color, start: t.start, end: t.end, icon: t.icon })),
      pattern: state.pattern, overrides: form.ov.checked ? state.overrides : {} };
    closeSheet();
    const file = `tau-turno-${normName(name).replace(/[^a-z0-9]+/g, '-') || 'turno'}.json`;
    if (await deliverFile(payload, file, `Turno de ${name}`)) toast('Turno listo para enviar');
  }

  async function importFile(file) {
    const fail = (t) => confirmDialog({ title: 'No se puede importar', text: t || 'El archivo no es una copia ni un turno de Tau.', ok: 'Entendido', alertOnly: true });
    let parsed;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('size');
      parsed = JSON.parse(await file.text());
    } catch (e) { await fail(); return; }
    if (isObj(parsed) && parsed.app === 'Tau' && parsed.encrypted) {
      if (!canCrypt()) { await fail('Este navegador no puede abrir copias cifradas.'); return; }
      openSheet(`
        <h2 class="sheet-title" id="sheetTitle">Copia cifrada</h2>
        <form id="decryptForm" novalidate>
          <label class="field"><span>Contraseña de la copia</span><input class="input" name="pass" type="password" autocomplete="current-password"></label>
          <p class="error" id="decryptError" role="alert"></p>
          <div class="btn-row"><button type="submit" class="btn btn-primary">Abrir</button><button type="button" class="btn btn-ghost" data-action="close-sheet">Cancelar</button></div>
        </form>`, { type: 'decrypt', parsed });
      return;
    }
    await routeImport(parsed);
  }
  async function importBackupData(parsed) {
    const raw = parsed && parsed.app === 'Tau' && parsed.data ? parsed.data : parsed;
    const data = normalize(raw);
    if (!data) { await confirmDialog({ title: 'No se puede importar', text: 'El archivo no es una copia de Tau válida.', ok: 'Entendido', alertOnly: true }); return; }
    const when = parsed.exportedAt && !isNaN(Date.parse(parsed.exportedAt)) ? fmtWhen(parsed.exportedAt) : 'fecha desconocida';
    const nOv = Object.keys(data.overrides).length, nNotes = Object.keys(data.notes).length;
    const ok = await confirmDialog({
      title: '¿Sustituir los datos actuales?',
      text: `La copia (${when}) contiene ${data.tags.length} etiquetas, un ciclo de ${data.pattern.cycle.length} días, ${nOv} ${nOv === 1 ? 'día cambiado' : 'días cambiados'} y ${nNotes} ${nNotes === 1 ? 'nota' : 'notas'}.\n\nSi es el turno de otra persona, cancela y añádelo en Ajustes → Turno → Otra persona. Al importarla aquí se sustituirán todos los datos actuales de este dispositivo (el PIN se mantiene). Esta acción no se puede deshacer.`,
      ok: 'Importar', danger: true
    });
    if (!ok) return;
    if (!data.lastBackup && parsed.exportedAt && !isNaN(Date.parse(parsed.exportedAt))) data.lastBackup = parsed.exportedAt;
    data.appearance.onboarded = true;
    state = data;
    save(); render();
    toast('Copia importada');
  }

  /* ================= Imprimir el mes ================= */

  function printMonth() {
    const { y, m } = monthView;
    const first = monthStartIdx(y, m), next = monthStartIdx(y, m + 1);
    const st = monthStats(y, m);
    let cells = WD_INIT.map((d) => `<th>${d}</th>`).join('');
    let row = '', rows = '';
    for (let k = 0; k < partsOf(first).wd; k++) row += '<td class="pe"></td>';
    for (let i = first; i < next; i++) {
      const tags = tagsFor(i), hol = holidayOf(i), note = noteOf(i), ex = extraOf(i);
      row += `<td${hol ? ' class="ph"' : ''}><div class="pd">${partsOf(i).d}${hol ? ` <span>${esc(hol)}</span>` : ''}</div>
        ${tags.map((t) => `<div class="pt"><b style="background:${t.color};color:${inkOn(t.color)}">${esc(t.abbr)}</b> ${esc(t.name)}${hasSchedule(t) ? `<br><small>${t.start}–${t.end}</small>` : ''}</div>`).join('')}
        ${ex ? `<div class="px">+${esc(fmtDur(ex))} extra</div>` : ''}${note ? `<div class="pn">${esc(note.length > 70 ? note.slice(0, 68) + '…' : note)}</div>` : ''}</td>`;
      if (partsOf(i).wd === 6) { rows += `<tr>${row}</tr>`; row = ''; }
    }
    if (row) rows += `<tr>${row}${'<td class="pe"></td>'.repeat(7 - (partsOf(next - 1).wd + 1))}</tr>`;
    const legend = state.tags.map((t) => `<span><b style="background:${t.color};color:${inkOn(t.color)}">${esc(t.abbr)}</b> ${esc(t.name)} · ${esc(scheduleText(t))}</span>`).join('');
    $('#printArea').innerHTML = `
      <div class="p-head"><div><div class="p-k">Tau · cuadrante personal</div><h1>${cap(MONTHS[m])} ${y}</h1></div><div class="p-n">${esc(state.appearance.name)}</div></div>
      <table class="p-cal"><thead><tr>${cells}</tr></thead><tbody>${rows}</tbody></table>
      <div class="p-stats">Previstas: <b>${esc(fmtDur(st.total))}</b> · Horas extra: <b>${esc(fmtDur(st.extra))}</b> · Noches: <b>${st.nights}</b> · Horas nocturnas: <b>${esc(fmtDur(st.nightMin))}</b> · Festivos trabajados: <b>${st.holWorked}</b> · Sábados y domingos: <b>${st.sat} · ${st.sun}</b></div>
      <div class="p-legend">${legend}</div>
      <div class="p-foot">Documento personal y orientativo generado con Tau. No es un cuadrante oficial.</div>`;
    document.title = `Tau ${cap(MONTHS[m])} ${y}`;
    setTimeout(() => { window.print(); document.title = 'Tau'; }, 50);
  }

  /* ================= Bienvenida ================= */

  let welcome = { step: 0, card: null };
  /* ================= 2.0 · Tarjeta de novedades tras actualizar ================= */
  // Solo guarda qué versión has visto (no son datos tuyos), por eso va aparte y sin cifrar.
  const NEWS_KEY = 'tau.novedades';
  const NOVEDADES = [
    ['maleta', 'Prórroga de vacaciones', 'Si tus días de un año se pueden gastar hasta una fecha del siguiente, ponla en la categoría (Días): lo que pidas antes gasta primero los del año anterior.'],
    ['casa', 'Tu turno y el de otras personas, separados', 'Crea o importa los turnos que quieras de tu pareja, familia o amigos: el tuyo no se toca. En Ajustes → Turno.'],
    ['libro', 'Comparar en Mes', 'Elige con quién, encima del calendario. Tú en grande, la otra persona en pequeño.'],
    ['maleta', 'Los días se cuentan por turnos', 'Di cuánto gastas si te vas 1, 2 o 3 turnos en cada categoría. En Días.'],
    ['escudo', 'Buscador de cambios', 'Quién libra el día que necesitas y el mensaje ya escrito. En Días, o tocando un día de trabajo.'],
    ['maleta', 'Planificador de vacaciones', 'Elige las fechas y mira lo que gastas y cuántos días seguidos libras. En Días.'],
    ['libro', 'Buscar', 'Notas, jornadas y fechas, con la lupa de arriba.'],
    ['reloj', 'Turnos fijos por fechas y plantillas', 'En Ajustes → Turno.'],
    ['estrella', 'Colorear etiquetas, arreglado', 'Ahora usa la colección que tienes abierta.'],
    ['casa', 'Tarjetas y fondos nuevos', 'Ocho colecciones sobrias y tres fondos, en Ajustes → Apariencia.'],
  ];
  function marcarNovedadesVistas() { try { localStorage.setItem(NEWS_KEY, APP_VERSION); } catch (e) { /* sin espacio: se volverá a enseñar */ } }
  function maybeNews() {
    if (!state.appearance.onboarded) return;
    let visto = null;
    try { visto = localStorage.getItem(NEWS_KEY); } catch (e) { /* sin acceso: no se enseña */ return; }
    if (visto === APP_VERSION) return;
    let box = $('#news');
    if (!box) { box = document.createElement('div'); box.id = 'news'; box.className = 'welcome news'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'newsTitle'); document.body.appendChild(box); }
    const [mayor, ...resto] = APP_VERSION.split('.');
    box.innerHTML = `<div class="welcome-panel">
      <div class="news-card">${cardHTML(todayIdx())}<div class="news-ver"><span class="kicker">Actualización instalada</span><b class="num">${esc(mayor)}<small>.${esc(resto.join('.') || '0')}</small></b></div></div>
      <h2 id="newsTitle">Lo nuevo en Tau ${esc(APP_VERSION)}</h2>
      <p>Tus datos siguen igual y solo en este dispositivo. Esto es lo que ha cambiado:</p>
      <ul class="news-list">${NOVEDADES.map(([ic, t, d]) => `<li><span class="news-ico">${iconSVG(ic)}</span><span><b>${esc(t)}</b><span>${esc(d)}</span></span></li>`).join('')}</ul>
      <div class="news-foot"><button class="btn btn-primary" data-action="news-ok">Entendido</button></div>
    </div>`;
    box.hidden = false;
    setTimeout(() => { const b = box.querySelector('[data-action="news-ok"]'); if (b) b.focus({ preventScroll: true }); }, 250);
  }
  function closeNews() {
    marcarNovedadesVistas();
    const box = $('#news');
    if (!box) return;
    if (reducedMotion()) { box.hidden = true; return; }
    box.classList.add('saliendo');
    setTimeout(() => { box.hidden = true; box.classList.remove('saliendo'); }, 240);
  }

  function maybeWelcome() {
    if (state.appearance.onboarded) return;
    welcome = { step: 0, card: state.appearance.card };
    $('#welcome').hidden = false;
    renderWelcome();
  }
  function renderWelcome() {
    const s = welcome.step;
    const dots = [0, 1, 2].map((k) => `<i class="${k === s ? 'on' : ''}"></i>`).join('');
    let body = '';
    if (s === 0) {
      body = `<div class="wel-tau" aria-hidden="true">τ</div>
        <h2>Bienvenido a Tau</h2>
        <p>Tu calendario de turnos, privado: todo se guarda solo en este móvil, sin cuentas ni servidores.</p>
        <label class="field"><span>¿Qué nombre ponemos en tu tarjeta?</span><input class="input" id="welName" maxlength="28" placeholder="Á. García" autocomplete="off" value="${esc(state.appearance.name)}"></label>`;
    } else if (s === 1) {
      body = `<h2>Tu turno fijo</h2>
        <p>Es la secuencia que se repite (por ejemplo, dos mañanas, dos tardes, dos noches y cuatro libres). Podrás cambiarla en Ajustes → Turno.</p>
        <button class="opt" data-action="wel-example" aria-pressed="${state.pattern.cycle.length > 0}"><b>Usar M M T T N N L L L L</b><span>Ciclo de 10 días. Podrás ajustar horarios y etiquetas.</span></button>
        <label class="field"><span>Primer día del ciclo</span><input class="input" type="date" id="welStart" value="${esc(state.pattern.start)}"></label>
        <p class="hint">Si tu turno es otro, pulsa Siguiente y configúralo después.</p>`;
    } else {
      body = `<h2>Elige tu tarjeta</h2>
        <div class="wel-preview">${cardHTML(todayIdx(), { card: welcome.card })}</div>
        <p class="hint">Hay 4 colecciones más en Ajustes → Apariencia.</p>
        <div class="wel-colors">${CARD_COLORS.filter((c) => GRUPOS_BASE.includes(c.group)).map((c) => `<button data-action="wel-card" data-id="${c.id}" aria-pressed="${welcome.card === c.id}" aria-label="${esc(c.name)}" style="background:${c.muestra}"></button>`).join('')}</div>
        <p class="hint">Puedes activar un PIN y cambiar el tema en Ajustes.</p>`;
    }
    $('#welcomeBody').innerHTML = `${body}
      <div class="wel-foot"><div class="wel-dots">${dots}</div>
        <div class="nav-btns">${s > 0 ? '<button class="btn btn-ghost" data-action="wel-back">Atrás</button>' : '<button class="btn btn-ghost" data-action="wel-finish">Saltar</button>'}
        ${s < 2 ? '<button class="btn btn-primary" data-action="wel-next">Siguiente</button>' : '<button class="btn btn-primary" data-action="wel-finish">Empezar</button>'}</div></div>`;
  }
  function welcomeCollect() {
    const n = $('#welName'); if (n) state.appearance.name = n.value.slice(0, 28);
    const st = $('#welStart'); if (st && isValidKey(st.value)) state.pattern.start = st.value;
  }

  /* ================= Eventos ================= */

  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const idx = el.dataset.idx !== undefined ? Number(el.dataset.idx) : null;
    const id = el.dataset.id;
    if (lock.on && !a.startsWith('pin-')) return;
    if (featureAction(a, el) || personAction(a, el)) return;
    switch (a) {
      case 'nav': closeSheet(); show(el.dataset.view); break;
      case 'goto-turno': turnoSub = 'mio'; ajustesTab = 'turno'; show('ajustes'); break;
      case 'ajustes-tab': ajustesTab = id; render(); break;
      case 'day': closeFocus(); openDaySheet(idx); break;
      case 'quick':
        if (sheetCtx && sheetCtx.type === 'day') saveDay(sheetCtx.idx, [id], dayExtrasFromForm(sheetCtx.idx));
        break;
      case 'pick': if (sheetCtx && sheetCtx.sel) togglePick(id); break;
      case 'day-save':
        if (sheetCtx && sheetCtx.type === 'day') {
          if (!sheetCtx.sel.length && patternIds(sheetCtx.idx).length) { $('#pickError').textContent = 'Elige al menos una jornada.'; break; }
          saveDay(sheetCtx.idx, sheetCtx.sel, dayExtrasFromForm(sheetCtx.idx));
        }
        break;
      case 'day-reset':
        if (sheetCtx && sheetCtx.type === 'day') saveDay(sheetCtx.idx, patternIds(sheetCtx.idx).slice(), dayExtrasFromForm(sheetCtx.idx));
        break;
      case 'close-sheet': closeSheet(); break;
      // 2.0 · Libramos juntos, cuenta atrás y novedades
      case 'set-coleccion': coleccionVista = id; render(); break;
      case 'juntos-con': juntosCon = id; render(); break;
      case 'juntos-mas': openJuntosSheet(); break;
      case 'cd-new': openCountdownSheet(null); break;
      case 'cd-edit': openCountdownSheet(id); break;
      case 'cd-del': {
        const prev = state.countdowns.slice();
        state.countdowns = state.countdowns.filter((c) => c.id !== id);
        save(); closeSheet(); render();
        toast('Fecha quitada', { label: 'Deshacer', fn: () => { state.countdowns = prev; save(); render(); } });
        break;
      }
      case 'news-ok': closeNews(); break;
      case 'focus-open': openFocus(); break;
      case 'focus-close': closeFocus(); break;

      case 'hoy-range': state.appearance.hoyRange = id === 'month' ? 'month' : 'week'; save(); render(); break;
      case 'mes-range': state.appearance.mesesVista = [1, 2, 3].includes(Number(el.dataset.n)) ? Number(el.dataset.n) : 1; save(); render(); break;
      case 'backup-snooze': state.backupSnooze = new Date().toISOString(); save(); render(); break;

      case 'month-prev': monthView = monthView.m === 0 ? { y: monthView.y - 1, m: 11 } : { y: monthView.y, m: monthView.m - 1 }; slideDir = 'r'; render(); break;
      case 'month-next': monthView = monthView.m === 11 ? { y: monthView.y + 1, m: 0 } : { y: monthView.y, m: monthView.m + 1 }; slideDir = 'l'; render(); break;
      case 'month-today': { const p = partsOf(todayIdx()); monthView = { y: p.y, m: p.m }; render(); break; }
      case 'goto-year': yearView = Number(el.dataset.y); show('ano'); break;
      case 'goto-month': monthView = { y: Number(el.dataset.y), m: Number(el.dataset.m) }; show('mes'); break;
      case 'year-prev': yearView--; slideDir = 'r'; render(); break;
      case 'year-next': yearView++; slideDir = 'l'; render(); break;
      case 'year-today': yearView = partsOf(todayIdx()).y; render(); break;
      case 'compare': state.appearance.compare = id || null; save(); render(); break;
      case 'fill-open': openFillSheet(); break;
      case 'fill-reset': if (sheetCtx && sheetCtx.type === 'fill') applyFill(true); break;
      case 'print-month': printMonth(); break;

      /* Días */
      case 'dias-prev': diasYear--; render(); break;
      case 'dias-next': diasYear++; render(); break;
      case 'cat-plus': case 'cat-minus': {
        const cat = catById(id);
        if (cat && linkedTag(cat)) {
          // Categoría asociada: el botón cambia el ajuste a mano, de medio en medio día.
          cat.adjust = cat.adjust || {};
          const v = Math.max(-366, Math.min(366, (cat.adjust[diasYear] || 0) + (a === 'cat-plus' ? 0.5 : -0.5)));
          if (v) cat.adjust[diasYear] = v; else delete cat.adjust[diasYear];
          save(); render();
          break;
        }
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
      case 'cat-turnos': openCatSheet(id, true); break;
      case 'cat-make-tag': {
        const cat = catById(id);
        if (!cat || state.tags.some((t) => normName(t.name) === normName(cat.name))) break;
        createCatTag(cat);
        save(); render(); toast(`Etiqueta «${cat.name}» creada`);
        break;
      }
      case 'hol-new': openHolSheet(); break;
      case 'hol-del': {
        const prev = state.holidays.custom.slice();
        state.holidays.custom = state.holidays.custom.filter((c) => c.id !== id);
        save(); render();
        toast('Festivo quitado', { label: 'Deshacer', fn: () => { state.holidays.custom = prev; save(); render(); } });
        break;
      }
      case 'swap-settle': {
        const k = el.dataset.key;
        if (!state.swaps[k]) break;
        state.swaps[k].settled = true;
        save(); render();
        toast('Cambio marcado como devuelto', { label: 'Deshacer', fn: () => { if (state.swaps[k]) state.swaps[k].settled = false; save(); render(); } });
        break;
      }

      /* Coche */
      case 'car-setup': openCarSetup(); break;
      case 'car-add-person': { const d = carFormDraft(); const names = carFormNames(); if (names.length < 8) names.push(''); openCarSetup(names, d); break; }
      case 'car-del-person': { const d = carFormDraft(); const names = carFormNames(); names.splice(Number(el.dataset.pos), 1); while (names.length < 2) names.push(''); openCarSetup(names, d); break; }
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
      case 'cycle-example': case 'wel-example': {
        const want = ['m', 'm', 't', 't', 'n', 'n', 'l', 'l', 'l', 'l'];
        const byAbbr = (ab) => state.tags.find((t) => t.abbr.toUpperCase() === ab);
        const cyc = want.map((w) => (tagById(w) || byAbbr(w.toUpperCase()) || {}).id).filter(Boolean);
        if (cyc.length !== want.length) { toast('Faltan las etiquetas M, T, N o L para el ejemplo.'); break; }
        if (a === 'wel-example') welcomeCollect();
        state.pattern.cycle = cyc.map((x) => [x]); save();
        if (a === 'wel-example') renderWelcome(); else render();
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
      case 'tag-icon': {
        const f = $('#tagForm');
        f.icon.value = el.dataset.icon;
        f.querySelectorAll('[data-action="tag-icon"]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
        break;
      }
      case 'colorize': colorizeTags(); break;
      case 'colorize-undo': undoColorize(); break;

      /* Apariencia y datos */
      case 'set-card': state.appearance.card = id; save(); render(); break;
      case 'update-now': applyUpdate(); break;
      case 'update-later': updateDismissed = true; $('#update').hidden = true; break;
      case 'update-check': checkUpdates(); break;
      case 'set-fondo': if (FONDOS.some((x) => x[0] === id)) { state.appearance.fondo = id; save(); applyTheme(); render(); } break;
      case 'set-texture': if (TEXTURES.some((x) => x.id === id)) { state.appearance.texture = id; save(); render(); } break;
      case 'set-theme': state.appearance.theme = THEMES.some((t) => t.id === id) ? id : 'dark'; save(); render(); break;
      case 'font-scale': state.appearance.fontScale = [1, 1.12, 1.25].includes(Number(id)) ? Number(id) : 1; save(); render(); break;
      case 'install':
        if (installPrompt) {
          installPrompt.prompt();
          try { await installPrompt.userChoice; } catch (err) { /* sin respuesta */ }
          installPrompt = null; render();
        }
        break;
      case 'export': openExportSheet(); break;
      case 'import': pickImport('todo'); break;
      case 'share-open': openShareSheet(); break;
      case 'shared-del': {
        const sp = sharedById(id);
        if (!sp) break;
        const ok = await confirmDialog({ title: `¿Quitar el turno de ${sp.name}?`, text: 'Solo se quita de este dispositivo. Tu turno no cambia.', ok: 'Quitar', danger: true });
        if (!ok) break;
        state.shared = state.shared.filter((s) => s.id !== id);
        if (state.appearance.compare === id) state.appearance.compare = null;
        save(); closeSheet(); render(); toast('Turno quitado');
        break;
      }
      case 'pin-setup': openPinSheet(); break;
      case 'pin-off': openPinOffSheet(); break;
      case 'pin-digit': pinDigit(el.dataset.d); break;
      case 'pin-del': lock.entry = lock.entry.slice(0, -1); renderLock(); break;
      case 'pin-forgot': {
        const ok = await confirmDialog({ title: '¿Borrar Tau para quitar el PIN?', text: 'Sin el PIN no se puede entrar. La única salida es borrar todos los datos de Tau de este dispositivo; después podrás importar tu última copia. Esta acción no se puede deshacer.', ok: 'Borrar todo', danger: true });
        if (ok) {
          localStorage.removeItem(SEC_KEY); localStorage.removeItem(STORE_ENC_KEY);
          state = defaultState(); claveCripto = null; save(); unlock(); show('hoy'); maybeWelcome(); toast('Datos borrados');
        }
        break;
      }
      case 'wipe': {
        const ok = await confirmDialog({
          title: '¿Borrar todos los datos?',
          text: 'Se borrarán las etiquetas, el turno fijo, los cambios de día, las notas, las horas extra, los días especiales, los festivos propios, el coche, los turnos recibidos, la apariencia y el PIN de este dispositivo. Si no tienes una copia exportada, no podrás recuperarlos.',
          ok: 'Borrar todo', danger: true
        });
        if (ok) {
          localStorage.removeItem(SEC_KEY); localStorage.removeItem(STORE_ENC_KEY);
          state = defaultState(); claveCripto = null; save(); render(); toast('Datos borrados'); maybeWelcome();
        }
        break;
      }

      /* Bienvenida */
      case 'wel-next': welcomeCollect(); save(); welcome.step = Math.min(2, welcome.step + 1); renderWelcome(); break;
      case 'wel-back': welcomeCollect(); welcome.step = Math.max(0, welcome.step - 1); renderWelcome(); break;
      case 'wel-card': welcome.card = id; renderWelcome(); break;
      case 'wel-finish':
        welcomeCollect();
        if (welcome.card) state.appearance.card = welcome.card;
        state.appearance.onboarded = true;
        save(); $('#welcome').hidden = true; show('hoy');
        marcarNovedadesVistas(); // quien instala por primera vez no necesita la tarjeta de novedades
        break;
    }
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target;
    const handlers = { tagForm: saveTag, catForm: saveCat, carForm: saveCar, holForm: saveHol, pinForm: savePin, exportForm: exportBackup, shareForm: shareTurno, cdForm: saveCountdown, periodForm: savePeriod, profileForm: saveProfile, personForm: savePerson };
    if (handlers[f.id]) { e.preventDefault(); handlers[f.id](f); return; }
    if (f.id === 'fillForm') { e.preventDefault(); applyFill(false); return; }
    if (f.id === 'pinOffForm') {
      e.preventDefault();
      if (!(await checkPin(f.old.value))) { $('#pinError').textContent = 'El PIN no es correcto.'; return; }
      // Sin PIN, los datos vuelven a guardarse en claro (igual que si nunca se hubiera activado).
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* se reintentará con el siguiente guardado */ }
      localStorage.removeItem(STORE_ENC_KEY); localStorage.removeItem(SEC_KEY);
      claveCripto = null;
      closeSheet(); render(); toast('PIN quitado');
      return;
    }
    if (f.id === 'decryptForm') {
      e.preventDefault();
      const parsed = sheetCtx && sheetCtx.parsed;
      if (!parsed) return;
      let data;
      try { data = await decryptPayload(parsed, f.pass.value); }
      catch (err) { $('#decryptError').textContent = 'La contraseña no es correcta o el archivo está dañado.'; return; }
      closeSheet();
      await routeImport(data);
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    featureInput(t);
    if (t.id === 'userName') {
      state.appearance.name = t.value.slice(0, 28);
      save();
      $('#previewCard').innerHTML = cardHTML(todayIdx());
    } else if (t.closest && t.closest('#tagForm')) {
      if (t.name === 'color') document.querySelectorAll('#tagForm [data-action="tag-color"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color.toLowerCase() === t.value.toLowerCase())));
      updateDurHint();
    } else if (t.closest && t.closest('#fillForm')) updateFillHint();
    else if (t.closest && t.closest('#carForm')) updateCarHint();
    else if (t.closest && t.closest('#catForm')) updateRulePreview();
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    featureInput(t);
    if (t.id === 'patternStart') {
      if (isValidKey(t.value)) { state.pattern.start = t.value; save(); render(); }
      else t.value = state.pattern.start;
    } else if (t.id === 'specialLink') { state.special.link = t.checked; save(); render(); }
    else if (t.dataset && t.dataset.hol) { state.holidays[t.dataset.hol] = t.checked; save(); render(); }
    else if (t.id === 'hoyFullToggle') { state.appearance.hoyFull = t.checked; save(); }
    else if (t.id === 'importFile' && t.files && t.files[0]) importFile(t.files[0]);
    else if (t.closest && t.closest('#tagForm')) updateDurHint();
    else if (t.closest && t.closest('#fillForm')) updateFillHint();
    else if (t.closest && t.closest('#carForm')) updateCarHint();
    else if (t.closest && t.closest('#catForm')) updateRulePreview();
    else if (t.closest && t.closest('#exportForm') && t.name === 'crypt') $('#cryptFields').hidden = !t.checked;
  });

  document.addEventListener('keydown', (e) => {
    if (lock.on) {
      if (/^\d$/.test(e.key)) pinDigit(e.key);
      else if (e.key === 'Backspace') { lock.entry = lock.entry.slice(0, -1); renderLock(); }
      return;
    }
    if (e.key === 'Escape') {
      if (!$('#focus').hidden) closeFocus();
      else if (!$('#sheet').hidden && $('#modal').hidden) closeSheet();
    }
  });

  /* Gestos: deslizar a los lados en Mes, Año y Días. */
  let touch = null;
  $('#main').addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || !['mes', 'ano', 'dias'].includes(current)) { touch = null; return; }
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  $('#main').addEventListener('touchend', (e) => {
    if (!touch || !$('#sheet').hidden) { touch = null; return; }
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    const fast = Date.now() - touch.t < 600;
    touch = null;
    if (!fast || Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const nextDir = dx < 0;
    if (current === 'mes') {
      monthView = nextDir ? (monthView.m === 11 ? { y: monthView.y + 1, m: 0 } : { y: monthView.y, m: monthView.m + 1 })
                          : (monthView.m === 0 ? { y: monthView.y - 1, m: 11 } : { y: monthView.y, m: monthView.m - 1 });
    } else if (current === 'ano') yearView += nextDir ? 1 : -1;
    else diasYear += nextDir ? 1 : -1;
    slideDir = nextDir ? 'l' : 'r';
    render();
  }, { passive: true });

  /* Sin zoom por doble toque (iOS ignora parte de las reglas del viewport). */
  let lastTouch = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouch < 350 && !e.target.closest('input, textarea, select')) e.preventDefault();
    lastTouch = now;
  }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (current === 'ajustes') render(); });
  window.addEventListener('appinstalled', () => { installPrompt = null; if (current === 'ajustes') render(); toast('Tau instalada'); });
  window.addEventListener('hashchange', () => show(location.hash.slice(1), false));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const sec = loadSec();
    if (sec && !lock.on && hiddenAt !== null && Date.now() - hiddenAt >= (sec.lockAfter || 0) * 1000) { showLock(); return; }
    if ($('#modal').hidden && $('#sheet').hidden) render();
  });
  setInterval(() => {
    if (document.hidden || lock.on) return;
    if (!$('#focus').hidden) { renderFocus(); return; }
    if ($('#sheet').hidden && $('#modal').hidden && (current === 'hoy' || current === 'mes')) render();
  }, 60000);
  window.addEventListener('storage', (e) => {
    if (lock.on) return; // bloqueada: no se toca `state` sin pasar por el PIN
    if (e.key === STORE_KEY && !loadSec()) { state = loadPlain(); render(); }
    else if (e.key === STORE_ENC_KEY && claveCripto) {
      (async () => {
        try {
          const raw = localStorage.getItem(STORE_ENC_KEY);
          const paquete = raw ? JSON.parse(raw) : null;
          const datos = paquete ? normalize(await descifrarEstado(paquete, claveCripto)) : null;
          if (datos) { state = datos; render(); }
        } catch (e) { /* lo escrito en la otra pestaña usaba otra clave: se ignora aquí */ }
      })();
    }
  });
  window.addEventListener('afterprint', () => { $('#printArea').innerHTML = ''; });

  /* ================= Actualizaciones ================= */

  let swReg = null, updating = false, updateDismissed = false;
  /** Pregunta al service worker en espera qué versión trae. */
  function workerVersion(w) {
    return new Promise((resolve) => {
      try {
        const ch = new MessageChannel();
        const timer = setTimeout(() => resolve(''), 1500);
        ch.port1.onmessage = (e) => { clearTimeout(timer); resolve(((e.data && e.data.version) || '').replace(/^tau-/, '').replace(/\.0$/, '')); };
        w.postMessage({ type: 'GET_VERSION' }, [ch.port2]);
      } catch (e) { resolve(''); }
    });
  }
  function watchForUpdate(reg) {
    // Solo hay actualización si ya había una versión funcionando (no en la primera instalación).
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w);
      });
    });
  }
  async function showUpdate(w, force) {
    if (updateDismissed && !force) return;
    const v = await workerVersion(w);
    const box = $('#update');
    box.innerHTML = `
      <div class="update-icon" aria-hidden="true">τ</div>
      <div class="update-text">
        <b>${v ? `Tau ${esc(v)} disponible` : 'Hay una versión nueva de Tau'}</b>
        <span>Actualiza sin reinstalar. Tus datos se mantienen.</span>
      </div>
      <div class="update-btns">
        <button class="btn btn-ghost" data-action="update-later">Ahora no</button>
        <button class="btn btn-primary" data-action="update-now">Actualizar</button>
      </div>`;
    box.hidden = false;
    box._worker = w;
  }
  function applyUpdate() {
    const box = $('#update');
    const w = box._worker || (swReg && swReg.waiting);
    if (!w) { location.reload(); return; }
    updating = true;
    box.querySelector('[data-action="update-now"]').textContent = 'Actualizando…';
    w.postMessage({ type: 'SKIP_WAITING' });
    // Por si el navegador no avisa del cambio, se recarga igualmente.
    setTimeout(() => location.reload(), 4000);
  }
  async function checkUpdates() {
    if (!swReg) { toast('Las actualizaciones solo se comprueban con la app publicada en internet'); return; }
    toast('Buscando actualizaciones…');
    try { await swReg.update(); } catch (e) { toast('No se ha podido comprobar. ¿Tienes conexión?'); return; }
    const w = swReg.waiting || swReg.installing;
    if (!w) { toast(`Tienes la última versión (${APP_VERSION})`); return; }
    if (w.state === 'installed') { showUpdate(w, true); return; }
    w.addEventListener('statechange', () => { if (w.state === 'installed') showUpdate(w, true); });
  }

  /* ================= Arranque ================= */

  // Se ejecuta la primera vez que hay datos reales en memoria: recién abierta la app (sin PIN)
  // o justo después de introducir el PIN correcto.
  function bootUnlocked() {
    bootPending = false; // a partir de aquí, un bloqueo posterior ya no es el arranque, sino un "volver a entrar"
    save(); // guarda ya el formato 1.3 si venía de una versión anterior (cifrado, si hay PIN)
    show(location.hash.slice(1) || 'hoy', false);
    maybeWelcome();
    maybeNews();
    if (state.appearance.onboarded && state.appearance.hoyFull && current === 'hoy' && !lock.on) openFocus();
  }

  if (loadSec()) {
    // Con PIN: no se carga ni se pinta nada real hasta que se introduce correctamente (ver showLock/pinDigit).
    showLock();
  } else {
    document.documentElement.classList.remove('locked');
    bootUnlocked();
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        swReg = reg;
        watchForUpdate(reg);
        reg.update().catch(() => {});
      }).catch(() => {});
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updating) { location.reload(); return; }
      if (current === 'ajustes') render();
    });
    // Al volver a la app se comprueba si hay versión nueva (como mucho una vez cada 30 minutos).
    let lastCheck = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !swReg || Date.now() - lastCheck < 30 * 60000) return;
      lastCheck = Date.now();
      swReg.update().catch(() => {});
    });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // (Antes había aquí un `window.Tau = {...}` que dejaba leer `state` —tus datos, en claro— desde
  // la consola del navegador en cualquier momento, incluso con la app bloqueada. Se ha quitado:
  // nada de lo de dentro de esta función se expone fuera de ella.)
})();
