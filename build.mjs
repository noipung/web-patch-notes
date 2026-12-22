import {readFileSync, writeFileSync} from 'node:fs'
const load = name => JSON.parse(readFileSync(name+'.json','utf8'))
const {results} = load('snapshot')
const {checks,time} = load('checks')
const browsers = {chrome:'Chrome',firefox:'Firefox',safari:'Safari'}
const mail = path=>'https://lists.w3.org/Archives/Public/www-style/'+path+'.html'
const issue = n=>'https://github.com/w3c/csswg-drafts/issues/'+n
const meta = {
 anchor:['CSS Anchor Positioning','레이아웃','다른 요소를 기준으로 툴팁이나 팝오버의 위치를 지정할 수 있어요.',[
 ['2021-02-08','다른 요소를 기준으로 배치하는 방법 논의',issue(5952)],['2022-05-17','CSS Anchor Positioning 제안 소개',issue(7282)],['2022-09-16','편집 초안 작성 의결 기록',issue('7282#issuecomment-1249591201')]]],
 balance:['text-wrap: balance','타이포그래피','여러 줄로 나뉜 제목의 줄 길이를 고르게 맞출 수 있어요.',[
 ['2013-01-30','Adobe의 Balance Text 제안',mail('2013Jan/0597')]]],
 sibling:['sibling-index()','함수','형제 요소 중 현재 요소가 몇 번째인지 CSS에서 읽을 수 있어요.',[
 ['2017-10-13','형제 요소의 순서를 구하는 함수 논의',issue(1869)],['2019-12-04','sibling-count()와 sibling-index() 제안',issue(4559)],['2023-07-19','CSS Values 5에 추가하기로 의결한 기록',issue('4559#issuecomment-1642880894')]]],
 has:[':has()','선택자','특정 자식이나 형제 요소가 있는 요소를 선택할 수 있어요.',[
 ['1999-11-30','부모 선택자에 대한 선행 논의',mail('1999Nov/0241')],['2014-01-27',':has() 문법 논의',mail('2014Jan/0607')],['2014-02-19',':has() 채택 의결',mail('2014Feb/0617')]]],
 nesting:['CSS Nesting','문법','스타일 규칙 안에 다른 규칙을 중첩해 선택자의 반복을 줄일 수 있어요.',[
 ['2012-01-09','선택자 중첩에 대한 선행 논의',mail('2012Jan/0382')],['2018-07-05','편집 초안 작성 의결 기록',issue('998#issuecomment-402672406')]]]
}
const implementation=load('implementation')
const audit=load('audit')
function trial(id,browser){
 const row=audit.find(r=>r.id===id&&r.browser===browser)
 if(!row)return null
 const doc=row.traces.find(t=>t.method==='manual-seed')
 if(browser==='safari'){
  // Internal WebKit settings alone do not establish public availability.
  if(!doc)return null
  const label={has:'STP 137',nesting:'STP 162'}[id]||'STP 플래그'
  return [label,'Safari Technology Preview에서 확인된 기록입니다.',doc.url]
 }
 const sample=row.traces.find(t=>['source','BCD'].includes(t.method))
 if(!sample)return null
 const v=sample.version.match(/\d+/)[0]
 if(browser==='chrome')return ['Chrome '+v,'Chromium '+v+' 소스에서 실험 플래그를 확인했습니다.',sample.url]
 return sample.method==='BCD' ? ['Firefox '+v,'Firefox '+v+'의 설정 플래그가 과거 호환성 기록에 남아 있습니다.',sample.url]
 : ['Nightly · '+v,'Firefox '+v+' 소스에 Nightly 전용 활성화 조건이 있습니다.',sample.url]
}
const data={}
for (const [id,[name,category,description,history]] of Object.entries(meta)){
 const x=results[id], f=x.features[0], c=checks[id]
 const pub=c.publications.find(p=>p[1]||id==='balance')[0]
 const date=pub.match(/(\d{4})(\d{2})(\d{2})\/$/).slice(1).join('-')
 history.push([date,'조사한 발행본에서 문법 확인',pub])
 for (const impl of implementation[id]) history.push([impl.created.slice(0,10),impl.name+' · ChromeStatus 등록','https://chromestatus.com/feature/'+impl.id])
 const events=[]
 for(const key of id==='anchor'?[x.key,'css.properties.position-visibility.anchor-valid']: [x.key]){
  for (const [b,versions] of Object.entries(x.compat[key])){
   for(const v of versions){
    const part=id==='anchor'?(key===x.key?'anchor-name':'position-visibility: anchor-valid'):''
    const msg=browsers[b]+' '+v.version_added+'에서 '+(part?part+' ':'')+(v.partial_implementation?'부분 지원 시작':'지원 시작')
    events.push([v.date,msg,'https://github.com/mdn/browser-compat-data/tree/main/css','browser'])
   }
  }
 }
 for(const [d,t,label] of [[f.baseline_low_date,'low','Newly available'],[f.baseline_high_date,'high','Widely available']]){
  if(d) events.push([d,'Baseline '+label+' 도달',c.statusURL,t])
 }
 const support=Object.entries(browsers).map(([k,b])=>[b,f.support[k],Math.round(c.status.wpt.stable[k].score*1000)/10])
 const trials=Object.fromEntries(Object.entries(browsers).map(([key,b])=>[b,trial(id,key)]))
 data[id]={trials,name,category,description,history,events,support,spec:f.spec[0],url:c.statusURL,usage:(c.status.usage.chrome.daily*100).toFixed(3)}
}
writeFileSync('data.js','const snapshot = '+JSON.stringify({date:time.slice(0,10),data},null,2)+'\n')
