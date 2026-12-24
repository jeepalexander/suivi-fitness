"""Ajouter, remplacer ou retirer un exercice pendant la séance (js/seance_jour.js, co-auteur : Claude) : pour la séance
du jour seulement, le programme enregistré ne change pas ; tout survit à un rechargement."""
import sys
from harness import *

res = []
def ok(nom, cond, extra=''):
    res.append(bool(cond)); print(('OK   ' if cond else 'FAIL ') + nom, extra if not cond else '')

SNAP = """()=>[...document.querySelectorAll('#exercises-list .exercise-item')].map((it,i)=>({n:it.dataset.ex,o:+it.dataset.occ,open:it.classList.contains('open'),
  s:[...it.querySelectorAll('.set-row')].map(r=>[r.querySelector('.set-label').innerText,r.querySelector('.weight-input').value,r.querySelector('.reps-input').value,r.classList.contains('done')]),d:workoutDef.exercises[i].name}))"""
PROG = "JSON.stringify(state.programs)"


def ouvrir(br, url, w=390, scheme='light', dialogs=True):
    ctx, pg, errs = newpage(br, w=w, pref=scheme, scheme=scheme, zoom=None, native_dialogs=dialogs)
    pg.goto(url + 'index.html'); pg.wait_for_timeout(700)
    pg.evaluate("switchTab('programme'); startSeance(); 0"); pg.wait_for_timeout(500)
    return ctx, pg, errs


def vignette(pg, i):
    pg.locator('#exercises-list .exercise-item').nth(i).locator('.ex-icon-badge').click(); pg.wait_for_timeout(200)


def tuile(pg, t):
    pg.locator('.day-tiles .ex-tile', has_text=t).click(); pg.wait_for_timeout(300)


def cocher(pg, i, n):
    pg.evaluate("([i,n])=>{const it=document.querySelectorAll('#exercises-list .exercise-item')[i];if(!it.classList.contains('open'))toggleExercise(it.querySelector('.ex-toggle'));for(let k=0;k<n;k++){const r=it.querySelector('.set-row:not(.done)');if(!r.querySelector('.weight-input').value)r.querySelector('.weight-input').value='20';toggleSetDone(r.querySelector('.btn-check-set'))}}", [i, n])
    pg.wait_for_timeout(200)


def recharger(pg):
    pg.reload(); pg.wait_for_timeout(900); pg.evaluate("switchTab('seance'); 0"); pg.wait_for_timeout(400)


