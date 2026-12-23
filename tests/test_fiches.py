"""Fiches d'exercice (1.7.84) : appui long sur n'importe quelle image d'exercice → fiche (grande image, groupe,
séries, temps de repos, « Bien faire », « À éviter », Fermer). Une fiche par exercice du catalogue. 1.8.118 : le toucher
simple sur l'image ouvre aussi la fiche (sans ouvrir la ligne ni cocher l'exercice) ; la fiche s'ouvre au-dessus d'un
volet (Ajouter un exercice) sans le fermer. 390 et 360 px, clair et sombre."""
import sys
from harness import Srv, newpage, sync_playwright, OVERFLOW_JS

res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])


def long_press(pg, sel, ms=650):
    b = pg.locator(sel).first.bounding_box()
    x, y = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
    pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(ms); pg.mouse.up(); pg.wait_for_timeout(250)


FICHE_OPEN = "!!document.querySelector('#fiche-overlay.open .fiche-sheet')"

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        for w in (390, 360):
            tag = f'[{scheme} {w}] '
            ctx, pg, errs = newpage(br, w=w, pref=scheme, scheme=scheme)
            pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
            if scheme == 'light' and w == 390:
                miss = pg.evaluate("CATALOGUE.filter(e => !FICHES[e.id] || !FICHES[e.id].f.length || !FICHES[e.id].m).map(e => e.name)")
                ok('une fiche complète pour chaque exercice du catalogue', not miss, miss)
            # Séance : toucher simple = ouvre la ligne ; appui long = fiche, sans ouvrir la ligne
            pg.evaluate("switchTab('seance'); 0"); pg.wait_for_timeout(400)
            badge = '#exercises-list .exercise-item .ex-icon-badge'
            open_before = pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item.open')].length")
            long_press(pg, badge)
            ok(tag + 'Séance : appui long sur l\'image → fiche', pg.evaluate(FICHE_OPEN))
            name = pg.evaluate("document.querySelector('#exercises-list .exercise-item .ex-icon-badge [data-ex]').dataset.ex")
            ok(tag + 'fiche au nom de l\'exercice, avec Bien faire / À éviter, sans Muscles',
               pg.inner_text('#fiche-title') == name and pg.locator('.fiche-sheet .exf-h').count() == 2 and pg.locator('.fiche-sheet ol.exf-list li').count() >= 4, name)
            ok(tag + 'l\'appui long n\'a pas ouvert ni fermé la ligne', pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item.open')].length") == open_before)
            ov = pg.evaluate(OVERFLOW_JS)
            ok(tag + 'fiche : rien ne déborde', ov['docW'] <= ov['vw'], ov)
            pg.screenshot(path=f"{__import__('os').environ.get('SHOTS_DIR', '/tmp')}/fiche-{scheme}-{w}.png")
            pg.click('.fiche-sheet .fiche-close-btn'); pg.wait_for_timeout(200)
            ok(tag + 'Fermer referme la fiche', not pg.evaluate(FICHE_OPEN))
            long_press(pg, badge)
            # 1.8.19 : plus de croix ; « Fermer » fixe en bas de l'écran, en noir (primary-strong), même fiche défilée
            ok(tag + 'pas de croix ni de barre grise, « Fermer » fixe en bas', pg.locator('.fiche-sheet .fiche-close').count() == 0 and pg.locator('.sheet-grip').count() == 0
               and pg.evaluate("(()=>{const s=document.querySelector('.fiche-sheet');s.scrollTop=0;const b=document.querySelector('.fiche-close-btn').getBoundingClientRect();return Math.abs(innerHeight-b.bottom)<=60 && b.top>innerHeight/2})()"))
            ok(tag + '« Fermer » en couleurs inversées', pg.evaluate("getComputedStyle(document.querySelector('.fiche-close-btn')).backgroundColor") == pg.evaluate("getComputedStyle(document.querySelector('.btn:not(.btn-secondary)')||document.body).backgroundColor") or pg.evaluate("getComputedStyle(document.querySelector('.fiche-close-btn')).backgroundColor") != pg.evaluate("getComputedStyle(document.body).backgroundColor"))
            pg.click('.fiche-sheet .fiche-close-btn'); pg.wait_for_timeout(200)
            ok(tag + '« Fermer » referme la fiche', not pg.evaluate(FICHE_OPEN))
            long_press(pg, badge); pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
            ok(tag + 'Échap referme la fiche', not pg.evaluate(FICHE_OPEN))
            # 1.8.118 : toucher court sur l'image = fiche, la ligne ne s'ouvre pas ; le reste de la ligne l'ouvre toujours
            open_before = pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item.open')].length")
            # Pendant la séance, le toucher court propose la fiche ou le remplacement (test_seance_jour.py)
            pg.locator(badge).first.click(); pg.wait_for_timeout(250)
            ok(tag + 'toucher court sur l\'image en séance : choix, pas encore la fiche', not pg.evaluate(FICHE_OPEN) and pg.locator('.day-tiles .ex-tile').count() == 2)
            pg.locator('.day-tiles .ex-tile', has_text='Voir la fiche').click(); pg.wait_for_timeout(250)
            ok(tag + 'toucher court sur l\'image (1.8.118) : fiche, ligne ni ouverte ni fermée', pg.evaluate(FICHE_OPEN)
               and pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item.open')].length") == open_before)
            pg.click('.fiche-sheet .fiche-close-btn'); pg.wait_for_timeout(200)
            pg.locator('#exercises-list .exercise-item .ex-name').first.click(); pg.wait_for_timeout(250)
            ok(tag + 'toucher sur le nom : la ligne change, pas de fiche', not pg.evaluate(FICHE_OPEN)
               and pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item.open')].length") != open_before)
            # Volet « Ajouter un exercice » : la fiche s'ouvre au-dessus, le volet reste, rien n'est coché
            pg.evaluate("editProgram(getActiveProgram().id); 0"); pg.wait_for_timeout(300)
            pg.evaluate("openAddExercise(); 0"); pg.wait_for_timeout(300)
            sel_before = pg.evaluate("addSheet ? addSheet.selected.size : -1")
            long_press(pg, '#sheet-overlay .ex-icon-badge')
            ok(tag + 'Ajouter un exercice : fiche au-dessus du volet', pg.evaluate(FICHE_OPEN) and pg.evaluate("document.getElementById('sheet-overlay').classList.contains('open')"))
            ok(tag + 'Ajouter un exercice : l\'appui long ne coche pas l\'exercice', pg.evaluate("addSheet ? addSheet.selected.size : -1") == sel_before)
            # 1.8.17 : pleine page, plus de « à côté » ; la croix ferme la fiche et laisse le volet
            ok(tag + 'fiche en pleine page', pg.evaluate("(()=>{const r=document.querySelector('.fiche-sheet').getBoundingClientRect();return r.top<=1 && Math.abs(r.height-innerHeight)<=1})()"))
            pg.click('.fiche-close-btn'); pg.wait_for_timeout(200)
            pg.locator('#sheet-overlay .ex-icon-badge').first.click(); pg.wait_for_timeout(250)
            ok(tag + 'Ajouter un exercice : toucher court sur l\'image (1.8.118) → fiche, rien de coché', pg.evaluate(FICHE_OPEN)
               and pg.evaluate("addSheet ? addSheet.selected.size : -1") == sel_before)
            pg.click('.fiche-close-btn'); pg.wait_for_timeout(200)
            ok(tag + 'croix : la fiche se ferme, le volet reste', not pg.evaluate(FICHE_OPEN) and pg.evaluate("document.getElementById('sheet-overlay').classList.contains('open')"))
            ok(tag + 'aucune erreur JavaScript', not errs, errs)
            ctx.close()
    # Exercice sans image : pictogramme générique, fiche quand même
    ctx, pg, errs = newpage(br)
    pg.goto(url + 'index.html'); pg.wait_for_timeout(400)
    noimg = pg.evaluate("(CATALOGUE.find(e => !e.icon) || {}).name || ''")
    if noimg:
        pg.evaluate("n => { openFiche(n); return 0 }", noimg); pg.wait_for_timeout(200)
        ok('exercice sans image : fiche avec pictogramme générique', pg.inner_text('#fiche-title') == noimg and pg.locator('.fiche-sheet .ex-generic').count() == 1, noimg)
    ok('aucune erreur JavaScript (sans image)', not errs, errs)
    ctx.close()
    # 1.7.86 : la fiche défile au doigt (téléphone)
    import json
    from harness import DATA
    ctx = br.new_context(locale='fr-FR', viewport={'width': 390, 'height': 844}, device_scale_factor=2.625, is_mobile=True, has_touch=True, service_workers='block')
    pg = ctx.new_page(); pg.add_init_script("localStorage.setItem('h49_state', %s)" % json.dumps(json.dumps(DATA)))
    pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
    pg.evaluate("switchTab('seance'); openFiche('Développé couché'); 0"); pg.wait_for_timeout(300)
    cdp = ctx.new_cdp_session(pg)
    def touch(tp, y): cdp.send('Input.dispatchTouchEvent', {'type': tp, 'touchPoints': [] if tp == 'touchEnd' else [{'x': 195, 'y': y}]})
    touch('touchStart', 700)
    for y in range(690, 350, -20): touch('touchMove', y); pg.wait_for_timeout(16)
    touch('touchEnd', 0); pg.wait_for_timeout(400)
    ok('téléphone : la fiche défile au doigt', pg.evaluate("document.querySelector('.fiche-sheet').scrollTop") > 50, pg.evaluate("document.querySelector('.fiche-sheet').scrollTop"))
    # 1.8.249 (son choix) : la fiche se zoome à deux doigts ; le double toucher ne zoome pas (manipulation) ; défilement gardé (ci-dessus)
    ta = pg.evaluate("[...document.querySelectorAll('.fiche-sheet, .fiche-sheet .ex-icon-badge img, .fiche-sheet .exf-list li')].map(e=>getComputedStyle(e).touchAction)")
    ok('fiche : touch-action manipulation partout (pincer permis, pas de zoom au double toucher)', ta and all(t == 'manipulation' for t in ta), ta)
    pinch = pg.evaluate("""(()=>{const el=document.querySelector('.fiche-sheet');const mk=(id,x)=>new Touch({identifier:id,target:el,clientX:x,clientY:400});
      const two=new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches:[mk(1,100),mk(2,250)]});el.dispatchEvent(two);
      const one=new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches:[mk(1,100)]});el.dispatchEvent(one);
      return [two.defaultPrevented, one.defaultPrevented]})()""")
    ok('fiche : pincer à deux doigts permis (1.8.249), un doigt libre', pinch == [False, False], pinch)
    ctx.close()
    # 1.8.22 : sur téléphone, le relâché d'un appui long ne produit pas toujours de clic ; « Fermer » doit marcher au 1er appui
    ctx, pg, errs = newpage(br, w=390)
    pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
    pg.evaluate("switchTab('seance'); 0"); pg.wait_for_timeout(300)
    pg.evaluate("""()=>{const b=document.querySelector('#exercises-list .ex-icon-badge');const r=b.getBoundingClientRect();
      b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.x+10,clientY:r.y+10}));}""")
    pg.wait_for_timeout(700); pg.evaluate("document.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true}))"); pg.wait_for_timeout(300)
    opened = pg.evaluate(FICHE_OPEN)
    pg.click('.fiche-close-btn'); pg.wait_for_timeout(250)
    ok('appui long sans clic au relâché : « Fermer » ferme la fiche au 1er appui', opened and not pg.evaluate(FICHE_OPEN))
    ok('aucune erreur JavaScript (appui long sans clic)', not errs, errs)
    # 1.8.88 : aucune pastille en double sur les fiches (les exercices de cardio affichaient « Cardio » deux fois)
    doubles = pg.evaluate("""()=>CATALOGUE.map(e=>{openFiche(e.name);const c=[...document.querySelectorAll('.exf-chip')].map(x=>x.textContent);
      return new Set(c).size!==c.length?e.name+' : '+c.join(' / '):''}).filter(Boolean)""")
    ok('aucune pastille en double sur les fiches (cardio : « Cardio » une seule fois)', not doubles, doubles)
    ctx.close()
    br.close()
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
