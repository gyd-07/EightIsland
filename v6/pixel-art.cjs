// Optional sprite authoring tool. Run with Node and sharp from v6/ to redraw the PNGs.
const sharp = require('sharp')
const outline = '190f2a'
const gold = 'ffb32f', lemon = 'fff190', light = 'fffced'
const red = 'fa393b', wine = '911d3f', teal = '26888c', mint = '67efc7'
const dark = '362042', pink = 'ecabc2', hair = 'ffe2de', lilac = 'b174a5'
let width, height, pixels
function begin(w,h) {
  width=w
  height=h
  pixels=Array(w*h).fill(null)
}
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
function exportArt(name,stroke=1){
  for(let i=0;i<stroke;i++){
    const copy=pixels.slice()
    copy.forEach((v,n)=>{
      if(v)return
      if(copy[n-width]||copy[n+width]||(n%width&&copy[n-1])||(n%width<width-1&&copy[n+1]))pixels[n]=outline
    })
  }
  const bytes=Buffer.from(pixels.map(c=>c?c+'ff':'00000000').join(''),'hex')
  return sharp(bytes,{raw:{width,height,channels:4}}).png({palette:true}).toFile('art/'+name+'.png')
}
function mage(pose) {
  begin(40,36)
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
  rect(10,21+shift,12,seated?5:8,'184565')
  rect(13,21+shift,8,5,teal)
  rect(17,22+shift,2,5,lemon)
  rect(10,28,12,1,gold)
  rect(11,26+shift,10,2,'512435')
  rect(16,26+shift,3,2,gold)
  tile(8,22+shift,6,6,1,outline)
  rect(9,23+shift,4,3,teal)
  rect(9,23+shift,3,1,mint)
  rect(9,26+shift,4,1,gold)
  rect(10,27+shift,3,2,'ffbd86')
  // Pink-white bob, dark contour, fringed bangs and gold star pin
  const palette={k:outline,d:dark,l:lilac,p:pink,h:hair,w:light,f:'ffdfad',s:'ffac84',r:red,g:gold,y:lemon,a:'fc8927'}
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
  head.forEach((row,j)=>[...row].forEach((c,i)=>{
    if(palette[c])dot(5+i,root+j,palette[c])
  }))
  for (const x of [16,23]) {
    if(nap||pose==='wink')rect(x-1,root+15,3,1,dark)
    else{
      rect(x-1,root+12,3,1,outline)
      rect(x,root+13,2,4,outline)
      dot(x,root+13,light)
      dot(x+1,root+15,'d56823')
      rect(x,root+16,2,1,'ff9327')
    }
    rect(x-2,root+16,2,1,'ff927f')
  }
  tile(6,root+8,6,6,1,dark)
  diamondPin(9,root+10)
  tile(9,19+shift,15,5,1,wine)
  rect(10,19+shift,13,3,red)
  rect(12,19+shift,8,1,'ff905c')
  star(20,22+shift,gold)
  if(!seated)return exportArt('mage-'+pose)
  const hand=23+shift
  tile(nap?16:22,hand-1,6,5,1,outline)
  rect(nap?17:23,hand,4,3,'ffb076')
  rect(nap?17:23,hand,3,2,'ffdfaf')
  return exportArt('mage-'+pose)
}
function diamondPin(x,y){
  for(let i=-2;i<=2;i++)rect(x-2+Math.abs(i),y+i,5-2*Math.abs(i),1,gold)
  star(x,y)
}
function cat(frame) {
  begin(20,18)
  const y=frame===2?3:0
  line(7,13,2,11,'f3792c',2)
  rect(2,7+y,2,5-y,'fd8124')
  rect(frame===1?1:2,6+y,2,2,light)
  tile(6,10+y,10,6-y,1,'f0b782')
  rect(7,11+y,8,4-y,light)
  rect(8,15,2,1,light)
  rect(13,15,2,1,light)
  rect(8,11+y,8,1,red)
  dot(12,12+y,gold)
  for(let i=0;i<4;i++){
    rect(6,2+i+y,1+i,1,'625365')
    rect(16-i,2+i+y,1+i,1,'ff8524')
  }
  tile(5,5+y,13,6,1,light)
  rect(6,5+y,4,2,'625365')
  rect(14,5+y,3,2,'ff8524')
  for(const x of [9,15])rect(x,8+y,frame===2?2:1,frame===2?1:2,outline)
  dot(12,9+y,wine)
  return exportArt('cat-'+frame)
}
function slime(rare,pose) {
  begin(26,24)
  const y=[7,9,6][pose], x=[3,2,4][pose],w=26-2*x
  const [lo,mid,hi,shine]=rare?['116483','1abbb7','60ffde','ceffea']:['105939','42b840','93eb35','edff93']
  tile(x,y,w,22-y,4,lo)
  tile(x+1,y,w-2,20-y,3,mid)
  tile(x+2,y,w-4,17-y,3,hi)
  tile(x+5,y,w-10,3,1,shine)
  rect(x+3,y+3,3,2,light)
  rect(x+5,y+2,2,1,light)
  for(const i of [x+4,x+11]){
    rect(i,y+6,2,4,outline)
    rect(i-1,y+10,2,1,'ffaf63')
  }
  rect(x+7,y+9,3,1,outline)
  tile(8,y-4,5,3,1,'64bc31')
  tile(14,y-5,6,4,1,'44ba2e')
  rect(13,y-3,1,3,'124f39')
  rect(15,y-5,4,1,lemon)
  if(rare){
    rect(8,y-1,11,3,gold)
    for(const a of [8,12,16])rect(a,y-3,2,3,lemon)
    star(13,y,red)
  }
  return exportArt('slime-'+rare+'-'+pose)
}

