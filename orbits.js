// A stable horizon and four stations. The peripheral registers rotate past them.
function procession(random=Math.random){
 const tau=2*Math.PI,pi=Math.PI,parts=[],sin=Math.sin,cos=Math.cos
 function add(id,r,a,h,w,height=w,roll=0,rate=0,alpha=1,bob=0,spin=0){
  parts.push({id,r,a,h,w,height,roll,rate,alpha,bob,spin,seed:random()*tau})
 }
 // The summons
 add(0,36,0,.275,1.21)
 add(4,24,0,.275,.99,.99,0,0,.78,0,.025)
 add(1,9,0,.233,1.06,.83)
 add(2,7.8,0,.204,.486,.554)
 add(3,10,0,-.389,.74,.69)
 // The division
 add(9,15,pi,.145,1.02,.92)
 add(3,9,pi,-.536,.52,.744)
 add(15,27,pi,.48,.93)
 // The orchard
 add(8,28,-pi/2,.346,.54,.54,-.27)
 add(7,12,-pi/2,-.028,1.01,.54)
 add(7,18,-2.16,-.075,.45,.34)
 add(13,8,-1.47,.212,.56,.27,-.23,-.032,.92,.063)
 // The archive
 add(11,10,pi/2,.195,.914,.914,0,0,.94,.03,-.046)
 add(8,22,pi/2+.24,.29,.26,.26,2)
 // Two opposed vaults
 add(12,5,0,pi/2,1.05,1.05,0,0,1,0,.041)
 add(4,8,0,pi/2,1.54,1.54,0,0,.8,0,-.017)
 add(15,8,0,-pi/2,1.11)
 add(4,4,0,-pi/2,1.36,1.36,0,0,.68,0,.027)
 // Pinions. A common clock maintains the pitch ratios even in a changing current.
 for(let i=0;i<12;i++){
  const a=tau*(i+.5)/12
  add(5,4.9,a,.894,.33,.655,0,.018,.96)
  add(5,3.8,a,-.962,.289,.54,pi,-.018,.8)
 }
 for(let i=0;i<6;i++)add(14,6.6,i*tau/6,.662,.824,.24,0,-.036,.67)
 for(let i=0;i<4;i++){
  add(6,5.3,.66+i*pi/2,-.147,.39,.39,0,.027,.83,.018)
  add(10,2.38,i*pi/2+.6,.53,.082,.66,0,-.0135,.8,.034)
 }
 parts.sort((p,q)=>q.r-p.r)
 const data=new Float32Array(parts.length*12)
 let next=0,from=.48,to=.48,wind=0,last=0,span=1
 return function sample(time){
  const t=Math.max(0,time),dt=Math.max(0,t-last);last=t
  if(t>=next){span=15+random()*30;next=t+span;from=to;to=random()}
  const f=(t-next+span)/span,weather=from+(to-from)*f*f*(3-2*f)
  wind+=dt*(.66+.77*weather)
  let k=0
  for(const p of parts){
   const {id,r,a,h,w,height,roll,rate,alpha,bob,spin,seed}=p
   let angle=a+rate*wind,lat=h+bob*sin(t*.126+seed)
   if(id===1||id===2)lat+=.014*sin(t*.47)
   let opacity=alpha
   // Leave the central stair and the gate clear as the file passes.
   if(id===6)opacity*=Math.min(1,Math.max(0,(Math.abs(sin(angle))-.22)*5))
   if(id===10)opacity*=Math.min(1,Math.max(0,(Math.abs(sin(angle))-.37)*6))
   data[k++]=angle
   data[k++]=lat;data[k++]=r;data[k++]=roll+spin*wind
   data[k++]=w;data[k++]=height;data[k++]=id;data[k++]=seed
   data[k++]=opacity;data[k++]=0;data[k++]=0;data[k++]=0
  }
  return {data,weather}
 }
}
