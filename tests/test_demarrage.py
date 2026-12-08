# Copyright (c) 2026 Jean-Philippe Alexander. Mon Carnet de Salle.
# SPDX-License-Identifier: PolyForm-Strict-1.0.0 (voir LICENSE et NOTICE)
"""Écran de démarrage (1.8.167) : logo, nom, quatre arguments en manuscrit, retiré une fois l'app prête."""
import sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from harness import *

res = []
def check(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        ctx, pg, errs = newpage(br, 390, 844, pref=scheme)
        pg.add_init_script("window.__splashMin=1500")
        pg.goto(base + 'index.html'); pg.wait_for_timeout(400)
        r = pg.evaluate("""(()=>{const s=document.getElementById('splash');if(!s)return null;const c=getComputedStyle(s);const l=[...s.querySelectorAll('.splash-line')].map(e=>e.textContent);
          return {l, name:s.querySelector('.splash-name').textContent, img:!!s.querySelector('img[src$="icon-512.png"]'), fixed:c.position, bg:c.backgroundColor, font:getComputedStyle(s.querySelector('.splash-line')).fontFamily}})()""")
        check(f'[{scheme}] écran de démarrage affiché : logo, nom, 4 lignes', bool(r) and r['img'] and r['name'] == 'Mon Carnet de Salle' and r['l'] == ['pratique', 'ergonomique', 'confidentiel', 'et surtout gratuit !'], r)
        check(f'[{scheme}] fond du thème et écriture manuscrite', bool(r) and r['bg'] == {'light': 'rgb(255, 255, 255)', 'dark': 'rgb(14, 14, 17)'}[scheme] and 'Caveat' in r['font'], r)
        pg.wait_for_timeout(2300)
        check(f'[{scheme}] retiré une fois l\'app prête (après la durée minimale)', pg.evaluate("!document.getElementById('splash')"))
        check(f'[{scheme}] aucune erreur JS', not errs, errs)
        ctx.close()
    br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
