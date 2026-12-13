"""Contenu venu de l'extérieur (1.8.191, co-auteur : Claude) : une sauvegarde importée, une sauvegarde Drive ou un
état déjà rangé dans le téléphone peut contenir des chaînes piégées (apostrophes, guillemets, balises). Rien ne doit
s'exécuter ni s'injecter dans la page, quel que soit le champ (identifiants, noms, clés, énumérations).

Deux voies :
  A. import par le chemin réel (window.importData, donc security.js) ;
  B. état piégé écrit directement dans le stockage, sans passer par l'assainissement (cas d'une ancienne importation
     déjà rangée) : l'affichage doit tenir seul.
Pour chaque voie, tour de tous les écrans (harness.ECRANS) et clic sur chaque bouton dont l'attribut data-onclick (1.8.211 : onclick avant) a été
touché. Le test cherche : exécution (window.__pwn), attribut onclick ou onerror contenant la marque, balise
injectée. Aucun appel réseau."""
import copy, json, sys
from harness import Srv, newpage, sync_playwright, ECRANS, ouvrir, Bilan

b = Bilan()
MARQUE = '__pwn'


def piege(tag):
    """Chaîne qui casse un JS entre apostrophes, un attribut entre guillemets et une balise."""
    push = f"(window.__pwn=window.__pwn||[]).push('{tag}')"
    return f"');{push};//\"'><img src=x onerror=\"{push}\">"


def pieger(etat):
    """Copie de l'état avec des chaînes piégées dans tous les champs libres, et des programmes supplémentaires."""
    s = copy.deepcopy(etat)
    progs = s.get('programs', [])
    base = copy.deepcopy(progs[0]) if progs else None
    if base:
        for i, (statut, kind) in enumerate([('paused', 'program'), ('new', 'program'), ('paused', 'libre')]):
            p = copy.deepcopy(base)
            p['id'] = piege(f'prog{i}.id'); p['name'] = piege(f'prog{i}.name'); p['status'] = statut; p['kind'] = kind
            p['createdAt'] = '2026-01-0%d' % (i + 1)
            for j, se in enumerate(p.get('sessions', [])):
                se['name'] = piege(f'prog{i}.s{j}.name')
            if kind == 'libre':
                p['sessions'] = p['sessions'][:1]; p['sessions'][0]['key'] = ''
            progs.append(p)
        progs[0]['name'] = piege('prog.actif.name')
        for j, se in enumerate(progs[0].get('sessions', [])):
            se['name'] = piege(f'actif.s{j}.name')
        s['programs'] = progs
    for k, h in enumerate(s.get('history', [])):
        h['programName'] = piege(f'h{k}.programName'); h['sessionName'] = piege(f'h{k}.sessionName')
        h['programId'] = piege(f'h{k}.programId')
        for m, ex in enumerate(h.get('exercises', [])):
            if m == 0:
                ex['name'] = piege(f'h{k}.ex.name')
    s['lastWeights'] = {piege('lw'): 20, **s.get('lastWeights', {})}
    s['weights'] = (s.get('weights') or []) + [{'date': piege('poids.date'), 'weight': 80}]
    s['quickMemory'] = {'h49_bar_weights': {piege('qm'): 20}}
    return s


def pieger_enumerations(etat):
    """Champs à valeurs fixes (statut, type, clé, objectif…) remplis de chaînes piégées."""
    s = copy.deepcopy(etat)
    for i, p in enumerate(s.get('programs', [])):
        p['goal'] = piege(f'enum.p{i}.goal'); p['origin'] = piege(f'enum.p{i}.origin')
        for j, se in enumerate(p.get('sessions', [])):
            se['key'] = piege(f'enum.p{i}.s{j}.key')
    for k, h in enumerate(s.get('history', [])):
        h['type'] = piege(f'enum.h{k}.type'); h['sessionKey'] = piege(f'enum.h{k}.sessionKey'); h['kind'] = piege(f'enum.h{k}.kind')
    s['nextType'] = piege('enum.nextType')
    return s


