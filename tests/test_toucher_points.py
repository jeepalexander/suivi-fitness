"""1.8.234 : toucher un point des courbes de Progression (exercice, cardio, poids) sans viser au pixel près.
Un appui loin au-dessus ou au-dessous d'un point (même colonne) affiche sa bulle ; sur la courbe d'exercice à deux
traits (charge max et 1RM estimé), la bulle montre une seule valeur : celle du trait le plus proche du doigt."""
import sys
from harness import *

b = Bilan()


def points(pg, chart):
    """Points visibles (dataset, index, x, y en px de la page) d'un graphique."""
    return pg.evaluate("""(() => { const c = %s, r = c.canvas.getBoundingClientRect(), out = [];
      c.data.datasets.forEach((d, di) => c.getDatasetMeta(di).data.forEach((e, i) => { if (!e.skip && d.data[i] != null)
        out.push({ d: di, i, x: r.left + e.x, y: r.top + e.y, top: r.top + c.chartArea.top, bottom: r.top + c.chartArea.bottom }); }));
      return out; })()""" % chart)


def actifs(pg, chart):
    return pg.evaluate("%s.tooltip.getActiveElements().map(a => [a.datasetIndex, a.index])" % chart)


def toucher(pg, chart, x, y):
    # le graphique peut défiler horizontalement : on amène le point à l'écran
    pg.evaluate("(x => { const w = %s.canvas.closest('.pc-scroll, .hero-scroll'); if (w) w.scrollLeft += x - innerWidth / 2; })" % chart, x)
    pg.wait_for_timeout(100)
    return pg.evaluate("%s.canvas.getBoundingClientRect().left" % chart)


with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br, 390, 844)
    pg.add_init_script("localStorage.setItem('h49_periode','year')")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(900)
    ouvrir(pg, 'progression', 900)
    b.ok('mode de toucher « colonne » enregistré dans Chart.js', pg.evaluate("!!Chart.Interaction.modes.colonne"))
    for chart in ('weightChart', 'exerciseChart', 'cardioChart'):
        if not pg.evaluate(f"typeof {chart} !== 'undefined' && !!{chart} && !{chart}.canvas.hidden"):
            continue
        pg.evaluate(f"{chart}.canvas.scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(300)
        pts = [q for q in points(pg, chart) if q['d'] == 0]
        b.ok(f'{chart} : interaction « colonne », sans viser le point', pg.evaluate(f"{chart}.options.interaction.mode === 'colonne' && {chart}.options.interaction.intersect === false"))
        q = pts[-1]
        dx = toucher(pg, chart, q['x'], q['y'])
        q = [r for r in points(pg, chart) if r['d'] == 0 and r['i'] == q['i']][0]
        # 22 px au-dessus ou au-dessous du point (le doigt couvre ≈ 10 mm), et 6 px à côté
        y = q['y'] - 22 if q['y'] - 22 > q['top'] else q['y'] + 22
        pg.mouse.move(q['x'] + 6, y); pg.wait_for_timeout(250)
        a = actifs(pg, chart)
        b.ok(f'{chart} : un appui à 22 px du point affiche sa bulle', a and a[0][1] == q['i'] and len(a) == 1, a)
        pg.mouse.move(5, 5); pg.wait_for_timeout(150)

    # Courbe d'exercice à deux traits : le trait le plus proche du doigt
    if pg.evaluate("!!exerciseChart && exerciseChart.data.datasets.length > 1"):
        both = points(pg, 'exerciseChart')
        cols = {}
        for q in both:
            cols.setdefault(q['i'], {})[q['d']] = q
        col = next((c for c in reversed(sorted(cols)) if len(cols[c]) == 2 and abs(cols[c][0]['y'] - cols[c][1]['y']) > 16), None)
        if col is not None:
            toucher(pg, 'exerciseChart', cols[col][0]['x'], 0)
            cur = {q['d']: q for q in points(pg, 'exerciseChart') if q['i'] == col}
            for d in (0, 1):
                pg.mouse.move(cur[d]['x'], cur[d]['y'] + (3 if cur[d]['y'] > cur[1 - d]['y'] else -3)); pg.wait_for_timeout(250)
                a = actifs(pg, 'exerciseChart')
                b.ok(f'exercice : près du trait {"charge" if d == 0 else "1RM"}, une seule bulle, la sienne', a == [[d, col]], a)
                pg.mouse.move(5, 5); pg.wait_for_timeout(150)
    b.ok('aucune erreur JavaScript', not errs, errs)
    br.close()
sys.exit(b.fin())
