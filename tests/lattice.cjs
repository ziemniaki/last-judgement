const fs=require('node:fs'),assert=require('assert')
eval(['choir','orbits'].map(x=>fs.readFileSync(__dirname+'/../'+x+'.js','utf8')).join('\n')+`
let seed=121;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),world=procession(random),run=murmuration(random)
let counts={},moves=0,stops=0,s
for(let i=0;i<60*180;i++){
 const t=i/60
 s=run(t,world(t).data)
 let n=Array(10).fill(0)
 for(let f of s.flock){
  n[f.team]++
  assert(f.dist>=1.23999)
  if(s.blast<.03){
   let axes=[f.vx,f.vy,f.vz].filter(x=>Math.abs(x)>1e-6).length
   assert(axes<=1)
   if(axes)moves++
   else stops++
  }
 }
 assert(n.every(x=>x===12))
 for(let f of s.events){const key=s.teams[f.team].mode;counts[key]=(counts[key]||0)+1}
}
assert(s.swaps>0&&s.serial>0&&counts.scan>0&&counts.probe>0&&counts.repair>0)
console.log({counts,moves,stops,swaps:s.swaps,blasts:s.serial})
`)
