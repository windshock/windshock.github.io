const $=id=>document.getElementById(id), days=['D01','D01','D08','D15','D21','D22'], times=['02:14','02:19','13:32','01:07','10:30','03:16'], titles=['첫 탐지','IP 추가','정상 이용','재등장','재평가','새 세션']
let i=0,step=0,confirmed=true,selected='',timer,records={},edges=[]
const A='#5ce4c3',B='#8bc5ff',C='#cab1ff',D='#f3bd78',ip='192.0.2.42',other='192.0.2.87'
const events=[
['01','A','경로 탐색','GET /admin/test','서로 다른 관리 경로를 연달아 조회했습니다.','INC-A'],
['04','A','경로 탐색','GET /admin/status','다른 주소에서도 같은 서비스의 관리 경로를 탐색했습니다.','INC-A'],
['02','B','정상 이용','GET /home','첫 주소가 일반 화면에 접속했습니다. 이 요청에서는 공격 징후가 보이지 않습니다.',''],
['03','C','반복 조회','GET /gift/preview','선물 링크를 짧은 시간에 반복 조회했습니다. 첫 사건과 주소는 같지만 서비스와 행동은 다릅니다.','INC-B'],
['05','C','신규 경보','GET /gift/preview','같은 주소에서 선물 링크 반복 조회가 다시 탐지됐습니다. 이 요청 묶음의 주체는 아직 모릅니다.','']]
function build(){
 records={};edges=[]
 function add(id,label,color,x,y,title,desc,data,note='',refs=[]){records[id]={id,label,color,x,y,title,desc,data,note,refs}}
 function link(a,b,dash=false){edges.push([a,b,dash])}
 const shared=i>=4&&confirmed
 const obs=events.filter((_,j)=>i>=(j===4?5:j))
 const ys=[[51],[32,71],[24,49,78],[21,42,64,86],[21,42,64,86],[18,36,54,72,90]][i]
 add('IP-A','192.0.2.42',A,12,i===0?51:i===1?32:49,'주소 하나에 쌓이는 관측', '주소를 선택하면 이 시점까지 연결된 관측을 확인할 수 있습니다.',{ip,observations:obs.length-(i>0?1:0),...(i>=4?{shared_proxy:shared?'confirmed':'unknown'}:{})},shared?'여러 사용자가 같은 출구를 쓸 수 있습니다.':'주소가 같아도 사용자가 같다고 단정할 수 없습니다.')
 if(i>0)add('IP-B',other,B,12,i===5?21:ys[1]+(i>=2?-21:0),'두 번째 주소','같은 사건에 서로 다른 주소의 관측이 포함됩니다.',{ip:other,observations:1})
 obs.forEach(([n,s,label,req,desc,inc],k)=>{
 let j=k===4?5:k,id='OBS-'+n,log='LOG-'+n,b=k===1
 add(id,label,b?B:A,38,ys[k],days[j]+' · '+label,desc,{at:days[j]+' '+times[j],src:b?other:ip,service:s,evidence:log,incident:inc||'null'},inc?'행동과 대상에 따라 사고에 연결했습니다.':'사고 귀속은 비워 둡니다.',[log])
 add(log,'요청 기록',A,0,0,log+' · 서비스 '+s,desc,{time:days[j]+' '+times[j],src:b?other:ip,request:'"'+req+'"',pattern:label},'설명용으로 단순화한 가상 로그입니다.',[id])
 link(b?'IP-B':'IP-A',id);if(inc)link(id,inc)
 })
 add('INC-A','서비스 A',C,64,i===0?51:i===1?51:30,'관리 경로 탐색 사건','같은 시간대와 대상, 유사한 행동을 근거로 관측을 묶었습니다.',{service:'A',observations:i?'[OBS-01, OBS-04]':'[OBS-01]'},'하나의 사고에 여러 IP가 등장할 수 있습니다.')
 if(i<3){
 add('조사','진행 중',D,89,i<2?51:30,'경로 탐색을 조사한다',i===2?'정상 요청은 별도 기록으로 보관합니다.':'원본 요청을 보존하고 같은 대상의 추가 관측을 확인합니다.',{status:'investigating',case:'INC-A'},'주소 전체에 대한 차단은 결정하지 않았습니다.')
 link('INC-A','조사');return
 }
 add('INC-B','서비스 C',C,64,i===5?72:86,'선물 링크 반복 조회','행동과 대상이 달라 두 번째 사건으로 기록했습니다.',{service:'C',observations:'[OBS-03]'},'동일 캠페인 여부는 별도 가설입니다.')
 add('H1 / H2',shared?'연결 약화':'가설 경쟁',C,64,i===5?51:58,'두 사고는 같은 캠페인일까?', 'H1은 같은 행위자가 두 서비스를 탐색했다는 가설입니다. H2는 서로 다른 사용자가 같은 출구를 썼다는 가설입니다.',{same_actor:shared?'weakened':'open',shared_exit:shared?'supported':'open'},shared?'공유 출구는 확인됐지만 서로 다른 사람이라는 증명은 아닙니다.':'주소 일치와 정상 이용만으로는 어느 쪽도 확정할 수 없습니다.')
 link('INC-A','H1 / H2',true);link('INC-B','H1 / H2',true)
 add('R1','최초 판단',D,89,23,'D15 · 최초 판단','두 사건을 별도로 유지하고 캠페인 연관성을 검토합니다.',{revision:1,link:'candidate',block:'review',share:'pending'},'D15 당시의 판단을 그대로 보존합니다.')
 link('H1 / H2','R1',true)
 if(i>=4){
 add('E-04',shared?'공유 출구':'미확인',D,12,83,'D21 · 공유 프록시 검증',shared?'추가 자료에서 IP-A가 공유 프록시 출구임을 확인했습니다.':'추가 자료로도 공유 여부를 확인하지 못한 경우입니다.',{subject:ip,shared_exit:shared?'confirmed':'unknown',as_of:'D21'},'아래 비교 영역에서 검증 결과를 바꿔 보세요.')
 link('IP-A','E-04')
 add('R2',shared?'판단 변경':'판단 유지',D,89,55,'D21 · '+(shared?'IP 단위 차단 보류':'판단 유보'),shared?'최초 판단을 다시 검토했습니다. 캠페인 연결 근거가 약해져 요청 행동을 중심으로 살펴봅니다.':'공유 여부가 불명확합니다. 두 사건의 연관성은 열린 가설로 유지합니다.',{revision:2,prior:'R1',evidence:'E-04',block:shared?'hold':'review',share:shared?'monitor_only':'pending'},'새 판단을 추가해도 원래 관측과 사고는 유지됩니다.',['E-04','OBS-02'])
 link('R1','R2');link('H1 / H2','R2',true)
 }
 if(i===5){
 add('Claude', ['새 세션','기록 조회','근거 대조','판단 제안'][step],C,89,87,scenes()[step][0],scenes()[step][1],{session:'new',prior_chat:0,input:'OBS-05',stage:step+1},step===3?'So… who actually learned?':'다음 버튼으로 새 세션의 조사를 따라가세요.',scenes()[step][2])
 link('OBS-05','Claude',true);if(step>=1)link('R2','Claude',true)
 }
}
function scenes(){return [
 ['New session started','이전 대화 0건. 새 Claude가 서비스 C의 신규 경보를 받습니다. “지금 제가 가진 건 LOG-05 한 건입니다.”',['LOG-05']],
 ['주소로 기록을 찾다','“IP-A로 조회하니 이전 관측이 세 건입니다. 서비스 A의 경로 탐색, B의 정상 이용, C의 선물 링크 반복 조회가 있네요.”',['IP-A','OBS-01','OBS-02','OBS-03']],
 ['당시 판단과 근거를 대조하다','“이번 행동은 OBS-03과 유사합니다. 그런데 OBS-02는 정상 이용이었고, '+(confirmed?'E-04에서 공유 출구가 확인됐습니다. R2가 IP 차단을 보류한 이유군요.':'E-04에서도 공유 여부는 미확인입니다. R2에서도 연관성을 확정하지 않았군요.')+'”',['OBS-03','OBS-02','E-04','R1','R2']],
 ['같은 행동을 다시 조사한다','“INC-B의 재발 후보로 올리고 요청 순서와 세션을 대조하겠습니다. '+(confirmed?'공유 출구라 IP 전체 차단은 보류하고 관찰용으로만 공유할 것을 제안합니다.':'공유 여부를 먼저 확인하겠습니다. 차단과 외부 공유는 추가 검토가 필요합니다.')+' 동일 행위자로 단정할 수 없습니다.”',['OBS-05','INC-B','E-04','R2']]
]}
function refs(list){return '<div class="ref">'+[...new Set(list)].map(k=>'<button data-id="'+k+'">'+k+'</button>').join('')+'</div>'}
function inspect(k){
 selected=k
 let r=records[k],near=edges.filter(e=>e.slice(0,2).includes(k)).map(e=>e[0]===k?e[1]:e[0])
 $('inspect').innerHTML='<div class="topline">'+k+'<span class="badge">제안 · 가상 기록</span></div><h2>'+r.title+'</h2><p>'+r.desc+'</p><div class="note">'+r.note+'</div><h3>관련 기록</h3>'+refs([...r.refs,...near])+'<pre>id: '+k+'\n'+Object.entries(r.data).map(([key,val])=>key+': '+val).join('\n')+'</pre>'
 document.querySelectorAll('.node').forEach(b=>b.classList.toggle('active',b.dataset.id===k))
 document.querySelectorAll('path[data-edge]').forEach(p=>p.style.opacity=p.dataset.edge.split('|').includes(k)?1:.55)
}
function render(){
 build()
 const current=['OBS-01','OBS-04','OBS-02','H1 / H2','R2','Claude'][i]
 $('focus').onclick=()=>inspect(current)
 $('stamp').textContent=days[i]+' '+times[i]
 $('stats').innerHTML=['IP','관측','사고','캠페인 가설','판단 버전'].map((t,n)=>'<div><b>'+[i?2:1,i<4?i+1:i===4?4:5,i<3?1:2,i<3?0:2,i<3?0:i<4?1:2][n]+'</b><span>'+t+'</span></div>').join('')
 let wires=edges.map(([a,b,d])=>{
 let u=records[a],v=records[b],same=u.x===v.x,x=u.x+(same?0:10),y=u.y,z=v.x-(same?0:10),w=v.y,m=(x+z)/2
 let path=same?'M'+x+' '+y+' L'+z+' '+w:'M'+x+' '+y+' C'+m+' '+y+' '+m+' '+w+' '+z+' '+w
 if(a==='OBS-05')path='M38 90 L77 90 L89 87'
 return '<path data-edge="'+a+'|'+b+'" d="'+path+'" vector-effect="non-scaling-stroke" stroke="'+u.color+'" class="'+(d?'wire':'')+'"/>'
 }).join('')
 $('graph').innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke-width="2">'+wires+'</svg>'+['주소','관측','사고·가설','판단'].map((t,j)=>'<span class="group" style="left:'+ [12,38,64,89][j]+'%">'+t+'</span>').join('')+Object.values(records).filter(r=>r.x).map(r=>'<button class="node '+(i===4&&confirmed&&['INC-A','INC-B','H1 / H2'].includes(r.id)||i===5&&scenes()[step][2].includes(r.id)?'lit':'')+'" data-id="'+r.id+'" style="--col:'+r.color+';left:'+r.x+'%;top:'+r.y+'%;width:'+(r.x===12?22:20)+'%">'+r.id+'<span>'+r.label+'</span></button>').join('')
 $('track').innerHTML=days.map((d,j)=>'<button data-index="'+j+'" aria-current="'+(j===i)+'" class="'+(j<i?'past':'')+'"><time>'+d+'</time>'+titles[j]+'</button>').join('')
 $('progress').textContent=i===5?'D22 · '+(step+1)+'/4':(i+1)+' / 6'
 $('prev').disabled=!i;$('next').textContent=i===5&&step===3?'처음으로':'다음'
 $('session').innerHTML=''
 if(i===5){
 let [title,txt,ids]=scenes()[step]
 $('session').innerHTML='<section class="panel scene"><div class="split"><div><span class="badge">D22 · Claude 인계 시뮬레이션</span><h2>'+title+'</h2></div><button class="primary" id="advance">'+(step===3?'세션 다시 보기':'다음 단계 →')+'</button></div><div class="trace">'+['새 세션','기록 조회','근거 대조','판단 제안'].map((s,j)=>'<button data-step="'+j+'" aria-current="'+(j===step)+'">0'+(j+1)+' · '+s+'</button>').join('')+'</div><p>'+txt+'</p>'+refs(ids)+(step===3?'<div class="ending">So… who actually learned?</div><p>Claude는 어제의 대화를 기억하지 못했습니다. 우리가 남긴 관측과 판단 근거를 다음 조사에 쓸 수 있었습니다.</p>':'')+'</section>'
 $('advance').onclick=()=>go(5,(step+1)%4)
 }
 $('assessment').innerHTML=i<4?'<span class="badge">D21에 검증할 질문</span><h2>'+['IP 하나만으로 누구인지 알 수 있을까?','두 주소가 한 사건에 등장한다면?','공격에 쓰인 주소에서 정상 이용도 보인다면?','같은 행위자일까, 같은 출구일까?'][i]+'</h2><p>'+['원본 요청을 남기고 관측과 사고를 구분합니다.','사고를 기준으로 보면 두 IP가 연결됩니다. 실제 사용자가 같은지는 아직 모릅니다.','정상 요청도 보존해야 이후의 판단을 검증할 수 있습니다.','두 사건을 합치기 전에 공유 프록시 여부를 확인합니다. 다음 단계에서 근거를 바꿔 보세요.'][i]+'</p>':'<div class="split"><div><span class="badge">D21 · 가정 비교</span><h2>공유 프록시라는 근거가 생기면?</h2></div><div class="buttons"><button data-proxy="0" aria-pressed="'+!confirmed+'">미확인</button><button data-proxy="1" aria-pressed="'+confirmed+'">공유 확인</button></div></div><p>검증 결과를 바꿔 보세요. D15의 원본과 R1은 그대로 남고 R2와 새 세션의 제안이 달라집니다.</p><div class="compare">'+['캠페인 연관성','IP 전체 차단','외부 공유'].map((label,j)=>'<div><h3>'+label+'</h3><small>D15 · '+['연결 후보','검토 대상','판단 대기'][j]+'</small><strong>D21 · '+(confirmed?['연결 근거 약화','보류','관찰용만 권고']:['연결 후보 유지','추가 검토','판단 대기'])[j]+'</strong>'+(confirmed?['같은 출구를 여러 사람이 이용할 수 있습니다.','정상 이용자가 영향을 받을 수 있습니다.','행동 근거와 공유 출구라는 조건을 함께 남깁니다.']:['다른 식별 근거가 필요합니다.','미확인은 전용 회선이라는 뜻이 아닙니다.','회선 검증이 필요합니다.'])[j]+'</div>').join('')+'</div>'
 $('summary').textContent='기록 이력 · '+(i+1)+'개 시점'
 $('history').innerHTML=days.slice(0,i+1).map((d,j)=>'<button class="row" data-index="'+j+'"><span>'+d+' '+times[j]+'</span><span>'+['OBS-01','OBS-04','OBS-02','OBS-03','E-04','OBS-05'][j]+'</span><span>'+['서비스 A 경로 탐색','두 번째 IP 관측','서비스 B 정상 이용','서비스 C 반복 조회',confirmed?'공유 출구 확인':'공유 여부 미확인','서비스 C 신규 경보'][j]+'</span><span>'+['INC-A','INC-A','미귀속','INC-B','R1 → R2','새 세션'][j]+'</span></button>').join('')
 inspect(current)
}
function stop(){clearTimeout(timer);timer=null;$('play').textContent='자동 재생'}
function go(j,s=0){stop();i=j;step=s;render()}
function move(d){
 if(i===5&&step+d>=0&&step+d<4)go(5,step+d)
 else go((i+d+6)%6)
}
function play(){
 if(i===5&&step===3)return stop()
 $('play').textContent='일시 정지'
 timer=setTimeout(()=>{move(1);play()},(i>=4?6500:4400)/Number($('speed').value))
}
$('play').onclick=()=>{if(timer)return stop();if(i===5&&step===3)go(0);play()}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1)
$('speed').onchange=()=>{if(timer){stop();play()}}
document.addEventListener('keydown',e=>{
 if($('simulation').hidden||e.target.tagName==='SELECT'||e.altKey||e.metaKey)return
 if(e.key==='ArrowRight')move(1)
 if(e.key==='ArrowLeft'&&(i||step))move(-1)
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const {id,index,step:s,proxy,opt}=b.dataset
 if(id){stop();inspect(id);if(innerWidth<931||!b.closest('.grid'))$('inspect').scrollIntoView({block:'nearest'})}
 if(index!=null){go(+index);if(b.closest('#history'))$('graph').scrollIntoView({block:'center'})}
 if(s!=null)go(5,+s)
 if(proxy!=null){confirmed=!!+proxy;go(i,step)}
 if(opt!=null)real(+opt)
})
function tab(live){
 stop();$('simulation').hidden=live;$('real').hidden=!live
 $('liveTab').setAttribute('aria-pressed',live);$('simTab').setAttribute('aria-pressed',!live)
}
$('liveTab').onclick=()=>tab(true);$('simTab').onclick=()=>tab(false)
const fields={kind:'ip',match:ip,verdict:'actor',ref:'incidents/analysis-A.md',campaign:'TC-A',added:'2026-12-19',expires:'2027-01-19',maliciousness:'malicious',targeting:'targeted','line-type':'relay',anonymizer:'relay','verify-before-block':'third-party-service',evidence:'behaviour-observed',scope:'in-monitoring',group:'TC-A',source:'layer3-feed',asof:'2026-12-19'}
const opts=[
 ['공유 등급','monitor_only',['line-type','anonymizer','verify-before-block','verdict'],'행위는 악성으로 판정됐지만 공유 중계 회선입니다. 다른 사용자에게 미칠 영향을 고려해 공유본에서는 관찰용으로 분류합니다.'],
 ['근거 점수','75 / 100',['maliciousness','targeting','evidence','source'],'정책에 따라 계산한 근거 점수입니다. 공격 확률 75%라는 의미는 없습니다.'],
 ['별도 차단 시 기본 기간','7일',['line-type'],'relay 회선에 별도로 차단을 결정했을 때의 기본 유지 기간입니다. 대장 만료일과 구분됩니다. 이 예시에서 차단을 실행하지 않습니다.'],
 ['사고 참조','빈 값',['ref','campaign'],'참조 문서의 유형이 analysis이므로 incident 값은 비워 둡니다. 캠페인 식별자는 TC-A로 남습니다.'],
 ['IP별 최초·최종 관측','빈 값',['asof','group','campaign'],'개별 IP의 first-seen과 last-seen 태그가 없습니다. first_seen과 last_seen은 빈 값입니다. 캠페인 문서의 기간은 별도 열에 표시합니다.<br><br>group_first · 2026-12-07 10:18 KST<br>group_last · 2026-12-20 23:59 KST']]
function real(n){
 $('fields').innerHTML=Object.entries(fields).map(([k,v],j)=>(j===7?'<h3>props[] · 머신 태그 10개</h3>':'')+'<div class="pair '+(opts[n][2].includes(k)?'hot':'')+'"><span>'+(j>=7?'mlx:':'')+k+'</span><code>'+(j>=7?'"'+v+'"':v)+'</code></div>').join('')
 $('opts').innerHTML=opts.map(([k,v],j)=>'<button class="opt" data-opt="'+j+'" aria-pressed="'+(n===j)+'">'+k+'<b>'+v+'</b></button>').join('')
 $('why').innerHTML='<div class="note">'+opts[n][3]+'</div><div class="paper">관련 필드 · '+opts[n][2].join(' / ')+'</div><div class="bottomnote mono">'+(n===2?'scripts/block_ip.py · hold_days':'scripts/share_build.py')+'</div>'
}
real(0);render()

if(window.parent!==window){
 const notify=()=>parent.postMessage({kind:'mlx-replay-height',height:Math.ceil(document.body.getBoundingClientRect().height)+4},location.origin)
 new ResizeObserver(notify).observe(document.body)
 notify()
}
