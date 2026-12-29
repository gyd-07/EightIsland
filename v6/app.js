// One durable timeline. Everything shown by the scene is derived from this store.
const $=s=>document.querySelector(s), modal=$('dialog'), content=$('#body')
const modes=[['工作','林间遗迹','gold'],['休息','星落营地','lilac'],['自由','暮光湖畔','aqua']]
const key='eight-island.v1', backupKey=key+'.bak', remindKey=key+'.remind', hour=3600000
const blankState=ledger.blankState
const sumsOf=ledger.sumsOf
let state=blankState(), blocked=false, blockedWhy='', unsaved=false, conflict=false, rawStored=null, loadWarnings=[], importWarnings=[], importPrefs=null, importPrefsError=''
const slots=[$('#rack'),$('#chest')]
$('#rack').onclick=()=>armoryUI.show(state.armory.equipped)
$('#chest').onclick=()=>armoryUI.show()
function legacyWeapon(){
 try{return localStorage.getItem(key+'.weapon')}catch{return null}
}
function warn(text){
 const w=$('#warning');w.textContent=text;w.hidden=!text
}
// 存档读不进来时也必须留得住原文件：导出走原串，不让用户只剩一个空白的临时记录。
// 原串这条路不带提醒偏好块，那份内容必须原样交还用户，不能被改写。
function exportText(){
 if(blocked&&rawStored)return rawStored
 // 提醒偏好作为可选附加块跟着导出；它不写进计时存档，导入时由用户决定要不要一并恢复。
 return JSON.stringify({...state,remindPrefs:{enabled:remind.enabled,minutes:remind.minutes,sound:remind.sound}},null,2)
}
function backupRaw(){try{return localStorage.getItem(backupKey)}catch{return null}}
function fill(r){
 const s=r.state
 if(r.missing.armory&&legacyWeapon()==='sword')s.armory.equipped='sword'
 if(r.missing.saveId)s.saveId=ledger.freshId()
 if(r.missing.seed)s.growth.seed=ledger.freshSeed()
 return s
}
function parseSave(raw){
 // 解析失败就把原串交给机制层，让它给出「请选择 JSON 存档」那句提示。
 let obj=raw,split=null
 try{obj=JSON.parse(raw);split=ledger.splitRemindPrefs(obj);obj=split.save}catch{}
 const r=ledger.normalizeSave(obj,Date.now())
 if(!r.ok)throw Error(r.error)
 importWarnings=r.warnings||[]
 importPrefs=split?split.prefs:null
 importPrefsError=split?.error||''
 return fill(r)
}
function paintWarning(){
 const issues=ledger.detectAnomalies(state,Date.now())
 const n=issues.length+loadWarnings.length
 const review=n>0&&!loadWarnings.length&&issues.every(w=>w.code==='long-work')
 const gear=$('#settings')
 gear.classList.toggle('review',review)
 gear.title=review?'设置 · 有 '+n+' 条超长工作记录需要核对':'设置'
 gear.setAttribute('aria-label',gear.title)
 warn(conflict?'其他标签页已更新存档，本页已改为只读，请刷新页面。'
  :unsaved?'暂未保存，请先在设置中导出备份。'
  :blocked?'未能读取原存档（'+blockedWhy+'），暂用临时模式。请在设置中备份。'
  :n&&!review?'有 '+n+' 条记录需要核对，详见设置。':'')
}
try{
 const raw=localStorage.getItem(key)
 if(raw){
  rawStored=raw
  const r=ledger.normalizeSave(raw,Date.now(),{strict:false})
  if(!r.ok)throw Error(r.error)
  if(r.migrated){try{localStorage.setItem(backupKey,raw)}catch{}}
  loadWarnings=r.warnings||[]
  state=fill(r)
 }else if(['sword','wand'].includes(legacyWeapon())){
  state.armory.owned.push('wand','sword')
  state.armory.equipped=legacyWeapon()
 }
}catch(err){
 blocked=true;blockedWhy=err.message||'格式无法识别'
}
function storedRevision(){
 try{
  const raw=localStorage.getItem(key)
  if(!raw)return 0
  const rev=JSON.parse(raw).revision
  return Number.isSafeInteger(rev)&&rev>0?rev:0
 }catch{return 0}
}
function setConflict(value=true){
 conflict=value
 $('#toggle').disabled=value
 for(const tab of [...tabs,...slots,$('#changeLake'),$('#changeScene')])tab.disabled=value
 if(value)for(const b of modal.querySelectorAll('#upgrade,#draw,#wear'))b.disabled=true
 paintWarning()
}
// 每次写入都先核对修订号：别的标签页写过就退回只读，不覆盖别人的记录。
function save(next=state){
 if(conflict){paintWarning();return false}
 try{
  if(blocked)throw Error('blocked')
  const rev=storedRevision()
  if(rev>next.revision){setConflict();return false}
  const payload={...next,revision:rev+1}
  localStorage.setItem(key,JSON.stringify(payload))
  next.revision=payload.revision
  unsaved=false;paintWarning();return true
 }catch{unsaved=true;paintWarning();return false}
}
function adopt(data){
 state=ledger.ensureState(data)
 // 基准修订号对齐存储：拿到的状态若不是刚从存储读出来的，也不能被当成别人的新版本。
 state.revision=Math.max(state.revision||0,storedRevision())
 if(state.saveId==null)state.saveId=ledger.freshId()
 if(state.growth.seed==null)state.growth.seed=ledger.freshSeed()
 unsaved=false
 growth.init(()=>state,s=>{state=s},save,paintBadges)
 sync();paintWarning()
}
// 别的标签页更新了存档：本地没有未保存内容且没在计时才静默跟随，否则退回只读请用户刷新。
function reconcile(){
 if(blocked||conflict)return false
 let raw
 try{raw=localStorage.getItem(key)}catch{return false}
 if(!raw)return false
 let r
 try{r=ledger.normalizeSave(raw,Date.now(),{strict:false})}catch{return false}
 if(!r.ok||r.state.revision<=state.revision)return false
 if(unsaved||state.start!=null){setConflict();return false}
 adopt(fill(r))
 if(modal.open)modal.close()
 return true
}
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue)reconcile()})
function withLock(fn,name=key){
 const locks=globalThis.navigator?.locks
 return locks?locks.request(name,fn):Promise.resolve().then(fn)
}
function dateStart(offset=0){return ledger.shiftDay(Date.now(),offset)}
function records(day,now=Date.now()){return ledger.segmentsInDay(ledger.segmentsAt(state,now),day)}
const tabs=modes.map(([name,title,tone],i)=>{
 const el=document.createElement('button')
 el.style.setProperty('--tone','var(--'+tone+')')
 el.innerHTML='<img alt=""><b>'+name+'</b><small></small><span class="bar"><i></i></span>'
 el.querySelector('img').src=$('#icon'+i).src
 el.onclick=()=>{if(i!==state.mode)transition(i,!!state.start)}
 $('nav').append(el)
 return el
})
function transition(next,running){
 reconcile()
 if(conflict)return
 const now=Date.now()
 if(now<(state.start||state.log.at(-1)?.[2]||0)){paintWarning();return}
 // 写入成功才切换计时状态。失败时原段仍在运行，重试从同一起点结算。
 const candidate={...state,mode:next,start:running?now:null}
 if(state.start!=null&&now>state.start){
  candidate.log=[...state.log,[state.mode,state.start,now,'timer']]
  candidate.elapsed+=now-state.start
 }
 if(next!==state.mode)candidate.elapsed=0
 // 旧档损坏时保留原有临时模式，不覆盖原档。
 if(!blocked&&!save(candidate)){
  if(!conflict&&state.start!=null&&!running)warn('暂停未保存，仍在计时。请重试或在设置中导出备份。')
  return
 }
 state=candidate
 sync();paintWarning();settleLocked()
}
// Resolve due rewards in the old place, even between two five-second polls.
// Keep start, elapsed, log and reminder segment intact when travelling.
function travel(id,mode=ledger.FREE){
 return withLock(()=>{
  if(reconcile()||conflict||state.mode!==mode)return
  const field=['arena','haven','lake'][mode]
  const dest=[ledger.arenaOf,ledger.havenOf,ledger.lakeOf][mode](id).id
  if(dest===state[field]){modal.close();return}
  const now=Date.now()
  if(now<(state.start||state.log.at(-1)?.[2]||0))return warn('请先核对设备时间。')
  const dueKey=['kills','marks','catches'][mode]
  if(ledger.computeDue(state,now)[dueKey]){
   settle(now)
   if(ledger.computeDue(state,now)[dueKey])return
  }
  const next={...state,[field]:dest}
  if(!blocked&&!save(next))return
  state=next
  const notices=modal.querySelector('#toasts')
  if(notices)document.body.append(notices)
  modal.close()
  sync()
 })
}
function tick(){
 const now=Date.now(),total=state.elapsed+(state.start?Math.max(0,now-state.start):0)
 const label=fmt(total),clock=$('time')
 if(clock.getAttribute('aria-label')!==label){
  clock.setAttribute('aria-label',label)
  clock.innerHTML=Array.from(label,glyph).join('')
  clock.style.transform=label.length>8?'scale('+(8/label.length)+')':''
 }
 const title=(state.start?label+' · ':'')+modes[state.mode][1]+' · 八时岛'
 if(document.title!==title)document.title=title
 const segs=ledger.segmentsAt(state,now)
 const sums=sumsOf(ledger.segmentsInDay(segs,ledger.localMidnight(now)))
 // 升级不一定伴随奖励，按真实计时检查等级，只有变化时才重绘。
 const real=sumsOf(ledger.realSegs(segs))
 const capped=ledger.dropCapped(state,now),notice=$('#dropLimit')
 const wasCapped=!notice.hidden
 notice.hidden=!capped
 armoryUI.tick(ledger.resourceMs(state,now,segs)[0])
 if(modal.open&&activePanel==='home')homeUI.tick(now)
 if(capped!==wasCapped&&modal.open&&['growth','lakes','places'].includes(activePanel))renderPanel(true)
 const level=ledger.levelOf(ledger.totalMinutesOf(real))
 if(level!==badgeLevel)paintBadges(now)
 const goals=ledger.goalsAt(state,now)
 tabs.forEach((el,i)=>{
  const goal=goals[i]*60000
  const duration=goals[i]%60?Math.floor(goals[i]/60)+':'+pad(goals[i]%60):goals[i]/60+'h'
  const text=fmt(sums[i],false)+'<span> / '+duration+'</span>'
  el.classList.toggle('fineGoal',goals[i]%60!==0||goals[i]>=600)
  const sm=el.querySelector('small')
  if(sm.innerHTML!==text)sm.innerHTML=text
  const desc=modes[i][0]+' · 今天 '+fmt(sums[i])+' / 目标 '+fmt(goal,false)
  el.title=desc;el.setAttribute('aria-label',desc)
  el.style.setProperty('--p',Math.min(100,sums[i]*100/goal)+'%')
 })
}
function sync(){
 const place=[ledger.arenaOf(state.arena),ledger.havenOf(state.haven),ledger.lakeOf(state.lake)]
 const sceneChanged=document.body.dataset.scene!==place[state.mode].id
 document.body.dataset.scene=place[state.mode].id
 modes[0][1]=place[0].name
 modes[1][1]=place[1].name
 $('#changeScene').setAttribute('aria-label',place[state.mode].name+'，切换'+['战场','休息地','湖畔'][state.mode])
 document.body.dataset.lake=state.lake
 const lake=ledger.lakeOf(state.lake)
 modes[2][1]=lake.name
 $('#fishGuide img').src=$('#sprite-'+lake.fish[0][1]).src
 document.body.dataset.mode=state.mode
 if(sceneChanged&&!state.still&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const scene=$('#panorama')
  scene.animate?.([{opacity:.63},{opacity:1}],{duration:260,easing:'ease-out'})
 }
 for(const [c,on] of Object.entries({playing:!!state.start,sprites:state.sprites,still:state.still}))
  document.body.classList.toggle(c,!!on)
 tabs.forEach((el,i)=>el.setAttribute('aria-pressed',i===state.mode))
 $('#location').textContent=modes[state.mode][1]
 const label=state.start?'暂停计时':state.elapsed?'继续计时':['开始专注','开始休息','开始自由时光'][state.mode]
 $('#toggle span').textContent=label
 $('#toggle').setAttribute('aria-label',label)
 motion.sync(state)
 armoryUI.onSync()
 tick()
}
let badgeLevel
function paintBadges(now=Date.now()){
 const L=ledger.summary(state,now).levels
 if(badgeLevel===L.total)return
 badgeLevel=L.total
 $('#level').textContent='Lv.'+L.total
 $('#growth').title='成长手册 · '+L.title
 if(modal.open&&activePanel==='growth'&&section===0)renderPanel(true)
}
// Poll only the current live attack. Opening the rack, resizing, trying a
// technique, and replaying a movie cannot create or multiply a kill.
let checkedSwing=0
function checkFinisher(now){
 if(document.hidden||modal.open||blocked||conflict)return
 const slot=ledger.finisherSlot(state,now)
 if(!slot||slot===checkedSwing)return
 checkedSwing=slot
 if(now-slot>=800||!ledger.finisherEvent(state,now))return
 withLock(()=>{
  if(reconcile()||blocked||conflict||modal.open||document.hidden)return
  const at=Date.now()
  if(ledger.finisherSlot(state,at)===slot)settle(at,slot)
 }).catch(()=>paintWarning())
}
function settle(now=Date.now(),slot=0){
 const r=growth.settle(now,slot)
 if(r.kills){
  armoryUI.refreshMaterials()
  const kill=r.events.filter(e=>e.kind==='kill').at(-1)
  const next=ledger.nextSlime(state)
  if(kill.source==='heaven')motion.finish(kill.payload.slime,next)
  else motion.play('kill',kill.payload.slime,next)
  if(modal.open&&(activePanel==='places'||(activePanel==='growth'&&section===0)))renderPanel(true)
 }
 if(r.catches){
  motion.play('catch',r.species.at(-1)?.art)
  if(modal.open&&(activePanel==='lakes'||(activePanel==='growth'&&section===2)))renderPanel(true)
 }
 return r
}
// 结算走浏览器锁，锁内先重新读一遍最新存档，避免两个标签页同时发同一笔奖励。
function settleLocked(){return withLock(()=>{reconcile();if(!conflict)return settle()}).catch(()=>{})}
// 用户明确确认过的整体替换（导入、恢复备份）：允许覆盖别人的修订，但仍然走同一条写入路径。
function replaceSave(next){
 const wasConflict=conflict
 conflict=false
 next.revision=Math.max(next.revision||0,storedRevision())
 const saved=save(next)
 if(wasConflict)setConflict(!saved)
 return saved
}
function restoreBackup(){
 const raw=backupRaw()
 if(!raw)return false
 const r=ledger.normalizeSave(raw,Date.now())
 if(!r.ok)throw Error(r.error)
 const next=fill(r),prevBlocked=blocked,prevRaw=rawStored
 blocked=false
 if(!replaceSave(next)){blocked=prevBlocked;rawStored=prevRaw;return false}
 rawStored=null
 adopt(next);settle()
 return true
}
// 手动补记与撤销：只进统计，不进结算，也不碰正在运行的大钟。写入失败时当前记录保持不变。
function addManual(entry){
 const r=ledger.applyBackfill(state,entry,Date.now())
 if(!r.ok)return r
 if(!save(r.state))return{ok:false,error:'未能写入，当前记录已保留。'}
 state=r.state;sync();paintWarning()
 return r
}
function dropManual(entry){
 const r=ledger.removeManual(state,entry)
 if(!r.ok)return r
 if(!save(r.state))return{ok:false,error:'未能写入，当前记录已保留。'}
 state=r.state;sync();paintWarning()
 return r
}
$('#toggle').onclick=()=>transition(state.mode,!state.start)
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&!modal.open&&!e.repeat&&e.target===document.body){e.preventDefault();$('#toggle').click()}
})
// 提醒偏好单独存一个键，不进奖励账本：改提醒不会碰计时状态和已发奖励。读不出来就静默按默认关闭处理。
let remind=ledger.remindBlank(),remindFailed=null,watchedFrom=Date.now()
function loadRemind(){
 let next=ledger.remindBlank()
 try{
  const raw=localStorage.getItem(remindKey)
  if(raw){const r=ledger.normalizeRemind(JSON.parse(raw));if(r.ok)next=r.value}
 }catch{}
 remind=next
}
loadRemind()
function saveRemind(next){
 const r=ledger.normalizeRemind(next)
 if(!r.ok)return{ok:false,error:r.error,retry:false}
 try{
  localStorage.setItem(remindKey,JSON.stringify(r.value))
  remind=r.value;remindFailed=null
  return{ok:true,value:r.value}
 }catch{
  remindFailed=next
  return{ok:false,error:'提醒设置未能保存，请重试。',retry:true}
 }
}
window.addEventListener('storage',e=>{if(e.key===remindKey)loadRemind()})
// 同段只提示一次：先在浏览器锁里重读一遍已提示记录，认领成功才发提示。
// 多个标签页同时到点时，锁让它们排成队，第二个进来时 firedFor 已经写好，直接放弃。
// remindClaimFailed 记着「到点了但已提示记录写不进去」的那一段：这次不弹提醒，但要让用户看见原因，并能在设置里重试。
let remindClaimFailed=null
function claimReminder(segmentStart){
 return withLock(()=>{
  let latest=remind
  try{
   const raw=localStorage.getItem(remindKey)
   if(raw){const n=ledger.normalizeRemind(JSON.parse(raw));if(n.ok)latest=n.value}
  }catch{}
  const claim=ledger.reminderClaim(latest,segmentStart)
  if(!claim.ok){remind=latest;return{ok:false,reason:'claimed'}}
  try{localStorage.setItem(remindKey,JSON.stringify(claim.prefs))}
  catch{return{ok:false,reason:'write'}}
  remind=claim.prefs
  remindClaimFailed=null
  growth.remind({minutes:claim.prefs.minutes,sound:claim.prefs.sound})
  return{ok:true}
 },remindKey).catch(()=>({ok:false,reason:'lock'}))
}
function pollReminder(){
 const now=Date.now()
 // 段换了或提醒关了，之前那次失败就已经作废；设置页开着就跟着重绘。
 if(remindClaimFailed&&(remindClaimFailed.segmentStart!==state.start||!remind.enabled)){
  remindClaimFailed=null
  if(modal.open&&activePanel==='settings')renderPanel(true)
 }
 const r=ledger.reminderDue(state,now,remind,{hidden:document.hidden,conflict,watchedFrom:Math.min(watchedFrom,now)})
 if(!r.due)return Promise.resolve(false)
 return claimReminder(r.segmentStart).then(res=>{
  if(res.ok){if(modal.open&&activePanel==='settings')renderPanel(true);return true}
  if(res.reason!=='write')return false
  // 写不进去就不能标记已提示，所以这次不弹提醒；按段只报一次原因，重试入口在设置里。
  if(!remindClaimFailed){
   remindClaimFailed={segmentStart:r.segmentStart,minutes:remind.minutes,retried:false}
   growth.remindFailed({minutes:remind.minutes})
   if(modal.open&&activePanel==='settings')renderPanel(true)
  }
  return false
 })
}
function retryReminder(){
 const f=remindClaimFailed
 if(!f||f.segmentStart!==state.start)return Promise.resolve(false)
 return claimReminder(f.segmentStart).then(res=>{
  // 别的标签页已经认领过，说明那一段已经有人提示过，这里不再算失败。
  if(res.ok||res.reason==='claimed')remindClaimFailed=null
  else remindClaimFailed={...f,retried:true}
  if(modal.open&&activePanel==='settings')renderPanel(true)
  return res.ok
 })
}
// 浏览器要求在用户手势里创建音频上下文：刷新后声音偏好还在，但要等用户点一下页面才能重新解锁。
function unlockIfWanted(){if(remind.sound)growth.unlockSound()}
addEventListener('pointerdown',unlockIfWanted)
addEventListener('keydown',unlockIfWanted)
adopt(state)
settle()
setInterval(()=>{if(!document.hidden){tick();checkFinisher(Date.now())}},400)
setInterval(()=>{if(!document.hidden)settleLocked()},5000)
setInterval(()=>{if(!document.hidden)pollReminder()},1000)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)return
 watchedFrom=Date.now();reconcile();tick();settleLocked();pollReminder()
})
addEventListener('pageshow',()=>{watchedFrom=Date.now();reconcile();tick();settleLocked();pollReminder()})
