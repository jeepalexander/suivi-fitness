"""Rappels pour la montre (23 déc. 2026, co-auteur : Claude) : carte « Rappels pour la montre » des Réglages (Affichés /
Masqués, masqués par défaut, gardé après rechargement) ; affichés : un volet après « C'est parti » (pas à la reprise
d'une séance), un autre une fois la séance enregistrée, avant « Bravo ! » ; masqués : aucun volet. Plus de phrase fixe
dans la séance. 390 et 360 px, clair et sombre, puis en anglais. Captures dans /tmp/rappel_montre."""
import os, sys
from harness import Srv, sync_playwright, newpage, ouvrir, debordements, Bilan, variantes

OUT = '/tmp/rappel_montre'
os.makedirs(OUT, exist_ok=True)
b = Bilan()
PARTI = "switchTab('programme'); setProgramView('home'); startSeance()"
VOLET = '#ask-overlay.open .montre-ask'
COCHER = "document.querySelectorAll('.set-row:not(.done) .btn-check-set').forEach(b=>b.click())"
CHOISI = "[...document.querySelectorAll('#montre-choice button')].filter(b=>b.classList.contains('active')&&b.getAttribute('aria-checked')==='true').map(b=>b.dataset.montreChoice).join()"
NB = 'state.history.length'


def valider(pg):
    pg.evaluate(COCHER); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('submit-workout-btn').click()"); pg.wait_for_timeout(500)


with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, theme in variantes():
        tag = f'[{w} {theme}] '
        ctx, pg, errs = newpage(br, w, 844, pref=theme, scheme=theme, native_dialogs=False)
        pg.goto(url + 'index.html'); pg.wait_for_timeout(800)
        b.ok(tag + 'plus de phrase fixe dans la séance', pg.locator('.watch-memo').count() == 0
             and 'montre' not in pg.evaluate("document.getElementById('tab-seance').textContent"))
        ouvrir(pg, 'reglages', 300)
        b.ok(tag + 'carte dans Réglages, masqués par défaut', pg.is_visible('.montre-card') and pg.evaluate(CHOISI) == 'off', pg.evaluate(CHOISI))

        # Masqués : ni au début, ni à la fin
        n = pg.evaluate(NB)
        ouvrir(pg, PARTI, 300)
        b.ok(tag + "masqués : rien après « C'est parti »", pg.locator(VOLET).count() == 0 and pg.evaluate('seanceInProgress()'))
        valider(pg)
        b.ok(tag + 'masqués : « Bravo ! » tout de suite', pg.locator(VOLET).count() == 0 and pg.is_visible('#finish-overlay') and pg.evaluate(NB) == n + 1)
        pg.click('.finish-ok'); pg.wait_for_timeout(300)

        # Affichés
        ouvrir(pg, 'reglages', 300)
        pg.click('#montre-choice [data-montre-choice="on"]')
        b.ok(tag + '« Affichés » choisi', pg.evaluate(CHOISI) == 'on')
        b.ok(tag + 'Réglages sans débordement', not debordements(pg), debordements(pg))
        pg.evaluate("document.querySelector('.montre-card').scrollIntoView({block:'center'})")
        pg.screenshot(path=f'{OUT}/{w}_{theme}_reglages.png')
        pg.reload(); pg.wait_for_timeout(800)
        b.ok(tag + 'choix gardé après rechargement', pg.evaluate(CHOISI) == 'on')
        ouvrir(pg, PARTI, 400)
        t = pg.inner_text(VOLET) if pg.locator(VOLET).count() else ''
        b.ok(tag + 'début : volet « démarrer ta montre »', "N'oublie pas de démarrer ta montre" in t and 'avant ta première série' in t, t)
        b.ok(tag + 'début : la séance est déjà lancée, rien ne déborde', pg.evaluate('seanceInProgress()') and not debordements(pg), debordements(pg))
        pg.screenshot(path=f'{OUT}/{w}_{theme}_debut.png')
        pg.click('#ask-ok'); pg.wait_for_timeout(200)
        b.ok(tag + '« OK » ferme le volet, sur la séance', pg.locator(VOLET).count() == 0 and pg.evaluate('document.body.dataset.tab') == 'seance')
        ouvrir(pg, PARTI, 300)
        b.ok(tag + 'reprise de la séance : pas de nouveau rappel', pg.locator(VOLET).count() == 0)
        n = pg.evaluate(NB)
        valider(pg)
        t = pg.inner_text(VOLET) if pg.locator(VOLET).count() else ''
        b.ok(tag + "fin : volet « arrêter ta montre », avant « Bravo ! »", "N'oublie pas d'arrêter ta montre" in t and pg.locator('#finish-overlay').count() == 0, t)
        b.ok(tag + 'fin : séance déjà enregistrée, « Nouvelle version » attend', pg.evaluate(NB) == n + 1 and pg.evaluate('saveInProgress()'))
        pg.screenshot(path=f'{OUT}/{w}_{theme}_fin.png')
        pg.click('#ask-ok'); pg.wait_for_timeout(300)
        b.ok(tag + '« OK » : « Bravo ! » s\'affiche', pg.is_visible('#finish-overlay'))
        pg.click('.finish-ok'); pg.wait_for_timeout(300)
        b.ok(tag + 'puis Historique, une seule séance ajoutée', pg.evaluate('document.body.dataset.tab') == 'historique' and pg.evaluate(NB) == n + 1)

        # Modifier une ancienne séance : aucun rappel
        ouvrir(pg, 'detail', 300)
        pg.click('#modal-edit-btn'); pg.wait_for_timeout(400)
        b.ok(tag + "modifier une ancienne séance : aucun rappel à l'ouverture", pg.evaluate('editingOriginalId !== null') and pg.locator(VOLET).count() == 0)
        pg.evaluate("document.getElementById('submit-workout-btn').click()"); pg.wait_for_timeout(500)
        b.ok(tag + "modification enregistrée : aucun rappel", pg.evaluate('editingOriginalId === null') and pg.locator(VOLET).count() == 0)
        b.ok(tag + 'aucune erreur', not errs, errs)
        ctx.close()

    # Touche sur le voile = « OK » : « Bravo ! » vient quand même ; textes anglais
    ctx, pg, errs = newpage(br, 390, 844, native_dialogs=False)
    pg.add_init_script("localStorage.setItem('h49_montre','on');localStorage.setItem('h49_lang','en')")
    pg.goto(url + 'index.html'); pg.wait_for_timeout(800)
    ouvrir(pg, PARTI, 400)
    b.ok('[anglais] début', 'start your watch' in pg.inner_text(VOLET), pg.inner_text(VOLET))
    pg.mouse.click(195, 60); pg.wait_for_timeout(200)
    valider(pg)
    b.ok('[anglais] fin', 'stop your watch' in pg.inner_text(VOLET), pg.inner_text(VOLET))
    pg.mouse.click(195, 60); pg.wait_for_timeout(300)
    b.ok('voile touché : « Bravo ! » s\'affiche', pg.is_visible('#finish-overlay'))
    b.ok('aucune erreur (anglais)', not errs, errs)
    br.close()

sys.exit(b.fin())
