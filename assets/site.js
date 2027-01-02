const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s：:/·，。]/g,'')
const matches = (text,q) => q.trim().split(/\s+/).every(w=>normalize(text).includes(normalize(w)))
const dataCache = new Map()
function loadData(file) {
 const embedded=document.getElementById('data-'+file)
 if(embedded&&!dataCache.has(file)) dataCache.set(file,Promise.resolve(JSON.parse(embedded.textContent)))
 if(!dataCache.has(file)) dataCache.set(file,fetch('content/'+file+'.json').then(r=>{
   if(!r.ok) throw new Error(file)
   return r.json()
 }).catch(err=>{dataCache.delete(file);throw err}))
 return dataCache.get(file)
}
function updateQuery(values,hash) {
 const url=new URL(location.href)
 for(const [k,v] of Object.entries(values)){
   if(v)url.searchParams.set(k,v)
   else url.searchParams.delete(k)
 }
 if(hash!==undefined)url.hash=hash
 history.replaceState(null,'',url)
}
// The masthead sticks to the viewport. Target the document origin instead.
$('.back').addEventListener('click',event=>{
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
 event.preventDefault()
 document.body.focus({preventScroll:true})
 window.scrollTo({top:0,left:0,behavior:'instant'})
 if(location.hash)updateQuery({},'')
})
const jumpTop=$('.wall-top')
jumpTop.onclick=e=>{e.preventDefault();$('.back').click()}
function floatTop(){
 const hide=scrollY<innerHeight*1.25||scrollY+innerHeight>=document.documentElement.scrollHeight-100
 if(jumpTop.hidden!==hide)jumpTop.hidden=hide
}
addEventListener('scroll',floatTop,{passive:true})
addEventListener('pageshow',floatTop)
// Fetch the destination on intent, without downloading every section on entry.
if(!navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType)){
 const hints=new Set()
 function warm(url){
  if(hints.has(url)||url===location.pathname.split('/').pop())return
  const hint=document.createElement('link')
  hint.rel='prefetch';hint.as='document';hint.href=url
  document.head.append(hint);hints.add(url)
 }
 for(const a of $$('.bar nav a,.launch a')){
  const url=a.getAttribute('href')
  if(!url.endsWith('.html'))continue
  for(const type of ['pointerenter','focus','touchstart'])a.addEventListener(type,()=>warm(url),{once:true,passive:true})
 }
 if(document.body.classList.contains('index')&&document.visibilityState==='visible'&&matchMedia('(hover:hover)').matches){
  window.addEventListener('load',()=>{
   const idle=window.requestIdleCallback||window.setTimeout
   idle(()=>warm('blog.html'))
  },{once:true})
 }
}
function downloadError(target) {
 target.textContent='暂时无法载入，请刷新重试。'
}
// A supported format can still fail over a bad connection. Let the picture
// select its WebP fallback, even when the failure preceded the deferred script.
for(const img of $$('.panorama img,.mast-photo img')){
 function useBackup(){
  for(const source of img.closest('picture').querySelectorAll('source[type="image/avif"]'))source.remove()
 }
 img.addEventListener('error',useBackup,{once:true})
 if(img.complete&&!img.naturalWidth)useBackup()
}
function theme(night) {
 document.documentElement.dataset.theme=night?'night':'day'
 document.querySelector('meta[name=theme-color]').content=night?'#0b1523':'#f6f6ef'
 $('.theme').setAttribute('aria-label',night?'切换到日间模式':'切换到夜间模式')
 if($('.panorama')){
   const img=$('.panorama img')
   for(const source of $$('.panorama source')){
    // The night scene is available in WebP only.
    if(!source.dataset.day)source.dataset.day=source.srcset
    if(night)source.removeAttribute('srcset')
    else if(!source.hasAttribute('srcset'))source.srcset=source.dataset.day
   }
   const url=night?'public/skyline.webp':'assets/rooftop.webp'
   if(img.getAttribute('src')!==url)img.src=url
   img.alt=night?'城市夜景插画':'江边天台上，戴眼镜的青年和橘猫坐在电脑旁'
   $('.scene-switch span').textContent=night?'切换日景':'切换夜景'
   $('.scene-switch').setAttribute('aria-label',night?'切换日景':'切换夜景')
 }
}
function toggleTheme(){
 const night=document.documentElement.dataset.theme!=='night'
 theme(night)
 try{localStorage.setItem('sihan.theme',night?'night':'day')}catch{}
}
theme(document.documentElement.dataset.theme==='night')
$$('.scene-switch,.theme').forEach(b=>b.onclick=toggleTheme)
window.addEventListener('pageshow',e=>{
 if(e.persisted){try{theme(localStorage.getItem('sihan.theme')==='night')}catch{}}
})
$$('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.addEventListener('click',e=>{
  if(e.target!==d)return
  const r=d.getBoundingClientRect()
  if(e.x<r.left||e.x>r.right||e.y<r.top||e.y>r.bottom)d.close()
 })
})

