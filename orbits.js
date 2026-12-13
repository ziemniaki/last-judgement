// The same world is sampled once per frame for both eyes. Angles in radians.
function procession(random=Math.random){
 const tau=2*Math.PI,parts=[],sin=Math.sin,cos=Math.cos
 // atlas index, distance, longitude, latitude, angular width, velocity, roll
 function add(id,r,a,h,w,speed,roll=0,flip=1){
  parts.push({id,r,a,h,w,speed:speed*(.81+.38*random()),roll,flip,
   seed:random()*tau,drift:.79+.43*random(),rate:.036+random()*.075})
 }
 // The outer choir is on the other side of the aqueduct.
 add(0,16,-.52,.34,.72,.020)
 add(3,14,.62,.44,.61,-.015)
 add(1,13,2.52,.72,.83,.021)
 add(2,12,-2.14,-.12,.78,-.017)
 add(8,9.3,.04,.05,2.84,-.012)
 add(8,10.6,3.21,-.37,2.53,-.012,.23,-1)
 add(7,7.3,1.34,.04,1.05,-.032,-.21)
 add(7,8.2,-1.65,-.79,1.23,.024,.29,-1)
 add(2,5.6,-.81,-.24,.65,.028,-.2)
 add(3,5.9,2.92,-.55,.61,.034,.34)
 add(0,6.1,-2.7,.58,.49,-.035,-.26,-1)
 add(1,4.7,1.4,1.29,.87,-.019,.6)
 add(6,2.8,.52,-.43,.93,.018,-.53)
 add(6,3.1,-1.23,.58,.73,.02,2.29,-1)
 add(6,2.5,2.42,-.19,.97,.019,.78)
 add(6,2.9,-2.65,-1.02,.76,.019,-.45)
 for(let i=0;i<13;i++){
  const sign=i%3===0?-1:1
  add(4,3.4+random()*3.4,i*2.4+.42,.84*sin(i*7.3)-.1,.19+random()*.28,-sign*(.045+random()*.04),.32*sin(i),sign)
 }
 for(let i=0;i<22;i++)add(5,1.65+random()*2.9,i*2.4-.26,1.25*sin(i*1.72)+.16,.065+random()*.14,(i%2?1:-1)*(.055+random()*.075),random()*1.8-.9)
 parts.sort((a,b)=>b.r-a.r)
 const data=new Float32Array(parts.length*12)
 let next=0,from=0,to=random(),wind=0,last=0,span=1
 return function sample(time){
  const t=Math.max(0,time),dt=Math.min(.1,Math.max(0,t-last));last=t
  if(t>=next){span=12+random()*27;next=t+span;from=to;to=random()}
  const f=(t-next+span)/span,weather=from+(to-from)*f*f*(3-2*f)
  wind+=dt*(weather-.5)
  let k=0
  for(const p of parts){
   const {id,r,a,h,w,speed,roll,flip,seed,drift,rate}=p
   const phase=rate*t+seed,moth=id===5,arch=id===8,fish=id===4
   const longitude=a+speed*(t+.87*wind)+(moth?.13:.041)*sin(phase*1.7)
   const latitude=h+(arch?.045:moth?.23:.12)*sin(phase)+(fish?.064:.023)*cos(3.2*phase)
   const distance=r*(1+(arch?.02:.083)*sin(phase*1.27))
   const bank=roll+(arch?.038:moth?.42:.155)*cos(phase*1.47)
   data[k++]=longitude;data[k++]=latitude;data[k++]=distance;data[k++]=bank
   data[k++]=w*flip;data[k++]=w*(arch?.51:id>=4?.666:1);data[k++]=id;data[k++]=seed
   data[k++]=moth?.5+.48*sin(t*drift*10+seed):0
   data[k++]=.9+.08*cos(phase*2);data[k++]=drift;data[k++]=0
  }
  return {data,weather}
 }
}
