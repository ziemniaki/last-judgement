// CPU path for browsers without WebGL. Interpolate directions in small tiles.
function lantern(canvas,images){
 const world=procession(),c=canvas.getContext('2d',{alpha:false}),sheet=document.createElement('canvas'),s=sheet.getContext('2d')
 const atlas=document.createElement('canvas'),a=atlas.getContext('2d')
 atlas.width=3200;atlas.height=1600
 a.fillStyle='#100c13';a.fillRect(0,0,3200,1600)
 for(let i=0;i<3;i++){
 a.save();a.beginPath();a.rect(i*1600-800,0,1600,1600);a.clip()
 a.drawImage(images[1-i%2],i*1600-903,258,1806,1024);a.restore()
 }
 let pixels=new Uint32Array(a.getImageData(0,0,3200,1600).data.buffer),buf,out,w,h
 function size(scale){
 const k=Math.min(scale,Math.sqrt(650000/(innerWidth*innerHeight)))
 canvas.width=2*Math.round(k*innerWidth/2);canvas.height=Math.round(k*innerHeight)
 }
 function draw(t,m,dual){
 const {data,weather}=world(t)
 let vw=canvas.width/(dual?2:1),vh=canvas.height,z=dual?.96:.715
 if(w!==vw||h!==vh){
 w=sheet.width=vw;h=sheet.height=vh;buf=s.createImageData(w,h);out=new Uint32Array(buf.data.buffer)
 }
 function uv(x,y){
 let u=(2*x-w)*z/h,v=(h-2*y)*z/h
 if(dual){let r=u*u+v*v;u*=.87+.13*r;v*=.87+.13*r}
 let X=m[0]*u+m[3]*v-m[6],Y=m[1]*u+m[4]*v-m[7],Z=m[2]*u+m[5]*v-m[8]
 return [1600+45*Math.sin(t*.032)+509.296*Math.atan2(X,-Z),802-509*Math.atan2(Y,Math.hypot(X,Z))]
 }
 for(let y=0;y<h;y+=6){
 let l=uv(0,y),b=uv(0,y+6)
 for(let x=0;x<w;x+=6){
 let r=uv(x+6,y),d=uv(x+6,y+6)
 for(let j=0;j<6&&y+j<h;j++){
 let q=j/6,dx=l[0]+((b[0]-l[0]+4800)%3200-1600)*q,dy=l[1]+(b[1]-l[1])*q
 let ex=r[0]+((d[0]-r[0]+4800)%3200-1600)*q
 let sx=((ex-dx+4800)%3200-1600)/6,sy=(r[1]+(d[1]-r[1])*q-dy)/6
 for(let k=0;k<6&&x+k<w;k++)out[(y+j)*w+x+k]=pixels[Math.min(1599,dy|0)*3200+(((dx+3200)%3200)|0)]||0xff120a0a,dx+=sx,dy+=sy
 }
 l=r;b=d
 }
 }
 s.putImageData(buf,0,0)
 let ramp=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),dark=weather,light=.5+.5*Math.sin(t*.18)
 for(let i=0;i<(dual?2:1);i++){
 c.save();c.translate(i*w,0);c.beginPath();c.rect(0,0,w,h);c.clip();c.drawImage(sheet,0,0)
 function wash(color,k){c.globalAlpha=k;c.fillStyle=color;c.fillRect(0,0,w,h);c.globalAlpha=1}
 wash('#091328',.18+.36*dark)
 const f=h/(2*z)
 function project(x,y,z){
 x+=.095*m[6]-.105*m[3];y+=.105+.095*m[7]-.105*m[4];z+=.095*m[8]-.105*m[5]
 let depth=-x*m[6]-y*m[7]-z*m[8]
 if(depth<.1)return
 let u=w/2+f*(x*m[0]+y*m[1]+z*m[2]-(dual?(i-.5)*.062:0))/depth,v=h/2-f*(x*m[3]+y*m[4]+z*m[5])/depth
 return [u,v,f/depth]
 }
 // Approximate the curved paintings with local tangent patches.
 for(let j=0;j<data.length;j+=12){
 const a=data[j],b=data[j+1],r=data[j+2],bank=data[j+3],sw=data[j+4],sh=data[j+5],id=data[j+6]
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cr=Math.cos(bank),sr=Math.sin(bank)
 const atlas=images[id===8?4:id<4?2:3]
 const sx=id===8?0:(id%2)*.5,sy=id===8?0:id<=1?0:id===3?.446:Math.floor(id%4/2)*.5
 const tw=id===8?1:.5,th=id===8?1:id<=1?.446:id===3?.554:.5
 const nx=id===8?20:sw*sw>.32?4:1,ny=id===8?9:nx
 const span=id===5?sw*Math.cos(data[j+8]*1.13):sw
 function point(u,v){
 const x=u*cr-v*sr,y=u*sr+v*cr
 const dx=Math.sin(x)*Math.cos(y),dy=Math.sin(y),dz=-Math.cos(x)*Math.cos(y)
 const z=dy*sb+dz*cb
 return project(r*(dx*ca-z*sa),r*(dy*cb-dz*sb),r*(dx*sa+z*ca))
 }
 c.globalAlpha=id===8?.93:.98
 for(let row=0;row<ny;row++)for(let col=0;col<nx;col++){
 const u=((col+.5)/nx-.5)*span,v=(.5-(row+.5)/ny)*sh
 const p=point(u,v)
 if(!p||p[0]<-w||p[0]>2*w||p[1]<-h||p[1]>2*h)continue
 const right=point(u+span/nx*.05,v),down=point(u,v-sh/ny*.05)
 if(!right||!down)continue
 c.save();c.transform((right[0]-p[0])*20,(right[1]-p[1])*20,(down[0]-p[0])*20,(down[1]-p[1])*20,p[0],p[1])
 c.drawImage(atlas,(sx+tw*col/nx)*atlas.width,(sy+th*row/ny)*atlas.height,tw/nx*atlas.width,th/ny*atlas.height,-.506,-.506,1.012,1.012)
 c.restore()
 }
 }
 c.globalAlpha=1
 for(let j=0;j<1550;j++){
 let a=j*2.4+t*.024,r=2+j%11,y=(j*13.531+t*(.1+j%6*.045)+1.1*Math.sin(t*.12))%24-12
 let q=project(r*Math.cos(a),y,r*Math.sin(a))
 if(!q||q[0]<0||q[0]>w||q[1]<0||q[1]>h)continue
 let k=j%9?1.3:q[2]*.14
 c.fillStyle=j%4?'#ffe7aacc':'#dc461bcc';c.fillRect(q[0],q[1],k,k*(1.3*Math.sin(j+t)))
 }
 wash('#ffcb86',.065*light);wash('#000',1-ramp(-3,2));c.restore()
 }
 return weather
 }
 return {draw,size}
}
