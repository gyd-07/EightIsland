// Static layers share the stage's pixel grid and deterministic decoration seed.
// Keep bright landmarks clear of the clock, even on short landscape screens.
function drawRealm(id,{w,h,floor:F,safeY,center:C,ink,rand,choose,box,stripe,bevel,oval,line,diamond,glint,light,bricks,pine}){
 const {round,min,max,abs,sin,cos,PI}=Math
 const sides=[-1,1],H=F-24
 const edge=min(C-12,round(w*.34))
 function sky(colors){
  box(0,0,w,h,colors.at(-1))
  for(let i=0;i<colors.length-1;i++){
   const a=round(H*i/(colors.length-1)),b=round(H*(i+1)/(colors.length-1))
   box(0,a,w,b-a,colors[i])
   for(let x=0;x<w;x+=2+rand(6))box(x,b-rand(3),3+rand(8),3,colors[i+1])
  }
  for(let i=0;i<w*.62;i++){
   const x=rand(w),y=rand(H)
   if(!rand(12))glint(x,y,'#fff9ce')
   else box(x,y,1,1,choose(['#ffffff77','#ffd7ab77','#bfadff77']))
  }
 }
 function clouds(y,color,light){
  for(let x=-20;x<w;x+=20+rand(36)){
   const a=y+rand(12)
   for(let j=0;j<6;j++){
    const b=x+j*5,n=3+rand(5)
    oval(b,a,n+3,n,light);oval(b,a+2,n+4,n,color)
   }
   box(x-9,a+6,45,2,color)
   box(x-14,a+10,12+rand(22),1,light)
  }
 }
 function hills(y,c,amp,phase){
  for(let i=0;i<w;i++){
   const n=round(amp*(.54+.25*sin(i*.08+phase)+.16*sin(i*.17)+.09*cos(i*.29)))+rand(2)
   box(i,y-n,1,n+22,c)
  }
 }
 function water(y,z,colors,sx){
  box(0,y,w,z-y,colors[0])
  for(let j=y;j<z;j++){
   for(let x=rand(10);x<w;x+=4+rand(19))box(x,j,1+rand(8),1,choose(colors.slice(0,3)))
   if(sx!=null)stripe(sx-4+rand(9),j,2+rand(9),choose(colors.slice(3)))
  }
 }
 function deck(y,wood,shade,edge){
  box(0,y,w,h-y,ink)
  for(let j=0;j<6;j++){
   const b=y+j*6
   for(let x=-rand(32);x<w;x+=33){
    box(x,b,32,5,choose(wood));box(x,b,32,1,edge)
    box(x+2,b+2,1,1,shade);box(x+29,b+2,1,1,shade)
    box(x+3+rand(9),b+2+rand(2),5+rand(11),1,shade)
   }
  }
  box(0,y+23,w,2,ink)
  box(0,y+25,w,2,shade)
 }
 function tower(x,y,n,color,edge,roof){
  box(x-5,y-n,11,n,ink);box(x-4,y-n,9,n,color);box(x-4,y-n,2,n,edge)
  for(let i=0;i<13;i++)stripe(x,y-n-i,round((12-i)/1.8),roof)
  box(x,y-n-16,1,6,edge);glint(x,y-n-16,'#fff2bd')
  for(let j=4;j<n-1;j+=7)box(x-1,y-n+j,2,3,'#ffde8d')
 }
 function lantern(x,y){
  light(x,y,21,'#ff89276d')
  bevel(x-5,y-7,11,14,2,ink);bevel(x-4,y-5,9,10,2,'#dd3e33')
  box(x-2,y-5,5,10,'#ff913b');box(x-1,y-4,3,7,'#fff39b')
  stripe(x,y-6,3,'#e3a748');stripe(x,y+5,3,'#fab943')
  box(x,y+7,1,5,'#e64034');box(x-1,y+10,3,2,'#ec5b3a')
 }
 if(id==='forge'){
  sky(['#140f25','#28142c','#4c1834','#832336','#d44736','#ff8539'])
  const base=F-14
  hills(base-1,'#732037',36,3)
  for(const d of sides){
    const x=C+d*round(edge*.88),peak=H-(d===-1?16:11)
   for(let j=0;j<34;j++){
    const r=round(7+j*1.16)+rand(3)
    stripe(x,peak+j,r,'#381529')
    box(x-r,peak+j,round(r*.65),1,'#582034')
    if(j<24)for(const k of sides){
     const at=x+k*(4+round(j*.62+sin(j*.63)*1.6))
     stripe(at,peak+j,2,'#e84326');stripe(at,peak+j,rand(2),'#ffb326')
    }
   }
   light(x,peak,26,'#ff5a1885')
   oval(x,peak,9,2,'#ff7826');stripe(x,peak,7,'#ffed83')
   for(let j=0;j<24;j++){
    const a=x+rand(19)-9,b=peak-2-rand(17)
    box(a,b,1,1+rand(3),choose(['#ffa536','#ffeb70','#ff5025']))
   }
  }
  // Lava channels run downhill from the ridge to the near shore.
  for(let j=0;j<3;j++){
   for(let i=0;i<13;i++){
    const a=round(C+(j-1)*w*.205+sin(i*.7+j*4)*i*.5)
    stripe(a,base-15+i,1+round(i/5),'#b02b25')
    stripe(a,base-15+i,round(i/8),'#ff6124')
    if(i%3!==1)box(a,base-15+i,1,1,'#ffcc46')
   }
  }
  water(base-4,F+1,['#cd3022','#fa6016','#ffb122'])
  for(let x=0;x<w;x+=2){
   const n=round(3+2*sin(x*.13))+rand(3)
   box(x,base-n,2,n,'#27142a')
  }
  for(const d of sides){
   for(let j=0;j<2;j++){
    const x=C+d*(edge+12-j*17),end=F-36-j*17
    for(let b=-4;b<end;b+=7){
     bevel(x-2,b,5,9,1,ink);box(x-1,b+1,1,5,'#925354');box(x+1,b+2,1,4,'#422137')
    }
    diamond(x,end,6,ink);diamond(x,end,4,'#b6302d');diamond(x,end,2,'#ffca35')
    light(x,end,12,'#ff682c76')
   }
   const x=d<0?0:w-1
   for(let j=0;j<F;j++)box(x-(d>0?12:0),j,10+rand(6),1,'#211127')
  }
  box(0,F-6,w,h-F+6,ink)
  bricks(F-6,F+14,21,7,['#613646','#4f2e46','#663944'],'#271629','#ba5942')
  box(0,F-7,w,1,'#ffd04a')
  for(let x=3;x<w;x+=15+rand(24)){
   const n=6+rand(8)
   for(let j=0;j<n;j++)stripe(x+round(sin(j*.7)),F+14+j,j<4?2:1,j<3?'#ffdf49':'#ff6223')
  }
  return ['#462032','#cd4630']
 }
 if(id==='frost'){
  sky(['#0d173b','#132859','#1c407b','#257cb1','#54d5d8','#bcfcff'])
  hills(H+11,'#2a6f9e',27,6)
  const step=38
  for(let i=-Math.ceil(C/step);i<=Math.ceil(C/step);i++){
   const x=C+step*i,base=F-8,tip=F-70+abs(i%2)*10
   for(let j=0;j<base-tip;j++){
    const a=min(15,round(j*.71)),b=tip+j
    stripe(x,b,19,'#141e49')
    stripe(x,b,a+3,'#385487');stripe(x,b,a+2,'#9ddff9')
    stripe(x,b,a+1,'#193060');stripe(x,b,a,j<27?'#2774ab':'#21538a')
    if(j>6&&j<36){
     const k=round((15-abs(21-j))*.72)
     if(k>=0){
      stripe(x,b,k,'#a2fcff')
      if(k>1)stripe(x,b,k-1,'#2baace')
      if(k>4)stripe(x,b,k-4,'#d2ffff')
     }
    }
    if(j>20)for(let d of sides)box(x+d*9,b,1,1,'#122e6a')
   }
   for(const n of [36,50])stripe(x,tip+n,15,'#71bfe4')
   glint(x,tip+21,'#ffffff');light(x,tip+21,19,'#35deff77')
   const a=x+19
   box(a-2,0,5,base,'#253866');box(a-1,0,1,base,'#668eb9')
   for(let k=0;k<4;k++)diamond(a,base-8-k*16,2,'#a6f2ff')
   for(let k=0;k<3;k++)stripe(x,base-k*2,18,k%2?'#4171ae':'#8abbea')
  }
  for(let x=0;x<w;x+=7+rand(7)){
   const a=rand(13)+5
   for(let j=0;j<a;j++)stripe(x,j,round((a-j)*.27),j<4?'#3374a2':'#4487b9')
  }
  box(0,0,w,max(1,H-30),'#0812396b')
  for(const d of sides)for(let j=0;j<4;j++){
   const x=C+d*(edge+j*5),height=14+rand(28)
   for(let i=0;i<height;i++){
    const a=round(x+d*i*.17),r=min(5,round((height-i)*.35))
    stripe(a,F-5-i,r+1,'#142852');stripe(a,F-5-i,r,'#407cd8')
    box(a-r,F-5-i,r+1,1,'#6be7ff');box(a-r,F-5-i,1,1,'#edffff')
   }
  }
  bricks(F-7,h,27,8,['#4a74ac','#4267a1','#365893'],'#183666','#8ed6fa')
  box(0,F-8,w,2,'#cefffb')
  for(let x=0;x<w;x+=4+rand(5)){
   const r=rand(8)+3
   for(let j=0;j<r;j++)stripe(x,F+13+j,round((r-j)*.26),j<3?'#cafcff':'#76bddb')
  }
  return ['#1e345d','#62b8ef']
 }
 if(id==='cloud'){
  sky(['#102252','#163572','#245996','#398ccd','#74d9ed','#fef7be'])
  clouds(H-8,'#89c6e3','#f6ffdc')
  for(let i=-Math.ceil(C/80);i<=Math.ceil(C/80);i++){
   const x=C+i*80,y=H+(i%2===0?-1:-9)
   for(let j=0;j<20;j++){
    const a=round(24-j*1.2)+rand(3)
    stripe(x,y+j,a,'#365783');box(x-a,y+j,a,1,'#55769a')
   }
   for(const d of sides)tower(x+12*d,y,9+rand(9),'#8e91a4','#e4ceab','#5551a1')
   tower(x,y,17+rand(6),'#b3b5bd','#ffe7a6','#456298')
   stripe(x,y,24,'#386859');stripe(x,y-1,23,'#ace36b')
   for(const a of [x-11,x+9]){
    box(a,y,4,26,'#4ca7db');box(a,y,1,26,'#cbfffe')
   }
  }
  clouds(F-10,'#6b9fd3','#b2edfa')
  // A striped balloon hangs above the cloud bank.
  const bx=C+min(51,edge-7),by=max(safeY+11,F-55)
  for(let j=-10;j<=10;j++){
   const r=round(9*Math.sqrt(1-(j/11)**2))-max(0,round(j*.22))
   stripe(bx,by+j,r+1,'#573454');stripe(bx,by+j,r,'#d9464b')
   stripe(bx,by+j,round(r*.7),'#ffe59b');stripe(bx,by+j,round(r*.35),'#ff6c40')
  }
  for(const d of sides)line(bx+d*3,by+9,bx+d*2,by+15,'#442947')
  box(bx-3,by+14,7,5,'#563047');box(bx-2,by+14,5,3,'#d28948')
  for(const d of sides){
   const x=C+d*edge
   for(let j=0;j<12;j++){
    const a=x+d*j
    box(a,F-38+round(sin(j*.32)*2),1,12-j*.6,'#d13251')
    box(a,F-36+round(sin(j*.32)*2),1,1,'#ffb335')
   }
   box(x-1,F-40,3,37,ink);box(x,F-39,1,35,'#efa556')
   diamond(x,F-41,3,'#fff590')
   for(let j=0;j<5;j++)stripe(x,F-5-j*2,8-j,j%2?'#ad7580':'#ffe499')
  }
  bricks(F-5,h,21,7,['#aa7777','#b78376','#a67170'],'#694561','#ffd794')
  for(const j of [-6,12,14])box(0,F+j,w,1,'#ffdf85')
  for(let x=C-20*Math.ceil(C/20);x<w;x+=20){
   diamond(x,F+14,4,'#502c5f');diamond(x,F+14,3,'#fece6d');diamond(x,F+14,1,'#2dbccb')
  }
  return ['#283660','#6583b2']
 }
 if(id==='spa'){
  sky(['#211737','#3a204e','#603262','#9a4c7d','#f08396','#ffb492'])
  const moonY=max(H-20,safeY+10)
  light(C,moonY,30,'#ffda9a77');oval(C,moonY,10,10,'#fff7c8')
  hills(H+3,'#764471',21,3)
  for(let x=0;x<w;x+=5+rand(5))pine(x,H+6,8+rand(14),'#382b54','#52375f')
  // A vermilion gate above the far bank.
  for(const d of sides){
   box(C+d*15-2,H-11,5,20,'#51253b');box(C+d*15-1,H-11,2,19,'#e76446')
  }
  for(const j of [-6,-13]){
   stripe(C,H+j,21,'#642038');stripe(C,H+j-1,21,'#ff855c')
  }
  for(let i=-24;i<=24;i++)box(C+i,H-16-round(3*(i/24)**4),1,3,'#311b3b')
  box(C-2,H-12,5,5,'#ffbf59');box(C-1,H-11,3,3,'#6c2638')
  water(H+4,F+2,['#267282','#34a69a','#80e4bd','#efab90','#ffdeb2'],C)
  for(const d of sides){
   const x=C+d*edge
   for(let j=0;j<6;j++){
    const a=x+d*j*9
    const bend=rand(16)
    line(a,H+6,a+d*bend,H-36,ink,5);line(a+1,H+2,a+d*bend,H-36,'#683551',2)
    line(a+d*4,H-15,a-d*9,H-29,ink,3)
    for(let k=0;k<9;k++){
     const u=a+rand(34)-17,v=H-31-rand(19)
     oval(u,v,10,8,'#822d5f');oval(u,v-3,10,6,'#d64e7f')
     oval(u,v-6,8,4,'#ff85a1')
     for(let n=0;n<6;n++)box(u-6+rand(13),v-9+rand(7),2,1,'#ffd1bd')
    }
   }
   box(x-1,H-29,2,17,ink);lantern(x,H-9)
   for(let j=0;j<8;j++){
    const a=x+d*(rand(32)-9),b=H+6+rand(14)
    oval(a,b,7,4,ink);oval(a,b-1,6,3,'#514465');oval(a,b-2,5,1,'#967399')
   }
  }
  deck(F-3,['#955364','#a45a61'],'#673846','#e69775')
  return ['#482544','#ce5483']
 }
 if(id==='loft'){
  box(0,0,w,h,'#27162c')
  for(let x=0;x<w;x+=39){
   for(let y=-3;y<F-6;y+=16){
    for(let j=2;j<35;){
     const n=3+rand(4),a=x+j,k=7+rand(6)
     box(a,y+13-k,n-1,k,choose(['#b04349','#446474','#5d4276','#906139','#277472','#79304b']))
     box(a,y+14-k,n-1,1,'#e0a567');box(a,y+11,n-1,1,'#f6ba6566')
     j+=n
    }
    box(x,y+13,39,3,'#613441');box(x,y+13,39,1,'#ad6148')
   }
   box(x,0,4,F,'#412335');box(x,0,1,F,'#ab6040')
  }
  box(0,0,w,F,'#160d2577')
  const y=H-16
  for(const [r,c] of [[36,ink],[34,'#974a39'],[32,'#e29853'],[31,'#3a2036'],[28,'#202457']]){
   oval(C,y,r,r,c);box(C-r,y,2*r+1,31,c)
  }
  for(let j=0;j<5;j++)box(C-28,y+6*j,57,6,['#302d6d','#423b86','#5e5098','#8164ae','#b788ba'][j])
  for(let i=0;i<65;i++)box(C+rand(45)-22,y+rand(43)-15,1,1,'#ddecff')
  light(C+2,y-8,19,'#ffedb655')
  oval(C+2,y-8,8,8,'#ffedb6');oval(C+5,y-11,7,7,'#24255a')
  for(let i=-2;i<=2;i++)pine(C+12*i,y+29,12+rand(12),'#191937','#383465')
  for(const d of sides)box(C+d*12,y-25,2,55,'#311f38')
  for(const v of [y+2,y+15,y+28])box(C-28,v,57,2,'#311f38')
  for(const d of sides){
   const x=C+d*32
   for(let j=0;j<54;j++){
    const a=round(5+8*abs(j-33)/30)
    stripe(x,y-23+j,a,'#581a3e');stripe(x,y-23+j,a-3,'#a12c47')
    box(x-d*a,y-23+j,1,1,'#f3bc69')
   }
   stripe(x,y+9,6,'#fabc52');stripe(x,y+10,6,'#c47742')
  }
  box(0,F-12,w,12,'#482536');box(0,F-13,w,2,'#c47645')
  for(const d of sides){
   const x=C+d*edge
   for(let j=0;j<4;j++){
    const a=x+rand(5)-2,b=F-17-5*j
    box(a-9,b,19,5,j%2?'#348181':'#ad4545');box(a-8,b+1,16,3,'#ffcf8d')
   }
   for(let j=0;j<3;j++){
    const a=x+6*j-6,b=F-39+rand(5)
    box(a-1,b,3,F-32-b,'#ffdea1')
    diamond(a,b-2,2,'#ff9226');box(a,b-4,1,4,'#fffdda')
    light(a,b-2,18,'#ffa32470')
   }
  }
  deck(F-4,['#673847','#783f48'],'#48203c','#b76a4d')
  for(const [r,c] of [[37,ink],[35,'#e5a052'],[33,'#952947'],[28,'#d35948'],[27,'#91304b']])oval(C,F+2,r,round(r*.23),c)
  for(let i=-3;i<=3;i++)diamond(C+i*7,F+6,1,'#ffc968')
  return ['#39213a','#955047']
 }
 if(id==='port'){
  sky(['#191941','#323064','#67467a','#b05a80','#ed7866','#ffb657'])
  const sx=C+round(w*.07)
  light(sx,H-5,34,'#ffab42a0');oval(sx,H-5,13,13,'#fff6a9')
  for(let j=0;j<12;j++){
   const x=rand(w),y=H-30+rand(21)
   box(x,y,12+rand(27),2,'#f39077');box(x+4,y-2,9+rand(12),2,'#e77672')
  }
  water(H,F+2,['#354980','#5e5593','#a26997','#ff9862','#ffdb7a','#ffc46b'],sx)
  const x=C-edge,b=H+4
  oval(x,b,27,6,'#2d254a');oval(x,b-2,22,4,'#4f3657')
  for(let i=0;i<34;i++){
   const r=9-Math.floor(i/9),c=Math.floor(i/8)%2
   stripe(x,b-i,r,ink);stripe(x,b-i,r-1,c?'#da3b43':'#e2b599')
   box(x+2,b-i,r-2,1,c?'#ff7253':'#ffedaf')
   if(i%10<4)box(x,b-i,2,1,'#43233b')
  }
  stripe(x,b-34,10,ink);stripe(x,b-35,10,'#f0793c')
  box(x-6,b-44,13,9,ink);box(x-4,b-44,9,8,'#ffd85f')
  for(let j=0;j<8;j++)stripe(x,b-44-j,8-j,j<2?ink:'#bc3543')
  box(x,b-54,1,5,ink);light(x,b-40,19,'#ffd557ba')
  const a=C+edge-3
  for(let j=0;j<4;j++)stripe(a,H+8+j,12-j*2,'#34203b')
  box(a,H-17,1,26,ink)
  for(let j=0;j<18;j++){
   box(a-1-round(j*.59),H-14+j,round(j*.59),1,'#fff1c3')
   box(a+2,H-11+j,round(j*.52),1,'#f77f52')
  }
  for(let j=0;j<4;j++)box(a+1,H-17+j,7-j*2,1,'#db2850')
  deck(F-4,['#7b4355','#865162'],'#492743','#d78a60')
  for(const d of sides){
   for(let j=0;j<4;j++){
    const a=C+d*(edge+22*j),b=F-14
    box(a-3,b,7,17,ink);box(a-2,b,5,15,'#824155')
    oval(a,b,3,1,'#ffb96a')
    for(let u=0;u<22;u++)box(a+u*d,b+3+round(5*sin(u*PI/22)),1,2,'#3c2336')
   }
  }
  return ['#30213e','#7c4053']
 }
}
function drawWeather(id,t,w,f,{block,spark,glow}){
 const {round,sin,cos}=Math
 if(id==='port'){
  const x=Math.floor(w/2)-Math.min(Math.floor(w/2)-12,round(w*.34)),y=f-60
  for(let i=0;i<48;i++){
   const r=round(i*.12)
   block(x+i,y+round(i*sin(t*.68)*.19)-r,1,2*r+1,'#fff8a42b')
  }
  glow(x,y,10,'#fff5838f')
  for(let i=0;i<3;i++){
   const a=(w*.56+t*5+i*12)%w,b=f-51+sin(t+i)*3+i*4
   for(let j=-3;j<=3;j++)block(a+j,b+round(Math.abs(j)*sin(3*t+i)*.7),1,1,'#542d51')
  }
  return true
 }
 if(id==='spa'){
  for(let i=0;i<6;i++){
   const a=w*.25+i*w*.1
   for(let j=0;j<15;j++)block(a+sin(j*.4+t+i)*2,f-9-j,2,1,'#edffff55')
  }
 }
 const speed={forge:6,frost:4,spa:3,cloud:1,loft:.7}[id]
 const color={forge:'#ff922e',frost:'#d3ffff',cloud:'#fffdbf',spa:'#ffafd0',loft:'#ffd781'}[id]
 if(!color)return false
 for(let i=0;i<w*.23;i++){
  const k=i%5+1,s=id==='forge'||id==='loft'?-1:1
  const progress=(i*37.7+t*speed*k)%(f*.64)
  const y=f-5-(s<0?progress:f*.64-progress)
  const x=(w+i*47.3+sin(t+i)*3+(id==='cloud'?t*8:id==='spa'?t*3:0))%w
  if(id==='spa'){block(x,y,2,1,color);block(x+1,y+1,1,1,'#ee698d')}
  else if(id==='cloud')block(x,y,1+k,1,'#fffad385')
  else if(k===4&&sin(i+t)>.35)spark(x,y,1,color)
  else block(x,y,1,1,color)
 }
 return true
}
