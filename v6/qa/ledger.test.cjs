/* 机制层测试：只加载 ledger.js，不需要浏览器。直接 node qa/ledger.test.cjs 会在三个时区各跑一遍。 */
const assert=require('node:assert/strict')
const ledger=require('../ledger.js')
const MIN=60000,HOUR=3600000
const at=(y,m,d,h=0,mi=0)=>new Date(y,m-1,d,h,mi,0,0).getTime()
const mk=(segs,extra)=>{
 const s=ledger.blankState()
 s.schemaVersion=ledger.SCHEMA;s.saveId='test';s.revision=1
 s.log=segs.map(([m,a,b])=>[m,a,b,'timer'])
 s.growth={...ledger.blankGrowth(),seed:'seed-1',...extra}
 return s
}
const settle=(state,now,rng)=>{const {events}=ledger.buildEvents(state,now,rng);return ledger.applyDue(state,events,now)}
const rewardKey=s=>s.growth.events.map(e=>e.kind+':'+e.seq+':'+JSON.stringify(e.payload)).join('|')
// Multi-session fixtures for collection and retention tests. Each pause lasts one minute.
const sessions=(mode,end,duration)=>{
 const list=[]
 while(duration>0){
  const n=Math.min(duration,10*HOUR)
  list.unshift([mode,end-n,end]);end-=n+MIN;duration-=n
 }
 return list
}
const tests=[]
const test=(name,fn)=>tests.push([name,fn])

test('武器抽取按真实工作时长累计，跨日、暂停、手动补记和其他模式不多算',()=>{
 const a=at(2026,3,17,23,20),t=a+125*MIN,s=mk([[0,a,a+25*MIN],[1,a+25*MIN,a+45*MIN],[2,a+45*MIN,a+60*MIN]])
 s.log.push([0,a+60*MIN,a+90*MIN,'manual'])
 s.start=a+90*MIN
 assert.deepEqual(s.armory.owned,['woodBow','woodSword','woodWand'])
 assert.equal(ledger.drawWeapon(s,t-1),null)
 const before=JSON.stringify(s),d=ledger.drawWeapon(s,t)
 assert.equal(d.state.armory.owned.length,4)
 assert.equal(d.state.armory.spentMs,HOUR)
 assert.equal(d.state.armory.equipped,'woodBow')
 assert.equal(JSON.stringify(s),before)
 assert.deepEqual(d,ledger.drawWeapon(s,t))
 assert.equal(ledger.drawWeapon(d.state,t),null)
 assert.equal(d.state.growth.kills,0)
 assert.equal(d.state.growth.ach.armFirst.occurredAt,t)
 assert.equal(ledger.computeDue(d.state,t).kills,2)
})
test('宝箱最多一次，离线超过三小时后抽取不会结转多余时间',()=>{
 const a=at(2026,3,17),t=a+205*MIN,s=mk([])
 s.start=a
 const next=ledger.drawWeapon(s,t).state
 assert.equal(ledger.drawWeapon(next,t+HOUR-1),null)
 assert(ledger.drawWeapon(next,t+HOUR))
 const r=ledger.normalizeSave(JSON.stringify(next),t)
 assert(r.ok);assert.deepEqual(next.armory,r.state.armory)
 assert.equal(ledger.drawWeapon(r.state,t),null)
 assert.equal(ledger.normalizeSave({...s,armory:{...next.armory,spentMs:206*MIN}},t).ok,false)
 assert.equal(ledger.normalizeSave({...s,armory:{...s.armory,equipped:'void'}},t).ok,false)
 assert.equal(ledger.normalizeSave({...s,armory:{...s.armory,owned:['woodBow','woodBow']}},t).ok,false)
})
test('集齐前可重复，重复计数且不占第二格，常规收藏成就维持原来的范围',()=>{
 const a=at(2026,3,17),s=mk([]);s.start=a
 let active=s,earlyRepeat=false
 const awards=[]
 for(let i=1;i<=30;i++){
  if(i>1&&(i-1)%10===0){
   const end=active.start+10*HOUR
   active={...active,log:[...active.log,[0,active.start,end,'timer']],start:end+MIN}
  }
  const d=ledger.drawWeapon(active,a+i*HOUR+Math.floor((i-1)/10)*MIN)
  assert.equal(d.fresh,!active.armory.owned.includes(d.item.id))
  assert.equal(d.state.armory.draws,i)
  assert.equal(d.state.armory.owned.length,active.armory.owned.length+Number(d.fresh))
  if(!d.fresh&&i<9)earlyRepeat=true
  assert(ledger.DRAW_POOL.includes(d.item))
  for(const v of d.achieved)if(v.id.startsWith('arm'))awards.push(v.id)
  active=d.state
 }
 assert(earlyRepeat)
 assert.deepEqual(awards.sort(),['armAll','armFirst','armSet','armThree'])
 assert.equal(active.growth.ach.armAll.occurredAt,a+19*HOUR+MIN)
 assert.equal(active.armory.owned.length,12)
 assert.equal(ledger.weekCollection(active,ledger.weekStartOf(a),a+30*HOUR).achievements.filter(x=>x.id.startsWith('arm')).length,4)
})
test('旧武器随旧档迁移，旧档也允许再次抽到已拥有的星杖',()=>{
 const a=at(2026,3,17),old=mk([[0,a,a+HOUR]]);delete old.armory
 old.growth.seed='3'
 const s=ledger.normalizeSave(old,a+HOUR).state
 assert.deepEqual(s.armory.owned.slice(-2),['wand','sword'])
 assert.equal(s.armory.draws,0)
 const r=ledger.drawWeapon(s,a+HOUR)
 assert(!r.fresh);assert.equal(r.item.id,'wand')
 assert.equal(r.state.armory.draws,1);assert.equal(r.state.armory.owned.length,5)
})
test('百把与万把阈值额外发奖，奖励不入池、不计数、不替换装备，隐藏成就不提前显示',()=>{
 assert.equal(ledger.DRAW_POOL.length,9)
 assert(ledger.DRAW_POOL.every(w=>!w.basic&&!w.threshold))
 const now=at(2026,3,17)
 for(const reward of ledger.PRIZES){
  const n=reward.threshold,s=mk(sessions(0,now,n*HOUR))
  s.armory={draws:n-1,spentMs:(n-1)*HOUR,equipped:'woodBow',owned:ledger.STANDARD_WEAPONS.map(w=>w.id)}
  const before=settle(s,now).state
  assert(!before.armory.owned.includes(reward.id))
  assert.equal(ledger.summary(before,now).achievements.length,26)
  assert.equal(ledger.summary(before,now).achievements.some(x=>x.id===reward.feat),!reward.hidden)
  const d=ledger.drawWeapon(before,now)
  assert(!d.fresh&&ledger.DRAW_POOL.includes(d.item))
  assert.deepEqual(d.rewards,[reward])
  assert.equal(d.state.armory.draws,n)
  assert.equal(d.state.armory.equipped,'woodBow')
  assert.equal(d.state.armory.owned.length,before.armory.owned.length+1)
  assert.equal(d.state.growth.ach[reward.feat].occurredAt,now)
  assert.equal(ledger.summary(d.state,now).achievements.length,n===100?26:27)
  assert(!ledger.drawWeapon(d.state,now))
  d.state.armory.equipped=reward.id
  const r=ledger.normalizeSave(JSON.stringify(d.state),now)
  assert(r.ok);assert.deepEqual(r.state.armory,d.state.armory)
  const again=settle(r.state,now)
  assert.equal(again.result.changed,false)
  assert.deepEqual(again.result.rewards,[])
  assert(!before.armory.owned.includes(reward.id))
 }
})
test('达到门槛的旧档自动补发，专属剑不补足普通剑成就，不占用下一次开箱',()=>{
 const now=at(2026,3,17),s=mk(sessions(0,now,101*HOUR))
 s.armory.draws=100;s.armory.spentMs=100*HOUR
 s.armory.owned.push('sword','flame')
 const next=settle(s,now).state
 assert(next.armory.owned.includes('forge'))
 assert(!next.growth.ach.armSet&&!next.growth.ach.armAll)
 assert.equal(ledger.drawWeapon(next,now).state.armory.draws,101)
 next.armory.owned.push('heaven')
 assert.equal(ledger.normalizeSave(next,now).ok,false)
})

test('专注 24 分 59 秒为 0 次，再加 1 秒变 1 次，重放仍为 1 次',()=>{
 const a=at(2026,3,17,9,0),s=mk([])
 s.mode=0;s.start=a
 const r0=settle(s,a+24*MIN+59000)
 assert.equal(r0.result.kills,0);assert.equal(r0.result.changed,false)
 const r1=settle(s,a+25*MIN)
 assert.equal(r1.result.kills,1)
 const r2=settle(r1.state,a+25*MIN)
 assert.equal(r2.result.kills,0);assert.equal(r2.state.growth.kills,1)
})

test('15 分专注 + 10 分休息 + 10 分专注：专注 25 分、休息 10 分，仅一次讨伐',()=>{
 const a=at(2026,3,17,9,0),now=a+35*MIN
 const s=mk([[0,a,a+15*MIN],[1,a+15*MIN,a+25*MIN],[0,a+25*MIN,a+35*MIN]])
 assert.deepEqual(ledger.sumsOf(ledger.segmentsAt(s,now)),[25*MIN,10*MIN,0])
 assert.equal(settle(s,now).result.kills,1)
})

