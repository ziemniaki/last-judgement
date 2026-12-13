// Periodic nebular noise. All longitude samples wrap.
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
 for(let x=0;x<W;x++)for(let y=0;y<H;y++){
  const u=x/W,v=y/H
  const whirl=clouds(u,v,6),gas=clouds(u+.032*whirl,v+.136*whirl,13)
  const drift=v-.5+.13*Math.sin(12.56637*u)+.31*(whirl-.52)
  const veil=Math.exp(-Math.abs(drift)*7.5)*Math.max(0,gas-.25)**2
  const fire=.5+.5*Math.cos(18.84956*u+whirl*5)
  const grain=(rnd()-.5)*5,star=rnd()>.998?45+205*rnd():0
  const idx=(y*W+x)*4
  out[idx]=5+veil*(72+258*fire)+grain+star
  out[idx+1]=7+veil*(167-83*fire)+grain+star
  out[idx+2]=17+veil*(342-230*fire)+grain+star
  out[idx+3]=255
 }
 return out
}
async function materials(){
 const sheets=Promise.all(['sigils','scripture','flux'].map(async name=>{
  const img=new Image();img.src=name+'.webp';await img.decode();return img
 }))
 const sky=document.createElement('canvas');sky.width=2048;sky.height=1024
 sky.getContext('2d').putImageData(new ImageData(air(),2048,1024),0,0)
 return [sky,...await sheets]
}
