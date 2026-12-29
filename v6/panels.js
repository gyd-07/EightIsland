// Views read the durable timeline. User data never enters HTML without sanitization.
let activePanel='',section=0,offset=0,pending=null
let slimeOpen=false,bf={open:false},dropArm=null,weekOffset=0,weekDayKey='',remindNote='',remindPending=null
const WEEKDAYS=['周一','周二','周三','周四','周五','周六','周日']
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=i=>'<img class="mini" src="'+$('#icon'+i).src+'" alt="">'
const local=t=>new Date(t).toTimeString().slice(0,5)
const shortDate=t=>{const d=new Date(t);return (d.getMonth()+1)+'月'+d.getDate()+'日'}
let guideLake
function openPanel(name,initial=0){
 if(modal.open)return
 guideLake=state.lake;activePanel=name;section=initial;offset=0;pending=null;slimeOpen=false;bf={open:false};dropArm=null;weekOffset=0;remindNote='';remindPending=null;importPrefs=null;importPrefsError=''
 $('#panelTitle').textContent={home:'八时岛 · 归港',places:state.mode===0?'选择战场':'选择休息地',armory:'武器库',lakes:'选择湖畔',history:'时间记录',growth:'成长手册',settings:'小岛设置'}[name]
 content.innerHTML='';renderPanel();modal.showModal();content.scrollTop=0
}
for(const [id,k] of [['growth','growth'],['historyBtn','history'],['settings','settings']])$('#'+id).onclick=()=>openPanel(k)
$('#editLook').onclick=()=>customUI.enter('dresser')
$('#home').onclick=()=>homeUI.open()
$('#visit').onclick=()=>homeUI.open(1)
$('#tank').onclick=()=>homeUI.open(3)
$('#changeScene').onclick=()=>openPanel(state.mode===2?'lakes':'places')
$('#changeLake').onclick=()=>openPanel('lakes')
$('#fishGuide').onclick=()=>openPanel('growth',2)
const previews=new Map()
function scenePreview(lake,mode=2){
 if(!previews.has(lake.id)){
  const scene=document.createElement('canvas')
  scene.width=184;scene.height=162
  drawScenery(scene,mode,102,44,50,lake.id)
  const thumb=document.createElement('canvas')
  thumb.width=184;thumb.height=90
  thumb.getContext('2d').drawImage(scene,0,-26)
  previews.set(lake.id,thumb.toDataURL())
 }
 return previews.get(lake.id)
}
function portrait(id){
 const kind=ledger.slimeOf(id)
 // Local file images can be drawn but cannot be exported from a canvas.
 const old=id==='bud'||id==='crown'
 const src=old?$('#sprite-slime-'+(id==='bud'?0:1)+'-0').src:slimeArt.frame(id).toDataURL()
 return '<img class="foe'+(old?' original':'')+'" alt="'+kind.name+'史莱姆" title="'+kind.name+'史莱姆" src="'+src+'">'
}
function placeView(){
 const work=state.mode===0,list=work?ledger.ARENAS:ledger.HAVENS
 const current=work?state.arena:state.haven
 return '<div class="places">'+list.map(a=>{
  const sub=work?'<span class="foes">'+a.foes.map(portrait).join('')+'</span>':'<small>'+a.detail+'</small>'
  return '<button data-place="'+a.id+'" aria-pressed="'+(current===a.id)+'"><img class="landscape" alt="" src="'+scenePreview(a,state.mode)+'"><span class="placeName">'+a.name+'</span>'+sub+(current===a.id?'<strong>当前</strong>':'')+'</button>'
 }).join('')+'</div><p class="note">'+(ledger.dropCapped(state,Date.now())?'本段已满 10 小时，掉落暂停。换地点不会重置上限。':work?'每累计专注 25 分钟讨伐一只，按到点时的战场记录。专注等级达到 3 级后有机会遇见精英。':'切换休息地会保留计时与温泉印记进度。')+'</p>'
}
function lakeView(){
 const s=ledger.summary(state,Date.now()),left=s.nextRewardMs.catch
 return '<div class="lakeList">'+ledger.LAKES.map(l=>{
  const got=l.fish.filter(([name])=>state.growth.fish[name]?.n>0).length
  return '<button data-lake="'+l.id+'" aria-pressed="'+(state.lake===l.id)+'"><img alt="" src="'+scenePreview(l)+'"><span>'+l.name+'<small>发现 '+got+' / '+l.fish.length+'</small></span><strong>'+(state.lake===l.id?'当前':'▶')+'</strong></button>'
 }).join('')+'</div><p class="note">'+(s.dropCapped?'连续自由活动已满 10 小时，上钩暂停。换湖不会重置上限。':'再累计 '+Math.ceil(left/60000)+' 分钟自由时间即可上钩。换湖保留进度，鱼种由上钩时所在的湖决定。')+'</p>'
}
modal.onclick=e=>{
 const r=modal.getBoundingClientRect()
 if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
}
// close 事件是异步派发的：关掉后立刻又打开了另一个面板，就不能再清掉新面板的状态。
modal.onclose=()=>{if(modal.open)return;activePanel='';pending=null;slimeOpen=false;bf={open:false};dropArm=null;weekOffset=0;remindNote='';remindPending=null;importPrefs=null;importPrefsError=''}
function segmented(labels){
 return '<div class="segments">'+labels.map((t,i)=>'<button data-section="'+i+'" aria-pressed="'+(section===i)+'">'+t+'</button>').join('')+'</div>'
}
function meter(n,tone='gold'){
 return '<span class="bar" style="--tone:var(--'+tone+');--p:'+Math.min(100,Math.max(0,n*100))+'%"><i></i></span>'
}
function totals(sums){
 return '<div class="totals">'+sums.map((s,i)=>'<div>'+icon(i)+modes[i][0]+'<b>'+fmt(s,false)+'</b></div>').join('')+'</div>'
}
// Historical scores use that day's goals. Real weekly totals remain uncapped.
function goalView(day,end,list){
 const sums=sumsOf(list),goals=ledger.goalsAt(state,day),g=ledger.goalOf(sums,goals)
 const un=ledger.unrecorded(list,day,offset===0?Math.min(end,Date.now()):end)
 const rows=sums.map((v,i)=>'<div class="track"><b>'+icon(i)+modes[i][0]+'</b><small>实际 '+fmt(v,false)+' · 目标 '+fmt(goals[i]*60000,false)+'</small>'+meter(g.ratios[i],modes[i][2])+'</div>').join('')
 const label=goals.every(m=>m===ledger.GOAL_MIN)?'8 小时目标完成度':'目标完成度'
 const score=(g.score<100?Math.min(99.9,g.score):100).toFixed(1)
 return '<div class="goalTitle"><b>'+label+'</b><strong>'+score+'%</strong><button data-edit="targets">调整目标</button></div>'+rows+
  '<p class="note">每项占三分之一，超出目标的时间照常记录。未记录 '+fmt(un,false)+'（'+(offset===0?'今天从零点到现在':'全天')+'）。</p>'
}
function bfEntry(){
 if(!bf.date||!bf.from||!bf.to)return null
 const [Y,M,D]=bf.date.split('-').map(Number),[h1,m1]=bf.from.split(':').map(Number),[h2,m2]=bf.to.split(':').map(Number)
 if(![Y,M,D,h1,m1,h2,m2].every(Number.isFinite))return null
 const a=new Date(Y,M-1,D,h1,m1,0,0),b=new Date(Y,M-1,D,h2,m2,0,0)
 if(bf.next)b.setDate(b.getDate()+1)
 return [bf.mode,a.getTime(),b.getTime(),'manual']
}
function bfPreview(){
 if(bf.error)return '<p class="note bfErr">'+esc(bf.error)+'</p>'
 const e=bfEntry()
 if(!e)return '<p class="note">填写日期与起止时间后显示预览。</p>'
 if(e[2]<=e[1])return '<p class="note bfErr">结束时间必须晚于开始时间。</p>'
 const p=ledger.previewBackfill(state,e,Date.now())
 if(!p.ok)return '<p class="note bfErr">'+esc(p.error)+'</p>'
 const [m,a,b]=p.entry
 const scope=Object.entries(p.byDay).map(([k,d])=>{
  const parts=d.map((v,i)=>v?modes[i][0]+' +'+fmt(v,false):'').filter(Boolean)
  return parts.length?Number(k.slice(5,7))+'月'+Number(k.slice(8,10))+'日 '+parts.join('、'):''
 }).filter(Boolean).join('；')
 return '<div class="bfInfo"><b>预览</b>'+
  '<small>'+Number(bf.date.slice(5,7))+'月'+Number(bf.date.slice(8,10))+'日 · '+local(a)+' – '+local(b)+(bf.next?'（次日）':'')+' · '+modes[m][0]+' · 时长 '+fmt(b-a)+'</small>'+
  '<small>影响范围：'+(scope||'无变化')+'</small>'+
  '<small>标为手动，只计入统计；不参与等级、成就、连续记录、讨伐、上钩与印记。</small></div>'+
  '<div class="storage"><button id="bfSave">保存</button><button id="bfCancel">取消</button></div>'
}
function bfForm(){
 return '<div class="bfForm">'+
  '<label>日期<input type="date" data-bf="date" value="'+esc(bf.date)+'"></label>'+
  '<label>开始<input type="time" data-bf="from" value="'+esc(bf.from)+'"></label>'+
  '<label>结束<input type="time" data-bf="to" value="'+esc(bf.to)+'"></label>'+
  '<label>结束在次日<input type="checkbox" data-bf="next" '+(bf.next?'checked':'')+'></label>'+
  '<div class="segments">'+modes.map((m,i)=>'<button data-bfmode="'+i+'" aria-pressed="'+(bf.mode===i)+'">'+m[0]+'</button>').join('')+'</div>'+
  '<div id="bfPreview">'+bfPreview()+'</div></div>'
}
// 只改预览区，不整页重绘，输入框不会失去焦点。
function refreshBf(){
 const el=$('#bfPreview')
 if(el)el.innerHTML=bfPreview()
 content.querySelectorAll('[data-bfmode]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.bfmode)===bf.mode)))
}
function backfillView(day){
 return '<div class="rowtitle">补记</div>'+(bf.open?bfForm():
  '<div class="storage"><button id="bfOpen">补记空白时段</button></div>'+
  '<p class="note">只允许填补已经过去的空白时段。手动记录计入三项日累计与目标完成度，不参与等级、成就、连续记录、讨伐、上钩与印记。</p>')
}
// 新收集物只从 fish.first 与 ach.occurredAt 派生，不读最近 60 条结算记录。
function weekCollectionView(c){
 const rows=c.species.map(s=>'<div class="record"><b>'+icon(2)+esc(s.name)+(s.known?'':'<em>未知</em>')+'</b><span>'+shortDate(s.at)+' '+local(s.at)+'</span><code>首次发现</code></div>')
  .concat(c.achievements.map(a=>'<div class="record"><b>★ '+esc(a.name)+'</b><span>'+shortDate(a.at)+' '+local(a.at)+'</span><code>成就</code></div>'))
 let html='<div class="rowtitle">新收集物<span>'+rows.length+' 项</span></div>'+(rows.length?rows.join(''):'<p class="empty">这一周没有新的收集物。</p>')
 if(c.undated.length)html+='<p class="note">日期未记录：'+c.undated.map(x=>esc(x.name)).join('、')+'。旧档缺少首次日期，不计入任何一周。</p>'
 return html
}
// 按周：本地周一零点起、下周一零点止。纯只读，查看不改变计时、修订号或奖励。
function weekView(){
 const now=Date.now(),base=ledger.weekStartOf(now),ref=ledger.shiftDay(base,weekOffset*7)
 weekDayKey=ledger.dayKeyOf(now)
 const w=ledger.weekStats(state,ref,now),c=ledger.weekCollection(state,ref,now)
 let todayIdx=0
 for(let i=0;i<7;i++)if(ledger.shiftDay(base,i)===ledger.localMidnight(now))todayIdx=i
 const days=w.days.map((d,i)=>{
  const len=ledger.nextMidnight(d.day)-d.day,off=weekOffset*7+i-todayIdx
  return '<button data-day="'+off+'" class="'+(d.future?'future':d.recorded?'':'blank')+'"'+(d.future?' disabled':'')+'>'+
   '<small>'+WEEKDAYS[i]+' '+shortDate(d.day)+'</small>'+
   '<span class="ribbon">'+d.ms.map((a,j)=>a?'<i style="width:'+100*a/len+'%;background:var(--'+modes[j][2]+')"></i>':'').join('')+'</span>'+
   '<b>'+(d.future?'—':fmt(d.ms.reduce((x,y)=>x+y),false))+'</b></button>'
 }).join('')
 const scope=w.isCurrent?'截至今天 '+local(w.cutoff):'整周'
 return segmented(['按日','近七天','按周'])+
  '<div class="datebar"><button aria-label="上一周" data-week="-1">◀</button><strong>'+shortDate(w.start)+' – '+shortDate(ledger.shiftDay(w.start,6))+'</strong><button aria-label="下一周" data-week="1"'+(weekOffset===0?' disabled':'')+'>▶</button></div>'+
  (weekOffset<0?'<div class="storage"><button id="weekNow">返回本周</button></div>':'')+
  '<div class="rowtitle">'+(w.isCurrent?'本周统计':'该周统计')+'<span>'+scope+'</span></div>'+totals(w.totalMs)+
  '<div class="week wk">'+days+'</div>'+
  '<p class="note">未记录 '+fmt(w.unrecordedMs,false)+(w.manualMs?' · 其中手动补记 '+fmt(w.manualMs,false):'')+'。横轴按当天实际长度，未来日不计入未记录。</p>'+
  weekCollectionView(c)
}
function historyView(){
 let html=segmented(['按日','近七天','按周'])
 if(section===2)return weekView()
 const day=dateStart(offset),end=dateStart(offset+1),list=records(day),sums=sumsOf(list)
 if(section===1){
  const days=Array.from({length:7},(_,i)=>sumsOf(records(dateStart(i-6))))
  const week=days.reduce((v,o)=>v.map((a,i)=>a+o[i]),[0,0,0])
  return html+'<div class="rowtitle">'+shortDate(dateStart(-6))+' 至今天<span>共 '+fmt(week.reduce((a,b)=>a+b),false)+'</span></div>'+totals(week)+
   '<div class="week">'+days.map((s,i)=>'<button data-day="'+(i-6)+'"><small>'+shortDate(dateStart(i-6))+'</small><span class="ribbon">'+s.map((a,j)=>'<i style="width:'+100*a/(24*hour)+'%;background:var(--'+modes[j][2]+')"></i>').join('')+'</span><b>'+fmt(s.reduce((a,b)=>a+b),false)+'</b></button>').join('')+'</div><small class="note">每条横轴为 24 小时。选择某一天查看详细记录。</small>'
 }
 const date=new Date(day)
 const stamp=offset===0?'今天':offset===-1?'昨天':date.getFullYear()+' 年'
 const line=list.map(([m,a,b,src])=>'<i'+(src==='manual'?' class="manual"':'')+' style="position:absolute;left:'+100*(a-day)/(end-day)+'%;width:'+100*(b-a)/(end-day)+'%;background:var(--'+modes[m][2]+')"></i>').join('')
 const rows=list.slice().reverse().map(([m,a,b,src],i)=>{
  const open=i===0&&offset===0&&state.start
  const key=m+','+a+','+b
  const tail=src==='manual'?'<code>'+fmt(b-a)+'</code><button data-drop="'+key+'">'+(dropArm===key?'确认撤销':'撤销')+'</button>':'<code>'+fmt(b-a)+'</code>'
  return '<div class="record'+(src==='manual'?' manual':'')+'"><b>'+icon(m)+modes[m][0]+(src==='manual'?'<em>手动</em>':'')+'</b><span>'+local(a)+' – '+(open?'现在':b===end?'24:00':local(b))+'</span>'+tail+'</div>'
 }).join('')
 return html+'<div class="datebar"><button aria-label="前一天" data-step="-1">◀</button><strong>'+stamp+' · '+shortDate(day)+'</strong><button aria-label="后一天" data-step="1" '+(offset===0?'disabled':'')+'>▶</button></div>'+
  totals(sums)+goalView(day,end,list)+'<div class="ribbon timeline">'+line+'</div><div class="legend"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 时</span></div><div class="rowtitle">时段明细<span>共 '+fmt(sums.reduce((a,b)=>a+b))+'</span></div>'+(rows||'<p class="empty">这一天暂无记录。</p>')+
  backfillView(day)
}
// 最近结算优先展示首次发现和刷新纪录，重复收获与印记各自合并成一行。
function recentView(s){
 const list=s.events.slice(0,30)
 if(!list.length)return ''
 const rows=[],rep=[],marks=[]
 for(const e of list){
  const p=e.payload||{}
  if(e.kind==='catch'){
   if(p.tag==='first'||p.tag==='record')rows.push({at:e.occurredAt,mode:e.mode,what:esc(p.name)+' · '+esc(p.size)+' cm',code:p.tag==='first'?'首次发现':'刷新纪录'})
   else rep.push(e)
  }else if(e.kind==='kill')rows.push({at:e.occurredAt,mode:e.mode,what:ledger.slimeOf(p.slime,p.elite).name+'史莱姆',code:(e.source==='heaven'?'归宗':p.elite?'精英':'讨伐')+' · 晶核 +'+ledger.dropCores(1,Number(!!p.elite))})
  else if(e.kind==='mark')marks.push(e)
 }
 let html='<div class="rowtitle">最近结算<span>共 '+s.events.length+' 条</span></div>'+rows.slice(0,5).map(r=>
  '<div class="record"><b>'+icon(r.mode)+r.what+'</b><span>'+shortDate(r.at)+' '+local(r.at)+'</span><code>'+r.code+'</code></div>').join('')
 if(rep.length)html+='<div class="record"><b>'+icon(2)+'重复收获 × '+rep.length+'</b><span>最近 '+esc(rep[0].payload.name)+' · '+esc(rep[0].payload.size)+' cm</span><code>上钩</code></div>'
 if(marks.length)html+='<div class="record"><b>'+icon(1)+'温泉印记 × '+marks.length+'</b><span>最近 '+shortDate(marks[0].occurredAt)+' '+local(marks[0].occurredAt)+'</span><code>印记</code></div>'
 return html
}
// 讨伐图鉴轻量版：只做标记，不发额外经验；普通施法不写入图鉴。
function slimeView(s){
 const C=s.collection,counts=C.slimes
 const got=id=>s.achievements.some(a=>a.id===id&&a.earned)
 const ms=[['slime10','讨伐 10 只'],['slime50','讨伐 50 只'],['slime100','讨伐 100 只'],['elite1','首次精英']]
 return '<div class="rowtitle">讨伐图鉴<span>已发现 '+Object.keys(counts).length+' / '+ledger.SLIMES.length+'</span></div>'+
  ledger.ARENAS.map(a=>'<div class="dexHead">'+a.name+'</div><div class="slimeDex">'+a.foes.map(id=>{
   const s=ledger.slimeOf(id)
   return '<div class="'+(counts[id]?'known':'unknown')+'">'+portrait(id)+'<b>'+s.name+'</b><small>'+(s.elite?'精英 · ':'')+(counts[id]?counts[id]+' 只':'未讨伐')+'</small></div>'
  }).join('')+'</div>').join('')+
  '<div class="record"><b>首次讨伐</b><span>'+(C.firstKillAt?shortDate(C.firstKillAt):'未记录')+'</span><code>共 '+C.kills+' 只</code></div>'+
  '<div class="milestones">'+ms.map(([id,t])=>'<div class="'+(got(id)?'earned':'')+'"><b>'+(got(id)?'★ ':'☆ ')+t+'</b></div>').join('')+'</div>'+
  (C.finishCount?'<div class="record"><b>万剑归宗</b><span>额外讨伐</span><code>'+C.finishCount+' 只</code></div>':'')+
  '<p class="note">每次讨伐获得 1 枚晶核，精英掉落 3 枚。试招不会掉落材料。</p>'
}
// 界面只读摘要：成长手册的每个数字都来自 ledger.summary，不再直接翻存档里的成长字段。
function growthView(){
 const s=ledger.summary(state,Date.now()),L=s.levels,C=s.collection
 const html=segmented(['等级','成就','鱼图鉴'])
 if(!section){
  const lines=L.ranks.map(r=>'<div class="track"><b>'+icon(r.mode)+r.name+' · Lv.'+r.n+'</b><small>距升级 '+Math.ceil(r.hi-r.minutes)+' 分钟</small>'+meter(r.p,r.tone)+'</div>').join('')
  return html+'<div class="rank"><strong>Lv.'+L.rank.n+'　'+L.title+'</strong><span>连续 '+L.streak+' 天</span>'+meter(L.rank.p)+'<small>累计 '+fmt(L.totalMinutes*60000,false)+' · 距下一级 '+Math.ceil(L.rank.hi-L.totalMinutes)+' 分钟</small></div>'+lines+
   '<div class="rowtitle">冒险收获</div><div class="loot">'+
   '<button id="slimeToggle" aria-expanded="'+slimeOpen+'">史莱姆 <b>'+C.kills+' 只</b><small>精英 '+C.elite+' 只</small></button>'+
   '<div>星海鱼 <b>'+C.catches+' 尾</b><small>已发现 '+C.discovered+' / '+C.kinds.length+'</small></div>'+
   '<div>温泉印记 <b>'+s.marks.total+' 枚</b><small>今日 '+s.marks.today+' / '+s.marks.cap+'</small></div></div>'+
   (slimeOpen?slimeView(s):'')+
   recentView(s)+
   '<p class="note">'+(s.dropCapped?'连续计时已满 10 小时，掉落暂停。暂停后继续或切换模式可恢复。':'再工作 '+Math.ceil(s.nextRewardMs.kill/60000)+' 分钟可讨伐一次，再自由活动 '+Math.ceil(s.nextRewardMs.catch/60000)+' 分钟可钓到一条鱼。中途切换会保留进度。')+'</p>'
 }
 if(section===1)return html+'<div class="rowtitle">已点亮 '+s.achievements.filter(a=>a.earned).length+' / '+s.achievements.length+'</div><div class="achievements">'+s.achievements.map(a=>{
  const prize=a.reward&&ledger.weaponOf(a.reward)
  const gift=prize?'<small class="prizeNote">'+(a.earned?'已获得':'奖励')+' · '+prize.name+'</small>':''
  const status=prize&&!a.earned?'已抽取 '+state.armory.draws+' / '+prize.threshold+' 把':a.desc
  return '<div class="'+(a.earned?'earned':'')+'"><b>'+(a.hidden?'隐藏 · ':'')+a.name+'</b><small>'+status+'</small>'+gift+(a.earned&&a.occurredAt?'<small>达成于 '+shortDate(a.occurredAt)+' '+local(a.occurredAt)+'</small>':'')+'</div>'
 }).join('')+'</div>'
 const lake=ledger.lakeOf(guideLake),fish=C.kinds.filter(f=>lake.fish.some(k=>k[0]===f.name))
 const tabs=ledger.LAKES.map(l=>'<button data-guide="'+l.id+'" aria-pressed="'+(l.id===lake.id)+'">'+l.name+'</button>').join('')
 const gotHere=fish.filter(f=>f.n).length
 return html+'<div class="waters">'+tabs+'</div><div class="rowtitle">'+lake.name+' '+gotHere+' / '+fish.length+'<span>全岛 '+C.discovered+' / '+C.kinds.length+' 种</span></div><div class="dex">'+fish.map(f=>{
  const got=f.n>0
  return '<div class="'+(got?'earned':'')+'"><img alt="" src="'+$('#sprite-'+f.art).src+'"><b>'+f.name+'</b><small>'+(got?f.n+' 尾 · 最长 '+(f.max||'—')+' cm':'未发现')+'</small><small>上钩概率 '+Math.round(f.weight*100)+'%'+'</small>'+(got&&f.first?'<small>初遇于 '+shortDate(f.first)+'</small>':'')+'</div>'
 }).join('')+'</div><p class="note">全岛共收获 '+C.catches+' 尾。每累计 30 分钟自由时间收获一尾。翻阅图鉴不会切换湖畔。</p>'
}
// 提醒偏好只写提醒键，不碰计时存档。保存失败时控件回到已保存的值，并留下可见提示与重试入口。
function applyRemind(next){
 const had=remindNote
 const r=saveRemind(next)
 if(r.ok){remindNote='';remindPending=null;if(had)renderPanel(true);return true}
 remindNote=r.error;remindPending=r.retry?next:null
 renderPanel(true)
 return false
}
function remindView(){
 const snd=remind.sound&&growth.soundStats().failed
 const stuck=remindClaimFailed&&remindClaimFailed.segmentStart===state.start?remindClaimFailed:null
 return '<div class="rowtitle">安静提醒</div>'+
  '<label>开启提醒<small>连续专注满设定分钟数时提示一次。不自动暂停、不切换场景、不发奖励，也不请求系统通知权限</small><input type="checkbox" id="remindOn" '+(remind.enabled?'checked':'')+'></label>'+
  '<label>连续专注分钟数<small>'+ledger.REMIND_MIN+' 到 '+ledger.REMIND_MAX+' 之间的整数</small><input type="number" id="remindMin" min="'+ledger.REMIND_MIN+'" max="'+ledger.REMIND_MAX+'" step="1" inputmode="numeric" value="'+remind.minutes+'"></label>'+
  '<label>提醒声音<small>只在提醒响起时播放一声本机合成短音，不加载任何外部文件；提醒关闭时不会发声</small><input type="checkbox" id="remindSound" '+(remind.sound?'checked':'')+'></label>'+
  (snd?'<p class="note">当前浏览器无法播放声音，提醒仍会以文字提示。</p>':'')+
  (stuck?'<p class="note">已连续专注 '+stuck.minutes+' 分钟，但「已提示」状态没能写入浏览器存储，所以这次没有提示。'+(stuck.retried?'刚才重试仍未写入。':'')+'</p><div class="storage"><button id="remindAgain">重试提醒</button></div>':'')+
  '<div role="status" id="remindMsg">'+esc(remindNote)+(remindPending?'<button id="remindRetry">重试</button>':'')+'</div>'
}
function settingsView(){
 const anomalies=[...loadWarnings,...ledger.summary(state,Date.now()).warnings]
 const check=anomalies.length?'<div class="rowtitle">记录核对<span>'+anomalies.length+' 条</span></div>'+anomalies.map(w=>'<div class="record"><b>'+esc(w.message)+'</b><span>'+esc(w.code)+'</span></div>').join('')+'<p class="note">以上只作提示，系统不会自动截短、切换场景或删除任何记录。</p>':''
 const why=blocked?'<p class="note">原存档无法读取：'+esc(blockedWhy)+'。此时导出备份得到的是原始内容，不会覆盖它。</p>':''
 const bak=backupRaw()
 const restore=bak?'<div class="rowtitle">迁移前备份</div><div class="storage"><button id="restore">恢复迁移前备份</button></div><p class="note">这是升级存档格式前自动留下的原始内容，恢复会覆盖当前记录。</p>':''
 return customUI.links()+'<label>角色动画<small>关闭后只显示静态风景</small><input type="checkbox" id="sprites" '+(state.sprites?'checked':'')+'></label>'+
  '<label>减少动态效果<small>保留计时和成长，停下角色与粒子动画</small><input type="checkbox" id="still" '+(state.still?'checked':'')+'></label>'+
  remindView()+
  '<div class="rowtitle">本地存档</div><div class="storage"><button id="export">导出备份</button><button id="import">导入存档</button></div><input id="file" hidden type="file" accept=".json,application/json"><div role="status" id="feedback"></div>'+
  '<p class="note">记录保存在当前浏览器。更换设备、文件地址或清除浏览器数据前，请先导出备份。</p>'+why+restore+check+
  '<div class="rowtitle">计时方式</div><p class="note">大钟显示本次时长，下方每格代表该项目标的八分之一。每日目标可单独调整，超时继续记录。</p><p class="note">切换工作、休息、自由会开始新的一段。关闭网页后时间仍会累计，结束请按暂停。</p><div class="rowtitle">连续计时与掉落</div><p class="note">每段只在前 10 小时累计讨伐、晶核、宝箱充能、温泉印记、升级休息额度和渔获。超时仍记录时长和等级，超出部分不补发。暂停后继续或切换模式会重新计算上限。换地点、跨零点和刷新不重置上限。</p>'
}
function renderPanel(keep=false){
 const html={dresser:customUI.dresser,targets:customUI.goals,home:homeUI.view,places:placeView,armory:armoryUI.view,lakes:lakeView,history:historyView,growth:growthView,settings:settingsView}[activePanel]()
 const scroll=content.scrollTop,focused=document.activeElement
 const attr=['step','section','day','week','guide','lake','item','place','rank','build','buddy','fish','sky','report','scope','choice','looktab','pose','edit'].find(a=>focused?.dataset?.[a]!=null)
 const id=['sprites','still','remindOn','remindMin','remindSound','remindRetry','remindAgain','shuffleLook','resetEdit'].find(a=>focused?.id===a)
 content.innerHTML=html
 if(activePanel==='home'){
  $('#editLook').innerHTML=customUI.portrait(state.look)+'捏脸'
  homeUI.animate()
 }
 if(activePanel==='dresser'||activePanel==='targets')customUI.mount()
 if(activePanel==='armory'){armoryUI.tick(ledger.resourceMs(state,Date.now())[0]);armoryUI.preview()}
 if(keep&&attr)content.querySelector('[data-'+attr+'="'+focused.dataset[attr]+'"]')?.focus({preventScroll:true})
 else if(keep&&id)content.querySelector('#'+id)?.focus({preventScroll:true})
 content.scrollTop=keep?scroll:0
}
content.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 if(b.dataset.edit){customUI.enter(b.dataset.edit);return}
 if(activePanel==='dresser'||activePanel==='targets'){customUI.handle(b);return}
 if(activePanel==='home'){homeUI.act(b);return}
 if(activePanel==='armory'){armoryUI.handle(b);return}
 if(b.dataset.place){travel(b.dataset.place,state.mode);return}
 if(b.dataset.lake){travel(b.dataset.lake);return}
 if(b.dataset.guide){guideLake=b.dataset.guide;renderPanel(true);return}
 if(b.dataset.section!=null){section=Number(b.dataset.section);offset=0;dropArm=null;renderPanel();return}
 if(b.dataset.step!=null){offset=Math.min(0,offset+Number(b.dataset.step));dropArm=null;renderPanel(true);return}
 if(b.dataset.day!=null){offset=Math.min(0,Number(b.dataset.day));section=0;dropArm=null;renderPanel();return}
 if(b.dataset.week!=null){const n=weekOffset+Number(b.dataset.week);if(n>0)return;weekOffset=n;dropArm=null;renderPanel(true);return}
 if(b.id==='weekNow'){weekOffset=0;dropArm=null;renderPanel(true);return}
 if(b.id==='remindRetry'){if(remindPending)applyRemind(remindPending);return}
 if(b.id==='remindAgain'){retryReminder();return}
 if(b.id==='slimeToggle'){slimeOpen=!slimeOpen;renderPanel(true);return}
 if(b.dataset.bfmode!=null){bf.mode=Number(b.dataset.bfmode);bf.error='';refreshBf();return}
 if(b.id==='bfOpen'){bf={open:true,date:ledger.dayKeyOf(dateStart(offset)),from:'',to:'',next:false,mode:state.mode,error:''};dropArm=null;renderPanel();return}
 if(b.id==='bfCancel'){bf={open:false};renderPanel();return}
 if(b.id==='bfSave'){
  const entry=bfEntry()
  const r=entry?addManual(entry):{ok:false,error:'请先填写完整的日期与起止时间。'}
  if(!r.ok){bf.error=r.error;renderPanel(true);return}
  bf={open:false};dropArm=null;renderPanel();return
 }
 if(b.dataset.drop!=null){
  // 撤销分两步：先武装再确认，避免误删。真实计时与已领奖记录不可撤销。
  if(dropArm!==b.dataset.drop){dropArm=b.dataset.drop;renderPanel(true);return}
  const [m,a,c]=b.dataset.drop.split(',').map(Number)
  const i=state.log.findIndex(x=>x[3]==='manual'&&x[0]===m&&x[1]<=a&&x[2]>=c)
  if(i<0){dropArm=null;renderPanel(true);return}
  const r=dropManual(state.log[i])
  if(!r.ok){dropArm=null;renderPanel(true);return}
  dropArm=null;renderPanel(true);return
 }
 if(b.id==='export'){
  const url=URL.createObjectURL(new Blob([exportText()],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='八时岛-'+ledger.dayKeyOf(Date.now())+'.json'
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 if(b.id==='import')$('#file').click()
 if(b.id==='restore'){
  pending='restore'
  $('#feedback').innerHTML='恢复迁移前备份会覆盖当前记录，请先导出备份。<div class="storage"><button id="cancel">取消</button><button id="accept">确认恢复</button></div>'
 }
 if(b.id==='cancel'){pending=null;importPrefs=null;importPrefsError='';$('#feedback').textContent='已取消。'}
 if(b.id==='accept'&&pending==='restore'){
  try{
   if(!restoreBackup()){$('#feedback').textContent='未能写入，当前存档已保留。';return}
   pending=null;renderPanel();$('#feedback').textContent='已恢复迁移前备份。'
  }catch(err){pending=null;$('#feedback').textContent=err.message}
  return
 }
 if(b.id==='accept'&&pending){
  // 勾选框在重绘里会被清掉，先把意愿读出来。
  const wantPrefs=!!importPrefs&&!!document.querySelector('#importPrefs')?.checked
  const prefs=importPrefs
  importPrefs=null;importPrefsError=''
  const prevBlocked=blocked,prevRaw=rawStored
  blocked=false
  if(!replaceSave(pending)){blocked=prevBlocked;rawStored=prevRaw;$('#feedback').textContent='未能写入，当前存档已保留。';return}
  const data=pending
  rawStored=null;pending=null
  loadWarnings=importWarnings;importWarnings=[]
  adopt(data);settle()
  // 提醒偏好只在记录已经写进去之后才动，且只写提醒键；写不进去就在设置页留原因和重试。
  const tail=wantPrefs?(applyRemind({...prefs,firedFor:null})?' 提醒设置已一并恢复。':' 提醒设置未能写入，可在本页重试。'):''
  renderPanel();$('#feedback').textContent='已恢复备份。'+tail
 }
}
content.addEventListener('input',e=>{if(activePanel==='targets')customUI.input(e.target)})
content.onchange=async e=>{
 const input=e.target
 if(['still','sprites'].includes(input.id)){state[input.id]=input.checked;save();sync();return}
 if(input.id==='remindOn'){applyRemind({...remind,enabled:input.checked});return}
 if(input.id==='remindMin'){applyRemind({...remind,minutes:Number(input.value)});return}
 // 声音开关必须在用户手势里解锁音频上下文；解锁失败也照常保存偏好，界面给一行说明。
 if(input.id==='remindSound'){if(input.checked)growth.unlockSound();applyRemind({...remind,sound:input.checked});renderPanel(true);return}
 const k=input.dataset?.bf
 if(k){bf[k]=input.type==='checkbox'?input.checked:input.value;bf.error='';refreshBf();return}
 if(input.id!=='file'||!input.files.length)return
 const f=input.files[0];input.value=''
 const out=$('#feedback')
 pending=null;out.textContent=''
 try{
  if(f.size>15*1024*1024)throw Error('请选择小于 15 MB 的 JSON 文件')
  const data=parseSave(await f.text())
  if(!out.isConnected)return
  pending=data
  const notes=importWarnings.map(w=>esc(w.message)).join('；')
  const prefs=importPrefs
   ?'<label>同时恢复备份里的提醒设置<small>提醒 '+(importPrefs.enabled?'开':'关')+' · 连续专注 '+importPrefs.minutes+' 分钟 · 声音 '+(importPrefs.sound?'开':'关')+'。不勾选则保留本机当前的提醒设置。</small><input type="checkbox" id="importPrefs"></label>'
   :(importPrefsError?'<p class="note">备份里的提醒设置无法识别（'+esc(importPrefsError)+'），导入后仍使用本机当前的提醒设置。</p>':'')
  out.innerHTML='备份中有 '+pending.log.length+' 段记录、'+pending.armory.owned.length+' 件武器。'+(pending.start?'包含正在进行的计时，将从备份中的开始时间继续累计。':'')+(notes?'<br>注意：'+notes+'。':'')+prefs+'确认后将覆盖当前记录，请先导出备份。<div class="storage"><button id="cancel">取消</button><button id="accept">确认覆盖</button></div>'
 }catch(err){out.textContent=err instanceof SyntaxError?'无法解析此文件，请选择 JSON 存档。':err.message}
}
setInterval(()=>{
 if(!modal.open||activePanel!=='history'||bf.open||content.matches(':active'))return
 if(section===2){
  // 周视图只在计时中或跨过零点时重绘，平时不动，避免打断点击。
  if(state.start||ledger.dayKeyOf(Date.now())!==weekDayKey)renderPanel(true)
  return
 }
 if(offset===0&&state.start)renderPanel(true)
},1000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&modal.open&&activePanel==='history')renderPanel(true)})
setInterval(()=>{if(modal.open&&activePanel==='growth'&&state.start&&!slimeOpen)renderPanel(true)},10000)
