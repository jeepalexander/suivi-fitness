"""Format des données (champ schema, DATA_SCHEMA) : une version plus ancienne ne refuse un carnet que si son format est plus
récent ; et un champ nouveau dans le carnet fait échouer ce test tant que le format n'a pas été revu."""
import copy, json, sys
from harness import DATA, REPO, newpage, sync_playwright

# Champs écrits par l'app, par format. Un champ nouveau : augmenter DATA_SCHEMA (app.js) et ajouter ici la liste
# du nouveau format. Couvre une séance avec chaque type de saisie, une pesée et un programme créé.
CHAMPS = {2: [
    'deload', 'deload.cycle', 'deload.postponedAt', 'deload.postponedBy', 'deload.shift', 'history',
    'history[].date', 'history[].duration', 'history[].exercises', 'history[].exercises[].cardio',
    'history[].exercises[].exId', 'history[].exercises[].maxWeight', 'history[].exercises[].name',
    'history[].exercises[].sets', 'history[].exercises[].sets[].floors', 'history[].exercises[].sets[].free',
    'history[].exercises[].sets[].hold', 'history[].exercises[].sets[].lest', 'history[].exercises[].sets[].meters',
    'history[].exercises[].sets[].reps', 'history[].exercises[].sets[].seconds',
    'history[].exercises[].sets[].weight', 'history[].exercises[].totalVolume', 'history[].id',
    'history[].isDeload', 'history[].kind', 'history[].programId', 'history[].programName', 'history[].sessionKey',
    'history[].sessionName', 'history[].tonnage', 'history[].type', 'lastWeights', 'nextType', 'programs',
    'programs[].activatedAt', 'programs[].createdAt', 'programs[].id', 'programs[].kind', 'programs[].name',
    'programs[].nextKey', 'programs[].origin', 'programs[].pausedAt', 'programs[].savedAt', 'programs[].sessions',
    'programs[].sessions[].exercises', 'programs[].sessions[].exercises[].exId',
    'programs[].sessions[].exercises[].sets', 'programs[].sessions[].key', 'programs[].sessions[].name',
    'programs[].status', 'schema', 'weights', 'weights[].date', 'weights[].weight', 'writtenBy']}
# 3 : customExercises[].how / avoid (fiche saisie), hors du parcours de ce test (voir test_exercices_perso.py)
CHAMPS[3] = CHAMPS[2]
res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:900])


def attendre(pg, js):
    """Attend que « js » soit vrai (wait_for_function est refusé par la CSP de l'app)."""
    for _ in range(150):
        try:
            if pg.evaluate(js):
                return
        except Exception:
            pass
        pg.wait_for_timeout(100)


def champs(v, chemin=''):
    out = set()
    if isinstance(v, dict):
        for k, x in v.items():
            # clés libres (noms d'exercices) : seul le champ qui les porte compte
            if chemin == 'lastWeights':
                continue
            p = chemin + '.' + k if chemin else k
            out.add(p); out |= champs(x, p)
    elif isinstance(v, list):
        for x in v:
            out |= champs(x, chemin + '[]')
    return out


