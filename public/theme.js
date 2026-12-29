// Runs before the page is drawn, so a saved light or dark choice never flashes
// the other one first. src/theme.ts uses the same key and does the rest.
try {
  var saved = localStorage.getItem('ppd.theme')
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved
} catch (e) { /* storage blocked: follow the device */ }
