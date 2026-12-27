// Compare binary effect silhouettes. A palette swap alone must fail this test.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const ledger=require('../ledger.js')
const env=vm.createContext({ledger})
for(const file of ['weapon-fx.js','weapons.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),env)
}
let pixels
function block(x,y,w,h){
  assert(Number.isFinite(x)&&Number.isFinite(y))
  assert(Number.isInteger(w)&&w>0&&Number.isInteger(h)&&h>0)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)pixels.add(512*(Math.round(y)+j)+Math.round(x)+i)
}
function spark(x,y,r){
  block(x-r,y,r*2+1,1)
  block(x,y-r,1,r*2+1)
}
const noop=()=>{}
const tools={block,spark,glow:noop,sprite:noop,shadow:noop,burst:noop}
const art=env.createArsenal(tools)
function render(weapon,enemy,phase){
  pixels=new Set()
  art.draw({x:32,y:70,enemy,weapon,phase,t:1.2,reward:false,elite:false})
  return pixels
}
assert.equal(ledger.STANDARD_WEAPONS.length,12)
for(const enemy of [76,98]){
  const tracks=new Set()
  for(const {id,type} of ledger.STANDARD_WEAPONS){
    const impact=type==='sword'?.535:.86
    const track=[]
    for(let i=0;i<=32;i++){
      const p=i/24
      const frame=render(id,enemy,p)
      if(p>=impact&&p<impact+.31){
        // Keep just the area around the monster so the grip cannot dominate.
        track.push([...frame].filter(k=>Math.abs(k%512-enemy)<=14).sort())
      }
    }
    assert(track.some(s=>s.length>0),id+' has no impact')
    tracks.add(JSON.stringify(track))
    assert.deepEqual(render(id,enemy,1.26),render(id,enemy,5),id+' must return to idle')
  }
  assert.equal(tracks.size,12,'impact geometry must differ even without color')
  console.log('PASS 12 distinct impact sequences and return to idle at distance',enemy-32)
}
