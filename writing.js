const $=s=>document.querySelector(s)
const stories=$('#stories')
const articles=Array.from(stories.children)
const params=new URLSearchParams(location.search)
const search=$('input')
const topics=document.querySelectorAll('.topics button')
let category=Array.from(topics).find(b=>b.textContent===params.get('topic'))||topics[0]
let oldest=params.get('order')==='old'
let list=params.get('view')==='list'
search.value=params.get('q')||''
function render(){
 const words=search.value.toLowerCase().trim().split(/\s+/)
 const filtered=articles.filter(a=>(category===topics[0]||category.textContent===a.dataset.topic)&&words.every(w=>a.textContent.toLowerCase().includes(w)))
 topics.forEach(b=>b.setAttribute('aria-pressed',b===category))
 stories.classList.toggle('list',list)
 $('#layout').textContent=list?'▦　图文':'☰　列表'
 $('#layout').setAttribute('aria-pressed',list)
 $('#layout').setAttribute('aria-label',list?'切换图文视图':'切换列表视图')
 $('#order').textContent=oldest?'最早 ↑':'最新 ↓'
 stories.replaceChildren(...(oldest?filtered.reverse():filtered))
 $('#result').textContent=filtered.length?'共 '+filtered.length+' 篇文章':'没有匹配的文章，请换个关键词或切换到全部。'
 const url=new URL(location.href)
 for(const [k,v] of Object.entries({topic:category===topics[0]?'':category.textContent,q:search.value,order:oldest?'old':'',view:list?'list':''})){
  if(v)url.searchParams.set(k,v)
  else url.searchParams.delete(k)
 }
 history.replaceState(null,'',url)
}
topics.forEach(b=>b.onclick=()=>{category=b;render()})
search.oninput=render
$('#layout').onclick=()=>{list=!list;render()}
$('#order').onclick=()=>{oldest=!oldest;render()}

// Draw a different family of curves for each cover at its native resolution.
const palettes=[
 ['#d0e0ff','#1333d4','#61a0ff'],['#ffcca9','#cf3515','#ff955f'],
 ['#d0e6db','#005947','#69ad8d'],['#e7def8','#55179b','#cf8aff'],
 ['#ffe397','#a14a00','#fa9621'],['#101e35','#49dec2','#336ded'],
 ['#ffd9dc','#d82c5b','#ff9067']
]
function draw(c){
 const ctx=c.getContext('2d'),n=Number(c.dataset.art),w=c.width,h=c.height
 const [paper,ink,end]=palettes[n%palettes.length]
 const grad=ctx.createLinearGradient(0,0,w,h)
 grad.addColorStop(0,paper);grad.addColorStop(1,end)
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 ctx.translate(w*.5,h*.5)
 ctx.scale(h,h)
 ctx.rotate(n*.53-.35)
 ctx.lineWidth=.0019
 ctx.strokeStyle=ink
 const tau=Math.PI*2
 if(n%4===0){
  for(let i=0;i<186;i++){
   const v=i*tau/186
   ctx.beginPath()
   for(let j=0;j<=300;j++){
    const t=j*tau/300,r=.365+.138*Math.cos(v)+.086*Math.cos(3*t+v+n)
    const x=r*Math.cos(t),y=r*Math.sin(t),z=.16*Math.sin(v)+.165*Math.sin(3*t+n)
    ctx.lineTo(1.22*x,.76*y+.69*z)
   }
   ctx.stroke()
  }
 }else if(n%4===1){
  for(let i=0;i<110;i++){
   const a=i/110
   ctx.beginPath();ctx.ellipse(.7*a-.35,.16*Math.cos(a*tau),.32,.47,a*Math.PI,0,tau);ctx.stroke()
  }
 }else if(n%4===2){
  for(let i=-50;i<=50;i++){
   ctx.beginPath()
   for(let j=-120;j<=120;j++){
    const x=j/100
    ctx.lineTo(x,i*.009+.22*Math.sin(x*5+i*.041+n)+.1*Math.sin(x*9-i*.04))
   }
   ctx.stroke()
  }
 }else{
  for(let i=0;i<82;i++){
   const l=.12+i*.006
   ctx.rotate(.026);ctx.strokeRect(-l,-l,2*l,2*l)
  }
 }
}
const observer=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){draw(e.target);observer.unobserve(e.target)}
},{rootMargin:'240px'})
document.querySelectorAll('canvas').forEach(c=>observer.observe(c))
render()
if(search.value)$('.filters').scrollIntoView({block:'center'})
