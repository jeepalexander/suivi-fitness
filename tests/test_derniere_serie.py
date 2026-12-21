"""1.8.267 : fin de séance. La dernière série validée ne lance pas de pause (celle en cours s'arrête), l'exercice
terminé se referme, « Valider & Enregistrer » s'anime (classe .pret) tant que tout est coché ; pas en modification."""
import sys
from harness import *

b = Bilan()
COCHE = "(()=>{const r=[...document.querySelectorAll('#exercises-list .set-row:not(.done)')][0]; toggleSetDone(r.querySelector('.btn-check-set'))})()"
PRET = "document.getElementById('submit-workout-btn').classList.contains('pret')"

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        ctx, pg, errs = newpage(br, 390, 844, pref=scheme)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
        pg.evaluate("switchTab('programme'); setProgramView('home'); switchTab('seance')"); pg.wait_for_timeout(300)
        n = pg.evaluate("document.querySelectorAll('#exercises-list .set-row').length")
        for _ in range(n - 1): pg.evaluate(COCHE)
        pg.wait_for_timeout(200)
        b.ok(f'[{scheme}] avant la dernière série : pause en cours, bouton pas animé', pg.evaluate("!!restTimerInterval") and not pg.evaluate(PRET))
        b.ok(f'[{scheme}] dernier exercice ouvert', pg.evaluate("document.querySelectorAll('#exercises-list .exercise-item.open').length") == 1)
        pg.click('#exercises-list .set-row:not(.done) .btn-check-set'); pg.wait_for_timeout(900)
        b.ok(f'[{scheme}] dernière série : pas de pause', not pg.evaluate("!!restTimerInterval") and pg.evaluate("restPill.state") == 'closed'
             and pg.evaluate("localStorage.getItem('rest_end_time')") is None and pg.inner_text('#timer-display').startswith('PAUSE'))
        b.ok(f'[{scheme}] exercice terminé refermé', pg.evaluate("document.querySelectorAll('#exercises-list .exercise-item.open').length") == 0)
        b.ok(f'[{scheme}] « Valider & Enregistrer » animé', pg.evaluate(PRET)
             and pg.evaluate("getComputedStyle(document.getElementById('submit-workout-btn'),'::after').animationName") == 'cp-ang')
        b.ok(f'[{scheme}] bouton ramené à l\'écran', pg.evaluate("(()=>{const r=document.getElementById('submit-workout-btn').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()"))
        couleur = pg.evaluate("getComputedStyle(document.getElementById('submit-workout-btn')).backgroundColor")
        b.ok(f'[{scheme}] bouton vert comme « C\'est parti » (1.8.268)', couleur == 'rgb(11, 122, 67)', couleur)  # 1.8.271 : vert du clair aussi en sombre
        # décocher une série : le bouton redevient sage
        pg.evaluate("toggleSetDone(document.querySelector('#exercises-list .set-row.done .btn-check-set'))"); pg.wait_for_timeout(100)
        b.ok(f'[{scheme}] une série décochée : plus d\'animation', not pg.evaluate(PRET))
        # 1.8.271 : « C'est parti » de Programmes : vert du clair, texte blanc, en clair comme en sombre
        pg.evaluate("checkDeloadStatus=()=>false; switchTab('programme'); setProgramView('home'); renderProgramOverview()"); pg.wait_for_timeout(300)
        cp = pg.evaluate("(()=>{const c=getComputedStyle(document.querySelector('.prog-tile .btn-start'));return [c.backgroundColor,c.color]})()")
        b.ok(f'[{scheme}] « C\'est parti » : vert du clair, texte blanc', cp == ['rgb(11, 122, 67)', 'rgb(255, 255, 255)'], cp)
        b.ok(f'[{scheme}] aucune erreur', not errs, errs[:3])
        ctx.close()

    # animations réduites : bouton immobile
    ctx, pg, errs = newpage(br, 390, 844, pref='light')
    pg.emulate_media(reduced_motion='reduce')
    pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
    pg.evaluate("switchTab('programme'); setProgramView('home'); switchTab('seance')"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('#exercises-list .set-row').forEach(r=>r.classList.add('done')); updateSetsProgress()")
    b.ok('animations réduites : bouton immobile', pg.evaluate(PRET)
         and pg.evaluate("getComputedStyle(document.getElementById('submit-workout-btn'),'::after').animationName") == 'none')
    ctx.close()
    br.close()
sys.exit(b.fin())
