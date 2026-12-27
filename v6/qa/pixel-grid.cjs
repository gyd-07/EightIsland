// Node.js + Playwright. Check native texel placement at common screen densities.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const assert = require('node:assert/strict')
;(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROME || undefined})
  try {
    for(const deviceScaleFactor of [1,1.25,2,3]){
      const page=await browser.newPage({deviceScaleFactor,reducedMotion:'reduce'})
      await page.goto(pathToFileURL(path.resolve(__dirname,'..','八时岛V6.html')).href)
      await page.evaluate(()=>document.fonts.ready)
      for(const [width,height] of [[320,568],[390,844],[430,932],[667,375],[768,1024],[1440,900]]){
        await page.setViewportSize({width,height})
        for(let mode=0;mode<3;mode++){
          const result=await page.evaluate(mode=>{
            document.querySelectorAll('nav button')[mode].click()
            return ['panorama','actors'].map(id=>{
              const c=document.getElementById(id),r=c.getBoundingClientRect()
              const x=r.width*devicePixelRatio/c.width, y=r.height*devicePixelRatio/c.height
              return [c.width,c.height,r.x,r.y,r.width,r.height,x,y,
                c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0)]
            })
          },mode)
          const [bg,fg]=result
          assert.deepEqual(bg,fg)
          const [,,left,top,w,h,sx,sy,painted]=bg
          assert(painted && !left && !top && w>=width && h>=height)
          assert(Math.abs(sx-Math.round(sx))<.001 && Math.abs(sy-Math.round(sx))<.001)
        }
      }
      await page.close()
      console.log('PASS 6 viewports × 3 scenes at DPR',deviceScaleFactor)
    }
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
