// Spatial oratorio. The bell spectrum gradually resolves into the choir's partials.
function score(ctx,start){
 const master=ctx.createGain(),lim=ctx.createDynamicsCompressor()
 master.gain.value=.59;master.connect(lim);lim.connect(ctx.destination)
 lim.threshold.value=-16;lim.ratio.value=5
 const space=ctx.createConvolver(),wet=ctx.createGain()
 wet.gain.value=.37;space.connect(wet);wet.connect(master)
 const random=Math.random
  function noise(length,decay){
 const buf=ctx.createBuffer(2,Math.floor(ctx.sampleRate*length),ctx.sampleRate)
 for(let ch=0;ch<2;ch++){
 let d=buf.getChannelData(ch)
 for(let i=0;i<d.length;i++)d[i]=(random()*2-1)*(decay?Math.exp(-7*i/d.length)*Math.min(i/800,1):1)
 }return buf
 }
 space.buffer=noise(3.9,true)
 const voices=Array.from({length:8},()=>{
 let p=ctx.createStereoPanner();p.connect(master);p.connect(space);return p
 })
 function arc(node,ch,at,dur,attack,level){
 const env=ctx.createGain(),v=env.gain,s=start+at
 v.setValueAtTime(0,s);v.linearRampToValueAtTime(level,s+attack)
 v.exponentialRampToValueAtTime(.00001,s+dur);v.linearRampToValueAtTime(0,s+dur+.02)
 node.connect(env);env.connect(voices[ch]);node.start(s);node.stop(s+dur+.03)
 }
 function tone(ch,at,dur,hz,to,level,attack,wave){
 let o=ctx.createOscillator()
 if(wave)o.setPeriodicWave(wave)
 o.frequency.setValueAtTime(hz,start+at);o.frequency.exponentialRampToValueAtTime(to,start+at+dur)
 arc(o,ch,at,dur,attack,level)
 }
 const air=noise(4,false)
 function bell(at,hz,ch,vol){
 ;[.5,1,1.187,1.502,2.01,2.764,3.98,5.42,6.83].forEach((r,i)=>{
 let f=hz*r;for(let s of [-1,1])tone(ch,at+.013*random(),23-i*2.15,f+s*.31,f*(1+s*.001),vol/(2+i),.014+i*.002)
 })
 }
 function vowel(hz,open){
 let im=new Float32Array(45)
 for(let k=1;k<45;k++){
 const band=(m,w)=>Math.exp(-(((k*hz-m)/w)**2))
 im[k]=(.65+4*band(open?730:330,105)+2.6*band(open?1150:820,140)+band(2650,240))/k
 }
 return ctx.createPeriodicWave(new Float32Array(45),im)
 }
 const chords=[[0,12,19,26],[0,7,17,22],[0,6,13,19],[0,1,13,18],[-5,2,14,21],[0,7,12,16,19,26],[0,12,19,24],[12,19,31]]
 // Schedule only the next few seconds. Pausing the context pauses this clock.
 let next=0,chord=0,previous=-1
 function phrase(at,weather){
  const root=73.415,side=Math.floor(random()*8)
  const open=weather<.45
  if(at!==0){
   previous=chord
   do chord=Math.floor(random()*chords.length)
   while(chord===previous)
  }
  const notes=chords[chord],pick=()=>root*2**(notes[Math.floor(random()*notes.length)]/12)
  const gap=10+random()*7
  tone(4,at,28,root/2,chord===3?29:root/2,.157,8)
  notes.forEach((n,j)=>{
   const f=root*2**(n/12),wave=vowel(f,open)
   for(let k=-1;k<=1;k++){
    const a=f*(1+k*.003)
    tone((j*2+k+8)%8,at+random()*2,28,a*(chord===4?.94:1.002),a,.039,9+random()*4,wave)
   }
  })
  if(at===0||random()<.65)bell(at,pick(),side,.074)
  const b=ctx.createBufferSource(),f=ctx.createBiquadFilter(),amp=ctx.createGain(),s=start+at
  b.buffer=air;b.loop=true;f.type='bandpass';f.Q.value=2.7
  f.frequency.setValueAtTime(120+180*random(),s);f.frequency.exponentialRampToValueAtTime(700+weather*2900,s+12)
  amp.gain.setValueAtTime(0,s);amp.gain.linearRampToValueAtTime(.11+weather*.12,s+11);amp.gain.linearRampToValueAtTime(0,s+24)
  b.connect(f);f.connect(amp);amp.connect(voices[side]);b.start(s);b.stop(s+24)
  if(random()<.53){
   let a=at+2+4*random()
   for(let i=0;i<12;i++){
    const hz=pick()*2
    tone((side+i)%8,a,2.4,hz*1.04,hz,.012,.034)
    a+=.09+random()*.45
   }
  }
  next=at+gap
 }
 const sound=foundry(ctx,start,master,space)
 let approaching=false,nextPan=0
 return (basis,weather=.5,close=0,choir)=>{
  sound(choir,basis)
  if(ctx.currentTime<nextPan)return
  nextPan=ctx.currentTime+.055
  const t=ctx.currentTime-start
  if(close>.46&&!approaching){
   approaching=true
   const ch=Math.floor(random()*8)
   for(let i=0;i<8;i++){
    const f=146.83*[2,3,4,5,7,9,11,13][i]
    tone((ch+i)%8,t+.06+.225*i,7.5,f*1.013,f,.024/(1+i*.16),.14+.09*i)
   }
  }
  if(close<.08)approaching=false
  if(t+2>next)phrase(Math.max(next,t+.06),weather)
  voices.forEach((v,i)=>v.pan.setTargetAtTime(.86*(Math.sin(i*Math.PI/4)*basis[0]-Math.cos(i*Math.PI/4)*basis[2]),ctx.currentTime,.065))
 }
}