def ecrans(br, url):
    for scheme, w in (('light', 390), ('dark', 360)):
        tag = f'[{scheme} {w}] '
        ctx, pg, errs = ouvrir(br, url, w, scheme)
        prog = pg.evaluate(PROG)
        a = pg.evaluate(SNAP)
        i = next(k for k, e in enumerate(a) if e['n'] == 'Développé couché')
        vignette(pg, i)
        ok(tag + 'vignette : fiche ou remplacer', pg.locator('.day-tiles .ex-tile').all_inner_texts() == ['Voir la fiche', "Remplacer l'exercice"], pg.locator('.day-tiles .ex-tile').all_inner_texts())
        ok(tag + 'la ligne reste comme elle était', [e['open'] for e in pg.evaluate(SNAP)] == [e['open'] for e in a])
        ok(tag + 'rien ne déborde (choix)', not pg.evaluate(OVERFLOW_JS)['out'], pg.evaluate(OVERFLOW_JS)['out'])
        tuile(pg, "Remplacer l'exercice")
        rows = pg.locator('.aide-eq .aide-ex .ed-row-name').all_inner_texts()
        ok(tag + 'équivalents proposés, sans ceux de la séance', len(rows) >= 3 and not set(rows) & {e['n'] for e in a}, rows)
        ok(tag + 'flèche en bout de chaque ligne', pg.locator('.aide-eq .aide-ex .ex-chevron svg').count() == len(rows) and pg.evaluate("[...document.querySelectorAll('.aide-eq .aide-ex')].every(r => { const c = r.querySelector('.ex-chevron').getBoundingClientRect(); return c.width > 0 && r.getBoundingClientRect().right - c.right < 2 })"))
        ok(tag + 'programme inchangé annoncé', 'ton programme ne change pas' in pg.inner_text('.day-sub'))
        ok(tag + 'rien ne déborde (équivalents)', not pg.evaluate(OVERFLOW_JS)['out'], pg.evaluate(OVERFLOW_JS)['out'])
        bas = pg.evaluate("document.querySelector('#sheet-overlay .sheet-actions .btn').getBoundingClientRect().bottom")
        ok(tag + '« Voir tous les exercices » visible', bas <= 844, bas)
        pg.locator('.aide-eq .aide-ex', has_text='Développé incliné').first.click(); pg.wait_for_timeout(400)
        b = pg.evaluate(SNAP)
        ok(tag + 'remplacé à la même place, même nombre de séries, ouvert', b[i]['n'] == 'Développé incliné' and len(b[i]['s']) == len(a[i]['s']) and b[i]['open'] and len(b) == len(a), b[i])
        ok(tag + 'écran et liste dans le même ordre', all(e['n'] == e['d'] for e in b))
        ok(tag + 'programme enregistré intact', pg.evaluate(PROG) == prog)
        ok(tag + 'aucun texte en plus sous les séries', pg.locator('#exercises-list .exercise-item').nth(i).locator('.ex-body > *').count() == 2)
        recharger(pg)
        c = pg.evaluate(SNAP)
        ok(tag + 'remplacement gardé après rechargement', [(e['n'], e['s']) for e in c] == [(e['n'], e['s']) for e in b])
        vignette(pg, i)
        ok(tag + '« Remettre » proposé', pg.locator('#sheet-overlay .btn', has_text='Remettre « Développé couché »').count() == 1)
        ok(tag + 'rien ne déborde (remettre)', not pg.evaluate(OVERFLOW_JS)['out'], pg.evaluate(OVERFLOW_JS)['out'])
        pg.locator('#sheet-overlay .btn', has_text='Remettre').click(); pg.wait_for_timeout(300)
        d = pg.evaluate(SNAP)
        ok(tag + 'exercice prévu remis, séance du programme', [(e['n'], e['s']) for e in d] == [(e['n'], e['s']) for e in a], d[i])
        ok(tag + 'plus de brouillon', pg.evaluate("localStorage.getItem('h49_draft')") is None)
        # Ajouter
        pg.locator('#day-add-btn').click(); pg.wait_for_timeout(300)
        ok(tag + 'liste complète, « Ajouter à la séance »', pg.inner_text('#sheet-overlay .sheet-title') == 'Ajouter à la séance')
        pg.fill('#add-search', 'pull-over'); pg.wait_for_timeout(200)
        pg.locator('#add-list .add-item .add-name').first.click(); pg.wait_for_timeout(150)
        pg.locator('#add-actions .btn').first.click(); pg.wait_for_timeout(300)
        e = pg.evaluate(SNAP)
        ok(tag + 'ajouté en dernier', len(e) == len(a) + 1 and 'ull-over' in e[-1]['n'] and len(e[-1]['s']) >= 1, e[-1])
        ok(tag + 'compteur de séries à jour', pg.inner_text('#sets-progress-text').endswith(f"/ {sum(len(x['s']) for x in e)}"))
        recharger(pg)
        ok(tag + 'ajout gardé après rechargement', [x['n'] for x in pg.evaluate(SNAP)] == [x['n'] for x in e])
        vignette(pg, len(e) - 1)
        ok(tag + 'ajouté : fiche ou retirer', pg.locator('.day-tiles .ex-tile').all_inner_texts() == ['Voir la fiche', 'Retirer de la séance'])
        tuile(pg, 'Retirer de la séance')
        ok(tag + 'retiré', [x['n'] for x in pg.evaluate(SNAP)] == [x['n'] for x in a])
        ok(tag + 'programme toujours intact', pg.evaluate(PROG) == prog)
        ok(tag + 'aucune erreur JavaScript', not errs, errs)
        ctx.close()


