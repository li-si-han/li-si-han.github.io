async function gameWall(){
 const games=await loadData('games')
 const featured=games.filter(g=>g.featured)
 const tiles=$$('.tile'),tabs=$$('.switches button'),q=$('#search'),genre=$('#genre'),modal=$('#game-view')
 const params=new URLSearchParams(location.search)
 let current=0,group=Math.max(0,tabs.findIndex(b=>b.textContent===params.get('group'))),filtered=[],active=0
 q.value=params.get('q')||''
 genre.value=params.get('genre')||''
 if(genre.selectedIndex<0)genre.selectedIndex=0
 const pad=n=>String(n).padStart(2,'0')
 $$('.carousel button').forEach((b,i)=>b.onclick=()=>{
  current=(current+(i?1:-1)+featured.length)%featured.length
  const item=featured[current]
  sheets.banner(current?item.featured:'thumbs/arcade.jpg',current?'public/'+item.image+'.jpg':item.featured,!current)
  $('h1').textContent=featured[current].title
  $('#slide').textContent=pad(current+1)+' / '+pad(featured.length)
 })
 function render(){
   tabs.forEach((t,i)=>t.setAttribute('aria-pressed',group===i))
   filtered=games.filter((g,i)=>{
    const show=(!group||(group===1?g.featured:g.regular))&&(!genre.value||g.category===genre.value)&&matches(g.title,q.value)
    tiles[i].hidden=!show
    return show
   })
   sheets.scan()
   $('#count').textContent=filtered.length?filtered.length+' / '+games.length+' 款游戏':'没找到游戏，试试其他关键词。'
   $('#reset').hidden=!(group||q.value||genre.value)
   updateQuery({group:group?tabs[group].textContent:'',q:q.value,genre:genre.value})
 }
 function showGame(i){
  active=(i+filtered.length)%filtered.length
  const g=filtered[active]
  $('#game-title').textContent=g.title
  const image=$('#game-view img')
  image.hidden=false
  image.onerror=()=>{
   image.hidden=true
   const fallback=tiles.find(t=>Number(t.dataset.id)===g.image).querySelector('.sheet').cloneNode(true)
   delete fallback.dataset.busy
   image.before(fallback)
   sheets.scan()
  }
  modal.querySelector('.sheet')?.remove()
  image.src='public/'+g.image+'.jpg'
  $('#game-type').textContent=g.category+(g.regular?'　·　常玩':'')
  $('#counter').textContent=active+1+' / '+filtered.length
  $('#prev').disabled=$('#next').disabled=filtered.length===1
  if(!modal.open)modal.showModal()
 }
 tiles.forEach((a,i)=>a.onclick=e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();showGame(filtered.indexOf(games[i]))}})
 $('#prev').onclick=()=>showGame(active-1)
 $('#next').onclick=()=>showGame(active+1)
 modal.onkeydown=e=>{if(e.key==='ArrowLeft')showGame(active-1);if(e.key==='ArrowRight')showGame(active+1)}
 tabs.forEach((b,i)=>b.onclick=()=>{group=i;render()})
 q.oninput=genre.onchange=render
 $('#reset').onclick=()=>{q.value='';genre.value='';group=0;render();q.focus()}
 render()
 if(q.value)$('#collection').scrollIntoView()
}
gameWall().catch(()=>downloadError($('#count')))
