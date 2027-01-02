"""Photography and public portfolio views for the static site."""
import json
from html import escape as esc
from pathlib import Path

HERE = Path(__file__).resolve().parent
PHOTOS = json.loads((HERE/'content/photos.json').read_text(encoding='utf8'))


def photo(key, small=False):
    stem = 'thumb-'+key if small else key
    path = f'covers/photo/{stem}.webp'
    assert (HERE/path).is_file() and key in PHOTOS, path
    return path


BANNERS = {
    'yoimiya': ('《原神》宵宫与稻妻的夏夜烟花', 'https://uploadstatic-sea.mihoyo.com/contentweb/20210817/2021081710584568719.jpg'),
    'firefly': ('《崩坏：星穹铁道》流萤与仙女棒', 'https://thenerdstash.com/all-firefly-ascension-and-trace-materials-in-honkai-star-rail/')
}


def masthead(key, src):
    fallback = f'covers/banners/{key}.webp'
    assert (HERE/fallback).is_file()
    width, height = (1600, 900) if key=='yoimiya' else (1200, 675)
    return f'''<picture class="mast-photo chapter-art">
 <source type="image/avif" srcset="{src}">
 <img src="{fallback}" alt="{BANNERS[key][0]}" fetchpriority="high" width="{width}" height="{height}">
</picture>'''


def credits(banner, keys, intro):
    name, source = BANNERS[banner]
    items = [f'<li><a href="{source}" target="_blank" rel="noopener noreferrer">页头 · {name} © HoYoverse ↗</a></li>']
    for k in keys:
        meta = PHOTOS[k]
        name = esc(meta['by'])
        items.append(f'<li><a href="{esc(meta["url"])}" target="_blank" rel="noopener noreferrer">{esc(meta["alt"])} · {name} ↗</a></li>')
    return f'''<details class="credits"><summary>封面与配图来源</summary><p>{intro}页头为游戏画面。下方摄影作品采用
<a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">Unsplash 许可</a>。</p>
<ul>{''.join(items)}</ul></details>'''


def sketch(key, compact=False):
    """The split view overlays a pattern in CSS without modifying the photograph."""
    alt = '' if compact or key=='light' else esc(PHOTOS[key]['alt'])+'（题材配图）'
    img = f'<img class="sketch diagram photo-{key}" src="{photo(key, compact)}" width="960" height="404" loading="lazy" alt="{alt}">'
    if key!='light' or compact:
        return img
    img = img.replace('loading="lazy"', 'fetchpriority="high"')
    return f'''<figure class="compare" style="--cut:48%" aria-label="江边城市夜景的条纹模拟与原图对比">
 <picture><source type="image/avif" srcset="thumbs/light.avif">{img}</picture>
 <div class="bands" aria-hidden="true"></div>
 <figcaption><span>条纹模拟</span><span>原图</span></figcaption>
 <div class="divider" aria-hidden="true"><span>‹ ›</span></div>
 <input class="interactive" type="range" min="0" max="100" value="48" aria-label="拖动对比条纹模拟和原图">
</figure>'''


def directory(entries,patents,out):
    archive=[p for p in entries if p['kind']=='项目']
    papers=[p for p in entries if p['kind']=='论文']
    types=['国家级大创','湖北省大创','校级重点','竞赛作品']
    filters='<button aria-pressed="true" data-scope="">全部</button>'+''.join(f'<button aria-pressed="false" data-scope="{k}">{k}</button>' for k in types)
    rows=''
    for n,p in enumerate(archive,1):
        notes=''.join(f'<li>{esc(t)}</li>' for t in p['notes'])
        more=f'<a href="#{p["related"]}">相关论文 ↓</a>' if p.get('related') else ''
        rows+=f'''<details class="dossier" id="{p["id"]}" data-kind="{esc(p["type"])}">
<summary><small>{n:02d}</small><b>{esc(p["title"])}</b><span>{esc(p["type"])}</span></summary>
<div class="study">{sketch(p["id"])}<div class="study-text"><small>{esc(p["caption"])}</small>
<h3>{esc(p["subject"])}</h3><p>{esc(p["summary"])}</p><ul>{notes}</ul>
<div class="refs">{more}<a href="#{p["id"]}" class="permalink" aria-label="复制链接 · {esc(p["title"])}">复制链接</a></div></div></div></details>'''
    research=''
    for p in papers:
        research+=f'''<article id="{p['id']}">{sketch(p['id'])}
<small>{esc(p['type'])} · 第二作者</small><h3>{esc(p['title'])}</h3>
<p>{esc(p['summary'])}</p><a href="https://doi.org/{p['doi']}" target="_blank" rel="noopener noreferrer"><span lang="en">{esc(p['subject'])}</span>{out}</a></article>'''
    ip=''.join(f'<li id="patent-{i}"><span>{esc(title)}</span><small>{esc(role)}</small></li>' for i,(title,role) in enumerate(patents,1))
    return dict(filters=filters,rows=rows,research=research,patents=ip,numrecords=len(archive),papers=len(papers),inventions=len(patents))
