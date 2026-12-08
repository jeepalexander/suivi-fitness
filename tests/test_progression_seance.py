"""Progression : une séance choisie dans la tuile (filtre tournant Toutes / A / B / C…, 1.8.46) filtre aussi
« Progression par exercice » (exercices de cette séance seulement, carte cachée pour une séance de cardio seul)
et « Suivi cardio » (cardio de cette séance, carte cachée s'il n'y en a pas)."""
import os, sys, tempfile
from harness import Srv, newpage, sync_playwright

SHOTS = os.environ.get('SHOTS_DIR') or tempfile.gettempdir()
os.makedirs(SHOTS, exist_ok=True)
res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:200])


INFO = """()=>({letter: statsSessionFilterLetter(),
  ex: [...document.getElementById('exercise-filter').options].map(o=>o.value),
  exHidden: getComputedStyle(document.getElementById('exercise-card')).display === 'none',
  cardio: [...document.getElementById('cardio-filter').options].map(o=>o.value),
  cardioHidden: getComputedStyle(document.getElementById('cardio-card')).display === 'none',
  labels: exerciseChart ? exerciseChart.sessionLabels.slice() : []})"""

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br)
    pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
    # séance D : cardio seul ; séance E : sans cardio (ajoutées au programme actif)
    pg.evaluate("""()=>{const p=getActiveProgram();const id=n=>CATALOGUE.find(e=>e.name===n).id;
      p.sessions.push({key:'D',name:'Cardio',exercises:[{exId:id('Rameur'),sets:1}]});
      p.sessions.push({key:'E',name:'Bras',exercises:[{exId:id('Curl biceps'),sets:3},{exId:id('Dips'),sets:3}]});
      p.sessions.push({key:'F',name:'Jamais faite',exercises:[{exId:id('Curl biceps'),sets:3}]});
      const base={programId:p.id,programName:p.name,kind:'program',isDeload:false,duration:1800};
      state.history.push(Object.assign({id:'hD',date:'2026-11-10',type:'D',sessionKey:'D',sessionName:'Cardio',tonnage:0,
        exercises:[{name:'Rameur',exId:id('Rameur'),cardio:true,sets:[{weight:0,reps:0,seconds:480,meters:2000}]}]},base));
      state.history.push(Object.assign({id:'hE',date:'2026-11-12',type:'E',sessionKey:'E',sessionName:'Bras',tonnage:600,
        exercises:[{name:'Curl biceps',exId:id('Curl biceps'),sets:[{weight:20,reps:10},{weight:20,reps:10},{weight:20,reps:10}],maxWeight:20,totalVolume:600}]},base));
      }""")
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(700)
    i = pg.evaluate(INFO)
    ok('sans filtre : tous les exercices, cardio affiché', len(i['ex']) > 8 and not i['exHidden'] and not i['cardioHidden'], i)
    # 1.8.172 : plus de choix de séance (Tout / A / B / C) : toujours toutes les séances
    ok('plus de rangée de filtre de séances : toujours toutes les séances', pg.evaluate("!document.getElementById('hero-filters') && !document.querySelector('[data-hero-filter]') && currentVolumeFilter === 'all'"))
    # 1.8.48 : séance libre choisie dans « Voir les statistiques de », sans aucune donnée
    pg.evaluate("""()=>{const id=n=>CATALOGUE.find(e=>e.name===n).id;
      state.programs.push({id:'lt',name:'Libre test',kind:'libre',status:'new',createdAt:new Date().toISOString(),
        sessions:[{key:'',name:'Libre test',exercises:[{exId:id('Curl biceps'),sets:3},{exId:id('Dips'),sets:3}]}]});
      state.programs.push({id:'lc',name:'Libre cardio',kind:'libre',status:'new',createdAt:new Date().toISOString(),
        sessions:[{key:'',name:'Libre cardio',exercises:[{exId:id('Rameur'),sets:1}]}]});}""")
    pg.evaluate("setStatsScope('lt')"); pg.wait_for_timeout(400)
    i = pg.evaluate(INFO)
    ok('séance libre sans donnée : ses exercices seulement, courbe vide, « Suivi cardio » caché',
       i['ex'] == ['Curl biceps', 'Dips'] and not i['exHidden'] and i['labels'] == [] and i['cardioHidden'], i)
    pg.evaluate("setStatsScope('lc')"); pg.wait_for_timeout(400)
    i = pg.evaluate(INFO)
    ok('séance libre de cardio seul : « Progression par exercice » cachée, cardio = Rameur', i['exHidden'] and i['cardio'] == ['Rameur'] and not i['cardioHidden'], i)
    pg.evaluate("setStatsScope('all')"); pg.wait_for_timeout(400)
    i = pg.evaluate(INFO)
    ok('« Tous les programmes » : tout revient', len(i['ex']) > 8 and not i['exHidden'] and not i['cardioHidden'], i)
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

print(f"\n{sum(res)}/{len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
