"""En-têtes (1.7.74) : 12 px entre l'icône de 44 px (ou la flèche retour) et le titre. Dans Séance, le nom
du programme et celui de la séance commencent au même endroit ; la page Fond d'écran et l'éditeur suivent
la même règle (390 et 360 px, clair et sombre). Grille des séries : « Série » et les numéros centrés à 33,3 px du bord
de l'exercice (milieu de l'image d'un exercice fermé ; depuis la 1.8.312 l'image de l'exercice ouvert est plus grande).
Exercice ouvert : pastille à la hauteur de − au-dessus de +."""
import sys
from harness import Srv, newpage, ouvrir, sync_playwright

res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:200])


GAP = """([sel, ico]) => { const t = document.querySelector(sel), i = document.querySelector(ico);
  return Math.round(t.getBoundingClientRect().left - i.getBoundingClientRect().right); }"""

SERIES = """(() => {
  const s = state.programs[0].sessions[0];
  s.exercises = ['Développé couché', 'Tractions', 'Pompes', 'Planche', 'Rameur'].map(n => ({ exId: CATALOGUE_BY_NAME[n].id, sets: n === 'Pompes' ? 10 : 3 }));
  localStorage.removeItem('h49_draft'); saveState();
  switchTab('programme'); setProgramView('home'); switchTab('seance');
})()"""
# Pour chaque exercice : plus grand écart (px) au centre de l'image, plus petit espace entre un numéro (ou « Série ») et ce qui suit
CENTRES = """(() => {
  const box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  return [...document.querySelectorAll('#exercises-list .exercise-item')].map(i => {
    const t = i.querySelector('.ex-toggle'); if (t.getAttribute('aria-expanded') !== 'true') toggleExercise(t);
    const c = i.getBoundingClientRect().left + 33.3;
    const badge = i.querySelector('.ex-icon-badge').getBoundingClientRect(), ctr = i.querySelector('.ex-controls');
    let boutons = 0;
    if (!ctr.hidden) { const [m, q] = [...ctr.children].map(e => e.getBoundingClientRect());
      boutons = q.top > m.bottom ? Math.max(Math.abs(badge.top + badge.height * .07 - m.top), Math.abs(badge.bottom - badge.height * .07 - q.bottom)) : 99; }
    const heads = i.querySelectorAll('.sets-head span'), nums = [...i.querySelectorAll('.set-label')];
    const next = n => [...n.parentElement.children].slice(1).map(e => e.getBoundingClientRect()).find(r => r.width).left;
    return { ex: i.dataset.ex, boutons, n: nums.length, ecart: Math.max(...[heads[0], ...nums].map(e => Math.abs(box(e).left + box(e).width / 2 - c))),
      libre: Math.min(box(heads[1]).left - box(heads[0]).right, ...nums.map(n => next(n) - box(n).right)) };
  });
})()"""

# Nom de l'app (9 px) et haut du titre ou de la flèche de retour sur chaque page : même hauteur partout, rien sur la pastille TEST
HAUTS = {'editeur': '#tab-programme .ed-back', 'plus': '#tab-programme .ed-back', 'aide': '#tab-programme .ed-back', 'seance': '#seance-back',
         'historique': '#history-back', 'fond': '#fond-back', 'progression': '#page-title', 'trophees': '#page-title', 'reglages': '#page-title'}
HAUT = """s => { const e = [...document.querySelectorAll(s)].find(x => x.offsetParent), t = document.getElementById('app-title');
  return [Math.round(e.getBoundingClientRect().top), Math.round(t.getBoundingClientRect().bottom), getComputedStyle(t).fontSize]; }"""

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        for w in (390, 360):
            ctx, pg, errs = newpage(br, w=w, pref=scheme, scheme=scheme)
            pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
            pg.evaluate("switchTab('seance'); 0"); pg.wait_for_timeout(500)
            a = pg.evaluate(GAP, ['#seance-badge', '#seance-back'])   # 1.8.216 : flèche retour, pastille, puis le nom de la séance
            b = pg.evaluate(GAP, ['#page-title', '#seance-badge'])
            x = pg.evaluate("[document.querySelector('#page-title').getBoundingClientRect().left, document.querySelector('#seance-title-prog').getBoundingClientRect().left].map(Math.round)")
            ok(f'[{scheme} {w}] Séance : 13 px flèche retour → pastille, 13 px pastille → séance', a == 13 and b == 13, (a, b))
            ok(f'[{scheme} {w}] Séance : nom de la séance et nom du programme alignés', x[0] == x[1], x)
            h = pg.evaluate("getComputedStyle(document.querySelector('header'), '::after').height")
            ok(f'[{scheme} {w}] Séance : ombre de 21 px sous l\'en-tête, comme Progression', h == '21px', h)
            pg.evaluate(SERIES); pg.wait_for_timeout(500)
            c = pg.evaluate(CENTRES)
            ok(f'[{scheme} {w}] Séance : « Série » et numéros à leur place, 5 types d\'exercice', len(c) == 5 and all(e['n'] and e['ecart'] < 1 for e in c), c)
            ok(f'[{scheme} {w}] Séance : exercice ouvert, pastille du haut du − au bas du +', all(e['boutons'] <= 1 for e in c), c)
            ok(f'[{scheme} {w}] Séance : numéros (10 compris) dégagés des champs', all(e['libre'] >= 5 for e in c), c)
            pg.evaluate("switchTab('fond'); 0"); pg.wait_for_timeout(400)
            f = pg.evaluate(GAP, ['#page-title', '#fond-back'])
            ok(f'[{scheme} {w}] Fond d\'écran : 13 px flèche → titre', f == 13, f)
            pg.evaluate("document.getElementById('app-title').insertAdjacentHTML('beforeend', '<span class=\"test-pill\">TEST</span>')")
            hauts = {}
            for ecran, sel in HAUTS.items():
                ouvrir(pg, ecran, 250); hauts[ecran] = pg.evaluate(HAUT, sel)
            ok(f'[{scheme} {w}] nom de l\'app en 9 px, titres et flèches à la même hauteur (à 1 px près)',
               all(v[2] == '9px' for v in hauts.values()) and max(v[0] for v in hauts.values()) - min(v[0] for v in hauts.values()) <= 1, hauts)
            ok(f'[{scheme} {w}] titres et flèches sous le nom et la pastille TEST', all(v[0] - v[1] >= 4 for v in hauts.values()), hauts)
            pg.evaluate("localStorage.setItem('h49_user_name', 'Carine')"); ouvrir(pg, 'programmes', 300)
            g = pg.evaluate("[document.querySelector('.prog-greet').offsetTop, document.querySelector('.prog-greet-hello').textContent, document.getElementById('app-scroll').getBoundingClientRect().top]")
            ok(f'[{scheme} {w}] phrase d\'accueil juste sous le nom', g[0] <= 6 and g[1] in ('Bonjour Carine,', 'Bonsoir Carine,') and g[2] <= 49, g)
            ok(f'[{scheme} {w}] aucune erreur JavaScript', not errs, errs)
            ctx.close()
    br.close()
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