test('专注 175 分、自由 95 分：讨伐 7、上钩 3，自由余 5 分',()=>{
 const a=at(2026,3,17,9,0),now=a+270*MIN
 const s=mk([[0,a,a+175*MIN],[2,a+175*MIN,a+270*MIN]])
 const r=settle(s,now)
 assert.equal(r.result.kills,7);assert.equal(r.result.catches,3)
 assert.equal(ledger.computeDue(r.state,now).remainder.free,5*MIN)
})

test('23:50 到次日 00:15：两天分别 10 和 15 分，合计一次讨伐',()=>{
 const d=ledger.localMidnight(at(2026,3,17,12,0))
 const start=d+23*HOUR+50*MIN,end=ledger.nextMidnight(start)+15*MIN
 const s=mk([[0,start,end]])
 const days=ledger.splitByLocalDay(ledger.segmentsAt(s,end))
 assert.equal(days.get(ledger.dayKeyOf(start)).ms[0],10*MIN)
 assert.equal(days.get(ledger.dayKeyOf(end)).ms[0],15*MIN)
 assert.equal(settle(s,end).result.kills,1)
})

test('暂停一小时后恢复同一模式：中间不计，历史分成两段',()=>{
 const a=at(2026,3,17,9,0),s=mk([[0,a,a+10*MIN],[0,a+70*MIN,a+80*MIN]])
 const segs=ledger.segmentsAt(s,a+80*MIN)
 assert.equal(segs.length,2)
 assert.equal(ledger.sumsOf(segs)[0],20*MIN)
})

test('满 8 小时后继续 30 分钟：当日累计 08:30，原有计时保留',()=>{
 const a=at(2026,3,17,9,0),end=a+8*HOUR+30*MIN
 const sum=ledger.summary(mk([[0,a,end]]),end)
 assert.equal(sum.todayMs[0],8*HOUR+30*MIN)
 assert.equal(sum.totalMs[0],8*HOUR+30*MIN)
})

test('总账只认 log 和 start，不把 elapsed 重复计入',()=>{
 const a=at(2026,3,17,9,0),s=mk([[0,a,a+10*MIN]])
 s.mode=0;s.start=a+10*MIN;s.elapsed=10*MIN
 assert.deepEqual(ledger.sumsOf(ledger.segmentsAt(s,a+20*MIN)),[20*MIN,0,0])
})

test('跨级离线补发：精英概率取阈值跨越那一刻的等级，不是打开页面时的等级',()=>{
 const a=at(2026,3,17,9,0),D=200*MIN
 const {events}=ledger.buildEvents(mk([[0,a,a+D]]),a+D)
 assert.equal(events.length,8)
 assert.equal(ledger.levelOf(200),3)
 events.forEach((e,i)=>{
  const seq=i+1
  assert.equal(e.seq,seq)
  assert.equal(e.payload.level,ledger.levelOf(25*seq))
  assert.equal(e.payload.chance,seq<8?0:.02)
 })
})

test('同一份记录，离线补算、在线累计、分段暂停得到同一批奖励',()=>{
 const a=at(2026,3,17,9,0),D=200*MIN
 const offline=settle(mk([[0,a,a+D]]),a+D).state
 let online=mk([]);online.mode=0;online.start=a
 for(let t=a+5*MIN;t<=a+D;t+=5*MIN)online=settle(online,t).state
 online=settle(online,a+D).state
 const paused=settle(mk([[0,a,a+D/2],[0,a+D/2+HOUR,a+D+HOUR]]),a+D+HOUR).state
 assert.equal(rewardKey(offline),rewardKey(online))
 assert.equal(rewardKey(offline),rewardKey(paused))
 assert.equal(offline.growth.kills,8);assert.equal(paused.growth.kills,8)
})

test('奖励只取决于种子和序号，随机数生成器可注入',()=>{
 const r1=ledger.seeded('a'),r2=ledger.seeded('a'),r3=ledger.seeded('b')
 assert.equal(r1('kill',5),r2('kill',5))
 assert.notEqual(r1('kill',5),r3('kill',5))
 assert.notEqual(r1('kill',5),r1('kill',6))
 const a=at(2026,3,17,9,0)
 const {events}=ledger.buildEvents(mk([[2,a,a+30*MIN]]),a+30*MIN,()=>0.99)
 assert.equal(events[0].payload.name,'云冠龙鲤')
 assert.equal(events[0].payload.size,47.6)
})

test('applyDue 不修改传入状态，重复应用同一批事件不会重复发奖',()=>{
 const a=at(2026,3,17,9,0),now=a+90*MIN
 const s=mk([[0,a,a+60*MIN],[2,a+60*MIN,a+90*MIN]]),before=JSON.stringify(s)
 const {events}=ledger.buildEvents(s,now)
 const r1=ledger.applyDue(s,events,now)
 assert.equal(JSON.stringify(s),before)
 assert.equal(r1.result.kills,2);assert.equal(r1.result.catches,1)
 const r2=ledger.applyDue(r1.state,events,now)
 assert.equal(r2.result.kills,0);assert.equal(r2.result.catches,0);assert.equal(r2.result.changed,false)
 assert.equal(r2.state.growth.kills,2);assert.equal(r2.state.growth.catches,1)
})

test('写入失败后重试：重算结果与第一次完全相同',()=>{
 const a=at(2026,3,17,9,0),s=mk([[0,a,a+100*MIN]])
 const first=ledger.buildEvents(s,a+100*MIN).events
 const retry=ledger.buildEvents(s,a+100*MIN).events
 assert.deepEqual(first,retry)
 assert.equal(ledger.applyDue(s,first,a+100*MIN).state.growth.kills,4)
})

test('两个标签页同时结算同一份记录：结果一致，不会发出两笔不同的奖励',()=>{
 const a=at(2026,3,17,9,0),now=a+160*MIN
 const base=mk([[0,a,a+100*MIN],[2,a+100*MIN,a+160*MIN]])
 assert.deepEqual(settle(base,now).state.growth,settle(base,now).state.growth)
})

test('鱼种首次获得时间取阈值跨越的那一刻，不是打开页面的时刻',()=>{
 const a=at(2026,3,17,9,0),s=mk([[2,a,a+90*MIN]])
 const r=settle(s,a+90*MIN+5*HOUR)
 assert.equal(r.result.catches,3)
 const ev=r.result.events
 assert.equal(ev[0].occurredAt,a+30*MIN)
 const first=r.state.growth.fish[ev[0].payload.name].first
 assert.ok(first>=a+30*MIN&&first<=a+90*MIN,'首次时间 '+first)
})

test('结算记录有上限，不会无限增长',()=>{
 const a=at(2026,3,17,9,0)
 let s=mk(sessions(0,a+2000*MIN,2000*MIN))
 for(let t=a+25*MIN;t<=a+2000*MIN;t+=25*MIN)s=settle(s,t).state
 assert.equal(s.growth.kills,80)
 assert.ok(s.growth.events.length<=ledger.MAX_EVENTS)
})

test('本地日历边界用次日零点，不写死一天的毫秒数（夏令时地区）',()=>{
 for(const [m,d] of [[3,8],[11,1]]){
  const day=ledger.localMidnight(at(2026,m,d,12,0))
  const len=ledger.nextMidnight(day)-day
  assert.ok([23*HOUR,24*HOUR,25*HOUR].includes(len),'一天长度 '+len)
  const end=day+24*HOUR
  const days=ledger.splitByLocalDay(ledger.segmentsAt(mk([[1,day,end]]),end))
  let total=0
  days.forEach(o=>{total+=o.ms[1]})
  assert.equal(total,24*HOUR)
  assert.equal(days.size,len<24*HOUR?2:1)
 }
})

test('旧档迁移：补齐版本字段，不重发任何奖励，可重复调用，未知字段保留',()=>{
 const a=at(2026,3,17,9,0),now=a+60*MIN
 const v1={v3:true,mode:0,start:null,elapsed:0,sprites:true,still:false,customField:'keep-me',
  log:[[0,a,a+60*MIN]],
  growth:{ach:{first:a},fish:{'星辉鱼':3},kills:2,catches:0,killGiven:2,catchGiven:0,elite:1,lastCatch:null}}
 const r=ledger.normalizeSave(JSON.stringify(v1),now,{strict:false})
 assert.equal(r.ok,true);assert.equal(r.migrated,true)
 assert.equal(r.state.schemaVersion,ledger.SCHEMA)
 assert.equal(r.state.growth.kills,2);assert.equal(r.state.growth.killGiven,2);assert.equal(r.state.growth.elite,1)
 assert.deepEqual(r.state.growth.fish['星辉鱼'],{n:3,first:0,max:0})
 assert.deepEqual(r.state.growth.ach.first,{occurredAt:a,settledAt:a})
 assert.equal(r.state.customField,'keep-me')
 assert.deepEqual(r.missing,{armory:true,saveId:true,seed:true})
 const r2=ledger.normalizeSave(JSON.stringify(r.state),now,{strict:false})
 assert.equal(r2.migrated,false)
 assert.deepEqual(r2.state.growth,r.state.growth)
 assert.equal(r2.state.growth.killGiven,2)
})

