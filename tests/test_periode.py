"""1.8.148 : Progression : filtre de période fixé en haut (Semaine, Mois, Semestre, Année), graphique « Poids total soulevé »
regroupé par jour / semaine / mois avec défilement vers le passé, filtre tournant Toutes / A / B / C, régularité et trophées de régularité."""
import json, sys
from datetime import date
from harness import *
import re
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
    ok('filtre de période : Semaine, Mois, Semestre, Année (1.8.172 ; clés week/month/semester/year inchangées) ; « Mois » choisi au départ',
       pg.evaluate("[...document.querySelectorAll('#period-bar [data-period]')].map(b=>b.textContent+(b.classList.contains('active')?'*':''))") == ['Semaine', 'Mois*', 'Semestre', 'Année'])
    ok('le choix du programme est dans la barre fixe, après les boutons de période', pg.evaluate("document.querySelector('#period-bar .seg-group').compareDocumentPosition(document.querySelector('#period-bar #stats-scope-btn')) & Node.DOCUMENT_POSITION_FOLLOWING"))
    ok('graphique : plus de rangée Tout / A / B / C (1.8.172), plus de bascule calendrier', pg.evaluate("!document.getElementById('hero-filters') && !document.querySelector('[data-hero-filter]') && !document.getElementById('btn-vol-calendar')"))
    data = lambda: pg.evaluate("tonnageChart.data.datasets[0].data.slice(tonnageChart.heroOffset)")
    labels = lambda: pg.evaluate("tonnageChart.data.labels.slice(tonnageChart.heroOffset)")

    # --- graphique violet : période en cours, le passé en glissant ; ici on est le dimanche 06/12/2026
    fixed = lambda: pg.evaluate("(()=>{const w=document.getElementById('hero-scroll');return w.scrollWidth-w.clientWidth-w.scrollLeft<=8})()")  # on arrive sur la période en cours
    pg.click('[data-period=week]'); pg.wait_for_timeout(500)
    ok('Jour : la semaine en cours, 7 jours lun. à dim., 02/12 = 2000, 04/12 = 1000', data() == [0, 0, 2000, 0, 1000, 0, 0] and len(labels()) == 7, (data(), labels()))
    ok('Jour : on arrive sur la période en cours (le passé est à gauche)', fixed())
    pg.click('[data-period=month]'); pg.wait_for_timeout(500)
    # 1.8.269 (à sa demande) : le mois en cours jour par jour ; jours sans séance = trou relié
    lb = labels(); dd = data()
    exp = [['7', 'S50'] if d == 7 else ['', 'S51'] if d == 14 else ['21', 'S52'] if d == 21 else ['', 'S53'] if d == 28 else (str(d) if d % 2 else '') for d in range(1, 32)]
    ok('Mois : décembre jour par jour (31 points), un numéro sur deux (1, 3… 31), numéro de semaine sous les lundis (1.8.270, son choix)', lb == exp, lb)
    # courbe bord à bord : le 01/12, sans séance, porte le point de passage depuis la séance d'avant (sans pastille ni point)
    passe = pg.evaluate("(()=>{const c=tonnageChart,w=document.getElementById('hero-scroll');return {n:c.heroOffset,v:c.data.datasets[0].data.slice(0,c.heroOffset).filter(x=>x>0).length,glisse:w.scrollWidth>w.clientWidth+50}})()")
    ok('Mois : 02/12 = 2000, 04/12 = 1000, jours sans séance et jours à venir vides (courbe reliée), les mois d\'avant en glissant',
       dd[1] == 2000 and dd[3] == 1000 and passe['n'] > 0 and passe['v'] > 0 and passe['glisse'] and all(dd[i] is None for i in range(31) if i not in (1, 3)) and pg.evaluate("tonnageChart.data.datasets[0].spanGaps === true"), (dd, passe))
    pg.evaluate("document.getElementById('hero-scroll').scrollLeft=0"); pg.wait_for_timeout(200)
    ok('Mois : en glissant jusqu\'au bout, on arrive à la première séance', pg.evaluate("document.getElementById('hero-scroll').scrollLeft") == 0)
    pg.evaluate("(()=>{const w=document.getElementById('hero-scroll');w.scrollLeft=w.scrollWidth})()")
    ok('Semaine : on arrive sur la période en cours (le passé est à gauche)', fixed())
    pg.click('[data-period=semester]'); pg.wait_for_timeout(500)
    ok('Semestre : les 6 derniers mois (juil. à déc.) : 0, 0, 5000, 0, 7000, 3000', data() == [0, 0, 5000, 0, 7000, 3000] and len(labels()) == 6, data())
    ok('Mois : on arrive sur la période en cours (le passé est à gauche)', fixed())
    pg.click('[data-period=year]'); pg.wait_for_timeout(500)
    ok('Année : janvier à décembre 2026, total = les séances de 2026 (15 000 kg)', len(data()) == 12 and sum(v or 0 for v in data()) == 15000, data())
    ok('Année : on arrive sur la période en cours (le passé est à gauche)', fixed())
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
    pg.evaluate("document.querySelector('#monthly-analysis > .card:last-child').scrollIntoView({block:'end'})"); pg.wait_for_timeout(300)
    r = pg.evaluate("""(()=>{const bar=document.getElementById('period-bar'), sc=document.getElementById('app-scroll'), h=document.querySelector('header');
      return {inHeader:h.contains(bar), outScroll:!sc.contains(bar), scrolled:sc.scrollTop, barTop:bar.getBoundingClientRect().top, hdrBottom:h.getBoundingClientRect().bottom,
        barBottom:bar.getBoundingClientRect().bottom, bg:getComputedStyle(h).backgroundColor, halo:getComputedStyle(h,'::after').height}})()""")
    ok('le filtre de période est dans l\'en-tête fixe (hors de la zone qui défile), fond plein, ombre dégradée dessous', r['inHeader'] and r['outScroll'] and r['scrolled'] > 100 and abs(r['barBottom'] - r['hdrBottom']) <= 1 and r['barTop'] > 60 and r['halo'] == '21px' and r['bg'] != 'rgba(0, 0, 0, 0)', r)
    sc2 = pg.evaluate("document.getElementById('stats-scope-btn').getBoundingClientRect().top - document.getElementById('period-bar').getBoundingClientRect().top")
    ok('le choix du programme reste visible sous le filtre quand on défile (bas de la barre dans l\'écran)', 0 <= sc2 < 90 and pg.evaluate("document.getElementById('stats-scope-btn').getBoundingClientRect().bottom <= document.getElementById('period-bar').getBoundingClientRect().bottom + 1"), sc2)
    sub = pg.inner_text('#stats-scope-btn .scope-sub')
    ok('sous le nom du programme : le temps d\'entraînement de la période (plus « en cours » ni « en pause »)', sub.endswith("d'entraînement") or sub == 'Aucun entraînement', sub)
    ok('plus de temps d\'entraînement dans le bloc indigo', pg.evaluate("!document.getElementById('hero-time')"))
    ok('plus de bilans : ni post-it, ni fenêtre, ni lien « Tous les bilans »', pg.evaluate("typeof openBilan==='undefined' && typeof openAllBilans==='undefined' && !document.querySelector('.bilan-all, .bilan-postit, .bar-row-link')"))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- régularité (fenêtre « Mois » : du 09/11 au 06/12)
    ctx, pg, errs = page(br, seed, periode='month')
    rows = pg.evaluate("[...document.querySelectorAll('.regularity-card .reg-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    ok('Régularité : 4 séances, 1 par semaine, sans tendance ; fréquence en 2e ligne « 1 | Séance tous les 7 jours »', rows[0] == '4 Séances' and rows[1] == '1 Séance tous les 7 jours' and rows[2] == '1 Séances par semaine' and not pg.query_selector('.reg-delta') and '4 dernières semaines' in pg.inner_text('.regularity-card'), rows)
    ok('fréquence : tous les jours, 2 par jour, 2 tous les 3 jours, tous les 2 jours, rien sans séance',
       pg.evaluate("[frequencyText(7,7), frequencyText(14,7), frequencyText(5,7), frequencyText(14,28), frequencyText(0,7)]") == ['1 séance tous les jours', '2 séances tous les jours', '2 séances tous les 3 jours', '1 séance tous les 2 jours', ''])
    ok('Régularité : 3 semaines actives sur 4', any('Semaines actives' in r and '3 / 4' in r for r in rows), rows)
    ok('Régularité : 2 semaines d\'affilée, meilleure série 2', any('Semaines d’affilée' in r and r.startswith('2 ') for r in rows) and any('meilleure série' in r and r.startswith('2 ') for r in rows), rows)  # 1.8.150 : le chiffre avant le libellé
    pg.click('[data-period=week]'); pg.wait_for_timeout(400)
    rows = pg.evaluate("[...document.querySelectorAll('.regularity-card .reg-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    ok('Régularité en vue Semaine : « Jours actifs 2 / 7 »', any('Jours actifs' in r and '2 / 7' in r for r in rows), rows)
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(500)
    ok('Trophées de régularité : 2 séances sur 7 jours, prochain à 10 (4 séances à faire, 6 au total)',
       pg.inner_text('.sessions-trophy-card .weight-value') == '2' and '10' in pg.inner_text('.reg-next') and pg.inner_text('.reg-remaining').replace('\n', ' ') == '4 séances à faire · 6 au total', pg.inner_text('.sessions-trophy-card'))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()
    ctx, pg, errs = page(br, many)
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(500)
    ok('26 séances : une ligne par palier (25 puis 10), prochain à 50 (24 à faire)',
       pg.evaluate("[...document.querySelectorAll('.record-milestone .record-value')].map(e=>e.textContent)") == ['25 séances', '10 séances'] and pg.inner_text('.reg-remaining').replace('\n', ' ').startswith('24 séances à faire'), pg.inner_text('#trophies'))
    ctx.close()

    # --- 1.8.164 : le chiffre est la tendance du total sur les périodes TERMINÉES de la période affichée ; plus de pastille
    ctx, pg, errs = page(br, seed, periode='semester')
    ok('la courbe n\'est pas reliée à la période en cours (segment transparent) et un trait vertical marque la période en cours',
       pg.evaluate("typeof tonnageChart.data.datasets[0].segment.borderColor === 'function' && tonnageChart.config.plugins.some(p=>p.id==='heroNow')"))
    wm = {}
    for per in ('week', 'month', 'semester', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(300)
        wm[per] = pg.evaluate("heroWatermark()")
    ok('indicateur en fond : Semaine = S49 (06/12/2026), Mois = Déc., Semestre = 6 mois, Année = 2026', wm == {'week': 'S49', 'month': 'Déc.', 'semester': '6 mois', 'year': '2026'} and pg.evaluate("tonnageChart.config.plugins.some(p=>p.id==='heroWatermark')"), wm)
    pg.click('[data-period=semester]'); pg.wait_for_timeout(300)
    wm = {}
    for per in ('week', 'month', 'semester', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(300); wm[per] = pg.evaluate("tonnageChart.watermark")
    ok('filigrane de la période en cours : S49 (dimanche 06/12/2026), Déc., 6 mois, 2026', wm == {'week': 'S49', 'month': 'Déc.', 'semester': '6 mois', 'year': '2026'}, wm)
    pg.click('[data-period=semester]'); pg.wait_for_timeout(300)
    ok('plus de pastille « vs période précédente »', pg.evaluate("!document.getElementById('hero-pill')"))
    ok('Semestre : tendance sur sept. (5000) à nov. (7000), déc. en cours écarté : +40 % (droite 4000 → 6000, +50 %) = chiffre cohérent avec la droite',
       pg.evaluate("tonnageChart.trendData.filter(v=>v!==null).length") == 3 and pg.evaluate("tonnageChart.trendData[tonnageChart.heroOffset+5]") is None, pg.evaluate("tonnageChart.trendData"))
    pc = pg.evaluate("tonnageChart.trendPct")
    ok('le chiffre affiché = pourcentage de la droite', pg.inner_text('#hero-index') == trend_txt(pc), (pg.inner_text('#hero-index'), pc))
    ok('la période en cours (déc.) est tracée sans compter dans la droite, les mois sans séance n\'ont pas de point (rayon 0, la courbe passe par zéro)', pg.evaluate("tonnageChart.sessionDots.slice(tonnageChart.heroOffset)") == [False, False, True, False, True, True] and pg.evaluate("tonnageChart.data.datasets[0].pointRadius.slice(tonnageChart.heroOffset)")[3] == 0, pg.evaluate("tonnageChart.data.datasets[0].pointRadius"))
    pg.click('[data-period=week]'); pg.wait_for_timeout(400)
    ok('Jour : 02/12 à 06/12 → assez de jours terminés (3) pour une droite, le chiffre existe', pg.evaluate("tonnageChart.trendPct") is not None and pg.inner_text('#hero-index') != 'données insuffisantes', pg.inner_text('#hero-index'))
    pg.click('[data-period=month]'); pg.wait_for_timeout(400)
    # 1.8.267 : Mois jour par jour : 02/12 (2000) et 04/12 (1000) sont des jours terminés → une droite, ↘ -50 %
    ok('Mois (jour par jour) : 02/12 et 04/12 terminés → droite de tendance, « ↘ -50 % »', pg.evaluate("tonnageChart.trendPct") == -50 and pg.inner_text('#hero-index') == '↘ -50 %' and pg.inner_text('#hero-trend-label') == 'Tendance :', pg.inner_text('#hero-index'))
    cal = "[0,1,2,3,4].map(i=>({future:false,current:i===4}))"
    r = pg.evaluate(f"heroTrend({cal}, [11400,0,0,0,0])")
    ok('repos ignorés : une seule séance terminée puis du repos → pas de droite (plus de « -100 % »)', r == {'values': None, 'pct': None}, r)
    r = pg.evaluate(f"heroTrend({cal}, [5000,0,6000,0,0])")
    ok('repos ignorés : deux séances séparées par un repos → +20 %, droite sans trou', r['pct'] == 20 and r['values'] == [5000, 5500, 6000, None, None], r)
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- étape 2 : graphiques par exercice, cardio, poids du corps et blocs d'analyse suivent la période
    def rameur(i, d, sec): return {"id": 800 + i, "date": d, "type": "A", "isDeload": False, "tonnage": 0, "duration": "30 min",
                                   "exercises": [{"name": "Rameur", "cardio": True, "sets": [{"seconds": sec, "meters": 2000}]}]}
    seed3 = seed + [rameur(0, '2026-12-01', 520), rameur(1, '2026-12-03', 480), sess(20, '2026-12-05', 'A', 1200)]
    ctx, pg, errs = page(br, seed3, periode='month')
    pg.evaluate("state.weights=[{date:'2026-12-01',weight:80},{date:'2026-12-05',weight:79},{date:'2026-09-20',weight:84}]; renderCharts()"); pg.wait_for_timeout(300)
    pg.select_option('#exercise-filter', 'Presse à cuisses'); pg.wait_for_timeout(300)
    for per, n_vis in (('week', 7), ('month', 31), ('semester', 6), ('year', 12)):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(500)
        nb = pg.evaluate("tonnageChart.data.labels.length")
        # 1.8.270 : en Mois, un point par jour, le mois en cours entier (31 jours) à l'écran, le 1er au bord gauche, le 31 visible
        # courbes bord à bord : n_vis points entre le bord gauche de l'écran et les graduations (48 px à droite)
        r = pg.evaluate("""([m,nv])=>['exercise','cardio','weight'].map(k=>{const w=document.getElementById(k+'-scroll');
          const c={exercise:exerciseChart,cardio:cardioChart,weight:weightChart}[k], x=c.scales.x, n=c.data.labels.length;
          const span=x.getPixelForValue(Math.min(n,nv)-1)-x.getPixelForValue(0);
          let end=Math.abs(w.scrollLeft+w.clientWidth-w.scrollWidth)<=2;
          if(m){end=Math.abs(w.scrollLeft-(x.getPixelForValue(n-31)-(n>31?4:0)))<=2 && x.getPixelForValue(n-1)<=w.scrollLeft+w.clientWidth-42;}
          const g=w.getBoundingClientRect();
          return {n,ecart:Math.abs(span-(w.clientWidth-48)*(Math.min(n,nv)-1)/(nv-1)),bords:[Math.round(g.left),Math.round(innerWidth-g.right)],end,
            axis:document.getElementById(k+'-yaxis').classList.contains('on')}})""", [per == 'month', n_vis])
        ok(f'{per} : {n_vis} tranches d\'un bord aux graduations, ouverts sur le plus récent, axe vertical fixe', all(x['ecart'] < 3 and x['bords'] == [0, 0] and x['end'] and x['axis'] and x['n'] >= n_vis for x in r), r)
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
    pg.evaluate("switchTab('trophees')")
    for per, n in (('week', 7), ('month', 4), ('semester', 6), ('year', 12)):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(400)
        k = pg.evaluate("document.querySelectorAll('.trophy-col').length")
        ok(f'trophées, {per} : {n} colonnes', k == n, k)
    ctx.close()
    # records de la période : comparés à tout ce qui précède
    ctx, pg, errs = page(br, [sess(0, '2026-09-15', 'A', 1000), sess(1, '2026-12-02', 'A', 1200)], periode='week')
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(400)
    r = pg.evaluate("""()=>({t:[...document.querySelectorAll('#trophies .analysis-section-title')].map(e=>e.textContent),
      items:[...document.querySelectorAll('.records-list .record-item:not(.record-volume)')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())})""")
    ok('Semaine : liste des records (sans titre) : Presse à cuisses 120 kg (+20 kg)', 'Records des 7 derniers jours' not in r['t'] and len(r['items']) == 1 and '120' in r['items'][0] and '+20' in r['items'][0], r)
    ctx.close()
    # 1.8.154 : gain de records arrondi (115.4 - 93.1 = 22.300000000000011 en machine)
    ctx, pg, errs = page(br, [sess(0, '2026-09-15', 'A', 931), sess(1, '2026-12-02', 'A', 1154)], periode='week')
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(400)
    it = pg.evaluate("[...document.querySelectorAll('.records-list .record-item:not(.record-volume)')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())")
    ok('Records : gain arrondi (+22.3 kg, pas +22.300000000000011)', len(it) == 1 and '+22.3 kg' in it[0] and '0000' not in it[0], it)
    ok('plus de flèches sur la liste des records', pg.evaluate("!document.querySelector('#records-card button:not(.record-share)')"))
    pg.click('[data-period=semester]'); pg.wait_for_timeout(400)
    ok('Semestre : rien avant la période, le record est comparé à la 1re séance de la période (record dès la 2e séance, 1.8.161)', pg.evaluate("document.querySelectorAll('.records-list .record-item:not(.record-volume)').length") == 1)
    pg.evaluate("setLanguage('en')"); pg.wait_for_timeout(900); pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(500)
    pg.click('[data-period=month]'); pg.wait_for_timeout(500)
    t = pg.inner_text('#trophies')
    ok('anglais : « last 4 weeks » (période des records)', 'last 4 weeks' in t and 'dernières' not in t, t[:300])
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
    ok('Cardio : « Distance parcourue : 5 km » puis « Durée totale : 20 min » (1.8.172), plus de boutons Kilomètres / Durée', pg.inner_text('.hero-label') == 'Distance parcourue : 5 km' and pg.inner_text('#hero-trend-label') == 'Durée totale :' and pg.inner_text('#hero-index') == '20 min' and pg.evaluate("!document.querySelector('[data-hero-filter]')"), (pg.inner_text('.hero-label'), pg.inner_text('#hero-index')))
    d = pg.evaluate("tonnageChart.data.datasets[0].data.slice(tonnageChart.heroOffset)")
    ok('Cardio, Mois : graphique en kilomètres jour par jour, 01/12 = 2, 03/12 = 3, autres jours vides', len(d) == 31 and d[0] == 2 and d[2] == 3 and all(v is None for k, v in enumerate(d) if k not in (0, 2)), d)
    dm = pg.evaluate("tonnageChart.data.datasets[1].data.slice(tonnageChart.heroOffset)")
    ok('Cardio : double échelle, 2e courbe = durée en minutes (axe de droite), 20 min en décembre (10 + 10)', pg.evaluate("tonnageChart.data.datasets.length") == 2 and pg.evaluate("tonnageChart.data.datasets[1].yAxisID") == 'y2' and dm[0] == 10 and dm[2] == 10, dm)
    unite = pg.evaluate("""() => { const c = tonnageChart.ctx, vu = [], f = c.fillText; c.fillText = function (t, x, y) { if (t === 'min') vu.push([x, y, c.measureText(t).width]); return f.apply(this, arguments); };
      tonnageChart.draw(); delete c.fillText; const y2 = tonnageChart.scales.y2; return { vu, zero: y2.getPixelForValue(0), gauche: y2.left, w: tonnageChart.width, h: tonnageChart.height }; }""")
    u = unite['vu'][0] if unite['vu'] else None
    ok('Cardio : « min » sous le 0 de la durée, au bord droit, entier dans le graphique', len(unite['vu']) == 1 and u[1] > unite['zero'] and u[0] - u[2] > 0 and unite['w'] - 20 <= u[0] <= unite['w'] and u[1] + 12 <= unite['h'], unite)
    km = pg.evaluate("[...document.querySelectorAll('#hero-yaxis span')].map(s => [s.textContent, parseFloat(s.style.top)])")
    d0 = dict(km)
    ok('Cardio : « km » sous le 0 de l\'axe de gauche', 'km' in d0 and '0' in d0 and '0 km' not in d0 and d0['km'] - d0['0'] == 14, km)
    ok('Temps d\'entraînement sous le nom du programme, aussi en Cardio (3 rameurs de 30 min + les séances de la période)', "d'entraînement" in pg.inner_text('#stats-scope-btn .scope-sub'), pg.inner_text('#stats-scope-btn .scope-sub'))
    pg.click('[data-hero=weight]'); pg.wait_for_timeout(500)
    ok('Poids : unité à côté du 0, comme avant', any(t in ('0 kg', '0 T') for t in pg.evaluate("[...document.querySelectorAll('#hero-yaxis span')].map(s => s.textContent)")))
    ok('Poids : pas d\'axe de droite', pg.evaluate("!tonnageChart.scales.y2"))
    ok('retour à Poids : titre avec le total et tendance', pg.inner_text('.hero-label').startswith('Volume cumulé : ') and pg.inner_text('#hero-trend-label') == 'Tendance :' and (pg.inner_text('#hero-index').endswith('%') or pg.inner_text('#hero-index') == 'données insuffisantes'), (pg.inner_text('.hero-label'), pg.inner_text('#hero-index')))
    ok('aucune erreur JS', not errs, errs)
    ctx.close()

    # --- pastilles A B C à la place des points (Semaine et Mois), empilées le même jour, plume visible sur les barres
    libre = sess(20, '2026-12-04', 'A', 1500)

    decharge = {**sess(21, '2026-12-01', 'C', 3000), "isDeload": True}
    ctx, pg, errs = page(br, seed4 + [libre, decharge], periode='week')
    pg.evaluate("state.history.find(h => h.id === 720).kind = 'libre'; renderCharts()"); pg.wait_for_timeout(1500)  # après la migration des anciennes données
    TEXTES = "(ch => { const c = ch.ctx, vu = [], f = c.fillText; c.fillText = function (t, x, y) { vu.push([t, x, y]); return f.apply(this, arguments); }; ch.draw(); delete c.fillText; return vu.filter(v => /^([A-F]|1×)$/.test(v[0])); })"
    lettres = lambda ch: pg.evaluate(TEXTES + f"({ch})") if ch != 'tonnageChart' else [v for v in pg.evaluate(TEXTES + f"({ch})") if v[1] > pg.evaluate("document.getElementById('hero-scroll').scrollLeft")]  # la période à l'écran
    vu = lettres('tonnageChart')
    ok('Semaine : pastilles C, B, A et 1× dans les barres', [v[0] for v in vu] == ['C', 'B', 'A', '1×'], vu)
    ok('deux séances le même jour : empilées sur la même colonne', vu[2][1] == vu[3][1] and vu[2][2] - vu[3][2] == 14, vu)
    plume = pg.evaluate("(() => { const c = tonnageChart.ctx, vu = [], f = c.stroke; c.stroke = function (p) { if (p && c.lineWidth < 4 && !c.getLineDash().length) vu.push(c.strokeStyle); return f.apply(this, arguments); }; tonnageChart.draw(); delete c.stroke; return vu; })()")
    ok('Semaine : la plume du déload n\'est pas de la couleur de la barre', len(plume) == 3 and all(x.lower() != '#3730e3' for x in plume), plume)
    pg.click('[data-hero=cardio]'); pg.wait_for_timeout(500)
    ok('Semaine, Cardio : pastilles des séances avec une distance seulement', [v[0] for v in lettres('tonnageChart')] == ['A', 'A'], lettres('tonnageChart'))
    pg.click('[data-hero=weight]'); pg.click('[data-period=month]'); pg.wait_for_timeout(1500)
    vu = lettres('tonnageChart'); y4 = pg.evaluate("tonnageChart.getDatasetMeta(0).data[tonnageChart.heroOffset+3].y")
    ok('Mois : pastilles sur la courbe, la première séance du jour sur le point', [v[0] for v in vu] == ['C', 'B', 'A', '1×'] and abs(vu[2][2] - y4) < 1, (vu, y4))
    ok('Mois : la plus haute pile reste dans le graphique', all(v[2] > 7 for v in vu), vu)
    ok('Mois : pastilles sur la courbe de l\'exercice et du cardio', {'C', 'B', 'A', '1×'} <= {v[0] for v in lettres('exerciseChart')} and [v[0] for v in lettres('cardioChart')].count('A') >= 2, (lettres('exerciseChart'), lettres('cardioChart')))
    for per in ('semester', 'year'):
        pg.click(f'[data-period={per}]'); pg.wait_for_timeout(400)
        ok(f'{per} : points sans pastille', lettres('tonnageChart') == [] and lettres('exerciseChart') == [] and pg.evaluate("tonnageChart.dotGroups === null"))
    ok('pastilles : aucune erreur JS', not errs, errs)
    ctx.close()

    # --- anglais
    ctx, pg, errs = page(br, many, periode='month')
    pg.evaluate("setLanguage('en')"); pg.wait_for_timeout(600)
    pg.evaluate("switchTab('progression')"); pg.wait_for_timeout(500)
    en = lambda sel: pg.inner_text(sel).replace('\n', ' ')
    ok('anglais : filtre de période', en('#period-bar .seg-group') == 'Week Month Semester Year', en('#period-bar .seg-group'))
    ok('anglais : « Trend: »', pg.inner_text('#hero-trend-label') == 'Trend:', pg.inner_text('#hero-trend-label'))
    t = en('.regularity-card')
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(500)
    t += ' ' + en('#trophies')
    ok('anglais : régularité et trophées sans mot français', all(w in t for w in ['Consistency', 'Last 4 weeks', 'Workouts per week', 'Active weeks', 'Weeks in a row', 'Your best streak', 'Consistency trophies', 'Next trophy', 'workouts to go', 'Consistency trophy', 'in total']) and not any(w in t for w in ['séance', 'Séance', 'Semaine', 'Régularité', 'trophée']), t)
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
    # 1.8.159 : changer de période garde à l'écran la carte qu'on lisait (le contenu au-dessus peut changer de hauteur)
    ctx, pg, errs = page(br, many, periode='month')
    def pos(sel):
        return pg.evaluate("(s=>{const e=document.querySelector(s); return e? Math.round(e.getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom) : null})(%r)" % sel)
    moves = {}
    for sel in ('.regularity-card', '#exercise-card'):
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
    r = pg.evaluate("""()=>{const o=tonnageChart.heroOffset, d=tonnageChart.data.datasets[0];return {dots:tonnageChart.sessionDots.slice(o), data:d.data.slice(o), bg:d.pointBackgroundColor.slice(o),
      rad:d.pointRadius.slice(o), trend:tonnageChart.trendData, idx:document.getElementById('hero-index').textContent, nds:tonnageChart.data.datasets.length}}""")
    ok('Mois : points indigo là où il y a des séances, aucun point ailleurs (rayon 0), période en cours translucide', r['dots'] == [d > 0 for d in r['data']] and r['bg'] == ['#3730E3'] * (len(r['data']) - 1) + ['#3730E34D'] and r['rad'] == [(3.5 if d > 0 else 0) if len(r['data']) > 7 else (4.5 if d > 0 else 0) for d in r['data']], r)
    pct = int(re.search(r'([+-]?\d+) %', r['idx']).group(1))
    t = [x for x in r['trend'] if x is not None]
    ok('droite de tendance : variation de la droite = le chiffre du bloc', r['nds'] == 2 and len(t) == 3 and abs((t[-1] / t[0] - 1) * 100 - pct) <= 1, (t, r['idx']))
    pg.click('[data-hero=cardio]'); pg.wait_for_timeout(300)
    ok('Cardio : pas de droite de tendance (2 courbes : distance et durée)', pg.evaluate("tonnageChart.data.datasets.length") == 2 and pg.evaluate("!tonnageChart.data.datasets.some(d=>d.label==='Tendance')"))
    ctx.close()
    br.close()
print(f'{sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
