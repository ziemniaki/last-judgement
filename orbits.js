// Each row describes one sphere, outside in. Radius in metres, signed speed
// in radians per second, then the three components of its spin axis.
const shells=[
 [8,38,.024,.14,-.24,1],    // the empyrean
 [1,26,-.033,1,.43,-.23],   // the moons
 [5,17,.018,.11,1,.37],     // the cathedral
 [0,11,-.041,-.35,.86,.54], // the rubies
 [7,7.3,.061,.41,.13,1],    // lightning
 [3,5,-.047,.07,-.19,1],    // the seals
 [2,3.55,.032,.22,.71,.42], // witnesses
 [6,2.52,-.057,1,.17,.1],   // the chains
 [4,1.9,.082,.48,.70,-.53]  // the living alphabet
]
function procession(random=Math.random){
 const {sin,cos,PI:pi}=Math,tau=pi*2
 const passes=shells.map(([id,r,s,x,y,z])=>{
  const l=Math.hypot(x,y,z)
  return {id,r,s,x:x/l,y:y/l,z:z/l,phase:random()*tau}
 })
 const buf=new Float32Array(16*54)
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 let last=0,next=0,from=.4,to=.4,wind=0,span=1
 return function sample(time){
  const t=Math.max(0,time),dt=Math.max(0,t-last);last=t
  if(t>=next){span=11+random()*19;next=t+span;from=to;to=random()}
  const weather=from+(to-from)*ease(1+(t-next)/span)
  wind+=dt*(.8+.47*weather)
  const tide=.5-.5*cos(wind*.141)
  const close=ease((tide-.58)/.39)
  const step=ease((sin(wind*.183-.9)-.35)*2.8)
  const dilation=ease((sin(wind*.116-2.85)-.12)*1.8)*(1-close)
  let k=0
  for(const {id,r,s,x,y,z,phase} of passes){
   let a=s*wind+.048*(sin(t*.19+phase)-sin(phase))
   const C=cos(a),S=sin(a),K=1-C
   // One rigid rotation for all non-empty patches of this shell.
   function vector(i,j,l){
    const dot=(i*x+j*y+l*z)*K
    buf[k++]=i*C+(y*l-z*j)*S+x*dot
    buf[k++]=j*C+(z*i-x*l)*S+y*dot
    buf[k++]=l*C+(x*j-y*i)*S+z*dot
   }
   const radius=id===4?1.98-.93*close:id===6?2.92-.69*step:id===3?5.62-1.42*dilation:id===2?3.77-.45*tide:r*(1+.049*sin(phase+.17*t))
   const pulse=.5+.5*sin(phase+t*.43)
   function patch(lon,lat,bank,w,h,opacity,u=0,du=1){
    const L=cos(lon),M=sin(lon),B=cos(lat),D=sin(lat),P=cos(bank),Q=sin(bank)
    vector(L*P-M*D*Q,B*Q,M*P+L*D*Q);buf[k++]=radius
    vector(-L*Q-M*D*P,B*P,-M*Q+L*D*P);buf[k++]=w
    vector(M*B,D,-L*B);buf[k++]=h
    buf[k++]=id;buf[k++]=opacity;buf[k++]=u;buf[k++]=du
   }
   function seal(lon,lat,w,op,bank=0){patch(lon,lat,bank,w,w,op)}
   switch(id){
    case 8:
     seal(0,.12,1.49,.89);seal(pi,-.12,1.84,.77)
     for(let i=0;i<4;i++)seal(pi/2+(i%2)*pi,i<2?.83:-.83,.77,.41)
     break
    case 1:
     for(let i=0;i<7;i++)seal(.83+tau*i/7,i%2?-.68:.69,.23+.08*sin(i*3.4),.84,i*.84)
     break
    case 0:
     seal(pi,-.123,.61,.98)
     for(let i=0;i<6;i++)seal(pi/2+i*pi/3,i%2?.28:-.3,.16,.79,i)
     break
    case 7:
     seal(0,.12,1.07+.12*pulse,.63+.19*pulse)
     seal(pi/2,0,1.29,.5);seal(-pi/2,0,1.34,.42)
     break
    case 3:
     seal(0,.12,.765+.49*dilation,.95)
     seal(pi,.08,1.17,.85)
     seal(0,pi/2,.83,.88);seal(0,-pi/2,1.13,.77)
     break
    case 2:
     seal(0,.12,.396+.19*tide,.99)
     seal(-pi/2,.19,.38,.96);seal(pi/2,-.19,.44,.97)
     break
    default:{
     // Only draw the inhabited latitudes. Each band is a continuous small circle.
     const lat=id===5?-.71:id===6?.87:.62-.6*close
     const h=id===5?.335:id===6?.19+.08*step:.24+.64*close
     const alpha=id===5?.66:id===6?.69:.58+.27*close
     for(let i=0;i<8;i++)patch(i*pi/4,lat,0,pi/4,h,alpha,(i%4)/4,.25)
    }
   }
  }
  return {data:buf.subarray(0,k),weather,close}
 }
}
