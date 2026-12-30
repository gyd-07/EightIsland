const assert=require('node:assert/strict')
const l=require('../ledger.js')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const m=60000,t=Date.now()
function sample(kills,rest,elite=0){
 const s=l.ensureState(l.blankState())
 s.log=[[0,t-rest-kills*l.KILL_STEP,t-rest,'timer'],[1,t-rest,t,'timer']].filter(a=>a[2]>a[1])
 s.armory.owned.push('leaf')
 Object.assign(s.growth,{kills,killGiven:kills,elite,seed:'17'})
 return s
}
for(const s of [sample(3,30*m),sample(4,30*m-1)]){
 assert.equal(l.upgradeWeapon(s,'leaf',t,1),null)
}
const manual=sample(4,0)
manual.log.push([1,t,t+30*m,'manual'])
assert.equal(l.upgradeWeapon(manual,'leaf',t+30*m,1),null)
let s=sample(16,120*m)
delete s.upgrades
s=l.normalizeSave(JSON.stringify(s),t).state
assert.deepEqual(s.upgrades,{})
assert(s.armory.owned.every(id=>l.rankOfWeapon(s,id)===1))
const snap=JSON.stringify(s)
const mid=l.upgradeWeapon(s,'leaf',t,1)
assert.equal(snap,JSON.stringify(s))
assert.equal(l.upgradeWeapon(mid,'leaf',t,1),null)
assert.equal(l.upgradeWeapon(s,'wand',t,1),null)
assert.equal(l.upgradeWeapon(s,'leaf',t,2),null)
assert.deepEqual(l.upgradeInfo(mid,'leaf',t).balance,{cores:12,minutes:90})
const high=l.upgradeWeapon(mid,'leaf',t,2)
assert.deepEqual(l.upgradeInfo(high,'leaf',t).balance,{cores:0,minutes:0})
assert.equal(l.upgradeWeapon(high,'woodBow',t,1),null)
assert.deepEqual(l.normalizeSave(JSON.stringify(high),t).state.upgrades,{leaf:3})
assert.deepEqual(high.growth,s.growth);assert.deepEqual(high.log,s.log)
assert.deepEqual(high.armory,s.armory)
assert.equal(l.upgradeWeapon(high,'leaf',t,3),null)
for(const id of ['woodBow','woodSword','woodWand']){
 const b=l.upgradeWeapon(s,id,t,1)
 assert.equal(l.upgradeWeapon(b,id,t,2),null)
}
for(const upgrades of [{woodBow:3},{leaf:4},{leaf:1},{leaf:3,woodSword:2},{wand:2},{leaf:'2'}])
 assert.equal(l.normalizeSave({...s,upgrades},t).ok,false)
const rare=sample(8,120*m,1)
assert.deepEqual(l.upgradeInfo(rare,'leaf',t).balance,{cores:10,minutes:120})
const old=sample(24000,120*m)
old.armory={owned:l.WEAPONS.map(w=>w.id),equipped:'heaven',spentMs:10000*3600000,draws:10000}
delete old.upgrades
delete old.dropHistory
const all=l.normalizeSave(old,t).state
assert.deepEqual(all.armory,old.armory)
for(const w of l.WEAPONS){
 assert.equal(l.rankOfWeapon(all,w.id),1)
 const u=l.upgradeWeapon(all,w.id,t,1)
 const v=l.upgradeWeapon(u,w.id,t,2)
 assert.equal(!!v,!w.basic)
}
const duplicate=l.drawWeapon({...high,armory:{...high.armory,owned:l.STANDARD_WEAPONS.map(w=>w.id)}},t)
assert(!duplicate.fresh)
assert.deepEqual(duplicate.state.upgrades,{leaf:3})
console.log('PASS all legacy ranks reset, exact costs, ownership, caps, shared balances, manual isolation and duplicate draws')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:320,height:568}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V6.html'))).href)
  const click=q=>p.evaluate(async q=>{$(q).click();await withLock(()=>true)},q)
  await click('#rack')
  assert(await p.locator('#upgrade').isDisabled())
  assert.equal(await p.locator('.steps button').count(),2)
  await click('.close')
  await p.evaluate(s=>{
    adopt(parseSave(JSON.stringify(s)));save()
  },old)
  await click('#rack')
  assert.equal(await p.locator('#actors').getAttribute('data-rank'),'1')
  assert.equal(await p.locator('.armGrid .r1').count(),12)
  const snap=()=>p.evaluate(()=>JSON.stringify([state.start,state.elapsed,state.armory,state.log,state.growth,state.upgrades]))
  const before=await snap()
  await click('button[data-rank="3"]')
  assert.equal(await p.locator('#technique').getAttribute('data-level'),'3')
  assert.equal(before,await snap())
  await p.evaluate(async()=>{
   const orig=Storage.prototype.setItem
   try{
    Storage.prototype.setItem=()=>{throw Error('quota')}
    $('#upgrade').click();await withLock(()=>true)
   }finally{Storage.prototype.setItem=orig}
  })
  assert.equal(before,await snap())
  assert(await p.locator('#upgrade').isEnabled())
  await p.evaluate(async()=>{const b=$('#upgrade');b.click();b.click();await withLock(()=>true)})
  assert.deepEqual(await p.evaluate(()=>state.upgrades),{heaven:2})
  await click('#upgrade')
  assert.equal(await p.locator('#upgrade').count(),0)
  assert.equal(await p.locator('#actors').getAttribute('data-rank'),'3')
  await click('#wear')
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>parseSave(exportText()).upgrades),{heaven:3})
  await click('#rack');await click('[data-item="woodBow"]')
  assert(await p.locator('#upgrade').isDisabled())
  await click('.close')
  await p.emulateMedia({reducedMotion:'reduce'})
  await click('#rack')
  for(const w of l.WEAPONS){
   await click('[data-item="'+w.id+'"]')
   for(let n=1;n<=l.maxRank(w);n++){
    await click('button[data-rank="'+n+'"]')
    assert(await p.evaluate(()=>content.scrollWidth<=content.clientWidth+1&&[...content.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)),w.id)
   }
  }
  await click('.close')
  await p.evaluate(()=>{adopt(ledger.blankState());state.start=Date.now()-50*60000;save();sync()})
  await click('#rack')
  await p.evaluate(()=>{settle();settle()})
  assert.deepEqual(await p.evaluate(()=>ledger.upgradeInfo(state,'woodBow',Date.now()).balance),{cores:2,minutes:0})
  assert(await p.evaluate(()=>$('.stock').textContent.includes('2 / 4')))
  assert.deepEqual(errors,[])
  console.log('PASS previews, rollback, double click, persistence, 320px layouts, live drops and reduced motion')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
