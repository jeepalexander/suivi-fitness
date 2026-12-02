"""Écran allumé pendant la séance (1.8.115, co-auteur : Claude) : carte « Écran pendant la séance » des Réglages
(Reste allumé / Se met en veille, activé par défaut, gardé après rechargement) ; le verrou d'écran (navigator.wakeLock)
est pris seulement pendant une séance en cours et si l'option est choisie, relâché à la fin, à l'annulation, quand
l'option est retirée ou quand l'app passe en arrière-plan, puis repris au retour ; navigateur sans wakeLock : boutons
grisés et message. Le vrai verrou n'existe pas en headless : navigator.wakeLock est remplacé par un faux qui compte.
390 et 360 px, clair et sombre. Captures dans /tmp/ecran_allume."""
import os
from harness import Srv, sync_playwright, newpage, ouvrir, debordements, Bilan, variantes

OUT = '/tmp/ecran_allume'
os.makedirs(OUT, exist_ok=True)
b = Bilan()

# Faux verrou : window.__wl = {req: demandes, held: verrous tenus}
FAUX = """(()=>{window.__wl={req:0,held:0};
const mk=()=>{const t=new EventTarget();t.released=false;t.type='screen';
 t.release=async()=>{if(!t.released){t.released=true;window.__wl.held--;t.dispatchEvent(new Event('release'))}};return t};
window.__wlSentinels=[];
Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async(k)=>{window.__wl.req++;window.__wl.held++;
 const s=mk();window.__wlSentinels.push(s);return s}}});})();"""
SANS = "Object.defineProperty(navigator,'wakeLock',{configurable:true,value:undefined});"
DEBUT = "switchTab('programme'); setProgramView('home'); localStorage.setItem('workout_start_time', Date.now()-90000); startSeance()"
HELD = "window.__wl.held"
# Le navigateur relâche le verrou quand la page est cachée : simulé en relâchant et en forçant document.hidden
CACHER = """(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
window.__wlSentinels.forEach(s=>s.release());document.dispatchEvent(new Event('visibilitychange'))})()"""
MONTRER = """(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});
document.dispatchEvent(new Event('visibilitychange'))})()"""

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, theme in variantes():
        tag = f'[{w} {theme}] '
        ctx, pg, errs = newpage(br, w, 844, pref=theme, scheme=theme)
        pg.add_init_script(FAUX)
        pg.goto(url + 'index.html'); pg.wait_for_timeout(800)
        ouvrir(pg, 'reglages', 300)
        b.ok(tag + 'carte « Écran pendant la séance » dans les Réglages', pg.is_visible('.wakelock-card'))
        b.ok(tag + 'activé par défaut (« Reste allumé » choisi)',
             pg.locator('#wakelock-choice [data-wl-choice="on"].active').count() == 1
             and pg.get_attribute('#wakelock-choice [data-wl-choice="on"]', 'aria-checked') == 'true')
        ouvrir(pg, DEBUT, 400)
        b.ok(tag + 'par défaut : verrou pris pendant la séance', pg.evaluate(HELD) == 1)
        pg.evaluate("resetWorkoutTimer()"); pg.wait_for_timeout(200)
        b.ok(tag + 'par défaut : relâché à la fin', pg.evaluate(HELD) == 0)
        ouvrir(pg, 'reglages', 300)
        pg.click('#wakelock-choice [data-wl-choice="off"]'); pg.wait_for_timeout(200)
        b.ok(tag + 'sans débordement ni erreur', not debordements(pg) and not errs, (debordements(pg), errs))
        pg.screenshot(path=f'{OUT}/{w}_{theme}_reglages_off.png')
        # Option désactivée : la séance ne prend pas le verrou
        ouvrir(pg, DEBUT, 400)
        b.ok(tag + 'option désactivée : pas de verrou pendant la séance', pg.evaluate(HELD) == 0 and pg.evaluate('window.__wl.req') == 1)
        # Activée pendant la séance : pris aussitôt
        ouvrir(pg, 'reglages', 300)
        pg.click('#wakelock-choice [data-wl-choice="on"]'); pg.wait_for_timeout(200)
        b.ok(tag + '« Reste allumé » choisi', pg.locator('#wakelock-choice [data-wl-choice="on"].active').count() == 1)
        b.ok(tag + 'activée pendant une séance en cours : verrou pris', pg.evaluate(HELD) == 1)
        pg.screenshot(path=f'{OUT}/{w}_{theme}_reglages_on.png')
        # Changer d'onglet : un seul verrou, pas de nouvelle demande
        ouvrir(pg, 'progression', 300); ouvrir(pg, 'historique', 300); pg.wait_for_timeout(1200)
        b.ok(tag + 'changer d\'onglet ne redemande pas le verrou', pg.evaluate(HELD) == 1 and pg.evaluate('window.__wl.req') == 2)
        # Arrière-plan puis retour
        pg.evaluate(CACHER); pg.wait_for_timeout(200)
        b.ok(tag + 'app en arrière-plan : verrou relâché', pg.evaluate(HELD) == 0)
        pg.evaluate(MONTRER); pg.wait_for_timeout(200)
        b.ok(tag + 'retour dans l\'app : verrou repris', pg.evaluate(HELD) == 1 and pg.evaluate('window.__wl.req') == 3)
        # Fin de séance (annulation / enregistrement passent par resetWorkoutTimer)
        pg.evaluate("resetWorkoutTimer()"); pg.wait_for_timeout(200)
        b.ok(tag + 'fin de la séance : verrou relâché', pg.evaluate(HELD) == 0)
        # Nouvelle séance avec l'option : pris
        ouvrir(pg, DEBUT, 400)
        b.ok(tag + 'nouvelle séance : verrou pris', pg.evaluate(HELD) == 1)
        # Retirer l'option pendant la séance : relâché
        ouvrir(pg, 'reglages', 300)
        pg.click('#wakelock-choice [data-wl-choice="off"]'); pg.wait_for_timeout(200)
        b.ok(tag + 'option retirée pendant la séance : verrou relâché', pg.evaluate(HELD) == 0)
        # Gardé après rechargement, séance reprise avec le verrou
        pg.click('#wakelock-choice [data-wl-choice="on"]'); pg.wait_for_timeout(200)
        pg.reload(); pg.wait_for_timeout(1000)
        ouvrir(pg, 'reglages', 300)
        b.ok(tag + 'après rechargement : « Reste allumé » toujours choisi',
             pg.locator('#wakelock-choice [data-wl-choice="on"].active').count() == 1)
        ouvrir(pg, DEBUT, 400)
        b.ok(tag + 'après rechargement : séance suivante avec le verrou', pg.evaluate(HELD) == 1)
        pg.evaluate("resetWorkoutTimer()"); pg.wait_for_timeout(200)
        b.ok(tag + 'pas d\'erreur', not errs, errs)
        ctx.close()

    # Navigateur sans wakeLock
    ctx, pg, errs = newpage(br, 390, 844)
    pg.add_init_script(SANS)
    pg.goto(url + 'index.html'); pg.wait_for_timeout(800)
    ouvrir(pg, 'reglages', 300)
    b.ok('[sans wakeLock] boutons grisés', pg.evaluate("[...document.querySelectorAll('#wakelock-choice button')].every(x=>x.disabled)"))
    b.ok('[sans wakeLock] message adapté', 'ne permet pas' in pg.inner_text('#wakelock-hint'))
    ouvrir(pg, DEBUT, 400)
    b.ok('[sans wakeLock] séance sans erreur', not errs, errs)
    pg.screenshot(path=f'{OUT}/sans_wakelock.png')
    ctx.close()
    br.close()

b.fin()
