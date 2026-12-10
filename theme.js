/* Aplica el tema guardado antes de pintar la página, para evitar un destello. */
try {
  var s = JSON.parse(localStorage.getItem('tau.v1'));
  var th = s && s.appearance && s.appearance.theme;
  if (th === 'light' || th === 'noir') document.documentElement.dataset.theme = th;
} catch (e) { /* sin datos guardados */ }
