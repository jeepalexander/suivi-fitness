"""1.8.247 (co-auteur : Claude) : accessibilité sans changement à l'écran : volets nommés par leur titre, groupes de
boutons à choix exclusif (aria-pressed), titre principal, titres sans niveau sauté, zones qui défilent atteignables au
clavier, résumé lu des graphiques, animations coupées quand le téléphone le demande (prefers-reduced-motion)."""
import sys
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

# Niveaux des titres visibles (rôle heading compris), dans l'ordre du document : jamais de saut (1 -> 3)
SAUTS = """()=>{const hs=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter(e=>e.offsetParent!==null||e.id==='app-title');
let prev=0;const out=[];hs.forEach(h=>{const n=+(h.getAttribute('aria-level')||h.tagName.slice(1));if(prev&&n>prev+1)out.push(h.className+' '+n+'>'+prev);prev=n});return out}"""
NOM_VOLET = """()=>{const s=document.querySelector('#sheet-overlay.open .sheet');if(!s)return null;const id=s.getAttribute('aria-labelledby');
return id?(document.getElementById(id)||{}).textContent:s.getAttribute('aria-label')}"""

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        tag = f'[{scheme}]'
        ctx, pg, errs = newpage(br, pref=scheme)
        pg.goto(base); pg.wait_for_timeout(1500)
        vp = pg.evaluate("document.querySelector('meta[name=viewport]').content")
        ok(f'{tag} zoom à deux doigts permis (1.8.249)', 'user-scalable' not in vp and 'maximum-scale' not in vp, vp)
        ok(f'{tag} double toucher sans zoom sur les boutons et la page', pg.evaluate("[document.body, document.getElementById('app-scroll'), document.querySelector('#nav-programme, nav button')].every(e=>e&&getComputedStyle(e).touchAction==='manipulation')"))
        ok(f'{tag} titre principal de niveau 1 (nom de l’app)', pg.evaluate("(()=>{const t=document.getElementById('app-title');return t.getAttribute('role')==='heading'&&t.getAttribute('aria-level')==='1'})()"))
        for e in ('ajout', 'invitation', 'perimetre'):
            ouvrir(pg, e, 500)
            nom = pg.evaluate(NOM_VOLET)
            ok(f'{tag} volet « {e} » nommé par son titre', bool(nom and nom.strip()), nom)
        ouvrir(pg, 'ajout', 500)
        ok(f'{tag} filtres de l’ajout : groupe, « Tous » enfoncé', pg.evaluate("(()=>{const g=document.querySelector('.add-chips');const b=[...g.querySelectorAll('button')];return g.getAttribute('role')==='group'&&b[0].getAttribute('aria-pressed')==='true'&&b.slice(1).every(x=>x.getAttribute('aria-pressed')==='false')})()"))
        pg.click('.add-chips button:nth-child(2)'); pg.wait_for_timeout(200)
        ok(f'{tag} filtre touché : seul lui est enfoncé', pg.evaluate("[...document.querySelectorAll('.add-chips button')].map(b=>b.getAttribute('aria-pressed')).join()").startswith('false,true,false'))
        ouvrir(pg, 'editeur', 500)
        ok(f'{tag} séances de l’éditeur : groupe, séance affichée enfoncée, nom « Séance A »', pg.evaluate("(()=>{const g=document.querySelector('.ed-seg');const b=g.querySelector('.ed-seg-btn.active');return g.getAttribute('role')==='group'&&!g.querySelector('[role=tab]')&&b.getAttribute('aria-pressed')==='true'&&b.getAttribute('aria-label')==='Séance A'})()"))
        ouvrir(pg, 'fiche', 600)
        ok(f'{tag} fiche : zoom à deux doigts permis, double toucher sans zoom', pg.evaluate("[...document.querySelectorAll('.fiche-overlay, .fiche-overlay *')].every(e=>getComputedStyle(e).touchAction==='manipulation')"))
        ouvrir(pg, 'fond', 500)
        ok(f'{tag} fonds d’écran : éléments de liste sans rôle de liste', pg.evaluate("[...document.querySelectorAll('#wallpaper-grid > li')].every(li=>li.getAttribute('role')==='none')"))
        for e in ('progression', 'trophees', 'historique', 'detail', 'perimetre', 'reglages'):
            ouvrir(pg, e, 500)
            s = pg.evaluate(SAUTS)
            ok(f'{tag} {e} : titres sans niveau sauté', not s, s)
        ouvrir(pg, 'progression', 600)
        ok(f'{tag} graphiques qui défilent : atteignables au clavier et nommés', pg.evaluate("['hero','exercise','cardio','weight'].every(k=>{const w=document.getElementById(k+'-scroll');return w.tabIndex===0&&w.getAttribute('role')==='region'&&!!w.getAttribute('aria-label')})"))
        ok(f'{tag} zone principale atteignable au clavier', pg.evaluate("document.getElementById('app-scroll').tabIndex===0"))
        lab = pg.evaluate("document.getElementById('exerciseChart').getAttribute('aria-label')")
        ok(f'{tag} graphique par exercice : résumé lu (début, fin, plus haut)', pg.evaluate("document.getElementById('exerciseChart').getAttribute('role')") == 'img' and all(w in (lab or '') for w in ('valeurs', 'Début', 'Fin', 'Plus haut', 'kg')), lab)
        ok(f'{tag} poids et volume : résumés lus', all(pg.evaluate(f"(document.getElementById('{c}').getAttribute('aria-label')||'').length>10") for c in ('weightChart', 'tonnageChart')))
        ok(f'{tag} bloc violet : boutons Poids / Cardio enfoncés selon le choix', pg.evaluate("document.querySelector('[data-hero=weight]').getAttribute('aria-pressed')==='true'&&document.querySelector('[data-hero=cardio]').getAttribute('aria-pressed')==='false'"))
        ok(f'{tag} Charge max / Volume cumulé : bouton enfoncé', pg.evaluate("document.getElementById('btn-mode-max').getAttribute('aria-pressed')==='true'&&document.getElementById('btn-mode-vol').getAttribute('aria-pressed')==='false'"))
        ok(f'{tag} sans erreur', not errs, errs)
        ctx.close()
    # Téléphone réglé sur « Supprimer les animations »
    ctx = br.new_context(locale='fr-FR', viewport={'width': 390, 'height': 844}, reduced_motion='reduce', service_workers='block')
    pg = ctx.new_page(); pg.add_init_script("window.__uiZoom=1;localStorage.setItem('h49_state', %s)" % json.dumps(json.dumps(DATA)))
    pg.goto(base); pg.wait_for_timeout(1500)
    ok('animations réduites : graphiques sans animation', pg.evaluate("Chart.defaults.animation") is False)
    ok('animations réduites : transitions et animations CSS coupées', pg.evaluate("(()=>{const d=document.createElement('div');d.style.transition='opacity 1s';d.style.animation='histBlink 1.2s infinite';document.body.appendChild(d);const cs=getComputedStyle(d);const r=[cs.transitionDuration,cs.animationDuration,cs.animationIterationCount];d.remove();return r.every(v=>v==='1e-05s'||v==='1')})()"))
    ctx.close()
    ctx = br.new_context(locale='fr-FR', viewport={'width': 390, 'height': 844}, service_workers='block')
    pg = ctx.new_page(); pg.add_init_script("window.__uiZoom=1;localStorage.setItem('h49_state', %s)" % json.dumps(json.dumps(DATA)))
    pg.goto(base); pg.wait_for_timeout(1500)
    ok('animations normales sinon', pg.evaluate("Chart.defaults.animation") is not False)
    ctx.close(); br.close()
print(f'{sum(res)} / {len(res)} contrôles OK'); sys.exit(0 if all(res) else 1)
