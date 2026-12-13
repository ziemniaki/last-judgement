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
 let approaching=false
 return (basis,weather=.5,close=0)=>{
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
