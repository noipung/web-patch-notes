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
    path=out/(key+'.refs-v1.gz')
    if path.exists(): return json.loads(gzip.decompress(path.read_bytes()))
    root=dom.fromstring(gzip.decompress((out/(key+'.gz')).read_bytes()).decode('utf8'))
    result=[]
    heads=[]
    active=False
    boundary=set('p div dd dt li ul ol dl pre tr blockquote aside section figure figcaption table address summary details'.split())
    skip=set('script style nav template noscript svg'.split())
    buf=[]
    ids=set()
    links=set()
    defs=set()
    scope=set()
    last_dt={}
    def flush():
        s=' '.join(''.join(buf).split())
        if s and active: result.append([s,list(heads),sorted(ids),sorted(links),sorted(defs),sorted(scope)])
        links.clear()
        defs.clear()
        buf.clear()
        ids.clear()
    def walk(el):
        nonlocal active,scope
        tag=el.tag
        if not isinstance(tag,str) or tag in skip: return
        i=el.get('id','')
        cls=el.get('class','').split()
        if any(c in ('self-link','secno','heading-settled','mdn-anno','dfn-panel','wpt-tests-block','annotation','toc','wpt-tests','wpt-tracking') for c in cls): return
        heading=tag in ('h2','h3','h4','h5','h6')
        if heading or tag in boundary: flush()
        parent_scope=scope
        if tag=='dd':
            scope=scope | last_dt.get(el.getparent(),set())
        elif tag in ('ol','ul','div','li','section') and active:
            if i: scope=scope | {i}
            prev=el.getprevious()
            if tag in ('ol','ul') and prev is not None and prev.tag=='p':
                scope=scope | set(prev.xpath('.//dfn/@id'))
        if tag=='a' and el.get('href','').startswith('#'):
            links.add(unquote(el.get('href')[1:]))
        if tag=='dfn' and i: defs.add(i)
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
        if tag=='dt': last_dt[el.getparent()]=defs.copy()
        if heading or tag in boundary: flush()
        scope=parent_scope
    walk(root.find('body'))
    flush()
    path.write_bytes(gzip.compress(json.dumps(result,ensure_ascii=False).encode(),2))
    return result

def compare(group,old,new):
    def match(blocks):
        direct=set()
        inherited=set()
        compat=set()
        for _,heads,ids,*_ in blocks:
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
            yield [left[0] if left else '',right[0] if right else '',blocks[-1][1][-1][1],direct,near,compat,left,right]

if '--prepare' in sys.argv:
    for group,series in versions.items():
        for _,key in series:
            extract(group,key)
    sys.exit()

# Only use identifiers from the catalog. No fuzzy matching of prose.
aliases=defaultdict(set)
calls=defaultdict(set)
for fid,f in json.loads(Path('catalog.json').read_bytes())['features'].items():
    for key in f['compat_features']:
        parts=key.split('.')
        if key.startswith('api.') and len(parts)==3:
            owner,member=parts[1],parts[2].removesuffix('_static')
            aliases['html','dom-'+owner.lower()+'-'+member.lower()].add(fid)
            if len(member)>=6 and any(ch.isupper() for ch in member):
                calls['html',member].add(fid)
        if key.startswith('html.elements.') and len(parts)==3:
            aliases['html','the-'+parts[2]+'-element'].add(fid)
        if key.startswith('css.types.color.') and len(parts)==4:
            calls['css',parts[3]].add(fid)
            aliases['css','funcdef-'+parts[3]].add(fid)
        if key.startswith('css.properties.') and len(parts)==3:
            aliases['css','propdef-'+parts[2]].add(fid)

def candidates(g,ref):
    return (set(anchors.get((g,ref),())) | set(aliases.get((g,ref),())) |
            (set(anchors.get(('compat',ref),())) if g=='html' else set()))

def definitions(g,blocks):
    # One hop only, from a defined target to its nearest catalog section.
    index={}
    for _,heads,_,_,defs,_ in blocks:
        if not defs: continue
        for _,h in reversed(heads):
            if (g,h) in anchors:
                for ref in defs: index[ref]=anchors[g,h]
                break
    return index

