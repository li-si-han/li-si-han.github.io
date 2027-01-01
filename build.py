"""Render static GitHub Pages documents from the shared public catalog."""
import argparse
import json
import re
from datetime import date
from html import escape as esc
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
DOMAIN = "https://li-si-han.github.io/"
VERSION = "s2"
PAGES = {"index":"主页", "blog":"博客", "projects":"项目", "movies":"电影", "games":"游戏"}
OUT = {}


def read(name):
    return (ROOT / name).read_text(encoding="utf8")


def data(name):
    return json.loads(read(f"content/{name}.json"))


def icon(name):
    lines = {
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


def page(key, title, description, body, *, active=None, script="", image="assets/rooftop.webp"):
    nav = []
    for slug, label in PAGES.items():
        link = './' if slug=='index' else slug+'.html'
        here = ' aria-current="page"' if slug==(active or key) else ''
        nav.append(f'<a href="{link}"{here}>{label}</a>')
    head = f'<script src="{script}?v={VERSION}" defer></script>' if script else ''
    html = template("base",title=esc(title),description=esc(description),page=key,nav=''.join(nav),
                    canonical=DOMAIN+('' if key=='index' else key+'.html'),body=body,image=image,
                    version=VERSION,css="archive.css" if key in ('movies','games') else 'writing.css',script=head)
    if key=='404':
        html=html.replace('<head>','<head><base href="/"><meta name="robots" content="noindex">').replace('href="#top"', 'href="./"')
        html=html.replace('href="#content"','href="#content" onclick="event.preventDefault();document.getElementById(&quot;content&quot;).focus()"').replace('回到顶部','返回主页')
    OUT[key+'.html']=html


POSTS = data('articles')
WORK = data('projects')
PATHS = data('topics')
GAMES = data('games')
MOVIES, TV = data('cinema')
ART = {a["cover"]:a for a in POSTS}
COUNTS = dict(movies=len(MOVIES),shows=len(TV),games=len(GAMES))


def article(n, compact=False):
    a=ART[n]
    url='https://sihanli.blog.csdn.net/article/details/'+a['id']
    attrs=f'href="{url}" rel="noopener noreferrer" target="_blank"'
    if compact:
        return f'''<a class="pick" {attrs}><span><small>{esc(a["tag"])}　/　{a["date"].replace("-",".")}</small><b>{esc(a["headline"])}</b></span>{icon("out")}</a>'''
    archive_title = esc(a["title"])
    return f'''<a class="story" {attrs} data-id="{n}" data-topic="{esc(a['tag'])}" title="{archive_title}">
<img class="cover" src="covers/{n}.svg" width="720" height="400" alt="" loading="lazy">
<div><small>{esc(a["series"])}<time>{a["date"]}</time></small><h3>{esc(a["headline"])} {icon("out")}</h3><p>{esc(a["intro"])}</p></div></a>'''


def figure(w):
    alt='舆情系统数据流程' if w['id']=='weibo' else 'LoRA 低秩更新原理'
    return f'<img class="diagram" src="covers/{w["id"]}.svg" alt="{alt}" width="720" height="400">'


def workpages():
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
    page('projects','项目与竞赛 · 李思涵','从微博舆情分析到大模型推理微调，查看项目过程、设计取舍和交互示例。',template('projects',cards=''.join(cases)))
    page('index','李思涵 Sihan Li · AI 应用开发与技术写作','李思涵的个人网站。项目案例、技术文章与 AI 应用开发实践，也收藏电影和游戏。',
         template('home',work=''.join(previews),picks=''.join(article(n,True) for n in [11,12,9]),**COUNTS))


def blog():
    tabs=[('全部文章',len(POSTS))]+[(t['name'],len(t['steps'])) for t in PATHS]
    topics=''.join(f'<a href="blog.html{"?topic="+esc(k) if i else ""}" data-topic="{esc(k) if i else ""}">{esc(k)} <span>{v}</span></a>' for i,(k,v) in enumerate(tabs))
    entries='\n'.join(article(p['cover']) for p in sorted(POSTS,key=lambda p:p['date'],reverse=True))
    page('blog','技术博客 · 李思涵','按主题阅读 Agent 与 RAG、深度学习、Python、工程实践系列，直达小李同学_LSH 的 CSDN 原文。',
         template('blog',articles=entries,topics=topics,count=len(POSTS)),script='writing.js')


def archives():
    original=next(g for g in GAMES if g.get('featured'))
    genres=''.join(f'<option>{esc(s)}</option>' for s in dict.fromkeys(g["category"] for g in GAMES))
    games='\n'.join(f'''<a class="tile" data-genre="{esc(g['category'])}" data-id="{g['image']}" href="public/{g['image']}.jpg">
<img src="public/{g['image']}.jpg" width="460" height="215" loading="lazy" alt=""><b>{esc(g['title'])}</b></a>''' for g in GAMES)
    page('games','游戏墙 · 李思涵','搜索游戏收藏，浏览泰坦陨落 2、永劫无间与守望先锋等游戏。',template('games',slide_count=f"{sum(bool(g.get('featured')) for g in GAMES):02d}",game_img=original['featured'],game_name=esc(original['title']),all_games=games,genres=genres,**COUNTS),script='assets/games.js',image=original['featured'])
    first=''.join(f'<a href="https://movie.douban.com/subject/{uid}/" target="_blank" rel="noopener">{esc(t)} ↗</a>' for uid,t,y,k in MOVIES[:24])
    page('movies','电影放映室 · 李思涵','按片名与年代浏览电影和剧集，随机重温或收藏到浏览器的本地片单。',
         template('movies',first=first,**COUNTS),script='catalog.js',image='posters/shawshank.jpg')


def check_data():
    assert len(ART)==len(POSTS)==len({a['id'] for a in POSTS})
    assert sorted(ART)==sorted(n for t in PATHS for n in t['steps'])
    for t in PATHS:
        assert all(ART[n]['tag']==t['name'] for n in t['steps'])
    for a in POSTS:
        assert a['id'].isdigit()
        date.fromisoformat(a['date'])
        ET.parse(ROOT/f"covers/{a['cover']}.svg")
    assert len({g['image'] for g in GAMES})==len(GAMES)
    for g in GAMES:
        assert (ROOT/f"public/{g['image']}.jpg").is_file(), g["title"]
        if g.get("featured"):
            assert (ROOT/g["featured"]).is_file(), g["title"]
    assert len(MOVIES)+len(TV)==len({x[0] for x in MOVIES+TV})
    for uid,t,y,k in MOVIES+TV:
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
    print(len(OUT),'pages',len(POSTS),'articles',len(MOVIES)+len(TV),'screen titles',len(GAMES),'games')
