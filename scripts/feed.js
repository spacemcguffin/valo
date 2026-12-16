

const $ = s => document.querySelector(s);
const feed = $('#feed'), search = $('#search'), archive = $('#archive');
const normalizeSearch = text => text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

const entries = [...$('#entries').content.querySelectorAll('article')].map((node,index)=>({node,index,id:node.id,number:node.dataset.number,year:node.dataset.year,date:node.dataset.date,time:node.dataset.time,title:node.querySelector('h2').textContent,text:normalizeSearch(node.textContent)}));

entries.sort((a,b)=>b.date.localeCompare(a.date)||(b.time||'').localeCompare(a.time||'')||b.index-a.index);
function formatTime(time){const [h,m]=time.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')}${h<12?'am':'pm'}`;}
const pageSize = 10;
let order='newest', page=1, selected='all', selectedMonth='all', activeId='';
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
const viewSelect=$('#view-mode'), randomButton=$('#random-entry');
let viewMode='full';
try { const saved=localStorage.getItem('valo-feed-view'); if(['full','preview','compact'].includes(saved))viewMode=saved; } catch {}
viewSelect.value=viewMode;
const overrides=new Map();
function configureEntry(post,p){
 const body=post.querySelector('.body'), heading=post.querySelector('h2');
 if(!body)return;
 const plain=body.textContent.replace(/\s+/g,' ').trim();
 const excerpt=make('p','entry-excerpt',plain.length>260?plain.slice(0,260).replace(/\s+\S*$/,'')+'…':plain);
 const toggle=make('button','entry-toggle');toggle.type='button';
 body.id='body-'+p.id;toggle.setAttribute('aria-controls',body.id);
 const update=()=>{const expanded=overrides.get(p.id)??(viewMode==='full');body.hidden=!expanded;excerpt.hidden=expanded||viewMode!=='preview'||!plain;toggle.setAttribute('aria-expanded',String(expanded));toggle.textContent=expanded?'Collapse entry':'Expand entry';post.classList.toggle('entry-collapsed',!expanded);};
 toggle.onclick=()=>{overrides.set(p.id,toggle.getAttribute('aria-expanded')!=='true');update();};
 heading.after(toggle,excerpt);update();
}
viewSelect.onchange=()=>{viewMode=viewSelect.value;overrides.clear();try{localStorage.setItem('valo-feed-view',viewMode)}catch{};render();};
randomButton.disabled=!entries.length;
randomButton.onclick=()=>{if(entries.length)location.assign(entries[Math.floor(Math.random()*entries.length)].node.dataset.url);};
const yearFilter=$('#year-filter'), monthFilter=$('#month-filter');
const years=[...new Set(entries.map(p=>p.year))].sort().reverse();
const monthName=m=>new Date(2000,Number(m)-1,1).toLocaleDateString('en-GB',{month:'long'});
function syncFilters(){
 yearFilter.replaceChildren(new Option('All years','all'),...years.map(y=>new Option(y,y)));
 yearFilter.hidden=years.length<2; yearFilter.value=selected;
 const year=selected==='all'&&years.length===1?years[0]:selected;
 const months=[...new Set(entries.filter(p=>p.year===year).map(p=>p.date.slice(5,7)))].sort().reverse();
 monthFilter.hidden=year==='all'||months.length<2;
 if(!months.includes(selectedMonth))selectedMonth='all';
 monthFilter.replaceChildren(new Option('All months','all'),...months.map(m=>new Option(monthName(m),m)));
 monthFilter.value=selectedMonth;
}
function resetView(){page=1;activeId='';history.replaceState(null,'',location.pathname+location.search);render()}
yearFilter.onchange=()=>{selected=yearFilter.value;selectedMonth='all';syncFilters();resetView()};
monthFilter.onchange=()=>{selectedMonth=monthFilter.value;resetView()};
function groupList(){const list=entries.filter(p=>(selected==='all'||p.year===selected)&&(selectedMonth==='all'||p.date.slice(5,7)===selectedMonth));return order==='oldest'?list.reverse():list}
function choose(year){selected=year;selectedMonth='all';syncFilters();activeId='';page=1;search.value='';history.replaceState(null,'',location.pathname+location.search);render();document.body.classList.remove('open')}
function highlight(q){for(const root of feed.querySelectorAll('h2,.body,.entry-excerpt')){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);for(const n of nodes){const t=n.nodeValue,l=normalizeSearch(t);let i=0,j=l.indexOf(q);if(j<0)continue;const f=document.createDocumentFragment();while(j>=0){f.append(t.slice(i,j),make('mark','',t.slice(j,j+q.length)));i=j+q.length;j=l.indexOf(q,i)}f.append(t.slice(i));n.replaceWith(f)}}}
function render(){cancelPageTransition();const q=normalizeSearch(search.value.trim()),list=q?groupList().filter(p=>/^#\d+$/.test(q)?Number(p.number)===Number(q.slice(1)):p.text.includes(q)):groupList(),pages=Math.max(1,Math.ceil(list.length/pageSize));page=Math.max(1,Math.min(page,pages));const start=(page-1)*pageSize;$('#heading').textContent=q?'search results':(selectedMonth!=='all'?monthName(selectedMonth)+' '+(selected==='all'?years[0]:selected):(selected==='all'?'All Entries':selected));$('#total').textContent=list.length+' '+(list.length===1?'entry':'entries');$('#all')?.classList.toggle('active',!q&&selected==='all');archive.querySelectorAll('[data-entry],[data-group]').forEach(el=>el.classList.toggle('active',!q&&(activeId?el.dataset.entry===activeId:el.dataset.group===selected)));feed.dataset.view=viewMode;feed.replaceChildren();let prevYear='';for(const p of list.slice(start,start+pageSize)){if(selected==='all'&&!q&&prevYear&&p.year!==prevYear){const banner=make('div','year-banner');banner.append(make('h2','',p.year),make('p','',list.filter(x=>x.year===p.year).length+' '+(q?'matching entries':'entries')));feed.append(banner);}else if(prevYear){const divider=make('div','entry-divider');divider.setAttribute('aria-hidden','true');feed.append(divider);}prevYear=p.year;const post=p.node.cloneNode(true);post.className='post';const content=make('div');const by=make('div','byline');by.append(make('span','time',new Date(p.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+(p.time?' · '+formatTime(p.time):'')));if(p.number)by.append(make('span','entry-number','#'+p.number));const heading=post.querySelector('h2');heading.classList.add('entry-heading');const permalink=make('a','title-text',p.title);permalink.href=p.node.dataset.url;heading.replaceChildren(permalink);content.append(by,...post.childNodes);const avatar=make('img','avatar');avatar.src='/images/avatar.png';avatar.alt='';avatar.width=40;avatar.height=40;avatar.loading='lazy';post.append(avatar,content);configureEntry(post,p);feed.append(post)}if(!list.length)feed.append(make('div','empty','No matching entries.'));if(q)highlight(q);
 const nav=make('nav','pagination');nav.setAttribute('aria-label','Entry pages');function button(text,target,number=false){const b=make('button',number?'number':'',text);b.disabled=target<1||target>pages;if(number&&target===page)b.setAttribute('aria-current','page');b.onclick=()=>changePage(target);nav.append(b)}button('‹ Newer',page-1);let last=0;for(let i=1;i<=pages;i++){if(pages>9&&i!==1&&i!==pages&&Math.abs(i-page)>2)continue;if(last&&i-last>1)nav.append(make('span','ellipsis','…'));button(i,i,true);last=i}button('Older ›',page+1);feed.append(nav,make('p','page-info',`${list.length?start+1:0}–${Math.min(start+pageSize,list.length)} of ${list.length} entries`));(window.matchMedia('(max-width: 700px)').matches ? feed.closest('.main') : feed).scrollTo({top:0,behavior:'instant'});
}
let pageTransition;
function cancelPageTransition(){
 if(!pageTransition)return;
 const animation=pageTransition;
 pageTransition=null;
 animation.onfinish=null;
 animation.cancel();
}
function changePage(target){
 if(target===page)return;
 cancelPageTransition();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const update=()=>{page=target;activeId='';history.replaceState(null,'',location.pathname+location.search);render()};
 if(reduced||!feed.animate){update();return;}
 const fade=feed.animate([{opacity:1},{opacity:0}],{duration:180,easing:'ease-in',fill:'forwards'});
 pageTransition=fade;
 fade.onfinish=()=>{if(pageTransition!==fade)return;update();fade.cancel();pageTransition=feed.animate([{opacity:0},{opacity:1}],{duration:350,easing:'ease-out'});};
}
function jump(){cancelPageTransition();const p=entries.find(p=>'#'+p.id===location.hash);if(!p)return;selected=years.length>1?p.year:'all';selectedMonth='all';syncFilters();activeId=p.id;search.value='';page=1+Math.floor(groupList().indexOf(p)/pageSize);render();feed.querySelector('#'+CSS.escape(p.id))?.scrollIntoView({block:'start',behavior:'instant'});document.body.classList.remove('open')}
$('#order').onchange=e=>{order=e.target.value;page=1;activeId='';history.replaceState(null,'',location.pathname+location.search);render()};search.oninput=()=>{page=1;activeId='';history.replaceState(null,'',location.pathname+location.search);render()};$('.menu').onclick=()=>document.body.classList.toggle('open');$('.overlay').onclick=()=>document.body.classList.remove('open');
syncFilters();render();jump();window.addEventListener('hashchange',jump);

