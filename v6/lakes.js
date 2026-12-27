// Backgrounds are rebuilt only on travel/resize. The guide uses the same renderer.
function paintLake(id,{g,w,h,floor,safeY,rand,choose,box,stripe,oval,bevel,line,glint,light,pine}){
  const R=Math.round, c=R(w/2), H=floor-24, tall=w<185
  const rose=id==='sakura', frost=id==='ice', green=id==='falls'
  const sky=rose?['#403868','#785992','#b77aba','#e796b8','#ffc4b8','#ffe8c7']:
    green?['#0a2839','#145169','#268b98','#45b4ac','#94e1c2','#fff5b7']:
    frost?['#0b112f','#162150','#203e71','#217790','#6dc8c3','#ffc4bb']:
    ['#0e0e28','#19163d','#302260','#533175','#a24572','#ff8b64']
  const water=rose?['#ffaac1','#de91bb','#ab79af','#775e9b','#504685','#413565']:
    green?['#acffe1','#4ad8c7','#1dadae','#158392','#13516b','#0f3750']:
    frost?['#a2ecff','#4eb9d7','#2879a6','#27568a','#233569','#162348']:
    ['#e87552','#ac4e63','#783d64','#443168','#2c2453','#19183e']
  const bands=[0,.24,.45,.62,.76,.88,1]
  sky.forEach((color,i)=>{
    const y=R(H*bands[i])
    box(0,y,w,H-y,color)
    if(i)for(let x=0;x<w;x+=5)box(x,y-rand(3),4+rand(12),4,color)
  })
  if(frost){
    for(let x=0;x<w;x++){
      const y=R(H*((tall?.57:.52)+.09*Math.sin(.032*x)+.045*Math.cos(.072*x)))
      const depth=13+rand(14)+R(Math.cos(x*.1)*8)
      for(let j=0;j<depth;j++){
        g.globalAlpha=(1-j/depth)*.77
        box(x,y-j,1,1,j<4?'#5cffc4':j<11?'#20ecf0':'#7a75ff')
      }
      g.globalAlpha=1
      if(x%4!==0)box(x,y+1,1,1,'#91ffd873')
    }
  }
  if(frost||id==='lights'){
    for(let i=0;i<w*.54;i++){
      const x=rand(w),y=rand(R(H*.73))
      if(!rand(11))glint(x,y,'#fff8d1')
      else box(x,y,1,1,choose(['#9ba3fc','#ffe9bf','#fffbd7']))
    }
  }else{
    for(let i=0;i<w/12;i++){
      const x=rand(w),y=R(H*.44)+rand(R(H*.4))
      const col=rose?'#ffd9cf9e':'#ddfff080'
      box(x-15,y,30,1,col);box(x-9,y-2,17,2,col);box(x-6,y-4,8,2,col)
      box(x+11,y+3,9,1,col)
    }
  }
  const sun=R(w*(rose?.61:green?.49:frost?.67:.57)),sy=H-R(H*(tall?.29:.24))
  if(!green){
    const r=rose?11:frost?7:10
    light(sun,sy,3*r,frost?'#9aeaff70':'#ffcf8180')
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      if(i*i+j*j>r*r+2)continue
      if(id==='lights'&&(i-4)**2+(j+3)**2<r*r-8)continue
      box(sun+i,sy+j,1,1,frost?'#ddffff':'#fff8cb')
    }
  }
  function peak(x,y,r,high,dark,snow){
    for(let i=-r;i<=r;i++){
      const top=y+R((H-y)*Math.abs(i)/r)+rand(3)
      const left=i<Math.sin(i*.6)*3
      box(x+i,top,1,H-top,left?high:dark)
      if(top<y+R((H-y)*.34)+rand(4))box(x+i,top,1,2+rand(5),left?snow:high)
    }
  }
  if(frost||rose){
    if(frost)for(let x=-5;x<=w+15;x+=24+rand(20)){
      peak(x,H-12-rand(17),28,'#677fb1','#45538a','#ccdafa')
    }
    peak(R(w*(frost?.27:.38)),H-R(H*(tall?.31:.28)),R(w*.22),frost?'#719dcc':'#ba8fbd',frost?'#384c90':'#9779ab','#fff7ef')
    if(frost)peak(R(w*.85),H-25,34,'#6089c1','#334380','#e4faff')
  }
  const hills=rose?['#9b719f','#775588']:green?['#65c4a6','#348c81']:frost?['#405482','#202f61']:['#784270','#522e60']
  for(let j=0;j<2;j++)for(let x=0;x<w;x++){
    const d=Math.abs(c-x)/c
    const ht=R((green?22:13)*(1-j*.38)*(.5+d)+Math.cos(x*.08+j)*3+Math.cos(x*.21)*1.3)+rand(2)
    box(x,H-ht,1,ht,hills[j])
  }
  function crown(x,y,r,colors){
    for(let j=0;j<3;j++){
      const a=R(r*(1-.13*j))
      oval(x,y-j*R(r*.25),a,R(a*.47),colors[j])
      for(let i=0;i<11;i++){
        const X=x+rand(a*2)-a,Y=y-j*R(r*.25)+rand(R(a*.62))-R(a*.35)
        bevel(X-3,Y-2,4+rand(6),3+rand(4),2,colors[j])
        if(j===2)box(X,Y-2,1+rand(4),1,colors[3])
      }
    }
  }
  function lantern(x,y,r){
    light(x,y,r*5,'#ff8d2c83')
    box(x-1,y-r-1,3,2,'#492342')
    oval(x,y,r,r,'#e94b36');oval(x,y,r-1,r-1,'#ffab35')
    stripe(x,y,r-1,'#fff496');box(x,y+r+1,1,r,'#ffb454')
  }
  function roof(x,y,r,night){
    const bg=night?'#241732':'#66405d'
    for(let i=-r;i<=r;i++){
      const a=Math.abs(i)/r
      const Y=y+R(r*.45*(a<.78?a:1.65-a*1.1))
      box(x+i,Y,1,3,bg)
      box(x+i,Y,1,1,night?'#87516b':'#b46370')
    }
    stripe(x,y+R(r*.39)+2,r-1,bg)
    stripe(x,y+R(r*.39)+3,r-3,night?'#ff8e40':'#ffb38c')
  }
  function tower(x,y,n,night){
    for(let j=0;j<n;j++){
      const r=6+n-j,Y=y-8*j
      box(x-r+3,Y-6,2*r-5,8,night?'#582039':'#9e465e')
      for(let a=-r+4;a<=r-4;a+=3)box(x+a,Y-4,2,3,night?'#ffcb5a':'#ffe0ab')
      roof(x,Y-8-R(r*.39),r,night)
      if(night)for(let d of [-1,1])lantern(x+d*(r-1),Y-4,1)
    }
    box(x,y-n*8-8,1,6,'#492443');box(x,y-n*8-9,1,1,'#ffe089')
  }
  if(rose){
    tower(R(w*.79),H-1,tall?4:3,false)
    for(let x=0;x<w;x+=6)crown(x,H-1,4+rand(4),['#72345c','#b14b79','#ef7396','#ffd2b8'])
    const X=R(w*.68),span=R(w*.25)
    for(let x=-span;x<=span;x++){
      const y=H-8+R(9*(x/span)**2)
      box(X+x,y,1,3,'#782549');box(X+x,y,1,1,'#ff9864')
      if(x%5===0)box(X+x,y-5,1,6,'#b83547')
      box(X+x,y-4,1,1,'#e13e43')
      if(Math.abs(x)>span*.78)box(X+x,y+2,1,6,'#612946')
    }
  }
  if(green){
    for(let x=0;x<w;x+=6)crown(x,H-7,7,['#126566','#189078','#4fbb83','#a1ef89'])
    for(const d of [-1,1]){
      const edge=d<0?0:w
      const Y=H-R(H*(d===1?.39:.28))
      for(let a=0;a<w*.43;a+=5){
        const x=edge-d*a,y=Y+R(Math.max(0,a-w*.29)*1.25)+rand(4)
        box(x-3,y,7,H-y+1,'#174555')
        box(x-2,y,2+rand(3),rand(12)+8,'#246169')
        box(x,y+5,1,rand(14)+3,'#39917c')
        crown(x,y,6,['#124b52','#24835d','#75c84e','#daff80'])
        line(x,y+1,x,y+4+rand(10),'#62b548')
      }
      const X=R(w*(d<0?.224:.78)),a=R(Math.min(w*.052,16))
      for(let i=-a;i<=a;i++){
        const y=Y+1+rand(3)
        const color=Math.abs(i)>a-3?'#35bec1':choose(['#96ffee','#64e9e3','#c1fff2'])
        box(X+i,y,1,H-y,color)
        box(X+i,y-1,1,3+rand(6),'#dffff3')
        box(X+i,H-2-rand(7),1,6,'#e5ffff')
      }
      for(let i=0;i<16;i++)oval(X+rand(2*a+8)-a-4,H-1-rand(3),3,1+rand(3),'#c1ffef')
      light(X,H-4,24,'#68ffff80')
    }
  }
  if(frost){
    for(let x=0;x<w;x+=2+rand(3))pine(x,H,5+rand(9),'#122344','#a7d3e6')
    const X=R(w*.78)
    box(X-9,H-10,18,10,'#67394a');box(X+3,H-17,3,8,'#41243a')
    for(let j=0;j<11;j++){
      stripe(X,H-19+j,j+1,'#302345')
      stripe(X,H-20+j,j+1,'#c2f5ff')
    }
    for(const i of [-6,2]){
      box(X+i,H-7,4,4,'#ffa73a');box(X+i+1,H-7,1,4,'#ffe98a')
      light(X+i+2,H-5,10,'#ff922a88')
    }
    box(0,H-2,w,2,'#c5faff')
  }
  if(id==='lights'){
    for(let x=0;x<w;x+=9){
      const y=H-6-rand(9)
      box(x-5,y,11,H-y,'#361c41')
      roof(x,y-3,7,true)
      for(let i=-3;i<=3;i+=3)box(x+i,y+4,1,2+rand(3),'#ff9c41')
    }
    tower(R(w*.25),H-1,tall?Math.max(2,Math.min(5,Math.floor((H-safeY-10)/8))):4,true)
    tower(R(w*.8),H-1,tall?Math.max(2,Math.min(4,Math.floor((H-safeY-10)/8))):3,true)
    for(let x=0;x<w;x+=5){box(x,H-3,6,3,'#271735');box(x,H-4,3,1,'#ff8e2f')}
    for(let x=4;x<w;x+=13+rand(9))lantern(x,H-6,2)
  }
  // Reflect thin staggered slices of the skyline on the water.
  box(0,H,w,h-H,water.at(-1))
  for(let i=0;i<45;i++){
    box(0,H+i,w,1,water[Math.min(5,Math.floor(i/7))])
    g.globalAlpha=.54*(1-i/45)
    g.drawImage(g.canvas,0,H-1-i,w,1,rand(5)-2,H+i,w,1)
  }
  g.globalAlpha=1
  for(let i=0;i<w*1.4;i++){
    const x=rand(w),y=rand(44)
    const shine=Math.abs(x-sun)<rand(14)+2 || (id==='lights'&&Math.abs(x-R(w*.8))<rand(12))
    box(x,H+y,2+rand(7),1,shine?(frost||green?'#d5fff1':'#ffe494'):choose(['#fff9dc5e','#2115425e',water[rand(4)]]))
  }
  if(rose||green){
    const cl=rose?['#63254f','#c14574','#ff83aa','#ffdeca']:['#0e3644','#126053','#26905e','#b1ee70']
    for(const d of [-1,1]){
      const x=d===1?0:w-1,y=H+13,k=R(w*(d===1?.19:.12))
      const top=Math.max(tall?safeY+7:0,H-R(H*(d===1?.53:.42)))
      line(x,y,x+d*6,top+14,'#2b1732',5)
      line(x,top+25,x+d*k,top,'#2b1732',4)
      line(x+d*3,top+15,x+d*3,top-10,'#2b1732',3)
      for(let i=0;i<7;i++){
        const X=x+d*R(k*i/6),Y=top+rand(9)-4
        if(green)for(let j=0;j<4;j++)box(X+j*3,Y,1,7+rand(22),'#176253')
        crown(X,Y,8+rand(6),cl)
      }
      crown(x,y-2,12,cl)
    }
  }else if(frost){
    for(let i=0;i<4;i++)for(let x of [i*6,w-i*5])pine(x,H+12,Math.max(12,R(H*(tall?.56:.68))-i*11),'#132546','#a5e0ff')
    for(let i=0;i<7;i++){
      const x=rand(w),y=H+3+rand(9)
      bevel(x,y,10,3,1,'#95d8f9');box(x+2,y,6,1,'#efffff')
    }
  }else{
    for(const d of [-1,1]){
      const x=d===1?0:w-1
      box(x-4,0,8,H+15,'#20132e')
      for(let i=0;i<(tall?3:4);i++){
        const X=x+d*(8+i*10),Y=Math.max(tall?safeY:0,R(H*.39))+i*(tall?2:4)
        line(X-d*10,Y-4,X,Y,'#34162e')
        box(X,Y,1,5,'#34162e');lantern(X,Y+7,4-i%2)
      }
    }
    const x=R(w*(tall?.8:.72))
    bevel(x-13,H+8,27,5,2,'#24142e')
    bevel(x-8,H+1,14,8,2,'#5e283b');roof(x-1,H-4,10,true)
    for(let i of [-6,-2,2])box(x+i,H+4,3,4,'#ffbc4d')
    lantern(x+9,H+5,2)
    stripe(x,H+14,11,'#ef7041')
  }
}
