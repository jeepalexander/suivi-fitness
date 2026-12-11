"""Indicateur de mise à jour : avec un vrai service worker, une nouvelle version déclenche l'avis
« version prête » SANS recharger la page ; le bouton relance et la saisie en cours est conservée.
1.8.125 : fenêtre « Nouvelle version » (nouveautés, « Installer maintenant » / « Plus tard ») ; « Plus tard » garde
l'ancienne version même après un rechargement ; la fenêtre ne revient pas d'elle-même ; « Installer » de Réglages la
rouvre ; un téléphone sans accord enregistré (version d'avant la 1.8.125) est mis à jour d'office, puis voit
« Nouvelle version installée » une fois."""
import json, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path
from harness import *

res = []


def check(name, ok, extra=''):
    res.append(ok)
    print(('OK   ' if ok else 'ÉCHEC'), name, extra)


def wait_for(pg, js, timeout=15000):
    """Interroge la page jusqu'à ce que l'expression soit vraie (wait_for_function est bloqué par la CSP de l'application)."""
    fin = time.time() + timeout / 1000
    while time.time() < fin:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        time.sleep(0.25)
    return False


# Copie jetable du dépôt : on y simule une nouvelle version en modifiant sw.js et manifest.json
tmp = Path(tempfile.mkdtemp(prefix='sf_maj_'))
for item in REPO.iterdir():
    if item.name in ('.git', '.github', 'tests', '__pycache__'):
        continue
    (shutil.copytree if item.is_dir() else shutil.copy2)(item, tmp / item.name)
version = re.search(r"APP_VERSION = '([^']+)'", (tmp / 'sw.js').read_text(encoding='utf-8')).group(1)

