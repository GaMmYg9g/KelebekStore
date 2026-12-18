/* ============================================================
   ACTIVADOR AUTOMÁTICO DEL TEMA NAVIDEÑO
   KelebekStore
   ============================================================ */

(function () {
  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();

  // Noviembre completo, diciembre completo
  // y hasta el 6 de enero (Día de Reyes).
  const isChristmasSeason =
    month === 10 ||
    month === 11 ||
    (month === 0 && day <= 6);

  if (isChristmasSeason) {
    document.body.classList.add('theme-christmas');
    console.log('🎄 Tema navideño activado');
  } else {
    document.body.classList.remove('theme-christmas');
    console.log('✨ Tema normal activado');
  }
})();