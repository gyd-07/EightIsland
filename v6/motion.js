// The renderer reads the current scene and celebrates ledger events. It owns no timer or rewards.
const motion = (() => {
  const canvas = document.querySelector('#actors')
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const scene = document.querySelector('#panorama')
  let fires = [], layout = '', lakeId='dusk'
  const assets = new Map([...document.querySelectorAll('img[id^="sprite-"]')]
    .map(image => [image.id.slice(7), image]))
  const round = Math.round
  const pi = Math.PI
  let mode = 0, running = false, still = false, visible = false
  let started = 0, award = null, animation = 0, lastPaint = -100
  let width, height, floor, place, foe, look, buddy='cat'

  function resize() {
    const stage = scene.parentElement
    const w = stage.clientWidth, h = stage.clientHeight
    if (!w || !h) return
    // Each texel occupies an integer number of device pixels, including on Retina.
    const dpr = window.devicePixelRatio || 1
    const desired = Math.min(w/124,h/174)*dpr
    const scale = Math.max(1,Math.min(round(desired),Math.floor(w*dpr/112),Math.floor(h*dpr/(w/h<1?188:165)))) / dpr
    width = Math.ceil(w/scale)
    height = Math.ceil(h/scale)
    floor = round(height * (w/h <= .8 ? .604 : .636))
    stage.style.setProperty('--map-width',width*scale+'px')
    stage.style.setProperty('--map-height',height*scale+'px')
    stage.style.setProperty('--unit',Math.min(4,Math.max(2,scale))+'px')
    const clock=document.querySelector('time').getBoundingClientRect()
    const safeY=Math.ceil((clock.bottom+clock.height*.15)/scale)+2
    const safeX=Math.ceil(clock.width/(2*scale))+2
    const key=[mode,place,width,height,floor,safeY,safeX].join(':')
    if(key!==layout){
      layout=key
      scene.width=canvas.width=width
      scene.height=canvas.height=height
      ctx.imageSmoothingEnabled=false
      fires=drawScenery(scene,mode,floor,safeY,safeX,place)
    }
    schedule()
  }

  function flames(t) {
    for(const [x,y] of fires) {
      const wave=Math.floor(t*7+x)%4
      for(let j=0;j<8;j++){
        const heat=j<4?'#fffbb1':'#ffbd28'
        const shift=round(Math.sin(wave+j*.5))
        block(x-2+shift,y-j,Math.max(1,5-Math.floor(j*.6)),1,heat)
      }
      for(let i=0;i<6;i++){
        const drift=(t*.43+i*.17)%1
        block(x+Math.sin(i*33+drift*4)*4,y-8-13*drift,1,1,drift<.5?'#ffdb68':'#ff7635')
      }
    }
  }

  // The rack uses its own canvas and cannot trigger a reward or advance a timer.
  function painter(ctx){
    // Reuse a tiny mask for hit flashes and motion echoes, no filter on the UI.
    const mask=document.createElement('canvas')
    mask.width=34;mask.height=32
    const pen=mask.getContext('2d')
    function echo(slime,pose,x,y,color,opacity){
      pen.globalCompositeOperation='copy'
      pen.drawImage(slimeArt.frame(slime,pose),0,0)
      pen.globalCompositeOperation='source-in'
      pen.fillStyle=color;pen.fillRect(0,0,34,32)
      ctx.save();ctx.globalAlpha=opacity
      ctx.drawImage(mask,round(x)-17,round(y)-31);ctx.restore()
    }
    function jolt(x,y){
      ctx.save()
      ctx.translate(round(x),round(y))
      return ()=>ctx.restore()
    }
    function sprite(id, x, y) {
      if(id.startsWith('foe:')){
        const [,kind,frame]=id.split(':')
        ctx.drawImage(slimeArt.frame(kind,+frame),round(x)-4,round(y)-8)
        return
      }
      if(id.startsWith('mage-')){
        ctx.drawImage(avatar.frame(id.slice(5),look),round(x),round(y))
        return
      }
      const img = assets.get(id)
      if (!img?.naturalWidth) return
      ctx.drawImage(img, round(x), round(y))
    }
    function block(x,y,w,h,color) {
      ctx.fillStyle = color
      ctx.fillRect(round(x), round(y), w, h)
    }
    function spark(x,y,r,color) {
      block(x-r,y,2*r+1,1,color)
      block(x,y-r,1,2*r+1,color)
      block(x,y,1,1,'#fffbe6')
    }
    function shadow(x,y,r) {
      const radius=round(r)
      for(let i=-2;i<=2;i++){
        const span=radius-i*i
        block(x-span,y+i,2*span+1,1,'#100c287a')
      }
    }
    function glow(x,y,r,color) {
      const aura=ctx.createRadialGradient(x,y,0,x,y,r)
      aura.addColorStop(0,color)
      aura.addColorStop(1,'transparent')
      ctx.fillStyle=aura
      ctx.fillRect(x-r,y-r,r*2,r*2)
    }
    function burst(x,y,progress,color) {
      for(let i=0; i<13; i++) {
        const a=i*2*pi/13
        const r=progress*(17+i%4*3)
        spark(x+Math.cos(a)*r,y+Math.sin(a)*r+9*progress*progress,progress<.45?1:0,color)
      }
    }

    const tools={block,glow,spark,sprite,shadow,burst,echo,jolt,getLook:()=>look}
    return {...tools,arsenal:createArsenal(tools)}
  }
  const {block,glow,spark,sprite,shadow,arsenal}=painter(ctx)
  function preview(target,id,rank){
    const pen=target.getContext('2d')
    const art=painter(pen).arsenal
    const start=performance.now()
    const stillPhase=ledger.weaponOf(id).type==='sword'?.71:.69
    let last=-100
    function paint(now){
      if(!target.isConnected||!target.closest('dialog')?.open)return
      const frozen=still||reduced.matches||!visible
      if(frozen||now-last>=1000/24){
        const p=frozen?stillPhase:((now-start)/1000)%2.15
        last=now
        pen.clearRect(0,0,target.width,target.height)
        art.draw({x:46,y:60,t:1+p,phase:p,enemy:111,slime:'bud',weapon:id,rank,room:Math.max(0,target.width-111-15),reward:false})
      }
      if(!frozen)requestAnimationFrame(paint)
    }
    requestAnimationFrame(paint)
  }
  function particles(t) {
    const color = ['#daff84','#ffd587','#fff6bf'][mode]
    for (let i=0; i<width/8; i++) {
      const rate = 1.8 + (i%7)*.33
      const x = (i*57.4 + Math.sin(t*.74+i)*3 + width)%width
      const y = floor - ((i*63.1 + t*rate) % (floor*.9))
      const pulse = Math.sin(i*28+t*1.6)
      if (pulse<-.32 || y < height*.335) continue
      ctx.globalAlpha = .45+pulse*.5
      if (i%6===0 && pulse>.74) spark(x,y,1,color)
      else block(x,y,1,1,color)
    }
    ctx.globalAlpha = 1
  }
  let weapon='woodBow', rank=1, lastSwing=null, strike=null, sessionStart=null
  function equip(next,level,preview=false){
    weapon=next;rank=level
    canvas.dataset.rank=rank
    canvas.dataset.equipped=weapon
    if(mode!==0||!visible)return
    const now=performance.now()
    if(preview&&!award&&!still&&!reduced.matches){
      strike=null
      lastSwing=now
    }
    draw(now)
    schedule()
  }
  function battle(t,x,elapsed,now) {
    const reward=award?.kind==='kill'
    const id=reward?award.weapon:weapon,level=reward?award.rank:rank
    // Allow room for knockback without moving the target when the roll changes.
    const enemy=round(Math.min(width-(level===3?27:18),Math.max(x+44,width/2+Math.min(width*.201,height*.2))))
    const since=lastSwing==null?Infinity:Math.max(0,now-lastSwing)/1000
    const finishing=id==='heaven'&&level===3&&running
    const realTime=finishing?(Date.now()-sessionStart)/1000:0
    const clock=finishing?(realTime<5.2?5:realTime):lastSwing==null?t+1.9:since
    const phase=reward?elapsed:since<1.95?since:running&&!still&&!reduced.matches?clock%5.2:5
    const key=[id,level,lastSwing,Math.floor(clock/5.2)].join(':')
    if(phase<1.85&&strike?.key!==key)strike={key,tier:techniqueRank(id,level)}
    const tier=strike?.key===key?strike.tier:Math.min(2,level)
    const active=phase<(tier===3?1.85:1.26)
    canvas.dataset.clip=active?'attack':'idle'
    canvas.dataset.attackRank=active?tier:0
    const slime=reward&&elapsed<(tier===3?1.2:.9)?award.value:foe
    canvas.dataset.foe=slime
    arsenal.draw({slime,rank:tier,x:round(x),y:floor,t,phase,enemy,weapon:id,reward,room:Math.max(0,width-enemy-15)})
    // A visual receipt for an already committed kill.
    if(reward){
      const age=elapsed-(ledger.weaponOf(award.weapon).type==='sword'?.535:.86)
      if(age>0&&age<.95){
        const n=ledger.slimeOf(award.value).elite?3:1
        ctx.globalAlpha=Math.min(1,age*8,(.95-age)*6)
        for(let i=0;i<n;i++){
          const u=enemy+(i-(n-1)/2)*10*age,v=floor-11-30*age+6*age*age+i%2*5
          glow(u,v,10,'#53fff396')
          for(let j=-5;j<=5;j++){
            const r=Math.round((5-Math.abs(j))*.7)
            block(u-r-1,v+j,r*2+3,1,'#122547')
            block(u-r,v+j,r*2+1,1,'#1986ba')
            block(u-r,v+j,r+1,1,'#75ffdf')
          }
          spark(u-1,v-2,1,'#fffac1')
        }
        ctx.globalAlpha=1
      }
    }
  }
  function rest(t,x) {
    canvas.dataset.clip='rest'
    shadow(x,floor,11)
    sprite('mage-sleep',x-16,floor-34)
    if (!running || still || reduced.matches) return
    const p=t%3/3
    ctx.globalAlpha=Math.min(1,p*6,(1-p)*4)
    sprite(t%6<3?'heart':'bolt',x+6+2*Math.sin(p*pi*2),floor-26-p*16)
    spark(x+20,floor-20-p*16,1,'#ffe899')
    ctx.globalAlpha=1
  }
  function rod(x,y,endX,endY,weight,color) {
    const dx=endX-x, dy=endY-y
    const n=Math.max(Math.abs(dx),Math.abs(dy))
    for (let i=0; i<=n; i++)block(x+dx*i/n,y+dy*i/n,weight,weight,color)
  }
  // Surface life is cosmetic. It never consumes a reward roll or a timer event.
  function shoreline(t){
    const snow=lakeId==='ice',pink=lakeId==='sakura'
    if(pink||snow||lakeId==='lights'){
      for(let i=0;i<width/6;i++){
        const x=(width+i*53.78+Math.sin(i+t*.9)*6)%width
        const y=(i*29.45+t*(snow?6:pink?8:-3)%floor+floor)%floor
        if(y<height*.33)continue
        if(snow)block(x,y,1,1,'#ebfaff')
        else if(pink){
          block(x,y,2,1,'#ffb8d3')
          block(x+Math.cos(i+t),y+1,1,1,'#fff4ed')
        }else{
          if(y>floor-38)continue
          block(x,y,2,3,'#ff7738');block(x,y+1,2,1,'#ffef94')
        }
      }
    }else{
      particles(t)
      if(lakeId==='falls')for(const d of [.224,.78]){
        const span=Math.min(16,width*.052)
        for(let j=0;j<12;j++){
          const x=width*d+span*Math.sin(j*49)
          const p=(t*1.25+j*.43)%1
          block(x,floor-27-(1-p)*(floor-24)*(d<.3?.22:.32),1,2+j%3,'#e3ffff99')
          block(x,floor-24-6*Math.sin(p*pi),1,1,'#efffff')
        }
      }
    }
    const frozen=still||reduced.matches
    if(award||frozen)return
    const cycle=8,phase=t%cycle
    const x=round(width*(width<188?.81:.77)),y=floor+7
    const pool=ledger.lakeOf(lakeId).fish
    if(phase<.48||phase>2.8)return
    const p=(phase-.8)/1.45
    if(p>=0&&p<=1){
      ctx.save()
      ctx.beginPath();ctx.rect(0,0,width,y);ctx.clip()
      sprite(pool[Math.floor(t/cycle)%pool.length][1],x-14+(p-.5)*22,y+1-4*p*(1-p)*27)
      ctx.restore()
    }
    for(const [at,X] of [[.73,x-11],[2.04,x+11]]){
      const a=(phase-at)/.72
      if(a<0||a>1)continue
      ctx.globalAlpha=1-a
      for(let d of [-1,1]){
        block(X+d*a*10-4,y,8,1,'#dbfffc')
        block(X+d*a*8,y-8*Math.sin(a*pi),2,2,'#dbfffc')
        block(X+d*a*12,y-5*Math.sin(a*pi),1,1,'#fff')
      }
      ctx.globalAlpha=1
    }
  }
  function fish(t,x,elapsed) {
    const catchFish=award?.kind==='catch'
    canvas.dataset.clip=catchFish?'catch':'fishing'
    const p=catchFish?Math.min(elapsed/1.35,1):0
    const pull=Math.sin(p*pi)
    const bob=Math.sin(t*3)*(running?1.4:.5)
    const tip=x+35-pull*9, high=floor-23+Math.sin(t*2)-pull*12
    const hook=x+40+Math.sin(t*1.6)-pull*10, water=floor+3+bob-35*pull
    shadow(x,floor,11)
    rod(tip+1,high,hook,water,1,'#fff4d8')
    rod(x+7,floor-6,tip,high,3,'#29132b')
    rod(x+8,floor-6,tip+1,high+1,1,'#ffbc5c')
    sprite('mage-angler',x-16,floor-34)
    if (catchFish && p<1) {
      sprite(award.value||'fish-01',hook-14,water-5)
    } else {
      block(hook-6,water+2,15,1,'#ffedcf')
      block(hook-2,water-2,5,4,'#592443')
      block(hook-1,water-2,3,2,'#fb4843')
      block(hook-1,water,3,1,'#fff6c1')
      if (t%3<1)block(hook+8,water+4,4,1,'#ffeab7')
    }
  }
  function draw(now) {
    const frozen=still || reduced.matches
    const t=frozen ? 0 : Math.max(0, now-started)/1000
    if (award && (frozen||now-award.at>=1900)) award=null
    if(frozen)lastSwing=null
    const elapsed=award ? Math.max(0, now-award.at)/1000 : 0
    ctx.clearRect(0,0,width,height)
    flames(t)
    if(mode===2)shoreline(t)
    else if(!drawWeather(place,t,width,floor,{block,spark,glow}))particles(t)
    const distance=Math.min(width*.138,height*.178)
    const x=mode===0?width/2-distance:mode===1?width*.48:width/2-Math.min(width*.15,24)
    const catX=x-(mode===1?22:25)
    shadow(catX,floor+1,7)
    const catPose=mode===1?2:Math.floor(t*2)%2
    if(buddy==='cat')sprite('cat-'+catPose,catX-10,floor-16)
    else {
      const hop=mode===1?0:Math.max(0,Math.sin(t*4.2))
      const pose=hop>.3?1:mode===1||Math.sin(t*4.2)<-.75?2:0
      ctx.imageSmoothingEnabled=false
      ctx.drawImage(slimeArt.frame(buddy,pose),round(catX)-10,round(floor-19-4*hop),21,20)
      spark(round(catX),round(floor-21-4*hop),1,'#fff4a2')
    }
    if(mode===0)battle(t,x,elapsed,now)
    if(mode===1)rest(t,x)
    if(mode===2)fish(t,x,elapsed)
  }
  function frame(now) {
    animation=0
    if (!visible || !width || !height || document.hidden) return
    if(now-lastPaint>=1000/24 || still || reduced.matches){
      draw(now)
      lastPaint=now
    }
    if (!still && !reduced.matches) schedule()
  }
  function schedule() {
    if (!animation && visible && !document.hidden) animation=requestAnimationFrame(frame)
  }
  function sync(s) {
    if(s.mode!==0||!s.start||s.start!==sessionStart||!s.sprites||s.still)heavenArt.stop()
    sessionStart=s.start
    look=s.look||ledger.defaultLook()
    buddy=s.home?.buddy||'cat'
    canvas.dataset.buddy=buddy
    visible=s.sprites
    still=s.still
    const dest=[s.arena,s.haven,s.lake][s.mode]
    foe=ledger.nextSlime(s)
    if (mode!==s.mode || place!==dest || running!==!!s.start || !visible || still) {
      strike=null
      lastSwing=null
      award=null
      started=performance.now()
    }
    rank=ledger.rankOfWeapon(s,s.armory.equipped)
    canvas.dataset.rank=rank
    place=dest
    lakeId=s.lake
    mode=s.mode
    running=!!s.start
    resize()
    if (!visible) return
    draw(performance.now())
  }
  function finish(value,next){
    foe=next;strike=null;award=null;lastSwing=null
    if(!visible)return
    draw(performance.now())
    if(!still&&!reduced.matches)heavenArt.play(look,value)
  }
  function trial(){
    heavenArt.play(look,'bud',true,still||reduced.matches)
  }
  function play(kind,value,next) {
    if(next)foe=next
    if (!visible) return
    if (still || reduced.matches){
      if(next&&mode===0)draw(performance.now())
      return
    }
    if ((kind==='kill'&&mode===0)||(kind==='catch'&&mode===2)) {
      strike=null
      lastSwing=performance.now()
      award={kind,value,at:lastSwing,weapon,rank}
    }
  }
  addEventListener('resize',resize)
  addEventListener('pageshow',resize)
  document.addEventListener('visibilitychange',schedule)
  reduced.addEventListener('change',schedule)
  for(const image of assets.values()) image.addEventListener('load',schedule)
  return {sync,play,equip,preview,finish,trial}
})()
