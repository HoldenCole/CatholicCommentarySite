# Draws the Glossa icon (an open book laid out like the Glossa Ordinaria, under the Dominican cross fleury)
# and the other options that were considered. PNGs are rendered from src/icons/*.svg with a headless browser.
#   python3 scripts/make-icons.py
import os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '.cache', 'icon-options')
os.makedirs(OUT, exist_ok=True)

INK = '#17171a'     # Dominican black
CREAM = '#f4ede0'   # white habit / vellum
GOLD = '#c79a3b'
RED = '#9c2a2a'     # rubric red

# one arm of a cross fleury, pointing up, centre (50,50); scaled by s about centre
ARM = ('M46.5 50 V31 C41 31.5 36 28 35.5 22.5 C39 24.5 42.5 24 44.5 21.5 '
       'C44 16 46.5 11.5 50 7.5 C53.5 11.5 56 16 55.5 21.5 C57.5 24 61 24.5 64.5 22.5 '
       'C64 28 59 31.5 53.5 31 V50 Z')

def cross_fleury(cx, cy, size, fill, split=None):
    """cross fleury centred at cx,cy, `size` = full width; split = second colour for the Dominican counterchange"""
    s = size / 85.0
    g = f'<g transform="translate({cx - 50 * s} {cy - 50 * s}) scale({s})">'
    for a in (0, 90, 180, 270):
        g += f'<path d="{ARM}" fill="{fill}" transform="rotate({a} 50 50)"/>'
        if split:  # right half of each arm in the second colour
            g += (f'<clipPath id="c{a}{cx}{cy}"><rect x="50" y="0" width="50" height="50" transform="rotate({a} 50 50)"/></clipPath>'
                  f'<path d="{ARM}" fill="{split}" clip-path="url(#c{a}{cx}{cy})" transform="rotate({a} 50 50)"/>')
    g += f'<rect x="46.5" y="46.5" width="7" height="7" fill="{fill}"/></g>'
    return g

def lines(x, y, w, n, gap, h, color, ragged=False):
    out = ''
    for i in range(n):
        ww = w * (0.72 if ragged and i == n - 1 else 1)
        out += f'<rect x="{x}" y="{y + i * gap}" width="{ww}" height="{h}" rx="{h / 2}" fill="{color}"/>'
    return out

def open_book(page_fill, edge, text_main, text_gloss, gloss=True, rubric=None):
    """open book seen from above, pages with the Glossa layout (central text, gloss in the margins)"""
    s = ''
    # page block / cover edge
    s += f'<path d="M14 30 Q32 25 50 31 Q68 25 86 30 V78 Q68 73 50 79 Q32 73 14 78 Z" fill="{edge}"/>'
    s += f'<path d="M17 27 Q33 22 49 28 V75 Q33 70 17 74 Z" fill="{page_fill}"/>'
    s += f'<path d="M83 27 Q67 22 51 28 V75 Q67 70 83 74 Z" fill="{page_fill}"/>'
    for side in (0, 1):
        # central column (Scripture): bold lines; margins (gloss): fine lines
        if side == 0:
            cx, gx1, gx2 = 26.5, 19.5, 41.5
        else:
            cx, gx1, gx2 = 61.5, 54.5, 76.5
        y0 = 34 if side == 0 else 34
        s += lines(cx, y0, 12, 7, 5, 2.6, text_main)
        if gloss:
            s += lines(gx1, y0 - 1, 5, 9, 4, 1.3, text_gloss)
            s += lines(gx2, y0 - 1, 5, 9, 4, 1.3, text_gloss)
        if rubric:
            s += f'<rect x="{cx}" y="{y0 - 0.2}" width="3.2" height="3" rx="0.6" fill="{rubric}"/>'
    s += f'<rect x="49.3" y="28" width="1.4" height="48" fill="{edge}" opacity=".35"/>'
    return s

def wrap(body, bg, rx=22):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="{rx}" fill="{bg}"/>{body}</svg>\n'

options = {}

# A · The glossed page: an open book laid out like the Glossa Ordinaria, Dominican black, vellum, red rubric
options['A-glossed-page'] = wrap(open_book(CREAM, '#000', INK, '#8b8175', rubric=RED), INK)

# B · Black book, cross fleury: a closed Gospel book in Dominican black with the cross fleury, gilt edges
b = (f'<rect x="24" y="14" width="54" height="72" rx="5" fill="{GOLD}"/>'
     f'<rect x="22" y="12" width="52" height="72" rx="5" fill="{INK}"/>'
     f'<rect x="22" y="12" width="7" height="72" rx="3" fill="#000"/>'
     f'<rect x="33" y="19" width="35" height="58" rx="2" fill="none" stroke="{GOLD}" stroke-width="1.2"/>'
     + cross_fleury(50.5, 48, 26, CREAM))
options['B-black-book'] = wrap(b, CREAM)

# C · Glossed page under the cross fleury: open book + Dominican black-and-white cross above it
c = open_book(CREAM, '#000', INK, '#8b8175') .replace('translate', 'translate')
c = f'<g transform="translate(0 9)">{c}</g>' + cross_fleury(50, 21, 24, CREAM)
options['C-book-and-cross'] = wrap(c, INK)

# D · Book with the sun of Aquinas: open book with a gold sun rising behind it
rays = ''.join(f'<rect x="49" y="6" width="2" height="12" rx="1" fill="{GOLD}" transform="rotate({a} 50 40)"/>' for a in range(-80, 81, 20))
d = rays + f'<circle cx="50" cy="40" r="13" fill="{GOLD}"/>' + f'<g transform="translate(0 10)">{open_book(CREAM, "#000", INK, "#8b8175", rubric=RED)}</g>'
options['D-book-and-sun'] = wrap(d, INK)

for name, svg in options.items():
    open(f'{OUT}/{name}.svg', 'w').write(svg)
print('\n'.join(options))

# ---- final: option C, for the app
ICONS = os.path.join(HERE, '..', 'src', 'icons')
content = f'<g transform="translate(0 9)">{open_book(CREAM, "#000", INK, "#8b8175")}</g>' + cross_fleury(50, 21, 24, CREAM)
open(f'{ICONS}/icon.svg', 'w').write(wrap(content, INK, rx=22))
# maskable: full-bleed background, artwork inside the central safe zone
open(f'{ICONS}/maskable.svg', 'w').write(wrap(f'<g transform="translate(11 11) scale(0.78)">{content}</g>', INK, rx=0))
