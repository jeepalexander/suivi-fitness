"""Ouverture animée d'un exercice (1.8.319, co-auteur : Claude) : la page monte, puis l'image grandit, puis la liste
se déploie ; à la fin tout est comme sans animation."""
import sys
from harness import Srv, newpage, ouvrir, sync_playwright, Bilan

b = Bilan()
ETAT = """i => { const it = document.querySelectorAll('#exercises-list .exercise-item')[i], s = document.getElementById('app-scroll');
  return { badge: Math.round(parseFloat(getComputedStyle(it.querySelector('.ex-icon-badge')).width)),
    liste: it.querySelector('.ex-body').hidden ? 0 : it.querySelector('.ex-body').offsetHeight,
    haut: Math.round(it.getBoundingClientRect().top - s.getBoundingClientRect().top),
    ouverts: [...document.querySelectorAll('#exercises-list .ex-body')].filter(e => !e.hidden).length,
    anims: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest('#exercises-list')).length }; }"""

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br, anim=True)
    pg.goto(url); pg.wait_for_timeout(600)
    ouvrir(pg, 'seance', 1600)
    pg.evaluate("toggleExercise(document.querySelectorAll('#exercises-list .ex-toggle')[2])")
    pg.wait_for_timeout(150)
    a = pg.evaluate(ETAT, 2)
    b.ok('pendant la montée : image encore petite, liste pas encore déployée', a['badge'] == 67 and a['liste'] == 0, a)
    pg.wait_for_timeout(550)
    m = pg.evaluate(ETAT, 2)
    b.ok('ensuite : l\'image grandit', 67 < m['badge'] <= 93, m)
    pg.wait_for_timeout(1000)
    f = pg.evaluate(ETAT, 2)
    b.ok('à la fin : image de 93 px, liste déployée, un seul exercice ouvert, plus d\'animation',
         f['badge'] == 93 and f['liste'] > 100 and f['ouverts'] == 1 and f['anims'] == 0, f)
    b.ok('à la fin : l\'exercice est en haut de page', 0 <= f['haut'] <= 16, f)
    # un deuxième appui pendant l'animation
    pg.evaluate("toggleExercise(document.querySelectorAll('#exercises-list .ex-toggle')[3])"); pg.wait_for_timeout(500)
    pg.evaluate("toggleExercise(document.querySelectorAll('#exercises-list .ex-toggle')[1])"); pg.wait_for_timeout(1700)
    g = pg.evaluate(ETAT, 1)
    b.ok('deux appuis rapprochés : seul le dernier reste ouvert', g['ouverts'] == 1 and g['badge'] == 93 and g['anims'] == 0, g)
    b.ok('aucune erreur JavaScript', not errs, errs)
    ctx.close()
    br.close()
sys.exit(b.fin())
