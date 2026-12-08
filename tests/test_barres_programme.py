"""1.8.147 : « Progression par programme » : le picto 1× a la même taille que la flèche des programmes (32 px) et toutes les barres
ont le même début et la même fin ; idem « Progression par séance » (A, B, C). 360 et 390 px, clair et sombre."""
import sys
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

HTML = """(()=>{
  const row = (pill, label, cls, w, v) => `<div class="progress-row${label ? ' named' : ''}">${pill}${label ? `<span class="progress-name">${label}</span>` : ''}<div class="bar-track"><div class="bar-fill ${cls}" style="width:${w}%"></div></div><span class="stat-value ${v>=0?'positive':'negative'}">${v>=0?'\\u25b2':'\\u25bc'} ${Math.abs(v)} %</span></div>`;
  const prog = row(`<span class="mem-ico small">${SWAP_SVG}</span>`, 'Hypertrophie', 'neutral', 100, 84)
    + row('<span class="type-pill type-pill-libre small">1×</span>', 'Tonus &amp; force', 'neutral', 6, -5)
    + row(`<span class="mem-ico small">${SWAP_SVG}</span>`, 'Prise de masse', 'neutral', 3, -2);
  const seance = row('<span class="type-pill type-pill-A small">A</span>', '', 'type-A', 100, 120) + row('<span class="type-pill type-pill-B small">B</span>', '', 'type-B', 20, -5) + row('<span class="type-pill type-pill-C small">C</span>', '', 'type-C', 8, 7);
  const host = document.getElementById('monthly-analysis');
  host.innerHTML = '<div class="card" id="t-prog">' + prog + '</div><div class="card" id="t-seance">' + seance + '</div>';
})()"""
GEOM = """id=>[...document.querySelectorAll('#'+id+' .progress-row')].map(r=>{const t=r.querySelector('.bar-track').getBoundingClientRect(),v=r.querySelector('.stat-value'),p=r.firstElementChild.getBoundingClientRect(),n=r.querySelector('.progress-name');
  return {l:Math.round(t.left*10)/10,r:Math.round(t.right*10)/10,pw:Math.round(p.width),ph:Math.round(p.height),vover:v.scrollWidth>v.clientWidth+0.5,pr:p.right,nl:n?n.getBoundingClientRect().left:null,over:r.scrollWidth>r.clientWidth+0.5}})"""
with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, th in ((390, 'light'), (360, 'light'), (390, 'dark'), (360, 'dark')):
        tag = f'{w} px {th} : '
        ctx, pg, errs = newpage(br, w=w, pref=th)
        pg.goto(url); pg.wait_for_timeout(600); pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(300)
        pg.evaluate(HTML); pg.wait_for_timeout(200)
        g = pg.evaluate(GEOM, 't-prog')
        ok(tag + 'programmes : toutes les barres commencent et finissent au même endroit', len({x['l'] for x in g}) == 1 and len({x['r'] for x in g}) == 1, g)
        ok(tag + 'programmes : flèche et 1× de même taille (32 × 32), sans toucher le nom', all(x['pw'] == 32 and x['ph'] == 32 for x in g) and all(x['pr'] < x['nl'] for x in g), g)
        ok(tag + 'programmes : pourcentages entiers, sans débordement', not any(x['vover'] or x['over'] for x in g), g)
        g2 = pg.evaluate(GEOM, 't-seance')
        ok(tag + 'séances A, B, C : barres alignées aussi', len({x['l'] for x in g2}) == 1 and len({x['r'] for x in g2}) == 1, g2)
        ok(tag + 'séances : « 120 % » tient dans sa colonne', not any(x['vover'] or x['over'] for x in g2), g2)
        pg.evaluate("document.getElementById('t-prog').scrollIntoView({block:'center'})"); pg.wait_for_timeout(150)
        pg.screenshot(path=f'/tmp/barres_{w}_{th}.png')
        ok(tag + 'aucune erreur de console', not errs, errs)
        ctx.close()
    br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
