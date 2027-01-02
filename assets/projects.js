// One native details element per record on mobile. A side-by-side reader on desktop.
const dossiers=$$('.dossier'),reader=$('#reader'),wide=matchMedia('(min-width:861px)')
const scopes=$$('[data-scope]')
let selected=dossiers[0]
// The split view already has a small embedded copy of the same photograph.
// Keep its dimensions, but hide the browser's broken-image glyph on an error.
function showPreview(event){
 const image=event.target
 if(!image.matches?.('.photo-light'))return
 const source=image.closest('picture').querySelector('source')
 if(source?.hasAttribute('srcset')){
  source.removeAttribute('srcset')
  return
 }
 image.closest('.compare').classList.add('offline')
 image.style.visibility='hidden'
}
$('#records').addEventListener('error',showPreview,true)
for(const image of $$('.photo-light')){
 if(image.complete&&!image.naturalWidth)showPreview({target:image})
}
// The wide reader clones each study. Handle both layouts without duplicate IDs.
$('#records').addEventListener('input',event=>{
 const slider=event.target
 if(slider.matches('.compare input'))slider.closest('figure').style.setProperty('--cut',slider.value+'%')
})
function choose(d,scroll=false){
 selected=d
 for(const row of dossiers){
  row.open=row===d&&!wide.matches
  row.querySelector('summary').setAttribute('aria-expanded',String(row===d))
  row.classList.toggle('selected',row===d)
 }
 reader.hidden=!wide.matches
 reader.replaceChildren()
 if(wide.matches){
  const content=d.querySelector('.study').cloneNode(true)
  content.querySelector('h3').textContent=d.querySelector('b').textContent+' · '+content.querySelector('h3').textContent
  reader.append(content)
 }
 if(scroll){
  const target=wide.matches?$('#records'):d
  target.scrollIntoView({block:'start'})
  if(wide.matches&&d.getBoundingClientRect().bottom>innerHeight)d.scrollIntoView({block:'nearest'})
 }
}
function scope(type){
 scopes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===type)))
 dossiers.forEach(d=>d.hidden=!!type&&type!==d.dataset.kind)
}
function linked(first=false){
 const active=new URLSearchParams(location.search).get('scope')
 const row=dossiers.find(d=>'#'+d.id===location.hash)
 const match=scopes.find(b=>b.dataset.scope===active)
 scope(match&&(!row||row.dataset.kind===active)?active:'')
 if(row){
  choose(row,true)
 }else if(first||selected.hidden)choose(dossiers.find(d=>!d.hidden))
 const patent=document.getElementById(location.hash.slice(1))
 if(patent?.closest('#patents')){
  $('#patents').open=true
  patent.scrollIntoView({block:'start'})
 }
}
dossiers.forEach(d=>d.querySelector('summary').onclick=e=>{
 e.preventDefault()
 if(!wide.matches&&d.open){
  d.open=false
  d.classList.remove('selected')
  d.querySelector('summary').setAttribute('aria-expanded','false')
  updateQuery({},'')
  return
 }
 choose(d,!wide.matches)
 updateQuery({},d.id)
})
scopes.forEach(b=>b.onclick=()=>{
 scope(b.dataset.scope)
 const first=dossiers.find(d=>!d.hidden)
 choose(first)
 updateQuery({scope:b.dataset.scope},first.id)
})
wide.addEventListener('change',()=>choose(selected))
window.addEventListener('hashchange',()=>linked())
linked(true)
$('#records').addEventListener('click',async e=>{
 const a=e.target.closest('.permalink')
 if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 const url=new URL(a.href)
 url.search=''
 try{
  await navigator.clipboard.writeText(url.href)
  a.textContent='已复制'
  setTimeout(()=>a.textContent='复制链接',1800)
 }catch{prompt('复制项目链接',url.href)}
})
