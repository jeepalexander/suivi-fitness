"""Langue (socle) : noms français affichés dans la liste d'ajout, recherche en début de mot en français et en anglais,
pop-up de traduction dès 2 lettres sur le titre, réglage Français / English avec drapeaux. 390 et 360 px, clair et sombre."""
import json, os, re, sys
from harness import DATA, Srv, newpage, sync_playwright, ouvrir, debordements, Bilan, variantes

b = Bilan()
SHOTS = os.environ.get('SHOTS_DIR', '/tmp')
with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, th in variantes():
        t = f'[{th} {w}] '
        ctx, pg, errs = newpage(br, w=w, pref=th, scheme=th)
        pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
        b.ok(t + 'chaque exercice du catalogue a ses deux noms', pg.evaluate("CATALOGUE.every(e => EXERCISE_NAMES[e.id])"))
        ouvrir(pg, 'ajout')
        def tape(q):
            pg.fill('#add-search', q); pg.wait_for_timeout(150)
            return pg.evaluate("[[...document.querySelectorAll('#add-list .add-name')].map(e=>e.textContent), document.querySelector('.tr-pop span')?.textContent || null]")
        n, pop = tape('d')
        b.ok(t + 'une lettre : pas de pop-up', pop is None, pop)
        n, pop = tape('di')
        b.ok(t + '« di » : poussées en tête, début de mot seulement', n[0] == 'Poussées sur barres' and 'Mollets machine' not in n and pop == 'Poussées sur barres', (n, pop))
        pg.screenshot(path=f'{SHOTS}/langue-pop-{th}-{w}.png')
        n, pop = tape('bench')
        b.ok(t + 'saisie anglaise : traduction française', n[0] == 'Développé couché' and pop == 'Développé couché', (n, pop))
        n, pop = tape('développé cou')
        b.ok(t + 'saisie française : traduction anglaise', pop == 'Bench press', (n, pop))
        n, pop = tape('pousse')
        pg.locator('#add-list .add-item', has_text='Poussées sur banc').click(); pg.wait_for_timeout(150)
        b.ok(t + 'exercice coché : sa traduction', pg.inner_text('.tr-pop span') == 'Bench dips')
        n, pop = tape('')
        b.ok(t + 'recherche effacée : le titre revient', pop is None, pop)
        b.ok(t + 'volet : rien ne déborde', not debordements(pg), debordements(pg))
        ouvrir(pg, 'reglages')
        b.ok(t + 'deux drapeaux dans les réglages', pg.locator('#lang-choice .flag').count() == 2)
        pg.screenshot(path=f'{SHOTS}/langue-reglages-{th}-{w}.png')
        # 1.8.226 : après le changement de langue, on reste dans Réglages, à la même hauteur (pas de retour sur Programmes)
        y0 = pg.evaluate("(() => { const s = document.getElementById('app-scroll'); s.scrollTop = 150; return s.scrollTop; })()")
        # 1.8.229 : à chaque image affichée, Programmes ne doit jamais être visible pendant le rechargement
        pg.add_init_script("""if (sessionStorage.getItem('h49_lang_retour') !== null) { window.__vuProg = 0; (function f() {
            const m = document.querySelector('main'), p = document.getElementById('tab-programme');
            if (m && p && p.classList.contains('active') && getComputedStyle(m).visibility === 'visible') window.__vuProg++;
            if (performance.now() < 4000) requestAnimationFrame(f); })(); }""")
        with pg.expect_navigation():
            pg.click('[data-lang-choice="en"]')
        pg.wait_for_timeout(600)
        b.ok(t + 'changement de langue : Programmes jamais affiché', pg.evaluate("window.__vuProg") == 0, pg.evaluate("window.__vuProg"))
        apres = pg.evaluate("[document.body.dataset.tab, document.getElementById('app-scroll').scrollTop, document.documentElement.classList.contains('ouverture') || document.documentElement.hasAttribute('data-lang-return'), sessionStorage.getItem('h49_lang_retour')]")
        b.ok(t + 'changement de langue : on reste dans Réglages', apres[0] == 'reglages' and not apres[2] and apres[3] is None, apres)
        b.ok(t + 'changement de langue : même hauteur dans Réglages', y0 > 0 and abs(apres[1] - y0) <= 40, (y0, apres[1]))
        pg.reload(); pg.wait_for_timeout(600)
        b.ok(t + 'rechargement suivant : retour sur Programmes', pg.evaluate("document.body.dataset.tab") == 'programme')
        for ecran, attendu in (('programmes', 'Active program'), ('plus', 'Receive a program'), ('editeur', 'Add an exercise'), ('seance', 'Cancel workout'), ('seance-ouverte', 'Add a set')):
            ouvrir(pg, ecran, 500)
            vu = pg.evaluate("document.body.innerText + [...document.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).join(' ')")
            b.ok(t + f'anglais : {ecran}', attendu.lower() in vu.lower(), vu[:200])
            b.ok(t + f'anglais : {ecran}, rien ne déborde', not debordements(pg), debordements(pg))
        ouvrir(pg, 'seance', 500)
        pg.screenshot(path=f'{SHOTS}/en-seance-{th}-{w}.png')
        ouvrir(pg, 'editeur', 500); pg.screenshot(path=f'{SHOTS}/en-editeur-{th}-{w}.png')
        ouvrir(pg, 'programmes', 500); pg.screenshot(path=f'{SHOTS}/en-programmes-{th}-{w}.png')
        FR = r"\b(Séances?|séances?|Lun\.|Sam\.|Ven\.|juil\.|août|déc\.|Septembre|Octobre|septembre|Poids|Charge|Trophées|Progression par)\b"
        for ecran in ('progression', 'perimetre', 'historique', 'detail'):
            ouvrir(pg, ecran, 700)
            vu = pg.evaluate("document.body.innerText")
            reste = [l for l in vu.split('\n') if re.search(FR, l)]
            b.ok(t + f'anglais : {ecran} sans français', not reste, reste[:8])
            b.ok(t + f'anglais : {ecran}, rien ne déborde', not debordements(pg), debordements(pg))
            pg.screenshot(path=f'{SHOTS}/en-{ecran}-{th}-{w}.png')
        b.ok(t + 'dates et graphiques', pg.evaluate("[datesEn('Sam. 10 oct.'), datesEn('Septembre 2026'), datesEn('juil.'), datesEn('84,1 T'), datesEn('Mollets mars')]") == ['Sat 10 Oct', 'September 2026', 'Jul', '84.1 T', 'Mollets mars'])
        FR3 = r"\b(le|la|les|une?|des|tes|ton|ta|sur|dans|Choisis|Touche|Sauvegarde|écran|séances?)\b|[àèêç]"
        for ecran in ('reglages', 'fond', 'invitation', "switchTab('reglages'); openInstallSheet('reglages')", "switchTab('reglages'); openFeedback()", "switchTab('reglages'); openFeedback({type: 'bug'})", "switchTab('historique'); openBackupRestore()", "switchTab('historique'); document.querySelector('#tab-historique .btn').click()"):
            nom = ecran[:70]
            ouvrir(pg, ecran, 800)
            vu = pg.evaluate("(document.querySelector('.sheet-overlay.open') || document.querySelector('.container.active') || document.body).innerText")
            reste = [l for l in vu.split('\n') if re.search(FR3, re.sub(r'MON CARNET DE SALLE|Mon Carnet de Salle|Français|Langue', '', l, flags=re.I))]
            b.ok(t + f'anglais : {nom} sans français', not reste, reste[:8])
            deb = [d for d in debordements(pg) if 'bmc-steam' not in d]   # vapeur décorative de la tasse
            b.ok(t + f'anglais : {nom}, rien ne déborde', not deb, deb)
            if ecran in ('reglages', "switchTab('reglages'); openInstallSheet('reglages')", "switchTab('reglages'); openFeedback()"):
                pg.screenshot(path=f"{SHOTS}/en3-{['reglages','invite','x'].index(ecran) if ecran=='reglages' else ('install' if 'Install' in ecran else 'idee')}-{th}-{w}.png")
        # lot 4 : questionnaire, toutes les propositions, bilan, partage, nouveautés
        FR4 = r"\b(le|la|les|des|tes|ton|ta|sur|dans|une|séances?|semaine|chaque|fois|avec|pour)\b|[àèêéç]"
        propositions = pg.evaluate("""(() => { const out = new Set(), d = document.createElement('div');
          const lire = h => { d.innerHTML = h; translateNode(d); const w = document.createTreeWalker(d, 4); let n; while (n = w.nextNode()) if (n.nodeValue.trim()) out.add(n.nodeValue.trim()); };
          for (let step = 0; step <= 5; step++) for (const level of ['debut', 'mois', 'annees']) { aide = { step, level, gear: 'some', items: [] }; lire(aideHtml()); }
          for (const goal of Object.keys(AIDE_NAMES)) for (const level of ['debut', 'mois', 'annees']) for (const time of [20, 30, 45, 60, 90]) for (const freq of [1, 2, 3, 4, 5, 6]) for (const gear of ['salle', 'none']) {
            aide = { step: 'result', goal, level, time, freq, gear, items: [], detail: true }; aide.result = aideBuild(aide); lire(aideResultHtml()); }
          aide = null; return [...out]; })()""")
        reste = [l for l in propositions if re.search(FR4, l, re.I)]
        b.ok(t + 'anglais : questionnaire et toutes les propositions sans français', not reste, reste[:8])
        pg.evaluate("programDetailOpen = false")
        for nom, js in (('aide', "switchTab('programme'); openAide(); Object.assign(aide, {step: 'result', goal: 'masse', level: 'mois', time: 45, freq: 3, gear: 'salle', items: []}); aide.result = aideBuild(aide); renderAide()"),
                        ('recevoir', "switchTab('programme'); setProgramView('home'); openReceiveProgram()"),
                        ('recu', "encodeProgram(state.programs[0]).then(receiveProgramCode)")):
            ouvrir(pg, js, 700)
            vu = pg.evaluate("(document.querySelector('.modal-overlay, .sheet-overlay.open') || document.querySelector('.container.active')).innerText")
            reste = [l for l in vu.split('\n') if re.search(r"\b(Bilan|Séances?|séances?|Recevoir|reçu|semaine|Ajouter|Annuler)\b", l)]
            b.ok(t + f'anglais : {nom} sans français', not reste, reste[:8])
            b.ok(t + f'anglais : {nom}, rien ne déborde', not debordements(pg), debordements(pg))
            pg.screenshot(path=f'{SHOTS}/en4-{nom}-{th}-{w}.png')
        origine = pg.evaluate("[translateText('Créé avec notre aide le 6 déc. 2026'), translateText('de novembre')]")
        b.ok(t + 'origine du programme et mois du post-it', origine == ['Created with our help on 6 Dec 2026', 'November'], origine)
        nv = pg.evaluate("newsBetween({'1.8.138': ['Bonjour.'], en: {'1.8.138': ['Hello.']}}, '1.8.137', '1.8.138')")
        b.ok(t + 'nouveautés en anglais', nv == ['Hello.'], nv)
        accueil = pg.evaluate("Object.values(GREET).flat().map(x => typeof x === 'function' ? x({de: 'de novembre', Nom: 'Novembre', nom: 'novembre'}) : x).map(s => translateText(s)).filter(s => /[àèêéç]|\\b(la|le|une|ton|On)\\b/.test(s))")
        b.ok(t + 'toutes les phrases d’accueil traduites', not accueil, accueil)
        vide = pg.evaluate("[...document.querySelectorAll('.seance-empty-title, #cancel-edit-btn')].map(e => translateText(e.textContent.trim()))")
        b.ok(t + 'écran sans séance et boutons cachés traduits', vide == ['No workout planned', 'Cancel editing'] or vide == ['Cancel editing', 'No workout planned'], vide)
        sal = pg.evaluate("[translateText('Bonjour Carine'), translateText('Bonsoir Carine'), translateText('Ajoute 2 séries légères au premier exercice de force'), translateText(\"pour t'échauffer\")]")
        b.ok(t + 'salutation avec prénom et phrase d’échauffement', sal == ['Good morning Carine', 'Good evening Carine', 'Add 2 light sets to the first strength exercise', 'to warm up'], sal)
        ouvrir(pg, 'seance', 600)
        w = pg.evaluate("document.getElementById('warmup-note').innerText")
        b.ok(t + 'séance : phrase d’échauffement traduite', 'warm up' in w and 'Ajoute' not in w, w)
        b.ok(t + 'les données gardent les noms du catalogue', pg.evaluate("state.programs[0].sessions.every(s => s.exercises.every(e => CATALOGUE_BY_ID[e.exId]))"))
        ouvrir(pg, 'ajout')
        n, pop = tape('poussées sur bar')
        b.ok(t + 'réglage anglais : liste en anglais, saisie française trouvée', n == ['Dips'] and pop == 'Dips', (n, pop))
        pg.evaluate("openFiche(44)"); pg.wait_for_timeout(300)
        b.ok(t + 'fiche en anglais, nom français dessous', pg.inner_text('#fiche-title') == 'Dips' and pg.inner_text('.exf-alt') == 'Poussées sur barres')
        pg.screenshot(path=f'{SHOTS}/langue-fiche-{th}-{w}.png')
        miss = pg.evaluate("CATALOGUE.filter(e => !FICHES_EN[e.id] || FICHES_EN[e.id].f.length !== FICHES[e.id].f.length || FICHES_EN[e.id].e.length !== (FICHES[e.id].e || []).length).map(e => e.id)")
        b.ok(t + 'toutes les fiches traduites, ligne pour ligne', not miss, miss)
        b.ok(t + 'fiche en anglais : titres, pastilles, bouton', pg.locator('.fiche-sheet .exf-h').all_inner_texts() == ['Do', 'Avoid'] and pg.locator('.exf-chip').first.inner_text() == 'Chest' and pg.inner_text('.fiche-close-btn') == 'Close')
        gap = pg.evaluate("document.querySelector('.exf-chips').getBoundingClientRect().top - document.querySelector('.exf-alt').getBoundingClientRect().bottom")
        b.ok(t + 'nom traduit détaché des pastilles', gap >= 14, gap)
        b.ok(t + 'aucune erreur', not errs, errs[:3])
        ctx.close()
    # premier lancement : anglais si le téléphone n'est pas en français ; un usager déjà là garde le français
    for loc, seed, attendu in (('en-US', False, 'en'), ('de-DE', False, 'en'), ('fr-BE', False, 'fr'), ('en-US', True, 'fr')):
        ctx = br.new_context(locale=loc, viewport={'width': 390, 'height': 844}, service_workers='block')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        if seed: pg.add_init_script("if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state', %s)" % json.dumps(json.dumps(DATA)))
        pg.goto(url + 'index.html'); pg.wait_for_timeout(900)
        vu = pg.evaluate("[getLang(), document.documentElement.lang, document.body.innerText]")
        qui = 'déjà là' if seed else 'nouveau'
        b.ok(f'premier lancement {loc} ({qui}) : {attendu}', vu[:2] == [attendu, attendu], vu[:2])
        if loc == 'en-US' and not seed:
            reste = [l for l in vu[2].split('\n') if re.search(r"\b(Bienvenue|Quel|ton|nom|Commencer|Continuer)\b", l)]
            b.ok('écran du prénom en anglais', not reste and 'Welcome' in vu[2], vu[2][:300])
            pg.screenshot(path=f'{SHOTS}/premier-en.png')
        b.ok(f'premier lancement {loc} : aucune erreur', not errs, errs[:3])
        ctx.close()
sys.exit(b.fin())
