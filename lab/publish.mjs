// Build the illustration from one real example and verify exported inference.
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {network,unpack} from './infer.mjs'
import assert from 'node:assert/strict'

const json=name=>JSON.parse(read(new URL(name+'.json',import.meta.url)))
const nn=network(json('net')), rows=json('samples'), meta=json('report')
const toInput=s=>Float32Array.from(unpack(s.pixels),x=>x/255)
for (const row of rows) {
  const out=nn(toInput(row))
  assert.equal(out.rank[0],row.pred)
  assert.ok(Math.abs(out.probability[row.pred]-row.prob)<.00002)
}
const sample=rows.find(r=>r.label===8 && r.pred===8)
const x=toInput(sample), {a,b}=nn(x)
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="400" viewBox="0 0 720 400"><rect width="720" height="400" fill="#101f34"/>'
function map(tensor,n,d,c,left,top,pitch,color) {
  let max=0
  for(let i=c;i<tensor.length;i+=d)max=Math.max(max,tensor[i])
  const bins=Array(9).fill('')
  for(let i=0;i<n*n;i++){
    const intensity=Math.round(Math.sqrt(tensor[i*d+c]/max)*8)
    if(!intensity)continue
    bins[intensity]+='M'+(left+(i%n)*pitch)+' '+(top+Math.floor(i/n)*pitch)+'h'+pitch+'v'+pitch+'h-'+pitch+'z'
  }
  bins.forEach((path,i)=>{if(path)svg+='<path fill="'+color+'" fill-opacity="'+(i/8)+'" d="'+path+'"/>'})
}
map(x,28,1,0,16,70,9,'#f5f4ea')
for(let i=0;i<8;i++)map(a,13,8,i,287+(i%4)*84,110+Math.floor(i/4)*97,6,'#76dbff')
for(let i=0;i<16;i++)map(b,5,16,i,627+(i%2)*35,65+Math.floor(i/2)*34,6,'#ffb579')
svg+='<g font-family="monospace" fill="#e0e9f8" font-size="18"><text x="32" y="44">MNIST / #'+sample.id+'</text><text x="32" y="367">28 × 28</text><text x="282" y="367">13 × 13 × 8</text><text x="568" y="367">5 × 5 × 16</text></g></svg>'
const dest=new URL('../covers/digits.svg',import.meta.url)
if(process.argv.includes('--check'))assert.equal(read(dest,'utf8'),svg)
else write(dest,svg)
console.log('Verified all '+rows.length+' display samples and the cover.')
if(process.argv[2] && process.argv[2]!=='--check'){
  const x=read(process.argv[2]),y=read(process.argv[3])
  assert.equal(x.length,meta.test*784)
  assert.equal(y.length,meta.test)
  const matrix=Array.from({length:10},()=>Array(10).fill(0))
  for(let i=0;i<y.length;i++) {
    const input=Float32Array.from(x.subarray(i*784,i*784+784),v=>v/255)
    matrix[y[i]][nn(input).rank[0]]++
  }
  assert.deepEqual(matrix,meta.matrix)
  console.log('Confirmed the test confusion matrix, '+meta.correct+' of '+meta.test+'.')
}

const {features,experiment}=await import('./adapter.mjs')
const checks=json('holdout')
assert.equal(new Set([...rows.map(r=>r.id),...checks.map(c=>c[0])]).size,rows.length+200)
const corpus=features(json('net'),rows,checks)
const pair=[false,true].map(replay=>experiment(corpus,{replay,steps:32}).trace)
assert.deepEqual(pair[0][0].check,pair[1][0].check)
console.log('Adapter replay comparison',pair.map(tr=>[tr[0].correct,tr[32].correct,tr[32].fixed]))
const art=new URL('../covers/adapter.svg',import.meta.url)
let chart='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="400" viewBox="0 0 720 400"><rect width="720" height="400" fill="#112f39"/><g fill="#ebfffc" font-size="19" font-family="system-ui,sans-serif"><text x="32" y="49">LoRA  /  对照集识别正确数</text><text x="425" y="49" fill="#ffad74">只练 9</text><text x="531" y="49" fill="#72ebda">混入旧样本</text>'
for(let i=0;i<=4;i++){
  chart+='<path d="M82 '+(90+i*59)+'h600" stroke="#557079" stroke-dasharray="3 4"/><text x="26" y="'+(96+i*59)+'">'+(200-50*i)+'</text>'
  chart+='<text x="'+(82+i*150)+'" y="363" text-anchor="middle">'+(8*i)+'</text>'
}
for(const [i,tr] of pair.entries())chart+='<polyline fill="none" stroke-width="4" stroke="'+['#ffad74','#72ebda'][i]+'" points="'+tr.map(t=>[82+t.step*600/32,(326-t.correct*236/200).toFixed(2)].join(',')).join(' ')+'"/>'
chart+='</g></svg>'
if(process.argv.includes('--check'))assert.equal(read(art,'utf8'),chart)
else write(art,chart)
const spec = pair.map(series=>series.map(({step,loss,fixed,correct,check})=>({step,loss,fixed,correct,nines:check.filter(i=>i===9).length})))
const bundle=JSON.stringify({rank:2,lr:.01,seed:701,steps:32,plain:spec[0],replay:spec[1]})+'\n'
const benchmark=new URL('./comparison.json',import.meta.url)
if(process.argv.includes('--check')) {
  const old=json('comparison')
  for (const [key,arr] of [['plain',spec[0]],['replay',spec[1]]]){
    for(const row of arr){
      const record=old[key][row.step]
      assert.equal(row.correct,record.correct)
      assert.equal(row.fixed,record.fixed)
      assert.equal(row.nines,record.nines)
      assert.ok(Math.abs(row.loss-record.loss)<1e-7)
    }
  }
}else write(benchmark,bundle)
console.log(spec[0].filter(v=>[0,5,10,15,32].includes(v.step)),spec[1][32])
