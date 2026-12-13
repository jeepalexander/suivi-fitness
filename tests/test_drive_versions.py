"""Google Drive, versions (1.6.33) : chaque sauvegarde crée fitness-backup-AAAA-MM-JJ-HH-MM-SS.json, seules les 5 plus
récentes sont gardées (les autres vont à la corbeille), un échec de suppression ne fait pas échouer la sauvegarde,
et la fenêtre « Restaurer une sauvegarde » (Historique) liste les 5 dernières sauvegardes pour restaurer n'importe laquelle."""
import json, re, sys
from datetime import datetime
from harness import *
from drive_mock import FakeDrive
from test_drive_sauvegarde_helpers import MOCK_GOOGLE, VALID, FOLDER, BKID, N, DATA, local_state

res = []


def check(name, ok, extra=''):
    ok = bool(ok); res.append(ok)
    print(('OK   ' if ok else 'ÉCHEC'), name, str(extra)[:230])


NAME_RE = re.compile(r'^fitness-backup-(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})\.json$')
ls = lambda pg, k: pg.evaluate("k=>localStorage.getItem(k)", k)
STATUS = "switchTab('reglages'), document.getElementById('drive-status').textContent"


def state_with(n):
    """État complet avec les n premières séances du jeu d'essai (même format que l'application)."""
    st = json.loads(json.dumps(DATA)); st['history'] = st['history'][:n]
    return st


def versions(k, start_day=1):
    """k anciennes versions (plus récente = la dernière), contenant de plus en plus de séances (toutes présentes ici)."""
    return [('fitness-backup-2026-10-%02d-08-00-00.json' % (start_day + i), '2026-10-%02dT08:00:00.000Z' % (start_day + i), state_with(N - k + i)) for i in range(k)]


def run(br, base, drive, seeds=(), confirm=True):
    ctx, pg, errs = newpage(br, 390, 844, pref='light')
    logs = []
    pg.on('console', lambda m: logs.append((m.type, m.text)))
    pg.add_init_script(MOCK_GOOGLE)
    for sd in seeds:
        pg.add_init_script("if(!sessionStorage.getItem('seed_done')){%s}" % sd)
    pg.add_init_script("sessionStorage.setItem('seed_done','1')")
    dialogs = []

    def on_dialog(d):
        dialogs.append((d.type, d.message))
        d.accept() if (d.type != 'confirm' or confirm) else d.dismiss()
    pg.on('dialog', on_dialog)
    pg.route('**/www.googleapis.com/**', drive.handle)
    pg.goto(base + 'index.html')
    return ctx, pg, dialogs, logs, errs


