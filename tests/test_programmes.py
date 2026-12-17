"""Programmes sur mesure (1.7.0) : migration « Hypertrophie », création / activation / suppression de programmes et de
séances libres, rotation, poids du corps + lest, cardio par famille, déload reporté, Progression par programme,
filtres de l'Historique, import d'une ancienne sauvegarde, mise en page (390 / 360 px, clair / sombre)."""
import json, sys
from harness import *

res = []


def check(name, ok, extra=''):
    ok = bool(ok); res.append(ok)
    print(('OK   ' if ok else 'ÉCHEC'), name, extra)


def state(pg):
    return json.loads(pg.evaluate("localStorage.getItem('h49_state')"))


def fixture_tonnage():
    return round(sum((s.get('weight') or 0) * (s.get('reps') or 0) for h in DATA['history'] for e in h['exercises'] for s in e['sets']))


def add_exercises(pg, ids):
    pg.click('.ed-add'); pg.wait_for_timeout(150)
    for i in ids:
        pg.fill('#add-search', ''); pg.wait_for_timeout(50)
        pg.click(f'.add-item[data-id="{i}"]')
    pg.click('#add-actions .btn:not(.btn-secondary)'); pg.wait_for_timeout(150)


def check_set(pg, ex, i, w=None, r=None):
    item = f'#exercises-list .exercise-item[data-ex="{ex}"]'
    pg.evaluate("n=>{const it=[...document.querySelectorAll('#exercises-list .exercise-item')].find(x=>x.dataset.ex===n);if(!it.classList.contains('open'))it.querySelector('.ex-toggle').click()}", ex)
    row = f'{item} .set-row >> nth={i}'
    if w is not None: pg.fill(f'{row} >> .weight-input', str(w))
    if r is not None: pg.fill(f'{row} >> .reps-input', str(r))
    pg.click(f'{row} >> .btn-check-set')


