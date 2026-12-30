"""Saisie rapide, volet (1.8.92, co-auteur : Claude) : sur un écran tactile, un appui sur un champ de série de Séance ouvre
le volet ; chaque mode à 390 et 360 px, en clair et en sombre, sans débordement ; « Remplir la série » remplit sans cocher
et recopie la charge sur les séries suivantes non cochées qui avaient la même charge (elle y reste grise) ; poids de la barre et poids à vide gardés par exercice ;
pavé numérique (1.8.122) gardé par exercice ; tonnage × 2 avec deux haltères ou deux côtés (Rowing unilatéral, Curl concentration, 1.8.124) ;
haltère de derrière en quinconce, poignée de taille fixe (1.8.124). Captures dans /tmp/saisie_rapide."""
import json, os, sys
from harness import Srv, sync_playwright, DATA, ouvrir, debordements, Bilan, variantes

OUT = '/tmp/saisie_rapide'
os.makedirs(OUT, exist_ok=True)
EXOS = ['Développé couché', 'Curl barre EZ', 'Presse à cuisses', 'Mollets assis', 'Curl biceps', 'Rowing unilatéral', 'Tirage horizontal',
        'Tractions', 'Pompes', 'Planche', 'Rameur']
MODES = {'Développé couché': 'barbell', 'Curl barre EZ': 'shortbar', 'Presse à cuisses': 'platemachine', 'Mollets assis': 'platemachine', 'Mollets machine': 'platemachine',
         'Curl biceps': 'dumbbell', 'Rowing unilatéral': 'dumbbell', 'Tirage horizontal': 'machine', 'Tractions': 'bw', 'Pompes': 'reps', 'Planche': 'time', 'Rameur': 'cardio'}
SEANCE = """(names => {
  const s = state.programs[0].sessions[0];
  s.exercises = names.map(n => ({ exId: CATALOGUE_BY_NAME[n].id, sets: 3 }));
  localStorage.removeItem('h49_draft'); saveState();
  switchTab('programme'); setProgramView('home'); switchTab('seance');
  document.querySelectorAll('.ex-toggle').forEach(b => { if (b.getAttribute('aria-expanded') !== 'true') toggleExercise(b); });
})(%s)""" % json.dumps(EXOS)


def page(br, url, w, theme, touch=True):
    ctx = br.new_context(locale='fr-FR', viewport={'width': w, 'height': 844}, device_scale_factor=2, service_workers='block', color_scheme=theme,
                         has_touch=touch, is_mobile=touch)
    ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("window.__uiZoom=1;if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state', %s);"
                       "localStorage.setItem('h49_theme','%s');" % (json.dumps(json.dumps(DATA)), theme))
    pg.goto(url + 'index.html')
    pg.wait_for_timeout(1200)
    ouvrir(pg, SEANCE, 600)
    return ctx, pg, errs


def champ(pg, ex, rang=0, quoi='weight'):
    return pg.locator(f'#exercises-list .exercise-item[data-ex="{ex}"] .set-row').nth(rang).locator(f'.{quoi}-input')


def ouvre(pg, ex, rang=0, quoi=None):
    q = quoi or ('reps' if MODES[ex] == 'reps' else 'weight')
    pg.evaluate("ex => { const i = document.querySelector(`#exercises-list .exercise-item[data-ex=\"${ex}\"]`); if (!i.classList.contains('open')) toggleExercise(i.querySelector('.ex-toggle')); }", ex)
    pg.wait_for_timeout(150)
    c = champ(pg, ex, rang, q)
    if MODES[ex] == 'time':  # 1.8.202 : durée vide cachée derrière « Démarrer » ; le volet s'ouvre par « Corriger le temps »
        c.evaluate("i => { i.closest('.set-row').classList.add('has-time'); QuickInput.open(i); }")
        pg.wait_for_timeout(250)
        return
    c.scroll_into_view_if_needed()
    c.click()
    pg.wait_for_timeout(250)


def act(pg, a, v=None):
    # la gélule remplace le bouton clavier et le bouton haltère
    if a in ('kb', 'pills') and pg.locator('#quick-sheet .qs-pill').count():
        a, v = 'input-mode', 'pad' if a == 'kb' else 'pile' if pg.locator('#quick-sheet .qs-pill [data-v="pile"]').count() else 'keys'
    sel = f'#quick-sheet [data-act="{a}"]' + (f'[data-v="{v}"]' if v is not None else '')
    pg.locator(sel).first.click()
    pg.wait_for_timeout(80)


def entete(pg):
    return pg.evaluate("document.querySelector('#quick-sheet .qs-zh .qs-w').textContent.replace(/\\s+/g,' ').trim()")


