// V6.2: isolated fixture, no real save or wall-clock waits.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const l=require('../ledger.js')
const avatar=require('../avatar.js')
const t=Date.parse('2026-12-29T21:00:00+08:00')
const old=l.ensureState(l.blankState())
delete old.look;delete old.plan
const migrated=l.normalizeSave(old,t).state
const base=[480,480,480],plan=[420,450,360],one=[390,475,370]
assert.deepEqual(migrated.look,l.defaultLook())
const standard=l.setGoals(migrated,'2026-12-28',plan,'from')
const day=l.setGoals(standard,'2026-12-29',one,'dates')
for(const [s,key,values] of [
 [migrated,'2026-12-29',base],[day,'2026-12-27',base],[day,'2026-12-28',plan],
 [day,'2026-12-29',one],[day,'2026-12-30',plan],
 [l.setGoals(day,'2026-12-29',null,'inherit'),'2026-12-29',plan]
])assert.deepEqual(l.goalsAt(s,key),values)
for(const invalid of [[0,5,5],[720,720,5],[725,10,10],[121,125,120],[5,15]]){
 assert.equal(l.setGoals(day,'2026-12-29',invalid,'from'),null)
 assert.equal(l.normalizeSave({...day,plan:{dates:{'2026-12-29':invalid},from:{}}},t).ok,false)
}
assert.equal(l.setGoals(day,'2026-02-29',one,'dates'),null)
assert.equal(l.normalizeSave({...day,look:{...day.look,style:5}},t).ok,false)
assert.deepEqual(l.normalizeSave(JSON.stringify(day),t).state.plan,day.plan)
assert.equal(l.goalOf(one.map(m=>m*60000),one).score,100)
assert.equal(l.goalOf([720,225,0].map(m=>m*60000),plan).score,50)
assert(l.goalOf([420*60000-1,450*60000,360*60000],plan).score<100)
for(const pose of ['idle','up','wink','brace','stride','slash','angler','cast','sleep']){
 const a=l.defaultLook(),init=avatar.pixelsFor(pose,a)
 for(const [field,n] of Object.entries(l.LOOK_LIMITS)){
  for(let i=1;i<n;i++){
   const pixels=avatar.pixelsFor(pose,{...a,[field]:i})
   assert.equal(pixels.length,1440)
   assert(pixels.every(v=>v===null||/^[0-9a-f]{6}$/i.test(v)))
   if(pose!=='wink'&&pose!=='sleep')assert.notDeepEqual(pixels,init,pose+' '+field+' '+i)
  }
 }
}
console.log('PASS V6.1 migration, independent day goals, equal scoring, validation, nine poses')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:320,height:568},timezoneId:'Asia/Shanghai'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install({time:t});await p.clock.pauseAt(t+10000)
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V6.html'))).href)
  const click=q=>p.evaluate(async q=>{$(q).click();await withLock(()=>true)},q)
  const run=ms=>p.clock.runFor(ms)
  const view=()=>p.evaluate(()=>JSON.stringify([state.start,state.elapsed,state.armory,state.log,state.growth,state.upgrades,state.home]))
  const visible=()=>p.evaluate(()=>{
   const a=$('#commitEdit').getBoundingClientRect(),b=$('#body')
   return a.bottom<=b.getBoundingClientRect().bottom&&b.scrollWidth<=b.clientWidth+1
  })
  await run(80)
  const start=await view()
  await click('#home');await click('#editLook')
  assert(await visible())
  await click('[data-choice="style-4"]');await click('#editBack')
  assert.deepEqual(await p.evaluate(()=>state.look),l.defaultLook())
  await click('#editLook')
  for(const [i,choices] of [['0',['style-2','hair-3','pin-2']],['1',['eyes-1','iris-3','face-3']],['2',['skin-2','coat-1','scarf-2']]]){
   await click('[data-looktab="'+i+'"]')
   for(const value of choices)await click('[data-choice="'+value+'"]')
   assert(await visible())
  }
  assert.equal(await p.evaluate(()=>{
   const set=new Set()
   for(const q of [0,1,2,3]){$('[data-pose="'+q+'"]').click();set.add($('.doll img').src)}
   return set.size
  }),4)
  await p.evaluate(async()=>{
   const original=Storage.prototype.setItem
   try{Storage.prototype.setItem=()=>{throw Error('quota')};$('#commitEdit').click();await withLock(()=>true)}
   finally{Storage.prototype.setItem=original}
  })
  assert.deepEqual(await p.evaluate(()=>state.look),l.defaultLook())
  assert.match(await p.locator('.editMsg').textContent(),/失败/)
  await click('#commitEdit');await click('.close')
  assert.equal(await view(),start)
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>state.look),{style:2,hair:3,pin:2,eyes:1,iris:3,face:3,skin:2,coat:1,scarf:2})
  await click('#settings');await click('[data-edit="targets"]')
  assert(await visible())
  await click('[data-adjust="0-more"]')
  assert(await p.locator('#commitEdit').isDisabled())
  await click('[data-adjust="0-less"]')
  await p.evaluate(plan=>plan.forEach((v,i)=>{
   const e=$('[data-minutes="'+i+'"]');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))
  }),plan)
  await click('#commitEdit');await click('.close')
  assert.deepEqual(await p.evaluate(()=>ledger.goalsAt(state,Date.now())),plan)
  await click('#historyBtn');await click('[data-step="-1"]');await click('[data-edit="targets"]')
  await click('[data-adjust="1-less"]');await click('#commitEdit')
  assert.deepEqual(await p.evaluate(()=>ledger.goalsAt(state,dateStart(-1))),[480,475,480])
  await click('[data-edit="targets"]');await click('#inherit')
  assert.deepEqual(await p.evaluate(()=>ledger.goalsAt(state,dateStart(-1))),base)
  await click('.close')
  assert.equal(await view(),start)
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>ledger.goalsAt(parseSave(exportText()),Date.now())),plan)
  console.log('PASS 320px dresser, cancel, quota rollback, save, reload, history override and reset')
  const profiles=await p.evaluate(()=>{
   const result=[]
   for(const w of ledger.WEAPONS){
    for(const n of [1,2])if(techniqueRank(w.id,n,()=>{throw Error('unexpected roll')})!==n)throw Error(w.id)
    if(w.basic)continue
    const prob=w.threshold?.45:.3
    if(techniqueRank(w.id,3,()=>prob-1e-6)!==3||techniqueRank(w.id,3,()=>prob)!==2)throw Error('odds '+w.id)
    const seq=[]
    for(let k=0;k<94;k++){
     const f=masterReaction(w.id,k/100,12)
     if(!Number.isFinite(f.dx+f.lift)||f.dx>12.001||f.lift<-.01||f.lift>36)throw Error('offset '+w.id)
     seq.push([Math.round(f.dx),Math.round(f.lift)])
    }
    if(masterReaction(w.id,.94,12)!==null)throw Error('not settled')
    result.push(JSON.stringify(seq))
   }
   return result
  })
  assert.equal(new Set(profiles).size,11)
  await p.evaluate(()=>{
   const test=ledger.ensureState(blankState())
   test.armory.owned.push('sun');test.armory.equipped='sun';test.upgrades.sun=3
   adopt(test)
   window.rolls=0
   const original=techniqueRank
   techniqueRank=(id,n)=>original(id,n,()=>++window.rolls===1?.01:.99)
   motion.equip('sun',3,true)
  })
  const trial=await view()
  await run(450);await p.evaluate(()=>{motion.sync(state);window.dispatchEvent(new Event('resize'))})
  await run(660)
  const clip=()=>p.evaluate(()=>[rolls,$('#actors').dataset.attackRank])
  assert.deepEqual(await clip(),[1,'3'])
  await run(960);assert.deepEqual(await clip(),[1,'0'])
  await p.evaluate(()=>motion.equip('sun',3,true))
  await run(1000);assert.deepEqual(await clip(),[2,'2'])
  await run(1100)
  assert.equal(await view(),trial)
  await p.evaluate(()=>{window.rolls=0;motion.play('kill','bud','halo')})
  await run(980)
  assert.deepEqual(await clip(),[1,'3'])
  assert.equal(await p.locator('#actors').getAttribute('data-foe'),'bud')
  await run(1110)
  assert.equal(await p.locator('#actors').getAttribute('data-foe'),'halo')
  assert.equal(await view(),trial)
  assert.deepEqual(errors,[])
  console.log('PASS proc boundaries, 11 paths, no reroll on resize, recovery and ledger isolation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
