// 成长系统的对外门面。骰子由 ledger 按累计序号掷好，这里只负责把结果变成提示条和动画队列。
// 本文件不掷随机、不读时钟做结算：settle(now) 的 now 由调用方给一次，全程只用这一个值。
const growth=(()=>{
 let get=null,set=null,save=null,update=()=>{}
 const blank=()=>({kills:0,catches:0,marks:0,species:[],levels:0,events:[],achieved:[]})
 let pendingMarks=0
 const counts={}

 function toast(head,desc,kind){
  counts[kind||'']=(counts[kind||'']||0)+1
  const dialog=document.querySelector('dialog')
  const host=dialog&&dialog.open?dialog:document.body
  let box=document.getElementById('toasts')
  if(!box){box=document.createElement('div');box.id='toasts'}
  if(box.parentNode!==host)host.appendChild(box)
  const el=document.createElement('div')
  el.className='tt '+(kind||'')
  const b=document.createElement('b');b.textContent=head;el.append(b)
  if(desc){const small=document.createElement('small');small.textContent=desc;el.append(small)}
  box.appendChild(el)
  while(box.children.length>4)box.firstChild.remove()
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),600)},3000)
 }

 // 夜里不弹印记通知：先攒着，等不在夜里且页面可见时合并成一条摘要。
 function flushMarks(now,out){
  if(!pendingMarks||ledger.isNight(now)||document.hidden)return out
  const n=pendingMarks;pendingMarks=0
  const m=ledger.summary(get(),now).marks
  toast('获得 '+n+' 枚温泉印记','今日 '+m.today+' / '+m.cap+' · 累计 '+m.total,'mark')
  return out
 }

 // 读取快照 → 计算下一份状态 → 持久化 → 发布提示。写不进去就整笔丢弃，内存状态保持上一个已保存版本。
 function settle(now=Date.now(),slot=0){
  const current=get()
  const {events}=ledger.buildEvents(current,now)
  if(slot&&!events.some(e=>e.kind==='kill')){
   const special=ledger.finisherEvent(current,now)
   if(special&&special.seq===slot)events.push(special)
  }
  const {state:next,result}=ledger.applyDue(current,events,now)
  if(!result.changed)return flushMarks(now,blank())
  if(!save(next))return blank()
  set(next)
  const kills=result.events.filter(e=>e.kind==='kill')
  const last=ledger.slimeOf(kills.at(-1)?.payload.slime)
  const notes=[]
  if(kills[0]?.source==='heaven'){
   if(!next.sprites||next.still||matchMedia('(prefers-reduced-motion: reduce)').matches)
    notes.push(()=>toast('万剑归宗',last.name+'史莱姆 · 晶核 +1','kill'))
  }else if(result.kills)notes.push(()=>toast(result.kills===1?'讨伐史莱姆':'累计讨伐 '+result.kills+' 只史莱姆',
   (result.kills===1?(result.elite?'精英 · ':'')+last.name+'史莱姆':result.elite?'精英 '+result.elite+' 只':'讨伐完成')+
   ' · 晶核 +'+ledger.dropCores(result.kills,result.elite),'kill'))
  if(result.catches){
   // 一条鱼只发一条通知：按结果标签说人话，批量时只报首次发现和刷新纪录的次数。
   const known=new Set(ledger.KINDS.map(k=>k[0]))
   const dex=Object.keys(next.growth.fish).filter(k=>known.has(k)&&next.growth.fish[k].n>0).length
   const last=result.species.at(-1)
   if(result.catches===1){
    const head=last.tag==='first'?'首次发现 '+last.name:last.tag==='record'?'刷新纪录 '+last.name:'钓到'+last.name
    notes.push(()=>toast(head,'大小 '+last.size+' cm · 图鉴 '+dex+' / '+ledger.KINDS.length,'fish'))
   }else{
    const firsts=result.species.filter(s=>s.tag==='first').length
    const records=result.species.filter(s=>s.tag==='record').length
    const parts=[]
    if(firsts)parts.push('首次发现 '+firsts+' 种')
    if(records)parts.push('刷新纪录 '+records+' 次')
    notes.push(()=>toast('累计上钩 '+result.catches+' 次',parts.join(' · ')||('最新：'+last.name),'fish'))
   }
  }
  result.levels.forEach(l=>notes.push(()=>toast(l.line+' Lv.'+l.level,l.title||'修行精进','level')))
  notes.forEach(f=>f())
  result.achieved.forEach(a=>toast(a.name,a.reward?'专属奖励 · '+ledger.weaponOf(a.reward).name+' 已入库':a.desc,'ach'))
  pendingMarks+=result.marks
  update()
  return flushMarks(now,{kills:result.kills,catches:result.catches,marks:result.marks,species:result.species,
   levels:result.levels.length,events:result.events,achieved:result.achieved})
 }

 // 提醒音：只用本机 Web Audio 合成两声短音，不加载任何外部文件。
 // 只有用户主动打开声音开关后才创建音频上下文（浏览器要求在用户手势里创建），到点时只负责播放。
 // 创建或播放失败一律降级为纯文字提示：不抛异常，不影响计时、场景和奖励。
 const sound={ctx:null,failed:false,calls:0,played:0}
 function unlockSound(){
  if(sound.ctx||sound.failed)return !sound.failed
  try{
   const AC=globalThis.AudioContext||globalThis.webkitAudioContext
   if(!AC){sound.failed=true;return false}
   sound.ctx=new AC()
   const p=sound.ctx.state==='suspended'?sound.ctx.resume():null
   if(p&&typeof p.catch==='function')p.catch(()=>{})
   return true
  }catch{sound.failed=true;sound.ctx=null;return false}
 }
 function chime(){
  if(!sound.ctx||sound.failed)return false
  sound.calls++
  try{
   const t=sound.ctx.currentTime
   for(const [hz,at] of [[660,0],[880,.16]]){
    const o=sound.ctx.createOscillator(),g=sound.ctx.createGain()
    o.type='sine';o.frequency.value=hz
    g.gain.setValueAtTime(0,t+at)
    g.gain.linearRampToValueAtTime(.16,t+at+.02)
    g.gain.linearRampToValueAtTime(0,t+at+.3)
    o.connect(g);g.connect(sound.ctx.destination)
    o.start(t+at);o.stop(t+at+.32)
   }
   sound.played++
   return true
  }catch{sound.failed=true;return false}
 }

 return{
  init(getter,setter,saver,updater){pendingMarks=0;get=getter;set=setter;save=saver;update=updater||(()=>{});update()},
  settle,
  // 安静提醒只发一条轻量提示：不弹窗、不请求系统通知权限、不暂停、不换景、不发奖。
  // 文字提示先发，声音后放：音频不可用时用户仍然看得到提醒。
  remind(info){
   toast('已连续专注 '+info.minutes+' 分钟','可以起来活动一下。提醒不会自动暂停或切换场景。','remind')
   if(info.sound)chime()
  },
  // 提醒到点但「已提示」记录写不进存储：这次不弹提醒，只说明原因。提示条本身不带按钮，重试入口在设置里。
  remindFailed(info){
   toast('提醒未能发出','已连续专注 '+info.minutes+' 分钟，但「已提示」状态没能写入浏览器存储。可以在设置里重试。','remindFail')
  },
  unlockSound,
  soundStats:()=>({ready:!!sound.ctx&&!sound.failed,failed:sound.failed,calls:sound.calls,played:sound.played}),
  toastCount:kind=>counts[kind||'']||0
 }
})()