function fish(i) {
  begin(28,20)
  const [body,fin]=[['54d6ee','5464c1'],['ff8dbc','b955cd'],['ffbd39','f16a23'],['b9aff4','6e69b5'],['97ec73','168681'],['ff8651','a22456'],['65a0e9','424896'],['ffee82','ea553a']][i]
  const y=5-(i%3)
  tile(10,y-2,7+i%2,5,1,fin)
  line(6,10,2,5,fin,3)
  line(6,10,2,14,fin,3)
  tile(7,y,18,16-y,4,fin)
  tile(8,y,17,14-y,4,body)
  rect(12,13,10,2,'fff2c2')
  rect(19,8,3,3,outline)
  dot(20,8,light)
  tile(11,10,5,3,1,fin)
  if(i%2)rect(15,y+1,2,6,lemon)
  if(i===6)line(15,12,7,17,fin,2)
  if(i===7)star(15,7)
  line(11,y+2,14,y+1,light)
  return exportArt('fish-0'+(i+1))
}
function icon(name){
  // The small interface icons are drawn at their actual block count.
  begin(12,12)
  if(name==='wand'){
    line(1,9,7,3,'913350',2)
    line(1,10,7,4,gold)
    rect(1,9,2,2,lemon)
    const rows=['...y...', '..yly..','yywwyyy','.ywrg.','..grg..','.g...g.']
    rows.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c!=='.')dot(i+4,j+1,({y:lemon,w:light,r:red,l:lemon,g:gold})[c])
    }))
    rect(4,6,2,2,'4ee7f2')
  }else if(name==='sword'){
    line(4,6,9,1,'4789cd',2)
    line(4,6,9,1,'8adfff')
    line(4,5,8,1,light)
    rect(9,1,2,1,light)
    line(2,8,4,6,wine,2)
    line(2,5,6,9,'b9562b',2)
    line(2,5,6,9,lemon)
    rect(4,6,2,2,red)
    rect(1,9,2,2,gold)
  }else if(name==='moon'){
    tile(1,1,9,10,3,'8769c3')
    tile(1,1,9,9,3,'deb9ff')
    tile(2,1,8,8,3,'ffedc7')
    tile(5,0,7,7,2,null)
    star(9,3,lemon)
    dot(7,5,gold)
  }else if(name==='pad'){
    tile(1,3,10,7,1,'3887ae')
    tile(1,3,10,6,1,'62d8db')
    rect(2,3,8,3,'aaffeb')
    rect(4,8,4,2,null)
    rect(3,4,1,3,outline)
    rect(2,5,3,1,outline)
    dot(7,6,'5442bf')
    dot(9,5,red)
  }else if(name==='book'){
    tile(2,1,8,10,1,'994039')
    rect(2,2,8,6,'e47837')
    rect(3,8,7,2,'ffdea1')
    rect(3,2,1,6,gold)
    rect(6,9,2,2,red)
    star(6,4)
  }else if(name==='gear'){
    for(let i=0;i<8;i++){
      const angle=Math.PI*i/4
      rect(5+Math.round(4*Math.cos(angle)),5+Math.round(4*Math.sin(angle)),2,2,'bfceec')
    }
    tile(2,2,8,8,3,'8793bd')
    tile(2,2,8,7,2,'e0edff')
    tile(4,4,4,4,1,'5e7194')
    rect(5,5,2,2,outline)
  }else if(name==='cup'){
    tile(1,2,10,5,1,gold)
    rect(2,3,8,2,null)
    tile(3,1,6,7,2,'e9752a')
    tile(3,1,5,6,1,gold)
    rect(2,1,8,1,lemon)
    rect(5,7,2,3,gold)
    rect(3,9,6,2,'e59035')
    rect(4,9,4,1,lemon)
    dot(4,3,light)
  }else if(name==='isle'){
    begin(24,24)
    for(let i=0;i<8;i++)rect(3+i,14+i,18-2*i,1,i<3?'ac5b37':'60384e')
    tile(2,11,20,5,2,'24936c')
    tile(3,10,18,4,1,'90e64d')
    rect(6,10,11,2,lemon)
    rect(9,5,2,6,'834839')
    tile(5,4,9,5,2,'2d9c53')
    tile(6,2,7,5,2,'81eb57')
    rect(7,3,3,1,'eeff85')
    rect(15,5,1,7,'60384e')
    rect(16,5,5,3,red)
    rect(16,5,4,1,'ff9d59')
    rect(7,15,3,1,'f6a759')
    rect(12,14,3,4,'22bcda')
    rect(13,15,1,5,'9effff')
  }else if(name==='bolt'){
    line(7,1,3,5,lemon,2)
    rect(3,5,7,2,gold)
    line(7,6,4,9,lemon,2)
    line(7,2,5,4,light)
  }else if(name==='heart'){
    for(let i=0;i<5;i++)rect(1+i,5+i,10-i*2,1,wine)
    for(let i=0;i<4;i++)rect(1+i,5+i,10-i*2,1,red)
    tile(1,2,5,5,1,red)
    tile(6,2,5,5,1,red)
    rect(2,3,2,1,light)
  }
  return exportArt(name)
}
for(const pose of ['idle','up','wink','cast','brace','stride','slash','sleep','angler'])mage(pose)
for(let i=0;i<3;i++){
  cat(i)
  slime(0,i)
  slime(1,i)
}
for(let i=0;i<8;i++)fish(i)
for(const name of ['wand','sword','moon','pad','isle','book','gear','cup','heart','bolt'])icon(name)

