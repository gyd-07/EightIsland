// Old save migration, species identity and settling on either side of travel.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const l=require('../ledger.js')
const now=Date.now(),start=now-l.KILL_STEP*80
const old={mode:0,start,log:[],elapsed:0,growth:{kills:11,elite:2,killGiven:11,seed:'32'}}
const migrated=l.normalizeSave(old,now).state
assert.deepEqual(migrated.growth.slimes,{bud:9,crown:2})
assert.deepEqual([migrated.arena,migrated.haven],['grove','camp'])
let flags
for(const a of l.ARENAS){
 const log=Array.from({length:4},(_,i)=>{
  const end=now-(3-i)*(l.KILL_STEP*20+60000)
  return [0,end-l.KILL_STEP*20,end,'timer']
 })
 const s=l.ensureState({...l.blankState(),arena:a.id,log,growth:{seed:'52'}})
 const {events}=l.buildEvents(s,now)
 const pattern=events.map(e=>e.payload.elite)
 if(flags)assert.deepEqual(pattern,flags)
 flags=pattern
 assert.equal(events[0].payload.slime,l.nextSlime(s))
 const all=l.applyDue(s,events,now).state
 assert.deepEqual(Object.keys(all.growth.slimes).sort(),[...a.foes].sort())
 assert.equal(all.growth.slimes[a.foes[2]],all.growth.elite)
 assert.equal(Object.values(all.growth.slimes).reduce((a,b)=>a+b),80)
 assert.deepEqual(l.applyDue(all,events,now).state.growth.slimes,all.growth.slimes)
 let one=s
 for(const e of events){
  assert.equal(l.nextSlime(one),e.payload.slime)
  one=l.applyDue(one,[e],e.occurredAt).state
 }
 assert.deepEqual(one.growth.slimes,all.growth.slimes)
 assert.deepEqual(l.normalizeSave(JSON.stringify(all),now).state.growth.slimes,all.growth.slimes)
}
console.log('PASS legacy migration, previews, 4 × 80 kills, elite rolls, replay and reload')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V6.html'))).href)
  await p.evaluate(()=>document.fonts.ready)
  const click=s=>p.locator(s).click({timeout:5000})
  const scenes=new Set()
  for(const mode of [0,1]){
   await click('nav button:nth-child('+(mode+1)+')')
   for(const a of mode?l.HAVENS:l.ARENAS){
    await click('#changeScene')
    assert.equal(await p.locator('.places button').count(),4)
    await click('[data-place="'+a.id+'"]')
    await p.waitForFunction(id=>!modal.open&&document.body.dataset.scene===id,a.id)
    assert.equal(await p.locator('#location').textContent(),a.name)
    if(!mode)assert.equal(await p.locator('#actors').getAttribute('data-foe'),a.foes[0])
    scenes.add(await p.evaluate(()=>$('#panorama').toDataURL()))
   }
  }
  assert.equal(scenes.size,8)
  assert.equal(await p.evaluate(()=>new Set(ledger.SLIMES.flatMap(s=>[0,1,2].map(i=>s.id==='bud'||s.id==='crown'?$('#sprite-slime-'+(s.id==='bud'?0:1)+'-'+i).src:slimeArt.frame(s.id,i).toDataURL()))).size),36)
  await click('nav button:first-child')
  await p.evaluate(async()=>{
   window.epoch=Date.now();Date.now=()=>epoch
   $('#toggle').click()
   epoch+=1499999
   await travel('forge',0)
  })
  assert(await p.evaluate(()=>state.growth.kills===0&&state.arena==='forge'))
  await p.evaluate(async()=>{epoch++;await travel('frost',0);epoch+=3000000;await travel('cloud',0)})
  assert.deepEqual(await p.evaluate(()=>state.growth.slimes),{coal:1,snow:1,shard:1})
  assert(await p.evaluate(()=>state.log.length===0&&state.start===epoch-4500000))
  await p.evaluate(async()=>{
   const write=Storage.prototype.setItem
   try{
    Storage.prototype.setItem=()=>{throw Error('quota')}
    epoch+=1500000
    await travel('grove',0)
   }finally{Storage.prototype.setItem=write}
  })
  assert(await p.evaluate(()=>state.arena==='cloud'&&state.growth.kills===3))
  await p.evaluate(async()=>{
   await travel('grove',0)
   tabs[1].click();await withLock(()=>true)
   const a=state.start
   epoch+=1800000
   await travel('spa',1)
   if(a!==state.start||state.growth.marks!==1)throw Error('rest interrupted')
   $('#toggle').click()
  })
  await p.addInitScript(now=>{Date.now=()=>now},await p.evaluate(()=>epoch))
  await p.reload()
  assert(await p.evaluate(()=>state.haven==='spa'&&state.arena==='grove'&&state.growth.slimes.puff===1&&state.growth.kills===4))
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const [width,height] of [[320,568],[390,844],[667,375],[844,390],[1280,800]]){
   await p.setViewportSize({width,height})
   for(const selector of ['nav button:first-child','nav button:nth-child(2)']){
    await click(selector);await click('#changeScene')
    assert(await p.evaluate(()=>content.scrollWidth<=content.clientWidth+1&&[...content.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)),width+' picker')
    await click('.close')
   }
   await click('#growth');await click('#slimeToggle')
   assert.equal(await p.locator('.slimeDex .known').count(),4)
   assert(await p.evaluate(()=>content.scrollWidth<=content.clientWidth+1&&[...document.querySelectorAll('.slimeDex div')].every(b=>b.scrollWidth<=b.clientWidth+1)),width+' dex')
   await click('.close')
  }
  await p.evaluate(()=>setConflict())
  assert(await p.locator('#changeScene').isDisabled())
  assert.deepEqual(errors,[])
  console.log('PASS 8 scenes, 36 sprite poses, travel, rollback, rest, persistence, layouts and conflict')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