with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()

    # 1) nom du fichier : fitness-backup-AAAA-MM-JJ-HH-MM-SS.json à l'heure de l'appareil, contenu au format habituel
    d = FakeDrive(folder=True)
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER])
    pg.wait_for_timeout(3000)
    name = d.post_names[0] if d.post_names else ''
    m = NAME_RE.match(name)
    now = datetime.fromisoformat(pg.evaluate("(()=>{const d=new Date();const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())})()"))
    stamp = datetime(*map(int, m.groups())) if m else None
    check("nom fitness-backup-AAAA-MM-JJ-HH-MM-SS.json, heure locale de l'appareil", m and abs((now - stamp).total_seconds()) < 30, name)
    check("format JSON inchangé : exactement l'état de l'application (indentation 2)", d.last_body == json.dumps(json.loads(ls(pg, 'h49_state')), indent=2, ensure_ascii=False), (d.last_body or '')[:60])
    ctx.close()

    # 2) 6 anciennes versions + fichiers étrangers : après l'envoi, 5 sauvegardes gardées, les autres fichiers intacts
    extra = [('notes.txt', '2026-09-01T08:00:00.000Z', 'x'), ('fitness-backup-notes.json', '2026-09-02T08:00:00.000Z', 'x')]
    d = FakeDrive(folder=True, versions=versions(6) + extra)
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER])
    pg.wait_for_timeout(3500)
    live = [f['name'] for f in d.live()]
    backups = [n for n in live if NAME_RE.match(n)]
    check("après l'envoi : 5 sauvegardes gardées (la nouvelle + les 4 plus récentes)", d.posts == 1 and len(backups) == 5 and d.post_names[0] in backups and 'fitness-backup-2026-10-06-08-00-00.json' in backups and 'fitness-backup-2026-10-03-08-00-00.json' in backups, backups)
    check("les 2 plus anciennes mises à la corbeille (pas supprimées définitivement)", d.trashes == 2 and 'fitness-backup-2026-10-01-08-00-00.json' not in live and 'fitness-backup-2026-10-02-08-00-00.json' not in live and len([f for f in d.files if f['name'] != 'copie-de-la-semaine.json']) == 9, d.trashes)
    check("fichiers étrangers au format de sauvegarde jamais touchés", 'notes.txt' in live and 'fitness-backup-notes.json' in live)
    # l'ancien fichier unique compte comme une version
    d = FakeDrive(folder=True, backup=state_with(N - 6), versions=versions(5, 10))
    d.files[0]['modifiedTime'] = '2026-09-01T08:00:00.000Z'  # l'ancien fichier unique est le plus ancien
    ctx.close()
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER])
    pg.wait_for_timeout(3500)
    check("ancien sauvegarde_complete.json (le plus ancien) mis à la corbeille au-delà de 5 versions", d.posts == 1 and all(f['id'] != 'BK1' for f in d.live()) and len(d.live()) == 5, [f['name'] for f in d.live()])
    ctx.close()

    # 3) la suppression d'une vieille sauvegarde échoue : la sauvegarde principale reste réussie, erreur seulement journalisée
    d = FakeDrive(folder=True, versions=versions(5), fail={'trash': 500})
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER])
    pg.wait_for_timeout(3500)
    st = pg.evaluate(STATUS)
    warn = [t for (ty, t) in logs if ty == 'warning' and 'ancienne sauvegarde' in t]
    check("suppression refusée (500) : nouvelle sauvegarde envoyée et enregistrée comme réussie", d.posts == 1 and d.trash_attempts == 1 and ls(pg, 'h49_drive_last_hash') and ls(pg, 'h49_drive_last_backup'), (d.posts, d.trash_attempts))
    check("suppression refusée : aucune erreur affichée dans Réglages, juste « Sauvegarde automatique : date »", re.match(r'^Sauvegarde automatique : \d\d/\d\d \d\d:\d\d', st) and 'Google refuse' not in st and not ls(pg, 'h49_drive_error'), st)
    check("suppression refusée : l'erreur est journalisée dans la console", warn, warn)
    r = pg.evaluate("state.weights.push({date:'2026-11-07', weight:79}); syncDriveBackup()")
    check("suppression refusée : les sauvegardes suivantes continuent de partir", r.get('ok') and d.posts == 2, r)
    ctx.close()

    d = FakeDrive(folder=True, versions=versions(5), fail={'list_after_post': 500})
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER])
    pg.wait_for_timeout(3500)
    st = pg.evaluate(STATUS)
    check("liste des anciennes sauvegardes impossible après l'envoi : sauvegarde réussie, rien d'affiché", d.posts == 1 and ls(pg, 'h49_drive_last_hash') and 'Google refuse' not in st and not ls(pg, 'h49_drive_error') and any('anciennes sauvegardes' in t for (ty, t) in logs if ty == 'warning'), st)
    ctx.close()

    # 4) écran de restauration : les 5 dernières sauvegardes, n'importe laquelle restaurable
    vs = [('fitness-backup-2026-10-%02d-08-00-00.json' % (i + 1), '2026-10-%02dT08:%02d:%02d.000Z' % (i + 1, i, i * 7), state_with(10 + i)) for i in range(7)]
    d = FakeDrive(folder=True, versions=vs, fail={'post': 503})  # aucune nouvelle version pendant ce test : la liste reste celle du Drive
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER, BKID])
    pg.wait_for_timeout(1500)
    pg.evaluate("switchTab('reglages')"); pg.wait_for_timeout(300)
    hidden0 = not pg.evaluate("!!document.querySelector('#sheet-overlay.open')")
    check("Réglages : plus de bouton « Restaurer depuis Drive » hors conflit (la restauration se fait depuis l'Historique)", not pg.evaluate("document.getElementById('drive-restore-btn').offsetParent"))
    pg.evaluate("switchTab('historique')"); pg.wait_for_timeout(200)
    pg.click('#tab-historique .backup-card .btn-secondary'); pg.wait_for_timeout(1500)
    ROWS = "[...document.querySelectorAll('.sheet .backup-item.drive:not(.weekly)')].map(r=>({t:r.querySelector('.restore-name').textContent,s:r.querySelector('.restore-when').textContent,on:r.classList.contains('on')}))"
    rows = pg.evaluate(ROWS)
    check("Historique « Restaurer » : fenêtre « Restaurer une sauvegarde » avec les 5 dernières sauvegardes Drive (sur 7)", hidden0 and len(rows) == 5 and 'Restaurer une sauvegarde' in pg.inner_text('.sheet'), len(rows))
    check("fenêtre : ligne « Choisir un fichier… » (sauvegarde de cet appareil)", pg.evaluate("document.querySelectorAll('.sheet .backup-item.file').length") == 1)
    exp = [datetime.fromisoformat(vs[i][1].replace('Z', '+00:00')) for i in (6, 5, 4, 3, 2)]
    shown = pg.evaluate("isos=>isos.map(i=>formatBackupDayLabel(i))", [vs[i][1] for i in (6, 5, 4, 3, 2)])
    lbl = pg.evaluate("[formatBackupDayLabel('2026-11-08T17:42:00', new Date('2026-11-08T21:00:00')), formatBackupDayLabel('2026-11-07T19:15:00', new Date('2026-11-08T21:00:00')), formatBackupDayLabel('2026-11-05T19:15:00', new Date('2026-11-08T21:00:00'))]")
    check("dates de la fenêtre : « Aujourd'hui », « Hier », sinon la date", lbl == ["Aujourd'hui à 17:42:00", 'Hier à 19:15:00', '05/11/2026 à 19:15:00'], lbl)
    check("triées de la plus récente à la plus ancienne, avec date et heure (secondes comprises)", [r['t'] for r in rows] == shown and all(re.match(r'^\d{2}/\d{2}/2026 à \d{2}:\d{2}:\d{2}$', r['t']) for r in rows), [r['t'] for r in rows])
    check("un seul choix, la plus récente cochée par défaut", [r['on'] for r in rows] == [True, False, False, False, False], rows[:2])
    check("sous-titre = nombre de séances de chaque sauvegarde (anciennes sauvegardes lues pour les compter)", [r['s'] for r in rows] == ['16 séances', '15 séances', '14 séances', '13 séances', '12 séances'], [r['s'] for r in rows])
    dl0 = sum(1 for (mm, u) in d.calls if 'alt=media' in u)
    pg.evaluate("hideDriveBackupList(); restoreFromDrive()"); pg.wait_for_timeout(1200)
    check("réouverture : nombres gardés, sauvegardes non relues", [r['s'] for r in pg.evaluate(ROWS)][:2] == ['16 séances', '15 séances'] and sum(1 for (mm, u) in d.calls if 'alt=media' in u) == dl0)
    pg.evaluate("document.querySelector('.sheet').dataset.mark='1'")
    pg.evaluate("document.querySelectorAll('.sheet .backup-item.drive:not(.weekly)')[2].click()"); pg.wait_for_timeout(100)
    check("choisir une ligne ne rouvre pas la fenêtre (mise à jour sur place)", pg.evaluate("document.querySelector('.sheet').dataset.mark") == '1')
    check("choix d'une autre ligne : elle seule est cochée, bouton « Restaurer cette sauvegarde »", [r['on'] for r in pg.evaluate(ROWS)] == [False, False, True, False, False] and pg.inner_text('#backup-restore-go') == 'Restaurer cette sauvegarde')
    pg.evaluate("document.querySelectorAll('.sheet .backup-item.drive:not(.weekly)')[2].click()"); pg.wait_for_timeout(100)
    check("ligne décochée : plus de bouton de restauration (seul « Annuler » reste)", not pg.evaluate("!!document.getElementById('backup-restore-go')"))
    pg.evaluate("document.querySelector('.sheet .backup-item.file').click()"); pg.wait_for_timeout(100)
    check("« Choisir un fichier… » : bouton « Choisir le fichier »", pg.inner_text('#backup-restore-go') == 'Choisir le fichier')
    pg.evaluate("document.querySelectorAll('.sheet .backup-item.drive:not(.weekly)')[2].click()"); pg.wait_for_timeout(100)
    dlg.clear()
    pg.evaluate("document.getElementById('backup-restore-go').click()"); pg.wait_for_timeout(2500)
    conf = [mm for (t, mm) in dlg if t == 'confirm']
    check("restaurer la 3e sauvegarde : confirmation avec SA date et SON nombre de séances", conf and rows[2]['t'] in conf[-1] and 'contient 14 séances' in conf[-1], conf[-1:])
    check("restaurer la 3e sauvegarde : l'appareil contient exactement cette version", len(local_state(pg)['history']) == 14 and ls(pg, 'h49_drive_backup_id') == 'V5', len(local_state(pg)['history']))
    check("après restauration : fenêtre refermée", not pg.evaluate("!!document.querySelector('#sheet-overlay.open')"))
    # restaurer la plus ancienne de la liste (5e)
    restore = lambda i: (pg.evaluate("restoreFromDrive()"), pg.wait_for_timeout(1200), pg.evaluate("i=>{document.querySelectorAll('.sheet .backup-item.drive:not(.weekly)')[i].click();document.getElementById('backup-restore-go').click()}", i), pg.wait_for_timeout(2500))
    restore(4)
    check("restaurer la 5e (la plus ancienne affichée) : 12 séances", len(local_state(pg)['history']) == 12, len(local_state(pg)['history']))
    # sauvegarde disparue entre l'affichage et le choix
    pg.evaluate("restoreFromDrive()"); pg.wait_for_timeout(1200)
    for f in d.files:
        if f['id'] == 'V7': f['trashed'] = True
    dlg.clear(); n0 = len(local_state(pg)['history'])
    pg.evaluate("document.getElementById('backup-restore-go').click()"); pg.wait_for_timeout(2500)
    check("sauvegarde supprimée entre-temps : message, données intactes, fenêtre rouverte avec la liste à jour", any("n'existe plus" in mm for (t, mm) in dlg) and len(local_state(pg)['history']) == n0 and pg.evaluate("document.querySelectorAll('.sheet .backup-item.drive:not(.weekly)').length") == 5, dlg[-1:])
    check("aucune erreur JavaScript", not [e for e in errs if 'Failed to load resource' not in e], errs[:3])
    # déconnexion : la fenêtre se ferme
    pg.evaluate("disconnectGoogleDrive()"); pg.wait_for_timeout(300)
    check("« Déconnecter » : la fenêtre des sauvegardes se ferme", not pg.evaluate("!!document.querySelector('#sheet-overlay.open')"))
    ctx.close()

    # 4b) nouvelle sauvegarde : nombre de séances dans les propriétés du fichier, affiché sans relire le fichier
    d = FakeDrive(folder=True, versions=versions(2))
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER, BKID])
    pg.wait_for_timeout(1500)
    pg.evaluate("syncDriveBackup({force:true})"); pg.wait_for_timeout(2000)
    nf = [f for f in d.live() if f['name'] == d.post_names[-1]][0] if d.post_names else {}
    n_local = len(local_state(pg)['history'])
    check("envoi : propriété « seances » = nombre de séances, JSON inchangé", (nf.get('appProperties') or {}).get('seances') == str(n_local) and 'seances' not in json.loads(nf['body']), nf.get('appProperties'))
    pg.evaluate("restoreFromDrive()"); pg.wait_for_timeout(300)
    dl0 = sum(1 for (mm, u) in d.calls if 'alt=media' in u)
    pg.wait_for_timeout(1200)
    first = pg.evaluate(ROWS)[0]['s']
    check("liste : « %d séances » sur la nouvelle sauvegarde" % n_local, first == '%d séances' % n_local, first)
    ctx.close()

    # 5) appareil vidé : aucune version vide n'est envoyée par-dessus la plus récente (protection inchangée)
    d = FakeDrive(folder=True, versions=versions(3))
    ctx, pg, dlg, logs, errs = run(br, base, d, seeds=[VALID, FOLDER, "localStorage.setItem('h49_drive_backup_id','GONE');"])
    pg.wait_for_timeout(1500); p0 = d.posts
    pg.evaluate("state = {nextType:'A', history:[], weights:[], lastWeights:{}}; saveState();"); pg.wait_for_timeout(3500)
    check("appareil vidé, dernière sauvegarde connue disparue : conflit sur la plus récente, rien envoyé", d.posts == p0 and json.loads(ls(pg, 'h49_drive_conflict') or '{}').get('id') == d.live()[0]['id'] and len(d.live()) == 4, ls(pg, 'h49_drive_conflict'))
    ctx.close()
    br.close()

print(f"\n {sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
