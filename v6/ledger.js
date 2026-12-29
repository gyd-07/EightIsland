// 机制层：只做纯计算。不读时钟、不掷随机、不碰存储与 DOM，时间一律由调用方传入 now。
// 奖励结果只取决于（种子, 线的累计序号, 结算时的战场或湖泊），所以同一份记录无论离线补算、在线累计还是分段暂停，结果都一样。
const ledger=(()=>{
 const SCHEMA=3,MIN_T=946684800000,FUTURE_SLACK=60000,MAX_EVENTS=60
 const WORK=0,REST=1,FREE=2,MODES=[0,1,2]
 const KILL_STEP=25*60000,CATCH_STEP=30*60000,MARK_STEP=30*60000,DROP_CAP=10*3600000,LONG_WORK=DROP_CAP
 const MARK_CAP=16,GOAL_MIN=480,NIGHT=[23,7]
 const ELITE_LV=3,ELITE_STEP=.02,ELITE_MAX=.1
 const NEED=n=>30*n*(n-1)
 const LINES=[['专注',0,'gold'],['休养',1,'lilac'],['探索',2,'aqua']]
 // Each arena alternates its own two common species. The elite roll stays
 // tied to the global sequence, so travelling cannot reroll an encounter.
 const ARENAS=[
  {id:'grove',name:'林间遗迹',foes:['bud','cap','crown']},
  {id:'forge',name:'熔火深渊',foes:['coal','lava','horn']},
  {id:'frost',name:'霜晶圣堂',foes:['snow','shard','queen']},
  {id:'cloud',name:'云端浮城',foes:['puff','bolt','halo']}
 ]
 const HAVENS=[
  {id:'camp',name:'星落营地',detail:'松林 · 篝火'},
  {id:'spa',name:'樱雪温泉',detail:'落樱 · 汤池'},
  {id:'loft',name:'月下书阁',detail:'烛光 · 藏书'},
  {id:'port',name:'晚潮灯塔',detail:'落日 · 帆影'}
 ]
 const arenaOf=id=>ARENAS.find(a=>a.id===id)||ARENAS[0]
 const havenOf=id=>HAVENS.find(a=>a.id===id)||HAVENS[0]
 const SLIMES=ARENAS.flatMap((a,i)=>a.foes.map((id,j)=>({
  id,arena:a.id,elite:j===2,name:['嫩芽','蘑菇','叶冠','炭团','熔岩','炎角','雪团','冰棱','霜后','绵云','闪电','天翼'][3*i+j]
 })))
 const slimeOf=(id,elite=false)=>SLIMES.find(s=>s.id===id)||SLIMES[elite?2:0]
 function slimeCounts(g){
  // A pre-5.7 save only had the two forest species.
  const counts={}
  for(const elite of [false,true]){
   let left=elite?g.elite||0:Math.max(0,(g.kills||0)-(g.elite||0))
   for(const s of SLIMES)if(s.elite===elite){
    const n=g.slimes?.[s.id]
    if(Number.isSafeInteger(n)&&n>0&&n<=left){counts[s.id]=n;left-=n}
   }
   const id=elite?'crown':'bud'
   if(left)counts[id]=(counts[id]||0)+left
  }
  return counts
 }
 function encounter(arena,seq,index,roll){
  const level=levelOf(seq*KILL_STEP/60000),chance=eliteChanceAt(level)
  const elite=roll('kill',seq)<chance
  return {elite,level,chance,cores:dropCores(1,Number(elite)),arena:arena.id,slime:arena.foes[elite?2:index%2]}
 }
 const commonCount=(arena,g)=>(g.slimes?.[arena.foes[0]]||0)+(g.slimes?.[arena.foes[1]]||0)
 function nextSlime(s){
  const a=arenaOf(s.arena),g=s.growth
  return encounter(a,g.killGiven+1,commonCount(a,g),seeded(g.seed??'')).slime
 }
 const LAKES=[
  {id:"dusk",name:"暮光湖畔",fish:[
  ['星辉鱼','fish-01',.16,'#8fe6ff'],
  ['虹尾鱼','fish-02',.16,'#ff9ad2'],
  ['金鳞鱼','fish-03',.16,'#ffd257'],
  ['月鳍鱼','fish-04',.16,'#cbb6ff'],
  ['青叶豚','fish-05',.12,'#8fd9a0'],
  ['焰尾锦鲤','fish-06',.12,'#ff8a4c'],
  ['星图鳐','fish-07',.09,'#8fa6ff'],
  ['云冠龙鲤','fish-08',.03,'#ffe6a0']]},
  {id:'sakura',name:'樱雨浅湾',fish:[
   ['樱花鲫','fish-09',.42,'#ff91bf'],
   ['胭脂金鱼','fish-10',.32,'#ff5956'],
   ['蝶翼鲤','fish-11',.20,'#b798ff'],
   ['春雪龙睛','fish-12',.06,'#ffedd8']]},
  {id:'falls',name:'碧瀑幽潭',fish:[
   ['竹叶鳟','fish-13',.42,'#9fe464'],
   ['青石鲶','fish-14',.32,'#48c4bb'],
   ['翡翠河豚','fish-15',.20,'#f3e651'],
   ['飞瀑剑鱼','fish-16',.06,'#61efff']]},
  {id:'ice',name:'极光冰湖',fish:[
   ['冰晶银鱼','fish-17',.42,'#abedff'],
   ['雪斑鳕','fish-18',.32,'#98abff'],
   ['极光鳐','fish-19',.20,'#82ffcd'],
   ['霜角鲸','fish-20',.06,'#b9a1ff']]},
  {id:'lights',name:'千灯水乡',fish:[
   ['朱砂鲤','fish-21',.42,'#ff6547'],
   ['墨尾斗鱼','fish-22',.32,'#ab8bfc'],
   ['莲灯鱼','fish-23',.20,'#ffbc50'],
   ['鎏金龙鱼','fish-24',.06,'#ffe480']]}
 ]
 const lakeOf=id=>LAKES.find(l=>l.id===id)||LAKES[0]
 const KINDS=LAKES.flatMap(l=>l.fish)
 const TITLES=[[1,'初登岛'],[2,'见习岛民'],[3,'巡林者'],[4,'泉语者'],[6,'观星者'],[8,'守岛人'],[10,'潮汐编织者'],[13,'岛主']]
 // Four items per family. The three training weapons are always available.
 const STANDARD_WEAPONS=[
  ['woodBow','木弓','bow','平射','#edaf64','#93502d'],
  ['leaf','青藤弓','bow','三叶齐射','#91ed72','#15806a'],
  ['moon','月影弓','bow','弦月回旋','#cda1ff','#7244c5'],
  ['sun','逐日弓','bow','贯日长虹','#ffca42','#e13b2b'],
  ['woodSword','木剑','sword','直刺','#e9ae60','#92502c'],
  ['sword','霜刃剑','sword','冰棱上挑','#80f3ff','#3771ce'],
  ['flame','赤焰剑','sword','烈焰跳劈','#ff9946','#d63148'],
  ['void','夜幕剑','sword','瞬影双斩','#d49bff','#8040cf'],
  ['woodWand','木法杖','wand','弹跳光球','#e3af6e','#935839'],
  ['tide','潮汐杖','wand','卷浪','#6ef7ea','#1678c3'],
  ['bloom','花语杖','wand','繁花绽放','#ffaac9','#cc376e'],
  ['wand','星杖','wand','星陨','#ffdc43','#ff7823']
 ].map(([id,name,type,move,light,dark])=>({id,name,type,move,light,dark,basic:id.startsWith('wood')}))
 // Only the nine regular upgrades can roll. Milestones grant an extra sword.
 const DRAW_POOL=STANDARD_WEAPONS.filter(w=>!w.basic)
 const PRIZES=[
  {id:'forge',name:'熔金重剑',type:'sword',move:'熔金裂地',light:'#ffdc66',dark:'#ef5c24',
   feat:'arm100',achievement:'百炼成钢',threshold:100,hidden:false},
  {id:'heaven',name:'太虚剑',type:'sword',move:'万剑归宗',light:'#88ffec',dark:'#138cb7',
   feat:'arm10000',achievement:'万剑归宗',threshold:10000,hidden:true}
 ]
 const WEAPONS=[...STANDARD_WEAPONS,...PRIZES]
 const weaponOf=id=>WEAPONS.find(w=>w.id===id)
 const starters=WEAPONS.filter(w=>w.basic).map(w=>w.id)
 const blankArmory=()=>({owned:[...starters],equipped:'woodBow',draws:0,spentMs:0})
 // Only paid ranks are stored. Every weapon starts at rank 1, including old collections.
 // Derive both balances from settled kills and real rest, never from animations.
 const RANKS=['','初级','中级','高级']
 const COST=[null,null,{cores:4,minutes:30},{cores:12,minutes:90}]
 const OLD_CORES=[0,0,2,6]
 const dropCores=(kills,elite)=>kills+elite*2
 // The timed cursor never includes a bonus kill, including after reload.
 const timedKills=g=>Math.max(g.killGiven||0,(g.kills||0)-(g.finishCount||0))
 const SWING_MS=5200,FINISH_CHANCE=5/1000
 function finisherSlot(s,now){
  if(s.mode!==WORK||!s.start||s.armory.equipped!=='heaven'||rankOfWeapon(s,'heaven')!==3||
     !s.armory.owned.includes('heaven')||s.armory.draws<10000||dropCapped(s,now))return 0
  const live=now-s.start
  if(live<SWING_MS)return 0
  const slot=s.start+Math.floor(live/SWING_MS)*SWING_MS
  return slot>(s.growth.lastFinish||0)?slot:0
 }
 // One stable 5‰ roll per live swing, shared by all tabs. No offline catch-up.
 function finisherEvent(s,now,roll=seeded(s.growth.seed??'')){
  const slot=finisherSlot(s,now)
  if(!slot||roll('heaven',slot)>=FINISH_CHANCE)return null
  const slime=nextSlime(s)
  if(slimeOf(slime).elite)return null
  return {id:(s.saveId||'?')+':heaven:'+slot,kind:'kill',source:'heaven',seq:slot,occurredAt:now,mode:WORK,
   payload:{elite:false,slime,arena:s.arena,cores:1}}
 }
 const maxRank=w=>w.basic?2:3
 const rankOfWeapon=(s,id)=>s.upgrades?.[id]||1
 function upgradeBalance(s,restMs){
  let cores=dropCores(s.growth.kills,s.growth.elite),minutes=Math.floor(restMs/60000)
  // Remember exactly which stages were already paid at the pre-V6.3 prices.
  const old=s.legacyRanks??s.upgrades
  for(const [id,rank] of Object.entries(s.upgrades||{})){
   for(let i=2;i<=rank;i++){
    cores-=i<=old[id]?OLD_CORES[i]:COST[i].cores;minutes-=COST[i].minutes
   }
  }
  return {cores,minutes}
 }
 function upgradeInfo(s,id,now){
  const item=weaponOf(id)
  if(!item||!s.armory.owned.includes(id))return null
  const rank=rankOfWeapon(s,id),cap=maxRank(item)
  const cost=rank<cap?COST[rank+1]:null
  const rest=resourceMs(s,now)[REST]
  const balance=upgradeBalance(s,rest)
  const ready=!!cost&&balance.cores>=cost.cores&&balance.minutes>=cost.minutes
  return {rank,cap,cost,balance,ready}
 }
 function upgradeWeapon(s,id,now,expected){
  const info=upgradeInfo(s,id,now)
  if(!info?.ready||info.rank!==expected)return null
  return {...s,legacyRanks:s.legacyRanks??{...s.upgrades},upgrades:{...s.upgrades,[id]:info.rank+1}}
 }
 const DRAW_STEP=3600000
 function charge(armory,workMs){
  const progress=Math.max(0,Math.min(DRAW_STEP,workMs-armory.spentMs))
  return {ready:progress===DRAW_STEP,remaining:DRAW_STEP-progress,progress}
 }
 function armoryStats(a){
  const counts=['bow','sword','wand'].map(type=>DRAW_POOL.filter(w=>w.type===type&&a.owned.includes(w.id)).length)
  return {draws:a.draws,versatile:counts.every(n=>n>0),master:counts.some(n=>n===3),complete:STANDARD_WEAPONS.every(w=>a.owned.includes(w.id))}
 }
 // Consume the entire charge, including time spent waiting at the one-chest cap.
 // A failed save can be retried without rerolling. The timer and other reward lines are untouched.
 function drawWeapon(state,now){
  const a=state.armory,work=resourceMs(state,now)[WORK]
  if(!charge(a,work).ready)return null
  const draws=a.draws+1
  const item=DRAW_POOL[Math.floor(seeded(state.growth.seed)('weapon',draws)*DRAW_POOL.length)]
  const fresh=!a.owned.includes(item.id)
  const owned=fresh?[...a.owned,item.id]:a.owned
  const next={...state,armory:{...a,owned,draws,spentMs:work}}
  const {state:s,result}=applyDue(next,[],now)
  return {state:s,item,fresh,achieved:result.achieved,rewards:result.rewards}
 }
 // Home currency is derived, never granted by a click or a polling interval.
 // Clip before midnight splitting. Legacy payouts don't buy extra commissions.
 const SITES=['海风磨坊','花园小屋','潮声灯塔','白帆码头']
 const BUILD_COST=[2,5,9],DAILY=[25,30,30],TANK_SIZE=6
 const blankHome=()=>({levels:[0,0,0,0],buddy:'cat',tank:[],sky:'auto'})
 const validBuddy=(g,id)=>id==='cat'||(SLIMES.some(s=>s.id===id)&&g.slimes?.[id]>0)
 const validFish=(g,id)=>KINDS.some(([name,art])=>art===id&&g.fish?.[name]?.n>0)
 const validSky=id=>['auto','day','dusk','night'].includes(id)
 function validHome(h,g){
  return isObj(h)&&Array.isArray(h.levels)&&h.levels.length===SITES.length&&
   h.levels.every(n=>isInt(n)&&n>=0&&n<=BUILD_COST.length)&&validBuddy(g,h.buddy)&&validSky(h.sky)&&
   Array.isArray(h.tank)&&h.tank.length<=TANK_SIZE&&new Set(h.tank).size===h.tank.length&&h.tank.every(id=>validFish(g,id))
 }
 function commissions(s,now){
  const days=splitByLocalDay(dropSegs(segmentsAt(s,now))),weeks=new Map()
  const week=weekStartOf(now),today=dayKeyOf(now)
  const current=days.get(today)?.ms||[0,0,0]
  const progress=current.map(ms=>Math.floor(ms/60000))
  const nextUpdate=s.start!=null&&!dropCapped(s,now)&&progress[s.mode]<DAILY[s.mode]
   ?Math.min(nextMidnight(now),now+60000-current[s.mode]%60000,s.start+DROP_CAP)
   :nextMidnight(now)
  let income=2,complete=0
  for(const {ms,list} of days.values()){
   const n=DAILY.filter((m,i)=>ms[i]>=m*60000).length
   income+=n
   if(n!==3)continue
   income+=2;complete++
   const monday=weekStartOf(list[0][1]),count=(weeks.get(monday)||0)+1
   weeks.set(monday,count)
   if(count===3)income+=5
  }
  const levels=(s.home||blankHome()).levels
  const spent=levels.reduce((sum,n)=>sum+BUILD_COST.slice(0,n).reduce((a,b)=>a+b,0),0)
  const full=Array.from({length:7},(_,i)=>{
   const ms=days.get(dayKeyOf(shiftDay(week,i)))?.ms
   return !!ms&&DAILY.every((m,j)=>ms[j]>=m*60000)
  })
  return {progress,nextUpdate,full,income,spent,complete,balance:Math.max(0,income-spent),weekCount:weeks.get(week)||0}
 }
 function changeHome(s,now,action,id){
  const h=s.home||blankHome(),next={...h}
  if(action==='build'){
   if(!isInt(id)||id<0||id>=SITES.length)return null
   const cost=BUILD_COST[h.levels[id]]
   if(!cost||commissions(s,now).balance<cost)return null
   next.levels=h.levels.slice();next.levels[id]++
  }else if(action==='buddy'&&validBuddy(s.growth,id))next.buddy=id
  else if(action==='sky'&&validSky(id))next.sky=id
  else if(action==='fish'&&validFish(s.growth,id)){
   if(h.tank.includes(id))next.tank=h.tank.filter(k=>k!==id)
   else if(h.tank.length<TANK_SIZE)next.tank=[...h.tank,id]
   else return null
  }else return null
  return applyDue({...s,home:next},[],now)
 }
 const ACHS=[
  {id:'homeFirst',name:'第一块瓦',desc:'完成首次家园建设',check:t=>t.home.levels.some(n=>n>0)},
  {id:'homeAll',name:'海边小镇',desc:'建好全部四处设施',check:t=>t.home.levels.every(n=>n>0)},
  {id:'homeMax',name:'灯火满岛',desc:'四处设施全部升至三级',check:t=>t.home.levels.every(n=>n===3)},
  {id:'homePal',name:'化敌为友',desc:'首次带上史莱姆伙伴',check:t=>t.home.buddy!=='cat'},
  {id:'homeReef',name:'一缸星海',desc:'同时展出六种鱼',check:t=>t.home.tank.length===6},
  ...PRIZES.map(w=>({id:w.feat,name:w.achievement,desc:'累计抽取 '+w.threshold+' 把武器',reward:w.id,
   hidden:w.hidden,check:t=>t.arm.draws>=w.threshold})),
  {id:'armFirst',name:'初开宝箱',desc:'首次抽取武器',check:t=>t.arm.draws>=1},
  {id:'armThree',name:'三艺兼修',desc:'弓、剑、法杖各收集一件非初始武器',check:t=>t.arm.versatile},
  {id:'armSet',name:'独门绝技',desc:'集齐任一类的四件常规武器',check:t=>t.arm.master},
  {id:'armAll',name:'满架星辉',desc:'集齐十二件常规武器',check:t=>t.arm.complete},
  {id:'first',name:'第一班岗',desc:'专注累计 25 分钟',check:t=>t.min[0]>=25},
  {id:'focus3',name:'入定',desc:'专注达到 Lv.3',check:t=>t.lv[0]>=3},
  {id:'day8',name:'整日行者',desc:'单日专注满 8 小时',check:t=>t.day8},
  {id:'rest3',name:'养神',desc:'休养达到 Lv.3',check:t=>t.lv[1]>=3},
  {id:'streak3',name:'三日之约',desc:'连续 3 天留下记录',check:t=>t.bestStreak>=3},
  {id:'streak7',name:'七日潮汐',desc:'连续 7 天留下记录',check:t=>t.bestStreak>=7},
  {id:'fish1',name:'初次上钩',desc:'钓到第一条星海鱼',check:t=>t.catches>=1},
  {id:'fish4',name:'星海图鉴',desc:'集齐 4 种星海鱼',check:t=>t.kinds>=4},
  {id:'fish8',name:'八尾俱全',desc:'集齐 8 种星海鱼',check:t=>t.kinds>=8},
  {id:'slime10',name:'绿意肃清',desc:'讨伐 10 只史莱姆',check:t=>t.kills>=10},
  {id:'slime50',name:'林间常客',desc:'讨伐 50 只史莱姆',check:t=>t.kills>=50},
  {id:'slime100',name:'绿意尽散',desc:'讨伐 100 只史莱姆',check:t=>t.kills>=100},
  {id:'elite1',name:'叶冠初现',desc:'击败第一只精英史莱姆',check:t=>t.elite>=1},
  {id:'triple',name:'三线并进',desc:'三条修行线同时 Lv.2',check:t=>t.lv[0]>=2&&t.lv[1]>=2&&t.lv[2]>=2},
  {id:'marathon',name:'长旅',desc:'单段专注满 4 小时',check:t=>t.longest>=240},
  {id:'island5',name:'岛民册封',desc:'总等级达到 Lv.5',check:t=>t.totalLv>=5}
 ]
 const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
 const isInt=n=>Number.isSafeInteger(n)
 const p2=n=>String(n).padStart(2,'0')
 const blankState=()=>({v3:true,look:defaultLook(),plan:defaultPlan(),home:blankHome(),dropHistory:{},upgrades:{},armory:blankArmory(),arena:ARENAS[0].id,haven:HAVENS[0].id,lake:LAKES[0].id,mode:0,start:null,elapsed:0,log:[],sprites:true,still:false})
 const blankGrowth=()=>({finishCount:0,lastFinish:0,ach:{},fish:{},slimes:{},kills:0,catches:0,killGiven:0,catchGiven:0,markGiven:0,marks:0,
  elite:0,lastCatch:null,seed:null,events:[],batch:0})

 // 本地日历边界一律用「次日零点」，不写死一天的毫秒数，夏令时地区才不会错位。
 const localMidnight=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()}
 const shiftDay=(t,n)=>{const d=new Date(localMidnight(t));d.setDate(d.getDate()+n);return d.getTime()}
 const nextMidnight=t=>Math.max(t+1,shiftDay(t,1))
 const dayKeyOf=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
 // 本地周一零点为一周起点，周日归上一周。跨周一律走本地日历，夏令时周不会错位。
 const weekStartOf=t=>{const d=new Date(localMidnight(t));d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime()}
 const weekEndOf=t=>shiftDay(weekStartOf(t),7)

 const levelOf=m=>{let n=1;while(NEED(n+1)<=m)n++;return n}
 const rankOf=m=>{const n=levelOf(m);return{n,lo:NEED(n),hi:NEED(n+1),p:Math.max(0,Math.min(1,(m-NEED(n))/(NEED(n+1)-NEED(n))))}}
 const titleOf=lv=>{let name=TITLES[0][1];TITLES.forEach(t=>{if(lv>=t[0])name=t[1]});return name}
 const eliteChanceAt=lv=>lv<ELITE_LV?0:Math.min(ELITE_MAX,(lv-ELITE_LV+1)*ELITE_STEP)

 // 稳定伪随机：只由（种子, 域, 序号）决定，与调用时机、顺序、页面是否刷新都无关。
 const hash32=str=>{let h=2166136261>>>0
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  h^=h>>>13;h=Math.imul(h,0x5bd1e995)>>>0;h^=h>>>15
  return h>>>0}
 const seeded=seed=>(domain,seq)=>hash32(seed+'|'+domain+'|'+seq)/4294967296
 const pickKind=(r,pool)=>{let acc=0;for(const k of pool){acc+=k[2];if(r<acc)return k}return pool.at(-1)}
 const sizeOf=r=>Math.round((12+36*r)*10)/10
 const freshId=()=>{const b=new Uint8Array(8)
  if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(b)
  else for(let i=0;i<b.length;i++)b[i]=Math.floor(Math.random()*256)
  return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')}
 const freshSeed=(rand=Math.random)=>String(Math.floor(rand()*4294967296))

 // 成就时间：旧档存的是结算时刻的数字，现在存 {occurredAt, settledAt}。旧值原样保留，不猜日期。
 const normAch=ach=>{
  const out={}
  for(const [k,v] of Object.entries(ach||{})){
   if(typeof v==='number'&&Number.isFinite(v)&&v>=0)out[k]={occurredAt:v,settledAt:v}
   else if(isObj(v)){
    const s=Number.isFinite(v.settledAt)&&v.settledAt>=0?v.settledAt:0
    const o=Number.isFinite(v.occurredAt)&&v.occurredAt>=0?v.occurredAt:s
    out[k]={occurredAt:o,settledAt:s}
   }
  }
  return out
 }

 // 补齐机制字段，不动任何已发奖励。可重复调用。
 function ensureState(s){
  if(!s.look)s.look=defaultLook()
  if(!s.plan)s.plan=defaultPlan()
  if(!s.home)s.home=blankHome()
  if(!s.armory)s.armory=blankArmory()
  if(!s.upgrades)s.upgrades={}
  s.lake=lakeOf(s.lake).id
  s.arena=arenaOf(s.arena).id;s.haven=havenOf(s.haven).id
  if(!isObj(s.growth))s.growth=blankGrowth()
  const g=s.growth,b=blankGrowth()
  for(const k of Object.keys(b))if(g[k]===undefined)g[k]=b[k]
  g.ach=normAch(g.ach)
  g.slimes=slimeCounts(g)
  if(!isObj(g.fish))g.fish={}
  if(!Array.isArray(g.events))g.events=[]
  g.killGiven=timedKills(g)
  g.catchGiven=Math.max(g.catchGiven||0,g.catches||0)
  g.markGiven=Math.max(g.markGiven||0,g.marks||0)
  for(const k of Object.keys(g.fish))if(typeof g.fish[k]==='number')g.fish[k]={n:g.fish[k],first:0,max:0}
  if(s.schemaVersion==null)s.schemaVersion=SCHEMA
  if(!isInt(s.revision)||s.revision<0)s.revision=0
  if(typeof s.saveId!=='string'||!s.saveId)s.saveId=null
  if(g.seed!=null&&typeof g.seed!=='string')g.seed=String(g.seed)
  if(!Array.isArray(s.log))s.log=[]
  s.log=s.log.map(e=>e.length===4?e:[e[0],e[1],e[2],'timer'])
  return s
 }

 // 已结算的历史加上正在计时的那一段；区间左闭右开，时间倒退时不产生负时长。
 function segmentsAt(state,now){
  const out=[]
  for(const e of state.log){const b=Math.min(e[2],now);if(b>e[1])out.push([e[0],e[1],b,e[3]||'timer'])}
  if(state.start!=null&&now>state.start)out.push([state.mode,state.start,now,'timer'])
  return out
 }
 function segmentsInDay(segs,day){
  const end=nextMidnight(day),out=[]
  for(const [m,a,b,src] of segs)if(a<end&&b>day)out.push([m,Math.max(day,a),Math.min(end,b),src])
  return out
 }
 function splitByLocalDay(segs){
  const map=new Map()
  for(const [m,a,b,src] of segs){
   let t=a
   while(t<b){
    const e=Math.min(b,nextMidnight(t)),k=dayKeyOf(t)
    let o=map.get(k)
    if(!o){o={ms:[0,0,0],list:[]};map.set(k,o)}
    o.ms[m]+=e-t;o.list.push([m,t,e,src]);t=e
   }
  }
  return map
 }
 // 先加毫秒再换算，避免三条线分别取分钟时在升级边界产生浮点误差。
 const totalMinutesOf=ms=>(ms[WORK]+ms[REST]+ms[FREE])/60000
 const sumsOf=segs=>segs.reduce((v,[m,a,b])=>{v[m]+=b-a;return v},[0,0,0])
 // 手动补记只进统计，不进结算：等级、成就、连续记录、讨伐、上钩、印记都只认真实计时。
 const realSegs=segs=>segs.filter(s=>s[3]!=='manual')
 // One timer segment lasts from Start/Resume until Pause or a mode change.
 // Clip it before calendar splitting. The underlying log, levels and clock stay intact.
 const dropCapped=(state,now)=>state.start!=null&&now-state.start>=DROP_CAP
 const dropKeys=['kills','marks','catches'],resourceKeys=['chest','rest','catches']
 function dropSegs(segs,history={},keys=dropKeys){
  return realSegs(segs).map(([m,a,b,src])=>[m,a,Math.min(b,Math.max(a+DROP_CAP,history[keys[m]]||0)),src])
 }
 const resourceMs=(s,now,segs=segmentsAt(s,now))=>sumsOf(dropSegs(segs,s.dropHistory,resourceKeys))
 // Before V5.9, long sessions could already have paid rewards. Preserve only
 // time up to each last committed threshold. In particular, a paid kill
 // must not charge the chest, nor may a mark create extra upgrade minutes.
 function legacyHistory(s,real){
  const g=s.growth,h={}
  if(!real.some(([,a,b])=>b-a>DROP_CAP))return h
  const paid=(key,m,ms)=>{
   const at=ms>0?reachTime(real,m,ms):null
   if(at&&real.some(([mode,a,b])=>mode===m&&Math.min(b,at)>a+DROP_CAP))h[key]=at
  }
  paid('kills',WORK,g.killGiven*KILL_STEP)
  paid('catches',FREE,g.catchGiven*CATCH_STEP)
  paid('chest',WORK,s.armory.spentMs)
  paid('rest',REST,-upgradeBalance(s,0).minutes*60000)
  if(g.markGiven&&real.some(([m,a,b])=>m===REST&&b-a>DROP_CAP)){
   const last=markTimeline(real)[g.markGiven-1]
   if(last)h.marks=last.at
  }
  return h
 }
 const isNight=t=>{const h=new Date(t).getHours();return h>=NIGHT[0]||h<NIGHT[1]}
 // Cosmetic selections use bounded palette indices, never HTML or arbitrary asset URLs.
 const LOOK_LIMITS={style:5,hair:8,skin:5,eyes:4,iris:6,face:5,pin:6,scarf:6,coat:6}
 const defaultLook=()=>Object.fromEntries(Object.keys(LOOK_LIMITS).map(k=>[k,0]))
 const validLook=a=>isObj(a)&&Object.entries(LOOK_LIMITS).every(([k,n])=>isInt(a[k])&&a[k]>=0&&a[k]<n)
 const defaultPlan=()=>({from:{},dates:{}})
 const validDay=k=>{
  if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return false
  const d=new Date(k+'T00:00:00Z')
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===k
 }
 const validTargets=a=>Array.isArray(a)&&a.length===3&&a.every(v=>isInt(v)&&v>=5&&v<=720&&v%5===0)&&a[0]+a[1]+a[2]<=1440
 const validPlan=p=>isObj(p)&&[p.from,p.dates].every(o=>isObj(o)&&Object.entries(o).every(([k,a])=>validDay(k)&&validTargets(a)))
 // Local calendar days have their own overrides. A new default doesn't rescore earlier days.
 function goalsAt(s,t,ignoreDate=false){
  const key=typeof t==='string'?t:dayKeyOf(t),plan=s.plan||defaultPlan()
  if(!ignoreDate&&plan.dates[key])return plan.dates[key].slice()
  let latest=''
  for(const start of Object.keys(plan.from))if(start<=key&&start>latest)latest=start
  return latest?plan.from[latest].slice():MODES.map(()=>GOAL_MIN)
 }
 function setGoals(s,day,values,scope){
  if(!validDay(day)||!['from','dates','inherit'].includes(scope)||(scope!=='inherit'&&!validTargets(values)))return null
  const p=s.plan||defaultPlan(),plan={dates:{...p.dates},from:{...p.from}}
  delete plan.dates[day]
  if(scope!=='inherit')plan[scope][day]=values.slice()
  return {...s,plan}
 }
 function goalOf(ms,goals=MODES.map(()=>GOAL_MIN)){
  const capped=ms.map((v,i)=>Math.min(v,goals[i]*60000))
  const ratios=capped.map((v,i)=>v/(goals[i]*60000))
  return {capped,ratios,score:100*(ratios[0]+ratios[1]+ratios[2])/3}
 }
 function unrecorded(segs,from,to){
  const list=[]
  for(const [m,a,b] of segs){const x=Math.max(a,from),y=Math.min(b,to);if(y>x)list.push([x,y])}
  list.sort((p,q)=>p[0]-q[0])
  let cover=0,cur=null
  for(const [x,y] of list){
   if(!cur){cur=[x,y];continue}
   if(x<=cur[1])cur[1]=Math.max(cur[1],y)
   else{cover+=cur[1]-cur[0];cur=[x,y]}
  }
  if(cur)cover+=cur[1]-cur[0]
  return Math.max(0,to-from-cover)
 }

 // 只读周统计：显式接收状态、所选周内任意时刻和当前时间。不改状态、不写存档、不结算。
 // 实际时长不受每日评分目标影响，按毫秒汇总；未记录只算已经过去的时间，未来日不算空白。
 function weekStats(state,weekRef,now){
  const start=weekStartOf(weekRef),end=shiftDay(start,7)
  const cutoff=Math.min(end,Math.max(start,now))
  const segs=segmentsAt(state,now)
  const total=[0,0,0],days=[]
  let manualMs=0,unrecordedMs=0
  for(let i=0;i<7;i++){
   const day=shiftDay(start,i),list=segmentsInDay(segs,day),ms=sumsOf(list)
   const to=Math.min(nextMidnight(day),cutoff)
   const manual=list.reduce((v,[,a,b,src])=>src==='manual'?v+(b-a):v,0)
   const un=to>day?unrecorded(list,day,to):0
   for(let m=0;m<3;m++)total[m]+=ms[m]
   manualMs+=manual;unrecordedMs+=un
   days.push({day,key:dayKeyOf(day),ms,manualMs:manual,unrecordedMs:un,future:now<day,
    recorded:ms[0]+ms[1]+ms[2]>0})
  }
  return{start,end,cutoff,isCurrent:now>=start&&now<end,isFuture:now<start,
   days,totalMs:total,manualMs,unrecordedMs,recordedMs:total[0]+total[1]+total[2]}
 }

 // 只读周收集物：按实际发生时间归周。events 只留最近 60 条，所以首次发现和成就都从 fish.first 与 ach.occurredAt 派生。
 // 旧档有数量却没有首次日期的鱼种进 undated，标「日期未记录」，不补造历史，也不算任何一周的新种。
 function weekCollection(state,weekRef,now){
  const start=weekStartOf(weekRef),end=shiftDay(start,7)
  const g=state.growth||blankGrowth(),known=new Set(KINDS.map(k=>k[0]))
  const species=[],undated=[]
  for(const [name,v] of Object.entries(g.fish||{})){
   const f=isObj(v)?v:{n:v,first:0,max:0},first=f.first||0
   if(!(f.n>0))continue
   if(first>0){if(first>=start&&first<end)species.push({name,known:known.has(name),at:first})}
   else undated.push({name,known:known.has(name)})
  }
  species.sort((a,b)=>a.at-b.at)
  const ach=normAch(g.ach),achievements=[]
  for(const a of ACHS){
   const r=ach[a.id]
   if(r&&r.occurredAt>=start&&r.occurredAt<end)achievements.push({id:a.id,name:a.name,at:r.occurredAt,settledAt:r.settledAt})
  }
  achievements.sort((a,b)=>a.at-b.at)
  return{start,end,species,achievements,undated}
 }

 // 安静提醒：只对当前连续真实工作段计时，从该段起点算起。不看大钟累计、历史工作与手动补记。
 // 这里只回答「这一刻该不该提示」，不暂停、不换景、不发奖。暂停或离开工作场景即结束本段，重新开始算新段。
 const REMIND_MIN=5,REMIND_MAX=240,REMIND_DEFAULT=30
 const remindBlank=()=>({enabled:false,minutes:REMIND_DEFAULT,firedFor:null,sound:false})
 function normalizeRemind(raw){
  if(raw==null)return{ok:true,value:remindBlank()}
  if(!isObj(raw))return{ok:false,error:'提醒设置格式有误'}
  const enabled=raw.enabled??false,minutes=raw.minutes??REMIND_DEFAULT,firedFor=raw.firedFor??null,sound=raw.sound??false
  if(typeof enabled!=='boolean')return{ok:false,error:'提醒开关无效'}
  if(!Number.isInteger(minutes)||minutes<REMIND_MIN||minutes>REMIND_MAX)
   return{ok:false,error:'提醒分钟数需为 '+REMIND_MIN+' 到 '+REMIND_MAX+' 的整数'}
  if(firedFor!==null&&!(isInt(firedFor)&&firedFor>0))return{ok:false,error:'提醒记录无效'}
  if(typeof sound!=='boolean')return{ok:false,error:'提醒声音开关无效'}
  return{ok:true,value:{enabled,minutes,firedFor,sound}}
 }
 // watchedFrom 是页面开始持续可见的时刻。阈值在它之前就已跨过，说明是隐藏或关页期间过期的，不补发。
 function reminderDue(state,now,prefs,env){
  const e=env||{}
  if(!prefs||!prefs.enabled)return{due:false,reason:'off'}
  if(e.conflict)return{due:false,reason:'conflict'}
  if(state.start==null||state.mode!==WORK)return{due:false,reason:'idle'}
  if(now<state.start)return{due:false,reason:'rollback'}
  if(e.hidden)return{due:false,reason:'hidden'}
  if(isNight(now))return{due:false,reason:'night'}
  if(prefs.firedFor===state.start)return{due:false,reason:'fired'}
  const dueAt=state.start+prefs.minutes*60000
  if(now<dueAt)return{due:false,reason:'pending',dueAt}
  if(dueAt<(e.watchedFrom==null?state.start:e.watchedFrom))return{due:false,reason:'expired',dueAt}
  return{due:true,reason:'due',dueAt,segmentStart:state.start}
 }
 // 同一段只提示一次：先认领再提示。已认领过就拒绝，多标签页靠这条记录互相看得见。
 function reminderClaim(prefs,segmentStart){
  if(prefs.firedFor===segmentStart)return{ok:false,prefs}
  return{ok:true,prefs:{...prefs,firedFor:segmentStart}}
 }
 // 导出文件可以带一个可选的提醒偏好块。它不属于计时存档：这里只把它摘出来，交给调用方决定要不要用。
 // firedFor 是本机「这一段已经提示过」的记录，换设备没有意义，不跟着走。
 function splitRemindPrefs(obj){
  if(!isObj(obj)||!('remindPrefs' in obj))return{ok:true,prefs:null,save:obj}
  const rest={...obj}
  delete rest.remindPrefs
  if(obj.remindPrefs==null)return{ok:true,prefs:null,save:rest}
  const n=normalizeRemind(obj.remindPrefs)
  if(!n.ok)return{ok:true,prefs:null,save:rest,error:n.error}
  return{ok:true,prefs:{...n.value,firedFor:null},save:rest}
 }

 // 累计到 target 毫秒的那一刻；记录里凑不够就返回 null。mode 为 null 表示三条线合计。
 function reachTime(segs,mode,target){
  let acc=0
  for(const [m,a,b] of segs){
   if(b<=a||(mode!=null&&m!==mode))continue
   if(acc+(b-a)>=target)return a+(target-acc)
   acc+=b-a
  }
  return null
 }
 // 某一天内累计到 target 的那一刻。
 function dayReachTime(segs,mode,target){
  let acc=0,day=null
  for(const [m,a,b] of segs){
   if(m!==mode||b<=a)continue
   let t=a
   while(t<b){
    const end=Math.min(b,nextMidnight(t)),d=dayKeyOf(t)
    if(d!==day){day=d;acc=0}
    if(acc+(end-t)>=target)return t+(target-acc)
    acc+=end-t;t=end
   }
  }
  return null
 }
 // 单段时长达到 target 的那一刻。
 function spanReachTime(segs,mode,target){
  for(const [m,a,b] of segs)if(m===mode&&b-a>=target)return a+target
  return null
 }
 // 连续 n 天都留下记录时，第 n 天第一段开始的时刻。
 function streakTime(segs,n){
  // 与连续天数共用本地分日。真实时段按时间排列，跨日段从当天零点算起。
  let count=0,expected=null
  for(const {list} of splitByLocalDay(segs).values()){
   const first=list[0][1],day=localMidnight(first)
   count=day===expected?count+1:1
   if(count===n)return first
   expected=nextMidnight(day)
  }
  return null
 }
 function killTimeAt(segs,g,n){
  if((g.kills||0)<n)return null
  const tk=thresholdTimes(segs,WORK,KILL_STEP)
  return tk[n-1]!=null?tk[n-1]:null
 }
 function eliteTimeAt(segs,g){
  if(!((g.elite||0)>=1))return null
  const roll=seeded(g.seed==null?'':g.seed),tk=thresholdTimes(segs,WORK,KILL_STEP)
  for(let i=0;i<tk.length;i++){
   const seq=i+1
   if(roll('kill',seq)<eliteChanceAt(levelOf(seq*KILL_STEP/60000)))return tk[i]
  }
  return null
 }
 function nthFishTime(g,n){
  const firsts=Object.values(g.fish||{}).map(f=>f.first||0).filter(v=>v>0).sort((x,y)=>x-y)
  return firsts.length>=n?firsts[n-1]:null
 }
 // 成就第一次达成条件的时刻。能从记录还原就返回那一刻，否则返回 null，调用方退回写入时刻。
 function achievedAt(state,now,id){
  const segs=realSegs(segmentsAt(state,now)),g=state.growth||blankGrowth(),M=60000
  switch(id){
   case 'first':return reachTime(segs,WORK,KILL_STEP)
   case 'focus3':return reachTime(segs,WORK,NEED(3)*M)
   case 'rest3':return reachTime(segs,REST,NEED(3)*M)
   case 'island5':return reachTime(segs,null,NEED(5)*M)
   case 'triple':{const a=reachTime(segs,WORK,NEED(2)*M),b=reachTime(segs,REST,NEED(2)*M),c=reachTime(segs,FREE,NEED(2)*M)
    return a!=null&&b!=null&&c!=null?Math.max(a,b,c):null}
   case 'day8':return dayReachTime(segs,WORK,GOAL_MIN*M)
   case 'marathon':return spanReachTime(segs,WORK,240*M)
   case 'streak3':return streakTime(segs,3)
   case 'streak7':return streakTime(segs,7)
   case 'slime10':return killTimeAt(dropSegs(segs,state.dropHistory),g,10)
   case 'slime50':return killTimeAt(dropSegs(segs,state.dropHistory),g,50)
   case 'slime100':return killTimeAt(dropSegs(segs,state.dropHistory),g,100)
   case 'elite1':return eliteTimeAt(dropSegs(segs,state.dropHistory),g)
   case 'fish1':return nthFishTime(g,1)
   case 'fish4':return nthFishTime(g,4)
   case 'fish8':return nthFishTime(g,8)
  }
  return null
 }

 // 第 n 次奖励真正跨越阈值的时刻。返回的数组下标 n-1 对应第 n 次。
 function thresholdTimes(segs,mode,step){
  const out=[];let acc=0,next=step
  for(const [m,a,b] of segs){
   if(m!==mode||b<=a)continue
   let t=a
   while(next-acc<=b-t){t+=next-acc;acc=next;out.push(t);next+=step}
   acc+=b-t
  }
  return out
 }

 // 温泉印记：每累计 30 分钟真实休息一枚，每本地自然日最多 16 枚。
 // 进度跨日保留；当天封顶后不再积攒，次日零点从零重新计。以跨过门槛的那一刻归属日。
 const markGrants=(segs,history)=>markTimeline(dropSegs(segs,history))
 function markTimeline(segs){
  const out=[],counts=new Map()
  let acc=0
  for(const [m,a,b] of segs){
   if(m!==REST||b<=a)continue
   let t=a
   while(t<b){
    const end=Math.min(b,nextMidnight(t)),d=dayKeyOf(t)
    if((counts.get(d)||0)>=MARK_CAP){t=end;continue}
    const need=MARK_STEP-acc,step=end-t
    if(step>=need){
     const at=t+need,gd=dayKeyOf(at)
     t=at;acc=0;counts.set(gd,(counts.get(gd)||0)+1)
     out.push({at,day:gd})
    }else{acc+=step;t=end}
   }
  }
  return out
 }

 function computeDue(state,now){
  const segs=dropSegs(segmentsAt(state,now),state.dropHistory),g=state.growth||blankGrowth(),ms=sumsOf(segs)
  const earnedK=Math.floor(ms[WORK]/KILL_STEP),earnedC=Math.floor(ms[FREE]/CATCH_STEP)
  const givenK=timedKills(g),givenC=Math.max(g.catchGiven||0,g.catches||0)
  const givenM=Math.max(g.markGiven||0,g.marks||0)
  const tk=thresholdTimes(segs,WORK,KILL_STEP),tc=thresholdTimes(segs,FREE,CATCH_STEP),tm=markTimeline(segs)
  return{
   earned:{kills:earnedK,catches:earnedC,marks:tm.length},given:{kills:givenK,catches:givenC,marks:givenM},
   kills:Math.max(0,earnedK-givenK),catches:Math.max(0,earnedC-givenC),marks:Math.max(0,tm.length-givenM),
   killSeq:tk.slice(givenK).map((at,i)=>({seq:givenK+i+1,at})),
   catchSeq:tc.slice(givenC).map((at,i)=>({seq:givenC+i+1,at})),
   markSeq:tm.slice(givenM).map((o,i)=>({seq:givenM+i+1,at:o.at,day:o.day})),
   remainder:{work:ms[WORK]%KILL_STEP,free:ms[FREE]%CATCH_STEP}
  }
 }

 // 等级取阈值跨越那一刻的值：第 n 次讨伐跨越时有效掉落时长恰好是 25n 分钟，与打开页面的时刻无关。
 function buildEvents(state,now,rng){
  const due=computeDue(state,now),g=state.growth||blankGrowth()
  const roll=rng||seeded(g.seed==null?'':g.seed),base=state.saveId||'?',events=[]
  const arena=arenaOf(state.arena)
  let index=commonCount(arena,g)
  for(const {seq,at} of due.killSeq){
   const payload=encounter(arena,seq,index,roll)
   if(!payload.elite)index++
   events.push({id:base+':kill:'+seq,kind:'kill',seq,occurredAt:at,mode:WORK,source:'timer',
    payload})
  }
  for(const {seq,at} of due.catchSeq){
   const lake=lakeOf(state.lake)
   const k=pickKind(roll('catch',seq),lake.fish)
   events.push({id:base+':catch:'+seq,kind:'catch',seq,occurredAt:at,mode:FREE,source:'timer',
    payload:{lake:lake.id,name:k[0],art:k[1],color:k[3],size:sizeOf(roll('size',seq))}})
  }
  for(const {seq,at,day} of due.markSeq)
   events.push({id:base+':mark:'+seq,kind:'mark',seq,occurredAt:at,mode:REST,source:'timer',payload:{day}})
  return{due,events}
 }

 function streakOf(days,now){
  const has=k=>{const o=days.get(k);return !!o&&o.ms[0]+o.ms[1]+o.ms[2]>0}
  let cur=localMidnight(now)
  if(!has(dayKeyOf(cur))){cur=shiftDay(cur,-1);if(!has(dayKeyOf(cur)))return 0}
  let n=0
  while(has(dayKeyOf(cur))){n++;cur=shiftDay(cur,-1)}
  return n
 }
 // 历史上最长的连续天数。成就看它而不是「到今天为止」的连续天数：
 // 否则同一份记录，结算得晚了（中间断过一天）就领不到，与 streakTime 回溯的达成时刻也对不上。
 function bestStreakOf(days){
  let best=0,n=0,prev=null
  for(const o of days.values()){
   if(!(o.ms[0]+o.ms[1]+o.ms[2]>0))continue
   const day=localMidnight(o.list[0][1])
   n=prev!=null&&day===shiftDay(prev,1)?n+1:1
   best=Math.max(best,n);prev=day
  }
  return best
 }

 function stats(state,now){
  const segs=realSegs(segmentsAt(state,now)),days=splitByLocalDay(segs),g=state.growth||blankGrowth()
  const ms=sumsOf(segs),min=ms.map(v=>v/60000)
  const lv=min.map(levelOf),total=totalMinutesOf(ms)
  let longest=0,day8=false
  for(const [m,a,b] of segs)if(m===WORK)longest=Math.max(longest,(b-a)/60000)
  days.forEach(o=>{if(o.ms[WORK]>=GOAL_MIN*60000)day8=true})
  const known=new Set(KINDS.map(k=>k[0]))
  const kinds=Object.keys(g.fish||{}).filter(k=>{const f=g.fish[k];return known.has(k)&&(isObj(f)?f.n:f)>0}).length
  return{home:state.home||blankHome(),arm:armoryStats(state.armory||blankArmory()),ms,min,lv,total,totalLv:levelOf(total),longest,day8,streak:streakOf(days,now),bestStreak:bestStreakOf(days),
   kills:g.kills||0,catches:g.catches||0,marks:g.marks||0,kinds,elite:g.elite||0,
   killStep:KILL_STEP/60000,catchStep:CATCH_STEP/60000}
 }

 // 纯函数：返回下一份状态，不修改传入的 state。存档写不进去时调用方直接丢弃结果即可。
 function applyDue(state,events,now){
  const before=stats(state,now),g=state.growth||blankGrowth()
  const ng={...g,slimes:slimeCounts(g),ach:{...g.ach},fish:{},events:[...(g.events||[])]}
  for(const [k,v] of Object.entries(g.fish||{}))ng.fish[k]={...v}
  const out={kills:0,catches:0,marks:0,elite:0,species:[],events:[],achieved:[],rewards:[],levels:[],changed:false}
  const batch=(g.batch||0)+1
  for(const ev of events){
   // 序号不大于游标说明这一笔已经结算过，重放时直接跳过，保证每个有效序号至多一次。
   const finish=ev.kind==='kill'&&ev.source==='heaven'
   if(ev.kind==='kill'&&ev.seq<=(finish?ng.lastFinish||0:ng.killGiven||0))continue
   if(ev.kind==='catch'&&ev.seq<=(ng.catchGiven||0))continue
   if(ev.kind==='mark'&&ev.seq<=(ng.markGiven||0))continue
   let rec={...ev,batch}
   if(ev.kind==='kill'){
    if(finish){
     if(ev.seq!==finisherSlot({...state,growth:ng},now)||ev.payload.elite||ev.payload.slime!==nextSlime({...state,growth:ng}))continue
     ng.lastFinish=ev.seq;ng.finishCount=(ng.finishCount||0)+1
    }else ng.killGiven=Math.max(ng.killGiven||0,ev.seq)
    ng.kills=(ng.kills||0)+1
    if(ev.payload.elite){ng.elite=(ng.elite||0)+1;out.elite++}
    const id=slimeOf(ev.payload.slime,ev.payload.elite).id
    ng.slimes[id]=(ng.slimes[id]||0)+1
    out.kills++
   }else if(ev.kind==='mark'){
    ng.markGiven=Math.max(ng.markGiven||0,ev.seq);ng.marks=(ng.marks||0)+1
    out.marks++
   }else{
    // 一条鱼一个事件一个标签：首次发现、刷新纪录、重复收获。旧档没有体长时这一条只作首个可信样本，不算刷新纪录。
    // 首次日期只在真正第一次钓到时写入；旧档有数量却没有日期时保持未知，不让后来的捕获冒充首次发现。
    const p=ev.payload,old=ng.fish[p.name]||{n:0,first:0,max:0}
    const tag=!old.n?'first':(old.max>0&&p.size>old.max?'record':'repeat')
    ng.fish[p.name]={n:old.n+1,first:old.n?old.first:ev.occurredAt,max:Math.max(old.max||0,p.size)}
    ng.catchGiven=Math.max(ng.catchGiven||0,ev.seq);ng.catches=(ng.catches||0)+1
    ng.lastCatch={name:p.name,art:p.art,size:p.size,color:p.color,tag}
    rec={...rec,payload:{...p,tag}}
    out.catches++;out.species.push({...ng.lastCatch,first:tag==='first',at:ev.occurredAt})
   }
   out.events.push(rec)
  }
  if(out.events.length){ng.events=[...ng.events,...out.events].slice(-MAX_EVENTS);ng.batch=batch}
  const next={...state,growth:ng},after=stats(next,now)
  for(const a of ACHS)if(!ng.ach[a.id]&&a.check(after)){
   const at=achievedAt(next,now,a.id)
   ng.ach[a.id]={occurredAt:at!=null?at:now,settledAt:now}
   out.achieved.push({...a,occurredAt:ng.ach[a.id].occurredAt,settledAt:now})
  }
  // Also reconcile saves from before milestone rewards. Never count a gift as a draw.
  for(const w of PRIZES){
   if(after.arm.draws<w.threshold||next.armory.owned.includes(w.id))continue
   next.armory={...next.armory,owned:[...next.armory.owned,w.id]}
   out.rewards.push(w)
  }
  LINES.forEach(([name,i])=>{if(after.lv[i]>before.lv[i])out.levels.push({line:name,level:after.lv[i]})})
  if(after.totalLv>before.totalLv)out.levels.push({line:'总等级',level:after.totalLv,title:titleOf(after.totalLv)})
  out.changed=!!(out.rewards.length||out.events.length||out.achieved.length||out.levels.length)
  return{state:next,result:out}
 }

 // 只提示核对，不截短、不切换、不删除任何记录。长休息本身不算异常。
 function detectAnomalies(state,now){
  const out=[],tail=state.log.length?state.log[state.log.length-1]:null
  const last=state.start!=null?state.start:(tail?tail[2]:0)
  if(last&&now<last)out.push({code:'clock-back',message:'设备时间早于上次记录，请校准系统时间。',detail:{last,now}})
  let prev=0
  for(const e of state.log){
   if(e[1]<prev)out.push({code:'overlap',message:'历史记录存在重叠或乱序。',detail:{at:e[1],prev}})
   prev=Math.max(prev,e[2])
  }
  if(state.start!=null&&tail&&state.start<tail[2])
   out.push({code:'overlap',message:'正在计时的时段与历史记录重叠。',detail:{start:state.start,prev:tail[2]}})
  for(const [m,a,b,src] of realSegs(segmentsAt(state,now)))
   if(m===WORK&&b-a>LONG_WORK)out.push({code:'long-work',message:'有一段专注超过 10 小时，请核对是否忘记暂停。',detail:{from:a,to:b,ms:b-a,source:src}})
  return out
 }

 function summary(state,now){
  const segs=segmentsAt(state,now),days=splitByLocalDay(segs),g=state.growth||blankGrowth()
  const total=sumsOf(segs),t=stats(state,now),eligible=dropSegs(segs,state.dropHistory),drops=sumsOf(eligible)
  const kinds=KINDS.map(([name,art,weight])=>{const f=g.fish[name]||{n:0,first:0,max:0}
   return{name,art,weight,n:f.n,first:f.first,max:f.max}})
  const grants=markTimeline(eligible),todayKey=dayKeyOf(now),ach=normAch(g.ach)
  return{
   schemaVersion:state.schemaVersion,saveId:state.saveId,revision:state.revision,now,
   todayMs:(days.get(todayKey)||{ms:[0,0,0]}).ms.slice(),
   totalMs:total,
   dropCapped:dropCapped(state,now),
   nextRewardMs:{kill:KILL_STEP-drops[WORK]%KILL_STEP,catch:CATCH_STEP-drops[FREE]%CATCH_STEP},
   levels:{lines:t.lv.slice(),minutes:t.min.slice(),total:t.totalLv,totalMinutes:t.total,
    title:titleOf(t.totalLv),streak:t.streak,rank:rankOf(t.total),
    ranks:LINES.map(([name,mode,tone])=>({name,mode,tone,minutes:t.min[mode],...rankOf(t.min[mode])}))},
   marks:{total:grants.length,today:grants.filter(o=>o.day===todayKey).length,cap:MARK_CAP},
   collection:{slimes:slimeCounts(g),finishCount:g.finishCount||0,kills:t.kills,elite:t.elite,catches:t.catches,firstKillAt:killTimeAt(eligible,g,1)||0,
    discovered:kinds.filter(k=>k.n>0).length,kinds},
   achievements:ACHS.filter(a=>!a.hidden||ach[a.id]).map(a=>{const r=ach[a.id]
    return{id:a.id,name:a.name,desc:a.desc,reward:a.reward,hidden:a.hidden,earned:!!r,occurredAt:r?r.occurredAt:0,settledAt:r?r.settledAt:0}}),
   events:(g.events||[]).slice().reverse(),
   warnings:detectAnomalies(state,now)
  }
 }

 // 补记预览：返回把 entry 写进 log 会带来的差异，不修改 state。手动记录只进统计，不发任何奖励。
 function previewBackfill(state,entry,now){
  const [m,a,b]=entry,src=entry[3]||'manual'
  if(!MODES.includes(m)||!isInt(a)||!isInt(b)||a<MIN_T||b<=a)return{ok:false,error:'补记时段无效'}
  if(b>now)return{ok:false,error:'不能补记未来的时间'}
  if(state.start!=null&&a<now&&b>state.start)return{ok:false,error:'与正在计时的时段重叠'}
  for(const e of state.log)if(a<e[2]&&b>e[1])return{ok:false,error:'与已有记录重叠'}
  const log=[...state.log.map(e=>e.slice()),[m,a,b,src]].sort((x,y)=>x[1]-y[1])
  const next={...state,log},s0=summary(state,now),s1=summary(next,now)
  const d0=computeDue(state,now),d1=computeDue(next,now)
  const p0=splitByLocalDay(segmentsAt(state,now)),p1=splitByLocalDay(segmentsAt(next,now))
  const byDay={}
  for(const k of new Set([...p0.keys(),...p1.keys()])){
   const x=p0.get(k)?.ms||[0,0,0],y=p1.get(k)?.ms||[0,0,0],d=y.map((v,i)=>v-x[i])
   if(d.some(v=>v))byDay[k]=d
  }
  return{ok:true,entry:[m,a,b,src],
   delta:{todayMs:s1.todayMs.map((v,i)=>v-s0.todayMs[i]),totalMs:s1.totalMs.map((v,i)=>v-s0.totalMs[i])},
   byDay,
   rewards:{kills:d1.kills-d0.kills,catches:d1.catches-d0.catches,marks:d1.marks-d0.marks},
   warnings:s1.warnings}
 }
 function applyBackfill(state,entry,now){
  const p=previewBackfill(state,entry,now)
  if(!p.ok)return p
  const log=[...state.log.map(e=>e.slice()),p.entry].sort((x,y)=>x[1]-y[1])
  return{...p,state:{...state,log}}
 }
 // 只允许撤销手动记录；真实计时和已领奖的记录保持只读。
 function removeManual(state,entry){
  const i=state.log.findIndex(e=>e[3]==='manual'&&e[0]===entry[0]&&e[1]===entry[1]&&e[2]===entry[2])
  if(i<0)return{ok:false,error:'找不到这条手动记录'}
  return{ok:true,state:{...state,log:state.log.filter((_,j)=>j!==i)}}
 }

 // strict 用于导入：数据不自洽就拒绝并说明原因。读取本机存档时用非严格，改为给出警告，避免把旧档挡在门外。
 function normalizeSave(raw,now,opts){
  const strict=opts?.strict!==false,warnings=[]
  const bad=error=>({ok:false,error})
  let s
  if(typeof raw==='string'){try{s=JSON.parse(raw)}catch{return bad('无法解析此文件，请选择 JSON 存档。')}}
  else s=raw
  if(!isObj(s))return bad('存档内容不是对象。')
  const ver=s.schemaVersion==null?1:s.schemaVersion
  if(!isInt(ver)||ver<1)return bad('存档版本号无效。')
  if(ver>SCHEMA)return bad('存档来自更新的版本（'+ver+'），当前页面无法读取。')
  if(!MODES.includes(s.mode)||!Array.isArray(s.log))return bad('缺少计时记录或场景编号')
  const limit=now+FUTURE_SLACK,log=[]
  let prev=0
  for(const e of s.log){
   if(!Array.isArray(e)||(e.length!==3&&e.length!==4))return bad('记录格式有误')
   const [m,a,b]=e,src=e.length===4?e[3]:'timer'
   if(!MODES.includes(m)||!isInt(a)||!isInt(b)||a<MIN_T||b<a)return bad('记录时间无效或有重叠')
   if(a<prev)return bad('记录时间无效或有重叠')
   if(b>limit)return bad('记录时间晚于当前时间，请检查系统时间。')
   if(typeof src!=='string')return bad('记录来源字段无效')
   log.push([m,a,b,src]);prev=b
  }
  if(s.start!=null&&(!isInt(s.start)||s.start<MIN_T||s.start<prev||s.start>limit))return bad('正在计时的时段无效')
  if(s.elapsed!=null&&(!isInt(s.elapsed)||s.elapsed<0))return bad('本次时长无效')
  const gg=isObj(s.growth)?s.growth:{}
  if(s.growth!=null&&!isObj(s.growth))return bad('成长数据格式有误')
  for(const k of ['killGiven','catchGiven','markGiven','kills','catches','marks','elite','finishCount'])
   if(gg[k]!=null&&(!Number.isInteger(gg[k])||gg[k]<0||gg[k]>1e9))return bad('奖励数据无效')
  if(gg.lastFinish!=null&&(!isInt(gg.lastFinish)||gg.lastFinish<0||gg.lastFinish>limit)||
     !!gg.lastFinish!==!!gg.finishCount)return bad('终结技时间有误。')
  for(const k of ['ach','fish','lastCatch'])if(gg[k]!=null&&!isObj(gg[k]))return bad('成长数据格式有误')
  for(const v of Object.values(gg.ach||{})){
   const ok=typeof v==='number'?(Number.isFinite(v)&&v>=0)
    :(isObj(v)&&Number.isFinite(v.occurredAt)&&v.occurredAt>=0&&Number.isFinite(v.settledAt)&&v.settledAt>=0)
   if(!ok)return bad('成就数据格式有误')
  }
  if(gg.events!=null&&!Array.isArray(gg.events))return bad('结算记录格式有误')
  const known=new Set(KINDS.map(k=>k[0])),fish={}
  const sizeOK=n=>n===0||(Number.isFinite(n)&&n>=12&&n<=48)
  for(const [k,v] of Object.entries(gg.fish||{})){
   // 未知鱼种原样保留：图鉴分母按当前全部鱼种计算，分子只数已知种类，但收藏不能因为降版而丢。
   if(!known.has(k))warnings.push({code:'unknown-fish',message:'图鉴中有未知鱼种：'+k,detail:{name:k}})
   if(typeof v==='number'){
    if(!Number.isInteger(v)||v<0||v>1e9)return bad('图鉴数据无效')
    fish[k]={n:v,first:0,max:0}
   }else if(isObj(v)){
    const n=v.n,first=v.first??0,max=v.max??0
    if(!Number.isInteger(n)||n<0||n>1e9||!Number.isFinite(first)||first<0||!Number.isFinite(max)||max<0)return bad('图鉴数据无效')
    if(!sizeOK(max)){
     if(strict&&known.has(k))return bad('图鉴中的体长超出范围：'+k)
     warnings.push({code:'size-range',message:'图鉴中的体长超出范围：'+k,detail:{name:k,max}})
    }
    fish[k]={n,first,max}
   }else return bad('图鉴数据无效')
  }
  if(gg.lastCatch&&!known.has(gg.lastCatch.name))
   warnings.push({code:'unknown-fish',message:'最近渔获的鱼种无效',detail:{name:gg.lastCatch.name}})
  const events=[]
  for(const ev of Array.isArray(gg.events)?gg.events:[]){
   const shaped=isObj(ev)&&typeof ev.id==='string'&&typeof ev.kind==='string'&&isInt(ev.seq)&&isInt(ev.occurredAt)&&isObj(ev.payload)
   if(!shaped){if(strict)return bad('结算记录格式有误');continue}
   if(ev.kind==='catch'&&!known.has(ev.payload.name))
    warnings.push({code:'unknown-fish',message:'结算记录中有未知鱼种：'+ev.payload.name,detail:{name:ev.payload.name}})
   events.push(ev)
  }
  const state={...blankState(),...s,v3:true,arena:arenaOf(s.arena).id,haven:havenOf(s.haven).id,lake:lakeOf(s.lake).id,sprites:s.sprites!==false,still:!!s.still,
   schemaVersion:SCHEMA,log,
   growth:{...blankGrowth(),...gg,slimes:slimeCounts(gg),ach:normAch(gg.ach),fish,events:events.slice(-MAX_EVENTS),
    batch:Number.isInteger(gg.batch)&&gg.batch>0?gg.batch:0,
    killGiven:timedKills(gg),catchGiven:Math.max(gg.catchGiven||0,gg.catches||0),
    markGiven:Math.max(gg.markGiven||0,gg.marks||0)}}
  if(!validLook(state.look))return bad('角色外观数据无效。')
  if(!validPlan(state.plan))return bad('每日目标的日期或时间无效。')
  if(!validHome(state.home,state.growth))return bad('家园等级、伙伴或鱼缸与收藏不符。')
  // Local calendar days can change after a time-zone move. Keep built sites
  // and require the current calendar to cover the cost before another build.
  if(state.home.levels.some(Boolean)){
   const c=commissions(state,now)
   if(c.spent>c.income)warnings.push({code:'home-cost',message:'星贝支出超过当前时区的委托收入，请核对时区和记录。'})
  }
  if(!isInt(state.revision)||state.revision<0)state.revision=0
  if(typeof state.saveId!=='string'||!state.saveId)state.saveId=null
  if(state.growth.seed!=null&&typeof state.growth.seed!=='string')state.growth.seed=String(state.growth.seed)
  // 游标不得超过真实记录能支撑的应得数；手动记录不算。超了只发不收，但读档时不能因此把旧档判死。
  const segs=log.map(e=>e.slice())
  if(state.start!=null&&state.start<now)segs.push([state.mode,state.start,now,'timer'])
  const real=segs.filter(e=>e[3]!=='manual'),ms=sumsOf(real)
  if(s.armory==null){
   // V5.2 and V5.3 granted both weapons to everyone. Preserve them in old saves.
   state.armory=blankArmory()
   state.armory.owned.push('wand','sword')
   state.armory.equipped='wand'
  }else{
   const a=s.armory
   if(!isObj(a)||!Array.isArray(a.owned)||!a.owned.every(id=>weaponOf(id))||
      !starters.every(id=>a.owned.includes(id))||new Set(a.owned).size!==a.owned.length||
      !a.owned.includes(a.equipped)||!isInt(a.draws)||a.draws<0||!isInt(a.spentMs)||a.spentMs<0||
      a.spentMs<a.draws*DRAW_STEP||(!a.draws&&a.spentMs!==0))return bad('武器库记录有误。')
   if(a.spentMs>ms[WORK]){
    if(strict)return bad('武器抽取记录超过实际工作时长。')
    warnings.push({code:'armory-ahead',message:'抽取记录超过工作时长，请核对设备时间。'})
   }
   state.armory={owned:[...a.owned],equipped:a.equipped,draws:a.draws,spentMs:a.spentMs}
  }
  for(const w of PRIZES){
   if(state.armory.draws<w.threshold&&(state.armory.owned.includes(w.id)||state.growth.ach[w.feat]))
    return bad('成就奖励与累计抽取次数不符。')
  }
  if(s.upgrades!==undefined){
   if(!isObj(s.upgrades))return bad('武器升级记录格式有误。')
   state.upgrades={}
   for(const [id,rank] of Object.entries(s.upgrades)){
    if(!state.armory.owned.includes(id)||!isInt(rank)||rank<2||rank>maxRank(weaponOf(id)))
     return bad('武器等级与收藏不符。')
    state.upgrades[id]=rank
   }
  }
  if(gg.finishCount&&(!state.armory.owned.includes('heaven')||state.upgrades.heaven!==3||
    gg.finishCount>(gg.kills||0)-(gg.elite||0)||gg.lastFinish<MIN_T||
    gg.finishCount>Math.floor(ms[WORK]/SWING_MS)))return bad('终结技次数与专注记录或武器不符。')
  if(s.legacyRanks!==undefined&&!isObj(s.legacyRanks))return bad('旧版升级记录有误。')
  state.legacyRanks={...(s.legacyRanks??state.upgrades)}
  for(const [id,n] of Object.entries(state.legacyRanks)){
   if(!isInt(n)||n<2||!Object.hasOwn(state.upgrades,id)||n>state.upgrades[id])return bad('旧版升级记录与当前等级不符。')
  }
  // Freeze the migration boundary once, never moving it on future imports.
  if(s.dropHistory===undefined)state.dropHistory=legacyHistory(state,real)
  else if(!isObj(s.dropHistory))return bad('历史掉落记录无效。')
  else if(Object.keys(s.dropHistory).length){
   // An imported cutoff cannot extend past the corresponding payout.
   const paid=strict?legacyHistory(state,real):null
   for(const [key,t] of Object.entries(s.dropHistory)){
    if(![...dropKeys,...resourceKeys].includes(key)||!isInt(t)||t<MIN_T||t>limit||
     (strict&&t>(paid[key]||0)))return bad('历史掉落记录无效。')
   }
  }
  const eligible=dropSegs(real,state.dropHistory),drops=sumsOf(eligible)
  const resources=resourceMs(state,now,real)
  if(state.armory.spentMs>resources[WORK]&&state.armory.spentMs<=ms[WORK]){
   if(strict)return bad('抽取进度超过有效专注时长。')
   warnings.push({code:'charge-ahead',message:'抽取进度超过有效专注时长。'})
  }
  if(s.upgrades!==undefined){
   const balance=upgradeBalance(state,resources[REST])
   if(balance.cores<0||balance.minutes<0){
    if(strict)return bad('武器升级消耗超出讨伐或休息记录。')
    warnings.push({code:'upgrade-ahead',message:'升级消耗超出记录，请核对设备时间。'})
   }
  }
  const capK=Math.floor(drops[WORK]/KILL_STEP),capC=Math.floor(drops[FREE]/CATCH_STEP),capM=markTimeline(eligible).length
  if(state.growth.killGiven>capK||state.growth.catchGiven>capC||state.growth.markGiven>capM){
   if(strict)return bad('奖励游标超过累计时长，记录与奖励不一致。')
   warnings.push({code:'cursor-ahead',message:'已发放的奖励多于记录能支撑的数量，请核对记录是否完整。',
    detail:{killGiven:state.growth.killGiven,capK,catchGiven:state.growth.catchGiven,capC,markGiven:state.growth.markGiven,capM}})
  }
  return{ok:true,state,migrated:ver<SCHEMA,warnings,
   missing:{armory:s.armory==null,saveId:state.saveId==null,seed:state.growth.seed==null}}
 }

 return{finisherSlot,finisherEvent,SWING_MS,FINISH_CHANCE,defaultLook,LOOK_LIMITS,validLook,defaultPlan,validTargets,goalsAt,setGoals,SITES,BUILD_COST,DAILY,TANK_SIZE,blankHome,commissions,changeHome,RANKS,COST,dropCores,maxRank,rankOfWeapon,upgradeInfo,upgradeBalance,upgradeWeapon,ARENAS,HAVENS,SLIMES,arenaOf,havenOf,slimeOf,nextSlime,STANDARD_WEAPONS,PRIZES,DRAW_POOL,WEAPONS,weaponOf,blankArmory,charge,drawWeapon,DRAW_STEP,SCHEMA,MODES,WORK,REST,FREE,KILL_STEP,CATCH_STEP,MARK_STEP,MARK_CAP,GOAL_MIN,NIGHT,LONG_WORK,MAX_EVENTS,NEED,LINES,LAKES,lakeOf,KINDS,TITLES,ACHS,
  blankState,blankGrowth,ensureState,normalizeSave,normAch,
  localMidnight,shiftDay,nextMidnight,dayKeyOf,weekStartOf,weekEndOf,isNight,
  DROP_CAP,dropCapped,dropSegs,resourceMs,segmentsAt,segmentsInDay,splitByLocalDay,sumsOf,totalMinutesOf,realSegs,thresholdTimes,markGrants,goalOf,unrecorded,weekStats,weekCollection,
  computeDue,buildEvents,applyDue,stats,summary,detectAnomalies,achievedAt,
  previewBackfill,applyBackfill,removeManual,
  REMIND_MIN,REMIND_MAX,REMIND_DEFAULT,remindBlank,normalizeRemind,reminderDue,reminderClaim,splitRemindPrefs,
  levelOf,rankOf,titleOf,eliteChanceAt,seeded,hash32,freshId,freshSeed}
})()
if(typeof module!=='undefined')module.exports=ledger
