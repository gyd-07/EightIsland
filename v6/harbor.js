// 288 × 116 pixel diorama. Every structure has a fixed foundation, so the
// skyline and shoreline can grow independently without moving the village.
const harbor=(()=>{
 const palettes={
  day:['4b93e3','6dd9fa','ffecca','fff8d5','bddffd','81a9d3','5586ae','3bced6','167fa9','145383','8bdf65','40a463','226276','164463','ffdaa0'],
  dusk:['604599','f07688','ffd07e','ffdda4','ec9096','b36689','794979','f29880','995493','483973','a8b749','529055','33576b','2e3259','ffbe76'],
  night:['101637','283d89','9981d6','9cb7f3','596cb3','3d4f94','293470','4c81bd','275496','132552','57b590','308376','225377','16294e','d89580']
 }
 const resolve=(sky,h)=>sky!=='auto'?sky:h<6||h>=20?'night':h>=17?'dusk':'day'
 function paint(canvas,h,t,sky,underwater=false,card=false){
  const g=canvas.getContext('2d'),W=288,H=116,round=Math.round,sin=Math.sin,cos=Math.cos
  g.imageSmoothingEnabled=false
  const [top,mid,bottom,cloud,shade,far,near,sea,deep,abyss,grass,lawn,leaf,pine,sand]=palettes[sky].map(c=>'#'+c)
  const ink='#231b3e',gold='#ffbd4a',sun='#fff7ac',white='#fffce1',red='#ed5151',wine='#8a334b'
  const night=sky==='night',lit=sky!=='day',wood='#a25547',cream=night?'#bea4af':'#ffda94'
  let seed=2647
  const rand=n=>{seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  const box=(x,y,w,b,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(b))}
  function line(x,y,X,Y,c,w=1){
   const n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y),1))
   for(let i=0;i<=n;i++)box(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,c)
  }
  function oval(x,y,w,b,c){
   for(let j=-b;j<=b;j++){
    const r=round(w*Math.sqrt(1-j*j/((b+.22)*(b+.22))))
    box(x-r,y+j,2*r+1,1,c)
   }
  }
  function wash(y,n,...colors){
   const grad=g.createLinearGradient(0,y,0,y+n)
   colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
   box(0,y,W,n,grad)
  }
  function star(x,y,r,c=white){box(x-r,y,r*2+1,1,c);box(x,y-r,1,r*2+1,c)}
  function glow(x,y,r,c){
   const a=g.createRadialGradient(x,y,0,x,y,r)
   a.addColorStop(0,c+'99');a.addColorStop(1,c+'00')
   box(x-r,y-r,2*r,2*r,a)
  }
  function fish(id,x,y,w,right){
   const img=document.getElementById('sprite-'+id)
   if(!img?.naturalWidth)return
   g.save();g.translate(round(x),round(y));g.scale(right?1:-1,1)
   g.drawImage(img,-w/2,-round(w*.29),w,round(w*.58));g.restore()
  }
  if(underwater){
   wash(0,H,'#4cded9','#187fab','#1a4483','#14224f')
   for(let i=0;i<16;i++){
    const x=rand(345),w=rand(20)+4
    for(let j=0;j<94;j++)box(x-j*.46+sin(t+i)*3,j,w+j*.15,1,'#cfffff0b')
   }
   for(let i=0;i<95;i++)box(rand(W),rand(9),rand(21)+1,1,'#c1fff754')
   for(let i=0;i<40;i++){
    const x=rand(W),y=(rand(H)+H-t*(3+i%4)%H)%H
    box(x+sin(t+i)*3,y,1+i%2,1,'#b7ffff99')
    if(i%5===0)box(x+sin(t+i)*3-1,y+1,1,2,'#b7ffff5a')
   }
   for(let i=0;i<40;i++)oval(rand(W),106,14,rand(25)+4,'#153767')
   for(let i=0;i<26;i++){
    const x=rand(W),r=rand(23)+8
    for(let j=0;j<r;j++)box(x+sin(t+j/6+i)*3,105-j,round(4-j/r*3),1,i%3?'#12938d':'#226479')
   }
   for(let i=0;i<3;i++)for(let x=0;x<W;x++)box(x,96+i*6+sin(x/24+i)*3+sin(x/8),1,26,['#e6b693','#a66c81','#513965'][i])
   for(let i=0;i<104;i++)box(rand(W),rand(17)+99,rand(3)+1,1,i%2?'#ffedb38a':'#552a6466')
   for(const x of [6,49,224,277]){
    for(let i=-2;i<=2;i++){
     const y=round(87+rand(14)),X=x+i*5,c=i%2?'#ff816e':'#e15476'
     line(x,105,X,y,c,3);line(X,y,X,y-5,c,3);box(X,y-5,3,1,'#ffcf8c')
     line(X,y,X+4,y-2,c,2)
    }
   }
   for(const x of [23,36,204,242,267]){
    for(let k=0;k<5;k++){
     const ht=12+rand(18)
     for(let j=0;j<ht;j++){
      const u=x+(k-2)*j*.26+sin(t*1.6+j*.24+k)*2
      box(u,102-j,Math.ceil(3*(1-j/ht)),1,k%2?'#21c3a5':'#12998f')
     }
    }
   }
   for(const x of [86,179,264]){
    for(let i=0;i<5;i++)line(x,105,x+7*cos(i*Math.PI*.4+.24),105+6*sin(i*Math.PI*.4+.24),'#ff9054',3)
    box(x,104,3,3,sun)
   }
   h.tank.forEach((id,i)=>{
    const a=t*(.45+i*.027)+i*2.3
    fish(id,54+(i%3)*88+sin(a)*24,30+Math.floor(i/3)*40+cos(a*1.8)*8,42,cos(a)>0)
   })
   return
  }
  const [mill,house,tower,dock]=h.levels
  wash(0,67,top,mid,bottom)
  if(night)for(let i=0;i<95;i++)star(rand(W),rand(49),sin(i+t*2)>.91?1:0,i%3?'#a3dbff':white)
  const sy=sky==='dusk'?45:23
  glow(45,sy,32,night?'#a8e5ff':'#ffed95')
  oval(45,sy,10,10,night?'#d6fcff':sun)
  if(night){oval(41,19,2,1,'#b1def3');oval(48,26,3,2,'#b1def3')}
  for(let i=0;i<11;i++){
   const x=(rand(365)+t*(i%3+1)*.8)%365-40,y=rand(34)+18
   for(let k=0;k<5;k++){
    const b=rand(7)+2
    oval(x+7*k,y-b/2,7+k,b+1,shade)
    oval(x+7*k,y-b/2-1,7+k,b,cloud)
   }
   box(x-7,y-1,47,2,cloud);box(x-12,y+1,55,3,shade);box(x+7,y+6,25,1,shade)
  }
  for(let i=0;i<2;i++){
   const c=i?near:far
   for(let x=0;x<W;x++){
    const y=57+i*7-8*sin(x/18+i)-4*cos(x/8+i)-2*cos(x*.43)+rand(3)
    box(x,y,1,Math.max(0,68-y),c)
    if(i&&rand(4)===0)box(x,y-rand(5),1,5,c)
   }
  }
  wash(64,52,sea,deep,abyss)
  for(let i=0;i<310;i++){
   const y=rand(51)+64
   box(rand(W)+sin(i+t*1.4)*3,y,rand(10)+1,1,i%2?'#ecfeff44':'#161e5d38')
   if(i%5===0)box(41+rand(36)-18+sin(i+t*2)*2,y,rand(11)+1,1,night?'#99f6ff99':'#fff2a8bb')
  }
  for(let i=0;i<3;i++){
   const x=(244+i*9+t*4)%310-10,y=25+i%2*5+2*sin(t+i)
   const v=sin(t*4+i)*2
   line(x-3,y-v,x,y,ink);line(x,y,x+3,y-v,ink)
  }
  // The island is built from stepped rock, a grass shelf and a lower beach.
  oval(140,93,98,13,'#171c4955');oval(140,89,98,12,'#b8ffffb0')
  oval(140,87,96,13,sand);oval(137,82,92,13,wood)
  for(let i=0;i<41;i++){
   const x=50+i*4.3,y=83+10*sin(i/40*Math.PI)
   box(x,y-12,5,12+rand(3),i%3?pine:leaf)
   box(x+1,y-6,2,rand(6),leaf)
  }
  oval(137,77,91,13,lawn);oval(137,74,90,13,grass)
  const tree=(x,y,size)=>{
   box(x-1,y-size,3,size,ink)
   for(let j=0;j<3;j++){
    const r=round(size*.48)-j,Y=round(y-size*.5-j*size*.32)
    for(let k=0;k<=r;k++){
     box(x-k,Y-r+k,2*k+1,2,pine)
     box(x-k,Y-r+k,Math.max(1,k+1),1,j===2?lawn:leaf)
    }
   }
  }
  for(let i=0;i<29;i++)tree(59+rand(149),65+rand(9),10+rand(18))
  for(let i=0;i<138;i++)box(rand(153)+62,68+rand(15),1+rand(3),1,i%4?lawn:sun)
  for(let k=0;k<10;k++)box(135+sin(k*.7)*6,70+k*2,11+k,2,sand)
  line(90,75,189,76,sand,4)
  const roof=(x,y,r,b,c)=>{
   for(let j=0;j<=b;j++){
    const s=round(j*r/b)
    box(x-s-1,y+j,s*2+3,2,ink)
    box(x-s,y+j,s*2+1,1,j%4===3?wine:c)
    box(x-s,y+j,2,1,gold)
   }
  }
  const windowAt=(x,y)=>{
   box(x-1,y-1,6,7,ink);box(x,y,4,5,lit?gold:'#71c9de')
   box(x,y,2,3,lit?sun:white);box(x+2,y,1,5,wood)
   if(lit)glow(x+2,y+2,7,gold)
  }
  const flag=(x,y,c)=>{
   box(x,y,1,12,ink);box(x,y-1,1,1,sun)
   for(let i=1;i<=10;i++)box(x+i,y+1+sin(i*.51+t*4),1,6-i*.4,c)
  }
  function bloom(x,y,r){
   oval(x,y,r+1,r,wine);oval(x,y-2,r,r-1,'#ed7893')
   oval(x-2,y-4,r-2,r-3,'#ffb4b3')
   for(let i=0;i<7;i++)box(x+rand(r)-r/2,y+rand(r)-r/2,2,1,'#ffe4af')
  }
  if(mill){
   const x=88,y=50-mill*3
   for(let j=y;j<73;j++){
    const r=6+Math.floor((j-y)/7)
    box(x-r,j,r*2+1,1,ink);box(x-r+1,j,r*2-1,1,cream);box(x+3,j,r-4,1,wood)
   }
   roof(x,y-10,10,10,red);box(x-3,65,6,8,wine);windowAt(x-2,55)
   if(mill>1){flag(x+6,y-14,gold);box(x-12,61,25,2,ink);box(x-12,60,25,1,gold)}
   for(let j=0;j<4;j++){
    const a=t*(.43+.12*mill)+j*Math.PI*.5+.45
    for(let k=2;k<14+mill*2;k++){
     const X=x+k*cos(a),Y=y+k*sin(a)
     if(k>=6)line(X,Y,X-4*sin(a),Y+4*cos(a),k%4===0?gold:mill===3?'#88fada':white,2)
     box(X,Y,2,2,wood)
    }
   }
   oval(x,y,3,3,ink);oval(x,y,2,2,gold)
  }else{tree(87,73,22);tree(98,74,16)}
  // A tent remains visible on a new island.
  if(!house){
   roof(137,51,17,21,'#f48b47');roof(137,59,7,13,wood);box(135,64,4,9,ink)
   flag(137,41,red);box(150,69,2,5,wood);box(149,67,4,3,sun)
  }else{
   const y=56-(house-1)*5
   if(house>1)for(const x of [111,163]){box(x-1,55,3,17,wood);bloom(x,53,10);bloom(x-6,57,7)}
   box(120,y,36,74-y,ink);box(122,y,32,72-y,cream)
   box(145,y-11,6,12,wine);box(144,y-12,8,3,ink)
   for(let k=0;k<4;k++){
    const p=(k+t*.65)%4;oval(147+p*2,y-15-p*4,round(1+p*.6),2,'#fff6ee99')
   }
   roof(138,y-16,21,16,house===3?'#367fa2':red)
   box(133,60,10,14,wood);box(135,62,6,12,ink);box(139,68,1,1,gold)
   windowAt(125,62);windowAt(146,62)
   if(house>1){windowAt(136,y-7);box(119,57,38,2,wood)}
   if(house===3)for(const x of [124,136,148])windowAt(x,49)
  }
  const tx=193
  if(tower){
   const y=47-6*tower
   if(tower===3){
    const dx=cos(t*.7)*106
    const steps=Math.max(1,Math.abs(round(dx)))
    for(let k=0;k<steps;k++)box(tx+k*Math.sign(dx),y-6-16*k/steps,1,5+22*k/steps,'#fff4a548')
   }
   for(let j=y;j<73;j++){
    const r=5+Math.floor((j-y)*.08)
    box(tx-r-1,j,r*2+3,1,ink);box(tx-r,j,2*r+1,1,Math.floor((j-y)/7)%2?red:cream)
    box(tx+2,j,r-1,1,'#62184866')
   }
   box(190,65,6,8,ink);box(185,y-10,17,11,ink);box(187,y-8,13,7,gold)
   box(192,y-8,3,7,white);roof(tx,y-17,10,7,red)
   box(183,y,21,2,ink);glow(tx,y-5,15,gold)
   if(tower>=2){flag(tx,y-26,red);windowAt(191,50)}
  }else{tree(tx,72,21);tree(tx+13,73,13)}
  for(const [x,r] of [[61,7],[107,5],[173,6],[209,5]]){
   box(x-1,74,3,8,wood);bloom(x,71,r)
  }
  for(let x=75;x<186;x+=8)if(x<128||x>153){
   box(x,78,2,6,wood);box(x,78,2,1,cream);box(x,80,8,2,cream)
  }
  for(let i=0;i<6;i++)box(132-i,85+i*2,19+2*i,2,i%2?cream:wood)
  if(dock){
   const end=225+8*dock
   for(let x=180;x<end;x+=7){box(x,84,6,5,wood);box(x,84,6,2,cream);box(x,89,7,2,ink)}
   for(let x=184;x<end;x+=14){box(x,82,3,13,wine);box(x,82,3,2,gold)}
   if(dock>=2){
    const x=253+3*sin(t*.5),y=96+sin(t*2)
    for(let j=0;j<6;j++)box(x-17+j,y+j,34-2*j,1,j===1?gold:ink)
    box(x,y-25,1,25,ink)
    for(let k=0;k<19;k++){
     box(x+2,y-23+k,1+k*.64,1,white)
     box(x-2-k*.6,y-21+k,1+k*.6,1,dock===3?red:cream)
    }
    if(dock===3){flag(x,y-32,gold);glow(x+2,y,12,gold)}
   }
  }
  const buddy=card?null:h.buddy==='cat'?document.getElementById('sprite-cat-0'):slimeArt.frame(h.buddy)
  if(buddy?.naturalWidth||buddy?.width)g.drawImage(buddy,148,73+round(sin(t*3)),14,12)
  if(night)for(let i=0;i<14;i++){
   const x=65+i*11+sin(t+i)*5,y=63+sin(i*3.4+t*.6)*14
   if(sin(t+i)>.15){box(x,y,1,1,sun);glow(x,y,3,gold)}
  }
  for(let i=0;i<15;i++)if(sin(t*1.7+i*2)>.38)star(11+i*19,103+sin(i*14)*8,1,sun)
 }
 return {resolve,paint}
})()
