// CPU path for browsers without WebGL. Interpolate directions in small tiles.
function lantern(canvas,images){
 // Feather the circular effects before drawing them onto tangent planes.
 function maskSheet(index,rows,start){
  const src=images[index],veil=document.createElement('canvas'),vctx=veil.getContext('2d')
  veil.width=src.width;veil.height=src.height;vctx.drawImage(src,0,0)
  const r=src.width/4
  for(let i=0;i<rows*2;i++){
   const x=r*(1+2*(i%2)),y=r*(1+2*Math.floor(i/2))
   vctx.save()
   vctx.beginPath();vctx.rect(x-r,y-r,2*r,2*r);vctx.clip()
   vctx.globalCompositeOperation='destination-in'
   const g=vctx.createRadialGradient(x,y,r*start,x,y,r)
   g.addColorStop(0,'white');g.addColorStop(1,'transparent')
   vctx.fillStyle=g;vctx.fillRect(x-r,y-r,2*r,2*r)
   vctx.restore()
  }
  images[index]=veil
 }
 maskSheet(3,1,.84)
 maskSheet(1,2,.87)
  const world=procession(),c=canvas.getContext('2d',{alpha:false}),sheet=document.createElement('canvas'),s=sheet.getContext('2d')
 const pixels=new Uint32Array(images[0].getContext('2d').getImageData(0,0,2048,1024).data.buffer)
 let buf,out,w,h
  function size(scale){
 const k=Math.min(scale,Math.sqrt(650000/(innerWidth*innerHeight)))
 canvas.width=2*Math.round(k*canvas.clientWidth/2);canvas.height=Math.round(k*canvas.clientHeight)
 }
 function draw(t,m,dual){
 const {data,weather,close}=world(t)
 let vw=canvas.width/(dual?2:1),vh=canvas.height,z=dual?.96:.715
 if(w!==vw||h!==vh){
 w=sheet.width=vw;h=sheet.height=vh;buf=s.createImageData(w,h);out=new Uint32Array(buf.data.buffer)
 }
 const ct=Math.cos(.009*t),st=Math.sin(.009*t),cp=Math.cos(.006*t),sp=Math.sin(.006*t)
 function uv(x,y){
 let u=(2*x-w)*z/h,v=(h-2*y)*z/h
 if(dual){let r=u*u+v*v;u*=.87+.13*r;v*=.87+.13*r}
 let X=m[0]*u+m[3]*v-m[6],Y=m[1]*u+m[4]*v-m[7],Z=m[2]*u+m[5]*v-m[8]
 const xx=X*ct-Y*st,yy=X*st+Y*ct,zz=yy*sp+Z*cp
 return [1024+325.949*Math.atan2(xx,-zz),512-325.949*Math.atan2(yy*cp-Z*sp,Math.hypot(xx,zz))]
 }
 for(let y=0;y<h;y+=6){
 let l=uv(0,y),b=uv(0,y+6)
 for(let x=0;x<w;x+=6){
 let r=uv(x+6,y),d=uv(x+6,y+6)
 for(let j=0;j<6&&y+j<h;j++){
 let q=j/6,dx=l[0]+((b[0]-l[0]+3072)%2048-1024)*q,dy=l[1]+(b[1]-l[1])*q
 let ex=r[0]+((d[0]-r[0]+3072)%2048-1024)*q
 let sx=((ex-dx+3072)%2048-1024)/6,sy=(r[1]+(d[1]-r[1])*q-dy)/6
 for(let k=0;k<6&&x+k<w;k++)out[(y+j)*w+x+k]=pixels[Math.min(1023,dy|0)*2048+(((dx+2048)%2048)|0)]||0xff120a0a,dx+=sx,dy+=sy
 }
 l=r;b=d
 }
 }
 s.putImageData(buf,0,0)
 let ramp=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),dark=weather,light=.5+.5*Math.sin(t*.18)
 for(let i=0;i<(dual?2:1);i++){
 c.save();c.translate(i*w,0);c.beginPath();c.rect(0,0,w,h);c.clip();c.drawImage(sheet,0,0)
 function wash(color,k){c.globalAlpha=k;c.fillStyle=color;c.fillRect(0,0,w,h);c.globalAlpha=1}
 wash('#091328',.13-.1*dark)
 const f=h/(2*z)
 function project(x,y,z){
 x+=.095*m[6]-.105*m[3];y+=.105+.095*m[7]-.105*m[4];z+=.095*m[8]-.105*m[5]
 let depth=-x*m[6]-y*m[7]-z*m[8]
 if(depth<.1)return
 let u=w/2+f*(x*m[0]+y*m[1]+z*m[2]-(dual?(i-.5)*.062:0))/depth,v=h/2-f*(x*m[3]+y*m[4]+z*m[5])/depth
 return [u,v,f/depth]
 }
 // The fallback samples the same rotated sphere bases and atlas rectangles.
 for(let j=0;j<data.length;j+=16){
 const id=data[j+12],r=data[j+3],sw=data[j+7],sh=data[j+11]
 const band=id>=4&&id<=6
 const atlas=images[id<4?1:band?2:3]
 const sx=id<4?id%2*.5:band?data[j+14]:(id-7)*.5
 const sy=id<4?Math.floor(id/2)*.5:band?(id-4)/3:0
 const tw=band?data[j+15]:.5,th=id<4?.5:band?1/3:1
 const lat=id===5?-.71:id===6?.87:.62-.6*(sh-.24)/.64
 const nx=band?8:1
 const sb=Math.sin(lat),cb=Math.cos(lat)
 function point(u,v){
  let x=u,y=v,z=1
  if(band){
   const b=Math.cos(v+lat),e=Math.sin(v+lat),g=Math.cos(u)*b
   x=Math.sin(u)*b;y=cb*e-sb*g;z=sb*e+cb*g
  }
  return project(r*(x*data[j]+y*data[j+4]+z*data[j+8]),r*(x*data[j+1]+y*data[j+5]+z*data[j+9]),r*(x*data[j+2]+y*data[j+6]+z*data[j+10]))
 }
 const alpha=data[j+13]
 c.globalCompositeOperation=id===4||id>=7?'lighter':'source-over'
 for(let col=0;col<nx;col++){
  const u=((col+.5)/nx-.5)*sw,p=point(u,0)
  if(!p||p[0]<-w||p[0]>2*w||p[1]<-h||p[1]>2*h)continue
  const right=point(u+sw/nx*.002,0),down=point(u,-sh*.002)
  if(!right||!down)continue
  const distance=Math.min(p[0]/w,1-p[0]/w,p[1]/h,1-p[1]/h)
  c.globalAlpha=alpha*Math.min(1,Math.max(0,1.05+distance*2.7))*(.91+.09*Math.sin(t*1.6+j))
  c.save();c.transform((right[0]-p[0])*500,(right[1]-p[1])*500,(down[0]-p[0])*500,(down[1]-p[1])*500,p[0],p[1])
  c.drawImage(atlas,(sx+tw*col/nx)*atlas.width,sy*atlas.height,tw/nx*atlas.width,th*atlas.height,-.5,-.5,1,1)
  c.restore()
 }
 }
 c.globalCompositeOperation='source-over'
  c.globalAlpha=1
 for(let j=0;j<540;j++){
 let a=j*2.4+t*.024,r=2+j%11,y=(j*13.531+t*(.1+j%6*.045)+1.1*Math.sin(t*.12))%24-12
 let q=project(r*Math.cos(a),y,r*Math.sin(a))
 if(!q||q[0]<0||q[0]>w||q[1]<0||q[1]>h)continue
 let k=j%9?1:q[2]*.074
 c.fillStyle=j%5?'#b8e4ed99':'#ffd89cbb';c.fillRect(q[0],q[1],k,k*(1.3*Math.sin(j+t)))
 }
 wash('#ffcb86',.021*light);wash('#000',1-ramp(-3,2));c.restore()
 }
 return {weather,close}
 }
 return {draw,size}
}
