/* Dated information is hidden without JavaScript and expires before the draw,
   including when a visitor leaves the page open. All download links work without JS. */
(() => {
  const notice = document.getElementById('draw-news');
  if (!notice) return;
  const starts = Date.parse('2026-12-08T23:03:00+01:00');
  const expires = Date.parse('2026-12-11T20:15:00+01:00');
  function refreshNotice() {
    const now = Date.now();
    notice.hidden = !(now >= starts && now < expires);
  }
  refreshNotice();
  setInterval(refreshNotice, 30000);
  document.addEventListener('visibilitychange', refreshNotice);
})();
