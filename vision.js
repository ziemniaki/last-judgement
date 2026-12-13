// The witness is at the origin. Distances are in metres.
function theatre(canvas,images){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true})
 if(!gl)return lantern(canvas,images)
 const common=`#version 300 es
 precision highp float;
 uniform float t,eye,aspect,zoom;
 uniform mat3 basis;
 uniform sampler2D horizon,icons;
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
  let u={};for(let k of ['t','eye','aspect','basis','zoom','icons','frame','dual','layers[0]','weather'])u[k]=gl.getUniformLocation(p,k)
  gl.uniform1i(u.icons,1);gl.uniform1i(u.frame,4)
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
 // Indexed grid shared by all strands. One full turn, including both seam edges.
 const paint=program(project+`
 uniform vec4 layers[144];
 out vec2 uv;
 out float path;
 out float charge,light;
 flat out vec3 mat;
 void main(){
 int j=gl_InstanceID*6;
 vec4 X=layers[j],Y=layers[j+1],Z=layers[j+2],s=layers[j+3],wave=layers[j+4],bio=layers[j+5];
 float u=float(gl_VertexID%161)/160.,v=float(gl_VertexID/161)/4.;
 float a=2.*pi*u,b=wave.x*a+wave.z;
 float tilt=bio.x*sin(b+.7);
 float offset=(.5-v)*Z.w;
 float lat=Y.w+wave.y*sin(b)+offset*cos(tilt);
 float radius=X.w*(1.+wave.w*cos(b)+offset*sin(tilt));
 vec3 dir=vec3(sin(a)*cos(lat),sin(lat),-cos(a)*cos(lat));
 vec3 eccentric=vec3(.23,.067,-.18)*smoothstep(2.,5.,X.w);
 project(mat3(X.xyz,Y.xyz,Z.xyz)*(dir*radius+X.w*eccentric));
 uv=vec2(u*s.z,v);
 float q=a-s.w;
 path=q/(2.*pi);
 charge=pow(.5+.5*cos(q*3.),18.)+.55*pow(.5+.5*cos(q*7.+wave.z),16.);
 light=.78+.22*cos(b)+.15*bio.z+.28*weather;
 mat=vec3(s.xy,bio.y);
 }`,`in vec2 uv;in float path;in float charge,light;flat in vec3 mat;out vec4 color;
 void main(){
 float row=mat.x,v=uv.y;
 vec4 ink=texture(icons,vec2(uv.x,(row+v)/6.));
 float edge=smoothstep(0.,.098,min(v,1.-v));
 float alpha=edge*mat.y;
 float pulse=charge;
 vec3 tint=vec3(1.,.51,.14);
 if(row==1.||row==3.){
 tint=vec3(.08,.72,1.);
 ink.rgb*=vec3(.59,1.04,1.22);
 }
 if(row==5.){tint=vec3(1.,.047,.012);pulse+=mat.z*.84;}
 float d=abs(v-.5);
 float wire=exp(-d*19.);
 float glow=exp(-d*6.);
 float current=row==4.?0.:row==3.?.10:row==5.?.61:.4;
 vec3 aura=tint*(glow*(.056+.48*pulse)+wire*(.18+1.16*pulse))*current;
 // Short trains of impulses ride individual fibres.
 vec2 packet=vec2(fract(path*3.+.5)-.5,(v-.5)*.24);
 float point=length(packet);
 float echo=length(packet+vec2(.031,0.));
 aura+=current*(tint+vec3(.44))*(3.4*exp(-point*94.)+1.53*exp(-echo*162.));
 float shine=light*(.79+.72*pulse);
 if(row==4.)shine*=.81;
 if(row==5.)shine*=1.34;
 if((ink.a+aura.r+aura.b)*alpha<.012)discard;
 color=vec4((ink.rgb*shine+aura)*alpha*fade(),ink.a*alpha);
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
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,img&&k==gl.TEXTURE_WRAP_S?gl.REPEAT:gl.CLAMP_TO_EDGE)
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
 const indices=[]
 for(let y=0;y<4;y++)for(let x=0;x<160;x++){
  const i=y*161+x
  indices.push(i,i+1,i+161,i+161,i+1,i+162)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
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
 gl.drawElementsInstanced(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,data.length/24)
 gl.disable(gl.BLEND)
 use(leaves);gl.drawArraysInstanced(gl.TRIANGLES,0,12,15)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 use(dust);gl.drawArrays(gl.POINTS,0,1450);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(lens.p);gl.uniform1i(lens.u.dual,dual?1:0);gl.drawArrays(gl.TRIANGLES,0,3)
 return {weather,close}
 }
 return {draw,size}
}
