// Shared 40 × 36 pixel character for the game, portrait editor and PNG authoring tool.
const avatar=(()=>{
 const colors={
  hair:[
   ['fffced','ffe2de','ecabc2','b174a5'],['9193be','4e517d','373056','251c44'],
   ['fff3ac','ffca56','eb8839','a14539'],['a2ffef','47dacb','218fae','315680'],
   ['ffe0fd','c59cff','9569d6','583e96'],['fff3e0','ff9376','da4659','88244a'],
   ['ffe1ad','bb7553','874650','522840'],['ffffff','cbdeff','91a5df','5d64a3']
  ],
  skin:[['ffdfad','ffac84','ff927f'],['ffeade','ffc2b0','fb91a4'],['ecae77','c87856','f18166'],['b97455','8b4842','de6856'],['75443b','552d37','b4555b']],
  iris:[['ff9327','d56823'],['47dbfd','2874ca'],['80ffe1','129288'],['d597ff','8b47c9'],['ff91b8','bd3e69'],['9183ad','59436e']],
  scarf:[['fa393b','911d3f','ff905c'],['3ec5f2','304599','adfaff'],['feb73b','ac482c','fff18d'],['8f64ed','4a297f','f1b3ff'],['52d694','1f6662','baffd8'],['fff5da','9a7194','ffffff']],
  coat:[['26888c','184565','67efc7'],['4064c9','243270','77d8ff'],['8a4bb2','45226a','e3a0ff'],['bd4b5c','652647','ff9295'],['494366','231b42','beb7f6'],['e4bf81','905963','fff6ce']]
 }
 const ink='190f2a',gold='ffb32f',lemon='fff190',light='fffced',dark='362042'
 function pixelsFor(pose,look){
  const {style,eyes,face,pin}=look
  const [shine,hair,pink,lilac]=colors.hair[look.hair]
  const [skin,shade,blush]=colors.skin[look.skin],[iris,deep]=colors.iris[look.iris]
  const [red,wine,edge]=colors.scarf[look.scarf],[teal,cloth,mint]=colors.coat[look.coat]
  const pixels=Array(40*36).fill(null),width=40,height=36,outline=ink
  function rect(x,y,w,h,color) {
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) {
      if(i>=0 && i<width && j>=0 && j<height) pixels[j*width+i]=color
    }
  }
  function line(x,y,endX,endY,color,weight=1) {
    const size=Math.max(Math.abs(x-endX),Math.abs(y-endY),1)
    for(let n=0;n<=size;n++) rect(Math.round(x+(endX-x)*n/size),Math.round(y+(endY-y)*n/size),weight,weight,color)
  }
  function tile(x,y,w,h,cut,color) {
    for(let i=0;i<h;i++){
      const inset=Math.max(cut-Math.min(i,h-i-1),0)
      rect(x+inset,y+i,w-2*inset,1,color)
    }
  }
  function dot(x,y,c){rect(x,y,1,1,c)}
  function star(x,y,c=lemon){
    rect(x-1,y,3,1,c)
    rect(x,y-1,1,3,c)
    dot(x,y,light)
  }
    const nap=pose==='sleep', fishing=pose==='angler'
    const seated=nap||fishing, cast=pose==='cast'
    const low=pose==='brace', stride=pose==='stride', slash=pose==='slash'
    const shift=seated?4:cast?-1:low||slash?2:pose==='up'||stride?0:1
    const root=shift+1
    const tail=stride?13:slash?16:cast||pose==='up'?17:19
    // A scarf ribbon, resting boots and a short travelling coat
    line(13,20+shift,4,tail,wine,4)
    line(12,20+shift,3,tail,red,3)
    rect(1,tail-2,3,3,red)
    line(9,23+shift,3,tail+5,wine,2)
    rect(4,tail+4,4,1,red)
    if(stride||slash){
      line(10,26,5,29,'30213f',3)
      line(18,26,22,29,'30213f',3)
    }
    for(const x of seated?[15,21]:stride||slash?[4,21]:low?[8,19]:[10,18]){
      rect(x,29,6,4,outline)
      rect(x+1,29,4,3,'804040')
      rect(x+2,31,4,2,'a7563c')
      rect(x+1,30,4,1,gold)
    }
    tile(9,20+shift,14,10-(seated?3:0),2,outline)
    rect(10,21+shift,12,seated?5:8,cloth)
    rect(13,21+shift,8,5,teal)
    rect(17,22+shift,2,5,lemon)
    rect(10,28,12,1,gold)
    rect(11,26+shift,10,2,'512435')
    rect(16,26+shift,3,2,gold)
    tile(8,22+shift,6,6,1,outline)
    rect(9,23+shift,4,3,teal)
    rect(9,23+shift,3,1,mint)
    rect(9,26+shift,4,1,gold)
    rect(10,27+shift,3,2,look.skin?skin:'ffbd86')
    // Pink-white bob, dark contour, fringed bangs and gold star pin
    const palette={k:outline,d:dark,l:lilac,p:pink,h:hair,w:shine,f:skin,s:shade,r:red,g:gold,y:lemon,a:'fc8927'}
    const head=[
      '.......phh....hhp.....',
      '........phh..hp.......',
      '......phwwwwwwhhp.....',
      '....phwwwwwwwwwwhhp...',
      '...phwwwwwwwwwwwwhhp..',
      '..phwwwhhhhhhhwwwwhhp.',
      '..hwwhhhhhphhhhhhhhhp.',
      '.phhhhhhhphhhhhhhphhhp',
      '.phwwwhhhhphhwhhhphhhp',
      '.hhhhhphhhphhhphhphhpp',
      'rpphhhpdhhplhhplhplhpl',
      'rrrpphplphplshhlsplspl',
      '.rrrphpplpssspssspsss.',
      '.plphhppfsffffffffffs.',
      '.ppphhppffffffffffffs.',
      '.plphhplffffffffffffs.',
      'pl.pphplffffffffffffs.',
      'p..lppplfsffffffffffs.',
      '...lpll.ddsffffffffd..',
      '....l....dddssssddd...'
    ]
  // Back hair follows each pose's head anchor. No painted layers on the hit boxes.
  if(style===1){
   tile(1,root+4,9,10,3,pink);tile(2,root+4,7,8,2,hair)
   rect(3,root+5,4,2,shine);rect(1,root+11,2,6,lilac)
   line(2,root+10,4,root+18,pink,2);dot(5,root+19,pink)
  }
  if(style===2)for(const x of [3,21]){
   tile(x,root+1,8,8,2,lilac);tile(x,root+1,8,6,2,pink);tile(x+1,root+1,5,4,1,hair);rect(x+2,root+1,3,1,shine)
  }
  if(style===4){
   tile(5,root+6,10,18,2,lilac);tile(4,root+8,7,13,2,pink)
   rect(6,root+12,3,10,hair);line(6,root+17,2,root+21,pink,2);rect(9,root+18,1,6,pink)
  }
  head.forEach((row,j)=>[...row].forEach((c,i)=>{
   if(!palette[c])return
   if(style===3&&(j<2||i<3&&j>10||j>14&&i<8))return
   if(style===2&&j<2)return
   if(style===4&&j===11&&i>=9&&i<=17)return
   dot(5+i,root+j,palette[c])
  }))
  if(style===3){
   rect(18,root+11,7,1,skin)
   line(8,root+6,10,root+2,hair,3);rect(12,root+1,5,2,hair)
   line(16,root+10,21,root+5,pink,2);line(17,root+9,22,root+4,hair,2)
   rect(6,root+10,4,4,pink)
  }
  if(style===4){
   rect(14,root+10,8,3,skin);rect(15,root+9,6,2,shade)
   line(12,root+11,17,root+6,hair,2);line(19,root+6,24,root+10,hair,2)
  }
  for(const x of [16,23]){
   const v=root+12
   if(nap||pose==='wink'||eyes===3){
    rect(x-1,v+3,3,1,dark)
    if(eyes===3&&!nap){dot(x-1,v+3,skin);dot(x+1,v+3,skin);rect(x-1,v+2,3,1,dark);dot(x-2,v+3,dark);dot(x+2,v+3,dark)}
   }else{
    const y=v+Number(eyes===2)
    rect(x-1,y,3,1,ink);rect(x,y+1,2,v+5-y-1,ink)
    rect(x,v+4,2,1,iris);dot(x+1,v+3,deep);dot(x,y+1,light)
    if(eyes===1){rect(x-1,y,3,3,ink);rect(x-1,y+3,3,1,deep);dot(x-1,y+1,light);dot(x,y+1,light)}
    if(eyes===2)dot(x+1,y-1,ink)
   }
   if(face===0||face===1)rect(x-2,v+4,2,1,blush)
  }
  if(face===1&&!nap){rect(19,root+17,2,1,'91394a');dot(21,root+16,'91394a')}
  if(face===2)for(const x of [14,18,21,25])dot(x,root+16,shade)
  if(face===3){
   for(const x of [16,23]){
    rect(x-2,root+11,5,1,dark);rect(x-2,root+17,5,1,dark)
    for(const k of [-3,3])rect(x+k,root+12,1,5,dark)
    dot(x-1,root+12,light)
   }
   rect(19,root+13,2,1,dark)
  }
  if(face===4){dot(14,root+15,red);rect(13,root+16,3,1,red);dot(14,root+17,red)}
  if(pin===0){
   tile(6,root+8,6,6,1,dark)
   for(let i=-2;i<=2;i++)rect(7+Math.abs(i),root+10+i,5-2*Math.abs(i),1,gold)
   star(9,root+10)
  }
  if(pin===1){
   for(const [x,y] of [[9,7],[7,9],[11,9],[8,11],[10,11]])tile(x-1,root+y-1,3,3,1,'ff619a')
   rect(8,root+9,2,2,lemon);dot(9,root+8,light)
  }
  if(pin===2){
   for(const x of [7,21]){
    for(let i=0;i<6;i++)rect(x-(i>>1),root+i,2+i,1,dark)
    for(let i=0;i<3;i++)rect(x,root+2+i,1+i,1,'ff9fba')
   }
  }
  if(pin===3){
   rect(12,root+4,10,2,outline);rect(13,root+3,8,2,gold)
   for(const x of [13,16,20])rect(x,root+(x===16?0:1),2,3,lemon)
   dot(17,root+4,red)
  }
  if(pin===4){
   tile(6,root+7,6,7,1,dark);tile(7,root+8,4,4,1,'4fe9fc')
   rect(5,root+9,2,3,gold);rect(8,root+9,2,1,light)
  }
    tile(9,19+shift,15,5,1,wine)
    rect(10,19+shift,13,3,red)
    rect(12,19+shift,8,1,edge)
    star(20,22+shift,gold)
  if(seated){
    const hand=23+shift
    tile(nap?16:22,hand-1,6,5,1,outline)
    rect(nap?17:23,hand,4,3,look.skin?shade:'ffb076')
    rect(nap?17:23,hand,3,2,look.skin?skin:'ffdfaf')
  }
  return pixels
 }
 const cache=new Map()
 function frame(pose,look){
  const key=pose+Object.keys(colors).map(k=>look[k]).join('')+look.style+look.eyes+look.face+look.pin
  if(cache.has(key))return cache.get(key)
  const c=document.createElement('canvas')
  c.width=40;c.height=36
  const g=c.getContext('2d'),pixels=pixelsFor(pose,look)
  for(let i=0;i<pixels.length;i++){
   if(!pixels[i])continue
   const x=i%40,y=Math.floor(i/40)
   g.fillStyle='#'+ink;g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)
  }
  pixels.forEach((color,i)=>{if(color){g.fillStyle='#'+color;g.fillRect(i%40,Math.floor(i/40),1,1)}})
  if(cache.size>=72)cache.delete(cache.keys().next().value)
  cache.set(key,c)
  return c
 }
 // Only the dressing mirror needs props. Gameplay draws the equipped weapon or rod.
 function portrait(pose,look){
  const body=frame(pose,look)
  if(pose==='idle')return body
  const c=document.createElement('canvas')
  c.width=40;c.height=36
  const g=c.getContext('2d')
  const fill=(x,y,w,h,color)=>{g.fillStyle='#'+color;g.fillRect(x,y,w,h)}
  if(pose==='angler'){
   fill(38,15,1,15,'ffe3b5')
   fill(37,29,3,3,ink);fill(38,30,1,1,'fe493e')
   for(const k of [3,1])for(let j=0;j<15;j++)fill(23+j,30-j-k,2,k+1,k===1?gold:ink)
  }
  if(pose==='sleep'){
   for(const [x,y] of [[28,10],[33,4]]){
    fill(x,y,4,1,light);fill(x,y+4,4,1,light)
    for(let j=1;j<=3;j++)fill(x+3-j,y+j,1,1,light)
   }
  }
  g.drawImage(body,0,0)
  if(pose==='cast'){
   for(let j=0;j<8;j++)fill(21+j,23-Math.floor(j/2),2,5,ink)
   for(let j=0;j<7;j++)fill(22+j,24-Math.floor(j/2),2,3,colors.coat[look.coat][0])
   fill(27,20,5,5,ink);fill(28,21,3,3,colors.skin[look.skin][0])
   for(let i=-4;i<=4;i++){
    const w=4-Math.abs(i)
    fill(31-w,13+i,1+2*w,1,'317be0')
    if(w>0)fill(32-w,13+i,2*w-1,1,'5cfbfa')
   }
   fill(31,11,1,5,light);fill(29,13,5,1,light)
   fill(28,8,1,1,light);fill(35,17,1,1,light)
  }
  return c
 }
 return {colors,pixelsFor,frame,portrait}
})()
if(typeof module!=='undefined')module.exports=avatar
