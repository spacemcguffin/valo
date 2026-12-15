const $=id=>document.getElementById(id), ed=$('editor'), md=$('markdown'), preview=$('preview');
const td=new TurndownService({headingStyle:'atx',bulletListMarker:'-'});let mode='rich',showing=false;
td.addRule('extraFormatting',{filter:['u','s','strike','del'],replacement:(content,node)=>{const tag=node.nodeName==='U'?'u':'del';return `<${tag}>${content}</${tag}>`}});
const clean=s=>DOMPurify.sanitize(s);const render=s=>{const t=document.createElement('template');t.innerHTML=clean(marked.parse(s));for(const img of t.content.querySelectorAll('img')){const path=img.getAttribute('src');if(pending.has(path)){img.dataset.path=path;img.src=pending.get(path)}}return t.innerHTML};td.addRule('pendingImage',{filter:n=>n.nodeName==='IMG'&&n.hasAttribute('data-path'),replacement:(_,n)=>`![${n.alt}](${n.getAttribute('data-path')})`});const body=()=>mode==='rich'?td.turndown(ed.innerHTML):md.value;
const escapeAttr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
td.addRule('sizedImage',{filter:n=>n.nodeName==='IMG'&&(n.hasAttribute('data-width')||n.hasAttribute('data-align')),replacement:(_,n)=>{
 const src=n.getAttribute('data-path')||n.getAttribute('src')||'';
 const w=n.getAttribute('data-width'), a=n.getAttribute('data-align');
 return `<img src="${escapeAttr(src)}" alt="${escapeAttr(n.alt)}"${n.title?' title="'+escapeAttr(n.title)+'"':''}${/^(?:[1-9]0|[1-9]5|100)$/.test(w)?' data-width="'+w+'"':''}${['left','center','right','wrap-left','wrap-right'].includes(a)?' data-align="'+a+'"':''}>`;
}});
// Keep aligned blocks as safe HTML, including inline formatting and pending image paths.
const textAlignments=['left','center','right','justify'];
const blockTags=['P','DIV','H1','H2','H3','H4','BLOCKQUOTE','LI'];
function blockAlignment(n){return n.style.textAlign||n.getAttribute('align')||'';}
td.addRule('alignedBlock',{filter:n=>blockTags.includes(n.nodeName)&&textAlignments.includes(blockAlignment(n)),replacement:(_,n)=>{
 const copy=n.cloneNode(true);
 for(const el of [copy,...copy.querySelectorAll('*')]){
  if(blockTags.includes(el.nodeName)&&textAlignments.includes(blockAlignment(el)))el.setAttribute('align',blockAlignment(el));
  el.removeAttribute('style');
  if(el.nodeName==='IMG'&&el.hasAttribute('data-path')){el.setAttribute('src',el.getAttribute('data-path'));el.removeAttribute('data-path');}
 }
 return '\n\n'+clean(copy.outerHTML).replace(/\n/g,' ')+'\n\n';
}});
const pending=new Map();
const editing=new URLSearchParams(location.search).get('edit');let editSha='';function resetTimestamp(){const now=new Date();
const pad=n=>String(n).padStart(2,'0');
$('date').value=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
$('time').value=`${pad(now.getHours())}:${pad(now.getMinutes())}`;}
resetTimestamp();
try{const d=JSON.parse(localStorage.getItem('admin-draft')||localStorage.getItem('studio-draft')||'null');if(d){$('repo').value=d.repo||'';$('branch').value=d.branch||'main'}}catch(e){}
$('title').value='';ed.innerHTML='';md.value='';preview.innerHTML='';$('token').value='';if(!editing){try{const d=JSON.parse(localStorage.getItem('valo-draft'));if(d&&(d.title?.trim()||d.body?.trim()||d.images?.length)){$('title').value=d.title;$('date').value=d.date;$('time').value=d.time;for(const [k,v] of (d.images||[]))pending.set(k,v);ed.innerHTML=render(d.body)}}catch{}}
const tokenKey='valo-remembered-token';
const remember=$('remember-token'), tokenField=$('token'), tokenStatus=$('token-status');
try{const saved=localStorage.getItem(tokenKey);if(saved){tokenField.value=saved;remember.checked=true;tokenStatus.textContent='Token restored from this browser.'}}catch{tokenStatus.textContent='Local storage unavailable.'}
function forgetToken(clearField=true){try{localStorage.removeItem(tokenKey);remember.checked=false;if(clearField)tokenField.value='';tokenStatus.textContent='Saved token removed.';return true}catch{tokenStatus.textContent='Could not remove saved token. Clear site data in your browser.';return false}}
function saveToken(){if(!remember.checked)return forgetToken(false);const value=tokenField.value.trim();if(!value){tokenStatus.textContent='Enter a token before saving.';return false}try{localStorage.setItem(tokenKey,value);tokenStatus.textContent='Token saved on this device.';return true}catch{tokenStatus.textContent='Could not save token locally.';return false}}
remember.onchange=()=>{if(!remember.checked)forgetToken(false);else tokenStatus.textContent='Select Save settings to remember this token.'};
$('forget-token').onclick=()=>forgetToken();
function save(){try{localStorage.setItem('admin-draft',JSON.stringify({repo:$('repo').value,branch:$('branch').value}));return true}catch(e){$('status').textContent='Local storage unavailable.';return false}}
function update(){if(!editing)try{localStorage.setItem('valo-draft',JSON.stringify({title:$('title').value,date:$('date').value,time:$('time').value,body:body(),images:[...pending]}))}catch{$('status').textContent='Draft could not be saved locally (storage may be full). Keep this tab open.';} const words=(body().replace(/<[^>]*>/g,'').trim().match(/\S+/g)||[]).length;$('count').textContent=words+' words · '+(words?Math.ceil(words/220):0)+' min read';save();if(showing)preview.innerHTML=render(body()) }
for(const id of ['editor','markdown','title','date','time','repo','branch'])$(id).addEventListener('input',update);
const alignmentCommands={justifyLeft:'left',justifyCenter:'center',justifyRight:'right',justifyFull:'justify'};
let alignmentRange=null;
const validEditorRange=r=>r&&ed.contains(r.startContainer)&&ed.contains(r.endContainer);
function rememberSelection(){const sel=getSelection();if(sel.rangeCount&&validEditorRange(sel.getRangeAt(0)))alignmentRange=sel.getRangeAt(0).cloneRange();}
document.addEventListener('selectionchange',rememberSelection);
ed.addEventListener('keyup',rememberSelection);
ed.addEventListener('pointerup',rememberSelection);
function applyTextAlignment(value){
 const sel=getSelection();
 let range=sel.rangeCount&&validEditorRange(sel.getRangeAt(0))?sel.getRangeAt(0).cloneRange():validEditorRange(alignmentRange)?alignmentRange.cloneRange():null;
 if(!range){ed.focus();range=document.createRange();range.selectNodeContents(ed);range.collapse(false);}
 const selector='p,div,h1,h2,h3,h4,blockquote,li';
 // Resolve the selected nodes before moving any bare text into paragraphs.
 const start=range.startContainer,end=range.endContainer,so=range.startOffset,eo=range.endOffset;
 const children=[...ed.childNodes];
 const targets=new Set();let wrapper=null;
 for(const n of children){
  const selected=range.collapsed?(n===start||n.contains(start)||(start===ed&&n===children[Math.min(so,children.length-1)])):range.intersectsNode(n);
  if(n.nodeType===1&&/^(P|DIV|H[1-6]|BLOCKQUOTE|UL|OL|PRE|HR|TABLE)$/.test(n.tagName)){wrapper=null;continue;}
  if(!wrapper){wrapper=document.createElement('p');ed.insertBefore(wrapper,n);}
  wrapper.append(n);if(selected)targets.add(wrapper);
 }
 if(!ed.firstChild){const p=document.createElement('p');p.append(document.createElement('br'));ed.append(p);targets.add(p);}
 function point(n,o){if(n!==ed&&ed.contains(n))return [n,o];const next=children[o];if(next&&ed.contains(next)){const r=document.createRange();r.setStartBefore(next);return [r.startContainer,r.startOffset];}return [ed,ed.childNodes.length];}
 const [sn,ss]=point(start,so),[en,es]=point(end,eo);range=document.createRange();range.setStart(sn,ss);range.setEnd(en,es);
 if(range.collapsed){const node=range.startContainer;const block=(node.nodeType===1?node:node.parentElement)?.closest(selector);if(block&&block!==ed&&ed.contains(block))targets.add(block);else if(!targets.size){const child=ed.children[Math.min(range.startOffset,ed.children.length-1)];if(child?.matches(selector))targets.add(child);}}
 else {const blocks=[...ed.querySelectorAll(selector)].filter(n=>range.intersectsNode(n));for(const n of blocks)if(!blocks.some(other=>other!==n&&n.contains(other)))targets.add(n);}
 for(const n of targets){n.setAttribute('align',value);n.style.removeProperty('text-align');}
 ed.focus();sel.removeAllRanges();sel.addRange(range);alignmentRange=range.cloneRange();
 for(const button of $('toolbar').querySelectorAll('[data-cmd]'))if(alignmentCommands[button.dataset.cmd])button.setAttribute('aria-pressed',String(alignmentCommands[button.dataset.cmd]===value));
}
$('toolbar').addEventListener('pointerdown',e=>{if(e.target.closest('button')){rememberSelection();e.preventDefault();}});
$('toolbar').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault();});
$('toolbar').addEventListener('click',e=>{const b=e.target.closest('[data-cmd]');if(!b||mode!=='rich'||showing)return;if(alignmentCommands[b.dataset.cmd])applyTextAlignment(alignmentCommands[b.dataset.cmd]);else{ed.focus();document.execCommand(b.dataset.cmd,false,b.dataset.val||null);}update();});
for(const [id,cmd] of [['link','createLink'],['image','insertImage']])$(id).onclick=()=>{const url=prompt('HTTPS URL');if(url&&/^https:\/\//i.test(url)){ed.focus();document.execCommand(cmd,false,url);update()}};
ed.addEventListener('paste',e=>{const images=[...e.clipboardData.files].filter(f=>f.type.startsWith('image/'));if(images.length){e.preventDefault();addImages(images);return;}e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));update()});
function layout(){ed.hidden=showing||mode!=='rich';md.hidden=showing||mode!=='md';preview.hidden=!showing;$('toolbar').hidden=showing||mode!=='rich';$('mode').textContent=mode==='rich'?'Markdown':'Rich text';$('view').textContent=showing?'Write':'Preview';if(showing)preview.innerHTML=render(body())}
$('mode').onclick=()=>{if(mode==='rich'){md.value=body();mode='md'}else{ed.innerHTML=render(md.value);mode='rich'}showing=false;layout();update()};$('view').onclick=()=>{showing=!showing;layout()};$('save').onclick=()=>{if(save()&&saveToken())$('status').textContent='GitHub settings saved. Draft stays in this browser.'};
$('focus').onclick=()=>{const active=document.body.classList.toggle('focus-mode');$('focus').setAttribute('aria-pressed',String(active));$('focus').textContent=active?'Exit focus':'Focus';};
// Convert spaced prose hyphens, preserving Markdown syntax and protected spans.
function smartDashes(text){
 let fence=null;
 return text.split('\n').map(line=>{
  const marker=line.match(/^ {0,3}(`{3,}|~{3,})/);
  if(marker){if(!fence)fence=marker[1];else if(marker[1][0]===fence[0]&&marker[1].length>=fence.length)fence=null;return line;}
  if(fence||/^(?: {4}|\t)/.test(line)||/^\s*(?:\|.*\||\|?\s*:?-{3,})\s*$/.test(line))return line;
  const prefix=line.match(/^\s*(?:>\s*)*(?:[-+*]\s+|\d+[.)]\s+)?/)[0];
  return prefix+line.slice(prefix.length).replace(/(`+)[\s\S]*?\1|<[^>]*>|\]\([^\n]*?\)|\[[^\]]*\]:[^\n]*|[^\s]+:\/\/[^\s]+|[ \t]+-[ \t]+/g,part=>/^[ \t]+-[ \t]+$/.test(part)?part.replace('-', '–'):part);
 }).join('\n');
}
$('publish').onclick=async()=>{if($('publish').disabled)return;const title=smartDashes($('title').value.trim())||'(untitled)',date=$('date').value,time=$('time').value,repo=$('repo').value.trim(),branch=$('branch').value.trim(),token=$('token').value,content=smartDashes(body());if((editing&&!editSha)||!date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!content.trim()||!token||!branch||!/^[-\w.]+\/[-\w.]+$/.test(repo)){ $('status').textContent='Complete the post and GitHub settings first.';return }const slug=title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'post';const path=editing?`posts/${editing}.md`:`posts/${date}-${slug}-${crypto.randomUUID().slice(0,8)}.md`;if(!confirm(`Publish ${path} to ${repo}? This will be public if your repository is public.`))return;$('publish').disabled=true;try{const file=`---\ntitle: ${JSON.stringify(title)}\ndate: ${date}\ntime: "${time}"\n---\n\n${content}\n`;await commitEntry(repo,branch,token,path,file,content,title);$('status').textContent='Committed! Wait for the blog build to finish.';localStorage.removeItem('valo-draft');pending.clear();if(!editing){$('title').value='';ed.innerHTML='';md.value='';resetTimestamp();update();}if(editing){$('publish').disabled=true;location.href='/admin/'}}catch(e){$('status').textContent=e.message}finally{if(!remember.checked)tokenField.value='';$('publish').disabled=false}};update();