test('导入校验：重叠、乱序、未来时间、场景编号、游标超前、更高版本都被拒绝并说明原因',()=>{
 const a=at(2026,3,17,9,0),now=a+120*MIN
 const run=o=>ledger.normalizeSave(JSON.stringify({mode:0,start:null,elapsed:0,log:[],growth:{},...o}),now)
 assert.equal(run({log:[[0,a,a+30*MIN],[0,a+20*MIN,a+40*MIN]]}).ok,false)
 assert.equal(run({log:[[0,a+30*MIN,a+40*MIN],[0,a,a+20*MIN]]}).ok,false)
 assert.equal(run({log:[[0,a,now+10*MIN]]}).ok,false)
 assert.equal(run({log:[[3,a,a+MIN]]}).ok,false)
 assert.equal(run({log:[[0,a,a+MIN]],growth:{kills:5,killGiven:5}}).ok,false)
 assert.equal(run({schemaVersion:99}).ok,false)
 assert.match(run({log:[[0,a,now+10*MIN]]}).error,/晚于当前时间/)
 assert.equal(run({log:[[0,a,a+MIN]]}).ok,true)
})

test('未知鱼种原样保留并可再次导出：导入不再拒绝，只给警告',()=>{
 const a=at(2026,3,17,9,0),now=a+120*MIN
 const raw=JSON.stringify({mode:0,start:null,elapsed:0,log:[[0,a,a+MIN]],growth:{fish:{'不存在的鱼':2}}})
 const r=ledger.normalizeSave(raw,now)
 assert.equal(r.ok,true)
 assert.ok(r.warnings.some(w=>w.code==='unknown-fish'))
 assert.equal(r.state.growth.fish['不存在的鱼'].n,2)
 const again=ledger.normalizeSave(JSON.stringify(r.state),now)
 assert.equal(again.ok,true)
 assert.equal(again.state.growth.fish['不存在的鱼'].n,2)
})

test('读取本机存档时同样的问题只给警告，不把旧档挡在门外',()=>{
 const a=at(2026,3,17,9,0),now=a+120*MIN
 const raw=JSON.stringify({mode:0,start:null,elapsed:0,log:[[0,a,a+MIN]],
  growth:{kills:5,killGiven:5,fish:{'不存在的鱼':2}}})
 const r=ledger.normalizeSave(raw,now,{strict:false})
 assert.equal(r.ok,true)
 assert.ok(r.warnings.some(w=>w.code==='unknown-fish'))
 assert.ok(r.warnings.some(w=>w.code==='cursor-ahead'))
 assert.equal(r.state.growth.fish['不存在的鱼'].n,2)
})

test('异常只提示不修改：时间倒退、记录重叠、连续专注超过 10 小时；长休息不算异常',()=>{
 const a=at(2026,3,17,9,0)
 const long=mk([[0,a,a+11*HOUR]])
 assert.ok(ledger.detectAnomalies(long,a+11*HOUR).some(w=>w.code==='long-work'))
 const rest=mk([[1,a,a+20*HOUR]])
 assert.equal(ledger.detectAnomalies(rest,a+20*HOUR).length,0)
 const back=mk([[0,a,a+30*MIN]]),before=JSON.stringify(back)
 assert.ok(ledger.detectAnomalies(back,a+10*MIN).some(w=>w.code==='clock-back'))
 assert.equal(JSON.stringify(back),before)
 const over=mk([[0,a,a+30*MIN],[0,a+20*MIN,a+40*MIN]])
 assert.ok(ledger.detectAnomalies(over,a+40*MIN).some(w=>w.code==='overlap'))
})

test('系统日期被改到过去：提示时间倒退，且不产生负时长',()=>{
 const a=at(2026,3,17,9,0),s=mk([[0,a,a+30*MIN]])
 s.mode=0;s.start=a+30*MIN
 const now=a+10*MIN
 assert.ok(ledger.detectAnomalies(s,now).some(w=>w.code==='clock-back'))
 assert.ok(ledger.segmentsAt(s,now).every(([,x,y])=>y>=x))
})

test('补记预览只给差异，不改存档，手动记录不发任何奖励',()=>{
 const a=at(2026,3,17,9,0),s=mk([[0,a,a+10*MIN]]),before=JSON.stringify(s)
 const p=ledger.previewBackfill(s,[2,a+20*MIN,a+50*MIN],a+60*MIN)
 assert.equal(p.ok,true)
 assert.deepEqual(p.delta.totalMs,[0,0,30*MIN])
 assert.deepEqual(p.rewards,{kills:0,catches:0,marks:0})
 assert.equal(JSON.stringify(s),before)
 assert.equal(ledger.previewBackfill(s,[2,a+50*MIN,a+20*MIN],a+60*MIN).ok,false)
})

test('摘要字段齐全，单位为毫秒，事件 id 唯一',()=>{
 const a=at(2026,3,17,9,0),now=a+60*MIN
 const s=settle(mk([[0,a,a+30*MIN],[2,a+30*MIN,a+60*MIN]]),now).state
 const sum=ledger.summary(s,now)
 for(const k of ['todayMs','totalMs','nextRewardMs','levels','collection','events','warnings'])
  assert.ok(k in sum,k)
 assert.equal(sum.todayMs.length,3);assert.equal(sum.totalMs.length,3)
 assert.deepEqual(sum.totalMs,[30*MIN,0,30*MIN])
 assert.equal(sum.nextRewardMs.kill,20*MIN)
 assert.equal(sum.nextRewardMs.catch,30*MIN)
 assert.ok(sum.events.length>0)
 for(const e of sum.events)for(const k of ['id','kind','occurredAt','mode','payload','source'])assert.ok(k in e,k)
 assert.equal(new Set(sum.events.map(e=>e.id)).size,sum.events.length)
})

test('五片水域各自权重合计 1，原湖 8 种，保留 16 个成就 id',()=>{
 assert.equal(ledger.KINDS.length,24)
 assert.equal(new Set(ledger.KINDS.map(k=>k[0])).size,24)
 assert.deepEqual(ledger.LAKES.map(l=>l.fish.length),[8,4,4,4,4])
 for(const lake of ledger.LAKES)assert.equal(Math.round(lake.fish.reduce((s,k)=>s+k[2],0)*1000)/1000,1)
 assert.deepEqual(ledger.ACHS.map(a=>a.id).sort(),
  ['arm100','arm10000','armAll','armFirst','armSet','armThree','day8','elite1','first','fish1','fish4','fish8','focus3','homeAll','homeFirst','homeMax','homePal','homeReef','island5','marathon','rest3','slime10','slime100','slime50','streak3','streak7','triple'])
 assert.equal(ledger.NEED(2),60);assert.equal(ledger.NEED(3),180)
})

test('各湖鱼池互斥、全鱼种可达，旧档默认暮光，导入时保留湖泊和已得记录',()=>{
 const a=at(2026,3,17,9,0),now=a+30*MIN,s=mk([[2,a,now]])
 delete s.lake
 assert.equal(ledger.normalizeSave(s,now).state.lake,'dusk')
 for(const lake of ledger.LAKES){
  s.lake=lake.id
  let lower=0
  for(const [name,art,p] of lake.fish){
   const {state,result}=settle(s,now,()=>lower+p/2)
   assert.equal(result.species[0].name,name)
   assert.equal(result.species[0].art,art)
   assert.equal(state.growth.events[0].payload.lake,lake.id)
   const saved=ledger.normalizeSave(JSON.stringify(state),now)
   assert(saved.ok);assert.equal(saved.state.lake,lake.id)
   assert.deepEqual(saved.warnings,[])
   assert.equal(saved.state.growth.fish[name].n,1)
   assert.equal(settle(saved.state,now).result.catches,0)
   lower+=p
  }
 }
})

test('温泉印记跨零点：23:50 睡到次日 07:50 共 16 枚，前一天记 10 分钟，全部归属次日',()=>{
 const start=ledger.localMidnight(at(2026,3,17,12,0))+23*HOUR+50*MIN
 const mid=ledger.nextMidnight(start),end=mid+7*HOUR+50*MIN
 const s=mk([[1,start,end]])
 const days=ledger.splitByLocalDay(ledger.segmentsAt(s,end))
 assert.equal(days.get(ledger.dayKeyOf(start)).ms[1],10*MIN)
 assert.equal(days.get(ledger.dayKeyOf(end)).ms[1],7*HOUR+50*MIN)
 const g=ledger.markGrants(ledger.segmentsAt(s,end))
 assert.equal(g.length,16)
 assert.equal(g[0].at,mid+20*MIN)
 assert.ok(g.every(o=>o.day===ledger.dayKeyOf(end)))
})

test('温泉印记封顶：每自然日最多 16 枚，封顶后的分钟不积攒，次日零点从零重新计',()=>{
 const a=at(2026,3,17,6,0),now=a+21*HOUR
 const s=mk([[1,a-2*MIN,a+8*HOUR-MIN],[1,a+8*HOUR,a+16*HOUR],[1,a+16*HOUR+MIN,now]])
 const g=ledger.markGrants(ledger.segmentsAt(s,now))
 const per={}
 g.forEach(o=>{per[o.day]=(per[o.day]||0)+1})
 assert.equal(per[ledger.dayKeyOf(a)],16)
 assert.equal(per[ledger.dayKeyOf(now)],6)
 assert.equal(g[16].at,ledger.nextMidnight(a+10*HOUR)+30*MIN)
 const sum=ledger.summary(s,now)
 assert.equal(sum.marks.total,22);assert.equal(sum.marks.cap,16)
 assert.equal(sum.marks.today,6)
 assert.equal(sum.totalMs[1],21*HOUR)
})

