// The witness is at the origin. Distances are in metres.
function theatre(canvas,images){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true})
 if(!gl)return lantern(canvas,images)
 const common=`#version 300 es
 precision highp float;
 uniform float t,eye,aspect,zoom;
 uniform mat3 basis;
 uniform sampler2D horizon,icons,scripture,flux;
 const float pi=3.14159265;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float hash(float x){return fract(sin(x*13.483)*4231.7);}
 uniform float weather;
 float fade(){return smoothstep(-3.,2.,t);}
 `
 function program(v,f){
  let p=gl.createProgram()
  for(let [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   let s=gl.createShader(type);gl.shaderSource(s,common+src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  let u={};for(let k of ['t','eye','aspect','basis','zoom','icons','scripture','flux','frame','dual','layers[0]','weather'])u[k]=gl.getUniformLocation(p,k)
  gl.uniform1i(u.icons,1);gl.uniform1i(u.scripture,2);gl.uniform1i(u.flux,3);gl.uniform1i(u.frame,4)
  return {p,u}
 }
 const screen=`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`
 const sky=program(screen,`in vec2 uv;out vec4 color;
 void main(){
 vec3 d=normalize(basis*vec3((uv*2.-1.)*vec2(aspect,1.)*zoom,-1.));
 d.xy=rot(.009*t)*d.xy;
 d.yz=rot(.006*t)*d.yz;
 float a=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
 vec2 uv0=vec2(.5+a/(2.*pi),.5-h/pi);
 vec3 c=textureLod(horizon,uv0,0.).rgb;
 float wave=d.y+.21*sin(4.*a+t*.12)*cos(h)+.096*sin(9.*a-1.6*h+t*.21)*cos(h);
 float flare=pow(.5+.5*cos(t*.43+sin(t*.253)),7.);
 float veil=exp(-abs(wave)*6.);
 vec3 ink=mix(vec3(.054,.26,.38),vec3(.55,.105,.034),.5+.5*sin(t*.17+d.x*3.));
 float threads=pow(max(0.,cos(190.*wave+sin(a*14.+t)*3.)),14.);
 c+=ink*veil*(.12+.25*weather+threads*.31+flare*.55);
 c+=vec3(.4,.12,.02)*pow(max(0.,-d.z),27.)*(.46+.47*flare);
 c=mix(c,vec3(.013,.015,.038),smoothstep(1.33,1.57,abs(h)));
 color=vec4(c*fade(),1.);
 }`)
   const project=`
 void project(vec3 w){
 vec3 p=transpose(basis)*(w-vec3(0.,-.105,0.)-basis*vec3(0.,.105,-.095));p.x-=eye;
 float z=-p.z;
 gl_Position=vec4(p.xy/(zoom*vec2(aspect,1.)),z*1.002-.16,z);
 }
 vec2 quad(){int k=gl_VertexID%6;return vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);}
 `
 // Columns hold the radial basis, radius, angular extents and atlas coordinates.
 const paint=program(project+`
 uniform vec4 layers[216];
 out vec2 st,q0;
 flat out int id;
 out float opacity,power;
 void main(){
 int j=gl_InstanceID*4,tile=gl_VertexID/6;
 vec4 X=layers[j],Y=layers[j+1],Z=layers[j+2],s=layers[j+3];
 id=int(s.x);
 vec2 q=(vec2(tile%16,tile/16)+quad())/vec2(16.,10.);
 vec2 xy=(q-.5)*vec2(Y.w,Z.w);
 vec3 dir;
 if(id>=4&&id<=6){
 float lat=id==5?-.71:id==6?.87:.62-.6*(Z.w-.24)/.64;
 float a=xy.x,b=xy.y+lat;
 dir=vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
 dir.yz=rot(lat)*dir.yz;
 }else{
 float r=max(length(xy),.00001);
 dir=vec3(xy*sin(r)/r,cos(r));
 }
 vec3 p=mat3(X.xyz,Y.xyz,Z.xyz)*dir;
 project(p*X.w);
 q0=vec2(q.x,1.-q.y);
 if(id<4)st=(vec2(id%2,id/2)+mix(vec2(.003),vec2(.997),q0))*.5;
 else if(id<7)st=vec2(s.z+s.w*q0.x,(float(id-4)+q0.y)/3.);
 else st=vec2((float(id-7)+q0.x)*.5,q0.y);
 opacity=s.y;
 power=.5+.5*sin(dot(p,vec3(4.,8.,5.))-1.6*t+float(id));
 }`,`in vec2 st,q0;flat in int id;in float opacity,power;out vec4 color;
 void main(){
 vec4 v=id<4?texture(icons,st):id<7?texture(scripture,st):texture(flux,st);
 float r=length(q0-.5);
 float mask=opacity;
 if(id>=7){
 mask*=1.-smoothstep(.425,.498,r);
 v.rgb*=id==7?vec3(.58,.93,1.28):vec3(1.,.83,.56);
 }
 if(id==0||id==1)mask*=1.-smoothstep(.435,.499,r);
 if(id==4)mask*=smoothstep(0.,.16,q0.y)*(1.-smoothstep(.81,1.,q0.y));
 vec3 radiance=vec3(0.);
 if(id==2||id==0){
 float f=length(q0-vec2(.5,.45));
 radiance=vec3(1.,.47,.12)*(.24+.27*power)*exp(-9.*f);
 }
 if(id==4)radiance+=vec3(.03,.25,.4)*(.2+power)*exp(-abs(q0.y-.44)*8.);
 if(v.a*mask<.008&&length(radiance)*mask<.007)discard;
 float shine=.83+.24*power+.62*pow(power,9.)+weather*.21;
 if(id==5||id==6)shine*=.69;
 color=vec4((v.rgb*shine+radiance)*mask*fade(),v.a*mask);
 }`)
  // Loose leaves of the book, folded around their central spine.
 const leaves=program(project+`out vec2 st;out float shade;flat out float n;
 void main(){
 float j=float(gl_InstanceID);n=hash(j+1.);
 float b=hash(j+3.);float speed=.06+.24*n;
 float phase=t*1.22+3.*sin(t*.19);
 float y=mod(b*22.+phase*speed,22.)-11.;
 float a=j*2.4+.044*phase*(.4+n)+sin(j+t*.11)*.19;
 float radius=2.4+hash(j+7.)*9.+.47*sin(t*.29+j);
 vec2 q=quad();q.x=(q.x+float(gl_VertexID/6))*.5;st=q;
 vec3 p=vec3(q-.5,abs(q.x-.5)*(.22+.39*sin(t*2.+j)));
 p.xy*=vec2(.72,1.);p.xy=rot(j+t*.28)*p.xy;p.yz=rot(a+t*.57)*p.yz;p.xz=rot(t*.31+j)*p.xz;
 shade=.53+.47*sin(a+t*.57);
 p*=.13*(1.-smoothstep(9.,11.,abs(y)))*(.74+.34*weather);
 project(p+vec3(radius*cos(a),y,radius*sin(a)));
 }`,`in vec2 st;in float shade;flat in float n;out vec4 color;
 void main(){
 vec3 c=mix(vec3(.16,.18,.23),vec3(.88,.9,.81),shade);
 if(n<.29)c*=vec3(.86,.12,.08);
 if(abs(st.x-.5)<.36&&abs(st.y-.5)<.34&&fract(st.y*19.)<.38)c*=.33;
 if(min(min(st.x,1.-st.x),min(st.y,1.-st.y))<.037)c=vec3(.87,.75,.49);
 color=vec4(c*fade(),1.);
 }`)
 const dust=program(project+`out vec3 ember;
 void main(){
 float j=float(gl_VertexID),b=hash(j+6.),k=hash(j+1.);
 float a=j*2.4+t*.015+.07*sin(t*.32+j);
 float y=mod(24.*b+t*(.078+.25*k)+1.1*sin(t*.12),24.)-12.;
 float r=1.9+10.*hash(j+9.);
 project(vec3(cos(a)*r,y,sin(a)*r));
 gl_PointSize=clamp((6.+k*14.)/max(1.,gl_Position.w),1.,21.);
 ember=mix(vec3(.28,.65,.78),vec3(1.,.82,.55),b)*fade()*(.61+.39*sin(j+t*1.1));
 }`,`in vec3 ember;out vec4 color;
 void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);color=vec4(ember*(exp(-r*22.)*2.+.27*exp(-r*4.)),1.);}`)
 const lens=program(screen,`in vec2 uv;out vec4 color;uniform sampler2D frame;uniform bool dual;
 void main(){
 vec2 q=uv;float mask=1.;
 if(dual){
 float side=step(.5,q.x);
 vec2 p=vec2(q.x*2.-side,q.y)*2.-1.;
 p.x+=(side-.5)*.084;
 float r=dot(p,p);
 p*=.806+.17*r+.046*r*r;
 mask=1.-smoothstep(.88,1.,max(abs(p.x),abs(p.y)));
 q=(p+1.)*.5;q.x=(q.x+side)*.5;
 }
 vec3 c=texture(frame,q).rgb;
 color=vec4(c*mask,1.);
 }`)
 function tex(i,img){
 gl.activeTexture(gl.TEXTURE0+i)
 let id=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,id)
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,i==0&&k==gl.TEXTURE_WRAP_S?gl.REPEAT:gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 if(img){
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 return id
 }
 images.forEach((v,i)=>tex(i,v))
 const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),frame=tex(4),world=procession()
 function size(scale){
 let w=canvas.width=2*Math.round(canvas.clientWidth*scale/2),h=canvas.height=Math.round(canvas.clientHeight*scale)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.bindTexture(gl.TEXTURE_2D,frame);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,frame,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 }
 function draw(t,basis,dual){
 const {data,weather,close}=world(t)
 let w=canvas.width,h=canvas.height,xw=dual?w/2:w
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clear(gl.DEPTH_BUFFER_BIT)
 for(let i=0;i<(dual?2:1);i++){
 gl.viewport(i*xw,0,xw,h)
 function use({p,u}){
 gl.useProgram(p);gl.uniform1f(u.t,t);gl.uniform1f(u.weather,weather);gl.uniform1f(u.eye,dual?(i-.5)*.062:0)
 gl.uniform1f(u.aspect,xw/h);gl.uniform1f(u.zoom,dual?.965:.715);gl.uniformMatrix3fv(u.basis,false,basis)
 }
 use(sky);gl.drawArrays(gl.TRIANGLES,0,3)
 gl.enable(gl.DEPTH_TEST)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 use(paint);gl.uniform4fv(paint.u['layers[0]'],data)
 gl.drawArraysInstanced(gl.TRIANGLES,0,16*10*6,data.length/16)
 gl.disable(gl.BLEND)
 use(leaves);gl.drawArraysInstanced(gl.TRIANGLES,0,12,32)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 use(dust);gl.drawArrays(gl.POINTS,0,2200);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(lens.p);gl.uniform1i(lens.u.dual,dual?1:0);gl.drawArrays(gl.TRIANGLES,0,3)
 return {weather,close}
 }
 return {draw,size}
}
