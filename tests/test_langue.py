"""Langue (socle) : noms français affichés dans la liste d'ajout, recherche en début de mot en français et en anglais,
pop-up de traduction dès 2 lettres sur le titre, réglage Français / English avec drapeaux. 390 et 360 px, clair et sombre."""
import os, re, sys
from harness import Srv, newpage, sync_playwright, ouvrir, debordements, Bilan, variantes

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
        with pg.expect_navigation():
            pg.click('[data-lang-choice="en"]')
        pg.wait_for_timeout(600)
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
sys.exit(b.fin())
