"""1.7.40-1.7.48 : titre de la page Séance = nom du programme ou de la séance libre ; allure cardio remontée sous l'ombre de la saisie."""
import sys
from harness import *

res = []


def check(name, ok, extra=''):
    ok = bool(ok); res.append(ok)
    print(('OK   ' if ok else 'ÉCHEC'), name, extra)


RECT = "s=>{const r=document.querySelector(s).getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}}"

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    for w, scheme in ((390, 'light'), (360, 'dark')):
        tag = f'[{w} px {scheme}] '
        ctx, pg, errs = newpage(br, w, 844, pref=scheme)
        pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
        pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(400)
        check(tag + '1.8.216 : titre = nom de la séance, nom du programme en petit dessous, pastille devant', pg.inner_text('#page-title') == 'Presse / Développé'
              and pg.inner_text('#seance-title-prog') == 'Hypertrophie' and pg.is_visible('#seance-badge') and pg.inner_text('#seance-badge') == 'A' and not pg.is_visible('#seance-head'), pg.inner_text('#page-title'))
        hb = pg.evaluate("(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();const b=r('#seance-back'),t=r('.page-title-text');return [b.top,b.bottom,t.top,t.bottom]})()")
        check(tag + '1.8.216 : titre et nom du programme dans la hauteur de la flèche retour (à 2 px près)', hb[2] >= hb[0] - 2 and hb[3] <= hb[1] + 2, hb)
        check(tag + '1.8.216 : nom de la séance sur une ligne, 28 px', pg.evaluate("parseFloat(getComputedStyle(document.getElementById('page-title')).fontSize)") == 28
              and pg.evaluate("document.getElementById('page-title').getBoundingClientRect().height") < 40, pg.evaluate("getComputedStyle(document.getElementById('page-title')).fontSize"))
        check(tag + '1.8.216 : volume cumulé sous le compteur de séries (plus de durée)', pg.inner_text('.workout-counts .workout-volume') == 'Volume cumulé : 0 kg' and pg.locator('#workout-duration-display').count() == 0, pg.inner_text('.workout-counts .workout-volume'))
        check(tag + "1.8.95 : flèche retour (44 px) devant le titre, à la place de l'icône du programme", pg.is_visible('#seance-back') and not pg.is_visible('#seance-prog-ico')
              and pg.evaluate("document.querySelector('#seance-back').getBoundingClientRect().right") < pg.evaluate("document.querySelector('#page-title').getBoundingClientRect().left")
              and pg.evaluate("document.querySelector('#seance-back').getBoundingClientRect().width") == 44)
        t, b = pg.evaluate(f"({RECT})('#page-title')"), pg.evaluate(f"({RECT})('#timer-btn')")
        t_prog, ico_prog = t, pg.evaluate(f"({RECT})('#seance-back')")
        check(tag + 'titre sans chevauchement avec le bouton PAUSE', t['r'] <= b['l'] - 8 or t['t'] >= b['b'] - 4 or t['b'] <= b['t'], f'{t} {b}')
        c = pg.evaluate("(()=>{const r=s=>{const x=s.getBoundingClientRect();return [x.top,x.bottom]};const k=document.querySelector('.workout-counts');return {row:document.getElementById('timer-btn').parentElement.className,a:r(k.children[0]),d:r(k.children[1]),b:r(document.getElementById('timer-btn'))}})()")
        check(tag + "1.7.48 : bouton de pause à droite du compteur ; séries et durée empilées dans sa hauteur, titre en haut (pas de décalage)",
              c['row'] == 'workout-progress-row' and c['a'][0] >= c['b'][0] - 0.5 and c['d'][1] <= c['b'][1] + 0.5 and c['a'][1] <= c['d'][0] and t['t'] < 50, c)

        # 1.8.202 : plus de chrono sous un cardio : rien sous la ligne tant que la série n'est pas validée
        check(tag + 'aucune pastille sous une ligne cardio non validée', not pg.is_visible('#exercises-list .exercise-item .cardio-pace'))

        # 1.8.216 : nom long : taille fixe (28 px), coupé par « … », sur une ligne, bandeau de même hauteur (son choix)
        pg.evaluate("switchTab('seance'); getProgram('hypertrophie').sessions[0].name='Force printemps haut du corps et gainage'; initWorkoutForm()"); pg.wait_for_timeout(300)
        t = pg.evaluate(f"({RECT})('#page-title')")
        lg = pg.evaluate("(()=>{const h=document.getElementById('page-title'),c=getComputedStyle(h);return {fs:parseFloat(c.fontSize),ell:c.textOverflow,cut:h.scrollWidth>h.clientWidth}})()")
        check(tag + 'nom long : une ligne à 28 px, coupée par « … », même hauteur, sans débordement',
              pg.inner_text('#page-title') == 'Force printemps haut du corps et gainage' and lg['fs'] == 28 and lg['ell'] == 'ellipsis' and lg['cut']
              and t['b'] - t['t'] < 40 and pg.evaluate(f"({RECT})('#seance-back')")['t'] == ico_prog['t'] and not pg.evaluate(OVERFLOW_JS)['out'], f'{t} {lg}')
        # séance libre : icône 1× + nom, rien d'autre
        pg.evaluate("""(()=>{const p=JSON.parse(JSON.stringify(state.programs[0]));p.id='lib1';p.kind='libre';p.name='Dorsaux';p.sessions=[Object.assign(p.sessions[0],{key:'',name:'Dorsaux'})];state.programs.push(p);activateProgram('lib1');})()"""); pg.wait_for_timeout(300)
        pg.evaluate("switchTab('seance')"); pg.wait_for_timeout(300)
        check(tag + 'séance libre (1.8.18) : échauffement dans son 1er exercice de force', pg.evaluate("(document.getElementById('warmup-note').closest('.exercise-item')||{dataset:{}}).dataset.ex") == pg.evaluate("[...document.querySelectorAll('#exercises-list .exercise-item')].map(e=>e.dataset.ex).find(n=>!exInfo(n).cardio)") and not pg.evaluate("document.getElementById('warmup-note').hidden"))
        check(tag + 'séance libre : flèche retour à la même hauteur que pour un programme (1.8.216 : même hauteur de bandeau)', abs(pg.evaluate(f"({RECT})('#seance-back')")['t'] - ico_prog['t']) <= 1.5, f"{pg.evaluate(f'({RECT})(\'#seance-back\')')} {ico_prog}")
        check(tag + 'séance libre : flèche retour, « 1× » (1.8.216) et nom en titre, plus de ligne pastille / nom (1.7.41, 1.8.95)', pg.inner_text('#page-title') == 'Dorsaux'
              and pg.is_visible('#seance-badge') and pg.inner_text('#seance-badge') == '1×' and 'type-pill-libre' in pg.get_attribute('#seance-badge', 'class')
              and pg.is_visible('#seance-back') and not pg.is_visible('#seance-head') and not pg.evaluate(OVERFLOW_JS)['out'])
        pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(200)
        hauteurs = {}
        for tab in ('progression', 'historique', 'reglages', 'seance'):  # 1.7.75 : l'accueil Programmes n'a plus de titre
            pg.evaluate(f"switchTab('{tab}')"); pg.wait_for_timeout(150)
            hauteurs[tab] = pg.evaluate(f"({RECT})('#page-title')")['t']
        check(tag + "1.7.48 : titre de Séance à la même hauteur que celui des autres onglets", len(set(hauteurs.values())) == 1, hauteurs)
        pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(200)
        check(tag + 'retour sur Programmes : titre « Programmes », en-tête à sa place',
              pg.inner_text('#page-title') == 'Programmes' and not pg.is_visible('#seance-prog-ico') and pg.evaluate("document.querySelector('.page-title-row').getBoundingClientRect().top") < 50)

        # rien de prévu : « Séance »
        pg.evaluate("workoutDef=null; buildWorkoutDef=()=>null; switchTab('seance'); initWorkoutForm()"); pg.wait_for_timeout(300)
        check(tag + "aucune séance prévue : échauffement caché et remis hors de la liste (1.7.42)", not pg.is_visible('#warmup-note') and pg.evaluate("document.getElementById('warmup-note').parentElement.id") == 'workout-form')
        check(tag + 'aucune séance prévue : titre « Séance », sans icône', pg.inner_text('#page-title') == 'Séance' and not pg.is_visible('#seance-prog-ico'), pg.inner_text('#page-title'))
        check(tag + 'aucune erreur JavaScript', not errs, str(errs))
        ctx.close()
    br.close()

print(f"\n{sum(res)}/{len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