test('温泉印记重复结算与离线恢复：序号不大于游标就跳过，离线补算与在线累计一致',()=>{
 const a=at(2026,3,17,9,0),now=a+95*MIN
 const s=mk([[1,a,now]])
 const {events}=ledger.buildEvents(s,now)
 const r1=ledger.applyDue(s,events,now)
 assert.equal(r1.result.marks,3)
 const r2=ledger.applyDue(r1.state,events,now)
 assert.equal(r2.result.marks,0);assert.equal(r2.result.changed,false)
 assert.equal(r2.state.growth.marks,3);assert.equal(r2.state.growth.markGiven,3)
 const offline=settle(mk([[1,a,now]]),now+5*HOUR).state
 let online=mk([]);online.mode=1;online.start=a
 for(let t=a+5*MIN;t<=now;t+=5*MIN)online=settle(online,t).state
 online=settle(online,now).state
 assert.equal(offline.growth.marks,3)
 assert.equal(rewardKey(offline),rewardKey(online))
})

test('验收：真实专注 24 分钟 + 手动补记 1 分钟，统计 25 分钟而讨伐仍为 0；再真实专注 1 分钟才得第 1 次',()=>{
 const a=at(2026,3,17,9,0),now=a+60*MIN
 const s=mk([[0,a,a+24*MIN]])
 const r=ledger.applyBackfill(s,[0,a+30*MIN,a+31*MIN,'manual'],now)
 assert.equal(r.ok,true)
 assert.deepEqual(r.rewards,{kills:0,catches:0,marks:0})
 assert.equal(ledger.summary(r.state,now).totalMs[0],25*MIN)
 assert.equal(settle(r.state,now).result.kills,0)
 assert.equal(ledger.computeDue(r.state,now).earned.kills,0)
 const more={...r.state,log:[...r.state.log,[0,a+40*MIN,a+41*MIN,'timer']]}
 assert.equal(ledger.summary(more,now).totalMs[0],26*MIN)
 assert.equal(settle(more,now).result.kills,1)
})

test('手动记录不影响等级、成就、连续记录与任何奖励进度',()=>{
 const a=at(2026,3,17,9,0),now=a+120*MIN
 const s=mk([[0,a,a+24*MIN]]),before=ledger.summary(s,now)
 const r=ledger.applyBackfill(s,[2,a+30*MIN,a+90*MIN,'manual'],now)
 const after=ledger.summary(r.state,now)
 assert.deepEqual(after.levels.minutes,before.levels.minutes)
 assert.deepEqual(after.levels.lines,before.levels.lines)
 assert.equal(after.levels.streak,before.levels.streak)
 assert.equal(after.collection.kills,before.collection.kills)
 assert.equal(after.marks.total,before.marks.total)
 assert.equal(after.achievements.filter(x=>x.earned).length,before.achievements.filter(x=>x.earned).length)
 assert.equal(settle(r.state,now).result.changed,false)
})

test('补记撤销：只允许删手动记录，真实计时与已领奖记录保持只读',()=>{
 const a=at(2026,3,17,9,0),now=a+60*MIN
 const s=mk([[0,a,a+10*MIN]]),before=JSON.stringify(s)
 const r=ledger.applyBackfill(s,[2,a+20*MIN,a+50*MIN,'manual'],now)
 assert.equal(r.ok,true);assert.equal(r.state.log.length,2)
 const entry=r.state.log.find(e=>e[3]==='manual')
 const del=ledger.removeManual(r.state,entry)
 assert.equal(del.ok,true);assert.equal(del.state.log.length,1)
 assert.equal(del.state.log[0][3],'timer')
 assert.equal(ledger.removeManual(del.state,[0,a,a+10*MIN,'timer']).ok,false)
 assert.equal(ledger.removeManual(del.state,[0,a,a+10*MIN]).ok,false)
 assert.equal(JSON.stringify(s),before)
})

test('成就时刻：能从记录还原时 occurredAt 取达成那一刻，settledAt 保留写入时间；旧档不猜日期',()=>{
 const a=at(2026,3,17,23,20),now=ledger.nextMidnight(a)+9*HOUR
 const r=settle(mk([[0,a,a+25*MIN]]),now)
 assert.deepEqual(r.state.growth.ach.first,{occurredAt:a+25*MIN,settledAt:now})
 assert.equal(r.result.achieved[0].occurredAt,a+25*MIN)
 assert.equal(r.result.achieved[0].settledAt,now)
 const old=ledger.normalizeSave(JSON.stringify({mode:0,start:null,elapsed:0,log:[],growth:{ach:{first:a}}}),now,{strict:false})
 assert.deepEqual(old.state.growth.ach.first,{occurredAt:a,settledAt:a})
})

test('鱼类结果标签：一条鱼一个事件一个标签；旧档缺体长时下一条只作首个样本，追平纪录算重复',()=>{
 const a=at(2026,3,17,9,0),now=a+150*MIN
 const rng=(domain,seq)=>domain==='catch'?.01:domain==='size'?seq/10:0
 const fresh=settle(mk([[2,a,now]]),now,rng)
 assert.deepEqual(fresh.result.species.map(x=>x.tag),['first','record','record','record','record'])
 assert.equal(fresh.state.growth.fish['星辉鱼'].first,a+30*MIN)
 assert.equal(fresh.state.growth.fish['星辉鱼'].max,30)
 const legacy=settle(mk([[2,a,now]],{fish:{'星辉鱼':{n:1,first:a,max:0}}}),now,rng)
 assert.deepEqual(legacy.result.species.map(x=>x.tag),['repeat','record','record','record','record'])
 assert.equal(legacy.state.growth.fish['星辉鱼'].first,a)
 const tie=settle(mk([[2,a,now]],{fish:{'星辉鱼':{n:1,first:a,max:30}}}),now,rng)
 assert.equal(tie.result.species[0].tag,'repeat')
 assert.equal(fresh.result.events.length,5)
 for(const e of fresh.result.events)assert.ok(['first','record','repeat'].includes(e.payload.tag))
})

test('8 小时目标完成度：每项最多贡献 480 分钟，按毫秒算后保留一位小数；未记录按并集算',()=>{
 assert.deepEqual(ledger.goalOf([12*HOUR,4*HOUR,8*HOUR]).capped,[8*HOUR,4*HOUR,8*HOUR])
 assert.equal(Math.round(ledger.goalOf([12*HOUR,4*HOUR,8*HOUR]).score*10)/10,83.3)
 assert.equal(Math.round(ledger.goalOf([8*HOUR,0,0]).score*10)/10,33.3)
 assert.equal(Math.round(ledger.goalOf([8*HOUR/3,8*HOUR/3,8*HOUR/3]).score*10)/10,33.3)
 const a=at(2026,3,17,9,0)
 assert.equal(ledger.unrecorded([[0,a,a+30*MIN]],a,a+2*HOUR),90*MIN)
 assert.equal(ledger.unrecorded([[0,a,a+30*MIN],[0,a+20*MIN,a+40*MIN]],a,a+2*HOUR),80*MIN)
})

test('讨伐图鉴：首次讨伐日期能从记录还原，记录撑不住时为 0（界面显示未记录）',()=>{
 const a=at(2026,3,17,9,0),now=a+60*MIN
 const C=ledger.summary(settle(mk([[0,a,now]]),now).state,now).collection
 assert.equal(C.kills,2);assert.equal(C.elite,0)
 assert.equal(C.firstKillAt,a+25*MIN)
 assert.equal(ledger.summary(mk([[0,a,a+MIN]],{kills:5,killGiven:5,elite:2}),now).collection.firstKillAt,0)
})


test('三场景真实毫秒合计恰好达到升级阈值，避免分项换算误差',()=>{
 const a=at(2026,3,17,9),b=a+280771,c=b+1301337,end=a+ledger.NEED(2)*MIN
 const s=mk([[0,a,b],[1,b,c],[2,c,end]])
 assert.equal(ledger.summary(s,end-1).levels.total,1)
 assert.equal(ledger.summary(s,end).levels.total,2)
})

test('单段跨三天：延迟结算取第三天零点，含欧美夏令时切换、重载与重放',()=>{
 // 中间一天分别覆盖纽约、柏林的春季跳时和秋季回拨。
 for(const [month,day] of [[3,8],[3,29],[10,25],[11,1]]){
  const a=at(2026,month,day-1,23),third=at(2026,month,day+1),now=at(2026,month,day+1,12)
  const s=mk([[1,a,third+HOUR]])
  const r=settle(s,now),expected={occurredAt:third,settledAt:now}
  assert.deepEqual(r.state.growth.ach.streak3,expected)
  const loaded=ledger.normalizeSave(JSON.stringify(r.state),now)
  assert(loaded.ok)
  const again=settle(loaded.state,now+HOUR)
  assert.deepEqual(again.state.growth.ach.streak3,expected)
  assert.equal(again.result.changed,false)
  assert.equal(rewardKey(again.state),rewardKey(r.state))
  const old={occurredAt:now-MIN,settledAt:now}
  const saved=mk(s.log,{ach:{streak3:{...old}}})
  assert.deepEqual(settle(saved,now+HOUR).state.growth.ach.streak3,old)
 }
})

test('连续日只认真实正时长，第三天有间隔取首段起点，七天计时可跨日',()=>{
 const a=at(2026,3,7,23),third=at(2026,3,9),seven=at(2026,3,13)
 const s=mk([[1,a,third]])
 s.log.push([0,third,third+HOUR,'manual'])
 assert.equal(settle(s,third+HOUR).state.growth.ach.streak3,undefined)
 s.mode=1;s.start=third+2*HOUR
 const r=settle(s,seven+HOUR)
 assert.equal(r.state.growth.ach.streak3.occurredAt,s.start)
 assert.equal(r.state.growth.ach.streak7.occurredAt,seven)
})

