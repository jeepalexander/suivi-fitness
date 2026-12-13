"""Plein écran avec Chrome (1.7.79) : l'application installée monte jusqu'en haut de l'écran (viewport-fit=cover)
et rien ne passe sous la caméra : le nom de l'app commence juste sous la zone réservée (--safe-top), 1.7.82.
Sans encoche (--safe-top = 0) ou avec une petite zone, l'en-tête reste à 28 px (390 et 360 px, clair et sombre).
1.8.217 : sur Android, app installée en plein écran, le premier toucher redemande le plein écran (requestFullscreen
remplacé par un faux qui compte) ; pas de nouvelle demande tant qu'il tient ; redemandé après une sortie ;
rien dans le navigateur, ni hors d'Android."""
import sys
from harness import Srv, newpage, sync_playwright

res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:200])


# 1.8.95 : plus de roue dentée ; le bouton + de Programmes (44 px) sert de repère pour les boutons de l'en-tête
TOPS = """() => { switchTab('historique'); const t = ['#app-title', '#page-title'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().top));
  switchTab('programme'); t.push(Math.round(document.getElementById('add-program-btn').getBoundingClientRect().top)); switchTab('historique'); return t; }"""
SAFE = 40

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        for w in (390, 360):
            ctx, pg, errs = newpage(br, w=w, pref=scheme, scheme=scheme)
            pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
            vp = pg.evaluate("document.querySelector('meta[name=viewport]').content")
            ok(f'[{scheme} {w}] viewport-fit=cover', 'viewport-fit=cover' in vp, vp)
            pg.evaluate("switchTab('historique'); 0"); pg.wait_for_timeout(300)
            a = pg.evaluate(TOPS)
            ok(f'[{scheme} {w}] sans encoche : en-tête à sa place (nom de l\'app à 28 px, bouton + à 24 px)', a[0] == 28 and a[2] == 24, a)
            pg.evaluate("document.documentElement.style.setProperty('--safe-top', '10px'); 0"); pg.wait_for_timeout(200)
            c = pg.evaluate(TOPS)
            ok(f'[{scheme} {w}] petite zone (10 px) : l\'en-tête ne remonte pas au-dessus de 28 px', c == a, (a, c))
            pg.evaluate("document.documentElement.style.setProperty('--safe-top', '%dpx'); 0" % SAFE); pg.wait_for_timeout(200)
            b = pg.evaluate(TOPS)
            ok(f'[{scheme} {w}] caméra de {SAFE} px : nom de l\'app juste dessous, bouton + 4 px plus haut (comme sans encoche), titre décalé d\'autant',
               b[0] == SAFE and b[2] == SAFE - 4 and b[1] - a[1] == SAFE - 28, (a, b))
            hb = pg.evaluate("Math.round(document.querySelector('header').getBoundingClientRect().top)")
            ok(f'[{scheme} {w}] le fond de l\'en-tête part du bord haut de l\'écran', hb == 0, hb)
            ok(f'[{scheme} {w}] aucune erreur JavaScript', not errs, errs)
            ctx.close()
    # 1.8.217 : redemande du plein écran au premier toucher
    ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
    FAUX_FS = """(() => { window.__fs = 0; let actif = null;
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => actif });
      Element.prototype.requestFullscreen = function (o) { window.__fs++; window.__fsOpt = o; actif = this; return Promise.resolve(); };
      window.__sortir = () => { actif = null; }; })();"""
    INSTALLEE_FS = """(() => { const m = window.matchMedia.bind(window);
      window.matchMedia = q => /display-mode:\\s*fullscreen/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : m(q); })();"""
    for nom, ua, installee, attendu in (('Android, app installée', ANDROID, True, 1), ('Android, navigateur', ANDROID, False, 0),
                                         ('ordinateur, app installée', None, True, 0)):
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, user_agent=ua, is_mobile=bool(ua), has_touch=True) if ua \
            else br.new_context(viewport={'width': 390, 'height': 844})
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script(FAUX_FS)
        if installee: pg.add_init_script(INSTALLEE_FS)
        pg.goto(url + 'index.html'); pg.wait_for_timeout(800)
        ok(f'[{nom}] rien demandé avant un toucher', pg.evaluate('window.__fs') == 0, pg.evaluate('window.__fs'))
        pg.mouse.click(200, 400); pg.wait_for_timeout(200)
        n = pg.evaluate('window.__fs')
        ok(f'[{nom}] premier toucher : {attendu} demande de plein écran', n == attendu, n)
        if attendu:
            ok(f'[{nom}] sans barre de navigation du navigateur', pg.evaluate('window.__fsOpt && window.__fsOpt.navigationUI') == 'hide')
            pg.mouse.click(200, 500); pg.wait_for_timeout(200)
            ok(f'[{nom}] pas de nouvelle demande tant que le plein écran tient', pg.evaluate('window.__fs') == 1, pg.evaluate('window.__fs'))
            pg.evaluate('window.__sortir()'); pg.mouse.click(200, 500); pg.wait_for_timeout(200)
            ok(f'[{nom}] redemandé après une sortie du plein écran', pg.evaluate('window.__fs') == 2, pg.evaluate('window.__fs'))
        ok(f'[{nom}] aucune erreur JavaScript', not errs, errs)
        ctx.close()
    br.close()
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
