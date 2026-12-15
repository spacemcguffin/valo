(() => {
  const selector = 'article.post .body img';
  const dialog = document.createElement('dialog');
  dialog.className = 'valo-lightbox';
  dialog.setAttribute('aria-label', 'Entry image viewer');
  dialog.innerHTML = '<button type="button" class="vl-close" aria-label="Close image viewer">×</button><button type="button" class="vl-prev" aria-label="Previous image">‹</button><img class="vl-image" alt=""><button type="button" class="vl-next" aria-label="Next image">›</button><span class="vl-count" aria-live="polite"></span>';
  document.body.append(dialog);
  const image = dialog.querySelector('.vl-image'), close = dialog.querySelector('.vl-close'), prev = dialog.querySelector('.vl-prev'), next = dialog.querySelector('.vl-next'), count = dialog.querySelector('.vl-count');
  let images = [], index = 0, opener, start = null;
  function show() {
    const source = images[index];
    image.src = source.currentSrc || source.src;
    image.alt = source.alt;
    prev.hidden = next.hidden = count.hidden = images.length < 2;
    count.textContent = `${index + 1} / ${images.length}`;
  }
  function move(step) { index = (index + step + images.length) % images.length; show(); }
  function open(source) {
    images = [...source.closest('article.post').querySelectorAll('.body img')].filter(i => i.src);
    index = images.indexOf(source); if (index < 0) return;
    opener = source; show(); dialog.showModal(); document.documentElement.classList.add('vl-open'); close.focus();
  }
  function enhance() { document.querySelectorAll(selector).forEach(i => { if (!i.closest('a')) { i.tabIndex = 0; i.setAttribute('role','button'); i.setAttribute('aria-label', i.alt ? `Enlarge image: ${i.alt}` : 'Enlarge image'); } }); }
  enhance(); const feed = document.querySelector('#feed'); if (feed) new MutationObserver(enhance).observe(feed,{childList:true,subtree:true});
  document.addEventListener('click', e => { const source = e.target.closest?.(selector); if (!source || source.closest('a') || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); open(source); });
  document.addEventListener('keydown', e => { if (dialog.open) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1); } return; } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.(selector) && !e.target.closest('a')) { e.preventDefault(); open(e.target); } });
  close.onclick = () => dialog.close(); prev.onclick = () => move(-1); next.onclick = () => move(1);
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { document.documentElement.classList.remove('vl-open'); image.removeAttribute('src'); if (opener?.isConnected) opener.focus({preventScroll:true}); });
  image.addEventListener('touchstart', e => { start = e.touches.length === 1 ? [e.touches[0].clientX,e.touches[0].clientY] : null; }, {passive:true});
  image.addEventListener('touchend', e => { if (!start) return; const t = e.changedTouches[0], dx = t.clientX-start[0], dy = t.clientY-start[1]; start = null; if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx<0?1:-1); }, {passive:true});
  image.addEventListener('touchcancel', () => { start = null; });
})();
