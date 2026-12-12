"""CSP stricte (1.8.211) : script-src sans 'unsafe-inline' ; aucun script ni attribut on…= dans la page ni dans le HTML
écrit par le JavaScript ; les actions des boutons (data-onclick…) passent par js/evenements.js, qui n'exécute jamais de
code : seulement des appels « nom(arguments simples) » ; tour des écrans sans violation de CSP ni erreur."""
import re, glob, os
from harness import *

res = []


def check(name, ok, extra=''):
    ok = bool(ok); res.append(ok)
    print(('OK   ' if ok else 'ÉCHEC'), name, '' if ok else str(extra)[:230])


html = (REPO / 'index.html').read_text(encoding='utf-8')
csp = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', html).group(1)
script_src = re.search(r"script-src ([^;]+)", csp).group(1)
check("CSP : script-src sans 'unsafe-inline' ni 'unsafe-eval'", "'unsafe-inline'" not in script_src and "'unsafe-eval'" not in script_src, script_src)
check('index.html : aucun bloc <script> écrit dans la page', not re.search(r'<script(?![^>]*\bsrc=)[^>]*>', html))
propres = ['app.js'] + sorted(f for f in glob.glob(str(REPO / 'js' / '*.js')) if not f.endswith('.min.js') and 'qrcode' not in f)
inline = []
for f in ['index.html'] + propres:
    src = (REPO / f).read_text(encoding='utf-8')
    inline += [os.path.basename(f) + ':' + m.group(0) for m in re.finditer(r'(?<![\w-])on[a-z]+=["\']', src)]
check('aucun attribut on…= (index.html et HTML écrit par le JavaScript)', not inline, inline[:5])

with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br, 390, 844, pref='light')
    violations = []
    pg.on('console', lambda m: violations.append(m.text) if 'Content Security Policy' in m.text or 'Content-Security-Policy' in m.text else None)
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI));")
    pg.goto(base + 'index.html'); pg.wait_for_timeout(1500)
    # Lecture des actions : appels simples seulement
    lire = lambda s: pg.evaluate("s => { try { return window.__lireActionBouton(s).length } catch (e) { return 'refus' } }", s)
    check("action simple lue (« switchTab('reglages') »)", lire("switchTab('reglages')") == 1)
    check('plusieurs actions, this.dataset, event, nombres', lire("openMemTile(event, this.dataset.pid); stepExercise(-1)") == 2)
    for piege in ["alert(1)//", "switchTab('a') alert(1)", "switchTab(alert(1))", "x=1", "(function(){})()", "switchTab(`a`)", "a[0]()", "switchTab('a')+1", "new Foo()"]:
        check(f'action piégée refusée : {piege}', lire(piege) == 'refus', lire(piege))
    # Fonctions interdites jamais appelées, même nommées dans un attribut
    pg.evaluate("""() => { window.__appel = 0; const b = document.createElement('button');
      b.setAttribute('data-onclick', "eval('window.__appel=1'); fetch('x'); open('x'); constructor.constructor('window.__appel=2'); Function('window.__appel=3')");
      document.body.appendChild(b); b.click(); b.remove(); }""")
    check('eval, fetch, open, constructor : jamais appelés', pg.evaluate("window.__appel") == 0)
    errs.clear()  # les refus ci-dessus sont notés dans la console : voulu
    # Les boutons marchent : Réglages par le menu, puis retour Programmes
    pg.click('#nav-reglages'); pg.wait_for_timeout(300)
    check('menu : Réglages s\'ouvre par data-onclick', pg.evaluate("document.body.dataset.tab") == 'reglages')
    pg.evaluate("switchTab('programme')"); pg.wait_for_timeout(200)
    # Bulles : bouton dans une tuile (data-onclick des deux, stopPropagation respecté)
    pg.evaluate("""() => { window.ordreCsp = []; window.cspA = () => ordreCsp.push('a'); window.cspB = (ev) => { ordreCsp.push('b'); }; window.cspC = (ev) => { ordreCsp.push('c'); ev.stopPropagation(); };
      const t = document.createElement('div'); t.setAttribute('data-onclick', 'cspA()');
      t.innerHTML = '<span data-onclick="cspB(event)"><i>1</i></span><span data-onclick="cspC(event)">2</span>';
      document.body.appendChild(t); t.querySelector('i').click(); t.children[1].click(); t.remove(); }""")
    check('du plus profond au plus haut, arrêt si stopPropagation', pg.evaluate("ordreCsp.join('')") == 'bac', pg.evaluate("ordreCsp.join('')"))
    # Tour des écrans : aucune violation de CSP, aucune erreur
    for nom in ECRANS:
        try:
            ouvrir(pg, nom, 300)
        except Exception as e:
            errs.append(f'{nom}: {e}')
    csp_v = pg.evaluate("window.__csp || []")
    check('tour des écrans sans violation de la CSP', not csp_v and not violations, (csp_v, violations)[:3])
    check('tour des écrans sans erreur JavaScript', not errs, errs[:3])
    ctx.close()
    br.close()

print(f"{sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
