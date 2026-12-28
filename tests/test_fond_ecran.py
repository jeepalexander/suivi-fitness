"""Réglages › Fond d'écran (1.7.7) : choix d'une image, appliquée partout, mémorisée sur l'appareil, sans flash au lancement."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Srv, newpage, sync_playwright, OVERFLOW_JS, REPO

OK = True
def check(label, cond, detail=''):
    global OK
    print(('  OK  ' if cond else '  ÉCHEC ') + label + ('' if cond else f'  -> {detail}'))
    OK = OK and bool(cond)

SHOTS = REPO / 'tests' / 'captures'
# 1.8.236 : les 29 fonds, dans l'ordre du choix
FONDS = ['bienvenue', 'fente', 'saut', 'desert', 'frontsquat', 'salle', 'cordes', 'turquoise', 'encre', 'cercle', 'jaguar', 'louve', 'brasier', 'comete', 'curl', 'kbrouge', 'doree', 'minimal', 'ratelier', 'barre', 'geometrie', 'magnesie', 'kettlebell', 'halteres', 'squat', 'poigne', 'disques', 'rack', 'slamball']

def main():
    shots = '--captures' in sys.argv
    if shots: SHOTS.mkdir(exist_ok=True)
    with Srv() as base, sync_playwright() as p:
        br = p.chromium.launch()
        ctx, pg, errs = newpage(br)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
        check("par défaut : aucun fond d'écran", pg.evaluate("document.documentElement.getAttribute('data-wallpaper')") is None
              and pg.evaluate("getComputedStyle(document.getElementById('app-wallpaper')).display") == 'none')

        pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
        check("Réglages : ligne « Fond d'écran » sous Apparence, valeur « Aucun »",
              pg.evaluate("document.getElementById('wallpaper-row-name').textContent") == 'Aucun'
              and pg.evaluate("(()=>{const c=[...document.querySelectorAll('#tab-reglages .card-title')].map(e=>e.textContent);return c.indexOf(\"Fond d'écran\")===c.indexOf('Apparence')+1})()"))
        pg.click('#wallpaper-row'); pg.wait_for_timeout(300)
        check("la ligne ouvre la page « Fond d'écran », bouton retour visible, Réglages allumé dans la barre (1.8.95)",
              pg.evaluate("document.body.dataset.tab") == 'fond'
              and pg.evaluate("document.getElementById('page-title').textContent") == "Fond d'écran"
              and pg.is_visible('#fond-back')
              and pg.evaluate("document.getElementById('nav-reglages').classList.contains('active')"))
        opts = pg.evaluate("[...document.querySelectorAll('#wallpaper-grid .wallpaper-opt')].map(b=>[b.dataset.wallpaper,b.getAttribute('aria-checked'),b.textContent.trim()])")
        # 1.8.211 : le script de démarrage est dans js/demarrage.js (CSP stricte)
        demarrage = (REPO / 'js' / 'demarrage.js').read_text(encoding='utf-8')
        miss = pg.evaluate("""(idx)=>{const css=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.cssText)}catch(e){return []}}).join(' ');
          return WALLPAPERS.filter(w=>w.id!=='none').filter(w=>!css.includes('data-wallpaper="'+w.id+'"')||!new RegExp('[(|]'+w.id+'[|)]').test(idx)).map(w=>w.id)}""", demarrage)
        check("1.7.94 : chaque fond a sa règle CSS et son entrée dans le script de démarrage", not miss, miss)
        check("30 choix (29 images rangées par style + Aucun), « Aucun » coché (1.7.94 ; 1.8.236 : 6 ajoutés, Suspension et Carnet WOD retirés)", len(opts) == 30 and [o[0] for o in opts] == FONDS + ['none']
              and opts[-1][1] == 'true' and sum(o[1] == 'true' for o in opts) == 1, opts)
        # 1.7.55 : 17 vignettes (19 depuis la 1.7.94) en chargement différé ; on fait défiler la rangée jusqu'au bout pour toutes les charger
        pg.evaluate("document.getElementById('wallpaper-grid').scrollTo(0, 0)"); pg.wait_for_timeout(200)
        for _ in range(18):
            pg.evaluate("document.getElementById('wallpaper-grid').scrollBy(200, 0)"); pg.wait_for_timeout(120)
        pg.wait_for_timeout(500)
        thumbs = pg.evaluate("[...document.querySelectorAll('#wallpaper-grid img')].map(i=>[i.getAttribute('src'),i.complete&&i.naturalWidth>0])")
        check("les 29 vignettes se chargent", len(thumbs) == 29 and all(ok for _, ok in thumbs), thumbs)
        pg.evaluate("document.getElementById('wallpaper-grid').scrollTo(0, 0)")
        if shots: pg.screenshot(path=str(SHOTS / 'fond_grille_aucun.png'))

        pg.click('.wallpaper-opt[data-wallpaper="barre"]'); pg.wait_for_timeout(300)
        check("choisir « Barre » : appliqué tout de suite, coché, mémorisé",
              pg.evaluate("document.documentElement.getAttribute('data-wallpaper')") == 'barre'
              and pg.get_attribute('.wallpaper-opt[data-wallpaper="barre"]', 'aria-checked') == 'true'
              and pg.get_attribute('.wallpaper-opt[data-wallpaper="none"]', 'aria-checked') == 'false'
              and pg.evaluate("localStorage.getItem('h49_wallpaper')") == 'barre')
        bg = pg.evaluate("getComputedStyle(document.getElementById('app-wallpaper')).backgroundImage")
        check("image de fond posée derrière l'app, en-tête transparent", 'wallpapers/barre.jpg' in bg
              and pg.evaluate("getComputedStyle(document.querySelector('header')).backgroundColor") == 'rgba(0, 0, 0, 0)', bg)
        for _ in range(60):
            if pg.evaluate("(()=>{const i=new Image();i.src='wallpapers/barre.jpg';return i.complete})()"): break
            pg.wait_for_timeout(250)
        pg.wait_for_timeout(300)
        if shots: pg.screenshot(path=str(SHOTS / 'fond_grille_barre.png'))
        ov = pg.evaluate(OVERFLOW_JS)
        check("page Fond d'écran : rien ne déborde", ov['docW'] <= ov['vw'] and not ov['out'], ov)

        pg.click('#fond-back'); pg.wait_for_timeout(200)
        check("retour : Réglages, la ligne affiche « Barre » et sa vignette",
              pg.evaluate("document.body.dataset.tab") == 'reglages'
              and pg.evaluate("document.getElementById('wallpaper-row-name').textContent") == 'Barre'
              and 'barre-mini.jpg' in (pg.get_attribute('#wallpaper-row-img', 'src') or '') and pg.is_visible('#wallpaper-row-img'))
        if shots: pg.screenshot(path=str(SHOTS / 'fond_reglages.png'))

        for tab in ['programme', 'seance', 'progression', 'historique']:
            pg.evaluate(f"switchTab('{tab}')"); pg.wait_for_timeout(250)
            vis = pg.evaluate("getComputedStyle(document.getElementById('app-wallpaper')).display")
            check(f"onglet {tab} : le fond reste affiché", vis == 'block', vis)
            if shots: pg.screenshot(path=str(SHOTS / f'fond_{tab}.png'))

        pg.reload(); pg.wait_for_timeout(100)
        check("au relancement : le fond est posé avant le premier affichage", pg.evaluate("document.documentElement.getAttribute('data-wallpaper')") == 'barre')

        pg.evaluate("setThemePreference('dark')"); pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(300)
        veil = pg.evaluate("getComputedStyle(document.getElementById('app-wallpaper'),'::after').backgroundImage")
        check("thème sombre : voile sombre sur l'image", 'rgba(0, 0, 0' in veil, veil)
        if shots: pg.screenshot(path=str(SHOTS / 'fond_programme_sombre.png'))
        pg.evaluate("setThemePreference('light')")

        pg.evaluate("switchTab('fond')"); pg.click('.wallpaper-opt[data-wallpaper="none"]'); pg.wait_for_timeout(200)
        check("« Aucun » : retour au fond blanc, choix retenu (1.8.29)",
              pg.evaluate("document.documentElement.getAttribute('data-wallpaper')") is None
              and pg.evaluate("localStorage.getItem('h49_wallpaper')") == 'none'
              and pg.evaluate("getComputedStyle(document.getElementById('app-wallpaper')).display") == 'none')

        pg.evaluate("localStorage.setItem('h49_wallpaper','inconnu')"); pg.reload(); pg.wait_for_timeout(300)
        check("valeur inconnue ignorée", pg.evaluate("document.documentElement.getAttribute('data-wallpaper')") is None
              and pg.evaluate("getWallpaper()") == 'none')
        exported = pg.evaluate("JSON.stringify(state)")
        check("le fond d'écran ne fait pas partie des données sauvegardées", 'wallpaper' not in exported)

        sw = (REPO / 'sw.js').read_text(encoding='utf-8')
        check("les 58 images sont mises en cache par le service worker (hors connexion)",
              all(f"'./wallpapers/{k}{s}.jpg'" in sw for k in FONDS for s in ['', '-mini'])
              and all((REPO / 'wallpapers' / f'{k}{s}.jpg').exists() for k in FONDS for s in ['', '-mini']))
        sw_gone = [k for k in ['course', 'cuivre', 'silhouette', 'escaliers'] if f"'./wallpapers/{k}" in sw or (REPO / 'wallpapers' / f'{k}.jpg').exists()]
        check("1.8.70 : Course, Cuivre, Silhouette et Escaliers retirés (fichiers et cache)", not sw_gone, sw_gone)
        pg.evaluate("localStorage.setItem('h49_wallpaper','cuivre')"); pg.reload(); pg.wait_for_timeout(600)
        check("1.8.70 : un fond retiré (Cuivre) ramène à « Aucun »", pg.evaluate("getWallpaper()") == 'none'
              and pg.evaluate("document.documentElement.getAttribute('data-wallpaper')") is None)
        gone = [k for k in ['suspension', 'wod'] if f"'./wallpapers/{k}" in sw or (REPO / 'wallpapers' / f'{k}.jpg').exists()]
        check("1.8.236 : Suspension et Carnet WOD retirés (fichiers et cache)", not gone, gone)
        pg.evaluate("localStorage.setItem('h49_wallpaper','wod')"); pg.reload(); pg.wait_for_timeout(600)
        check("1.8.236 : qui avait Carnet WOD passe à « Bienvenue »", pg.evaluate("getWallpaper()") == 'bienvenue'
              and pg.evaluate("localStorage.getItem('h49_wallpaper')") == 'bienvenue'
              and pg.evaluate("document.documentElement.getAttribute('data-wallpaper')") == 'bienvenue')
        check("aucune erreur JavaScript", not errs, errs)
        ctx.close(); br.close()
    print('\nTOUS LES TESTS PASSENT' if OK else '\nÉCHECS')
    sys.exit(0 if OK else 1)

if __name__ == '__main__':
    main()
