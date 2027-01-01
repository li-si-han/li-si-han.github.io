import {unpack} from './infer.mjs'
import {inflate,features,experiment} from './adapter.mjs'
const el=id=>document.getElementById(id)
const slider=el('time'), play=el('play'), config=el('config'), state=el('state')
const reset=el('defaults'), saveRun=el('export-run'), saveNet=el('export-net')
const lr=el('lr'), r=el('rank-size'), group=el('set'), replay=el('replay')
const steps=32
let corpus, run, opts, worker, local, timer, hasWorkerData=false
const params=new URLSearchParams(location.search)
for(const [q,elem] of [['rank',r],['lr',lr],['group',group]]){
  if([...elem.options].some(o=>o.value===params.get(q)))elem.value=params.get(q)
}
replay.checked=params.get('replay')==='1'
if(params.has('step'))slider.value=params.get('step')

function image(bytes,label){
  const c=document.createElement('canvas')
  c.width=c.height=28;c.setAttribute('aria-label','手写 '+label)
  const pen=c.getContext('2d')
  pen.fillStyle='#e9f8ff'
  for(let i=0;i<784;i++)if(bytes[i]){
    pen.globalAlpha=bytes[i]/255;pen.fillRect(i%28,Math.floor(i/28),1,1)
  }
  return c
}
function graph(){
  const points=type=>run.trace.map((v,i)=>
    (42+548*i/steps)+','+(177-166*v[type]/(type==='correct'?corpus[2].length:run.ids.length))).join(' ')
  el('curve').innerHTML=[0,.25,.5,.75,1].map(v=>
    '<text x="0" y="'+(182-166*v)+'">'+(v*100)+'%</text><path stroke="currentColor" opacity=".15" d="M42 '+(177-166*v)+'h548"/>').join('')+
    '<polyline fill="none" stroke="var(--warm)" stroke-width="3.5" points="'+points('fixed')+'"/>'+
    '<polyline fill="none" stroke="var(--brand)" stroke-width="3.5" points="'+points('correct')+'"/>'+
    '<line id="cursor" stroke="currentColor" y1="8" y2="181" stroke-dasharray="4 4"/>'
}
function update(){
  const n=+slider.value, t=run.trace[n], base=run.trace[0]
  const x=42+548*n/steps
  el('cursor').setAttribute('x1',x);el('cursor').setAttribute('x2',x)
  el('step').textContent=n
  el('new-score').textContent=t.fixed+' / '+run.ids.length
  el('old-score').textContent=t.correct+' / '+corpus[2].length
  el('cost').textContent=t.loss<.0001?'<0.0001':t.loss.toFixed(4)
  const changed=t.check.map((p,i)=>i).filter(i=>t.check[i]!==base.check[i])
  const learned=changed.filter(i=>t.check[i]===corpus[2][i][1])
  const forgot=changed.filter(i=>base.check[i]===corpus[2][i][1])
  el('outcome').textContent=n===0?'训练尚未更新权重。向右拖动，观察两个集合的变化。':
    '对照集从答对 '+base.correct+' 张变为 '+t.correct+' 张。其中 '+learned.length+' 张由错变对，'+forgot.length+' 张由对变错。'
  el('changed').replaceChildren()
  el('differences').textContent=changed.length?
    '第 '+n+' 步，对照集有 '+changed.length+' 张预测发生变化。下方按样本顺序展示前 '+Math.min(8,changed.length)+' 张，箭头左边为原预测，右边为当前预测。':
    '这一步，对照集里的 200 张图片仍保持原来的预测。'
  for(const i of changed.slice(0,8)){
    const [id,y,d]=corpus[2][i], item=document.createElement('figure')
    item.innerHTML='<figcaption>标注 '+y+'<b>'+base.check[i]+' → '+t.check[i]+'</b></figcaption>'
    item.prepend(image(inflate(d),y))
    item.title='MNIST #'+id; item.dataset.result=t.check[i]===y?'right':base.check[i]===y?'wrong':'other'
    el('changed').append(item)
  }
  for(const [i,fig] of [...el('examples').children].entries()){
    const row=corpus[1].find(s=>s.id===run.ids[i])
    fig.querySelector('figcaption').textContent=row.pred+'→'+t.viewed[i]
  }
  if(!timer)updateQuery({rank:r.value==='2'?'':r.value,lr:lr.value==='0.01'?'':lr.value,
    group:group.value==='nine'?'':'mixed',replay:replay.checked?'1':'',step:n===steps?'':String(n)})
}
function busy(value){
  for (const control of [config,reset,slider,play,saveRun,saveNet])control.disabled=value
}
function showRun(data){
  if(data.error){fail();return}
  run=data
  state.textContent='已在本机训练 32 步'
  el('examples').replaceChildren()
  for(const id of run.ids){
    const row=corpus[1].find(s=>s.id===id)
    const f=document.createElement('figure')
    f.title='MNIST #'+id+' · 标注 '+row.label
    f.append(image(unpack(row.pixels),row.label),document.createElement('figcaption'))
    el('examples').append(f)
  }
  graph();update();busy(false)
}
function fail(){
  state.textContent='未能运行，请刷新重试。'
  el('outcome').textContent='模型或样本暂未载入。'
}
function fallback(){
  if(worker)worker.terminate()
  worker=null
  try{local ||= features(...corpus);showRun(experiment(local,opts))}catch{fail()}
}
function stop(){clearInterval(timer);timer=null;play.textContent='回放'}
function start(){
  stop();busy(true)
  opts={rank:+r.value,rate:+lr.value,steps,group:group.value,replay:replay.checked}
  state.textContent='本地训练中…'
  el('footprint').textContent='更新 '+410*opts.rank+' 个参数 · 冻结 6,154 个参数'
  if(!worker){requestAnimationFrame(fallback);return}
  worker.postMessage({corpus:hasWorkerData?null:corpus,options:opts})
  hasWorkerData=true
}
function download(value,name,mime){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([value],{type:mime}));a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
saveRun.onclick=()=>{
  const rows=run.trace.map(t=>[t.step,opts.group,opts.rank,opts.rate,+opts.replay,t.loss,t.fixed,run.ids.length,t.correct,corpus[2].length].join(','))
  download('step,group,rank,lr,replay,loss,fixed,targets,correct,check_size\n'+rows.join('\n'),'mnist-lora.csv','text/csv')
}
saveNet.onclick=()=>download(JSON.stringify({base:'lab/net.json',options:opts,...run.adapter}),'mnist-adapter.json','application/json')
config.onchange=start
reset.onclick=()=>{r.value=2;lr.value='0.01';group.value='nine';replay.checked=false;slider.value=steps;start()}
slider.oninput=()=>{stop();update()}
play.onclick=()=>{
  if(timer){stop();update();return}
  if(+slider.value===steps)slider.value=0
  timer=setInterval(()=>{
    slider.value=Number(slider.value)+1
    if(+slider.value===steps)stop()
    update()
  },160)
  play.textContent='暂停';update()
}
async function boot(){
  busy(true)
  corpus=await Promise.all(['net','samples','holdout'].map(async name=>{
    const r=await fetch(new URL(name+'.json',import.meta.url))
    if(!r.ok)throw Error(r.status)
    return r.json()
  }))
  try{
    worker=new Worker(new URL('worker.mjs',import.meta.url),{type:'module'})
    worker.onmessage=msg=>showRun(msg.data)
    worker.onerror=fallback
  }catch{worker=null}
  start()
}
boot().catch(fail)
