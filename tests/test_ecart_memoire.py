"""Programmes (1.7.70–1.7.73, 1.8.62) : 16 px entre le bas de l'accueil et le menu ; entre la tuile active et « En mémoire », seulement section-gap (28 px),
détail fermé comme ouvert (et 28 px, inchangés, entre la tuile et son détail), programme comme séance libre, à 390 et 360 px, clair et sombre."""
import sys
from harness import Srv, newpage, sync_playwright

res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:200])


GAP = """(()=>{const t=document.querySelector('.prog-mem-title'),a=t.previousElementSibling;
  return Math.round(t.getBoundingClientRect().top-a.getBoundingClientRect().bottom)})()"""

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        for w in (390, 360):
            ctx, pg, errs = newpage(br, w=w, pref=scheme, scheme=scheme)
            pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
            ok(f'[{scheme} {w}] détail fermé : 34 px (section-gap, 28 avant le nombre d\'or)', pg.evaluate(GAP) == 34, pg.evaluate(GAP))
            r = pg.evaluate("(()=>{const h=[...document.getElementById('program-overview').children].filter(e=>e.getBoundingClientRect().height>0).pop().getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect(),s=document.getElementById('app-scroll');return [Math.round(n.top-h.bottom),s.scrollHeight-s.clientHeight]})()")
            ok(f'[{scheme} {w}] 16 px entre le bas de l\'accueil et le menu (1.8.198, plus d\'astuce), rien ne dépasse', r == [16, 0], r)
            pg.evaluate("programDetailOpen=true; renderProgramOverview(); 0"); pg.wait_for_timeout(200)
            # 1.8.118 : le détail est une page à part (plus sous la tuile)
            ok(f'[{scheme} {w}] détail ouvert : page à part, plus de tuile', pg.evaluate("document.body.dataset.pview") == 'detail'
               and not pg.evaluate("!!document.querySelector('.prog-tile, .prog-hint')"))
            ok(f'[{scheme} {w}] aucune erreur JavaScript', not errs, errs)
            ctx.close()
    br.close()
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
