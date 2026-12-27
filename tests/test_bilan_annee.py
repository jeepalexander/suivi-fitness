"""Bilan de l'année (js/annee.js) : accueil en janvier, Progression (vue Année), 5 écrans puis la carte à partager."""
import sys, os, datetime
sys.path.insert(0, os.path.dirname(__file__))
from harness import *

b = Bilan()

# 12 séances de septembre à novembre 2026, une par semaine, avec du cardio et une charge qui monte
HISTOIRE = """() => {
  state.history = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 8, 7 + i * 7)).toISOString().slice(0, 10);
    return { id: 1000 + i, date: d, type: 'A', sessionKey: 'A', duration: '60 min', tonnage: 8000, exercises: [
      { name: 'Rameur', cardio: true, sets: [{ weight: 0, reps: 0, seconds: 300, meters: 1000 }] },
      { name: 'Développé couché', maxWeight: 60 + i, sets: [{ weight: 60 + i, reps: 10 }, { weight: 60 + i, reps: 8 }] },
      { name: 'Tractions', maxWeight: 80, sets: [{ weight: 80, reps: 8 }] }] };
  });
}"""


def run(br, base, w, theme):
    ctx, pg, errs = newpage(br, w, 780, pref=theme)
    pg.clock.set_fixed_time(datetime.datetime(2027, 1, 1, 10, 0))
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    pg.evaluate(HISTOIRE)
    ouvrir(pg, 'programmes')
    nom = f'{w} {theme}'
    b.ok(f'{nom} : post-it sur l’accueil', pg.locator('#program-overview .annee-postit').count() == 1)
    b.ok(f'{nom} : rien ne déborde', not debordements(pg), debordements(pg))
    c = pg.evaluate("anneeCalcul()")
    b.ok(f'{nom} : chiffres', [c['annee'], c['seances'], c['tonnage'], c['series'], c['reps'], c['serie'], c['metres']] == [2026, 12, 96000, 36, 312, 12, 12000], {k: v for k, v in c.items() if k not in ('dates', 'mois')})
    b.ok(f'{nom} : meilleur mois (à égalité parfaite, le premier)', c['beauMois'] == 8, c['beauMois'])
    b.ok(f'{nom} : bond (poids du corps exclu)', [(e['nom'], e['de'], e['a'], e['pct']) for e in c['bonds']] == [('Développé couché', 62, 71, 15)], c['bonds'])
    pg.click('#program-overview .annee-postit'); pg.wait_for_selector('.annee-image canvas')
    vus = 0
    for i in range(5):
        pg.wait_for_function(f"() => document.querySelector('.annee-image canvas')?.getAttribute('aria-label') === 'Écran {i + 1}'")
        vus += 1
        if i == 1:
            pg.click('.annee-avant'); pg.wait_for_function("() => document.querySelector('.annee-image canvas').getAttribute('aria-label') === 'Écran 1'")
            pg.click('.annee-apres'); pg.wait_for_function("() => document.querySelector('.annee-image canvas').getAttribute('aria-label') === 'Écran 2'")
        pg.click('.annee-apres')
    pg.wait_for_selector('#carte-overlay canvas.carte-img')
    b.ok(f'{nom} : 5 écrans puis la carte à partager', vus == 5 and pg.locator('#annee-overlay').count() == 0)
    pg.click('#carte-overlay .carte-close')
    ouvrir(pg, "switchTab('progression'); setStatsPeriod('year')")
    b.ok(f'{nom} : dans Progression, vue Année', pg.locator('#annee-progression .annee-bandeau').count() == 1)
    ouvrir(pg, "setStatsPeriod('month')")
    b.ok(f'{nom} : pas en vue Mois', pg.locator('#annee-progression .annee-bandeau').count() == 0)
    # En février : plus sur l'accueil, toujours dans Progression
    pg.clock.set_fixed_time(datetime.datetime(2027, 2, 1, 10, 0))
    ouvrir(pg, 'programmes')
    b.ok(f'{nom} : plus sur l’accueil en février', pg.locator('.annee-postit:visible').count() == 0)
    ouvrir(pg, "switchTab('progression'); setStatsPeriod('year')")
    b.ok(f'{nom} : toujours dans Progression en février', pg.locator('#annee-progression .annee-bandeau').count() == 1)
    # 5 séances ou moins : rien ; 6 : le post-it
    pg.clock.set_fixed_time(datetime.datetime(2027, 1, 5, 10, 0))
    pg.evaluate("window.__h = state.history; state.history = window.__h.slice(0, 5)")
    ouvrir(pg, 'programmes')
    b.ok(f'{nom} : rien avec 5 séances', pg.locator('.annee-postit').count() == 0 and not pg.evaluate("anneeDisponible()"))
    pg.evaluate("state.history = window.__h.slice(0, 6)")
    ouvrir(pg, 'programmes')
    b.ok(f'{nom} : post-it avec 6 séances', pg.locator('.annee-postit').count() == 1)
    b.ok(f'{nom} : aucune erreur', not errs, errs)
    ctx.close()


with sync_playwright() as p, Srv() as base:
    br = p.chromium.launch()
    for w, theme in ((390, 'light'), (360, 'dark')):
        run(br, base, w, theme)
    br.close()
sys.exit(b.fin())
