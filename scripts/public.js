// Shared public-page punctuation and theme controls.
(() => {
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
for (const article of document.querySelectorAll('.post')) smartQuotes(article);
const entries = document.querySelector('#entries');
if (entries) for (const article of entries.content.querySelectorAll('article')) smartQuotes(article);
const button=document.querySelector("#theme");
function theme(t){document.documentElement.dataset.theme=t;button.setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');button.setAttribute('aria-pressed',String(t==='dark'));try{localStorage.setItem('blog-theme',t)}catch{}}
try{theme(localStorage.getItem('blog-theme')==='light'?'light':'dark')}catch{theme('dark')}button.onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
})();
