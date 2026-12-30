// Verify the real trigger with a known seed, a complete V6.2 save and a synthetic clock.
const assert=require('node:assert/strict'),l=require('../ledger.js')
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url')
const m=60000,h=m*60,t=Date.parse('2026-12-29T12:00:00+08:00')
const slot=t+l.SWING_MS
const old=l.ensureState(l.blankState())
old.saveId='fixture'
old.armory={owned:l.WEAPONS.map(w=>w.id),draws:10000,spentMs:10000*h,equipped:'heaven'}
old.upgrades={heaven:3}
old.start=t
delete old.legacyRanks
delete old.growth.finishCount;delete old.growth.lastFinish
old.log=Array.from({length:1000},(_,i)=>{
 const b=t-(999-i)*(10*h+m)-5*h
 return [0,b-10*h,b,'timer']
})
old.log.push([1,t-5*h,t-2*h,'timer'],[0,t-l.KILL_STEP+8000,t,'timer'])
Object.assign(old.growth,{kills:24000,killGiven:24000,slimes:{bud:12000,cap:12000},marks:6,markGiven:6})
for(let n=1;;n++){
 old.growth.seed=String(n)
 if(l.seeded(old.growth.seed)('heaven',slot)<.005&&!l.slimeOf(l.nextSlime(old)).elite)break
}
const imported=l.normalizeSave(JSON.stringify(old),t)
assert(imported.ok,imported.error)
const s=imported.state
assert.deepEqual(s.legacyRanks,{heaven:3})
assert.deepEqual(l.upgradeInfo(s,'heaven',t).balance,{cores:24000-8,minutes:60})
assert.equal(l.COST[2].cores,4);assert.equal(l.COST[3].cores,12)
const upgraded=l.upgradeWeapon(s,'sun',t,1)
assert.deepEqual(l.upgradeInfo(upgraded,'sun',t).balance,{cores:24000-8-4,minutes:30})
const stage2={...s,legacyRanks:{heaven:2},upgrades:{heaven:2}}
assert.deepEqual(l.upgradeInfo(l.upgradeWeapon(stage2,'heaven',t,2),'heaven',t).balance,{cores:24000-2-12,minutes:60})
assert.equal(l.normalizeSave({...s,legacyRanks:{heaven:4}},t).ok,false)
assert.equal(l.finisherEvent(s,slot,()=>.005),null)
assert.equal(l.finisherEvent(s,slot,()=>.004999).source,'heaven')
assert.equal(l.finisherEvent(s,slot-1,()=>0),null)
assert.equal(l.finisherEvent(s,t+10*h,()=>0),null)
for(const patch of [{mode:1},{mode:2},{start:null},{upgrades:{heaven:2}},{armory:{...s.armory,equipped:'forge'}}]){
 assert.equal(l.finisherEvent({...s,...patch},slot,()=>0),null)
}
const boss={...s,growth:{...s.growth}}
for(let i=1;;i++){
 boss.growth.seed=String(i)
 if(l.slimeOf(l.nextSlime(boss)).elite)break
}
assert.equal(l.finisherEvent(boss,slot,()=>0),null)
const ev=l.finisherEvent(s,slot)
assert.equal(ev.payload.slime,l.nextSlime(s))
const result=l.applyDue(s,[ev,ev],slot)
assert.equal(result.result.kills,1)
const reloaded=l.normalizeSave(JSON.stringify(result.state),slot)
assert(reloaded.ok,reloaded.error)
const aft=reloaded.state
assert.equal(l.finisherEvent(aft,slot+120,()=>0),null)
assert.notEqual(l.nextSlime(aft),ev.payload.slime)
assert.equal(aft.growth.kills,24001);assert.equal(aft.growth.killGiven,24000)
assert.equal(l.upgradeInfo(aft,'heaven',slot).balance.cores,24000-8+1)
assert.equal(l.computeDue(aft,t+7999).kills,0)
assert.equal(l.computeDue(aft,t+8000).kills,1)
assert.equal(l.normalizeSave({...aft,growth:{...aft.growth,finishCount:123456}},slot).ok,false)
console.log('PASS upgrade migration, independent 5‰, elites, cap, extra kill, idempotence and 25-minute boundary')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install({time:t-30000});await p.clock.pauseAt(t)
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V6.html'))).href)
  const run=async n=>{await p.clock.runFor(n);await p.evaluate(()=>withLock(()=>true))}
  await p.evaluate(raw=>{adopt(parseSave(JSON.stringify(raw)));save()},old)
  const stats=()=>p.evaluate(()=>[state.growth.kills,state.growth.killGiven,state.growth.finishCount,state.start])
  await run(5000)
  assert.deepEqual(await stats(),[24000,24000,0,t])
  await run(620)
  assert.deepEqual(await stats(),[24001,24000,1,t])
  assert.equal(await p.locator('div.heavenStage').count(),1)
  await run(1200)
  // Under file:// the source build uses separate PNGs. Verify the composited
  // viewport on both builds without reading protected game canvas pixels.
  const checkFrame=async()=>{
   const png=await p.screenshot()
   const frame=await p.evaluate(async bytes=>{
    const im=new Image()
    im.src='data:image/png;base64,'+bytes
    await im.decode()
    const screen=document.createElement('canvas'),ctx=screen.getContext('2d')
    const w=screen.width=im.width,h=screen.height=im.height
    ctx.drawImage(im,0,0)
    const pixels=ctx.getImageData(0,0,w,h).data
    let cyan=0,gold=0
    for(let j=0;j<pixels.length;j+=4){
     if(pixels[j]<170&&pixels[j+1]>210&&pixels[j+2]>200)cyan++
     if(pixels[j]>230&&pixels[j+1]>135&&pixels[j+2]<130)gold++
    }
    const box=$('.heavenStage canvas').getBoundingClientRect()
    return [box.width===w&&box.height===h,cyan>300,gold>200]
   },png.toString('base64'))
   assert.deepEqual(frame,[true,true,true])
  }
  await checkFrame()
  await p.setViewportSize({width:960,height:540})
  await run(128)
  await checkFrame()
  await p.evaluate(()=>{checkFinisher(Date.now());dispatchEvent(new Event('resize'))})
  await run(3152)
  assert.equal(await p.locator('.heavenStage').count(),0)
  await p.evaluate(()=>settleLocked())
  assert.deepEqual(await stats(),[24002,24001,1,t])
  await p.reload()
  assert.deepEqual(await stats(),[24002,24001,1,t])
  await p.evaluate(()=>{$('#rack').click();$('#trialHeaven').click()})
  await run(1650)
  assert.equal(await p.locator('dialog.heavenStage[open]').count(),1)
  await p.evaluate(()=>$('.heavenStage button').click())
  assert(await p.evaluate(()=>modal.open&&!!$('#trialHeaven')))
  assert.deepEqual(await stats(),[24002,24001,1,t])
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.evaluate(()=>$('#trialHeaven').click())
  await run(5000);assert.equal(await p.locator('.heavenStage').count(),1)
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.heavenStage').count(),0)
  assert.deepEqual(await stats(),[24002,24001,1,t])
  // Failure to persist must not change the balance or play the cinematic.
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.evaluate(async old=>{
   modal.close()
   const candidate=parseSave(JSON.stringify(old))
   candidate.start=Date.now()-ledger.SWING_MS
   for(let n=1;;n++){
    candidate.growth.seed=String(n)
    if(ledger.finisherEvent(candidate,Date.now()))break
   }
   adopt(candidate);save()
   const original=Storage.prototype.setItem
   try{
    Storage.prototype.setItem=()=>{throw Error('quota')}
    checkFinisher(Date.now())
    await withLock(()=>true)
   }finally{Storage.prototype.setItem=original}
  },old)
  assert.deepEqual((await stats()).slice(0,3),[24000,24000,0])
  assert.equal(await p.locator('.heavenStage').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS live proc and next timed kill, reload, full-screen trial, skip and reduced motion')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
