async function cinema(){
 const library=await loadData('cinema')
 const all=library.flat()
 const tabs=$$('#categories button'),q=$('#search'),era=$('#era'),order=$('#order')
 const shelf=$('#shelf'),more=$('#nextPage'),lucky=$('#lucky'),local=$('#personal')
 const params=new URLSearchParams(location.search)
 let category=Number(location.hash==='#tv'||params.get('type')==='tv'),shown=0,results=[],last=null
 let saved=new Set(),temporary=false
 // IDs keep remakes and film / TV adaptations separate. Keep old ambiguous names as free text.
 const byId=new Map(all.map(row=>[row[0],row]))
 const films=new Set(library[0].map(row=>row[0]))
 const counts=new Map()
 for(const [,title] of all)counts.set(title,(counts.get(title)||0)+1)
 function label(id){
  if(!byId.has(id))return String(id)
  const [,title,year]=byId.get(id)
  return counts.get(title)>1?title+'（'+(year||'年份未知')+' · '+(films.has(id)?'电影':'剧集')+'）':title
 }
 const byName=new Map(all.map(([id])=>[label(id),id]))
 const resolve=name=>byName.get(name)??name
 const key='sihan.seen.v2'
 try{
   const list=JSON.parse(localStorage.getItem(key)??localStorage.getItem('sihan.seen.v1')??'[]')
   saved=new Set(list.filter(n=>typeof n==='string'||byId.has(n)).map(resolve))
 }catch{temporary=true}
 let subject=byId.get(Number(params.get('subject')))
 if(subject)category=Number(!films.has(subject[0]))
 const decades=[...new Set(all.map(row=>Math.floor(row[2]/10)*10))].sort((a,b)=>b-a)
 decades.forEach(y=>era.add(new Option(y?y+' 年代':'年份未收录',String(y))))
 era.value=params.get('era')||''
 if(era.selectedIndex<0)era.selectedIndex=0
 q.value=subject?.[1]||params.get('q')||''
 order.value=params.get('sort')==='old'?'old':'new'
 function poster([id,title,year,slot]){
  const art=document.createElement('div')
  art.className='poster';art.setAttribute('aria-hidden','true')
  const fallback=document.createElement('span')
  fallback.textContent=title
  const n=Math.floor(slot/12)
  art.classList.add('sheet')
  art.dataset.pack='film-'+n
  art.dataset.back='posters/'+n+'.webp'
  art.style.setProperty('--x',slot%4*100/3+'%')
  art.style.setProperty('--y',Math.floor(slot%12/4)*50+'%')
  art.append(fallback)
  return art
 }
 function pinState(btn,title){
  btn.setAttribute('aria-pressed',saved.has(title))
  btn.setAttribute('aria-label',label(title)+' · 本地片单')
  btn.title=saved.has(title)?'从本地片单移除':'加入本地片单'
 }
 const link=id=>'https://movie.douban.com/subject/'+id+'/'
 function append(reuse=false){
  const end=Math.min(results.length,shown+24)
  let pos=0
  for(const item of results.slice(shown,end)){
   const [id,title,year]=item
   const card=reuse?shelf.children[pos++]:document.createElement('div')
   const a=reuse?card.firstElementChild:document.createElement('a'),pin=document.createElement('button')
   card.className='movie'
   pin.className='pin';pin.dataset.id=id
   pin.append($('#open-list svg').cloneNode(true))
   pinState(pin,id)
   pin.onclick=()=>toggle(id)
   if(reuse){card.append(pin);continue}
   a.href=link(id);a.target='_blank';a.rel='noopener noreferrer';a.title=title+' · 豆瓣详情'
   const name=document.createElement('b'),info=document.createElement('small')
   name.textContent=title;info.textContent=(year||'年份未收录')+'　↗'
   a.append(poster(item),name,info)
   card.append(a,pin);shelf.append(card)
  }
  sheets.scan()
  shown=end
  more.hidden=shown>=results.length
  $('#total').textContent=shown?'已显示 '+shown+' / '+results.length+' 部':'没找到匹配的片名，试试其他筛选条件。'
 }
 let initial=true
 function render(){
  tabs.forEach((t,i)=>t.setAttribute('aria-pressed',category===i))
  results=subject?[subject]:library[category].filter(([,name,year])=>
    matches(name+' '+(year||''),q.value)&&(!era.value||Number(era.value)===Math.floor(year/10)*10))
  if(order.value==='old')results.sort((a,b)=>(a[2]||9999)-(b[2]||9999))
  const reuse=initial&&!category&&!q.value&&!era.value&&order.value==='new'&&shelf.children.length===24
  initial=false
  if(!reuse)shelf.replaceChildren()
  shown=0;append(reuse)
  $('#reset').hidden=!q.value&&!era.value&&order.value==='new'
  $('#rewatch').disabled=!results.length
  const hash=location.hash==='#collection'?'collection':(category?'tv':location.hash?'movie':'')
  updateQuery({subject:subject?.[0],q:subject?'':q.value,era:era.value,sort:order.value==='old'?'old':'',type:category?'tv':''},hash)
 }
 tabs.forEach((t,i)=>t.onclick=()=>{category=i;subject=null;render()})
 q.oninput=era.onchange=()=>{subject=null;render()}
 order.onchange=render
 $('#reset').onclick=()=>{subject=null;q.value='';era.value='';order.value='new';render();q.focus()}
 more.onclick=()=>{const start=shown;append();shelf.children[start]?.firstChild.focus({preventScroll:true})}
 function refreshList(){
  $('#savedCount').textContent=saved.size||''
  $('#mine').replaceChildren()
  for(const id of saved){
   const title=label(id)
   const li=document.createElement('li'),b=document.createElement('button')
   b.textContent='移除';b.setAttribute('aria-label','移除 '+title)
   b.onclick=()=>{toggle(id);$('#edit textarea').focus()}
   if(byId.has(id)){
    const a=document.createElement('a')
    a.href=link(id);a.target='_blank';a.rel='noopener noreferrer';a.textContent=title+' ↗'
    li.append(a)
   }else li.append(title)
   li.append(b);$('#mine').append(li)
  }
  $$('.pin,.quick-add button').forEach(btn=>pinState(btn,Number(btn.dataset.id)||resolve(btn.dataset.name)))
  $('#pick').disabled=$('#copy').disabled=!saved.size
  $('#notice').textContent=temporary?'当前浏览器无法保存，请在离开前复制片单。':saved.size+' 部已收藏'
  if(last)$('#savepick').textContent=saved.has(last[0]||last[1])?'移出本地片单':'加入本地片单'
 }
 function save(){
  try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{temporary=true}
  refreshList()
 }
 function toggle(title){
  if(!saved.delete(title))saved.add(title)
  save()
 }
 for(const name of ['星际穿越','沙丘','盗梦空间','你的名字。','银翼杀手 2049','千与千寻']){
  const b=document.createElement('button')
  b.dataset.name=name;b.textContent=name
  b.onclick=()=>toggle(resolve(name))
  $('.quick-add').append(b)
 }
 $('#open-list').onclick=()=>local.showModal()
 $('#edit').onsubmit=e=>{
  e.preventDefault()
  const t=$('#edit textarea')
  t.value.split(/[、\n]/).map(s=>s.trim()).filter(Boolean).forEach(n=>saved.add(resolve(n)))
  t.value='';save()
 }
 $('#copy').onclick=async()=>{
  const names=[...saved].map(label).join('、')
  try{await navigator.clipboard.writeText(names);$('#notice').textContent='片单已复制。'}catch{prompt('复制片单',names)}
 }
 function pick(){
  let pool=local.open?[...saved].map(id=>byId.get(id)||[0,id,0]):results
  if(!pool.length){lucky.close();return}
  $('#roll').hidden=pool.length<2
  if(last&&pool.length>1)pool=pool.filter(x=>x[0]?x[0]!==last[0]:x[1]!==last[1])
  last=pool[Math.floor(Math.random()*pool.length)]
  const [id,title,year]=last
  $('#luckyTitle').textContent=title;$('#pick-year').textContent=year||''
  $('#pick-image').hidden=$('#lucky a').hidden=!id
  if(id){$('#lucky a').href=link(id);$('#pick-image').replaceChildren(poster(last))}
  $('#savepick').textContent=saved.has(id||title)?'移出本地片单':'加入本地片单'
  if(!lucky.open)lucky.showModal()
  sheets.scan()
 }
 $('#pick').onclick=$('#rewatch').onclick=$('#roll').onclick=pick
 $('#savepick').onclick=()=>toggle(last[0]||last[1])
 render();refreshList()
 if(q.value||location.hash==='#collection')$('#collection').scrollIntoView()
}
cinema().catch(()=>downloadError($('#total')))
