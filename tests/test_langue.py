"""Langue (socle) : noms français affichés dans la liste d'ajout, recherche en début de mot en français et en anglais,
pop-up de traduction dès 2 lettres sur le titre, réglage Français / English avec drapeaux. 390 et 360 px, clair et sombre."""
import os, sys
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
        pg.click('[data-lang-choice="en"]')
        ouvrir(pg, 'ajout')
        n, pop = tape('poussées sur bar')
        b.ok(t + 'réglage anglais : liste en anglais, saisie française trouvée', n == ['Dips'] and pop == 'Dips', (n, pop))
        pg.evaluate("openFiche(44)"); pg.wait_for_timeout(300)
        b.ok(t + 'fiche en anglais, nom français dessous', pg.inner_text('#fiche-title') == 'Dips' and pg.inner_text('.exf-alt') == 'Poussées sur barres')
        pg.screenshot(path=f'{SHOTS}/langue-fiche-{th}-{w}.png')
        b.ok(t + 'aucune erreur', not errs, errs[:3])
        ctx.close()
sys.exit(b.fin())