b = Bilan()
with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    # 1. Chaque mode, 2 largeurs, 2 thèmes : volet ouvert, bon mode, rien ne déborde
    for w, theme in variantes():
        ctx, pg, errs = page(br, url, w, theme)
        b.ok(f'{w} {theme} : champs de série en lecture seule (pas de clavier)', pg.evaluate(
            "[...document.querySelectorAll('#exercises-list .set-input')].every(i => i.type === 'hidden' || i.readOnly)"))
        for ex in EXOS:
            ouvre(pg, ex)
            st = pg.evaluate("QuickInput.state() && QuickInput.state().mode")
            vis = pg.evaluate("getComputedStyle(document.getElementById('quick-overlay')).display !== 'none'")
            pb = debordements(pg)
            sheet = pg.evaluate("(() => { const r = document.getElementById('quick-sheet').getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; })()")
            b.ok(f'{w} {theme} {ex} : volet « {MODES[ex]} » ouvert, sans débordement, tient à l\'écran',
                 vis and st == MODES[ex] and not pb and sheet[0] >= 0, (st, pb, sheet))
            pg.screenshot(path=f'{OUT}/{w}_{theme}_{MODES[ex]}_{ex.replace(" ", "_")}.png')
            if MODES[ex] in ('barbell', 'shortbar'):
                act(pg, 'chooser')
                b.ok(f'{w} {theme} {ex} : choix de la barre sans débordement', not debordements(pg), debordements(pg))
                pg.screenshot(path=f'{OUT}/{w}_{theme}_{MODES[ex]}_choix.png')
            act(pg, 'close')
        b.ok(f'{w} {theme} : aucune erreur JavaScript', not errs, errs)
        ctx.close()

    # 2. Fonctionnement (390, clair)
    ctx, pg, errs = page(br, url, 390, 'light')
    # Barre : 2 × 20 sur une barre de 20 kg = 60 kg ; ne coche pas ; recopie sur les séries suivantes non cochées
    pg.evaluate("document.querySelector('#exercises-list .exercise-item[data-ex=\"Développé couché\"] .set-row:nth-of-type(3) .btn-check-set') && 0")
    rows = "#exercises-list .exercise-item[data-ex='Développé couché'] .set-row"
    pg.evaluate(f"document.querySelectorAll(\"{rows}\")[2].querySelector('.btn-check-set').click()")   # 3ᵉ série cochée
    pg.evaluate(f"(r => {{ r[1].querySelector('.weight-input').value = r[0].querySelector('.weight-input').value; }})(document.querySelectorAll(\"{rows}\"))")   # même charge que la 1re
    ouvre(pg, 'Développé couché')
    while pg.locator('#quick-sheet [data-act="unplate"]:not([disabled])').count():
        act(pg, 'unplate')
    act(pg, 'plate', 20)
    b.ok('barre : 20 + 2 × 20 = 60 kg en tête, total seul', entete(pg) == '60kg', entete(pg))
    bg = pg.evaluate("[getComputedStyle(document.querySelector('#quick-sheet .qs-load')).backgroundColor, getComputedStyle(document.querySelector('#quick-sheet')).backgroundColor, document.querySelectorAll('#quick-sheet .qs-load-svg [filter]').length]")
    b.ok('barre : fond gris derrière le dessin (1.8.127), ombre sans filtre de flou', bg[0] not in ('rgba(0, 0, 0, 0)', bg[1]) and bg[2] == 0, bg)
    act(pg, 'reps', 5); act(pg, 'reps', 1)
    reps0 = pg.evaluate("QuickInput.state().reps")
    act(pg, 'fill')
    vals = pg.evaluate(f"[...document.querySelectorAll(\"{rows}\")].map(r => [r.querySelector('.weight-input').value, r.querySelector('.reps-input').value, r.classList.contains('done')])")
    b.ok('« Remplir la série » remplit la ligne sans la cocher', vals[0][0] == '60' and vals[0][1] == str(reps0) and not vals[0][2], vals)
    b.ok('charge recopiée sur la série suivante non cochée, pas sur la série cochée', vals[1][0] == '60' and vals[2][0] != '60', vals)
    b.ok('volet fermé après « Remplir la série »', not pg.evaluate("QuickInput.state()"))
    # 1.8.137 : « Remplir la série » sans rien changer compte comme une saisie (brouillon écrit : la séance survit
    # au rechargement de l'app par le téléphone)
    pg.evaluate("localStorage.removeItem('h49_draft'); null")
    ouvre(pg, 'Développé couché', 1); act(pg, 'fill')
    b.ok('« Remplir la série » sans changement : brouillon écrit', pg.evaluate("!!localStorage.getItem('h49_draft')"))
    # Réouverture : disques retrouvés ; choix de la barre de 15 kg gardé pour l'exercice
    ouvre(pg, 'Développé couché')
    b.ok('réouverture : 60 kg décomposés en 2 × 20', pg.evaluate("JSON.stringify(QuickInput.state().plates)") == '[20]', pg.evaluate("QuickInput.state().plates"))
    act(pg, 'chooser'); act(pg, 'pick-bar', 15)
    b.ok('barre de 15 kg : 15 + 2 × 20 = 55 kg', entete(pg) == '55kg', entete(pg))
    b.ok('poids de la barre gardé pour l\'exercice', pg.evaluate("JSON.parse(localStorage.getItem('h49_bar_weights'))['Développé couché']") == 15)
    act(pg, 'close')
    # Disques posés à la main retrouvés tels quels : 10 + 5 + 5 ne redevient pas 20 (1.8.105)
    ouvre(pg, 'Développé couché')
    while pg.locator('#quick-sheet [data-act="unplate"]:not([disabled])').count():
        act(pg, 'unplate')
    act(pg, 'plate', 10); act(pg, 'plate', 5); act(pg, 'plate', 5)
    total = entete(pg)
    act(pg, 'fill')
    ouvre(pg, 'Développé couché')
    b.ok('réouverture : disques 10 + 5 + 5 gardés (pas un 20)', pg.evaluate("JSON.stringify(QuickInput.state().plates)") == '[10,5,5]' and entete(pg) == total, (pg.evaluate("QuickInput.state().plates"), total))
    act(pg, 'close')
    ouvre(pg, 'Développé couché', 1)
    b.ok('série suivante : mêmes disques 10 + 5 + 5', pg.evaluate("JSON.stringify(QuickInput.state().plates)") == '[10,5,5]', pg.evaluate("QuickInput.state().plates"))
    act(pg, 'close')
    pg.reload(); pg.wait_for_timeout(1200); ouvrir(pg, SEANCE, 600)
    c = champ(pg, 'Développé couché'); c.evaluate("(el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }", total.replace('kg', ''))
    ouvre(pg, 'Développé couché')
    b.ok('après rechargement : disques 10 + 5 + 5 gardés', pg.evaluate("JSON.stringify(QuickInput.state().plates)") == '[10,5,5]', pg.evaluate("QuickInput.state().plates"))
    act(pg, 'close')
    # Dans la sauvegarde (1.8.107) : l'état exporté porte la mémoire ; une restauration sur un téléphone vierge la rend
    sauv = pg.evaluate("JSON.stringify(state)")
    b.ok('sauvegarde : disques et barre dans l\'état exporté', '"h49_plates"' in sauv and '"h49_bar_weights"' in sauv)
    pg.evaluate("['h49_plates','h49_bar_weights','h49_machine_empty'].forEach(k => localStorage.removeItem(k)); delete state.quickMemory")
    pg.evaluate("s => importData({ target: { files: [new File([s], 'sauvegarde.json', { type: 'application/json' })], value: '' } })", sauv)
    pg.wait_for_timeout(800)
    pg.evaluate("document.querySelectorAll('.app-dialog .btn, .sheet .btn').forEach(x => { if (/OK/.test(x.textContent)) x.click(); })")
    b.ok('restauration : mémoire recopiée dans le téléphone', pg.evaluate("JSON.parse(localStorage.getItem('h49_plates') || '{}')['Développé couché']") is not None)
    ouvrir(pg, SEANCE, 600)
    c = champ(pg, 'Développé couché'); c.evaluate("(el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }", total.replace('kg', ''))
    ouvre(pg, 'Développé couché')
    b.ok('restauration : disques 10 + 5 + 5 retrouvés', pg.evaluate("JSON.stringify(QuickInput.state().plates)") == '[10,5,5]', pg.evaluate("QuickInput.state().plates"))
    act(pg, 'close')
    # Haltères : × 2 sous l'haltère, 24 kg en tête, la série garde 12
    ouvre(pg, 'Curl biceps')
    act(pg, 'db-set', 12) if pg.locator('#quick-sheet [data-act="db-set"][data-v="12"]').count() else None
    if pg.evaluate("QuickInput.state().unit") != 12:
        pg.evaluate("(() => { const s = QuickInput.state(); s.unit = 12; s.rackStart = 10; })()"); act(pg, 'rack', 1); act(pg, 'rack', -1); act(pg, 'db-set', 12)
    b.ok('haltères : « × 2 » affiché et 24 kg en tête', pg.locator('#quick-sheet .qs-x2').count() == 1 and entete(pg) == '24kg', entete(pg))
    # 1.8.124 : deux haltères dessinés (le second en quinconce derrière) ; poignée et dessin de même taille quel que soit le poids
    dessin = "(() => { const s = document.querySelector('#quick-sheet .qs-db-svg'); const g = s.querySelectorAll('g.qs-db-one'); const r = g[0].querySelector('rect'); return [g.length, s.getAttribute('width'), s.getAttribute('height'), r.getAttribute('width'), g[g.length - 1].querySelectorAll('rect')[4].getAttribute('height')].join() })()"
    d12 = pg.evaluate(dessin).split(',')
    b.ok('haltères : deux haltères dessinés (quinconce)', d12[0] == '2', d12)
    pg.evaluate("(() => { const s = QuickInput.state(); s.unit = 4; s.rackStart = 2; })()"); act(pg, 'rack', 1); act(pg, 'rack', -1)
    d4 = pg.evaluate(dessin).split(',')
    pg.evaluate("(() => { const s = QuickInput.state(); s.unit = 30; s.rackStart = 28; })()"); act(pg, 'rack', 1); act(pg, 'rack', -1)
    d30 = pg.evaluate(dessin).split(',')
    b.ok('haltères : dessin et poignée de même taille à 4, 12 et 30 kg', d4[1:4] == d12[1:4] == d30[1:4], (d4, d12, d30))
    b.ok('haltères : seuls les disques grandissent avec le poids', float(d4[4]) < float(d12[4]) <= float(d30[4]), (d4[4], d12[4], d30[4]))
    pg.evaluate("(() => { const s = QuickInput.state(); s.unit = 12; s.rackStart = 10; })()"); act(pg, 'rack', 1); act(pg, 'rack', -1); act(pg, 'db-set', 12)
    act(pg, 'fill')
    b.ok('haltères : la série garde le poids d\'un haltère (12)', champ(pg, 'Curl biceps').input_value() == '12', champ(pg, 'Curl biceps').input_value())
    ouvre(pg, 'Curl biceps')
    b.ok('haltères : réouverture sur le même haltère (12 kg, 24 en tête)', pg.evaluate("QuickInput.state().unit") == 12 and entete(pg) == '24kg', (pg.evaluate("QuickInput.state().unit"), entete(pg)))
    act(pg, 'close')
    ouvre(pg, 'Curl biceps', 1)
    b.ok('haltères : série suivante sur le même haltère', pg.evaluate("QuickInput.state().unit") == 12, pg.evaluate("QuickInput.state().unit"))
    act(pg, 'close')
    # 1.8.124 : Rowing unilatéral, un seul haltère dessiné, « 2 côtés », charge × 2 en tête, la série garde le poids de l'haltère
    ouvre(pg, 'Rowing unilatéral')
    pg.evaluate("(() => { const s = QuickInput.state(); s.unit = 12; s.rackStart = 10; })()"); act(pg, 'rack', 1); act(pg, 'rack', -1); act(pg, 'db-set', 12)
    b.ok('rowing unilatéral : un haltère, « 2 côtés », 24 kg en tête',
         pg.evaluate("document.querySelectorAll('#quick-sheet .qs-db-svg g.qs-db-one').length") == 1 and pg.locator('#quick-sheet .qs-x2').inner_text() == '2 côtés' and entete(pg) == '24kg',
         (pg.evaluate("document.querySelectorAll('#quick-sheet .qs-db-svg g.qs-db-one').length"), entete(pg)))
    # 1.8.127 : plus d'intitulé « Poids d'un haltère » ni de ronds −1 / +1 ; fond gris derrière la scène ; ombre au sol en dégradé
    sc = pg.evaluate("""(() => { const d = document.querySelector('#quick-sheet .qs-db'), sh = document.querySelector('#quick-sheet');
        return [getComputedStyle(d).backgroundColor, d.querySelectorAll('.qs-rb').length, getComputedStyle(sh).backgroundColor, [...document.querySelectorAll('#quick-sheet .qs-lbl')].map(e => e.textContent).join('|'),
                document.querySelectorAll('#quick-sheet .qs-db-svg [filter]').length, document.querySelectorAll('#quick-sheet .qs-db-svg ellipse').length] })()""")
    b.ok('haltères : plus d\'intitulé « Poids d\'un haltère » ni de ronds −1 / +1', 'haltère' not in sc[3] and sc[1] == 0, (sc[3], sc[1]))
    b.ok('haltères : fond gris derrière la scène', sc[0] not in ('rgba(0, 0, 0, 0)', sc[2]), (sc[0], sc[2]))
    b.ok('haltères : ombre au sol en dégradé, sans filtre de flou', sc[4] == 0 and sc[5] == 3, sc[4:])
    # 1.8.129 : haltères de 0,5 et 1 kg en tête du râtelier (chevron gauche jusqu'au bout), « 0.5 » écrit avec un point depuis la 1.8.140
    while pg.locator('#quick-sheet [data-act="rack"][data-v="-1"]:not([disabled])').count():
        act(pg, 'rack', -1)
    lab = pg.evaluate("[...document.querySelectorAll('#quick-sheet [data-act=\"db-set\"]')].map(e => e.textContent).join('|')")
    b.ok('haltères : râtelier 0,5 · 1 · 2 · 4, chevron gauche grisé', lab == '0.5|1|2|4' and pg.locator('#quick-sheet [data-act="rack"][data-v="-1"]').is_disabled(), lab)
    act(pg, 'db-set', 0.5)
    b.ok('haltères : 0,5 kg choisi, 1 kg en tête (deux côtés)', pg.evaluate("QuickInput.state().unit") == 0.5 and entete(pg) == '1kg', (pg.evaluate("QuickInput.state().unit"), entete(pg)))
    pg.evaluate("(() => { const s = QuickInput.state(); s.unit = 12; s.rackStart = 10; })()"); act(pg, 'rack', 1); act(pg, 'rack', -1); act(pg, 'db-set', 12)
    act(pg, 'fill')
    b.ok('rowing unilatéral : la série garde le poids de l\'haltère (12)', champ(pg, 'Rowing unilatéral').input_value() == '12', champ(pg, 'Rowing unilatéral').input_value())
    # Machine chargée de disques : poids à vide gardé, inclus dans le total ; Mollets assis d'un seul côté
    ouvre(pg, 'Presse à cuisses')
    while pg.locator('#quick-sheet [data-act="unplate"]:not([disabled])').count():
        act(pg, 'unplate')
    pg.locator('#quick-sheet .qs-empty input').fill('40')
    act(pg, 'plate', 25)
    b.ok('presse : 40 à vide + 2 × 25 = 90 kg', entete(pg) == '90kg', entete(pg))
    act(pg, 'fill')
    ouvre(pg, 'Presse à cuisses', 1)
    b.ok('poids à vide retrouvé sur une autre série', pg.locator('#quick-sheet .qs-empty input').input_value() == '40')
    # Animation des disques (barres et machines) : le disque ajouté se glisse, le disque retiré repart, la barre olympique ne bouge pas
    glisse = "document.querySelectorAll('#quick-sheet .qs-load-svg .qs-plate, #quick-sheet .qs-load-svg g:not([class])').length && [...document.querySelectorAll('#quick-sheet .qs-load-svg g')].flatMap(g => g.getAnimations()).length"
    pg.wait_for_timeout(900)
    act(pg, 'plate', 15)
    b.ok('presse : le disque ajouté se glisse sur la barre', pg.evaluate(glisse) > 0)
    pg.wait_for_timeout(900)
    act(pg, 'unplate')
    b.ok('presse : le disque retiré reste le temps de repartir', pg.locator('#quick-sheet .qs-load-svg g[data-kg="15"]').count() == 1)
    pg.wait_for_timeout(900)
    b.ok('presse : puis il disparaît', pg.locator('#quick-sheet .qs-load-svg g[data-kg="15"]').count() == 0)
    act(pg, 'close')
    ouvre(pg, 'Développé couché')
    act(pg, 'plate', 10)
    b.ok('barre olympique : le disque se glisse aussi', pg.evaluate(glisse) > 0)
    act(pg, 'close')
    ouvre(pg, 'Curl barre EZ')
    pg.wait_for_timeout(900)
    act(pg, 'plate', 5)
    b.ok('barre courte : le disque se glisse aussi', pg.evaluate(glisse) > 0)
    act(pg, 'close')
    ouvre(pg, 'Mollets assis')
    while pg.locator('#quick-sheet [data-act="unplate"]:not([disabled])').count():
        act(pg, 'unplate')
    act(pg, 'plate', 25)
    lbl = pg.evaluate("[document.querySelector('#quick-sheet .qs-g4').getAttribute('aria-label'), [...document.querySelectorAll('#quick-sheet .qs-lbl')].map(e => e.textContent).join('|')]")
    b.ok('mollets assis : « Ajouter un disque » (lu par le lecteur d\'écran seulement, 1.8.127), un seul côté (25 kg)',
         lbl[0] == 'Ajouter un disque' and 'Ajouter' not in lbl[1] and entete(pg) == '25kg', (lbl, entete(pg)))
    act(pg, 'close')
    # Poids du corps, durée, cardio
    ouvre(pg, 'Tractions')
    act(pg, 'lest', 5)
    b.ok('poids du corps : « PDC + 5 kg »', entete(pg) == 'PDC + 5kg', entete(pg))
    act(pg, 'pdc')
    b.ok('« POIDS DU CORPS SEUL » remet à PDC', entete(pg) == 'PDC', entete(pg))
    act(pg, 'close')
    ouvre(pg, 'Planche')
    s0 = pg.evaluate("QuickInput.state().sec")
    act(pg, 'sec', 30); act(pg, 'fill')
    b.ok('durée : + 30 s reporté dans la série (min:ss)', champ(pg, 'Planche').input_value() == '%d:%02d' % divmod(s0 + 30, 60), champ(pg, 'Planche').input_value())
    ouvre(pg, 'Rameur')
    s0, d0 = pg.evaluate("[QuickInput.state().sec, QuickInput.state().dist]")
    act(pg, 'sec', 300); act(pg, 'dist', 0.5); act(pg, 'fill')
    b.ok('cardio : + 5 min et + 500 m reportés (mètres pour le rameur)',
         champ(pg, 'Rameur').input_value() == '%d:%02d' % divmod(s0 + 300, 60) and champ(pg, 'Rameur', 0, 'reps').input_value() == str(round((d0 + 0.5) * 1000)),
         (champ(pg, 'Rameur').input_value(), champ(pg, 'Rameur', 0, 'reps').input_value()))
    # Pavé numérique (1.8.122) : remplace le clavier du téléphone, icône haltère pour revenir, choix gardé par exercice
    ouvre(pg, 'Tirage horizontal')
    act(pg, 'kb')
    pad = lambda: pg.evaluate("!!document.querySelector('#quick-sheet .qs-pad')")
    b.ok('pavé : affiché dans le volet, aucun champ de série modifiable au clavier', pad() and pg.evaluate(
        "[...document.querySelectorAll('#exercises-list .set-input')].every(i => i.type === 'hidden' || i.readOnly)"))
    b.ok('pavé : la gélule montre le clavier choisi', pg.locator('#quick-sheet .qs-pill button.on[data-v="pad"]').count() == 1)
    b.ok('pavé : rien ne déborde', not debordements(pg), debordements(pg))
    for k in ['4', '2', '.', '5']: act(pg, 'pad-key', k)
    act(pg, 'pad-field', 'r')
    for k in ['1', '2']: act(pg, 'pad-key', k)
    act(pg, 'fill')
    b.ok('pavé : 42,5 kg × 12 écrits dans la série', champ(pg, 'Tirage horizontal').input_value() == '42.5'
         and champ(pg, 'Tirage horizontal', 0, 'reps').input_value() == '12', (champ(pg, 'Tirage horizontal').input_value(), champ(pg, 'Tirage horizontal', 0, 'reps').input_value()))
    b.ok('pavé : charge recopiée sur la série suivante non cochée', champ(pg, 'Tirage horizontal', 1).input_value() == '42.5', champ(pg, 'Tirage horizontal', 1).input_value())
    ouvre(pg, 'Tirage horizontal', 1, 'reps')
    b.ok('pavé : rouvert de lui-même pour cet exercice, sur la case touchée (Réps)', pad() and pg.evaluate("QuickInput.state().pad.active") == 'r')
    act(pg, 'close'); ouvre(pg, 'Curl biceps')
    b.ok('pavé : pas pour les autres exercices', not pad())
    act(pg, 'close'); ouvre(pg, 'Tirage horizontal')
    act(pg, 'pad-key', '3'); act(pg, 'pad-key', '0'); act(pg, 'pills')
    b.ok('retour aux pastilles : valeur du pavé reprise (30 kg)', not pad() and pg.evaluate("QuickInput.state().weight") == 30, pg.evaluate("QuickInput.state().weight"))
    act(pg, 'close'); ouvre(pg, 'Tirage horizontal')
    b.ok('retour aux pastilles gardé pour l\'exercice', not pad())
    act(pg, 'close')
    ouvre(pg, 'Tractions'); act(pg, 'kb'); act(pg, 'pad-key', '-'); act(pg, 'pad-key', '5'); act(pg, 'fill')
    b.ok('pavé : assistance de 5 kg aux tractions (−5)', champ(pg, 'Tractions').input_value() == '-5', champ(pg, 'Tractions').input_value())
    ouvre(pg, 'Planche'); act(pg, 'kb')
    for k in '130': act(pg, 'pad-key', k)
    b.ok('pavé : + et − actifs pour une durée, point permis (minutes, puis secondes)', pg.evaluate("(() => { const k = v => [...document.querySelectorAll('#quick-sheet [data-act=pad-key]')].find(x => x.dataset.v === v); return !k('+').disabled && !k('-').disabled && !k('.').disabled; })()"))
    act(pg, 'pad-key', '+'); act(pg, 'pad-key', '+'); act(pg, 'pad-key', '-')
    b.ok('pavé : + + − sur 1:30 donne 1:31', pg.evaluate("document.querySelector('#quick-sheet .qs-pf.on .qs-num').textContent") == '1:31')
    act(pg, 'pad-key', '-')
    act(pg, 'fill')
    b.ok('pavé : 1, 3, 0 → durée 1:30', champ(pg, 'Planche').input_value() == '1:30', champ(pg, 'Planche').input_value())
    ouvre(pg, 'Rameur'); act(pg, 'kb')
    for k in ['1', '5', '.', '3']: act(pg, 'pad-key', k)
    vu = pg.evaluate("document.querySelector('#quick-sheet .qs-pf.on .qs-num').textContent")
    act(pg, 'pad-key', '0'); act(pg, 'fill')
    b.ok('pavé : 15,30 affiché « 15:3 » en cours de frappe, puis 15:30 dans la série', vu == '15:3' and champ(pg, 'Rameur').input_value() == '15:30', (vu, champ(pg, 'Rameur').input_value()))
    ouvre(pg, 'Rameur')
    for k in ['2', '0', '.']: act(pg, 'pad-key', k)
    act(pg, 'fill')
    b.ok('pavé : 20, → 20:00', champ(pg, 'Rameur').input_value() == '20:00', champ(pg, 'Rameur').input_value())
    ouvre(pg, 'Rameur')
    for k in ['1', '.', '5']: act(pg, 'pad-key', k)
    act(pg, 'fill')
    b.ok('pavé : 1,5 → 1:05 (secondes, pas une fraction de minute)', champ(pg, 'Rameur').input_value() == '1:05', champ(pg, 'Rameur').input_value())
    b.ok('pavé : choix rangé dans la mémoire de la sauvegarde', pg.evaluate("JSON.stringify(state.quickMemory.h49_quick_pad)") == '{"Tractions":"pad","Planche":"pad","Rameur":"pad"}',
         pg.evaluate("JSON.stringify(state.quickMemory.h49_quick_pad)"))
    # Pile de plaques : plaque retrouvée, appoint, réglage par exercice, boutons et retour, charge hors pile gardée
    TH = 'Tirage horizontal'
    ouvrir(pg, SEANCE, 600)
    pg.evaluate("ex => document.querySelectorAll(`#exercises-list .exercise-item[data-ex=\"${ex}\"] .set-row .weight-input`).forEach(i => i.value = '42.5')", TH)
    ouvre(pg, TH)
    q = lambda js: pg.evaluate(js)
    b.ok('pile : ouverte d\'office, plaque 8 et appoint 2.5 pour 42.5 kg', pg.locator('#quick-sheet .qs-stack svg').count() == 1
         and q("[QuickInput.state().pos.n, QuickInput.state().pos.adds.join()].join()") == '8,a2' and entete(pg) == '42.5kg', (q("JSON.stringify(QuickInput.state().pos)"), entete(pg)))
    gris = "s => getComputedStyle(document.querySelector('#quick-sheet ' + s)).backgroundColor"
    b.ok('croix : même gris que les autres ronds', pg.evaluate(gris, '.sheet-close') == pg.evaluate(gris, '.qs-rb'), pg.evaluate(gris, '.sheet-close'))
    b.ok('pile : rien ne déborde, fermeture en haut à droite', not debordements(pg) and pg.locator('#quick-sheet .qs-head [data-act="close"]').count() == 1, debordements(pg))
    act(pg, 'stack-add', 'a1')
    b.ok('pile : deux appoints à la fois', entete(pg) == '43.75kg', entete(pg))
    pg.locator('#quick-sheet .qs-stack').press('ArrowDown'); pg.wait_for_timeout(500)
    b.ok('pile : plaque suivante, la charge suit', entete(pg) == '48.75kg', entete(pg))
    r = pg.locator('#quick-sheet .qs-stack svg').bounding_box()
    pg.locator('#quick-sheet .qs-stack').click(position={'x': r['width'] / 2, 'y': r['height'] * 0.2}); pg.wait_for_timeout(500)
    b.ok('pile : toucher la plaque du dessus la choisit', entete(pg) == '43.75kg', entete(pg))
    act(pg, 'stack-config')
    pg.locator('#quick-sheet .qs-config [name="step"]').fill('7')
    pg.locator('#quick-sheet .qs-config [type="submit"]').click(); pg.wait_for_timeout(200)
    b.ok('réglage : écart de 7 kg appliqué à la plaque choisie', entete(pg) == '57.75kg', entete(pg))
    b.ok('réglage : rangé dans la sauvegarde pour cet exercice', q("state.quickMemory.h49_stacks['Tirage horizontal'].step") == 7)
    act(pg, 'stack-config'); act(pg, 'stack-unit', 'lb')
    pg.locator('#quick-sheet .qs-config [type="submit"]').click(); pg.wait_for_timeout(200)
    b.ok('réglage en livres : la charge reste en kg', entete(pg) == '26.2kg', entete(pg))
    act(pg, 'input-mode', 'keys')
    b.ok('gélule : boutons plus et moins', pg.locator('#quick-sheet [data-act="w"]').count() == 8)
    act(pg, 'close'); ouvre(pg, TH)
    b.ok('gélule : choix gardé pour l\'exercice', pg.locator('#quick-sheet [data-act="w"]').count() == 8)
    act(pg, 'input-mode', 'pile'); act(pg, 'close')
    pg.evaluate("ex => { delete state.quickMemory.h49_stacks[ex]; localStorage.removeItem('h49_stacks'); document.querySelectorAll(`#exercises-list .exercise-item[data-ex=\"${ex}\"] .set-row .weight-input`).forEach(i => i.value = '41'); }", TH)
    ouvre(pg, TH)
    act(pg, 'fill')
    b.ok('pile : une charge qui ne tombe pas sur une plaque est gardée telle quelle', champ(pg, TH).input_value() == '41', champ(pg, TH).input_value())
    # Une seule gélule partout (sans flèche), croix en haut ; les disques restent dans l'ordre choisi
    ouvrir(pg, SEANCE, 600)
    for ex, n in [('Développé couché', 2), ('Curl biceps', 2), ('Tractions', 2), ('Planche', 2), ('Rameur', 2), ('Tirage horizontal', 3)]:
        ouvre(pg, ex)
        b.ok(f'{ex} : gélule de {n} façons, sans flèche, croix en haut', pg.locator('#quick-sheet .qs-pill button').count() == n
             and pg.locator('#quick-sheet .qs-head [data-act="close"]').count() == 1 and pg.locator('#quick-sheet [data-act="close"]').count() == 1)
        act(pg, 'close')
    ouvre(pg, 'Développé couché')
    if pg.evaluate("!!QuickInput.state().pad"): act(pg, 'pills')
    while pg.locator('#quick-sheet [data-act="unplate"]:not([disabled])').count():
        act(pg, 'unplate')
    act(pg, 'plate', 5); act(pg, 'plate', 20); act(pg, 'plate', 10)
    dessin = "[...document.querySelectorAll('#quick-sheet .qs-load-svg .qs-plate')].map(g => g.dataset.kg).join()"
    b.ok('barre : disques dessinés dans l\'ordre choisi (5, 20, 10)', pg.evaluate(dessin) == '5,20,10', pg.evaluate(dessin))
    pg.wait_for_timeout(1200)
    pg.locator('#quick-sheet .qs-load-svg .qs-plate[data-kg="20"]').click(); pg.wait_for_timeout(500)
    b.ok('barre : toucher un disque retire celui-là', pg.evaluate("QuickInput.state().plates.join()") == '5,10', pg.evaluate("QuickInput.state().plates"))
    act(pg, 'close')
    # Mollets machine : disques, pile ou pavé ; la charge suit d'une façon à l'autre
    ouvrir(pg, SEANCE, 600)
    ex = 'Mollets machine'
    pg.evaluate("ex => { const m = document.querySelectorAll('#exercises-list .exercise-item')[0]; m.dataset.ex = ex; }", 'Presse à cuisses')
    ouvre(pg, 'Presse à cuisses')
    b.ok('presse : pas de pile proposée', pg.locator('#quick-sheet .qs-pill [data-v="pile"]').count() == 0)
    act(pg, 'close')
    pg.evaluate("ex => { const i = document.querySelector('#exercises-list .exercise-item[data-ex=\\'Presse à cuisses\\']'); i.dataset.ex = ex; i.querySelector('.weight-input').value = '40'; }", ex)
    ouvre(pg, ex)
    b.ok('Mollets machine : gélule disques, pile, pavé', pg.evaluate("[...document.querySelectorAll('#quick-sheet .qs-pill button')].map(x => x.dataset.v).join()") == 'keys,pile,pad')
    if pg.evaluate("!!QuickInput.state().pad"): act(pg, 'input-mode', 'keys')
    act(pg, 'input-mode', 'pile')
    b.ok('Mollets machine : la pile reprend la charge', pg.locator('#quick-sheet .qs-stack svg').count() == 1 and entete(pg) == '40kg', entete(pg))
    act(pg, 'close'); ouvre(pg, ex)
    b.ok('Mollets machine : rouvre sur la pile', pg.locator('#quick-sheet .qs-stack').count() == 1)
    act(pg, 'input-mode', 'keys')
    b.ok('Mollets machine : retour aux disques avec la même charge', pg.locator('#quick-sheet .qs-load-svg').count() == 1 and entete(pg) == '40kg', entete(pg))
    act(pg, 'close')
    # Tirage vertical : pile d'office, disques au choix (des deux côtés) ; la charge suit, le choix est gardé
    ex = 'Tirage vertical'
    ouvrir(pg, SEANCE, 600)
    pg.evaluate("ex => { const i = document.querySelector('#exercises-list .exercise-item[data-ex=\\'Tirage horizontal\\']'); i.dataset.ex = ex; i.querySelector('.weight-input').value = '40'; }", ex)
    MODES[ex] = 'machine'
    ouvre(pg, ex)
    gelule = "[...document.querySelectorAll('#quick-sheet .qs-pill button')].map(x => x.dataset.v + (x.classList.contains('on') ? '*' : '')).join()"
    b.ok('Tirage vertical : gélule disques, pile, boutons, pavé ; pile d\'office', pg.evaluate(gelule) == 'plates,pile*,keys,pad', pg.evaluate(gelule))
    act(pg, 'input-mode', 'plates')
    b.ok('Tirage vertical : les disques reprennent la charge (20 par côté)', entete(pg) == '40kg' and pg.evaluate("QuickInput.state().plates.join()") == '20', entete(pg))
    act(pg, 'plate', 5)
    b.ok('Tirage vertical : un disque de 5 ajoute 10 kg', entete(pg) == '50kg', entete(pg))
    act(pg, 'fill'); ouvre(pg, ex)
    b.ok('Tirage vertical : rouvre sur les disques, 50 kg', pg.evaluate(gelule) == 'plates*,pile,keys,pad' and entete(pg) == '50kg', entete(pg))
    act(pg, 'input-mode', 'keys')
    b.ok('Tirage vertical : boutons ± avec la même charge', pg.locator('#quick-sheet [data-act="w"]').count() == 8 and entete(pg) == '50kg', entete(pg))
    act(pg, 'input-mode', 'pile')
    b.ok('Tirage vertical : retour à la pile', pg.evaluate(gelule) == 'plates,pile*,keys,pad' and entete(pg) == '50kg', entete(pg))
    act(pg, 'close')
    # Tonnage : × 2 avec deux haltères ou deux côtés (Rowing unilatéral, Curl concentration, 1.8.124), × 1 sinon
    b.ok('tonnage : × 2 pour Curl biceps, Rowing unilatéral et Curl concentration, × 1 pour Squat goblet et Développé couché',
         pg.evaluate("[tonnageMultiplier('Curl biceps'), tonnageMultiplier('Rowing unilatéral'), tonnageMultiplier('Curl concentration'), tonnageMultiplier('Squat goblet'), tonnageMultiplier('Développé couché')].join()") == '2,2,2,1,1')
    t = pg.evaluate("""(() => { state.history.push({ id: 'qs', date: new Date().toISOString(), exercises: [{ name: 'Curl biceps', sets: [{ weight: 12, reps: 10 }] }] });
        recalculateHistoryTonnages(); const h = state.history.find(x => x.id === 'qs'); state.history = state.history.filter(x => x.id !== 'qs'); return h.tonnage; })()""")
    b.ok('tonnage recalculé : 12 kg × 10 réps avec deux haltères = 240 kg', t == 240, t)
    # 1.8.93 : « Mollets » et « Développé militaire » renommés ; l'historique et les dernières charges suivent
    noms = pg.evaluate("[...new Set(state.history.flatMap(h => (h.exercises || []).map(e => e.name)))]")
    b.ok('historique : « Mollets machine » et « Militaire haltères », plus les anciens noms',
         'Mollets machine' in noms and 'Militaire haltères' in noms and 'Mollets' not in noms and 'Développé militaire' not in noms, noms)
    b.ok('dernières charges renommées', pg.evaluate("'Militaire haltères' in state.lastWeights && !('Développé militaire' in state.lastWeights)"))
    b.ok('modes : Mollets machine = machine chargée de disques, Militaire haltères = deux haltères',
         pg.evaluate("[QuickLogic.quickMode('Mollets machine', exInfo('Mollets machine')), QuickLogic.weightMultiplierFor('Militaire haltères')].join()") == 'platemachine,2')
    # Montée en charge : la charge ne se recopie que sur les séries suivantes qui avaient la même
    def series(ex):
        return pg.evaluate("ex => [...document.querySelectorAll(`#exercises-list .exercise-item[data-ex=\"${ex}\"] .set-row`)].map(r => { const w = r.querySelector('.weight-input'); return [w.value, w.classList.contains('active-input'), getComputedStyle(w).color]; })", ex)

    def remplir(ex, avant, touches, rang=0):
        ouvrir(pg, SEANCE, 600)
        pg.evaluate("([ex, v]) => document.querySelectorAll(`#exercises-list .exercise-item[data-ex=\"${ex}\"] .set-row`).forEach((r, i) => { r.querySelector('.weight-input').value = v[i]; })", [ex, avant])
        ouvre(pg, ex, rang)
        if not pg.evaluate("QuickInput.state().pad"): act(pg, 'kb')
        for k in touches: act(pg, 'pad-key', k)
        act(pg, 'fill')
        return series(ex)

    TH = 'Tirage horizontal'
    s = remplir(TH, ['60', '80', '90'], '65')
    b.ok('montée en charge : 60, 80, 90 devient 65, 80, 90', [x[0] for x in s] == ['65', '80', '90'], s)
    s = remplir(TH, ['60', '60', '90'], '65')
    b.ok('60, 60, 90 devient 65, 65, 90', [x[0] for x in s] == ['65', '65', '90'], s)
    s = remplir(TH, ['60', '80', '80'], '85', 1)
    b.ok('2e série changée : 60, 80, 80 devient 60, 85, 85', [x[0] for x in s] == ['60', '85', '85'], s)
    s = remplir(TH, ['', '', ''], '65')
    b.ok('sans charge proposée : 65 recopié partout', [x[0] for x in s] == ['65'] * 3, s)
    s = remplir('Tractions', ['+10', '10', '+20'], '15')
    b.ok('lest : +10 et 10 comptent comme la même charge', [x[0].lstrip('+') for x in s] == ['15', '15', '20'], s)
    s = remplir(TH, ['60', '60', '60'], '65')
    b.ok('60, 60, 60 devient 65, 65, 65', [x[0] for x in s] == ['65'] * 3, s)
    b.ok('charge recopiée : reste grise, celle saisie est marquée', [x[1] for x in s] == [True, False, False] and s[1][2] == s[2][2] != s[0][2], s)
    pg.reload(); pg.wait_for_timeout(1200); pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(400)
    s2 = series(TH)
    b.ok('après rechargement : charges recopiées gardées, toujours grises', [x[:2] for x in s2] == [x[:2] for x in s], s2)
    ouvre(pg, TH, 1); act(pg, 'fill')
    b.ok('série validée dans le volet : sa charge n\'est plus grise', [x[1] for x in series(TH)] == [True, True, False], series(TH))
    b.ok('aucune erreur JavaScript', not errs, errs)
    ctx.close()

    # 3. Sans écran tactile (ordinateur) : clavier comme avant
    ctx, pg, errs = page(br, url, 390, 'light', touch=False)
    b.ok('sans écran tactile : champs modifiables, pas de volet', pg.evaluate(
        "[...document.querySelectorAll('#exercises-list .set-input')].every(i => !i.readOnly)"))
    ctx.close()
    br.close()
sys.exit(b.fin())