// Buffers are made once. All subsequent voices share them, including the
// sub-frame stutters, whose spacing is specified on the audio clock.
function foundry(ctx,start,master,space,random=Math.random){
 const sr=ctx.sampleRate,{sin,cos,exp,PI}=Math,tau=2*PI
 function buffer(seconds,sample){
  const b=ctx.createBuffer(1,Math.round(seconds*sr),sr),a=b.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=sample(i/sr,i,a.length)
  return b
 }
 const tools=Array.from({length:24},(_,j)=>{
  const length=.022+.106*random(),f=380+random()*2100
  let phase=0,held=0
  return buffer(length,(t,i,n)=>{
   const u=i/n,k=exp(-6*u)
   phase+=tau*(f+(j%3===0?5400*k:1500*u))/sr
   if(i%(2+j%7)===0)held=random()*2-1
   const sig=sin(phase+2.7*k*sin(phase*1.423))
   const gate=j%3===2&&u%.19>.103?.06:1
   return (.64*sig+.22*held+.13*sin(phase*2.7))*exp(-4*u)*gate*Math.min(1,t*2800,(n-i)/70)
  })
 })
 const cracks=Array.from({length:4},(_,j)=>{
  let old=0,phase=0
  return buffer(1.7,(t,i,n)=>{
   const noise=random()*2-1,high=noise-old;old=noise
   phase+=tau*(39+j*4+198*exp(-23*t))/sr
   const fracture=.23*high*exp(-t*7)*(sin(87*t+j+4*sin(45*t))>-.3?1:.08)
   return Math.min(t*850,1,(n-i)/800)*(fracture+.49*sin(phase)*exp(-t*3.9)+.14*sin(phase*3.02)*exp(-t*6))
  })
 })
 // Two damped recirculating paths feed the existing stereo impulse response.
 const sky=ctx.createGain()
 for(const dt of [.347,.529]){
  const delay=ctx.createDelay(1),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  delay.delayTime.value=dt;filter.type='lowpass';filter.frequency.value=3700
  gain.gain.value=.73
  sky.connect(delay);delay.connect(filter);filter.connect(gain);gain.connect(delay);gain.connect(space)
 }
 const send=ctx.createGain();send.gain.value=.16;send.connect(space)
 function channel(){
  const p=ctx.createStereoPanner()
  p.connect(master);p.connect(send)
  return p
 }
 const impact=channel(),wet=ctx.createGain()
 wet.gain.value=.83;impact.connect(wet);wet.connect(sky);wet.connect(space)
 function play(b,p,level,rate,time){
  const node=ctx.createBufferSource(),g=ctx.createGain()
  node.buffer=b;node.playbackRate.value=rate;g.gain.value=level
  node.connect(g);g.connect(p);node.start(time)
 }
 const motors=Array.from({length:10},(_,i)=>{
  const p=channel(),gain=ctx.createGain(),loop=ctx.createBufferSource()
  const f=147+23*i
  loop.buffer=buffer(1,(t,k,n)=>{
   const a=tau*k/n
   return (.34+.21*sin(a*(17+i))+.15*cos(3*a))*sin(f*a+1.4*sin(a*(f+41))+.3*sin(7*a))
  })
  gain.gain.value=0;loop.loop=true;loop.connect(gain);gain.connect(p);loop.start(start)
  return {p,gain,loop}
 })
 let serial=0,nextCut=0,nextMove=0,nextPan=0
 const pick=()=>tools[Math.floor(random()*tools.length)]
 return (s,m)=>{
  const time=ctx.currentTime
  if(!s||time<start)return
  const side=(x,y,z)=>.95*(x*m[0]+y*m[1]+z*m[2])/Math.max(.001,Math.hypot(x,y,z))
  if(time>=nextPan){
   nextPan=time+.032
   impact.pan.setTargetAtTime(side(...s.site),time,.036)
   for(let j=0;j<10;j++){
    // The nearest worker in each pod takes over its Doppler voice.
    let f=s.flock[j]
    for(let i=j+10;i<s.flock.length;i+=10)if(s.flock[i].dist<f.dist)f=s.flock[i]
    if(!f.dist)continue
    const {p,gain,loop}=motors[j],v=Math.min(1,f.speedNow/8)
    const near=1/(.4+f.dist**1.65)
    p.pan.setTargetAtTime(side(f.x,f.y,f.z),time,.032)
    gain.gain.setTargetAtTime((.029+.083*v)*near+.003*s.heat,time,.042)
    loop.playbackRate.setTargetAtTime(Math.max(.52,Math.min(2.4,.74+.67*v-.039*f.radial+.34*s.heat)),time,.038)
   }
  }
  if(s.serial!==serial){
   serial=s.serial
   const at=time+.008
   play(cracks[Math.floor(random()*4)],impact,.57,.86+.26*random(),at)
   for(let j=0;j<25;j++){
    const p=j<7?impact:motors[j%10].p
    play(pick(),p,.099*(1-j/34),.35+random()*1.34,at+.67*(j/25)**2+random()*.007)
   }
   nextCut=time+.75
  }
  if(s.events.length&&time>=nextCut){
   const i=s.events[0],f=s.flock[i],p=motors[i%10].p
   const rate=.52+.39*random()+.036*Math.min(12,f.speedNow)
   const level=.1/(1+.095*f.dist)
   const b=pick()
   play(b,p,level,rate,time+.006)
   if(random()<s.heat*.48){
    for(let k=1;k<=3;k++)play(b,p,level*.58,rate*(1+.07*k),time+.006+.013*k)
   }
   nextCut=time+(.023+random()*.076)*(1.36-s.heat)
  }
  if(time>=nextMove){
   const i=Math.floor(random()*10),f=s.flock[i]
   if(f.dist)play(pick(),motors[i].p,.046/(1+.1*f.dist),.36+.07*Math.min(13,f.speedNow),time+.006)
   nextMove=time+.07+random()*.29
  }
 }
}
