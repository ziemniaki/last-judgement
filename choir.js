// Pick a point on the moving centreline using the same coordinates as the weave.
function mooring(data,index,a){
 const j=index*24,r=data[j+3],b=data[j+16]*a+data[j+18]
 const lat=data[j+7]+data[j+17]*Math.sin(b),d=1+data[j+19]*Math.cos(b)
 const k=Math.max(0,Math.min(1,(r-2)/3)),e=k*k*(3-2*k)
 const x=d*Math.sin(a)*Math.cos(lat)+.23*e,y=d*Math.sin(lat)+.067*e,z=-d*Math.cos(a)*Math.cos(lat)-.18*e
 return [0,1,2].map(i=>r*(x*data[j+i]+y*data[j+i+4]+z*data[j+i+8]))
}
function murmuration(rand=Math.random){
 const {sin,cos,sqrt,PI,exp}=Math,tau=2*PI
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const count=120,stream=new Float32Array(count*16)
 const pods=Array.from({length:10},(_,i)=>({a:i*2.4,h:rand()*1.7-.85,rate:(i%2?-1:1)*(.26+rand()*.54),radius:i%4===0?1.32:3+rand()*9,phase:rand()*tau}))
 const flock=Array.from({length:count},(_,i)=>{
  const p=pods[i%10],a=p.a+rand()*.42
  return {x:p.radius*sin(a),y:p.radius*p.h,z:-p.radius*cos(a),vx:0,vy:0,vz:0,
   size:.062+rand()*.044,phase:rand()*tau,wait:rand()*.5,join:rand()*.53,
   flash:0,dx:0,dy:0,dz:0,rank:rand(),speed:.73+rand()*.6}
 })
 const s={stream,flock,site:[0,0,-5],events:[],heat:0,blast:0,serial:0}
 let now=0,begin=0,span=13+rand()*4,ring=16,angle=-.24,release=-50,rest=0
 function step(data,dt){
  now+=dt
  if(now>begin+span&&release<begin){
   release=now;s.serial++;rest=4+rand()*5

   for(const f of flock){
    if(f.relay)continue
    const a=rand()*tau,b=rand()*2-1,k=(6+rand()*15)*(.6+Math.min(1,sqrt(s.site.reduce((v,x)=>v+x*x,0))/9))
    const r=k*sqrt(1-b*b)
    f.vx+=r*sin(a);f.vy+=k*b;f.vz+=r*cos(a);f.flash=1
   }
  }
  if(release>=begin&&now>release+rest){
   begin=now;span=11+rand()*15
   const choices=[9,10,11,13,14,15,16,17,18,19]
   let next
   do next=choices[Math.floor(rand()*choices.length)]
   while(next===ring)
   ring=next
   angle+=1.4+rand()*3.5
  }
  const age=now-release,work=release<begin,progress=clamp((now-begin)/span)
  s.heat=work?progress**2:0
  s.blast=exp(-age*3.1)
  if(work)s.site=mooring(data,ring,angle+.095*sin(now*.83))
  const [X,Y,Z]=s.site,L=Math.hypot(X,Y,Z),scale=Math.min(1.9,.68+.102*L)
  // Two perpendicular tangents and an inward normal at the work site.
  const h=Math.hypot(X,Z)||.001,ux=-Z/h,uz=X/h,vx=-uz*Y/L,vy=h/L,vz=ux*Y/L
  const surge=s.heat,lock=work?ease((progress-.64)*4):0
  for(let i=0;i<10;i++){
   const p=pods[i]
   p.a+=dt*p.rate*(1+.44*sin(now*1.41+p.phase))
   const r=p.radius*(1+.22*sin(now*.91+p.phase))
   p.x=r*sin(p.a);p.y=r*(p.h*.6+.46*sin(p.a*2+p.phase));p.z=-r*cos(p.a)
   const arc=i*2.4+now*(i%2?1:-1)*.92+surge*11
   p.u=cos(arc)*(.92+.4*sin(arc*2));p.v=sin(arc)*.79;p.w=.54*cos(p.phase+arc*2)
   p.ax=p.ay=p.az=0
  }
  for(let i=0;i<count;i++){
   const f=flock[i],p=pods[i%10]
   p.ax+=f.vx/12;p.ay+=f.vy/12;p.az+=f.vz/12
  }
  for(let i=0;i<count;i++){
   const f=flock[i],p=pods[i%10]
   // Relay flights keep circulating while the main body is out of sight.
   f.relay=i%10===0||i%10===5
   const join=work&&!f.relay?ease((progress-f.join)*4.3):0
   f.flash*=exp(-dt*20)
   f.wait-=dt*(1+surge*3.8)*f.speed
   if(f.wait<=0){
    const a=PI/3*Math.floor(rand()*6),r=.22+.47*rand()
    f.dx=cos(a)*r;f.dy=sin(a)*r;f.dz=(Math.floor(rand()*3)-1)*.26
    f.wait=.21+rand()*.57
    if(join>.65&&rand()<.11+surge*.24){
     f.flash=1
     if(s.events.length<10)s.events.push(i)
    }
   }
   const wave=now*2.2+f.phase,spread=.14*p.radius
   let x=p.x+spread*cos(wave),y=p.y+spread*sin(wave*1.3),z=p.z+spread*sin(wave)
   const cell=(i%6)*PI/3+Math.floor(i/6)%2*PI/6+Math.floor(progress**5*17)*PI/3
   const u=p.u*(1-lock)+lock*cos(cell)*(.41+.082*(i%10))+f.dx
   const v=p.v*(1-lock)+lock*sin(cell)*(.41+.082*(i%10))+f.dy
   const w=p.w*(1-lock)+f.dz+.38
   x+=(X+scale*(ux*u+vx*v-X/L*w)-x)*join
   y+=(Y+scale*(vy*v-Y/L*w)-y)*join
   z+=(Z+scale*(uz*u+vz*v-Z/L*w)-z)*join
   // Cohesion follows the pod. Alignment uses the preceding velocity field.
   // Short-range separation samples neighbours within that pod.
   let sx=0,sy=0,sz=0
   for(let j=1;j<=5;j++){
    const n=flock[(i+j*10)%count],a=f.x-n.x,b=f.y-n.y,c=f.z-n.z,q=a*a+b*b+c*c
    if(q<.09){const k=(.09-q)/(q+.005);sx+=a*k;sy+=b*k;sz+=c*k}
   }
   const gain=(3.8+join*(2.4+surge*10))*f.speed
   const drag=!f.relay&&age<.52?2.45:gain*1.55
   const steer=f.relay?1:ease((age-.28)/1.1),follow=gain*gain*steer,align=2.7*(1-lock)*steer
   const damp=1/(1+dt*(drag+align))
   f.vx=(f.vx+dt*(follow*(x-f.x+sx*.48)+align*p.ax))*damp
   f.vy=(f.vy+dt*(follow*(y-f.y+sy*.48)+align*p.ay))*damp
   f.vz=(f.vz+dt*(follow*(z-f.z+sz*.48)+align*p.az))*damp
   const old=f.dist||Math.hypot(f.x,f.y,f.z)
   f.x+=dt*f.vx;f.y+=dt*f.vy;f.z+=dt*f.vz
   let d=Math.hypot(f.x,f.y,f.z)
   if(d<1.04){
    const k=1.04/Math.max(.0001,d)
    f.x*=k;f.y*=k;f.z*=k;d=1.04
   }
   f.dist=d;f.radial=(d-old)/dt
   f.speedNow=sqrt(f.vx*f.vx+f.vy*f.vy+f.vz*f.vz)
   f.phase+=dt*(11+f.speedNow*2+surge*23)
  }
 }
 return (t,data)=>{
  s.events.length=0
  const delta=Math.min(.25,Math.max(0,t-now))
  if(t>now+.25){const skip=t-now-.25;now+=skip;begin+=skip;release+=skip}
  const steps=Math.ceil(delta*60)
  for(let k=0;k<steps;k++)step(data,delta/steps)
  for(let i=0;i<count;i++){
   const f=flock[i],j=i*16
   stream[j]=f.x;stream[j+1]=f.y;stream[j+2]=f.z;stream[j+3]=f.size
   stream[j+4]=f.vx;stream[j+5]=f.vy;stream[j+6]=f.vz;stream[j+7]=f.phase
   stream[j+8]=f.flash;stream[j+9]=s.heat;stream[j+10]=s.blast;stream[j+11]=f.rank
   stream[j+12]=s.site[0];stream[j+13]=s.site[1];stream[j+14]=s.site[2];stream[j+15]=i
  }
  return s
 }
}
