// Draw the card from the week ledger and the current island. The landscape
// uses no DOM images, so even a local file:// source page can export a PNG.
function postcard(canvas,s,now,offset){
 const week=ledger.weekStats(s,ledger.shiftDay(now,offset*7),now)
 const scene=document.createElement('canvas')
 scene.width=288;scene.height=116
 const sky=harbor.resolve(s.home.sky,new Date(now).getHours())
 harbor.paint(scene,s.home,1.8,sky,false,true)
 canvas.width=1200;canvas.height=1000
 const g=canvas.getContext('2d'),navy='#15223e',cream='#ffedc5',gold='#ffcb68'
 const colors=['#ffbe5c','#cfabff','#66e2ce']
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 function label(str,x,y,size,c,align='left'){
  g.textAlign=align;g.font=size+'px Island, sans-serif';g.fillStyle=c;g.fillText(str,x,y)
 }
 const date=t=>ledger.dayKeyOf(t).replaceAll('-','.')
 const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60].map(n=>String(n).padStart(2,'0')).join(':')
 g.imageSmoothingEnabled=false
 rect(0,0,1200,1000,cream);rect(16,16,1168,968,navy)
 g.drawImage(scene,24,24,1152,464)
 rect(24,488,1152,6,gold)
 label('八时岛  /  一周手记',54,574,48,cream)
 label(date(week.start)+' — '+date(ledger.shiftDay(week.end,-1)),1146,571,36,gold,'right')
 for(let i=0;i<3;i++){
  const x=54+i*365
  rect(x,626,12,44,colors[i]);label(['工作','休息','自由'][i],x+30,664,36,colors[i])
  label(clock(week.totalMs[i]),x+132,668,48,cream)
 }
 for(let i=0;i<7;i++){
  const d=week.days[i],x=54+158*i
  rect(x,726,142,138,'#243758')
  let y=864
  const length=(ledger.nextMidnight(d.day)-d.day)
  for(let j=0;j<3;j++){
   const h=Math.round(d.ms[j]/length*138)
   y-=h;rect(x,y,142,h,colors[j])
  }
  label(WEEKDAYS[i],x+71,906,24,d.future?'#778cae':cream,'center')
 }
 label('家园建设  '+s.home.levels.reduce((a,b)=>a+b,0)+' / 12',54,957,24,gold)
 label(week.manualMs?'时长含手动补记   /   时 : 分':'时 : 分',1146,957,24,'#b0c6df','right')
 return '八时岛周报-'+ledger.dayKeyOf(week.start)+'.png'
}
