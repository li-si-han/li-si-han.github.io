if($('#lora')){
 const rank=$('#rank'),dim=$('#width')
 const fmt=x=>x.toLocaleString('en-US')
 function calculate(){
  const n=Number(dim.value),r=Number(rank.value)
  const count=2*n*r,percent=count*100/(n*n)
  $('#r').textContent=r
  $('#params').value=fmt(count)+' 个可训练参数，占原矩阵的 '+percent.toFixed(2)+'%'
  $('#math').textContent='2 × '+fmt(n)+' × '+r+' = '+fmt(count)
  $('.chartbar i').style.width=percent+'%'
 }
 dim.onchange=rank.oninput=calculate
 calculate()
}
if($('#sentiment')){
 const examples=[
  {likes:1200,counts:[30,24,46],note:'样本 A 获得更多点赞，但负向评论多于正向评论。'},
  {likes:420,counts:[35,10,5],note:'样本 B 的点赞更少，但 50 条评论中有 35 条正向评论，正向占比更高。'}
 ]
 function select(i){
  const {likes,counts,note}=examples[i]
  const total=counts.reduce((a,b)=>a+b)
  $$('.segment button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  $('.metrics').innerHTML='<span><b>'+likes+'</b>点赞</span><span><b>'+total+'</b>评论</span><span><b>'+counts[0]*100/total+'%</b>正向占比</span>'
  $$('.chartbar i').forEach((bar,j)=>bar.style.width=counts[j]*100/total+'%')
  $('.legend').innerHTML=counts.map((num,j)=>'<span><i></i>'+['正向','中性','负向'][j]+' '+num+'</span>').join('')
  $('#interpret').textContent=note
 }
 $$('.segment button').forEach((b,j)=>b.onclick=()=>select(j))
 select(0)
}
function locationHint(){
 const links=$$('.toc a')
 const last=links.filter(a=>$(a.hash).getBoundingClientRect().top<=155).pop()||links[0]
 links.forEach(a=>{if(a===last)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
window.addEventListener('scroll',locationHint,{passive:true})
locationHint()
