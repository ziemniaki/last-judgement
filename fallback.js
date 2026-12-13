// CPU path for browsers without WebGL. Interpolate directions in small tiles.
function lantern(canvas,images){
 const c=canvas.getContext('2d',{alpha:false}),sheet=document.createElement('canvas'),s=sheet.getContext('2d')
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
 let vw=canvas.width/(dual?2:1),vh=canvas.height,z=dual?.96:.715
 if(w!==vw||h!==vh){
 w=sheet.width=vw;h=sheet.height=vh;buf=s.createImageData(w,h);out=new Uint32Array(buf.data.buffer)
 }
 function uv(x,y){
 let u=(2*x-w)*z/h,v=(h-2*y)*z/h
 if(dual){let r=u*u+v*v;u*=.87+.13*r;v*=.87+.13*r}
 let X=m[0]*u+m[3]*v-m[6],Y=m[1]*u+m[4]*v-m[7],Z=m[2]*u+m[5]*v-m[8]
 return [1600+509.296*Math.atan2(X,-Z),802-509*Math.atan2(Y,Math.hypot(X,Z))]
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
 let ramp=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),dark=ramp(25,57)*ramp(102,71),light=ramp(85,108)*ramp(125,109)
 for(let i=0;i<(dual?2:1);i++){
 c.save();c.translate(i*w,0);c.beginPath();c.rect(0,0,w,h);c.clip();c.drawImage(sheet,0,0)
 function wash(color,k){c.globalAlpha=k;c.fillStyle=color;c.fillRect(0,0,w,h);c.globalAlpha=1}
 wash('#260307',.76*dark);wash('#06152c',.48*ramp(28,0))
 const f=h/(2*z)
 function project(x,y,z){
 let depth=-x*m[6]-y*m[7]-z*m[8]
 if(depth<.1)return
 let u=w/2+f*(x*m[0]+y*m[1]+z*m[2]-(dual?(i-.5)*.062:0))/depth,v=h/2-f*(x*m[3]+y*m[4]+z*m[5])/depth
 return [u,v,f/depth]
 }
 let p=project(0,-1.6+2.65*ramp(5,33)*ramp(99,74),-3.9)
 if(p){
 c.save();c.translate(p[0],p[1]);c.scale(p[2],p[2])
 c.strokeStyle='#ffdc87';c.lineWidth=.009
 for(let n=0;n<6;n++){
 c.beginPath();c.setLineDash(n%2?[.016,.031]:[]);c.ellipse(0,0,.92+n*.081,.81+.13*Math.cos(t*.17+n),n+t*.08,0,7);c.stroke()
 }
 c.setLineDash([]);c.fillStyle='#0a0208';c.beginPath();c.arc(0,0,.77*ramp(16,49)*ramp(97,73),0,7);c.fill();c.stroke();c.restore()
 }
 for(let j=0;j<1550;j++){
 let a=j*2.4+t*.024,r=2+j%11,y=(j*13.531+t*(.1+j%6*.045)+19*ramp(77,105))%24-12
 let q=project(r*Math.cos(a),y,r*Math.sin(a))
 if(!q||q[0]<0||q[0]>w||q[1]<0||q[1]>h)continue
 let k=j%9?1.3:q[2]*.115*ramp(1,40)*ramp(128,100)
 c.fillStyle=j%4?'#ffe7aacc':'#dc461bcc';c.fillRect(q[0],q[1],k,k*(1.3*Math.sin(j+t)))
 }
 wash('#ffefd1',.88*light);wash('#000',1-ramp(-3,9)*ramp(144,130));c.restore()
 }
 }
 return {draw,size}
}
