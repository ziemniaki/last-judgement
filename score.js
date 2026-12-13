// Spatial oratorio. The bell spectrum gradually resolves into the choir's partials.
function score(ctx,start){
 const master=ctx.createGain(),lim=ctx.createDynamicsCompressor()
 master.gain.value=.59;master.connect(lim);lim.connect(ctx.destination)
 lim.threshold.value=-16;lim.ratio.value=5
 const g=master.gain
 g.setValueAtTime(.59,start+126);g.linearRampToValueAtTime(0,start+144)
 const space=ctx.createConvolver(),wet=ctx.createGain()
 wet.gain.value=.37;space.connect(wet);wet.connect(master)
 let seed=127,random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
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
 for(let i=0;i<10;i++){
 let at=i*12,b=ctx.createBufferSource(),f=ctx.createBiquadFilter(),amp=ctx.createGain()
 b.buffer=air;b.loop=true;f.type='bandpass';f.Q.value=2.7
 f.frequency.setValueAtTime(130+i*19,start+at);f.frequency.exponentialRampToValueAtTime(i===7?4700:900,start+at+13)
 amp.gain.setValueAtTime(0,start+at);amp.gain.linearRampToValueAtTime(i===7?.46:.17,start+at+13);amp.gain.linearRampToValueAtTime(0,start+at+23)
 b.connect(f);f.connect(amp);amp.connect(voices[i%8]);b.start(start+at);b.stop(start+at+23)
 }
 function bell(at,hz,ch,vol){
 ;[.5,1,1.187,1.502,2.01,2.764,3.98,5.42,6.83].forEach((r,i)=>{
 let f=hz*r;for(let s of [-1,1])tone(ch,at+.013*random(),23-i*2.15,f+s*.31,f*(1+s*.001),vol/(2+i),.014+i*.002)
 })
 }
 ;[0,13,26,38,48,56,62,66,69,71,72,72.5,90,108,124].forEach((at,i)=>bell(at,[146.83,220,110,73.415,164.81,155.56,110,196,293.66,220,330,440,55,293.66,587.32][i],i*3%8,i>6?.068:.12))
 function vowel(hz,open){
 let im=new Float32Array(45)
 for(let k=1;k<45;k++){
 const band=(m,w)=>Math.exp(-(((k*hz-m)/w)**2))
 im[k]=(.65+4*band(open?730:330,105)+2.6*band(open?1150:820,140)+band(2650,240))/k
 }
 return ctx.createPeriodicWave(new Float32Array(45),im)
 }
 const chords=[[0,12,19,26],[0,7,17,22],[0,6,13,19],[0,1,13,18],[-5,2,14,21],[0,7,12,16,19,26],[0,12,19,24],[12,19,31]]
 ;[0,16,32,49,66,82,99,116].forEach((at,i)=>{
 let root=73.415
 tone(4,at,26,root/2,i===3?29:root/2,.22,10)
 chords[i].forEach((n,j)=>{
 let f=root*2**(n/12),wave=vowel(f,i>1&&i<7)
 for(let k=-1;k<=1;k++){
 let a=f*(1+k*.003);tone((j*2+k+8)%8,at+random()*3,25,a*(i===4?.94:1.002),a,.047,12+random()*4,wave)
 }
 })
 })
 for(let i=0;i<94;i++){
 let at=50+48*Math.sqrt(i/94),f=293.66*[1,1.5,2,2.25,3,4][i%6]
 tone(i%8,at,2.1,f*1.04,f,.016,.045)
 }
 return basis=>voices.forEach((v,i)=>v.pan.setTargetAtTime(.86*(Math.sin(i*Math.PI/4)*basis[0]-Math.cos(i*Math.PI/4)*basis[2]),ctx.currentTime,.065))
}
