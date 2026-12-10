"""1.8.116 (co-auteur : Claude) : activer ou réactiver un autre programme pendant une séance demande une double
confirmation, car la séance en cours est perdue. Sans séance en cours, l'activation reste directe."""
import json, sys
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else extra)

ASK = "(()=>{const o=document.getElementById('ask-overlay');return o&&o.classList.contains('open')?o.innerText:''})()"
SECOND = """(()=>{const p=JSON.parse(JSON.stringify(state.programs[0]));p.id='p2';p.name='Force 5x5';p.status='paused';
  p.pausedAt=new Date().toISOString();state.programs.push(p);saveState();memListOpen=true;renderProgramOverview()})()"""

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for w, theme in ((390, 'light'), (360, 'dark')):
        ctx, pg, errs = newpage(br, w=w, pref=theme, native_dialogs=False)
        pg.goto(url); pg.wait_for_timeout(700)
        tag = f'{w} px {theme} : '
        pg.evaluate("switchTab('programme'); setProgramView('home')"); pg.wait_for_timeout(200)
        first = pg.evaluate("getActiveProgram().id")
        pg.evaluate(SECOND); pg.wait_for_timeout(200)
        # sans séance : directement
        pg.click(".mem-tile[data-pid='p2'] .mem-btn"); pg.wait_for_timeout(300)
        ok(tag + "sans séance en cours : activé directement, sans volet", pg.evaluate("getActiveProgram().id") == 'p2' and not pg.evaluate(ASK))
        pg.evaluate(f"memListOpen=true; activateProgram('{first}')"); pg.wait_for_timeout(300)
        # séance en cours
        pg.evaluate("startSeance()"); pg.wait_for_timeout(400)
        pg.evaluate("""(()=>{const it=document.querySelector('#exercises-list .exercise-item');if(!it.classList.contains('open'))it.querySelector('.ex-toggle').click()})()""")
        pg.fill('#exercises-list .exercise-item.open .weight-input', '30'); pg.wait_for_timeout(2300)
        pg.evaluate("switchTab('programme'); setProgramView('home'); memListOpen=true; renderProgramOverview()"); pg.wait_for_timeout(250)
        start = pg.evaluate("localStorage.getItem('workout_start_time')")
        ok(tag + "séance en cours avec un brouillon", start and pg.evaluate("localStorage.getItem('h49_draft')!==null"))
        # 1re confirmation, puis renoncer
        pg.click(".mem-tile[data-pid='p2'] .mem-btn"); pg.wait_for_timeout(250)
        t = pg.evaluate(ASK)
        ok(tag + "1er volet : avertit que la séance sera perdue", 'Activer « Force 5x5 » ?' in t and 'sera perdue' in t and 'Non, revenir à la séance' in t, t)
        pg.screenshot(path=f'/tmp/claude-0/activer_1_{w}_{theme}.png')
        pg.click('#ask-cancel'); pg.wait_for_timeout(250)
        ok(tag + "1er « Non, revenir à la séance » : rien ne change", pg.evaluate("getActiveProgram().id") == first and pg.evaluate("localStorage.getItem('workout_start_time')") == start)
        # 1re oui, 2e non
        pg.click(".mem-tile[data-pid='p2'] .mem-btn"); pg.wait_for_timeout(250); pg.click('#ask-ok'); pg.wait_for_timeout(300)
        t = pg.evaluate(ASK)
        ok(tag + "2e volet : demande de confirmer la perte", 'Perdre la séance en cours ?' in t and 'Oui, perdre la séance' in t and 'Non, revenir à la séance' in t, t)
        pg.screenshot(path=f'/tmp/claude-0/activer_2_{w}_{theme}.png')
        pg.click('#ask-cancel'); pg.wait_for_timeout(250)
        ok(tag + "2e « Non, revenir à la séance » : programme, chrono et brouillon gardés", pg.evaluate("getActiveProgram().id") == first
           and pg.evaluate("localStorage.getItem('workout_start_time')") == start and pg.evaluate("localStorage.getItem('h49_draft')!==null"))
        # fond du volet = renoncer
        pg.click(".mem-tile[data-pid='p2'] .mem-btn"); pg.wait_for_timeout(250); pg.click('#ask-ok'); pg.wait_for_timeout(300)
        pg.mouse.click(5, 5); pg.wait_for_timeout(250)
        ok(tag + "toucher le fond du 2e volet : renoncer", pg.evaluate("getActiveProgram().id") == first and pg.evaluate("localStorage.getItem('workout_start_time')") == start)
        # deux oui
        pg.click(".mem-tile[data-pid='p2'] .mem-btn"); pg.wait_for_timeout(250); pg.click('#ask-ok'); pg.wait_for_timeout(300)
        pg.click('#ask-ok'); pg.wait_for_timeout(400)
        hist = pg.evaluate("state.history.length")
        ok(tag + "deux confirmations : nouveau programme actif, séance arrêtée, brouillon effacé",
           pg.evaluate("getActiveProgram().id") == 'p2' and pg.evaluate("localStorage.getItem('workout_start_time')===null")
           and pg.evaluate("localStorage.getItem('h49_draft')===null") and not pg.evaluate("seanceInProgress()"))
        ok(tag + "la séance perdue n'est pas dans l'historique", pg.evaluate("state.history.length") == hist)
        ok(tag + "menu : « Programmes » revient, plus de point vert", 'Programmes' in pg.inner_text('#nav-programme') and not pg.is_visible('#nav-programme .nav-live'))
        ok(tag + "aucune erreur JavaScript", not errs, errs)
        ctx.close()
    br.close()
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