def rank(g,row,indices):
    a,b,section,d,h,c,left,right=row
    evidence=defaultdict(lambda:defaultdict(set))
    def add(rule,ref,features):
        for fid in features: evidence[fid][rule].add(ref)
    add('직접',section,d)
    add('MDN',section,c)
    add('절',section,h)
    refs=[]
    for block,index in zip((left,right),indices):
        if not block:
            refs.append(set())
            continue
        text,heads,ids,links,defs,scope=block
        refs.append(set(links+defs))
        for ref in links:
            exact=candidates(g,ref)
            if exact: add('링크',ref,exact)
            else: add('참조 절',ref,index.get(ref,()))
        for ref in defs+scope:
            add('정의 범위',ref,candidates(g,ref))
    for ref in refs[0]^refs[1]:
        add('변경 ID',ref,candidates(g,ref))
    def names(text):
        return set(re.findall(r'(?<![\w-])([a-zA-Z][\w-]*)\(',text))
    for name in names(a)^names(b):
        found=calls.get((g,name),())
        if len(found)==1: add('변경 호출',name,found)
    priority=['직접','MDN','정의 범위','변경 ID','변경 호출','절','링크','참조 절']
    def score(fid):
        return tuple(rule in evidence[fid] for rule in priority)
    best=max(map(score,evidence),default=())
    top=sorted(fid for fid in evidence if score(fid)==best)
    kind=next((rule for rule in priority if top and rule in evidence[top[0]]),'미연결')
    return row[:6]+[top,kind,{fid:{k:sorted(v) for k,v in rules.items()} for fid,rules in evidence.items()}]

events=[]
for g,series in versions.items():
    prev=None
    for date,key in series:
        blocks=extract(g,key)
        index=definitions(g,blocks)
        if prev is not None:
            changes=[rank(g,r,(previous_index,index)) for r in compare(g,prev,blocks)]
            events.append([g,date,url(last),url(key),changes])
            print(date,key[:8],len(blocks),len(changes),flush=True)
        prev,last,previous_index=blocks,key,index
(out/'ranked.json').write_text(json.dumps(events,ensure_ascii=False),encoding='utf8')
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
<p>빌드된 HTML 본문 기준 · <del>삭제</del> <ins>추가</ins> · 기능 ID는 카탈로그의 명세 링크, 정의 범위, 변경된 식별자, MDN 키와 대조한 후보입니다. 절과 참조는 문맥 단서입니다. 후보를 누르면 근거를 볼 수 있습니다.</p>
<nav><select id=g><option value="">전체 명세</option><option>html</option><option>css</option></select>
<select id=m><option value="">전체 연결 상태</option><option>직접</option><option>MDN</option><option>정의</option><option>범위</option><option>변경 ID</option><option>변경 호출</option><option>절</option><option>링크</option><option>참조 절</option><option>복수</option><option>미연결</option></select>
<input type=search placeholder="기능 ID, 본문, 절 검색" id=q> <span id=count></span></nav>''']
for group,date,before,after,changes in reversed(events):
    if not changes: continue
    name='HTML' if group=='html' else 'CSS Color 4'
    page.append(f'<details data-g="{group}"><summary>{date} · {name} · {after.split("/")[-2][:8]} · <span></span></summary>')
    for a,b,fragment,d,h,c,top,kind,evidence in changes:
        if len(top)>1: kind='복수'
        info=escape('\n'.join(fid+' · '+' / '.join(rule+' '+', '.join(refs) for rule,refs in rules.items()) for fid,rules in sorted(evidence.items())))
        frag=escape(fragment,quote=True)
        page.append(f'<article data-m="{kind}"><small><button type="button" onclick="this.parentElement.nextElementSibling.hidden=!this.parentElement.nextElementSibling.hidden">{kind} {escape(", ".join(top))}</button> · #{frag} · <a target="_blank" href="{before}#{frag}">이전</a> ↗ <a target="_blank" href="{after}#{frag}">이후</a> ↗</small><pre hidden style="white-space:pre-wrap">{info}</pre><div>{markup(a,b)}</div></article>')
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
(out/'ranked.html').write_text(''.join(page),encoding='utf8')
for group in versions:
    rows=[r for g,_,_,_,batch in events if g==group for r in batch]
    print(group,len(rows))
    allowed={'직접','절','MDN'}
    for rules in [[],['링크'],['참조 절'],['정의 범위'],['변경 ID','변경 호출']]:
        allowed.update(rules)
        counts=[sum(bool(set(ev)&allowed) for ev in r[8].values()) for r in rows]
        print(rules,sum(bool(x) for x in counts),counts.count(1))
    from collections import Counter
    print(Counter(r[7] if len(r[6])==1 else 'multiple' if r[6] else 'none' for r in rows))
    print('single',sum(len(r[6])==1 for r in rows),'features',len({fid for r in rows for fid in r[6]}))
