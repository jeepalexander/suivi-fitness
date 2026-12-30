"""Ouverture animée d'un exercice (1.8.322, co-auteur : Claude) : la page remonte d'un coup, l'image grandit, la liste
se déploie peu après ; à la fin tout est comme sans animation."""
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
    pg.wait_for_timeout(40)
    a = pg.evaluate(ETAT, 2)
    b.ok('tout de suite : l\'exercice est en haut, l\'image grandit, la liste presque fermée', a['badge'] == 93 and a['anims'] > 0 and a['liste'] < 150 and 0 <= a['haut'] <= 16, a)
    pg.wait_for_timeout(100)
    m = pg.evaluate(ETAT, 2)
    b.ok('ensuite : la liste se déploie, l\'exercice reste en haut', m['liste'] > a['liste'] and m['anims'] > 0 and 0 <= m['haut'] <= 16, m)
    pg.wait_for_timeout(1100)
    f = pg.evaluate(ETAT, 2)
    b.ok('à la fin : image de 93 px, liste déployée, un seul exercice ouvert, plus d\'animation',
         f['badge'] == 93 and f['liste'] > 100 and f['ouverts'] == 1 and f['anims'] == 0, f)
    b.ok('à la fin : l\'exercice est en haut de page', 0 <= f['haut'] <= 16, f)
    # un deuxième appui pendant l'animation
    pg.evaluate("toggleExercise(document.querySelectorAll('#exercises-list .ex-toggle')[3])"); pg.wait_for_timeout(500)
    pg.evaluate("toggleExercise(document.querySelectorAll('#exercises-list .ex-toggle')[1])"); pg.wait_for_timeout(1700)
    g = pg.evaluate(ETAT, 1)
    b.ok('deux appuis rapprochés : seul le dernier reste ouvert', g['ouverts'] == 1 and g['badge'] == 93 and g['anims'] == 0, g)
    # le dernier exercice : il monte en haut sans palier ni saut (image par image)
    pg.evaluate("toggleExercise(document.querySelectorAll('#exercises-list .ex-toggle')[0])"); pg.wait_for_timeout(1700)
    trace = pg.evaluate("""() => new Promise(res => { const s = document.getElementById('app-scroll'), its = document.querySelectorAll('#exercises-list .exercise-item'),
      it = its[its.length - 1], out = []; let t0;
      const f = t => { t0 = t0 || t; out.push(Math.round(it.getBoundingClientRect().top - s.getBoundingClientRect().top));
        if (t - t0 < 1700) requestAnimationFrame(f); else res(out); };
      requestAnimationFrame(f); toggleExercise(it.querySelector('.ex-toggle')); })""")
    b.ok('dernier exercice : monte sans redescendre et reste en haut', all(y - x <= 2 for x, y in zip(trace, trace[1:])) and 0 <= trace[-1] <= 16, trace)
    b.ok('aucune erreur JavaScript', not errs, errs)
    ctx.close()
    br.close()
sys.exit(b.fin())
