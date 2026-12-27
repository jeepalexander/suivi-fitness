"""1.8.131–1.8.133 : installer l'app sur l'écran d'accueil (js/installation.js).
Fenêtre au tout premier lancement dans un navigateur de téléphone, avant l'écran du prénom ; variante selon le téléphone
(Safari iOS 26 / plus ancien, Chrome iPhone, autre navigateur iPhone, Android avec ou sans signal d'installation,
messagerie sur iPhone et Android) ; une seule fois ; rien dans l'app installée ni sur ordinateur ; carte « Installer l'app »
des Réglages. Captures dans /tmp/installation."""
import sys, os
from harness import *

OUT = '/tmp/installation'
os.makedirs(OUT, exist_ok=True)
res = []
def check(name, ok, extra=''):
    ok = bool(ok); res.append(ok); print(('OK   ' if ok else 'ÉCHEC'), name, str(extra)[:200])

IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
UA = {
    'safari26': IOS + ' Version/26.0 Mobile/15E148 Safari/604.1',
    'safari': IOS + ' Version/18.6 Mobile/15E148 Safari/604.1',
    'chrome': IOS + ' CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
    'iosAutre': IOS + ' FxiOS/133.0 Mobile/15E148 Safari/605.1.15',
    'messIphone': IOS + ' Mobile/15E148 Instagram 300.0.0.0 (iPhone14,2; iOS 18_6; fr_FR; fr)',
    'androidGuide': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    'messAndroid': 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/450.0.0.0;]',
}
TITRES = {'safari26': "Installe l'app sur ton iPhone", 'safari': "Installe l'app sur ton iPhone", 'chrome': "Installe l'app sur ton iPhone",
          'iosAutre': "Installe l'app sur ton iPhone", 'androidGuide': "Installe l'app", 'messIphone': "Ouvre l'app dans Safari", 'messAndroid': "Ouvre l'app dans Chrome"}
ETAPES = {'safari26': 5, 'safari': 4, 'chrome': 4, 'iosAutre': 4, 'androidGuide': 4, 'messIphone': 2, 'messAndroid': 0}
FAUX_SIGNAL = """(() => { const e = new Event('beforeinstallprompt', { cancelable: true });
  e.prompt = () => { window.__prompted = (window.__prompted || 0) + 1 }; e.userChoice = Promise.resolve({ outcome: 'accepted' });
  window.dispatchEvent(e); })()"""
INSTALLEE = "window.matchMedia = (q => (m => /display-mode: standalone/.test(m) ? { matches: true, media: m, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){} } : q(m)))(window.matchMedia.bind(window));"

from harness import passer_bienvenue

def page(br, ua=None, seed=False, scheme='light', installee=False, w=390, h=844):
    opts = dict(locale='fr-FR', viewport={'width': w, 'height': h}, device_scale_factor=2, color_scheme=scheme, service_workers='block')
    if ua: opts.update(user_agent=ua, is_mobile=True, has_touch=True)
    ctx = br.new_context(**opts)
    ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    init = "window.__uiZoom=1;if(!sessionStorage.getItem('seeded')){localStorage.setItem('h49_theme','%s');sessionStorage.setItem('seeded','1')}" % scheme
    if seed: init += "if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state', %s);" % json.dumps(json.dumps(DATA))
    if installee: init += INSTALLEE
    pg.add_init_script(init)
    return ctx, pg, errs

