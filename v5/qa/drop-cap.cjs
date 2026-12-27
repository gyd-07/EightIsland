// Simulate the same live session on both sides of midnight, including a reload.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const target=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../八时岛V5.html'))).href
const start=Date.parse('2026-12-17T19:00:00+08:00')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(a=>{
   Date.now=()=>Number(sessionStorage.getItem('epoch')||a)
   window.advance=ms=>sessionStorage.setItem('epoch',Date.now()+ms)
  },start)
  await p.goto(target)
  for(const [mode,expected,dest] of [[0,24,'forge'],[1,20,'spa'],[2,20,'ice']]){
   const values=await p.evaluate(async({mode,dest})=>{
    const key=['kills','marks','catches'][mode]
    const sample=()=>{
     tick();settle()
     return [state.growth[key],!$('#dropLimit').hidden]
    }
    await withLock(()=>true)
    sessionStorage.removeItem('epoch')
    adopt({...ledger.blankState(),mode,start:Date.now()});save()
    advance(10*3600000-1)
    const before=sample()
    advance(1)
    const edge=sample()
    advance(3*3600000)
    await travel(dest,mode)
    return [before,edge,sample(),state[['arena','haven','lake'][mode]],ledger.resourceMs(state,Date.now())[mode]]
   },{mode,dest})
   assert.deepEqual(values,[[expected-1,false],[expected,true],[expected,true],dest,36000000])
   await p.reload()
   await p.evaluate(()=>document.fonts.ready)
   assert.deepEqual(await p.evaluate(()=>[state.start,$('time').getAttribute('aria-label'),$('#dropLimit').hidden]),[start,'13:00:00',false])
   assert(await p.locator('#warning').isHidden())
   if(mode===0)assert(await p.locator('#settings.review').isVisible())
   for(const [width,height] of [[320,568],[667,375],[1280,800],[390,844]]){
    await p.setViewportSize({width,height})
    const rect=await p.evaluate(()=>{
     const {left,right,top,bottom}=$('#dropLimit').getBoundingClientRect()
     return [left,right,top,bottom,$('time').getBoundingClientRect().bottom]
    })
    const [left,right,top,bottom,clock]=rect
    assert(left>=0&&right<=width&&top>=clock&&bottom<=height,JSON.stringify({width,height,rect}))
    if(process.env.CAP_SHOT&&mode===0)await p.screenshot({path:path.join(process.env.CAP_SHOT,width+'.png')})
   }
   if(mode===0){
    await p.locator('#chest').click()
    await p.locator('#draw').click()
    await p.evaluate(()=>withLock(()=>true))
    assert.equal(await p.evaluate(()=>state.armory.draws),1)
    await p.evaluate(()=>{modal.close();advance(3600000);tick()})
    await p.locator('#chest').click()
    assert(await p.locator('#draw').isDisabled())
    assert.match(await p.locator('#balance').innerText(),/充能暂停/)
    await p.evaluate(()=>modal.close())
   }
   const result=await p.evaluate(async()=>{
    const key=['kills','marks','catches'][state.mode]
    const press=async el=>{el.click();await withLock(()=>true)}
    await press($('#toggle'))
    advance(1000);await press($('#toggle'))
    const resumed=$('#dropLimit').hidden
    advance(state.mode===0?ledger.KILL_STEP:ledger.CATCH_STEP)
    tick();settle()
    const count=state.growth[key]
    advance(10*3600000);tick()
    const capped=!$('#dropLimit').hidden
    await press(tabs[(state.mode+1)%3])
    return [resumed,count,capped,$('#dropLimit').hidden,state.start===Date.now()]
   })
   assert.deepEqual(result,[true,expected+1,true,true,true])
  }
  assert.deepEqual(errors,[])
  console.log('PASS 守住 10 小时边界、换景、刷新、宝箱、恢复与切换模式，4 种视口')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
