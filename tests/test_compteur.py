"""Compteur anonyme d'usagers (1.8.282, js/compteur.js) : un « +1 » vide à la 1re séance validée du mois, rien de plus ;
hors ligne et compteur en panne, refus dans Réglages, version de test jamais comptée, textes et anglais.
Le compteur est toujours simulé (adresse remplacée), jamais le vrai. Page à l'adresse publique, simulée elle aussi."""
import json, mimetypes, re, sys
from urllib.parse import unquote, urlparse
from harness import *

BASE = 'https://jeepalexander.github.io/suivi-fitness/'
COMPTEUR = 'https://compteur.exemple.workers.dev/'
b = Bilan()


def contexte(br, relie=True, langue='fr', theme='light', w=390):
    """ctx, page, erreurs, envois reçus, panne (None, 'reseau' ou 500)."""
    ctx = br.new_context(locale='fr-FR', viewport={'width': w, 'height': 844}, service_workers='block')
    ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
    envois, panne = [], {'v': None}

    def app(route):
        chemin = unquote(urlparse(route.request.url).path)[len('/suivi-fitness/'):].removeprefix('dev/') or 'index.html'
        f = REPO / chemin
        if not f.is_file():
            route.fulfill(status=404, body=''); return
        corps = f.read_bytes()
        if relie and chemin == 'js/compteur.js':
            corps, n = re.subn(rb"const COMPTEUR_URL = '[^']*'", b"const COMPTEUR_URL = '%s'" % COMPTEUR.encode(), corps); assert n == 1
        if chemin == 'js/demenagement.js':   # l'écran de déménagement couvrirait l'app : il a ses propres tests
            corps, n = re.subn(rb"const DEMENAGEMENT = '\w+'", b"const DEMENAGEMENT = 'non'", corps); assert n == 1
        if relie and chemin == 'index.html':
            corps = corps.replace(b"connect-src 'self'", b"connect-src 'self' " + COMPTEUR.encode())
        route.fulfill(status=200, body=corps, content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')

    def compteur(route):
        if panne['v'] == 'reseau':
            route.abort(); return
        r = route.request
        envois.append({'methode': r.method, 'corps': r.post_data, 'url': r.url, 'entetes': r.all_headers()})
        route.fulfill(status=panne['v'] or 204, headers={'Access-Control-Allow-Origin': '*'})
    ctx.route(BASE + '**', app); ctx.route(COMPTEUR + '**', compteur)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("window.__uiZoom=1;if(!localStorage.getItem('h49_state')){localStorage.setItem('h49_state',%s);localStorage.setItem('h49_theme','%s');"
                       "localStorage.setItem('h49_lang','%s');localStorage.setItem('h49_user_name','Alex');}" % (json.dumps(json.dumps(DATA)), theme, langue))
    return ctx, pg, errs, envois, panne


def ouvrir_app(pg, chemin=''):
    pg.goto(BASE + chemin); pg.wait_for_timeout(700)


def seance(pg):
    """Valide une vraie séance par le bouton de l'écran."""
    avant = pg.evaluate("state.history.length")
    pg.evaluate("document.querySelectorAll('.sheet-overlay.open').forEach(x=>x.classList.remove('open')); switchTab('programme'); setProgramView('home'); switchTab('seance')"); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelectorAll('#exercises-list .set-row').forEach(r=>{r.querySelectorAll('input').forEach(i=>{if(!i.value)i.value='10'}); r.classList.add('done')}); updateSetsProgress()")
    pg.evaluate("document.getElementById('submit-workout-btn').click()"); pg.wait_for_timeout(700)
    return pg.evaluate("state.history.length") == avant + 1


mois = lambda pg: pg.evaluate("localStorage.getItem('h49_compteur_mois')")

with sync_playwright() as p:
    br = p.chromium.launch()

    # 1. Un envoi, une fois, vide
    ctx, pg, errs, envois, panne = contexte(br)
    ouvrir_app(pg)
    b.ok('ouverture sans séance : rien n\'est envoyé', (pg.evaluate("compteurEnvoyer()"), envois == [])[1], envois)
    b.ok('séance validée', seance(pg))
    ce_mois = pg.evaluate("compteurMois()")
    b.ok('1re séance du mois : un seul envoi', len(envois) == 1, envois)
    e = envois[0] if envois else {'methode': '', 'corps': 'x', 'url': '', 'entetes': {'cookie': 'x'}}
    b.ok('envoi vide, sans page d\'origine ni cookie', e['methode'] == 'POST' and not e['corps'] and e['url'] == COMPTEUR and 'referer' not in e['entetes'] and 'cookie' not in e['entetes'], e)
    b.ok('le téléphone retient seulement le mois', mois(pg) == ce_mois and re.fullmatch(r'\d{4}-\d{2}', mois(pg) or ''), mois(pg))
    b.ok('2e séance du mois validée, aucun nouvel envoi', seance(pg) and len(envois) == 1, len(envois))
    ouvrir_app(pg); pg.evaluate("compteurEnvoyer()")
    b.ok('réouverture : aucun nouvel envoi', len(envois) == 1, len(envois))
    pg.evaluate("localStorage.setItem('h49_compteur_mois','2020-01')")
    b.ok('nouveau mois : compté de nouveau', seance(pg) and len(envois) == 2 and mois(pg) == ce_mois, (len(envois), mois(pg)))
    b.ok('aucune erreur', not errs, errs[:3]); ctx.close()

    # 2. Hors ligne, puis panne : la séance est gardée, nouvel essai à une ouverture suivante
    ctx, pg, errs, envois, panne = contexte(br)
    panne['v'] = 'reseau'; ouvrir_app(pg)
    b.ok('sans réseau : séance enregistrée, envoi en attente', seance(pg) and envois == [] and mois(pg) == ce_mois + '?', mois(pg))
    b.ok('sans réseau : fenêtre de fin affichée comme d\'habitude', pg.is_visible('#finish-overlay'))
    panne['v'] = 500; ouvrir_app(pg); pg.wait_for_timeout(4000)
    b.ok('compteur en panne : toujours en attente', len(envois) == 1 and mois(pg) == ce_mois + '?', (len(envois), mois(pg)))
    panne['v'] = None; ouvrir_app(pg); pg.wait_for_timeout(4000)
    b.ok('compteur revenu : envoyé tout seul', len(envois) == 2 and mois(pg) == ce_mois, (len(envois), mois(pg)))
    pg.evaluate("localStorage.setItem('h49_compteur_mois','2020-01?')"); ouvrir_app(pg); pg.evaluate("compteurEnvoyer()"); pg.wait_for_timeout(200)
    b.ok('attente d\'un mois passé : jamais envoyée', len(envois) == 2, len(envois))
    b.ok('panne : aucune erreur', not errs, errs[:3]); ctx.close()

    # 3. Refus dans Réglages
    ctx, pg, errs, envois, panne = contexte(br)
    ouvrir_app(pg); pg.evaluate("switchTab('reglages')")
    choix = lambda: pg.evaluate("[...document.querySelectorAll('#compteur-choice button')].map(x=>[x.textContent,x.getAttribute('aria-checked'),x.classList.contains('active')])")
    b.ok('au départ : Participer', choix() == [['Participer', 'true', True], ['Refuser', 'false', False]], choix())
    pg.evaluate("localStorage.setItem('h49_compteur_mois', compteurMois()+'?')")
    pg.click('#compteur-choice [data-cpt-choice=off]')
    b.ok('Refuser : choix montré, envoi en attente oublié', choix()[1][2] and not choix()[0][2] and mois(pg) is None, (choix(), mois(pg)))
    ouvrir_app(pg)
    b.ok('refus gardé, séance validée, rien n\'est envoyé', choix()[1][2] and seance(pg) and envois == [] and mois(pg) is None, envois)
    pg.evaluate("switchTab('reglages'); document.querySelectorAll('.open').forEach(x=>x.classList.remove('open'))")
    pg.evaluate("setCompteurPreference('on')")
    b.ok('Participer de nouveau : compté à la séance suivante', seance(pg) and len(envois) == 1, len(envois))
    b.ok('refus : aucune erreur', not errs, errs[:3]); ctx.close()

    # 4. Version de test : jamais comptée, ni le téléphone ensuite en production
    ctx, pg, errs, envois, panne = contexte(br)
    ouvrir_app(pg, 'dev/')
    b.ok('version de test : séance validée, rien n\'est envoyé', seance(pg) and envois == [] and mois(pg) is None, envois)
    ouvrir_app(pg)
    b.ok('même téléphone en production : pas compté', seance(pg) and envois == [], envois)
    ctx.close()

    # Hors de l'adresse publique (tests, essai en local, copie) : rien n'est envoyé au vrai compteur
    with Srv() as local:
        ctx, pg, errs = newpage(br)
        vrais = []
        ctx.route('**/*.workers.dev/**', lambda r: (vrais.append(r.request.url), r.abort()))
        pg.goto(local); pg.wait_for_timeout(700)
        b.ok('en local : séance validée, rien n\'est envoyé ni retenu', seance(pg) and vrais == [] and mois(pg) is None, (vrais, mois(pg)))
        ctx.close()

    # 5. Code publié : adresse et connect-src vont ensemble
    url = re.search(r"const COMPTEUR_URL = '([^']*)'", (REPO / 'js/compteur.js').read_text(encoding='utf-8')).group(1)
    csp = re.search(r'connect-src ([^;]*);', (REPO / 'index.html').read_text(encoding='utf-8')).group(1)
    b.ok('adresse du compteur autorisée par la page (ou pas encore relié)', not url or url.rstrip('/') in csp, url)
    if not url:
        ctx, pg, errs, envois, panne = contexte(br, relie=False)
        ouvrir_app(pg)
        b.ok('pas encore relié : séance validée, rien n\'est envoyé ni retenu', seance(pg) and envois == [] and mois(pg) is None and not errs, (mois(pg), errs))
        ctx.close()

    # 6. Mise en page et anglais
    for w, th in variantes():
        ctx, pg, errs, *_ = contexte(br, theme=th, w=w)
        ouvrir_app(pg); pg.evaluate("switchTab('reglages'); document.querySelector('.compteur-card').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
        b.ok(f'[{w} {th}] rien ne déborde', not debordements(pg), debordements(pg)); ctx.close()
    ctx, pg, errs, *_ = contexte(br, langue='en')
    ouvrir_app(pg); pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(300)
    t = pg.inner_text('.compteur-card') + pg.inner_text('.support-card')
    b.ok('anglais : carte et soutien traduits', all(x in t for x in ('User count', 'Take part', 'Opt out', 'number of active users', 'helps keep me motivated', 'collects no data about you')), t)
    ctx.close(); br.close()
sys.exit(b.fin())
