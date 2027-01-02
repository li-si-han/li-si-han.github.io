"""Render static GitHub Pages documents from the shared public catalog."""
import argparse
import zlib
from base64 import b64encode
from portfolio import directory, sketch, masthead, photo, credits
import json
import re
from datetime import date
from html import escape as esc
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
DOMAIN = "https://li-si-han.github.io/"
VERSION = "r14"
FOLIO = "folio4"
PAGES = {"index":"主页", "blog":"博客", "projects":"项目", "movies":"电影", "games":"游戏"}
OUT = {}


def read(name):
    return (ROOT / name).read_text(encoding="utf8")


def data(name):
    return json.loads(read(f"content/{name}.json"))


def icon(name):
    lines = {
        'star':'<path stroke="none" fill="currentColor" d="m12 1 3.25 7 7.75 1-5.65 5.39 1.4 7.61L12 18.3 5.25 22l1.4-7.61L1 9l7.75-1Z"/>',
        'dice':'<rect width="16" height="16" x="4" y="4" rx="4" transform="rotate(-12 12 12)"/><path stroke-width="3" d="M7.5 9h.01M16.5 15h.01M12 12h.01"/>',
        'chain':'<path d="M10 14a4 4 0 0 0 5.7 0l4-4a4 4 0 1 0-5.7-5.7l-2 2M14 10a4 4 0 0 0-5.7 0l-4 4a4 4 0 1 0 5.7 5.7l2-2"/>',
        "search":'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
        "arrow":'<path d="M4 12h16m-7-7 7 7-7 7"/>',
        "out":'<path d="M5 19 19 5M6 5h13v13"/>',
        "book":'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14"/>',
        "close":'<path d="m6 6 12 12M6 18 18 6"/>',
        "moon":'<path d="M21 13A9 9 0 1 1 11 3a7.4 7.4 0 0 0 10 10Z"/>',
        "sun":'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
        "git":'<path fill="currentColor" stroke="none" d="M12 .8A11.4 11.4 0 0 0 8.4 23c.57.11.78-.25.78-.55v-2.1c-3.16.69-3.83-1.34-3.83-1.34-.52-1.31-1.27-1.66-1.27-1.66-1.03-.71.08-.69.08-.69 1.15.08 1.75 1.18 1.75 1.18 1.02 1.74 2.67 1.24 3.32.95.1-.74.4-1.24.72-1.53-2.52-.29-5.18-1.26-5.18-5.62 0-1.24.45-2.26 1.18-3.06-.12-.29-.51-1.45.11-3.02 0 0 .96-.31 3.14 1.17a10.8 10.8 0 0 1 5.7 0c2.18-1.48 3.13-1.17 3.13-1.17.63 1.57.23 2.73.12 3.02.73.8 1.17 1.82 1.17 3.06 0 4.37-2.66 5.32-5.2 5.6.41.36.78 1.05.78 2.11v3.1c0 .3.21.67.79.55A11.4 11.4 0 0 0 12 .8Z"/>',
        "film":'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5m-5 6h5"/>',
        "game":'<path d="M8 6h8q4 0 5 6l1 5c0 3-3 3-5 1l-2-2H9l-2 2c-2 2-5 2-5-1l1-5q1-6 5-6ZM8 9v4m-2-2h4m5 1h.2M18 10h.2"/>',
        "grid":'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
        "list":'<path d="M3 5h18M3 12h18M3 19h18"/>',
        "shuffle":'<path d="M2 6h3c7 0 7 12 14 12h2m-3-3 3 3-3 3M2 18h3q3 0 5-4m4-5q2-3 5-3h2m-3-3 3 3-3 3"/>',
        "bookmark":'<path d="M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5Z"/>',
    }
    return f'<svg class="ico i-{name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{lines[name]}</svg>'


def template(name, **values):
    def field(m):
        key=m[1]
        return str(values[key] if key in values else icon(key))
    return re.sub(r'{{(\w+)}}',field,read(f"templates/{name}.html"))


