"""1.8.148 : Progression : filtre de période fixé en haut (Semaine, Mois, Semestre, Année), graphique « Poids total soulevé »
regroupé par jour / semaine / mois avec défilement vers le passé, filtre tournant Toutes / A / B / C, régularité et trophées de régularité."""
import json, sys
from datetime import date
from harness import *

res = []
def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:300])

NOW = '2026-12-06T12:00:00'  # un dimanche
def sess(i, d, t, tonnage):
    return {"id": 700 + i, "date": d, "type": t, "isDeload": False, "tonnage": tonnage, "duration": "40 min",
            "exercises": [{"name": "Presse à cuisses", "sets": [{"weight": tonnage / 10, "reps": 10}], "maxWeight": tonnage / 10, "totalVolume": tonnage}]}
seed = [sess(0, '2025-11-20', 'C', 6000), sess(1, '2026-09-15', 'B', 5000), sess(2, '2026-11-10', 'A', 4000),
        sess(3, '2026-11-25', 'C', 3000), sess(4, '2026-12-02', 'B', 2000), sess(5, '2026-12-04', 'A', 1000)]
many = [sess(i, date.fromordinal(date(2026, 11, 11).toordinal() + i).isoformat(), 'ABC'[i % 3], 1000) for i in range(26)]  # du 11/11 au 06/12 : 26 séances
N_DAYS = (date(2026, 12, 6) - date(2025, 11, 20)).days + 1

