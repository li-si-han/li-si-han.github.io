import {network,unpack} from './infer.mjs'

export function inflate(data) {
  const bytes=unpack(data),pixels=new Uint8Array(784)
  let off=0
  for(let i=0;i<bytes.length;i++){
    if(bytes[i])pixels[off++]=bytes[i]
    else off+=bytes[++i]
  }
  if(off!==784)throw new Error('Invalid example length')
  return pixels
}

// Freeze the CNN once. Cache its last 400 features and ten base logits.
export function features(weights,examples,holdout){
  const net=network(weights)
  const embed=(id,label,pixels)=>{
    const {b,logits,rank}=net(Float32Array.from(pixels,x=>x/255))
    return {id,label,x:b,z:logits,before:rank[0]}
  }
  return {
    examples:examples.map(e=>embed(e.id,e.label,unpack(e.pixels))),
    holdout:holdout.map(([id,y,data])=>embed(id,y,inflate(data)))
  }
}

const vec=n=>new Float64Array(n)
const params=n=>({w:vec(n),grad:vec(n),m:vec(n),v:vec(n)})
function adam(p,lr,t){
  for(let i=0;i<p.w.length;i++){
    const g=p.grad[i]
    p.m[i]=.9*p.m[i]+.1*g
    p.v[i]=.999*p.v[i]+.001*g*g
    p.w[i]-=lr*(p.m[i]/(1-.9**t))/(Math.sqrt(p.v[i]/(1-.999**t))+1e-8)
    p.grad[i]=0
  }
}
export function experiment(data,{rank=2,rate=.01,steps=24,group='nine',replay=false}={}){
  const {examples,holdout}=data
  const trained=group==='nine'?examples.filter(e=>e.label===9&&e.before!==9):
    Array.from({length:10},(_,i)=>examples.find(e=>e.label===i&&e.before!==i))
  const train=replay?trained.concat(examples.filter(e=>e.before===e.label)):trained
  const A=params(400*rank),B=params(rank*10)
  let state=701
  // Initialize A from a repeatable uniform distribution; B starts at zero.
  for(let k=0;k<A.w.length;k++){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    A.w[k]=.1*(state/4294967296-.5)
  }
  // y = z + (x A) B. Here LoRA alpha = rank.
  const h=vec(rank),p=vec(10)
  function evalOne({x,z}){
    h.fill(0)
    for(let i=0;i<400;i++)if(x[i]) {
      for(let k=0;k<rank;k++) h[k]+=x[i]*A.w[i*rank+k]
    }
    p.set(z)
    for(let k=0;k<rank;k++)for(let j=0;j<10;j++)p[j]+=h[k]*B.w[k*10+j]
    const max=Math.max(...p)
    return p.indexOf(max)
  }
  function loss(example,back){
    const {x,label}=example
    evalOne(example)
    const max=Math.max(...p)
    let sum=0
    const offset=max-p[label]
    for(let j=0;j<10;j++){p[j]=Math.exp(p[j]-max);sum+=p[j]}
    if(back){
      for(let j=0;j<10;j++)p[j]=(p[j]/sum-Number(j===label))/train.length
      for(let k=0;k<rank;k++){
        let dh=0
        for(let j=0;j<10;j++){
          dh+=p[j]*B.w[k*10+j]
          B.grad[k*10+j]+=p[j]*h[k]
        }
        for(let i=0;i<400;i++)A.grad[i*rank+k]+=dh*x[i]
      }
    }
    return offset+Math.log(sum)
  }
  const trace=[]
  for(let t=0;t<=steps;t++){
    const viewed=trained.map(e=>evalOne(e))
    const check=holdout.map(e=>evalOne(e))
    const cost=train.reduce((s,e)=>s+loss(e,t<steps),0)/train.length
    trace.push({step:t,loss:cost,viewed,check,
      fixed:viewed.filter((pred,i)=>trained[i].label===pred).length,
      correct:check.filter((pred,i)=>holdout[i].label===pred).length})
    if(t<steps){adam(A,rate,t+1);adam(B,rate,t+1)}
  }
  return {ids:trained.map(e=>e.id),trace,
    adapter:{rank,shape:[400,10],alpha:rank,A:[...A.w],B:[...B.w]}}
}