def embedded(path,mime="image/jpeg"):
    return 'data:'+mime+';base64,'+b64encode((ROOT/path).read_bytes()).decode('ascii')


def banner_image(name):
    return embedded(name + '.avif', 'image/avif')


GAME_ART = 'thumbs/arcade-mobile.avif 1440w, thumbs/arcade.avif 1920w'
GAME_SIZES = '(max-width:740px) 480px, 1920px'


def chapter(key, *, game=None, featured=''):
    # Keep the same frame, typographic scale and baseline for the four collections.
    attrs=live=extra=controls=''
    if key=='games':
        number,label,title='04','GAMES','游戏墙'
        attrs=' id="arcade" aria-label="三款精选游戏" aria-roledescription="轮播"'
        live=' aria-live="polite" aria-atomic="true"'
        extra=' hero-detail'
        controls=template('slider',featured=featured)
        year=game.get('featuredYear',game['year'])
        caption=f'<span id="featured-name">{esc(game["title"])}</span> · <time id="feature-year" datetime="{year}">{year}</time>'
        link=f'href="public/{game["image"]}.jpg" aria-haspopup="dialog"'
        art=f'''<picture class="chapter-art">
 <source type="image/avif" srcset="{GAME_ART}" sizes="{GAME_SIZES}">
 <img id="cover" class="hero-art full-art" src="thumbs/arcade.jpg" data-back="{game["featured"]}" fetchpriority="high" alt="">
</picture>'''
    else:
        if key=='movies':
            number,label,title='03','CINEMA','电影放映室'
            caption,url='肖申克的救赎 · 1994','https://movie.douban.com/subject/1292052/'
            attrs=' id="screen"'
            art=f'''<picture class="chapter-art">
 <source type="image/avif" srcset="{banner_image('thumbs/cinema')}">
 <img class="hero-art full-art" src="thumbs/cinema.jpg" data-back="posters/shawshank.jpg" alt="《肖申克的救赎》雨中的安迪" fetchpriority="high">
</picture>'''
        else:
            if key=='projects':
                number,label,title,scene='02','PROJECTS','项目与竞赛','firefly'
                caption,url='GitHub 主页','https://github.com/li-si-han'
            else:
                number,label,title,scene='01','BLOG','技术博客','yoimiya'
                caption,url='<span class="handle">小李同学_LSH · </span>CSDN 主页','https://blog.csdn.net/qq_73472828'
            art=masthead(scene,banner_image('covers/banners/'+scene))
        link=f'href="{url}" target="_blank" rel="noopener noreferrer"'
    return template('chapter',element='section' if key=='games' else 'header',number=number,
                    label=label,title=title,art=art,caption=caption,
                    link=link,attrs=attrs,live=live,extra=extra,controls=controls)


def preload(key):
    if key=='projects':
        # Keep the small backup only for a failed request, never under a loading image.
        return f'<style>.compare.offline{{background-image:url("{embedded("thumbs/light-sm.jpg")}")}}</style>'
    if key not in ('games','movies'):
        return ''
    # Start visible sheets before the catalog has finished parsing. Filtered
    # views request only the sheets chosen by their own observer.
    art = ''
    if key=='games':
        art = f'<link rel="preload" as="image" type="image/avif" imagesrcset="{GAME_ART}" imagesizes="{GAME_SIZES}" fetchpriority="high">'
        packs = "innerHeight>770&&!navigator.connection?.saveData?['game-0','game-1']:['game-0']"
    else:
        packs = "[location.hash==='#tv'||params.get('type')==='tv'?'film-37':'film-0']"
    return art+f'''<script>
if(location.protocol!=='file:'&&window.fetch&&window.AbortController){{
 const params=new URLSearchParams(location.search)
 if(!['q','era','sort','subject','game','group','genre'].some(key=>params.has(key))){{
  const packs={packs}
  window.firstSheets=new Map()
  for(const pack of packs){{
   const url='thumbs/'+pack+'.avif', control=new AbortController()
   const timer=setTimeout(()=>control.abort(),15000)
   window.firstSheets.set(url,fetch(url,{{priority:'high',signal:control.signal}})
    .then(r=>r.ok?r.blob():null).catch(()=>null).finally(()=>clearTimeout(timer)))
  }}
 }}
}}
</script>'''


