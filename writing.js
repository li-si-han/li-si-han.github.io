const $=s=>document.querySelector(s)
const stories=$('#stories')
const articles=Array.from(stories.children)
const params=new URLSearchParams(location.search)
const search=$('input')
const topics=document.querySelectorAll('.topics button')
let category=Array.from(topics).find(b=>b.textContent===params.get('topic'))||topics[0]
let oldest=params.get('order')==='old'
let list=params.get('view')==='list'
search.value=params.get('q')||''
function render(){
 const words=search.value.toLowerCase().trim().split(/\s+/)
 const filtered=articles.filter(a=>(category===topics[0]||category.textContent===a.dataset.topic)&&words.every(w=>a.textContent.toLowerCase().includes(w)))
 topics.forEach(b=>b.setAttribute('aria-pressed',b===category))
 stories.classList.toggle('list',list)
 $('#layout').textContent=list?'▦　图文':'☰　列表'
 $('#layout').setAttribute('aria-pressed',list)
 $('#layout').setAttribute('aria-label',list?'切换图文视图':'切换列表视图')
 $('#order').textContent=oldest?'最早 ↑':'最新 ↓'
 stories.replaceChildren(...(oldest?filtered.reverse():filtered))
 $('#result').textContent=filtered.length?'共 '+filtered.length+' 篇文章':'没有匹配的文章，请换个关键词或切换到全部。'
 const url=new URL(location.href)
 for(const [k,v] of Object.entries({topic:category===topics[0]?'':category.textContent,q:search.value,order:oldest?'old':'',view:list?'list':''})){
  if(v)url.searchParams.set(k,v)
  else url.searchParams.delete(k)
 }
 history.replaceState(null,'',url)
}
topics.forEach(b=>b.onclick=()=>{category=b;render()})
search.oninput=render
$('#layout').onclick=()=>{list=!list;render()}
$('#order').onclick=()=>{oldest=!oldest;render()}
render()
if(search.value||params.has('topic'))$('.filters').scrollIntoView({block:'center'})
