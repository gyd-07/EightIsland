const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs/promises')
const target=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V6.html'))).href
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(5000)
  await p.addInitScript(()=>{window.epoch=Date.parse('2026-12-27T13:00:00+08:00');Date.now=()=>epoch})
  await p.goto(target)
  const press=async selector=>{
   await p.locator(selector).click()
   await p.evaluate(()=>withLock(()=>true))
  }
  const home=()=>p.evaluate(()=>state.home)
  const tab=i=>press('[data-section="'+i+'"]')
  await press('#toggle');await press('#home')
  await p.evaluate(()=>{epoch+=25*60000;tick()})
  assert.match(await p.locator('.homeBar').innerText(),/3 星贝/)
  await tab(1)
  await p.evaluate(()=>{
   window.orig=Storage.prototype.setItem
   Storage.prototype.setItem=()=>{throw Error('storage failed')}
  })
  await press('[data-build="0"]')
  assert.equal((await home()).levels[0],0)
  assert.match(await p.locator('.homeText').innerText(),/保存失败/)
  await p.evaluate(()=>{Storage.prototype.setItem=window.orig})
  await press('[data-build="0"]')
  assert.equal((await home()).levels[0],1)
  assert(await p.locator('[data-build="1"]').isDisabled())
  assert(await p.evaluate(()=>state.start===epoch-25*60000))
  await press('.close')
  // Use legitimate multi-session history to unlock companions and species.
  await p.evaluate(()=>{
   const log=[]
   for(let i=25;i>=1;i--){
    const a=ledger.shiftDay(epoch,-i)+9*3600000
    for(let m=0;m<3;m++)log.push([m,a+m*3600000,a+(m+1)*3600000,'timer'])
   }
   const s=ledger.ensureState({...blankState(),log,growth:{seed:'seed-1'}})
   const next=ledger.applyDue(s,ledger.buildEvents(s,epoch).events,epoch).state
   adopt(next);save()
  })
  await press('#home');await tab(1)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)await press('[data-build="'+i+'"]')
  assert.deepEqual((await home()).levels,[3,3,3,3])
  await press('[data-sky="night"]');await tab(2)
  await press('[data-buddy="cap"]')
  assert.equal(await p.locator('#actors').getAttribute('data-buddy'),'cap')
  await tab(3)
  for(let i=0;i<6;i++)await press('[data-fish][aria-pressed="false"] >> nth=0')
  assert.equal((await home()).tank.length,6)
  assert.equal(await p.locator('[data-fish]:enabled').count(),6)
  await press('[data-fish] >> nth=0')
  const saved=await home()
  assert.equal(saved.tank.length,5)
  await p.reload()
  assert.deepEqual(await home(),saved)
  assert(await p.evaluate(()=>ledger.normalizeSave(exportText(),epoch).ok))
  await press('nav button >> nth=1')
  assert.equal(await p.locator('.restAction:visible').count(),2)
  await press('#tank');assert(await p.locator('.fishTray').isVisible())
  await tab(4)
  for(const offset of [0,-1]){
   await press('[data-report="'+offset+'"]')
   const [d]=await Promise.all([p.waitForEvent('download'),press('#downloadCard')])
   const bytes=await fs.readFile(await d.path())
   assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1200,1000])
   assert.equal(d.suggestedFilename(),'八时岛周报-2026-12-'+(offset?14:21)+'.png')
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const [width,height] of [[320,568],[390,844],[667,375],[768,1024],[1280,800]]){
   await p.setViewportSize({width,height})
   for(let i=0;i<5;i++){
    await tab(i)
    const result=await p.evaluate(()=>{
     const rect=modal.getBoundingClientRect()
     return [rect.left>=0,rect.right<=innerWidth+1,content.scrollWidth<=content.clientWidth+1,
      [...content.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)]
    })
    assert(result.every(Boolean),[width,height,i,...result].join(','))
   }
  }
  await press('.close');await press('#visit')
  assert(await p.locator('.works').isVisible())
  await p.evaluate(()=>{setConflict(true);tick()})
  await tab(2)
  assert.equal(await p.locator('[data-buddy]:enabled').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS home, rollback, migration, companions, aquarium, postcard downloads, 5 viewports, conflict')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
