"""1.8.308 : carte « Ma progression » (bouton à droite de « Volume cumulé », vue Année, Poids) et nouvelle adresse sur les cartes."""
import sys
from harness import *

VUS = """async () => {
    const vus = [], f = carteTexte;
    carteTexte = function (g, t) { vus.push(String(t)); return f.apply(this, arguments); };
    const c = await carteDessinerProgression(carteDataProgression());
    carteTexte = f;
    return { vus, l: c.width, h: c.height };
}"""

b_ = Bilan()
with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br)
    pg.goto(url); pg.wait_for_timeout(700)
    pg.evaluate("() => { statsPeriod = 'year'; switchTab('progression'); setStatsScope('all'); }"); pg.wait_for_timeout(600)
    # le jeu d'essai a des séances datées : on en ajoute une d'aujourd'hui pour que l'année en cours ne soit jamais vide
    pg.evaluate("() => { state.history.push({ id: 999999, date: localDateKey(new Date()), tonnage: 2500, duration: '40 min', exercises: [] }); renderCharts(); }")
    visible = lambda: pg.evaluate("!document.getElementById('hero-share').hidden && document.getElementById('hero-share').getBoundingClientRect().width > 0")
    b_.ok('vue Année, Poids : bouton visible', visible())
    d = pg.evaluate("carteDataProgression()")
    titre = pg.evaluate("document.querySelector('#tab-progression .hero-label').textContent")
    b_.ok('même total que « Volume cumulé »', d['total'] in titre, (d['total'], titre))
    r = pg.evaluate(VUS)
    b_.ok('affiche 1080 × 1920', (r['l'], r['h']) == (1080, 1920), r)
    b_.ok('nouvelle adresse sur la carte', 'app.moncarnetdesalle.fr' in r['vus'], r['vus'])
    pg.click('#hero-share'); pg.wait_for_selector('#carte-overlay', timeout=15000)
    b_.ok('aperçu avec « Envoyer »', pg.locator('.carte-send').count() == 1)
    pg.click('.carte-close')
    pg.evaluate("setHeroMode('cardio')")
    b_.ok('Cardio : pas de bouton', not visible())
    pg.evaluate("() => { setHeroMode('weight'); statsPeriod = 'month'; renderCharts(); }")
    b_.ok('vue Mois : pas de bouton', not visible())
    pg.evaluate("() => { statsPeriod = 'year'; state.history = []; renderCharts(); }")
    b_.ok('rien soulevé cette année : pas de bouton', not visible())
    b_.ok('logo de la carte sans fond blanc (nouvelle icône, coins transparents)', pg.evaluate("""async () => {
        const i = (await carteLoadAssets()).autres[4], c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
        const g = c.getContext('2d'); g.drawImage(i, 0, 0);
        return i.src.endsWith('carte/logo.webp') && g.getImageData(2, 2, 1, 1).data[3] === 0;
    }"""))
    b_.ok('aucune erreur', not errs, errs)
    br.close()
sys.exit(b_.fin())
