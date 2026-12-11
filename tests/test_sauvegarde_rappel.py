"""Dernière sauvegarde, rappel, modifications non gardées, données mises de côté (1.8.193, co-auteur : Claude).
Écrans validés par elle le 9 déc. 2026 (prototypes 1 à 3).
- Historique : ligne « Dernière sauvegarde : … » sous les boutons ; date et lieu enregistrés par une sauvegarde fichier
  (téléchargement ou partage) et par une sauvegarde Drive ; message après 10 séances sans sauvegarde, au plus un tous les 3 jours ;
- écriture refusée : volet « Dernières modifications non gardées », une seule fois par période d'échec ; « Sauvegarder » ouvre le
  volet de sauvegarde ;
- état illisible mis de côté : réparé s'il est coupé (séances entières gardées), proposé au plus une fois par jour ; « Restaurer »
  remplace les données actuelles, « Plus tard » ne touche à rien ; copie non réparable ou sans séance de plus : silence.
Google Identity et l'API Drive sont simulés ; les volets de l'app sont les vrais (pas de boîtes natives)."""
import json, sys, re
from harness import Srv, newpage, sync_playwright, Bilan, ouvrir, debordements
from drive_mock import FakeDrive

b = Bilan()
VALID = "if(!sessionStorage.getItem('seed')){localStorage.setItem('h49_drive_token', JSON.stringify({access_token:'tok1', expires_at: Date.now()+3600000}));localStorage.setItem('h49_drive_wanted','1');sessionStorage.setItem('seed','1')}"


def ligne(pg):
    return pg.evaluate("(()=>{const e=document.getElementById('backup-last');return e&&!e.hidden?e.textContent:null})()")


def toast(pg):
    return pg.evaluate("(document.querySelector('.toast.show')||{}).textContent||''")


def sheet(pg):
    return pg.evaluate("(()=>{const o=document.querySelector('#ask-overlay.open');return o?o.innerText:null})()")


