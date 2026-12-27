// Simulate travel immediately before and after a catch with no intervening poll.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V6.html'))).href)
  await p.evaluate(()=>document.fonts.ready)
  const click=s=>p.locator(s).click({timeout:3000})
  const travelTo=async id=>{
    await click('#changeLake')
    assert.equal(await p.locator('.lakeList button').count(),5)
    await click('button[data-lake="'+id+'"]')
    await p.waitForFunction(id=>!modal.open&&state.lake===id,id,{timeout:2500})
  }
  await click('nav button:last-child')
  const scenes=new Set()
  for(const id of ['sakura','falls','ice','lights','dusk']){
    await travelTo(id)
    scenes.add(await p.evaluate(()=>$('#panorama').toDataURL()))
    await click('#fishGuide')
    assert.equal(await p.locator('.dex div').count(),id==='dusk'?8:4)
    assert(await p.evaluate(()=>[...document.querySelectorAll('.dex img')].every(im=>im.naturalWidth===28)))
    await click('[data-guide=ice]')
    assert.equal(await p.evaluate(()=>state.lake),id)
    await click('.close')
  }
  assert.equal(scenes.size,5)
  assert(await p.evaluate(()=>state.growth.catches===0&&!state.start))
  await p.evaluate(()=>{
    window.epoch=Date.now()
    Date.now=()=>epoch
    $('#toggle').click()
  })
  await p.evaluate(async()=>{
    epoch+=1799999
    await travel('sakura')
  })
  assert.equal(await p.evaluate(()=>state.growth.catches),0)
  const history=()=>p.evaluate(()=>state.growth.events.filter(e=>e.kind==='catch').map(e=>e.payload.lake))
  await p.evaluate(async()=>{epoch++;await travel('ice')})
  assert.deepEqual(await history(),['sakura'])
  await p.evaluate(async()=>{epoch+=3600000;await travel('lights');settle()})
  assert.deepEqual(await history(),['sakura','ice','ice'])
  assert(await p.evaluate(()=>state.log.length===0&&state.start===epoch-5400000&&!state.elapsed))
  await p.evaluate(async()=>{
    const write=Storage.prototype.setItem
    try{
      Storage.prototype.setItem=()=>{throw Error('quota')}
      epoch+=1800000
      await travel('falls')
    }finally{Storage.prototype.setItem=write}
  })
  assert(await p.evaluate(()=>state.lake==='lights'&&state.growth.catches===3))
  await p.evaluate(async()=>{await travel('falls');$('#toggle').click()})
  assert.deepEqual(await history(),['sakura','ice','ice','lights'])
  const at=await p.evaluate(()=>epoch)
  await p.addInitScript(now=>{Date.now=()=>now},at)
  await p.reload()
  assert(await p.evaluate(()=>state.lake==='falls'&&!state.start&&state.growth.catches===4&&state.elapsed===7200000))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.evaluate(()=>{state.sprites=false;sync()})
  await travelTo('ice')
  for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[667,375],[844,390],[768,1024],[1280,800],[1920,1080]]){
    await p.setViewportSize({width,height})
    assert(await p.evaluate(()=>{
      const [a,t,b]=[...document.querySelectorAll('.lakeAction,#toggle')].map(el=>el.getBoundingClientRect())
      return a.left>=0&&a.right<t.left&&t.right<b.left&&b.right<=innerWidth+1&&
        Math.max(a.bottom,t.bottom,b.bottom)<$('nav').getBoundingClientRect().top&&Math.abs(t.left+t.right-innerWidth)<2
    }),width+'x'+height)
    for(const s of ['#changeLake','#fishGuide']){
      await click(s)
      assert(await p.evaluate(()=>content.scrollWidth<=content.clientWidth+1&&
        [...content.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)),s+' '+width)
      await click('.close')
    }
  }
  await p.evaluate(()=>setConflict())
  assert(await p.locator('#changeLake').isDisabled())
  assert.deepEqual(errors,[])
  console.log('PASS five lakes, separate guides, 30-minute boundary, batch, rollback, reload, 9 layouts and conflict')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
