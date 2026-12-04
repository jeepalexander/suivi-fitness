"""1.8.135 (co-auteur : Claude) : thème sombre par défaut pour les nouveaux usagers seulement.
Nouvel usager (aucune donnée) : sombre, dès le premier affichage, carte « Thème » sur « Sombre ».
Usager déjà là qui n'avait jamais choisi : reste en clair (« light » écrit une fois pour toutes, il ne bascule pas
plus tard). Un choix déjà fait (clair, sombre, auto) n'est jamais touché."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Srv, newpage, sync_playwright

OK = True
def check(label, cond, detail=''):
    global OK
    print(('  OK  ' if cond else '  ÉCHEC ') + label + ('' if cond else f'  -> {detail}'))
    OK = OK and bool(cond)

ETAT = "({theme:document.documentElement.getAttribute('data-theme'), cle:localStorage.getItem('h49_theme'), barre:document.querySelector('meta[name=\"theme-color\"]').content, choix:(document.querySelector('#theme-choice [aria-checked=\"true\"], #theme-choice .active')||{}).dataset})"

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    # Nouvel usager, téléphone en clair : sombre quand même
    ctx, pg, errs = newpage(br, seed=False, scheme='light')
    premier = []
    pg.add_init_script("document.addEventListener('DOMContentLoaded',()=>{window.__premier=document.documentElement.getAttribute('data-theme')})")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(700)
    e = pg.evaluate(ETAT)
    check("nouvel usager : sombre dès le premier affichage", pg.evaluate("window.__premier") == 'dark' and e['theme'] == 'dark', e)
    check("nouvel usager : « dark » écrit une fois pour toutes", e['cle'] == 'dark', e)
    check("nouvel usager : barre du téléphone sombre", e['barre'].upper() == '#0E0E11', e)
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(200)
    ch = pg.evaluate("[...document.querySelectorAll('#theme-choice [data-theme-choice]')].filter(b=>b.classList.contains('active')||b.getAttribute('aria-checked')==='true').map(b=>b.dataset.themeChoice)")
    check("nouvel usager : « Sombre » choisi dans les Réglages", ch == ['dark'], ch)
    pg.evaluate("localStorage.setItem('h49_state', JSON.stringify({programs:[],history:[],userName:'Test'}))")
    pg.reload(); pg.wait_for_timeout(600)
    e = pg.evaluate(ETAT)
    check("nouvel usager après son prénom : reste en sombre", e['theme'] == 'dark' and e['cle'] == 'dark', e)
    check("aucune erreur", not errs, errs)
    ctx.close()

    # Usager déjà là, jamais de choix : reste en clair, pour toujours
    ctx, pg, errs = newpage(br, scheme='dark')
    pg.goto(base + 'index.html'); pg.wait_for_timeout(700)
    e = pg.evaluate(ETAT)
    check("usager déjà là sans choix : reste en clair (même téléphone en sombre)", e['theme'] == 'light' and e['cle'] == 'light', e)
    pg.reload(); pg.wait_for_timeout(500)
    check("usager déjà là : toujours clair au lancement suivant", pg.evaluate(ETAT)['theme'] == 'light')
    ctx.close()

    # Choix déjà faits : inchangés
    for pref, scheme, attendu in (('dark', 'light', 'dark'), ('light', 'dark', 'light'), ('auto', 'dark', 'dark'), ('auto', 'light', 'light')):
        ctx, pg, errs = newpage(br, pref=pref, scheme=scheme)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
        e = pg.evaluate(ETAT)
        check(f"choix « {pref} » (téléphone {scheme}) gardé", e['cle'] == pref and e['theme'] == attendu, e)
        ctx.close()
    br.close()

print('\nRÉSULTAT :', 'tout passe' if OK else 'des contrôles échouent')
sys.exit(0 if OK else 1)
