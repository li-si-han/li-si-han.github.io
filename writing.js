// Plot the six misclassified inputs straight from the published MNIST test samples.
function plotMistakes(){
 try{
  for(const canvas of $$('#proof canvas')){
   const ctx=canvas.getContext('2d'),raw=atob(canvas.dataset.ink)
   if(!ctx||raw.length!==784)return false
   const frame=ctx.createImageData(28,28)
   for(let i=0;i<raw.length;i++){
    frame.data.set([34,32,25,raw.charCodeAt(i)],i*4)
   }
   ctx.putImageData(frame,0,0)
  }
  return true
 }catch{return false}
}

async function initBlog(){
 const [topics,articles]=await Promise.all(['topics','articles'].map(loadData))
 const stories=$('#stories'),input=$('#query'),order=$('#order'),layout=$('#layout')
 const params=new URLSearchParams(location.search)
 const index=new Map($$('.story').map(el=>[Number(el.dataset.id),el]))
 const records=new Map(articles.map(a=>[a.cover,a]))
 const sheet=plotMistakes()
 const later=$('#read-later'),guideSave=$('#guide-save'),note=$('#save-note')
 const entries=new Map(),key='sihan.reading.v1'
 let onlySaved=false,saved=new Set()
 function restore(){
  try{
   const ids=new Set(JSON.parse(localStorage.getItem(key)||'[]'))
   saved=new Set(articles.filter(a=>ids.has(a.id)).map(a=>a.id))
  }catch{note.textContent='浏览器未开放存储，稍后读只在本页有效。'}
 }
 function mark(button,a){
  const active=saved.has(a.id)
  button.setAttribute('aria-pressed',active)
  button.title=active?'移出稍后读':'加入稍后读'
  button.setAttribute('aria-label','稍后读 · '+a.headline)
  if(button===guideSave)button.querySelector('span').textContent=active?'已保存':'稍后读'
  button.onclick=()=>{
   if(!saved.delete(a.id))saved.add(a.id)
   try{
    localStorage.setItem(key,JSON.stringify([...saved]))
    note.textContent=''
   }catch{note.textContent='浏览器未开放存储，稍后读只在本页有效。'}
   mark(entries.get(a.cover).lastChild,a)
   if(onlySaved){
    const next=entries.get(a.cover).nextElementSibling
    render()
    const focus=next?.querySelector('button')||later
    focus.focus({preventScroll:true})
   }else if(guideSave.dataset.id===a.id)mark(guideSave,a)
   later.querySelector('b').textContent=saved.size
  }
 }
 restore()
 for(const [n,link] of index){
  const entry=document.createElement('article'),button=document.createElement('button')
  entry.className='journal-entry'
  button.className='save-story'
  button.append(guideSave.querySelector('svg').cloneNode(true))
  mark(button,records.get(n))
  entry.append(link,button)
  entries.set(n,entry)
 }
 function restoreList(){
  restore()
  for(const [n,entry] of entries)mark(entry.lastChild,records.get(n))
  render()
 }
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)restoreList()})
 window.addEventListener('pageshow',e=>{if(e.persisted)restoreList()})
 let selected=topics.find(t=>t.name===params.get('topic'))
 let cards=params.get('view')==='grid'
 input.value=params.get('q')||''
 order.value=['old','read','new'].includes(params.get('order'))?params.get('order'):selected?'read':'new'
 function render(){
  const q=input.value.trim()
  const topic=selected?.name||''
  $$('#topics a').forEach(a=>{
   if(!onlySaved&&a.dataset.topic===topic)a.setAttribute('aria-current','true')
   else a.removeAttribute('aria-current')
  })
  stories.classList.toggle('tiles',cards)
  layout.setAttribute('aria-pressed',cards)
  layout.title=cards?'切换到列表视图':'切换到图文视图'
  layout.setAttribute('aria-label',layout.title)
  const orderIds=(selected?[selected]:topics).flatMap(t=>t.steps)
  const rows=orderIds.map(n=>records.get(n)).filter(a=>(!onlySaved||saved.has(a.id))&&matches([a.title,a.headline,a.tag,a.intro,a.series].join(' '),q))
  if(order.value!=='read')rows.sort((a,b)=>a.date.localeCompare(b.date)*(order.value==='new'?-1:1))
  if(stories.childElementCount!==rows.length||rows.some((a,i)=>stories.children[i]!==entries.get(a.cover)))stories.replaceChildren(...rows.map(a=>entries.get(a.cover)))
  $('#result').textContent=rows.length?(topic||'全部文章')+' · '+rows.length+' 篇':'没有找到文章，试试切换主题。'
  later.setAttribute('aria-pressed',onlySaved)
  later.querySelector('b').textContent=saved.size
  if(onlySaved)$('#result').textContent=rows.length?'本机收藏 · '+rows.length+' 篇':q?'未找到收藏的文章':'点击文章旁的书签，保存在当前浏览器。'
  $('#directory .reset').hidden=!(topic||q||onlySaved)
  $('#guide').hidden=!!q||onlySaved
  const first=records.get(selected?orderIds[0]:19)
  const featured=!onlySaved&&!selected&&!q&&order.value==='new'
  entries.get(19).hidden=featured
  guideSave.hidden=!featured
  guideSave.dataset.id=first.id
  mark(guideSave,first)
  if(featured)$('#result').textContent='站内手记 1 篇 · CSDN '+(rows.length-1)+' 篇'
  $('#guide-name').textContent=selected?.title||first.headline
  $('#guide-tag').textContent=selected?'主题导读　/　'+selected.steps.length+' 篇':'推荐阅读　/　'+first.tag
  $('#guide-description').textContent=selected?.lead||first.intro
  const img=$('#guide-art'),art=String(first.cover)
  img.hidden=sheet&&first.local===true
  $('#proof').hidden=!img.hidden
  if(!img.hidden&&img.dataset.art!==art){
   img.dataset.art=art
   img.src=index.get(first.cover).querySelector('.cover').src
  }
  const link=$('#guide-action')
  link.firstChild.textContent=first.local?'阅读实验手记 ':selected?'读第一篇原文 ':'阅读原文 '
  link.href=index.get(first.cover).href;link.target=first.local?'_self':'_blank';link.rel='noopener'
  const lora=first.local||topic==='Agent 与 RAG'
  $('#case-link').firstChild.textContent=first.local?'微调与遗忘实验 ':lora?'Nemotron 推理挑战 ':'微博舆情监测 '
  $('#case-link').href=first.local?'adapt.html':lora?'nemotron.html':'weibo.html'
  updateQuery({topic,q:input.value,order:order.value===(selected?'read':'new')?'':order.value,view:cards?'grid':''})
 }
 $$('#topics a').forEach(a=>a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  onlySaved=false
  selected=topics.find(t=>t.name===a.dataset.topic)
  order.value=selected?'read':'new'
  render()
  if($('.library').getBoundingClientRect().top<0)$('.library').scrollIntoView()
 })
 later.onclick=()=>{
  onlySaved=!onlySaved;input.value='';selected=null;order.value='new'
  render()
  $('#directory').scrollIntoView()
 }
 $('#directory .reset').onclick=()=>{onlySaved=false;input.value='';selected=null;order.value='new';render();input.focus()}
 layout.onclick=()=>{cards=!cards;render()}
 order.onchange=render;input.oninput=render
 render()
 if(input.value)$('#directory').scrollIntoView()
}
initBlog().catch(()=>{$('#guide').hidden=true;downloadError($('#result'))})
