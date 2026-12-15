// Run before rendering to avoid a flash of the wrong theme.
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const dark = meta.content;
  const light = meta.dataset.light;
  const sync = () => { meta.content = root.dataset.theme === 'light' ? light : dark; };
  try { root.dataset.theme = localStorage.getItem('blog-theme') === 'light' ? 'light' : 'dark'; } catch {}
  sync();
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();
