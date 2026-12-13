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
  gl.uniform1i(u.icons,1);gl.uniform1i(u.frame,2)
  return {p,u}
 }
 const screen=`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`
 const sky=program(screen,`in vec2 uv;out vec4 color;
 void main(){
 vec3 d=normalize(basis*vec3((uv*2.-1.)*vec2(aspect,1.)*zoom,-1.));
 float a=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
 float water=max(0.,-h-.085);
 float swell=sin(h*235.+t*.88+sin(a*25.-t*.32))+sin(h*131.-t*.53);
 float u=.5+a/(2.*pi);
 float v=.5-h/pi;
 u+=.004*swell*smoothstep(0.,.24,water)+.016*sin(.18*t+h*4.)*smoothstep(.24,.91,h);
 v+=.002*swell*smoothstep(0.,.12,water);
 vec3 c=textureLod(horizon,vec2(u,v),0.).rgb;
 float glitter=pow(max(0.,cos(384.*h+swell*3.)),5.)*.18+.13;
 float wake=exp(-abs(d.x+.018*swell)*16.-water*4.)*smoothstep(0.,.03,water);
 c+=mix(vec3(1.,.79,.49),vec3(1.,.12,.036),step(0.,d.z))*wake*glitter;
 float light=sin(4.*a+sin(7.*h+.15*t)-t*.1)*.5+.5;
 c*=.81+.21*light+.28*weather;
 c+=vec3(.034,.12,.13)*light*weather*smoothstep(.15,.55,h);
 c=mix(c,vec3(.013,.029,.052),smoothstep(1.11,1.56,abs(h)));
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
 // Each glyph occupies its own curved surface.
 const paint=program(project+`
 uniform vec4 layers[180];
 out vec2 st;
 out vec3 tint;
 out float opacity;
 void main(){
 int j=gl_InstanceID*3;
 vec4 o=layers[j],s=layers[j+1],motion=layers[j+2];
 int id=int(s.z);
 int tile=gl_VertexID/6;
 vec2 q=(vec2(tile%16,tile/16)+quad())/vec2(16.,10.);
 vec2 xy=(q-.5)*s.xy;
 float depth=o.z;
 if(id==1){
 float wing=abs(xy.x);
 depth*=1.-wing*(.19+.13*sin(.47*t));
 xy.y+=wing*.083*sin(.47*t);
 }
 if(id==3)depth*=1.+xy.y*1.58;
 if(id==6)xy.y+=.008*sin(41.*xy.x+t*1.7);
 if(id==10)xy.x+=.018*sin(.65*t+s.w)*(1.-q.y);
  float a=xy.x,b=xy.y;
 float relief=max(0.,1.-4.*dot(q-.5,q-.5));
 depth*=1.-(id==5?.13:.022)*relief;
 vec3 p=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));
 p.xy=rot(o.w)*p.xy;
 p.yz=rot(o.y)*p.yz;
 p.xz=rot(o.x)*p.xz;
 project(p*depth);
 vec2 uv=vec2(q.x,1.-q.y);
 st=(vec2(id%4,id/4)+mix(vec2(.003),vec2(.997),uv))*.25;
 float glint=pow(.5+.5*sin(p.x*7.+p.y*4.+p.z*6.+t*.42),4.);
 tint=vec3(.93,.95,1.)+glint*vec3(.21,.158,.074);
 opacity=motion.x;
 }`,`in vec2 st;in vec3 tint;in float opacity;out vec4 color;
 void main(){
 vec4 pigment=texture(icons,st);
 if(pigment.a*opacity<.012)discard;
 color=vec4(pigment.rgb*tint*fade(),pigment.a)*opacity;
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
 const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),frame=tex(2),world=procession()
 function size(scale){
 let w=canvas.width=2*Math.round(canvas.clientWidth*scale/2),h=canvas.height=Math.round(canvas.clientHeight*scale)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.bindTexture(gl.TEXTURE_2D,frame);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,frame,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 }
 function draw(t,basis,dual){
 const {data,weather}=world(t)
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
 gl.drawArraysInstanced(gl.TRIANGLES,0,16*10*6,data.length/12)
 gl.disable(gl.BLEND)
 use(leaves);gl.drawArraysInstanced(gl.TRIANGLES,0,12,62)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 use(dust);gl.drawArrays(gl.POINTS,0,1430);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(lens.p);gl.uniform1i(lens.u.dual,dual?1:0);gl.drawArrays(gl.TRIANGLES,0,3)
 return weather
 }
 return {draw,size}
}