OBSERVE = """() => {
  const attrs = [];
  document.querySelectorAll('*').forEach(el => { for (const a of el.attributes) { if (a.value.includes('%s') && /^(data-)?on/i.test(a.name)) attrs.push(el.tagName + '[' + a.name + ']'); } });
  return { pwn: window.__pwn || [], attrs: attrs, img: document.querySelectorAll('img[src="x"], [onerror]').length };
}""" % MARQUE


def tour(pg, etiquette, errs):
    """Ouvre chaque écran, clique chaque bouton dont le data-onclick contient la marque, relève ce qui s'est exécuté."""
    trouves = set()
    for nom in ECRANS:
        try:
            ouvrir(pg, nom, 250)
        except Exception:
            continue  # un écran qui ne s'ouvre pas avec un état hostile n'est pas une faille
        o = pg.evaluate(OBSERVE)
        trouves.update('exec:' + t for t in o['pwn'])
        trouves.update(f'{nom}:{a}' for a in o['attrs'])
        if o['img']: trouves.add(f'{nom}:balise-injectée')
        # clic sur les boutons dont le data-onclick a été touché (sans les confirmer : on observe seulement l'exécution)
        n = pg.evaluate("document.querySelectorAll('[data-onclick*=\"%s\"]').length" % MARQUE)
        for i in range(n):
            try:
                pg.evaluate("document.querySelectorAll('[data-onclick*=\"%s\"]')[%d].click()" % (MARQUE, i))
            except Exception:
                pass
        if n:
            pg.wait_for_timeout(100)
            trouves.update('exec:' + t for t in pg.evaluate("window.__pwn || []"))
    return sorted(trouves)


def lancer(br, url, voie, scheme='light'):
    ctx, pg, errs = newpage(br, scheme=scheme, pref=scheme)
    pg.goto(url); pg.wait_for_timeout(600)
    sain = pg.evaluate("JSON.parse(JSON.stringify(state))")
    return ctx, pg, errs, sain


