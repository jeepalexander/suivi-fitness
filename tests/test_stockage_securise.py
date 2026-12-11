"""Écriture locale sûre (1.8.192, co-auteur : Claude) : le stockage de l'appareil peut refuser une écriture (place pleine,
mode privé) ou contenir un état illisible. Rien ne doit se perdre en silence.
- écriture refusée : on libère d'abord la copie d'avant la migration (h49_state_v1_backup), puis la copie d'un état mis de
  côté (h49_state_corrompu), puis on réessaie ; si tout échoue, writeLocalState LÈVE l'erreur (js/seance.js en dépend pour
  « Séance non enregistrée ») tandis que saveState ne coupe pas l'action en cours, garde l'état en mémoire, signale
  l'échec (localWrite, événement « stockage-echec ») et laisse partir la sauvegarde Drive ;
- état illisible au démarrage : mis de côté dans h49_state_corrompu avant d'être remplacé, sans erreur."""
import sys
from harness import Srv, newpage, sync_playwright, Bilan

b = Bilan()
REFUSE = """(cond) => {
  window.__orig = window.__orig || Storage.prototype.setItem;
  window.__ecritures = [];
  Storage.prototype.setItem = function (k, v) {
    if (k === 'h49_state' && eval(cond)) throw new DOMException('quota', 'QuotaExceededError');
    return window.__orig.call(this, k, v);
  };
}"""
LIBRE = "() => { Storage.prototype.setItem = window.__orig; }"

with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    ctx, pg, errs = newpage(br); pg.goto(url); pg.wait_for_timeout(700)
    nb = pg.evaluate("state.history.length")

    # 1. écriture normale : rien ne change
    pg.evaluate("localStorage.setItem('h49_state_v1_backup', '{}'); saveState()")
    b.ok('écriture normale : état local à jour et signalé « ok »',
         pg.evaluate("JSON.parse(localStorage.getItem('h49_state')).history.length") == nb and pg.evaluate("localWrite.ok === true"))

    # 2. refusée tant que la copie v1 existe : elle est libérée, l'écriture réussit
    pg.evaluate(REFUSE, "localStorage.getItem('h49_state_v1_backup') !== null")
    pg.evaluate("localStorage.setItem('h49_state_v1_backup', '{\"x\":1}')")
    r = pg.evaluate("(() => { try { writeLocalState(state); return 'ok'; } catch (e) { return 'erreur ' + e.name; } })()")
    b.ok('place pleine à cause de la copie v1 : écriture réussie après libération', r == 'ok', r)
    b.ok('la copie v1 a été libérée, l\'état est bien écrit',
         pg.evaluate("localStorage.getItem('h49_state_v1_backup') === null && JSON.parse(localStorage.getItem('h49_state')).history.length") == nb)
    pg.evaluate(LIBRE)

    # 3. refusée tant qu'une des deux copies existe : les deux sont libérées, dans l'ordre
    pg.evaluate(REFUSE, "localStorage.getItem('h49_state_v1_backup') !== null || localStorage.getItem('h49_state_corrompu') !== null")
    pg.evaluate("localStorage.setItem('h49_state_v1_backup', '{}'); localStorage.setItem('h49_state_corrompu', '{')")
    r = pg.evaluate("(() => { try { writeLocalState(state); return 'ok'; } catch (e) { return 'erreur ' + e.name; } })()")
    b.ok('deux copies de secours : libérées l\'une après l\'autre, écriture réussie', r == 'ok', r)
    pg.evaluate(LIBRE)

    # 4. refusée dans tous les cas : writeLocalState lève ; saveState ne lève pas, garde l'état et lance la sauvegarde Drive
    pg.evaluate(REFUSE, "true")
    pg.evaluate("window.__driveAppels = 0; window.scheduleDriveSync = () => { window.__driveAppels++; }; window.__evt = 0; document.addEventListener('stockage-echec', () => { window.__evt++; })")
    pg.evaluate("state.weights.push({date: '2026-12-09', weight: 81.5})")
    r = pg.evaluate("(() => { try { writeLocalState(state); return 'ok'; } catch (e) { return e.name; } })()")
    b.ok('écriture impossible : writeLocalState lève l\'erreur (« Séance non enregistrée » en dépend)', r == 'QuotaExceededError', r)
    r2 = pg.evaluate("(() => { try { saveState(); return 'ok'; } catch (e) { return 'lève ' + e.name; } })()")
    b.ok('écriture impossible : saveState ne coupe pas l\'action en cours', r2 == 'ok', r2)
    b.ok('écriture impossible : échec signalé (localWrite, événement)', pg.evaluate("localWrite.ok === false && !!localWrite.failedSince && localWrite.lastError === 'QuotaExceededError' && window.__evt >= 1"))
    b.ok('écriture impossible : l\'état en mémoire est intact', pg.evaluate("state.weights[state.weights.length-1].weight") == 81.5)
    b.ok('écriture impossible : la sauvegarde Drive part quand même', pg.evaluate("window.__driveAppels") >= 1)
    # 5. le stockage redevient disponible : l'état revient à « ok » et contient la dernière modification
    pg.evaluate(LIBRE)
    pg.evaluate("saveState()")
    b.ok('stockage rétabli : écriture réussie, signalement effacé, dernière modification gardée',
         pg.evaluate("localWrite.ok === true && localWrite.failedSince === null && JSON.parse(localStorage.getItem('h49_state')).weights.slice(-1)[0].weight") == 81.5)
    ctx.close()

    # 6. état illisible : mis de côté, jamais effacé sans trace
    ctx, pg, errs = newpage(br); pg.goto(url); pg.wait_for_timeout(500)
    illisible = '{"history":[{"id":1,"date":"2026-12-0'
    pg.evaluate("(t) => localStorage.setItem('h49_state', t)", illisible)
    pg.goto(url); pg.wait_for_timeout(900)
    b.ok('état illisible : copie mise de côté à l\'identique', pg.evaluate("localStorage.getItem('h49_state_corrompu')") == illisible)
    b.ok('état illisible : l\'app démarre sur un état vide, sans erreur JavaScript',
         pg.evaluate("state.history.length") == 0 and not [e for e in errs if 'Sauvegarde locale corrompue' not in e], errs[:3])
    b.ok('état illisible : le stockage contient un état valide', pg.evaluate("JSON.parse(localStorage.getItem('h49_state')).history.length") == 0)
    ctx.close(); br.close()
sys.exit(b.fin())