port = free_port = __import__('harness')._free_port()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=tmp,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
base = f'http://127.0.0.1:{port}/'
try:
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx, pg, errs = newpage(br, 390, 844, pref='light', sw='allow', native_dialogs=False)
        pg.goto(base + 'index.html')
        ok = wait_for(pg, "navigator.serviceWorker.controller !== null")
        check('service worker installé et actif', ok)
        pg.wait_for_timeout(600)
        check(f'version exécutée affichée dans Historique ({version})', pg.inner_text('#update-version') == f'Version {version}', pg.inner_text('#update-version'))
        check('titre de l\'en-tête : sans numéro de version (il est dans Réglages)', pg.inner_text('#app-title').strip() == 'MON CARNET DE SALLE')
        check('première installation : aucun avis de mise à jour', pg.evaluate("document.getElementById('update-banner').hidden") is True and not pg.evaluate("document.getElementById('nav-reglages').classList.contains('has-update')"))

        # vérification sans nouvelle version
        pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(300)
        pg.click('.update-check')
        ok = wait_for(pg, "document.getElementById('update-status').textContent.startsWith('À jour')", 8000)
        check('« Vérifier » sans nouvelle version : « À jour · vérifié à hh:mm »', ok, pg.inner_text('#update-status'))
        check('toujours aucun avis', pg.evaluate("document.getElementById('update-banner').hidden") is True)

        # saisie en cours + témoin pour prouver qu'aucun rechargement n'a lieu
        pg.evaluate("switchTab('progression')"); pg.fill('#new-weight', '70.2'); pg.wait_for_timeout(150)
        pg.evaluate("window.__temoin = 12345")

        # nouvelle version publiée : sw.js, manifest.json et nouveautes.json changent
        def publier(de, vers, phrases):
            sw = (tmp / 'sw.js').read_text(encoding='utf-8').replace(f"APP_VERSION = '{de}'", f"APP_VERSION = '{vers}'")
            (tmp / 'sw.js').write_text(sw, encoding='utf-8')
            mf = (tmp / 'manifest.json').read_text(encoding='utf-8').replace(f'"version": "{de}"', f'"version": "{vers}"')
            (tmp / 'manifest.json').write_text(mf, encoding='utf-8')
            (tmp / 'nouveautes.json').write_text(json.dumps({vers: phrases}, ensure_ascii=False), encoding='utf-8')
            # 1.8.102 : comme release.py, recalculer les empreintes (sinon l'ancien manifest.json est repris du cache)
            subprocess.run([sys.executable, str(tmp / 'tools' / 'empreintes.py')], check=True, capture_output=True)
        publier(version, '9.9.9', ['Phrase de test de la 9.9.9.'])
        pg.evaluate("setHistorySaveMark(1, 'saving')")   # 1.8.203 : sauvegarde en cours
        fenetre = "(() => { const o = document.getElementById('ask-overlay'); return !!(o && o.classList.contains('open')) && document.getElementById('ask-title').textContent; })()"

        pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
        pg.click('.update-check')
        # 1.8.19 : plus de bandeau ; le statut dit « Mise à jour téléchargée : version 9.9.9 »
        ok = wait_for(pg, "document.getElementById('update-status').textContent.startsWith('Mise à jour téléchargée')", 20000)
        check('nouvelle version installée : statut « Mise à jour téléchargée »', ok and pg.evaluate("document.getElementById('update-banner').hidden") is True)
        txt = pg.inner_text('#update-status')
        check('le statut cite la nouvelle version (9.9.9)', txt.strip() == 'Mise à jour téléchargée : version 9.9.9', txt)
        check('pastille sur l\'onglet Réglages + libellé d\'accessibilité', pg.evaluate("document.getElementById('nav-reglages').classList.contains('has-update')") and 'mise à jour' in pg.evaluate("document.getElementById('nav-reglages').getAttribute('aria-label')"))
        check('la page affiche toujours la version exécutée (pas 9.9.9)', pg.inner_text('#update-version') == f'Version {version}', pg.inner_text('#update-version'))
        check('AUCUN rechargement automatique (témoin conservé)', pg.evaluate("window.__temoin") == 12345)
        pg.evaluate("switchTab('progression')")
        check('saisie en cours intacte (poids corporel)', pg.input_value('#new-weight') == '70.2')

        pg.wait_for_timeout(3000)
        check('pendant une sauvegarde : pas de fenêtre « Nouvelle version »',
              not pg.evaluate("document.getElementById('ask-overlay')?.classList.contains('open') || false"))
        pg.evaluate("setHistorySaveMark(1, 'done')")

        # 1.8.125 : la fenêtre « Nouvelle version » s'ouvre d'elle-même, avec les nouveautés
        ok = wait_for(pg, fenetre + " === 'Nouvelle version'", 8000)
        check('fenêtre « Nouvelle version » ouverte d\'elle-même', ok)
        li = pg.evaluate("[...document.querySelectorAll('#ask-overlay .news-list li')].map(l => l.textContent)")
        check('elle liste les nouveautés de la nouvelle version', li == ['Phrase de test de la 9.9.9.'], li)
        check('boutons « Installer maintenant » et « Plus tard »', pg.inner_text('#ask-ok') == 'Installer maintenant' and pg.inner_text('#ask-cancel') == 'Plus tard')
        pg.click('#ask-cancel'); pg.wait_for_timeout(300)
        check('« Plus tard » : fenêtre fermée, aucun rechargement', not pg.evaluate(fenetre) and pg.evaluate("window.__temoin") == 12345)
        # rechargement = l'app fermée puis rouverte : l'ancienne version reste servie
        pg.reload(); pg.wait_for_timeout(2500)
        check('après « Plus tard » et réouverture : toujours l\'ancienne version', pg.inner_text('#update-version') == f'Version {version}', pg.inner_text('#update-version'))
        check('la pastille de Réglages est toujours là', pg.evaluate("document.getElementById('nav-reglages').classList.contains('has-update')"))
        check('la fenêtre ne revient pas d\'elle-même', not pg.evaluate(fenetre))
        pg.evaluate("switchTab('progression')")
        check('saisie en cours intacte après réouverture', pg.input_value('#new-weight') == '70.2', pg.input_value('#new-weight'))

        # 1.8.17 : « Vérifier » devient « Installer » (jaune) ; il relance, nouvelle version, saisie conservée par le brouillon
        pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
        check('« Installer » en jaune à la place de « Vérifier »', pg.inner_text('.update-check') == 'Installer' and pg.evaluate("document.querySelector('.update-check').classList.contains('install')"), pg.inner_text('.update-check'))
        pg.click('.update-check')
        check('« Installer » de Réglages rouvre la fenêtre « Nouvelle version »', wait_for(pg, fenetre + " === 'Nouvelle version'", 5000))
        pg.click('#ask-ok'); pg.wait_for_timeout(2500)
        check('après relance : version 9.9.9 en service', wait_for(pg, "document.getElementById('update-version').textContent==='Version 9.9.9'", 8000), pg.inner_text('#update-version'))
        check('après relance : le bouton redevient « Vérifier »', pg.inner_text('.update-check') == 'Vérifier', pg.inner_text('.update-check'))
        check('après relance : plus d\'avis', pg.evaluate("document.getElementById('update-banner').hidden") is True and not pg.evaluate("document.getElementById('nav-reglages').classList.contains('has-update')"))
        pg.evaluate("switchTab('progression')")
        check('après relance : poids saisi restauré par le brouillon', pg.input_value('#new-weight') == '70.2', pg.input_value('#new-weight'))
        check('après « Installer maintenant » : pas de fenêtre « installée »', not pg.evaluate(fenetre))

        # Téléphone sans accord enregistré (comme une version d'avant la 1.8.125) : mise à jour d'office,
        # puis « Nouvelle version installée » une seule fois
        pg.evaluate("caches.keys().then(ks => Promise.all(ks.filter(k => k.endsWith(':etat')).map(k => caches.delete(k))))")
        pg.evaluate("localStorage.setItem('h49_maj_vue', '9.9.10')")   # l'ancien code n'avait pas de fenêtre
        pg.wait_for_timeout(300)
        publier('9.9.9', '9.9.10', ['Phrase de test de la 9.9.10.'])
        pg.evaluate("switchTab('reglages')"); pg.click('.update-check')
        wait_for(pg, "document.getElementById('update-status').textContent.startsWith('Mise à jour téléchargée')", 20000)
        pg.reload(); pg.wait_for_timeout(1000)
        check('sans accord enregistré : nouvelle version en service d\'office', wait_for(pg, "document.getElementById('update-version').textContent==='Version 9.9.10'", 8000), pg.inner_text('#update-version'))
        ok = wait_for(pg, fenetre + " === 'Nouvelle version installée'", 8000)
        txt = pg.evaluate("document.querySelector('#ask-overlay .sheet-text') && document.querySelector('#ask-overlay .sheet-text').textContent")
        check('« Nouvelle version installée » : de 9.9.9 à 9.9.10, avec ses nouveautés', ok and '9.9.9' in (txt or '') and '9.9.10' in (txt or '')
              and pg.evaluate("[...document.querySelectorAll('#ask-overlay .news-list li')].map(l => l.textContent)") == ['Phrase de test de la 9.9.10.'], txt)
        pg.click('#ask-ok'); pg.wait_for_timeout(300)
        pg.reload(); pg.wait_for_timeout(2500)
        check('« Nouvelle version installée » ne revient pas', not pg.evaluate(fenetre))
        check('aucune erreur JS', not errs, str(errs))

        # serveur injoignable (équivalent d'une coupure réseau) : message clair, pas de fausse alerte
        srv.terminate(); srv.wait(); time.sleep(0.5)
        pg.evaluate("switchTab('reglages')"); pg.click('.update-check'); pg.wait_for_timeout(1500)
        st = pg.inner_text('#update-status')
        check('réseau coupé : « Vérification impossible », sans fausse alerte', 'impossible' in st and pg.evaluate("document.getElementById('update-banner').hidden") is True, st)
        ctx.close(); br.close()
finally:
    srv.terminate()
    shutil.rmtree(tmp, ignore_errors=True)
print('\n', sum(res), '/', len(res), 'contrôles OK')
sys.exit(0 if all(res) else 1)
