/* Node.js + playwright. All writes use an isolated, disposable browser context. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs/promises')
async function isolated(browser,file,run,prep){
 const ctx=await browser.newContext({timezoneId:'Asia/Shanghai'})
 try{
  const errors=[]
  ctx.on('page',page=>page.on('pageerror',e=>errors.push(String(e))))
  const pg=await ctx.newPage()
  // prep 在导航前跑：页面一加载时钟就是固定值，watchedFrom 不会取到真实系统时间。
  if(prep)await prep(pg)
  await pg.goto(file)
  await run(pg,ctx,file)
  assert.deepEqual(errors,[])
  console.log('PASS',run.name)
 }finally{await ctx.close()}
}

async function conflictReadOnly(pg,ctx,file){
 await pg.keyboard.press('Space')
 const started=await pg.evaluate(()=>JSON.stringify(state))
 assert(JSON.parse(started).start)
 const other=await ctx.newPage()
 await other.goto(file)
 await other.click('nav button:nth-child(2)')
 await pg.waitForFunction(()=>conflict,null,{timeout:3500})
 const snapshot=()=>pg.evaluate(()=>[JSON.stringify(state),localStorage.getItem(key)])
 const before=await snapshot()
 assert.equal(before[0],started)
 assert.match(await pg.locator('#warning').textContent(),/只读/)
 assert(await pg.locator('#toggle').isDisabled())
 assert.equal(await pg.locator('nav button:disabled').count(),3)
 await pg.evaluate(()=>$('#toggle').click())
 assert.deepEqual(await snapshot(),before)
 await pg.evaluate(()=>document.activeElement.blur())
 await pg.keyboard.press('Space')
 assert.deepEqual(await snapshot(),before)
 await pg.evaluate(()=>{tabs[1].click();tabs[2].click()})
 assert.deepEqual(await snapshot(),before)
 await pg.evaluate(()=>transition(2,true))
 assert.deepEqual(await snapshot(),before)
 await other.click('#toggle')
 assert(await other.evaluate(()=>!state.start&&state.mode===1))
 await other.click('#toggle')
 await other.click('nav button:nth-child(3)')
 assert(await other.evaluate(()=>state.mode===2&&!!state.start))
 await other.click('#toggle')
 const disk=JSON.parse(await other.evaluate(()=>localStorage.getItem(key)))
 assert.equal(disk.start,null)
 assert.equal(disk.mode,2)
 assert.equal((await snapshot())[0],started)
 await pg.reload()
 assert.deepEqual(await pg.evaluate(()=>state),disk)
 assert(await pg.locator('#toggle').isEnabled())
}

async function failedPause(pg){
 const start=Date.parse('2026-03-17T01:00:00Z'),min=60000
 await pg.clock.setFixedTime(start)
 await pg.click('#toggle')
 const fail=()=>pg.evaluate(()=>{
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
   if(k===key)throw Error('simulated failure')
   return write.call(this,k,v)
  }
  window.restoreWrite=()=>{Storage.prototype.setItem=write}
  const raw=localStorage.getItem(key)
  $('#toggle').click()
  return {unchanged:raw===localStorage.getItem(key),running:state.start,segments:state.log.length,
   elapsed:state.elapsed,button:$('#toggle span').textContent,warned:unsaved&&!$('#warning').hidden,warning:$('#warning').textContent}
 })
 const check=r=>{
  assert.deepEqual([r.unchanged,r.running,r.segments,r.elapsed,r.button],[true,start,0,0,'暂停计时'])
  assert(r.warned)
  assert.match(r.warning,/未保存.*仍在计时/)
 }
 await pg.clock.setFixedTime(start+24*min)
 check(await fail())
 await pg.reload()
 assert(await pg.evaluate(()=>state.start&&state.log.length===0&&state.growth.kills===0))
 await pg.clock.setFixedTime(start+25*min)
 check(await fail())
 await pg.clock.setFixedTime(start+26*min)
 await pg.evaluate(async()=>{window.restoreWrite();$('#toggle').click();await settleLocked();settle()})
 const verify=async()=>{
  const s=await pg.evaluate(()=>state)
  assert.equal(s.start,null)
  assert.equal(s.elapsed,26*min)
  assert.deepEqual(s.log,[[0,start,start+26*min,'timer']])
  assert.deepEqual([s.growth.kills,s.growth.killGiven,s.growth.events.filter(e=>e.kind==='kill').length],[1,1,1])
  assert.deepEqual(s,JSON.parse(await pg.evaluate(()=>localStorage.getItem(key))))
  assert(await pg.locator('#warning').isHidden())
 }
 await verify()
 await pg.reload()
 await verify()
}

async function titleAndLevel(pg){
 const start=Date.parse('2026-03-17T01:00:00Z')
 await pg.clock.setFixedTime(start)
 const titles=await pg.evaluate(()=>{
  tabs[1].click()
  const idle=document.title
  tabs[0].click()
  $('#toggle').click()
  const live=document.title
  $('#toggle').click()
  return [idle,live,document.title]
 })
 assert.deepEqual(titles,['星落营地 · 八时岛','00:00:00 · 林间遗迹 · 八时岛','林间遗迹 · 八时岛'])
 const threshold=await pg.evaluate(()=>{
  const a=Date.now()
  if(!addManual([0,a-60000,a,'manual']).ok)throw Error('backfill failed')
  $('#toggle').click()
  return ledger.NEED(2)*60000
 })
 await pg.clock.setFixedTime(start+1500)
 assert.deepEqual(await pg.evaluate(()=>{
  tick()
  const running=document.title
  $('#toggle').click()
  const paused=document.title
  $('#toggle').click()
  return [running,paused,document.title]
 }),['00:00:01 · 林间遗迹 · 八时岛','林间遗迹 · 八时岛','00:00:01 · 林间遗迹 · 八时岛'])
 await pg.clock.setFixedTime(start+threshold-1)
 await pg.evaluate(async()=>{await settleLocked();tick();$('#growth').click()})
 const readLevel=()=>pg.evaluate(()=>[$('#level').textContent,$('.rank strong').textContent.split('　')[0]])
 const oldTitle=await pg.locator('#growth').getAttribute('title')
 assert.deepEqual(await readLevel(),['Lv.1','Lv.1'])
 await pg.clock.setFixedTime(start+threshold)
 await pg.evaluate(()=>tick())
 assert.deepEqual(await readLevel(),['Lv.2','Lv.2'])
 assert.notEqual(await pg.locator('#growth').getAttribute('title'),oldTitle)
 assert(await pg.evaluate(()=>modal.open&&state.growth.kills===2))
 // 升级提示：跨过阈值后专注与总等级各提示一次，再次结算和刷新都不重复。
 const levelToasts=()=>pg.evaluate(async()=>{await settleLocked();return growth.toastCount('level')})
 assert.equal(await levelToasts(),2)
 assert.match(await pg.evaluate(()=>document.querySelector('#toasts').textContent),/专注 Lv\.2.*总等级 Lv\.2/)
 assert.equal(await levelToasts(),2)
 await pg.reload()
 assert.equal(await levelToasts(),0)
}

async function weekBrowse(pg){
 const start=Date.parse('2027-01-06T01:00:00Z')
 await pg.clock.setFixedTime(start)
 await pg.evaluate(()=>{
  const d=ledger.weekStartOf(Date.now()),min=60000
  const s=blankState()
  s.log=[[0,d,d+30*min,'timer'],[1,d+60*min,d+70*min,'manual']]
  adopt(s);save();settle();settle()
 })
 const snap=()=>pg.evaluate(()=>({rev:state.revision,kills:state.growth.kills,catches:state.growth.catches,
  marks:state.growth.marks,start:state.start,mode:state.mode,log:state.log.length,events:state.growth.events.length}))
 const head=()=>pg.evaluate(()=>document.querySelector('#body .datebar strong').textContent)
 const text=()=>pg.evaluate(()=>document.querySelector('#body').textContent)
 const before=await snap()
 await pg.click('#historyBtn')
 await pg.click('[data-section="2"]')
 assert.equal(await pg.locator('.week.wk button').count(),7)
 assert.equal(await head(),'1月4日 – 1月10日')
 assert.match(await text(),/截至今天/)
 assert.match(await text(),/新收集物/)
 assert.match(await text(),/第一班岗/)
 assert.match(await text(),/未记录/)
 assert.match(await text(),/手动补记/)
 assert(await pg.locator('[data-week="1"]').isDisabled())
 assert.equal(await pg.locator('#weekNow').count(),0)
 assert.deepEqual(await pg.evaluate(()=>[...document.querySelectorAll('.week.wk button')].map(b=>b.disabled)),
  [false,false,false,true,true,true,true])
 assert.deepEqual(await pg.evaluate(()=>[...document.querySelectorAll('.week.wk button')].map(b=>b.className)),
  ['','blank','blank','future','future','future','future'])
 for(let i=0;i<3;i++)await pg.click('[data-week="-1"]')
 assert.equal(await head(),'12月14日 – 12月20日')
 for(let i=0;i<3;i++)await pg.click('[data-week="1"]')
 assert.equal(await head(),'1月4日 – 1月10日')
 assert(await pg.locator('[data-week="1"]').isDisabled())
 await pg.click('[data-week="-1"]')
 assert.equal(await head(),'12月28日 – 1月3日')
 assert.equal(await pg.locator('#weekNow').count(),1)
 assert.match(await text(),/该周统计/)
 assert.match(await text(),/整周/)
 assert.deepEqual(await pg.evaluate(()=>[...document.querySelectorAll('.week.wk button')].map(b=>b.disabled)),
  [false,false,false,false,false,false,false])
 await pg.click('.week.wk button:not([disabled])')
 assert.equal(await pg.locator('[data-section="0"]').getAttribute('aria-pressed'),'true')
 assert.equal(await pg.evaluate(()=>document.querySelector('#body .datebar strong').textContent),'2026 年 · 12月28日')
 await pg.click('[data-section="2"]')
 assert.equal(await head(),'12月28日 – 1月3日')
 await pg.click('#weekNow')
 assert.equal(await head(),'1月4日 – 1月10日')
 assert.equal(await pg.locator('#weekNow').count(),0)
 assert.deepEqual(await snap(),before)
 for(const [w,h] of [[320,568],[844,390]]){
  await pg.setViewportSize({width:w,height:h})
  await pg.waitForTimeout(140)
  const fit=await pg.evaluate(()=>{
   const r=document.querySelector('#body').getBoundingClientRect()
   return [...document.querySelectorAll('#body .datebar,#body .datebar strong,#body .segments,#body .totals div,#body .week button,#body .record,#body .note,#body .empty,#body .storage,#body .rowtitle')].every(e=>{
    const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1
   })
  })
  assert(fit,'week view overflows at '+w+'x'+h)
 }
}

const REMIND_T0=Date.parse('2027-01-06T01:00:00Z')
const remindPrep=pg=>pg.clock.setFixedTime(REMIND_T0)
// 模拟设备不支持音频：页面脚本运行前就把两个音频构造函数拿掉。
const noAudioPrep=async pg=>{
 await pg.clock.setFixedTime(REMIND_T0)
 await pg.addInitScript(()=>{delete window.AudioContext;delete window.webkitAudioContext})
}

async function reminderPrompt(pg,ctx,file){
 const t0=REMIND_T0,min=60000
 const fired=()=>pg.evaluate(()=>growth.toastCount('remind'))
 const drive=()=>pg.evaluate(async()=>{await settleLocked();await pollReminder()})
 const saved=()=>pg.evaluate(()=>localStorage.getItem(key))
 const reason=()=>pg.evaluate(()=>ledger.reminderDue(state,Date.now(),remind,
  {hidden:document.hidden,conflict,watchedFrom:Math.min(watchedFrom,Date.now())}).reason)

 // 旧档默认静默：没有提醒键，工作段走过 30 分钟也不提示。
 assert.equal(await pg.evaluate(()=>localStorage.getItem(remindKey)),null)
 assert.deepEqual(await pg.evaluate(()=>[remind.enabled,remind.minutes,remind.firedFor]),[false,30,null])
 await pg.click('#toggle')
 await drive()
 await pg.clock.setFixedTime(t0+30*min)
 await drive()
 assert.equal(await fired(),0)
 assert.equal(await reason(),'off')
 assert.equal(await pg.evaluate(()=>state.start),t0)

 // 设置里给出开关与分钟数，并写明不暂停、不换景、不发奖、不请求系统通知权限。
 await pg.click('#settings')
 assert.equal(await pg.locator('#remindOn').isChecked(),false)
 assert.equal(await pg.locator('#remindMin').inputValue(),'30')
 const body=await pg.evaluate(()=>document.querySelector('#body').textContent)
 assert.match(body,/不自动暂停、不切换场景、不发奖励/)
 assert.match(body,/不请求系统通知权限/)

 // 设置操作只写提醒键，不碰计时存档。
 const kept=await saved()
 await pg.click('#remindOn')
 assert.equal(await pg.evaluate(()=>localStorage.getItem(remindKey)),JSON.stringify({enabled:true,minutes:30,firedFor:null,sound:false}))
 assert.equal(await saved(),kept)
 await pg.click('.close')

 // 开启后到点只提示一次，且不暂停、不换景、不发奖。
 const kills=await pg.evaluate(()=>state.growth.kills)
 await drive()
 assert.equal(await fired(),1)
 assert.equal(await pg.evaluate(()=>JSON.parse(localStorage.getItem(remindKey)).firedFor),t0)
 assert.deepEqual(await pg.evaluate(()=>[state.start,state.mode,state.growth.kills]),[t0,0,kills])
 const note=await pg.evaluate(()=>document.querySelector('#toasts').textContent)
 assert.match(note,/已连续专注 30 分钟/)
 assert.match(note,/不会自动暂停或切换场景/)
 await pg.clock.setFixedTime(t0+60*min)
 await drive()
 assert.equal(await fired(),1)
 assert.equal(await reason(),'fired')

 // 刷新后同段不重复提示：认领记录跟着提醒键持久化。
 await pg.reload()
 await pg.clock.setFixedTime(t0+60*min)
 await drive()
 assert.equal(await fired(),0)
 assert.equal(await reason(),'fired')
 assert.equal(await pg.evaluate(()=>JSON.parse(localStorage.getItem(remindKey)).firedFor),t0)

 // 场景切换：提醒不自动换景；切走即结束本段，切回工作是新段，重新累计满阈值才会再提示。
 await pg.evaluate(()=>transition(1,false))
 assert.equal(await reason(),'idle')
 await pg.clock.setFixedTime(t0+61*min)
 await pg.evaluate(()=>transition(0,true))
 const second=await pg.evaluate(()=>state.start)
 assert.equal(second,t0+61*min)
 await pg.clock.setFixedTime(second+29*min)
 await drive()
 assert.equal(await fired(),0)
 assert.equal(await pg.evaluate(()=>state.mode),0)
 await pg.clock.setFixedTime(second+30*min)
 await drive()
 assert.equal(await fired(),1)
 assert.equal(await pg.evaluate(()=>JSON.parse(localStorage.getItem(remindKey)).firedFor),second)

 // 关闭立即生效：关掉后新的一段走过阈值也不提示。
 await pg.click('#settings')
 await pg.click('#remindOn')
 assert.equal(await pg.evaluate(()=>remind.enabled),false)
 await pg.click('.close')
 await pg.evaluate(()=>transition(1,false))
 await pg.clock.setFixedTime(second+31*min)
 await pg.evaluate(()=>transition(0,true))
 const third=await pg.evaluate(()=>state.start)
 await pg.clock.setFixedTime(third+30*min)
 await drive()
 assert.equal(await fired(),1)
 assert.equal(await reason(),'off')

 // 写入失败可见且可重试，且不覆盖计时状态。
 await drive()
 const kept2=await saved()
 await pg.evaluate(()=>{
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){if(k===remindKey)throw Error('simulated failure');return write.call(this,k,v)}
  window.restoreRemindWrite=()=>{Storage.prototype.setItem=write}
 })
 await pg.click('#settings')
 await pg.fill('#remindMin','45')
 await pg.locator('#remindMin').blur()
 assert.match(await pg.locator('#remindMsg').textContent(),/未能保存/)
 assert.equal(await pg.locator('#remindRetry').count(),1)
 assert.equal(await pg.locator('#remindMin').inputValue(),'30')
 assert.equal(await pg.evaluate(()=>remind.minutes),30)
 assert.equal(await saved(),kept2)
 await pg.evaluate(()=>window.restoreRemindWrite())
 await pg.click('#remindRetry')
 assert.equal(await pg.evaluate(()=>remind.minutes),45)
 assert.equal(await pg.locator('#remindMsg').textContent(),'')
 assert.equal(await pg.locator('#remindRetry').count(),0)
 assert.equal(await pg.locator('#remindMin').inputValue(),'45')
 assert.equal(await saved(),kept2)

 // 越界、非整数与空值不写入：给出原因，控件回到已保存的值。
 for(const v of ['4','241','','12.5']){
  await pg.fill('#remindMin',v)
  await pg.locator('#remindMin').blur()
  assert.match(await pg.locator('#remindMsg').textContent(),/5 到 240/)
  assert.equal(await pg.locator('#remindRetry').count(),0)
  assert.equal(await pg.locator('#remindMin').inputValue(),'45')
  assert.equal(await pg.evaluate(()=>remind.minutes),45)
 }
 await pg.click('.close')

 // 两个标签页同时开着同一段：各自轮询，总共只提示一次，之后两边都拒绝。
 const t1=Date.parse('2027-01-07T01:00:00Z')
 await pg.clock.setFixedTime(t1)
 await pg.evaluate(()=>{
  localStorage.removeItem(key);localStorage.removeItem(remindKey)
  loadRemind()
  adopt({...blankState(),saveId:'two-tab',growth:{...ledger.blankGrowth(),seed:'two-tab'}})
  save()
  if(!saveRemind({enabled:true,minutes:20}).ok)throw Error('pref save failed')
 })
 const other=await ctx.newPage()
 await other.goto(file)
 const rev=await pg.evaluate(()=>state.revision)
 assert.deepEqual(await other.evaluate(()=>[remind.enabled,remind.minutes,state.start,state.revision,conflict]),[true,20,null,rev,false])
 await pg.evaluate(()=>transition(0,true))
 await other.waitForFunction(()=>state.start!=null,null,{timeout:3500})
 const seg=await pg.evaluate(()=>state.start)
 assert.equal(await other.evaluate(()=>state.start),seg)
 await pg.clock.setFixedTime(seg+20*min)
 const base=await pg.evaluate(()=>growth.toastCount('remind'))
 await pg.waitForTimeout(1600)
 const total=await pg.evaluate(()=>growth.toastCount('remind'))-base+await other.evaluate(()=>growth.toastCount('remind'))
 assert.equal(total,1)
 assert.equal(await pg.evaluate(()=>JSON.parse(localStorage.getItem(remindKey)).firedFor),seg)
 assert.equal(await pg.evaluate(()=>pollReminder()),false)
 assert.equal(await other.evaluate(()=>pollReminder()),false)
 assert.equal(await other.evaluate(()=>conflict),false)
 await other.close()
}

// 对照实验：同一份脚本跑两遍，一遍提醒关闭、一遍开启，存档与奖励必须逐字节一致。
async function reminderParity(pg){
 const min=60000
 const run=async on=>{
  await pg.clock.setFixedTime(REMIND_T0)
  await pg.evaluate(v=>{
   localStorage.removeItem(key);localStorage.removeItem(remindKey)
   loadRemind()
   adopt({...blankState(),saveId:'parity',growth:{...ledger.blankGrowth(),seed:'parity-seed'}})
   save()
   if(!saveRemind({enabled:v,minutes:20}).ok)throw Error('pref save failed')
  },on)
  const base=await pg.evaluate(()=>growth.toastCount('remind'))
  let t=REMIND_T0
  // 每一步先把时钟拨到起点并切换场景，再拨过该步时长后结算并轮询提醒。
  for(const [mode,running,mins] of [[0,true,20],[0,false,5],[1,true,10],[1,false,5],[2,true,35],[2,false,5],[0,true,25],[0,false,1]]){
   await pg.clock.setFixedTime(t)
   await pg.evaluate(([m,r])=>{transition(m,r);settle()},[mode,running])
   await pg.clock.setFixedTime(t+mins*min)
   await pg.evaluate(async()=>{await settleLocked();await pollReminder()})
   t+=mins*min
  }
  return pg.evaluate(b=>({save:localStorage.getItem(key),fired:growth.toastCount('remind')-b}),base)
 }
 const off=await run(false),on=await run(true)
 assert.equal(off.fired,0)
 assert.equal(on.fired,2)
 assert.equal(on.save,off.save)
}

// 音效：默认无声；只有用户主动打开声音才播放；关闭后不再播放；播放失败降级为文字提示。
async function reminderSound(pg){
 const min=60000
 const stats=()=>pg.evaluate(()=>growth.soundStats())
 const fired=()=>pg.evaluate(()=>growth.toastCount('remind'))
 const drive=()=>pg.evaluate(async()=>{await settleLocked();await pollReminder()})
 // 一段：开始工作 → 拨过 30 分钟阈值 → 结算并轮询。
 const segment=async at=>{
  await pg.clock.setFixedTime(at)
  await pg.evaluate(()=>transition(0,true))
  const s=await pg.evaluate(()=>state.start)
  await pg.clock.setFixedTime(s+30*min)
  await drive()
  return s
 }
 const pause=async at=>{await pg.clock.setFixedTime(at);await pg.evaluate(()=>transition(1,false))}
 const toggle=async id=>{await pg.click('#settings');await pg.click(id);await pg.click('.close')}

 // 旧档默认无声：没有提醒键，声音默认关，到点既不提示也不播放。
 assert.deepEqual(await pg.evaluate(()=>[remind.enabled,remind.sound]),[false,false])
 await segment(REMIND_T0)
 assert.equal(await fired(),0)
 assert.deepEqual(await stats(),{ready:false,failed:false,calls:0,played:0})

 // 提醒开着、声音没开：到点有文字提示，音频调用 0 次。
 // 每次改设置前先暂停：段还在跑时打开开关，本段立刻到点，这是正确行为，不是测试想测的。
 await pause(REMIND_T0+31*min)
 await toggle('#remindOn')
 await segment(REMIND_T0+32*min)
 assert.equal(await fired(),1)
 assert.deepEqual(await stats(),{ready:false,failed:false,calls:0,played:0})

 // 主动打开声音后到点播放一次。
 await pause(REMIND_T0+63*min)
 await toggle('#remindSound')
 assert.equal(await pg.evaluate(()=>remind.sound),true)
 assert.equal((await stats()).ready,true)
 await segment(REMIND_T0+64*min)
 assert.equal(await fired(),2)
 assert.deepEqual(await stats(),{ready:true,failed:false,calls:1,played:1})

 // 关闭声音后不再播放，文字提示照常。
 await pause(REMIND_T0+95*min)
 await toggle('#remindSound')
 assert.equal(await pg.evaluate(()=>remind.sound),false)
 await segment(REMIND_T0+96*min)
 assert.equal(await fired(),3)
 assert.deepEqual(await stats(),{ready:true,failed:false,calls:1,played:1})

 // 关闭提醒总开关：既不提示也不播放。
 await pause(REMIND_T0+127*min)
 await toggle('#remindOn')
 await segment(REMIND_T0+128*min)
 assert.equal(await fired(),3)
 assert.deepEqual(await stats(),{ready:true,failed:false,calls:1,played:1})

 // 播放失败：文字提示仍在，计时不受影响，界面给出无法播放的说明。
 await pause(REMIND_T0+159*min)
 await toggle('#remindOn')
 await toggle('#remindSound')
 await pg.evaluate(()=>{
  AudioContext.prototype.createOscillator=function(){throw Error('simulated playback failure')}
 })
 const seg=await segment(REMIND_T0+160*min)
 assert.equal(await fired(),4)
 assert.deepEqual(await stats(),{ready:false,failed:true,calls:2,played:1})
 assert.deepEqual(await pg.evaluate(()=>[state.start,state.mode]),[seg,0])
 await pg.click('#settings')
 assert.match(await pg.evaluate(()=>document.querySelector('#body').textContent),/无法播放声音/)
 assert.equal(await pg.locator('#remindSound').isChecked(),true)
 await pg.click('.close')
}

// 设备不支持音频：开关照常保存，界面给一行说明，到点仍有文字提示，计时不被阻塞。
async function reminderNoAudio(pg){
 const min=60000
 const stats=()=>pg.evaluate(()=>growth.soundStats())
 const fired=()=>pg.evaluate(()=>growth.toastCount('remind'))
 await pg.click('#settings')
 await pg.click('#remindOn')
 await pg.click('#remindSound')
 assert.equal(await pg.evaluate(()=>remind.sound),true)
 assert.deepEqual(await stats(),{ready:false,failed:true,calls:0,played:0})
 assert.match(await pg.evaluate(()=>document.querySelector('#body').textContent),/无法播放声音/)
 await pg.click('.close')
 await pg.clock.setFixedTime(REMIND_T0)
 await pg.evaluate(()=>transition(0,true))
 const seg=await pg.evaluate(()=>state.start)
 await pg.clock.setFixedTime(seg+30*min)
 await pg.evaluate(async()=>{await settleLocked();await pollReminder()})
 assert.equal(await fired(),1)
 assert.deepEqual(await stats(),{ready:false,failed:true,calls:0,played:0})
 assert.deepEqual(await pg.evaluate(()=>[state.start,state.mode]),[seg,0])
 assert.match(await pg.evaluate(()=>document.querySelector('#toasts').textContent),/已连续专注 30 分钟/)
}

// 提醒键写入失败：到点不能标记「已提示」，所以这次不弹提醒；但必须让用户看见原因，并在设置里留一个重试入口。
async function reminderClaimFails(pg){
 const min=60000
 const fired=()=>pg.evaluate(()=>growth.toastCount('remind'))
 const failed=()=>pg.evaluate(()=>growth.toastCount('remindFail'))
 const drive=()=>pg.evaluate(async()=>{await settleLocked();await pollReminder()})
 const saved=()=>pg.evaluate(()=>localStorage.getItem(key))
 await pg.evaluate(()=>{if(!saveRemind({enabled:true,minutes:20}).ok)throw Error('pref save failed')})
 await pg.evaluate(()=>transition(0,true))
 const seg=await pg.evaluate(()=>state.start)
 const kept=await saved()
 await pg.evaluate(()=>{
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){if(k===remindKey)throw Error('simulated failure');return write.call(this,k,v)}
  window.restoreRemindWrite=()=>{Storage.prototype.setItem=write}
 })
 await pg.clock.setFixedTime(seg+20*min)
 await drive()
 // 这次不弹提醒，但要有一次失败提示说明原因，且不碰计时状态与存档。
 assert.equal(await fired(),0)
 assert.equal(await failed(),1)
 assert.match(await pg.evaluate(()=>document.querySelector('#toasts').textContent),/没能写入/)
 assert.equal(JSON.parse(await pg.evaluate(()=>localStorage.getItem(remindKey))).firedFor,null)
 assert.deepEqual(await pg.evaluate(()=>[state.start,state.mode]),[seg,0])
 assert.equal(await saved(),kept)
 // 同段只报一次：继续轮询不会重复提示。
 await drive()
 await drive()
 assert.equal(await failed(),1)
 assert.equal(await fired(),0)
 // 设置里留有原因与重试入口；提醒条本身不是按钮。
 await pg.click('#settings')
 assert.match(await pg.locator('#body').textContent(),/没能写入浏览器存储/)
 assert.equal(await pg.locator('#remindAgain').count(),1)
 assert.equal(await pg.evaluate(()=>document.querySelectorAll('#toasts button').length),0)
 // 仍然写不进去：重试后给出「重试仍未写入」，按钮还在，提醒仍然没有发出。
 await pg.click('#remindAgain')
 await pg.waitForFunction(()=>remindClaimFailed&&remindClaimFailed.retried,null,{timeout:3500})
 assert.match(await pg.locator('#body').textContent(),/重试仍未写入/)
 assert.equal(await pg.locator('#remindAgain').count(),1)
 assert.equal(await fired(),0)
 assert.equal(await failed(),1)
 // 恢复写入后重试成功：提醒发出一次，认领记录落盘，入口消失。
 // 先把页面标成隐藏，页面自己的每秒轮询不会抢先认领，重试按钮才是唯一触发路径。
 await pg.evaluate(()=>{
  window.restoreRemindWrite()
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true})
 })
 await pg.click('#remindAgain')
 await pg.waitForFunction(()=>!remindClaimFailed,null,{timeout:3500})
 assert.equal(await fired(),1)
 assert.equal(JSON.parse(await pg.evaluate(()=>localStorage.getItem(remindKey))).firedFor,seg)
 assert.equal(await pg.locator('#remindAgain').count(),0)
 await pg.evaluate(()=>{delete document.hidden})
 await pg.click('.close')
 await drive()
 assert.equal(await fired(),1)
 assert.equal(await failed(),1)
 assert.equal(await saved(),kept)
}

// 提醒偏好随导出一起走：文件里带一个可选附加块，导入时由用户勾选；不勾选就保留本机设置，存档里永远不出现这个块。
async function reminderExport(pg){
 await pg.evaluate(()=>{
  adopt({...blankState(),saveId:'export',growth:{...ledger.blankGrowth(),seed:'export-seed'}})
  save()
  if(!saveRemind({enabled:true,minutes:45,sound:true}).ok)throw Error('pref save failed')
 })
 await pg.click('#settings')
 const [download]=await Promise.all([pg.waitForEvent('download'),pg.click('#export')])
 const file=JSON.parse(await fs.readFile(await download.path()))
 assert.deepEqual(file.remindPrefs,{enabled:true,minutes:45,sound:true})
 assert.equal('firedFor' in file.remindPrefs,false)
 // 本机换成另一套提醒设置，再导入刚才那份文件。
 await pg.evaluate(()=>{if(!saveRemind({enabled:false,minutes:20,sound:false}).ok)throw Error('pref save failed')})
 const feed=()=>pg.setInputFiles('#file',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))})
 await feed()
 await pg.waitForSelector('#importPrefs')
 assert.match(await pg.locator('#body').textContent(),/提醒 开 · 连续专注 45 分钟 · 声音 开/)
 // 不勾选：只覆盖记录，提醒设置保持本机的。
 await pg.click('#accept')
 assert.deepEqual(await pg.evaluate(()=>[remind.enabled,remind.minutes,remind.sound]),[false,20,false])
 assert.equal(await pg.evaluate(()=>'remindPrefs' in JSON.parse(localStorage.getItem(key))),false)
 // 再导入一次并勾选：提醒设置一并恢复，仍然不写进计时存档。
 await feed()
 await pg.waitForSelector('#importPrefs')
 await pg.click('#importPrefs')
 await pg.click('#accept')
 assert.deepEqual(await pg.evaluate(()=>[remind.enabled,remind.minutes,remind.sound]),[true,45,true])
 assert.deepEqual(await pg.evaluate(()=>JSON.parse(localStorage.getItem(remindKey))),
  {enabled:true,minutes:45,firedFor:null,sound:true})
 assert.equal(await pg.evaluate(()=>'remindPrefs' in JSON.parse(localStorage.getItem(key))),false)
 await pg.click('.close')
}

// dialog 的 close 事件异步派发：关掉一个面板后同步打开另一个，旧的 close 不能清掉新面板的状态。
async function reopenPanel(pg){
 await pg.evaluate(()=>{openPanel('growth');modal.close();openPanel('history')})
 await pg.waitForTimeout(120)
 assert.equal(await pg.evaluate(()=>activePanel),'history')
 await pg.click('#body [data-section="1"]')
 assert.equal(await pg.evaluate(()=>[modal.open,section]).then(JSON.stringify),'[true,1]')
}

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-gpu','--no-zygote']})
 try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'})
 const pg=await ctx.newPage(),errors=[]
 pg.on('pageerror',e=>errors.push(String(e)))
 pg.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const file=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V5.html'))).href
 await isolated(browser,file,conflictReadOnly)
 await isolated(browser,file,failedPause)
 await isolated(browser,file,titleAndLevel)
 await isolated(browser,file,weekBrowse)
 await isolated(browser,file,reminderPrompt,remindPrep)
 await isolated(browser,file,reminderParity,remindPrep)
 await isolated(browser,file,reminderSound,remindPrep)
 await isolated(browser,file,reminderNoAudio,noAudioPrep)
 await isolated(browser,file,reminderClaimFails,remindPrep)
 await isolated(browser,file,reminderExport)
 await isolated(browser,file,reopenPanel)
 await pg.goto(file)
 await pg.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
 const read=fn=>pg.evaluate(fn),click=x=>pg.click(x,{timeout:3500})
 const log=s=>console.log('PASS',s)
 assert(await read(()=>document.images.length>=24&&[...document.images].every(im=>im.naturalWidth>0)))
 assert.equal(await read(()=>document.querySelector('#actors').dataset.clip),'idle')
 log('offline assets, idle scene')
 await click('nav button:nth-child(2)')
 assert(await read(()=>!state.start&&state.mode===1))
 await click('#toggle')
 await pg.waitForTimeout(1110)
 await click('nav button:nth-child(3)')
 assert(await read(()=>state.start&&state.mode===2&&state.log[0][0]===1&&state.log[0][2]===state.start))
 await click('#toggle')
 assert(await read(()=>!state.start&&state.log.length===2))
 await pg.reload()
 assert(await read(()=>state.log.length===2&&state.mode===2))
 log('start / live switch / pause / reload')
 await click('#historyBtn');await click('[data-section="1"]')
 assert.equal(await pg.locator('.week button').count(),7)
 await click('[data-day="-1"]');await click('[data-step="1"]');await click('.close')
 await click('#growth');await click('[data-section="1"]')
 assert.equal(await pg.locator('.achievements div').count(),21)
 await click('[data-section="2"]')
 assert.equal(await pg.locator('.dex div').count(),8)
 await click('[data-section="0"]')
 assert.equal(await pg.locator('.loot button').count(),1)
 assert.equal(await pg.locator('.loot div').count(),2)
 assert.match(await read(()=>document.querySelector('#body').textContent),/温泉印记/)
 await click('#slimeToggle')
 assert.equal(await pg.locator('.slimeDex div').count(),2)
 assert.equal(await pg.locator('.milestones div').count(),4)
 assert.match(await read(()=>document.querySelector('#body').textContent),/首次讨伐/)
 await click('#slimeToggle')
 assert.equal(await pg.locator('.slimeDex div').count(),0)
 await click('.close')
 log('day and week navigation, 21 visible achievements, 8 original lake species, loot row and slime dex')
 const result=await read(()=>{
  const d=dateStart(-1),min=60000
  const s=blankState()
  s.log=[[0,d-60*min,d+115*min],[2,d+130*min,d+225*min]]
  adopt(s);save();settle();settle()
  return [state.growth.kills,state.growth.catches,sumsOf(records(d))[0]/min,sumsOf(records(dateStart(-2)))[0]/min]
 })
 assert.deepEqual(result,[7,3,115,60])
 await pg.reload()
 assert(await read(()=>state.growth.kills===7&&state.growth.catches===3))
 log('cross-midnight split, 7 kills and 3 catches, replay idempotency')
 await click('#settings');await click('#sprites')
 assert(await read(()=>!state.sprites&&document.querySelector('#world').clientWidth===0))
 await click('#sprites');await click('#still');await click('.close')
 await click('#toggle')
 assert(await read(()=>state.still&&state.start&&document.querySelector('#actors').dataset.clip==='idle'))
 await click('#toggle');await click('#settings')
 const [download]=await Promise.all([pg.waitForEvent('download'),click('#export')])
 const bytes=await fs.readFile(await download.path())
 assert.equal(JSON.parse(bytes).growth.kills,7)
 const upload=buffer=>pg.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer})
 await upload(Buffer.from('{bad data}'))
 await pg.waitForSelector('#feedback:not(:empty)')
 assert.equal(await pg.locator('#accept').count(),0)
 await upload(bytes);await click('#cancel');await upload(bytes);await click('#accept')
 assert(await read(()=>state.growth.kills===7&&state.still))
 await click('#still');await click('.close')
 log('original art, reduced motion, export, invalid input rejection, cancel and import')
 let ok=await read(()=>{
  const write=Storage.prototype.setItem
  const d=dateStart(-1)
  adopt({...blankState(),log:[[0,d,d+26*60000],[2,d+26*60000,d+60*60000]]})
  Storage.prototype.setItem=()=>{throw Error('simulated failure')}
  settle()
  const g=state.growth,good=g.kills===0&&g.catches===0&&g.killGiven===0&&g.catchGiven===0&&!Object.keys(g.fish).length&&!Object.keys(g.ach).length
  Storage.prototype.setItem=write;settle()
  const after=state.growth
  return good&&after.kills===1&&after.catches===1
 })
 assert(ok);log('storage failure rollback and retry')
 const conflictOk=await read(()=>{
  adopt(blankState());save()
  const first=save()
  const raw=JSON.parse(localStorage.getItem('eight-island.v1'))
  raw.revision+=1
  localStorage.setItem('eight-island.v1',JSON.stringify(raw))
  const second=save(),flagged=conflict
  return first===true&&second===false&&flagged===true
 })
 assert(conflictOk);log('revision conflict falls back to read-only')
 await read(()=>{
  const d=dateStart(-1),min=60000
  localStorage.setItem('eight-island.v1',JSON.stringify({v3:true,mode:0,start:null,elapsed:0,sprites:true,still:false,
   log:[[0,d,d+60*min]],
   growth:{ach:{},fish:{'星辉鱼':2},kills:2,catches:0,killGiven:2,catchGiven:0,elite:1,lastCatch:null}}))
 })
 await pg.reload()
 const mig=await read(()=>({bak:!!localStorage.getItem('eight-island.v1.bak'),ver:state.schemaVersion,
  kills:state.growth.kills,killGiven:state.growth.killGiven,elite:state.growth.elite,
  fish:state.growth.fish['星辉鱼'].n,seed:typeof state.growth.seed}))
 assert.deepEqual(mig,{bak:true,ver:3,kills:2,killGiven:2,elite:1,fish:2,seed:'string'})
 log('v1 save migrates with a recoverable backup and re-issues nothing')
 await click('#settings');await click('#restore');await click('#accept')
 assert.deepEqual(await read(()=>({kills:state.growth.kills,fish:state.growth.fish['星辉鱼'].n,ver:state.schemaVersion})),
  {kills:2,fish:2,ver:3})
 await click('.close')
 log('pre-migration backup can be restored')
 const report=await read(()=>{
  const d=dateStart(-1),min=60000
  adopt({...blankState(),log:[[0,d,d+11*60*min]]})
  settle()
  return{warn:document.querySelector('#warning').textContent,events:state.growth.events.length}
 })
 assert(report.events>0);assert.match(report.warn,/核对/)
 await click('#settings')
 assert(await read(()=>[...document.querySelectorAll('#body .record b')].some(b=>b.textContent.includes('超过 10 小时'))))
 await click('.close');await click('#growth')
 assert(await read(()=>[...document.querySelectorAll('#body .record b')].some(b=>b.textContent.includes('史莱姆'))))
 await click('.close')
 log('anomaly report and recent settlement list')
 await click('#settings')
 const feed=buffer=>pg.setInputFiles('#file',{name:'bad.json',mimeType:'application/json',buffer})
 await feed(Buffer.from(JSON.stringify({mode:0,start:null,elapsed:0,log:[[0,Date.now()+3600000,Date.now()+7200000]],growth:{}})))
 await pg.waitForSelector('#feedback:not(:empty)')
 assert.equal(await pg.locator('#accept').count(),0)
 assert.match(await read(()=>document.querySelector('#feedback').textContent),/晚于当前时间/)
 await feed(Buffer.from(JSON.stringify({mode:0,start:null,elapsed:0,log:[],growth:{fish:{'不存在的鱼':1}}})))
 await pg.waitForSelector('#accept')
 assert.match(await read(()=>document.querySelector('#feedback').textContent),/未知鱼种/)
 await click('#accept')
 assert.deepEqual(await read(()=>({n:state.growth.fish['不存在的鱼'].n,warn:loadWarnings.some(w=>w.code==='unknown-fish')})),
  {n:1,warn:true})
 await click('.close')
 log('import rejects inconsistent data with a reason, keeps unknown species with a warning')
 await read(()=>{adopt(blankState());save()})
 await click('#historyBtn');await click('[data-step="-1"]')
 assert.match(await read(()=>document.querySelector('#body').textContent),/8 小时目标完成度/)
 assert.match(await read(()=>document.querySelector('#body').textContent),/暂无记录/)
 await click('#bfOpen')
 await pg.fill('[data-bf="from"]','09:00')
 await pg.fill('[data-bf="to"]','10:30')
 await click('[data-bfmode="0"]')
 await pg.waitForSelector('#bfSave')
 const prev=await read(()=>document.querySelector('#bfPreview').textContent)
 assert.match(prev,/预览/);assert.match(prev,/影响范围/);assert.match(prev,/01:30/)
 await click('#bfSave')
 assert.deepEqual(await read(()=>({manual:state.log.filter(e=>e[3]==='manual').length,
  day:sumsOf(records(dateStart(-1)))[0]/60000,kills:state.growth.kills,
  tag:document.querySelector('#body .record em')?.textContent})),{manual:1,day:90,kills:0,tag:'手动'})
 await click('[data-drop]')
 assert.match(await read(()=>document.querySelector('[data-drop]').textContent),/确认撤销/)
 await click('[data-drop]')
 assert.equal(await read(()=>state.log.filter(e=>e[3]==='manual').length),0)
 await click('.close')
 log('goal completion, backfill preview, manual isolation and undo')
 await read(()=>{adopt(blankState());transition(0,true)})
 await pg.waitForFunction(()=>document.querySelector('#actors').dataset.clip==='attack',null,{timeout:11000})
 assert(await read(()=>state.growth.kills===0))
 await pg.waitForFunction(()=>document.querySelector('#actors').dataset.clip==='idle',null,{timeout:4000})
 log('stationary cast returns to idle, no unearned kill')
 await click('#toggle')
 await pg.setViewportSize({width:320,height:568})
 await pg.waitForTimeout(140)
 await click('#growth')
 for(const i of [0,1,2]){
  await click('[data-section="'+i+'"]')
  const fit=await read(()=>{
   const r=document.querySelector('#body').getBoundingClientRect()
   return [...document.querySelectorAll('#body .track,.rank,.loot div,.loot button,.slimeDex div,.milestones div,.achievements div,.dex div,.record,.totals div,.segments,.storage,.note')].every(e=>{
    const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1
   })
  })
  assert(fit,'panel rows overflow at 320 wide, section '+i)
 }
 await click('.close')
 log('growth handbook rows fit at 320x568')
 await click('#settings')
 const settingsFit=await read(()=>{
  const r=document.querySelector('#body').getBoundingClientRect()
  return [...document.querySelectorAll('#body label,#body input:not([hidden]),#body .note,#body .rowtitle,#body .storage,#body .record,#body #remindMsg')].every(e=>{
   const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1
  })
 })
 assert(settingsFit,'settings rows overflow at 320 wide')
 await click('.close')
 log('settings rows fit at 320x568')
 const PANEL_ROWS='#body .datebar,#body .datebar strong,#body .segments,#body .totals div,#body .week button,#body .record,#body .note,#body .empty,#body .storage,#body .rowtitle,#body .legend,#body .track,#body .rank,#body .loot div,#body .loot button,#body .slimeDex div,#body .milestones div,#body .achievements div,#body .dex div,#body label,#body input:not([hidden]),#body #remindMsg'
 for(const [width,height] of [[320,568],[390,844],[430,932],[667,375],[844,390],[768,1024],[1024,768],[1440,900],[1920,1080]]){
  await pg.setViewportSize({width,height})
  await pg.waitForTimeout(140)
  const pass=await read(()=>[...document.querySelectorAll('nav button,header,.focus,#toggle')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1}))
  assert(pass,'layout '+width)
  for(const [open,secs] of [['#historyBtn',[0,1,2]],['#growth',[0,1,2]],['#settings',[null]]]){
   await click(open)
   for(const i of secs){
    if(i!=null)await click('[data-section="'+i+'"]')
    const fit=await pg.evaluate(sel=>{
     const r=document.querySelector('#body').getBoundingClientRect()
     return [...document.querySelectorAll(sel)].every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1})
    },PANEL_ROWS)
    assert(fit,open+' panel rows overflow at '+width+'x'+height+' section '+i)
   }
   await click('.close')
  }
 }
 log('9 viewports, main UI and every panel section')
 assert.deepEqual(errors,[])
 log('no external HTTP requests or runtime errors')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
