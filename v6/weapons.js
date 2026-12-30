// The visual tier is sampled once by the battle clock. Previews call draw directly.
function techniqueChance(w){
  return w.basic ? 0 : w.threshold ? .45 : .30
}
function techniqueRank(id,rank,random=Math.random){
  if(rank<3)return rank
  const chance=techniqueChance(ledger.weaponOf(id))
  return chance&&random()<chance ? 3 : 2
}
const reactions={
  leaf:'三段推退',moon:'月弧回拉',sun:'贯穿击退',sword:'冰封挑空',flame:'挑飞重砸',
  void:'瞬影折返',tide:'卷浪浮空',bloom:'花瓣托举',wand:'落星震地',forge:'裂地二连震',heaven:'剑阵连挑'
}
// Local pose offsets in native pixels. After landing, one smaller hop returns to
// the original anchor. Neither the foe nor the timing ledger changes position.
function masterReaction(id,age,room=30){
  if(age<0||age>=.94)return null
  const {min,max,sin,PI}=Math
  const arc=u=>4*u*(1-u)
  const hold=.065,land=.56
  const u=min(1,max(0,(age-hold)/(land-hold)))
  const rise=1-(1-u)**2
  let dx=0,lift=0
  switch(id){
    case 'leaf': dx=7*(3*u+sin(6*PI*u)*.26);lift=9*Math.abs(sin(3*PI*u));break
    case 'moon': dx=20*rise-24*sin(PI*u);lift=15*arc(u);break
    case 'sun': dx=30*(1-(1-u)**5);lift=6*arc(u);break
    case 'sword': dx=10*rise;lift=24*arc(min(1,u*1.7,.5+max(0,u-.69)*1.62));break
    case 'flame': dx=19*rise;lift=27*arc(u**1.55);break
    case 'void': dx=17*u+15*sin(2*PI*u);lift=13*sin(PI*u)**2;break
    case 'tide': dx=9*u+10*sin(4*PI*u);lift=25*arc(u);break
    case 'bloom': dx=14*u-6*sin(2*PI*u);lift=18*Math.sqrt(arc(u));break
    case 'wand': dx=16*rise;lift=15*arc(max(0,(u-.24)/.76));break
    case 'forge': dx=24*rise;lift=u<.58?22*arc(u/.58):10*arc((u-.58)/.42);break
    case 'heaven': dx=8*u;lift=31*arc(u)+4*Math.abs(sin(4*PI*u));break
  }
  const hop=max(0,(age-land-.065)/.315)
  dx=min(1,room/30)*dx*(1-hop)
  lift+=arc(hop)*(id==='forge'?6:10)
  return {dx,lift,frame:lift>1?2:1,dust:age-land}
}

