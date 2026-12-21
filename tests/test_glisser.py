"""1.8.264 : changer d'onglet en glissant le doigt de côté (Programmes · Progression · Trophées · Réglages).
Vers la gauche = suivant, vers la droite = précédent ; résistance aux deux bouts ; un geste vertical fait défiler ;
possible depuis un graphique ; rien dans la séance, une sous-page de Programmes ; pendant une séance, revenir sur Programmes ramène
dans la séance ; animations réduites."""
import json
from harness import *

b = Bilan()


def page_tactile(br, reduced=False):
    ctx = br.new_context(locale='fr-FR', viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True,
                         is_mobile=True, service_workers='block', reduced_motion='reduce' if reduced else 'no-preference')
    ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.add_init_script("window.__uiZoom=1;if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state', %s);" % json.dumps(json.dumps(DATA)))
    cdp = ctx.new_cdp_session(pg)
    return ctx, pg, cdp, errs


def glisse(pg, cdp, x0, y0, x1, y1, pas=10, ms=12):
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
    for i in range(1, pas + 1):
        x = x0 + (x1 - x0) * i / pas; y = y0 + (y1 - y0) * i / pas
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
        pg.wait_for_timeout(ms)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    pg.wait_for_timeout(500)


ONGLET = lambda pg: pg.evaluate("document.body.dataset.tab")
ALLUME = lambda pg: pg.evaluate("(document.querySelector('nav button.active')||{}).id")

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, cdp, errs = page_tactile(br)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    pg.evaluate("switchTab('programme'); setProgramView('home')"); pg.wait_for_timeout(200)
    Y = 420
    ordre = ['progression', 'trophees', 'reglages']
    for t in ordre:
        glisse(pg, cdp, 330, Y, 80, Y + 10)
        b.ok(f'vers la gauche : {t}', ONGLET(pg) == t and ALLUME(pg) == f'nav-{t}', (ONGLET(pg), ALLUME(pg)))
    b.ok('page remise en place (aucun décalage gardé)', pg.evaluate("document.querySelector('.container.active').style.transform") == '')
    glisse(pg, cdp, 330, Y, 80, Y)
    b.ok('au dernier onglet : on reste sur Réglages', ONGLET(pg) == 'reglages')
    pg.wait_for_timeout(300)
    b.ok('… et la page revient en place', pg.evaluate("document.querySelector('.container.active').style.transform") in ('', 'translateX(0px)'))
    for t in ['trophees', 'progression', 'programme']:
        glisse(pg, cdp, 60, Y, 320, Y - 10)
        b.ok(f'vers la droite : {t}', ONGLET(pg) == t, ONGLET(pg))
    glisse(pg, cdp, 60, Y, 320, Y)
    b.ok('au premier onglet : on reste sur Programmes', ONGLET(pg) == 'programme')
    # petit geste : rien
    glisse(pg, cdp, 200, Y, 160, Y, pas=4, ms=60)
    b.ok('geste trop court et lent : rien ne change', ONGLET(pg) == 'programme')
    # geste vertical
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
    glisse(pg, cdp, 200, 600, 230, 250)
    b.ok('geste vertical : on reste et la page défile', ONGLET(pg) == 'reglages' and pg.evaluate("document.getElementById('app-scroll').scrollTop") > 0,
         pg.evaluate("document.getElementById('app-scroll').scrollTop"))
    # depuis un graphique : possible (ils couvrent presque tout Progression)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(600)
    c = pg.evaluate("(()=>{const c=[...document.querySelectorAll('#tab-progression canvas')].find(e=>{const r=e.getBoundingClientRect();return r.width>100&&r.top>80&&r.bottom<760});if(!c)return null;const r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    if c:
        glisse(pg, cdp, c[0] + 120, c[1], c[0] - 120, c[1])
        b.ok('depuis un graphique : Trophées', ONGLET(pg) == 'trophees', ONGLET(pg))
    else:
        b.ok('graphique visible pour l\'essai', False)
    # sous-page de Programmes et séance : rien
    pg.evaluate("switchTab('programme'); setProgramView('home'); switchTab('seance')"); pg.wait_for_timeout(300)
    glisse(pg, cdp, 330, 500, 60, 500)
    b.ok('dans la séance : rien', ONGLET(pg) == 'seance')
    pg.evaluate("switchTab('historique')"); pg.wait_for_timeout(300)
    glisse(pg, cdp, 330, 500, 60, 500)
    b.ok("dans l'historique : rien", ONGLET(pg) == 'historique')
    # séance en cours : vers la droite depuis Progression ramène dans la séance (comme le menu)
    pg.evaluate("switchTab('programme'); setProgramView('home'); startSeance()"); pg.wait_for_timeout(400)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    glisse(pg, cdp, 40, 300, 330, 300)
    b.ok('séance en cours : Progression → droite ramène dans la séance', ONGLET(pg) == 'seance' and ALLUME(pg) == 'nav-programme', (ONGLET(pg), ALLUME(pg)))
    b.ok('aucune erreur', not errs, errs[:3])
    ctx.close()

    # animations réduites : changement direct, sans décalage
    ctx, pg, cdp, errs = page_tactile(br, reduced=True)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    pg.evaluate("switchTab('programme'); setProgramView('home')"); pg.wait_for_timeout(200)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 330, 'y': 420}]})
    for x in (310, 280, 240, 200):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': 420}]}); pg.wait_for_timeout(15)
    b.ok('animations réduites : la page ne suit pas le doigt', pg.evaluate("document.querySelector('.container.active').style.transform") == '')
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(100)
    b.ok('animations réduites : onglet changé tout de suite', ONGLET(pg) == 'progression')
    b.ok('aucune erreur (animations réduites)', not errs, errs[:3])
    ctx.close()
    br.close()
b.fin()
