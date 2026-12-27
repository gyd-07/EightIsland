// Three poses per species. Every sprite sits at (17,31) on the same native grid.
const slimeArt=(()=>{
 const cache=new Map()
 const colors={
  cap:['77334f','cb6768','ff9760','ffebb1'],
  coal:['241835','443351','755575','ff9850'],
  lava:['8c203b','f44323','ff9927','fff396'],
  horn:['61143a','b31940','e94732','ffcb45'],
  snow:['3467a9','83bafa','e2faff','ffffff'],
  shard:['333eae','3ba2ec','5ff6ff','ecffff'],
  queen:['4929a1','7d63e9','e7bcff','ffffff'],
  puff:['53408d','9a9ee8','fff1ed','ffffff'],
  bolt:['b84c2e','ff972a','ffde32','ffffb7'],
  halo:['9c4f69','f59772','ffdda3','fffff8']
 }
 function frame(id,pose=0){
  const key=id+pose
  if(cache.has(key))return cache.get(key)
  const c=document.createElement('canvas')
  c.width=34;c.height=32
  const g=c.getContext('2d'),ink='#160f2c',white='#fffde9'
  if(id==='bud'||id==='crown'){
   const original=document.getElementById('sprite-slime-'+(id==='bud'?0:1)+'-'+pose)
   if(original.naturalWidth){g.drawImage(original,4,8);cache.set(key,c)}
   return c
  }
  const [low,mid,high,shine]=colors[id].map(s=>'#'+s)
  function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function bar(x,y,r,color){box(x-r,y,2*r+1,1,color)}
  function disk(x,y,r,color){
   for(let j=-r;j<=r;j++)bar(x,y+j,Math.round(Math.sqrt(r*r-j*j)),color)
  }
  const x=17,y=[15,18,13][pose],r=[10,12,9][pose]
  const sides=[-1,1]
  if(id==='puff'||id==='halo'){
   for(const d of sides)for(let i=0;i<3;i++){
    const a=x+d*(13-i),b=y+2+i*3
    disk(a,b,3,ink);disk(a,b,2,mid);bar(a,b-1,2,white)
   }
  }
  for(let j=-1;j<=15-(y-15);j++){
   const t=30-y-j,a=r-Math.max(0,4-j,3-t)
   bar(x,y+j,a+1,ink)
   if(j>=0&&t>0){
    bar(x,y+j,a,t<=2?low:mid)
    if(t>=5)bar(x-1,y+j,a-2,high)
   }
  }
  box(x-r+4,y+3,3,2,shine);box(x-r+6,y+2,2,1,white)
  const eye=id==='coal'||id==='horn'?'#ffdf4b':ink
  for(const a of [x-6,x+2]){
   box(a,22,2,4,eye);box(a-1,26,3,1,id==='snow'?'#ff7394':'#fb9062')
   if(id==='horn')box(a+(a<x?-1:1),21,2,1,eye)
  }
  bar(x-1,25,1,eye)
  if(id==='cap'){
   for(let j=-1;j<=9;j++){
    const a=12-Math.max(0,7-j,3*(j-7))
    bar(x,y-8+j,a+1,ink)
    if(j>=0&&j<9)bar(x,y-8+j,a,j===8?'#ffda9c':j<5?'#fb4550':'#b92443')
   }
   for(const [a,b] of [[-6,-3],[1,-6],[7,-3]])disk(x+a,y+b,2,white)
  }
  if(id==='coal'||id==='lava'){
   for(let i=-1;i<=1;i++){
    const h=(id==='coal'?6:10)-Math.abs(i)*3
    for(let j=0;j<h;j++){
     const a=x+5*i+Math.floor(j/4),b=y+1-j
     bar(a,b,Math.floor((h-j)/3)+1,'#d42d39')
     bar(a,b,Math.floor((h-j)/3),j<3?'#fff671':'#ff8723')
    }
   }
   if(id==='lava')for(const d of sides)for(let i=0;i<8;i++)bar(x+d*(r-1-i%3),y+4+i,1,i%4?'#8b2944':shine)
   else for(const d of sides)box(x+d*8,y-4,2,2,'#ff9637')
  }
  if(id==='horn'||id==='shard'||id==='queen'){
   const hot=id==='horn'
   for(const d of sides)for(let j=0;j<10;j++){
    const a=x+d*(6+Math.floor(j*(hot?.65:.38))),b=y+2-j,q=Math.floor((10-j)/3)
    bar(a,b,q+1,ink);bar(a,b,q,hot?'#ff8833':'#379cf0')
    box(a-q,b,q+1,1,hot?'#ffee7e':'#a0ffff')
   }
   if(!hot)for(let j=-5;j<=5;j++){
    const q=Math.floor((5-Math.abs(j))*.63)
    bar(x,y-3+j,q+1,ink);bar(x,y-3+j,q,'#5ed4ff');box(x-q,y-3+j,q+1,1,white)
   }
   if(id==='queen')for(let j=-7;j<=7;j++){
    const h=2+(j%3===0?3:0)
    box(x+j,y+2-h,1,h,'#f3a431');box(x+j,y+2-h,1,1,white)
   }
   if(hot)for(let i=-3;i<=3;i++)bar(x,y+3+i,3-Math.abs(i),Math.abs(i)<2?'#ffef59':'#f7821b')
  }
  if(id==='snow'){
   box(x-6,y-7,13,7,ink);box(x-5,y-6,11,6,'#41609e');box(x-5,y-2,11,2,'#f13756')
   box(x-9,y,19,2,ink);box(x-8,y,16,1,'#789ce4')
   box(x-4,25,4,2,'#ff8626')
  }
  if(id==='puff')for(const [a,b] of [[-6,0],[6,0],[0,-2]]){
   disk(x+a,y+b,5,low);disk(x+a,y+b,4,white);bar(x+a,y+b+3,3,high)
  }
  if(id==='bolt'){
   for(let j=0;j<13;j++){
    const a=x-Math.floor(j*.7)+(j<6?2:6)
    bar(a,y-10+j,j===6?5:3,ink)
    bar(a,y-10+j,j===6?4:2,'#ffe13d');box(a-1,y-10+j,1,1,white)
   }
   for(const d of sides)disk(x+d*8,25,2,'#fa4b45')
  }
  if(id==='halo'){
   for(let j=-3;j<=3;j++){
    const a=9-Math.abs(j)
    bar(x,y-6+j,a,Math.abs(j)===3?ink:'#ffbd2c')
    if(Math.abs(j)<2)g.clearRect(x-6,y-6+j,13,1)
   }
   bar(x,y-8,6,white);disk(x,y+3,3,'#cc6346');disk(x,y+3,2,'#2bd8dc');bar(x,y+2,1,white)
  }
  cache.set(key,c)
  return c
 }
 return {frame}
})()
