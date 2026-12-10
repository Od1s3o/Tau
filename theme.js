/* Antes de pintar la página: tema, tamaño de letra y, si hay PIN, ocultar el contenido. */
try {
  var s = JSON.parse(localStorage.getItem('tau.v1'));
  var a = s && s.appearance;
  var th = a && a.theme;
  if (th === 'light' || th === 'noir') document.documentElement.dataset.theme = th;
  if (a && (a.fontScale === 1.12 || a.fontScale === 1.25)) document.documentElement.style.zoom = a.fontScale;
} catch (e) { /* sin datos guardados */ }
try {
  var sec = JSON.parse(localStorage.getItem('tau.sec'));
  if (sec && sec.hash) document.documentElement.classList.add('locked');
} catch (e) { /* sin PIN */ }
