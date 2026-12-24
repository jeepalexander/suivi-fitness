"""1.8.132 (co-auteur : Claude) : « Une idée ? Un souci ? » (js/retours.js).
Carte des Réglages juste avant « Soutenir l'app » ; fenêtre : 4 types, texte, e-mail facultatif, encadré
« Informations transmises avec ton message » + « Bon à savoir » ; « Envoyer » grisé tant que type et texte manquent ;
envoi à Web3Forms (simulé ici, rien ne part) avec le type, le texte, l'e-mail et les informations techniques,
jamais le prénom, les séances ni les programmes ; échec → message gardé ; « Ajouter un exercice » : recherche sans
résultat → « Demander « … » », fenêtre déjà remplie, retour à la liste ; erreur de l'app → petit message une seule
fois, qui ouvre la fenêtre avec « Un bug » et l'erreur. Clair et sombre, 390 et 360 px."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Srv, newpage, sync_playwright, OVERFLOW_JS

OK = True
def check(label, cond, detail=''):
    global OK
    print(('  OK  ' if cond else '  ÉCHEC ') + label + ('' if cond else f'  -> {detail}'))
    OK = OK and bool(cond)

def route(ctx, sent, ok=True):
    def handler(r):
        if r.request.method == 'OPTIONS':
            return r.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST'})
        if r.request.method == 'POST':
            sent.append(json.loads(r.request.post_data or '{}'))
        if ok:
            r.fulfill(status=200, content_type='application/json', body='{"success":true,"message":"ok"}',
                      headers={'Access-Control-Allow-Origin': '*'})
        else:
            r.abort()
    ctx.route('https://api.web3forms.com/**', handler)

def ouvre_fenetre(pg):
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
    pg.click('#feedback-btn'); pg.wait_for_timeout(350)

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    for th in ('light', 'dark'):
        for w in (390, 360):
            t = f'[{th} {w}]'
            ctx, pg, errs = newpage(br, w=w, pref=th)
            sent = []; route(ctx, sent)
            pg.goto(base + 'index.html'); pg.wait_for_timeout(700)
            pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
            titles = pg.evaluate("[...document.querySelectorAll('#tab-reglages .card-title')].map(e=>e.textContent)")
            i = titles.index('Une idée ? Un souci ?') if 'Une idée ? Un souci ?' in titles else -9
            check(f"{t} carte « Une idée ? Un souci ? » juste avant « Compteur d'usagers » (1.8.282) et « Soutenir l'app »", titles[i + 1:i + 3] == ["Compteur d'usagers", "Soutenir l'app"], titles)
            check(f"{t} bouton gris « Écrire un message »", pg.evaluate("(b=>b.textContent.trim()==='Écrire un message'&&b.classList.contains('btn-secondary'))(document.getElementById('feedback-btn'))"))
            ouvre_fenetre(pg)
            info = pg.evaluate("""(()=>{const s=document.querySelector('#sheet-overlay .sheet');return {
              titre:s.querySelector('.sheet-title').textContent, types:[...s.querySelectorAll('.fb-rows .aide-row b')].map(b=>b.textContent),
              diag:s.querySelector('.fb-diag').innerText, envoi:document.getElementById('fb-send').disabled,
              mail:document.getElementById('fb-mail').placeholder}})()""")
            check(f"{t} titre et 4 types", info['titre'] == 'Une idée ? Un souci ?' and info['types'] == ['Un bug', 'Une amélioration', 'Une nouvelle fonction', 'Un exercice qui manque'], info)
            check(f"{t} encadré : « Informations transmises avec ton message », version, « Bon à savoir »",
                  'Informations transmises avec ton message' in info['diag'] and 'Version 1.8.' in info['diag'] and 'Bon à savoir' in info['diag'] and 'ni tes séances, ni tes programmes' in info['diag'], info['diag'])
            check(f"{t} e-mail facultatif", 'facultatif' in info['mail'], info)
            check(f"{t} « Envoyer » grisé sans type ni texte", info['envoi'] is True)
            trait = pg.evaluate("getComputedStyle(document.querySelector('.fb-know')).borderTopStyle")
            check(f"{t} trait avant « Bon à savoir »", trait == 'solid', trait)
            pg.fill('#fb-text', 'Le graphique ne s’affiche plus.'); pg.wait_for_timeout(100)
            check(f"{t} toujours grisé sans type", pg.evaluate("document.getElementById('fb-send').disabled"))
            pg.click('.fb-rows .aide-row >> nth=0'); pg.wait_for_timeout(150)
            check(f"{t} type choisi : texte gardé, « Un bug » coché, « Envoyer » actif",
                  pg.evaluate("document.getElementById('fb-text').value") == 'Le graphique ne s’affiche plus.'
                  and pg.evaluate("document.querySelector('.fb-rows .aide-row').getAttribute('aria-checked')") == 'true'
                  and not pg.evaluate("document.getElementById('fb-send').disabled"))
            ov = pg.evaluate(OVERFLOW_JS)
            check(f"{t} aucun débordement", ov['docW'] <= ov['vw'] and not ov['out'], ov)
            if w == 390:
                pg.evaluate("document.querySelector('#sheet-overlay .sheet').scrollTop=9999; document.activeElement.blur()"); pg.wait_for_timeout(150)
                pg.screenshot(path=f'/tmp/retours_{th}.png')
            pg.fill('#fb-mail', 'pas-un-mail'); pg.click('#fb-send'); pg.wait_for_timeout(300)
            check(f"{t} e-mail incomplet : rien n'est envoyé", not sent and pg.evaluate("!!document.querySelector('#sheet-overlay.open #fb-text')"))
            pg.fill('#fb-mail', 'test@exemple.fr'); pg.click('#fb-send'); pg.wait_for_timeout(600)
            b = sent[0] if sent else {}
            check(f"{t} envoyé : clé, type, texte, e-mail, informations", b.get('access_key') == '7dd2865f-766c-49f5-baec-977d0bc22b1d' and b.get('type') == 'Un bug'
                  and b.get('message') == 'Le graphique ne s’affiche plus.' and b.get('email') == 'test@exemple.fr' and 'Version 1.8.' in b.get('informations', ''), b)
            nom = pg.evaluate("state.userName || ''")
            data = json.dumps(b, ensure_ascii=False)
            check(f"{t} ni prénom, ni séances, ni programmes envoyés",
                  (not nom or nom not in data) and pg.evaluate("state.programs[0].name") not in data and not set(b) - {'access_key', 'subject', 'from_name', 'type', 'message', 'informations', 'botcheck', 'email'}, b)
            check(f"{t} fenêtre fermée et « Merci ! »", not pg.evaluate("!!document.querySelector('#sheet-overlay.open')") and 'Merci' in pg.evaluate("(document.getElementById('toast')||{}).textContent||''"))
            check(f"{t} aucune erreur", not errs, errs)
            ctx.close()

    # Envoi impossible : le message reste
    ctx, pg, errs = newpage(br)
    sent = []; route(ctx, sent, ok=False)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
    ouvre_fenetre(pg)
    pg.click('.fb-rows .aide-row >> nth=2'); pg.fill('#fb-text', 'Un minuteur de gainage'); pg.click('#fb-send'); pg.wait_for_timeout(800)
    check("pas de réseau : fenêtre ouverte, texte gardé, « Envoyer » de nouveau actif, message d'échec",
          pg.evaluate("document.getElementById('fb-text').value") == 'Un minuteur de gainage' and not pg.evaluate("document.getElementById('fb-send').disabled")
          and 'Envoi impossible' in pg.evaluate("document.getElementById('toast').textContent"))
    check("pas de réseau : aucun petit message d'erreur de l'app", 'Oups' not in pg.evaluate("document.getElementById('toast').textContent"))
    pg.click('#fb-cancel'); pg.wait_for_timeout(300)
    check("« Annuler » ferme la fenêtre", not pg.evaluate("!!document.querySelector('#sheet-overlay.open')"))
    ctx.close()

    # « Ajouter un exercice » : exercice introuvable
    for th in ('light', 'dark'):
        ctx, pg, errs = newpage(br, pref=th)
        sent = []; route(ctx, sent)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
        pg.evaluate("switchTab('programme'); editProgram(state.programs[0].id); openAddExercise()"); pg.wait_for_timeout(300)
        pg.fill('#add-search', 'Good morning'); pg.wait_for_timeout(200)
        lab = pg.evaluate("(document.querySelector('#add-list .fb-ask')||{}).textContent||''")
        check(f"[{th}] recherche sans résultat : « Demander « Good morning » »", lab == 'Demander « Good morning »', lab)
        pg.fill('#add-search', 'Développé'); pg.wait_for_timeout(200)
        check(f"[{th}] exercice trouvé : pas de bouton « Demander »", not pg.evaluate("!!document.querySelector('#add-list .fb-ask')"))
        pg.fill('#add-search', 'Good morning'); pg.wait_for_timeout(200)
        pg.click('#add-list .fb-ask'); pg.wait_for_timeout(300)
        check(f"[{th}] fenêtre remplie : « Un exercice qui manque » coché, nom écrit",
              pg.evaluate("document.querySelectorAll('.fb-rows .aide-row')[3].getAttribute('aria-checked')") == 'true'
              and pg.evaluate("document.getElementById('fb-text').value") == 'Good morning')
        # 1.8.135 : le volet haut de « Ajouter un exercice » ne défilait pas : « Envoyer » hors de portée
        sc = pg.evaluate("(s=>({ov:getComputedStyle(s).overflowY, sh:s.scrollHeight, ch:s.clientHeight}))(document.querySelector('#sheet-overlay .sheet'))")
        check(f"[{th}] la fenêtre ouverte depuis la recherche défile", sc['ov'] in ('auto', 'scroll'), sc)
        pg.click('#fb-cancel'); pg.wait_for_timeout(300)
        check(f"[{th}] retour à la liste : le volet ne défile plus en entier (la liste défile seule)",
              pg.evaluate("getComputedStyle(document.querySelector('#sheet-overlay .sheet')).overflowY") == 'hidden')
        check(f"[{th}] « Annuler » : retour à la liste avec la recherche",
              pg.evaluate("!!document.querySelector('#sheet-overlay.open #add-list')") and pg.evaluate("document.getElementById('add-search').value") == 'Good morning'
              and pg.evaluate("!!document.querySelector('#add-list .fb-ask')"))
        pg.fill('#add-search', 'Hack'); pg.wait_for_timeout(200)
        check(f"[{th}] la recherche marche encore après le retour", pg.evaluate("document.querySelectorAll('#add-list .add-item').length") >= 1)
        pg.fill('#add-search', 'Good morning'); pg.wait_for_timeout(150)
        pg.click('#add-list .fb-ask'); pg.wait_for_timeout(300)
        pg.click('#fb-send'); pg.wait_for_timeout(600)
        check(f"[{th}] envoyé (« Un exercice qui manque ») puis retour à la liste",
              sent and sent[0].get('type') == 'Un exercice qui manque' and pg.evaluate("!!document.querySelector('#sheet-overlay.open #add-list')"), sent)
        if th == 'light':
            pg.screenshot(path='/tmp/retours_demander.png')
        check(f"[{th}] aucune erreur", not errs, errs)
        ctx.close()

    # 1.8.135 : petit écran (360 × 640), fenêtre ouverte depuis la recherche : on peut faire défiler jusqu'à « Envoyer »
    ctx, pg, errs = newpage(br, w=360, h=640)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('programme'); editProgram(state.programs[0].id); openAddExercise()"); pg.wait_for_timeout(300)
    pg.fill('#add-search', 'Good morning'); pg.wait_for_timeout(200)
    pg.click('#add-list .fb-ask'); pg.wait_for_timeout(300)
    pg.mouse.move(180, 400); pg.mouse.wheel(0, 2000); pg.wait_for_timeout(400)
    vis = pg.evaluate("(b=>{const r=b.getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0})(document.getElementById('fb-send'))")
    check("petit écran : la molette / le doigt amène « Envoyer » à l'écran", vis)
    ctx.close()

    # Erreur de l'app : petit message une seule fois
    ctx, pg, errs = newpage(br)
    sent = []; route(ctx, sent)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('programme'); setProgramView('home')"); pg.wait_for_timeout(200)
    pg.evaluate("setTimeout(()=>{ undefinedFunctionPourLeTest(); }, 0)"); pg.wait_for_timeout(300)
    toast = pg.evaluate("(document.getElementById('toast')||{}).textContent||''")
    check("erreur : « Oups, un souci est survenu / Touche ici pour me le signaler. »", 'Oups, un souci est survenu' in toast and 'Touche ici' in toast, toast)
    pg.click('#toast'); pg.wait_for_timeout(300)
    diag = pg.evaluate("(document.querySelector('.fb-diag')||{}).innerText||''")
    check("toucher : fenêtre avec « Un bug » coché et l'erreur jointe",
          pg.evaluate("document.querySelector('.fb-rows .aide-row').getAttribute('aria-checked')") == 'true' and 'undefinedFunctionPourLeTest' in diag, diag)
    pg.click('#fb-cancel'); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('toast').classList.remove('show'); setTimeout(()=>{ autreErreurPourLeTest(); }, 0)"); pg.wait_for_timeout(300)
    check("une seule proposition par lancement", not pg.evaluate("document.getElementById('toast').classList.contains('show')"))
    pg.evaluate("showToast('Autre message')"); pg.wait_for_timeout(100); pg.click('#toast'); pg.wait_for_timeout(300)
    check("un autre message touché n'ouvre pas la fenêtre", not pg.evaluate("!!document.querySelector('#sheet-overlay.open')"))
    check("seules les erreurs du test", all('PourLeTest' in e for e in errs), errs)
    ctx.close()

    # Pas de proposition pendant une saisie
    ctx, pg, errs = newpage(br)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
    ouvre_fenetre(pg)
    pg.evaluate("setTimeout(()=>{ erreurPendantSaisiePourLeTest(); }, 0)"); pg.wait_for_timeout(300)
    check("fenêtre ouverte : pas de petit message d'erreur", 'Oups' not in pg.evaluate("(document.getElementById('toast')||{}).textContent||''"))
    check("l'erreur est quand même jointe à l'encadré", 'erreurPendantSaisiePourLeTest' in pg.evaluate("fbDiagLines().join(' ')"))
    ctx.close()
    br.close()

print('\nRÉSULTAT :', 'tout passe' if OK else 'des contrôles échouent')
sys.exit(0 if OK else 1)