def page(key, title, description, body, *, active=None, script="", image="assets/rooftop.webp"):
    nav = []
    for slug, label in PAGES.items():
        link = './' if slug=='index' else slug+'.html'
        here = ' aria-current="page"' if slug==(active or key) else ''
        nav.append(f'<a href="{link}"{here}>{label}</a>')
    script_version = FOLIO if key=='projects' else VERSION
    head = f'<script src="{script}?v={script_version}" defer></script>' if script else ''
    # A visit opens usable content immediately, without a fetch of each JSON file.
    inline=''
    for bundle in {'blog':['topics','articles'],'movies':['cinema'],'games':['games']}.get(key,[]):
        payload=json.dumps(data(bundle),ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
        inline+=f'<script type="application/json" id="data-{bundle}">{payload}</script>'
    if key in ('movies','games'):
        head=f'<script src="assets/media.js?v={VERSION}" defer></script>'+head
    if key=='projects':
        head=f'<link rel="stylesheet" href="assets/projects.css?v={FOLIO}">'+head
    if key=='adapt':
        head+=f'<link rel="stylesheet" href="lab/run.css?v={VERSION}"><script type="module" src="lab/run.mjs?v={VERSION}"></script>'
    if key in ('index','digits'):
        head+=f'<link rel="stylesheet" href="lab/lab.css?v={VERSION}">'
        if key=='digits':
            head+=f'<script type="module" src="lab/pad.mjs?v={VERSION}"></script>'
    if key=='index':
        head+=f'<link rel="stylesheet" href="assets/press.css?v={VERSION}"><script defer src="assets/press.js?v={VERSION}"></script>'
    if key in ('blog','projects','movies','games'):
        head+='<style>'+read('assets/chapters.css')+'</style>'
    html = template("base",title=esc(title),description=esc(description),page=key,nav=''.join(nav),
                    canonical=DOMAIN+('' if key=='index' else key+'.html'),body=body,image=image,inline=inline,
                    version=VERSION,index_key=INDEX_KEY,css="archive.css" if key in ('movies','games') else 'writing.css',script=head)
    if key in ('movies','games','projects'):
        html=html.replace('<link rel="preload"',preload(key)+'<link rel="preload"',1)
    if key in ('blog','movies','games'):
        # Serve the first screen and its filters offline from a single document.
        sections=['assets/site.js']
        if key!='blog':
            sections.append('assets/media.js')
        for path in ('assets/site.css','writing.css' if key=='blog' else 'archive.css'):
            css=read(path).replace('url(space.woff)','url(assets/space.woff)')
            if key=='games' and path=='archive.css':
                css+='\n'+read('assets/arcade.css')
            html=html.replace(f'<link rel="stylesheet" href="{path}?v={VERSION}">','<style>'+css+'</style>')
        for path in sections+[script]:
            html=html.replace(f'<script src="{path}?v={VERSION}" defer></script>','')
            html=html.replace('</body>', '<script>'+read(path)+'</script>\n</body>')
    if key=='404':
        html=html.replace('<head>','<head><base href="/"><meta name="robots" content="noindex">')
        html=html.replace('href="#content"','href="#content" onclick="event.preventDefault();document.getElementById(&quot;content&quot;).focus()"')
    if key in ('index','projects','weibo','nemotron'):
        html=html.replace(f'writing.css?v={VERSION}', f'writing.css?v={FOLIO}')
    OUT[key+'.html']=html


POSTS = data('articles')
WORK = data('projects')
PORTFOLIO = data('portfolio')
PATENTS = data('patents')
PATHS = data('topics')
GAMES = data('games')
MOVIES, TV = data('cinema')
ART = {a["cover"]:a for a in POSTS}
COUNTS = dict(movies=len(MOVIES),shows=len(TV),games=len(GAMES))


def search_index():
    # Shared index only carries searchable fields, never embeds artwork.
    tech = []
    for p in WORK:
        tech.append(['项目',p['title'],p['id']+'.html',' '.join([p['short'],*p['tags'],p['intro']])])
    for p in PORTFOLIO:
        tech.append([p['kind'],p['title'],'projects.html#'+p['id'],
                     ' '.join([p['subject'],p['type'],p['summary'],*p['notes']])])
    for i,(title,role) in enumerate(PATENTS,1):
        tech.append(['专利',title,f'projects.html#patent-{i}',role])
    for a in POSTS:
        url=a['id']+'.html' if a.get('local') else 'https://sihanli.blog.csdn.net/article/details/'+a['id']
        tech.append(['文章',a['headline'],url,' '.join(a[k] for k in ('series','tag','title','intro')),a['date'][:4]])
    games=[]
    for g in GAMES:
        dates=[g]+([g['otherRelease']] if 'otherRelease' in g else [])
        terms=' '.join([g['category'],*g['tags'],*[r.get('edition','') for r in dates]])
        games.append([g['title'],g['image'],g['alias'],terms,' / '.join(str(r['year']) for r in dates) if g['year'] else '传统棋类'])
    cinema=[[row[:3] for row in group] for group in (MOVIES,TV)]
    return json.dumps(dict(tech=tech,games=games,cinema=cinema),ensure_ascii=False,separators=(',',':'))+'\n'


OUT['content/search.json']=search_index()
INDEX_KEY=format(zlib.crc32(OUT['content/search.json'].encode()),'08x')


def cover(a):
    if 'photo' in a:
        return photo(a['photo'])
    return f"covers/{a.get('art',a['cover'])}.svg?v={FOLIO}"


def article(n, compact=False, preview=False):
    a=ART[n]
    url='https://sihanli.blog.csdn.net/article/details/'+a['id']
    attrs=f'href="{url}" rel="noopener noreferrer" target="_blank"'
    if a.get('local'):
        attrs=f'href="{a["id"]}.html"'
    link_icon=icon('arrow' if a.get('local') else 'out')
    if compact:
        thumb=f'<img width="720" height="400" loading="lazy" alt="" src="{cover(a)}">' if preview else ''
        return f'''<a class="pick" {attrs}>{thumb}<span><small>{esc(a["tag"])}　/　{a["date"].replace("-",".")}</small><b>{esc(a["headline"])}</b></span>{link_icon}</a>'''
    archive_title = esc(a["title"])
    responsive=''
    if 'photo' in a:
        responsive=f' srcset="{photo(a["photo"],True)} 360w, {cover(a)} 780w" sizes="auto, (max-width:740px) 32vw, 260px"'
    return f'''<a class="story" {attrs} data-id="{n}" data-topic="{esc(a['tag'])}" title="{archive_title}">
<img class="cover" src="{cover(a)}"{responsive} width="720" height="400" alt="" loading="lazy">
<div><small>{esc(a["series"])}<time>{a["date"]}</time></small><h3>{esc(a["headline"])} {link_icon}</h3><p>{esc(a["intro"])}</p></div></a>'''


def figure(w):
    alt='教学样本 A 和 B 的正向评论占比分别为 30% 和 70%' if w['id']=='weibo' else 'LoRA 算例：秩为 8 时，新增参数量为原矩阵的 0.39%'
    return f'<img class="diagram" src="covers/{w["id"]}.svg?v={FOLIO}" alt="{alt}" width="720" height="400" loading="lazy">'


def digit_page():
    report=json.loads(read('lab/report.json'))
    samples=json.loads(read('lab/samples.json'))
    lookup={(s["label"],s["pred"]):s for s in samples}
    mat=report['matrix']
    assert sum(map(sum,mat)) == report['test']
    assert sum(row[i] for i,row in enumerate(mat)) == report['correct']
    assert {(i,j) for i,row in enumerate(mat) for j,n in enumerate(row) if n}==set(lookup)
    peak,truth,guess=max((v,i,j) for i,row in enumerate(mat) for j,v in enumerate(row) if i!=j)
    table='<thead><tr><td></td>'+''.join(f'<th scope="col">{i}</th>' for i in range(10))+'</tr></thead><tbody>'
    for i,row in enumerate(mat):
        table+=f'<tr><th scope="row">{i}</th>'
        for j,v in enumerate(row):
            if not v:
                table+='<td>0</td>'
                continue
            css='hit' if i==j else 'peak' if v==peak else 'miss'
            label=f'标注 {i} 预测 {j}，{v} 张，查看样本'
            table+=f'<td class="{css}"><button data-sample="{lookup[i,j]["id"]}" aria-label="{label}" title="{label}">{v}</button></td>'
        table+='</tr>'
    table+='</tbody>'
    loss=report['loss']
    dx=398/(len(loss)-1)
    high=max(loss)*1.06
    plot='<svg class="loss-graph" viewBox="0 0 476 225" role="img" aria-label="训练损失从 %.4f 降到 %.4f">' % (loss[0],loss[-1])
    pts=[]
    for i,n in enumerate(loss):
        x,y=41+i*dx,184-155*n/high
        pts.append(f'{x:.2f},{y:.2f}')
        plot+=f'<path d="M{x:.2f} 28V185" stroke="currentColor" stroke-opacity=".18"/><circle cx="{x:.2f}" cy="{y:.2f}" r="3.2" fill="currentColor"/><text x="{x:.2f}" y="210" text-anchor="middle">{i+1}</text>'
        if i in (0,len(loss)-1):
            plot+=f'<text x="{x:.2f}" y="{y-14:.2f}" text-anchor="middle">{n:.4f}</text>'
    plot+='<polyline points="'+' '.join(pts)+'" stroke="currentColor" stroke-width="2.6" fill="none"/></svg>'
    accuracy=f'{100*report["correct"]/report["test"]:.2f}'
    body=template("digits",bench=template("bench"),test=f'{report["test"]:,}',training=f'{report["training"]:,}',
                  params=f'{report["parameters"]:,}',wrong=report['test']-report['correct'],accuracy=accuracy,
                  matrix=table,plot=plot,truth=truth,guess=guess,mistakes=peak,sample=lookup[truth,guess]['id'],
                  epochs=len(loss),size=f'{(ROOT/"lab/net.json").stat().st_size:,}',count=len(samples),
                  reading=article(9,True)+article(12,True))
    page('digits','手写数字实验室 · 李思涵','浏览器里的卷积神经网络。写一个数字，检查特征图、遮挡效果和独立测试集的错例。',
         body,active='projects')
    return accuracy


def workpages():
    accuracy=digit_page()
    page('adapt','LoRA 微调实验 · 李思涵','在浏览器微调分类头，比较错例和对照集，查看训练过程与遗忘现象。',template('adapt'),active='projects')
    previews=[]
    cases=[]
    for i,w in enumerate(WORK):
        name=w['id']
        link=name+'.html'
        heading=esc(w['title'])
        intro=esc(w['intro'])
        tags=''.join('<span>'+esc(t)+'</span>' for t in w['tags'])
        previews.append(f'''<a class="mini-work" href="{link}">{figure(w)}<div><small>{esc(w["type"])}</small><h3>{esc(w["short"])}</h3><span>{" · ".join(w["tags"][:3])}</span></div>{icon("arrow")}</a>''')
        cases.append(f'''<article id="{name}" class="case">
<a href="{link}" class="visual">{figure(w)}</a>
<div><div class="eyebrow">0{i+1}　 /　 {esc(w["type"])}</div><h2><a href="{link}">{heading}</a></h2>
<p>{intro}</p><div class="stack">{tags}</div>
<div class="cta"><a href="{link}" class="solid">项目详解 {icon("arrow")}</a><a class="inline-link" href="{link}#lab">{w["demo"]} ↓</a></div></div></article>''')
        other=WORK[(i+1)%len(WORK)]
        desc=template("case",type=w["type"],title=heading,intro=intro,tags=tags,visual=figure(w),demo=w['demo'],
                      chapter='从微博到看板' if name=='weibo' else '推理任务与训练流程',
                      case_body=template(name),reading=''.join(article(n,True) for n in w["articles"]),
                      other=other['short'],other_id=other['id'])
        page(name,w['title']+' · 李思涵',w['intro'],desc,active='projects',script='assets/labs.js')
    items=directory(PORTFOLIO,PATENTS,icon('out'))
    sources=credits('firefly',[entry['id'] for entry in PORTFOLIO],
        '档案和论文配图用于说明研究场景。夜景上的条纹为模拟叠加，敦煌风格纹样使用 <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a> 素材。')
    page('projects','项目与竞赛 · 李思涵','光通信、计算机视觉、智能问答与机器人的项目档案，会议论文、发明专利及在线模型实验。',
         template('projects',accuracy=accuracy,cards=''.join(cases),chapter=chapter('projects'),credits=sources,**items),
         script='assets/projects.js',image='covers/banners/firefly.webp')
    highlights=[]
    for entry in PORTFOLIO[:2]:
        uid=entry['id']
        highlights.append(f'''<a class="mini-work" href="projects.html#{uid}">{sketch(uid,compact=True)}<div><small>{entry['type']}</small><h3>{entry['title']}</h3><span>{esc(entry['subject'])}</span></div>{icon('arrow')}</a>''')
    page('index','李思涵 Sihan Li · AI 应用开发与技术写作','李思涵的个人网站。项目案例、技术文章与 AI 应用开发实践，也收藏电影和游戏。',
         template('home',bench=template('bench'),work=''.join(highlights)+previews[0],picks=''.join(article(n,True,preview=True) for n in [19,11,12]),**COUNTS))


def proof_sheet():
    # Preserve the same intensities and test IDs as the interactive digit viewer.
    digits=[s for s in json.loads(read('lab/samples.json')) if s['label']==9 and s['pred']!=9]
    assert len(digits)==6
    return ''.join(f'''<a href="digits.html?sample={s["id"]}#lab"
        aria-label="查看样本 {s["id"]}，手写 9 被识别成 {s["pred"]}">
        <canvas width="28" height="28" aria-hidden="true" data-ink="{s["pixels"]}"></canvas>
        <span>{s["pred"]}</span></a>''' for s in digits)


def blog():
    log=json.loads(read('lab/comparison.json'))
    local=ART[19]
    rows=''
    for n in [0,5,10,15,32]:
        record=log['plain'][n]
        cost=f"{record['loss']:.4f}" if record['loss']>=.0001 else '&lt;0.0001'
        rows+=f'<tr><th scope="row"><a href="adapt.html?step={n}#training">{n} ↗</a></th><td>{cost}</td><td>{record["fixed"]} / 6</td><td>{record["correct"]}</td><td>{record["nines"]}</td></tr>'
    end=log['replay'][-1]
    story=template('forgetting',headline=local['headline'],date=local['date'],rows=rows,nines=end['nines'],right=end['correct'])
    page('forgetting',local['headline']+' · 李思涵',local['intro'],story,active='blog')
    tabs=[('全部文章',len(POSTS))]+[(t['name'],len(t['steps'])) for t in PATHS]
    topics=''.join(f'<a href="blog.html{"?topic="+esc(k) if i else ""}" data-topic="{esc(k) if i else ""}">{esc(k)} <small>{v}</small></a>' for i,(k,v) in enumerate(tabs))
    entries='\n'.join(article(p['cover']) for p in sorted(POSTS,key=lambda p:p['date'],reverse=True))
    sources=credits('yoimiya',[a['photo'] for a in POSTS if 'photo' in a],
        '手写数字来自站内 MNIST 实验，曲线来自两次微调的训练记录。代码与图解按各篇主题编排。')
    page('blog','技术博客 · 李思涵','按主题阅读 Agent 与 RAG、深度学习、Python、工程实践系列，直达小李同学_LSH 的 CSDN 原文。',
         template('blog',articles=entries,topics=topics,count=len(POSTS),chapter=chapter('blog'),
                  credits=sources,samples=proof_sheet(),chart=embedded('covers/adapter.svg','image/svg+xml'),
                  headline=esc(local['headline']),tag=local['tag'],intro=esc(local['intro'])),script='writing.js',image='covers/banners/yoimiya.webp')


def sheet(kind,k,title):
    game=kind=='game'
    n,slot=divmod(k,8 if game else 12)
    pack=f'{kind}-{n}'
    backup=f'public/{k}.jpg' if game else f'posters/{n}.webp'
    x=round(slot%4*100/3,5)
    y=slot//4*(100 if game else 50)
    style=f'--x:{x}%;--y:{y}%;--source:url(thumbs/{pack}.jpg)'
    return f'<div class="sheet {"game-art" if game else "poster"}" data-pack="{pack}" data-back="{backup}" style="{style}" aria-hidden="true"><span>{esc(title)}</span></div>'


def game_page():
    features=sorted((g for g in GAMES if g.get('featured')),key=lambda g:not g.get('best'))
    regular=[g for g in GAMES if g.get('regular')]
    first=features[0]
    groups=[g['category'] for g in GAMES]
    short={'策略与棋类':'策略棋类','竞速与节奏':'竞速节奏','冒险与角色扮演':'冒险角色'}
    genres=''.join(f'<option value="{esc(s)}">{esc(short.get(s,s))}</option>' for s in dict.fromkeys(groups))
    def release(g):
        if g['year'] is None:
            return '<span class="year">传统棋类</span>'
        records=[g,g['otherRelease']] if 'otherRelease' in g else [g]
        dates=[]
        for record in records:
            y=record['year']
            label=esc(record.get('edition','首发'))
            dates.append(f'<time datetime="{y}" title="{label} · {y} 年" aria-label="{label} {y} 年">{y}</time>')
        return '<span class="year">'+' / '.join(dates)+'</span>'

    def card(g,rail=False):
        k=g['image']
        name=esc(g['title'])
        art=sheet('game',k,g['title'])
        if rail:
            return f'<a class="frequent" data-id="{k}" href="public/{k}.jpg">{art}<span class="rail-caption"><b>{name}</b>{release(g)}</span></a>'
        ribbon='个人最佳' if g.get('best') else '神作' if g.get('featured') else '常玩' if g.get('regular') else ''
        chip=f'<small class="rank">{ribbon}</small>' if ribbon else ''
        tags=[esc(tag) for tag in g['tags'] if g['year'] is not None or tag!='棋类']
        summary=(tags[0] if tags else '')+(f'<span class="more-tag"> · {tags[1]}</span>' if len(tags)>1 else '')
        return f'''<a class="tile" data-id="{k}" href="public/{k}.jpg">
{art}<div class="tile-copy"><div><b>{name}</b>{chip}</div><small class="tile-meta">{release(g)}<span>{summary}</span></small></div></a>'''
    choices=''.join(f'''<button class="featured-choice" aria-pressed="{'true' if i==0 else 'false'}" aria-label="精选游戏 {i+1}，{esc(g["title"])}">{sheet("game",g["image"],g["title"])}</button>''' for i,g in enumerate(features))
    # Do not immediately repeat all the covers in the two rows above.
    ordered=sorted(GAMES,key=lambda g:bool(g.get('regular') or g.get('featured')))
    page('games','游戏墙 · 李思涵','从泰坦陨落 2 到童年页游，按发行年份、类型和玩法浏览游戏收藏，看看常玩的六款。',
         template('games',chapter=chapter('games',game=first,featured=choices),genres=genres,n_regular=len(regular),
                  n_best=len(features),n_classics=groups.count('童年'),regulars=''.join(card(g,True) for g in regular),
                  all_games='\n'.join(map(card,ordered)),**COUNTS),script='assets/games.js',image=first['featured'])


def archives():
    game_page()
    first=''.join(f'''<div class="movie"><a href="https://movie.douban.com/subject/{uid}/" target="_blank" rel="noopener noreferrer" title="{esc(t)} · 豆瓣详情">{sheet("film",k,t)}<b>{esc(t)}</b><small>{y or "年份未收录"}　↗</small></a></div>''' for uid,t,y,k in MOVIES[:24])
    page('movies','电影放映室 · 李思涵','按片名与年代浏览电影和剧集，随机重温或收藏到浏览器的本地片单。',
         template('movies',first=first,chapter=chapter('movies'),**COUNTS),script='catalog.js',image='posters/shawshank.jpg')


def check_data():
    assert len({p['id'] for p in PORTFOLIO})==len(PORTFOLIO)
    assert all(p.get('related') in {r['id'] for r in PORTFOLIO} for p in PORTFOLIO if p.get('related'))
    assert len({r['doi'] for r in PORTFOLIO if 'doi' in r})==3
    assert len(ART)==len(POSTS)==len({a['id'] for a in POSTS})
    assert sorted(ART)==sorted(n for t in PATHS for n in t['steps'])
    for t in PATHS:
        assert all(ART[n]['tag']==t['name'] for n in t['steps'])
    for a in POSTS:
        assert (a.get('local') and a['id']=='forgetting') or a['id'].isdigit()
        date.fromisoformat(a['date'])
        if 'photo' in a:
            photo(a['photo'])
        else:
            ET.parse(ROOT/f"covers/{a.get('art',a['cover'])}.svg")
    assert len({g['image'] for g in GAMES})==len(GAMES)
    assert sum(bool(g.get('best')) for g in GAMES)==1
    assert all(g.get('featured') for g in GAMES if g.get('best'))
    for g in GAMES:
        assert g['note'] and g['tags'] and g['alias'] and isinstance(g['image'],int)
        years=[g['year']]
        if 'otherRelease' in g:
            assert g.get('edition') and g['otherRelease']['edition'], g['title']
            years.append(g['otherRelease']['year'])
        if g['year'] is None:
            assert g['category']=='策略与棋类' and len(years)==1 and not g.get('featured'), g['title']
        else:
            assert all(type(y)==int and 1900<=y<=date.today().year for y in years), g['title']
        if 'featuredYear' in g:
            assert g.get('featured') and g['featuredYear'] in years, g['title']
        assert len(g['tags'])==len(set(g['tags']))
        if g.get('featured'):
            assert g.get('en')
        assert (ROOT/f"public/{g['image']}.jpg").is_file(), g["title"]
        for fmt in ('jpg','avif'):
            assert (ROOT/f"thumbs/game-{g['image']//8}.{fmt}").is_file()
        if g.get("featured"):
            assert (ROOT/g["featured"]).is_file(), g["title"]
    assert len(MOVIES)+len(TV)==len({x[0] for x in MOVIES+TV})
    for uid,t,y,k in MOVIES+TV:
        for fmt in ('jpg','avif'):
            assert (ROOT/f"thumbs/film-{k//12}.{fmt}").is_file()
        assert type(uid)==int and type(y)==int and t and (ROOT/f"posters/{k//12}.webp").exists(), t


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    check_data()
    workpages()
    blog()
    archives()
    page('404','找不到页面 · 李思涵','返回个人主页。',template('missing'))
    for f,html in OUT.items():
        if args.check:
            assert read(f)==html, f+' is stale; run python3 build.py'
        else:
            (ROOT/f).write_text(html,encoding="utf8")
    print(sum(f.endswith('.html') for f in OUT),'pages',len(POSTS),'articles',len(MOVIES)+len(TV),'screen titles',len(GAMES),'games')
