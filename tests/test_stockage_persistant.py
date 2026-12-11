"""1.8.26 : au lancement, l'app demande à Chrome un stockage « persistant » (navigator.storage.persist), sans rien
afficher. Demande faite une seule fois si besoin, pas de demande si c'est déjà accordé, aucune erreur sans l'API,
données intactes, et rien de nouveau à l'écran dans les Réglages."""
import sys
from harness import *

res = []


def check(name, ok, extra=''):
    res.append(bool(ok))
    print(('OK   ' if ok else 'ÉCHEC'), name, extra)


# Remplace navigator.storage par un faux qui note les appels ; granted = déjà accordé avant le lancement
def fake(granted, persist_answer=True):
    return """(()=>{window.__persistCalls=0;window.__persistedCalls=0;
      const g=%s;
      Object.defineProperty(navigator,'storage',{configurable:true,value:{
        persisted(){window.__persistedCalls++;return Promise.resolve(g)},
        persist(){window.__persistCalls++;return Promise.resolve(%s)},
        estimate(){return Promise.resolve({usage:0,quota:1e9})}}});})();""" % (
        'true' if granted else 'false', 'true' if persist_answer else 'false')


with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()

    # 1. Pas encore accordé : une seule demande au lancement
    ctx, pg, errs = newpage(br, pref='light')
    pg.add_init_script(fake(False))
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    check('pas encore accordé : persist() demandé une fois au lancement',
          pg.evaluate("window.__persistedCalls") == 1 and pg.evaluate("window.__persistCalls") == 1,
          (pg.evaluate("window.__persistedCalls"), pg.evaluate("window.__persistCalls")))
    check('données de l\'usager intactes', pg.evaluate("state.history.length") > 0)
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(300)
    txt = pg.inner_text('#tab-reglages')
    check('rien d\'affiché dans les Réglages (ni « protégées » ni « persistant »)',
          'protég' not in txt and 'persistant' not in txt)
    check('aucune erreur JavaScript', not errs, errs)
    ctx.close()

    # 2. Déjà accordé : aucune nouvelle demande
    ctx, pg, errs = newpage(br, pref='light')
    pg.add_init_script(fake(True))
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    check('déjà accordé : aucune nouvelle demande', pg.evaluate("window.__persistCalls") == 0)
    ctx.close()

    # 3. Refusé par Chrome : rien ne casse
    ctx, pg, errs = newpage(br, pref='light')
    pg.add_init_script(fake(False, persist_answer=False))
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    check('refusé : l\'app démarre normalement, sans erreur',
          pg.evaluate("document.body.dataset.tab") == 'programme' and not errs, errs)
    ctx.close()

    # 4. Navigateur sans l'API : aucune erreur
    ctx, pg, errs = newpage(br, pref='light')
    pg.add_init_script("Object.defineProperty(navigator,'storage',{configurable:true,value:undefined});")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    check('sans navigator.storage : l\'app démarre, aucune erreur',
          pg.evaluate("document.body.dataset.tab") == 'programme' and not errs, errs)
    check('sans navigator.storage : la fonction répond sans planter',
          pg.evaluate("requestPersistentStorage().then(r=>r===null)"))
    ctx.close()

    # 5. Vrai Chromium (sans faux) : l'appel aboutit
    ctx, pg, errs = newpage(br, pref='light')
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    r = pg.evaluate("requestPersistentStorage().then(v=>typeof v)")
    check('vrai Chromium : la demande aboutit (oui ou non, sans erreur)', r == 'boolean' and not errs, (r, errs))
    ctx.close()

    # 6. 1.8.134 : Firefox pose sa propre question : l'app l'explique d'abord (une fois), après la fenêtre d'installation
    FF = 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'
    for scheme in ('light', 'dark'):
        ctx = br.new_context(locale='fr-FR', viewport={'width': 390, 'height': 844}, device_scale_factor=2, color_scheme=scheme, service_workers='block',
                             user_agent=FF, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("window.__uiZoom=1;if(!sessionStorage.getItem('s')){localStorage.setItem('h49_theme','%s');sessionStorage.setItem('s','1')}" % scheme)
        pg.add_init_script(fake(False))
        pg.goto(base + 'index.html'); pg.wait_for_timeout(2200)
        t = lambda: pg.evaluate("(document.querySelector('#ask-overlay.open #ask-title')||{}).textContent||''")
        check(f'[Firefox {scheme}] 1er lancement : rien par-dessus la page de présentation', t() == '' and pg.evaluate("window.__persistCalls") == 0, t())
        passer_bienvenue(pg)
        check(f'[Firefox {scheme}] 1er lancement : la fenêtre d\'installation d\'abord, pas encore de demande', t() == "Installe l'app" and pg.evaluate("window.__persistCalls") == 0, t())
        pg.click('#ask-ok'); pg.wait_for_timeout(600)
        check(f'[Firefox {scheme}] puis « Garder tes séances sur ce téléphone », qui cite la question de Firefox, dit que tout reste dans le téléphone et conseille Google Drive',
              t() == 'Garder tes séances sur ce téléphone' and 'stockage persistant' in pg.inner_text('#ask-overlay') and 'dans TON téléphone' in pg.inner_text('#ask-overlay') and 'Google Drive' in pg.inner_text('#ask-overlay')
              and pg.evaluate("window.__persistCalls") == 0)
        pg.evaluate("document.activeElement && document.activeElement.blur()"); pg.wait_for_timeout(200)
        pg.screenshot(path=f'/tmp/installation/persist_{scheme}.png')
        pg.click('#ask-ok'); pg.wait_for_timeout(300)
        check(f'[Firefox {scheme}] « J\'ai compris » déclenche la demande de Firefox, une fois', pg.evaluate("window.__persistCalls") == 1)
        pg.reload(); pg.wait_for_timeout(2200)
        check(f'[Firefox {scheme}] lancement suivant : ni explication ni nouvelle demande', t() == '' and pg.evaluate("window.__persistCalls") == 0, t())
        check(f'[Firefox {scheme}] aucune erreur', not errs, errs)
        ctx.close()
    br.close()

print(f'\n {sum(res)} / {len(res)} contrôles OK')
sys.exit(0 if all(res) else 1)