with Srv() as url, sync_playwright() as p:
    br = p.chromium.launch()
    for scheme in ('light', 'dark'):
        # ---------- Ligne et rappel ----------
        ctx, pg, errs = newpage(br, scheme=scheme, pref=scheme, native_dialogs=False)
        pg.goto(url); pg.wait_for_timeout(700)
        pg.evaluate("switchTab('historique')"); pg.wait_for_timeout(200)
        nb = pg.evaluate("state.history.length")
        b.ok(f'[{scheme}] jamais sauvegardé : « Aucune sauvegarde pour l\'instant. »', ligne(pg) == 'Aucune sauvegarde pour l’instant.', ligne(pg))
        b.ok(f'[{scheme}] {nb} séances sans sauvegarde : rappel affiché', nb >= 10 and f'{nb} séances sans sauvegarde' in toast(pg) and 'Sauvegarder' in toast(pg), toast(pg))
        pg.evaluate("openSheet('<h3 class=\"sheet-title\">Essai</h3>')"); pg.wait_for_timeout(150)
        b.ok(f'[{scheme}] un volet qui s\'ouvre fait disparaître le rappel', pg.evaluate("document.getElementById('toast').classList.contains('show')") is False)
        pg.evaluate("closeSheet()")
        pg.evaluate("document.querySelector('.toast').classList.remove('show')")
        pg.evaluate("switchTab('historique')"); pg.wait_for_timeout(200)
        b.ok(f'[{scheme}] rappel : pas deux fois de suite (3 jours)', 'sans sauvegarde' not in toast(pg), toast(pg))
        # position : sous la carte des boutons, au-dessus de la liste
        pos = pg.evaluate("(()=>{const c=document.querySelector('.backup-card').getBoundingClientRect(),l=document.getElementById('backup-last').getBoundingClientRect(),h=document.getElementById('history-list').getBoundingClientRect();return [c.bottom<=l.top+1,l.bottom<=h.top+1]})()")
        b.ok(f'[{scheme}] ligne sous les boutons et au-dessus de la liste', pos == [True, True], pos)
        # sauvegarde fichier : téléchargement
        pg.evaluate("navigator.canShare = () => false; 0")
        with pg.expect_download():
            pg.evaluate("exportData()")
        pg.wait_for_timeout(200)
        b.ok(f'[{scheme}] après un téléchargement : « Dernière sauvegarde : aujourd\'hui, sur ce téléphone. »', ligne(pg) == "Dernière sauvegarde : aujourd'hui, sur ce téléphone.", ligne(pg))
        b.ok(f'[{scheme}] plus de séances sans sauvegarde', pg.evaluate("sessionsSinceBackup()") == 0)
        # partage fermé : rien n'est enregistré ; partage réussi : enregistré
        pg.evaluate("localStorage.removeItem('h49_last_backup'); navigator.canShare = () => true; navigator.share = () => Promise.reject(Object.assign(new Error('x'), {name: 'AbortError'})); 0")
        pg.evaluate("exportData()"); pg.wait_for_timeout(300)
        b.ok(f'[{scheme}] partage fermé : pas de sauvegarde enregistrée', pg.evaluate("getLastBackup()") is None)
        pg.evaluate("navigator.share = () => Promise.resolve(); 0")
        pg.evaluate("exportData()"); pg.wait_for_timeout(300)
        b.ok(f'[{scheme}] partage réussi : sauvegarde enregistrée', pg.evaluate("getLastBackup() && getLastBackup().w") == 'file')
        # libellés selon l'âge et le lieu
        r = pg.evaluate("""(() => { const d = 86400000, n = Date.now(); return [backupAgoText(n - 0.5 * d), backupAgoText(n - 1.2 * d), backupAgoText(n - 9.3 * d), backupAgoText(n - 59.5 * d), backupAgoText(n - 95 * d)]; })()""")
        b.ok(f'[{scheme}] âges : aujourd\'hui, hier, il y a 9 jours, 59 jours, 3 mois', r == ["aujourd'hui", 'hier', 'il y a 9 jours', 'il y a 59 jours', 'il y a 3 mois'], r)
        pg.evaluate("localStorage.setItem('h49_last_backup', JSON.stringify({t: Date.now() - 9.3 * 86400000, n: state.history.length - 3, w: 'drive'})); switchTab('historique')")
        pg.wait_for_timeout(200)
        b.ok(f'[{scheme}] Drive, il y a 9 jours', ligne(pg) == 'Dernière sauvegarde : il y a 9 jours, sur Google Drive.', ligne(pg))
        b.ok(f'[{scheme}] 3 séances depuis : pas de rappel', pg.evaluate("sessionsSinceBackup()") == 3 and 'sans sauvegarde' not in toast(pg))
        pb = debordements(pg)
        b.ok(f'[{scheme}] Historique : rien ne déborde', not pb, pb)
        b.ok(f'[{scheme}] aucune erreur JavaScript (ligne et rappel)', not errs, errs)
        ctx.close()

        # ---------- Sauvegarde Drive réussie ----------
        drive = FakeDrive(folder=True)
        ctx, pg, errs = newpage(br, scheme=scheme, pref=scheme, native_dialogs=False)
        pg.add_init_script(VALID)
        pg.route('**/www.googleapis.com/**', drive.handle)
        pg.goto(url); pg.wait_for_timeout(600)
        pg.evaluate("syncDriveBackup({force: true})"); pg.wait_for_timeout(1200)
        b.ok(f'[{scheme}] sauvegarde Drive réussie : enregistrée, lieu Google Drive', pg.evaluate("getLastBackup() && getLastBackup().w") == 'drive')
        ctx.close()

        # ---------- Écriture refusée : volet, une seule fois ----------
        ctx, pg, errs = newpage(br, scheme=scheme, pref=scheme, native_dialogs=False)
        pg.goto(url); pg.wait_for_timeout(700)
        pg.evaluate("""(() => { const o = Storage.prototype.setItem; window.__o = o;
          Storage.prototype.setItem = function (k, v) { if (k === 'h49_state') throw new DOMException('quota', 'QuotaExceededError'); return o.call(this, k, v); }; })()""")
        pg.evaluate("saveState()"); pg.wait_for_timeout(400)
        s = sheet(pg)
        b.ok(f'[{scheme}] écriture refusée : volet « Dernières modifications non gardées »', s and 'Dernières modifications non gardées' in s and 'Sauvegarder' in s and 'Plus tard' in s, s)
        pb = debordements(pg)
        b.ok(f'[{scheme}] volet sans débordement', not pb, pb)
        pg.click('#ask-cancel'); pg.wait_for_timeout(300)
        pg.evaluate("saveState()"); pg.wait_for_timeout(300)
        b.ok(f'[{scheme}] deuxième échec de la même période : pas de second volet', sheet(pg) is None, sheet(pg))
        pg.evaluate("Storage.prototype.setItem = window.__o; saveState()"); pg.wait_for_timeout(200)
        pg.evaluate("""(() => { const o = window.__o; Storage.prototype.setItem = function (k, v) { if (k === 'h49_state') throw new DOMException('quota', 'QuotaExceededError'); return o.call(this, k, v); }; })()""")
        pg.evaluate("saveState()"); pg.wait_for_timeout(400)
        b.ok(f'[{scheme}] nouvel échec après un rétablissement : le volet revient', bool(sheet(pg)), sheet(pg))
        pg.click('#ask-ok'); pg.wait_for_timeout(500)
        b.ok(f'[{scheme}] « Sauvegarder » ouvre le volet de sauvegarde', pg.evaluate("!!document.querySelector('#backup-save-go')"))
        pg.evaluate("Storage.prototype.setItem = window.__o; 0")
        b.ok(f'[{scheme}] aucune erreur JavaScript (écriture refusée)', not [e for e in errs if 'Écriture locale' not in e and 'quota' not in e.lower()], errs[:3])
        ctx.close()

        # ---------- Données mises de côté ----------
        ctx, pg, errs = newpage(br, scheme=scheme, pref=scheme, native_dialogs=False)
        pg.goto(url); pg.wait_for_timeout(600)
        etat = pg.evaluate("JSON.parse(JSON.stringify(state))")
        n_total = len(etat['history'])
        texte = json.dumps(etat)
        coupe = texte[: int(len(texte) * 0.8)]        # écriture interrompue : le JSON s'arrête au milieu
        ok_rep = pg.evaluate("(t) => { const o = salvageJson(t); return o ? o.history.length : -1; }", coupe)
        b.ok(f'[{scheme}] JSON coupé à 80 % : réparé, séances entières gardées ({ok_rep} sur {n_total})', 0 < ok_rep < n_total, ok_rep)
        b.ok(f'[{scheme}] JSON entier : réparé tel quel', pg.evaluate("(t) => salvageJson(t).history.length", texte) == n_total)
        b.ok(f'[{scheme}] texte sans rapport : pas de réparation', pg.evaluate("salvageJson('<html>erreur</html>')") is None and pg.evaluate("salvageJson('')") is None)
        # démarrage avec un état illisible : l'app repart vide, le volet propose de retrouver
        pg.evaluate("(t) => localStorage.setItem('h49_state', t)", coupe)
        pg.goto(url); pg.wait_for_timeout(3600)
        s = sheet(pg)
        b.ok(f'[{scheme}] état illisible : volet « Retrouver tes anciennes données ? »', s and 'Retrouver tes anciennes données ?' in s and 'Restaurer' in s and 'Plus tard' in s, s)
        b.ok(f'[{scheme}] copie mise de côté présente', pg.evaluate("localStorage.getItem('h49_state_corrompu')") == coupe)
        pb = pg.evaluate("(()=>{const s=document.querySelector('#ask-overlay.open .sheet');const r=s.getBoundingClientRect();return [...s.querySelectorAll('*')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.right>r.right+1||q.left<r.left-1)}).length})()")
        b.ok(f'[{scheme}] volet de récupération sans débordement (l\'accueil vide derrière ne compte pas)', pb == 0, pb)
        pg.click('#ask-cancel'); pg.wait_for_timeout(300)
        b.ok(f'[{scheme}] « Plus tard » : rien ne change (copie gardée, état vide)', pg.evaluate("state.history.length") == 0 and pg.evaluate("localStorage.getItem('h49_state_corrompu')") == coupe)
        pg.goto(url); pg.wait_for_timeout(3600)
        b.ok(f'[{scheme}] pas de second volet le même jour', sheet(pg) is None, sheet(pg))
        pg.evaluate("localStorage.removeItem('h49_corrompu_vu')")
        pg.goto(url); pg.wait_for_timeout(3600)
        pg.click('#ask-ok'); pg.wait_for_timeout(1500)
        b.ok(f'[{scheme}] « Restaurer » : séances retrouvées', pg.evaluate("state.history.length") == ok_rep, pg.evaluate("state.history.length"))
        b.ok(f'[{scheme}] « Restaurer » : copie supprimée, état valide rangé',
             pg.evaluate("localStorage.getItem('h49_state_corrompu')") is None and pg.evaluate("JSON.parse(localStorage.getItem('h49_state')).history.length") == ok_rep)
        ctx.close()
        # copie sans séance de plus : silence
        ctx, pg, errs = newpage(br, scheme=scheme, pref=scheme, native_dialogs=False)
        pg.goto(url); pg.wait_for_timeout(600)
        pg.evaluate("(t) => localStorage.setItem('h49_state_corrompu', t)", coupe)
        pg.evaluate("localStorage.removeItem('h49_corrompu_vu')")
        pg.goto(url); pg.wait_for_timeout(3600)
        b.ok(f'[{scheme}] copie qui n\'apporte rien de plus : aucun volet', sheet(pg) is None, sheet(pg))
        ctx.close()
    br.close()
sys.exit(b.fin())
