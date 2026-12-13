(async()=>{
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error('Index unavailable');return r.json()};
const a=(url,title)=>{const el=document.createElement('a');el.href=url;el.textContent=title;el.className='channel';return el};
const recent=document.querySelector('#recent'),archive=document.querySelector('#archive'),cal=document.querySelector('#calendar');
try{const [posts,months]=await Promise.all([get('/data/recent.json'),get('/data/archive.json')]);recent.replaceChildren(...posts.map(p=>{const el=a(p.url,p.title);const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','sidebar-chevron');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','m9 6 6 6-6 6');svg.append(path);el.prepend(svg);return el}));const chevron=()=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','sidebar-chevron');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','m9 6 6 6-6 6');svg.append(path);return svg};
const span=(cls,value)=>{const el=document.createElement('span');el.className=cls;el.textContent=value;return el};
const groups=new Map();for(const m of months){const y=m.month.slice(0,4);if(!groups.has(y))groups.set(y,[]);groups.get(y).push(m)}
archive.replaceChildren();
for(const y of [...groups.keys()].sort().reverse()){
 const ms=groups.get(y).sort((a,b)=>b.month.localeCompare(a.month));const total=ms.reduce((n,m)=>n+Number(m.count),0);
 const details=document.createElement('details');details.className='archive-year';
 const summary=document.createElement('summary');summary.className='archive-year-heading';summary.append(chevron(),span('archive-year-label',y),span('archive-count',`${total} ${total===1?'entry':'entries'}`));
 const list=document.createElement('div');list.className='archive-months';
 for(const m of ms){const label=new Date(Number(y),Number(m.month.slice(5,7))-1,1).toLocaleDateString('en-GB',{month:'long'});const link=a(m.url,label);link.classList.add('archive-month');link.replaceChildren(span('archive-month-label',label),span('archive-count',String(m.count)),chevron());link.setAttribute('aria-label',`${label} ${y}, ${m.count} ${m.count===1?'entry':'entries'}`);list.append(link)}
 const wrapper=document.createElement('div');wrapper.className='archive-year-row';
 const view=a('/archive/'+y+'/','View');view.className='archive-year-view';view.setAttribute('aria-label','View '+y+' archive');
 details.append(summary,list);wrapper.append(details,view);archive.append(wrapper);
}
if(!groups.size)archive.append(span('archive-empty','No entries yet.'));
let now=new Date(),year=now.getFullYear(),month=now.getMonth(),version=0;
async function draw(){const v=++version;const key=`${year}-${String(month+1).padStart(2,'0')}`,info=months.find(m=>m.month===key);let entries=[];if(info)entries=await get('/data/'+key.replace('-','/')+'.json');if(v!==version)return;cal.replaceChildren();const head=document.createElement('div');head.className='calendar-head';const label=document.createElement('strong');label.textContent=new Date(year,month,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'});function arrow(delta){const b=document.createElement('button');b.textContent=delta<0?'‹':'›';b.setAttribute('aria-label',delta<0?'Previous month':'Next month');b.onclick=()=>{const d=new Date(year,month+delta,1);year=d.getFullYear();month=d.getMonth();draw().catch(()=>cal.textContent='Calendar unavailable')};return b}head.append(arrow(-1),label,arrow(1));cal.append(head);const grid=document.createElement('div');grid.className='calendar-grid';for(const d of ['M','T','W','T','F','S','S']){const e=document.createElement('small');e.textContent=d;grid.append(e)}for(let i=0;i<(new Date(year,month,1).getDay()+6)%7;i++)grid.append(document.createElement('span'));for(let d=1;d<=new Date(year,month+1,0).getDate();d++){const day=String(d).padStart(2,'0'),ps=entries.filter(p=>p.date===key+'-'+day);const el=ps.length?a(ps.length===1?ps[0].url:info.url+'#day-'+day,String(d)):document.createElement('span');el.textContent=d;el.className=ps.length?'has-entry':'';if(ps.length)el.title=ps.map(p=>p.title).join('\n');if(year===now.getFullYear()&&month===now.getMonth()&&d===now.getDate())el.classList.add('today');grid.append(el)}cal.append(grid)}
await draw();
}catch(e){cal.textContent='Calendar unavailable';}
})();
