"""Technical illustrations and public portfolio views for the static site."""
from html import escape as esc
from pathlib import Path
from math import sin, cos

HERE = Path(__file__).resolve().parent


def masthead(page):
    if page == 'blog':
        sheets=[]
        for n in range(26):
            x=85-3*n
            y=73+5*n
            k=149-4*n
            sheets.append(f'<path d="M{x} {y}Q{k} {n*6-12} 342 {164+n*3.5} Q{690-k} {n*6-28} {688-x} {y-3}"/>')
        dots=''.join(f'<rect x="{420+(97*i)%195}" y="{9+(7*i*i+19*i)%70}" width="{1+i%4}" height="{1+i%4}" opacity=".{2+i%8}"/>' for i in range(27))
        return (HERE/'templates/book.svg').read_text().replace('{{pages}}',''.join(sheets)).replace('{{dust}}',dots)
    rays=''.join(f'<path d="M{j*4} -124L{j*22} {65-abs(j)*10}"/>' for j in range(-6,7))
    return (HERE/'templates/optics.svg').read_text().replace('{{rays}}',rays)


def sketch(key):
    # Purpose-drawn explanatory figures, not screenshots or measured traces.
    bg,stroke,accent='#122f47','#80e2eb','#ffad6b'
    if key=='light':
        stems=''.join(f'<path d="M{x} 32V204" stroke-width="{w}"/>' for x,w in [(214,6),(232,13),(250,4),(269,17),(292,6),(304,4),(322,12),(342,5),(359,17),(380,5),(399,12),(417,4),(430,7)])
        strokes=f'<g transform="translate(1 0) skewX(-9)">{stems}</g><path d="M44 117h93m312 0h109" stroke-dasharray="4 6"/><rect x="468" y="86" width="90" height="63" rx="9"/><circle cx="513" cy="117" r="22"/>'
        warm='<path d="M20 83h20v41h22V83h23v41h12v-41h17v41h40m10-82v-16h21m247 0h21v16M164 196v16h21m247 0h21v-16"/><circle cx="513" cy="117" r="11"/>'
    elif key=='dunhuang':
        bg,stroke,accent='#133c40','#85cfc2','#ffc27f'
        petal='<path d="M0-23Q-38-54 0-102Q38-54 0-23M0-61Q-16-77 0-87Q16-77 0-61Z"/>'
        strokes=''.join(f'<g transform="translate(300 120) rotate({i*30})">{petal}</g>' for i in range(12))
        warm='<circle cx="300" cy="120" r="111"/><circle cx="300" cy="120" r="16"/>'+''.join(f'<path transform="translate(300 120) rotate({i*30+15})" d="M0-18Q-19-45 0-66Q19-45 0-18Z"/>' for i in range(12))
        strokes+=''.join(f'<circle cx="{x}" cy="120" r="{r}" opacity=".45"/>' for x in [0,600] for r in range(60,170,13))
    elif key in ('freight','library'):
        if key=='library':
            bg,stroke,accent='#352d47','#c8b4f8','#ffce72'
        racks=''.join(f'<path d="M{x} 28h54v{h}h-54Z M{x+11} 38v{h-20}m14 0V38m14 0v{h-20}"/>' for x,h in [(72,130),(168,75),(264,140),(360,75),(456,94)])
        strokes=racks+'<path d="M55 18H533V218H55Z" opacity=".5"/>'
        warm='<path stroke-dasharray="7 6" d="M96 186H148V135H243V191H341V138H431V166H497"/><circle cx="96" cy="186" r="6"/><rect x="476" y="152" width="42" height="28" rx="6"/><path d="M518 158h18m-18 16h18"/>'
    elif key=='reflection':
        strokes='<path d="M60 29H170L323 178H221Z M238 178L431 54H506L311 178Z" stroke-dasharray="4 7"/><path d="M46 26H182M405 44h126v15H405z"/>'
        warm='<path d="M111 29L277 178L467 54 M245 171l32 7-5-26m161-97 34-1-8 22M160 183h235"/>'
        warm+=''.join(f'<path d="M{x} 190l-14 14"/>' for x in range(174,398,14))
    elif key=='inspection':
        strokes='<path d="M10 202H590M90 200V95l91-51v51l93-51v51l94-51v50h97l7-70h40l9 176M90 120h431"/>'
        strokes+=''.join(f'<rect x="{x}" y="142" width="51" height="33"/>' for x in range(114,498,66))
        warm='<path d="M245 145v-19h25m57 0h24v19m0 28v18h-24m-57 0h-25v-18"/><circle cx="298" cy="158" r="12"/>'
    elif key in ('travel','tour','wuhan'):
        bg,stroke,accent=('#0e3f43','#7dd7d9','#ffb876') if key=='travel' else ('#1e3055','#9bbaf7','#fbcf8e')
        water=''.join(f'<path opacity=".62" d="M0 {y}Q95 {y-86} 230 {y-41}T600 {y-115}"/>' for y in range(177,239,9))
        pin='<path d="M0 0C-75-82 75-82 0 0Z"/><circle cy="-37" r="8"/>'
        if key=='wuhan':
            strokes=water+'<path d="M115 86H506M184 86V37h16v49m210 0V37h16v49M118 85Q160 82 184 37M200 37Q285 123 410 37M426 37Q450 80 506 85"/>'
            warm='<path d="M78 88h450M188 87v60m232-60v64M184 32h16m210 0h16"/>'
        else:
            strokes=water+'<path stroke-dasharray="6 7" d="M121 142C113 195 301 216 296 148S483 83 466 121"/>'
            warm=f'<g transform="translate(121 142)">{pin}</g><g transform="translate(466 121)">{pin}</g>'
            if key=='travel':
                warm+='<path d="M231 23h136v66h-39l-19 18V89h-78zM249 46h90m-90 18h60"/>'
            else:
                warm+='<path d="M296 20l18 36 39 7-30 28 8 39-35-19-35 19 8-39-30-28 39-7Z"/>'
    elif key=='survey':
        bg,stroke,accent='#482837','#f7b49b','#ffe3a4'
        strokes='<path d="M231 90C182 33 263 1 273 51Q300 40 327 51C337 1 418 33 369 90C413 208 187 208 231 90Z"/><ellipse cx="300" cy="134" rx="32" ry="23"/>'
        warm='<path d="M286 125h28l-14 11Z M300 136v6m-13-1q6 10 13 1q6 9 13-1M113 115q-63-52-16-61q11-1 16 9q7-12 19-9q42 11-19 61Z"/><circle cx="264" cy="98" r="4"/><circle cx="336" cy="98" r="4"/><path d="M481 110v45m-22-22h44M510 66v20m-10-10h20"/>'
    elif key=='acoustics':
        strokes=''.join(f'<path d="M{i} {120-h:.1f}v{h*2:.1f}"/>' for i in range(22,580,6) for h in [4+abs(sin(i/47)*cos(i/15))*90])
        warm='<path d="M20 120H580" stroke-dasharray="4 5"/>'
    elif key=='occ':
        strokes=''.join(f'<path d="M{x} 35v168" stroke-width="{4+x%11}"/>' for x in range(40,300,20))
        warm='<path d="M323 34h214v166H323zM323 166l84-86 45 67 26-32 59 57"/><circle cx="473" cy="80" r="17"/>'
    elif key=='vehicle':
        car='<path d="M73 148l19-44 96-9 58-48h135l82 49 67 14 8 38h-32m-68 0H201m-68 0H73m147-53h208l-56-37h-118zM312 60v32"/><circle cx="167" cy="151" r="32"/><circle cx="472" cy="151" r="32"/>'
        strokes=car
        warm=f'<g transform="translate(-8 -7)" opacity=".76">{car}</g>'
    else:
        raise KeyError(key)
    return f'''<svg class="sketch diagram" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 240" fill="none" stroke-linejoin="round"><rect width="600" height="240" fill="{bg}"/><path stroke="{stroke}" opacity=".11" d="M0 60h600M0 120h600M0 180h600M100 0v240M200 0v240M300 0v240M400 0v240M500 0v240"/><g stroke="{stroke}" stroke-width="2">{strokes}</g><g stroke="{accent}" stroke-width="3">{warm}</g></svg>'''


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
