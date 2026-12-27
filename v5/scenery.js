// All scenery and actors use one grid. Round once when placing each block.
function drawScenery(canvas, mode, floor, safeY, safeX, placeId='dusk') {
  const g = canvas.getContext('2d')
  const {width:w, height:h} = canvas
  const center = Math.floor(w/2)
  const narrow = w < 188
  const ink = '#101025'
  const round = Math.round
  const fires = []
  let seed = 563
  function rand(n) {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0
    return Math.floor(seed/4294967296*n)
  }
  const choose = list => list[rand(list.length)]
  function box(x,y,width,height,c) {
    g.fillStyle=c
    g.fillRect(round(x),round(y),round(width),round(height))
  }
  function stripe(x,y,r,c) {box(x-r,y,2*r+1,1,c)}
  function bevel(x,y,a,b,n,c) {
    for(let j=0;j<b;j++){
      const t=Math.max(0,n-Math.min(j,b-1-j))
      box(x+t,y+j,a-2*t,1,c)
    }
  }
  function oval(x,y,rx,ry,c) {
    for(let j=-ry;j<=ry;j++) stripe(x,y+j,round(rx*Math.sqrt(1-(j/(ry+.35))**2)),c)
  }
  function line(x,y,X,Y,c,k=1) {
    const size=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
    for(let i=0;i<=size;i++) box(x+(X-x)*i/size,y+(Y-y)*i/size,k,k,c)
  }
  function diamond(x,y,r,c) {
    for(let i=-r;i<=r;i++) stripe(x,y+i,r-Math.abs(i),c)
  }
  function glint(x,y,c) {box(x-1,y,3,1,c);box(x,y-1,1,3,c)}
  function light(x,y,size,color) {
    const glow=g.createRadialGradient(x,y,0,x,y,size)
    glow.addColorStop(0,color)
    glow.addColorStop(1,'transparent')
    box(x-size,y-size,size*2,size*2,glow)
  }
  function grass(x,y,dark,bright) {
    for(let i=0;i<4;i++){
      const high=2+rand(4)
      const start=x-4+i*2
      const end=start+i-1
      line(start,y,end,y-high,dark,2)
      line(start,y-1,end,y-high,bright)
    }
  }
  function crystal(x,y,n) {
    const r=round(n*.23)
    for(let j=0;j<n;j++){
      const a=Math.min(j,r,Math.floor((n-j)*.56))
      stripe(x,y-n+j,a+1,ink)
      stripe(x,y-n+j,a,j<r?'#b4fff4':'#176288')
      box(x-a,y-n+j,a,1,j<r+3?'#77ffe1':'#15cfbc')
    }
    box(x-1,y-n+2,1,r+1,'#fffce7')
  }
  function fire(x,y) {
    fires.push([x,y])
    light(x,y-4,28,'#ff8c2488')
    for(let i=0;i<11;i++) {
      const r=Math.max(0,round((10-i)*.46))
      stripe(x+(i>6?1:0),y-i,r,'#ff5521')
      if(i<7)stripe(x,y-i,round((7-i)*.46),'#ffac21')
      if(i<4)stripe(x,y-i,4-i>>1,'#fff894')
    }
  }
  function banner(x,y,len) {
    box(x-8,y-2,17,2,ink)
    box(x-8,y-2,17,1,'#be7b40')
    for(let j=0;j<len;j++) {
      const r=Math.min(6,len-j)
      stripe(x,y+j,r+1,ink)
      stripe(x,y+j,r,j<3?'#752140':'#ad2842')
      stripe(x,y+j,Math.max(0,r-2),'#cf3945')
      if(j>1 && r>1){
        box(x-r+1,y+j,1,1,'#ffb245')
        box(x+r-1,y+j,1,1,'#ffb245')
      }
    }
    const mid=y+Math.floor(len*.53)
    diamond(x,mid,3,'#fff293')
    diamond(x,mid,1,'#c33238')
    box(x,mid-5,1,11,'#ffc853')
  }
  function bricks(y,end,step,rows,palette,shade,edge) {
    for(let j=0;y<end;j++,y+=rows) {
      for(let x=center-(Math.ceil(center/step)+1)*step+(j%2?0:step/2);x<w;x+=step) {
        const color=choose(palette)
        box(x,y,step,rows,shade)
        bevel(x+1,y,step-1,rows-1,1,color)
        box(x+2,y,step-3,1,edge)
        if(rand(3)===0)box(x+3+rand(step-8),y+2,2+rand(3),1,edge)
        if(rand(5)===0) {
          const a=x+4+rand(step-8)
          line(a,y+rows-2,a+2,y+rows-4,shade)
          box(a+1,y+rows-5,1,2,shade)
        }
      }
    }
  }
  function column(x,base,top) {
    box(x-9,top,19,base-top,ink)
    for(let j=top;j<base;j+=11) {
      box(x-8,j,17,10,'#2e3557')
      box(x-8,j,13,9,'#505e78')
      box(x-7,j,2,9,'#677f90')
      box(x-7,j,14,1,'#8496a1')
      box(x-5+rand(7),j+6,3,1,'#414e6c')
    }
    for(const y of [base-9,top]){
      bevel(x-12,y,25,10,2,ink)
      bevel(x-11,y+1,23,7,1,'#364665')
      box(x-10,y+1,21,4,'#627588')
      box(x-9,y+1,19,1,'#90acac')
      box(x+6,y+2,5,5,'#435371')
    }
    diamond(x,top+16,5,ink)
    diamond(x,top+16,4,'#188e92')
    diamond(x,top+16,2,'#6affea')
    box(x,top+15,1,3,'#e9ffa6')
    for(let i=0;i<6;i++){
      const px=x-11+i*4
      box(px,top-1,4,2+rand(5),'#165754')
      const height=1+rand(4)
      box(px,top-height,4,height+rand(3),'#45955c')
      box(px,top-height,3,1,'#9ad85f')
      if(rand(4)===1)vine(px,top,3+rand(6))
    }
  }
  function vine(x,y,length) {
    box(x,y,1,length,'#103038')
    for(let k=0;k<length;k+=3){
      const left=rand(2)
      const c=choose(['#157463','#18504f','#358a57'])
      box(x-(left?2:0),y+k,3,2,c)
      box(x-(left?2:-2),y+k+2,1,1,c)
    }
  }
  function ruins() {
    const back=Math.min(floor-5,Math.max(floor-(narrow?22:18),safeY+40))
    const edge=floor+12
    const offset=Math.min(center-12,Math.max(58,round(w*.318)))
    bricks(0,back,24,10,['#273655','#24304b','#2c3a56','#293650'],'#171e38','#374765')
    box(0,0,w,back,'#060e2680')
    for(let y=back-57;y<back;y+=29){
      box(0,y,w,4,ink)
      box(0,y,w,2,'#35415c')
      box(0,y,w,1,'#435572')
    }
    // A recessed, stepped gate, with individually cut stones.
    const gateY=back-14
    light(center,back,60,'#1bdbbd88')
    for(let r=26;r>=17;r-=1){
      const color= r===26||r===18 ? ink : r===25?'#7393a0':r<21?'#293653':'#435777'
      oval(center,gateY,r,r-3,color)
      box(center-r,gateY,r*2+1,15,color)
    }
    for(let a=0;a<=8;a++){
      const t=Math.PI*a/8
      line(center+18*Math.cos(t),gateY-15*Math.sin(t),center+26*Math.cos(t),gateY-23*Math.sin(t),ink)
    }
    for(let s of [-1,1]){
      for(let j=1;j<=2;j++) box(center+s*22-4,gateY+6*j,9,1,ink)
      box(center+s*22-5,gateY,11,2,'#788d99')
    }
    diamond(center,gateY-20,6,ink)
    diamond(center,gateY-20,4,'#24bdab')
    diamond(center,gateY-20,2,'#a4ffe1')
    oval(center,gateY,15,13,'#125868')
    box(center-15,gateY,31,15,'#125868')
    for(let k=-13;k<=13;k++){
      const rise=round(Math.sqrt(169-k*k))
      box(center+k,gateY-rise,1,15+rise,'#1a9d96')
      box(center+k,gateY-rise+1,1,11+rise,'#11475b')
    }
    for(let j=0;j<4;j++){
      const r=11+j*3
      box(center-r,back-9+3*j,2*r+1,3,'#204063')
      stripe(center,back-9+3*j,r,'#63c6b0')
    }
    light(center,gateY,24,'#01f3d772')
    diamond(center,gateY,5,'#1ba59b')
    diamond(center,gateY,3,'#7dffee')
    diamond(center,gateY,1,'#f6ffd4')
    for(let s of [-1,1]){
      const x=center+s*offset
      if(offset>=55){
        const bx=Math.min(offset-19,Math.max(36,round(offset*.67)))
        const by=Math.max(back-45,bx-9>safeX?0:safeY+2)
        banner(center+s*bx,by,back-16-by)
      }else if(back-safeY>=51){
        banner(center+s*(offset-21),back-49,19)
      }
      column(x,back+2,Math.max(back-48,offset-13<safeX?safeY+4:0))
      if(w>215)column(center+s*(offset+37),back+3,back-43)
    }
    bricks(back+3,edge,20,9,['#59798a','#547483','#59768a','#506d82','#617e8b'],'#354560','#79939d')
    box(0,back+3,w,4,'#15274155')
    for(let j=0;j<4;j++)stripe(center,back+4+j*2,19-j*3,'#84ffdb31')
    for(let x=0;x<w;x+=3+rand(6)){
      if(Math.abs(x-center)<24)continue
      const n=rand(5)+2
      bevel(x-n,back+1-n,n*2,n+3,2,'#103942')
      bevel(x-n+1,back+1-n,n*2-2,n,1,'#207454')
      box(x-1,back+1-n,3,1,'#71b455')
      if(rand(2))grass(x,back+5,'#22534c','#7bbf54')
    }
    for(let s of [-1,1]){
      const x=center+s*offset
      oval(x,back+6,12,3,'#17223ea1')
      bevel(x-7,back-6,15,13,2,ink)
      box(x-5,back-5,11,9,'#6e5361')
      box(x-4,back-4,8,7,'#ac6944')
      box(x-2,back-2,5,6,'#4c3446')
      bevel(x-10,back-10,21,7,2,ink)
      box(x-8,back-9,17,2,'#ffd367')
      box(x-7,back-7,15,2,'#ad5836')
      fire(x,back-11)
    }
    bricks(edge,h,20,10,['#17243e','#1a2843','#21314c'],ink,'#354262')
    box(0,edge,w,2,'#8ba899')
    box(0,edge+2,w,3,'#364862')
    box(0,edge+5,w,1,ink)
    for(let x=0;x<w;x+=20){
      box(x,edge,1,5,'#304156')
      if(rand(3))vine(x+rand(14),edge+1,5+rand(13))
    }
    // Hanging leaves frame the stage, leaving the clock free.
    const canopy=[]
    for(let x=-1;x<w+8;x+=4+rand(7)){
      const len=round(3+Math.max(0,1-Math.min(x,w-x)/(w*.36))*h*.16)+rand(7)
      canopy.push([x,len])
      if(!rand(3))vine(x,len-2,5+rand(11))
    }
    for(let [i,shade] of ['#123343','#145455','#0c283a'].entries()){
      for(const [x,len] of canopy)bevel(x-7,-5,16,len+5-i*3+rand(3),4,shade)
    }
    for(const [x,len] of canopy){
      box(x-3,len-4,3,1,'#207164')
      if(rand(3))box(x-1,len-3,2,1,'#25816a')
    }
  }
  function pine(x,y,size,base,hi){
    if(size<21){
      for(let j=0;j<size;j++){
        const r=Math.floor(j*.245)
        stripe(x,y-size+j,r,base)
        if(r>0)box(x-r,y-size+j,1,1,hi)
      }
      return
    }
    box(x-1,y-size,3,size,base)
    for(let j=0;j<4;j++){
      const span=round(size*(.27+.032*j))
      for(let k=1;k<span;k++){
        const r=Math.floor(k*.58)
        const yy=y-size+round(j*size*.17)+k
        stripe(x,yy,r,base)
        if(k<span-2)box(x-r,yy,Math.max(1,r+rand(2)),1,hi)
        if(k%4===0)box(x-r-1,yy+1,2,1,hi)
        if(r>4 && k%6===3){
          const count=1+rand(3)
          for(let i=0;i<count;i++){
            const px=x-r+rand(2*r-3)
            box(px,yy,3,2,px<x?base:hi)
          }
        }
      }
    }
  }
  function outdoors(lake) {
    const horizon=floor-(lake?24:20)
    const sky=lake?['#23204a','#403678','#744982','#b85979','#ff885e','#ffb968','#ffde89']:
                   ['#10132f','#1c2050','#312775','#48338b','#744fb1','#a16abc','#e590c7']
    const bands=[0,.24,.43,.56,.7,.79,.92,1]
    sky.forEach((c,i)=>box(0,horizon*bands[i],w,Math.ceil(horizon*(bands[i+1]-bands[i]))+1,c))
    for(let j=1;j<7;j++){
      const y=round(horizon*bands[j])
      for(let x=0;x<w;x+=3) box(x,y-2+rand(5),4+rand(13),3,sky[j])
    }
    for(let j=0;j<w*.45;j++){
      const x=rand(w),y=rand(round(horizon*.72))
      if(!rand(12))glint(x,y,'#fff7ad')
      else box(x,y,1,1,choose(['#ffefc7','#906acc','#9f97dc']))
    }
    const sunX=lake?center+round(w*.102):round(w*(w<205?.31:.215))
    const sunY=lake?horizon-15:Math.max(round(horizon*.49),sunX+10>=center-safeX?safeY+10:0)
    if(lake){
      light(sunX,sunY,37,'#fff681b0')
      oval(sunX,sunY,12,12,'#fffdb7')
      for(let j=1;j<4;j++)stripe(sunX,sunY+4*j,13,'#ffb968')
    }else{
      light(sunX,sunY,21,'#fdceff3d')
      for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
        if(i*i+j*j<87 && (i-4)**2+(j+3)**2>=70)box(sunX+i,sunY+j,1,1,'#fff4bb')
      }
    }
    for(let j=0;j<w/20;j++){
      const x=rand(w),y=round(horizon*.6)+rand(19)
      if(Math.abs(x-sunX)<25 && Math.abs(y-sunY)<14)continue
      const color=lake?'#ffba79':'#9462b4'
      box(x-14,y,30,2,color)
      box(x-9,y-2,16,2,color)
      box(x-5,y-4,8,2,color)
      box(x-17,y+4,10,1,color)
    }
    for(let layer=0;layer<3;layer++){
      const hue=(lake?['#bc5e70','#834473','#523769']:['#674291','#473476','#2c295b'])[layer]
      for(let x=0;x<w;x++){
        const depth=Math.min(1,Math.abs(x-center)/center)
        let size=Math.max(2,round((22-6*layer)*(.5+depth)+Math.sin(.09*x+layer)*5+Math.cos(.24*x+layer)*2))
        if(!lake)size=Math.min(size,Math.max(3,horizon-sunY-13)+Math.max(0,Math.abs(x-sunX)-10))
        box(x,horizon-size,1,size,hue)
        if(!layer && size>22)box(x,horizon-size,1,2+rand(2),lake?'#ffb884':'#af84d6')
      }
    }
    for(let x=0;x<w;x+=2+rand(4)){
      if(Math.abs(x-sunX)<19 && (lake||horizon-sunY<26))continue
      pine(x,horizon+1,6+rand(10),'#28224b',lake?'#493563':'#352e68')
    }
    const surface=lake?['#ffbd60','#dd786d','#8d5977','#635280','#394774','#28365f','#172547']:
                       ['#bd79cd','#7d56af','#4c438c','#3b366e','#25274c']
    box(0,horizon,w,h-horizon,surface.at(-1))
    surface.forEach((c,i)=>box(0,horizon+i*6,w,6,c))
    for(let j=0;j<w*1.25;j++){
      const y=rand(43),x=rand(w)
      const glow=lake&&Math.abs(sunX-x)<rand(16)+2
      box(x,horizon+y,2+rand(9),1,glow?choose(['#ffdc82','#fff3ad','#ff975a']):choose(lake?['#f37f835c','#ffe6bd4c','#2524514d']:['#cf89d36c','#8fa3ed7d']))
    }
    for(let s of [-1,1]){
      const edge=s===1?w:0
      for(let i=0;i<4;i++){
        const a=round(w*.067*(4-i))
        if(lake&&s===1&&i<2)continue
        pine(edge-s*a,floor-9,26+i*7+rand(9),'#18203d',lake?'#30335a':'#252858')
      }
      pine(edge-s*2,floor-3,round(h*.53),'#101529',lake?'#253052':'#191f41')
    }
  }
  function camp() {
    outdoors(false)
    const earth=floor-12
    box(0,earth,w,h-earth,'#251b37')
    box(0,earth,w,30,'#48304b')
    box(0,earth+4,w,21,'#79475a')
    for(let j=0;j<w;j++)box(rand(w),earth+rand(28),1+rand(6),1,choose(['#d4765060','#46283f87']))
    const tent=round(w*.175)
    const base=floor-4
    const top=base-32
    line(tent-4,top-4,tent+5,top+5,'#5a3444',2)
    line(tent+4,top-4,tent-4,top+5,'#a4673e',2)
    for(let s of [-1,1]){
      line(tent,top+2,tent+s*28,base,'#f1ac79')
      box(tent+s*28-1,base-2,3,4,ink)
    }
    for(let j=0;j<33;j++){
      const len=round(j*.65)
      stripe(tent,top+j,len+1,ink)
      stripe(tent,top+j,len,'#dd6335')
      if(len>2)stripe(tent,top+j,len-2,'#fea747')
      if(len>4)stripe(tent,top+j,len-4,'#8a3939')
      if(len>6)stripe(tent,top+j,len-6,'#402337')
    }
    for(let s of [-1,1]){
      line(tent,top+8,tent+s*12,base-3,'#6e2d3b',3)
      line(tent,top+7,tent+s*12,base-5,'#cd5b38',2)
      line(tent+s*11,base-7,tent+s*9,base-1,'#f58f35',2)
      box(tent+s*12-2,base-8,5,2,'#ffca64')
    }
    box(tent-19,base,39,2,ink)
    box(tent-8,base-3,16,2,'#942b3d')
    box(tent-9,base-4,10,2,'#ff794b')
    line(tent-17,base,tent-27,base+3,'#c57a44')
    for(let i=0;i<4;i++){
      const x=tent-17+i*5
      box(x,base+1,4,1,'#f4984e')
    }
    const lampX=tent+(narrow?-16:16)
    bevel(lampX-3,base-7,7,9,1,ink)
    box(lampX-2,base-5,5,4,'#ff9e34')
    box(lampX-1,base-4,3,3,'#fff8b7')
    light(lampX,base-3,16,'#ff991683')
    const x=round(w*.72),y=floor-3
    oval(x,y,22,6,'#bc5b3b')
    oval(x,y,13,4,'#372033')
    for(let i=0;i<11;i++){
      const a=i*2*Math.PI/11
      const px=x+round(Math.cos(a)*12),py=y+round(Math.sin(a)*3)
      bevel(px-3,py-2,7,5,1,ink)
      bevel(px-2,py-2,5,3,1,'#896065')
      box(px-1,py-2,3,1,'#ffc179')
    }
    for(let s of [-1,1]){
      line(x-s*6,y-3,x+s*6,y+1,'#472036',3)
      line(x-s*6,y-3,x+s*6,y+1,'#b64624')
    }
    fire(x,y-2)
    for(let i=0;i<16;i++)grass(rand(w),floor+12+rand(7),'#24203c','#643956')
  }
  function lake() {
    if(placeId==='dusk')outdoors(true)
    else paintLake(placeId,{g,w,h,floor,safeY,rand,choose,box,stripe,oval,bevel,line,glint,light,pine})
    const frost=placeId==='ice',night=placeId==='lights'
    const deck=frost?['#3e567d','#768ead','#ddffff','#b1e4ff']:night?['#762438','#b94737','#ffad48','#ef692c']:['#9e4e3f','#d98550','#ffde84','#f8a75f']
    const end=center-3
    box(0,floor+4,end+1,6,ink)
    for(let x=end-13;x>-15;x-=14){
      box(x,floor-6,14,12,'#321d33')
      box(x+1,floor-6,13,11,deck[0])
      box(x+1,floor-6,13,9,deck[1])
      box(x+1,floor-6,13,1,deck[2])
      box(x+2,floor+2,11,1,deck[3])
      box(x+3,floor-2,4,1,frost?'#4b698c':'#b65d3f')
      box(x+2,floor-4,1,1,'#502338')
      box(x+1,floor+6,13,2,'#743a42')
    }
    for(let x=end-6;x>0;x-=32){
      box(x-3,floor+8,7,10,ink)
      box(x-2,floor+8,3,7,'#743945')
      stripe(x,floor+16,5,'#c39290')
      stripe(x-2,floor+18,3,'#6d6586')
    }
    for(let i=0;i<9;i++){
      const x=w-5-rand(round(w*.26)),y=floor+8+rand(16)
      if(frost){
        bevel(x-5,y,11,4,2,'#4678ad');bevel(x-5,y-1,11,3,1,'#cdfcff')
        continue
      }
      if(night){
        if(i%2)continue
        light(x,y-2,7,'#ff742980')
        stripe(x,y,3,'#cc3637');stripe(x,y-1,2,'#ff9417');box(x-1,y-4,3,3,'#ffef8a')
        continue
      }
      oval(x,y,5,2,'#182747')
      oval(x,y-1,5,1,'#2a8a80')
      stripe(x-1,y-2,2,'#8ec477')
      if(i%3===1) {
        diamond(x,y-4,2,'#ee6880')
        stripe(x,y-4,2,'#ffc6ac')
        box(x,y-5,1,1,'#fffaa2')
      }
    }
  }
  const custom=mode!==2&&drawRealm(placeId,{w,h,floor,safeY,safeX,center,narrow,ink,rand,choose,box,stripe,bevel,oval,line,diamond,glint,light,grass,crystal,fire,bricks,pine})
  if(!custom){
    if(mode===0)ruins()
    else if(mode===1)camp()
    else lake()
  }
  // The foreground keeps a consistent silhouette behind all three control bars.
  const leaves=custom?.[0]||['#103c44','#312649','#1c2448'][mode]
  const rim=custom?.[1]||['#196057','#513255','#314166'][mode]
  for(let x=-6;x<w+7;x+=3+rand(5)){
    const y=floor+21+rand(4)+round(5*Math.sin(x*3.14/w))
    const r=5+rand(5)
    bevel(x-r,y-4,2*r,12,4,leaves)
    if(!rand(3))grass(x,y-3,ink,rim)
    box(x-3,y-3,4,1,rim)
  }
  for(let x=0;x<w;x+=3) {
    const y=floor+23+round(4*Math.sin(x*3.14/w)+1.5*Math.sin(.23*x))+rand(3)
    box(x,y,3,h-y,ink)
    if(!rand(4))box(x,y-1,2,1,ink)
  }
  if(!mode&&!custom)for(let x of [round(w*.084),round(w*.916)]) {
    crystal(x-5,floor+28,10)
    crystal(x+4,floor+27,14)
    crystal(x+8,floor+29,8)
    light(x,floor+19,15,'#14ccdc42')
  }
  return fires
}
