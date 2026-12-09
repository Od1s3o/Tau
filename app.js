/* Tau 1.0 — calendario laboral por turnos.
   Todo se guarda en localStorage; nada sale del dispositivo. */
'use strict';
(function () {

  const APP_VERSION = '1.0';
  const STORE_KEY = 'tau.v1';
  const SCHEMA = 1;
  const DAY_MS = 86400000;

  const CARD_COLORS = [
    { id: 'grafito',      name: 'Grafito',      from: '#34373B', to: '#1E1F22', accent: '#8E949B' },
    { id: 'oliva',        name: 'Oliva',        from: '#4A5438', to: '#2A3022', accent: '#8A9A5B' },
    { id: 'azul-noche',   name: 'Azul noche',   from: '#24324A', to: '#131B28', accent: '#4A6FA5' },
    { id: 'granate',      name: 'Granate',      from: '#5C2730', to: '#331419', accent: '#B0505A' },
    { id: 'pizarra',      name: 'Pizarra',      from: '#33474D', to: '#1A2629', accent: '#6E9A9F' },
    { id: 'arena',        name: 'Arena',        from: '#7A6B52', to: '#4A3F2E', accent: '#D0B888' },
    { id: 'verde-bosque', name: 'Verde bosque', from: '#2F4A3A', to: '#172820', accent: '#6E9C7E' },
    { id: 'acero',        name: 'Acero',        from: '#4A5866', to: '#262E37', accent: '#9FB2C4' },
    { id: 'marino',       name: 'Marino',       from: '#1E3A5F', to: '#0E1C30', accent: '#4F7EB8' },
    { id: 'bronce',       name: 'Bronce',       from: '#6E5030', to: '#3A2A18', accent: '#C8935A' },
    { id: 'ciruela',      name: 'Ciruela',      from: '#4A2F4F', to: '#261828', accent: '#A57AAB' },
    { id: 'carbon',       name: 'Carbón',       from: '#2B2B2B', to: '#0F0F10', accent: '#8A8A8A' }
  ];
  const PRINTS = [
    { id: 'esfera', name: 'Esfera de 24 h' },
    { id: 'radar',  name: 'Radar' },
    { id: 'puntos', name: 'Trama de puntos' }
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
  /** Duración del turno en minutos. Si la salida es igual o anterior a la entrada, el turno termina al día siguiente. */
  function shiftMin(tag) {
    if (!hasSchedule(tag)) return 0;
    let d = toMin(tag.end) - toMin(tag.start);
    if (d <= 0) d += 1440;
    return d;
  }
  function fmtDur(min) {
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    if (!h && m) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  function scheduleText(tag) {
    if (!hasSchedule(tag)) return 'Sin horario';
    return `${tag.start} – ${tag.end} · ${fmtDur(shiftMin(tag))}`;
  }
  function fmtShortDate(i) { const p = partsOf(i); return `${WD_SHORT[p.wd]} ${p.d} ${MONTHS_SHORT[p.m]}`; }
  function fmtLongDate(i) { const p = partsOf(i); return `${cap(WD_LONG[p.wd])}, ${p.d} de ${MONTHS[p.m]} de ${p.y}`; }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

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
  const uid = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fix = (n) => Math.round(n * 100) / 100;

  /* ================= Estado ================= */

  function defaultTags() {
    return [
      { id: 'm', name: 'Mañana',     abbr: 'M', color: '#D9A441', start: '06:00', end: '14:00' },
      { id: 't', name: 'Tarde',      abbr: 'T', color: '#C8693B', start: '14:00', end: '22:00' },
      { id: 'n', name: 'Noche',      abbr: 'N', color: '#4A5D8C', start: '22:00', end: '06:00' },
      { id: 'l', name: 'Libre',      abbr: 'L', color: '#6B8F5E', start: null,    end: null },
      { id: 'v', name: 'Vacaciones', abbr: 'V', color: '#8C6BA8', start: null,    end: null }
    ];
  }
  function defaultState() {
    return {
      schema: SCHEMA,
      tags: defaultTags(),
      pattern: { cycle: [], start: todayKey() },
      overrides: {},
      appearance: { theme: 'dark', card: 'azul-noche', print: 'esfera', name: '' },
      lastBackup: null
    };
  }

  /** Comprueba y limpia unos datos (del almacenamiento o de una copia). Devuelve null si no son válidos. */
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.tags)) return null;
    const tags = [], ids = new Set();
    for (const t of raw.tags) {
      if (!t || typeof t.id !== 'string' || !t.id || ids.has(t.id) || typeof t.name !== 'string') continue;
      const sched = isValidTime(t.start) && isValidTime(t.end);
      tags.push({
        id: t.id,
        name: t.name.trim().slice(0, 30) || 'Sin nombre',
        abbr: String(t.abbr || t.name.charAt(0) || '?').trim().slice(0, 3) || '?',
        color: /^#[0-9a-fA-F]{6}$/.test(t.color) ? t.color.toUpperCase() : '#8E949B',
        start: sched ? t.start : null,
        end: sched ? t.end : null
      });
      ids.add(t.id);
    }
    const p = raw.pattern && typeof raw.pattern === 'object' ? raw.pattern : {};
    const cycle = Array.isArray(p.cycle) ? p.cycle.filter((id) => ids.has(id)).slice(0, 366) : [];
    const start = isValidKey(p.start) ? p.start : todayKey();
    const overrides = {};
    if (raw.overrides && typeof raw.overrides === 'object') {
      for (const [k, v] of Object.entries(raw.overrides)) if (isValidKey(k) && ids.has(v)) overrides[k] = v;
    }
    const a = raw.appearance && typeof raw.appearance === 'object' ? raw.appearance : {};
    const appearance = {
      theme: a.theme === 'light' ? 'light' : 'dark',
      card: CARD_COLORS.some((c) => c.id === a.card) ? a.card : 'azul-noche',
      print: PRINTS.some((x) => x.id === a.print) ? a.print : 'esfera',
      name: typeof a.name === 'string' ? a.name.slice(0, 28) : ''
    };
    const lastBackup = typeof raw.lastBackup === 'string' && !isNaN(Date.parse(raw.lastBackup)) ? raw.lastBackup : null;
    return { schema: SCHEMA, tags, pattern: { cycle, start }, overrides, appearance, lastBackup };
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

  /** Etiqueta que da el turno fijo para un día (vale para fechas pasadas y futuras). */
  function patternTagId(i) {
    const c = state.pattern.cycle;
    if (!c.length) return null;
    const n = c.length, s = idxOf(state.pattern.start);
    return c[(((i - s) % n) + n) % n];
  }
  function overrideOf(i) { const k = keyOfIdx(i); return Object.prototype.hasOwnProperty.call(state.overrides, k) ? state.overrides[k] : undefined; }
  function tagIdFor(i) { const o = overrideOf(i); return o !== undefined ? o : patternTagId(i); }
  function tagFor(i) { return tagById(tagIdFor(i)); }

  /** Minutos de servicio dentro del intervalo [a, b) (minutos absolutos).
      Un turno que cruza la medianoche reparte sus horas entre los dos días. */
  function minutesInRange(a, b) {
    if (b <= a) return 0;
    let total = 0;
    const first = Math.floor(a / 1440) - 1, last = Math.floor((b - 1) / 1440);
    for (let i = first; i <= last; i++) {
      const tag = tagFor(i), dur = shiftMin(tag);
      if (!dur) continue;
      const s = i * 1440 + toMin(tag.start), e = s + dur;
      total += Math.max(0, Math.min(e, b) - Math.max(s, a));
    }
    return total;
  }
  function monthMinutes(y, m) {
    const a = monthStartIdx(y, m) * 1440;
    const b = monthStartIdx(y, m + 1) * 1440;
    const now = nowAbsMin();
    return { total: minutesInRange(a, b), worked: minutesInRange(a, Math.min(b, now)) };
  }
  /** Próximo día sin servicio (etiqueta sin horario) a partir de mañana. */
  function nextDayOff(from) {
    for (let i = from + 1; i <= from + 400; i++) {
      const t = tagFor(i);
      if (t && !hasSchedule(t)) return i;
    }
    return null;
  }

  /* ================= Tarjeta ================= */

  const colorById = (id) => CARD_COLORS.find((c) => c.id === id) || CARD_COLORS[2];

  function printSVG(kind, accent, tag) {
    let g = '';
    if (kind === 'esfera') {
      const cx = 266, cy = 94, R1 = 62, R2 = 55, RA = (R1 + R2) / 2;
      const pt = (min, r) => {
        const a = (min / 1440) * Math.PI * 2 - Math.PI / 2;
        return [fix(cx + r * Math.cos(a)), fix(cy + r * Math.sin(a))];
      };
      g += `<g fill="none" stroke="${accent}">`;
      g += `<circle cx="${cx}" cy="${cy}" r="${R1}" stroke-width="0.8" opacity="0.6"/>`;
      g += `<circle cx="${cx}" cy="${cy}" r="${R2}" stroke-width="0.8" opacity="0.6"/>`;
      for (let h = 0; h < 24; h++) {
        const major = h % 6 === 0;
        const [x0, y0] = pt(h * 60, R2 - (major ? 9 : 4.5));
        const [x1, y1] = pt(h * 60, R2 - 1.5);
        g += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke-width="${major ? 1.7 : 0.8}" opacity="${major ? 0.95 : 0.6}"/>`;
      }
      g += '</g>';
      g += `<g fill="${accent}" font-family="'Barlow Semi Condensed', sans-serif" font-size="8.5" font-weight="500" text-anchor="middle" dominant-baseline="central" opacity="0.85">`;
      for (const h of [0, 6, 12, 18]) {
        const [x, y] = pt(h * 60, R2 - 17);
        g += `<text x="${x}" y="${y}">${pad(h)}</text>`;
      }
      g += '</g>';
      if (hasSchedule(tag)) {
        const s = toMin(tag.start), d = shiftMin(tag);
        if (d >= 1440) {
          g += `<circle class="arc" cx="${cx}" cy="${cy}" r="${RA}" fill="none" stroke="${accent}" stroke-width="6"/>`;
        } else {
          const [x0, y0] = pt(s, RA), [x1, y1] = pt(s + d, RA);
          g += `<path class="arc" d="M${x0} ${y0} A${RA} ${RA} 0 ${d > 720 ? 1 : 0} 1 ${x1} ${y1}" fill="none" stroke="${accent}" stroke-width="6"/>`;
        }
      }
    } else if (kind === 'radar') {
      g += `<g fill="none" stroke="${accent}" stroke-width="0.7" opacity="0.3">`;
      for (let r = 16; r <= 410; r += 16) g += `<circle cx="0" cy="200" r="${r}"/>`;
      g += '</g>';
    } else if (kind === 'puntos') {
      const step = 10;
      g += `<g fill="${accent}" opacity="0.45">`;
      for (let x = step / 2; x < 350; x += step) {
        for (let y = step / 2; y < 200; y += step) {
          const t = (x / 350) * 0.55 + (y / 200) * 0.45; // 0 arriba a la izquierda, 1 abajo a la derecha
          const r = Math.pow(t, 2) * 2.7;
          if (r < 0.18) continue;
          g += `<circle cx="${x}" cy="${y}" r="${fix(r)}"/>`;
        }
      }
      g += '</g>';
    }
    return `<svg class="tcard-print" viewBox="0 0 350 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-print="${kind}">${g}</svg>`;
  }

  function cardHTML(i, opts = {}) {
    const ap = state.appearance;
    const col = colorById(opts.card || ap.card);
    const print = opts.print || ap.print;
    const tag = opts.tag !== undefined ? opts.tag : tagFor(i);
    const style = `--from:${col.from};--to:${col.to};--accent:${col.accent}`;
    if (opts.mini) {
      return `<div class="tcard tcard-mini" style="${style}">${printSVG(print, col.accent, tag)}</div>`;
    }
    const p = partsOf(i);
    const top = i === todayIdx() ? `Hoy · ${WD_LONG[p.wd]} ${p.d}` : `${cap(WD_LONG[p.wd])} ${p.d} ${MONTHS_SHORT[p.m]}`;
    const name = tag ? tag.name : 'Sin turno';
    const time = tag ? (hasSchedule(tag) ? scheduleText(tag) : 'Sin servicio') : 'Configura el turno fijo';
    const user = (opts.name !== undefined ? opts.name : ap.name).trim();
    const tagName = opts.button ? 'button' : 'div';
    const attrs = opts.button ? ` data-action="day" data-idx="${i}" aria-label="${esc(top)}: ${esc(name)}. Cambiar este día"` : '';
    return `<${tagName} class="tcard" style="${style}"${attrs}>
      ${printSVG(print, col.accent, tag)}
      <div class="tcard-top">${esc(top)}</div>
      <div class="tcard-name">${esc(name)}</div>
      <div class="tcard-time">${esc(time)}</div>
      <div class="tcard-user">${esc(user.toLocaleUpperCase('es-ES'))}</div>
      <div class="tcard-abbr">${tag ? esc(tag.abbr) : '–'}</div>
    </${tagName}>`;
  }

  /* ================= Vistas ================= */

  const VIEWS = { hoy: 'Hoy', mes: 'Mes', turno: 'Turno', ajustes: 'Ajustes' };
  let current = 'hoy';
  let monthView = (() => { const p = partsOf(todayIdx()); return { y: p.y, m: p.m }; })();

  function renderHoy() {
    const t = todayIdx();
    const p = partsOf(t);
    const mon = t - p.wd;
    let week = '';
    for (let i = mon; i < mon + 7; i++) {
      const q = partsOf(i);
      week += `<button class="wday${i === t ? ' is-today' : ''}" data-action="day" data-idx="${i}" aria-label="${esc(fmtLongDate(i))}">
        ${overrideOf(i) !== undefined ? '<i class="mark" title="Cambio de un día"></i>' : ''}
        <span class="wday-n">${WD_INIT[q.wd]}</span>
        <span class="wday-d num">${q.d}</span>
        ${chip(tagFor(i))}
      </button>`;
    }
    const off = nextDayOff(t);
    const offHTML = off === null
      ? `<div class="stat-value">—</div><div class="stat-sub">${state.pattern.cycle.length ? 'Ninguno en el próximo año' : 'Sin turno fijo configurado'}</div>`
      : `<div class="stat-value">${esc(cap(WD_SHORT[partsOf(off).wd]))} <span class="num">${partsOf(off).d}</span> <small>${MONTHS_SHORT[partsOf(off).m]}</small></div>
         <div class="stat-sub">${off - t === 1 ? 'Mañana' : `En <span class="num">${off - t}</span> días`} · ${esc(tagFor(off).name)}</div>`;
    const mm = monthMinutes(p.y, p.m);
    const pct = mm.total ? Math.min(100, (mm.worked / mm.total) * 100) : 0;
    const setup = state.pattern.cycle.length ? '' :
      `<div class="notice"><span>Configura tu turno fijo para rellenar el calendario.</span><button class="btn" data-action="nav" data-view="turno">Configurar</button></div>`;

    $('#view-hoy').innerHTML = `
      ${cardHTML(t, { button: true })}
      ${setup}
      <div class="panel">
        <h2 class="label">Esta semana</h2>
        <div class="week">${week}</div>
      </div>
      <div class="grid-2">
        <div class="panel">
          <h2 class="label">Próximo libre</h2>
          ${offHTML}
        </div>
        <div class="panel">
          <h2 class="label">Horas del mes</h2>
          <div class="stat-value num">${esc(fmtDur(mm.worked))}</div>
          <div class="stat-sub">trabajadas de <span class="num">${esc(fmtDur(mm.total))}</span> en ${MONTHS[p.m]}</div>
          <div class="bar" aria-hidden="true"><span style="width:${pct.toFixed(1)}%"></span></div>
        </div>
      </div>`;
  }

  function renderMes() {
    const { y, m } = monthView;
    const first = monthStartIdx(y, m), next = monthStartIdx(y, m + 1);
    const lead = partsOf(first).wd;
    const t = todayIdx();
    let cells = WD_INIT.map((d) => `<div class="cal-h">${d}</div>`).join('');
    for (let k = 0; k < lead; k++) cells += '<div class="mday is-other" aria-hidden="true"></div>';
    const counts = {};
    let changes = 0;
    for (let i = first; i < next; i++) {
      const tag = tagFor(i);
      const ov = overrideOf(i) !== undefined;
      if (ov) changes++;
      if (tag) counts[tag.id] = (counts[tag.id] || 0) + 1;
      const bg = tag ? `background:${rgba(tag.color, 0.16)};border-color:${rgba(tag.color, 0.38)}` : '';
      cells += `<button class="mday${i === t ? ' is-today' : ''}" style="${bg}" data-action="day" data-idx="${i}" aria-label="${esc(fmtLongDate(i))}${tag ? ': ' + esc(tag.name) : ''}${ov ? ' (cambio de un día)' : ''}">
        ${ov ? '<i class="mark" title="Cambio de un día"></i>' : ''}
        <span class="mday-d num">${partsOf(i).d}</span>
        ${chip(tag)}
      </button>`;
    }
    const mm = monthMinutes(y, m);
    const legend = state.tags.map((tag) => `
      <div class="legend-row">
        ${chip(tag, 'chip-lg')}
        <div class="legend-name"><div>${esc(tag.name)}</div><div class="small muted num">${esc(scheduleText(tag))}</div></div>
        <div class="legend-count"><span class="num">${counts[tag.id] || 0}</span> ${counts[tag.id] === 1 ? 'día' : 'días'}</div>
      </div>`).join('');

    $('#view-mes').innerHTML = `
      <div class="month-head">
        <h2 class="month-title">${MONTHS[m]}<span class="num">${y}</span></h2>
        <div class="month-nav">
          <button class="btn" data-action="month-today">Hoy</button>
          <button class="btn btn-icon" data-action="month-prev" aria-label="Mes anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button class="btn btn-icon" data-action="month-next" aria-label="Mes siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>
      </div>
      <div class="cal">${cells}</div>
      <div class="panel">
        <div class="kv">
          <div class="kv-item"><div class="k">Previstas</div><div class="v num">${esc(fmtDur(mm.total))}</div></div>
          <div class="kv-item"><div class="k">Trabajadas</div><div class="v num">${esc(fmtDur(mm.worked))}</div></div>
          <div class="kv-item"><div class="k">Cambios</div><div class="v num">${changes}</div></div>
        </div>
      </div>
      <div class="panel">
        <h2 class="label">Leyenda</h2>
        <div class="legend">${legend || '<p class="muted small">No hay etiquetas.</p>'}</div>
      </div>
      <p class="hint">Toca un día para cambiar su etiqueta sin alterar el turno fijo. Los días con un punto tienen un cambio.</p>`;
  }

  function renderTurno() {
    const c = state.pattern.cycle;
    const cycle = c.length
      ? c.map((id, k) => `<button class="cycle-item" data-action="cycle-remove" data-pos="${k}" aria-label="Quitar el día ${k + 1} del ciclo (${esc(tagById(id).name)})">
           ${chip(tagById(id), 'chip-lg')}<span class="pos num">${k + 1}</span></button>`).join('')
      : '<span class="cycle-empty">El ciclo está vacío. Añade etiquetas en orden.</span>';
    const add = state.tags.map((tag) => `<button class="add-tag" data-action="cycle-add" data-id="${esc(tag.id)}">${chip(tag)}${esc(tag.name)}</button>`).join('');
    const t = todayIdx();
    let strip = '';
    if (c.length) {
      for (let i = t; i < t + 14; i++) {
        const q = partsOf(i);
        strip += `<div class="strip-day"><span>${WD_INIT[q.wd]} <span class="num">${q.d}</span></span>${chip(tagById(patternTagId(i)))}</div>`;
      }
    }
    const tags = state.tags.map((tag) => `
      <button class="tag-row" data-action="tag-edit" data-id="${esc(tag.id)}">
        ${chip(tag, 'chip-lg')}
        <div class="info"><div>${esc(tag.name)}</div><div class="num">${esc(scheduleText(tag))}${hasSchedule(tag) && toMin(tag.end) <= toMin(tag.start) ? ' · termina al día siguiente' : ''}</div></div>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </button>`).join('');

    $('#view-turno').innerHTML = `
      <div class="panel">
        <h2 class="label">Turno fijo</h2>
        <div class="cycle">${cycle}</div>
        <p class="hint">${c.length ? `Ciclo de <span class="num">${c.length}</span> ${c.length === 1 ? 'día' : 'días'}. Toca un día del ciclo para quitarlo.` : ''}</p>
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
        <div class="tag-list" style="margin-top:8px">${tags || '<p class="muted small">No hay etiquetas.</p>'}</div>
      </div>`;
  }

  function renderAjustes() {
    const ap = state.appearance;
    const t = todayIdx();
    const swatches = CARD_COLORS.map((c) => `
      <button class="swatch" data-action="set-card" data-id="${c.id}" aria-pressed="${ap.card === c.id}">
        <span class="swatch-dot" style="background:linear-gradient(135deg,${c.from},${c.to})"><i style="background:${c.accent}"></i></span>
        ${esc(c.name)}
      </button>`).join('');
    const prints = PRINTS.map((p) => `
      <button class="print-opt" data-action="set-print" data-id="${p.id}" aria-pressed="${ap.print === p.id}">
        ${cardHTML(t, { mini: true, print: p.id })}${esc(p.name)}
      </button>`).join('');
    const last = state.lastBackup
      ? new Date(state.lastBackup).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      : 'Nunca';
    const offline = 'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'Disponible sin conexión.' : 'Preparando el modo sin conexión…';

    $('#view-ajustes').innerHTML = `
      <div id="previewCard">${cardHTML(t)}</div>
      <div class="panel">
        <h2 class="label">Tarjeta</h2>
        <label class="field" style="margin-top:0"><span>Nombre grabado en la tarjeta</span>
          <input class="input" id="userName" type="text" maxlength="28" autocomplete="off" placeholder="Á. García" value="${esc(ap.name)}">
        </label>
      </div>
      <div class="panel">
        <h2 class="label">Color de la tarjeta</h2>
        <div class="swatches">${swatches}</div>
      </div>
      <div class="panel">
        <h2 class="label">Serigrafía</h2>
        <div class="prints">${prints}</div>
      </div>
      <div class="panel">
        <div class="row-between">
          <h2 class="label" style="margin:0">Modo</h2>
          <div class="seg" role="group" aria-label="Modo de color">
            <button data-action="set-theme" data-id="dark" aria-pressed="${ap.theme === 'dark'}">Oscuro</button>
            <button data-action="set-theme" data-id="light" aria-pressed="${ap.theme === 'light'}">Claro</button>
          </div>
        </div>
      </div>
      <div class="panel">
        <h2 class="label">Copia de seguridad</h2>
        <div class="row-between"><span>Última copia</span><span class="muted num" id="lastBackup">${esc(last)}</span></div>
        <div class="btn-row">
          <button class="btn btn-primary" data-action="export">Exportar copia</button>
          <button class="btn" data-action="import">Importar copia</button>
        </div>
        <p class="hint">Los datos se guardan solo en este dispositivo y nunca salen de él. Exporta una copia (archivo JSON) para conservarlos o pasarlos a otro móvil. Importar una copia sustituye todos los datos actuales.</p>
      </div>
      <div class="panel">
        <h2 class="label">Datos</h2>
        <button class="btn btn-danger" data-action="wipe">Borrar todos los datos</button>
      </div>
      <div class="about"><span class="logo">Tau</span><br>Versión ${APP_VERSION} · ${offline}</div>`;
  }

  function render() {
    applyTheme();
    if (current === 'hoy') renderHoy();
    else if (current === 'mes') renderMes();
    else if (current === 'turno') renderTurno();
    else renderAjustes();
  }

  function show(view, push = true) {
    if (!VIEWS[view]) view = 'hoy';
    current = view;
    for (const v of Object.keys(VIEWS)) $('#view-' + v).hidden = v !== view;
    document.querySelectorAll('.tab').forEach((b) => {
      if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#viewTitle').textContent = VIEWS[view];
    if (push && location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
    render();
    window.scrollTo(0, 0);
  }

  function applyTheme() {
    const theme = state.appearance.theme;
    document.documentElement.dataset.theme = theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#F4F3EF' : '#121314');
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
    const f = $('#sheetBody [autofocus]') || $('#sheetBody button, #sheetBody input');
    if (f) setTimeout(() => f.focus({ preventScroll: true }), 50);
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

  /* ================= Cambios de un día ================= */

  function openDaySheet(i) {
    const pid = patternTagId(i), pTag = tagById(pid);
    const ov = overrideOf(i);
    const curId = tagIdFor(i);
    const choices = state.tags.map((tag) => `
      <button class="choice" data-action="set-day" data-id="${esc(tag.id)}" aria-pressed="${tag.id === curId}">
        ${chip(tag, 'chip-lg')}
        <div class="info"><div>${esc(tag.name)}</div><div class="num">${esc(hasSchedule(tag) ? `${tag.start} – ${tag.end}` : 'Sin horario')}</div></div>
      </button>`).join('');
    openSheet(`
      <h2 class="sheet-title" id="sheetTitle">${esc(fmtLongDate(i))}</h2>
      <p class="sheet-sub">Turno fijo: ${pTag ? `${esc(pTag.name)} (${esc(pTag.abbr)})` : 'sin turno'}${ov !== undefined ? ` · <strong>Cambiado a ${esc(tagById(ov).name)}</strong>` : ''}</p>
      <div class="choice-grid">${choices}</div>
      <div class="btn-row">
        ${ov !== undefined ? '<button class="btn" data-action="reset-day">Volver al turno fijo</button>' : ''}
        <button class="btn btn-ghost" data-action="close-sheet">Cerrar</button>
      </div>`, { type: 'day', idx: i });
  }

  /** Pone (o quita, con id = null) el cambio de un día, con opción de deshacer. */
  function setDay(i, id) {
    const k = keyOfIdx(i);
    const prev = overrideOf(i);
    const next = (id === null || id === patternTagId(i)) ? undefined : id;
    if (next === prev) { closeSheet(); return; }
    if (next === undefined) delete state.overrides[k]; else state.overrides[k] = next;
    save();
    closeSheet();
    render();
    const p = partsOf(i);
    const msg = next === undefined
      ? `${cap(WD_SHORT[p.wd])} ${p.d}: vuelve al turno fijo`
      : `${cap(WD_SHORT[p.wd])} ${p.d}: ${tagById(next).name}`;
    toast(msg, {
      label: 'Deshacer',
      fn: () => {
        if (prev === undefined) delete state.overrides[k]; else state.overrides[k] = prev;
        save(); render(); toast('Cambio deshecho');
      }
    });
  }

  /* ================= Etiquetas ================= */

  function openTagSheet(id) {
    const tag = id ? tagById(id) : { id: null, name: '', abbr: '', color: TAG_PALETTE[state.tags.length % TAG_PALETTE.length], start: '08:00', end: '15:00' };
    const sched = id ? hasSchedule(tag) : true;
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
        <div class="time-row" id="timeRow" ${sched ? '' : 'hidden'}>
          <label class="field"><span>Entrada</span><input class="input" type="time" name="start" value="${esc(tag.start || '08:00')}"></label>
          <label class="field"><span>Salida</span><input class="input" type="time" name="end" value="${esc(tag.end || '15:00')}"></label>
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
    $('#timeRow').hidden = !f.sched.checked;
    const tmp = { start: f.start.value, end: f.end.value };
    let txt = 'Día sin servicio: no suma horas y cuenta como día libre.';
    if (f.sched.checked) {
      txt = hasSchedule(tmp)
        ? `Duración: ${fmtDur(shiftMin(tmp))}${toMin(tmp.end) <= toMin(tmp.start) ? ' · termina al día siguiente' : ''}`
        : 'Indica la hora de entrada y la de salida.';
    }
    $('#durHint').textContent = txt;
  }

  function saveTag(form) {
    const name = form.name.value.trim();
    const abbr = form.abbr.value.trim();
    const sched = form.sched.checked;
    const err = $('#tagError');
    if (!name) { err.textContent = 'Escribe un nombre.'; form.name.focus(); return; }
    if (!abbr) { err.textContent = 'Escribe una abreviatura (1 a 3 caracteres).'; form.abbr.focus(); return; }
    if (sched && (!isValidTime(form.start.value) || !isValidTime(form.end.value))) { err.textContent = 'Indica la hora de entrada y la de salida.'; return; }
    const data = {
      name: name.slice(0, 30), abbr: abbr.slice(0, 3),
      color: /^#[0-9a-fA-F]{6}$/.test(form.color.value) ? form.color.value.toUpperCase() : '#8E949B',
      start: sched ? form.start.value : null, end: sched ? form.end.value : null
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
    if (state.pattern.cycle.includes(id)) {
      await confirmDialog({ title: 'No se puede borrar', text: `«${tag.name}» forma parte del turno fijo. Quítala del ciclo antes de borrarla.`, ok: 'Entendido', alertOnly: true });
      return;
    }
    const used = Object.values(state.overrides).filter((v) => v === id).length;
    const ok = await confirmDialog({
      title: `¿Borrar «${tag.name}»?`,
      text: used
        ? (used === 1 ? 'Se quitará también el cambio de día que la usa; ese día volverá al turno fijo.'
                      : `Se quitarán también ${used} cambios de día que la usan; esos días volverán al turno fijo.`)
        : 'Esta acción no se puede deshacer.',
      ok: 'Borrar', danger: true
    });
    if (!ok) return;
    state.tags = state.tags.filter((t) => t.id !== id);
    for (const [k, v] of Object.entries(state.overrides)) if (v === id) delete state.overrides[k];
    save();
    closeSheet();
    render();
    toast('Etiqueta borrada');
  }

  /* ================= Copia de seguridad ================= */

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
    let parsed;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('size');
      parsed = JSON.parse(await file.text());
    } catch (e) {
      await confirmDialog({ title: 'No se puede importar', text: 'El archivo no es una copia de Tau válida.', ok: 'Entendido', alertOnly: true });
      return;
    }
    const raw = parsed && parsed.app === 'Tau' && parsed.data ? parsed.data : parsed;
    const data = normalize(raw);
    if (!data) {
      await confirmDialog({ title: 'No se puede importar', text: 'El archivo no es una copia de Tau válida.', ok: 'Entendido', alertOnly: true });
      return;
    }
    const when = parsed.exportedAt && !isNaN(Date.parse(parsed.exportedAt))
      ? new Date(parsed.exportedAt).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      : 'fecha desconocida';
    const nOv = Object.keys(data.overrides).length;
    const ok = await confirmDialog({
      title: '¿Sustituir los datos actuales?',
      text: `La copia (${when}) contiene ${data.tags.length} etiquetas, un ciclo de ${data.pattern.cycle.length} días y ${nOv} ${nOv === 1 ? 'cambio' : 'cambios'} de día.\n\nAl importarla se sustituirán todos los datos actuales de este dispositivo. Esta acción no se puede deshacer.`,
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
      case 'day': openDaySheet(idx); break;
      case 'set-day': if (sheetCtx && sheetCtx.type === 'day') setDay(sheetCtx.idx, id); break;
      case 'reset-day': if (sheetCtx && sheetCtx.type === 'day') setDay(sheetCtx.idx, null); break;
      case 'close-sheet': closeSheet(); break;

      case 'month-prev': monthView = monthView.m === 0 ? { y: monthView.y - 1, m: 11 } : { y: monthView.y, m: monthView.m - 1 }; render(); break;
      case 'month-next': monthView = monthView.m === 11 ? { y: monthView.y + 1, m: 0 } : { y: monthView.y, m: monthView.m + 1 }; render(); break;
      case 'month-today': { const p = partsOf(todayIdx()); monthView = { y: p.y, m: p.m }; render(); break; }

      case 'cycle-add': if (tagById(id) && state.pattern.cycle.length < 366) { state.pattern.cycle.push(id); save(); render(); } break;
      case 'cycle-remove': state.pattern.cycle.splice(Number(el.dataset.pos), 1); save(); render(); break;
      case 'cycle-pop': state.pattern.cycle.pop(); save(); render(); break;
      case 'cycle-clear': {
        const prev = state.pattern.cycle.slice();
        state.pattern.cycle = []; save(); render();
        toast('Ciclo vaciado', { label: 'Deshacer', fn: () => { state.pattern.cycle = prev.filter((x) => tagById(x)); save(); render(); } });
        break;
      }
      case 'cycle-example': {
        const want = ['m', 'm', 't', 't', 'n', 'n', 'l', 'l', 'l', 'l'];
        const byAbbr = (ab) => state.tags.find((t) => t.abbr.toUpperCase() === ab);
        const cyc = want.map((w) => (tagById(w) || byAbbr(w.toUpperCase()) || {}).id).filter(Boolean);
        if (cyc.length !== want.length) { toast('Faltan las etiquetas M, T, N o L para el ejemplo.'); break; }
        state.pattern.cycle = cyc; save(); render();
        break;
      }

      case 'tag-new': openTagSheet(null); break;
      case 'tag-edit': openTagSheet(id); break;
      case 'tag-delete': if (sheetCtx && sheetCtx.id) deleteTag(sheetCtx.id); break;
      case 'tag-color': {
        const f = $('#tagForm');
        f.color.value = el.dataset.color.toLowerCase();
        f.querySelectorAll('[data-action="tag-color"]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
        break;
      }

      case 'set-card': state.appearance.card = id; save(); render(); break;
      case 'set-print': state.appearance.print = id; save(); render(); break;
      case 'set-theme': state.appearance.theme = id === 'light' ? 'light' : 'dark'; save(); render(); break;

      case 'export': exportBackup(); break;
      case 'import': $('#importFile').value = ''; $('#importFile').click(); break;
      case 'wipe': {
        const ok = await confirmDialog({
          title: '¿Borrar todos los datos?',
          text: 'Se borrarán las etiquetas, el turno fijo, los cambios de día y la apariencia de este dispositivo. Si no tienes una copia exportada, no podrás recuperarlos.',
          ok: 'Borrar todo', danger: true
        });
        if (ok) { state = defaultState(); save(); render(); toast('Datos borrados'); }
        break;
      }
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'tagForm') { e.preventDefault(); saveTag(e.target); }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'userName') {
      state.appearance.name = t.value.slice(0, 28);
      save();
      $('#previewCard').innerHTML = cardHTML(todayIdx());
    } else if (t.closest && t.closest('#tagForm')) {
      if (t.name === 'color') document.querySelectorAll('#tagForm [data-action="tag-color"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color.toLowerCase() === t.value.toLowerCase())));
      if (t.name === 'abbr') { /* sin cambios */ }
      updateDurHint();
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'patternStart') {
      if (isValidKey(t.value)) { state.pattern.start = t.value; save(); render(); }
      else t.value = state.pattern.start;
    } else if (t.id === 'importFile' && t.files && t.files[0]) {
      importBackup(t.files[0]);
    } else if (t.closest && t.closest('#tagForm')) {
      updateDurHint();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheet').hidden && $('#modal').hidden) closeSheet();
  });

  window.addEventListener('hashchange', () => show(location.hash.slice(1), false));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#modal').hidden) render(); });
  // Cambio de día y horas trabajadas: se refresca cada minuto si no hay nada abierto.
  setInterval(() => { if (!document.hidden && $('#sheet').hidden && $('#modal').hidden && current !== 'ajustes') render(); }, 60000);
  // Si otra pestaña cambia los datos.
  window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) { state = load(); render(); } });

  /* ================= Arranque ================= */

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
    tagFor, patternTagId, minutesInRange, monthMinutes, shiftMin, nextDayOff,
    idxOf, keyOfIdx, todayIdx, setDay, normalize, CARD_COLORS, PRINTS, render
  };
})();
