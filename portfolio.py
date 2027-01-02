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


def masthead(key):
    mobile = f'covers/photo/{key}-sm.webp'
    assert (HERE/mobile).is_file(), mobile
    return f'''<picture class="mast-photo">
 <source media="(max-width:740px)" srcset="{mobile}">
 <img src="{photo(key)}" alt="" fetchpriority="high" width="1480" height="614">
</picture>'''


def credits(keys, intro):
    items = []
    for k in keys:
        meta = PHOTOS[k]
        name = esc(meta['by'])
        items.append(f'<li><a href="{esc(meta["url"])}" target="_blank" rel="noopener noreferrer">{esc(meta["alt"])} · {name} ↗</a></li>')
    return f'''<details class="credits"><summary>封面与配图来源</summary><p>{intro}摄影作品采用
<a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">Unsplash 许可</a>。</p>
<ul>{''.join(items)}</ul></details>'''


def sketch(key, compact=False):
    """The split view overlays a pattern in CSS without modifying the photograph."""
    alt = '' if compact or key=='light' else esc(PHOTOS[key]['alt'])+'（题材配图）'
    img = f'<img class="sketch diagram photo-{key}" src="{photo(key, compact)}" width="960" height="404" loading="lazy" alt="{alt}">'
    if key!='light' or compact:
        return img
    return f'''<figure class="compare" style="--cut:48%" aria-label="江边城市夜景的条纹模拟与原图对比">
 {img}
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
<div class="refs">{more}<a href="#{p["id"]}" class="permalink" aria-label="项目链接 · {esc(p["title"])}">项目链接 ↗</a></div></div></div></details>'''
    research=''
    for p in papers:
        research+=f'''<article id="{p['id']}">{sketch(p['id'])}
<small>{esc(p['type'])} · 第二作者</small><h3>{esc(p['title'])}</h3>
<p>{esc(p['summary'])}</p><a href="https://doi.org/{p['doi']}" target="_blank" rel="noopener noreferrer"><span lang="en">{esc(p['subject'])}</span>{out}</a></article>'''
    ip=''.join(f'<li><span>{esc(title)}</span><small>{esc(role)}</small></li>' for title,role in patents)
    return dict(filters=filters,rows=rows,research=research,patents=ip,numrecords=len(archive),papers=len(papers),inventions=len(patents))
