import json, gzip, re, sys, time
from pathlib import Path
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor
out = Path('.collection/spec-month')
html = 'https://html.spec.whatwg.org/commit-snapshots/'
css = 'https://www.w3.org/TR/2026/CRD-css-color-4-'
versions = {'html': [('2026-10', '404b3eb14a7a936dddefb2d78e224dbeb01d2358')] +
    [(x['day'], x['sha']) for x in sorted(json.loads((out/'diffs.json').read_bytes()),key=lambda x:x['time']) if x['repo']=='whatwg/html'],
    'css': [(f'2026-{d[:2]}-{d[2:]}','2026'+d) for d in '1029 1101 1103 1112 1118 1123'.split()]}
def url(key):
    return (html if len(key)==40 else css)+key+'/'
def cache(key):
    p=out/(key+'.gz')
    if p.exists(): return
    for attempt in range(4):
        try:
            with urlopen(Request(url(key),headers={'Accept-Encoding':'gzip'}),timeout=60) as r:
                b=r.read()
                if not b.startswith(b'\x1f\x8b'): b=gzip.compress(b,2)
                if key.encode() not in gzip.decompress(b): raise ValueError(key)
                p.write_bytes(b)
                return
        except Exception as e:
            print(key,e,flush=True)
            if attempt==3: raise
            time.sleep(2**attempt)
if '--download' in sys.argv:
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(cache,[k for group in versions.values() for _,k in group]))
    sys.exit()
# Run with lxml installed, after --download. Outputs stay inside the ignored cache.
sys.path.insert(0,str(out/'lib'))
from lxml import html as dom
from difflib import SequenceMatcher
from urllib.parse import urlsplit, unquote
from collections import defaultdict
anchors=defaultdict(set)
for fid,feature in json.loads(Path('catalog.json').read_bytes())['features'].items():
    for compat in feature['compat_features']:
        attr=re.fullmatch(r'html[.]elements[.]([a-z0-9]+)[.]([a-z0-9-]+)',compat)
        if attr: anchors['compat','attr-'+attr[1]+'-'+attr[2]].add(fid)
    for spec in feature['spec']:
        u=urlsplit(spec)
        if not u.fragment: continue
        if u.hostname=='html.spec.whatwg.org': group='html'
        elif u.hostname=='drafts.csswg.org' and u.path=='/css-color-4/': group='css'
        else: continue
        anchors[group,unquote(u.fragment)].add(fid)

def extract(group,key):
    path=out/(key+'.blocks.gz')
    if path.exists(): return json.loads(gzip.decompress(path.read_bytes()))
    root=dom.fromstring(gzip.decompress((out/(key+'.gz')).read_bytes()).decode('utf8'))
    result=[]
    heads=[]
    active=False
    boundary=set('p div dd dt li ul ol dl pre tr blockquote aside section figure figcaption table address summary details'.split())
    skip=set('script style nav template noscript svg'.split())
    buf=[]
    ids=set()
    def flush():
        s=' '.join(''.join(buf).split())
        if s and active: result.append([s,list(heads),sorted(ids)])
        buf.clear()
        ids.clear()
    def walk(el):
        nonlocal active
        tag=el.tag
        if not isinstance(tag,str) or tag in skip: return
        i=el.get('id','')
        cls=el.get('class','').split()
        if any(c in ('self-link','secno','heading-settled','mdn-anno','dfn-panel','wpt-tests-block','annotation','toc','wpt-tests','wpt-tracking') for c in cls): return
        heading=tag in ('h2','h3','h4','h5','h6')
        if heading or tag in boundary: flush()
        if heading:
            if tag=='h2': active=i not in ('table-of-contents','contents','index','references','acknowledgments','ipr','property-index','idl-index','toc','abstract','sotd','changes','indices','conformance','index-defined-here','index-defined-elsewhere')
            while heads and heads[-1][0]>=tag: heads.pop()
            heads.append((tag,i))
        if i and active: ids.add(i)
        if tag in ('br','td','th'): buf.append(' ')
        if el.text: buf.append(el.text)
        for child in el:
            walk(child)
            if child.tail: buf.append(child.tail)
        if heading or tag in boundary: flush()
    walk(root.find('body'))
    flush()
    path.write_bytes(gzip.compress(json.dumps(result,ensure_ascii=False).encode(),2))
    return result

def compare(group,old,new):
    def match(blocks):
        direct=set()
        inherited=set()
        compat=set()
        for _,heads,ids in blocks:
            for i in ids: direct.update(anchors.get((group,i),()))
            if group=='html':
                for i in ids: compat.update(anchors.get(('compat',i),()))
            for _,i in reversed(heads):
                if (group,i) in anchors:
                    inherited.update(anchors[group,i])
                    break
        return sorted(direct),sorted(inherited),sorted(compat)
    a,b=([x[0] for x in ls] for ls in (old,new))
    for op,i,j,k,l in SequenceMatcher(None,a,b).get_opcodes():
        if op=='equal': continue
        for n in range(max(j-i,l-k)):
            left=old[i+n] if i+n<j else None
            right=new[k+n] if k+n<l else None
            blocks=[x for x in (left,right) if x]
            direct,near,compat=match(blocks)
            yield [left[0] if left else '',right[0] if right else '',blocks[-1][1][-1][1],direct,near,compat]

