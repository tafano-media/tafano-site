// Runs before first paint (loaded as a blocking same-origin script in
// <head>, so the CSP can stay at script-src 'self'). Picks the saved theme,
// or the OS preference if the visitor has never used the toggle.
(function () {
  var t = null;
  try { t = localStorage.getItem('tafano-theme'); } catch (e) {}
  if (t !== 'light' && t !== 'dark') {
    t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', t);
})();
// Lets CSS know scripts run, so entrance effects (text decode) can start
// hidden without leaving no-JS visitors with invisible text.
document.documentElement.classList.add('js');
