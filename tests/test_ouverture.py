"""1.8.212 : animation d'ouverture de l'écran Programmes (fond, haut, menu, programmes), réglée par elle sur le prototype.
Désactivée sous les tests automatiques (navigator.webdriver) sauf window.__ouvertureTest ; « réduire les animations » :
fondu court sans mouvement ; rien ne reste masqué."""
from harness import *

res = []


def check(name, ok, extra=''):
    res.append(bool(ok))
    print(('OK   ' if ok else 'ÉCHEC'), name, extra)


# 1.8.250 : les animations sans fin (« C'est parti », « Offrir un café ») ne font pas partie de l'ouverture : écartées
ANIMS = """()=>{const q=s=>document.querySelector(s);const n=el=>el?el.getAnimations().length:0;
const ov=[...document.querySelectorAll('#program-overview > *')].filter(e=>!e.matches('.prog-greet,.prog-spacer'));
return {cls:document.documentElement.classList.contains('ouverture'),fond:n(q('#app-wallpaper')),haut:n(q('header')),
greet:n(q('.prog-greet')),menu:n(q('nav')),prog:ov.filter(e=>n(e)).length,
max:Math.max(0,...document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.effect.getTiming().delay+a.effect.getTiming().duration))}}"""
OPAC = """()=>['#app-wallpaper','header','main','nav','.prog-tile'].map(s=>{const e=document.querySelector(s);return e?getComputedStyle(e).opacity:'-'})"""

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    # 1. Tests automatiques ordinaires : aucune animation, rien de masqué
    ctx, pg, errs = newpage(br)
    pg.add_init_script("localStorage.setItem('h49_wallpaper','bienvenue')")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(600)
    a = pg.evaluate(ANIMS)
    check('sans __ouvertureTest : pas d\'animation', not a['cls'] and a['menu'] == 0 and a['haut'] == 0, a)
    ctx.close()
    # 2. Animation demandée : chaque groupe animé, puis tout visible
    ctx, pg, errs = newpage(br)
    pg.add_init_script("window.__ouvertureTest=1;localStorage.setItem('h49_wallpaper','bienvenue')")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(150)
    a = pg.evaluate(ANIMS)
    check('animation : fond, haut, salutation, menu et programmes animés',
          not a['cls'] and a['fond'] and a['haut'] and a['greet'] and a['menu'] and a['prog'] >= 2, a)
    check('durée totale réglée (1,37 s)', abs(a['max'] - 1370) < 5, a['max'])
    rot = pg.evaluate("getComputedStyle(document.querySelector('.prog-greet')).transform")
    check('salutation : rotation de -2° gardée pendant l\'animation (1.8.213)', rot.startswith('matrix(') and abs(float(rot[7:].split(',')[1])) > 0.03, rot)
    o = pg.evaluate(OPAC)
    check('au départ : programmes encore invisibles', float(pg.evaluate("getComputedStyle(document.querySelector('.prog-tile')).opacity")) < 0.05, o)
    # les boutons sont utilisables pendant l'animation
    pg.evaluate("switchTab('historique')"); pg.wait_for_timeout(100)
    check('onglet utilisable pendant l\'animation', pg.evaluate("document.body.dataset.tab") == 'historique')
    pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(1600)
    o = pg.evaluate(OPAC)
    check('à la fin : tout est visible', all(x in ('1', '-') for x in o) and not pg.evaluate("document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity).length"), o)
    check('aucune erreur', not errs, errs)
    ctx.close()
    # 3. Réduire les animations : fondu court, sans mouvement
    ctx, pg, errs = newpage(br)
    pg.emulate_media(reduced_motion='reduce')
    pg.add_init_script("window.__ouvertureTest=1;localStorage.setItem('h49_wallpaper','bienvenue')")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(150)
    a = pg.evaluate(ANIMS)
    mouv = pg.evaluate("document.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.translate&&!/^0(px)? 0(px)?$|^0px$|^0$/.test(k.translate)))")
    check('réduire les animations : court et sans mouvement', a['max'] <= 300 and not mouv, (a, mouv))
    pg.wait_for_timeout(400)
    check('réduire les animations : tout visible ensuite', all(x in ('1', '-') for x in pg.evaluate(OPAC)))
    ctx.close()
    # 4. Autre écran que l'accueil au démarrage (retour Google) : rien de masqué
    ctx, pg, errs = newpage(br)
    pg.add_init_script("window.__ouvertureTest=1")
    pg.goto(base + 'index.html#state=x&error=access_denied'); pg.wait_for_timeout(1500)
    check('retour Google : pas d\'animation, rien de masqué', not pg.evaluate("document.documentElement.classList.contains('ouverture')")
          and all(x in ('1', '-') for x in pg.evaluate(OPAC)[:4]), pg.evaluate(OPAC))
    ctx.close()

print(f"\n{sum(res)}/{len(res)} vérifications réussies")
sys.exit(0 if all(res) else 1)
