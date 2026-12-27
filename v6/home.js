// This panel owns presentation only. All changes pass through the same lock
// and revision check as the armory. Opening it never interrupts a timer.
const homeUI=(()=>{
 const skies={auto:'自动',day:'晴昼',dusk:'落霞',night:'星夜'}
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
 // Small icons follow the same integer grid and outline as the inventory.
 const art=new Map()
 function glyph(id){
  if(art.has(id))return art.get(id)
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=c.height=20
  const ink='#180f2e',white='#fff9df',gold='#ffba3b',lemon='#ffef87',orange='#ee6d32',
   red='#f04d46',wine='#942643',oak='#965043',tan='#e89756',cream='#ffe8ae',
   blue='#4696db',sea='#26619d',sky='#92f3ff',green='#61db95'
  function b(x,y,w,h,k){g.fillStyle=k;g.fillRect(x,y,w,h)}
  function line(x,y,X,Y,k,w=1){
   const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
   for(let j=0;j<=n;j++)b(Math.round(x+(X-x)*j/n),Math.round(y+(Y-y)*j/n),w,w,k)
  }
  function disc(x,y,r,k){
   for(let i=-r;i<=r;i++){
    const a=Math.round(Math.sqrt(r*r-i*i))
    b(x-a,y+i,a*2+1,1,k)
   }
  }
  function roof(x,y,w,k){
   for(let j=0;j<=w;j++){
    b(x-j,y+j,2*j+1,1,k);b(x-j,y+j,1,1,gold);b(x+j,y+j,1,1,wine)
   }
   b(x-w,y+w+1,w*2+1,1,wine)
  }
  if(id==='shell'){
   b(4,5,12,8,orange);b(2,6,16,5,gold);b(7,3,6,12,gold);b(5,4,10,8,gold)
   b(3,6,2,3,lemon);b(5,4,3,2,lemon);b(8,3,4,2,white);b(12,4,3,2,lemon)
   for(const s of [-1,1]){
    line(9+(s===1?1:0)+s*6,8,9+(s===1?1:0)+s*3,13,orange,2)
    line(9+(s===1?1:0)+s*3,6,9+(s===1?1:0)+s,13,orange)
   }
   b(9,6,2,7,lemon);b(7,14,6,2,orange);b(8,14,4,1,white)
  }else if(id==='auto'){
   disc(9,10,7,sea);disc(9,9,7,sky);disc(9,9,5,ink)
   b(8,5,2,5,white);b(9,9,4,2,lemon);b(8,9,2,2,gold)
  }else if(id==='day'||id==='dusk'){
   const y=id==='day'?9:12
   disc(9,y,5,orange);disc(9,y-1,4,gold);b(7,y-4,4,1,lemon);b(6,y-3,1,2,white)
   for(const s of [-1,1]){
    b(9+s*7,y-1,2,2,gold);b(9,y+s*7-1,2,2,gold)
    for(const v of [-1,1])b(9+s*5,y+v*5-1,2,2,lemon)
   }
   if(id==='dusk'){
    g.clearRect(0,12,20,8);b(2,12,16,2,'#ff8194');b(5,15,10,2,'#af8eff')
    b(7,12,6,1,white);b(2,9,5,1,cream)
   }
  }else if(id==='night'){
   disc(9,10,7,'#9889fc');disc(9,9,6,'#d9ceff')
   g.globalCompositeOperation='destination-out';disc(13,6,6,ink);g.globalCompositeOperation='source-over'
   b(14,3,1,5,lemon);b(12,5,5,1,white);b(4,7,1,4,white)
  }else if(id==='scroll'){
   b(5,3,11,13,tan);b(5,4,10,10,cream);b(4,2,13,3,gold);b(5,2,11,1,lemon)
   b(4,14,12,3,oak);b(3,14,11,2,gold);b(4,14,9,1,cream)
   b(7,7,6,1,oak);b(7,10,4,1,oak);disc(14,13,3,wine);disc(14,12,2,red);b(13,11,2,1,white)
  }else if(id==='hammer'){
   line(4,15,13,6,oak,3);line(4,15,13,6,tan,1)
   line(6,4,13,11,sea,4);line(7,3,14,10,sky,4);line(8,3,15,10,white,2)
   line(6,4,8,2,blue,3);line(13,12,16,9,blue,2);line(11,6,9,8,gold,2)
  }else if(id==='dock'){
   b(2,15,16,2,blue);b(5,17,8,1,sky);b(9,2,1,12,oak)
   for(let j=0;j<8;j++){b(8-Math.floor(j*.75),4+j,1+Math.floor(j*.75),1,white);b(11,5+j,1+Math.floor(j*.6),1,red)}
   b(10,2,4,2,gold);b(3,13,14,1,tan);b(5,14,10,2,oak);b(7,14,6,1,gold)
  }else if(id==='tower'){
   b(6,8,8,10,cream);b(6,11,8,3,red);b(8,15,3,3,ink);b(5,5,10,4,oak);b(7,5,6,3,gold);b(9,5,2,3,white)
   roof(10,1,3,red);b(5,9,10,1,ink);b(4,16,2,2,green);b(14,16,2,2,green)
  }else if(id==='cottage'){
   b(4,9,13,8,cream);b(12,4,3,5,oak);roof(10,2,7,red)
   b(8,12,4,5,oak);b(5,12,2,3,blue);b(13,12,2,3,blue);b(3,16,4,2,green);b(13,16,4,2,green)
  }else if(id==='mill'){
   b(6,8,8,10,tan);b(7,8,5,10,cream);roof(10,3,5,red);b(9,15,2,3,oak)
   for(const s of [-1,1])for(const v of [-1,1]){
    line(9,9,9+6*s,9+6*v,oak,2);line(9+6*s,9+6*v,9+4*s,9+4*v,white,3)
   }
   disc(10,10,2,oak);b(9,9,2,2,gold)
  }
  const out=document.createElement('canvas');out.width=out.height=20
  const pen=out.getContext('2d')
  for(const [x,y] of [[0,1],[1,0],[0,-1],[-1,0]])pen.drawImage(c,x,y)
  pen.globalCompositeOperation='source-in';pen.fillStyle=ink;pen.fillRect(0,0,20,20)
  pen.globalCompositeOperation='source-over';pen.drawImage(c,0,0)
  const tag='<img class="homeGlyph" alt="" src="'+out.toDataURL()+'">'
  art.set(id,tag)
  return tag
 }
 function tabs(){
  const icons=[glyph('scroll'),glyph('hammer'),img('cat-0'),img('fish-02'),'<img alt="" src="'+$('#historyBtn img').src+'">']
  return '<div class="segments">'+['委托','建设','伙伴','鱼缸','周报'].map((n,i)=>
   '<button data-section="'+i+'" aria-pressed="'+(section===i)+'">'+icons[i]+n+'</button>').join('')+'</div>'
 }
 const shell='<i class="shell" aria-hidden="true">'+glyph('shell')+'</i>'
 function dayView(c){
  const count=ledger.DAILY.filter((m,i)=>c.progress[i]>=m).length
  const rows=ledger.DAILY.map((goal,i)=>{
   const done=c.progress[i]>=goal
   return '<div class="quest'+(done?' done':'')+'">'+icon(i)+'<div><div>'+modes[i][0]+
    '<small>'+Math.min(goal,c.progress[i])+' / '+goal+' 分钟</small></div>'+meter(c.progress[i]/goal,modes[i][2])+
    '</div><b>'+(done?'已得 ':'')+shell+' ×1</b></div>'
  }).join('')
  const days=c.full.map((done,i)=>'<span class="'+(done?'met':'')+((new Date(Date.now()).getDay()+6)%7===i?' today':'')+'">'+
   (done?'✓':WEEKDAYS[i].slice(1))+'</span>').join('')
  return title('今日委托　'+count+' / 3',count===3?'全勤奖励已到账 · +2 星贝':'全部完成再得 2 星贝')+
   rows+'<div class="weekQuest">'+title('本周全勤　'+c.weekCount+' 天',c.weekCount>=3?'本周已得 5 星贝':'满 3 天再得 5 星贝')+
   '<div class="stamps">'+days+'</div></div><p class="homeHelp">星贝自动入账，周一刷新。每段限前 10 小时，补记无效。'+
   (ledger.dropCapped(state,Date.now())?'本段已停止累计。':'')+'</p>'
 }
 function buildView(c,h){
  const n=h.levels.reduce((a,b)=>a+b,0)
  return title('岛屿建设　'+n+' / 12',c.spent?'已用 '+c.spent+' 星贝':'登岛礼物 · 2 星贝')+
   '<div class="works">'+ledger.SITES.map((name,i)=>{
    const rank=h.levels[i],cost=ledger.BUILD_COST[rank]
    const status=rank===3?'已满级':rank?'升级':'建造'
    const label=cost?status+' '+shell+' '+cost:status
    return '<div data-level="'+rank+'">'+glyph(['mill','cottage','tower','dock'][i])+'<div><strong>'+name+'</strong><span class="pips">'+'◆'.repeat(rank)+'◇'.repeat(3-rank)+'</span>'+
    '<small>'+(upgrades[i][rank]||'建设完成')+'</small></div><button data-build="'+i+'" data-rank="'+rank+'" aria-label="'+name+' '+status+(cost?' '+cost+' 星贝':'')+'" '+
    (!cost||c.balance<cost?'disabled':'')+'>'+label+'</button></div>'
   }).join('')+'</div><p class="homeHelp">建设只用星贝，不消耗武器材料。</p>'
 }
 function palView(h){
  const list=[{id:'cat',name:'小猫'},...ledger.SLIMES],g=state.growth
  const n=list.filter(k=>k.id==='cat'||g.slimes[k.id]).length
  return title('随行伙伴　'+n+' / 13','讨伐一次即可结伴')+'<div class="specimens">'+list.map(k=>{
   const cat=k.id==='cat',on=k.id===h.buddy,owned=cat||g.slimes[k.id]
   const where=cat?'初始伙伴':ledger.arenaOf(k.arena).name
   return '<button data-buddy="'+k.id+'" aria-pressed="'+on+'" '+(owned?'':'disabled')+'>'+
    (cat?img('cat-0'):portrait(k.id))+'<b>'+k.name+'</b><small>'+(on?'随行中':owned?'可随行':where)+'</small></button>'
  }).join('')+'</div><p class="homeHelp">伙伴会陪你工作、休息和钓鱼，随时可换。</p>'
 }
 function tankView(h){
  const items=ledger.KINDS.filter(([name])=>state.growth.fish[name]?.n)
  const full=h.tank.length===ledger.TANK_SIZE
  return title('潮汐鱼缸','已发现 '+items.length+' / 24 种')+
   '<p class="homeHelp">'+(!items.length?'在自由区累计 30 分钟，就能钓到第一尾鱼。':full?'鱼缸已满。点击已展出的鱼可将它收回。':'点击鱼种放入鱼缸，再点一次收回。展出不扣除收藏。')+'</p>'+
   (!items.length?'<div class="emptyTank">'+img('fish-01')+'<span>等待第一尾鱼入住</span></div>':'')+
   '<div class="specimens fishTray">'+items.map(([name,id])=>{
    const on=h.tank.includes(id),size=state.growth.fish[name].max
    return '<button data-fish="'+id+'" aria-pressed="'+on+'" '+(full&&!on?'disabled':'')+'>'+img(id)+'<b>'+name+'</b><small>'+(on?'展出中':size?size+' cm':'可展出')+'</small></button>'
   }).join('')+'</div>'
 }
 function report(){
  return '<div class="homestead report">'+tabs()+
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
  const sky=Object.entries(skies).map(([id,label])=>'<button data-sky="'+id+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+(h.sky===id)+'">'+glyph(id)+'<span>'+label+'</span></button>').join('')
  const page=[()=>dayView(c),()=>buildView(c,h),()=>palView(h),()=>tankView(h)][section]()
  const text=conflict?'其他页面已更新，请刷新后操作。':blocked?'当前为临时模式，家园只读。':notice
  return '<div class="homestead"><div class="vista"><canvas id="vista" width="288" height="116" role="img" aria-label="'+
   (section===3?'海底鱼缸':'八时岛家园全景')+'"></canvas></div><div class="homeBar"><b>'+shell+' '+c.balance+' 星贝</b>'+
   (section===3?'<small class="tankCount">'+img('fish-02')+' 展出 '+h.tank.length+' / '+ledger.TANK_SIZE+'</small>':'<div class="skies" role="group" aria-label="家园光照">'+sky+'</div>')+'</div>'+
   tabs()+'<div class="homeText" role="status">'+esc(text)+'</div>'+page+'</div>'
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
