"""Méta-analyse (1.8.220) : choix « Méta-analyse » de « Voir les statistiques de » (Progression), page à part :
force globale (courbe verte / ambre), parcours (palier puis redécollage), niveau (Homme / Femme, année de naissance,
âge de forme, repère de la moyenne), cardio (allure, test de 12 minutes), « À ce rythme… ». Données construites ici."""
import json, os, sys, tempfile
from harness import Srv, newpage, sync_playwright

SHOTS = os.environ.get('SHOTS_DIR') or tempfile.gettempdir()
os.makedirs(SHOTS, exist_ok=True)
res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])


# 30 séances sur 15 semaines : développé couché, squat, soulevé de terre, presse, tractions, rameur.
# Semaines 0-4 : progression ; 5-9 : palier ; 10-14 : redécollage.
def histoire():
    import datetime
    d0 = datetime.date.today() - datetime.timedelta(days=7 * 15)
    d0 -= datetime.timedelta(days=d0.weekday())
    h = []
    for i in range(30):
        wk = i // 2
        f = 1 + 0.03 * min(wk, 5) + (0.04 * (wk - 9) if wk > 9 else 0)
        day = d0 + datetime.timedelta(days=wk * 7 + (i % 2) * 3)
        ex = lambda n, w, r: {'name': n, 'sets': [{'weight': w, 'reps': r}] * 3, 'maxWeight': w, 'totalVolume': w * r * 3}
        h.append({'id': 1000 + i, 'date': day.isoformat(), 'type': 'A', 'sessionKey': 'A', 'programId': 'p1', 'programName': 'Essai', 'kind': 'program',
                  'tonnage': 1000, 'duration': '60 min', 'exercises': [
                      ex('Développé couché', round(60 * f / 2.5) * 2.5, 8), ex('Squat', round(80 * f / 2.5) * 2.5, 8),
                      ex('Soulevé de terre', round(90 * f / 2.5) * 2.5, 6), ex('Presse à cuisses', round(120 * f / 5) * 5, 10),
                      {'name': 'Tractions', 'sets': [{'weight': 0, 'reps': 6 + min(wk, 5) // 2, 'lest': 0}], 'maxWeight': 0, 'totalVolume': 0},
                      {'name': 'Rameur', 'cardio': True, 'sets': [{'weight': 0, 'reps': 0, 'seconds': round(300 / f), 'meters': 1000}], 'maxWeight': 0, 'totalVolume': 0}]})
    return h


STATE = {'programs': [{'id': 'p1', 'name': 'Essai', 'status': 'active', 'kind': 'program', 'sessions': [{'key': 'A', 'name': 'A', 'exercises': [{'exId': 39}]}]}],
         'history': histoire(), 'weights': [{'date': '2026-01-01', 'weight': 75}], 'nextType': 'A'}

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        for w in (390, 360):
            tag = f'[{scheme} {w}]'
            ctx, pg, errs = newpage(br, w=w, pref=scheme, scheme=scheme, seed=False)
            pg.add_init_script("if(!sessionStorage.getItem('m')){localStorage.setItem('h49_state', %s);localStorage.setItem('h49_user_name','Test');localStorage.setItem('h49_maj_vue','9.9.9');sessionStorage.setItem('m','1')}" % json.dumps(json.dumps(STATE)))
            pg.goto(url + 'index.html'); pg.wait_for_timeout(700)
            pg.evaluate("switchTab('progression'); openStatsScopeSheet()"); pg.wait_for_timeout(300)
            row = pg.query_selector('#sheet-overlay .meta-item')
            ok(f'{tag} « Méta-analyse » en dernier dans le volet', row is not None and pg.evaluate("[...document.querySelectorAll('#sheet-overlay .scope-item')].pop().classList.contains('meta-item')"))
            row.click(); pg.wait_for_timeout(400)
            vis = pg.evaluate("""()=>({meta:!!document.getElementById('meta-view')&&getComputedStyle(document.getElementById('meta-view')).display!=='none',
              hero:getComputedStyle(document.querySelector('#tab-progression .hero-card')).display,
              seg:getComputedStyle(document.querySelector('#period-bar .seg-group')).display,
              btn:getComputedStyle(document.getElementById('stats-scope-btn')).display,
              name:document.querySelector('#stats-scope-btn .scope-name').textContent})""")
            ok(f'{tag} page méta seule, sans période, bouton du choix gardé', vis['meta'] and vis['hero'] == 'none' and vis['seg'] == 'none' and vis['btn'] != 'none' and vis['name'] == 'Méta-analyse', vis)
            m = pg.evaluate("(()=>{const m=metaAnalysis();return {total:m.total,phases:m.phases.map(p=>p.k),noms:m.phases.map(p=>p.nom),proj:m.proj.length,cardio:m.cardioList.map(c=>c.n)}})()")
            ok(f'{tag} force globale en hausse', m['total'] > 0.2, m)
            ok(f'{tag} parcours : progression, palier, redécollage', m['phases'][:3] == ['up', 'flat', 'up'] and m['noms'][2] == 'Redécollage', m)
            ok(f'{tag} courbe verte et ambre', pg.evaluate("!!document.querySelector('.meta-chart .ml.up') && !!document.querySelector('.meta-chart .ml.flat')"))
            ok(f'{tag} rameur suivi en cardio', 'Rameur' in m['cardio'], m)
            ok(f'{tag} sans Homme / Femme : invitation à choisir, pas de niveau', pg.evaluate("!document.querySelector('.meta-lvls') && !!document.querySelector('.meta-niveau .meta-ask')"))
            pg.click(".meta-sexe [data-onclick=\"setMetaSexe('f')\"]"); pg.wait_for_timeout(200)
            pg.fill('#meta-naissance', '1977'); pg.dispatch_event('#meta-naissance', 'change'); pg.wait_for_timeout(300)
            st = pg.evaluate("JSON.parse(localStorage.getItem('h49_state')).profil")
            ok(f'{tag} Femme et année de naissance gardées sur le téléphone', st == {'sexe': 'f', 'naissance': 1977}, st)
            lv = pg.evaluate("""()=>({n:document.querySelectorAll('.meta-lvl').length,moy:document.querySelectorAll('.meta-moy').length,
              age:(document.querySelector('.meta-forme-big')||{}).textContent,reel:(document.querySelector('.meta-lvl-reel')||{}).textContent})""")
            ok(f'{tag} 4 exercices avec repère de la moyenne, âge de forme, vraie série', lv['n'] == 4 and lv['moy'] == 4 and lv['age'] and 'en séance' in (lv['reel'] or ''), lv)
            pg.click('.meta-test-btn'); pg.wait_for_timeout(300)
            pg.fill('#meta-test-m', '100'); pg.click("#sheet-overlay [data-onclick='saveCardioTest()']"); pg.wait_for_timeout(200)
            ok(f'{tag} distance impossible refusée', pg.evaluate("!document.getElementById('meta-test-err').hidden"))
            pg.fill('#meta-test-m', '2150'); pg.click("#sheet-overlay [data-onclick='saveCardioTest()']"); pg.wait_for_timeout(300)
            t = pg.evaluate("(()=>({s:JSON.parse(localStorage.getItem('h49_state')).cardioTests,txt:document.querySelector('.meta-test').textContent}))()")
            ok(f'{tag} test de 12 min enregistré et jugé pour l’âge', len(t['s']) == 1 and t['s'][0]['m'] == 2150 and 'Au-dessus de la moyenne' in t['txt'], t)
            pg.set_viewport_size({'width': w, 'height': 5000}); pg.evaluate("renderMeta()"); pg.wait_for_timeout(300)
            over = pg.evaluate("(()=>{const v=document.getElementById('meta-view').getBoundingClientRect();return [...document.querySelectorAll('#meta-view *')].filter(e=>{const r=e.getBoundingClientRect();if(e.closest('.meta-hero')){return r.width&&(r.right>innerWidth+1||r.left<-1)}return r.width&&(r.right>v.right+1||r.left<v.left-1)}).map(e=>e.className.baseVal!==undefined?e.className.baseVal:e.className).slice(0,5)})()")
            ok(f'{tag} rien ne déborde', not over, over)
            if w == 390:
                pg.screenshot(path=os.path.join(SHOTS, f'meta-{scheme}.png'), full_page=True)
            pg.set_viewport_size({'width': w, 'height': 844})
            pg.reload(); pg.wait_for_timeout(700); pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(300)
            ok(f'{tag} choix gardé après réouverture', pg.evaluate("document.body.classList.contains('meta-on') && !!document.querySelector('#meta-view .meta-chart')"))
            pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(300)
            ok(f'{tag} Trophées : pas de méta-analyse', pg.evaluate("!document.body.classList.contains('meta-on') && document.querySelector('#stats-scope-btn .scope-name').textContent!=='Méta-analyse'"))
            pg.evaluate("switchTab('progression'); setStatsScope('all')"); pg.wait_for_timeout(300)
            ok(f'{tag} retour à « Tous les programmes » : page habituelle', pg.evaluate("!document.body.classList.contains('meta-on') && getComputedStyle(document.querySelector('#tab-progression .hero-card')).display!=='none' && getComputedStyle(document.querySelector('#period-bar .seg-group')).display!=='none'"))
            ok(f'{tag} aucune erreur JavaScript', not errs, errs)
            ctx.close()
    # 1.8.229 : vitesse et régularité
    ctx, pg, errs = newpage(br, seed=False)
    pg.add_init_script("localStorage.setItem('h49_state', %s);localStorage.setItem('h49_user_name','Test')" % json.dumps(json.dumps(STATE)))
    pg.goto(url + 'index.html'); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression'); setStatsScope('meta')"); pg.wait_for_timeout(400)
    blocs = pg.evaluate("[...document.querySelectorAll('.meta-vitesse > div .meta-forme-big')].map(e => e.textContent)")
    ok('[rythme] deux blocs Progression et Régularité', len(blocs) == 2 and blocs[0] in ('Lente', 'Normale', 'Rapide') and blocs[1] in ('Régulière', 'Par paliers', 'Irrégulière'), blocs)
    ok('[rythme] la phrase « gagne environ » est remplacée', 'gagne environ' not in pg.evaluate("document.getElementById('meta-view').textContent"))
    v = pg.evaluate("(() => { const m = metaAnalysis(); return [m.vitesse.k, m.vitesse.cl, m.regularite.paliers, m.regularite.hausses, m.regularite.sur]; })()")
    ok('[rythme] vitesse et régularité calculées', v[0] in (0, 1, 2) and v[1] in (0, 1, 2) and v[2] >= 1 and 0 < v[3] <= v[4], v)
    # bond : une séance récente de développé couché à +30 % au-dessus du record
    pg.evaluate("""(() => { const h = state.history, last = h[h.length - 1];
      const ex = last.exercises.find(e => e.name === 'Développé couché') || h.slice().reverse().find(x => x.exercises.some(e => e.name === 'Développé couché')).exercises.find(e => e.name === 'Développé couché');
      const rec = Math.max(...h.flatMap(x => x.exercises.filter(e => e.name === 'Développé couché').flatMap(e => e.sets.map(t => t.weight))));
      h.push({ id: Date.now(), date: localDateKey(new Date()), type: 'A', programId: last.programId, exercises: [{ name: 'Développé couché', sets: [{ weight: Math.round(rec * 1.3), reps: ex.sets[0].reps }] }] });
      renderMeta(); })()""")
    ok('[rythme] bond de plus de 10 % signalé', 'Développé couché' in pg.evaluate("(document.querySelector('.meta-bond') || {}).textContent || ''"))
    ok('[rythme] aucune erreur JavaScript', not errs, errs)
    ctx.close()
    # Premier usage : aucune séance
    ctx, pg, errs = newpage(br, seed=False)
    pg.add_init_script("localStorage.setItem('h49_state', JSON.stringify({programs:[],history:[],weights:[]}));localStorage.setItem('h49_user_name','Test')")
    pg.goto(url + 'index.html'); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression'); setStatsScope('meta')"); pg.wait_for_timeout(300)
    ok('[vide] Méta-analyse pas ouverte', not pg.evaluate("document.body.classList.contains('meta-on')"))
    pg.evaluate("openStatsScopeSheet()"); pg.wait_for_timeout(300)
    r = pg.evaluate("(() => { const b = document.querySelector('.meta-item'); return [b.disabled, b.querySelector('.restore-when').textContent]; })()")
    ok('[vide] ligne grisée « Encore 6 semaines »', r == [True, 'Encore 6 semaines'], r)
    # 1.8.232 : 3 semaines et 4 séances d'un exercice : « Encore 3 semaines » ; 7 semaines et 4 séances : « Encore 2 séances »
    for jours, attendu in ((21, 'Encore 3 semaines'), (49, 'Encore 2 séances')):
        pg.evaluate("""j => { const t = new Date(); state.history = [0, 1, 2, 3].map(i => { const d = new Date(t); d.setDate(t.getDate() - j + i * 3);
          return { id: i + 1, date: localDateKey(d), type: 'A', exercises: [{ name: 'Développé couché', sets: [{ weight: 50, reps: 8 }] }] }; }); }""", jours)
        pg.evaluate("closeSheet(); openStatsScopeSheet()"); pg.wait_for_timeout(300)
        r = pg.evaluate("(() => { const b = document.querySelector('.meta-item'); return [b.disabled, b.querySelector('.restore-when').textContent]; })()")
        ok(f'[pas prête] ligne grisée « {attendu} »', r == [True, attendu], r)
    ok('[vide] aucune erreur JavaScript', not errs, errs)
    ctx.close()
    # 1.8.247 : soulevé roumain plus récent que le classique : la ligne passe au roumain, repères à 75 %
    ctx, pg, errs = newpage(br, seed=False)
    st = json.loads(json.dumps(STATE))
    for h in st['history']:
        for e in h['exercises']:
            if e['name'] == 'Soulevé de terre' and h['id'] >= 1026: e['name'] = 'Soulevé de terre roumain'
    pg.add_init_script("localStorage.setItem('h49_state', %s);localStorage.setItem('h49_user_name','Test')" % json.dumps(json.dumps(st)))
    pg.goto(url + 'index.html'); pg.wait_for_timeout(600)
    r = pg.evaluate("""(() => { const m = metaAnalysis(); const x = m.niveaux.find(v => /Soulevé/.test(v.n)); return x && [x.n, x.transpose, m.niveaux.filter(v => /Soulevé/.test(v.n)).length]; })()""")
    ok('[roumain] la ligne passe au soulevé roumain, transposé', r == ['Soulevé de terre roumain', True, 1], r)
    pg.evaluate("switchTab('progression'); setStatsScope('meta'); setMetaSexe('h')"); pg.wait_for_timeout(400)
    txt = pg.evaluate("document.getElementById('meta-view').textContent")
    ok('[roumain] note du correctif de 25 %', 'abaissés de 25 %' in txt, txt[-400:])
    ok('[roumain] aucune erreur JavaScript', not errs, errs)
    ctx.close()
    # 1.8.284 : décharge, semaine en cours, Ascension, « Ta force »
    ctx, pg, errs = newpage(br, seed=False)
    pg.add_init_script("localStorage.setItem('h49_state', %s);localStorage.setItem('h49_user_name','Test')" % json.dumps(json.dumps(STATE)))
    pg.clock.set_fixed_time('2026-12-22T12:00:00')
    pg.goto(url + 'index.html'); pg.wait_for_timeout(600)
    # H(semaines) : 2 séances par semaine (lundi, jeudi) jusqu'au dimanche 13 déc. ; f = force de la semaine
    pg.evaluate("""() => { const D = n => new Date(n * 864e5).toISOString().slice(0, 10);
      window.S = (n, w, o) => Object.assign({ id: n * 10, date: D(n), type: 'A', exercises: [{ name: 'Développé couché', sets: [{ weight: w, reps: 8 }] }] }, o || {});
      window.H = fs => { const m0 = mondayNum(dayNumOf('2026-12-07')) - 7 * (fs.length - 1); return fs.flatMap((f, i) => [S(m0 + 7 * i, 100 * f), S(m0 + 7 * i + 3, 100 * f)]); };
      window.noms = () => metaAnalysis().phases.map(p => p.nom); }""")
    MONTE = '[1,1.05,1.1,1.1,1.1,1.1,1.1,1.2,1.3,1.4,1.5,1.55]'   # démarrage, palier, reprise de 5 semaines
    r = pg.evaluate("f => { state.history = H(f); return metaAnalysis().phases.map(p => [p.nom, p.sem]); }", json.loads(MONTE))
    ok('[1.8.284] Redécollage 3 semaines puis Ascension', [x[0] for x in r] == ['Démarrage', 'Palier', 'Redécollage', 'Ascension'] and r[2][1] == 3, r)
    STAGNE = json.loads('[1,1.1,1.2,1.3,1.4,1.45,1.45,1.45,1.45]')
    lundi = "dayNumOf('2026-12-14')"
    r = pg.evaluate("f => { state.history = H(f).concat([S(%s, 145)]); return noms(); }" % lundi, STAGNE)
    ok('[1.8.284] palier jugé sur des semaines finies', r[-1] == 'Stabilisation', r)
    BORD = [1, 1.1, 1.2, 1.3, 1.42, 1.45, 1.45, 1.45]   # une seule semaine finie sous +3 % : la suivante décide
    for nom, o, clock, attendu in (('semaine finie, sans décharge : palier', '{}', '2026-12-22', 'Stabilisation'), ('semaine en cours : pas de palier', '{}', '2026-12-16', 'Démarrage'),
                                   ('semaine de décharge : pas de palier', '{isDeload:true}', '2026-12-22', 'Démarrage')):
        pg.clock.set_fixed_time(clock + 'T12:00:00')
        r = pg.evaluate("f => { state.history = H(f).concat([S(%s, 145), S(%s + 1, 145, %s)]); return noms(); }" % (lundi, lundi, o), BORD)
        ok(f'[1.8.284] {nom}', r[-1] == attendu, r)
    pg.clock.set_fixed_time('2026-12-22T12:00:00')
    # décharge : le squat bat son record (compte), le développé couché est allégé (ignoré)
    r = pg.evaluate("""f => { const sq = (n, w, r, o) => S(n, 0, Object.assign({ exercises: [{ name: 'Squat', sets: [{ weight: w - 10, reps: r }, { weight: w, reps: r }] }] }, o || {}));
      const j = dayNumOf('2026-12-20');
      state.history = H(f).concat([sq(j - 30, 80, 8), sq(j - 7, 70, 8), sq(j, 90, 12, { isDeload: true })]);
      state.history[state.history.length - 1].exercises.push({ name: 'Développé couché', sets: [{ weight: 80, reps: 8 }] });
      state.history.sort(compareSessions); state.deload = { shift: 0, postponedAt: null, every: 0, cycle: 2 };
      const h = state.history[state.history.length - 1], m = metaAnalysis();
      state.weights = [{ date: '2026-12-01', weight: 80 }];
      renderMeta();
      return { bat: [beatsRecordIn(h, 'Squat'), beatsRecordIn(h, 'Développé couché')], sug: [0, 1].map(i => getSuggestedSetValues('Squat', i, 0, 10).weight), dc: getSuggestedSetValues('Développé couché', 0, 0, 10).weight,
        gains: m.gains.map(g => [g.n, g.cur.w, g.avant.w]), carte: (document.querySelector('.meta-force') || {}).textContent || '', niveau: metaAnalysis().niveaux.find(x => x.n === 'Squat').reel }; }""", STAGNE)
    ok('[1.8.284] record en décharge reconnu, exercice allégé ignoré', r['bat'] == [True, False], r)
    ok('[1.8.284] charges proposées : reprises du record, pas de l’allégé', r['sug'] == [80, 90] and r['dc'] == 145, r)
    ok('[1.8.284] « Ta force » : squat 90 kg, avant 80 kg, +13 %', r['gains'] == [['Squat', 90, 80]] and 'Tes gains notables des 2 dernières semaines' in r['carte'] and '+13 %' in r['carte'] and '20 déc.' in r['carte'], r)
    ok('[1.8.284] « Ton niveau » tient compte du record', r['niveau'] == {'w': 90, 'r': 12}, r)
    r = pg.evaluate("f => { state.history = H(f); renderMeta(); return [metaAnalysis().gains.length, !!document.querySelector('.meta-force')]; }", STAGNE)
    ok('[1.8.284] aucun gain notable : pas de carte', r == [0, False], r)
    ok('[1.8.284] aucune erreur JavaScript', not errs, errs)
    ctx.close()
    # Records affichés : la charge réellement soulevée, jamais le 1RM estimé
    ctx, pg, errs = newpage(br, seed=False)
    pg.add_init_script("localStorage.setItem('h49_state', %s);localStorage.setItem('h49_user_name','Test')" % json.dumps(json.dumps(STATE)))
    pg.goto(url + 'index.html'); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression'); setStatsScope('meta')"); pg.wait_for_timeout(400)
    r = pg.evaluate("""() => metaAnalysis().proj.map(p => [p.n, p.bw ? p.rec.r : p.rec.w,
      Math.max(...state.history.flatMap(h => h.exercises.filter(e => e.name === p.n).flatMap(e => e.sets.map(t => p.bw ? t.reps : t.weight))))])""")
    ok('[records] charge ou répétitions réellement faites', r and all(x[1] == x[2] for x in r), r)
    ok('[records] aucune erreur JavaScript', not errs, errs)
    ctx.close()
    # Anglais
    ctx, pg, errs = newpage(br, seed=False)
    pg.add_init_script("localStorage.setItem('h49_state', %s);localStorage.setItem('h49_user_name','Test');localStorage.setItem('h49_lang','en')" % json.dumps(json.dumps(STATE)))
    pg.goto(url + 'index.html'); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression'); setStatsScope('meta')"); pg.wait_for_timeout(400)
    txt = pg.evaluate("document.getElementById('meta-view').textContent")
    ok('[en] page en anglais', 'Overall strength' in txt and 'Your journey' in txt and 'Consistency' in txt, txt[:200])
    ok('[en] aucune erreur JavaScript', not errs, errs)
    ctx.close()

print(f'\n{sum(res)}/{len(res)} réussis')
sys.exit(0 if all(res) else 1)
