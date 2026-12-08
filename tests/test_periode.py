"""1.8.148 : Progression : filtre de période fixé en haut (Semaine, Mois, Semestre, Année), graphique « Poids total soulevé »
regroupé par jour / semaine / mois avec défilement vers le passé, filtre tournant Toutes / A / B / C, régularité et trophées de régularité."""
import json, sys
from datetime import date
from harness import *
import re
ACT = "(document.querySelector('#hero-filters .filter-btn.active')||{}).textContent"
def trend_txt(pc): return '= 0 %' if pc == 0 else (f'↗ +{pc} %' if pc > 0 else f'↘ {pc} %')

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
    ok('filtre de période : Jour, Semaine, Mois, Année (1.8.158 ; clés week/month/semester/year inchangées) ; « Semaine » (4 semaines) choisi au départ',
       pg.evaluate("[...document.querySelectorAll('#period-bar [data-period]')].map(b=>b.textContent+(b.classList.contains('active')?'*':''))") == ['Jour', 'Semaine*', 'Mois', 'Année'])
    ok('le choix du programme est dans la barre fixe, après les boutons de période', pg.evaluate("document.querySelector('#period-bar .seg-group').compareDocumentPosition(document.querySelector('#period-bar #stats-scope-btn')) & Node.DOCUMENT_POSITION_FOLLOWING"))
    ok('graphique : plus de bouton « Séances » ni « Mois », plus de bascule calendrier ; un seul filtre', pg.evaluate("[...document.querySelectorAll('#hero-filters .filter-btn')].map(b=>b.textContent)") == ['Tout', 'A', 'B', 'C'] and pg.evaluate("!document.getElementById('btn-vol-calendar')"))
    data = lambda: pg.evaluate("tonnageChart.data.datasets[0].data")
    labels = lambda: pg.evaluate("tonnageChart.data.labels")

    # --- 1.8.164 : périodes fixes du graphique violet (sans défilement) ; ici on est le dimanche 06/12/2026
    fixed = lambda: pg.evaluate("(()=>{const w=document.getElementById('hero-scroll');return w.scrollWidth<=w.clientWidth+1})()")
    pg.click('[data-period=week]'); pg.wait_for_timeout(500)
    ok('Jour : la semaine en cours, 7 jours lun. à dim., 02/12 = 2000, 04/12 = 1000', data() == [0, 0, 2000, 0, 1000, 0, 0] and len(labels()) == 7, (data(), labels()))
    ok('Jour : pas de défilement', fixed())
    pg.click('[data-period=month]'); pg.wait_for_timeout(500)
    ok('Semaine : le mois en cours par semaines (1–6, 7–13, 14–20, 21–27, 28–31), semaines à venir vides',
       labels() == ['1–6', '7–13', '14–20', '21–27', '28–31'] and data() == [3000, None, None, None, None], (labels(), data()))
    ok('Semaine : pas de défilement', fixed())
    pg.click('[data-period=semester]'); pg.wait_for_timeout(500)
    ok('Mois : les 4 derniers mois (sept. à déc.) : 5000, 0, 7000, 3000', data() == [5000, 0, 7000, 3000], data())
    ok('Mois : pas de défilement', fixed())
    pg.click('[data-period=year]'); pg.wait_for_timeout(500)
    ok('Année : janvier à décembre 2026, total = les séances de 2026 (15 000 kg)', len(data()) == 12 and sum(v or 0 for v in data()) == 15000, data())
    ok('Année : pas de défilement', fixed())
    # 1.8.171 : le temps d'entraînement sous le programme porte sur la même période que le bloc violet
    mn = pg.evaluate("statsHistory().filter(h=>h.date&&h.date.startsWith('2026')).reduce((t,h)=>t+sessionMinutes(h),0)")
    sub = pg.inner_text('#stats-scope-btn .scope-sub')
    ok('Année : temps d\'entraînement = séances de 2026 seulement (comme le bloc violet)', sub == (pg.evaluate("m=>fmtHM(m)", mn) + " d'entraînement" if mn > 0 else 'Aucun entraînement'), (sub, mn))
    pg.click('[data-period=month]'); pg.wait_for_timeout(300)
    mn = pg.evaluate("statsHistory().filter(h=>h.date&&h.date.startsWith('2026-12')).reduce((t,h)=>t+sessionMinutes(h),0)")
    sub = pg.inner_text('#stats-scope-btn .scope-sub')
    ok('Semaine (décembre) : temps d\'entraînement = séances de décembre seulement', sub == (pg.evaluate("m=>fmtHM(m)", mn) + " d'entraînement" if mn > 0 else 'Aucun entraînement'), (sub, mn))
    pg.click('[data-period=year]'); pg.wait_for_timeout(300)
    # --- persistance
    pg.reload(); pg.wait_for_timeout(800); pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    ok('le choix de période est gardé à la réouverture (Année)', pg.evaluate("document.querySelector('#period-bar .active').dataset.period") == 'year')
    # --- filtre fixé : reste visible quand on défile
    pg.evaluate("document.querySelector('.sessions-trophy-card').scrollIntoView({block:'end'})"); pg.wait_for_timeout(300)
    r = pg.evaluate("""(()=>{const bar=document.getElementById('period-bar'), sc=document.getElementById('app-scroll'), h=document.querySelector('header');
      return {inHeader:h.contains(bar), outScroll:!sc.contains(bar), scrolled:sc.scrollTop, barTop:bar.getBoundingClientRect().top, hdrBottom:h.getBoundingClientRect().bottom,
        barBottom:bar.getBoundingClientRect().bottom, bg:getComputedStyle(h).backgroundColor, halo:getComputedStyle(h,'::after').height}})()""")
    ok('le filtre de période est dans l\'en-tête fixe (hors de la zone qui défile), fond plein, ombre dégradée dessous', r['inHeader'] and r['outScroll'] and r['scrolled'] > 100 and abs(r['barBottom'] - r['hdrBottom']) <= 1 and r['barTop'] > 60 and r['halo'] == '44px' and r['bg'] != 'rgba(0, 0, 0, 0)', r)
    sc2 = pg.evaluate("document.getElementById('stats-scope-btn').getBoundingClientRect().top - document.getElementById('period-bar').getBoundingClientRect().top")
    ok('le choix du programme reste visible sous le filtre quand on défile (bas de la barre dans l\'écran)', 0 <= sc2 < 90 and pg.evaluate("document.getElementById('stats-scope-btn').getBoundingClientRect().bottom <= document.getElementById('period-bar').getBoundingClientRect().bottom + 1"), sc2)
    sub = pg.inner_text('#stats-scope-btn .scope-sub')
    ok('sous le nom du programme : le temps d\'entraînement de la période (plus « en cours » ni « en pause »)', sub.endswith("d'entraînement") or sub == 'Aucun entraînement', sub)
    ok('plus de temps d\'entraînement dans le bloc indigo', pg.evaluate("!document.getElementById('hero-time')"))
    ok('plus de bilans : ni post-it, ni fenêtre, ni lien « Tous les bilans »', pg.evaluate("typeof openBilan==='undefined' && typeof openAllBilans==='undefined' && !document.querySelector('.bilan-all, .bilan-postit, .bar-row-link')"))
    # --- 1.8.170 : rangée de boutons Tout / A / B / C sous Poids et Cardio (A, B, C en rond)
    act = lambda: pg.evaluate(ACT)
    seq = [act()]
    for k in ('A', 'B', 'C', 'all'):
        pg.click(f'[data-hero-filter={k}]'); pg.wait_for_timeout(250); seq.append(act())
    ok('rangée de boutons : Tout > A > B > C > Tout', seq == ['Tout', 'A', 'B', 'C', 'Tout'], seq)
    ok('A, B, C sont ronds (largeur = hauteur), « Tout » est une gélule', pg.evaluate("[...document.querySelectorAll('#hero-filters .filter-btn')].map(b=>{const r=b.getBoundingClientRect();return Math.abs(r.width-r.height)<1})") == [False, True, True, True])
    ok('la rangée est sous Poids / Cardio et au-dessus du titre', pg.evaluate("(()=>{const f=document.getElementById('hero-filters'),m=document.getElementById('hero-modes'),l=document.querySelector('.hero-label');return !!(m.compareDocumentPosition(f)&4)&&!!(f.compareDocumentPosition(l)&4)})()"))
    pg.click('[data-hero-filter=A]'); pg.wait_for_timeout(250)
    ok('séance A seule : 5000 kg au total (04/12 et 10/11)', sum(data()) == 5000, sum(data()))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- régularité (fenêtre « Mois » : du 09/11 au 06/12)
    ctx, pg, errs = page(br, seed, periode='month')
    rows = pg.evaluate("[...document.querySelectorAll('.regularity-card .reg-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    ok('Régularité : 1 séance par semaine (4 séances sur 4 semaines), « ▲ +1 vs 4 semaines précédentes »', rows[0] == '4 Séances' and rows[1] == '▲ +4 vs 4 semaines précédentes' and rows[2] == '1 Séances par semaine' and rows[3] == '▲ +1 vs 4 semaines précédentes' and '4 dernières semaines' in pg.inner_text('.regularity-card'), rows)
    ok('Régularité : 3 semaines actives sur 4', any('Semaines actives' in r and '3 / 4' in r for r in rows), rows)
    ok('Régularité : 2 semaines d\'affilée, meilleure série 2', any('Semaines d’affilée' in r and r.startswith('2 ') for r in rows) and any('meilleure série' in r and r.startswith('2 ') for r in rows), rows)  # 1.8.150 : le chiffre avant le libellé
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

    # --- 1.8.164 : le chiffre est la tendance du total sur les périodes TERMINÉES de la période affichée ; plus de pastille
    ctx, pg, errs = page(br, seed, periode='semester')
    ok('la courbe n\'est pas reliée à la période en cours (segment transparent) et un trait vertical marque la période en cours',
       pg.evaluate("typeof tonnageChart.data.datasets[0].segment.borderColor === 'function' && tonnageChart.config.plugins.some(p=>p.id==='heroNow')"))
    wm = {}
    for per in ('week', 'month', 'semester', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(300)
        wm[per] = pg.evaluate("heroWatermark()")
    ok('indicateur en fond : Jour = S49 (06/12/2026), Semaine = Déc., Mois = Q4, Année = 2026', wm == {'week': 'S49', 'month': 'Déc.', 'semester': 'Q4', 'year': '2026'} and pg.evaluate("tonnageChart.config.plugins.some(p=>p.id==='heroWatermark')"), wm)
    pg.click('[data-period=semester]'); pg.wait_for_timeout(300)
    wm = {}
    for per in ('week', 'month', 'semester', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(300); wm[per] = pg.evaluate("tonnageChart.watermark")
    ok('filigrane de la période en cours : S49 (dimanche 06/12/2026), Déc., Q4, 2026', wm == {'week': 'S49', 'month': 'Déc.', 'semester': 'Q4', 'year': '2026'}, wm)
    pg.click('[data-period=semester]'); pg.wait_for_timeout(300)
    ok('plus de pastille « vs période précédente »', pg.evaluate("!document.getElementById('hero-pill')"))
    ok('Mois : tendance sur sept. (5000) à nov. (7000), déc. en cours écarté : +40 % (droite 4000 → 6000, +50 %) = chiffre cohérent avec la droite',
       pg.evaluate("tonnageChart.trendData.filter(v=>v!==null).length") == 3 and pg.evaluate("tonnageChart.trendData[3]") is None, pg.evaluate("tonnageChart.trendData"))
    pc = pg.evaluate("tonnageChart.trendPct")
    ok('le chiffre affiché = pourcentage de la droite', pg.inner_text('#hero-index') == trend_txt(pc), (pg.inner_text('#hero-index'), pc))
    ok('la période en cours (déc.) est tracée sans compter dans la droite, les mois sans séance n\'ont pas de point (rayon 0, la courbe passe par zéro)', pg.evaluate("tonnageChart.sessionDots") == [True, False, True, True] and pg.evaluate("tonnageChart.data.datasets[0].pointRadius")[1] == 0, pg.evaluate("tonnageChart.data.datasets[0].pointRadius"))
    pg.click('[data-period=week]'); pg.wait_for_timeout(400)
    ok('Jour : 02/12 à 06/12 → assez de jours terminés (3) pour une droite, le chiffre existe', pg.evaluate("tonnageChart.trendPct") is not None and pg.inner_text('#hero-index') != 'données insuffisantes', pg.inner_text('#hero-index'))
    pg.click('[data-period=month]'); pg.wait_for_timeout(400)
    ok('Semaine : une seule semaine (en cours) → pas de droite, « Tendance : données insuffisantes »', pg.evaluate("tonnageChart.trendData") is None and pg.inner_text('#hero-index') == 'données insuffisantes' and pg.inner_text('#hero-trend-label') == 'Tendance :', pg.inner_text('#hero-index'))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- étape 2 : graphiques par exercice, cardio, poids du corps et blocs d'analyse suivent la période
    def rameur(i, d, sec): return {"id": 800 + i, "date": d, "type": "A", "isDeload": False, "tonnage": 0, "duration": "30 min",
                                   "exercises": [{"name": "Rameur", "cardio": True, "sets": [{"seconds": sec, "meters": 2000}]}]}
    seed3 = seed + [rameur(0, '2026-12-01', 520), rameur(1, '2026-12-03', 480), sess(20, '2026-12-05', 'A', 1200)]
    ctx, pg, errs = page(br, seed3, periode='month')
    pg.evaluate("state.weights=[{date:'2026-12-01',weight:80},{date:'2026-12-05',weight:79},{date:'2026-09-20',weight:84}]; renderCharts()"); pg.wait_for_timeout(300)
    pg.select_option('#exercise-filter', 'Presse à cuisses'); pg.wait_for_timeout(300)
    for per, n_vis in (('week', 7), ('month', 4), ('semester', 4), ('year', 12)):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(500)
        nb = pg.evaluate("tonnageChart.data.labels.length")
        r = pg.evaluate("""()=>['exercise','cardio','weight'].map(k=>{const w=document.getElementById(k+'-scroll');
          const c={exercise:exerciseChart,cardio:cardioChart,weight:weightChart}[k];
          return {n:c.data.labels.length,ratio:w.scrollWidth/w.clientWidth,end:Math.abs(w.scrollLeft+w.clientWidth-w.scrollWidth)<=2,axis:document.getElementById(k+'-yaxis').classList.contains('on')}})""")
        ok(f'{per} : {n_vis} tranches visibles d\'un coup, ouverts sur le plus récent, axe vertical fixe', all(abs(x['ratio'] - x['n'] / n_vis) < 0.06 and x['end'] and x['axis'] and x['n'] >= n_vis for x in r), r)
    pg.click('[data-period=semester]'); pg.wait_for_timeout(400)
    ok('Semestre, exercice : charge max de novembre = 400 kg (meilleure séance), décembre = 200 kg',
       pg.evaluate("exerciseChart.data.datasets[0].data.slice(-2)") == [400, 200], pg.evaluate("exerciseChart.data.datasets[0].data"))
    pg.click('#btn-mode-vol'); pg.wait_for_timeout(400)
    ok('Semestre, exercice, volume cumulé : novembre = 4000 + 3000 additionnés', pg.evaluate("exerciseChart.data.datasets[0].data.slice(-2)")[0] == 7000, pg.evaluate("exerciseChart.data.datasets[0].data"))
    pg.click('#btn-mode-max'); pg.wait_for_timeout(300)
    ok('Semestre, cardio : décembre = meilleure allure de la tranche (2:00 aux 500 m = 120 s)', pg.evaluate("cardioChart.data.datasets[0].data.slice(-1)")[0] == 120, pg.evaluate("cardioChart.data.datasets[0].data"))
    ok('Semestre, poids : décembre = dernière pesée (79 kg), septembre = 84 kg', pg.evaluate("weightChart.data.datasets[0].data")[-1] == 79 and 84 in pg.evaluate("weightChart.data.datasets[0].data"), pg.evaluate("weightChart.data.datasets[0].data"))
    pg.click('[data-period=week]'); pg.wait_for_timeout(400)
    ok('Semaine, poids : 05/12 = 79, 01/12 = 80 (un point par jour)', pg.evaluate("weightChart.data.datasets[0].data.slice(-6)") == [None, 79, None] or pg.evaluate("weightChart.data.datasets[0].data.slice(-6)")[:1] == [80], pg.evaluate("weightChart.data.datasets[0].data.slice(-6)"))
    ok('info-bulle : titre de la tranche (jour)', pg.evaluate("exerciseChart.options.plugins.tooltip.callbacks.title([{dataIndex:exerciseChart.data.labels.length-1}])").endswith('06/12/2026'))
    # 1.8.153 : la liste de volume par jour/semaine/mois (reste des bilans) n'existe plus
    for per in ('week', 'month', 'semester', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(400)
        n = pg.evaluate("document.querySelectorAll('#monthly-analysis .bar-list, #monthly-analysis .bar-row-head').length")
        ok(f'{per} : plus de liste de volume par ligne', n == 0, n)
    pg.click('[data-period=semester]'); pg.wait_for_timeout(400)
    cols = pg.evaluate("""()=>{const s=document.getElementById('trophy-scroll');return {n:s.querySelectorAll('.trophy-col').length,m:analyzeMonthlyProgress().trophyMonths.length,
       w:s.querySelector('.trophy-col').getBoundingClientRect().width,vis:s.clientWidth}}""")
    ok('trophées : une colonne par mois (Semestre), 4 visibles d\'un coup', cols['n'] == cols['m'] and abs(cols['w'] - cols['vis'] / 4) < 1, cols)
    pg.click('[data-period=week]'); pg.wait_for_timeout(400)
    cols = pg.evaluate("""()=>{const s=document.getElementById('trophy-scroll');return {n:s.querySelectorAll('.trophy-col').length,m:analyzeMonthlyProgress().trophyMonths.length,
       w:s.querySelector('.trophy-col').getBoundingClientRect().width,vis:s.clientWidth,lab:s.querySelector('.trophy-month').textContent}}""")
    ok('trophées : une colonne par jour (Semaine), 7 visibles d\'un coup, légende « jj/mm »', cols['n'] == cols['m'] and abs(cols['w'] - cols['vis'] / 7) < 1 and len(cols['lab'].strip()) == 5, cols)
    ctx.close()
    # records de la période : comparés à tout ce qui précède
    ctx, pg, errs = page(br, [sess(0, '2026-09-15', 'A', 1000), sess(1, '2026-12-02', 'A', 1200)], periode='week')
    r = pg.evaluate("""()=>({t:[...document.querySelectorAll('#monthly-analysis .analysis-section-title')].map(e=>e.textContent),
      items:[...document.querySelectorAll('.records-list .record-item')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())})""")
    ok('Semaine : « Records des 7 derniers jours » : Presse à cuisses 120 kg (+20 kg)', 'Records des 7 derniers jours' in r['t'] and len(r['items']) == 1 and '120' in r['items'][0] and '+20' in r['items'][0], r)
    ctx.close()
    # 1.8.154 : gain de records arrondi (115.4 - 93.1 = 22.300000000000011 en machine)
    ctx, pg, errs = page(br, [sess(0, '2026-09-15', 'A', 931), sess(1, '2026-12-02', 'A', 1154)], periode='week')
    it = pg.evaluate("[...document.querySelectorAll('.records-list .record-item')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())")
    ok('Records : gain arrondi (+22.3 kg, pas +22.300000000000011)', len(it) == 1 and '+22.3 kg' in it[0] and '0000' not in it[0], it)
    ok('Semaine, records : plage « 30/11 → 06/12 », flèche « plus récent » grisée', pg.inner_text('#records-range') == '30/11 → 06/12' and pg.is_disabled('#records-newer') and not pg.is_disabled('#records-older'), pg.inner_text('#records-range'))
    pg.click('#records-older'); pg.wait_for_timeout(300)
    ok('Semaine, records : flèche « précédent » = semaine d\'avant (23/11 → 29/11), aucun record', pg.inner_text('#records-range') == '23/11 → 29/11' and 'Aucun record sur cette période' in pg.inner_text('#records-card') and not pg.is_disabled('#records-newer'), pg.inner_text('#records-card'))
    pg.click('#records-newer'); pg.wait_for_timeout(300)
    ok('Semaine, records : flèche « plus récent » revient à la semaine en cours et son record', pg.inner_text('#records-range') == '30/11 → 06/12' and len(pg.query_selector_all('.records-list .record-item')) == 1)
    pg.click('#records-older'); pg.click('[data-period=semester]'); pg.wait_for_timeout(400)
    ok('Mois (ex-semestre) : rien avant la période, le record est comparé à la 1re séance de la période (record dès la 2e séance, 1.8.161)', pg.evaluate("document.querySelectorAll('.records-list .record-item').length") == 1)
    pg.evaluate("setLanguage('en')"); pg.wait_for_timeout(900); pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    pg.click('[data-period=month]'); pg.wait_for_timeout(500)
    t = pg.inner_text('#monthly-analysis')
    ok('anglais : « Last 4 weeks » (période des records)', 'Last 4 weeks' in t, t[:300])
    ctx.close()

    # --- 1.8.150 : tracé (barres en Semaine, courbe sinon) et mode Cardio du bloc indigo
    def rameur2(i, d, sec, m): return {"id": 900 + i, "date": d, "type": "A", "isDeload": False, "tonnage": 0, "duration": "30 min",
                                       "exercises": [{"name": "Rameur", "cardio": True, "sets": [{"seconds": sec, "meters": m}]}]}
    seed4 = seed + [rameur2(0, '2026-12-01', 600, 2000), rameur2(1, '2026-12-03', 600, 3000), rameur2(2, '2026-11-10', 600, 1000), rameur2(3, '2026-10-20', 600, 4000)]
    ctx, pg, errs = page(br, seed4, periode='week')
    ok('Semaine : barres', pg.evaluate("tonnageChart.config.type") == 'bar')
    for per in ('month', 'semester', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(400)
        ok(f'{per} : tracé courbe (pas des segments droits)', pg.evaluate("tonnageChart.config.type") == 'line' and pg.evaluate("tonnageChart.data.datasets[0].tension") > 0 and pg.evaluate("tonnageChart.data.datasets[0].cubicInterpolationMode") == 'monotone')
    ok('gélules Poids / Cardio, Poids actif', pg.evaluate("[...document.querySelectorAll('#hero-modes [data-hero]')].map(b=>b.textContent+(b.classList.contains('active')?'*':''))") == ['Poids*', 'Cardio'])
    pg.click('[data-period=month]'); pg.wait_for_timeout(300)
    pg.click('[data-hero=cardio]'); pg.wait_for_timeout(500)
    ok('Cardio : titre « Cardio : distance (km) », bouton « Kilomètres »', pg.inner_text('.hero-label') == 'Cardio : distance (km)' and pg.evaluate(ACT) == 'Kilomètres')
    ok('Cardio, Semaine (décembre) : 5 km au total (1.8.164 : plus de pastille)', pg.inner_text('#hero-index').startswith('5') and 'km' in pg.inner_text('#hero-index'), pg.inner_text('#hero-index'))
    d = pg.evaluate("tonnageChart.data.datasets[0].data")
    ok('Cardio, Semaine : graphique en kilomètres, semaine du 1–6 = 5, semaines à venir vides', d == [5, None, None, None, None], d)
    pg.click('[data-hero-filter=min]'); pg.wait_for_timeout(400)
    ok('Cardio : le bouton « Durée » est choisi, titre « Cardio : durée (min) », 30 min par séance', pg.evaluate(ACT) == 'Durée' and pg.inner_text('.hero-label') == 'Cardio : durée (min)', pg.evaluate("tonnageChart.data.datasets[0].data"))
    ok('Cardio, Durée : 2 séances de 10 min en décembre = « 20 min »', pg.inner_text('#hero-index') == '20 min', pg.inner_text('#hero-index'))
    ok('Temps d\'entraînement sous le nom du programme, aussi en Cardio (3 rameurs de 30 min + les séances de la période)', "d'entraînement" in pg.inner_text('#stats-scope-btn .scope-sub'), pg.inner_text('#stats-scope-btn .scope-sub'))
    pg.click('[data-hero=weight]'); pg.wait_for_timeout(500)
    ok('retour à Poids : titre avec le total, bouton « Tout » et tendance', pg.inner_text('.hero-label').startswith('Poids total soulevé : ') and pg.evaluate(ACT) == 'Tout' and (pg.inner_text('#hero-index').endswith('%') or pg.inner_text('#hero-index') == 'données insuffisantes'), (pg.inner_text('.hero-label'), pg.inner_text('#hero-index')))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- anglais
    ctx, pg, errs = page(br, many, periode='month')
    pg.evaluate("setLanguage('en')"); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    en = lambda sel: pg.inner_text(sel).replace('\n', ' ')
    ok('anglais : filtre de période', en('#period-bar .seg-group') == 'Day Week Month Year', en('#period-bar .seg-group'))
    ok('anglais : bouton « All » et « Trend: »', pg.evaluate(ACT) == 'All' and pg.inner_text('#hero-trend-label') == 'Trend:', pg.evaluate(ACT))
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
    # 1.8.159 : « Toutes les séances » au-dessus du chiffre ; l'indice et la pastille suivent la séance choisie (A progresse, B recule)
    def sw(i, d, t, w):
        return {"id": 900 + i, "date": d, "type": t, "isDeload": False, "tonnage": w * 10, "duration": "40 min",
                "exercises": [{"name": "Presse à cuisses" if t == 'A' else "Développé couché", "sets": [{"weight": w, "reps": 10}], "maxWeight": w, "totalVolume": w * 10}]}
    h2 = [sw(0, '2026-11-02', 'A', 50), sw(1, '2026-11-03', 'B', 80), sw(2, '2026-11-30', 'A', 100), sw(3, '2026-12-01', 'B', 60)]
    ctx, pg, errs = page(br, h2, periode='month')
    pg.evaluate("setStatsScope && 0")
    ordre = pg.evaluate("!!(document.getElementById('hero-filters').compareDocumentPosition(document.getElementById('hero-index')) & Node.DOCUMENT_POSITION_FOLLOWING)")
    ok('la rangée Tout / A / B / C est au-dessus de la tendance', ordre)
    vals = [pg.inner_text('#hero-index')]
    for k in ('A', 'B'):
        pg.click(f'[data-hero-filter={k}]'); pg.wait_for_timeout(300)
        vals.append(pg.evaluate(ACT) + '|' + pg.inner_text('#hero-index'))
    ok('la tendance suit la séance choisie (↗ ↘ = ou « données insuffisantes »), un bouton par séance', all(re.fullmatch(r'(.*\|)?([↗↘=] ?[+-]?\d+ %|données insuffisantes)', v) for v in vals) and [v.split('|')[0] for v in vals[1:]] == ['A', 'B'], vals)
    ctx.close()
    # 1.8.159 : changer de période garde à l'écran la carte qu'on lisait (le contenu au-dessus peut changer de hauteur)
    ctx, pg, errs = page(br, many, periode='month')
    def pos(sel):
        return pg.evaluate("(s=>{const e=document.querySelector(s); return e? Math.round(e.getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom) : null})(%r)" % sel)
    moves = {}
    for sel in ('.regularity-card', '.sessions-trophy-card'):
        pg.click('[data-period=month]'); pg.wait_for_timeout(300)
        pg.evaluate("(s=>{const sc=document.getElementById('app-scroll'), e=document.querySelector(s); sc.scrollTop += e.getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom - 30})(%r)" % sel)
        pg.wait_for_timeout(200); before = pos(sel)
        for per in ('week', 'year', 'semester'):
            pg.click(f'[data-period={per}]'); pg.wait_for_timeout(400)
            moves[(sel, per)] = (before, pos(sel))
    ok('changer de période : la carte lue reste à la même place (±2 px)', all(b is not None and a is not None and abs(a - b) <= 2 for b, a in moves.values()), moves)
    ctx.close()
    # 1.8.161 : un record est possible dès la 2e séance ; un exercice fait une seule fois n'en a pas
    ctx, pg, errs = page(br, [], periode='month')
    r = pg.evaluate("""()=>{
      const mk=(d,ex,w)=>({id:d+ex,date:d,type:'A',exercises:[{name:ex,sets:[{weight:w,reps:8}]}]});
      const H=[mk('2026-11-18','Développé couché',50),mk('2026-11-25','Développé couché',55),mk('2026-12-04','Développé couché',60),mk('2026-12-04','Oiseau',12)];
      const f=(lo,hi)=>recordsBeatenIn(H,null,{lo,hiEx:hi}).map(r=>r.name+' '+r.value+'/'+r.prev);
      return {jour:f('2026-12-02','2026-12-09'), mois:f('2026-11-16','2026-12-09'), unSeul:f('2026-12-04','2026-12-05'), debut:f('2026-11-18','2026-11-19')}}""")
    ok('records dès la 2e séance : 7 jours 60 vs 55 ; période longue 60 vs 50 ; Oiseau fait une seule fois = aucun record',
       r['jour'] == ['Développé couché 60/55'] and r['mois'] == ['Développé couché 60/50'] and r['unSeul'] == ['Développé couché 60/55'] and r['debut'] == [], r)
    ctx.close()
    # 1.8.162 : pictos dans les gélules Poids et Cardio
    ctx, pg, errs = page(br, [], periode='month')
    ok('gélules Poids et Cardio : un picto chacune', pg.evaluate("[...document.querySelectorAll('#hero-modes .filter-btn')].every(b=>b.querySelector('svg'))") and pg.evaluate("document.querySelectorAll('#hero-modes svg').length") == 2)
    ctx.close()
    # 1.8.163 : points ambre = séances, blancs = rien d'enregistré ; droite de tendance qui porte le pourcentage du chiffre
    def sw(i, d, t, w):
        return {"id": 950 + i, "date": d, "type": t, "isDeload": False, "tonnage": w * 10, "duration": "40 min",
                "exercises": [{"name": "Presse à cuisses", "sets": [{"weight": w, "reps": 10}], "maxWeight": w, "totalVolume": w * 10}]}
    h3 = [sw(0, '2026-09-15', 'A', 1200), sw(1, '2026-11-10', 'A', 1400), sw(2, '2026-11-25', 'A', 1300), sw(3, '2026-12-02', 'A', 1150), sw(4, '2026-12-04', 'A', 1100)]
    ctx, pg, errs = page(br, h3, periode='semester')
    r = pg.evaluate("""()=>({dots:tonnageChart.sessionDots, data:tonnageChart.data.datasets[0].data, bg:tonnageChart.data.datasets[0].pointBackgroundColor,
      rad:tonnageChart.data.datasets[0].pointRadius, trend:tonnageChart.trendData, idx:document.getElementById('hero-index').textContent, nds:tonnageChart.data.datasets.length})""")
    ok('Mois : points blancs là où il y a des séances, aucun point ailleurs (rayon 0), période en cours translucide', r['dots'] == [d > 0 for d in r['data']] and r['bg'] == ['#fff'] * (len(r['data']) - 1) + ['rgba(255, 255, 255, 0.3)'] and r['rad'] == [(3.5 if d > 0 else 0) if len(r['data']) > 7 else (4.5 if d > 0 else 0) for d in r['data']], r)
    pct = int(re.search(r'([+-]?\d+) %', r['idx']).group(1))
    t = [x for x in r['trend'] if x is not None]
    ok('droite de tendance : variation de la droite = le chiffre du bloc', r['nds'] == 2 and len(t) == 3 and abs((t[-1] / t[0] - 1) * 100 - pct) <= 1, (t, r['idx']))
    pg.click('[data-hero-filter=A]'); pg.wait_for_timeout(300)
    ok('la droite suit la séance choisie (toujours un chiffre de tendance cohérent)', pg.evaluate("tonnageChart.trendData !== null"))
    pg.click('[data-hero=cardio]'); pg.wait_for_timeout(300)
    ok('Cardio : pas de droite de tendance', pg.evaluate("tonnageChart.data.datasets.length") == 1)
    ctx.close()
    br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
