// Pure pixel effects. p is the elapsed attack time in seconds. All positions
// come from the grip or target, so short and wide arenas use the same timings.
function createWeaponEffects({block,glow,spark,gem,line,dot,arrow,star}){
  const {sin,cos,round,abs,max,min,PI}=Math
  const tau=2*PI,white='#fffeec',ink='#21142f',gold='#ffd854'
  const unit=x=>max(0,min(1,x)),lerp=(x,y,f)=>x+(y-x)*f
  function oval(x,y,a,b,c){
    a=round(a);b=round(b)
    for(let j=-b;j<=b;j++){
      const half=round(a*Math.sqrt(1-(j/(b+.25))**2))
      block(x-half,y+j,2*half+1,1,c)
    }
  }
  function arc(x,y,a,b,start,span,r,c){
    const n=max(4,Math.ceil(max(a,b)*abs(span)*1.25))
    for(let i=0;i<=n;i++){
      const angle=start+span*i/n
      gem(x+a*cos(angle),y+b*sin(angle),r,c)
    }
  }
  function rays(x,y,n,angle,r,len,color){
    for(let i=0;i<n;i++){
      const a=angle+i*tau/n,h=len*(i%2?.55:1)
      line(x+r*cos(a),y+r*sin(a),x+(r+h)*cos(a),y+(r+h)*sin(a),0,color)
    }
  }
  function leaf(x,y,a){
    const u=cos(a),v=sin(a)
    line(x-u*3,y-v*3,x+u*3,y+v*3,2,'#0b5c54')
    line(x-u*2,y-v*2,x+u*2,y+v*2,2,'#71da4c')
    line(x-u*3,y-v*3,x+u*3,y+v*3,0,'#f1ff90')
  }
  function petal(x,y,a,size){
    const u=cos(a),v=sin(a),X=x+u*size,Y=y+v*size
    line(x,y,X,Y,2,'#bc295e')
    line(x,y,X,Y,1,'#ff89bc')
    gem(X,Y,2,'#ffafd5')
    dot(X-v,Y+u,white)
  }
  function crescent(x,y,r,angle){
    // Two offset arcs meet at the horns. Leave the inside transparent.
    for(let j=-r;j<=r;j++){
      const edge=Math.sqrt(r*r-j*j),inside=edge*.52
      for(let i=round(inside);i<=round(edge);i++){
        const X=x+i*cos(angle)-j*sin(angle),Y=y+i*sin(angle)+j*cos(angle)
        gem(X,Y,1,'#7543da')
      }
    }
    for(let j=-r;j<=r;j++){
      const edge=round(Math.sqrt(r*r-j*j))
      for(let i=round(edge*.52);i<=edge;i++)
        dot(x+i*cos(angle)-j*sin(angle),y+i*sin(angle)+j*cos(angle),i>=edge-1?white:'#d5a1ff')
    }
  }
  function embers(x,y,f){
    for(let i=0;i<12;i++){
      const k=(i*7%13)/13,q=unit(f*1.35-k*.35)
      if(!q||q>=1)continue
      const X=x+(i%2?-1:1)*(4+14*k)*q,Y=y-(15+23*k)*q+20*q*q
      line(X,Y,X-1,Y+2,0,'#ff632e');dot(X,Y,'#ffec72')
    }
  }
  function chips(x,y,f){
    for(let j=0;j<8;j++){
      const dx=cos(j*2.4)*(10+j)*f,dy=sin(j*2.4)*(11+j)*f+12*f*f-5*f
      gem(x+dx,y+dy,f<.52?1:0,j%2?'#c0783f':'#ffe2a0')
    }
  }

  // Basic arrow, a spreading volley, a lofted crescent and a charged sunbeam.
  function bowFlight(w,x,y,X,Y,p){
    const f=unit((p-.48)/.38),h=(p-.86)/.38
    if(p<.1||p>=1.24)return
    const charge=unit((p-.1)/.38),air=p>=.48&&h<0
    const px=lerp(x,X,f),py=lerp(y,Y,f)
    if(w.id==='woodBow'){
      if(air){
        const a=py-3*sin(PI*f)
        block(px-24,a,4,1,'#ffdda8')
        arrow(px,a,w)
      }else if(h>=0){
        if(h<.4)rays(X,Y,6,.5,2+10*h,4,white)
        chips(X,Y,h)
      }
    }else if(w.id==='leaf'){
      for(let i=-1;i<=1;i++){
        const gap=i*(8*charge*(1-f)+9*sin(PI*f))
        const a=px+(i===0?3:0),b=py+gap-4*sin(PI*f)
        if(h<0&&charge>.35){
          if(air)for(let k=1;k<8;k++){
            const v=max(0,f-k*.041)
            dot(lerp(x,X,v),lerp(y,Y,v)+i*(8*(1-v)+9*sin(PI*v))-4*sin(PI*v),k%2?'#beff54':'#46cd79')
          }
          leaf(a,b,i*(.5-f)*1.8)
        }
      }
      if(h>=0){
        for(let i=0;i<7;i++){
          const a=i*tau/7+h*2,r=4+15*h
          if(h<.8)leaf(X+cos(a)*r,Y+sin(a)*r*.75+6*h*h,a+1.1)
          else dot(X+cos(a)*r,Y+sin(a)*r*.75,'#b7ec67')
        }
      }
    }else if(w.id==='moon'){
      const cy=py-14*sin(PI*f)
      if(h<0){
        if(air)for(let k=1;k<=11;k++){
          const v=max(0,f-k*.042)
          spark(lerp(x,X,v),lerp(y,Y,v)-14*sin(PI*v)+3*sin(v*20),k%4?0:1,'#deabff')
        }
        glow(px,cy,15,'#a656ff9c')
        crescent(px-5,cy,round(charge*10),-.85+1.55*f)
      }else{
        const r=round(13-8*h)
        for(const d of [-1,1]){
          crescent(X+d*h*12,Y-5*h,r,PI*h+(d<0?PI:0))
          spark(X+d*13,Y-12*sin(PI*h),1,'#e9d3ff')
        }
      }
    }else if(w.id==='sun'){
      if(p<.48){
        rays(x,y,12,p*2,5,charge*6,gold)
        oval(x,y,charge*5,charge*5,'#ff802b');gem(x,y,round(charge*3),white)
      }else if(h<.36){
        const u=unit((p-.48)/.38),end=lerp(x,X,u*u)+max(0,h)*44
        const height=lerp(y,Y,u*u)
        const a=h<0?x:lerp(x,X,h/.36)
        glow(end,height,17,'#ff7928d0')
        for(const [r,c] of [[3,'#e34326'],[2,'#ff9d17'],[1,'#ffef69'],[0,white]])
          line(a,lerp(y,Y,unit(h/.36)),end,height,r,c)
        for(const d of [-1,1])line(end-8,height+5*d,end+2,height,1,gold)
      }
      if(h>=0){
        const r=round(5+11*h)
        arc(X,Y,r,r,0,tau,h<.5?1:0,'#ffbd38')
        rays(X,Y,16,.35*h,r+1,9*(1-h),white)
        if(h<.35)gem(X,Y,round(6-16*h),white)
      }
    }
  }

  // Each spell has its own charge, path and impact. The star is summoned above
  // the target, while the crest follows the ground even on a narrow viewport.
  function magic(w,x,y,X,Y,p){
    if(p>=1.25)return
    const f=unit((p-.47)/.39),h=(p-.86)/.39,k=unit(p/.42)
    const px=lerp(x,X,f),py=lerp(y,Y,f)
    if(w.id==='woodWand'){
      const b=py-6*abs(sin(2*PI*f))+4*sin(PI*f)
      if(h<0){
        if(f>0)for(let i=1;i<=6;i++){
          const v=max(0,f-i*.04)
          dot(lerp(x,X,v),lerp(y,Y,v)-6*abs(sin(2*PI*v))+4*sin(PI*v),'#f7ea86')
        }
        gem(px,b,round(4*k),'#518242')
        gem(px,b,round(3*k),'#c2ff83')
        spark(px,b,1,white)
      }else{
        const r=round(3+h*10)
        rays(X,Y,5,h*2,r,4*(1-h),'#b4f585')
        spark(X,Y,round(4*(1-h)),'#f5ffbc')
      }
    }else if(w.id==='tide'){
      if(p<.47){
        for(let j=0;j<4;j++){
          const a=p*7+j*PI/2
          arc(x+cos(a)*8,y+sin(a)*6,round(k*2),round(k*2),0,tau,0,'#80ffff')
        }
      }else if(h<0){
        const base=Y+8,top=base-11-6*sin(PI*f)
        for(let j=0;j<23;j++){
          const u=j/22,ht=round((base-top)*(1-u)**1.7)
          const sx=px-j
          block(sx,base-ht,1,ht+1,'#1468ba')
          block(sx,base-ht,1,round(ht*.48)+1,'#22ccdb')
          dot(sx,base-ht,'#cdffff')
          if(j%4===1)dot(sx,base-ht-2,'#93ffff')
        }
        arc(px+4,top+4,6,6,PI,PI*1.37,2,'#14bcd9')
        arc(px+4,top+4,6,6,PI,PI*1.37,1,'#cdffff')
        gem(px+7,top+7,1,white)
      }else{
        arc(X,Y+8,17*h,4*h,0,tau,0,'#5cfbff')
        for(let i=-4;i<=4;i++){
          const a=X+i*4*h,b=Y+8-(24-abs(i)*3)*sin(h*PI)
          line(a,b,a-i*.55,b+5,1,'#288de2')
          gem(a,b,1,'#beffff')
        }
      }
    }else if(w.id==='bloom'){
      if(h<0){
        for(let i=0;i<5;i++){
          const a=tau*i/5+p*8,r=(13-6*k+5*sin(f*PI))*(1-f*.72)
          const u=px+cos(a)*r,v=py+sin(a)*r-6*sin(PI*f)
          if(k>.25)petal(u,v,a,2)
        }
        spark(px,py-6*sin(PI*f),2,'#fff3a4')
      }else{
        const radius=sin(PI*h)
        for(let i=0;i<8;i++){
          const a=i*PI/4+h*.6,r=2+14*h*h
          petal(X+cos(a)*r,Y+sin(a)*r,a,9*radius)
        }
        gem(X,Y,round(5*radius),gold);spark(X,Y,round(radius*3),white)
      }
    }else if(w.id==='wand'){
      if(p<.47){
        // A five-point constellation marks the landing spot.
        const point=i=>[X+cos(i*tau/5-PI/2)*12,Y+sin(i*tau/5-PI/2)*8]
        for(let i=0;i<5;i++){
          const a=point(2*i),b=point(2*i+2),u=unit(k*5-i)
          if(u>0)line(...a,lerp(a[0],b[0],u),lerp(a[1],b[1],u),0,'#ffcb49')
          spark(...a,1,white)
        }
        spark(x,y,round(5*k),white)
      }else if(h<0){
        const path=u=>[X-19*(1-u),Y-34*(1-u*u)]
        for(let i=9;i>=1;i--){
          const a=path(max(0,f-.062*i))
          gem(...a,round(5-i*.49),i>5?'#ff7c33':'#ffdc49')
          if(i<7)gem(...a,1,white)
          spark(a[0]+(i%2?6:-6),a[1],i%3?0:1,white)
        }
        glow(...path(f),17,'#ffbf42ce')
        star(...path(f))
      }else{
        rays(X,Y,10,h*.5,4+h*11,11*(1-h),'#ffe06a')
        for(let i=0;i<5;i++){
          const a=i*tau/5-PI/2+h*.6,r=5+13*h
          spark(X+r*cos(a),Y+r*sin(a),round(3*(1-h)),gold)
        }
      }
    }
  }

  function frost(x,y,f){
    for(let i=-2;i<=2;i++){
      const u=unit((f-.07*abs(i))*1.18)
      if(!u||u>=1)continue
      const a=x+5*i,dx=i*3
      const height=round((25-5*abs(i))*min(1,u*3,3-3*u))
      if(height<1)continue
      for(let j=0;j<=height;j++){
        const r=round(min(4,(height-j)*.32)),cx=a+j*dx/height
        block(cx-r,y-j,2*r+1,1,'#2452bb')
        block(cx-r,y-j,r+1,1,'#7eeaff')
        dot(cx-r,y-j,white)
      }
      const v=unit((u-.35)/.65)
      if(v){
        const X=a+dx*(1+v),Y=y-height-11*sin(v*PI)
        gem(X,Y,round(2*(1-v)),'#71dfff');spark(X,Y,1,white)
      }
    }
  }
  function blaze(x,y,f){
    const h=sin(PI*f)
    glow(x,y-7,22*h,'#ff531ac9')
    for(let i=-6;i<=6;i++){
      const k=sin(i*13+f*17),a=x+i*2
      const n=round((22-abs(i)*2.6+5*k)*h)
      if(n<=1)continue
      line(a,y,a+2*k,y-n,2,'#c62742')
      line(a,y,a+2*k,y-n+1,1,'#ff701e')
      line(a,y,a+k,y-n*.58,1,'#ffe84c')
      line(a,y,a,y-n*.28,0,white)
    }
    embers(x,y-7,f)
  }
  function rift(x,y,f){
    for(const d of [-1,1]){
      const u=unit((f-(d>0?.24:0))/.72)
      if(!u||u===1)continue
      const a=-16+32*unit(2*u-1),b=-16+32*unit(4*u)
      for(const [r,c] of [[3,'#32144d'],[2,'#9332d9'],[1,'#e88bff'],[0,white]])
        line(x+a,y+d*a*.82,x+b,y+d*b*.82,r,c)
      for(let j=0;j<6;j++){
        const t=j*5-13
        gem(x+t,y+d*t*.82+(j%2?1:-1)*u*11,round(1-u),'#dd94ff')
      }
    }
  }
  function blade(w,x,y,angle,X,floor,p){
    if(p<.32||p>1.15)return
    const f=unit((p-.535)/.6),Y=floor-10
    if(w.id==='woodSword'){
      if(p>.43&&p<.62)for(const d of [-1,1])line(x+4,y+4*d,X-3,Y+3*d,0,'#fff2bd')
      if(f>0&&f<.58){
        chips(X,Y,f/.58)
        spark(X,Y,round(5*(1-f/.58)),white)
      }
    }else if(w.id==='sword'){
      if(p>.44&&p<.76){
        const span=(.35-angle)*unit((.76-p)/.17)
        arc(x,y,24,23,angle,span,2,'#3d79d9')
        arc(x,y,25,24,angle,span,1,'#7effff')
        arc(x,y,26,25,angle,span,0,white)
      }
      if(f>0&&f<1)frost(X,floor,f)
    }else if(w.id==='flame'){
      if(p>.40&&p<.78){
        const span=(angle+2)*unit((.78-p)/.2)
        for(const [r,c] of [[24,'#b52a39'],[26,'#ff621f'],[27,'#ffc828']])
          arc(x,y,r,r,angle,-span,1,c)
        for(let i=0;i<10;i++){
          const a=angle-i*span/10,r=28+3*sin(13*i+p*30)
          gem(x+r*cos(a),y+r*sin(a),1,i%2?gold:white)
        }
      }
      if(f>0&&f<1)blaze(X,floor-2,f)
    }else if(w.id==='void'&&f>0)rift(X,Y,f)
  }
  // First rank keeps each element's silhouette but has only one projectile
  // or a short contact effect. Higher ranks share the same impact clock.
  function novice(w,x,y,X,Y,p){
    const sword=w.type==='sword',start=w.type==='bow'?.48:.47
    const h=(p-(sword?.535:.86))/.27
    if(h>=1||p<start)return
    if(h<0){
      if(sword)return
      const f=unit((p-start)/(.86-start))
      const a=lerp(x,X,f),b=lerp(y,Y,f)-(w.id==='moon'?7:2)*sin(f*PI)
      if(w.id==='woodBow')arrow(a,b,w)
      if(w.id==='leaf')leaf(a,b,-.3)
      if(w.id==='moon')crescent(a-3,b,5,f-.5)
      if(w.id==='sun'){
        line(a-9,b,a,b,1,'#ff7b2c');line(a-6,b,a,b,0,white);gem(a,b,2,gold)
      }
      if(w.id==='tide'){
        gem(a,b,3,w.dark);gem(a,b,2,w.light);dot(a-1,b-1,white)
      }
      if(w.id==='woodWand'){gem(a,b,2,'#95de56');dot(a,b,white)}
      if(w.id==='bloom')petal(a,b,9*f,2)
      if(w.id==='wand'){gem(a,b,3,'#e78728');spark(a,b,4,gold)}
      return
    }
    const r=round(7*sin(h*PI))
    if(w.id==='void')line(X-r,Y+r,X+r,Y-r,1,w.light)
    else if(w.id==='sword')gem(X,Y,round(r*.62),w.light)
    else if(w.id==='flame'||w.id==='forge'){
      for(const d of [-1,0,1])line(X,Y+2,X+d*r,Y-r*(d?1:1.6),0,d?gold:w.dark)
    }else if(w.id==='heaven')line(X,Y-r*2,X,Y+r,1,w.light)
    else if(!w.basic)rays(X,Y,5,h,2,r,w.light)
    spark(X,Y,round((1-h)*(w.basic?3:5)),white)
  }

  // Draw the outer part of each advanced technique behind the familiar
  // middle-rank effect, leaving the centre free for the original hit.
  function master(w,x,y,X,Y,p){
    if(p<.12||p>=1.25)return
    const melee=w.type==='sword',time=melee?.535:.86
    const f=unit((p-.48)/.38),h=unit((p-time)/(1.25-time)),k=sin(h*PI)
    const charge=unit((p-.12)/.32)
    const a=lerp(x,X,f),b=lerp(y,Y,f)
    const both=[-1,1]
    if(w.id==='leaf'){
      for(const d of both){
        const end=round(20*charge*(1-h))
        for(let i=0;i<end;i++){
          const t=i/20,u=lerp(a,x,t*.75),v=lerp(b,y,t*.75)+d*(5+9*sin(t*PI))*sin(f*PI)-5*sin(t*PI)
          gem(u,v,1,'#248851');dot(u,v,'#d1ff74')
        }
        if(!h)leaf(a-3,b+d*(10+12*sin(PI*f))-6*sin(PI*f),d*(1-2*f))
        else for(let j=0;j<3;j++){
          const angle=d*(j*.47+1+h)
          leaf(X+cos(angle)*17*k,Y-5+sin(angle)*16*k,angle)
        }
      }
    }else if(w.id==='moon'){
      const cx=a-4,cy=b-14*sin(PI*f)
      const r=(9+4*charge+7*h)*(1-h*h)
      arc(cx,cy,r,r,0,tau,0,'#cf9fff90')
      for(const d of both){
        const u=p*6+d*PI/2
        crescent(cx+r*cos(u),cy+r*sin(u),round((4+2*charge)*(1-h)),u)
        spark(cx+r*cos(u+.7),cy+r*sin(u+.7),1,white)
      }
    }else if(w.id==='sun'){
      if(h<.45)for(const d of both){
        const r=d*(10+3*sin(p*16))*charge
        line(x-4,y+r,lerp(x,X,f*f)+11*h,lerp(y,Y,f*f)+r*(1-f),1,'#ff7b15')
        line(x-4,y+r,lerp(x,X,f*f)+11*h,lerp(y,Y,f*f)+r*(1-f),0,white)
        spark(x-3,y+r,2,gold)
      }
      if(h>0)for(let j=0;j<8;j++){
        const u=j*PI/4+h
        line(X+11*cos(u),Y+11*sin(u),X+(11+k*14)*cos(u),Y+(11+k*14)*sin(u),1,'#ff782d')
        spark(X+(11+k*14)*cos(u),Y+(11+k*14)*sin(u),2,gold)
      }
    }else if(w.id==='sword'){
      const r=(7+15*charge)*(1-h**3)
      const cy=Y-8
      for(let i=0;i<6;i++){
        const u=i*PI/3+.52+p*.6
        const pos=(s,v=0)=>[X+r*s*cos(u+v),cy+r*s*sin(u+v)]
        line(...pos(.23),...pos(1),1,'#408bf2')
        line(...pos(.23),...pos(1),0,'#ddffff')
        for(const d of both)line(...pos(.78),...pos(.64,d*.33),0,'#9cffff')
        line(...pos(.55),...pos(.55,PI/3),0,'#7ddcff')
        gem(...pos(1),1,white)
      }
    }else if(w.id==='flame'&&h>0){
      // Twin fans of tapering feathers rise from the impact.
      for(const d of both)for(let i=0;i<5;i++){
        const u=X+d*(25-i*1.4)*k,v=Y-(31-i*7)*k
        const m=X+d*(12-i*.5)*k,n=Y-(10-i*3)*k
        for(const [r,c] of [[2,'#bc2346'],[1,'#ff722c'],[0,'#ffeb6f']]){
          line(X,Y,m,n,r,c);line(m,n,u,v,r,c)
        }
        spark(u+d*3,v-3,1,gold)
      }
    }else if(w.id==='void'){
      const r=round((6+14*charge)*(1-h*h))
      glow(X,Y,r+7,'#6d2cccda')
      oval(X,Y,r*.82,r*.82,'#150d36de')
      for(let i=0;i<3;i++){
        const u=p*6+i*tau/3
        arc(X,Y,r,r,u,1.45,1,'#9742df')
        arc(X,Y,r+1,r+1,u,1.25,0,'#fcbeff')
        spark(X+r*cos(u),Y+r*sin(u),2,white)
      }
    }else if(w.id==='tide'){
      if(f>0)for(let j=0;j<4;j++){
        const u=(j+1)/4,r=(6+u*9)*(1-h*h)
        const cy=Y+7-u*(16+19*k),cx=a+sin(tau*(p+u))*4
        arc(cx,cy,r,3,p*8+j,4.9,1,'#218edc')
        arc(cx,cy-1,r,3,p*8+j,4.1,0,'#d4ffff')
        gem(cx+r*cos(p*8+j),cy+3*sin(p*8+j),1,white)
      }
    }else if(w.id==='bloom'){
      const cy=b-7*sin(f*PI)
      for(let i=0;i<10;i++){
        const u=i*PI/5-p*3,r=charge*(13+6*k)*(1-h*h*h)
        if(i%2)leaf(a+r*cos(u),cy+r*sin(u),u+.6)
        else petal(a+r*cos(u),cy+r*sin(u),u,4*charge)
      }
    }else if(w.id==='wand'){
      for(const d of both)for(let i=0;i<2;i++){
        const q=unit((p-.33-.12*i)/.56)
        if(q>=1)continue
        const u=X+d*(11+10*i)*(1-.52*q),v=Y-(1-q*q)*(36-7*i)
        line(u,v,u+d*4,v-11*q,1,'#ff8737');line(u,v,u+d*4,v-11*q,0,white)
        gem(u,v,4,'#e96a25');gem(u,v,3,gold);spark(u,v,4,white)
      }
      if(h>0)arc(X,Y,22*k,9*k,0,tau,1,'#ffdf79')
    }else if(w.id==='forge'){
      for(const d of both)for(let i=0;i<3;i++){
        const q=unit((p-.21-.088*i)/.49)
        if(q===0||q===1)continue
        const u=X+d*(7+6*i),v=Y-31+q*q*37
        line(u,v,u,v-12,2,'#de4129');line(u,v,u,v-10,1,gold)
        gem(u,v,4,'#ff8729');gem(u,v,2,white)
      }
      if(h>0)for(let i=0;i<2;i++)arc(X,Y+7,(18+i*6)*k,4+i*2,0,tau,0,i?gold:white)
    }else if(w.id==='heaven'){
      const r=charge*(22-18*h)
      arc(X,Y-8,r,r*.76,0,tau,0,'#91ffec')
      for(let i=0;i<12;i++){
        const u=p*2+i*PI/6
        const at=(s,v=0)=>[X+s*cos(u)-v*sin(u),Y-8+s*sin(u)*.76+v*cos(u)]
        line(...at(r),...at(r+10),1,'#197da1')
        line(...at(r),...at(r+10),0,white)
        line(...at(r+8,-2),...at(r+8,2),0,gold)
        gem(...at(r+11),1,'#72ffdd')
      }
    }
  }
  return {bowFlight,magic,blade,novice,master}
}