def ouvert(pg): return pg.evaluate("!!document.querySelector('#ask-overlay.open')")
def titre(pg): return pg.evaluate("(document.querySelector('#ask-overlay.open #ask-title')||{}).textContent||''")

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    # --- Chaque téléphone : sa fenêtre au premier lancement, devant l'écran du prénom ---
    for kind, ua in UA.items():
        for scheme in ('light', 'dark'):
            ctx, pg, errs = page(br, ua, scheme=scheme)
            pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
            t = f'[{kind} {scheme}]'
            check(f'{t} 1.8.204 : pas de fenêtre sur la page de présentation', pg.locator('.wel').count() == 1 and not ouvert(pg))
            passer_bienvenue(pg, 1000)
            check(f'{t} fenêtre ouverte au premier lancement, devant l\'écran du prénom', ouvert(pg) and pg.locator('#onb-name').count() == 1)
            check(f'{t} titre « {TITRES[kind]} »', titre(pg) == TITRES[kind], titre(pg))
            n = pg.locator('#ask-overlay .inst-steps li').count()
            check(f'{t} {ETAPES[kind]} étapes numérotées', n == ETAPES[kind], n)
            if kind in ('safari26', 'safari', 'chrome', 'iosAutre', 'androidGuide'):
                last = pg.locator('#ask-overlay .inst-steps li').last
                check(f'{t} dernière étape « C\'est fait ? Ferme cette page » avec l\'icône de l\'app et « Mon Carnet »',
                      'Ferme cette page' in last.inner_text() and last.locator('.inst-app img[src="icons/icon-192.png"]').count() == 1 and 'Mon Carnet' in last.inner_text())
                check(f'{t} un seul bouton, gris : « Continuer sans installer »',
                      pg.locator('#ask-overlay #ask-cancel').count() == 0 and pg.inner_text('#ask-ok') == 'Continuer sans installer' and 'btn-secondary' in pg.get_attribute('#ask-ok', 'class'))
                check(f'{t} la note dit que la fenêtre reste ouverte', 'reste ouverte' in pg.inner_text('#ask-overlay .sheet-text.small'))
                # icônes chargées, rien ne dépasse
                ok_img = pg.evaluate("(() => { const i = document.querySelector('#ask-overlay .inst-app img'); return i.complete && i.naturalWidth > 0 })()")
                check(f'{t} icône de l\'app affichée', ok_img)
            if kind == 'safari26':
                check(f'{t} Safari 26 : « ⋯ en bas à droite » puis Partager', 'en bas à droite' in pg.inner_text('#ask-overlay .inst-steps li >> nth=0') and 'Partager' in pg.inner_text('#ask-overlay .inst-steps li >> nth=1'))
            if kind == 'safari':
                check(f'{t} Safari d\'avant iOS 26 : Partager directement en bas de l\'écran', 'Partager' in pg.inner_text('#ask-overlay .inst-steps li >> nth=0'))
            if kind == 'messIphone':
                check(f'{t} nomme la messagerie (Instagram), boutons « Copier le lien » / « Continuer ici »', 'depuis Instagram' in pg.inner_text('#ask-overlay') and pg.inner_text('#ask-ok') == 'Copier le lien' and pg.inner_text('#ask-cancel') == 'Continuer ici')
            if kind == 'messAndroid':
                check(f'{t} nomme la messagerie (Facebook), boutons « Ouvrir dans Chrome » / « Continuer ici »', 'depuis Facebook' in pg.inner_text('#ask-overlay') and pg.inner_text('#ask-ok') == 'Ouvrir dans Chrome' and pg.inner_text('#ask-cancel') == 'Continuer ici')
            ov = pg.evaluate("(() => { const s = document.querySelector('#ask-overlay .ask-sheet'); return s.scrollWidth <= s.clientWidth + 1 })()")
            check(f'{t} rien ne dépasse en largeur', ov)
            pg.evaluate("document.activeElement && document.activeElement.blur()"); pg.wait_for_timeout(200)
            pg.screenshot(path=f'{OUT}/{kind}_{scheme}.png')
            if scheme == 'light':
                btn = '#ask-cancel' if pg.locator('#ask-overlay #ask-cancel').count() else '#ask-ok'
                pg.click(btn); pg.wait_for_timeout(300)
                check(f'{t} fermée : l\'écran du prénom reste là', not ouvert(pg) and pg.is_visible('#onb-name'))
                check(f'{t} mémorisé sur le téléphone (h49_install_vu)', pg.evaluate("localStorage.getItem('h49_install_vu')") == '1')
                pg.reload(); pg.wait_for_timeout(1300)
                passer_bienvenue(pg, 1000)
                check(f'{t} ne revient pas au lancement suivant', not ouvert(pg))
            check(f'{t} aucune erreur', not errs, errs)
            ctx.close()

    # --- Android : le guide devient le bouton quand le signal d'installation arrive ; le bouton ouvre la fenêtre du système ---
    ctx, pg, errs = page(br, UA['androidGuide'])
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
    passer_bienvenue(pg, 1000)
    pg.evaluate(FAUX_SIGNAL); pg.wait_for_timeout(300)
    check('[android] signal reçu pendant le guide : « Installe l\'app » avec « Installer l\'app » / « Plus tard »',
          titre(pg) == "Installe l'app" and pg.inner_text('#ask-ok') == "Installer l'app" and pg.inner_text('#ask-cancel') == 'Plus tard' and pg.locator('#ask-overlay .inst-steps').count() == 0)
    pg.evaluate("document.activeElement && document.activeElement.blur()"); pg.wait_for_timeout(200)
    pg.screenshot(path=f'{OUT}/android_light.png')
    pg.click('#ask-ok'); pg.wait_for_timeout(300)
    check('[android] « Installer l\'app » ouvre la fenêtre du système (prompt) une fois', pg.evaluate('window.__prompted') == 1)
    check('[android] mémorisé, aucune erreur', pg.evaluate("localStorage.getItem('h49_install_vu')") == '1' and not errs, errs)
    ctx.close()
    # signal arrivé avant le premier lancement : bouton direct
    ctx, pg, errs = page(br, UA['androidGuide'], scheme='dark')
    pg.add_init_script("window.addEventListener('DOMContentLoaded', () => " + FAUX_SIGNAL + ")")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
    passer_bienvenue(pg, 1000)
    check('[android sombre] signal déjà là : bouton « Installer l\'app » d\'emblée', pg.inner_text('#ask-ok') == "Installer l'app" if ouvert(pg) else False)
    pg.evaluate("document.activeElement && document.activeElement.blur()"); pg.wait_for_timeout(200)
    pg.screenshot(path=f'{OUT}/android_dark.png')
    ctx.close()

    # --- 1.8.307 : Brave sur Android : les gestes du menu, même si le navigateur propose d'installer ---
    for lang in ('fr-FR', 'en-GB'):
        ctx, pg, errs = page(br, UA['androidGuide'])
        pg.add_init_script("Object.defineProperty(navigator, 'brave', { value: { isBrave: async () => true } });")
        if lang == 'en-GB':
            pg.add_init_script("localStorage.setItem('h49_lang', 'en')")
        pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
        passer_bienvenue(pg, 1000)
        pg.evaluate("openInstallSheet('reglages'); 0"); pg.wait_for_timeout(400)
        pg.evaluate(FAUX_SIGNAL); pg.wait_for_timeout(300)
        texte = pg.inner_text('#ask-overlay')
        attendus = ('menu de Brave', 'Ajouter à l', 'Continuer sans installer') if lang == 'fr-FR' else ('the Brave menu', 'Add to Home screen', 'With Brave')
        check(f'[Brave {lang}] guide par le menu, aucun bouton « Installer l\'app »', all(a in texte for a in attendus) and pg.locator('#ask-overlay .inst-steps').count() == 1 and pg.evaluate('window.__prompted || 0') == 0, texte)
        check(f'[Brave {lang}] aucune erreur', not errs, errs)
        ctx.close()

    # --- 1.8.133 : après l'installation (appinstalled), « C'est installé ! » avec l'icône ---
    ctx, pg, errs = page(br, UA['androidGuide'])
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
    passer_bienvenue(pg, 1000)
    pg.evaluate(FAUX_SIGNAL); pg.wait_for_timeout(300)
    pg.click('#ask-ok'); pg.wait_for_timeout(200)
    pg.evaluate("window.dispatchEvent(new Event('appinstalled'))"); pg.wait_for_timeout(300)
    check('[android] après l\'installation : « C\'est installé ! », icône et « Mon Carnet », bouton OK',
          titre(pg) == "C'est installé !" and pg.locator('#ask-overlay .inst-solo .inst-app img').count() == 1 and 'Mon Carnet' in pg.inner_text('#ask-overlay') and pg.inner_text('#ask-ok') == 'OK')
    pg.evaluate("document.activeElement && document.activeElement.blur()"); pg.wait_for_timeout(200)
    pg.screenshot(path=f'{OUT}/installee_light.png')
    pg.click('#ask-ok'); pg.wait_for_timeout(200)
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
    check('[android] après l\'installation : plus de carte dans les Réglages, aucune erreur', not pg.is_visible('#install-card') and not errs, errs)
    ctx.close()
    # app installée mais page ouverte dans Chrome (getInstalledRelatedApps) : « déjà installée », pas de guide
    for scheme in ('light', 'dark'):
        ctx, pg, errs = page(br, UA['androidGuide'], scheme=scheme)
        pg.add_init_script("navigator.getInstalledRelatedApps = async () => [{ platform: 'webapp', url: location.origin + '/manifest.json' }];")
        pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
        passer_bienvenue(pg, 1000)
        check(f'[déjà installée {scheme}] « L\'app est déjà installée », icône, un bouton gris « Continuer dans le navigateur »',
              titre(pg) == "L'app est déjà installée" and pg.locator('#ask-overlay .inst-steps').count() == 0 and pg.locator('#ask-overlay .inst-solo img').count() == 1
              and pg.inner_text('#ask-ok') == 'Continuer dans le navigateur' and 'btn-secondary' in pg.get_attribute('#ask-ok', 'class'))
        pg.evaluate("document.activeElement && document.activeElement.blur()"); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{OUT}/deja_{scheme}.png')
        pg.click('#ask-ok'); pg.wait_for_timeout(200)
        check(f'[déjà installée {scheme}] l\'écran du prénom reste, pas de carte dans les Réglages', pg.is_visible('#onb-name') and not pg.evaluate("!document.getElementById('install-card').hidden"))
        check(f'[déjà installée {scheme}] aucune erreur', not errs, errs)
        ctx.close()

    # --- iPhone, messagerie : « Copier le lien » ---
    ctx, pg, errs = page(br, UA['messIphone'])
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
    passer_bienvenue(pg, 1000)
    pg.click('#ask-ok'); pg.wait_for_timeout(400)
    check('[messIphone] « Copier le lien » : message « Lien copié » ou adresse à recopier', titre(pg) in ('Lien copié', 'Copie impossible'), titre(pg))
    ctx.close()

    # --- App installée (plein écran) : ni fenêtre, ni carte ---
    ctx, pg, errs = page(br, UA['safari26'], installee=True)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
    passer_bienvenue(pg, 1000)
    check('[installée] aucune fenêtre au premier lancement', not ouvert(pg))
    pg.evaluate("localStorage.setItem('h49_state', JSON.stringify({programs:[],history:[],userName:'Test'}))"); pg.reload(); pg.wait_for_timeout(800)
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
    check('[installée] pas de carte « Installer l\'app » dans les Réglages', not pg.is_visible('#install-card'))
    ctx.close()

    # --- Ordinateur : rien au premier lancement ; carte seulement avec le signal d'installation ---
    ctx, pg, errs = page(br, None, seed=True)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1000)
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
    check('[ordinateur] pas de carte sans signal d\'installation', not pg.is_visible('#install-card'))
    pg.evaluate(FAUX_SIGNAL); pg.wait_for_timeout(200)
    check('[ordinateur] carte affichée quand le navigateur permet l\'installation', pg.is_visible('#install-card'))
    pg.click('#install-btn'); pg.wait_for_timeout(300)
    check('[ordinateur] le bouton de la carte ouvre « Installe l\'app »', titre(pg) == "Installe l'app")
    pg.click('#ask-ok'); pg.wait_for_timeout(300)
    check('[ordinateur] fenêtre du système ouverte, la carte disparaît (signal utilisé)', pg.evaluate('window.__prompted') == 1 and not pg.is_visible('#install-card'))
    check('[ordinateur] aucune erreur', not errs, errs)
    ctx.close()
    ctx, pg, errs = page(br, None, seed=False)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
    passer_bienvenue(pg, 1000)
    check('[ordinateur] premier lancement : pas de fenêtre', not ouvert(pg) and pg.is_visible('#onb-name'))
    ctx.close()

    # --- Carte des Réglages sur iPhone (usager déjà installé dans Safari, données présentes) ---
    for scheme in ('light', 'dark'):
        ctx, pg, errs = page(br, UA['safari26'], seed=True, scheme=scheme)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
        passer_bienvenue(pg, 1000)
        check(f'[réglages {scheme}] usager avec des données : pas de fenêtre au lancement', not ouvert(pg))
        pg.evaluate("switchTab('reglages'); window.scrollTo(0, 0)"); pg.wait_for_timeout(300)
        check(f'[réglages {scheme}] carte « Installer l\'app » en tête des Réglages', pg.is_visible('#install-card') and pg.evaluate("document.querySelector('#tab-reglages > .card').id") == 'install-card')
        pg.screenshot(path=f'{OUT}/reglages_{scheme}.png')
        pg.click('#install-btn'); pg.wait_for_timeout(300)
        check(f'[réglages {scheme}] son bouton ouvre le guide Safari', titre(pg) == "Installe l'app sur ton iPhone" and pg.locator('#ask-overlay .inst-steps li').count() == 5)
        pg.click('#ask-ok'); pg.wait_for_timeout(200)
        check(f'[réglages {scheme}] la carte reste après « Continuer sans installer »', pg.is_visible('#install-card'))
        check(f'[réglages {scheme}] aucune erreur', not errs, errs)
        ctx.close()
    # --- 1.8.208 : Android en « version pour ordinateur » (Brave sur tablette ou grand écran) et champ du nom visible ---
    DESKTOP = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
    for w, h in ((980, 1060), (1280, 720), (800, 360), (390, 844)):
        ctx, pg, errs = page(br, DESKTOP, w=w, h=h)
        pg.add_init_script("Object.defineProperty(Navigator.prototype,'maxTouchPoints',{configurable:true,get:()=>5})")
        pg.goto(base + 'index.html'); pg.wait_for_timeout(1300)
        passer_bienvenue(pg, 1000)
        t = f'[Android version ordinateur {w}×{h}]'
        check(f'{t} la fenêtre « Installe l\'app » s\'ouvre', titre(pg) == "Installe l'app", titre(pg))
        bas = pg.evaluate("document.getElementById('onb-name').getBoundingClientRect().bottom")
        check(f'{t} champ du nom dans l\'écran', bas <= h, bas)
        check(f'{t} aucune erreur', not errs, errs)
        ctx.close()
    br.close()

print(f'\n{sum(res)}/{len(res)} contrôles réussis')
sys.exit(0 if all(res) else 1)
