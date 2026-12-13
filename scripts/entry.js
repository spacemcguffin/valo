const $=s=>document.querySelector(s);
function smartQuotes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node, previous = '', doubleOpen = false;
  while ((node = walker.nextNode())) {
    if (node.parentElement.closest('pre, code, kbd, samp, script, style')) continue;
    node.nodeValue = node.nodeValue.replace(/(?:https?:\/\/|www\.)[^\s<>"“”]+|["'“”]/g, (match, offset, text) => {
      if (match.length > 1) return match;
      if (match === "'") return '’';
      if (match === '“' || match === '”') {
        doubleOpen = match === '“';
        return match;
      }
      const before = offset ? text[offset - 1] : previous;
      const after = text[offset + 1] || '';
      const opening = !doubleOpen && (!before || /[\s([{—–]/.test(before) || !!after);
      doubleOpen = opening;
      return opening ? '“' : '”';
    });
    if (node.nodeValue) previous = node.nodeValue.slice(-1);
  }
}
if($('.post'))smartQuotes($('.post'));
function theme(t){document.documentElement.dataset.theme=t;$('#theme').setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');$('#theme').setAttribute('aria-pressed',String(t==='dark'));try{localStorage.setItem('blog-theme',t)}catch{}}
try{theme(localStorage.getItem('blog-theme')==='light'?'light':'dark')}catch{theme('dark')}$('#theme').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');