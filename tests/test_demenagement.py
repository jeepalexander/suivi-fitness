"""Déménagement du carnet vers app.moncarnetdesalle.fr (1.8.280) : les 5 écrans, le transfert par le lien, le passage
par le fichier sur iPhone, les refus (carnet différent déjà présent, lien abîmé) et l'icône de chaque adresse.
Les deux adresses sont simulées ; --captures <dossier> enregistre les écrans."""
import datetime, hashlib, json, mimetypes, os, subprocess, sys, tempfile
from urllib.parse import unquote, urlparse
from harness import DATA, REPO, sync_playwright

ANCIENNE = 'https://jeepalexander.github.io/suivi-fitness/'
NOUVELLE = 'https://app.moncarnetdesalle.fr/'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
AVANT, APRES = datetime.datetime(2026, 12, 27, 12), datetime.datetime(2027, 1, 10, 12)
CAPTURES = sys.argv[sys.argv.index('--captures') + 1] if '--captures' in sys.argv else None
res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])


def contexte(br, mode='oui', theme='light', langue='fr', w=390, h=844, zoom=1, jour=AVANT, **kw):
    ctx = br.new_context(locale='fr-FR', viewport={'width': w, 'height': h}, device_scale_factor=2, service_workers='block', accept_downloads=True, **kw)
    ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
    for base in (ANCIENNE, NOUVELLE):
        racine = urlparse(base).path

        def rep(route, _requete, racine=racine):
            chemin = unquote(urlparse(route.request.url).path)[len(racine):].removeprefix('dev/') or 'index.html'
            f = REPO / chemin
            if not f.is_file():
                route.fulfill(status=404, body=''); return
            corps = f.read_bytes()
            if chemin == 'js/demenagement.js':
                assert b"const DEMENAGEMENT = '" in corps
                import re
                corps = re.sub(rb"const DEMENAGEMENT = '\w+'", b"const DEMENAGEMENT = '%s'" % mode.encode(), corps)
            route.fulfill(status=200, body=corps, content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
        ctx.route(base + '**', rep)
    ctx.set_default_timeout(8000)
    ctx.clock.set_fixed_time(jour)          # la date limite ne doit pas dépendre du jour où le test tourne
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(("window.__uiZoom=%s;" % zoom if zoom else '') + "if(location.hostname==='jeepalexander.github.io'&&!localStorage.getItem('h49_state')&&!localStorage.getItem('__vide')){"
        "localStorage.setItem('h49_state',%s);localStorage.setItem('h49_theme','%s');localStorage.setItem('h49_lang','%s');"
        "localStorage.setItem('h49_user_name','Alex');localStorage.setItem('h49_wallpaper','salle');}" % (json.dumps(json.dumps(DATA)), theme, langue))
    return ctx, pg, errs


titre = lambda pg: pg.evaluate("(document.getElementById('dem-titre')||{}).textContent||''").replace('\xa0', ' ')
nb = lambda pg: pg.evaluate('[state.history.length, getPrograms().length, state.weights.length]')
attendre = lambda pg, t=700: pg.wait_for_timeout(t)


def photo(pg, nom):
    if CAPTURES:
        attendre(pg, 200); pg.screenshot(path=os.path.join(CAPTURES, nom + '.png'))


def deborde(pg):
    return pg.evaluate("(()=>{const e=document.getElementById('dem-ecran');return e.scrollWidth>e.clientWidth+1})()")


with sync_playwright() as p:
    br = p.chromium.launch()
    # Message masqué, et réservé à la version de test
    for mode, adresse, attendu in (('non', ANCIENNE, ''), ('test', ANCIENNE, ''), ('test', ANCIENNE + 'dev/', "L'application change d'adresse")):
        ctx, pg, errs = contexte(br, mode); pg.goto(adresse); attendre(pg)
        ok(f"réglage « {mode} », {'test' if 'dev' in adresse else 'production'} : {'message' if attendu else 'aucun message'}", titre(pg) == attendu, titre(pg)); ctx.close()

    # Parcours complet par le lien
    for theme in ('light', 'dark'):
        ctx, pg, errs = contexte(br, theme=theme, zoom=None); pg.goto(ANCIENNE); attendre(pg)
        avant = nb(pg); histoire = pg.evaluate('JSON.stringify(state.history)')
        ok(f'[{theme}] écran 1 : annonce', titre(pg) == "L'application change d'adresse" and not deborde(pg), titre(pg)); photo(pg, f'1-{theme}')
        pg.click('#dem-ecran .btn-secondary'); ok(f'[{theme}] « Plus tard » ferme le message', titre(pg) == '')
        pg.reload(); attendre(pg); ok(f"[{theme}] il revient à l'ouverture suivante", titre(pg) == "L'application change d'adresse")
        if theme == 'dark':
            pg.evaluate("localStorage.setItem('h49_drive_wanted','1')")
        pg.click('#dem-ecran .btn'); pg.wait_for_url(NOUVELLE + '**'); attendre(pg, 1500)
        ok(f'[{theme}] écran 3 : carnet arrivé, mêmes nombres', titre(pg) == 'Ton carnet est arrivé' and nb(pg) == avant and avant[0] > 0 and not deborde(pg), (titre(pg), avant, nb(pg))); photo(pg, f'3-{theme}')
        ok(f"[{theme}] phrase sur l'ancien dossier Drive seulement si Drive était utilisé", ('MON CARNET DE SALLE' in pg.inner_text('#dem-ecran').replace('\xa0', ' ')) == (theme == 'dark'))
        ok(f'[{theme}] séances identiques une à une', pg.evaluate('JSON.stringify(state.history)') == histoire)
        ok(f'[{theme}] prénom, thème, fond et langue ont suivi', pg.evaluate("[userName(), getThemePreference(), getWallpaper(), getLang()]") == ['Alex', theme, 'salle', 'fr'], pg.evaluate("[userName(), getThemePreference(), getWallpaper(), getLang()]"))
        ok(f"[{theme}] le carnet n'est plus dans l'adresse", pg.url == NOUVELLE, pg.url[:80])
        pg.click('#dem-ecran .btn-secondary'); pg.reload(); attendre(pg); ok(f'[{theme}] écran 3 montré une seule fois', titre(pg) == '' and nb(pg) == avant, titre(pg))
        pg.goto(ANCIENNE); attendre(pg)
        ok(f"[{theme}] écran 4 : retour dans l'ancienne, carnet toujours là", titre(pg) == 'Ton carnet est bien arrivé ?' and nb(pg) == avant and not deborde(pg), titre(pg)); photo(pg, f'4-{theme}')
        pg.click('#dem-ecran .btn >> nth=1'); ok(f"[{theme}] « Non, recommencer » : écran 1", titre(pg) == "L'application change d'adresse")
        pg.reload(); attendre(pg); pg.click('#dem-ecran .btn')
        ok(f'[{theme}] écran 5 après « Oui, tout y est »', titre(pg) == 'Ton carnet est dans la nouvelle app' and not deborde(pg), titre(pg)); photo(pg, f'5-{theme}')
        pg.reload(); attendre(pg); ok(f'[{theme}] écran 5 aux ouvertures suivantes', titre(pg) == 'Ton carnet est dans la nouvelle app')
        pg.click('#dem-ecran .btn-secondary'); ok(f"[{theme}] « Consulter l'ancien carnet »", titre(pg) == '' and nb(pg) == avant)
        ok(f'[{theme}] aucune erreur JavaScript', not errs, errs); ctx.close()

    # Deuxième passage, carnet différent, lien abîmé
    ctx, pg, errs = contexte(br); pg.goto(ANCIENNE); attendre(pg); lien = pg.evaluate('demLien()')
    pg.goto(lien); attendre(pg, 1500); n0 = nb(pg)[0]
    pg.goto(ANCIENNE); attendre(pg)
    pg.evaluate("(()=>{const h=JSON.parse(JSON.stringify(state.history[0]));h.id=1;h.date='2026-12-22';state.history.push(h);saveState()})()")
    lien2 = pg.evaluate('demLien()'); pg.goto(lien2); attendre(pg, 1500)
    ok('2e passage avec une séance de plus : le carnet est complété', nb(pg)[0] == n0 + 1, (n0, nb(pg)))
    pg.goto('about:blank'); pg.goto(lien); attendre(pg, 2000)
    ok("carnet plus ancien : rien n'est remplacé, message clair", nb(pg)[0] == n0 + 1 and 'Un carnet existe déjà ici' in pg.inner_text('#ask-overlay'), nb(pg))
    pg.goto('about:blank'); pg.goto(NOUVELLE + '#carnet=abcd'); attendre(pg, 2000)
    ok("lien abîmé : rien n'est modifié, message clair", nb(pg)[0] == n0 + 1 and "Le carnet n'est pas arrivé" in pg.inner_text('#ask-overlay'))
    pg.click('#ask-ok'); pg.evaluate("(l)=>{location.hash=l.split('#')[1]}", lien2); attendre(pg, 1500)
    ok("carnet reçu alors que la nouvelle app est déjà ouverte", titre(pg) == 'Ton carnet est arrivé', titre(pg))
    ctx.close()

    # Pendant une séance ; nouvel usager arrivé par un ancien lien
    ctx, pg, errs = contexte(br); pg.goto(ANCIENNE); attendre(pg); pg.evaluate("localStorage.setItem('workout_start_time', String(Date.now()))"); pg.reload(); attendre(pg)
    ok('aucun message pendant une séance', titre(pg) == '' ); ctx.close()
    ctx, pg, errs = contexte(br); pg.add_init_script("localStorage.setItem('__vide','1')")
    pg.goto(ANCIENNE + 'dev/'); pg.evaluate("localStorage.clear();localStorage.setItem('__vide','1')"); pg.goto(ANCIENNE + '#prog=abc')
    attendre(pg, 1500); ok("nouvel usager : envoyé directement à la nouvelle adresse", pg.url.startswith(NOUVELLE), pg.url); ctx.close()

    # iPhone : par le fichier
    ctx, pg, errs = contexte(br, zoom=None, user_agent=IPHONE, has_touch=True, is_mobile=True); pg.goto(ANCIENNE); attendre(pg)
    ok('écran 2 (iPhone) : 4 étapes, par le fichier', pg.locator('#dem-ecran li').count() == 4 and 'Sauvegarder mon carnet' in pg.inner_text('#dem-ecran .btn >> nth=0') and not deborde(pg)); photo(pg, '2-light')
    pg.evaluate('navigator.canShare = undefined')
    with pg.expect_download() as d:
        pg.click('#dem-ecran .btn')
    with open(d.value.path(), encoding='utf-8') as f:
        ok('le fichier contient tout le carnet', len(json.load(f)['history']) == nb(pg)[0])
    ok('les étapes restent affichées après la sauvegarde', titre(pg) == "L'application change d'adresse")
    pg.reload(); attendre(pg); ok('ouverture suivante : écran 4', titre(pg) == 'Ton carnet est bien arrivé ?')
    ctx.close()

    # Rappel pour les apps jamais fermées
    vis = lambda pg, i: pg.is_visible(i)
    retour = "document.dispatchEvent(new Event('visibilitychange'))"
    ctx, pg, errs = contexte(br, theme='dark', zoom=None); pg.goto(ANCIENNE); attendre(pg)
    pg.click('#dem-ecran .btn-secondary')
    ok('rappel : bandeau sur l\'accueil et pastille sur Réglages', vis(pg, '#dem-bandeau') and vis(pg, '#dem-nav-point')); photo(pg, 'rappel-accueil')
    pg.evaluate(retour); ok("retour le même jour : pas de nouvel écran plein", titre(pg) == '')
    pg.evaluate("localStorage.setItem('h49_dem_vu','hier')"); pg.evaluate(retour); ok("retour un autre jour : l'annonce revient", titre(pg) == "L'application change d'adresse")
    pg.click('#dem-ecran .btn-secondary'); pg.click('#dem-bandeau'); ok('le bandeau ouvre l\'annonce', titre(pg) == "L'application change d'adresse"); pg.click('#dem-ecran .btn-secondary')
    pg.evaluate("switchTab('reglages')"); ok('Réglages : bouton, sans bandeau', vis(pg, '#dem-bouton') and not vis(pg, '#dem-bandeau')); photo(pg, 'rappel-reglages')
    pg.click('#dem-bouton'); ok('le bouton ouvre l\'annonce', titre(pg) == "L'application change d'adresse"); pg.click('#dem-ecran .btn-secondary')
    pg.evaluate("localStorage.setItem('h49_dem_vu','hier'); switchTab('seance')"); pg.evaluate(retour)
    ok('séance ouverte : ni écran plein ni bandeau, pastille seule', titre(pg) == '' and not vis(pg, '#dem-bandeau') and vis(pg, '#dem-nav-point')); photo(pg, 'rappel-seance')
    pg.evaluate("localStorage.removeItem('workout_start_time'); navProgramme(); switchTab('programme'); setProgramView('home'); demNoter('parti')")
    ok('après le départ : bandeau « bien arrivé ? »', vis(pg, '#dem-bandeau') and 'bien arrivé' in pg.inner_text('#dem-bandeau')); photo(pg, 'rappel-parti')
    pg.evaluate("demNoter('fait')"); ok('carnet déménagé : plus de rappel', not vis(pg, '#dem-bandeau') and not vis(pg, '#dem-nav-point'))
    ok('rappel : aucune erreur JavaScript', not errs, errs); ctx.close()
    ctx, pg, errs = contexte(br, 'non'); pg.goto(ANCIENNE); attendre(pg)
    ok('réglage « non » : aucun rappel', not vis(pg, '#dem-bandeau') and not vis(pg, '#dem-nav-point')); ctx.close()

    # Avant la date limite : l'échéance est annoncée ; à partir du 9 janvier, l'ancienne adresse n'ouvre plus l'app
    ctx, pg, errs = contexte(br, zoom=None); pg.goto(ANCIENNE); attendre(pg)
    ok('avant la date : la limite est annoncée, « Plus tard » reste', '9 janvier' in pg.inner_text('#dem-ecran') and 'Plus tard' in pg.inner_text('#dem-ecran'))
    pg.click('#dem-ecran .btn-secondary'); ok('avant la date : bandeau avec l\'échéance', 'Avant le 9 janvier' in pg.inner_text('#dem-bandeau'))
    pg.clock.set_fixed_time(APRES); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    ok('date passée, app restée ouverte : écran bloquant au retour', titre(pg) == "L'application a déménagé", titre(pg)); photo(pg, 'limite-bloque')
    boutons = pg.locator('#dem-ecran button').all_inner_texts()
    ok('bloqué : déménager ou sauvegarder, pas de « Plus tard »', boutons == ['Déménager mon carnet', 'Sauvegarder dans un fichier'] and not deborde(pg), boutons)
    ok('aucune erreur JavaScript (date limite)', not errs, errs); ctx.close()

    ctx, pg, errs = contexte(br, jour=APRES); pg.goto(ANCIENNE); attendre(pg)
    ok('après la date, à l\'ouverture : écran bloquant', titre(pg) == "L'application a déménagé", titre(pg))
    with pg.expect_download():
        pg.evaluate('navigator.canShare = undefined'); pg.click('#dem-ecran .btn-secondary')
    pg.reload(); attendre(pg); boutons = pg.locator('#dem-ecran button').all_inner_texts()
    ok('après la sauvegarde : « bien arrivé ? » sans « Plus tard »', titre(pg) == 'Ton carnet est bien arrivé ?' and len(boutons) == 2, (titre(pg), boutons))
    pg.click('#dem-ecran .btn >> nth=1'); ok('« Non » : retour à l\'écran bloquant', titre(pg) == "L'application a déménagé")
    pg.click('#dem-ecran .btn'); pg.wait_for_url(NOUVELLE + '**'); attendre(pg, 1500)
    ok('après la date, on peut toujours déménager', titre(pg) == 'Ton carnet est arrivé' and nb(pg)[0] > 0, (titre(pg), nb(pg)))
    pg.goto(ANCIENNE); attendre(pg); pg.click('#dem-ecran .btn'); boutons = pg.locator('#dem-ecran button').all_inner_texts()
    ok('déménagé, après la date : plus de « Consulter l\'ancien carnet »', boutons == ['Ouvrir la nouvelle app'], boutons); photo(pg, 'limite-fait')
    ctx.close()

    ctx, pg, errs = contexte(br, jour=APRES); pg.goto(ANCIENNE); pg.evaluate("localStorage.setItem('workout_start_time', String(Date.now()))"); pg.reload(); attendre(pg)
    ok('après la date : une séance ouverte peut se terminer', titre(pg) == '', titre(pg))
    pg.evaluate("localStorage.removeItem('workout_start_time'); switchTab('programme')"); attendre(pg, 200)
    ok('séance terminée : écran bloquant', titre(pg) == "L'application a déménagé", titre(pg)); ctx.close()

    ctx, pg, errs = contexte(br, jour=APRES, user_agent=IPHONE, has_touch=True, is_mobile=True, zoom=None); pg.goto(ANCIENNE); attendre(pg)
    boutons = pg.locator('#dem-ecran button').all_inner_texts()
    ok('après la date, iPhone : par le fichier, sans « Plus tard »', boutons == ['Sauvegarder mon carnet'] and pg.locator('#dem-ecran li').count() == 4, boutons)
    ctx.close()

    # Anglais, petit écran
    ctx, pg, errs = contexte(br, langue='en', w=360, h=640); pg.goto(ANCIENNE); attendre(pg)
    ok('anglais, 360 × 640 : écran 1', titre(pg) == 'The app is moving to a new address' and not deborde(pg), titre(pg))
    pg.locator('#dem-ecran .btn-secondary').scroll_into_view_if_needed(); photo(pg, 'en-petit')
    pg.click('#dem-ecran .btn-secondary'); ok('petit écran : « Later » accessible en défilant', titre(pg) == ''); ctx.close()
    br.close()

# Icône de chaque adresse
h = lambda f: hashlib.md5(open(f, 'rb').read()).hexdigest()
for option in ([], ['--nouvelle']):
    site = os.path.join(tempfile.mkdtemp(), 'site')
    subprocess.run([sys.executable, str(REPO / 'tools' / 'assembler_site.py'), str(REPO), str(REPO), site, *option], check=True, capture_output=True)
    source = REPO / 'icons' / 'nouvelle' if option else REPO / 'icons'
    with open(os.path.join(site, 'manifest.json'), encoding='utf-8') as f:
        masques = sum(i.get('purpose') == 'maskable' for i in json.load(f)['icons'])
    ok(f"site {'nouveau' if option else 'ancien'} : {'nouvelle' if option else 'ancienne'} icône", all(h(os.path.join(site, d, 'icons', n)) == h(source / n)
       for d in ('', 'dev') for n in ('icon-192.png', 'icon-512.png', 'apple-touch-icon.png')) and masques == (2 if option else 0), masques)
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