test('连续记录成就按历史最长连续天数：断了一天之后才结算，也照样发，达成时刻不变',()=>{
 const d1=at(2026,3,2,9),d3=at(2026,3,4,9),later=at(2026,3,6,12)
 const s=mk([[0,d1,d1+HOUR],[1,ledger.shiftDay(d1,1),ledger.shiftDay(d1,1)+HOUR],[2,d3,d3+HOUR]])
 const live=settle(s,d3+HOUR),late=settle(s,later)
 assert.equal(ledger.stats(s,later).streak,0)
 assert.equal(ledger.stats(s,later).bestStreak,3)
 assert.deepEqual(late.state.growth.ach.streak3,{occurredAt:d3,settledAt:later})
 assert.equal(live.state.growth.ach.streak3.occurredAt,late.state.growth.ach.streak3.occurredAt)
 assert.equal(late.state.growth.ach.streak7,undefined)
})

test('周起点：本地周一零点，周日归上一周，跨年与夏令时不错位',()=>{
 const mon=at(2026,3,16),sun=ledger.shiftDay(mon,6)
 assert.equal(ledger.weekStartOf(mon),mon)
 assert.equal(ledger.weekStartOf(mon+12*HOUR),mon)
 assert.equal(ledger.weekStartOf(sun+23*HOUR),mon)
 assert.equal(ledger.weekStartOf(ledger.nextMidnight(sun)),ledger.shiftDay(mon,7))
 assert.equal(ledger.weekStartOf(mon-1),ledger.shiftDay(mon,-7))
 assert.equal(ledger.weekEndOf(sun+23*HOUR),ledger.nextMidnight(sun))
 assert.equal(ledger.weekStartOf(at(2027,1,1,12)),at(2026,12,28))
})

test('验收：周日 23:50 至周一 00:20 的工作分属两周，上周 10 分钟、本周 20 分钟',()=>{
 const sun=at(2026,3,15,23,50),mon=ledger.nextMidnight(sun),now=mon+20*MIN
 const s=mk([[0,sun,now]])
 const prev=ledger.weekStats(s,ledger.shiftDay(mon,-7),now)
 const cur=ledger.weekStats(s,mon,now)
 assert.equal(prev.start,ledger.shiftDay(mon,-7));assert.equal(prev.end,mon)
 assert.equal(prev.totalMs[0],10*MIN);assert.equal(prev.days[6].ms[0],10*MIN)
 assert.equal(prev.cutoff,prev.end);assert.equal(prev.isCurrent,false)
 assert.equal(cur.totalMs[0],20*MIN);assert.equal(cur.days[0].ms[0],20*MIN)
 assert.equal(cur.cutoff,now);assert.equal(cur.isCurrent,true);assert.equal(cur.isFuture,false)
 assert.deepEqual(cur.days.map(d=>d.future),[false,true,true,true,true,true,true])
 assert.equal(cur.days[1].unrecordedMs,0)
})

test('验收：周一 01:00 查询本周工作 20、休息 10、自由 0、未记录 30 分钟；撤销补记后未记录回到 40 分钟且奖励不变',()=>{
 const mon=at(2026,3,16),now=mon+60*MIN
 const s=mk([[0,mon-10*MIN,mon+20*MIN]])
 const added=ledger.applyBackfill(s,[1,mon+30*MIN,mon+40*MIN,'manual'],now)
 assert.equal(added.ok,true)
 const w=ledger.weekStats(added.state,mon,now)
 assert.deepEqual(w.totalMs,[20*MIN,10*MIN,0])
 assert.equal(w.manualMs,10*MIN)
 assert.equal(w.unrecordedMs,30*MIN)
 assert.equal(w.cutoff,now)
 const entry=added.state.log.find(e=>e[3]==='manual')
 const undone=ledger.removeManual(added.state,entry)
 assert.equal(undone.ok,true)
 const w2=ledger.weekStats(undone.state,mon,now)
 assert.deepEqual(w2.totalMs,[20*MIN,0,0])
 assert.equal(w2.manualMs,0)
 assert.equal(w2.unrecordedMs,40*MIN)
 assert.deepEqual(ledger.computeDue(added.state,now).earned,ledger.computeDue(undone.state,now).earned)
 const ra=settle(added.state,now).result,ru=settle(undone.state,now).result
 assert.equal(ra.kills,ru.kills);assert.equal(ra.catches,ru.catches);assert.equal(ra.marks,ru.marks)
 assert.deepEqual(ra.events.map(e=>e.id),ru.events.map(e=>e.id))
})

test('周统计边界：空周、过去周、正好零点、未来日不算空白、未暂停只算到现在',()=>{
 const mon=at(2026,3,16),now=ledger.shiftDay(mon,3)+5*HOUR
 const empty=ledger.weekStats(mk([]),mon,now)
 assert.equal(empty.totalMs.reduce((a,b)=>a+b,0),0)
 assert.equal(empty.unrecordedMs,now-mon)
 assert.deepEqual(empty.days.map(d=>d.future),[false,false,false,false,true,true,true])
 assert.equal(empty.days[3].unrecordedMs,5*HOUR)
 assert.equal(empty.days[4].unrecordedMs,0)
 assert.ok(empty.days.every(d=>d.recorded===false))
 const zero=ledger.weekStats(mk([]),mon,mon)
 assert.equal(zero.cutoff,mon);assert.equal(zero.unrecordedMs,0);assert.equal(zero.isCurrent,true)
 const running=mk([]);running.mode=0;running.start=mon
 const live=ledger.weekStats(running,mon,mon+20*MIN)
 assert.equal(live.totalMs[0],20*MIN);assert.equal(live.cutoff,mon+20*MIN)
 const past=ledger.weekStats(mk([]),ledger.shiftDay(mon,-7),now)
 assert.equal(past.cutoff,past.end);assert.equal(past.unrecordedMs,past.end-past.start)
 assert.equal(past.isCurrent,false);assert.equal(past.isFuture,false)
 const ahead=ledger.weekStats(mk([]),ledger.shiftDay(mon,7),now)
 assert.equal(ahead.cutoff,ahead.start);assert.equal(ahead.unrecordedMs,0);assert.equal(ahead.isFuture,true)
})

test('周统计跨年：2026-12-28 至 2027-01-04 整周计入，七天键正确且毫秒不丢',()=>{
 const start=at(2026,12,28),end=ledger.shiftDay(start,7)
 const w=ledger.weekStats(mk([[1,start,end]]),start,end)
 assert.equal(w.start,start);assert.equal(w.end,end)
 assert.deepEqual(w.days.map(d=>d.key),
  ['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'])
 assert.equal(w.totalMs[1],end-start)
 assert.equal(w.unrecordedMs,0)
})

test('周统计跨夏令时：完整自然周可为 167、168 或 169 小时，七天合计与周长一致',()=>{
 for(const [m,d] of [[3,2],[3,23],[10,19],[10,26],[11,2]]){
  const start=ledger.weekStartOf(at(2026,m,d,12)),end=ledger.shiftDay(start,7),len=end-start
  assert.ok([167*HOUR,168*HOUR,169*HOUR].includes(len),'周长 '+len/HOUR+' 小时')
  const w=ledger.weekStats(mk([[0,start,end]]),start,end)
  assert.equal(w.days.length,7)
  assert.equal(w.totalMs[0],len)
  assert.equal(w.unrecordedMs,0)
  let span=0
  for(let i=0;i<7;i++){const a=ledger.shiftDay(start,i);span+=ledger.nextMidnight(a)-a}
  assert.equal(span,len)
 }
})

test('周统计不套用每日 8 小时计分上限：实际时长如实汇总',()=>{
 const mon=at(2026,3,16),now=mon+13*HOUR
 const w=ledger.weekStats(mk([[0,mon,mon+12*HOUR]]),mon,now)
 assert.equal(w.totalMs[0],12*HOUR)
 assert.equal(w.days[0].ms[0],12*HOUR)
 assert.equal(ledger.goalOf(w.totalMs).capped[0],8*HOUR)
})

test('周统计只读：查询不修改状态、不结算，重复查询结果一致',()=>{
 const mon=at(2026,3,16),now=mon+5*HOUR
 const s=settle(mk([[0,mon-10*MIN,mon+20*MIN],[2,mon+30*MIN,mon+90*MIN]]),mon+90*MIN).state
 const before=JSON.stringify(s)
 const a=ledger.weekStats(s,mon,now),b=ledger.weekStats(s,mon,now)
 assert.equal(JSON.stringify(s),before)
 assert.deepEqual(a,b)
 assert.equal(a.days.length,7)
 assert.equal(a.totalMs[2],60*MIN)
 assert.equal(a.manualMs,0)
})

test('验收：超过 60 条后续事件后，最早发现离开最近列表，回看该周仍能找到它',()=>{
 const mon=at(2026,3,16),later=ledger.shiftDay(mon,7),end=later+40*HOUR+3*MIN
 const rng=domain=>domain==='catch'?.01:domain==='size'?.5:0
 const s=mk([[2,mon,mon+30*MIN],...sessions(2,end,40*HOUR)])
 const r=settle(s,end,rng)
 const name=r.result.species[0].name,firstAt=r.state.growth.fish[name].first
 assert.equal(r.state.growth.catches,81)
 assert.equal(r.state.growth.events.length,ledger.MAX_EVENTS)
 assert.ok(r.state.growth.events.every(e=>e.occurredAt>firstAt),'最早那条应已离开最近列表')
 assert.equal(firstAt,mon+30*MIN)
 const w1=ledger.weekCollection(r.state,mon,end)
 assert.deepEqual(w1.species,[{name,known:true,at:firstAt}])
 const w2=ledger.weekCollection(r.state,later,end)
 assert.deepEqual(w2.species,[],'同种多次捕获不算新种')
 assert.ok(w2.achievements.every(a=>a.at>=later&&a.at<ledger.shiftDay(later,7)),'成就按 occurredAt 归本周')
})