with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()

    # ---------- A. Import par le chemin réel ----------
    for libelle, fabrique in (('champs libres', pieger), ('valeurs fixes', pieger_enumerations)):
        ctx, pg, errs, sain = lancer(br, url, 'A')
        etat = fabrique(sain)
        pg.evaluate("""async (txt) => {
          const f = new File([txt], 'sauvegarde.json', { type: 'application/json' });
          await window.importData({ target: { files: [f], value: '' } });
        }""", json.dumps(etat))
        pg.wait_for_timeout(600)
        trouves = tour(pg, 'A', errs)
        b.ok(f'A. import, {libelle} : rien ne s\'exécute ni ne s\'injecte', not trouves, trouves[:8])
        ctx.close()

    # ---------- B. État piégé directement dans le stockage (sans assainissement) ----------
    for libelle, fabrique in (('champs libres', pieger), ('valeurs fixes', pieger_enumerations)):
        ctx, pg, errs, sain = lancer(br, url, 'B')
        etat = fabrique(sain)
        pg.evaluate("(txt) => { localStorage.setItem('h49_state', txt); }", json.dumps(etat))
        pg.goto(url); pg.wait_for_timeout(800)
        trouves = tour(pg, 'B', errs)
        b.ok(f'B. stockage direct, {libelle} : rien ne s\'exécute ni ne s\'injecte', not trouves, trouves[:8])
        ctx.close()

    # ---------- C. L'assainissement garde les vraies données et refuse l'excès ----------
    ctx, pg, errs, sain = lancer(br, url, 'C')
    nb_seances = len(sain['history']); ids = [p_['id'] for p_ in sain['programs']]
    noms = [p_['name'] for p_ in sain['programs']]
    # C1. une sauvegarde honnête ressort identique (identifiants, noms, séances), apostrophes comprises
    honnete = copy.deepcopy(sain); honnete['programs'][0]['name'] = "Haut du corps : l'essentiel \"A\" & B"
    honnete['history'][0]['duration'] = '< 1 min'; honnete['history'][1]['duration'] = '> 2 h <5'
    pg.evaluate("""async (txt) => { await window.importData({ target: { files: [new File([txt], 's.json', { type: 'application/json' })], value: '' } }); }""", json.dumps(honnete))
    pg.wait_for_timeout(500)
    apres = pg.evaluate("JSON.parse(JSON.stringify(state))")
    b.ok('C1. sauvegarde honnête : séances conservées', len(apres['history']) == nb_seances, (len(apres['history']), nb_seances))
    b.ok('C1. sauvegarde honnête : identifiants de programmes inchangés', [p_['id'] for p_ in apres['programs']] == ids, [p_['id'] for p_ in apres['programs']])
    b.ok('C1. sauvegarde honnête : apostrophes, guillemets et & gardés dans les noms',
         apres['programs'][0]['name'] == honnete['programs'][0]['name'], apres['programs'][0]['name'])
    b.ok('C1. sauvegarde honnête : « < 1 min » et « > 2 h <5 » (durées) intacts', [apres['history'][0]['duration'], apres['history'][1]['duration']] == ['< 1 min', '> 2 h <5'], [apres['history'][0]['duration'], apres['history'][1]['duration']])
    b.ok('C1. sauvegarde honnête : lien séances ↔ programmes intact',
         [h.get('programId') for h in apres['history']] == [h.get('programId') for h in sain['history']])
    # C2. état piégé : identifiants ramenés à une forme sûre, séances conservées, liens gardés entre programmes et séances
    piegeux = pieger(sain)
    pg.evaluate("""async (txt) => { await window.importData({ target: { files: [new File([txt], 's.json', { type: 'application/json' })], value: '' } }); }""", json.dumps(piegeux))
    pg.wait_for_timeout(500)
    apres = pg.evaluate("JSON.parse(JSON.stringify(state))")
    sur = lambda v: isinstance(v, str) and __import__('re').fullmatch(r'[\w.-]{1,64}', v) is not None
    b.ok('C2. état piégé : identifiants de programmes sûrs', all(sur(p_['id']) for p_ in apres['programs']), [p_['id'] for p_ in apres['programs']][:4])
    b.ok('C2. état piégé : identifiants de séances de l\'historique sûrs', all(h.get('programId') is None or sur(h['programId']) for h in apres['history']))
    b.ok('C2. état piégé : aucune séance perdue', len(apres['history']) == nb_seances, len(apres['history']))
    # C3. clés dangereuses et excès
    pg.evaluate("""async () => {
      const txt = '{"history":[],"weights":[],"lastWeights":{"__proto__":{"pollue":1},"constructor":{"prototype":{"pollue":1}}},"programs":[]}';
      await window.importData({ target: { files: [new File([txt], 's.json', { type: 'application/json' })], value: '' } });
    }""")
    pg.wait_for_timeout(400)
    b.ok('C3. clés __proto__ / constructor : prototype des objets intact', pg.evaluate("({}).pollue === undefined && Object.prototype.pollue === undefined"))
    avant = pg.evaluate("JSON.stringify(state)")
    pg.evaluate("""async () => {
      const gros = new File([new Uint8Array(21 * 1024 * 1024)], 'enorme.json', { type: 'application/json' });
      await window.importData({ target: { files: [gros], value: '' } });
    }""")
    pg.wait_for_timeout(400)
    b.ok('C3. fichier de plus de 20 Mo : refusé, rien de modifié', pg.evaluate("JSON.stringify(state)") == avant)
    profond = '[' * 40 + ']' * 40
    pg.evaluate("""async (profond) => {
      const txt = '{"history":[],"weights":[],"lastWeights":{},"programs":[],"x":' + profond + '}';
      await window.importData({ target: { files: [new File([txt], 's.json', { type: 'application/json' })], value: '' } });
    }""", profond)
    pg.wait_for_timeout(400)
    b.ok('C3. imbrication excessive : sans erreur JavaScript', not [e for e in errs if 'Maximum call stack' in e], errs[-2:])
    ctx.close()
    br.close()
sys.exit(b.fin())
