"""Séance (1.7.27) : bouton Programmes → page de départ, en-tête sans « Séance du jour », échauffement (flamme),
noms d'exercice sur une ligne, fenêtre de fin de séance (Bravo, tonnage, comparaison, records)."""
import json, sys
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else extra)

SHOTS = '--captures' in sys.argv

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w in (390, 360):
        ctx, pg, errs = newpage(br, w=w, pref='light'); msgs = []; resp = {'confirm': True}
        def on(d):
            msgs.append((d.type, d.message))
            d.accept() if (d.type != 'confirm' or resp['confirm']) else d.dismiss()
        pg.on('dialog', on)
        pg.goto(url); pg.wait_for_timeout(600)
        tag = f'{w} px : '

        # ---------- En-tête et échauffement ----------
        pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(250)
        ok(tag + "en-tête sans « Séance du jour » ni nom du programme", not pg.is_visible('#seance-overline')
           and 'Séance du jour' not in pg.inner_text('#seance-sticky'), pg.inner_text('#seance-sticky'))
        first = pg.evaluate("workoutDef.exercises[0].name")
        # 1.8.18 : la phrase est dans le corps du premier exercice de force, avant les intitulés ; visible à son ouverture
        first_force = pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item')].map(e=>e.dataset.ex).find(n=>!exInfo(n).cardio)")
        place = pg.evaluate("""(()=>{const n=document.getElementById('warmup-note');const it=n.closest('.exercise-item');const nx=n.nextElementSibling;return [n.parentElement.className, it&&it.dataset.ex, nx&&nx.className]})()""")
        pg.evaluate("(n=>{const it=[...document.querySelectorAll('#exercises-list .exercise-item')].find(e=>e.dataset.ex===n); if(!it.classList.contains('open')) it.querySelector('.ex-toggle').click();})", first_force); pg.wait_for_timeout(300)
        warm_vis = pg.is_visible('#warmup-note')
        ok(tag + "échauffement (1.8.18) : dans le 1er exercice de force, avant Série / Kg / Réps, visible à son ouverture", warm_vis and place[0] == 'ex-body' and place[1] == first_force and 'sets-head' in (place[2] or ''), f'{place} {first_force}')
        pg.evaluate("document.getElementById('warmup-note').hidden=false")
        ok(tag + "échauffement (1.7.41) : (i), texte, picto poids après « force », flamme orange après « t'échauffer », plus d'emoji",
           pg.inner_text('#warmup-note').strip() == "Ajoute 2 séries légères au premier exercice de force  pour t'échauffer"
           and pg.evaluate("[...document.querySelectorAll('#warmup-note svg')].map(e=>e.getAttribute('class')).join(',')") == 'warmup-info,warmup-weight,warmup-flame'
           and pg.evaluate("getComputedStyle(document.querySelector('.warmup-flame')).fill") == 'rgb(234, 88, 12)'
           and pg.is_visible('.warmup-weight') and pg.is_visible('.warmup-info') and '🚣' not in pg.inner_html('#warmup-note'), repr(pg.inner_text('#warmup-note')))
        if SHOTS: pg.screenshot(path=f'/tmp/claude-0/fin_entete_{w}.png')
        pg.evaluate(f"document.getElementById('warmup-note').hidden={'false' if warm_vis else 'true'}")

        # ---------- Nom d'exercice long : une seule ligne, tronqué ----------
        pg.evaluate("document.querySelector('#exercises-list .ex-name').textContent='Développé couché prise serrée à la barre guidée avec élastiques'")
        r = pg.evaluate("(()=>{const e=document.querySelector('#exercises-list .ex-name');const cs=getComputedStyle(e);return {h:e.getBoundingClientRect().height,lh:parseFloat(cs.lineHeight)||e.getBoundingClientRect().height,to:cs.textOverflow,ws:cs.whiteSpace,sw:e.scrollWidth,cw:e.clientWidth}})()")
        ok(tag + "nom d'exercice long : une seule ligne terminée par « … »", r['to'] == 'ellipsis' and r['ws'] == 'nowrap' and r['sw'] > r['cw'] and r['h'] < 30, r)
        pg.evaluate("(()=>{const it=document.querySelector('#exercises-list .exercise-item');if(!it.classList.contains('open'))it.querySelector('.ex-toggle').click()})()"); pg.wait_for_timeout(150)
        r2 = pg.evaluate("(()=>{const e=document.querySelector('#exercises-list .exercise-item.open .ex-name');return e?{to:getComputedStyle(e).textOverflow,right:e.getBoundingClientRect().right,vw:innerWidth}:null})()")
        ok(tag + "nom long, exercice ouvert : tronqué aussi, ne sort pas de l'écran", r2 and r2['to'] == 'ellipsis' and r2['right'] <= r2['vw'], r2)
        ok(tag + "exercice fermé : flèche en bout de ligne ; ouvert : pas de flèche",
           pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item:not(.open) .ex-chevron')].every(c=>getComputedStyle(c).display!=='none')")
           and pg.evaluate("getComputedStyle(document.querySelector('#exercises-list .exercise-item.open .ex-chevron')).display") == 'none')
        pg.evaluate("initWorkoutForm()"); pg.wait_for_timeout(150)

        # ---------- Bouton Programmes : page de départ ----------
        pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(200)
        pg.evaluate("toggleProgramDetail()"); pg.wait_for_timeout(150)
        ok(tag + "détail du programme ouvert", pg.evaluate("programDetailOpen") is True)
        pg.evaluate("switchTab('seance')"); pg.click('#nav-programme'); pg.wait_for_timeout(200)
        ok(tag + "Programmes depuis Séance : page de départ, détail refermé", pg.evaluate("document.body.dataset.tab") == 'programme'
           and pg.evaluate("programView") == 'home' and pg.evaluate("programDetailOpen") is False)
        pg.evaluate("openProgramChooser()"); pg.wait_for_timeout(150)
        pg.click('#nav-programme'); pg.wait_for_timeout(200)
        ok(tag + "Programmes depuis le choix d'un nouveau programme : page de départ", pg.evaluate("programView") == 'home'
           and pg.evaluate("document.body.dataset.pview") == 'home')
        pg.evaluate("editProgram(getActiveProgram().id)"); pg.wait_for_timeout(200)
        ok(tag + "éditeur ouvert", pg.evaluate("programView") == 'editor')
        pg.click('#nav-programme'); pg.wait_for_timeout(200)
        ok(tag + "Programmes depuis l'éditeur sans modification : page de départ sans question", pg.evaluate("programView") == 'home' and not msgs)
        pg.evaluate("editProgram(getActiveProgram().id)"); pg.wait_for_timeout(200)
        pg.evaluate("programDraft.name='Changé'")
        resp['confirm'] = False; pg.click('#nav-programme'); pg.wait_for_timeout(200)
        ok(tag + "éditeur modifié, « Annuler » : on reste dans l'éditeur", pg.evaluate("programView") == 'editor' and msgs and 'Revenir en arrière annulera la saisie' in msgs[-1][1])
        resp['confirm'] = True; pg.click('#nav-programme'); pg.wait_for_timeout(200)
        ok(tag + "éditeur modifié, « OK » : page de départ, rien d'enregistré", pg.evaluate("programView") == 'home' and pg.evaluate("getActiveProgram().name") != 'Changé')
        msgs.clear()

        # ---------- Fenêtre de fin : vraie séance enregistrée ----------
        pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(200)
        key = pg.evaluate("workoutDef.key")
        pg.evaluate("""(()=>{const it=[...document.querySelectorAll('#exercises-list .exercise-item')].find(i=>i.querySelector('.weight-input')&&exMode(i.dataset.ex)==='weight');
            it.querySelector('.ex-toggle').click(); const row=it.querySelector('.set-row'); row.querySelector('.weight-input').value='500'; row.querySelector('.reps-input').value='1'; row.querySelector('.btn-check-set').click(); window.__recEx=it.dataset.ex})()""")
        pg.evaluate("document.getElementById('workout-form').requestSubmit()"); pg.wait_for_timeout(400)
        ov = '#finish-overlay'
        ok(tag + "après « Enregistrer » : fenêtre de fin affichée, centrée", pg.is_visible(ov)
           and abs(pg.evaluate("(()=>{const r=document.querySelector('.finish-sheet').getBoundingClientRect();return (r.top+r.bottom)/2-innerHeight/2})()")) < 2)
        ok(tag + "muscles de la séance : deux silhouettes, au moins un muscle coloré, légende",
           pg.evaluate("document.querySelectorAll('.finish-figs .muscle-fig').length") == 2
           and pg.evaluate("document.querySelectorAll('.finish-figs .muscle-fig img').length") > 2
           and pg.is_visible('.finish-sheet .muscle-legend'))
        ok(tag + "record de poids : « Partager » actif, au-dessus de « OK »",
           not pg.is_disabled('.finish-share') and pg.evaluate("document.querySelector('.finish-share').nextElementSibling.classList.contains('finish-ok')"))
        pg.click('.finish-share'); pg.wait_for_selector('.carte-img'); pg.wait_for_timeout(300)
        ok(tag + "« Partager » : carte 1080 × 1920, fin de séance masquée derrière",
           pg.evaluate("(()=>{const i=document.querySelector('.carte-img');return [i.width,i.height]})()") == [1080, 1920]
           and not pg.is_visible('.finish-sheet') and pg.is_visible('.carte-send') and pg.is_visible('.carte-close'))
        c = pg.evaluate(OVERFLOW_JS)
        ok(tag + "carte : rien ne déborde, « Fermer » à l'écran", c['docW'] <= c['vw']
           and pg.evaluate("document.querySelector('.carte-close').getBoundingClientRect().bottom <= innerHeight"), c)
        if SHOTS: pg.screenshot(path=f'/tmp/claude-0/fin_carte_{w}.png')
        pg.click('.carte-close')
        ok(tag + "« Fermer » : retour à la fin de séance", pg.is_visible('.finish-sheet') and not pg.evaluate("!!document.getElementById('carte-overlay')"))
        ok(tag + "seuils d'une séance : 1 léger, 3 moyen, 6 fort, 9 intense",
           pg.evaluate("[0,1,3,6,9].map(muscleSessionLevel).join()") == ',un_peu,normal,intense,max')
        ok(tag + "« Bravo ! » en haut, en manuscrit", pg.evaluate("document.querySelector('.finish-sheet').firstElementChild.className") == 'finish-bravo'
           and pg.inner_text('.finish-bravo') == 'Bravo !' and 'Caveat' in pg.evaluate("getComputedStyle(document.querySelector('.finish-bravo')).fontFamily"))
        ok(tag + f"titre « Séance {key} terminée » avec la pastille entre les deux mots",
           pg.evaluate("[...document.querySelector('#finish-title').children].map(c=>c.textContent).join('|')") == f'Séance|{key}|terminée'
           and pg.evaluate("document.querySelector('#finish-title .type-pill').className").startswith(f'type-pill type-pill-{key}'))
        ok(tag + "tonnage affiché (500 kg)", 'Tonnage : 500 kg' in pg.inner_text('.finish-tonnage').replace(' ', ' ').replace('\xa0', ' '), pg.inner_text('.finish-tonnage'))
        rec_ex = pg.evaluate("window.__recEx")
        ok(tag + "record : bloc « Nouveau record » + coupe, puis « exercice, 500 kg »", pg.is_visible('.finish-rec-title svg') and 'Nouveau record' in pg.inner_text('.finish-rec-title')
           and pg.evaluate("[...document.querySelectorAll('.finish-rec')].map(e=>e.textContent.replace(/\\s/g,' '))") == [f'{rec_ex}, 500 kg'],
           pg.evaluate("[...document.querySelectorAll('.finish-rec')].map(e=>e.textContent)"))
        ov_r = pg.evaluate(OVERFLOW_JS)
        ok(tag + "fenêtre de fin : rien ne déborde", ov_r['docW'] <= ov_r['vw'] and not ov_r['out'], ov_r)
        if SHOTS: pg.wait_for_timeout(400); pg.screenshot(path=f'/tmp/claude-0/fin_popup_{w}.png')
        pg.click('.finish-ok'); pg.wait_for_timeout(150)
        ok(tag + "OK : fenêtre fermée, ouverture de l'Historique (1.8.50)", not pg.evaluate("!!document.getElementById('finish-overlay')") and pg.evaluate("document.body.dataset.tab") == 'historique')

        # ---------- Règles de la fenêtre (données construites) ----------
        base = "{id:1,date:'2026-11-09',type:'A',kind:'program',programId:'p1',sessionKey:'A',tonnage:8400,exercises:[{name:'Développé couché',sets:[{weight:72.5,reps:5}],maxWeight:72.5},{name:'Rameur',cardio:true,sets:[{weight:0,reps:0,seconds:750,meters:3000}]}]}"
        pg.evaluate(f"""(()=>{{state.history=[
            {{id:-3,date:'2026-11-01',type:'A',kind:'program',programId:'p1',sessionKey:'A',tonnage:7000,exercises:[{{name:'Développé couché',sets:[{{weight:70,reps:5}}]}},{{name:'Rameur',cardio:true,sets:[{{weight:0,reps:0,seconds:600,meters:2000}}]}}]}},
            {{id:-2,date:'2026-11-05',type:'A',kind:'program',programId:'p1',sessionKey:'A',tonnage:8100,exercises:[{{name:'Développé couché',sets:[{{weight:70,reps:5}}]}}]}},
            {{id:-1,date:'2026-11-07',type:'B',kind:'program',programId:'p1',sessionKey:'B',tonnage:9999,exercises:[]}}]}})()""")
        e = pg.evaluate(f"(()=>{{const e={base};const p=previousSameSession(e);return {{prev:p&&p.id,recs:sessionRecords(e)}}}})()")
        ok(tag + "précédente = dernière séance A du même programme (pas la B)", e['prev'] == -2, e)
        ok(tag + "records : charge (72.5 kg) et allure du rameur (2:05 /500 m, 1.7.89)", e['recs'] == [{'name': 'Développé couché', 'value': '72.5 kg', 'kg': 72.5, 'gain': 2.5}, {'name': 'Rameur', 'value': '2:05 /500 m', 'cardio': {'cur': 125, 'prev': 150}}], e['recs'])
        # 1.8.110 : record battu dans un nouveau programme (1re séance), au poids du corps, et séries non faites ignorées
        r2 = pg.evaluate("""(()=>{const keep=state.history;state.history=[
            {id:-5,date:'2026-10-01',type:'A',kind:'program',programId:'p0',sessionKey:'A',exercises:[
              {name:'Développé couché',sets:[{weight:80,reps:5}]},{name:'Tractions',sets:[{weight:70,reps:8,lest:0}]},{name:'Dips',sets:[{weight:75,reps:6,lest:5}]}]}];
          const e={id:9,date:'2026-11-20',type:'A',kind:'program',programId:'pNEW',sessionKey:'A',exercises:[
              {name:'Développé couché',sets:[{weight:82.5,reps:3}]},{name:'Tractions',sets:[{weight:70,reps:10,lest:0}]},{name:'Dips',sets:[{weight:75,reps:8,lest:5}]}]};
          const a=sessionRecords(e);
          state.history=[{id:-6,date:'2026-10-01',exercises:[{name:'Développé couché',sets:[{weight:90,reps:0}]},{name:'Tractions',sets:[{weight:70,reps:12,lest:0}]}]}];
          const b=sessionRecords(e); state.history=keep; return {a,b};})()""")
        ok(tag + "1re séance d'un nouveau programme : records comparés à tout l'historique, poids du corps compris (1.8.110)",
           [(x['name'], x['value']) for x in r2['a']] == [('Développé couché', '82.5 kg'), ('Tractions', '10 rép.'), ('Dips', '8 rép.')] and r2['a'][1]['bw']['cur']['reps'] == 10, r2['a'])
        ok(tag + "série non faite (0 rép.) ignorée ; pas de record au poids du corps sous l'ancien meilleur (1.8.110)",
           [(x['name'], x['value']) for x in r2['b']] == [('Développé couché', '82.5 kg')], r2['b'])
        pg.evaluate(f"(()=>{{const e={base};openFinishDialog(e,previousSameSession(e),sessionRecords(e))}})()")
        txt = pg.inner_text(ov).replace(' ', ' ').replace('\xa0', ' ')
        ok(tag + "hausse : « +300 kg / précédente » en vert", pg.inner_text('.finish-compare').replace(' ', ' ').replace('\xa0', ' ') == '+300 kg / précédente'
           and pg.evaluate("getComputedStyle(document.querySelector('.finish-compare')).color") == 'rgb(11, 122, 67)', txt)
        if SHOTS and w == 390: pg.wait_for_timeout(400); pg.screenshot(path='/tmp/claude-0/fin_popup_maquette.png')
        pg.evaluate("closeFinishDialog()")
        pg.evaluate(f"(()=>{{const e={base};e.tonnage=7900;e.exercises=[{{name:'Développé couché',sets:[{{weight:70,reps:5}}]}}];openFinishDialog(e,previousSameSession(e),sessionRecords(e))}})()")
        ok(tag + "baisse : « −200 kg / précédente » en gris ; aucun record : pas de bloc ni de séparateur",
           pg.inner_text('.finish-compare').replace(' ', ' ').replace('\xa0', ' ') == '−200 kg / précédente'
           and pg.evaluate("getComputedStyle(document.querySelector('.finish-compare')).color") == 'rgb(107, 107, 115)'
           and not pg.evaluate("!!document.querySelector('.finish-rec-title')")
           and pg.evaluate("document.querySelectorAll('.finish-sheet .finish-sep').length") == 1, pg.inner_text(ov))   # le seul : celui des muscles
        pg.evaluate("closeFinishDialog()")
        pg.evaluate(f"(()=>{{const e={base};e.sessionKey='C';e.type='C';openFinishDialog(e,previousSameSession(e),[])}})()")
        ok(tag + "sans record de poids : « Partager » grisé", pg.is_disabled('.finish-share'))
        ok(tag + "pas de séance précédente : pas de ligne de comparaison", not pg.evaluate("!!document.querySelector('.finish-compare')") and pg.is_visible('.finish-tonnage'))
        pg.evaluate("closeFinishDialog()")
        pg.evaluate("openFinishDialog({id:2,kind:'libre',type:'1×',sessionKey:'',tonnage:0,exercises:[]},null,[])")
        ok(tag + "séance libre : « Séance terminée » sans pastille ; sans tonnage, pas de ligne tonnage",
           pg.inner_text('#finish-title').replace('\n', ' ').strip() == 'Séance terminée' and not pg.evaluate("!!document.querySelector('#finish-title .type-pill,.finish-tonnage')"), pg.inner_text('#finish-title'))
        pg.evaluate("closeFinishDialog()")

        # Progression : carte du record de charge d'un exercice (séance où il a été atteint la première fois)
        d = pg.evaluate("carteDataHistorique('Développé couché')")
        ok(tag + "Progression : données de la carte (record 70 kg, première séance qui l'atteint, sans gain)", bool(d) and d['poids'] == '70', d)
        # séances récentes : la courbe suit la période choisie
        pg.evaluate("""(()=>{window.__keep=state.history;const j=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
            state.history=[7,2].map((n,i)=>({id:50+i,date:j(n),type:'A',kind:'program',programId:'p1',sessionKey:'A',tonnage:8000,
              exercises:[{name:'Développé couché',sets:[{weight:70+2.5*i,reps:5}]}]})); state.history.forEach(h=>h.programId=currentStatsScope()==='all'?h.programId:currentStatsScope())})()""")
        pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
        pg.evaluate("(()=>{const s=document.getElementById('exercise-filter');s.value='Développé couché';renderExerciseChart()})()"); pg.wait_for_timeout(300)
        ok(tag + "Progression : « Partager le record » sous la légende", pg.is_visible('#exercise-share'))
        pg.click('#exercise-share'); pg.wait_for_selector('.carte-img'); pg.wait_for_timeout(200)
        if SHOTS: pg.screenshot(path=f'/tmp/claude-0/progression_carte_{w}.png')
        pg.click('.carte-close')
        ok(tag + "Progression : carte ouverte puis fermée", not pg.evaluate("!!document.getElementById('carte-overlay')"))
        if SHOTS: pg.locator('#exercise-card').screenshot(path=f'/tmp/claude-0/progression_bouton_{w}.png')
        pg.evaluate("setExMetricMode('volume', document.getElementById('btn-mode-vol'))"); pg.wait_for_timeout(200)
        ok(tag + "Progression, « Volume cumulé » : pas de bouton de partage", not pg.is_visible('#exercise-share'))
        pg.evaluate("setExMetricMode('max', document.getElementById('btn-mode-max')); state.history=window.__keep; switchTab('seance')"); pg.wait_for_timeout(200)

        # thème sombre : la fenêtre reste lisible
        pg.evaluate("setThemePreference('dark')")
        pg.evaluate(f"(()=>{{const e={base};openFinishDialog(e,previousSameSession(e),sessionRecords(e))}})()")
        ok(tag + "thème sombre : fond de fenêtre sombre, texte clair", pg.evaluate("getComputedStyle(document.querySelector('.finish-sheet')).backgroundColor") != 'rgb(255, 255, 255)'
           and pg.evaluate("getComputedStyle(document.querySelector('.finish-bravo')).color") != 'rgb(17, 17, 20)')
        if SHOTS and w == 390: pg.wait_for_timeout(400); pg.screenshot(path='/tmp/claude-0/fin_popup_sombre.png')
        pg.evaluate("closeFinishDialog(); setThemePreference('light')")

        visuels = pg.evaluate("['Développé couché','Curl barre EZ','Développé incliné haltères','Rowing unilatéral','Presse à cuisses','Leg curl','Tirage vertical','Extension triceps','Curl poulie'].map(carteVisuel)")
        ok(tag + "affiche : dessin central selon le matériel",
           visuels == ['barre', 'barre', 'halteres', 'haltere_seul', 'machine', 'machine', 'poulie', 'poulie', 'poulie'], visuels)
        appareils = pg.evaluate("['Rameur','Ski trainer','Vélo','Vélo elliptique','Tapis de course','Stair climber','Corde à sauter'].map(carteVisuel)")
        ok(tag + "affiche : un dessin par appareil de cardio",
           appareils == ['rameur', 'ski', 'velo', 'elliptique', 'tapis', 'stair', 'corde'], appareils)
        cardio = pg.evaluate("""(()=>{const e={id:1,date:'2026-12-11',tonnage:0,exercises:[{name:'Rameur',cardio:true,sets:[{seconds:480,meters:2000}]}]};
          const d=carteData(e,[{name:'Rameur',value:'2:00 /500 m',cardio:{cur:120,prev:125}}]);return [d.poids,d.unite,d.plus,d.milieu,d.droite]})()""")
        ok(tag + "affiche cardio : allure, gain, distance et durée", cardio == ['2:00', '/500 M', '−0:05', '2\u202f000 M', '8:00'] or cardio == ['2:00', '/500 M', '−0:05', '2 000 M', '8:00'], cardio)
        # 1.8.225 : chaque dessin est chargé quand il sert (carteDessin)
        n_ok = pg.evaluate("Promise.all(Object.keys(CARTE_VISUELS).map(carteDessin)).then(l=>[l.filter(i=>i.naturalWidth>0).length,Object.keys(CARTE_VISUELS).length])")
        ok(tag + "affiche : tous les dessins se chargent", n_ok[0] == n_ok[1], n_ok)
        vol = pg.evaluate("""(()=>{const keep=state.history; state.history=[{id:1,date:'2026-12-01',tonnage:5000,exercises:[]},{id:2,date:'2026-12-05',tonnage:8000,exercises:[]}];
          const e={id:3,date:'2026-12-11',tonnage:9250,exercises:[{name:'Développé couché',sets:[{weight:80,reps:8},{weight:80,reps:7}]}]};
          const a=sessionRecords(e).find(r=>r.volume); e.tonnage=7000; const b=sessionRecords(e).find(r=>r.volume); e.tonnage=9250;
          const d=carteData(e,[a]); state.history=keep; return [!!a, !!b, d.visuel, d.poids, d.plus, d.milieu, d.droite]})()""")
        tp = pg.evaluate("""(()=>{const keep=state.history; state.history=[{id:1,date:'2026-12-01',tonnage:0,exercises:[{name:'Planche',sets:[{seconds:130}]}]}];
          const e={id:2,date:'2026-12-11',tonnage:0,exercises:[{name:'Planche',sets:[{seconds:150},{seconds:120}]}]};
          const r=sessionRecords(e).find(x=>x.temps); const d=carteData(e,[r]); state.history=keep; return [!!r, d.visuel, d.poids, d.plus, d.milieu, d.droite]})()""")
        ok(tag + "record de durée (planche) : affiche du chronomètre, gain, précédent et séries", tp == [True, 'chrono', '2:30', '+0:20', '2:10', '2'], tp)
        hs = pg.evaluate("""(()=>{const keep=state.history; state.history=[{id:1,date:'2026-12-01',sessionKey:'A',tonnage:8000,exercises:[]},{id:2,date:'2026-12-05',sessionKey:'B',tonnage:6500,exercises:[]},{id:3,date:'2026-12-09',sessionKey:'A',tonnage:9000,exercises:[]}];
          const r=[2,3].map(i=>carteDataSeance(state.history.find(h=>h.id===i))); state.history=keep; return r.map(d=>[d.mot||'RECORD', d.exercice, d.plus])})()""")
        ok(tag + "Historique : affiche du volume d'une séance, « VOLUME » sans record, « RECORD » au-dessus des séances d'avant",
           hs[0][0] == 'VOLUME' and hs[0][1].startswith('S') and hs[0][2] == '' and hs[1][0] == 'RECORD' and hs[1][2] != '', hs)
        ok(tag + "record de volume : affiche du casque, gain, exercices et séries ; rien sous l'ancien meilleur",
           vol[:3] == [True, False, 'casque_volume'] and vol[4].replace(',', '.') == '+1.25 T' and vol[5:] == ['1', '2'], vol)
        ok(tag + "aucune erreur JavaScript", not errs, errs)
        ctx.close()
    br.close()

print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