// Only load the cross-site index on demand. No search terms leave this page.
const commands=[
 ['主页','李思涵 · Sihan Li','./','home'],
 ['博客','技术博客','blog.html','blog'],
 ['项目','项目与竞赛','projects.html','projects'],
 ['实验','手写数字实验室 · CNN','digits.html','digits'],
 ['实验','LoRA 低秩微调与遗忘','adapt.html','lora'],
 ['电影','电影放映室','movies.html','movies'],
 ['游戏','游戏墙','games.html','games'],
 ['关于','关于我','./#about','about']
]
const terminal=$('#terminal'),cmd=$('#command'),hits=$('#hits')
const kinds=$$('#search-groups button'),moreHits=$('#more-hits'),cmdStatus=$('#cmd-status')
let selectedHit=0,epoch=0,searchKind='',catalogRequest,resultsList=[]
function searchCatalog(){
 if(!catalogRequest)catalogRequest=fetch('content/search.json?v='+terminal.dataset.index)
  .then(r=>{if(!r.ok)throw Error();return r.json()})
  .then(({tech,games,cinema})=>{
    const rows=[]
    function add(group,[kind,title,url,terms='',year=''],alias=''){
     rows.push({group,entry:[kind,title,url,year],name:normalize(title),
      year:String(year),text:normalize([kind,title,terms].join('|')),alias:normalize(alias),words:alias.split(' ').map(normalize)})
    }
    tech.forEach(row=>add('tech',row))
    games.forEach(([name,id,alias,terms,y])=>add('games',['游戏',name,'games.html?game='+id,terms,y],alias))
    cinema.forEach((pool,k)=>pool.forEach(([id,name,y])=>{
     add('cinema',[k?'剧集':'电影',name,'movies.html?subject='+id+'#collection','',y||''])
    }))
    return rows
  }).catch(()=>{catalogRequest=null;return null})
 return catalogRequest
}
function appendHits(){
 const start=hits.childElementCount
 for(const [kind,title,url,meta] of resultsList.slice(start,start+30)){
  const a=document.createElement('a')
  a.href=url
  a.innerHTML='<small></small><span></span><small></small>'
  a.firstChild.textContent=kind
  a.children[1].textContent=title
  a.lastChild.textContent=meta||'→'
  if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer';a.lastChild.textContent+=' ↗'}
  a.onclick=()=>terminal.close()
  hits.append(a)
 }
 moreHits.hidden=hits.childElementCount>=resultsList.length
}
function highlightHit(i){
 hits.children[selectedHit]?.classList.remove('active')
 selectedHit=i
 const a=hits.children[i]
 if(!a)return
 a.classList.add('active')
 a.scrollIntoView({block:'nearest'})
 cmdStatus.textContent=(i+1)+' / '+resultsList.length+'　'+a.innerText.replace(/\n/g,' ')
}
moreHits.onclick=()=>{
 const next=hits.childElementCount
 appendHits()
 cmd.focus({preventScroll:true})
 highlightHit(next)
}
function show(rows,message=''){
 resultsList=rows
 hits.replaceChildren()
 selectedHit=0
 appendHits()
 hits.firstElementChild?.classList.add('active')
 hits.scrollTop=0
 cmdStatus.textContent=message||(rows.length?'共 '+rows.length+' 项':'没有匹配的结果，试试 RAG、泰坦或沙丘。')
}
async function find(){
 const id=++epoch
 const raw=cmd.value.trim(),q=raw.toLowerCase()
 kinds.forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===searchKind))
 const quick=commands.map(r=>r.slice(0,3))
 if(!q&&!searchKind){show(quick,'输入标题、关键词或年份，也可以选择分类浏览。');return}
 const route=commands.find(r=>q.startsWith(r[3]+' '))
 if(!searchKind&&route&&['movies','games','blog'].includes(route[3])){
  const arg=raw.slice(route[3].length+1)
  show([[route[0],'搜索 '+arg,route[2]+'?q='+encodeURIComponent(arg)]])
  return
 }
 const direct=searchKind?[]:quick.filter((r,i)=>matches(r.join(' ')+' '+commands[i][3],q))
 show([],'正在搜索…')
 const catalog=await searchCatalog()
 if(id!==epoch)return
 if(!catalog){show(direct.length?direct:quick,'目录加载失败，重新输入即可重试。');return}
 const terms=q.split(/\s+/).map(w=>normalize(w).replace(/^(\d{4})年$/,'$1'))
 const key=terms.join('')
 const found=[]
 for(const r of catalog){
  if(searchKind&&searchKind!==r.group)continue
  if(!terms.every(w=>r.text.includes(w)||(/^\d{4}$/.test(w)&&r.year.includes(w))||(/^[a-z0-9]{1,3}$/.test(w)?r.words.includes(w):r.alias.includes(w))))continue
  const rank=!key?0:r.name===key||r.words.includes(key)?0:r.name.includes(key)||r.alias.includes(key)?1:2
  found.push({rank,entry:r.entry})
 }
 show([...direct,...found.sort((a,b)=>a.rank-b.rank).map(r=>r.entry)])
}
kinds.forEach(b=>b.onclick=()=>{
 searchKind=b.dataset.kind
 find()
 cmd.focus({preventScroll:true})
})
cmd.oninput=find
cmd.onkeydown=e=>{
 if(e.isComposing)return
 if(e.key==='Escape'){e.preventDefault();terminal.close();return}
 if(e.key==='Enter'){
  e.preventDefault()
  if(cmd.value.trim()==='exit')terminal.close()
  else hits.children[selectedHit]?.click()
 }else if(['ArrowUp','ArrowDown'].includes(e.key)&&hits.children.length){
  e.preventDefault()
  if(e.key==='ArrowDown'&&selectedHit===hits.childElementCount-1&&!moreHits.hidden)appendHits()
  highlightHit((selectedHit+(e.key==='ArrowUp'?-1:1)+hits.childElementCount)%hits.childElementCount)
 }
}
function openSearch(){
 if($('dialog[open]'))return
 terminal.showModal();cmd.value='';searchKind='';find();cmd.focus();searchCatalog()
}
$('#openTerminal').onclick=openSearch
if($('#find'))$('#find').onclick=openSearch
$('.search-key kbd').textContent=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'
$('#openTerminal').setAttribute('aria-label','搜索 '+$('.search-key kbd').textContent+' · 全站搜索和命令')
document.addEventListener('keydown',e=>{
 if(e.isComposing||$('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
 if((e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))||(!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==='/'||e.key==='\u0060'))){
  e.preventDefault();openSearch()
 }
})

// In-page links follow the part of the directory that the visitor is reading.
const jumpLinks=$$('.section-tabs a[href^="#"]')
if(jumpLinks.length){
 const sections=jumpLinks.map(a=>document.getElementById(a.hash.slice(1)))
 let active=0,scheduled=false
 function markSection(){
  scheduled=false
  const edge=$('.top').getBoundingClientRect().bottom+34
  const index=Math.max(0,sections.findLastIndex(el=>el&&el.getBoundingClientRect().top<=edge))
  if(index===active)return
  jumpLinks[active].removeAttribute('aria-current')
  jumpLinks[index].setAttribute('aria-current','location')
  active=index
 }
 function schedule(){
  if(!scheduled){scheduled=true;requestAnimationFrame(markSection)}
 }
 for(const event of ['scroll','resize','pageshow'])addEventListener(event,schedule,{passive:true})
 schedule()
}