with sync_playwright() as p:
    br = p.chromium.launch()
    base = (REPO / 'index.html').as_uri()
    ctx, pg, errs = newpage(br, seed=False)
    pg.on('dialog', lambda d: d.accept())
    # Le catalogue d'abord, sur une page à part : le carnet d'essai est ensuite posé avant le démarrage de l'app (le
    # poser puis recharger laissait parfois l'ancien carnet le recouvrir, sur une machine chargée).
    c2, p2, _ = newpage(br, seed=False); p2.goto(base); p2.wait_for_timeout(600)
    ids = p2.evaluate("""() => { const vus = {}; Object.values(CATALOGUE_BY_ID).forEach(c => {
        const k = exMode(c.name) + (isCardioName(c.name) ? '+cardio' : ''); if (!(k in vus)) vus[k] = c.id; }); return vus; }""")
    c2.close()
    carnet = {k: copy.deepcopy(v) for k, v in DATA.items() if k not in ('history', 'weights', 'lastWeights')}
    carnet.update(history=[], weights=[], lastWeights={})
    carnet['programs'] = [{'id': 'pf', 'name': 'Format', 'kind': 'program', 'status': 'active', 'nextKey': 'A', 'createdAt': '2026-12-01T10:00:00.000Z',
                           'sessions': [{'key': 'A', 'name': 'A', 'exercises': [{'exId': i, 'sets': 1} for i in ids.values()]}]}]
    pg.add_init_script("if(!sessionStorage.getItem('carnet')){localStorage.setItem('h49_state',%s);sessionStorage.setItem('carnet','1')}" % json.dumps(json.dumps(carnet)))
    pg.goto(base)
    attendre(pg, "typeof state !== 'undefined' && state && getProgram('pf')"); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression'); document.getElementById('new-weight').value='70'; addWeight()")
    pg.evaluate("switchTab('seance')")
    attendre(pg, "document.querySelectorAll('#exercises-list .set-row').length > 0"); pg.wait_for_timeout(300)
    pg.evaluate("""() => document.querySelectorAll('#exercises-list .set-row').forEach(row => {
        const m = exMode(row.closest('.exercise-item').dataset.ex), w = row.querySelector('.weight-input'), r = row.querySelector('.reps-input');
        if (m === 'weight') { w.value = '20'; r.value = '8'; }
        else if (m === 'bw') { w.value = '+5'; r.value = '8'; }
        else if (m === 'reps') { r.value = '8'; }
        else if (m === 'time') { w.value = '0:30'; }
        else { w.value = '10:00'; r.value = '2'; }
        row.classList.add('done'); })""")
    pg.evaluate("document.getElementById('workout-form').requestSubmit()")
    attendre(pg, "state.history.length === 1 && getProgram('pf')"); pg.wait_for_timeout(600)
    pg.evaluate("editProgram('pf'); programDraft.id = null; programDraft.name = 'Copie'; saveProgramDraft()"); pg.wait_for_timeout(300)
    st = json.loads(pg.evaluate("localStorage.getItem('h49_state')"))
    saisies = sum(len(e['sets']) for h in st['history'] for e in h['exercises'])
    ok('séance, pesée et programme créés', len(st['history']) == 1 and saisies == len(ids) and st['weights'] and len(st['programs']) == 2,
       (len(st['history']), saisies, ids, len(st['programs'])))
    fmt = pg.evaluate("DATA_SCHEMA")
    ok('chaque écriture note le format', st.get('schema') == fmt, st.get('schema'))
    vus, attendus = champs(st), set(CHAMPS.get(fmt, []))
    ok(f'champs du format {fmt} : aucun nouveau (sinon augmenter DATA_SCHEMA)', vus <= attendus,
       'nouveaux : ' + json.dumps(sorted(vus - attendus)))
    if '--liste' in sys.argv:
        print(json.dumps(sorted(vus)))

    r = pg.evaluate("""() => [isNewerData({ writtenBy: '9.9.9', schema: DATA_SCHEMA }), isNewerData({ writtenBy: '1.0.0', schema: DATA_SCHEMA + 1 }),
        isNewerData({ writtenBy: '9.9.9' }), isNewerData({ writtenBy: '1.0.0' }), isNewerData({})]""")
    ok('même format, version plus haute : accepté ; format plus récent : refusé ; sans format : règle de la version',
       r == [False, True, True, False, False], r)
    recent = dict(st, writtenBy='9.9.9')
    importe = pg.evaluate("async (t) => await importData({ target: { files: [new File([t], 'c.json', { type: 'application/json' })], value: '' } })", json.dumps(recent))
    ok('sauvegarde d’une version plus haute, même format : restaurée', importe is True, importe)
    avant = pg.evaluate("localStorage.getItem('h49_state')")
    importe = pg.evaluate("async (t) => await importData({ target: { files: [new File([t], 'c.json', { type: 'application/json' })], value: '' } })", json.dumps(dict(st, schema=99)))
    ok('format plus récent : refusée, rien de modifié', importe is not True and pg.evaluate("localStorage.getItem('h49_state')") == avant, importe)
    errs = [e for e in errs if 'manifest.json' not in e and 'ERR_FAILED' not in e]   # page ouverte en file://
    ok('aucune erreur JavaScript', not errs, errs)
    br.close()

print(f'\n{sum(res)}/{len(res)}')
sys.exit(0 if all(res) else 1)
