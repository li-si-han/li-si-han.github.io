import {network, unpack} from './infer.mjs'

const by = s => document.querySelector(s)
const pad = by('#pad'), pen = pad.getContext('2d',{willReadFrequently:true})
const scope = by('#signals'), screen = scope.getContext('2d')
const info = by('#source'), tip = by('.write-hint'), layers = [...document.querySelectorAll('[data-layer]')]
const clear = by('[data-clear]'), undo = by('[data-undo]'), demo = by('[data-example]')
const brush = 21
const px = document.createElement('canvas')
px.width = px.height = 20
const small = px.getContext('2d',{willReadFrequently:true})
const probs = Array.from({length:3}, () => {
  const row = document.createElement('div')
  row.innerHTML = '<b></b><span><i></i></span><small></small>'
  by('#ranking').appendChild(row)
  return row
})
let input, output, current, model, samples, next = 0, layer = 0
let pending, paintToken = 0, strokeId = null, lastPoint
const strokes = []
const fmt = n => n >= .99995 ? '>99.99%' : n < .00005 ? '<0.01%' : (100*n).toFixed(2)+'%'

function tile(data, size, count, index, x, y, side, tone) {
  let max = .00001
  for(let n=index;n<data.length;n+=count) max=Math.max(data[n],max)
  screen.fillStyle='#0b1b34'
  screen.fillRect(x,y,side,side)
  screen.fillStyle=tone
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){
    const k = (j*size+i)*count + index
    screen.globalAlpha = Math.sqrt(data[k]/max)
    const a=Math.round(side*i/size),b=Math.round(side*j/size)
    screen.fillRect(x+a,y+b,Math.round(side*(i+1)/size)-a,Math.round(side*(j+1)/size)-b)
  }
  screen.globalAlpha=1
}

// A perturbation test, not a generated explanation. Use a fixed target class
// and redistribute work over frames so a new stroke can cancel the old pass.
function occlude(ticket) {
  const target=output.rank[0], before=output.probability[target]
  const drops=[]
  const measure = () => {
    if(ticket !== paintToken) return
    const start=performance.now()
    do {
      const j=drops.length, x=(j%7)*4, y=Math.floor(j/7)*4
      const masked=input.slice()
      for(let r=0;r<4;r++) masked.fill(0,(y+r)*28+x,(y+r)*28+x+4)
      drops.push(before-model(masked).probability[target])
    } while(drops.length<49 && performance.now()-start < 9)
    if(drops.length<49){requestAnimationFrame(measure);return}
    const strongest = Math.max(0,...drops)
    for (let i=0;i<49;i++) {
      const x=i%7, y=Math.floor(i/7)
      const alpha=strongest>0?drops[i]/strongest:0
      screen.fillStyle='rgb(255 109 42 / '+(.07+.93*Math.max(0,alpha))+')'
      screen.fillRect(252+x*28,2+y*28,26,26)
    }
    by('#map-note').textContent='逐块遮挡 4 × 4 像素，橙色越亮，判为 '+target+' 的概率下降越多。最大降幅 '+(strongest*100).toFixed(2)+' 个百分点。'
  }
  tile(input,28,1,0,0,2,196,'#f7f9f9')
  by('#map-note').textContent='逐块遮挡，计算 49 次预测…'
  requestAnimationFrame(measure)
}
function inspect() {
  ++paintToken
  screen.clearRect(0,0,448,200)
  layers.forEach((b,i)=>b.setAttribute('aria-pressed',i===layer))
  const note=by('#map-note')
  if(!input || !output){ note.textContent='写下一个数字，观察滤波器的响应。';return }
  if(layer===0){
    for(let i=0;i<8;i++) tile(output.a,13,8,i,(i%4)*117,Math.floor(i/4)*106,94,'#77d5f9')
    note.textContent='8 张 13 × 13 的特征图。每张图单独归一化，越亮表示这个滤波器的响应越强。'
  }else if(layer===1){
    for(let i=0;i<16;i++) tile(output.b,5,16,i,(i%8)*57,Math.floor(i/8)*97+25,49,'#ffa06a')
    note.textContent='16 张 5 × 5 的特征图。第二层组合第一层的局部特征，铺平后得到 400 个数。'
  }else occlude(paintToken)
  scope.setAttribute('aria-label',layers[layer].textContent+'，说明见下方')
}