def page(br, hist, w=390, pref='light', periode=None):
    ctx, pg, errs = newpage(br, w, 844, pref=pref)
    pg.add_init_script("window.__periodNow = '%s'; if(!localStorage.getItem('seeded')){localStorage.setItem('h49_state', %s);%slocalStorage.setItem('seeded','1')}"
                       % (NOW, json.dumps(json.dumps({"nextType": "A", "history": hist, "weights": [], "lastWeights": {}})),
                          f"localStorage.setItem('h49_periode','{periode}');" if periode else ''))
    pg.goto(base + 'index.html'); pg.wait_for_timeout(800)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(600)
    return ctx, pg, errs

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = page(br, seed)
    ok('filtre de période : Semaine, Mois, Semestre, Année ; « Mois » choisi au départ',
       pg.evaluate("[...document.querySelectorAll('#period-bar [data-period]')].map(b=>b.textContent+(b.classList.contains('active')?'*':''))") == ['Semaine', 'Mois*', 'Semestre', 'Année'])
    ok('le filtre est avant le choix du programme', pg.evaluate("document.getElementById('period-bar').compareDocumentPosition(document.getElementById('stats-scope-btn')) & Node.DOCUMENT_POSITION_FOLLOWING"))
    ok('graphique : plus de bouton « Séances » ni « Mois », plus de bascule calendrier ; un seul filtre', pg.evaluate("document.querySelectorAll('.hero-card .filter-btn').length") == 1 and pg.evaluate("!document.getElementById('btn-vol-calendar')"))
    data = lambda: pg.evaluate("tonnageChart.data.datasets[0].data")
    labels = lambda: pg.evaluate("tonnageChart.data.labels")

    # --- Semaine : un point par jour, 7 visibles
    pg.click('[data-period=week]'); pg.wait_for_timeout(500)
    d = data()
    ok(f'Semaine : un point par jour depuis la 1re séance ({N_DAYS} jours)', len(d) == N_DAYS, len(d))
    ok('Semaine : le 04/12 = 1000 kg, le 02/12 = 2000 kg, les autres jours de la semaine à 0', d[-3] == 1000 and d[-5] == 2000 and d[-7:].count(0) == 5, d[-7:])
    sc = pg.evaluate("(()=>{const w=document.getElementById('hero-scroll');return [w.scrollWidth,w.clientWidth,w.scrollLeft]})()")
    ok('Semaine : 7 jours visibles d\'un coup, ouvert sur le plus récent', abs(sc[0] / sc[1] - N_DAYS / 7) < 0.05 and abs(sc[2] - (sc[0] - sc[1])) <= 2, sc)
    pg.evaluate("document.getElementById('hero-scroll').scrollLeft = 0"); pg.wait_for_timeout(100)
    ok('on remonte le temps en défilant vers la gauche', pg.evaluate("document.getElementById('hero-scroll').scrollLeft") == 0)
    # --- Mois : un point par semaine, 4 visibles
    pg.click('[data-period=month]'); pg.wait_for_timeout(500)
    d = data()
    ok('Mois : points hebdomadaires, 30/11 = 3000, 23/11 = 3000, 09/11 = 4000', d[-1] == 3000 and d[-2] == 3000 and d[-4] == 4000, d[-5:])
    sc = pg.evaluate("(()=>{const w=document.getElementById('hero-scroll');return [w.scrollWidth,w.clientWidth]})()")
    ok('Mois : 4 semaines visibles d\'un coup', abs(sc[0] / sc[1] - len(d) / 4) < 0.05, (sc, len(d)))
    # --- Semestre : un point par mois, 4 visibles ; Année : 12
    pg.click('[data-period=semester]'); pg.wait_for_timeout(500)
    d = data()
    ok('Semestre : points mensuels, déc. 3000, nov. 7000, sept. 5000', d[-1] == 3000 and d[-2] == 7000 and d[-4] == 5000 and d[-3] == 0, d[-5:])
    sc = pg.evaluate("(()=>{const w=document.getElementById('hero-scroll');return [w.scrollWidth,w.clientWidth]})()")
    ok('Semestre : 4 mois visibles d\'un coup', abs(sc[0] / sc[1] - len(d) / 4) < 0.05, (sc, len(d)))
    pg.click('[data-period=year]'); pg.wait_for_timeout(500)
    sc = pg.evaluate("(()=>{const w=document.getElementById('hero-scroll');return [w.scrollWidth,w.clientWidth]})()")
    ok('Année : 12 mois visibles d\'un coup', abs(sc[0] / sc[1] - len(data()) / 12) < 0.05, (sc, len(data())))
    ok('Année : le total du graphique = le total des séances', sum(data()) == 21000, sum(data()))
    # --- persistance
    pg.reload(); pg.wait_for_timeout(800); pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    ok('le choix de période est gardé à la réouverture (Année)', pg.evaluate("document.querySelector('#period-bar .active').dataset.period") == 'year')
    # --- filtre fixé : reste visible quand on défile
    pg.evaluate("document.querySelector('.sessions-trophy-card').scrollIntoView({block:'end'})"); pg.wait_for_timeout(300)
    r = pg.evaluate("""(()=>{let e=document.getElementById('period-bar').parentElement;while(e&&!/(auto|scroll)/.test(getComputedStyle(e).overflowY))e=e.parentElement;
      const bar=document.getElementById('period-bar').getBoundingClientRect().top, box=e?e.getBoundingClientRect().top:0;return {bar,box,scrolled:e?e.scrollTop:window.scrollY}})()""")
    ok('le filtre de période reste collé en haut de la page quand on la fait défiler', r['scrolled'] > 100 and abs(r['bar'] - r['box']) <= 1, r)
    # --- filtre tournant
    btn = lambda: pg.inner_text('#btn-vol-type')
    seq = [btn()]
    for _ in range(4): pg.click('#btn-vol-type'); pg.wait_for_timeout(250); seq.append(btn())
    ok('un seul filtre tournant : Toutes les séances > A > B > C > Toutes les séances', seq == ['Toutes les séances', 'Séance A', 'Séance B', 'Séance C', 'Toutes les séances'], seq)
    pg.click('#btn-vol-type'); pg.wait_for_timeout(250)
    ok('séance A seule : 5000 kg au total (04/12 et 10/11)', sum(data()) == 5000, sum(data()))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- régularité (fenêtre « Mois » : du 09/11 au 06/12)
    ctx, pg, errs = page(br, seed, periode='month')
    rows = pg.evaluate("[...document.querySelectorAll('.regularity-card .reg-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    ok('Régularité : 1 séance par semaine (4 séances sur 4 semaines), « ▲ +1 vs 4 semaines précédentes »', rows[0] == 'Séances par semaine 1' and rows[1] == 'vs 4 semaines précédentes ▲ +1' and '4 dernières semaines' in pg.inner_text('.regularity-card'), rows)
    ok('Régularité : 3 semaines actives sur 4', any('Semaines actives' in r and '3 / 4' in r for r in rows), rows)
    ok('Régularité : 2 semaines d\'affilée, meilleure série 2', any('Semaines d’affilée' in r and r.endswith('2') for r in rows) and any('meilleure série' in r and r.endswith('2') for r in rows), rows)
    pg.click('[data-period=week]'); pg.wait_for_timeout(400)
    rows = pg.evaluate("[...document.querySelectorAll('.regularity-card .reg-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    ok('Régularité en vue Semaine : « Jours actifs 2 / 7 »', any('Jours actifs' in r and '2 / 7' in r for r in rows), rows)
    ok('Trophées de régularité : 6 séances, aucun trophée, prochain à 10 (4 séances à faire)',
       pg.evaluate("document.querySelectorAll('.sessions-trophy-card .reg-trophy').length") == 0 and '10' in pg.inner_text('.reg-next') and pg.inner_text('.reg-remaining').replace('\n', ' ').startswith('4 séances à faire'), pg.inner_text('.sessions-trophy-card'))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()
    ctx, pg, errs = page(br, many)
    ok('26 séances : trophées 10 et 25 gagnés (le plus récent d\'abord), prochain à 50 (24 à faire)',
       pg.evaluate("[...document.querySelectorAll('.reg-trophy-n')].map(e=>e.textContent)") == ['25', '10'] and pg.inner_text('.reg-remaining').replace('\n', ' ').startswith('24 séances à faire'), pg.inner_text('.sessions-trophy-card'))
    ok('trophée 10 = date de la 10e séance (20/11), trophée 25 = 05/12', pg.evaluate("[...document.querySelectorAll('.reg-trophy-date')].map(e=>e.textContent)") == ['05/12', '20/11'], pg.evaluate("[...document.querySelectorAll('.reg-trophy-date')].map(e=>e.textContent)"))
    ctx.close()

    # --- bloc bleu : indice et pastille suivent la période (fenêtre Mois : 09/11 au 06/12, Mois d'avant : 12/10 au 08/11)
    ctx, pg, errs = page(br, seed, periode='month')
    ok('bloc bleu, Mois : pastille « vs 4 semaines précédentes » (aucune séance avant : pas de pourcentage)', pg.evaluate("document.getElementById('hero-pill').hidden"), pg.inner_text('#hero-pill'))
    seed2 = seed + [sess(10, '2026-10-20', 'A', 2000), sess(11, '2026-10-27', 'B', 2000)]
    ctx.close()
    ctx, pg, errs = page(br, seed2, periode='month')
    ok('bloc bleu, Mois : volume 10 000 kg contre 4 000 kg juste avant = « ▲ +150 % vs 4 semaines précédentes »', pg.inner_text('#hero-pill') == '▲ +150 % vs 4 semaines précédentes', pg.inner_text('#hero-pill'))
    for per, phrase in (('week', 'vs 7 jours précédents'), ('semester', 'vs 4 mois précédents'), ('year', 'vs 12 mois précédents')):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(400)
        t = pg.inner_text('#hero-pill')
        ok(f'bloc bleu, {per} : la pastille dit « {phrase} »', t.endswith(phrase) or pg.evaluate("document.getElementById('hero-pill').hidden"), t)
    idx = {}
    for per in ('week', 'month', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(400); idx[per] = pg.inner_text('#hero-index')
    ok('bloc bleu : l\'indice se calcule sur la période (Semaine « – », Mois -75 %, Année -55 %)', idx == {'week': '–', 'month': '-75 %', 'year': '-55 %'}, idx)
    pg.evaluate("setLanguage('en')"); pg.wait_for_timeout(900)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500); pg.click('[data-period=month]'); pg.wait_for_timeout(600)
    ok('anglais : pastille « vs previous 4 weeks »', pg.inner_text('#hero-pill') == '▲ +150% vs previous 4 weeks', pg.inner_text('#hero-pill'))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- anglais
    ctx, pg, errs = page(br, many, periode='month')
    pg.evaluate("setLanguage('en')"); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    en = lambda sel: pg.inner_text(sel).replace('\n', ' ')
    ok('anglais : filtre de période', en('#period-bar') == 'Week Month Semester Year', en('#period-bar'))
    ok('anglais : filtre tournant « All workouts »', pg.inner_text('#btn-vol-type') == 'All workouts', pg.inner_text('#btn-vol-type'))
    t = en('.regularity-card') + ' ' + en('.sessions-trophy-card')
    ok('anglais : régularité et trophées sans mot français', all(w in t for w in ['Consistency', 'Last 4 weeks', 'Workouts per week', 'Active weeks', 'Weeks in a row', 'Your best streak', 'Consistency trophies', 'Next trophy', 'workouts to go']) and not any(w in t for w in ['séance', 'Séance', 'Semaine', 'Régularité', 'trophée']), t)
    ctx.close()

    # --- aucun débordement, 360 et 390 px, clair et sombre, quatre périodes
    for w, th in ((390, 'light'), (360, 'light'), (390, 'dark'), (360, 'dark')):
        ctx, pg, errs = page(br, seed, w=w, pref=th)
        bad = []
        for per in ('week', 'month', 'semester', 'year'):
            pg.click(f'[data-period={per}]'); pg.wait_for_timeout(350)
            o = pg.evaluate(OVERFLOW_JS)
            out = [x for x in o['out'] if not x.startswith('DIV.trophy-cols')]  # les trophées défilent volontairement
            if o['docW'] > o['vw'] or out: bad.append((per, out))
        ok(f'{w} px {th} : aucun débordement dans les 4 périodes', not bad, str(bad)[:200])
        ok(f'{w} px {th} : aucune erreur JS', not errs, errs)
        ctx.close()
    br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
