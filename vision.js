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
  let u={};for(let k of ['t','eye','aspect','basis','zoom','witness','frame','dual','layers[0]','weather','choir','garden','arcade'])u[k]=gl.getUniformLocation(p,k)
  gl.uniform1i(u.witness,1);gl.uniform1i(u.frame,5);gl.uniform1i(u.choir,2);gl.uniform1i(u.garden,3);gl.uniform1i(u.arcade,4)
  return {p,u}
 }
 const screen=`out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`
 const sky=program(screen,`in vec2 uv;out vec4 color;
 void main(){
 vec3 d=normalize(basis*vec3((uv*2.-1.)*vec2(aspect,1.)*zoom,-1.));
 d.xz=rot(.088*sin(t*.032)+.04*sin(t*.019))*d.xz;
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
 float haze=.5+.5*sin(6.*d.x+3.*d.y+t*.17+sin(7.*d.z-t*.11));
 vec3 cold=vec3(.45,.67,.85)*light*light+vec3(.014,.026,.05);
 c=mix(c,cold,.12+.59*weather);
 c*=.53+.25*haze+.23*light;
 c+=vec3(1.,.72,.41)*pow(light,4.)*(.25+.17*sin(t*.38)+.035*r);
 c+=vec3(.095,.064,.033)*haze*haze;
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
 // Curved fragments, projected in world space with a raised central relief.
 const paint=program(project+`
 uniform vec4 layers[180];
 out vec2 st;
 out vec3 tint;
 flat out int sheet;
 void main(){
 int j=gl_InstanceID*3;
 vec4 o=layers[j],s=layers[j+1],motion=layers[j+2];
 int id=int(s.z);
 int tile=gl_VertexID/6;
 vec2 q=(vec2(tile%16,tile/16)+quad())/vec2(16.,10.);
 vec2 xy=(q-.5)*s.xy;
 float depth=o.z;
 if(id==5){
 float wing=motion.x*1.13;
 depth*=1.-abs(xy.x)*sin(wing);
 xy.x*=cos(wing);
 }
 float a=xy.x,b=xy.y;
 float relief=max(0.,1.-4.*dot(q-.5,q-.5));
 depth*=1.-(id==8?.015:.067)*relief;
 vec3 p=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));
 p.xy=rot(o.w)*p.xy;
 p.yz=rot(o.y)*p.yz;
 p.xz=rot(o.x)*p.xz;
 project(p*depth);
 vec2 uv=vec2(q.x,1.-q.y);
 sheet=id<4?0:id==8?2:1;
 if(id==8)st=uv;
 else{
 vec2 cell=vec2(id%2,(id%4)/2);
 st=cell*.5+mix(vec2(.0016),vec2(.4984),uv);
 if(id==0||id==1)st.y=.001+uv.y*.446;
 if(id==3)st.y=.446+uv.y*.552;
 }
 float sun=pow(max(0.,dot(p,normalize(vec3(.48*sin(t*.047),.57,-1.)))),5.);
 float shadow=.5+.5*sin(p.x*7.+p.y*5.+p.z*2.+t*.26+sin(p.y*10.-t*.31));
 tint=mix(vec3(.57,.68,.78),vec3(1.13,1.01,.92),.33+.52*shadow+.15*weather)*motion.y;
 tint+=vec3(.39,.27,.12)*sun;
 if(id==8)tint*=.83;
 if(id==6)tint*=.87;
 }`,`uniform sampler2D choir,garden,arcade;
 in vec2 st;in vec3 tint;flat in int sheet;out vec4 color;
 void main(){
 vec4 pigment=sheet==0?texture(choir,st):sheet==1?texture(garden,st):texture(arcade,st);
 if(pigment.a<.065)discard;
 color=vec4((pigment.rgb*tint+vec3(.016,.01,.018)*pigment.a)*fade(),pigment.a);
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
 p*=.21*(1.-smoothstep(9.,11.,abs(y)))*(.74+.34*weather);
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
 float y=mod(24.*b+t*(.078+.25*k)+1.1*sin(t*.12),24.)-12.;
 float r=1.9+10.*hash(j+9.);
 project(vec3(cos(a)*r,y,sin(a)*r));
 gl_PointSize=clamp((8.+k*18.)/max(1.,gl_Position.w),1.,21.);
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
 if(img){
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 return id
 }
 images.forEach((v,i)=>tex(i,v))
 const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),frame=tex(5),world=procession()
 function size(scale){
 let w=canvas.width=2*Math.round(innerWidth*scale/2),h=canvas.height=Math.round(innerHeight*scale)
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
 use(leaves);gl.drawArraysInstanced(gl.TRIANGLES,0,12,470)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)
 use(dust);gl.drawArrays(gl.POINTS,0,3900);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(lens.p);gl.uniform1i(lens.u.dual,dual?1:0);gl.drawArrays(gl.TRIANGLES,0,3)
 return weather
 }
 return {draw,size}
}