if(editing){$('new-entry').textContent='＋ New entry';if(!/^[a-zA-Z0-9_-]+$/.test(editing))throw Error('Invalid entry ID');$('publish').textContent='Update entry';$('publish').disabled=true;const load=document.createElement('button');load.textContent='Load entry using GitHub settings';$('token').after(load);const endpoint=()=>`https://api.github.com/repos/${$('repo').value.trim()}/contents/posts/${editing}.md`;const headers=()=>({Authorization:`Bearer ${$('token').value}`,Accept:'application/vnd.github+json','Content-Type':'application/json'});load.onclick=async()=>{try{const r=await fetch(endpoint()+'?ref='+encodeURIComponent($('branch').value),{headers:headers()});if(!r.ok)throw Error('Unable to load entry: '+r.status);const f=await r.json();const raw=new TextDecoder().decode(Uint8Array.from(atob(f.content),c=>c.charCodeAt(0)));const m=raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);const meta=Object.fromEntries(m[1].split('\n').map(x=>{const i=x.indexOf(': ');return [x.slice(0,i),x.slice(i+2)]}));$('title').value=JSON.parse(meta.title)==='(untitled)'?'':JSON.parse(meta.title);$('date').value=meta.date;$('time').value=meta.time.replace(/"/g,'');md.value=m[2].trim();ed.innerHTML=render(md.value);editSha=f.sha;$('publish').disabled=false;$('delete').hidden=false;update()}catch(e){$('status').textContent=e.message}};$('delete').onclick=async()=>{if(!editSha||!confirm('Delete this public entry?'))return;try{const r=await fetch(endpoint(),{method:'DELETE',headers:headers(),body:JSON.stringify({message:'Delete entry',sha:editSha,branch:$('branch').value})});if(!r.ok)throw Error('Delete failed: '+r.status);location.href='/'}catch(e){$('status').textContent=e.message}};}

async function commitEntry(repo,branch,token,path,file,content,title){
 const base=`https://api.github.com/repos/${repo}`;
 const headers={Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','Content-Type':'application/json'};
 async function api(url,method='GET',data){const r=await fetch(base+url,{method,headers,...(data?{body:JSON.stringify(data)}:{})});if(!r.ok)throw Error(`GitHub ${r.status}: ${url}. Pull latest changes and retry if needed.`);return r.json()}
 const ref=await api('/git/ref/heads/'+encodeURIComponent(branch));const parent=ref.object.sha;
 const head=await api('/git/commits/'+parent);
 if(editing){const current=await api('/contents/'+path+'?ref='+parent);if(current.sha!==editSha)throw Error('Entry changed since loading. Reload before editing.');}
 const tree=[{path,mode:'100644',type:'blob',content:file}];
 for(const [url,data] of pending){if(!content.includes(url))continue;const blob=await api('/git/blobs','POST',{content:data.split(',')[1],encoding:'base64'});tree.push({path:url.slice(1),mode:'100644',type:'blob',sha:blob.sha});}
 const next=await api('/git/trees','POST',{base_tree:head.tree.sha,tree});const commit=await api('/git/commits','POST',{message:`Publish ${title}`,tree:next.sha,parents:[parent]});await api('/git/refs/heads/'+encodeURIComponent(branch),'PATCH',{sha:commit.sha,force:false});
}
let savedRange=null;
$('upload').addEventListener('mousedown',e=>e.preventDefault());
$('upload').onclick=()=>{const sel=getSelection();savedRange=sel.rangeCount&&ed.contains(sel.anchorNode)?sel.getRangeAt(0).cloneRange():null;$('files').click()};
$('files').onchange=()=>{addImages([...$('files').files]);$('files').value=''};
ed.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
ed.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();savedRange=null;addImages([...e.dataTransfer.files])}});
async function addImages(files){for(const f of files){try{if(!['image/png','image/jpeg','image/webp','image/gif'].includes(f.type)||f.size>8*1024*1024)throw Error('Choose PNG, JPEG, WebP or GIF under 8 MB.');let data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});let ext=f.type.split('/')[1];if(ext!=='gif'){const im=new Image();im.src=data;await im.decode();const scale=Math.min(1,1600/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);data=c.toDataURL('image/webp',.85);ext=data.startsWith('data:image/webp')?'webp':'png';}const path=`/images/${$('date').value.slice(0,4)}/${$('date').value.slice(5,7)}/${crypto.randomUUID()}.${ext}`;pending.set(path,data);const alt=f.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9 _-]/g,'');if(mode==='md'){md.setRangeText(`\n![${alt}](${path})\n`,md.selectionStart,md.selectionEnd,'end')}else{ed.focus();const sel=getSelection();if(savedRange&&ed.contains(savedRange.commonAncestorContainer)){sel.removeAllRanges();sel.addRange(savedRange)}else{const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);sel.removeAllRanges();sel.addRange(r)}const img=document.createElement('img');img.src=data;img.alt=alt;img.dataset.path=path;const r=sel.getRangeAt(0);r.deleteContents();r.insertNode(img);r.setStartAfter(img);r.collapse(true);sel.removeAllRanges();sel.addRange(r);savedRange=r.cloneRange()}update();}catch(e){$('status').textContent=e.message}}savedRange=null;}
const theme=$('theme');function applyTheme(t){document.documentElement.dataset.theme=t;theme.setAttribute('aria-label',t==='dark'?'Switch to light theme':'Switch to dark theme');try{localStorage.setItem('valo-editor-theme',t)}catch{}}applyTheme(localStorage.getItem('valo-editor-theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));theme.onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');

// Start a fresh entry rather than restoring the current draft.
$('new-entry').addEventListener('click', e => {
  e.preventDefault();
  if ($('publish').disabled && !editing) return;
  if (editing) {
    if (editSha && !confirm('Leave this entry? Any unsaved changes will be lost.')) return;
    location.href='/admin/';
    return;
  }
  if (($('title').value.trim() || body().trim() || pending.size) && !confirm('Discard the current draft and start a new entry?')) return;
  pending.clear(); savedRange=null;
  $('title').value=''; ed.innerHTML=''; md.value=''; preview.innerHTML='';
  $('files').value=''; mode='rich'; showing=false; resetTimestamp();
  layout(); update(); $('status').textContent='New entry ready.'; $('title').focus();
});

// Image controls live outside the editable document, so they never enter Markdown.
const imageTools=document.createElement('div'); imageTools.className='image-tools'; imageTools.hidden=true;
imageTools.innerHTML='<span>Image size</span><button type="button" data-size="25">25%</button><button type="button" data-size="50">50%</button><button type="button" data-size="75">75%</button><button type="button" data-size="100">100%</button><input type="range" min="10" max="100" step="5" value="100" aria-label="Image width"><output>100%</output><select aria-label="Image alignment"><option value="center">Centre</option><option value="left">Left</option><option value="right">Right</option><option value="wrap-left">Wrap left</option><option value="wrap-right">Wrap right</option></select><button type="button" data-reset>Reset</button><button type="button" data-remove>Remove</button>';
ed.before(imageTools); let selectedImage=null;
const sizeControl=imageTools.querySelector('input'), alignControl=imageTools.querySelector('select'), sizeOutput=imageTools.querySelector('output');
function clearImageSelection(){selectedImage=null;imageTools.hidden=true;}
function selectImage(img){selectedImage=img;imageTools.hidden=false;sizeControl.value=img.dataset.width||100;sizeOutput.value=sizeControl.value+'%';alignControl.value=img.dataset.align||'center';}
function resizeImage(w){if(!selectedImage||!ed.contains(selectedImage))return;selectedImage.dataset.width=String(w);sizeControl.value=w;sizeOutput.value=w+'%';update();}
ed.addEventListener('click',e=>{if(e.target.tagName==='IMG')selectImage(e.target);else clearImageSelection()});
imageTools.addEventListener('click',e=>{if(!selectedImage||!ed.contains(selectedImage))return;const b=e.target.closest('button');if(!b)return;if(b.dataset.size)resizeImage(b.dataset.size);else if(b.hasAttribute('data-reset')){delete selectedImage.dataset.width;delete selectedImage.dataset.align;selectImage(selectedImage);update()}else if(b.hasAttribute('data-remove')){selectedImage.remove();clearImageSelection();update()}});
sizeControl.addEventListener('input',()=>resizeImage(sizeControl.value));alignControl.addEventListener('change',()=>{if(selectedImage&&ed.contains(selectedImage)){selectedImage.dataset.align=alignControl.value;update()}});
for(const id of ['mode','view','publish'])$(id).addEventListener('click',clearImageSelection);$('new-entry').addEventListener('click',clearImageSelection);
new MutationObserver(()=>{if(selectedImage&&!ed.contains(selectedImage))clearImageSelection()}).observe(ed,{childList:true,subtree:true});

$('embed-media').addEventListener('mousedown',e=>e.preventDefault());
$('embed-media').onclick=()=>{if(showing){showing=false;layout()}const sel=getSelection();const range=sel.rangeCount&&ed.contains(sel.anchorNode)?sel.getRangeAt(0).cloneRange():null;const raw=prompt('Paste a YouTube, Spotify, Vimeo, SoundCloud, Apple Music or Bandcamp embed URL');if(!raw)return;const url=raw.trim();if(!ValoMedia.resolve(url)||/[\s<>]/.test(url)){ $('status').textContent='Unsupported media URL. For Bandcamp use the EmbeddedPlayer URL.';return;}const safe=new URL(url).href.replace(/\(/g,'%28').replace(/\)/g,'%29');if(mode==='md'){md.setRangeText('\n\n[\\[Embed media\\]]('+safe+')\n\n',md.selectionStart,md.selectionEnd,'end');}else{ed.focus();const r=range||document.createRange();if(!range){r.selectNodeContents(ed);r.collapse(false)}const a=document.createElement('a');a.href=safe;a.textContent='[Embed media]';const p=document.createElement('p');p.append(a);const tail=document.createElement('p');tail.append(document.createElement('br'));r.deleteContents();let block=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement;while(block.parentElement&&block.parentElement!==ed&&block!==ed)block=block.parentElement;if(block===ed){r.insertNode(p);p.after(tail)}else{block.after(p,tail)}r.selectNodeContents(tail);r.collapse(true);sel.removeAllRanges();sel.addRange(r);}update();};