def series_validees(br, url):
    ctx, pg, errs = ouvrir(br, url)
    prog = pg.evaluate(PROG)
    a = pg.evaluate(SNAP); i = next(k for k, e in enumerate(a) if e['n'] == 'Développé couché'); n = len(a[i]['s'])
    cocher(pg, i, 2)
    t0 = pg.evaluate("localStorage.getItem('workout_start_time')"); r0 = pg.evaluate("localStorage.getItem('rest_end_time')")
    inc = pg.evaluate("exInfo('Développé incliné').id")
    pg.evaluate("([i,id])=>dayReplace(i,id)", [i, inc]); pg.wait_for_timeout(300)
    b = pg.evaluate(SNAP)
    ok('séries validées gardées sur l\'exercice prévu', b[i]['n'] == 'Développé couché' and [s[3] for s in b[i]['s']] == [True, True], b[i])
    ok('le remplaçant prend la suite', b[i + 1]['n'] == 'Développé incliné' and len(b[i + 1]['s']) == n - 2 and b[i + 1]['open'], b[i + 1])
    ok('chrono de séance et pause continuent', pg.evaluate("localStorage.getItem('workout_start_time')") == t0 and pg.evaluate("localStorage.getItem('rest_end_time')") == r0 and r0)
    recharger(pg)
    ok('gardé après rechargement', [(e['n'], e['s']) for e in pg.evaluate(SNAP)] == [(e['n'], e['s']) for e in b])
    ok('exercice terminé : la vignette ouvre la fiche', pg.evaluate("i=>openDayMenu(document.querySelectorAll('#exercises-list .ex-icon-badge')[i])", i) is False)
    pg.evaluate("i=>dayPutBack(i)", i + 1); pg.wait_for_timeout(300)
    c = pg.evaluate(SNAP)
    ok('remis : toutes ses séries, les validées comprises', [e['n'] for e in c] == [e['n'] for e in a] and [s[3] for s in c[i]['s']] == [True, True] + [False] * (n - 2) and [s[0] for s in c[i]['s']] == [str(k + 1) for k in range(n)], c[i])
    # remplaçant commencé, puis « Remettre » : question avant de perdre ses séries
    pg.evaluate("([i,id])=>dayReplace(i,id)", [i, inc]); pg.wait_for_timeout(200)
    cocher(pg, i + 1, 1)
    msgs = []
    pg.once('dialog', lambda d: (msgs.append(d.message), d.dismiss()))
    pg.evaluate("i=>{dayPutBack(i)}", i + 1); pg.wait_for_timeout(300)
    ok('séries validées : question, refus = rien ne change', msgs and 'Sa série validée ne sera pas enregistrée' in msgs[0] and len(pg.evaluate(SNAP)) == len(a) + 1, msgs)
    # Enregistrement : l'historique garde ce qui a été fait, le programme passe à la suite sans changer
    nh = pg.evaluate("state.history.length")
    pg.on('dialog', lambda d: d.accept())
    pg.evaluate("document.getElementById('workout-form').requestSubmit()"); pg.wait_for_timeout(1200)
    h = pg.evaluate("state.history[state.history.length-1].exercises.map(e=>[e.name,e.sets.length,e.occ||0])")
    ok('historique : ce qui a vraiment été fait', pg.evaluate("state.history.length") == nh + 1 and h == [['Développé couché', 2, 0], ['Développé incliné', 1, 0]], h)
    lst = "JSON.stringify(state.programs.map(p=>p.sessions))"
    import json
    ok('séances du programme inchangées après l\'enregistrement', json.loads(pg.evaluate(lst)) == [p['sessions'] for p in json.loads(prog)],
       (pg.evaluate(lst)[:400], json.dumps([p['sessions'] for p in json.loads(prog)])[:400]))
    ok('brouillon effacé : la séance suivante est celle du programme', pg.evaluate("localStorage.getItem('h49_draft')") is None and not pg.evaluate("workoutDef.exercises.some(e=>e.added||e.from)"))
    ok('aucune erreur JavaScript (séries validées)', not errs, errs)
    ctx.close()


