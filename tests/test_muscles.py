"""Carte « Muscles travaillés » de Progression et réglage « Silhouette » (js/muscles.js, co-auteur : Claude).
Table des muscles complète (tout exercice du catalogue hors cardio), images présentes et dans le cache hors ligne ;
carte entre le bloc violet et la régularité ; calcul (1 / 0,5 par série faite, moyenne par semaine) et couleurs ;
période, thème et silhouette changent les images ; femme par défaut, choix gardé ; anglais. Clair et sombre, 390 et 360 px."""
import sys, re
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Srv, newpage, sync_playwright, ouvrir, debordements, variantes, Bilan, REPO

b = Bilan()
sw = (Path(REPO) / 'sw.js').read_text(encoding='utf-8')
fichiers = sorted(str(f.relative_to(REPO)).replace('\\', '/') for f in (Path(REPO) / 'muscles').rglob('*.webp'))
b.ok('248 images de silhouettes', len(fichiers) == 248, len(fichiers))
b.ok('toutes dans le cache hors ligne (ASSETS)', all(f"'./{f}'" in sw for f in fichiers))
b.ok('téléchargées en arrière-plan, pas à la première installation', 'muscles\\/|' in sw)

SEANCES = """(()=>{const j=n=>dayKeyOf(periodTodayNum()-n), s=(n,k)=>({name:n,sets:Array.from({length:k},()=>({weight:40,reps:10}))});
state.history=[{id:1,date:j(2),type:'A',tonnage:1,exercises:[s('Développé couché',12),s('Leg curl',4),s('Rameur',3),
  {name:'Adductions machine',sets:[{weight:30,reps:12},{weight:0,reps:0}]}]},
 {id:2,date:j(20),type:'A',tonnage:1,exercises:[s('Squat',6)]}];
statsScope='all'; setStatsPeriod('week'); renderCharts();})()"""
CALQUES = "[...document.querySelectorAll('#muscle-figures img')].map(i=>i.getAttribute('src').replace(/^muscles\\//,''))"

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(700)
    manque = pg.evaluate("CATALOGUE.filter(e=>e.group!=='Cardio'&&!MUSCLES_PAR_EXERCICE[e.name]).map(e=>e.name)")
    b.ok('chaque exercice hors cardio a ses muscles', manque == [], manque)
    trop = pg.evaluate("Object.keys(MUSCLES_PAR_EXERCICE).filter(n=>!CATALOGUE_BY_NAME[n])")
    b.ok('aucun nom inconnu dans la table', trop == [], trop)
    ouvrir(pg, 'progression', 500)
    ordre = pg.evaluate("[...document.getElementById('tab-progression').children].map(e=>e.id||e.className)")
    b.ok('carte entre le bloc violet et l’analyse', ordre[:3] == ['hero-card', 'muscle-card', 'monthly-analysis'], ordre)
    pg.evaluate(SEANCES); pg.wait_for_timeout(300)
    v = pg.evaluate('muscleWeeklySets()')
    b.ok('principal 1, secondaire 0,5, séries non faites et cardio ignorés',
         v == {'pectoraux': 12, 'deltoides_avant': 6, 'triceps': 6, 'ischio': 4, 'mollets': 2, 'adducteurs': 1}, v)
    c = pg.evaluate(CALQUES)
    b.ok('femme par défaut, rouge / orange / jaune',
         all(x in c for x in ('femme/clair/avant/pectoraux_intense.webp', 'femme/clair/arriere/triceps_normal.webp',
                              'femme/clair/arriere/ischio_un_peu.webp', 'femme/clair/avant/adducteurs_un_peu.webp')), c)
    b.ok('muscle non travaillé sans couleur', not any('quadriceps' in x or 'biceps' in x for x in c), c)
    pg.evaluate("setStatsPeriod('month'); renderCharts()"); pg.wait_for_timeout(300)
    v2 = pg.evaluate('muscleWeeklySets()')
    b.ok('la période change le visuel (moyenne par semaine)', v2.get('quadriceps', 0) > 0 and v2['pectoraux'] < 12
         and any('quadriceps' in x for x in pg.evaluate(CALQUES)), v2)
    pg.evaluate("statsScope='inconnu'; renderCharts()"); pg.wait_for_timeout(300)
    b.ok('le programme choisi change le visuel (aucune séance : corps seul)', len(pg.evaluate(CALQUES)) == 2, pg.evaluate(CALQUES))
    pg.evaluate("statsScope='all'; switchTab('reglages')"); pg.wait_for_timeout(300)
    b.ok('réglage « Silhouette » : Femme coché', pg.evaluate("document.querySelector('#silhouette-choice .active').textContent") == 'Femme')
    pg.click('#silhouette-choice [data-sil-choice="homme"]'); ouvrir(pg, 'progression', 500)
    b.ok('Homme affiché', all(x.startswith('homme/') for x in pg.evaluate(CALQUES)))
    pg.reload(); pg.wait_for_timeout(700)
    b.ok('choix gardé après rechargement', pg.evaluate('muscleSilhouette()') == 'homme')
    ouvrir(pg, 'progression', 500); pg.evaluate("setThemePreference('dark')"); pg.wait_for_timeout(300)
    b.ok('thème sombre : images sombres', all('/sombre/' in x for x in pg.evaluate(CALQUES)), pg.evaluate(CALQUES))
    b.ok('aucune erreur', not errs, errs); ctx.close()

    for w, th in variantes():
        ctx, pg, errs = newpage(br, w=w, pref=th)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
        ouvrir(pg, 'progression', 500); pg.evaluate(SEANCES)
        pg.evaluate("document.getElementById('muscle-card').scrollIntoView()"); pg.wait_for_timeout(700)
        casse = pg.evaluate("[...document.querySelectorAll('#muscle-figures img')].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)")
        b.ok(f'[{th} {w}] images chargées', casse == [], casse)
        b.ok(f'[{th} {w}] rien ne déborde', not debordements(pg), debordements(pg))
        b.ok(f'[{th} {w}] aucune erreur', not errs, errs); ctx.close()

    ctx, pg, errs = newpage(br)
    pg.add_init_script("localStorage.setItem(\"h49_lang\",\"en\")")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(700); ouvrir(pg, 'progression', 600)
    t = pg.evaluate("document.getElementById('muscle-card').innerText")
    b.ok('anglais', 'Muscles worked' in t and 'Intensity per muscle' in t and 'medium' in t, t)
    br.close()
sys.exit(b.fin())
