// Periodic value noise. The mountain contours wrap at the antimeridian.
function air(W=2048,H=1024){
 const out=new Uint8ClampedArray(W*H*4)
 let seed=127
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const field=Float32Array.from({length:65536},rnd)
 const mix=(a,b,k)=>a+(b-a)*k
 function noise(x,y,n){
  let i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j
  f*=f*(3-2*f);g*=g*(3-2*g)
  const l=(i%n)&255,r=((i+1)%n)&255,k=(j&255)*256,m=((j+1)&255)*256
  return mix(mix(field[k+l],field[k+r],f),mix(field[m+l],field[m+r],f),g)
 }
 function clouds(x,y,n){
  let a=.52,b=0
  for(let i=0;i<7;i++){b+=a*noise(x*n,y*n,n);a*=.5;n*=2}
  return b
 }
 const {abs,exp,sin,cos,max,min,pow,PI}=Math
 for(let x=0;x<W;x++){
  const u=x/W,lon=(u-.5)*2*PI,warm=pow(max(0,-cos(lon)),5)
  const cone=pow(abs(cos(lon)),22),sun=pow(max(0,cos(lon)),7)
  const peaks=[0,1,2].map(j=>(.035+.31*pow(clouds(u,4.2+j,26),2)+.18*clouds(u,j+2,9)-.055*j)*(1-.73*cone))
  for(let y=0;y<H;y++){
   let lat=(.5-y/H)*PI,sea=lat<-.085,h=abs(lat+.085)
   const m=clouds(u,h*.72,9),w=clouds(u+.009,h*.38,5)
   const mist=exp(-3.9*h),band=exp(-6*abs(h-.31)),ribbon=exp(-4*abs(h-.5-w*.49))
   const aurora=(.4+.8*w)*ribbon*(.1+.94*noise(u*145,2+h*.44,145))
   let L=mist*(.4+m*.69)+band*(.03+m*.39)+aurora*.53
   let r=6+L*(78+77*sun+170*warm),g=10+L*(156+15*sun-87*warm),b=21+L*(165-31*sun-118*warm)
   for(let j=0;j<3;j++)if(h<peaks[j]){
    const f=.17+.27*j+.14*m
    r=mix(r,4,f);g=mix(g,13,f);b=mix(b,21,f)
   }
   const horizon=exp(-h*31)*(.65+.35*w)
   r+=horizon*(120+90*warm);g+=horizon*(140-90*warm);b+=horizon*(137-105*warm)
   if(sea){
    const ripple=.4+.6*rnd(),glint=pow(abs(cos(lon)),110+210*rnd())*exp(-h*2.9)*ripple
    const f=(.34+.31*noise(u*80,y*.56,80))*exp(-1.6*h)
    r=4+r*f+glint*209;g=7+g*f+glint*(175-warm*148);b=15+b*f+glint*(96-warm*74)
   }
   let star=!sea&&h>.28&&rnd()>.9979?50+190*rnd():0
   let grain=(rnd()-.5)*(3+9*mist)+star,idx=(y*W+x)*4
   out[idx]=r+grain;out[idx+1]=g+grain;out[idx+2]=b+grain;out[idx+3]=255
  }
 }
 return out
}
async function materials(){
 const img=new Image(),url=URL.createObjectURL(new Blob([plates()],{type:'image/svg+xml'}))
 try{
 img.src=url
 const sky=document.createElement('canvas');sky.width=2048;sky.height=1024
 sky.getContext('2d').putImageData(new ImageData(air(),2048,1024),0,0)
 await img.decode()
 const icons=document.createElement('canvas');icons.width=icons.height=2560
 icons.getContext('2d').drawImage(img,0,0)
 return [sky,icons]
 }finally{URL.revokeObjectURL(url)}
}
