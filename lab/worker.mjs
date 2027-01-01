import {features,experiment} from './adapter.mjs'
let cache
self.onmessage=({data})=>{
  try{
    if(!cache) cache=features(...data.corpus)
    self.postMessage(experiment(cache,data.options))
  }catch(e){self.postMessage({error:e.message})}
}