// Preserve aspect ratio, then translate the center of mass to the image center.
function prepare(){
  const ink=pen.getImageData(0,0,280,280).data
  let x0=280,y0=280,x1=-1,y1=-1
  for(let p=3;p<ink.length;p+=4){
    if(ink[p]<12)continue
    const x=(p>>2)%280, y=Math.floor((p>>2)/280)
    x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y)
  }
  const w=x1-x0+1,h=y1-y0+1
  if(Math.max(w,h)<brush+5)return null
  const scale=20/Math.max(w,h)
  small.clearRect(0,0,20,20)
  small.imageSmoothingQuality='high'
  small.drawImage(pad,x0,y0,w,h,(20-w*scale)/2,(20-h*scale)/2,w*scale,h*scale)
  const data=small.getImageData(0,0,20,20).data
  let s=0,cx=0,cy=0
  for(let i=0;i<400;i++){
    const v=data[4*i+3]
    s+=v;cx+=v*(i%20);cy+=v*Math.floor(i/20)
  }
  if(!s)return null
  const dx=Math.min(8,Math.max(0,Math.round(13.5-cx/s)))
  const dy=Math.min(8,Math.max(0,Math.round(13.5-cy/s)))
  const arr=new Float32Array(784)
  for(let i=0;i<400;i++)arr[(dy+Math.floor(i/20))*28+dx+i%20]=data[4*i+3]/255
  return arr
}
function display(arr) {
  input=arr
  tip.hidden=!!arr||strokes.length>0
  undo.disabled=strokes.length===0
  by('#ranking').hidden=!arr
  const pred=by('#prediction'), score=by('#confidence'), speed=by('#speed')
  if(!arr){
    output=null; pred.textContent='–';score.textContent='等待输入'
    info.textContent='单个数字 0–9';speed.textContent='本地计算 · 笔迹不上传'
  }else{
    const t=performance.now()
    output=model(input)
    const ms=performance.now()-t
    const first=output.rank[0]
    pred.textContent=first;score.textContent=fmt(output.probability[first])
    info.textContent=current?'#'+current.id+' · 标注 '+current.label:'你的手写输入'
    info.classList.toggle('mistake',!!current&&current.label!==first)
    probs.forEach((r,j)=>{
      const k=output.rank[j], v=output.probability[k]
      r.firstChild.textContent=k;r.lastChild.textContent=fmt(v)
      r.querySelector('i').style.width=(v*100)+'%'
    })
    speed.textContent='推理耗时 '+(ms<.1?'<0.1':ms.toFixed(1))+' ms'
  }
  inspect()
}
function reset(){
  cancelAnimationFrame(pending);pending=0;strokeId=null
  current=null;strokes.length=0
  pen.clearRect(0,0,280,280)
}
function useSample(row){
  reset()
  current=row
  const arr=Float32Array.from(unpack(row.pixels),v=>v/255)
  pen.fillStyle='#fbfaf3'
  for(let i=0;i<arr.length;i++){
    pen.globalAlpha=arr[i]
    pen.fillRect(i%28*10,Math.floor(i/28)*10,10,10)
  }
  pen.globalAlpha=1
  display(arr)
}
function stroke(a,b){
  pen.lineWidth=brush;pen.lineCap='round';pen.strokeStyle='#fbfaf3'
  pen.beginPath();pen.moveTo(a[0],a[1]);pen.lineTo(b[0],b[1]);pen.stroke()
}
function track(e){
  if(e.pointerId!==strokeId)return
  const box=pad.getBoundingClientRect()
  const pos=[(e.clientX-box.left)*280/box.width,(e.clientY-box.top)*280/box.height]
  strokes.at(-1).push(pos)
  stroke(lastPoint||pos,pos);lastPoint=pos
  if(!pending)pending=requestAnimationFrame(()=>{pending=0;display(prepare())})
}
function bind(){
  pad.onpointerdown=e=>{
    if(strokeId!==null||e.button!==0)return
    if(current)reset()
    strokeId=e.pointerId;lastPoint=null
    pad.setPointerCapture(strokeId)
    strokes.push([]);track(e)
  }
  pad.onpointermove=track
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(strokeId!==e.pointerId)return
    strokeId=null
    cancelAnimationFrame(pending);pending=0;display(prepare())
  }
  undo.onclick=()=>{
    strokes.pop()
    pen.clearRect(0,0,280,280)
    for(const line of strokes)line.forEach((p,i)=>stroke(line[i-1]||p,p))
    display(prepare())
  }
  clear.onclick=()=>{reset();display(null)}
  demo.onclick=()=>{
    const good=samples.filter(s=>s.label===s.pred)
    useSample(good[next++%good.length])
  }
  layers.forEach((b,i)=>b.onclick=()=>{layer=i;inspect()})
  const matrix=by('#matrix')
  if(!matrix)return
  function select(id,scroll=false){
    const row=samples.find(s=>s.id===id)
    if(!row)return
    useSample(row)
    matrix.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sample===id))
    by('#case-caption').textContent='测试 #'+id+'　·　标注 '+row.label+'，模型判断 '+row.pred+'，对应概率 '+fmt(output.probability[row.pred])+'。'
    if(scroll){
      updateQuery({sample:String(id)},'lab')
      by('#lab').scrollIntoView()
      clear.focus({preventScroll:true})
    }
  }
  matrix.querySelectorAll('button').forEach(b=>b.onclick=()=>select(+b.dataset.sample,true))
  by('#classic-error').onclick=()=>select(+by('#classic-error').dataset.sample,true)
  const id=new URLSearchParams(location.search).get('sample')
  if(id!==null)select(+id)
}
async function init(){
  const load=async file=>{
    const r=await fetch(new URL(file,import.meta.url))
    if(!r.ok)throw Error(r.status)
    return r.json()
  }
  const [weights,rows]=await Promise.all([load('net.json'),load('samples.json')])
  samples=rows;model=network(weights)
  useSample(samples.find(s=>s.label===8&&s.pred===8))
  next=2
  bind()
  by('#recognizer').dataset.ready='yes'
}
function launch(){
 init().catch(e=>{info.textContent='模型加载失败，请刷新重试';console.error(e)})
}
if(by('#hero')&&'IntersectionObserver' in window){
 const near=new IntersectionObserver(events=>{
   if(!events.some(entry=>entry.isIntersecting))return
   near.disconnect();launch()
 },{rootMargin:'90px'})
 near.observe(by('#recognizer'))
}else launch()
