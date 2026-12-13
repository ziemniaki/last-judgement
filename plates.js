// A small vocabulary of cut forms. Draw each printing plate once, in local units.
function plates(){
 const ink='#060b12',ash='#192832',ivory='#fff4d2',red='#ff391e',brass='#c99560'
 const circle=(x,y,r,f,s='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
 const path=(d,f=ink,s='none',w=1)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
 const line=(d,s=brass,w=2)=>path(d,'none',s,w)
 const group=(t,v)=>`<g transform="${t}">${v}</g>`
 const mirror=v=>v+group('translate(1000 0) scale(-1 1)',v)
 const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const radial=(n,f)=>times(n,i=>group('rotate('+360*i/n+' 500 500)',f(i)))
 const star=(x,y,r,col=ivory)=>group('translate('+x+' '+y+') scale('+r/50+')',path('M0 -50 Q2 -2 29 0 Q2 2 0 50 Q-2 2 -29 0 Q-2 -2 0 -50',col))
 let seed=341
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tile=[]
 tile[0]=circle(500,500,495,'url(#bloom)')+circle(500,500,235,'url(#milk)')+circle(500,500,248,'none',ivory,1.3)
 // Each sweep has its own vanishing point. Leave a slit of sunlight between wings.
 function plume(x,y,u,v,bend,n,drop){
  return times(n,i=>{
   const f=i/n,xx=u+(x-u)*f*.55,yy=v+drop*f+7*rng()
   const cx=(x+xx)*.5,cy=(y+yy)*.5+bend
   return path(`M${x} ${y} Q${cx} ${cy-36} ${xx} ${yy} Q${cx-6} ${cy+23} ${x} ${y+48}Z`,i%5===3?'#101b25':ink,'#34414a',1.25)
  })
 }
 tile[1]=mirror(plume(480,428,182,32,115,23,254)+plume(476,444,14,242,121,26,230)+plume(478,467,86,596,-105,25,170)+
 path('M498 415 Q371 433 272 354 Q344 442 426 452 L314 451 Q382 485 466 490 L500 527Z',ink)+
 line('M484 442 Q350 411 278 271 M486 465 Q320 486 158 410 M485 479 Q373 475 212 555',brass,1.6)+
 times(6,i=>line('M'+(190+i*41)+' '+(540+i*5)+'v'+(98+rng()*186),'#a78059',1.5)))
 tile[2]=circle(500,321,121,'none',ink,5)+circle(500,321,109,'none',brass,2)+
 radial(1,()=>line('M500 26V366 M457 108H543',ink,4))+
 mirror(path('M499 352L456 370 399 430 290 465 158 427 292 495 439 466 412 722 467 893 510 965 507 354Z','url(#robe)')+
 path('M487 380L441 430 467 454 424 738 489 889 459 714Z','#5c1117')+
 path('M478 379L416 431 358 447 420 446Z',red)+
 line('M481 403L452 706 488 858 M459 386L306 476 192 445',brass,2)+
 line('M293 485V712 M299 485V663',red,2)+circle(293,720,5,red))+
 path('M454 323Q458 238 500 235Q548 244 547 323L500 393Z',ink)+
 line('M500 252V353',ivory,4)+star(500,302,33)+path('M500 374L519 453 500 608 481 453Z',ink)+star(500,447,32)
 tile[3]=path('M480 57H520L945 984H55Z',ink)+times(54,i=>{
  let f=i/54,y=57+927*f*f,x=20+425*f*f
  return line('M'+(500-x)+' '+y+'h'+(2*x),i%7===0?ivory:'#769294',1+f*4)
 })+mirror(line('M483 57L60 976',brass,3))
 tile[4]=circle(500,500,342,'none',brass,2)+circle(500,500,372,'none',ivory,1.3)+radial(120,i=>
  line('M500 128v'+(i%10===0?108:i%5===0?54:15),i%5===0?ivory:brass,i%5===0?4:2)+
  (i%10?'':path('M500 26L507 95 500 120 493 95Z',ivory)+circle(500,208,10,ink,brass,2)))
 // A suspended lancet. Thin copper on one edge, a cavity through the centre.
 tile[5]=mirror(path('M501 961L477 734 422 586 278 386 120 299 40 95 171 208 357 236 419 92 477 238 501 20V328L424 366 417 443 477 566 501 611Z','url(#basalt)')+
 line('M500 939L485 705 445 565 288 337 119 262M480 626Q429 445 214 282Q411 316 449 205',brass,3)+
 line('M423 447L500 626 M110 242L410 258',ash,7)+
 times(4,i=>line('M'+(162+i*58)+' '+(286+i*36)+'v'+(156-i*19),'#849393',2)))+
 line('M500 98V378 M500 671V837',red,5)+star(500,429,49)
 const soul=(x,y,k,col)=>group(`translate(${x} ${y}) scale(${k}) rotate(${-8+rng()*16})`,
  circle(0,-153,11,col)+path('M-3 -132Q-20 -123 -17 -70L-53 40L-22 8L-11 38L0 -16L19 28L10 -57Q23 -121 -3 -132Z',col)+
  line('M-14 -96L-28 -37L-44 -11M0 -70L-21 99M7 -64L4 76',col,3))
 tile[6]=times(9,i=>soul(76+105*i,570+41*Math.sin(i*.68),.58+rng()*.49,'url(#veil)'))
  tile[7]=path('M20 788Q300 756 454 689L912 768 980 786 566 810 451 862 289 813Z',ink)+
 times(23,i=>{
  const x=111+34*i,y=750+36*rng(),h=(.26+.73*rng())*(690-Math.abs(505-x)*.99)
  return group(`translate(${x} ${y}) scale(${h/610})`,path('M0 -617'+times(110,j=>{
   let f=j/110
   return 'L'+((19+rng()*21)*Math.sin(f*2*Math.PI)*(1.2-.45*Math.cos(2*Math.PI*f)))+' '+(-320-281*Math.cos(2*Math.PI*f))
  })+'Z',i%3===0?'#14232a':ink)+line('M0 -187V56',ink,9))
 })+times(22,i=>line('M'+(100+rng()*490)+' '+(809+rng()*85)+'h'+(20+rng()*265),ash,2))
 tile[8]=circle(500,500,490,'url(#aqua)')+path('M695 240 A314 314 0 1 0 780 636 A294 294 0 0 1 695 240',ivory)+star(637,442,41)
 tile[9]=circle(500,500,490,'url(#blood)')+mirror(path('M489 111L218 364 218 819 488 875Z','url(#basalt)')+
 line('M489 108V877L220 822',red,5)+times(11,i=>line('M'+(234+i*21)+' '+(381-18*i)+'v'+(393+22*i),ash,3)))+
 path('M500 23L513 776 500 972 487 776Z','#ff542b')+star(500,698,67)
 tile[10]=line('M500 12V921',brass,3)+path('M500 278L554 543 500 809 446 543Z',red)+path('M500 302L532 543 500 774Z','#780c19')+circle(500,536,65,'none',ivory,3)+star(500,539,30)+circle(500,946,11,ivory)
 // A fossil rendered as a logarithmic sequence of ribs.
 tile[11]=times(95,i=>{
  let k=Math.exp((i-95)*.028)
  return group(`translate(500 500) rotate(${i*7}) scale(${k})`,path('M-15 -480 Q-104 -350 -19 -218 Q-83 -356 -15 -480Z',ivory)+line('M-15 -480L48 -479 M-19 -218L10 -218',brass,5)+circle(-15,-478,5,ivory))
 })
 tile[12]=radial(16,i=>path('M500 428Q421 224 500 35Q579 224 500 428Z',ink,brass,3)+line('M500 58L500 339',ash,9)+star(500,218,34,i%2?red:ivory))+circle(500,500,69,ink,brass,4)+star(500,500,56)
 tile[13]=times(32,i=>group(`translate(${50+28*i} ${475+145*Math.sin(.16*i)+105*rng()}) rotate(${rng()*40-20}) scale(${.23+rng()*.7})`,path('M-55 -17Q-30 -25 0 5Q24 -22 52 -26Q21 -12 0 19Q-20 -7 -55 -17Z',ink)))
 tile[14]=times(20,i=>line('M'+(25+i*50)+' 360v'+(i%5?65:172),brass,i%5?5:9)+(i%5?'':star(25+i*50,605,32)))
 tile[15]=circle(500,500,495,'url(#blood)')+circle(500,500,217,'#fd4323')+circle(500,500,195,ink)+circle(500,500,275,'none',red,2)
 const gradient=(id,colors,radial=false)=>{
  const tag=radial?'radialGradient':'linearGradient'
  return '<'+tag+' id="'+id+'">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'" stop-opacity="'+(radial&&i===colors.length-1?0:1)+'"/>').join('')+'</'+tag+'>'
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="2560" viewBox="0 0 4000 4000"><defs>'+
  '<linearGradient id="veil" x2="0%" y2="100%"><stop stop-color="#fffadf"/><stop offset="0.35" stop-color="#dffffe"/><stop offset="1" stop-color="#a8e7ff" stop-opacity="0.05"/></linearGradient>'+
 gradient('basalt',['#030910','#19242e','#070d15','#080d14'])+gradient('robe',['#530e1d',red,'#ad1016','#4d0916'])+
 gradient('milk',['#ffe3a2','#fffad9','#fff6c1'])+gradient('bloom',['#fff5b9','#ffcb83','#ff9548'],true)+gradient('blood',['#ff4821','#cf251c','#b40415'],true)+gradient('aqua',['#bae9df','#427b85'],true)+
 '</defs>'+tile.map((v,i)=>group(`translate(${i%4*1000} ${Math.floor(i/4)*1000})`,v)).join('')+'</svg>'
}
