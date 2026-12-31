"""Onglet Trophées (1.8.177) : total de la période (records battus + paliers de séances) en grand, barres fines dorées,
liste des records (« ×2 » si battu plusieurs fois, une ligne par palier, sans flèches), suivi vers le prochain palier.
1.8.214 : trophée « Volume record » (tonnage d'une séance au-dessus de toutes les précédentes)."""
import os, sys, tempfile
from harness import Srv, newpage, sync_playwright

SHOTS = os.environ.get('SHOTS_DIR') or tempfile.gettempdir()
os.makedirs(SHOTS, exist_ok=True)
res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:200])


with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        for w in (390, 360):
            ctx, pg, errs = newpage(br, w=w, pref=scheme, scheme=scheme)
            pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
            pg.evaluate("switchTab('trophees'); setStatsPeriod('semester')"); pg.wait_for_timeout(700)  # 1.8.148 : une colonne par mois = période « Semestre » (6 mois)
            card = pg.query_selector('.trophy-card')
            ok(f'[{scheme} {w}] carte « Trophées » affichée', card is not None)
            if not card:
                ctx.close(); continue
            data = pg.evaluate("""()=>{const c=document.querySelector('.trophy-card');
              return {title:c.querySelector('.analysis-section-title').textContent,total:c.querySelector('#trophy-total').textContent,
                unit:c.querySelector('.weight-unit').textContent,
                cols:[...c.querySelectorAll('.trophy-col')].map(x=>({n:x.querySelector('.trophy-n').textContent,m:x.querySelector('.trophy-month').textContent,
                  ico:!!x.querySelector('.trophy-ico svg'),dot:!!x.querySelector('.trophy-dot'),h:x.querySelector('.trophy-stem').getBoundingClientRect().height})),
                calc:periodTrophies().cols.map(x=>x.count),
                lines:[...document.querySelectorAll('.records-list .record-item')].reduce((n,e)=>n+(e.querySelector('.record-times')?+e.querySelector('.record-times').textContent.slice(1):1),0)}}""")
            cols = data['cols']
            ok(f'[{scheme} {w}] titre « Trophées », total en grand, « sur les 6 derniers mois »', data['title'] == 'Trophées' and data['unit'] == 'sur les 6 derniers mois' and data['total'] == str(sum(int(c['n']) for c in cols)), data['unit'])
            ok(f'[{scheme} {w}] 6 colonnes (une par mois), chiffres du calcul', len(cols) == 6 and [int(c['n']) for c in cols] == data['calc'], cols)
            ok(f'[{scheme} {w}] total = lignes de la liste (« ×2 » compris)', data['lines'] == int(data['total']), data)
            ok(f'[{scheme} {w}] trophée sur les mois avec trophées, rond gris sinon', all((int(c['n']) > 0) == c['ico'] and (int(c['n']) == 0) == c['dot'] for c in cols), cols)
            mx = max(int(c['n']) for c in cols) or 1
            ok(f'[{scheme} {w}] hauteur des barres proportionnelle', all(abs(c['h'] - round(84 * int(c['n']) / mx)) <= 1 for c in cols), [(c['n'], c['h']) for c in cols])
            over = pg.evaluate("(()=>{const c=document.querySelector('.trophy-card').getBoundingClientRect();return [...document.querySelectorAll('.trophy-card *')].filter(e=>!e.closest('.trophy-cols')).some(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>c.right+0.5||r.left<c.left-0.5)})})()")
            ok(f'[{scheme} {w}] rien ne déborde de la carte', not over)
            if w == 390:
                card.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
                card.screenshot(path=os.path.join(SHOTS, f'trophees-{scheme}.png'))
            ok(f'[{scheme} {w}] aucune erreur JavaScript', not errs, errs)
            ctx.close()
    # Données construites (règle des bilans : un 1er passage n'est pas un record) : 0, 2, 0, 1
    ctx, pg, errs = newpage(br, seed=False)
    pg.add_init_script("""(()=>{const d=new Date();const iso=(m,day)=>{const x=new Date(d.getFullYear(),d.getMonth()-m,day);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
      const s=(m,day,a,b)=>({id:Date.now()-m*1e7-day,date:iso(m,day),type:'A',isDeload:false,tonnage:0,exercises:[{name:'Développé couché',sets:[{weight:a,reps:8}],maxWeight:a,totalVolume:a*8},{name:'Squat',sets:[{weight:b,reps:8}],maxWeight:b,totalVolume:b*8}]});
      if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state',JSON.stringify({history:[s(3,5,50,80),s(2,5,55,85),s(1,5,50,80),s(0,1,60,80)],weights:[]}));})()""")
    pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
    pg.evaluate("switchTab('trophees'); setStatsPeriod('semester')"); pg.wait_for_timeout(600)
    ns = pg.evaluate("[...document.querySelectorAll('.trophy-col .trophy-n')].map(e=>+e.textContent)")
    # 1.8.214 : le mois 2 gagne aussi le « Volume record » (1 120 kg contre 1 040) ; le mois 0 égale le record sans le battre
    ok('données construites : 6 mois (1.8.172) — 2 mois avant la 1re séance à 0, puis 0 (1er passage), 2 + volume, 0, 1', ns == [0, 0, 0, 3, 0, 1], ns)
    ok('données construites : total 4', pg.evaluate("document.getElementById('trophy-total').textContent") == '4')
    v = pg.evaluate("""(()=>{const e=document.querySelector('.records-streak .record-volume');return e&&[e.querySelector('.record-exercise').textContent.trim(),e.querySelector('.record-value').textContent,!!e.querySelector('.record-share'),!!e.querySelector('.record-times')]})()""")
    ok('1.8.214 : ligne « Volume record » dans le bloc ambre (1.12 t, partage, sans ×N)', v == ['Volume record', '1.12 t', True, False], v)
    ok('données construites : période sous le total', pg.evaluate("document.getElementById('trophy-period').textContent") == 'sur les 6 derniers mois')
    ok('données construites : aucun palier avant 10 séances', pg.evaluate("!document.querySelector('.record-milestone')"))
    ok('aucune erreur JavaScript (données construites)', not errs, errs)
    ctx.close()
    # 1.7.69 : la liste « Records battus ce mois-ci » suit la règle des bilans (cardio compris, pas de 1er passage)
    ctx, pg, errs = newpage(br, seed=False)
    pg.add_init_script("""(()=>{const d=new Date();const iso=(m,day)=>{const x=new Date(d.getFullYear(),d.getMonth()-m,day);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
      const s=(m,day,w,sec,mt,extra)=>({id:Date.now()-m*1e7-day,date:iso(m,day),type:'A',isDeload:false,tonnage:0,exercises:[{name:'Squat',sets:[{weight:w,reps:8}],maxWeight:w,totalVolume:w*8},{name:'Rameur',cardio:true,sets:[{seconds:sec,meters:mt}]}].concat(extra||[])});
      if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state',JSON.stringify({history:[s(2,5,80,600,2400),s(0,d.getDate(),85,720,3000,[{name:'Développé couché',sets:[{weight:60,reps:8}],maxWeight:60,totalVolume:480}])],weights:[]}));})()""")
    pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(600)
    r = pg.evaluate("""(()=>{const items=[...document.querySelectorAll('.records-list .record-item:not(.record-volume)')].map(e=>[e.querySelector('.record-exercise').textContent,e.querySelector('.record-value').textContent,e.querySelector('.record-improvement').textContent]);
      const n=[...document.querySelectorAll('.trophy-col .trophy-n')].map(e=>+e.textContent);return {items,last:n.reduce((a,b)=>a+b,0)}})()""")
    names = sorted(i[0] for i in r['items'])
    ok('liste des 4 dernières semaines = trophées de ces 4 semaines (2 records + le volume record)', len(r['items']) == 2 and r['last'] == 3 and pg.is_visible('.record-volume'), r)
    ok('liste : Rameur et Squat, pas le 1er passage au développé couché', names == ['Rameur', 'Squat'], names)
    ok('liste : record de cardio = meilleure allure (2:00 /500 m, −0:05), pas la durée (1.7.89)', ['Rameur', '2:00 /500 m', '−0:05'] in r['items'], r['items'])
    ok('liste : record de charge inchangé (85 kg, +5 kg)', ['Squat', '85 kg', '+5 kg'] in r['items'], r['items'])
    r2 = pg.evaluate("""(()=>{const H=[{date:'2026-09-03',exercises:[{name:'Rameur',cardio:true,sets:[{seconds:600,meters:2400}]},{name:'Vélo',cardio:true,sets:[{seconds:1800,meters:12000}]}]},
        {date:'2026-10-03',exercises:[{name:'Rameur',cardio:true,sets:[{seconds:1200,meters:4000}]},{name:'Vélo',cardio:true,sets:[{seconds:1800,meters:15000}]}]}];
      const rec=recordsBeatenIn(H,'2026-10').map(r=>r.name);
      state.history=[H[0],Object.assign({id:'x'},H[1])];const fin=sessionRecords(state.history[1]).map(r=>r.name+' '+r.value);return {rec,fin}})()""")
    ok('cardio : ramer plus longtemps mais moins vite n\'est pas un record ; vélo plus rapide (km/h) en est un', r2['rec'] == ['Vélo'], r2)
    ok('fin de séance : même règle (vitesse, pas la durée)', r2['fin'] == ['Vélo 30.0 km/h'], r2)
    ok('aucune erreur JavaScript (liste alignée)', not errs, errs)
    ctx.close()
    # 14 mois, une séance par mois : la vue Année tient sur 12 colonnes ; paliers et « ×N »
    ctx, pg, errs = newpage(br, w=360, seed=False)
    pg.add_init_script("""(()=>{const d=new Date();const iso=m=>{const x=new Date(d.getFullYear(),d.getMonth()-m,1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-01'};
      const h=[];for(let m=13;m>=0;m--)h.push({id:1e12-m,date:iso(m),type:'A',isDeload:false,tonnage:0,exercises:[{name:'Squat',sets:[{weight:60+(13-m)*2.5,reps:8}],maxWeight:60,totalVolume:480}]});
      if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state',JSON.stringify({history:h,weights:[]}));})()""")
    pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
    pg.evaluate("switchTab('trophees'); setStatsPeriod('year')"); pg.wait_for_timeout(600)
    r = pg.evaluate("""(()=>{const c=document.querySelector('.trophy-card').getBoundingClientRect();
      return {n:document.querySelectorAll('.trophy-col').length,out:[...document.querySelectorAll('.trophy-col, .trophy-month')].some(e=>e.getBoundingClientRect().right>c.right+0.5),
        total:document.getElementById('trophy-total').textContent,
        paliers:[...document.querySelectorAll('.record-milestone .record-value')].map(e=>e.textContent),
        times:[...document.querySelectorAll('.record-times')].map(e=>e.textContent),arrows:!!document.querySelector('#records-card button:not(.record-share)'),
        next:document.querySelector('.reg-remaining').textContent.replace(/\\s+/g,' ').trim()}})()""")
    ok('année : 12 colonnes dans la carte', r['n'] == 12 and not r['out'], r)
    ok('année : 12 records + 12 volumes records (1.8.214) + le palier des 10 séances = 25', r['total'] == '25' and r['paliers'] == ['10 séances'] and r['times'] == ['×12', '×12'], r)
    ok('liste : icônes (volume, poids, régularité), pas de coupe en fin de ligne, pas de titre', pg.evaluate("document.querySelectorAll('.records-list .record-ico').length") == 3 and pg.evaluate("!document.querySelector('.record-cup') && !document.querySelector('#records-card .analysis-section-title')"))
    ok('liste sans flèches', not r['arrows'], r)
    ok('blocs : régularité (ambre) puis force (vert), pas de bloc cardio vide', pg.evaluate("[...document.querySelectorAll('#records-card > .records-list')].map(e=>e.className.replace('records-list ',''))") == ['records-streak', 'records-strength'])
    ok('prochain palier : 11 séances à faire, 14 au total', r['next'] == '11 séances à faire · 14 au total', r)
    ok('Trophées : pas de choix de programme dans la barre', not pg.is_visible('#stats-scope-btn'))
    ok('aucune erreur JavaScript (année)', not errs, errs)
    ctx.close()
    # 1.8.208 : partager la carte d'un record de charge depuis la liste (et de cardio)
    ctx, pg, errs = newpage(br, w=390, pref='light'); pg.goto(url); pg.wait_for_timeout(600)
    pg.evaluate("""(()=>{const j=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
        state.history=[10,3].map((n,i)=>({id:200+i,date:j(n),type:'A',tonnage:8000,exercises:[
          {name:'Développé couché',sets:[{weight:70+2.5*i,reps:5}]},{name:'Rameur',cardio:true,sets:[{weight:0,reps:0,seconds:700-100*i,meters:2000}]}]}))})()""")
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(500)
    ok('liste : un bouton de partage sur le record de charge et sur le record de cardio',
       pg.evaluate("[...document.querySelectorAll('.record-share')].map(b=>b.dataset.ex)") == ['Développé couché', 'Rameur'])
    pg.click('.records-cardio .record-share'); pg.wait_for_selector('.carte-img')
    c = pg.evaluate("carteCourante.data")
    ok('liste : affiche cardio du rameur (allure, gain, 2 000 m, 10:00)',
       [c['visuel'], c['poids'], c['unite'], c['plus'], c['droite']] == ['rameur', '2:30', '/500 M', '−0:25', '10:00'] and c['milieu'].endswith(' M'), c)
    pg.click('.carte-close')
    pg.click('.records-strength .record-share'); pg.wait_for_selector('.carte-img')
    d = pg.evaluate("carteCourante.data")
    ok('liste : carte du record (72.5 kg, +2.5 KG)', d['poids'] == '72.5' and d['plus'] == '+2.5 KG', d)
    pg.click('.carte-close')
    ok('liste : carte fermée, aucune erreur JavaScript', not pg.evaluate("!!document.getElementById('carte-overlay')") and not errs, errs)
    # 1.8.214 : partager le « Volume record » ouvre l'affiche du volume de cette séance (casque, tonnes)
    ctx, pg, errs = newpage(br, w=390, pref='dark', scheme='dark'); pg.goto(url); pg.wait_for_timeout(600)
    pg.evaluate("""(()=>{const j=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
        state.history=[[20,9000,false],[10,12500,false],[5,14000,true],[3,13000,false]].map(([n,t,dl],i)=>({id:300+i,date:j(n),type:'A',isDeload:dl,tonnage:t,exercises:[
          {name:'Développé couché',sets:[{weight:70,reps:5}]}]}))})()""")
    pg.evaluate("switchTab('trophees')"); pg.wait_for_timeout(500)
    v = pg.evaluate("[...document.querySelectorAll('.record-volume')].map(e=>e.querySelector('.record-value').textContent+'|'+(e.querySelector('.record-times')||{}).textContent)")
    ok('volume record : une seule ligne, 12.5 t (la décharge à 14 t ne compte pas, 13 t ne bat pas 14 t)', v == ['12.5 t|undefined'], v)
    col = pg.evaluate("getComputedStyle(document.querySelector('.record-volume .record-share')).color == getComputedStyle(document.querySelector('.record-volume .record-exercise')).color")
    ok('volume record : bouton de partage ambre, comme le nom', col)
    pg.click('.record-volume .record-share'); pg.wait_for_selector('.carte-img')
    d = pg.evaluate("carteCourante.data")
    ok('volume record : affiche du casque, 12.5 tonnes, +3.5 T', d['visuel'] == 'casque_volume' and d['poids'] == '12.5' and d['plus'] == '+3.5 T', d)
    pg.click('.carte-close')
    ok('volume record : aucune erreur JavaScript', not errs, errs)
    ctx.close()
    # 1.8.221 : partage d'un trophée de régularité (calendrier gravé)
    ctx, pg, errs = newpage(br)
    pg.goto(url + 'index.html'); pg.wait_for_timeout(500)
    pg.evaluate("switchTab('trophees'); setStatsPeriod('year')"); pg.wait_for_timeout(600)
    b = pg.query_selector('.record-milestone .record-share')
    ok('1.8.221 : bouton de partage sur la ligne « Trophée de régularité »', b is not None)
    if b:
        n = b.get_attribute('data-n'); b.click(); pg.wait_for_selector('.carte-img')
        d = pg.evaluate("carteCourante.data")
        ok('1.8.221 : affiche du calendrier, « N SÉANCES RÉALISÉES », semaines et moyenne', d['visuel'] == 'regularite' and d['poids'] == n and d['lignes'] == [n, 'SÉANCES', 'RÉALISÉES'] and d['milieu'] and d['droite'], d)
        f = pg.evaluate("carteCourante.promise.then(c=>c.pret).then(f=>[f.type,f.size>100000,document.querySelector('canvas.carte-img').width])")
        ok('1.8.225 : aperçu = le canvas (1080 px), PNG fabriqué ensuite pour « Envoyer »', f == ['image/png', True, 1080], f)
        pg.click('.carte-close')
    ok('régularité : aucune erreur JavaScript', not errs, errs)
    ctx.close()
    br.close()
print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