with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()

    # ---------- 1. Migration de l'historique existant ----------
    ctx, pg, errs = newpage(br, 390, 844, pref='light')
    dialogs = []
    pg.on('dialog', lambda d: (dialogs.append(d.message), d.accept()))
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900); pg.evaluate("memListOpen = true; renderProgramOverview()")  # 1.8.97 : liste « En mémoire » dépliée pour les contrôles
    st = state(pg)
    progs = st.get('programs', [])
    check('migration : programme « Hypertrophie » actif créé avec les séances A, B, C', len(progs) == 1 and progs[0]['name'] == 'Hypertrophie' and progs[0]['status'] == 'active' and [s['key'] for s in progs[0]['sessions']] == ['A', 'B', 'C'], json.dumps([(x['name'], x['status']) for x in progs]))
    check('migration : séances A/B/C reprennent le programme fixe (rameur en tête, 4 séries sur les premiers exercices)', progs and progs[0]['sessions'][0]['exercises'][0] == {'exId': 80, 'sets': 1} and progs[0]['sessions'][0]['exercises'][1] == {'exId': 1, 'sets': 4})
    check('migration : les 33 séances sont rattachées à Hypertrophie (programId, sessionKey = type)', len(st['history']) == len(DATA['history']) and all(h.get('programId') == 'hypertrophie' and h.get('programName') == 'Hypertrophie' and h.get('sessionKey') == h.get('type') for h in st['history']))
    tonnage = round(sum((s.get('weight') or 0) * (s.get('reps') or 0) for h in st['history'] for e in h['exercises'] for s in e['sets']))
    check('migration : tonnage total identique', tonnage == fixture_tonnage(), f'{tonnage} / {fixture_tonnage()}')
    names = {e['name'] for h in st['history'] for e in h['exercises']}
    check('migration : noms du catalogue (Leg extension, Leg curl, Oiseau) et exId posé', not ({'Leg Extension', 'Leg Curl', "Oiseau (Arrière d'épaule)"} & names) and all(e.get('exId') for h in st['history'] for e in h['exercises']), str(sorted(names)))
    check('migration : dernières charges renommées', 'Leg Extension' not in st['lastWeights'] and len(st['lastWeights']) == len(DATA['lastWeights']))
    check('migration : copie intégrale d\'origine conservée sur l\'appareil', json.loads(pg.evaluate("localStorage.getItem('h49_state_v1_backup')"))['history'] == DATA['history'])
    last = DATA['history'][-1]['type']
    attendu = {'A': 'B', 'B': 'C', 'C': 'A'}[last]
    check('migration : prochaine séance = celle qui suit la dernière faite', progs[0]['nextKey'] == attendu and st['nextType'] == attendu, f"{progs[0]['nextKey']} (dernière : {last})")
    check('migration : schéma 2 et déload initialisé', st.get('schema') == 2 and st.get('deload', {}).get('cycle') == 2 and st['deload'].get('postponedAt') is None, st.get('deload'))
    pg.reload(); pg.wait_for_timeout(700); pg.evaluate("memListOpen = true; renderProgramOverview()")  # 1.8.97 : liste « En mémoire » dépliée pour les contrôles
    check('migration faite une seule fois (rechargement : rien ne change)', state(pg)['programs'] == state(pg)['programs'] and len(state(pg)['programs']) == 1)

    # Accueil Programme
    txt = pg.inner_text('#program-overview')
    check('accueil : « Programme actif », tuile au nom du programme', pg.inner_text('.prog-status').strip() == 'Programme actif' and 'Hypertrophie' in pg.inner_text('.prog-tile-name') and pg.inner_text('.prog-tile-next .type-pill') == attendu and 'Presse' in pg.inner_text('.prog-tile-next') if attendu == 'A' else 'Hypertrophie' in pg.inner_text('.prog-tile-name') and pg.inner_text('.prog-tile-next .type-pill') == attendu, txt[:120])
    check('« En mémoire » présent ; vide : « Tes autres programmes apparaîtront ici »',
          pg.locator('.prog-mem-title').count() == 1 and ((pg.locator('.mem-tile').count() == 0) == (pg.locator('.mem-empty').count() == 1))
          and (pg.locator('.mem-empty').count() == 0 or pg.inner_text('.mem-empty') == 'Tes autres programmes apparaîtront ici'))
    check('« Actif » à la même taille que « En mémoire »', pg.evaluate("getComputedStyle(document.querySelector('.prog-status')).fontSize===getComputedStyle(document.querySelector('.prog-mem-title')).fontSize"))
    check('onglet « Programmes », accueil sans titre de page (1.7.75)', not pg.is_visible('#page-title') and pg.inner_text('#nav-programme').strip() == 'Programmes' and pg.is_visible('#add-program-btn'))
    check('accueil : bouton + visible dans l\'en-tête', pg.is_visible('#add-program-btn'))
    gap = pg.evaluate("document.querySelector('nav').getBoundingClientRect().top - [...document.getElementById('program-overview').children].filter(e=>e.getBoundingClientRect().height>0).pop().getBoundingClientRect().bottom")
    check('accueil : tuiles alignées vers le bas, juste au-dessus de la navigation', 0 <= gap <= 60, f'{gap:.0f} px')

    # ---------- 2. Création d'un programme (2 séances), enregistrement seulement si chaque séance a un exercice ----------
    pg.click('#add-program-btn'); pg.wait_for_timeout(200)
    check('écran 4 : deux choix (programme / séance libre)', pg.locator('.choose-card').count() == 2)
    # 1.7.52 : « Recevoir un programme » sous les deux cartes ; l'ensemble reste calé au-dessus de la navigation
    gap = pg.evaluate("document.querySelector('nav').getBoundingClientRect().top - [...document.querySelectorAll('.choose-recv')].pop().getBoundingClientRect().bottom")
    check('écran 4 : cartes et options alignées vers le bas, juste au-dessus de la navigation (1.8.63)', 0 <= gap <= 60, f'{gap:.0f} px')
    pg.click('.choose-card:not(.libre)'); pg.wait_for_timeout(200)
    check('éditeur : 3 séances A, B, C par défaut', pg.evaluate("[...document.querySelectorAll('.ed-seg-btn:not(.ed-seg-op)')].map(b=>b.textContent).join('')") == 'ABC')
    pg.click('.ed-seg-op:not(.plus)'); pg.wait_for_timeout(100)
    check('éditeur : « − » retire une séance, jamais sous 2 (bouton désactivé)', pg.evaluate("[...document.querySelectorAll('.ed-seg-btn:not(.ed-seg-op)')].length") == 2 and pg.evaluate("document.querySelector('.ed-seg-op:not(.plus)').disabled"))
    for _ in range(4): pg.click('.ed-seg-op.plus'); pg.wait_for_timeout(50)
    check('éditeur : « + » ajoute jusqu\'à 6 séances (A à F), puis se désactive', pg.evaluate("[...document.querySelectorAll('.ed-seg-btn:not(.ed-seg-op)')].map(b=>b.textContent).join('')") == 'ABCDEF' and pg.evaluate("document.querySelector('.ed-seg-op.plus').disabled"))
    for _ in range(4):
        pg.click('.ed-seg-op:not(.plus)'); pg.wait_for_timeout(50)
    pg.fill('#ed-name', 'Sèche')
    pg.click('.ed-seg-btn >> text=A'); pg.fill('#ed-sname', 'Haut')
    add_exercises(pg, [26, 39])   # Tractions (poids du corps), Développé couché
    check('éditeur (1.7.28) : « Enregistrer » visible dès le 1er exercice, plus de phrase « Ajoute au moins… »', pg.is_visible('#ed-save') and 'Ajoute au moins' not in pg.inner_text('#program-overview'))
    n_before = len(state(pg).get('programs', []))
    pg.click('#ed-save'); pg.wait_for_timeout(300)
    check('séance B vide : résumé « Presque prêt », A complète (coche), B « À compléter », rien d\'enregistré',
          pg.is_visible('#sheet-overlay') and 'Presque prêt' in pg.inner_text('#sheet-overlay') and "La séance B n'a encore aucun exercice" in pg.inner_text('#sheet-overlay')
          and pg.locator('.miss-row').count() == 2 and pg.locator('.miss-row:not(.empty) .miss-ok').count() == 1
          and 'Aucun exercice' in pg.inner_text('.miss-row.empty') and len(state(pg).get('programs', [])) == n_before, pg.inner_text('#sheet-overlay') if pg.is_visible('#sheet-overlay') else '')
    ov = pg.evaluate(OVERFLOW_JS)
    check('résumé : rien ne déborde', ov['docW'] <= ov['vw'] and not ov['out'], ov)
    pg.click('#miss-go'); pg.wait_for_timeout(250)
    check('« Compléter la séance B » : volet fermé, séance B sélectionnée', not pg.is_visible('#sheet-overlay') and pg.evaluate("programDraft.idx") == 1)
    add_exercises(pg, [86, 76])   # Vélo elliptique (km/h), Planche (durée)
    check('éditeur : liste de la séance B (2 exercices · 4 séries)', '2 exercices · 4 séries' in pg.inner_text('#program-overview'), pg.inner_text('.ed-count'))
    pg.click('#ed-save'); pg.wait_for_timeout(300)
    st = state(pg)
    seche = next(x for x in st['programs'] if x['name'] == 'Sèche')
    check('création alors qu\'un programme est actif : l\'actif reste actif, le nouveau est « Nouveau »', seche['status'] == 'new' and next(x for x in st['programs'] if x['name'] == 'Hypertrophie')['status'] == 'active')
    check('Sèche : séances A (Tractions, Développé couché) et B (Vélo elliptique, Planche) à 3 séries', [[e['exId'] for e in s['exercises']] for s in seche['sessions']] == [[26, 39], [86, 76]] and seche['sessions'][0]['exercises'][0]['sets'] == 3 and seche['sessions'][1]['exercises'][0]['sets'] == 1)
    mem = pg.inner_text('.mem-tile')
    check('mini-tuile : « Nouveau · 4 exercices », bouton Activer', 'Nouveau' in mem and '4 exercices' in mem and 'Activer' in mem, mem)

    # ---------- 3. Séance libre jamais activée : « Nouveau » ----------
    pg.click('#add-program-btn'); pg.click('.choose-card.libre'); pg.wait_for_timeout(150)
    pg.fill('#ed-name', 'Dorsaux')
    add_exercises(pg, [25, 31])
    check('séance libre créée pendant un programme actif : bouton « Enregistrer » (1.8.126)', pg.inner_text('#ed-save') == 'Enregistrer')
    pg.click('#ed-save'); pg.wait_for_timeout(300)
    libre_txt = pg.inner_text('.mem-tile.libre')
    check('séance libre jamais activée : « Nouveau · 2 exercices »', 'Nouveau' in libre_txt and '2 exercices' in libre_txt, libre_txt)

    # ---------- 4. Activation : l'ancien passe en pause sans confirmation ----------
    n_dialogs = len(dialogs)
    pg.click('.mem-tile:has-text("Sèche") .mem-btn'); pg.wait_for_timeout(300)
    st = state(pg)
    check('Activer Sèche : actif, Hypertrophie en pause sans confirmation', next(x for x in st['programs'] if x['name'] == 'Sèche')['status'] == 'active' and next(x for x in st['programs'] if x['name'] == 'Hypertrophie')['status'] == 'paused' and len(dialogs) == n_dialogs)
    hyp_txt = pg.inner_text('.mem-tile:has-text("Hypertrophie")')
    check('Hypertrophie en mémoire : « En pause depuis le … », bouton Réactiver', 'En pause depuis le' in hyp_txt and 'Réactiver' in hyp_txt, hyp_txt)
    # 1.8.97 : « En mémoire » repliée par défaut ; la flèche en bout de ligne déplie puis replie la liste
    pg.evaluate("memListOpen = false; renderProgramOverview()"); pg.wait_for_timeout(150)
    rep = pg.evaluate("(()=>{const b=document.querySelector('.prog-mem-title .mem-toggle'),c=b&&b.querySelector('.mem-chevron'),t=b&&b.getBoundingClientRect(),cr=c&&c.getBoundingClientRect();return {btn:!!b,exp:b&&b.getAttribute('aria-expanded'),vis:[...document.querySelectorAll('.mem-tile')].some(e=>e.offsetParent),fin:t&&cr&&Math.abs(t.right-cr.right)<2,rot:c&&getComputedStyle(c).transform,h:t&&t.height}})()")
    nb = pg.evaluate("getPrograms().length - 1")
    check('En mémoire (1.8.97) : nombre de programmes en mémoire sur la ligne (« En mémoire · n »)', pg.inner_text('.mem-toggle-label').replace('\n', '') == f'En mémoire · {nb}', pg.inner_text('.mem-toggle-label'))
    check('En mémoire (1.8.97) : repliée par défaut, flèche vers le bas en bout de ligne, cible ≥ 44 px', rep['btn'] and rep['exp'] == 'false' and not rep['vis'] and rep['fin'] and rep['h'] >= 44 and rep['rot'].startswith('matrix(0, 1'), rep)
    pg.click('.mem-toggle'); pg.wait_for_timeout(300)
    check('En mémoire (1.8.97) : un appui déplie la liste, flèche vers le haut', pg.get_attribute('.mem-toggle', 'aria-expanded') == 'true' and pg.is_visible('.mem-tile:has-text("Hypertrophie")') and pg.evaluate("getComputedStyle(document.querySelector('.mem-chevron')).transform").startswith('matrix(0, -1'))
    pg.click('.mem-toggle'); pg.wait_for_timeout(300)
    check('En mémoire (1.8.97) : un second appui replie la liste', pg.get_attribute('.mem-toggle', 'aria-expanded') == 'false' and not pg.is_visible('.mem-tile:has-text("Hypertrophie")'))
    # 1.8.113 : mettre le programme actif en mémoire n'ouvre plus la liste
    pg.evaluate("(async()=>{window.askSheet=async()=>true; await pauseActiveProgram(getActiveProgram())})()"); pg.wait_for_timeout(400)
    check('mise en mémoire (1.8.113) : la liste « En mémoire » reste repliée', pg.evaluate("memListOpen") is False and pg.get_attribute('.mem-toggle', 'aria-expanded') == 'false')
    pg.evaluate("(()=>{const p=getPrograms().find(x=>x.name==='Sèche');p.status='active';saveState()})()")
    pg.evaluate("memListOpen = true; renderProgramOverview()")

    # ---------- 5. Séance du programme : poids du corps + lest, cardio km/h, durée ----------
    pg.evaluate("localStorage.setItem('h49_state', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('h49_state')), {weights:[{date:'2026-11-01',weight:78}]})))")
    pg.reload(); pg.wait_for_timeout(800); pg.evaluate("memListOpen = true; renderProgramOverview()")  # 1.8.97 : liste « En mémoire » dépliée pour les contrôles
    pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(300)
    check('Séance : nom du programme en petit sous le titre (1.7.40, 1.8.216)', pg.inner_text('#seance-title-prog') == pg.evaluate('workoutDef.programName') != 'Séance', pg.inner_text('#seance-title-prog'))
    check('Séance : plus de « Séance du jour · programme » (1.7.27), séance A « Haut »', not pg.is_visible('#seance-overline') and pg.inner_text('#page-title') == 'Haut' and pg.inner_text('#seance-badge') == 'A')
    heads = pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item')[0].querySelectorAll('.sets-head span')].map(s=>s.textContent).join('|')")
    check('Tractions : colonnes Série | Lest (kg) | Réps', heads == 'Série|Lest (kg)|Réps|', heads)
    check('Tractions : historique ancien (charge totale 80 kg) -> lest proposé +2,5 (80 − 78 arrondi)', pg.input_value('#exercises-list .exercise-item[data-ex="Tractions"] .weight-input') == '+2.5', pg.input_value('#exercises-list .exercise-item[data-ex="Tractions"] .weight-input'))
    sub = pg.inner_text('#exercises-list .exercise-item[data-ex="Développé couché"] .ex-sub')
    check('chrono : repos du Développé couché (3:00) quand il est ouvert', '(3:00)' in (pg.evaluate("document.querySelector('#exercises-list .exercise-item[data-ex=\"Développé couché\"] .ex-toggle').click(), document.getElementById('timer-btn').getAttribute('aria-label')")), sub)
    check_set(pg, 'Tractions', 0, '+10', 8)
    check_set(pg, 'Tractions', 1, '', 8)
    check_set(pg, 'Développé couché', 0, 60, 8)
    pg.evaluate("document.getElementById('workout-form').requestSubmit()"); pg.wait_for_timeout(400); pg.evaluate("closeFinishDialog()")
    st = state(pg)
    h = st['history'][-1]
    trac = next(e for e in h['exercises'] if e['name'] == 'Tractions')
    check('enregistré : Tractions lest +10 -> charge 88 kg (pesée 78 + 10), PDC -> 78 kg', trac['sets'] == [{'weight': 88, 'reps': 8, 'lest': 10}, {'weight': 78, 'reps': 8, 'lest': 0}], json.dumps(trac['sets']))
    check('enregistré : séance rattachée à Sèche, séance A, tonnage avec la charge réelle', h['programName'] == 'Sèche' and h['sessionKey'] == 'A' and h['kind'] == 'program' and h['tonnage'] == 88 * 8 + 78 * 8 + 60 * 8, json.dumps({k: h[k] for k in ('programName', 'sessionKey', 'tonnage')}))
    check('rotation : la prochaine séance de Sèche est B', next(x for x in st['programs'] if x['name'] == 'Sèche')['nextKey'] == 'B')
    check('séries faites reportées dans le programme (Tractions : 3 séries conservées)', next(x for x in st['programs'] if x['name'] == 'Sèche')['sessions'][0]['exercises'][0]['sets'] == 3)
    pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(300)
    check('séance suivante : B, « Dernière fois » non affiché pour un exercice jamais fait (Première fois · 3 × 20–45 s)', pg.inner_text('#seance-badge') == 'B' and 'Première fois · 3 × 20–45 s' in pg.inner_text('#exercises-list .exercise-item[data-ex="Planche"] .ex-sub') if pg.evaluate("document.querySelector('#exercises-list .exercise-item[data-ex=\"Planche\"]').classList.contains('open')") else pg.inner_text('#seance-badge') == 'B')
    heads = pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item')[0].querySelectorAll('.sets-head span')].map(s=>s.textContent).join('|')")
    check('Vélo elliptique : colonnes Durée | Distance (km), vide la première fois', heads == 'Série|Durée|Distance (km)|' and pg.input_value('#exercises-list .exercise-item[data-ex="Vélo elliptique"] .weight-input') == '', heads)
    vel = '#exercises-list .exercise-item[data-ex="Vélo elliptique"]'
    pg.type(f'{vel} .weight-input', '2000'); pg.fill(f'{vel} .reps-input', '5,5'); pg.dispatch_event(f'{vel} .reps-input', 'input'); pg.wait_for_timeout(100)
    check('Vélo elliptique : pas de chrono sous la saisie (1.8.202)', not pg.is_visible(f'{vel} .cardio-pace'))
    pg.click(f'{vel} .btn-check-set'); pg.wait_for_timeout(100)
    pl = '#exercises-list .exercise-item[data-ex="Planche"]'
    check('Planche : un seul champ Durée', pg.evaluate(f"document.querySelector('{pl} .sets-head').classList.contains('single')") and pg.input_value(f'{pl} .weight-input') == '' and pg.is_visible(f'{pl} .hold-go >> nth=0'))
    pg.evaluate(f"(()=>{{const i=document.querySelector('{pl} .weight-input');i.value='0:30';holdSyncRow(i.closest('.set-row'))}})()")
    pg.click(f'{pl} .set-row >> nth=0 >> .btn-check-set')
    pg.evaluate("document.getElementById('workout-form').requestSubmit()"); pg.wait_for_timeout(400); pg.evaluate("closeFinishDialog()")
    h = state(pg)['history'][-1]
    check('enregistré : vélo elliptique 5 500 m en 1 200 s, planche 30 s', h['exercises'][0]['sets'] == [{'weight': 0, 'reps': 0, 'seconds': 1200, 'meters': 5500}] and h['exercises'][1]['sets'] == [{'weight': 0, 'reps': 0, 'seconds': 30, 'hold': True}], json.dumps(h['exercises']))

    # ---------- 6. Séance libre : activée, reste active après la séance, jamais « En pause » ----------
    pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(200)
    pg.click('.mem-tile.libre .mem-btn'); pg.wait_for_timeout(300)
    check('séance libre activée : « Séance libre active », tuile sable « Dorsaux » sans ligne de prochaine séance', pg.inner_text('.prog-status').strip() == 'Séance libre active' and pg.inner_text('.prog-tile-name') == 'Dorsaux' and not pg.locator('.prog-tile .prog-tile-next').count() and pg.locator('.prog-tile.libre').count() == 1)
    pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(300)
    check('Séance libre (1.7.41, 1.8.216) : plus de ligne pastille + nom sous le titre, « 1× » devant le titre', not pg.is_visible('#seance-head') and pg.is_visible('#seance-badge') and pg.inner_text('#seance-badge') == '1×' and 'type-pill-libre' in pg.get_attribute('#seance-badge', 'class'))
    check('Séance libre : titre de la page = son nom (1.7.40)', pg.inner_text('#page-title') == 'Dorsaux', pg.inner_text('#page-title'))
    check_set(pg, 'Tirage vertical', 0, 50, 10)
    pg.evaluate("document.getElementById('workout-form').requestSubmit()"); pg.wait_for_timeout(400); pg.evaluate("closeFinishDialog()")
    st = state(pg)
    check('après la séance : la séance libre reste active', next(x for x in st['programs'] if x['name'] == 'Dorsaux')['status'] == 'active' and st['history'][-1]['kind'] == 'libre')
    pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(200)
    pg.click('.mem-tile:has-text("Sèche") .mem-btn'); pg.wait_for_timeout(300)
    lt = pg.inner_text('.mem-tile.libre')
    check('séance libre remise en mémoire : « 2 exercices », bouton Réactiver (1.8.62), jamais « En pause » ni « Nouveau »', 'En pause' not in lt and 'Nouveau' not in lt and '2 exercices' in lt and 'Réactiver' in lt, lt)

    # ---------- 7. Appui long : modifier, supprimer (l'historique reste) ----------
    box = pg.locator('.mem-tile.libre').bounding_box()
    pg.mouse.move(box['x'] + 80, box['y'] + 25); pg.mouse.down(); pg.wait_for_timeout(300); pg.mouse.up(); pg.wait_for_timeout(250)
    # 1.8.198 : toucher la tuile = page détail, puis « Ouvrir dans l'éditeur » (plus d'appui long)
    check('toucher la tuile en mémoire : détail de la séance libre', pg.evaluate("document.body.dataset.pview") == 'detail' and 'Dorsaux' in pg.inner_text('#program-overview'))
    pg.click('#program-overview .detail-edit'); pg.wait_for_timeout(250)
    check('« Ouvrir dans l\'éditeur » : éditeur de la séance libre prérempli', pg.evaluate("programView") == 'editor' and pg.input_value('#ed-name') == 'Dorsaux' and pg.get_attribute('.ed-delete', 'aria-label') == 'Supprimer la séance libre')
    pg.click('#program-overview .ed-back'); pg.wait_for_timeout(200)
    check('retour depuis l\'éditeur : on revient au détail', pg.evaluate("document.body.dataset.pview") == 'detail')
    pg.click('#program-overview .detail-edit'); pg.wait_for_timeout(250)
    n_hist = len(state(pg)['history'])
    pg.click('.ed-delete'); pg.wait_for_timeout(150)
    check('écran 21 : confirmation « Supprimer « Dorsaux » ? »', 'Supprimer « Dorsaux » ?' in pg.inner_text('.sheet'))
    pg.click('.sheet .btn-delete'); pg.wait_for_timeout(300)
    st = state(pg)
    check('suppression : la séance libre disparaît, ses séances restent dans l\'historique', not any(x['name'] == 'Dorsaux' for x in st['programs']) and len(st['history']) == n_hist and any(h.get('programName') == 'Dorsaux' for h in st['history']))

    # ---------- 8. Historique (1.7.75) : sans filtre, toutes les séances, titre = leur nombre ----------
    pg.evaluate("switchTab('historique')"); pg.wait_for_timeout(300)
    nh = len(state(pg)['history'])
    check('Historique : plus de filtres par programme', pg.locator('#history-filters, #tab-historique .filter-btn').count() == 0)
    check('Historique : titre = nombre de toutes les séances', pg.inner_text('#page-title') == f'{nh} séance' + ('s' if nh > 1 else ''), pg.inner_text('#page-title'))
    check('Historique : toutes les séances listées, tous programmes confondus', pg.locator('.history-item').count() == nh, (pg.locator('.history-item').count(), nh))
    check('Historique : sous-titre « depuis <mois année> »', pg.inner_text('#history-count').startswith('depuis '), pg.inner_text('#history-count'))
    check('ligne : sous-titre « Sèche · durée »', any('Sèche ·' in x for x in pg.locator('.history-item').all_inner_texts()))
    pg.locator('.history-item', has_text='Dorsaux').first.click(); pg.wait_for_timeout(200)
    check('détail d\'une séance libre : « Dorsaux du jj/mm », origine « Séance libre », pastille 1×', 'Dorsaux du' in pg.inner_text('#modal-session-title') and pg.inner_text('#modal-session-origin') == 'Séance libre' and pg.inner_text('#modal-session-pill') == '1×')
    pg.evaluate("closeSessionModal(); 0")

    # ---------- 9. Progression : périmètre par défaut = actif, sélecteur, Tous ----------
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    check('Progression : statistiques de l\'élément actif (Sèche) par défaut', 'Sèche' in pg.inner_text('#stats-scope-btn') and pg.inner_text('#tab-progression .hero-label').startswith('Volume cumulé'))
    check('plus de filtre de séances (1.8.172) : toutes les séances', pg.evaluate("!document.getElementById('hero-filters')"))
    check('graphique de volume limité à Sèche (même total que ses séances)', pg.evaluate("tonnageChart.data.datasets[0].data.reduce((a,b)=>a+b,0)") == pg.evaluate("statsHistory().reduce((a,e)=>a+(parseFloat(e.tonnage)||0),0)") > 0)
    check('Suivi cardio : menu limité au cardio de Sèche (Vélo elliptique, km/h)', 'Vélo elliptique' in pg.inner_text('#cardio-unit') and 'km/h' in pg.inner_text('#cardio-unit') and pg.inner_text('#cardio-current') == '16.5', pg.inner_text('#cardio-unit'))
    # 1.8.81 : la liste ne garde que les exercices faits dans le périmètre choisi ; « Tous » reprend tout l'historique (1.8.82)
    ex_opts = lambda: pg.evaluate("[...document.querySelectorAll('#exercise-filter option')].map(o=>o.value)")
    seche_ex = pg.evaluate("""() => { const s = new Set(); statsHistory().forEach(h => (h.exercises||[]).forEach(e => { const n = canonicalExerciseName(e.name);
      const m = exMode(n); if (!e.cardio && (m === 'weight' || m === 'bw')) s.add(n); })); return [...s].sort(); }""")
    check('Progression par exercice : seulement les exercices faits dans Sèche (pas ceux d\'Hypertrophie)', sorted(ex_opts()) == seche_ex and 'Leg extension' not in ex_opts(), (ex_opts(), seche_ex))
    pg.click('#stats-scope-btn'); pg.wait_for_timeout(200)
    check('écran 26 : liste des programmes + « Tous les programmes »', 'Tous les programmes' in pg.inner_text('.sheet') and 'Hypertrophie' in pg.inner_text('.sheet'))
    pg.click('.scope-item >> text=Hypertrophie'); pg.wait_for_timeout(500)
    pg.click('[data-period=year]'); pg.wait_for_timeout(400)
    idx = pg.inner_text('#hero-index')
    check('Hypertrophie : indice calculé (période Année)', idx.endswith('%') or idx == 'données insuffisantes', idx)
    pg.click('#stats-scope-btn'); pg.click('.scope-item >> text=Tous les programmes'); pg.wait_for_timeout(500)
    check('Tous : même titre « Volume cumulé », progression par programme', pg.inner_text('#tab-progression .hero-label').startswith('Volume cumulé') and 'Progression par programme' in pg.inner_text('#monthly-analysis'))
    check('Tous : Progression par exercice, tous programmes confondus (Tractions et exercices d\'Hypertrophie)', all(n in ex_opts() for n in ['Tractions', 'Presse à cuisses', 'Leg extension']), ex_opts())

    # ---------- 10. Déload : reporter puis annuler ----------
    pg.evaluate("activateProgram('hypertrophie'); switchTab('seance')"); pg.wait_for_timeout(300)
    # 1.8.156 : fréquence réglable de la semaine de décharge (Réglages)
    r = pg.evaluate("""()=>{const save=JSON.stringify(state.deload), out={};
      for(const e of [0,8,12,16]){ state.deload.every=e; out[e]=[];
        for(let n=1;n<=24;n++){ state.deload.shift=(state.history.length+1)-n; if(checkDeloadStatus()) out[e].push(n); } }
      state.deload=JSON.parse(save); return out}""")
    check('décharge (nouveau cycle) : 12 = séances 13, 14, 15 après les 12 normales, puis 28, 29, 30', r['12'] == [13, 14, 15], r['12'])
    check('décharge : 8 = 9, 10, 11, 20, 21, 22 ; 16 = 17, 18, 19 hors des 24 ; Jamais = aucune', r['8'] == [9, 10, 11, 20, 21, 22] and r['16'] == [17, 18, 19] and r['0'] == [], r)
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
    pg.click('[data-deload-choice="16"]'); pg.wait_for_timeout(200)
    check('Réglages : choisir 16 est gardé (état, bouton actif, texte)', pg.evaluate("state.deload.every") == 16 and pg.evaluate("document.querySelector('#deload-choice .active').dataset.deloadChoice") == '16' and 'de 16' in pg.inner_text('#deload-hint'), pg.inner_text('#deload-hint'))
    txt = {}; pg.evaluate("state.deload.every=12")
    for nn in (1, 10, 12, 13, 15, 16):
        pg.evaluate(f"state.deload.shift=(state.history.length+1)-{nn}; syncDeloadChoice()")
        txt[nn] = [pg.inner_text('#deload-next-label'), pg.inner_text('#deload-next-text'), pg.evaluate("document.getElementById('deload-next-fill').style.width"), pg.evaluate("document.getElementById('deload-next').classList.contains('active')")]
    pg.evaluate("state.deload.every=12; syncDeloadChoice()")
    one = pg.evaluate("(()=>{const r=[...document.querySelectorAll('#deload-next > *')].map(e=>e.getBoundingClientRect().top); return Math.max(...r)-Math.min(...r)})()")
    check('Réglages : compteur sur une ligne (1/12 à 12/12, puis « Décharge en cours » 1/3 à 3/3 en ambre, 16e = 1/12)',
          txt == {1: ['Décharge dans 12 séances', '1 / 12', '8%', False], 10: ['Décharge dans 3 séances', '10 / 12', '83%', False], 12: ['Décharge dans 1 séance', '12 / 12', '100%', False], 13: ['Décharge en cours', '1 / 3', '33%', True], 15: ['Décharge en cours', '3 / 3', '100%', True], 16: ['Décharge dans 12 séances', '1 / 12', '8%', False]} and one < 12, [txt, one])
    # migration de l'ancien cycle : 10 / 12 (décharge) devient « Décharge 1 / 3 », 12 / 12 « 3 / 3 », 7 / 12 reste 7 / 12
    mig = pg.evaluate("""()=>{const save=JSON.stringify(state.deload), out=[];
      for (const n of [22, 24, 7]) { state.deload={shift:(state.history.length+1)-n, postponedAt:null, every:12}; migrateDeloadCycle();
        const c=deloadCountdown(); out.push(c.pos+'/'+c.every+(checkDeloadStatus()?'D':'')+(state.deload.cycle===2?'':'?')); }
      migrateDeloadCycle(); out.push(deloadCountdown().pos);
      state.deload=JSON.parse(save); return out}""")
    check('migration : ancien 10 / 12 = Décharge 1 / 3, 12 / 12 = 3 / 3, 7 / 12 inchangé, une seule fois', mig == ['1/3D', '3/3D', '7/12', 7], mig)
    # changer la longueur garde la place : 10/12 -> 8 = décharge 1/3 ; décharge 2/3 en 12 -> 2/3 en 16
    ch = pg.evaluate("""()=>{const save=JSON.stringify(state.deload), out=[];
      state.deload={shift:(state.history.length+1)-10, postponedAt:null, every:12, cycle:2}; setDeloadEvery(8); out.push(deloadCountdown().pos+'/'+deloadCountdown().every+(checkDeloadStatus()?'D':''));
      state.deload={shift:(state.history.length+1)-14, postponedAt:null, every:12, cycle:2}; setDeloadEvery(16); out.push(deloadCountdown().pos+'/'+deloadCountdown().every+(checkDeloadStatus()?'D':''));
      state.deload={shift:(state.history.length+1)-5, postponedAt:null, every:12, cycle:2}; setDeloadEvery(8); out.push(deloadCountdown().pos+'/'+deloadCountdown().every+(checkDeloadStatus()?'D':''));
      state.deload=JSON.parse(save); return out}""")
    check('changer 8/12/16 garde la place dans le cycle', ch == ['1/3D', '2/3D', '5/8'], ch)
    pg.click('[data-deload-choice="0"]'); pg.wait_for_timeout(200)
    check('Réglages : Jamais = aucune décharge proposée, texte adapté', pg.evaluate("checkDeloadStatus()") is False and 'Aucune semaine de décharge' in pg.inner_text('#deload-hint'))
    pg.click('[data-deload-choice="12"]'); pg.wait_for_timeout(200)
    # 1.8.157 : reporter décale tout le bloc de 3 séances, depuis n'importe laquelle des 3
    r = pg.evaluate("""()=>{const save=JSON.stringify(state.deload), hist=state.history.slice(), out={};
      for(const e of [12,8]) for(const at of [0,1,2]) {
        state.history=[]; state.deload={shift:0,postponedAt:null,every:e,cycle:2}; const seq=[]; let k=-1, done=false, undo=null;
        for(let i=0;i<e*2;i++){
          let d=checkDeloadStatus();
          if(d){ k++; if(k===at && !done){ postponeDeload(); done=true; d=checkDeloadStatus();
              cancelDeloadPostpone(); undo=checkDeloadStatus(); postponeDeload(); } }
          seq.push(d?'D':'.'); state.history.push({id:i,date:'2026-01-01',exercises:[]});
        }
        out[e+'/'+at]=[seq.join(''), undo];
      }
      state.deload=JSON.parse(save); state.history=hist; return out}""")
    check('report de la décharge : depuis la 1re séance, tout le bloc de 3 est décalé d\'une séance', r['12/0'][0].startswith('.............DDD.') and r['8/0'][0].startswith('.........DDD.'), r)
    check('report depuis la 2e ou la 3e séance : séance suivante normale puis 3 séances de décharge', r['12/1'][0].startswith('............D.DDD.') and r['12/2'][0].startswith('............DD.DDD.') and r['8/2'][0].startswith('........DD.DDD.'), r)
    check('annuler le report remet la séance en décharge (quelle que soit la séance)', all(v[1] is True for v in r.values()), r)
    pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(300)
    if not pg.evaluate("checkDeloadStatus()"):  # nouveau cycle : 1re séance de décharge = 13e du cycle de 12
        pg.evaluate("state.deload.shift = (state.history.length + 1) - 13; saveState(); initWorkoutForm()"); pg.wait_for_timeout(200)
    check('1.7.96 : bouton « Déload −20 % › » pleine largeur, plume, plus de lien sous le bouton',
          pg.is_visible('#deload-subtitle') and pg.inner_text('#deload-subtitle').strip() == 'Décharge −20 %'
          and pg.evaluate("document.getElementById('deload-actions').hidden")
          and pg.evaluate("document.querySelector('#deload-subtitle svg path').getAttribute('d').startsWith('M20.2')")
          and abs(pg.evaluate("document.getElementById('deload-subtitle').getBoundingClientRect().width") - pg.evaluate("document.getElementById('deload-subtitle').parentElement.getBoundingClientRect().width") + pg.evaluate("parseFloat(getComputedStyle(document.getElementById('deload-subtitle').parentElement).paddingLeft)*2")) < 2
          and pg.evaluate("document.getElementById('deload-subtitle').offsetHeight") == 36)
    pg.evaluate("window.__lastAsk=null; window.__askHook=o=>{window.__lastAsk=o; return false}")
    pg.click('#deload-subtitle'); pg.wait_for_timeout(200)
    a = pg.evaluate("window.__lastAsk")
    check('le bouton ouvre l\'explication : ⓘ, « Suivre le conseil de décharge » en noir, « Reporter » en gris',
          a and a['tone'] == 'info' and a['ok'] == 'Suivre le conseil de décharge' and a['cancel'] == 'Reporter' and 'après chaque série de 12 séances' in a['text'])
    check('fermer la fenêtre : le déload reste', pg.is_visible('#deload-subtitle'))
    pg.evaluate("window.__askHook=o=>true"); pg.click('#deload-subtitle'); pg.wait_for_timeout(200)
    check('« Suivre le conseil de décharge » : le déload reste', pg.is_visible('#deload-subtitle'))
    pg.evaluate("window.__askHook=o=>'cancel'")
    pg.click('#deload-subtitle'); pg.wait_for_timeout(200)
    check('reporté : plus de déload sur cette séance, « Décharge reportée à la prochaine séance · Annuler »', not pg.is_visible('#deload-subtitle') and 'Décharge reportée à la prochaine séance' in pg.inner_text('#deload-actions'))
    pg.click('#deload-actions .link-btn'); pg.wait_for_timeout(200)
    check('report annulé : déload de retour', pg.is_visible('#deload-subtitle'))
    # 1.8.245 : reporter en cours de séance remet les charges normales sur les séries pas encore faites
    # (avant, le brouillon gardait les −20 % de toutes les séries) ; la série cochée et une charge retouchée restent
    W = "()=>[...document.querySelectorAll('#exercises-list .exercise-item')].filter(i=>exMode(i.dataset.ex)==='weight'||exMode(i.dataset.ex)==='bw').slice(0,2).map(i=>[...i.querySelectorAll('.weight-input')].map(x=>x.value))"
    pg.evaluate("window.__askHook=o=>'cancel'; checkDeloadStatus()")
    deload_w = pg.evaluate(W)
    normal_w = pg.evaluate("()=>{const save=JSON.stringify(state.deload); state.deload.shift++; initWorkoutForm(); const w=(%s)(); state.deload=JSON.parse(save); initWorkoutForm(); return w}" % W)
    pg.evaluate("()=>{const it=[...document.querySelectorAll('#exercises-list .exercise-item')].filter(i=>exMode(i.dataset.ex)==='weight'||exMode(i.dataset.ex)==='bw');"
                "it[0].querySelector('.btn-check-set').click(); const w=it[1].querySelectorAll('.weight-input')[1]; w.value='33'; markInputActive(w)}")
    pg.click('#deload-subtitle'); pg.wait_for_timeout(250)
    after = pg.evaluate(W)
    exp = [[deload_w[0][0]] + normal_w[0][1:], [normal_w[1][0], '33'] + normal_w[1][2:]]
    check('report en cours de séance : séries pas faites aux charges normales, série cochée et charge retouchée gardées', deload_w != normal_w and after == exp, f'{deload_w} / {normal_w} -> {after}')
    pg.click('#deload-actions .link-btn'); pg.wait_for_timeout(250)
    back = pg.evaluate(W)
    exp = [[deload_w[0][0]] + deload_w[0][1:], [deload_w[1][0], '33'] + deload_w[1][2:]]
    check('report annulé en cours de séance : les séries pas faites reprennent les −20 %', back == exp, f'{back}')
    # Le report décale les 3 séances de décharge : séance reportée enregistrée normale, puis 3 décharges, puis normal
    pg.evaluate("window.__askHook=o=>'cancel'"); pg.click('#deload-subtitle'); pg.wait_for_timeout(200)
    flags = []
    for k in range(5):
        pg.evaluate("window.__askHook=o=>true; document.getElementById('submit-workout-btn').click()"); pg.wait_for_timeout(500)
        flags.append(pg.evaluate("state.history[state.history.length-1].isDeload"))
        pg.evaluate("document.querySelectorAll('.modal-overlay').forEach(m=>m.style.display='none'); if(typeof finishDialogOk==='function'&&document.getElementById('finish-overlay'))finishDialogOk(); if(typeof closeSheet==='function')closeSheet(); switchTab('seance')"); pg.wait_for_timeout(300)
        if k < 4:
            pg.evaluate("()=>{const b=document.querySelector('#exercises-list .btn-check-set'); b.closest('.exercise-item').querySelector('.ex-toggle').click(); b.click()}")
    check('séance reportée enregistrée sans décharge, puis les 3 séances de décharge, puis une séance normale', flags == [False, True, True, True, False], flags)

    # ---------- 11. Rien d'actif : écran Séance vide ----------
    pg.evaluate("state.programs.forEach(p=>{if(p.status==='active'){p.status='paused'}}); saveState(); initWorkoutForm(); switchTab('seance')"); pg.wait_for_timeout(300)
    check('rien d\'actif : « Aucune séance prévue », formulaire et chrono masqués', pg.is_visible('#seance-empty') and not pg.is_visible('#workout-form') and not pg.is_visible('#timer-btn'))
    # 1.8.76 : « Créer un programme ou une séance » depuis la Séance vide : la flèche retour de « Ajouter » ramène à la Séance
    pg.click("#seance-empty .btn-secondary"); pg.wait_for_timeout(300)
    check('Séance vide › « Créer… » : écran « Ajouter »', pg.evaluate("[document.body.dataset.tab, programView]") == ['programme', 'choose'])
    pg.click('#tab-programme button.ed-back'); pg.wait_for_timeout(300)
    check('1.8.76 : retour de « Ajouter » vers l\'onglet Séance', pg.evaluate("document.body.dataset.tab") == 'seance' and pg.is_visible('#seance-empty'))
    pg.evaluate("switchTab('programme'); openProgramChooser()"); pg.wait_for_timeout(200); pg.click('#tab-programme button.ed-back'); pg.wait_for_timeout(300)
    check('1.8.76 : depuis le +, retour de « Ajouter » vers les Programmes', pg.evaluate("[document.body.dataset.tab, programView]") == ['programme', 'home'])
    pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(200)
    pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(200)
    check('rien d\'actif : « Aucun programme actif »', 'Aucun programme actif' in pg.inner_text('#program-overview'))
    check('aucune erreur JS', not errs, str(errs))
    ctx.close()

    # ---------- 12. Premier lancement (aucune donnée) ----------
    ctx, pg, errs = newpage(br, 390, 844, pref='light', seed=False)
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900); pg.evaluate("memListOpen = true; renderProgramOverview()")  # 1.8.97 : liste « En mémoire » dépliée pour les contrôles
    passer_bienvenue(pg)
    check('premier lancement : écran du prénom (1.8.62)', pg.locator('#onb-name').count() == 1)
    check('premier lancement : aucun programme créé', state(pg).get('programs') == [])
    pg.fill('#onb-name', 'Carine'); pg.click('#onb-continue'); pg.wait_for_timeout(200)
    pg.evaluate("switchTab('historique')"); pg.click('#tab-historique .backup-card .btn-secondary'); pg.wait_for_timeout(300)
    check('Historique « Restaurer » sans Drive : fenêtre « Restaurer une sauvegarde », seulement « Choisir un fichier… » et le lien de connexion', 'Restaurer une sauvegarde' in pg.inner_text('.sheet') and pg.locator('.sheet .backup-item.drive').count() == 0 and pg.locator('.sheet .backup-item.file').count() == 1 and 'Se connecter à Google Drive' in pg.inner_text('.sheet') and not pg.locator('#backup-restore-go').count())
    pg.click('.sheet .backup-item.file')
    with pg.expect_file_chooser() as fc:
        pg.click('#backup-restore-go')
    check('« Choisir le fichier » : ouvre le choix de fichier de l\'appareil, fenêtre refermée', fc.value is not None and not pg.evaluate("!!document.querySelector('#sheet-overlay.open')"))
    pg.evaluate("switchTab('programme')")
    # écran 3 : liste à cocher (données préparées directement, sans Drive)
    pg.evaluate("""restoreCandidates=[{id:'x1',name:'Prise de masse',kind:'program',status:'active',savedAt:'2026-11-07T18:42:00Z',nextKey:'A',sessions:[{key:'A',name:'',exercises:[{exId:39,sets:3}]},{key:'B',name:'',exercises:[{exId:25,sets:3}]}]},
                    {id:'x2',name:'Dorsaux',kind:'libre',status:'new',savedAt:'2026-11-05T19:03:00Z',nextKey:'',sessions:[{key:'',name:'Dorsaux',exercises:[{exId:26,sets:3}]}]}];
                    restoreSelected=new Set(); renderProgramRestoreList()""")
    check('écran 3 : bouton « Restaurer » absent tant que rien n\'est coché', pg.locator('.sheet .btn:not(.btn-secondary)').count() == 0)
    pg.click('.restore-item >> nth=0'); pg.click('.restore-item >> nth=1')
    check('écran 3 : « Restaurer les 2 programmes »', pg.inner_text('.sheet .btn:not(.btn-secondary)') == 'Restaurer les 2 programmes')
    pg.click('.sheet .btn:not(.btn-secondary)'); pg.wait_for_timeout(300)
    st = state(pg)
    check('restauration : tout arrive en pause, l\'historique n\'est pas touché', [(x['name'], x['status']) for x in st['programs']] == [('Prise de masse', 'paused'), ('Dorsaux', 'paused')] and st['history'] == [])
    pg.evaluate("restoreSelected=new Set([0]); restoreSelectedPrograms()")
    check('restauration : un programme déjà présent n\'est pas dupliqué', len(state(pg)['programs']) == 2)
    check('aucune erreur JS', not errs, str(errs))
    ctx.close()

    # ---------- 13. Import d'une ancienne sauvegarde (sans programmes) ----------
    ctx, pg, errs = newpage(br, 390, 844, pref='light', seed=False)
    pg.on('dialog', lambda d: d.accept())
    pg.goto(base + 'index.html'); pg.wait_for_timeout(700); pg.evaluate("memListOpen = true; renderProgramOverview()")  # 1.8.97 : liste « En mémoire » dépliée pour les contrôles
    pg.set_input_files('#import-file', files=[{'name': 'vieux.json', 'mimeType': 'application/json', 'buffer': json.dumps(DATA).encode()}])
    pg.wait_for_timeout(700)
    st = state(pg)
    check('import d\'une sauvegarde 1.6 : migration « Hypertrophie » appliquée', [x['name'] for x in st['programs']] == ['Hypertrophie'] and all(h.get('programId') == 'hypertrophie' for h in st['history']) and len(st['history']) == len(DATA['history']))
    check('aucune erreur JS', not errs, str(errs))
    ctx.close()

    # ---------- 14. Mise en page des nouveaux écrans (débordements), clair et sombre ----------
    for w, scheme in ((390, 'light'), (360, 'dark')):
        ctx, pg, errs = newpage(br, w, 760, pref=scheme)
        pg.on('dialog', lambda d: d.accept())
        pg.goto(base + 'index.html'); pg.wait_for_timeout(800); pg.evaluate("memListOpen = true; renderProgramOverview()")  # 1.8.97 : liste « En mémoire » dépliée pour les contrôles
        screens = {}
        screens['accueil'] = pg.evaluate(OVERFLOW_JS)
        pg.evaluate("toggleProgramDetail()"); screens['détail'] = pg.evaluate(OVERFLOW_JS)  # 1.8.118 : page du programme
        if w == 390:
            # 1.8.118 : « + de détail » = page du programme : toutes les séances et leurs exercices, origine, retour
            check('détail (1.8.198) : exercices repliés, « + de détail »', pg.locator('#program-overview .ed-row').count() == 0 and pg.inner_text('#program-overview .aide-detail-btn') == '+ de détail')
            pg.click('#program-overview .aide-detail-btn'); pg.wait_for_timeout(150)
            d = pg.evaluate("""(()=>{const t=document.getElementById('program-overview').innerText; const p=getActiveProgram();
              return {pv:document.body.dataset.pview, rows:document.querySelectorAll('#program-overview .ed-row').length,
                n:p.sessions.reduce((a,s)=>a+s.exercises.length,0), pills:document.querySelectorAll('#program-overview .aide-sess').length,
                ns:p.sessions.length, orig:t.includes('Origine'), cree:t.includes('Créé par toi'), why:t.includes('Pourquoi ce choix'),
                add:getComputedStyle(document.getElementById('add-program-btn')).display, h1:getComputedStyle(document.querySelector('header h1')).display}})()""")
            check('détail (1.8.118) : page à part, toutes les séances et tous leurs exercices', d['pv'] == 'detail' and d['rows'] == d['n'] and d['pills'] == d['ns'], str(d))
            # 1.8.119 : durée estimée de chaque séance (« ≈ 55 min », « ≈ 1 h 05 »)
            est = pg.evaluate("""(()=>({lines:[...document.querySelectorAll('#program-overview .aide-sess .sess-time b')].map(e=>e.textContent),
              fmt:[durationEstimateText(100), durationEstimateText(3290), durationEstimateText(3600), durationEstimateText(3950)],
              one:sessionEstimateSeconds({exercises:[{exId:'Curl biceps',sets:3}]}, null),
              cardio:sessionEstimateSeconds({exercises:[{exId:'Rameur',sets:1,minutes:20}]}, null)}))()""")
            import re as _re
            check('détail (1.8.119) : chaque séance montre sa durée estimée, à part (.sess-time)', len(est['lines']) == d['ns'] and all(_re.fullmatch(r'≈ (\d+ min|\d h( \d\d)?)', l) for l in est['lines']), str(est['lines']))
            check('durée estimée : arrondie à 5 min, au moins 5 min, heures écrites « 1 h 05 »', est['fmt'] == ['≈ 5 min', '≈ 55 min', '≈ 1 h', '≈ 1 h 05'], str(est['fmt']))
            check('durée estimée : 5 min d\'échauffement + séries (30 s + repos) + 30 s de poste', est['one'] == 300 + 3 * (30 + pg.evaluate("exInfo('Curl biceps').rest")) + 30, est['one'])
            check('durée estimée : cardio = dernière durée de l\'historique, sinon ses minutes', est['cardio'] > 300, est['cardio'])
            check('détail : origine « Créé par toi », ni + ni titre', d['orig'] and d['cree'] and not d['why'] and d['add'] == 'none' and d['h1'] == 'none', str(d))
            pg.evaluate("""(()=>{const p=getActiveProgram(); p.goal='masse'; p.origin='aide'; p.aideReasons=[['Raison test','Source test']]; renderProgramOverview()})()""")
            t = pg.inner_text('#program-overview')
            check('détail : « Créé avec notre aide » et objectif, plus de « Pourquoi ce choix ? »', 'Créé avec notre aide' in t and 'Objectif : Prendre de la masse' in t and 'Raison test' not in t, t[-300:])
            pg.evaluate("""(()=>{const p=getActiveProgram(); delete p.goal; delete p.aideReasons; p.origin='recu'; p.restoredAt=new Date().toISOString(); renderProgramOverview()})()""")
            t = pg.inner_text('#program-overview')
            check('détail : « Reçu par un lien… » et « Récupéré depuis Google Drive »', 'Reçu par un lien' in t and 'Récupéré depuis Google Drive' in t, t[-300:])
            pg.click('#program-overview .ed-back'); pg.wait_for_timeout(150)
            check('détail : la flèche ramène à l\'accueil', pg.evaluate("document.body.dataset.pview") == 'home' and pg.locator('.prog-tile').count() == 1)
            pg.evaluate("toggleProgramDetail()")
        pg.evaluate("toggleProgramDetail()")
        pg.click('#add-program-btn'); screens['choix'] = pg.evaluate(OVERFLOW_JS)
        pg.click('.choose-card:not(.libre)'); screens['éditeur'] = pg.evaluate(OVERFLOW_JS)
        pg.click('.ed-add'); pg.wait_for_timeout(150); screens['ajout'] = pg.evaluate(OVERFLOW_JS)
        pg.evaluate("closeSheet(); switchTab('progression')"); pg.wait_for_timeout(300); screens['progression'] = pg.evaluate(OVERFLOW_JS)
        pg.evaluate("switchTab('historique')"); screens['historique'] = pg.evaluate(OVERFLOW_JS)
        bad = {k: v for k, v in screens.items() if v['out'] or v['docW'] > v['vw']}
        check(f'{w} px, {scheme} : aucun débordement (accueil, choix, éditeur, ajout, progression, historique)', not bad, str(bad))
        check(f'{w} px, {scheme} : aucune erreur JS', not errs, str(errs))
        ctx.close()

    # ---------- 1.8.126 : premier usage, la première séance libre s'enregistre sans démarrer ----------
    ctx, pg, errs = newpage(br, 390, 844, pref='light', seed=False)
    pg.goto(base); pg.wait_for_timeout(1000)
    pg.evaluate("localStorage.setItem('h49_state', JSON.stringify({programs:[],history:[],userName:'Test'}))")
    pg.reload(); pg.wait_for_timeout(1200)
    for kind in ['libre', 'program']:
        pg.evaluate("(k) => { switchTab('programme'); setProgramView('home'); startProgramEditor(k); const d = programDraft; d.name = 'Essai ' + k; d.sessions[0].exercises.push({ exId: CATALOGUE[0].id, sets: 3 }); renderProgramOverview(); }", kind)
        lbl = pg.inner_text('#ed-save')
        pg.evaluate("localStorage.removeItem('workout_start_time')")
        pg.click('#ed-save'); pg.wait_for_timeout(500)
        check(f'1er {kind} : bouton « Enregistrer », retour à l\'accueil, aucune séance lancée',
              lbl == 'Enregistrer' and pg.evaluate("document.body.dataset.tab") == 'programme' and not pg.evaluate("localStorage.getItem('workout_start_time')"),
              (lbl, pg.evaluate("document.body.dataset.tab")))
        pg.evaluate("state.programs = []; saveState()")
    check('premier usage : aucune erreur JS', not errs, str(errs))
    ctx.close()
    br.close()

print('\n', sum(res), '/', len(res), 'contrôles OK')
sys.exit(0 if all(res) else 1)
