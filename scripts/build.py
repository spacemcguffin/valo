from pathlib import Path
from datetime import date as Date, datetime
from urllib.parse import quote
import json, html, re
import mistune, bleach

root = Path(__file__).resolve().parent.parent
escape = html.escape
def image_attribute(tag, name, value):
    if name in ('src', 'alt', 'title'):
        return True
    if name == 'data-width':
        return bool(re.fullmatch(r'(?:[1-9]0|[1-9]5|100)', value))
    if name == 'data-align':
        return value in ('left', 'center', 'right', 'wrap-left', 'wrap-right')
    return False

posts = []
for p in sorted((root / 'posts').glob('*.md'), reverse=True):
    m = re.match(r'^---\n(.*?)\n---\n(.*)$', p.read_text(encoding='utf-8'), re.S)
    if not m:
        continue
    meta = dict(line.split(': ', 1) for line in m[1].splitlines() if ': ' in line)
    title = json.loads(meta.get('title', '"(untitled)"')).strip() or '(untitled)'
    date = Date.fromisoformat(meta['date']).isoformat()
    time = meta.get('time', '').strip().strip('"\'')
    if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d', time):
        time = ''
    content = bleach.clean(mistune.html(m[2]), tags=['p','h1','h2','h3','h4','strong','em','a','img','ul','ol','li','blockquote','pre','code','hr','br','u','del','s','strike'], attributes={'a':['href','title'],'img':image_attribute}, strip=True)
    slug = re.sub(r'-[0-9a-f]{8}$', '', re.sub(r'^\d{4}-\d{2}-\d{2}-', '', p.stem)) or 'post'
    posts.append(dict(id=p.stem, title=title, date=date, time=time, body=content, slug=slug, year=date[:4]))
ledger_path = root / 'entry-numbers.json'
ledger = json.loads(ledger_path.read_text()) if ledger_path.exists() else {}
for p in sorted(posts, key=lambda p: (p['date'], p['time'], p['id'])):
    if p['id'] not in ledger:
        ledger[p['id']] = max(ledger.values(), default=0) + 1
    p['number'] = str(ledger[p['id']]).zfill(3)
    source = root / 'posts' / (p['id'] + '.md')
    raw = source.read_text(encoding='utf-8')
    head, body = raw[4:].split('\n---\n', 1)
    updated = re.sub(r'^number:.*\n?', '', head, flags=re.M).rstrip() + '\nnumber: ' + str(ledger[p['id']])
    result = '---\n' + updated + '\n---\n' + body
    if result != raw: source.write_text(result, encoding='utf-8')
ledger_path.write_text(json.dumps(ledger, indent=2)+'\n', encoding='utf-8')
posts.sort(key=lambda p: (p['date'], p['time'], p['id']), reverse=True)
# Keep assigned URLs stable when new entries share a title.
manifest = root / 'permalinks.json'
urls = json.loads(manifest.read_text(encoding='utf-8')) if manifest.exists() else {}
used = set(urls.values())
for p in posts:
    if p['id'] not in urls:
        base = f"archive/{p['date'][:7].replace(chr(45),chr(47))}/{p['slug']}"
        candidate = base
        n = 2
        while candidate in used :
            candidate = f'{base}-{n}'
            n += 1
        urls[p['id']] = candidate
        used.add(candidate)
    p['url'] = '/' + '/'.join(quote(s, safe='') for s in urls[p['id']].split('/')) + '/'

def adjacent(p, direction, kind="entry"):
    if not p:
        return ''
    older = direction == 'prev'
    label = ('Previous ' if older else 'Next ') + kind
    path = 'm15 18-6-6 6-6' if older else 'm9 18 6-6-6-6'
    icon = f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{path}"/></svg>'
    text = f'<span><small>{label}</small><strong>{escape(p["title"])}</strong></span>'
    return f'<a class="neighbor {direction}" rel="{direction}" href="{escape(p["url"])}">' + (icon + text if older else text + icon) + '</a>'

def display_time(value):
    return datetime.strptime(value, '%H:%M').strftime('%I:%M%p').lstrip('0').lower() if value else ''

template = (root / 'templates/entry.html').read_text(encoding='utf-8')
articles = []
for i, p in enumerate(posts):
    day = Date.fromisoformat(p['date'])
    stamp = day.strftime('%a. ') + day.strftime('%d %B %Y').lstrip('0')
    if p['time']:
        stamp += ' · ' + datetime.strptime(p['time'], '%H:%M').strftime('%I:%M%p').lstrip('0').lower()
    desc = ' '.join(bleach.clean(p['body'], tags=[], strip=True).split())[:180]
    values = dict(TITLE=escape(p['title']), URL='https://valo.lc'+escape(p['url']), DESC=escape(html.unescape(desc)), DATE=escape(stamp), NUMBER=p["number"], BODY=p['body'], MONTHLABEL=escape(day.strftime("%B %Y")), MONTH="/archive/"+p["date"][:7].replace("-","/")+"/", ID=escape(p["id"]), PREV=adjacent(posts[i+1] if i+1<len(posts) else None,'prev'), NEXT=adjacent(posts[i-1] if i else None,'next'))
    target = root / urls[p['id']] / 'index.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(re.sub(r'@@([A-Z]+)@@', lambda m: values[m[1]], template), encoding='utf-8')
    attrs = ' '.join(f'{k}="{escape(p[v])}"' for k,v in [('id','id'),('data-year','year'),('data-date','date'),('data-time','time'),('data-url','url'),('data-number','number')])
    articles.append(f'<article {attrs}><h2>{escape(p["title"])}</h2><div class="body">{p["body"]}</div></article>')
