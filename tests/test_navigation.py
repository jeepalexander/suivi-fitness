"""Nouvelle navigation (1.8.95, co-auteur : Claude) : la Séance se range sous Programmes.
Menu Programmes · Progression · Historique · Réglages ; « C'est parti » ouvre la séance et lance son chrono ; la flèche retour
ramène à l'accueil (Programmes reste allumé) ; pendant la séance, le bouton vert de la tuile montre la durée et une flèche
et ramène dans la séance ; modifier une séance de l'Historique : Historique allumé, la flèche y ramène ; mise en mémoire
avec la boîte d'archive. 390 et 360 px, clair et sombre. Captures dans /tmp/navigation."""
import os, re, sys
from harness import Srv, sync_playwright, newpage, ouvrir, debordements, Bilan, variantes

OUT = '/tmp/navigation'
os.makedirs(OUT, exist_ok=True)
actif = "[...document.querySelectorAll('nav button.active')].map(b=>b.id).join()"
b = Bilan()
with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, theme in variantes():
        tag = f'[{w} {theme}] '
        ctx, pg, errs = newpage(br, w, 844, pref=theme, scheme=theme)
        pg.goto(url + 'index.html'); pg.wait_for_timeout(800)
        pg.evaluate("localStorage.removeItem('workout_start_time'); localStorage.removeItem('h49_draft'); goProgramsHome()"); pg.wait_for_timeout(300)
        b.ok(tag + 'menu : Programmes · Progression · Trophées · Réglages', pg.evaluate("[...document.querySelectorAll('nav button')].map(b=>b.textContent.trim()).join(' · ')") == 'Programmes · Progression · Trophées · Réglages')
        b.ok(tag + 'tuile : « C\'est parti », bouton de mise en mémoire avec la boîte d\'archive',
             pg.inner_text('.prog-tile .btn-start') == "C'est parti" and pg.locator('.prog-tile .prog-pause-btn svg.archive-ico').count() == 1
             and pg.locator('.prog-mem-title svg.archive-ico').count() == 1)
        pg.screenshot(path=f'{OUT}/{w}_{theme}_1_accueil.png')
        pg.click('.prog-tile .btn-start'); pg.wait_for_timeout(1300)
        b.ok(tag + '« C\'est parti » : séance ouverte, chrono lancé, Programmes allumé',
             pg.evaluate("document.body.dataset.tab") == 'seance' and pg.evaluate("localStorage.getItem('workout_start_time')") is not None
             and pg.inner_text('#workout-duration-display') != '00:00' and pg.evaluate(actif) == 'nav-programme', (pg.inner_text('#workout-duration-display'), pg.evaluate(actif)))
        b.ok(tag + 'flèche retour à la place de l\'icône du programme, sans débordement',
             pg.is_visible('#seance-back') and not pg.is_visible('#seance-prog-ico') and not debordements(pg), debordements(pg))
        pg.screenshot(path=f'{OUT}/{w}_{theme}_2_seance.png')
        pg.click('#seance-back'); pg.wait_for_timeout(1200)
        txt = pg.inner_text('.prog-tile .btn-start')
        b.ok(tag + 'retour : accueil, la tuile montre la durée et une flèche (séance qui continue)',
             pg.evaluate("document.body.dataset.tab") == 'programme' and re.fullmatch(r'\d\d:\d\d', txt.strip()) and pg.locator('.prog-tile .btn-start.running svg').count() == 1
             and pg.evaluate("localStorage.getItem('workout_start_time')") is not None, txt)
        t1 = txt.strip(); pg.wait_for_timeout(1500)
        b.ok(tag + 'la durée de la tuile avance', pg.inner_text('.prog-tile .btn-start').strip() != t1)
        b.ok(tag + 'accueil sans débordement avec la durée', not debordements(pg), debordements(pg))
        pg.screenshot(path=f'{OUT}/{w}_{theme}_3_accueil_en_cours.png')
        pg.click('.prog-tile .btn-start'); pg.wait_for_timeout(400)
        b.ok(tag + 'la tuile ramène dans la séance', pg.evaluate("document.body.dataset.tab") == 'seance')
        pg.click('#nav-programme'); pg.wait_for_timeout(300)
        b.ok(tag + 'le bouton Programmes du menu ramène aussi à l\'accueil', pg.evaluate("document.body.dataset.tab") == 'programme' and pg.evaluate("programView") == 'home')
        # Réglages : onglet allumé, pas de « Retour »
        pg.click('#nav-reglages'); pg.wait_for_timeout(300)
        b.ok(tag + 'Réglages : onglet allumé, aucun « Retour »', pg.evaluate(actif) == 'nav-reglages' and not pg.evaluate("!!document.getElementById('settings-back')"))
        pg.screenshot(path=f'{OUT}/{w}_{theme}_4_reglages.png')
        # 1.8.114 : pendant la séance, le menu montre un point vert clignotant et la durée à la place de « Programmes »
        lab = pg.inner_text('#nav-programme .nav-label').strip()
        b.ok(tag + 'séance en cours : durée et point vert dans le menu, à la place de « Programmes »',
             re.fullmatch(r'\d\d:\d\d', lab) and pg.is_visible('#nav-programme .nav-live')
             and pg.evaluate("getComputedStyle(document.querySelector('#nav-programme .nav-live'), '::after').animationName") == 'histBlink', lab)
        b.ok(tag + 'menu sans débordement avec le point vert', not debordements(pg), debordements(pg))
        pg.evaluate("localStorage.setItem('workout_start_time', String(Date.now() - 754000))")
        pg.click('#nav-programme'); pg.wait_for_timeout(1200)
        b.ok(tag + 'depuis Réglages, Programmes ramène dans la séance en cours', pg.evaluate("document.body.dataset.tab") == 'seance' and pg.evaluate(actif) == 'nav-programme')
        b.ok(tag + 'la durée continue (séance sans série touchée)', pg.inner_text('#workout-duration-display').startswith('12:3')
             and pg.inner_text('#nav-programme .nav-label').startswith('12:3'), (pg.inner_text('#workout-duration-display'), pg.inner_text('#nav-programme .nav-label')))
        pg.click('#nav-progression'); pg.wait_for_timeout(300); pg.click('#nav-programme'); pg.wait_for_timeout(400)
        b.ok(tag + 'depuis Progression aussi', pg.evaluate("document.body.dataset.tab") == 'seance')
        pg.evaluate("resetWorkoutTimer()"); pg.wait_for_timeout(200)
        b.ok(tag + 'fin ou annulation de la séance : « Programmes » revient, sans point vert',
             pg.inner_text('#nav-programme .nav-label').strip() == 'Programmes' and not pg.is_visible('#nav-programme .nav-live'))
        pg.click('#nav-reglages'); pg.wait_for_timeout(200); pg.click('#nav-programme'); pg.wait_for_timeout(300)
        b.ok(tag + 'sans séance, Programmes ramène à l\'accueil', pg.evaluate("document.body.dataset.tab") == 'programme' and pg.evaluate("programView") == 'home')
        # Modifier une séance de l'Historique
        pg.click('#nav-progression'); pg.wait_for_timeout(300); pg.click('#history-btn'); pg.wait_for_timeout(300)
        pg.evaluate("openSessionModal(state.history.length - 1)"); pg.wait_for_timeout(300)
        pg.evaluate("editSession()") if pg.evaluate("typeof editSession === 'function'") else pg.click('#modal-edit-btn')
        pg.wait_for_timeout(500)
        b.ok(tag + 'modifier une séance (Historique) : Progression allumée', pg.evaluate("document.body.dataset.tab") == 'seance' and pg.evaluate(actif) == 'nav-progression', pg.evaluate(actif))
        pg.click('#edit-banner .ed-back'); pg.wait_for_timeout(300)
        b.ok(tag + 'la flèche ramène à l\'Historique', pg.evaluate("document.body.dataset.tab") == 'historique')
        # 1.8.137 : la flèche annule la modification ; « C'est parti » ouvre la séance du programme, avec sa durée
        b.ok(tag + 'la flèche annule la modification', pg.evaluate("editingOriginalId") is None)
        pg.click('#nav-programme'); pg.wait_for_timeout(300)
        pg.click('.prog-tile .btn-start'); pg.wait_for_timeout(1300)
        b.ok(tag + 'après une modification, « C\'est parti » : séance du programme, durée dans le menu',
             pg.evaluate("editingOriginalId") is None and pg.evaluate(actif) == 'nav-programme'
             and re.fullmatch(r'\d\d:\d\d', pg.inner_text('#nav-programme .nav-label').strip()) and pg.is_visible('#nav-programme .nav-live'),
             (pg.evaluate(actif), pg.inner_text('#nav-programme .nav-label')))
        # 1.8.137 : modifier une ancienne séance pendant une séance en cours : double confirmation (son choix)
        debut = pg.evaluate("localStorage.getItem('workout_start_time')")
        pg.evaluate("window.__askLog = []; window.__askHookSave = window.__askHook; window.__askHook = o => { __askLog.push(o.title); return false }; null")
        pg.click('#nav-progression'); pg.wait_for_timeout(300); pg.click('#history-btn'); pg.wait_for_timeout(300)
        pg.evaluate("openSessionModal(state.history.length - 1)"); pg.wait_for_timeout(300)
        pg.click('#modal-edit-btn'); pg.wait_for_timeout(500)
        b.ok(tag + 'modifier pendant une séance : « Modifier … ? », refusé : séance en cours intacte',
             pg.evaluate("__askLog")[:1] and pg.evaluate("__askLog")[0].startswith('Modifier') and pg.evaluate("editingOriginalId") is None
             and pg.evaluate("localStorage.getItem('workout_start_time')") == debut, pg.evaluate("__askLog"))
        pg.evaluate("__askLog = []; window.__askHook = o => { __askLog.push(o.title); return true }; null")
        pg.evaluate("openSessionModal(state.history.length - 1)"); pg.wait_for_timeout(300)
        pg.click('#modal-edit-btn'); pg.wait_for_timeout(500)
        b.ok(tag + 'accepté deux fois : « Perdre la séance en cours ? », modification ouverte, chrono arrêté',
             pg.evaluate("__askLog") == [pg.evaluate("__askLog")[0], 'Perdre la séance en cours ?'] and pg.evaluate("editingOriginalId") is not None
             and pg.evaluate("localStorage.getItem('workout_start_time')") is None and not pg.is_visible('#nav-programme .nav-live'), pg.evaluate("__askLog"))
        pg.evaluate("window.__askHook = window.__askHookSave; null")
        pg.click('#edit-banner .ed-back'); pg.wait_for_timeout(400)
        # 1.8.137 : une séance lancée sans série touchée survit au rechargement de l'app (retour d'une autre app)
        pg.click('#nav-programme'); pg.wait_for_timeout(300)
        pg.click('.prog-tile .btn-start'); pg.wait_for_timeout(600)
        pg.evaluate("clearDraft(); localStorage.setItem('workout_start_time', String(Date.now() - 300000))")
        pg.reload(); pg.wait_for_timeout(1500)
        b.ok(tag + 'rechargement sans brouillon : la séance continue (durée dans le menu et sur la tuile)',
             pg.inner_text('#nav-programme .nav-label').startswith('05:') and pg.inner_text('.prog-tile .btn-start').strip().startswith('05:'),
             (pg.inner_text('#nav-programme .nav-label'), pg.inner_text('.prog-tile .btn-start')))
        pg.evaluate("localStorage.setItem('workout_start_time', String(Date.now() - 4 * 3600000))")
        pg.reload(); pg.wait_for_timeout(1500)
        b.ok(tag + 'plus de 3 h sans brouillon : séance oubliée', pg.evaluate("localStorage.getItem('workout_start_time')") is None
             and pg.inner_text('#nav-programme .nav-label').strip() == 'Programmes')
        b.ok(tag + 'aucune erreur JavaScript', not errs, errs)
        ctx.close()
    br.close()
sys.exit(b.fin())
