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
function render(weapon,enemy,phase,rank=2){
  pixels=new Set()
  art.draw({x:32,y:70,enemy,weapon,phase,t:1.2,rank,reward:false,elite:false})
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
for(const item of ledger.WEAPONS){
  const steps=new Set()
  for(let level=1;level<=ledger.maxRank(item);level++){
    const masks=[]
    for(let i=0;i<=30;i++){
      masks.push([...render(item.id,98,i/24,level)].sort())
    }
    steps.add(JSON.stringify(masks))
    assert.deepEqual(render(item.id,98,level===3?1.95:1.26,level),render(item.id,98,5,level))
  }
  assert.equal(steps.size,ledger.maxRank(item),item.name+' must change shape at each rank')
}
console.log('PASS 14 weapons × all available ranks have distinct animations and return to idle')