def cas_particuliers(br, url):
    ctx, pg, errs = ouvrir(br, url)
    a = pg.evaluate(SNAP); i = next(k for k, e in enumerate(a) if e['n'] == 'Développé couché')
    # Remplacé par un exercice déjà dans la séance : chacun garde son rang et ses charges
    j = next(k for k, e in enumerate(a) if k > i and pg.evaluate("n=>exMode(n)", e['n']) == 'weight')
    pg.evaluate("([i,n])=>dayReplace(i,exInfo(n).id)", [i, a[j]['n']]); pg.wait_for_timeout(200)
    b = pg.evaluate(SNAP)
    ok('même exercice deux fois : le premier garde son rang', b[j]['o'] == 0 and b[i]['o'] == 1 and b[j]['s'] == a[j]['s'], (b[i], b[j]))
    cocher(pg, i, 1); cocher(pg, j, 1)
    recharger(pg)
    c = pg.evaluate(SNAP)
    ok('même exercice deux fois : gardé après rechargement', (c[i]['o'], c[j]['o'], c[i]['s'][0][3], c[j]['s'][0][3]) == (1, 0, True, True))
    pg.on('dialog', lambda d: d.accept())
    pg.evaluate("document.getElementById('workout-form').requestSubmit()"); pg.wait_for_timeout(1200)
    pg.evaluate("(()=>{const h=state.history[state.history.length-1];editingOriginalId=h.id;initWorkoutForm(h)})()"); pg.wait_for_timeout(300)
    faits = pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item')].filter(x=>x.querySelector('.set-row.done')).map(x=>[x.dataset.ex,+x.dataset.occ])")
    ok('modifier ensuite cette séance : les deux passages reviennent', sorted(faits) == sorted([[a[j]['n'], 0], [a[j]['n'], 1]]), faits)
    ok('en modification : pas d\'ajout, la vignette ouvre la fiche', not pg.is_visible('#day-add-btn') and pg.evaluate("openDayMenu(document.querySelector('#exercises-list .ex-icon-badge'))") is False)
    pg.evaluate("closeFinishDialog(); clearEditState(); clearDraft(); switchTab('programme'); startSeance(); 0"); pg.wait_for_timeout(300)
    # Liste complète pour remplacer : un seul choix ; cardio <-> force ; phrase d'échauffement toujours là
    pg.evaluate("openDayPicker(0)"); pg.wait_for_timeout(200)
    titre = pg.inner_text('#sheet-overlay .sheet-title')
    ok('liste complète : « Remplacer »', titre.startswith('Remplacer «'), titre)
    pg.locator('#add-list .add-item .add-name').nth(3).click(); pg.locator('#add-list .add-item .add-name').nth(5).click(); pg.wait_for_timeout(100)
    ok('un seul remplaçant coché', pg.locator('#add-list .add-item.on').count() == 1 and pg.inner_text('#add-actions .btn >> nth=0') == "Remplacer l'exercice")
    pg.locator('#add-actions .btn').first.click(); pg.wait_for_timeout(300)
    ok('remplacé depuis la liste complète', pg.evaluate("!!workoutDef.exercises[0].from"))
    n = len(pg.evaluate(SNAP))
    for k in range(n):  # tous les exercices, l'un après l'autre : la phrase reste unique et au bon endroit
        pg.evaluate("k=>{const e=workoutDef.exercises[k],q=dayEquivalents(e);dayReplace(k,[...q.same,...q.zone][0])}", k)
    d = pg.evaluate("""()=>{const w=document.getElementById('warmup-note'),f=[...document.querySelectorAll('.exercise-item')].find(x=>!exInfo(x.dataset.ex).cardio);
      return [!!w, f?f.contains(w):w.hidden, workoutDef.exercises.length, workoutDef.exercises.every((e,i)=>e.name===document.querySelectorAll('.exercise-item')[i].dataset.ex)]}""")
    ok('phrase d\'échauffement gardée, liste cohérente', d == [True, True, n, True], d)
    # Ajout de deux exercices, le premier retiré : l'exercice ouvert à la main reste ouvert
    pg.evaluate("dayAdd([44, 14])"); pg.evaluate("n=>toggleExercise(document.querySelectorAll('.ex-toggle')[n+1])", n)
    pg.evaluate("n=>dayRemove(n)", n); pg.wait_for_timeout(200)
    e = pg.evaluate(SNAP)
    ok('retrait au-dessus : l\'exercice ouvert reste ouvert', len(e) == n + 1 and e[-1]['open'], [x['open'] for x in e])
    # Tous les exercices du catalogue ont une suite : équivalents ou liste complète
    vides = pg.evaluate("CATALOGUE.filter(e=>!e.hidden).filter(e=>{const q=dayEquivalents({exId:e.id,name:e.name});return !(q.same.length+q.zone.length)}).map(e=>e.name)")
    ok('des équivalents pour chaque exercice du catalogue', not vides, vides)
    # Nombre de séries appris par le programme : seulement pour les exercices prévus, à leur place
    ok('place dans le programme', pg.evaluate("dayPlannedIndexes({exercises:[{},{from:{}},{},{from:{kept:true}},{added:true},{}]})") == [0, None, None, None, None, 3])
    # Annuler la séance efface les changements du jour
    pg.evaluate("cancelNewSession()"); pg.wait_for_timeout(400)
    ok('séance annulée : retour à la séance du programme', not pg.evaluate("workoutDef.exercises.some(e=>e.added||e.from)"))
    # Brouillon abîmé : ignoré sans erreur
    pg.evaluate("localStorage.setItem('h49_draft', JSON.stringify({v:1,type:workoutDef.draftKey,updatedAt:Date.now(),exercises:[],jour:[null,{exId:'x'},{exId:44,seriesCount:'<b>',from:{name:3}}]}))")
    recharger(pg)
    ok('brouillon abîmé : pas d\'erreur', len(pg.evaluate(SNAP)) == 1)
    ok('aucune erreur JavaScript (cas particuliers)', not errs, errs)
    ctx.close()


with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for f in (ecrans, series_validees, cas_particuliers): f(br, url)
    br.close()
print(f"{sum(res)}/{len(res)}")
sys.exit(0 if all(res) else 1)
