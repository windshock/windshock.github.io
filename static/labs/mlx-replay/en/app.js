const $=id=>document.getElementById(id), days=['D01','D01','D08','D15','D21','D22'], times=['02:14','02:19','13:32','01:07','10:30','03:16'], titles=['Alert','2nd IP','Normal','Return','Review','Session']
let i=0,step=0,confirmed=true,selected='',timer,records={},edges=[]
const A='#5ce4c3',B='#8bc5ff',C='#cab1ff',D='#f3bd78',ip='192.0.2.42',other='192.0.2.87'
const events=[
['01','A','Probing','GET /admin/test','Someone requested several admin paths in quick succession.','INC-A'],
['04','A','Probing','GET /admin/status','Another address probed admin paths on the same service.','INC-A'],
['02','B','Normal','GET /home','The first address visited an ordinary page. This request showed no signs of attack.',''],
['03','C','Repeats','GET /gift/preview','A burst of gift link lookups came from the same IP as the first incident. Both the service and the behavior differ.','INC-B'],
['05','C','New alert','GET /gift/preview','Another burst of gift link lookups came from the same address. We don’t yet know who sent these requests.','']]
function build(){
 records={};edges=[]
 function add(id,label,color,x,y,title,desc,data,note='',refs=[]){records[id]={id,label,color,x,y,title,desc,data,note,refs}}
 function link(a,b,dash=false){edges.push([a,b,dash])}
 const shared=i>=4&&confirmed
 const obs=events.filter((_,j)=>i>=(j===4?5:j))
 const ys=[[51],[32,71],[24,49,78],[21,42,64,86],[21,42,64,86],[18,36,54,72,90]][i]
 add('IP-A','192.0.2.42',A,12,i===0?51:i===1?32:49,'Observations for one address', 'Select an address to see its observations up to this point.',{ip,observations:obs.length-(i>0?1:0),...(i>=4?{shared_proxy:shared?'confirmed':'unknown'}:{})},shared?'Several people can use the same exit.':'A matching address alone cannot identify the user.')
 if(i>0)add('IP-B',other,B,12,i===5?21:ys[1]+(i>=2?-21:0),'A second address','One incident can include observations from different addresses.',{ip:other,observations:1})
 obs.forEach(([n,s,label,req,desc,inc],k)=>{
 let j=k===4?5:k,id='OBS-'+n,log='LOG-'+n,b=k===1
 add(id,label,b?B:A,38,ys[k],days[j]+' · '+label,desc,{at:days[j]+' '+times[j],src:b?other:ip,service:s,evidence:log,incident:inc||'null'},inc?'The behavior and target link this observation to an incident.':'No incident assigned yet.',[log])
 add(log,'Request',A,0,0,log+' · Service '+s,desc,{time:days[j]+' '+times[j],src:b?other:ip,request:'"'+req+'"',pattern:label},'A simplified, fictional request log.',[id])
 link(b?'IP-B':'IP-A',id);if(inc)link(id,inc)
 })
 add('INC-A','Service A',C,64,i===0?51:i===1?51:30,'Probing admin paths','Timing, target and similar behavior tie these observations together.',{service:'A',observations:i?'[OBS-01, OBS-04]':'[OBS-01]'},'One incident can involve several IPs.')
 if(i<3){
 add('Review','Open',D,89,i<2?51:30,'Investigate the probes',i===2?'Keep the ordinary request as a separate observation.':'Preserve the original requests and look for more activity against the same target.',{status:'investigating',case:'INC-A'},'No decision to block the entire address.')
 link('INC-A','Review');return
 }
 add('INC-B','Service C',C,64,i===5?72:86,'Repeated gift link lookups','A different target and behavior warrant a second incident record.',{service:'C',observations:'[OBS-03]'},'A common campaign is still a hypothesis.')
 add('H1 / H2',shared?'Weaker link':'Two leads',C,64,i===5?51:58,'Are these incidents part of one campaign?', 'H1 suggests one actor used both services. H2 suggests different users shared an exit.',{same_actor:shared?'weakened':'open',shared_exit:shared?'supported':'open'},shared?'We confirmed a shared exit. We still don’t know how many people made these requests.':'A matching IP and one normal visit leave both explanations open.')
 link('INC-A','H1 / H2',true);link('INC-B','H1 / H2',true)
 add('R1','Initial',D,89,23,'D15 · Initial assessment','Keep the incidents separate and investigate a possible campaign link.',{revision:1,link:'candidate',block:'review',share:'pending'},'Keep the original D15 assessment intact.')
 link('H1 / H2','R1',true)
 if(i>=4){
 add('E-04',shared?'Shared exit':'Unknown',D,12,83,'D21 · Check for a shared proxy',shared?'New evidence confirms that IP-A is a shared proxy exit.':'The additional evidence leaves the question open.',{subject:ip,shared_exit:shared?'confirmed':'unknown',as_of:'D21'},'Change the finding in the comparison below.')
 link('IP-A','E-04')
 add('R2',shared?'Revised':'Unchanged',D,89,55,'D21 · '+(shared?'Hold off on an IP block':'Decision pending'),shared?'The campaign link now looks weaker. Review the request patterns before acting.':'We still don’t know whether the exit is shared. The link remains a possibility.',{revision:2,prior:'R1',evidence:'E-04',block:shared?'hold':'review',share:shared?'monitor_only':'pending'},'A new assessment preserves the original observations and incidents.',['E-04','OBS-02'])
 link('R1','R2');link('H1 / H2','R2',true)
 }
 if(i===5){
 add('Claude', ['Fresh','Look up','Compare','Propose'][step],C,89,87,scenes()[step][0],scenes()[step][1],{session:'new',prior_chat:0,input:'OBS-05',stage:step+1},step===3?'So… who actually learned?':'Select Next to follow the new session’s investigation.',scenes()[step][2])
 link('OBS-05','Claude',true);if(step>=1)link('R2','Claude',true)
 }
}
function scenes(){return [
 ['New session started','No chat history. A fresh Claude session gets an alert from service C. “All I have is LOG-05.”',['LOG-05']],
 ['Look up the address','“I found three earlier observations for IP-A. Someone probed A, browsed B normally and repeatedly looked up gift links on C.”',['IP-A','OBS-01','OBS-02','OBS-03']],
 ['Check the reasoning behind the last decision','“This looks like OBS-03. But OBS-02 was normal traffic, and '+(confirmed?'E-04 confirmed a shared exit. That explains why R2 put the IP block on hold.':'E-04 left the exit type unresolved. R2 kept the link open.')+'”',['OBS-03','OBS-02','E-04','R1','R2']],
 ['Investigate a possible recurrence','“I’ll flag a possible recurrence of INC-B and compare request sequences and sessions. '+(confirmed?'Given the shared exit, I’d hold off on an IP block and share this for monitoring only.':'I’d check whether the exit is shared before recommending a block or sharing this externally.')+' We still can’t say it was the same actor.”',['OBS-05','INC-B','E-04','R2']]
]}
function refs(list){return '<div class="ref">'+[...new Set(list)].map(k=>'<button data-id="'+k+'">'+k+'</button>').join('')+'</div>'}
function inspect(k){
 selected=k
 let r=records[k],near=edges.filter(e=>e.slice(0,2).includes(k)).map(e=>e[0]===k?e[1]:e[0])
 $('inspect').innerHTML='<div class="topline">'+k+'<span class="badge">Proposal · Fictional record</span></div><h2>'+r.title+'</h2><p>'+r.desc+'</p><div class="note">'+r.note+'</div><h3>Related records</h3>'+refs([...r.refs,...near])+'<pre>id: '+k+'\n'+Object.entries(r.data).map(([key,val])=>key+': '+val).join('\n')+'</pre>'
 document.querySelectorAll('.node').forEach(b=>b.classList.toggle('active',b.dataset.id===k))
 document.querySelectorAll('path[data-edge]').forEach(p=>p.style.opacity=p.dataset.edge.split('|').includes(k)?1:.55)
}
function render(){
 build()
 const current=['OBS-01','OBS-04','OBS-02','H1 / H2','R2','Claude'][i]
 $('focus').onclick=()=>inspect(current)
 $('stamp').textContent=days[i]+' '+times[i]
 $('stats').innerHTML=['IP','Events','Case','Hypotheses','Revisions'].map((t,n)=>'<div><b>'+[i?2:1,i<4?i+1:i===4?4:5,i<3?1:2,i<3?0:2,i<3?0:i<4?1:2][n]+'</b><span>'+t+'</span></div>').join('')
 let wires=edges.map(([a,b,d])=>{
 let u=records[a],v=records[b],same=u.x===v.x,x=u.x+(same?0:10),y=u.y,z=v.x-(same?0:10),w=v.y,m=(x+z)/2
 let path=same?'M'+x+' '+y+' L'+z+' '+w:'M'+x+' '+y+' C'+m+' '+y+' '+m+' '+w+' '+z+' '+w
 if(a==='OBS-05')path='M38 90 L77 90 L89 87'
 return '<path data-edge="'+a+'|'+b+'" d="'+path+'" vector-effect="non-scaling-stroke" stroke="'+u.color+'" class="'+(d?'wire':'')+'"/>'
 }).join('')
 $('graph').innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke-width="2">'+wires+'</svg>'+['Address','Events','Cases','Review'].map((t,j)=>'<span class="group" style="left:'+ [12,38,64,89][j]+'%">'+t+'</span>').join('')+Object.values(records).filter(r=>r.x).map(r=>'<button class="node '+(i===4&&confirmed&&['INC-A','INC-B','H1 / H2'].includes(r.id)||i===5&&scenes()[step][2].includes(r.id)?'lit':'')+'" data-id="'+r.id+'" style="--col:'+r.color+';left:'+r.x+'%;top:'+r.y+'%;width:'+(r.x===12?22:20)+'%">'+r.id+'<span>'+r.label+'</span></button>').join('')
 $('track').innerHTML=days.map((d,j)=>'<button data-index="'+j+'" aria-current="'+(j===i)+'" class="'+(j<i?'past':'')+'"><time>'+d+'</time>'+titles[j]+'</button>').join('')
 $('progress').textContent=i===5?'D22 · '+(step+1)+'/4':(i+1)+' / 6'
 $('prev').disabled=!i;$('next').textContent=i===5&&step===3?'Restart':'Next'
 $('session').innerHTML=''
 if(i===5){
 let [title,txt,ids]=scenes()[step]
 $('session').innerHTML='<section class="panel scene"><div class="split"><div><span class="badge">D22 · Simulated Claude handoff</span><h2>'+title+'</h2></div><button class="primary" id="advance">'+(step===3?'Replay session':'Next step →')+'</button></div><div class="trace">'+['Fresh','Look up','Compare','Propose'].map((s,j)=>'<button data-step="'+j+'" aria-current="'+(j===step)+'">0'+(j+1)+' · '+s+'</button>').join('')+'</div><p>'+txt+'</p>'+refs(ids)+(step===3?'<div class="ending">So… who actually learned?</div><p>Claude had no memory of yesterday’s conversation. The next investigation could still draw on the observations we kept and the reasons we gave.</p>':'')+'</section>'
 $('advance').onclick=()=>go(5,(step+1)%4)
 }
 $('assessment').innerHTML=i<4?'<span class="badge">A question for D21</span><h2>'+['Can an address tell us who sent a request?','What if one incident involves two addresses?','What if the same IP also carries ordinary traffic?','Same actor or shared exit?'][i]+'</h2><p>'+['Keep the original request and record the observation separately from the incident.','The incident connects both IPs. We still don’t know if one person used both.','Keeping ordinary requests lets us test a later conclusion.','Check for a shared proxy before merging the incidents. Try both findings in the next step.'][i]+'</p>':'<div class="split"><div><span class="badge">D21 · Compare outcomes</span><h2>What changes if the proxy is shared?</h2></div><div class="buttons"><button data-proxy="0" aria-pressed="'+!confirmed+'">Unknown</button><button data-proxy="1" aria-pressed="'+confirmed+'">Confirmed</button></div></div><p>Change the finding. D15 and R1 stay intact while R2 and the fresh session’s recommendation change.</p><div class="compare">'+['Campaign link','Block the IP','External sharing'].map((label,j)=>'<div><h3>'+label+'</h3><small>D15 · '+['Possible link','Under review','Pending'][j]+'</small><strong>D21 · '+(confirmed?['Weaker evidence','On hold','Monitor only']:['Still possible','Further review','Pending'])[j]+'</strong>'+(confirmed?['Many people can use the same exit.','A block could affect legitimate users.','Include the behavior and the shared exit in the advisory.']:['We need more evidence to identify the actor.','An unknown exit could still be shared.','Check the network type first.'])[j]+'</div>').join('')+'</div>'
 $('summary').textContent='History · '+(i+1)+' time points'
 $('history').innerHTML=days.slice(0,i+1).map((d,j)=>'<button class="row" data-index="'+j+'"><span>'+d+' '+times[j]+'</span><span>'+['OBS-01','OBS-04','OBS-02','OBS-03','E-04','OBS-05'][j]+'</span><span>'+['Probes on service A','Second IP observed','Normal visit to B','Repeated lookups on C',confirmed?'Shared exit confirmed':'Exit type unresolved','New alert on C'][j]+'</span><span>'+['INC-A','INC-A','Unassigned','INC-B','R1 → R2','Session'][j]+'</span></button>').join('')
 inspect(current)
}
function stop(){clearTimeout(timer);timer=null;$('play').textContent='Play'}
function go(j,s=0){stop();i=j;step=s;render()}
function move(d){
 if(i===5&&step+d>=0&&step+d<4)go(5,step+d)
 else go((i+d+6)%6)
}
function play(){
 if(i===5&&step===3)return stop()
 $('play').textContent='Pause'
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
 ['Sharing tier','monitor_only',['line-type','anonymizer','verify-before-block','verdict'],'The behavior was malicious. The address belongs to a shared relay, so the export recommends monitoring to avoid affecting other users.'],
 ['Evidence score','75 / 100',['maliciousness','targeting','evidence','source'],'A policy score of 75 does not mean a 75% probability of attack.'],
 ['Default block duration','7 days',['line-type'],'This default applies only if someone separately decides to block a relay. The ledger expiration date has a different purpose. No block occurs here.'],
 ['Incident reference','Empty',['ref','campaign'],'The linked document has type analysis, so the incident field stays empty. The campaign identifier remains TC-A.'],
 ['First and last seen for this IP','Empty',['asof','group','campaign'],'This IP has no first-seen or last-seen tags. The export leaves first_seen and last_seen empty and puts the campaign window in separate columns.<br><br>group_first · 2026-12-07 10:18 KST<br>group_last · 2026-12-20 23:59 KST']]
function real(n){
 $('fields').innerHTML=Object.entries(fields).map(([k,v],j)=>(j===7?'<h3>props[] · 10 machine tags</h3>':'')+'<div class="pair '+(opts[n][2].includes(k)?'hot':'')+'"><span>'+(j>=7?'mlx:':'')+k+'</span><code>'+(j>=7?'"'+v+'"':v)+'</code></div>').join('')
 $('opts').innerHTML=opts.map(([k,v],j)=>'<button class="opt" data-opt="'+j+'" aria-pressed="'+(n===j)+'">'+k+'<b>'+v+'</b></button>').join('')
 $('why').innerHTML='<div class="note">'+opts[n][3]+'</div><div class="paper">Related fields · '+opts[n][2].join(' / ')+'</div><div class="bottomnote mono">'+(n===2?'scripts/block_ip.py · hold_days':'scripts/share_build.py')+'</div>'
}
real(0);render()

if(window.parent!==window){
 const notify=()=>parent.postMessage({kind:'mlx-replay-height',height:Math.ceil(document.body.getBoundingClientRect().height)+4},location.origin)
 new ResizeObserver(notify).observe(document.body)
 notify()
}