test('周收集物：旧档有数量缺首次日期时，再次捕获不冒充首次发现，标为日期未记录',()=>{
 const mon=at(2026,3,16),now=mon+90*MIN
 const rng=domain=>domain==='catch'?.01:domain==='size'?.5:0
 const s=mk([[2,mon,now]],{fish:{'星辉鱼':{n:3,first:0,max:0}}})
 const r=settle(s,now,rng)
 assert.deepEqual(r.result.species.map(x=>x.tag),['repeat','repeat','repeat'])
 assert.equal(r.state.growth.fish['星辉鱼'].first,0,'不应把新捕获时刻补成首次日期')
 const w=ledger.weekCollection(r.state,mon,now)
 assert.deepEqual(w.species,[])
 assert.deepEqual(w.undated,[{name:'星辉鱼',known:true}])
})

test('周收集物：跨周补结算按 occurredAt 归周，周日达成周一结算仍属上周',()=>{
 const sun=at(2026,3,15,23,0),mon=ledger.nextMidnight(sun),now=mon+9*HOUR
 const r=settle(mk([[0,sun,sun+25*MIN],[2,sun+25*MIN,sun+55*MIN]]),now)
 assert.deepEqual(r.state.growth.ach.first,{occurredAt:sun+25*MIN,settledAt:now})
 assert.deepEqual(r.state.growth.ach.fish1,{occurredAt:sun+55*MIN,settledAt:now})
 const last=ledger.weekCollection(r.state,ledger.shiftDay(mon,-7),now)
 const cur=ledger.weekCollection(r.state,mon,now)
 assert.deepEqual(last.achievements.map(a=>a.id),['first','fish1'])
 assert.equal(last.achievements[0].at,sun+25*MIN)
 assert.equal(last.achievements[1].at,sun+55*MIN)
 assert.ok(last.achievements.every(a=>a.at>=last.start&&a.at<last.end))
 assert.ok(last.achievements.every(a=>a.settledAt===now),'结算时刻是周一，归属仍按 occurredAt')
 assert.deepEqual(cur.achievements,[])
 assert.deepEqual(last.species.map(x=>x.name),r.result.species.map(x=>x.name))
 assert.deepEqual(cur.species,[])
})

test('周收集物：未知鱼种照常计入首次发现并标注未知，不改已知图鉴分母',()=>{
 const mon=at(2026,3,16),now=mon+30*MIN
 const s=mk([[2,mon,now]],{fish:{'不存在的鱼':{n:2,first:mon+5*MIN,max:20}}})
 const w=ledger.weekCollection(s,mon,now)
 assert.deepEqual(w.species,[{name:'不存在的鱼',known:false,at:mon+5*MIN}])
 const sum=ledger.summary(s,now)
 assert.equal(sum.collection.kinds.length,24)
 assert.equal(sum.collection.discovered,0)
})

test('周收集物只读且稳定：重复查看与重复导入结果一致，不新增奖励',()=>{
 const mon=at(2026,3,16),now=mon+90*MIN
 const s=settle(mk([[2,mon,now]]),now).state
 const before=JSON.stringify(s)
 const a=ledger.weekCollection(s,mon,now),b=ledger.weekCollection(s,mon,now)
 assert.equal(JSON.stringify(s),before)
 assert.deepEqual(a,b)
 const again=ledger.normalizeSave(JSON.stringify(s),now)
 assert.equal(again.ok,true)
 assert.deepEqual(ledger.weekCollection(again.state,mon,now),a)
 assert.equal(settle(again.state,now).result.changed,false)
})

test('提醒规则：29:59.999 不触发，30:00 恰好触发一次，继续到 60:00 不重复',()=>{
 const a=at(2026,3,17,9,0),s=mk([]);s.mode=0;s.start=a
 const p={...ledger.remindBlank(),enabled:true,minutes:30}
 const env={hidden:false,conflict:false,watchedFrom:a}
 const early=ledger.reminderDue(s,a+30*MIN-1,p,env)
 assert.equal(early.due,false);assert.equal(early.reason,'pending')
 const hit=ledger.reminderDue(s,a+30*MIN,p,env)
 assert.equal(hit.due,true);assert.equal(hit.dueAt,a+30*MIN);assert.equal(hit.segmentStart,a)
 const claimed=ledger.reminderClaim(p,a)
 assert.equal(claimed.ok,true)
 const later=ledger.reminderDue(s,a+60*MIN,claimed.prefs,env)
 assert.equal(later.due,false);assert.equal(later.reason,'fired')
 assert.equal(ledger.reminderClaim(claimed.prefs,a).ok,false)
})

test('提醒规则：只认当前连续真实工作段，20 分钟暂停再 10 分钟不触发，大钟累计与手动补记都不算',()=>{
 const a=at(2026,3,17,9,0),b=a+25*MIN
 const s=mk([[0,a,a+20*MIN]]);s.mode=0;s.start=a
 const p={...ledger.remindBlank(),enabled:true,minutes:30}
 const env={hidden:false,conflict:false,watchedFrom:a}
 assert.equal(ledger.reminderDue(s,a+20*MIN,p,env).reason,'pending')
 assert.equal(ledger.reminderDue({...s,start:null},a+21*MIN,p,env).reason,'idle')
 const resumed={...s,start:b}
 assert.equal(ledger.reminderDue(resumed,b+10*MIN,p,env).reason,'pending')
 assert.equal(ledger.reminderDue({...resumed,elapsed:5*HOUR},b+10*MIN,p,env).reason,'pending')
 const manual={...resumed,log:[...resumed.log,[0,b+2*MIN,b+8*MIN,'manual']]}
 assert.equal(ledger.reminderDue(manual,b+10*MIN,p,env).reason,'pending')
 assert.equal(ledger.reminderDue({...resumed,mode:1},b+40*MIN,p,env).reason,'idle')
 assert.equal(ledger.reminderDue(resumed,b+30*MIN,p,env).due,true)
})

test('提醒规则：关闭、只读冲突、隐藏页面与本地夜间都不打扰',()=>{
 const a=at(2026,3,17,9,0),s=mk([]);s.mode=0;s.start=a
 const on={...ledger.remindBlank(),enabled:true,minutes:30}
 const env={hidden:false,conflict:false,watchedFrom:a}
 assert.equal(ledger.reminderDue(s,a+40*MIN,on,env).due,true)
 assert.equal(ledger.reminderDue(s,a+40*MIN,{...on,enabled:false},env).reason,'off')
 assert.equal(ledger.reminderDue(s,a+40*MIN,on,{...env,conflict:true}).reason,'conflict')
 assert.equal(ledger.reminderDue(s,a+40*MIN,on,{...env,hidden:true}).reason,'hidden')
 const night=at(2026,3,17,23,30),sn=mk([]);sn.mode=0;sn.start=night
 assert.equal(ledger.reminderDue(sn,night+40*MIN,on,{...env,watchedFrom:night}).reason,'night')
 const dawn=at(2026,3,17,6,30),sd=mk([]);sd.mode=0;sd.start=dawn
 assert.equal(ledger.reminderDue(sd,dawn+20*MIN,on,{...env,watchedFrom:dawn}).reason,'night')
})

test('提醒规则：隐藏期间或关闭页面后过期的提醒不补发，恢复前台、刷新与重复轮询都不重复',()=>{
 const a=at(2026,3,17,9,0),s=mk([]);s.mode=0;s.start=a
 const on={...ledger.remindBlank(),enabled:true,minutes:30}
 assert.equal(ledger.reminderDue(s,a+40*MIN,on,{hidden:true,conflict:false,watchedFrom:a}).reason,'hidden')
 const back=ledger.reminderDue(s,a+41*MIN,on,{hidden:false,conflict:false,watchedFrom:a+41*MIN})
 assert.equal(back.due,false);assert.equal(back.reason,'expired')
 assert.equal(ledger.reminderDue(s,a+120*MIN,on,{hidden:false,conflict:false,watchedFrom:a+120*MIN}).reason,'expired')
 const env={hidden:false,conflict:false,watchedFrom:a}
 assert.equal(ledger.reminderDue(s,a+40*MIN,on,env).due,true)
 assert.deepEqual(ledger.reminderDue(s,a+40*MIN,on,env),ledger.reminderDue(s,a+40*MIN,on,env))
 const claimed=ledger.reminderClaim(on,a).prefs
 assert.equal(ledger.reminderDue(s,a+40*MIN,claimed,{hidden:false,conflict:false,watchedFrom:a+40*MIN}).reason,'fired')
})

test('提醒规则：时钟回拨不触发，也不消耗本段的提醒机会',()=>{
 const a=at(2026,3,17,9,0),s=mk([]);s.mode=0;s.start=a
 const on={...ledger.remindBlank(),enabled:true,minutes:30}
 const back=ledger.reminderDue(s,a-10*MIN,on,{hidden:false,conflict:false,watchedFrom:a-10*MIN})
 assert.equal(back.due,false);assert.equal(back.reason,'rollback')
 assert.equal(ledger.reminderDue(s,a+30*MIN,on,{hidden:false,conflict:false,watchedFrom:a}).due,true)
})

