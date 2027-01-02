// Observe the cards, but count and cache the files they share.
const sheets=(()=>{
 const requests=new Map(),waiting=new Set(),active=new Map(),failed=new Set(),broken=new Set()
 const warning=$('.image-warning'),hero=$('.full-art'),source=hero.closest('picture').querySelector('source')
 const primary=hero.getAttribute('src'),backup=hero.dataset.back
 const slow=navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType)
 const ahead=slow?180:Math.min(540,Math.round(innerHeight*.44))
 let revision=0,current=primary,modern=true
 function notice(){
  for(const node of failed)if(node!==hero&&(!node.isConnected||node.closest('[hidden]')))failed.delete(node)
  warning.hidden=failed.size===0
 }
 async function download(url,priority){
  let src=url
  if(location.protocol!=='file:'&&typeof URL.createObjectURL==='function'){
   let bytes
   if(window.firstSheets?.has(url)){
    bytes=await window.firstSheets.get(url)
    window.firstSheets.delete(url)
   }else{
    const timer=new AbortController()
    const timeout=setTimeout(()=>timer.abort(),15000)
    try{
     const res=await fetch(url,{priority,signal:timer.signal})
     if(res.ok)bytes=await res.blob()
    }finally{clearTimeout(timeout)}
   }
   if(!bytes)throw Error(url)
   src=URL.createObjectURL(bytes)
  }
  const img=new Image()
  try{
   await new Promise((resolve,reject)=>{
    img.onload=resolve
    img.onerror=()=>reject(Error(url))
    img.src=src
   })
   return src
  }catch(error){
   if(src!==url)URL.revokeObjectURL(src)
   throw error
  }
 }
 function file(url,priority){
  if(!requests.has(url))requests.set(url,download(url+(revision?'?retry='+revision:''),priority).catch(error=>{
   broken.add(url);throw error
  }))
  return requests.get(url)
 }
 async function fill(node,priority){
  const {pack,back}=node.dataset
  const url='thumbs/'+pack
  try{
   let src
   try{
    if(modern)src=await file(url+'.avif',priority).catch(()=>file(url+'.jpg',priority))
    else src=await file(url+'.jpg',priority)
   }catch{
    src=await file(back,priority)
    if(pack.startsWith('game-'))node.classList.add('single')
   }
   node.style.setProperty('--full','url("'+src+'")')
   node.classList.add('loaded')
   failed.delete(node)
  }catch{if(node.isConnected)failed.add(node)}
  finally{
   delete node.dataset.busy
   if(active.get(pack)>1)active.set(pack,active.get(pack)-1)
   else{active.delete(pack);notice();pump()}
  }
 }
 function pump(){
  const near=[],visible=[]
  for(const node of waiting){
   const box=node.getBoundingClientRect()
   if(!box.height||node.dataset.busy||node.classList.contains('loaded')||box.top>innerHeight+ahead||box.bottom<-ahead){
    waiting.delete(node);continue
   }
   if(box.top<innerHeight&&box.bottom>0)visible.push(node)
   else near.push(node)
  }
  for(const group of [visible,near])for(const node of group){
   const key=node.dataset.pack
   if(!active.has(key)&&active.size>=(slow?2:4))continue
   waiting.delete(node)
   active.set(key,(active.get(key)||0)+1)
   node.dataset.busy='1'
   fill(node,group===visible?'high':'low')
  }
 }
 const watch='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)waiting.add(target)
   else waiting.delete(target)
  }
  pump()
 },{rootMargin:ahead+'px 0px'}):null
 function scan(){
  watch?.disconnect();waiting.clear()
  for(const node of $$('.sheet:not(.loaded)')){
   if(!node.closest('[hidden]')){
    if(watch)watch.observe(node)
    else waiting.add(node)
   }
  }
  if(!watch)pump()
  notice()
 }
 if(!watch)addEventListener('scroll',scan,{passive:true})
 // Keep the decoded slide in place while the next full-size image loads.
 function banner(src=primary,back=backup){
  failed.delete(hero);notice()
  current=src
  hero.dataset.back=back
  hero.src=src
  source.media=src===primary?'all':'not all'
 }
 hero.onload=()=>{
  if(current===primary)modern=hero.currentSrc.startsWith('data:image/avif')||hero.currentSrc.endsWith('.avif')
  hero.hidden=false;failed.delete(hero);notice()
 }
 hero.onerror=()=>{
  if(source.media!=='not all'){
   source.media='not all'
   if(hero.currentSrc!==hero.src)return
  }
  if(hero.getAttribute('src')!==hero.dataset.back)hero.src=hero.dataset.back
  else{hero.hidden=true;failed.add(hero);notice()}
 }
 if(hero.complete){if(hero.naturalWidth)hero.onload();else hero.onerror()}
 function retry(){
  revision++
  for(const url of broken)requests.delete(url)
  broken.clear()
  if(failed.has(hero))banner(current.split('?')[0]+'?retry='+revision,hero.dataset.back)
  failed.clear()
  scan()
 }
 $('#retry-art').onclick=retry
 addEventListener('online',()=>{if(failed.size)retry()})
 scan()
 return {scan,banner}
})()