# Remove generated pages for deleted posts, retaining reserved URLs.
for key, path in urls.items():
    if key not in {p['id'] for p in posts}:
        (root / path / 'index.html').unlink(missing_ok=True)
manifest.write_text(json.dumps(urls, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
(root / 'index.html').write_text((root / 'templates/home.html').read_text(encoding='utf-8').replace('<!-- POSTS -->', '\n'.join(articles)), encoding='utf-8')

from collections import defaultdict
from xml.etree.ElementTree import Element, SubElement, tostring
from email.utils import format_datetime
from datetime import timezone
import shutil
# Rebuild archive listings and indexes; permanent entry paths are reserved above.
groups=defaultdict(list)
for p in posts: groups[p['date'][:7]].append(p)
data=root/'data'
if data.exists(): shutil.rmtree(data)
data.mkdir()
def dump(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True); path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
def metadata(p): return {k:p[k] for k in ('id','title','date','time','url','number')}
def monthurl(m): return '/archive/'+m.replace('-','/')+'/'
def monthname(m): return datetime.strptime(m,'%Y-%m').strftime('%B %Y')
months=sorted(groups,reverse=True)
index=[dict(month=m,title=monthname(m),count=len(groups[m]),url=monthurl(m)) for m in months]
dump(data/'archive.json',index); dump(data/'recent.json',[metadata(p) for p in posts[:5]])
layout=(root/'templates/archive.html').read_text()
# Track generated listing pages separately from entry pages.
listing_manifest=root/'archive-pages.json'
old=json.loads(listing_manifest.read_text()) if listing_manifest.exists() else []
new=[]
def page(url,title,body,heading=None):
    path=url.strip('/')+'/index.html'; new.append(path); target=root/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_text(layout.replace('@@TITLE@@',escape(title)).replace('@@HEADING@@',heading if heading is not None else f'<h1>{escape(title)}</h1>').replace('@@BODY@@',body),encoding='utf-8')
def link(url,title): return f'<a href="{escape(url)}">{escape(title)}</a>'
def tiles(ms):
    return '<div class="month-grid">'+''.join(f'<a href="{monthurl(m)}"><span>{datetime.strptime(m,"%Y-%m").strftime("%B")}</span><small>{len(groups[m])} {"entry" if len(groups[m])==1 else "entries"}</small></a>' for m in sorted(ms))+'</div>'
years=sorted({m[:4] for m in months},reverse=True)
def year_section(y):
    ms=[m for m in months if m.startswith(y)]
    count=sum(len(groups[m]) for m in ms)
    return f'<section class="archive-year"><header><h2>{link("/archive/"+y+"/",y)}</h2><span>{count} {"entry" if count==1 else "entries"}</span></header>{tiles(ms)}</section>'
page('/archive/','Complete Archive',''.join(year_section(y) for y in years) or '<p>No entries yet.</p>')
for y in years: page('/archive/'+y+'/',y,tiles([m for m in months if m.startswith(y)]))
def month_arrow(m,direction):
    if not m: return '<span class="month-arrow-placeholder" aria-hidden="true"></span>'
    path='m15 18-6-6 6-6' if direction=='prev' else 'm9 18 6-6-6-6'
    label=('Previous' if direction=='prev' else 'Next')+' month: '+monthname(m)
    return f'<a class="month-arrow" rel="{direction}" href="{monthurl(m)}" aria-label="{escape(label)}" title="{escape(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{path}"/></svg></a>'
for i,m in enumerate(months):
    dump(data/(m.replace('-','/')+'.json'),[metadata(p) for p in groups[m]])
    days=defaultdict(list)
    for p in reversed(groups[m]): days[p['date']].append(p)
    body=''.join(f'<section id="day-{d[-2:]}"><h2>{Date.fromisoformat(d).strftime("%d %B").lstrip("0")}</h2>'+''.join(f'<div class="archive-row"><time>{escape(display_time(p["time"]))}</time>{link(p["url"],p["title"])}<small class="entry-number">#{p["number"]}</small></div>' for p in ps)+'</section>' for d,ps in days.items())
    body += '<nav class="monthly-actions" aria-label="Archive navigation"><div class="entry-archive-link"><a class="neighbor" href="/archive/"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg><strong>All Months</strong></a></div><a class="back-to-top" href="#top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>Back to top</a></nav>'
    heading='<div class="month-heading">'+month_arrow(months[i+1] if i+1<len(months) else None,"prev")+f'<h1>{escape(monthname(m))}</h1>'+month_arrow(months[i-1] if i else None,"next")+'</div>'
    page(monthurl(m),monthname(m),body,heading)
for path in set(old)-set(new): (root/path).unlink(missing_ok=True)
listing_manifest.write_text(json.dumps(new))
rss=Element('rss',version='2.0'); channel=SubElement(rss,'channel')
for k,v in [('title','valo.lc'),('link','https://valo.lc/'),('description','Personal diary')]: SubElement(channel,k).text=v
for p in posts[:20]:
    item=SubElement(channel,'item'); url='https://valo.lc'+p['url']
    for k,v in [('title',p['title']),('link',url),('guid',url),('description',p['body'])]: SubElement(item,k).text=v
(root/'rss.xml').write_bytes(tostring(rss,encoding='utf-8',xml_declaration=True))
