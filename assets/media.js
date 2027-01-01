// Observe each card's actual bounds, never the 4x3 sheet outside its clipping area.
const sheets=(()=>{
 const requests=new Map(),waiting=new Set(),failed=new Set(),broken=new Set()
 const warning=$('.image-warning'),hero=$('.full-art'),small=$('.soft-art')
 let active=0,revision=0
 function notice(){
  for(const node of failed)if(node!==hero&&(!node.isConnected||node.closest('[hidden]')))failed.delete(node)
  warning.hidden=failed.size===0
 }
 // Decode once, then reuse the same bytes for all cover positions, including
 // browsers that re-request a URL when it moves from an Image to a CSS background.
 async function download(url){
  let src=url
  if(location.protocol!=='file:'&&typeof URL.createObjectURL==='function'){
   const timer=new AbortController()
   const timeout=setTimeout(()=>timer.abort(),15000)
   try{
    const res=await fetch(url,{signal:timer.signal})
    if(!res.ok)throw Error(url)
    src=URL.createObjectURL(await res.blob())
   }finally{clearTimeout(timeout)}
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
 function file(url){
  // One promise per sheet. Retry only clears failures, keeping decoded artwork.
  if(!requests.has(url))requests.set(url,download(url+(revision?'?retry='+revision:'')).catch(error=>{
   broken.add(url);throw error
  }))
  return requests.get(url)
 }
 function visible(node){
  if(!node.isConnected||node.closest('[hidden]'))return false
  const box=node.getBoundingClientRect()
  return box.height&&box.top<innerHeight+255&&box.bottom>=-255
 }
 async function fill(node){
  const {pack,back}=node.dataset
  const url='thumbs/'+pack+'.jpg'
  try{
   let src
   try{src=await file(url)}
   catch{
    src=await file(back)
    if(pack.startsWith('game-'))node.classList.add('single')
   }
   node.style.setProperty('--full','url("'+src+'")')
   node.classList.add('loaded')
   failed.delete(node)
  }catch{if(node.isConnected)failed.add(node)}
  finally{delete node.dataset.busy;active--;notice();pump()}
 }
 function pump(){
  for(const node of waiting){
   if(active>=5)return
   waiting.delete(node)
   if(!visible(node)||node.dataset.busy||node.classList.contains('loaded'))continue
   active++;node.dataset.busy='1'
   fill(node)
  }
 }
 const watch='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)waiting.add(target)
   else waiting.delete(target)
  }
  pump()
 },{rootMargin:'245px 0px'}):null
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
 // Keep the instant inline image visible until a full banner has decoded.
 const compact=hero.closest('picture')?.querySelector('source')
 const primary=hero.getAttribute('src'),mobile=compact?.srcset
 function banner(src,back,soft=false){
  failed.delete(hero);notice()
  small.hidden=!soft
  hero.hidden=true
  hero.dataset.main=src
  hero.dataset.back=back
  if(compact){
   if(src===primary)compact.srcset=mobile
   else compact.removeAttribute('srcset')
  }
  hero.src=src
 }
 hero.onload=()=>{hero.hidden=false;failed.delete(hero);notice()}
 hero.onerror=()=>{
  hero.hidden=true
  if(compact?.srcset){compact.removeAttribute('srcset');return}
  if(hero.getAttribute('src')!==hero.dataset.back)hero.src=hero.dataset.back
  else{failed.add(hero);notice()}
 }
 hero.dataset.main=hero.getAttribute('src')
 if(hero.complete){if(hero.naturalWidth)hero.onload();else hero.onerror()}
 function retry(){
  revision++
  for(const url of broken)requests.delete(url)
  broken.clear()
  if(failed.has(hero))banner(hero.dataset.main.split('?')[0]+'?retry='+revision,hero.dataset.back,!small.hidden)
  failed.clear()
  scan()
 }
 $('#retry-art').onclick=retry
 addEventListener('online',()=>{if(failed.size)retry()})
 // Boot the static first page even if a later enhancement cannot start.
 scan()
 return {scan,banner}
})()
