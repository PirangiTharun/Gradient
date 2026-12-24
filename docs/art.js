// A continuous surface sampled in depth order so back-facing slopes disappear.
function landscape(){
  const canvas=document.querySelector('#terrain')
  if(!canvas)return
  const c=canvas.getContext('2d'),dark=document.documentElement.classList.contains('dark')
  const W=760,H=350,r=2.5
  canvas.width=W*r
  canvas.height=H*r
  c.scale(r,r)
  const blue=dark?'116,166,255':'38,97,255'
  const color=a=>'rgba('+blue+','+a+')'
  function circle(x,y,size,fill){
    c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fillStyle=fill;c.fill()
  }
  function cross(x,y,s){
    c.beginPath();c.moveTo(x-s,y);c.lineTo(x+s,y);c.moveTo(x,y-s);c.lineTo(x,y+s)
    c.strokeStyle=color(.48);c.lineWidth=1.15;c.stroke()
  }
  for(let a=8;a<W;a+=22)for(let b=14;b<H;b+=22)circle(a,b,.85,color(.19))
  const gaussian=(x,z,a,b,rx,rz)=>Math.exp(-(((x-a)/rx)**2+((z-b)/rz)**2))
  function point(i,j){
    const z=j/55,u=i*6.35,x=u+z*163
    const v=209*gaussian(u,z,383,.42,123,.258)
           +92*gaussian(u,z,103,.51,97,.28)
           +103*gaussian(u,z,640,.39,138,.26)
           +103*gaussian(u,z,451,.9,132,.215)
           +29*Math.sin(u/66-z*7+2)*Math.sin(Math.PI*z)
    return [x,144+z*200-v+.023*(u-450),v]
  }
  let last
  for(let j=-5;j<65;j++){
    const line=Array.from({length:165},(_,i)=>point(i-34,j))
    if(last){
      c.beginPath()
      last.forEach(([x,y])=>c.lineTo(x,y))
      for(let i=line.length-1;i>=0;i--)c.lineTo(line[i][0],line[i][1])
      c.closePath()
      const shine=Math.min(1,Math.max(0,.5-.5*Math.cos((j-15)/6)))
      c.fillStyle=dark?'rgb(22,'+(36+shine*13)+','+(71+shine*38)+')':'rgb('+(212+shine*30)+','+(228+shine*17)+',255)'
      c.fill()
      c.beginPath()
      line.forEach(([x,y])=>c.lineTo(x,y))
      for(let i=0;i<line.length;i++){
        c.moveTo(line[i][0],line[i][1]);c.lineTo(last[i][0],last[i][1])
      }
      c.lineWidth=.93
      c.strokeStyle=color(j<4?.39:.81)
      c.stroke()
      line.forEach(([x,y,h],i)=>{if((i+j*3)%5===0 && j%3===0)circle(x,y,1.1,color(.85))})
    }
    last=line
  }
  c.globalCompositeOperation='destination-in'
  const faded=(x,y,stops)=>{
    let g=c.createLinearGradient(0,0,x,y);stops.forEach(([k,a])=>g.addColorStop(k,'rgba(0,0,0,'+a+')'));c.fillStyle=g;c.fillRect(0,0,W,H)
  }
  faded(W,0,[[0,0],[.11,.06],[.29,.77],[.48,1],[1,1]])
  faded(0,H,[[0,.75],[.28,1],[.73,1],[1,.18]])
  c.globalCompositeOperation='source-over'
  ;[[197,76,4],[365,43,3],[570,82,5],[699,51,3],[316,274,4],[665,293,4],[103,227,3]].forEach(p=>cross(...p))
  for(const [i,j,d] of [[16,26,61],[46,31,82],[61,23,22],[70,48,68],[94,23,66]]){
    const [x,y]=point(i,j)
    c.setLineDash([2,3]);c.strokeStyle=color(.68);c.lineWidth=1
    c.beginPath();c.moveTo(x,y);c.lineTo(x,y-d);c.stroke();c.setLineDash([])
    circle(x,y,5,'#fff');circle(x,y,3.3,'#2559ff')
    circle(x,y-d,2.5,color(.82))
  }
}

function neuralArt(){
 const layers=[3,4,4,2], pts=layers.map((n,i)=>Array.from({length:n},(_,k)=>[63+i*70,62+(k-(n-1)/2)*29]))
 return `<svg viewBox="0 0 336 124" fill="none" class="network" aria-hidden="true">
 ${pts.map((row,i)=>row.map(([x,y],j)=>pts[i+1]?.map(([a,b],k)=>`<path d="M${x} ${y}L${a} ${b}" stroke="currentColor" opacity="${(k+j)%3===0?.64:.3}" stroke-width="1.2"/>`).join('')).join('')).join('')}
 ${pts.flat().map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="6" fill="${[1,3,5,8,11].includes(i)?'var(--blue)':'var(--surface)'}" stroke="currentColor" stroke-width="1.7"/>`).join('')}</svg>`
}
