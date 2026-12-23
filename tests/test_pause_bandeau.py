"""1.8.261 : pause dans le bandeau. Gélule en verre givré ouverte par-dessus les séries et la progression pendant
le décompte (trait vert qui se vide), passage au rouge « On continue – série suivante », retour dans « GO ! » au bout
de 3 s ; toucher la gélule arrête la pause ; anglais ; animations réduites ; pause finie hors de l'app."""
import sys
from harness import *

b = Bilan()
PILL = "document.getElementById('rest-pill')"
EST = lambda pg: pg.evaluate("restPill.state")


def demarre(pg, secondes):
    pg.evaluate(f"localStorage.setItem('rest_total_ms', {secondes * 1000}); localStorage.setItem('rest_end_time', Date.now() + {secondes * 1000}); runRestTimer(Date.now() + {secondes * 1000})")


with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        ctx, pg, errs = newpage(br, 390, 844, pref=scheme)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
        pg.evaluate("switchTab('programme'); setProgramView('home'); switchTab('seance')"); pg.wait_for_timeout(300)
        b.ok(f'[{scheme}] gélule cachée au repos', pg.evaluate(f"{PILL}.hidden") and EST(pg) == 'closed')
        # bouton de pause caché jusqu'à la première série validée, sans changer la hauteur du bandeau
        haut = "document.querySelector('.workout-progress').getBoundingClientRect().height"
        h0 = pg.evaluate(haut)
        b.ok(f'[{scheme}] aucune série validée : bouton de pause caché, volume et séries visibles', not pg.is_visible('#timer-btn') and pg.is_visible('.workout-counts'))
        pg.click('#exercises-list .exercise-item .btn-check-set'); pg.wait_for_timeout(700)
        b.ok(f'[{scheme}] série validée : gélule ouverte sur toute la largeur du bandeau',
             not pg.evaluate(f"{PILL}.hidden") and EST(pg) == 'open'
             and pg.evaluate(f"(()=>{{const a={PILL}.getBoundingClientRect(),w=document.querySelector('.workout-progress').getBoundingClientRect();return Math.abs(a.width-w.width)<1&&Math.abs(a.height-w.height)<1}})()"))
        b.ok(f'[{scheme}] texte « On se relaxe… reprise dans » et décompte', pg.inner_text('#rest-pill .rp-lab') == 'On se relaxe… reprise dans'
             and pg.evaluate("/^\\d+:\\d\\d$/.test(document.getElementById('rest-pill-num').textContent)"), pg.inner_text('#rest-pill-num'))
        b.ok(f'[{scheme}] séries, volume et progression effacés', pg.evaluate("getComputedStyle(document.querySelector('.workout-counts')).opacity") == '0'
             and pg.evaluate("getComputedStyle(document.querySelector('.progress-track')).opacity") == '0')
        b.ok(f'[{scheme}] le chrono garde son fonctionnement (running)', pg.evaluate("document.getElementById('timer-btn').classList.contains('running')"))
        d0 = pg.evaluate(f"{PILL}.querySelector('.rp-bar').getAttribute('stroke-dasharray')")
        b.ok(f'[{scheme}] trait vert presque plein au départ', float(d0.split()[0]) > 95, d0)
        # toucher la gélule arrête la pause
        pg.click('#rest-pill'); pg.wait_for_timeout(200)
        b.ok(f'[{scheme}] toucher la gélule : pause arrêtée, retour à PAUSE ADAPTATIVE', EST(pg) == 'closed' and pg.evaluate(f"{PILL}.hidden")
             and pg.inner_text('#timer-display').startswith('PAUSE') and pg.evaluate("localStorage.getItem('rest_end_time')") is None)
        b.ok(f'[{scheme}] première série validée : bouton de pause visible au repos, bandeau de même hauteur', pg.is_visible('#timer-btn') and pg.evaluate(haut) == h0, (h0, pg.evaluate(haut)))
        pg.reload(); pg.wait_for_timeout(800); pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(300)
        b.ok(f'[{scheme}] app rouverte en cours de séance : bouton toujours visible', pg.is_visible('#timer-btn'))
        pg.evaluate("toggleSetDone(document.querySelector('#exercises-list .set-row.done .btn-check-set'))"); pg.wait_for_timeout(200)
        b.ok(f'[{scheme}] seule série décochée : bouton caché de nouveau', not pg.is_visible('#timer-btn'))
        # fin du décompte
        demarre(pg, 2); pg.wait_for_timeout(600)
        d1 = float(pg.evaluate(f"{PILL}.querySelector('.rp-bar').getAttribute('stroke-dasharray')").split()[0])
        b.ok(f'[{scheme}] le trait se vide', 10 < d1 < 95, d1)
        pg.wait_for_function("() => restPill.state === 'red'", timeout=8000)
        b.ok(f'[{scheme}] fin : état rouge', EST(pg) == 'red')
        pg.wait_for_function("() => document.getElementById('rest-pill').classList.contains('go')", timeout=8000); pg.wait_for_timeout(500)
        b.ok(f'[{scheme}] « On continue – série suivante » en blanc sur rouge', pg.evaluate(f"{PILL}.classList.contains('go')")
             and pg.inner_text('#rest-pill .rp-go') == 'On continue – série suivante'
             and pg.evaluate(f"getComputedStyle({PILL}.querySelector('.rp-go')).color") == 'rgb(255, 255, 255)')
        b.ok(f'[{scheme}] le bouton est déjà sur « GO ! » derrière', pg.evaluate("document.getElementById('timer-display').textContent") == 'GO !')
        pg.wait_for_function("() => restPill.state === 'closed'", timeout=10000); pg.wait_for_timeout(300)
        b.ok(f'[{scheme}] 3 s plus tard : gélule rétractée, « GO ! » visible, progression revenue', EST(pg) == 'closed' and pg.evaluate(f"{PILL}.hidden")
             and pg.evaluate("document.getElementById('timer-btn').classList.contains('finished')")
             and pg.evaluate("getComputedStyle(document.querySelector('.workout-counts')).opacity") == '1')
        # série validée pendant l'état rouge : la gélule repasse au vert sans se refermer
        demarre(pg, 1); pg.wait_for_function("() => restPill.state === 'red'", timeout=8000)
        b.ok(f'[{scheme}] (rouge de nouveau)', EST(pg) == 'red')
        pg.evaluate("startRestTimer()"); pg.wait_for_timeout(150)
        b.ok(f'[{scheme}] nouvelle pause pendant le rouge : gélule verte aussitôt', EST(pg) == 'open' and not pg.evaluate(f"{PILL}.classList.contains('go')"))
        pg.evaluate("toggleRestTimer()"); pg.wait_for_timeout(100)
        b.ok(f'[{scheme}] aucune erreur', not errs, errs[:3])
        ctx.close()

    # anglais
    ctx, pg, errs = newpage(br, 390, 844, pref='light')
    pg.add_init_script("localStorage.setItem('h49_lang','en')")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
    pg.evaluate("switchTab('programme'); setProgramView('home'); switchTab('seance')"); pg.wait_for_timeout(300)
    demarre(pg, 1); pg.wait_for_timeout(400)
    b.ok('anglais : « Taking a breather… back in »', pg.inner_text('#rest-pill .rp-lab') == 'Taking a breather… back in', pg.inner_text('#rest-pill .rp-lab'))
    pg.wait_for_function("() => document.getElementById('rest-pill').classList.contains('go')", timeout=8000); pg.wait_for_timeout(300)
    b.ok('anglais : « Let\'s go – next set »', pg.inner_text('#rest-pill .rp-go') == "Let's go – next set", pg.inner_text('#rest-pill .rp-go'))
    ctx.close()

    # animations réduites : pas d'ouverture animée ni de vagues
    ctx, pg, errs = newpage(br, 390, 844, pref='light')
    pg.emulate_media(reduced_motion='reduce')
    pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
    pg.evaluate("switchTab('programme'); setProgramView('home'); switchTab('seance')"); pg.wait_for_timeout(300)
    demarre(pg, 1)
    b.ok('animations réduites : gélule ouverte sans animation', EST(pg) == 'open' and not pg.evaluate(f"{PILL}.getAnimations().length"))
    b.ok('animations réduites : vagues immobiles', pg.evaluate(f"getComputedStyle({PILL}.querySelector('.rp-waves i')).animationName") == 'none')
    pg.wait_for_function("() => restPill.state === 'red'", timeout=8000)
    b.ok('animations réduites : rouge directement', EST(pg) == 'red' and pg.evaluate(f"{PILL}.classList.contains('go')"))
    pg.wait_for_function("() => restPill.state === 'closed'", timeout=10000); pg.wait_for_timeout(300)
    b.ok('animations réduites : retour à « GO ! »', EST(pg) == 'closed' and pg.inner_text('#timer-display') == 'GO !')
    # pause finie hors de l'app : directement « GO ! »
    demarre(pg, 30); pg.wait_for_timeout(200)
    pg.evaluate("clearInterval(restTimerInterval); restTimerInterval=null; localStorage.setItem('rest_end_time', Date.now()-1000); Object.defineProperty(document,'hidden',{value:false,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_timeout(200)
    b.ok('pause finie hors de l\'app : « GO ! » sans gélule', EST(pg) == 'closed' and pg.evaluate(f"{PILL}.hidden") and pg.inner_text('#timer-display') == 'GO !')
    b.ok('aucune erreur', not errs, errs[:3])
    ctx.close()

sys.exit(b.fin())