test('提醒规则：多标签页共用同一条已提示记录，第二个标签页不会再提示',()=>{
 const a=at(2026,3,17,9,0),s=mk([]);s.mode=0;s.start=a
 const on={...ledger.remindBlank(),enabled:true,minutes:30}
 const env={hidden:false,conflict:false,watchedFrom:a}
 assert.equal(ledger.reminderDue(s,a+30*MIN,on,env).due,true)
 const first=ledger.reminderClaim(on,a)
 assert.equal(first.ok,true)
 assert.equal(ledger.reminderDue(s,a+30*MIN,first.prefs,env).reason,'fired')
 assert.equal(ledger.reminderClaim(first.prefs,a).ok,false)
 const next={...s,start:a+60*MIN}
 assert.equal(ledger.reminderDue(next,a+90*MIN,first.prefs,{hidden:false,conflict:false,watchedFrom:a+60*MIN}).due,true)
})

test('提醒偏好：默认关闭，首次使用与旧档都静默；分钟数必须是有效整数',()=>{
 const p=ledger.remindBlank()
 assert.deepEqual(p,{enabled:false,minutes:30,firedFor:null,sound:false})
 assert.deepEqual(ledger.normalizeRemind(null),{ok:true,value:p})
 assert.deepEqual(ledger.normalizeRemind({}),{ok:true,value:p})
 assert.equal(ledger.normalizeRemind({enabled:true,minutes:0}).ok,false)
 assert.equal(ledger.normalizeRemind({enabled:true,minutes:500}).ok,false)
 assert.equal(ledger.normalizeRemind({enabled:true,minutes:12.5}).ok,false)
 assert.equal(ledger.normalizeRemind({enabled:'yes',minutes:30}).ok,false)
 assert.equal(ledger.normalizeRemind({enabled:true,minutes:45,firedFor:'x'}).ok,false)
 assert.deepEqual(ledger.normalizeRemind({enabled:true,minutes:45,firedFor:123}),
  {ok:true,value:{enabled:true,minutes:45,firedFor:123,sound:false}})
})

test('提醒声音：默认无声，只接受布尔值；声音受总开关约束，夜间、隐藏、冲突与关闭时都不播放',()=>{
 assert.equal(ledger.remindBlank().sound,false)
 assert.equal(ledger.normalizeRemind({enabled:true,minutes:30,sound:'yes'}).ok,false)
 assert.equal(ledger.normalizeRemind({enabled:true,minutes:30,sound:1}).ok,false)
 assert.deepEqual(ledger.normalizeRemind({enabled:true,minutes:30,sound:true}),
  {ok:true,value:{enabled:true,minutes:30,firedFor:null,sound:true}})
 // 声音不是独立触发源：总开关关着时，无论声音开关如何都不触发，也就没有声音。
 const a=at(2026,3,17,9,0),s=mk([]);s.mode=0;s.start=a
 const env={hidden:false,conflict:false,watchedFrom:a}
 for(const sound of [false,true])
  assert.equal(ledger.reminderDue(s,a+40*MIN,{...ledger.remindBlank(),enabled:false,sound},env).reason,'off')
 const loud={...ledger.remindBlank(),enabled:true,sound:true}
 assert.equal(ledger.reminderDue(s,a+40*MIN,loud,env).due,true)
 assert.equal(ledger.reminderDue(s,a+40*MIN,loud,{...env,conflict:true}).reason,'conflict')
 assert.equal(ledger.reminderDue(s,a+40*MIN,loud,{...env,hidden:true}).reason,'hidden')
 const night=at(2026,3,17,23,30),sn=mk([]);sn.mode=0;sn.start=night
 assert.equal(ledger.reminderDue(sn,night+40*MIN,loud,{...env,watchedFrom:night}).reason,'night')
 // 认领不会丢掉声音开关：同段认领后声音偏好原样保留，第二个标签页仍认不到。
 const claimed=ledger.reminderClaim(loud,a)
 assert.equal(claimed.ok,true);assert.equal(claimed.prefs.sound,true)
 assert.equal(ledger.reminderClaim(claimed.prefs,a).ok,false)
})

test('导出里的提醒偏好块：只摘出来、不写进存档；缺省、null 与无法识别时都不带偏好；已提示记录不跟着走',()=>{
 const a=at(2026,3,17,9,0),now=a+60*MIN
 const base={mode:0,start:null,elapsed:0,log:[[0,a,a+60*MIN]],growth:{}}
 const none=ledger.splitRemindPrefs(base)
 assert.equal(none.prefs,null)
 assert.equal(none.save,base)
 const withPrefs=ledger.splitRemindPrefs({...base,remindPrefs:{enabled:true,minutes:45,sound:true,firedFor:a}})
 assert.deepEqual(withPrefs.prefs,{enabled:true,minutes:45,firedFor:null,sound:true})
 assert.equal('remindPrefs' in withPrefs.save,false)
 assert.deepEqual(withPrefs.save,base)
 const nul=ledger.splitRemindPrefs({...base,remindPrefs:null})
 assert.equal(nul.prefs,null);assert.equal('remindPrefs' in nul.save,false)
 const bad=ledger.splitRemindPrefs({...base,remindPrefs:{enabled:'yes',minutes:30}})
 assert.equal(bad.prefs,null);assert.match(bad.error,/无效/)
 const wrong=ledger.splitRemindPrefs({...base,remindPrefs:5})
 assert.equal(wrong.prefs,null);assert.match(wrong.error,/格式有误/)
 // 摘掉之后照常过严格校验，存档里不会多出这个块，也不会影响奖励。
 const r=ledger.normalizeSave(JSON.stringify(withPrefs.save),now)
 assert.equal(r.ok,true)
 assert.equal('remindPrefs' in r.state,false)
 assert.equal(ledger.normalizeSave(JSON.stringify(base),now).ok,true)
})

test('三模式按单段封顶：最后 1 毫秒正常发放，之后跨日、离线、刷新都不再增加',()=>{
 const a=at(2026,3,17,19),edge=a+10*HOUR,end=a+55*HOUR
 for(const [mode,key,count] of [[0,'kills',24],[1,'marks',20],[2,'catches',20]]){
  const s=mk([]);s.start=a;s.mode=mode
  assert.equal(ledger.dropCapped(s,edge-1),false)
  assert.equal(ledger.computeDue(s,edge-1).earned[key],count-1)
  const last=settle(s,edge)
  assert.equal(last.result[key],count)
  assert.equal(last.result.events.at(-1).occurredAt,edge)
  assert.equal(ledger.computeDue(last.state,edge+1)[key],0)
  const offline=settle(s,end)
  assert.equal(offline.result[key],count)
  assert.equal(rewardKey(offline.state),rewardKey(last.state))
  const restored=ledger.normalizeSave(JSON.stringify(offline.state),end)
  assert(restored.ok)
  assert.equal(ledger.computeDue(restored.state,end+HOUR)[key],0)
  const summary=ledger.summary(restored.state,end)
  assert(summary.dropCapped)
  assert.equal(summary.totalMs[mode],55*HOUR)
  assert.equal(summary.levels.minutes[mode],55*60)
  assert.equal(ledger.resourceMs(s,end)[mode],10*HOUR)
  if(mode===1)assert.equal(ledger.upgradeInfo(s,'woodBow',end).balance.minutes,600)
  if(mode===0)assert.equal(ledger.upgradeInfo(offline.state,'woodBow',end).balance.cores,ledger.upgradeInfo(last.state,'woodBow',edge).balance.cores)
 }
})
test('同模式恢复、换模式和长时段余数：上限按每段计算，超时部分永久丢弃',()=>{
 const a=at(2026,3,17,8),b=a+13*HOUR+17*MIN
 const s=mk([[0,a-13*MIN,a-3*MIN],[0,a,b],[2,b,b+13*HOUR],[1,b+13*HOUR,b+26*HOUR]])
 s.mode=0;s.start=b+26*HOUR
 const after=settle(s,s.start).state
 assert.equal(after.growth.kills,24);assert.equal(after.growth.catches,20)
 assert.equal(ledger.summary(after,s.start).nextRewardMs.kill,15*MIN)
 assert.equal(ledger.computeDue(after,s.start+15*MIN-1).kills,0)
 const event=ledger.buildEvents(after,s.start+15*MIN).events[0]
 assert.equal(event.seq,25);assert.equal(event.occurredAt,s.start+15*MIN)
 assert.equal(ledger.computeDue(after,s.start+12*HOUR).earned.kills,48)
 assert.equal(ledger.summary(after,s.start+12*HOUR).nextRewardMs.kill,15*MIN)
})
test('超时后保留已充好的机会，开箱后不再充能，暂停恢复前的进度不清零',()=>{
 const a=at(2026,3,17,8),s=mk([]);s.start=a
 const late=ledger.drawWeapon(s,a+13*HOUR).state
 assert.equal(late.armory.spentMs,10*HOUR)
 assert.equal(ledger.drawWeapon(late,a+20*HOUR),null)
 const partial=ledger.drawWeapon(s,a+9*HOUR+10*MIN).state
 const b=a+20*HOUR
 assert.equal(ledger.drawWeapon(partial,b),null)
 partial.log=[[0,a,b,'timer']];partial.start=b+MIN
 assert.equal(ledger.drawWeapon(partial,b+11*MIN-1),null)
 assert.equal(ledger.drawWeapon(partial,b+11*MIN).state.armory.draws,2)
})
test('夏令时切换日仍按经过的 10 小时封顶，手动补记不填充掉落时长',()=>{
 for(const [month,day] of [[3,8],[11,1],[3,29],[10,25]]){
  const a=at(2026,month,day),s=mk([[2,a,a+15*HOUR]])
  s.log.unshift([2,a-2*HOUR,a,'manual'])
  const out=ledger.buildEvents(s,a+15*HOUR)
  assert.equal(out.events.length,20)
  assert.equal(out.events.at(-1).occurredAt,a+10*HOUR)
  assert.equal(ledger.summary(s,a+15*HOUR).totalMs[2],17*HOUR)
 }
})
test('旧版已发掉落与升级不追回，未结算的超时没有补发，新计时正常发奖',()=>{
 const a=at(2026,3,16,19),h=HOUR,end=a+62*h
 const s=mk([[0,a,a+23*h],[1,a+23*h,a+43*h],[2,a+43*h,end]],{
  kills:48,killGiven:48,marks:24,markGiven:24,catches:28,catchGiven:28
 })
 delete s.dropHistory
 s.armory.spentMs=19*h;s.armory.draws=8
 s.armory.owned.push(...ledger.DRAW_POOL.slice(0,6).map(w=>w.id))
 s.upgrades=Object.fromEntries(ledger.DRAW_POOL.slice(0,6).map(w=>[w.id,3]))
 const r=ledger.normalizeSave(s,end)
 assert(r.ok,r.error)
 const old=r.state
 assert.equal(ledger.buildEvents(old,end).events.length,0)
 assert.equal(ledger.upgradeInfo(old,'woodBow',end).balance.minutes,0)
 assert.equal(ledger.drawWeapon(old,end),null)
 assert.equal(ledger.summary(old,end).marks.total,24)
 const b=end+MIN
 old.log.push([0,b,b+HOUR,'timer'],[1,b+HOUR,b+2*h,'timer'],[2,b+2*h,b+3*h,'timer'])
 const next=ledger.normalizeSave(JSON.stringify(old),b+3*h).state
 const fresh=settle(next,b+3*h)
 assert.equal(fresh.result.kills,2);assert.equal(fresh.result.catches,2)
 assert.equal(fresh.result.marks,2)
 assert.equal(ledger.upgradeInfo(next,'woodBow',b+3*h).balance.minutes,60)
 assert.equal(ledger.drawWeapon(next,b+3*h).state.armory.draws,9)
 assert.deepEqual(ledger.normalizeSave(fresh.state,b+3*h).state.dropHistory,old.dropHistory)
})
test('讨伐成就按有效掉落时长定位，等级保留实际时长',()=>{
 const a=at(2026,3,17),b=a+15*HOUR,c=b+17*HOUR
 const s=mk([[0,a,b],[0,b+MIN,c],[0,c+MIN,c+51*MIN]])
 const r=settle(s,c+51*MIN)
 assert.equal(r.state.growth.kills,50)
 assert.equal(r.state.growth.ach.slime50.occurredAt,c+51*MIN)
 assert.equal(ledger.summary(r.state,c+51*MIN).totalMs[0],32*HOUR+49*MIN)
})

