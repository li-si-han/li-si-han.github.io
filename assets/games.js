async function gameWall(){
 const games=await loadData('games')
 const byId=new Map(games.map(g=>[String(g.image),g]))
 const picks=games.filter(g=>g.featured),regulars=games.filter(g=>g.regular)
 const tiles=$$('.tile'),tabs=$$('.switches button'),query=$('#search'),genre=$('#genre')
 const wall=$('#collection'),grid=$('.game-grid'),view=$('#layout'),modal=$('#game-view')
 const art=new Map(tiles.map(t=>[+t.dataset.id,t.querySelector('.sheet')]))
 const entry=el=>byId.get(el.dataset.id)
 let current=0,group='',list=false,filtered=[],pool=[],active=0,lastRandom=-1
 const wrap=(n,length)=>(n%length+length)%length
 // Swipe horizontally; leave vertical scrolling and pinch gestures to the browser.
 function swipe(area,rotate){
  let start
  area.addEventListener('touchstart',e=>{
   start=e.touches.length===1&&!e.target.closest('a,button')?e.touches[0]:null
  },{passive:true})
  area.addEventListener('touchend',e=>{
   if(!start||e.touches.length)return
   const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY
   start=null
   if(Math.abs(x)>48&&Math.abs(x)>Math.abs(y)*1.6)rotate(x<0?1:-1)
  },{passive:true})
  area.addEventListener('touchcancel',()=>{start=null})
 }
 const choices=$$('.featured-choice')
 function selectFeature(i){
  const index=wrap(i,picks.length)
  if(index===current)return
  current=index
  const g=picks[index]
  const title=$('.feature-text h1')
  title.textContent=g.title
  if(g.best&&g.title.endsWith('2')){
   title.textContent=g.title.slice(0,-1)
   const n=document.createElement('em');n.textContent='2';title.append(n)
  }
  $('#arcade').dataset.slide=index
  $('#honor').textContent=g.best?'个人最佳':g.regular?'常玩神作':'个人精选'
  $('#edition').textContent=g.en
  const year=$('#feature-year')
  year.dateTime=year.textContent=String(g.featuredYear||g.year)
  $('#feature-note').textContent=g.note
  $('.hero-detail').href=permalink(g)
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',index===j))
  if(index)sheets.banner(g.featured,'public/'+g.image+'.jpg')
  else sheets.banner()
 }
 const warmed=new Set()
 function onIntent(element,src){
  if(navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType))return
  function warm(){
   const url=src()
   if(!url||warmed.has(url))return
   warmed.add(url)
   const img=new Image()
   img.fetchPriority='low'
   img.onerror=()=>warmed.delete(url)
   img.src=url
  }
  for(const type of ['pointerenter','focus','touchstart'])element.addEventListener(type,warm,{passive:true})
 }
 choices.forEach((b,i)=>{
  b.onclick=()=>selectFeature(i)
  if(i)onIntent(b,()=>picks[i].featured)
 })
 $$('.turn').forEach((b,i)=>b.onclick=()=>selectFeature(current+(i?1:-1)))
 $('.carousel').onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  selectFeature(current+(e.key==='ArrowRight'?1:-1))
  choices[current].focus({preventScroll:true})
 }
 swipe($('#arcade'),dir=>selectFeature(current+dir))

 const strip=$('.frequent-list'),arrows=$$('.rail-nav button')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function bounds(){
  arrows[0].disabled=strip.scrollLeft<2
  arrows[1].disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2
 }
 arrows.forEach((b,i)=>b.onclick=()=>{
  const step=strip.children[1].offsetLeft-strip.children[0].offsetLeft
  strip.scrollBy({left:(i?1:-1)*step*Math.max(1,Math.floor(strip.clientWidth/step)),behavior:motion.matches?'instant':'smooth'})
 })
 strip.addEventListener('scroll',bounds,{passive:true})
 addEventListener('resize',bounds)
 bounds()

 // An exact short alias (OW, MC, FH5…) wins over substrings in other English names.
 const clean=s=>normalize(s).replace(/[-!！,.\u2013\u2014]/g,'')
 function releases(g){
  if(g.year==null)return []
  return g.otherRelease?[g,g.otherRelease]:[g]
 }
 const terms=games.map(g=>({
  g,words:[g.title,...g.alias.split(' '),...g.tags,g.category].map(clean),
  years:releases(g).flatMap(r=>[String(r.year),r.year+'年']),
  text:clean([g.title,g.alias,g.category,...g.tags,g.year==null?'传统棋类':'',
    ...releases(g).map(r=>r.edition||'')].join('|'))
 }))
 function matchingGames(){
  const words=query.value.trim().split(/\s+/).map(clean).filter(Boolean)
  const strict=words.map(w=>/^[a-z0-9]{1,3}$/.test(w)&&terms.some(r=>r.words.includes(w)))
  // Short numbers still match game titles without matching part of every date.
  return new Set(terms.filter(r=>words.every((w,i)=>strict[i]?r.words.includes(w):r.years.includes(w)||r.text.includes(w))).map(r=>r.g))
 }
 const releaseOrder=$('#release-order')
 let ordered=tiles
 function filtersFromURL(){
  const params=new URLSearchParams(location.search)
  group=tabs.find(b=>b.dataset.group===params.get('group'))?.dataset.group||''
  list=params.get('view')==='list'
  releaseOrder.value=['old','new'].includes(params.get('sort'))?params.get('sort'):''
  query.value=params.get('q')||''
  genre.value=params.get('genre')||''
  if(genre.selectedIndex<0)genre.selectedIndex=0
 }
 function render(sync=true){
  const found=matchingGames()
  const sort=releaseOrder.value
  if(sort!==(grid.dataset.sort||'')){
   const direction=sort==='old'?1:-1
   const rank=t=>entry(t).year==null?Infinity:entry(t).year*direction
   ordered=sort?[...tiles].sort((a,b)=>rank(a)-rank(b)):tiles
   grid.replaceChildren(...ordered)
   grid.dataset.sort=sort
  }
  tabs.forEach(t=>t.setAttribute('aria-pressed',group===t.dataset.group))
  filtered=[]
  for(const t of ordered){
   const g=entry(t)
   const belongs=!group||(group==='神作'&&g.featured)||(group==='常玩'&&g.regular)||(group==='童年'&&g.category==='童年')
   t.hidden=!(belongs&&found.has(g)&&(!genre.value||genre.value===g.category))
   if(!t.hidden)filtered.push(g)
  }
  grid.classList.toggle('list-view',list)
  view.setAttribute('aria-pressed',list)
  view.title=list?'切换到网格视图':'切换到列表视图'
  view.setAttribute('aria-label',view.title)
  const narrowed=!!(query.value||group||genre.value)
  $('#count').textContent=!filtered.length?'没有匹配的游戏':narrowed?'找到 '+filtered.length+' 款游戏':''
  $('#no-games').hidden=!!filtered.length
  $('#reset').hidden=!narrowed&&!sort
  $('#shuffle').disabled=!filtered.length
  if(sync)updateQuery({sort,group,q:query.value,genre:genre.value,view:list?'list':'',game:''})
  sheets.scan()
 }
 function apply(){
  const deep=wall.getBoundingClientRect().top<0
  render()
  if(deep)wall.scrollIntoView()
 }
 tabs.forEach(b=>b.onclick=()=>{group=b.dataset.group;apply()})
 query.oninput=genre.onchange=releaseOrder.onchange=apply
 view.onclick=()=>{list=!list;apply()}
 function filterTag(tag){
  group='';genre.value='';query.value=tag
  render()
  wall.scrollIntoView()
  if(tag)ordered.find(t=>!t.hidden)?.focus({preventScroll:true})
  else query.focus({preventScroll:true})
 }
 $('#reset').onclick=()=>{releaseOrder.value='';filterTag('')}
 $$('#no-games button').forEach(b=>b.onclick=()=>filterTag(b.textContent))
 // Each game has a stable URL. Stepping through a selection creates only one Back stop.
 function permalink(g){
  const url=new URL(location.href)
  url.search='';url.hash='';url.searchParams.set('game',g.image)
  return url.href
 }
 function updateGameURL(g,push){
  const url=new URL(location.href)
  url.searchParams.set('game',g.image)
  url.hash=''
  if(push)history.pushState({gameView:true},'',url)
  else history.replaceState(history.state,'',url)
 }
 function picture(g){
  const img=$('.game-shot img'),backup=art.get(g.image).cloneNode(true)
  delete backup.dataset.busy
  $('#game-preview').replaceChildren(backup)
  img.hidden=true
  img.onload=()=>{img.hidden=false}
  img.onerror=()=>{img.hidden=true}
  img.fetchPriority='high'
  img.src='public/'+g.image+'.jpg'
  sheets.scan()
 }
 function draw(i){
  active=wrap(i,pool.length)
  const g=pool[active]
  $('#game-title').textContent=g.title
  const dates=$('#game-releases')
  dates.replaceChildren(...releases(g).map(r=>{
   const b=document.createElement('button')
   b.textContent=(r.edition||'首发')+' · '+r.year+' 年'
   b.title='查看 '+r.year+' 年的游戏'
   b.setAttribute('aria-label',b.textContent+'，查看同年游戏')
   b.onclick=()=>{modal.close();filterTag(String(r.year))}
   return b
  }))
  if(g.year==null)dates.textContent='传统棋类 · 无统一发行年份'
  $('#game-note').textContent=g.note
  $('#game-type').textContent=[g.category,g.best?'个人最佳':g.featured?'神作':'',g.regular?'常玩':''].filter(Boolean).join('　/　')
  $('#game-tags').replaceChildren(...g.tags.map(tag=>{
   const b=document.createElement('button')
   b.textContent=tag;b.setAttribute('aria-label',tag+'，筛选游戏')
   b.onclick=()=>{
    // This link replaces the open detail with matching games.
    modal.close()
    filterTag(tag)
   }
   return b
  }))
  $('#counter').textContent=(active+1)+' / '+pool.length
  $('#prev').disabled=$('#next').disabled=pool.length<2
  $('#share-game span').textContent='复制链接';$('#share-status').textContent=''
  picture(g)
  modal.scrollTop=0
 }
 function open(g,items,push=true){
  pool=items.includes(g)?items:games
  if(push)updateGameURL(g,true)
  draw(pool.indexOf(g))
  if(!modal.open)modal.showModal()
  sheets.scan()
 }
 function step(dir){
  if(pool.length<2)return
  draw(active+dir);updateGameURL(pool[active],false)
 }
 $('#prev').onclick=()=>step(-1)
 $('#next').onclick=()=>step(1)
 modal.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 }
 swipe($('.game-shot'),step)
 modal.addEventListener('close',()=>{
  if(modal.open)return
  $('#game-preview').replaceChildren()
  if(new URLSearchParams(location.search).has('game')){
   if(history.state?.gameView)history.back()
   else updateQuery({game:''})
  }
 })
 addEventListener('popstate',()=>{
  const g=byId.get(new URLSearchParams(location.search).get('game'))
  if(g){open(g,filtered,false);return}
  if(modal.open)modal.close()
  filtersFromURL();render(false)
 })
 $('#share-game').onclick=async()=>{
  const g=pool[active],url=permalink(g)
  try{
   await navigator.clipboard.writeText(url)
   if(pool[active]===g)$('#share-game span').textContent='已复制'
  }catch{if(pool[active]===g)$('#share-status').textContent=url}
 }
 function link(a,game,source){
  onIntent(a,()=> 'public/'+game().image+'.jpg')
  a.href=permalink(game())
  a.setAttribute('aria-haspopup','dialog')
  a.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault();open(game(),source())
  }
 }
 for(const t of tiles){
  const g=entry(t)
  const note=document.createElement('span');note.className='tile-note';note.textContent=g.note
  t.append(note)
  link(t,()=>g,()=>filtered)
 }
 $$('.frequent').forEach(t=>link(t,()=>entry(t),()=>regulars))
 link($('.hero-detail'),()=>picks[current],()=>picks)
 $('#shuffle').onclick=()=>{
  const options=filtered.filter(g=>g.image!==lastRandom)
  const g=options[Math.floor(Math.random()*options.length)]||filtered[0]
  if(!g)return
  lastRandom=g.image
  open(g,filtered)
 }
 filtersFromURL();render(false)
 const target=byId.get(new URLSearchParams(location.search).get('game'))
 if(target)open(target,filtered,false)
 else if(query.value||group||genre.value||releaseOrder.value||location.hash==='#collection')wall.scrollIntoView()
}
gameWall().catch(e=>{downloadError($('#count'));console.error(e)})