// Lake species share the 28 × 20 catch frame. Draw back fins before the body.
function lakeFish(id,base,shade,trim,belly='fff4d0'){
  begin(28,20)
  const oval=(x,y,a,b,c)=>{
    for(let i=-b;i<=b;i++){
      const r=Math.round(a*Math.sqrt(1-(i/(b+.2))**2))
      rect(x-r,y+i,2*r+1,1,c)
    }
  }
  function fan(x,y,X,Y,r){
    for(let j=-r;j<=r;j++)line(x,y,X+Math.floor(Math.abs(j)*.45),Y+j,shade)
    for(let j=-r+1;j<=r;j+=3)line(x,y,X+Math.floor(Math.abs(j)*.45)+1,Y+j,trim)
  }
  function eye(x,y){
    rect(x,y,3,3,outline);dot(x,y,light)
  }
  function body(x,y,a,b){
    oval(x,y,a,b,shade)
    oval(x+1,y-1,a-1,b-1,base)
    oval(x+1,y+b-2,a-3,1,belly)
    rect(x-2,y-b+1,4,1,light)
  }
  function petal(x,y){
    for(let d of [-1,1]){
      rect(x+d*2-1,y-1,3,2,trim)
      rect(x-1,y+d*2-1,2,3,trim)
    }
    rect(x-1,y-1,2,2,lemon)
  }
  switch(id){
    case 9:
      fan(11,10,1,10,5);oval(14,6,4,3,shade);body(16,10,9,6)
      petal(13,10);eye(20,8);break
    case 10:
      fan(12,10,2,5,4);fan(12,10,2,14,4)
      oval(16,5,4,3,shade);body(17,10,8,7)
      oval(17,5,4,2,light);oval(13,12,3,2,trim);eye(20,8);break
    case 11:
      fan(14,10,4,4,3);fan(14,10,4,15,3)
      fan(18,9,10,4,3);fan(18,10,10,15,3)
      body(17,10,8,3);star(14,9);eye(20,8);break
    case 12:
      fan(12,10,2,10,6);oval(16,5,5,3,trim)
      body(15,10,8,6);oval(13,11,3,2,trim)
      oval(22,8,4,4,shade);oval(22,8,3,3,outline);rect(20,6,2,2,light);dot(23,9,trim)
      star(14,7);break
    case 13:
      line(6,10,2,6,shade,2);line(6,10,2,13,shade,2)
      fan(18,8,11,4,2);body(15,10,10,4)
      for(let x of [10,13,16])line(x,7,x+1,10,trim,2)
      eye(20,8);break
    case 14:
      fan(10,11,1,10,4);oval(14,8,7,3,shade);body(15,11,10,5)
      oval(11,12,3,1,trim);eye(19,8)
      line(22,12,26,10,light);line(22,13,26,16,trim);line(20,13,23,17,trim);break
    case 15:
      fan(11,10,2,10,3)
      for(let i=0;i<12;i++)line(16,10,16+Math.round(10*Math.cos(i*.524)),10+Math.round(8*Math.sin(i*.524)),shade,1)
      body(16,10,8,7);oval(16,13,6,3,belly)
      for(let i of [11,14,17])rect(i,6+i%2*2,2,2,trim)
      eye(20,8);break
    case 16:
      fan(15,9,7,4,3);line(7,10,2,5,shade,2);line(7,10,2,15,shade,2)
      body(13,10,8,4);line(18,10,26,8,trim);line(18,9,26,8,light)
      line(14,11,9,16,shade,2);eye(16,8);break
    case 17:
      fan(8,10,1,10,4);body(15,10,10,3)
      line(11,10,8,14,shade);star(15,8,trim);eye(20,9);break
    case 18:
      fan(9,10,1,10,4);tile(10,3,6,4,1,shade);body(16,10,9,6)
      for(let x of [10,13,16,18])rect(x,6+x%3,2,2,trim)
      oval(14,11,3,1,shade);eye(20,8);break
    case 19:
      line(1,6,6,10,trim);line(5,10,15,10,shade,2)
      for(const d of [-1,1]){
        for(let i=0;i<9;i++){
          rect(11-i,10+d*i,12-i,1,shade)
          rect(12-i,10+d*i,10-i,1,i%4===2?trim:base)
        }
      }
      body(18,10,7,4);star(14,9,trim);eye(20,8);break
    case 20:
      oval(5,7,2,4,shade);oval(9,6,3,2,base)
      line(6,7,10,12,shade,3);body(16,11,8,6)
      line(19,7,25,2,trim,2);line(20,7,25,2,light);eye(19,9)
      oval(13,14,3,2,shade);star(13,9);break
    case 21:
      fan(10,10,1,10,5);tile(11,3,7,6,2,shade);body(16,10,9,5)
      oval(14,9,2,3,trim);oval(19,6,2,1,trim);line(12,11,9,14,shade,2);eye(20,8);break
    case 22:
      fan(13,10,1,10,8);fan(20,7,10,4,2);fan(20,13,10,16,2)
      body(18,10,7,4);line(16,12,10,15,base);eye(20,8);break
    case 23:
      fan(12,12,2,12,4);body(15,12,8,6)
      line(16,7,19,2,shade,2);line(19,2,24,3,trim)
      oval(24,4,2,2,trim);dot(24,4,light);eye(18,10);star(12,12,trim);break
    case 24:
      fan(10,10,1,10,6);fan(17,9,8,4,2);fan(18,11,8,15,2)
      body(15,10,9,5)
      for(let x=9;x<=15;x+=3){line(x,7,x+1,9,trim);line(x+1,9,x,11,shade)}
      line(22,10,26,6,trim);line(22,11,26,13,trim);star(16,6);eye(19,8);break
  }
  return exportArt('fish-'+String(id).padStart(2,'0'))
}
;[
 ['ff9ac5','cd487c','fff6fa'],['ff5e48','ae214f','ffb742'],['d3b3ff','7b4cb6','ffadf0'],['fff0e1','bc658d','ff7898'],
 ['9cdc61','29856d','33754d'],['4bc5bd','214a6f','92f6d7'],['cced5c','488d4b','208163'],['51d0ff','21619a','a5fff3'],
 ['dbf6ff','669de3','70fffe'],['9fbafa','47599d','45427c'],['56efd2','2c509d','cc80ff'],['a88de6','6153b0','ffdc86'],
 ['fb543a','ae2443','fff4d5'],['544694','31204e','da63ae'],['f57e32','a22c53','ffe752'],['ffca43','bc4521','fff29a']
].forEach((colors,i)=>lakeFish(9+i,...colors))
begin(16,16)
tile(2,2,12,12,2,'376894')
tile(9,3,4,4,1,lemon)
for(let i=0;i<6;i++)rect(6-i,4+i,1+i*2,1,i<2?light:'56d699')
rect(2,10,12,3,'32adc4')
rect(3,10,5,1,light);rect(9,12,4,1,mint)
exportArt('lakes')
