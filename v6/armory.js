// Armory panels and combat share the same pixel drawings. This cache is display-only.
const armoryUI=(()=>{
 const icons=new Map()
 function art(id){
  if(icons.has(id))return icons.get(id)
  const c=document.createElement('canvas')
  c.width=c.height=36
  const g=c.getContext('2d')
  function block(x,y,w,h,color){
   g.fillStyle=color
   g.fillRect(Math.round(x),Math.round(y),w,h)
  }
  if(id==='chest'){
   const k='#200f29',brass='#ffad28',edge='#fff494',red='#a7312a'
   block(3,10,30,21,k);block(5,7,26,5,k);block(7,5,22,4,k)
   block(5,11,26,18,'#782337');block(5,10,26,5,red);block(7,8,22,3,'#f25a2b')
   block(8,7,20,2,brass);block(10,7,15,1,edge)
   block(5,19,26,7,red);block(6,20,24,2,'#ee5724')
   for(const x of [5,26]){
    block(x,10,5,18,'#702641');block(x+1,10,3,17,brass)
    block(x+1,10,1,15,edge);block(x+1,22,2,2,'#a74118')
    block(x+1,8,4,2,brass)
   }
   block(4,14,28,5,k);block(5,15,26,2,brass);block(6,15,24,1,edge)
   block(5,26,26,2,brass);block(6,26,24,1,edge)
   for(let j=-6;j<=6;j++){
    const a=6-Math.abs(j)
    block(18-a,17+j,1+a*2,1,k)
    if(a>0)block(19-a,17+j,a*2-1,1,j<0?edge:brass)
    if(a>2)block(21-a,17+j,a*2-5,1,j<0?'#a3fff4':'#1498b7')
   }
  }else createArsenal({block}).icon(ledger.weaponOf(id))
  icons.set(id,c.toDataURL())
  return icons.get(id)
 }
 // A small torch-lit display alcove drawn on a 160 × 48 pixel grid.
 function backdrop(){
  if(icons.has('room'))return icons.get('room')
  const c=document.createElement('canvas')
  c.width=160;c.height=48
  const g=c.getContext('2d')
  const b=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
  const stripe=(x,y,r,col)=>b(x-r,y,2*r+1,1,col)
  b(0,0,160,48,'#10132b')
  for(let j=0;j<7;j++)for(let i=-1;i<=10;i++){
   const x=i*16+(j%2)*8
   b(x,j*7,15,6,['#1c2146','#20254d','#22294b'][(j*23+i*7+12)%3])
   b(x+1,j*7,10,1,'#2c3054')
  }
  for(let i=0;i<40;i++){
   const r=21+Math.min(9,Math.floor(Math.sqrt(i)*2))
   stripe(80,i,r+4,'#373769');stripe(80,i,r+2,'#25204a');stripe(80,i,r,'#161534')
  }
  for(const x of [23,137]){
   b(x-6,0,13,44,'#10132b');b(x-4,0,9,42,'#414970');b(x,0,4,42,'#262949')
   for(const y of [2,33,38]){b(x-7,y,15,5,'#14142e');b(x-6,y,13,3,'#555e86');stripe(x,y,6,'#9294ad')}
   b(x-2,22,5,8,'#1a0f24');b(x-1,22,3,7,'#9b4231')
   for(let i=0;i<11;i++){
    const r=Math.round((10-i)*.38),center=x+Math.round(Math.sin(i*.7))
    stripe(center,21-i,r,'#ff602e')
    if(i<7)stripe(center,21-i,Math.max(0,r-1),'#ffcc3e')
    if(i<4)stripe(center,21-i,1,'#ffffa1')
   }
   stripe(x,22,5,'#fbaa35');stripe(x,23,4,'#91312b')
   const glow=g.createRadialGradient(x,18,0,x,18,18)
   glow.addColorStop(0,'#ff97379c');glow.addColorStop(1,'#ff7f2000')
   b(x-18,0,36,36,glow)
  }
  b(0,41,160,7,'#12112a')
  for(let i=0;i<7;i++)stripe(80,40+i,21+Math.floor(i/3)*4,['#fff4a1','#e39c4b','#552e49','#84506a','#302041','#44334d','#1e2036'][i])
  for(let i=0;i<26;i++){
   const x=37+(i*31)%88,y=4+(i*13)%34
   b(x,y,1,1,i%3?'#8865a3':'#ffeda6')
  }
  icons.set('room',c.toDataURL())
  return icons.get('room')
 }
 const techniques={
  woodBow:['木箭'],leaf:['飞叶','藤影追击'],moon:['月牙','三星绕月'],sun:['火矢','日轮齐射'],
  woodSword:['突刺'],sword:['寒锋','六芒冰阵'],flame:['火星斩','焰翼天翔'],void:['影切','夜幕吞星'],
  woodWand:['光点'],tide:['水滴','怒潮龙卷'],bloom:['飞花','花海回旋'],wand:['星火','群星坠落'],
  forge:['熔金斩','天火铸炉'],heaven:['剑气','太虚剑阵']
 }
 const move=(w,n)=>n===2?w.move:techniques[w.id][n===1?0:1]
 let previewRank=0,success=''
 function smith(w,info,n){
  const {rank,cap,cost,balance:b,ready}=info
  const tabs=Array.from({length:cap},(_,i)=>{
   const k=i+1
   return '<button data-rank="'+k+'" aria-pressed="'+(k===n)+'">'+ledger.RANKS[k]+(k===rank?' · 当前':' · 预览')+'</button>'
  }).join('')
  const button=cost?'<button id="upgrade" data-from="'+rank+'" '+(!ready||blocked||conflict?'disabled':'')+'>升至'+ledger.RANKS[rank+1]+'</button>':'<b class="fullRank">已满级</b>'
  const counter=(value,need)=>'<b class="'+(value<need?'lack':'enough')+'">'+value+'</b>'+(need?' / '+need:'')
  return '<div class="smith">'+
   '<div class="steps" aria-label="招式预览">'+tabs+'</div>'+
   '<div class="costs"><div><div class="stock"><i class="core"></i>晶核 '+counter(b.cores,cost?.cores)+'</div>'+
   '<div class="stock"><i class="restGem"></i>休息 '+counter(b.minutes,cost?.minutes)+' 分钟</div></div>'+button+'</div>'+
   (success?'<div class="forged" role="status">★ '+success+'</div>':'')+
   (n===3?'<div class="procInfo">'+reactions[w.id]+' · 实战每击 '+Math.round(100*techniqueChance(w))+'% 触发<br>未触发时使用中级招式。此处预览必定触发。</div>':'')+
   (w.id==='heaven'&&n===3?'<div class="finale"><b>万剑归宗 · 5‰</b><button id="trialHeaven">全屏试放</button><small>专注时每次普攻有千分之五的概率秒杀普通史莱姆，额外获得 1 枚晶核。试放无掉落。</small></div>':'')+
   '<small>'+(cost?'可用量 / 所需量。':w.basic?'木质武器最高为中级。':'高级招式已解锁。')+
    '普通怪掉 1 枚，精英掉 3 枚。仅计真实休息，升级不改历史记录。</small></div>'
 }
 function preview(){
  const c=$('#technique')
  if(c)motion.preview(c,selected,Number(c.dataset.level))
 }
 function refreshMaterials(){
  if(modal.open&&activePanel==='armory'&&selected&&$('.smith'))renderPanel(true)
 }
 function upgrade(button){
  const id=selected,from=Number(button.dataset.from)
  button.disabled=true
  withLock(()=>{
   if(reconcile()||blocked||conflict||!modal.open||activePanel!=='armory'||state.mode!==ledger.WORK||selected!==id)return
   const next=ledger.upgradeWeapon(state,id,Date.now(),from)
   if(!next){renderPanel(true);return}
   if(!save(next)){
    $('#armError').textContent=conflict?'存档已更新，请刷新。':'保存失败，未消耗晶核或休息额度。'
    button.disabled=conflict
    return
   }
   state=next;previewRank=from+1;won=null
   const item=ledger.weaponOf(id)
   success=item.name+'已升至'+ledger.RANKS[previewRank]+' · '+move(item,previewRank)
   onSync();renderPanel()
   $('#wear')?.focus({preventScroll:true})
  }).catch(()=>{
   if($('#armError'))$('#armError').textContent='升级未完成，请重新打开武器库核对。'
  })
 }
 let selected='',won=null
 const chest=()=>!selected
 function show(id=''){
  selected=id;won=null;previewRank=0;success=''
  openPanel('armory')
 }
 function onSync(){
  const w=ledger.weaponOf(state.armory.equipped)
  $('#rack img').src=art(w.id)
  const rank=ledger.rankOfWeapon(state,w.id)
  $('#rack').title='武器库 · '+w.name+' · '+ledger.RANKS[rank]
  $('#chest img').src=art('chest')
  if($('#actors').dataset.equipped!==w.id||Number($('#actors').dataset.rank)!==rank)motion.equip(w.id,rank)
 }
 function leftText(ms){
  const s=Math.ceil(ms/1000)
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
 }
 function tick(work){
  const {ready,remaining,progress}=ledger.charge(state.armory,work)
  const button=$('#chest'),name=ready?'可抽取':'宝箱'
  if(button.dataset.ready!==String(ready)){
   button.dataset.ready=ready
   button.querySelector('span').textContent=name
   button.setAttribute('aria-label',ready?'宝箱可抽取':'专注宝箱')
  }
  const row=$('#charge')
  if(!row)return
  row.style.setProperty('--fill',100*progress/ledger.DRAW_STEP+'%')
  const status=ready?'抽取机会 1 / 1':ledger.dropCapped(state,Date.now())?'已满 10 小时 · 充能暂停':'还需工作 '+leftText(remaining)
  if($('#balance').textContent!==status)$('#balance').textContent=status
  $('#draw').disabled=conflict||blocked||!ready
 }
 function view(){
  const a=state.armory,w=ledger.weaponOf(selected)
  const owned=a.owned.includes(selected),equipped=a.equipped===selected
  const info=owned?ledger.upgradeInfo(state,selected,Date.now()):null
  const n=previewRank||info?.rank||1
  const demo=owned&&!won
  const title=chest()?'专注宝箱':w.name
  const sub=chest()?'九件进阶武器等概率抽取，可重复':
    (owned?ledger.RANKS[n]+(n!==info.rank?'预览':''):w.threshold?'成就专属':w.basic?'初始':'进阶')+' · '+move(w,n)
  const badge=won?(won.fresh?'新武器入库':'重复抽取 · 已计数'):equipped?'已装备':owned?'已拥有':'未获得'
  const action=chest()?'':owned?'<button id="wear" '+(conflict||blocked?'disabled':'')+'>'+
   (state.sprites?(equipped?(n!==info.rank?'试招 · '+ledger.RANKS[info.rank]:'试招'):'装备并试招'):(equipped?'已装备':'装备'))+'</button>':'<span class="lockedText">'+(w?.threshold?'成就奖励':'宝箱中获得')+'</span>'
  const collected=ledger.STANDARD_WEAPONS.filter(item=>a.owned.includes(item.id)).length
  const rewards=ledger.PRIZES.filter(item=>!item.hidden||a.owned.includes(item.id)).map(item=>{
   const has=a.owned.includes(item.id)
   const desc=has?(a.equipped===item.id?'已装备 · ':'')+ledger.RANKS[ledger.rankOfWeapon(state,item.id)]:'再抽 '+(item.threshold-a.draws)+' 把可得'
   return '<button class="relic" style="--shine:'+item.light+'" data-item="'+item.id+'" aria-pressed="'+(selected===item.id)+'"><img alt="" src="'+art(item.id)+'"><span><b>'+item.name+'</b><small>'+item.achievement+' · '+desc+'</small></span></button>'
  }).join('')
  const banner=(won?.rewards||[]).map(item=>'<button class="prizeDrop" data-item="'+item.id+'"><img alt="" src="'+art(item.id)+'"><span>★ '+item.achievement+'<small>额外奖励 · '+item.name+' 已入库</small></span><b>查看 ▶</b></button>').join('')
  const ordinary=won?.achieved.filter(x=>!x.reward)||[]
  const cards=ledger.STANDARD_WEAPONS.map(item=>{
   const has=a.owned.includes(item.id),using=a.equipped===item.id
   return '<button data-item="'+item.id+'" class="'+(has?'owned':'locked')+(using?' inUse':'')+'" aria-pressed="'+(selected===item.id)+'" aria-label="'+item.name+'，'+(using?'已装备':has?'已拥有':'未获得')+'"><img alt="" src="'+art(item.id)+'"><span>'+item.name+'</span>'+(has?'<small class="rankTag r'+ledger.rankOfWeapon(state,item.id)+'">'+ledger.RANKS[ledger.rankOfWeapon(state,item.id)]+'</small>':'')+'</button>'
  }).join('')
  return '<div class="armory">'+
   '<div class="showcase'+(demo?' arenaDemo':'')+'" style="--glow:'+(w?.light||'#ffd264')+';background-image:url('+backdrop()+')">'+
    (demo?'<canvas id="technique" width="160" height="70" data-level="'+n+'" aria-label="'+w.name+ledger.RANKS[n]+'招式预览"></canvas>':
    '<img class="'+(won?'reveal':'')+'" alt="" src="'+art(selected||'chest')+'">')+
    (won?'<img class="lid" alt="" src="'+art('chest')+'"><img class="boxBase" alt="" src="'+art('chest')+'"><i class="flash"></i>':'')+
    (chest()?'':'<span>'+badge+'</span>')+'</div>'+
   '<div class="itemTitle" role="status"><div><b>'+title+'</b><small>'+sub+'</small></div>'+action+'</div>'+
   (info?smith(w,info,n):'')+
   '<div id="armError" role="alert"></div>'+
   banner+(ordinary.length?'<div class="unlocks">★ 达成成就　'+ordinary.map(x=>x.name).join(' · ')+'</div>':'')+
   '<div id="charge" role="group" aria-label="专注宝箱"><div><div id="balance"></div><div class="chargeBar"><i></i></div></div><button id="draw" disabled>抽取武器</button></div>'+
   '<small class="rules">工作满 1 小时可抽一次，机会不叠加。重复抽取也计数。</small>'+
   '<div class="shelfTitle"><span>成就专属</span><span>累计抽取 '+a.draws+' 把</span></div>'+
   '<div class="relics">'+rewards+'</div>'+
   '<div class="shelfTitle regular"><span>常规收藏　'+collected+' / '+ledger.STANDARD_WEAPONS.length+'</span><span>已装备 · '+ledger.weaponOf(a.equipped).name+'</span></div>'+
   '<div class="armGrid">'+cards+'</div></div>'
 }
 function handle(button){
  if(button.dataset.rank){
   previewRank=Number(button.dataset.rank);success='';won=null
   renderPanel(true)
   return
  }
  if(button.id==='trialHeaven'){motion.trial();return}
  if(button.id==='upgrade'){upgrade(button);return}
  if(button.dataset.item){
   selected=button.dataset.item;won=null;previewRank=0;success=''
   renderPanel(true)
   content.scrollTop=0
   return
  }
  const drawing=button.id==='draw',id=selected
  if(!drawing&&button.id!=='wear')return
  button.disabled=true
  withLock(()=>{
   if(reconcile()||conflict||blocked||!modal.open||activePanel!=='armory'||state.mode!==ledger.WORK)return
   const result=drawing?ledger.drawWeapon(state,Date.now()):null
   if(drawing&&!result){tick(ledger.resourceMs(state,Date.now())[0]);return}
   if(!drawing&&!state.armory.owned.includes(id))return
   const next=drawing?result.state:{...state,armory:{...state.armory,equipped:id}}
   if((drawing||state.armory.equipped!==id)&&!save(next)){
    $('#armError').textContent=conflict?'其他页面已更新，请刷新。':'未能保存，抽取机会和装备均已保留。'
    button.disabled=conflict
    return
   }
   state=next
   if(drawing){
    selected=result.item.id;won=result;previewRank=0;success=''
    renderPanel()
    $('#wear')?.focus({preventScroll:true})
   }else{
    modal.close()
    onSync()
    motion.equip(id,ledger.rankOfWeapon(state,id),true)
   }
   tick(ledger.resourceMs(state,Date.now())[0])
  }).catch(()=>{
   if($('#armError'))$('#armError').textContent='操作未完成，请刷新后核对武器库。'
  })
 }
 return {view,show,onSync,tick,handle,preview,refreshMaterials}
})()
