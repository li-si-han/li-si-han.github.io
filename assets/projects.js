// One native details element per record on mobile. A side-by-side reader on desktop.
const dossiers=$$('.dossier'),reader=$('#reader'),wide=matchMedia('(min-width:861px)')
const scopes=$$('[data-scope]')
let selected=dossiers[0]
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
 const row=dossiers.find(d=>'#'+d.id===location.hash)
 if(row){
  if(row.hidden)scope('')
  choose(row,true)
 }else if(first)choose(selected)
 if(location.hash==='#patents')$('#patents').open=true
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
 updateQuery({},first.id)
})
wide.addEventListener('change',()=>choose(selected))
window.addEventListener('hashchange',()=>linked())
linked(true)
