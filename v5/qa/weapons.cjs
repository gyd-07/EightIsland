// Run only in an isolated browser context. The synthetic clock never affects a personal save.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const start=Date.parse('2026-12-19T12:00:00Z')
  await p.clock.install({time:start})
  await p.clock.pauseAt(start+30000)
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V5.html'))).href)
  const run=ms=>p.clock.runFor(ms)
  const click=selector=>p.evaluate(s=>document.querySelector(s).click(),selector)
  const idle=()=>p.evaluate(()=>withLock(()=>true))
  const equip=async id=>{
    await click('#rack');await click('[data-item="'+id+'"]');await click('#wear')
    await idle()
    assert(await p.evaluate(id=>!modal.open&&state.armory.equipped===id&&$('#actors').dataset.equipped===id,id))
  }
  const clip=()=>p.evaluate(()=>$('#actors').dataset.clip)
  const timeline=()=>p.evaluate(()=>JSON.stringify([state.start,state.elapsed,state.log,state.growth]))
  const shown=()=>p.locator('.loadout:visible').count()
  const bag=()=>p.evaluate(()=>state.armory)
  await run(150)
  assert.deepEqual((await bag()).owned,['woodBow','woodSword','woodWand'])
  await click('#chest')
  assert(await p.evaluate(()=>$('#draw').disabled&&$('#balance').textContent.includes('60:00')))
  await click('[data-item="moon"]')
  assert.equal(await p.locator('#wear').count(),0)
  await click('.close')
  const before=await timeline()
  for(const id of ['woodBow','woodWand','woodSword']){
    await equip(id)
    await run(535);assert.equal(await clip(),'attack')
    await run(1000);assert.equal(await clip(),'idle')
    assert.equal(await timeline(),before)
  }
  await p.reload()
  assert.equal((await bag()).equipped,'woodSword')
  await click('#toggle');await idle()
  const logged=await timeline()
  await equip('woodBow');await equip('woodSword')
  await run(5410);assert.equal(await clip(),'attack')
  await run(1300);assert.equal(await clip(),'idle')
  assert.equal(await timeline(),logged)
  await click('#toggle');await idle()
  for(const i of [2,3,1]){
    await click('nav button:nth-child('+i+')');await run(150)
    assert.equal(await shown(),i===1?2:0)
    assert.equal(await clip(),['idle','rest','fishing'][i-1])
  }
  console.log('PASS wooden starters, locked items, trial, automatic attack, pause and switch')
  await p.evaluate(()=>{
    const t=Date.now()
    const sample=ledger.blankState()
    sample.start=t-3599999
    adopt(sample);save()
  })
  await click('#chest')
  assert(await p.locator('#draw').isDisabled())
  await run(500)
  assert(await p.locator('#draw').isEnabled())
  await p.evaluate(()=>{
    window.originalWrite=Storage.prototype.setItem
    Storage.prototype.setItem=()=>{throw Error('quota')}
    $('#draw').click()
  })
  await idle()
  assert.equal((await bag()).draws,0)
  assert(await p.evaluate(()=>!!$('#armError').textContent&&!$('#draw').disabled))
  await p.evaluate(()=>{
    Storage.prototype.setItem=window.originalWrite
    const button=$('#draw')
    button.click();button.click()
  })
  await idle()
  const won=await bag()
  assert.equal(won.draws,1);assert.equal(won.owned.length,4)
  assert(await p.evaluate(()=>$('#draw').disabled&&!!state.growth.ach.armFirst&&$('#wear')!=null))
  await click('#wear');await idle()
  const equipped=await bag()
  assert.equal(equipped.equipped,won.owned.at(-1))
  await p.reload()
  assert.deepEqual(await bag(),equipped)
  assert(await p.evaluate(()=>JSON.stringify(parseSave(exportText()).armory)===JSON.stringify(state.armory)))
  assert(await p.evaluate(()=>!ledger.drawWeapon(state,Date.now())))
  console.log('PASS exact threshold, rollback, retry, double click, equip, backup and reload')
  for(const [target,prize] of [[100,'forge'],[10000,'heaven']]){
    await p.evaluate(target=>{
      const s=ledger.blankState(),now=Date.now()
      s.log=Array.from({length:target/10},(_,i)=>{
        const end=now-(target/10-i-1)*(36000000+60000)
        return [0,end-36000000,end,'timer']
      })
      s.armory={draws:target-1,spentMs:(target-1)*3600000,equipped:'woodBow',owned:ledger.STANDARD_WEAPONS.map(w=>w.id)}
      adopt(s);settle();save()
    },target)
    await run(4000)
    await click('#growth');await click('[data-section="1"]')
    assert.equal(await p.locator('.achievements div').count(),21)
    assert(await p.evaluate(()=>!content.textContent.includes('万剑归宗')&&!content.textContent.includes('太虚剑')))
    await click('.close');await click('#chest')
    assert.equal(await p.locator('[data-item=heaven]').count(),0)
    await click('#draw');await idle()
    assert.equal((await bag()).draws,target)
    assert(await p.evaluate(()=>content.textContent.includes('重复抽取')&&content.textContent.includes('额外奖励')))
    await click('.prizeDrop')
    await click('#wear');await idle()
    assert.equal((await bag()).equipped,prize)
    const old=await bag()
    await p.reload();await run(160)
    assert.deepEqual(await bag(),old)
    await click('#growth');await click('[data-section="1"]')
    assert.equal(await p.locator('.achievements div').count(),target===100?21:22)
    assert.equal(await p.evaluate(()=>content.textContent.includes('万剑归宗')),target===10000)
    await click('.close')
  }
  console.log('PASS hidden achievement, duplicate roll, additional weapon, equip and reload at 100 and 10000')
  const ids=(await bag()).owned
  const snapshot=await timeline()
  await click('#rack')
  const icons=await p.evaluate(()=>[...document.querySelectorAll('.armGrid img,.relic img')].map(im=>im.src))
  await click('.close')
  assert.equal(new Set(icons).size,14)
  for(const id of ids){
    await equip(id);await run(595)
    assert.equal(await clip(),'attack')
    await run(920);assert.equal(await clip(),'idle')
    assert.equal(await timeline(),snapshot)
  }
  assert(await p.evaluate(()=>Object.keys(state.growth.ach).filter(k=>k.startsWith('arm')).length===6))
  await p.emulateMedia({reducedMotion:'reduce'})
  await equip('wand');await run(150)
  assert.equal(await clip(),'idle')
  await p.evaluate(()=>{state.sprites=false;sync()})
  assert.equal(await shown(),2)
  await equip('sword')
  assert(await p.evaluate(()=>getComputedStyle($('#world')).display==='none'))
  await p.evaluate(()=>{state.sprites=true;sync()})
  for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[667,375],[844,390],[768,1024],[1280,800],[1920,1080]]){
    await p.setViewportSize({width,height})
    await p.waitForFunction(()=>$('#actors').clientWidth>=innerWidth,null,{timeout:3000})
    await run(120)
    assert(await p.evaluate(()=>{
      const [a,t,b]=[...document.querySelectorAll('.actions .loadout,#toggle')].map(el=>el.getBoundingClientRect())
      const nav=document.querySelector('nav').getBoundingClientRect()
      const actor=document.querySelector('#actors')
      return a.left>=0&&a.right<t.left&&t.right<b.left&&b.right<=innerWidth+1&&
        Math.max(a.bottom,t.bottom,b.bottom)<nav.top&&Math.abs(t.left+t.right-innerWidth)<2&&
        getComputedStyle(actor).backgroundColor==='rgba(0, 0, 0, 0)'&&actor.clientWidth>=innerWidth
    }),width+'x'+height)
    await click('#rack')
    assert(await p.evaluate(()=>content.scrollWidth<=content.clientWidth+1&&[...content.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)),width+'x'+height+' rack')
    await click('.close')
  }
  await p.evaluate(()=>setConflict(true))
  assert.equal(await p.locator('.loadout:disabled').count(),2)
  assert.deepEqual(errors,[])
  console.log('PASS 14 weapons, achievements, reduced motion, hidden sprites, 9 viewports and conflict')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
