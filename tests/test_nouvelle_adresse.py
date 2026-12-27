"""Passage à app.moncarnetdesalle.fr (1.8.279) : l'app marche à la racine d'un nom de domaine comme dans
/suivi-fitness/ ; liens, affiches et message de Firefox suivent l'adresse ouverte ; un carnet sauvegardé à
l'ancienne adresse se restaure à la nouvelle. Les deux adresses sont simulées (aucun accès au réseau)."""
import json, mimetypes, sys, tempfile
from pathlib import Path
from urllib.parse import unquote, urlparse
from harness import DATA, REPO, newpage, sync_playwright

ANCIENNE = 'https://jeepalexander.github.io/suivi-fitness/'
NOUVELLE = 'https://app.moncarnetdesalle.fr/'
FIREFOX = "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0'});"
res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])


def servir(ctx, base):
    """Sert le dépôt à l'adresse « base » ; la version de test est le même code, dans dev/."""
    racine = urlparse(base).path

    def rep(route):
        chemin = unquote(urlparse(route.request.url).path)[len(racine):]
        chemin = chemin.removeprefix('dev/') or 'index.html'
        f = REPO / chemin
        if not f.is_file():
            route.fulfill(status=404, body=''); return
        route.fulfill(status=200, body=f.read_bytes(), content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base + '**', rep)


with sync_playwright() as p:
    br = p.chromium.launch()
    sauvegarde = Path(tempfile.mkdtemp()) / 'carnet.json'
    attendu = None
    for base in (ANCIENNE, NOUVELLE):
        nom = urlparse(base).hostname
        affiche = 'app.moncarnetdesalle.fr'   # 1.8.308 : les cartes donnent toujours la nouvelle adresse
        ctx, pg, errs = newpage(br, seed=base == ANCIENNE)
        servir(ctx, base)
        pg.goto(base); pg.wait_for_timeout(700)
        ok(f'{nom} : invitation vers la production', pg.evaluate('appShareUrl()') == base, pg.evaluate('appShareUrl()'))
        ok(f'{nom} : retour de Google à la même adresse', pg.evaluate('driveRedirectUri()') == base, pg.evaluate('driveRedirectUri()'))
        # Affiche de record : adresse dessinée, puis lien joint au partage
        textes = pg.evaluate("""async () => {
            const vus = [], f = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function (t) { vus.push(String(t)); return f.apply(this, arguments); };
            const d = []; const o = window.carteTexte;
            window.carteTexte = function (g, t) { d.push(String(t)); return o.apply(this, arguments); };
            try { await carteDessiner({ exercice: 'SQUAT', nom: '', type: 'poids', valeur: '100', unite: 'kg' }); } catch (e) { /* l'en-tête est déjà dessiné */ }
            window.carteTexte = o; CanvasRenderingContext2D.prototype.fillText = f;
            return d.concat(vus);
        }""")
        ok(f"{nom} : l'affiche porte cette adresse", affiche in textes, textes[:8])
        lien = pg.evaluate("""async () => {
            let t = null;
            navigator.canShare = () => true; navigator.share = async (o) => { t = o.text; };
            await carteEnvoyer({ file: new File(['x'], 'record.png', { type: 'image/png' }) });
            return t;
        }""")
        ok(f'{nom} : lien joint au partage (nouvelle adresse)', lien == 'https://app.moncarnetdesalle.fr', lien)
        if base == ANCIENNE:
            attendu = pg.evaluate("[state.history.length, getPrograms().length, state.weights.length]")
            sauvegarde.write_text(pg.evaluate("JSON.stringify(state, null, 2)"), encoding='utf-8')
        else:
            avant = pg.evaluate("state.history.length")
            ok('nouvelle adresse : carnet vide au départ', avant == 0, avant)
            pg.evaluate("""(t) => {
                return importData({ target: { files: [new File([t], 'carnet.json', { type: 'application/json' })], value: '' } }); }""",
                sauvegarde.read_text(encoding='utf-8'))
            pg.reload(); pg.wait_for_timeout(700)
            apres = pg.evaluate("[state.history.length, getPrograms().length, state.weights.length]")
            ok('carnet restauré à la nouvelle adresse : mêmes séances, programmes et pesées', apres == attendu and apres[0] > 0, (attendu, apres))
            memes = pg.evaluate("(t) => JSON.stringify(state.history) === JSON.stringify(JSON.parse(t).history)", sauvegarde.read_text(encoding='utf-8'))
            ok('séances identiques une à une', memes)
        ok(f'{nom} : aucune erreur JavaScript', not errs, errs)
        # Version de test
        pg.goto(base + 'dev/'); pg.wait_for_timeout(500)
        ok(f'{nom}/dev/ : version de test, liens vers la production, même carnet',
           pg.evaluate('isTestVersion() && appShareUrl()') == base and pg.evaluate('state.history.length') == attendu[0])
        ctx.close()
        # Message de Firefox, en français puis en anglais
        for langue in ('fr', 'en'):
            ctx, pg, errs = newpage(br)
            servir(ctx, base)
            pg.add_init_script(FIREFOX + "localStorage.setItem('h49_lang','%s');" % langue)
            pg.goto(base); pg.wait_for_timeout(400)
            t = pg.evaluate("""async () => { let v = ''; const a = window.askSheet; window.askSheet = async (o) => { v = o.text; };
                document.querySelectorAll('#ask-overlay.open, #sheet-overlay.open').forEach(e => e.classList.remove('open'));
                persistExplainPending = true; await maybeExplainPersist(); window.askSheet = a; return translateText(v.split('\\n\\n')[0]); }""")
            ok(f'{nom} : Firefox ({langue}) cite la bonne adresse', nom in t and ('allow' in t) == (langue == 'en'), t[:160])
            ctx.close()
    br.close()
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