events=[]
for g,series in versions.items():
    prev=None
    for date,key in series:
        blocks=extract(g,key)
        if prev is not None:
            changes=list(compare(g,prev,blocks))
            events.append([g,date,url(last),url(key),changes])
            print(date,key[:8],len(blocks),len(changes),flush=True)
        prev,last=blocks,key
(out/'rendered.json').write_text(json.dumps(events,ensure_ascii=False),encoding='utf8')
from html import escape
def markup(a,b):
    tokenize=lambda s: re.findall(r'\w+|\s+|[^\w\s]',s)
    x,y=tokenize(a),tokenize(b)
    s=''
    for op,i,j,k,l in SequenceMatcher(None,x,y).get_opcodes():
        if op=='equal': s+=escape(''.join(x[i:j]))
        else:
            if i<j: s+='<del>'+escape(''.join(x[i:j]))+'</del>'
            if k<l: s+='<ins>'+escape(''.join(y[k:l]))+'</ins>'
    return s
page=['''<!doctype html><html lang=ko><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>명세 변경 비교 · 2026.11</title>
<style>
body{max-width:960px;margin:auto;padding:24px;font:15px/1.7 system-ui;color:#202737;background:#f6f7f9;overflow-wrap:anywhere}
nav{position:sticky;top:0;background:#f6f7f9;padding:12px 0}select,input,details{background:white;border:1px solid #dfe4eb;padding:10px;border-radius:9px;margin:3px 0}summary{cursor:pointer;font-weight:600}article{padding:16px 6px;border-top:1px solid #eee}small,a{color:#4055a0}ins,del{padding:1px 2px}del{background:#ffdddd;color:#882327}ins{background:#d3f7e0;color:#105531;text-decoration:none}input{max-width:45%}
</style><h1>명세 변경 비교 · 2026.11</h1>
<p>빌드된 HTML 본문 기준 · <del>삭제</del> <ins>추가</ins> · 기능 ID는 카탈로그의 명세 링크 또는 MDN 속성 키와 대조한 후보입니다. 절 일치는 해당 절 안의 다른 기능도 포함할 수 있습니다.</p>
<nav><select id=g><option value="">전체 명세</option><option>html</option><option>css</option></select>
<select id=m><option value="">전체 연결 상태</option><option>직접</option><option>MDN</option><option>절</option><option>미연결</option></select>
<input type=search placeholder="기능 ID, 본문, 절 검색" id=q> <span id=count></span></nav>''']
for group,date,before,after,changes in reversed(events):
    if not changes: continue
    name='HTML' if group=='html' else 'CSS Color 4'
    page.append(f'<details data-g="{group}"><summary>{date} · {name} · {after.split("/")[-2][:8]} · <span></span></summary>')
    for a,b,fragment,d,h,c in changes:
        kind='직접' if d else 'MDN' if c else '절' if h else '미연결'
        frag=escape(fragment,quote=True)
        page.append(f'<article data-m="{kind}"><small>{kind} {escape(", ".join(d or c or h))} · #{frag} · <a target="_blank" href="{before}#{frag}">이전</a> ↗ <a target="_blank" href="{after}#{frag}">이후</a> ↗</small><div>{markup(a,b)}</div></article>')
    page.append('</details>')
page.append('''<script>
const [group,method,query,count]=['g','m','q','count'].map(id=>document.getElementById(id))
function filter(){
 let total=0
 for(const el of document.querySelectorAll('details')){
 let n=0
 for(const row of el.querySelectorAll('article')){
 row.hidden=!!((group.value&&group.value!==el.dataset.g)||(method.value&&method.value!==row.dataset.m)||!row.textContent.toLowerCase().includes(query.value.toLowerCase()))
 if(!row.hidden)n++
 }
 el.hidden=!n
 el.querySelector('span').textContent=n+'건'
 total+=n
 }
 count.textContent=total+'건'
}
document.oninput=filter;filter()
</script></html>''')
(out/'rendered.html').write_text(''.join(page),encoding='utf8')
for g in versions:
    batches=[e[-1] for e in events if e[0]==g]
    for label,test in [('all',lambda r:True),('direct',lambda r:r[3]),('with_mdn',lambda r:r[3] or r[5]),('either',lambda r:r[3] or r[5] or r[4])]:
        selected=[r for batch in batches for r in batch if test(r)]
        print(g,label,len(selected),sum(any(test(r) for r in batch) for batch in batches),len({fid for r in selected for fid in (r[3] or r[5] or r[4])}),sum(len(r[3] or r[5] or r[4])>1 for r in selected))