// Native pixel weapon art. Grip, blade and projectiles all use stage coordinates.
function createArsenal({block,glow,spark,sprite,shadow,burst,echo,jolt,getLook}) {
  const ink='#190f2a', gold='#ffb630', white='#fffce6'
  const {min,max,round,sin,cos,sqrt,PI}=Math
  const clamp=x=>min(1,max(0,x))
  const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
  const dot=(x,y,c)=>block(x,y,1,1,c)
  const effects=createWeaponEffects({block,glow,spark,gem,line,dot,arrow,star})
  function gem(x,y,r,c) {
    for(let j=-r;j<=r;j++){
      const half=r-Math.abs(j)
      block(x-half,y+j,half*2+1,1,c)
    }
  }
  function line(x,y,X,Y,r,c) {
    const n=max(1,Math.ceil(Math.hypot(X-x,Y-y)))
    for(let i=0;i<=n;i++)gem(x+(X-x)*i/n,y+(Y-y)*i/n,r,c)
  }
  function arm(x,y,hx,hy) {
    const cloth=getLook?.()?.coat
    line(x+5,y-10,hx,hy,3,ink)
    line(x+5,y-10,hx,hy,2,cloth?'#'+avatar.colors.coat[cloth][0]:'#187883')
    line(x+5,y-11,hx,hy-1,1,cloth?'#'+avatar.colors.coat[cloth][2]:'#50d7ba')
  }
  function fist(x,y) {
    const skin=getLook?.()?.skin
    block(x-3,y-2,6,5,ink)
    block(x-2,y-1,4,3,skin?'#'+avatar.colors.skin[skin][1]:'#ff9459')
    block(x-2,y-1,3,2,skin?'#'+avatar.colors.skin[skin][0]:'#ffe0ad')
    dot(x+1,y-1,white)
  }
  const starArt=[
    '......l......',
    '.....lyl.....',
    '.....lyy.....',
    '....lyyyg....',
    'llllwwyyygggg',
    '.lywwwwyyyyg.',
    '..gywrwyygo..',
    '...grprygo...',
    '...gyrgygo...',
    '...gyggggo...',
    '..gggo.oggo..',
    '..go.....oo..'
  ]
  const palette={l:'#fffb96',w:white,y:'#ffdc43',g:'#ff9424',o:'#be4823',p:'#fff6d4',r:'#f63254'}
  function star(x,y) {
    for(const outline of [true,false])starArt.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.'){
        gem(x+i-6,y+j-6,outline?1:0,outline?ink:palette[row[i]])
      }
    })
  }
  // The grip, limb tips and nock share the same local coordinates during the draw.
  function bow(x,y,w,draw,tilt=0){
    const point=(u,v)=>[x+cos(tilt)*u-sin(tilt)*v,y+sin(tilt)*u+cos(tilt)*v]
    const bend=round(3*draw)
    for(const d of [-1,1]){
      const end=point(-6-bend,d*13)
      line(...point(-7-draw*10,0),...end,0,'#fff0c0')
      const limb=[point(0,0),point(1,d*4),point(-1-bend,d*8),point(-6-bend,d*12),end]
      for(const r of [2,1,0])for(let i=1;i<limb.length;i++)
        line(...limb[i-1],...limb[i],r,[w.light,w.dark,ink][r])
      gem(...end,1,w.basic?'#efb569':gold)
      if(!w.basic){
        gem(...point(1,d*4),3,ink)
        gem(...point(1,d*4),2,w.light)
        gem(...point(1,d*4),1,white)
        if(w.id==='leaf'){
          for(let j=0;j<2;j++)line(...point(1-bend,d*(5+j*3)),...point(5-bend-j,d*(8+j*3)),1,j?w.dark:w.light)
        }else if(w.id==='moon'){
          line(...point(-3-bend,d*10),...point(1-bend,d*13),1,w.light)
          dot(...point(2-bend,d*14),white)
        }else{
          for(let j=0;j<3;j++)line(...point(-2-bend,d*(6+j*2)),...point(5-bend-j,d*(7+j*3)),1,j%2?w.dark:w.light)
        }
      }
    }
    line(...point(0,-2),...point(0,2),1,'#723845')
  }
  function arrow(x,y,w){
    line(x-18,y,x,y,1,ink);line(x-18,y,x,y,0,w.basic?'#ffcf87':white)
    for(const d of [-1,1]){
      line(x-17,y,x-20,y+2*d,1,w.dark)
      line(x-15,y,x-18,y+2*d,0,w.light)
      line(x-4,y+d*2,x,y,1,ink)
      line(x-4,y+d*2,x,y,0,w.basic?'#e0e6e0':w.light)
    }
    gem(x-3,y,1,white)
  }
  function archer(x,y,t,p,pose,enemy,w){
    const lift=ease(p/.24)-ease((p-.83)/.35)
    const draw=ease(p/.45)-ease((p-.46)/.07)
    const kick=w.id==='sun'?4*sin(PI*clamp((p-.48)/.2)):0
    const hx=x+13+round(5*lift-kick),hy=y-12-round(lift*(w.id==='moon'?8:2))-(pose==='up'?1:0)
    shadow(x,y,11)
    sprite('mage-'+(lift>.45?'brace':pose),x-16,y-34)
    arm(x,y,hx,hy)
    bow(hx,hy,w,draw,w.id==='moon'?-.32*draw:0)
    fist(hx,hy)
    if(p<.48||p>1.05){
      if(w.basic||w.rank===1||p<.2||p>1.05)arrow(hx+11-round(10*draw),hy,w)
      if(p<.48)fist(hx-7-round(draw*10),hy)
    }
    if(w.rank===3)effects.master(w,hx+2,hy,enemy,y-10,p)
    if(w.rank===1)effects.novice(w,hx+2,hy,enemy,y-10,p)
    else effects.bowFlight(w,hx+2,hy,enemy,y-10,p)
  }
  function staff(x,y,tx,ty,w){
    const bx=x-round((tx-x)*.38),by=y+round((y-ty)*.38)
    line(bx,by,tx,ty,2,ink)
    line(bx,by,tx,ty,1,w.basic?'#884131':'#a54139')
    line(bx,by,tx,ty,0,w.basic?w.light:gold)
    gem(bx,by,1,w.basic?w.light:gold)
    if(w.basic){
      line(tx,ty,tx-3,ty-3,2,ink)
      line(tx,ty,tx+3,ty-4,2,ink)
      line(tx,ty,tx-3,ty-3,1,w.dark)
      line(tx,ty,tx+3,ty-4,1,w.light)
      gem(tx,ty-3,1,'#acf18a')
      return
    }
    const collarX=round(tx+(x-tx)*.47), collarY=round(ty+(y-ty)*.47)
    gem(collarX,collarY,3,ink)
    gem(collarX,collarY,2,gold)
    gem(collarX,collarY,1,'#21c5ce')
    dot(collarX,collarY,white)
    if(w.id==='wand')star(tx,ty)
    if(w.id==='bloom'){
      for(let j=0;j<5;j++){
        const a=j*PI*.4-PI/2,X=tx+cos(a)*4,Y=ty+sin(a)*4
        gem(X,Y,3,ink);gem(X,Y,2,w.dark);gem(X,Y-1,2,w.light)
      }
      gem(tx,ty,2,gold);gem(tx,ty,1,white)
    }
    if(w.id==='tide'){
      for(let i=0;i<10;i++){
        const r=min(i+1,10-i,4)
        gem(tx,ty+i-6,r+1,ink)
      }
      for(let i=0;i<9;i++){
        const r=min(i+1,9-i,4)
        block(tx-r,ty+i-6,2*r+1,1,i>4?w.dark:w.light)
      }
      gem(tx-1,ty-2,1,white);line(tx+2,ty,tx,ty+2,0,w.light)
    }
  }
  function caster(x,y,t,p,pose,enemy,targetY,w) {
    const charge=ease(p/.38), release=ease((p-.38)/.11), back=ease((p-.84)/.34)
    const held=charge-back, thrust=release-back
    const breath=pose==='up'&&held<.4?1:0
    const hx=x+11+round(held+thrust*3), hy=y-10-breath-round(held*5-thrust*4)
    const reach=w.id==='wand'?-4:w.id==='bloom'?3:8
    const drop=w.id==='wand'?-8:w.id==='tide'?12:6
    const tx=hx+round(6-3*held+reach*thrust), ty=hy-round(14+held-thrust*drop)
    shadow(x,y,11)
    sprite('mage-'+(held>.4?'cast':pose),x-16,y-34)
    arm(x,y,hx,hy)
    if(!w.basic)glow(tx,ty,11+held*7,w.light+'79')
    staff(hx,hy,tx,ty,w)
    fist(hx,hy)
    if (!w.basic&&t%2.4<.28)spark(tx+4,ty-5,1,white)
    if(w.rank===3)effects.master(w,tx,ty,enemy,targetY,p)
    if(w.rank===1)effects.novice(w,tx,ty,enemy,targetY,p)
    else effects.magic(w,tx,ty,enemy,targetY,p)
  }
  // Distinct silhouettes for the two achievement blades. Icons use the same grip.
  function relicSword(at,w,t,hand){
    const heavy=w.id==='forge'
    const length=heavy?25:27
    // Draw the blade from the point back towards the guard.
    for(const border of [1,0])for(let u=length;u>=4;u--){
      const r=heavy?min(4,Math.floor((length-u)*.72),u<9?3:4):
        min(u<10?2:1,Math.floor((length-u)*.5))
      line(...at(u,-r-border),...at(u,r+border),0,border?ink:w.dark)
      if(border)continue
      if(heavy){
        line(...at(u,-r),...at(u,-Math.floor(r*.44)),0,'#fff29d')
        line(...at(u,0),...at(u,r),0,'#ad3041')
        dot(...at(u,r),w.light)
        if(u>8&&u<21)dot(...at(u,0),'#62223e')
      }else{
        dot(...at(u,-r),white)
        dot(...at(u,0),w.light)
      }
    }
    for(const d of [-1,1]){
      if(heavy){
        line(...at(3,d*3),...at(7,d*6),2,ink)
        line(...at(3,d*3),...at(7,d*6),1,gold)
        line(...at(7,d*6),...at(11,d*6),1,'#f77222')
        line(...at(7,d*6),...at(10,d*6),0,white)
      }else{
        // Floating jade splinters run parallel to the central blade.
        const offset=round(sin(t*3+d))
        line(...at(11+offset,d*4),...at(20+offset,d*4),1,ink)
        line(...at(11+offset,d*4),...at(20+offset,d*4),0,w.light)
        gem(...at(22+offset,d*4),1,white)
        line(...at(4,d*2),...at(8,d*7),1,w.dark)
        line(...at(4,d*2),...at(8,d*7),0,white)
        line(...at(6,d*3),...at(1,d*6),0,gold)
      }
    }
    line(...at(-5,0),...at(4,0),2,ink)
    line(...at(-5,0),...at(4,0),1,heavy?'#9d3542':'#198d8f')
    gem(...at(-5,0),1,gold)
    for(const [r,color] of [[4,ink],[3,gold],[2,heavy?'#d73317':'#217994'],[1,white]])gem(...at(5,0),r,color)
    if(heavy)for(const u of [11,15,19])gem(...at(u,0),1,gold)
    if(hand&&t%2<.42)spark(...at(length-3,0),1,white)
  }
  function fissure(x,y,p){
    const f=(p-.52)/.5
    if(f<0||f>1)return
    const wave=sin(f*PI)
    for(const d of [-1,1])for(let j=0;j<5;j++){
      const k=clamp((f-j*.067)*2.2)
      const px=x+d*(2+j*4),r=round((15-j*2)*sin(k*PI))
      if(r<1)continue
      line(px,y,px+d*2,y-r,2,'#b22f26')
      line(px,y,px+d*2,y-r,1,'#ff8224')
      line(px,y,px+d,y-r+1,0,'#fff7a6')
      gem(px+d*3,y-r-4,1,gold)
    }
    if(wave>.2)glow(x,y-3,round(24*wave),'#ffad406b')
  }
  function swordRain(x,y,p){
    if(p<.05||p>1.16)return
    for(let j=-3;j<=3;j++){
      const delay=Math.abs(j)*.052
      const f=clamp((p-.25-delay)/.42)
      const enter=ease((p-.05-delay)/.15)
      if(!enter||p>.73+delay)continue
      const dx=7*j,dy=-35+Math.abs(j)*3
      const X=x+dx*(1-f*.81),Y=y+dy*(1-f*.92)-(1-enter)*5
      const ux=-dx/35,uy=-dy/35
      const at=(a,b=0)=>[X+ux*a-uy*b,Y+uy*a+ux*b]
      const len=round(11*enter)
      line(...at(-len),...at(0),1,'#11618b')
      line(...at(-len),...at(-1),0,'#8cfff2')
      line(...at(-4),...at(0),0,white)
      line(...at(-len+2,-2),...at(-len+2,2),0,gold)
      if(f===0)gem(...at(-len-2),1,'#defffc')
      else line(...at(-len-2),...at(-len-7),0,'#73fbe799')
    }
    if(p>.6){
      const f=(p-.6)/.56
      for(let i=0;i<10;i++){
        const a=i*PI*.2,r=4+f*20
        if(f<.87)spark(x+cos(a)*r,y+sin(a)*r*.53,round(1-f),'#83ffea')
      }
    }
  }
  // Rasterize the sword in the grip's coordinate frame. No image resampling.
  function sword(x,y,angle,t,w,hand=true) {
    const dx=cos(angle),dy=sin(angle)
    const at=(u,v)=>[x+u*dx-v*dy,y+u*dy+v*dx]
    if(w.threshold){
      relicSword(at,w,t,hand)
      if(hand)fist(x,y)
      return
    }
    const tip=at(24,0)
    const shine=6+(t%3)*17
    for(let j=min(-8,round(24*dy)-5);j<=max(8,round(24*dy)+5);j++){
      for(let i=min(-8,round(24*dx)-5);i<=max(8,round(24*dx)+5);i++){
        const u=i*dx+j*dy, v=j*dx-i*dy
        const width=w.basic?1.8:w.id==='flame'?3.6:w.id==='void'&&u>13&&u<17?1.35:2.7
        const r=min(width,(24-u)*(w.basic?1.2:.52))
        if(u<4||Math.abs(v)>r+1.12)continue
        let c=ink
        if(Math.abs(v)<=r)c=w.basic?(v<0?'#ffdc91':v<1?w.light:w.dark):
          v<-1.1||Math.abs(u-shine+v*.6)<1?white:v<0?w.light:v<1.7?w.dark:w.id==='void'?'#211843':w.light
        dot(x+i,y+j,c)
      }
    }
    for(const r of [2,1]){
      line(...at(-5,0),...at(5,0),r,r===2?ink:'#91344c')
      for(const s of [-1,1])line(...at(4,0),...at(6,s*5),r,r===2?ink:w.basic?w.dark:gold)
    }
    if(w.basic){
      line(...at(4,-4),...at(4,4),0,w.light)
      if(hand)fist(x,y)
      return
    }
    if(w.id==='flame')for(let i=0;i<3;i++)line(...at(7+i*4,-3),...at(10+i*4,-5),1,i%2?w.dark:w.light)
    if(w.id==='void')for(const s of [-1,1])line(...at(5,s*4),...at(10,s*5),1,w.light)
    for(const s of [-1,1])line(...at(5,s*2),...at(7,s*5),0,'#fff090')
    for(const u of [9,12,15])dot(...at(u,0),w.id==='sword'?'#3781db':white)
    gem(...at(-5,0),1,gold)
    gem(...at(5,0),3,ink)
    gem(...at(5,0),2,'#e7274a')
    gem(...at(5,0),1,'#ff7452')
    dot(...at(5,-1),white)
    if(t%3<.35)spark(...tip,1,white)
    if(hand)fist(x,y)
  }
  function trail(x,y,angle,p,w) {
    const fade=clamp((p-.57)/.16)
    const span=(angle+1.55)*(1-fade)
    for(let j=0;j<66;j++){
      const f=j/65, a=angle-span*f, r=26+2*sin(f*PI)
      const width=round((1-f*f)*(1-fade)*6)
      for(let k=0;k<=width;k++){
        const dist=r-k
        dot(x+dist*cos(a),y+dist*sin(a),k===0?w.dark:k<=2?w.light:k===3?white:w.dark)
      }
    }
    for(let j=0;j<7;j++){
      const a=angle-span*(j+1)/8,r=30+j%3
      dot(x+r*cos(a),y+r*sin(a),w.light)
    }
  }
  function fighter(x,y,t,p,pose,enemy,w){
    const blink=w.id==='void',leap=w.id==='flame',stab=w.basic
    const prep=ease(p/.28)
    const dash=blink?ease((p-.41)/.1):stab?ease((p-.375)/.16):ease((p-.27)/.24)
    const cut=w.id==='sword'?ease((p-.47)/.21):leap?ease((p-.405)/.16):ease((p-.39)/.22)
    const retreat=ease((p-.78)/.46)
    const active=prep-retreat, stride=dash-retreat
    const reach=stab?39:32
    const pivot=x+round(-2*(prep-dash)+(enemy-x-reach)*stride)
    const jump=leap?10*sin(PI*clamp((p-.22)/.32)):blink?0:3*sin(dash*PI)
    const air=round(jump+4*sin(retreat*PI))
    const leg=active<.19?pose:cut>.58&&retreat<.12?'slash':dash>.15?'stride':'brace'
    shadow(pivot,y,11-air*.42)
    if(w.rank>1&&blink&&p>.34&&p<.69){
      const fade=1-clamp((p-.5)/.19)
      for(let j=0;j<10;j++){
        const py=y-3-j*3
        const end=pivot+10-(7*j%11)
        line(end-(end-x+9)*fade,py,end,py,0,j%3?w.dark:w.light)
      }
    }else if(w.rank>1&&w.threshold&&p>.31&&p<.72){
      for(let i=0;i<5;i++){
        const u=clamp((p-.31)*2.5)
        block(pivot-17-round(u*9)-i%3,y-4-i*3,max(1,round((1-u)*10)),1,i%2?w.light:'#ffb68b')
      }
    }
    sprite('mage-'+leg,pivot-16,y-34-air)
    const pull=stab?7*(prep-ease((p-.47)/.065)):0
    const hx=pivot+11+round(2*active+3*stride-pull)
    const hy=y-air-10-(pose==='up'?1:0)-round(4*active-5*(cut-retreat))
    arm(pivot,y-air,hx,hy)
    const swing=cut-retreat
    let angle=-.91-.62*active+1.78*swing
    if(stab)angle=-.91+.91*active
    if(w.id==='sword')angle=-.91+1.26*active-1.82*swing
    if(leap)angle=-.91-1.09*active+2.28*swing
    if(blink)angle=-.91-.22*active+1.33*swing
    if(w.rank===1)effects.novice(w,hx,hy,enemy,y-10,p)
    else if(w.threshold){
      if(p>.4&&p<.73)trail(hx,hy,angle,p,w)
    }else effects.blade(w,hx,hy,angle,enemy,y,p)
    sword(hx,hy,angle,t,w)
    if(w.rank>1&&w.threshold&&p>.49&&p<.72){
      const f=(p-.49)/.23
      const r=round(12*sin(f*PI))
      line(enemy-r,y-10-r,enemy+r,y-10+r,1,w.light)
      line(enemy-r,y-10-r,enemy+r,y-10+r,0,white)
      spark(enemy,y-10,round(6*(1-f)),white)
    }
  }
  // Secondary strikes follow the airborne body, never the original target anchor.
  const follow={
   leaf:[.22,.39],moon:[.34],sun:[.16],sword:[.37],flame:[.54],void:[.19,.41],
   tide:[.19,.35],bloom:[.32],wand:[.18],forge:[.35,.55],heaven:[.16,.28,.40]
  }
  function impactAccent(w,X,Y,age,beat){
    if(age<0||age>=.18)return
    const u=age/.18,k=1-u,L=(beat===0?27:19)*(1+u*.42)
    const a=w.type==='bow'?(w.id==='moon'?-.54:.03):w.type==='wand'?-PI*.5:
      w.id==='flame'||w.id==='forge'?.96:w.id==='void'?.42:-.99
    const angle=beat%2&&w.type==='sword'?-a:a
    const dx=cos(angle),dy=sin(angle)
    glow(X,Y,26*k,w.light+'ba')
    if(w.type==='wand'){
      const rad=round(14+u*10)
      for(let i=0;i<24;i++){
        const q=i*PI/12,r=rad*(i%2?.85:1)
        const x=X+cos(q)*r,y=Y+sin(q)*r
        if(w.id==='bloom')gem(x,y,round(2*k),i%2?white:w.light)
        else line(x,y,x+sin(q)*5*k,y-cos(q)*5*k,0,i%3?w.light:white)
      }
    }else{
      for(const d of [-1,1]){
        for(let i=0;i<L;i++){
          const r=round(3.2*k*(1-i/L)**2),x=X+dx*i*d,y=Y+dy*i*d
          if(i<12*u)continue
          gem(x,y,r,w.light);dot(x,y,white)
        }
      }
    }
    for(let i=0;i<8;i++){
      const q=i*2.4+angle,r=5+u*(12+(i*5)%9)
      const x=X+cos(q)*r,y=Y+sin(q)*r+u*u*5
      line(x,y,x+cos(q)*5*k,y+sin(q)*5*k,0,i%3?w.light:white)
    }
  }
  function shock(w,x,y,age,pose){
    if(age<.145){
      const u=age/.145
      glow(x,y-10,24,w.light+'80')
      for(let j=0;j<8;j++){
        const a=j*PI/4+.28,r=5+14*u,R=r+12*(1-u)
        line(x+cos(a)*r,y-10+sin(a)*r,x+cos(a)*R,y-10+sin(a)*R,u<.43?1:0,j%2?white:w.light)
      }
      spark(x,y-10,round(7*(1-u)),white)
    }
    if(pose.dust>=0&&pose.dust<.24){
      const f=pose.dust/.24
      const heavy=['flame','forge','wand','heaven'].includes(w.id)
      // A ground wave expands from the landing point, leaving falling rock chips.
      for(let i=0;i<52;i++){
        const a=PI*i/26,D=(heavy?32:22)*sqrt(f)
        const X=x+pose.dx+cos(a)*D,Y=y+sin(a)*D*.17-1
        if(i%4>=f*3)dot(X,Y,i%2?w.light:white)
      }
      if(heavy)for(let i=0;i<9;i++){
        const X=x+pose.dx+(i-4)*(1+5*f),Y=y-(7+i*7%11)*4*f*(1-f)
        gem(X,Y,round((1-f)*2),i%2?w.dark:ink);dot(X,Y,w.light)
      }
      for(const sign of [-1,1]){
        const X=x+pose.dx+sign*(6+13*f)
        block(X-3,y-1,7,1,w.light)
        for(let i=0;i<3;i++)spark(X+sign*i*3,y-(3+i*2)*4*f*(1-f),f<.5?1:0,i===1?'#fff1ca':w.light)
      }
    }
  }
  function draw({x,y,t,phase:p,enemy,weapon,reward,slime,rank=1,room=30}){
    const w={...ledger.weaponOf(weapon),rank},melee=w.type==='sword', impact=p-(melee ? .535 : .86)
    const reaction=rank===3&&masterReaction(weapon,impact,room)
    const beats=rank===3?follow[w.id]:null
    const beat=beats?beats.filter(at=>at<=impact).length:0
    const age=beat?impact-beats[beat-1]:impact
    const vanish=rank===3 ? .32 : 0
    const gone=reward&&impact>=vanish&&impact<.96
    // Camera impulse is confined to the actors. Timer, controls and scenery stay still.
    const kick=reaction&&!gone&&age<.14?1-age/.14:0
    const landing=reaction&&!gone&&reaction.dust>0?1-clamp(reaction.dust/.12):0
    const power=beat?1.6:w.threshold?3.3:2.3
    const restore=(kick||landing)&&jolt?.(-cos(age*55)*kick*power,sin(age*70)*kick*power+landing*2)
    // Hold only the weapon on the contact frame, never the game clock.
    if(rank===3)p-=min(.065,max(0,impact))
    const pose=t%4.5>4.32?'wink':sin(t*4)>0?'up':'idle'
    const hit=impact>=0&&impact<.42
    // Return every species to the same hit point during a weapon strike.
    const flying=slime==='puff'||slime==='halo'
    const heavy=slime==='horn'||slime==='lava'||slime==='snow'
    const jump=t%(slime==='bolt'?1.45:heavy?3.2:2.6)
    const jumping=jump>.38&&jump<.86
    const idle=flying?5+3*sin(t*3):jumping?(heavy?4:8)*sin(PI*(jump-.38)/.48):0
    const lift=reaction?reaction.lift+idle*ease((impact-.8)/.14):idle*(1-ease(p/.35)+ease((p-1)/.28))
    const frame=reaction?reaction.frame:hit||(jump>.18&&jump<.38)||(jump>.86&&jump<1.01)?1:lift>.01?2:0
    if(!gone){
      const recoil=reaction?reaction.dx:hit?sin(impact*7.5)*(melee?6:4):0
      shadow(enemy+recoil,y,reaction?max(5,11-lift*.25):11-lift*.4)
      if(reaction&&echo&&impact>.09&&impact<.91){
        for(let i=3;i>0;i--){
          const prev=masterReaction(weapon,impact-.035*i,room)
          if(!prev||Math.hypot(prev.dx-recoil,prev.lift-lift)<2)continue
          echo(slime,prev.frame,enemy+prev.dx,y-prev.lift,i===1?w.light:w.dark,.37/i)
        }
      }
      if(reaction&&lift>3&&reaction.dust<0){
        for(let j=0;j<3;j++){
          const X=enemy+recoil-8+j*7,Y=y-lift-3+j%2*3
          line(X,Y,X-recoil*.32,Y+lift*.35,0,j===1?white:w.light)
        }
      }
      if(slime==='horn'||slime==='lava'||slime==='coal')glow(enemy+recoil,y-13-lift,21,'#ff531f87')
      if(slime==='queen'||slime==='halo'||slime==='crown'||slime==='horn'){
        for(let j=0;j<4;j++){
          const a=t*2+j*PI/2
          spark(enemy+recoil+cos(a)*14,y-15-lift+sin(a)*13,round(.5+.5*sin(a*3)),gold)
        }
      }
      sprite('foe:'+slime+':'+frame,enemy-13+recoil,y-23-lift)
    }
    if(melee&&rank===3)effects.master(w,x,y,enemy,y-10,p)
    if(rank>1&&w.id==='heaven')swordRain(enemy,y-10,p)
    if(rank>1&&w.id==='forge')fissure(enemy,y,p)
    if(melee)fighter(x,y,t,p,pose,enemy,w)
    else if(w.type==='bow')archer(x,y,t,p,pose,enemy,w)
    else caster(x,y,t,p,pose,enemy,y-10-(reaction?0:lift),w)
    if(reaction&&!gone){
      const X=enemy+reaction.dx,Y=y-lift
      shock(w,enemy,y,impact,reaction)
      if(age<.1)echo?.(slime,frame,X,Y,age<.05?white:w.light,.92*(1-age/.1))
      impactAccent(w,X,Y-10,age,beat)
    }
    if(gone){
      const exit=rank===3&&masterReaction(weapon,vanish,room)
      burst(enemy+(exit?exit.dx:0),y-10-(exit?exit.lift:lift),(impact-vanish)/(.96-vanish),'#ffec69')
    }else if(hit&&rank>1&&w.threshold)burst(enemy,y-10-lift,impact/.42,w.light)
    if(restore)restore()
  }
  function icon(w){
    if(w.type==='sword')sword(11,25,-PI/4,1,w,false)
    else if(w.type==='wand')staff(12,25,23,12,w)
    else {bow(20,16,w,0,-PI/4);line(9,26,26,9,1,ink);line(9,26,26,9,0,white);gem(26,9,2,w.light)}
  }
  return {draw,icon}
}
