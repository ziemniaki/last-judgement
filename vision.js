// The witness is at the origin. Distances are in metres.
function theatre(canvas,images){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true})
 if(!gl)return lantern(canvas,images)
 const common=`#version 300 es
 precision highp float;
 uniform float t,eye,aspect,zoom;
 uniform mat3 basis;
 uniform sampler2D throne,witness;
 const float pi=3.14159265;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float hash(float x){return fract(sin(x*13.483)*4231.7);}
 float windowed(float a,float b,float c,float d){return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));}
 float night(){return windowed(25.,57.,71.,102.);}
 float dawn(){return windowed(85.,108.,114.,138.);}
 float fade(){return windowed(-3.,9.,130.,144.);}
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
  let u={};for(let k of ['t','eye','aspect','basis','zoom','witness','frame','dual'])u[k]=gl.getUniformLocation(p,k)
  gl.uniform1i(u.witness,1);gl.uniform1i(u.frame,2)
  return {p,u}
 }
 const screen=`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`
 const sky=program(screen,`in vec2 uv;out vec4 color;
 void main(){
 vec3 d=normalize(basis*vec3((uv*2.-1.)*vec2(aspect,1.)*zoom,-1.));
 float a=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
 float v=.531-h*.498;
 float sea=smoothstep(.54,.65,v)*(1.-smoothstep(.06,.32,abs(d.x)));
 float r=sin(v*302.-t*1.6+sin(a*39.+t))+sin(v*117.+t*.81);
 v+=sea*.002*r;
 vec2 front=vec2(.5+a*.282,v);
 vec2 back=vec2(.5+atan(-d.x,d.z)*.282,v);
 vec3 c=mix(texture(throne,front).rgb,texture(witness,back).rgb,smoothstep(1.425,1.716,abs(a)));
 float pole=smoothstep(.79,1.13,abs(h));
 float rays=.5+.3*sin(92.*a+t*.23)+.2*sin(137.*a-t*.35);
 vec3 fire=mix(vec3(.82,.09,.015),vec3(1.,.73,.35),step(0.,h));
 c=mix(c,vec3(.014,.013,.028)+fire*(.04+pow(abs(d.y),28.)*(.22+.5*rays)),pole);
 float light=dot(c,vec3(.24,.68,.08));
 vec3 cold=vec3(.46,.69,.87)*light*light+vec3(.008,.015,.03);
 c=mix(c,cold,.78*(1.-smoothstep(3.,28.,t)));
 c=mix(c,vec3(.64,.082,.021)*pow(light,1.9)+vec3(.007,.004,.012),night()*.94);
 c*=.81+.17*smoothstep(4.,28.,t)+.07*sin(t*.58)*light;
 c+=vec3(1.,.69,.32)*pow(light,4.)*(.32+.17*sin(.8*t)+.06*r);
 c+=dawn()*vec3(1.,.88,.63)*(.17+light*light);
 c=mix(c,vec3(1.,.96,.84),.83*windowed(101.,108.,109.,119.));
 color=vec4(c*fade(),1.);
 }`)
 const project=`
 void project(vec3 w){
 vec3 p=transpose(basis)*w;p.x-=eye;
 float z=-p.z;
 gl_Position=vec4(p.xy/(zoom*vec2(aspect,1.)),z*1.002-.16,z);
 }
 vec2 quad(){int k=gl_VertexID%6;return vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);}
 `
 // Gilded orrery. Each band is a separate tilted orbit with engraved ticks.
 const wheels=program(project+`
 out vec2 st;out float glint;flat out int kind;
 void main(){
 int i=gl_InstanceID;kind=i;float j=float(i);
 vec2 q=quad();float x=(float(gl_VertexID/6)+q.x)/256.;
 float a=6.283185*x;float side=q.y*2.-1.;
 float progress=windowed(14.,55.,74.,111.);
 float radius=3.6+mod(j,4.)*.83;
 float w=.004+.027*step(.5,mod(j,2.));
 vec3 p=vec3(cos(a),0.,sin(a))*radius;
 p.y=side*w*radius;
 float signum=mod(j,2.)*2.-1.;
 p.xz=rot(t*.024*signum+j)*p.xz;
 float tilt=i<8?smoothstep(.35,1.,progress):1.;
 p.xy=rot((mod(j*1.95+pi,2.*pi)-pi)*tilt)*p.xy;
 p.yz=rot((.29*sin(t*.109+j)+mod(j*2.35+pi,2.*pi)-pi)*tilt)*p.yz;
 if(i<8){
 p.y+=signum*(1.-smoothstep(0.,.39,progress))*radius*2.25;
 }else{
 p=vec3(cos(a),sin(a),0.)*(1.+side*w)*(.7+mod(j,4.)*.19);
 p.xy=rot(t*.09*signum)*p.xy;
 p.xz=rot(.42*sin(t*.12+j))*p.xz;
 p.y+=.21*sin(t*.42);
 p.z-=3.9;
 p.y+=mix(-4.8,1.05,windowed(5.,33.,74.,99.));
 }
 glint=.5+.5*cos(a*7.+t*.75+j);
 st=vec2(x,side);project(p);
 }`,`in vec2 st;in float glint;flat in int kind;out vec4 color;
 void main(){
 float u=st.x*24.,y=abs(st.y);
 float line=step(.92,fract(u*8.))*step(.27,y);
 float bead=length(vec2((fract(u)-.5)*8.,st.y));
 float shine=.33+.35*cos(y*12.)+.32*glint;
 vec3 c=mix(vec3(.081,.033,.016),vec3(1.,.64,.18),shine)+vec3(.8,.71,.46)*(line+step(.86,y)+pow(glint,18.));
 if(kind%2==0)c=vec3(1.,.79,.4)*(.59+glint);
 else if(bead<.78)c=bead<.5?vec3(.68,.031,.009)*(.55+glint):vec3(1.,.84,.49);
 color=vec4(c*fade(),1.);
 }`)
 // A black pearl emerges from the water. Fresnel rim and rotating solar filaments.
 const pearl=program(project+`out vec2 pos;
 void main(){
 pos=quad()*2.-1.;float k=windowed(16.,49.,73.,97.);
 project(vec3(pos*1.19*k+vec2(0.,mix(-1.6,1.05,windowed(5.,33.,74.,99.))+.21*sin(t*.42)),-3.9));
 }`,`in vec2 pos;out vec4 color;
 void main(){
 float r=length(pos),a=atan(pos.y,pos.x);
 float edge=r-.65;
 float f=sin(41.*a+t+sin(11.*a-t*.45)*2.)*.5+.5;
 vec3 c=vec3(1.,.58,.14)*exp(-abs(edge)*15.)*(.7+f);
 float alpha=1.;
 if(edge>0.){alpha=exp(-edge*(14.-8.*f));c+=vec3(1.,.36,.06)*f;}
 else c=vec3(.009,.004,.016)+c*.16+vec3(.11,.035,.01)*pow(r/.65,4.);
 c+=vec3(1.,.96,.72)*exp(-abs(edge)*150.)*1.9;
 color=vec4(c*fade(),alpha);
 }`)
 // Loose leaves of the book, folded around their central spine.
 const leaves=program(project+`out vec2 st;out float shade;flat out float n;
 void main(){
 float j=float(gl_InstanceID);n=hash(j+1.);
 float b=hash(j+3.);float speed=.06+.24*n;
 float phase=t+40.*smoothstep(71.,100.,t);
 float y=mod(b*22.+phase*speed,22.)-11.;
 float a=j*2.4+.044*phase*(.4+n)+sin(j+t*.11)*.19;
 float radius=2.4+hash(j+7.)*9.+.47*sin(t*.29+j);
 vec2 q=quad();q.x=(q.x+float(gl_VertexID/6))*.5;st=q;
 vec3 p=vec3(q-.5,abs(q.x-.5)*(.22+.39*sin(t*2.+j)));
 p.xy*=vec2(.72,1.);p.xy=rot(j+t*.28)*p.xy;p.yz=rot(a+t*.57)*p.yz;p.xz=rot(t*.31+j)*p.xz;
 shade=.53+.47*sin(a+t*.57);
 p*=.29*windowed(1.+n*28.,39.+n*14.,97.+n*18.,128.);
 project(p+vec3(radius*cos(a),y,radius*sin(a)));
 }`,`in vec2 st;in float shade;flat in float n;out vec4 color;
 void main(){
 vec3 c=mix(vec3(.21,.089,.045),vec3(1.,.87,.59),shade);
 if(n<.29)c*=vec3(.86,.12,.08);
 if(abs(st.x-.5)<.36&&abs(st.y-.5)<.34&&fract(st.y*19.)<.38)c*=.33;
 if(min(min(st.x,1.-st.x),min(st.y,1.-st.y))<.037)c=vec3(1.,.7,.28);
 color=vec4(c*fade(),1.);
 }`)
 const dust=program(project+`out vec3 ember;
 void main(){
 float j=float(gl_VertexID),b=hash(j+6.),k=hash(j+1.);
 float a=j*2.4+t*.015+.07*sin(t*.32+j);
 float y=mod(24.*b+t*(.078+.25*k)+19.*smoothstep(77.,105.,t),24.)-12.;
 float r=1.9+10.*hash(j+9.);
 project(vec3(cos(a)*r,y,sin(a)*r));
 gl_PointSize=clamp((12.+k*24.)/max(1.,gl_Position.w),1.,21.);
 ember=mix(vec3(1.,.19,.02),vec3(1.,.85,.49),b)*fade()*(.61+.39*sin(j+t*1.1));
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
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 if(img)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
 return id
 }
 images.forEach((v,i)=>tex(i,v))
 const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),frame=tex(2)
 function size(scale){
 let w=canvas.width=2*Math.round(innerWidth*scale/2),h=canvas.height=Math.round(innerHeight*scale)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.bindTexture(gl.TEXTURE_2D,frame);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,frame,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 }
 function draw(t,basis,dual){
 let w=canvas.width,h=canvas.height,xw=dual?w/2:w
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clear(gl.DEPTH_BUFFER_BIT)
 for(let i=0;i<(dual?2:1);i++){
 gl.viewport(i*xw,0,xw,h)
 function use({p,u}){
 gl.useProgram(p);gl.uniform1f(u.t,t);gl.uniform1f(u.eye,dual?(i-.5)*.062:0)
 gl.uniform1f(u.aspect,xw/h);gl.uniform1f(u.zoom,dual?.965:.715);gl.uniformMatrix3fv(u.basis,false,basis)
 }
 use(sky);gl.drawArrays(gl.TRIANGLES,0,3)
 gl.enable(gl.DEPTH_TEST)
 if(t>16&&t<97){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);use(pearl);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.BLEND)}
 use(wheels);gl.drawArraysInstanced(gl.TRIANGLES,0,1536,12)
 use(leaves);gl.drawArraysInstanced(gl.TRIANGLES,0,12,470)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 use(dust);gl.drawArrays(gl.POINTS,0,3900);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(lens.p);gl.uniform1i(lens.u.dual,dual?1:0);gl.drawArrays(gl.TRIANGLES,0,3)
 }
 return {draw,size}
}
