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
 if(document.body.classList.contains('index')&&document.visibilityState==='visible'){
  (window.requestIdleCallback||window.setTimeout)(()=>warm('blog.html'))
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
let selectedHit=0,epoch=0
function show(rows){
 hits.replaceChildren()
 rows.forEach(([kind,title,url],i)=>{
  const a=document.createElement('a')
  a.href=url
  a.innerHTML='<small></small><span></span>↗'
  a.firstChild.textContent=kind
  a.children[1].textContent=title
  if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
  a.onclick=()=>terminal.close()
  if(i===0)a.className='active'
  hits.append(a)
 })
 selectedHit=0
 hits.scrollTop=0
 $('#cmd-status').textContent=rows.length?'':'没有匹配的结果，试试 RAG、泰坦或沙丘。'
}
async function find(){
 const id=++epoch
 const raw=cmd.value.trim(),q=raw.toLowerCase()
 if(!q){show(commands);return}
 const route=commands.find(r=>q.startsWith(r[3]+' '))
 if(route&&['movies','games','blog'].includes(route[3])){
  const arg=raw.slice(route[3].length+1)
  show([[route[0],'搜索 '+arg,route[2]+'?q='+encodeURIComponent(arg)]])
  return
 }
 const direct=commands.filter(r=>matches(r.join(' '),q))
 show(direct)
 $('#cmd-status').textContent='正在搜索…'
 const groups=await Promise.allSettled(['projects','articles','games','cinema','portfolio'].map(loadData))
 if(id!==epoch)return
 const [work,posts,games,cinema,portfolio]=groups.map(r=>r.value||[])
 const more=[]
 function add(kind,name,href,terms=''){
   if(!matches(name+' '+terms,q))return
   more.push([kind,name,href,normalize(name)===normalize(q)?0:normalize(name).includes(normalize(q))?1:2])
 }
 work.forEach(p=>add('项目',p.title,p.id+'.html',p.short+p.tags.join(' ')+p.intro))
 portfolio.forEach(p=>add(p.kind,p.title,'projects.html#'+p.id,[p.subject,p.type,p.summary,...p.notes].join(' ')))
 posts.forEach(a=>add('文章',a.headline,a.local?a.id+'.html':'https://sihanli.blog.csdn.net/article/details/'+a.id,a.title+' '+a.series+' '+a.tag+' '+a.intro))
 games.forEach(g=>{
   const alias=g.alias||''
   // For short abbreviations prefer whole aliases over fragments of other titles.
   const short=/^[a-z0-9]{1,3}$/i.test(q)
   const aliases=short?alias.split(' ').filter(w=>normalize(w)===q).join(' '):alias
   add('游戏',g.title,'games.html?game='+g.image,[g.category,aliases,...(g.tags||[])].join(' '))
 })
 cinema.forEach((rows,k)=>rows.forEach(([uid,title,y])=>add(k?'剧集':'电影',title+(y?' · '+y:''),'movies.html?q='+encodeURIComponent(title)+'&type='+(k?'tv':'movie')+'#collection')))
 show([...direct,...more.sort((a,b)=>a[3]-b[3])].slice(0,36))
 if(groups.some(g=>g.status==='rejected'))$('#cmd-status').textContent='部分目录暂未载入。'
}
cmd.oninput=find
cmd.onkeydown=e=>{
 if(e.isComposing)return
 if(e.key==='Enter'){
  e.preventDefault()
  if(cmd.value.trim()==='exit')terminal.close()
  else hits.children[selectedHit]?.click()
 }else if(['ArrowUp','ArrowDown'].includes(e.key)&&hits.children.length){
  e.preventDefault()
  hits.children[selectedHit].classList.remove('active')
  selectedHit=(selectedHit+(e.key==='ArrowUp'?-1:1)+hits.children.length)%hits.children.length
  const a=hits.children[selectedHit]
  a.classList.add('active')
  a.scrollIntoView({block:'nearest'})
  $('#cmd-status').textContent=a.children[1].textContent
 }
}
function openSearch(){
 if($('dialog[open]'))return
 terminal.showModal();cmd.value='';find();cmd.focus()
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
