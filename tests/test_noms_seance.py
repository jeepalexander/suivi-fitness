"""1.8.146 : aucun nom d'exercice (français ni anglais) ne déborde dans l'onglet Séance, à 360 et 390 px (le nom tient sur une ligne, sans « … »)."""
import os, re, sys
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'langue.js'), encoding='utf-8').read()
paires = re.findall(r'^\s+\d+: \["([^"]+)", "([^"]+)"\]', src, re.M)
fr, en = [a for a, b in paires], [b for a, b in paires]
with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w in (360, 390):
        ctx, pg, errs = newpage(br, w=w, pref='light')
        pg.goto(url); pg.wait_for_timeout(600); pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(300)
        for etat in ('fermé', 'ouvert'):
            if etat == 'ouvert':
                pg.evaluate("(()=>{const t=document.querySelector('.exercise-item');if(!t.classList.contains('open'))t.querySelector('.ex-toggle').click()})()"); pg.wait_for_timeout(200)
            for langue, noms in (('français', fr), ('anglais', en)):
                r = pg.evaluate("""names=>names.map(n=>{const e=document.querySelector('.exercise-item .ex-name');e.textContent=n;return [n,e.scrollWidth-e.clientWidth]})""", noms)
                coupes = [(n, d) for n, d in r if d > 0.5]
                ok(f'{w} px, exercice {etat} : les {len(noms)} noms {langue} tiennent sur une ligne', not coupes, coupes)
        ctx.close()
    br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