test('导入的旧版豁免时间不能超过实际发放进度',()=>{
 const a=at(2026,3,17),b=a+18*HOUR
 for(const key of ['kills','chest','marks','rest','catches']){
  const s=mk([[0,a,b],[1,b,b+18*HOUR],[2,b+18*HOUR,b+36*HOUR]])
  s.dropHistory[key]=b+36*HOUR
  assert.equal(ledger.normalizeSave(s,b+36*HOUR).ok,false)
 }
})
test('家园委托分毫秒结算，补记和单段十小时以外的时间无效',()=>{
 const a=at(2026,3,17,14),s=mk([])
 s.start=a
 assert.equal(ledger.commissions(s,a+25*MIN-1).balance,2)
 assert.equal(ledger.commissions(s,a+25*MIN).balance,3)
 const t=ledger.commissions(s,a+12*HOUR)
 assert.deepEqual(t.progress,[0,0,0]);assert.equal(t.balance,3)
 s.log=[[1,a-HOUR,a,'manual']]
 assert.equal(ledger.commissions(s,a+HOUR).income,3)
 s.start=a+HOUR
 s.log.push([0,a,a+24*MIN+30000,'timer'])
 assert.equal(ledger.commissions(s,s.start).nextUpdate,s.start+30000)
 assert.equal(ledger.commissions(s,s.start+30000).income,3)
})
function fullDays(n){
 const log=[]
 for(let i=0;i<n;i++){
  const d=at(2026,3,16+i,10)
  for(let j=0;j<3;j++)log.push([j,d+j*HOUR,d+(j+1)*HOUR])
 }
 return mk(log)
}
test('本地周一重置委托，每周三次全勤只奖一次，离线与导入不重复',()=>{
 const s=fullDays(11),now=at(2026,3,26,17)
 const c=ledger.commissions(s,now)
 assert.equal(c.balance,2+11*5+2*5)
 assert.equal(c.weekCount,4);assert.equal(c.complete,11)
 assert.deepEqual(c.full,[true,true,true,true,false,false,false])
 assert.deepEqual(ledger.commissions(ledger.normalizeSave(JSON.stringify(s),now).state,now),c)
 assert.equal(ledger.commissions(s,at(2026,3,23)).weekCount,0)
 assert.equal(ledger.commissions(s,at(2026,3,23)).balance,42)
})
test('星贝不足、非法设施和满级时拒绝扣款，建设进度与武器资源独立',()=>{
 const now=at(2026,3,26,17),s=mk([])
 const first=ledger.changeHome(s,now,'build',1)
 assert(first.state.growth.ach.homeFirst)
 assert.deepEqual(s.home.levels,[0,0,0,0])
 assert.equal(ledger.changeHome(first.state,now,'build',2),null)
 assert.equal(ledger.changeHome(s,now,'build',-1),null)
 let r=settle(fullDays(11),now).state
 const before=ledger.upgradeInfo(r,'woodBow',now).balance,arm=JSON.stringify(r.armory)
 for(let i=0;i<4;i++){
  for(let j=0;j<3;j++)r=ledger.changeHome(r,now,'build',i).state
  assert.equal(ledger.changeHome(r,now,'build',i),null)
 }
 assert(r.growth.ach.homeAll&&r.growth.ach.homeMax)
 assert.equal(ledger.commissions(r,now).spent,64)
 assert.deepEqual(ledger.upgradeInfo(r,'woodBow',now).balance,before)
 assert.equal(JSON.stringify(r.armory),arm)
 assert.deepEqual(ledger.normalizeSave(r,now).state.home,r.home)
})
test('V5.9 迁移回算有效委托，保持升级、收藏和原有计时',()=>{
 const now=at(2026,3,19),s=settle(fullDays(3),now).state
 delete s.home
 s.upgrades={woodBow:2}
 const r=ledger.normalizeSave(s,now)
 assert(r.ok,r.error)
 assert.deepEqual(r.state.home,ledger.blankHome())
 assert.equal(ledger.commissions(r.state,now).income,22)
 assert.deepEqual(r.state.growth,s.growth)
 assert.deepEqual(r.state.log,s.log)
 assert.deepEqual(r.state.upgrades,s.upgrades)
})
test('随行和鱼缸只使用已解锁的物种，替换、收回不会改变收藏',()=>{
 const now=at(2026,3,26,17),s=mk([])
 assert.equal(ledger.changeHome(s,now,'buddy','bud'),null)
 assert.equal(ledger.changeHome(s,now,'fish','fish-01'),null)
 const a=settle(fullDays(11),now).state
 let r=ledger.changeHome(a,now,'buddy','bud').state
 assert(r.growth.ach.homePal)
 r=ledger.changeHome(r,now,'buddy','cat').state
 const ids=ledger.KINDS.filter(([n])=>r.growth.fish[n]).map(k=>k[1])
 assert(ids.length>6)
 for(const id of ids.slice(0,6))r=ledger.changeHome(r,now,'fish',id).state
 assert(r.growth.ach.homeReef)
 assert.equal(ledger.changeHome(r,now,'fish',ids[6]),null)
 r=ledger.changeHome(r,now,'fish',ids[2]).state
 assert.equal(r.home.tank.length,5)
 assert.deepEqual(r.growth.fish,a.growth.fish)
 assert.deepEqual(r.growth.slimes,a.growth.slimes)
 assert(ledger.normalizeSave(r,now).ok)
 for(const patch of [{levels:[0,0,0,4]},{sky:'<bad>'},{buddy:'halo'},{tank:[ids[0],ids[0]]},{tank:['missing']}]){
  assert(!ledger.normalizeSave({...r,home:{...r.home,...patch}},now).ok)
 }
})

if(process.env.LEDGER_TZ){
 let failed=0
 for(const [name,fn] of tests){
  try{fn();console.log('PASS',name)}
  catch(e){failed++;console.error('FAIL',name,'\n '+e.message)}
 }
 console.log(`\n${tests.length-failed}/${tests.length} 通过（TZ=${process.env.TZ}）`)
 if(failed)process.exitCode=1
}else{
 const {spawnSync}=require('node:child_process')
 let bad=0
 for(const tz of ['Asia/Shanghai','America/New_York','Europe/Berlin']){
  console.log('=== 时区 '+tz+' ===')
  const r=spawnSync(process.execPath,[__filename],{env:{...process.env,TZ:tz,LEDGER_TZ:'1'},stdio:'inherit'})
  if(r.status!==0)bad++
 }
 console.log(bad?'\n有时区未通过':'\n三个时区全部通过')
 if(bad)process.exitCode=1
}
