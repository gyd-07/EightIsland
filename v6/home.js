// This panel owns presentation only. All changes pass through the same lock
// and revision check as the armory. Opening it never interrupts a timer.
const homeUI=(()=>{
 const skies={auto:'随时间',day:'晴昼',dusk:'落霞',night:'星夜'}
 const upgrades=[
  ['架起风车','挂上风旗','翡翠风叶'],
  ['帐篷变木屋','种下樱树','加盖阁楼'],
  ['点亮塔灯','加高塔楼','照亮海面'],
  ['铺设栈桥','帆船靠岸','升起红帆']
 ]
 let nextUpdate=0,week=0,filename='',frame=0,last=0,stamp='',notice='',busy=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const title=(a,b)=>'<div class="homeRow"><strong>'+a+'</strong><small>'+b+'</small></div>'
 const img=id=>'<img alt="" src="'+$('#sprite-'+id).src+'">'
 const shell='<i class="shell" aria-hidden="true"></i>'
 function dayView(c){
  const count=ledger.DAILY.filter((m,i)=>c.progress[i]>=m).length
  const rows=ledger.DAILY.map((goal,i)=>{
   const done=c.progress[i]>=goal
   return '<div class="quest'+(done?' done':'')+'">'+icon(i)+'<div><div>'+modes[i][0]+
    '<small>'+Math.min(goal,c.progress[i])+' / '+goal+' 分钟</small></div>'+meter(c.progress[i]/goal,modes[i][2])+
    '</div><b>'+(done?'已得 ':'')+shell+' 1</b></div>'
  }).join('')
  const days=c.full.map((done,i)=>'<span class="'+(done?'met':'')+((new Date(Date.now()).getDay()+6)%7===i?' today':'')+'">'+
   (done?'✓':WEEKDAYS[i].slice(1))+'</span>').join('')
  return title('今日委托　'+count+' / 3',count===3?'全勤奖励已到账 · +2 星贝':'全部完成再得 2 星贝')+
   rows+'<div class="weekQuest">'+title('本周全勤　'+c.weekCount+' 天',c.weekCount>=3?'本周已得 5 星贝':'满 3 天再得 5 星贝')+
   '<div class="stamps">'+days+'</div></div><p class="homeHelp">星贝自动入账，周一刷新周目标。每段只计前 10 小时，补记不计入。'+
   (ledger.dropCapped(state,Date.now())?'本段已停止累计。':'')+'</p>'
 }
 function buildView(c,h){
  const n=h.levels.reduce((a,b)=>a+b,0)
  return title('岛屿建设　'+n+' / 12',c.spent?'已用 '+c.spent+' 星贝':'登岛礼物 · 2 星贝')+
   '<div class="works">'+ledger.SITES.map((name,i)=>{
    const rank=h.levels[i],cost=ledger.BUILD_COST[rank]
    const status=rank===3?'已满级':rank?'升级':'建造'
    const label=cost?status+' '+shell+' '+cost:status
    return '<div><div><strong>'+name+'</strong><span class="pips">'+'◆'.repeat(rank)+'◇'.repeat(3-rank)+'</span>'+
    '<small>'+(upgrades[i][rank]||'建设完成')+'</small></div><button data-build="'+i+'" data-rank="'+rank+'" aria-label="'+name+' '+status+(cost?' '+cost+' 星贝':'')+'" '+
    (!cost||c.balance<cost?'disabled':'')+'>'+label+'</button></div>'
   }).join('')+'</div><p class="homeHelp">建设会改变岛上的风景。星贝来自委托，升级不会消耗武器材料。</p>'
 }
 function palView(h){
  const list=[{id:'cat',name:'小猫'},...ledger.SLIMES],g=state.growth
  const n=list.filter(k=>k.id==='cat'||g.slimes[k.id]).length
  return title('随行伙伴　'+n+' / 13','讨伐一次即可结伴')+'<div class="specimens">'+list.map(k=>{
   const cat=k.id==='cat',on=k.id===h.buddy,owned=cat||g.slimes[k.id]
   const where=cat?'初始伙伴':ledger.arenaOf(k.arena).name
   return '<button data-buddy="'+k.id+'" aria-pressed="'+on+'" '+(owned?'':'disabled')+'>'+
    (cat?img('cat-0'):portrait(k.id))+'<b>'+k.name+'</b><small>'+(on?'随行中':owned?'可随行':where)+'</small></button>'
  }).join('')+'</div><p class="homeHelp">伙伴会陪你工作、休息和钓鱼。可以随时换回小猫。</p>'
 }
 function tankView(h){
  const items=ledger.KINDS.filter(([name])=>state.growth.fish[name]?.n)
  const full=h.tank.length===ledger.TANK_SIZE
  return title('潮汐鱼缸　'+h.tank.length+' / '+ledger.TANK_SIZE,'已发现 '+items.length+' / 24 种')+
   '<p class="homeHelp">'+(!items.length?'去自由区的湖畔钓鱼，每累计 30 分钟可收获一尾。':full?'鱼缸已满。点击已展出的鱼可将它收回。':'点击鱼种放入鱼缸，再点一次收回。展出不扣除收藏。')+'</p>'+
   '<div class="specimens fishTray">'+items.map(([name,id])=>{
    const on=h.tank.includes(id),size=state.growth.fish[name].max
    return '<button data-fish="'+id+'" aria-pressed="'+on+'" '+(full&&!on?'disabled':'')+'>'+img(id)+'<b>'+name+'</b><small>'+(on?'展出中':size?size+' cm':'可展出')+'</small></button>'
   }).join('')+'</div>'
 }
 function report(){
  return '<div class="homestead report">'+segmented(['委托','建设','伙伴','鱼缸','周报'])+
   '<div class="homeRow"><div class="skies"><button data-report="0" aria-pressed="'+(week===0)+'">本周</button><button data-report="-1" aria-pressed="'+(week===-1)+'">上周</button></div>'+
   '<button id="downloadCard">保存图片 ↓</button></div><canvas id="weekCard" aria-label="周报预览"></canvas>'+
   '<p class="homeHelp">配图取自当前家园。每天一列，彩色部分表示当天各项时长，深色部分为未记录时间。</p></div>'
 }
 function key(now){return [state.revision,Math.floor(now/60000),conflict,blocked].join('/')}
 function view(){
  const now=Date.now(),h=state.home
  stamp=key(now)
  if(section===4)return report()
  const c=ledger.commissions(state,now)
  nextUpdate=c.nextUpdate
  const sky=Object.entries(skies).map(([id,label])=>'<button data-sky="'+id+'" aria-pressed="'+(h.sky===id)+'">'+label+'</button>').join('')
  const page=[()=>dayView(c),()=>buildView(c,h),()=>palView(h),()=>tankView(h)][section]()
  const text=conflict?'其他页面已更新，请刷新后操作。':blocked?'当前为临时模式，家园只读。':notice
  return '<div class="homestead"><div class="vista"><canvas id="vista" width="288" height="116" role="img" aria-label="'+
   (section===3?'海底鱼缸':'八时岛家园全景')+'"></canvas></div><div class="homeBar"><b>'+shell+' '+c.balance+' 星贝</b>'+
   (section===3?'<small>海底展厅</small>':'<div class="skies">'+sky+'</div>')+'</div>'+
   segmented(['委托','建设','伙伴','鱼缸','周报'])+'<div class="homeText" role="status">'+esc(text)+'</div>'+page+'</div>'
 }
 function animate(){
  cancelAnimationFrame(frame)
  if(section===4){
   const target=$('#weekCard')
   filename=postcard(target,state,Date.now(),week)
   if(document.fonts.status!=='loaded')document.fonts.ready.then(()=>{if(target.isConnected)filename=postcard(target,state,Date.now(),week)})
   return
  }
  const canvas=$('#vista')
  function loop(now){
   if(!canvas.isConnected||!modal.open)return
   const still=state.still||reduced.matches
   if(now-last>=1000/16||!last||still){
    last=now
    const sky=harbor.resolve(state.home.sky,new Date(Date.now()).getHours())
    harbor.paint(canvas,state.home,still?0:now/1000,sky,section===3)
   }
   if(!still)frame=requestAnimationFrame(loop)
  }
  last=0;frame=requestAnimationFrame(loop)
  if(conflict||blocked)content.querySelectorAll('[data-build],[data-buddy],[data-fish],[data-sky]').forEach(b=>b.disabled=true)
 }
 function tick(now){
  if(modal.open&&activePanel==='home'&&(stamp!==key(now)||(section!==4&&now>=nextUpdate))){
   renderPanel(true)
  }
 }
 function open(index=0){week=0;notice='';openPanel('home',index)}
 function act(button){
  if(button.dataset.report!=null){week=Number(button.dataset.report);renderPanel(true);return}
  if(button.id==='downloadCard'){
   const a=document.createElement('a')
   a.download=filename;a.href=$('#weekCard').toDataURL('image/png');a.click()
   return
  }
  if(button.dataset.section!=null){
   section=Number(button.dataset.section);notice='';renderPanel();return
  }
  const action=['build','fish','buddy','sky'].find(a=>button.dataset[a]!=null)
  if(!action||busy)return
  const id=action==='build'?Number(button.dataset.build):button.dataset[action]
  const old=state.revision
  busy=true
  withLock(()=>{
   reconcile()
   if(!button.isConnected||!modal.open||activePanel!=='home'||conflict||blocked||state.revision!==old)return
   if(action==='build'&&state.home.levels[id]!==Number(button.dataset.rank))return
   const result=ledger.changeHome(state,Date.now(),action,id)
   if(!result){notice='条件已变化，请重新选择。';return}
   if(!save(result.state)){notice='保存失败，本次修改未生效。请重试。';return}
   state=result.state
   if(action==='buddy')motion.sync(state)
   const achieved=result.result.achieved.filter(a=>a.id.startsWith('home')).map(a=>a.name)
   notice=achieved.length?'成就达成 · '+achieved.join('、'):action==='build'?ledger.SITES[id]+' 已升至 '+state.home.levels[id]+' 级':''
  }).catch(()=>{notice='未能完成操作，请重新打开家园核对。'}).finally(()=>{
   busy=false
   if(modal.open&&activePanel==='home')renderPanel(true)
  })
 }
 return {open,view,animate,act,tick}
})()
