"""1.8.262, 1.8.265 : caché pendant que l'écran bouge (co-auteur : Claude) : bouton « Dézoomer ». Téléphone simulé (is_mobile : la balise viewport compte), zoom à
deux doigts simulé (CDP Input.synthesizePinchGesture ; source « mouse » : la source « touch » ne zoome pas en headless) : le bouton apparaît en bas de la partie visible, à sa taille
réelle ; un toucher ramène l'écran à 100 % et le bouton disparaît ; la balise viewport retrouve son contenu (zoom
toujours permis). Sans zoom, aucun bouton."""
import sys
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

ETAT = """(()=>{const b=document.getElementById('zoom-reset');const vv=visualViewport;
const r=b&&!b.hidden?b.getBoundingClientRect():null;
return {scale:vv.scale, vis:!!(b&&!b.hidden&&getComputedStyle(b).display!=='none'), r:r&&{x:r.x,y:r.y,w:r.width,h:r.height},
vv:{x:vv.offsetLeft,y:vv.offsetTop,w:vv.width,h:vv.height}, meta:document.querySelector('meta[name=viewport]').content}})()"""

def pincer(pg, cdp, facteur, x=100, y=150):
    cdp.send('Input.synthesizePinchGesture', {'x': x, 'y': y, 'scaleFactor': facteur, 'gestureSourceType': 'mouse'})
    pg.wait_for_timeout(700)

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch(channel='chromium')
    for scheme in ('light', 'dark'):
        for ecran in ('programmes', 'fiche'):
            tag = f'[{scheme} · {ecran}]'
            ctx = br.new_context(locale='fr-FR', viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                 is_mobile=True, has_touch=True, service_workers='block', color_scheme=scheme)
            ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("window.__uiZoom=1.1;localStorage.setItem('h49_maj_vue','x');"
                               "if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state', %s);"
                               "localStorage.setItem('h49_theme','%s');" % (json.dumps(json.dumps(DATA)), scheme))
            pg.goto(base); pg.wait_for_timeout(1500)
            ouvrir(pg, ecran, 700)
            cdp = ctx.new_cdp_session(pg)
            meta0 = pg.evaluate("document.querySelector('meta[name=viewport]').content")
            e = pg.evaluate(ETAT)
            ok(f'{tag} sans zoom : pas de bouton', abs(e['scale'] - 1) < 0.01 and not e['vis'], e)
            pincer(pg, cdp, 2.2)
            e = pg.evaluate(ETAT)
            ok(f'{tag} zoomé (×{e["scale"]:.2f}) : bouton visible', e['scale'] > 1.5 and e['vis'], e)
            if e['vis']:
                r, vv, s = e['r'], e['vv'], e['scale']
                # getBoundingClientRect est en px de mise en page ; à l'écran : × scale. Hauteur réelle ≈ 56 × 1,1.
                ok(f'{tag} bouton à sa taille réelle', abs(r['h'] * s - 56 * 1.1) < 3, r)
                ok(f'{tag} bouton dans la partie visible, en bas, centré',
                   r['x'] >= vv['x'] - 1 and r['x'] + r['w'] <= vv['x'] + vv['w'] + 1 and r['y'] + r['h'] <= vv['y'] + vv['h'] + 1
                   and r['y'] + r['h'] > vv['y'] + vv['h'] - 60 / s and abs((r['x'] + r['w'] / 2) - (vv['x'] + vv['w'] / 2)) < 2, e)
                pg.screenshot(path=f'/tmp/zoom/{scheme}_{ecran}_zoome.png')
                # Toucher le bouton : en émulation zoomée, le toucher arrive au point (x + offsetLeft, y + offsetTop)
                pg.touchscreen.tap(r['x'] + r['w'] / 2 - vv['x'], r['y'] + r['h'] / 2 - vv['y']); pg.wait_for_timeout(900)
                e = pg.evaluate(ETAT)
                ok(f'{tag} toucher : retour à 100 %, bouton caché', abs(e['scale'] - 1) < 0.01 and not e['vis'], e)
                ok(f'{tag} balise viewport rendue (zoom toujours permis)', e['meta'] == meta0, e['meta'])
                pincer(pg, cdp, 1.8)
                e = pg.evaluate(ETAT)
                ok(f'{tag} on peut zoomer de nouveau', e['scale'] > 1.3 and e['vis'], e)
                # 1.8.265 : pendant que l'écran défile, le bouton est caché ; à l'arrêt, il revient à sa place
                cache = pg.evaluate("(()=>{window.scrollBy(0,0);visualViewport.dispatchEvent(new Event('scroll'));const b=document.getElementById('zoom-reset');return getComputedStyle(b).opacity==='0'&&getComputedStyle(b).pointerEvents==='none'})()")
                ok(f'{tag} écran qui bouge : bouton caché tout de suite', cache)
                pg.wait_for_timeout(600)
                e = pg.evaluate(ETAT); r, vv, s = e['r'], e['vv'], e['scale']
                ok(f'{tag} écran immobile : bouton revenu, en bas de la partie visible',
                   e['vis'] and pg.evaluate("getComputedStyle(document.getElementById('zoom-reset')).opacity") == '1'
                   and r['y'] + r['h'] <= vv['y'] + vv['h'] + 1 and r['y'] + r['h'] > vv['y'] + vv['h'] - 60 / s, e)
            ok(f'{tag} aucune erreur', not errs, errs)
            ctx.close()
    br.close()

print(f'\n{sum(res)}/{len(res)}')
sys.exit(0 if all(res) else 1)
