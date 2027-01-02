// The two views share a crop. Scrubbing only updates the clip, never the bitmap.
function printCover() {
 const hero = $('#hero'), art = $('#art'), photo = $('#art img')
 const canvas = $('#art canvas'), g = canvas.getContext('2d')
 const buffer = document.createElement('canvas')
 const ctx = buffer.getContext('2d',{willReadFrequently:true})
 const control = $('#split'), grain = $('#grain'), expand = $('.expand-art')
 let mode = 'ascii', frame, lastSplit = 20
 const isSmall = () => window.matchMedia('(max-width:740px)').matches
 function draw(){
   if(!photo.naturalWidth || mode==='original')return
   const w = art.clientWidth, h = art.clientHeight, night = document.documentElement.dataset.theme==='night'
   if(!w || !h)return
   const step = mode==='sobel'?3-.24*grain.value: (isSmall()?9:12)-grain.value*(isSmall() ? .72 : .88)
   const rows = Math.ceil(h/step), cols = Math.ceil(w/step)
   const fit = Math.max(w/photo.naturalWidth,h/photo.naturalHeight)
   const sw = w/fit, sh = h/fit
   buffer.width=cols;buffer.height=rows
   ctx.drawImage(photo,(photo.naturalWidth-sw)*.5,(photo.naturalHeight-sh)*.5,sw,sh,0,0,cols,rows)
   const rgba=ctx.getImageData(0,0,cols,rows).data
   const gray=new Float32Array(rows*cols)
   for(let p=0;p<gray.length;p++){
     gray[p]=(.2126*rgba[4*p]+.7152*rgba[4*p+1]+.0722*rgba[4*p+2])/255
   }
   const paper=night?'#0b1523':'#f6f6ef', ink=night?'#9acce8':'#173e72'
   if(mode==='sobel'){
     canvas.width=cols;canvas.height=rows
     g.fillStyle=paper;g.fillRect(0,0,cols,rows)
     g.fillStyle=ink
     for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++){
       const p=y*cols+x,a=p-cols,b=p+cols
       const dx=gray[a+1]-gray[a-1]+2*(gray[p+1]-gray[p-1])+gray[b+1]-gray[b-1]
       const dy=gray[b-1]-gray[a-1]+2*(gray[b]-gray[a])+gray[b+1]-gray[a+1]
       g.globalAlpha=Math.min(1,Math.max(0,Math.sqrt(dx*dx+dy*dy)*1.6-.08))
       if(g.globalAlpha>0)g.fillRect(x,y,1,1)
     }
   }else{
     const dpr=Math.min(2,window.devicePixelRatio || 1)
     canvas.width=w*dpr;canvas.height=h*dpr
     g.scale(dpr,dpr);g.fillStyle=paper;g.fillRect(0,0,w,h)
     const glyphs=' .:+*i#8%@'
     g.font='bold '+step*1.33+'px ui-monospace,monospace'
     g.textAlign='center';g.textBaseline='middle'
     for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
       const i=y*cols+x, cx=(x+.5)*w/cols,cy=(y+.5)*h/rows
       const intensity=night?Math.pow(gray[i],.64):Math.pow(1-gray[i],.72)
       g.fillStyle=rgba[4*i]-rgba[4*i+2]>44?(night?'#ffb578':'#d64716'):ink
       if(mode==='dots'){
         g.beginPath();g.arc(cx,cy,.58*step*Math.sqrt(intensity),0,Math.PI*2);g.fill()
       }else g.fillText(glyphs[Math.round(intensity*(glyphs.length-1))],cx,cy)
     }
   }
   art.classList.add('painted')
 }
 function render(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 function scrub(){
   art.style.setProperty('--split',control.value+'%')
   control.setAttribute('aria-valuetext',control.value+'% 滤镜')
 }
 function pick(b){
   mode=b.dataset.mode
   $$('.frame-mode button').forEach(el=>el.setAttribute('aria-pressed',el===b))
   const full=mode==='original'
   grain.disabled=control.disabled=full
   art.classList.toggle('clean',full)
   if(!full&&(Number(control.value)<1))control.value=lastSplit
   scrub();render()
 }
 $$('.frame-mode button').forEach(b=>b.onclick=()=>pick(b))
 control.oninput=()=>{if(+control.value)lastSplit=control.value;scrub()}
 grain.oninput=render
 expand.onclick=()=>{
   const full=hero.classList.toggle('expanded')
   expand.title=full?'收起画面':'展开画面'
   expand.setAttribute('aria-pressed',full);expand.setAttribute('aria-label',expand.title)
   $('.hero-type').inert=full
   hero.scrollIntoView({block:'start'})
   render()
 }
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&hero.classList.contains('expanded')&&!$('dialog[open]'))expand.click()
 })
 photo.addEventListener('load',render)
 new ResizeObserver(render).observe(art)
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
 scrub();render()
}
printCover()

// Don't compete with the cover or the first entries for network and CPU.
const labURL=new URL('../lab/pad.mjs'+new URL(document.currentScript.src).search,document.currentScript.src)
function loadLab(){
 import(labURL.href).catch(()=>{$('#source').textContent='实验载入失败，请刷新重试。'})
}
if('IntersectionObserver' in window){
 const approach=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){approach.disconnect();loadLab()}
 },{rootMargin:'300px'})
 approach.observe($('#experiment'))
}else loadLab()
