// 万剑归宗 · Full-screen pixel cut-in. This renderer cannot issue a kill.
// A live performance is a receipt. A trial uses the same frames in a modal.
const heavenArt=(()=>{
 const {PI,sin,cos,sqrt,round,min,max,floor,abs}=Math,T=2*PI
 const hit=2.86,duration=4.65
 const white='#fffde5',mint='#8fffee',ice='#31dfea',gold='#ffc15c',amber='#ee7241',deep='#070a26'
 const unit=x=>max(0,min(1,x)),smooth=x=>unit(x)**2*(3-2*unit(x))
 const rand=i=>{const n=sin(i*78.233+12.9898)*43758.545;return n-floor(n)}
 const sheet=(w,h)=>{
  const a=document.createElement('canvas')
  a.width=w;a.height=h
  return a
 }
 function brushes(c){
  function dot(x,y,w,h,color){
   c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))
  }
  function line(x,y,X,Y,col,r=0){
   const n=max(1,Math.ceil(max(abs(X-x),abs(Y-y))))
   for(let i=0;i<=n;i++)dot(x+(X-x)*i/n-r,y+(Y-y)*i/n-r,2*r+1,2*r+1,col)
  }
  function gem(x,y,r,col){
   for(let j=-r;j<=r;j++)dot(x+abs(j)-r,y+j,2*(r-abs(j))+1,1,col)
  }
  function star(x,y,r,col){
   r=round(r)
   dot(x-r,y,2*r+1,1,col);dot(x,y-r,1,2*r+1,col)
   if(r>2)gem(x,y,1,white)
  }
  function glow(x,y,r,col){
   if(r<1)return
   const m=c.createRadialGradient(x,y,0,x,y,r)
   m.addColorStop(0,col);m.addColorStop(1,'transparent')
   dot(x-r,y-r,r*2,r*2,m)
  }
  function ring(x,y,rx,ry,col,at=0,span=T){
   const n=Math.ceil(max(rx,ry)*span*1.2)
   for(let i=0;i<=n&&n;i++){
    const a=at+span*i/n
    dot(x+rx*cos(a),y+ry*sin(a),1,1,col)
   }
  }
  return {dot,line,gem,star,glow,ring}
 }
 // A stepped double edge, winged crossguard and an open diamond in the fuller.
 function imperial(){
  const a=sheet(87,157),{dot,line,gem,star}=brushes(a.getContext('2d'))
  const x=43
  for(let i=0;i<25;i++){
   dot(x-3,i+5,7,1,'#065179')
   dot(x-1,i+5,3,1,i%4===0?gold:mint)
  }
  for(let i=0;i<119;i++){
   const w=round(min(9,(119-i)*.29,6+4*abs(sin(i*.053))))
   const y=37+i
   dot(x-w-2,y,2*w+5,1,'#127ebd')
   dot(x-w-1,y,2*w+3,1,mint)
   dot(x-w,y,2*w+1,1,white)
   dot(x,y,w,1,'#52fffa')
   if(i<96){
    const r=round(min(4,w*.6,(96-i)/6))
    dot(x-r,y,2*r+1,1,'#08739f')
    dot(x,y,1,1,ice)
   }
  }
  for(const d of [-1,1]){
   for(let k=0;k<3;k++){
    const X=x+d*(41-7*k),Y=14+k*11
    for(let i=0;i<31;i++){
     const u=i/30,w=round((6-k)*sin(PI*u))
     const px=x+(X-x)*u,py=31+6*k-(31+6*k-Y)*u*u+2*sin(PI*u)
     dot(px,py-w,2,w*2+2,'#174973')
     dot(px,py-w,2,w+1,k===1?mint:gold)
     dot(px,py-w,2,1,white)
     dot(px,py+1,2,w,k===1?'#009caf':'#bd5730')
    }
    star(X,Y,2,k===1?mint:gold)
   }
   line(x+d*14,31,x+d*11,49,white,1)
   line(x+d*11,49,x,68,gold)
   line(x+d*5,26,x+d*11,12,gold)
   line(x+d*11,12,x+d*8,20,white)
  }
  gem(x,5,5,gold);gem(x,5,3,white)
  for(const [r,c] of [[15,'#144979'],[13,gold],[11,white],[9,'#083e71'],[6,ice],[3,white]])gem(x,35,r,c)
  for(let k=0;k<4;k++){gem(x,58+k*16,4-k,gold);gem(x,58+k*16,3-k,white)}
  return a
 }
 function smallBlade(warm){
  const s=sheet(11,31),{dot,line,gem}=brushes(s.getContext('2d'))
  const edge=warm?gold:ice,shade=warm?'#c65a32':'#0c79b4'
  dot(4,1,3,27,shade);dot(5,0,1,30,edge)
  dot(4,9,3,17,edge);dot(5,8,1,21,white)
  for(const d of [-1,1]){
   line(5,9,5+d*5,5,shade);line(5,8,5+d*5,4,edge)
  }
  gem(5,8,2,gold);gem(5,8,1,white);gem(5,1,1,gold)
  return s
 }
 function sky(w,h,x,y,r,f){
  const a=sheet(w,h),c=a.getContext('2d'),{dot,line,star,ring,glow}=brushes(c)
  const grad=c.createLinearGradient(0,0,0,h)
  ;['#05071d','#0e2159','#124778','#2685a8','#154277','#070d2e'].forEach((color,i)=>grad.addColorStop(i/5,color))
  dot(0,0,w,h,grad)
  glow(x,y,r*1.8,'#2fe3df66')
  for(let j=0;j<w/2;j++){
   const sx=rand(j)*w,sy=rand(j+228)*h*.68
   star(sx,sy,j%21===0?1:0,j%7===0?gold:'#cdfdffd0')
  }
  for(let i=0;i<3;i++){
   const z=[.68,.76,.89][i]*h,col=['#124a78','#0c2d59','#091a40'][i]
   for(let j=0;j<w;j+=2){
    const dist=abs(j/w-.5)*2
    const top=z-h*dist*(.2+.12*sin(j*.06+i*4)+.036*sin(j*.17+2*i)+.016*cos(j*.54))
    dot(j,top,2,h,col)
    if(i<2)dot(j,top,2,2,i?'#23598a':'#438ca9')
   }
   for(let k=0;k<16;k++){
    const x0=w*rand(k*7+3*i),y0=z+(rand(k+i*51)-.5)*h*.13
    for(let n=0;n<20;n++)dot(x0+n*3-30,y0+sin(n*.45)*2+sin(n*.86)*2,4,round(4+sin(n*.4)*2),'#8cf2ff14')
   }
  }
  // Distant tiled roofs above the clouds.
  for(const d of [-1,1]){
   const px=x+d*w*.39,py=f-h*(d<0?.21:.29)
   for(let i=0;i<4;i++){
    const z=py-i*9,b=10-i
    dot(px-b*.6,z,round(1.2*b),10,'#061331')
    for(let j=-b;j<=b;j++)dot(px+j,z-4+min(4,abs(j))-(abs(j)>b-2?2:0),1,3,'#07132c')
    for(let j=-1;j<=1;j++)dot(px+3*j,z+4,1,2,gold)
   }
   dot(px,py-40,1,13,deep);star(px,py-40,1,gold)
   for(let i=0;i<31;i++)dot(px-15+i,py+8,1,round((16-abs(i-15))*(2+rand(i))),'#08112f')
  }
  for(let i=0;i<110;i++)dot(rand(i)*w,f+rand(i+99)*(h-f),2+rand(i+83)*18,1,'#7af8ff20')
  for(let i=0;i<4;i++)ring(x,f+1,r*(.9+i*.2),r*(.12+i*.04),'#47ecff55')
  return a
 }
 function renderer(canvas,look,foe,trial){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  c.imageSmoothingEnabled=false
  const {dot,star,gem,ring,glow,line}=brushes(c)
  const x=round(w*.5),y=round(h*.415),f=round(h*.786),r=round(min(w*.36,h*.263))
  const bg=sky(w,h,x,y,r,f),big=imperial(),blades=[smallBlade(false),smallBlade(true)]
  const heroX=round(x-min(w*.31,h*.41))
  function sword(X,Y,a,size,warm){
   c.save();c.translate(round(X),round(Y));c.rotate(a-PI/2)
   c.drawImage(blades[+warm],-round(5*size),-round(15*size),round(11*size),round(31*size));c.restore()
  }
  function inscription(label,Y,col,font=12,spacing=2){
   c.font=font+'px Island,monospace';c.textAlign='center';c.textBaseline='middle'
   const step=font+spacing,L=(label.length-1)*step/2
   Array.from(label).forEach((ch,i)=>{
    const X=round(x-L+i*step)
    c.fillStyle=deep;c.fillText(ch,X+1,Y+2);c.fillText(ch,X-1,Y+1)
    c.fillStyle=col;c.fillText(ch,X,Y)
   })
   for(const d of [-1,1]){
    const start=x+d*(L+font*.8)
    line(start,Y,start+d*min(w*.1,34),Y,gold)
    gem(start,Y,2,gold);star(start+d*min(w*.1,34),Y,2,white)
   }
  }
  function seal(t,R){
   const a=t*.37
   for(const [k,col] of [[1,mint],[.96,ice],[.81,gold],[.76,amber],[.68,mint],[.38,ice]])ring(x,y,R*k,R*k,col)
   for(let j=0;j<72;j++){
    const q=j*T/72-a,dx=cos(q)*R,dy=sin(q)*R
    const s=j%3?.92:.85
    line(x+dx*s,y+dy*s,x+dx*.95,y+dy*.95,j%3===0?white:gold)
    if(j%9===0){
     gem(x+dx,y+dy,4,gold);gem(x+dx,y+dy,2,deep);star(x+dx,y+dy,1,mint)
    }
   }
   for(let j=0;j<8;j++){
    const q=j*T/8+a,rot=q+3*T/8
    line(x+cos(q)*R*.68,y+sin(q)*R*.68,x+cos(rot)*R*.68,y+sin(rot)*R*.68,'#93ffefaa')
    ring(x,y,R*1.06,R*1.06,white,q,.42)
    star(x+cos(q)*R*.68,y+sin(q)*R*.68,2,gold)
   }
  }
  // Segmented sword wings open wide before folding back into the final blow.
  function wings(t){
   const u=smooth((t-1.08)/.74)*(1-smooth((t-2.47)/.34))
   if(u<.01)return
   const base=y+r*.19,reach=min(w*.49,h*.79)*u
   c.save();c.globalAlpha=u*.93
   for(const d of [-1,1]){
    for(let j=8;j>=0;j--){
     const len=reach*(1-.057*j),drop=r*(1.47-.26*j+.08*sin(t*6-j*.23))*u
     const X=x+d*len,Y=base-drop
     const s=x+d*r*(.16+.01*j)*u,b=base+j*.034*r
     const col=j%3===0?gold:ice
     const width=r*.077*u*(1-j*.035)
     for(let k=0;k<65;k++){
      const f=k/64,px=s+(X-s)*f,py=b+(Y-b)*f+.17*r*sin(PI*f)
      const half=width*sin(f*PI)**.72
      const step=round(abs(X-s)/64)+1
      dot(px,py-half,step,half*2+2,j%3===0?'#d5683180':'#1484dac0')
      dot(px,py-half,step,1+half*.64,col)
      dot(px,py-half,step,1,white)
     }
     const a=Math.atan2(Y-b,X-s)
     sword(X-cos(a)*10,Y-sin(a)*10,a,1.15*u,j%3===0)
     star(X,Y,1+sin(7*t+j),white)
    }
   }
   c.restore()
  }
  function strike(t){
   const age=t-hit,air=smooth((t-.24)/.62)*(1-smooth((age-.2)/.98)),fall=unit((t-2.54)/.32)**3
   c.clearRect(0,0,w,h)
   c.save()
   const shake=age>=0?max(0,1-age/.53):0
   c.translate(round(sin(age*96)*4*shake),round(cos(age*75)*3*shake))
   const zoom=1+.13*(1-smooth(t/.85))+.12*smooth((t-2.26)/.6)*(1-smooth(age/.27))
   c.drawImage(bg,round(x*(1-zoom)),round(y*(1-zoom)),round(w*zoom),round(h*zoom))
   wings(t)
   const heroY=f-round(air*(r*.45+3*sin(t*4)))
   const targetY=f-round(air*6)
   const scale=max(1,min(1.6,h/225,w/188))
   glow(x,y,r*1.45,'#1fe2ff55')
   for(let j=0;j<65;j++){
    const X=w*rand(j*3),Y=h*(1-(rand(j+134)+t*(.15+rand(j)*.2))%1)
    dot(X,Y,1,j%4?2:7,j%3?'#74e6ff77':'#ffde99b0')
   }
   if(t>.12&&age<.76){
    const u=smooth((t-.12)/.73),R=r*u*(1+.42*smooth(age/.62))
    // Two luminous ribbons coil up from the horizon to the blade.
    for(const d of [-1,1])for(let k=0;k<3;k++){
     const phase=t*2.42+k*2.094
     for(let i=0;i<92;i++){
      const m=i/91,U=phase+m*2.5
      const X=x+d*(r*.16+(w-r*.32)*.5*(1-m)**1.7+sin(U)*r*.35)
      const Y=y+cos(U)*r*(.65-.35*m)+sin(m*PI)*r*.96
      const v=sin(m*PI)*u
      dot(X,Y,2+4*(1-m),2+9*v,k===0?'#ffc47615':'#5efbff23')
      if(v>.27)dot(X,Y,2+5*(1-m),1,k===0?'#ffe69698':'#89feff9e')
      if(i%13===0&&u>.5)star(X,Y,1,k===0?gold:mint)
     }
    }
    c.save();c.globalAlpha=u*(1-smooth(age/.57))
    seal(t,R)
    // A crown of blades folds into two counter-rotating volleys.
    for(let i=0;i<32;i++){
     const inner=i>=20,q=i*T/(inner?12:20)+t*(inner?-.85:.42)
     const k=smooth((t-.27-i*.015)/.47)
     const fly=unit((t-1.72-i*.019)/.45)**2
     if(!k||fly>=1)continue
     const radius=R*(inner?.57:1.19)
     const a=q+sin(fly*PI)*.31
     const U=x+cos(a)*radius,V=y+sin(a)*radius
     const X=U+(x-U)*fly,Y=V+(targetY-10-V)*fly
     const dir= Math.atan2(targetY-10-V,x-U)
     if(fly>0)line(X,Y,X+(U-X)*.7,Y+(V-Y)*.7,inner?gold:ice)
     sword(X,Y,a+PI+Math.atan2(sin(dir-a-PI),cos(dir-a-PI))*smooth(fly*4),k*r*(inner?.010:.016),inner)
    }
    c.restore()
   }
   // Clouds of distant falling swords cross both edges of the viewport.
   if(t>.7&&age<.39)for(let i=0;i<64;i++){
    const k=unit((t-.73-rand(i+900)*1.65)/.87)
    if(!k||k===1)continue
    const d=i%2?1:-1,dx=w*(.18+.59*rand(i+8))*d
    const X=x+dx*(1-k*k*.93),Y=-h*.13+k*k*h*.92
    const q=Math.atan2(h*.92,-dx*.93),len=20+rand(2*i)*52
    line(X,Y,X-len*cos(q),Y-len*sin(q),i%5?'#64eeffbb':'#ffbc59ca')
    sword(X,Y,q,.42+.48*rand(i),i%5===0)
   }
   for(let j=0;j<3;j++)ring(x,f,round(r*(.46+j*.28)),round(r*(.065+j*.046)),j===1?white:ice,t*2*j,T)
   glow(heroX,heroY-13,32,'#2cfadfca')
   ring(heroX,heroY,20,3,gold)
   for(let j=0;j<4;j++){
    const a=j*PI/2+t*3
    sword(heroX+22*cos(a),heroY-12+9*sin(a),-PI/2,.58,true)
   }
   c.drawImage(avatar.frame(age<0?'cast':'slash',look),heroX-round(16*scale),heroY-round(34*scale),round(40*scale),round(36*scale))
   // Match the hero's casting hand to the blade and release together.
   const hx=heroX+round(13*scale),hy=heroY-round(13*scale)
   const angle=-1.4+.18*sin(t*4)+1.83*smooth((age+.24)/.21)-1.31*smooth((age-.37)/.55)
   line(heroX+5,heroY-round(11*scale),hx,hy,deep,3)
   line(heroX+5,heroY-round(11*scale),hx,hy,'#'+avatar.colors.coat[look.coat][0],2)
   glow(hx+cos(angle)*17,hy+sin(angle)*17,21,'#08ffed98')
   sword(hx+cos(angle)*12*scale,hy+sin(angle)*12*scale,angle,1.14*scale,false)
   gem(hx,hy,2,'#'+avatar.colors.skin[look.skin][0])
   if(age<0)c.drawImage(slimeArt.frame(foe,t>2.32?1:0),x-round(17*scale),targetY-round(31*scale),round(34*scale),round(32*scale))
   else if(age<1.5){
    // Split the defeated sprite into rising pixels, then let gravity carry them down.
    const slime=slimeArt.frame(foe,1)
    for(let j=0;j<96;j++){
     const px=j%12*3,py=8+floor(j/12)*3
     const dx=(px-16)*(1+age*6),dy=py-31-age*(20+rand(j)*112)+age*age*110
     c.drawImage(slime,px,py,3,3,round(x+dx),round(f+dy),3,3)
    }
   }
   if(t>.97&&age<.84){
    const u=smooth((t-.97)/.8),len=round((f-h*.107)*(.68+.32*fall))
    const tip=round(y+r*.53-(1-u)*h*.62-6*sin(t*3)+fall*(f-y-r*.53+8+6*sin(t*3)))
    const size=len/157,wide=round(87*size*(1-.91*smooth((age-.14)/.66)))
    c.save();c.globalAlpha=u*(1-smooth((age-.38)/.46))
    glow(x,tip-len*.6,r*.84,'#bbfffda0')
    for(let j=0;j<18;j++){
     const dx=(rand(j)-.5)*wide*.74
     dot(x+dx,tip-len*(.3+((j*.37+t*.52)%1)*.76),1,8+rand(j)*18,'#caffff9f')
    }
    c.drawImage(big,x-round(wide*.5),tip-len,wide,len)
    star(x,tip-len+round(len*.227),5+round(3*sin(t*5)),white)
    c.restore()
   }
   if(t>1.65&&age<0){
    for(let j=0;j<27;j++){
     const k=unit((t-1.68-j*.031)/.39),a=j*2.39
     if(!k||k===1)continue
     const R=r*(1-k)
     star(x+R*cos(a),targetY-9+R*sin(a)*.54,2,j%2?mint:gold)
    }
   }
   if(age>=0){
    const rise=unit(age/.12),fade=1-smooth((age-.17)/.76)
    if(age<.95){
     const radius=(.15+.85*rise)*r*.6*fade
     glow(x,f-13,r*1.7*fade,'#fffacd')
     for(const [factor,col] of [[1.42,'#83f7ff66'],[1,ice],[.77,mint],[.49,white]]){
      const half=round(radius*factor)
      dot(x-half,0,half*2+1,f+5,col)
     }
     for(let i=0;i<34;i++){
      const dx=(rand(i)-.5)*r*3.4*rise
      dot(x+dx,0,1+rand(3*i)*2,f*fade*(.55+.45*rand(i+123)),i%2?gold:mint)
     }
    }
    const u=1-(1-unit(age/1.15))**3
    if(age<1.1){
     c.save();c.globalAlpha=1-smooth((age-.47)/.63)
     for(let i=0;i<4;i++)ring(x,f-2,(w*.75+i*15)*u,(r*.42+i*3)*u,i%2?gold:white)
     for(let i=0;i<36;i++){
      const a=i*T/36,len=(.35+rand(i)*.65)*max(w,h)*u
      const k=len*(.45+.55*unit(age/.84))
      line(x+cos(a)*k,f+sin(a)*k,x+cos(a)*len,f+sin(a)*len,i%3?mint:gold,i%5?0:1)
     }
    }
    if(age<1.1)c.restore()
    for(let i=0;i<100;i++){
     const dir=rand(i+32)*PI,dist=(.25+.75*rand(i))*max(w,h)*.59
     const X=x+dist*cos(dir)*u,Y=f-dist*sin(dir)*u+age*age*43
     star(X,Y,age<1&&i%4===0?2:0,i%2?mint:gold)
    }
    if(age<.075){dot(0,0,w,h,'#040724bc');line(0,f+21,w,f-38,white,1);star(x,f-9,11,gold)}
   }
   c.restore()
   const font=w<250?18:24
   if(t>.18&&age<.09){
    c.save();c.globalAlpha=smooth((t-.18)/.34)*(1-smooth((age+.18)/.27))
    const bottom=round(h*.923)
    dot(0,bottom-18,w,36,'#060c2abc')
    for(const d of [-1,1]){
     dot(0,bottom+d*18,w,1,'#b87a39')
     line(x-w*.27,bottom+d*18,x+w*.27,bottom+d*18,'#ffe2a0')
     gem(x,bottom+d*18,2,gold)
    }
    inscription('万剑归宗',bottom,gold,font,round(3+10*smooth(t/1.23)))
    c.restore()
   }
   if(age>.53){
    const gemY=round(h*.42-42-3*sin(age*6))
    glow(x,gemY,19,'#7affffbd')
    for(const [size,tint] of [[10,deep],[9,gold],[7,'#1267ab'],[5,mint],[2,white]])gem(x,gemY,size,tint)
    star(x+6,gemY-5,2,white)
    c.save();c.globalAlpha=smooth((age-.53)/.28)
    const Y=round(h*.42)
    dot(0,Y-25,w,53,'#060e2ade')
    dot(0,Y-25,w,1,'#67ecffaa');dot(0,Y+28,w,1,'#67ecffaa')
    inscription('一剑破空',Y-7,gold,font)
    inscription(trial?'试放结束':ledger.slimeOf(foe).name+'史莱姆 · 晶核+1',Y+15,mint,12,0)
    c.restore()
   }
  }
  return strike
 }
 let running=null
 function stop(){
  if(!running)return
  const {frame,host,trial}=running
  running=null
  cancelAnimationFrame(frame)
  if(trial)host.close()
  host.remove()
 }
 function play(look,foe,trial=false,still=false){
  stop()
  const host=document.createElement(trial?'dialog':'div')
  host.className='heavenStage'
  host.setAttribute('aria-label',trial?'万剑归宗试放':'万剑归宗，额外讨伐一只史莱姆，晶核加一')
  const canvas=document.createElement('canvas')
  host.appendChild(canvas)
  if(trial){
   const close=document.createElement('button')
   close.textContent='结束试放 ×';close.onclick=stop
   host.oncancel=e=>{e.preventDefault();stop()}
   host.appendChild(close)
  }else{
   host.setAttribute('role','status')
   host.addEventListener('pointerdown',e=>{e.preventDefault();stop()},{once:true})
  }
  document.body.appendChild(host)
  if(trial)host.showModal()
  const session=running={host,trial,frame:0}
  let render,last=-100,shape='',start=performance.now()
  function paint(now){
   if(running!==session)return
   const t=still?1.6:(now-start)/1000
   if(t>=duration){stop();return}
   const W=innerWidth,H=innerHeight,key=W+':'+H
   if(key!==shape){
    shape=key
    const unitSize=max(1,min(W/224,H/270))
    canvas.width=round(W/unitSize);canvas.height=round(H/unitSize)
    render=renderer(canvas,look,foe,trial)
    last=-100
   }
   if(now-last>=1000/32){
    host.style.opacity=trial?1:min(1,t*6,(duration-t)*2.5)
    render(t);last=now
   }
   if(!still)session.frame=requestAnimationFrame(paint)
  }
  paint(start)
 }
 return {renderer,play,stop,duration}
})()
