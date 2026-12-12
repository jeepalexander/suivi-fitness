"""Données sûres (1.8.211) : date du téléphone (heure et fuseau locaux) pour les séances et les pesées ; une version plus
ancienne ne réécrit pas des données venues d'une version plus récente ; restauration sûre (copie, conversion,
vérification, écriture relue, sinon rien ne change) ; restauration pendant une séance : double confirmation ;
Google Drive : pas de nouvel envoi à la reconnexion sans changement, copie de la semaine gardée en plus des 5 dernières ;
fond de lancement sombre (manifest)."""
import json, os
from datetime import datetime, timedelta, timezone
from harness import *
from drive_mock import FakeDrive, WEEKLY
from test_drive_sauvegarde_helpers import MOCK_GOOGLE, VALID, FOLDER, DATA

res = []


def check(name, ok, extra=''):
    ok = bool(ok); res.append(ok)
    print(('OK   ' if ok else 'ÉCHEC'), name, '' if ok else str(extra)[:230])


ls = lambda pg, k: pg.evaluate("k=>localStorage.getItem(k)", k)


def page(br, base, seeds=(), tz=None, clock=None, drive=None, confirm=True):
    ctx = br.new_context(locale='fr-FR', viewport={'width': 390, 'height': 844}, service_workers='block',
                         timezone_id=tz) if tz else None
    if ctx:
        pg = ctx.new_page()
        pg.add_init_script("window.__uiZoom=1;if(!localStorage.getItem('h49_state'))localStorage.setItem('h49_state', %s);" % json.dumps(json.dumps(DATA))
                           + "window.__askHook=function(o){var m=[o.title,o.text].filter(Boolean).join('\\n\\n');if(o.cancel)return confirm(m);alert(m);return true};")
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
    else:
        ctx, pg, errs = newpage(br, 390, 844, pref='light')
    ctx.route('**/accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
    if clock:
        pg.clock.install(time=clock)
    pg.add_init_script(MOCK_GOOGLE)
    for sd in seeds:
        pg.add_init_script("if(!sessionStorage.getItem('seed_done')){%s}" % sd)
    pg.add_init_script("sessionStorage.setItem('seed_done','1')")
    dialogs = []

    def on_dialog(d):
        dialogs.append(d.message)
        d.accept() if (d.type != 'confirm' or confirm) else d.dismiss()
    pg.on('dialog', on_dialog)
    if drive:
        pg.route('**/www.googleapis.com/**', drive.handle)
    pg.goto(base + 'index.html')
    pg.wait_for_timeout(1500)
    return ctx, pg, dialogs, errs


def import_text(pg, text):
    """Restaure un fichier (contenu donné) par le bouton « Restaurer » (importData, avec l'assainissement)."""
    return pg.evaluate("""async t => { const f = new File([t], 's.json', {type: 'application/json'});
      return await window.importData({ target: { files: [f], value: '' } }); }""", text)


with Srv() as base, sync_playwright() as p:
    br = p.chromium.launch()

    # 1) Date du téléphone : New York, 22 h 30 le 12 déc. (déjà le 13 en UTC) → la pesée est datée du 12
    ny = datetime(2026, 12, 13, 3, 30, tzinfo=timezone.utc)  # = 12 déc., 22 h 30 à New York
    ctx, pg, dlg, errs = page(br, base, tz='America/New_York', clock=ny)
    pg.evaluate("switchTab('progression'); document.getElementById('new-weight').value='72.5'; addWeight()")
    w = json.loads(ls(pg, 'h49_state'))['weights'][-1]
    check('pesée à 22 h 30 (New York) datée du jour du téléphone', w.get('date') == '2026-12-12', w)
    src = open(os.path.join(REPO, 'js', 'seance.js'), encoding='utf-8').read()
    check('séance : date du téléphone (localDateKey), plus l\'heure UTC', 'localDateKey(new Date())' in src and "toISOString().slice(0, 10)" not in src)
    ctx.close()
    # Paris, 0 h 30 le 13 déc. (encore le 12 en UTC) → datée du 13
    paris = datetime(2026, 12, 12, 23, 30, tzinfo=timezone.utc)
    ctx, pg, dlg, errs = page(br, base, tz='Europe/Paris', clock=paris)
    pg.evaluate("switchTab('progression'); document.getElementById('new-weight').value='72.5'; addWeight()")
    w = json.loads(ls(pg, 'h49_state'))['weights'][-1]
    check('pesée à 0 h 30 (Paris) datée du 13, pas de la veille', w.get('date') == '2026-12-13', w)
    ctx.close()

    # 2) Version plus récente : l'app lit mais ne réécrit pas
    newer = dict(DATA); newer['writtenBy'] = '9.9.9'
    seed = "localStorage.setItem('h49_state', %s);" % json.dumps(json.dumps(newer))
    ctx, pg, dlg, errs = page(br, base, seeds=[seed])
    before = ls(pg, 'h49_state')
    check('données plus récentes : avertissement au démarrage', any('Données plus récentes' in d for d in dlg), dlg)
    pg.evaluate("switchTab('progression'); document.getElementById('new-weight').value='80'; addWeight()")
    check('données plus récentes : rien de réécrit après une modification', ls(pg, 'h49_state') == before)
    check('données plus récentes : l\'historique reste affiché', pg.evaluate("state.history.length") == len(DATA['history']))
    ok = import_text(pg, json.dumps(DATA))
    check('données plus récentes : restauration refusée', ok is not True and ls(pg, 'h49_state') == before)
    ctx.close()
    # Écriture normale : la version qui écrit est notée
    ctx, pg, dlg, errs = page(br, base)
    st = json.loads(ls(pg, 'h49_state'))
    ver = json.load(open(os.path.join(REPO, 'manifest.json'), encoding='utf-8'))['version']
    check('chaque écriture note la version (writtenBy)', st.get('writtenBy') == pg.evaluate("DATA_WRITER_VERSION"), st.get('writtenBy'))
    check('DATA_WRITER_VERSION = version du manifest', pg.evaluate("DATA_WRITER_VERSION") == ver, ver)

    # 3) Restauration sûre
    before = ls(pg, 'h49_state')
    bad = dict(DATA); bad['history'] = DATA['history'][:2] + [{'id': 5, 'date': 'pas une date', 'exercises': []}]
    ok = import_text(pg, json.dumps(bad))
    check('sauvegarde invalide : refusée, données intactes', ok is not True and ls(pg, 'h49_state') == before)
    check('sauvegarde invalide : copie temporaire effacée', ls(pg, 'h49_state_avant_restauration') is None)
    plus = dict(DATA); plus['writtenBy'] = '9.9.9'
    ok = import_text(pg, json.dumps(plus))
    check('sauvegarde d\'une version plus récente : refusée', ok is not True and ls(pg, 'h49_state') == before
          and any('Sauvegarde plus récente' in d for d in dlg), dlg[-1:])
    small = dict(DATA); small['history'] = DATA['history'][:3]
    ok = import_text(pg, json.dumps(small))
    check('sauvegarde valide : restaurée', ok is True and len(json.loads(ls(pg, 'h49_state'))['history']) == 3)
    check('sauvegarde valide : copie temporaire effacée', ls(pg, 'h49_state_avant_restauration') is None)
    # Écriture refusée pendant la restauration : les données d'avant reviennent
    before = ls(pg, 'h49_state')
    pg.evaluate("""() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) {
      if (k === 'h49_state' && v.length > 100 && JSON.parse(v).history.length === %d) { const e = new Error('plein'); e.name = 'QuotaExceededError'; throw e; }
      return orig.call(this, k, v); }; }""" % len(DATA['history']))
    ok = import_text(pg, json.dumps(DATA))
    check('écriture refusée : restauration annulée, données d\'avant gardées', ok is not True and ls(pg, 'h49_state') == before
          and pg.evaluate("state.history.length") == 3)
    check('écriture refusée : message clair', any("tes données d'avant sont toujours là" in d for d in dlg), dlg[-1:])
    ctx.close()

    # 4) Restauration pendant une séance : double confirmation ; « Non » = rien ne se passe
    ctx, pg, dlg, errs = page(br, base, confirm=False)
    pg.evaluate("localStorage.setItem('workout_start_time', String(Date.now() - 60000)); backupRestore = { files: [], sel: -2, error: '' }")
    pg.evaluate("confirmBackupRestore()")
    pg.wait_for_timeout(400)
    check('restaurer pendant une séance : avertissement', any('est en cours' in d and 'Restaurer une sauvegarde ?' in d for d in dlg), dlg)
    check('restaurer pendant une séance : « Non » garde la séance', ls(pg, 'workout_start_time') is not None)
    ctx.close()

    # 5) Drive : reconnexion sans changement → pas de nouvel envoi
    st = dict(DATA)
    d = FakeDrive(folder=True, versions=[('fitness-backup-2026-12-07-08-00-00.json', '2026-12-07T08:00:00.000Z', st)])
    ctx, pg, dlg, errs = page(br, base, seeds=[VALID, FOLDER], drive=d)
    pg.wait_for_timeout(2500)
    first = d.posts
    # même contenu que l'appareil (writtenBy compris) sur le Drive, appareil reconnecté sans identifiant de sauvegarde
    d.files[0]['body'] = ls(pg, 'h49_state')
    pg.evaluate("localStorage.removeItem('h49_drive_backup_id'); localStorage.removeItem('h49_drive_last_hash'); syncDriveBackup()")
    pg.wait_for_timeout(1500)
    check('reconnexion sans changement : aucun nouvel envoi', d.posts == first, (first, d.posts))
    check('reconnexion sans changement : sauvegarde du Drive reprise', ls(pg, 'h49_drive_backup_id') == d.files[0]['id'])
    ctx.close()

    # 6) Copie de la semaine : créée à partir de la dernière sauvegarde avant le premier envoi de la semaine
    old = dict(DATA); old['history'] = DATA['history'][:-1]
    d = FakeDrive(folder=True, versions=[('fitness-backup-2026-12-0%d-08-00-00.json' % i, '2026-12-0%dT08:00:00.000Z' % i, old) for i in range(1, 6)])
    ctx, pg, dlg, errs = page(br, base, seeds=[VALID, FOLDER], drive=d)
    pg.wait_for_timeout(3000)
    wk = d.weekly()
    week = pg.evaluate("driveWeekKey()")
    check('copie de la semaine créée', len(wk) == 1 and (wk[0].get('appProperties') or {}).get('semaine') == week, wk)
    check('copie de la semaine = la sauvegarde d\'avant (sans la dernière séance)',
          wk and len(json.loads(wk[0]['body'])['history']) == len(DATA['history']) - 1)
    check('5 sauvegardes gardées en plus de la copie', len(d.live()) == 5, len(d.live()))
    n = getattr(d, 'copies', 0)
    pg.evaluate("state.weights.push({date:'2026-12-12', weight: 70}); saveState()")
    pg.wait_for_timeout(2500)
    check('même semaine : pas de nouvelle copie', getattr(d, 'copies', 0) == n and len(d.weekly()) == 1)
    for i in range(6):
        pg.evaluate("state.weights.push({date:'2026-12-12', weight: 70 + %d}); saveState()" % i)
        pg.wait_for_timeout(2200)
    check('la copie de la semaine survit au nettoyage des 5 dernières', len(d.weekly()) == 1 and len(d.live()) == 5)
    # semaine suivante : nouvelle copie, l'ancienne à la corbeille
    pg.evaluate("driveWeekKey = () => '2099-01-05'")
    pg.evaluate("state.weights.push({date:'2026-12-12', weight: 99}); saveState()")
    pg.wait_for_timeout(2500)
    wk = d.weekly()
    check('nouvelle semaine : la copie est remplacée', len(wk) == 1 and (wk[0].get('appProperties') or {}).get('semaine') == '2099-01-05', wk)
    # liste « Restaurer une sauvegarde » : la copie de la semaine à part
    pg.evaluate("switchTab('historique'); openBackupRestore()")
    pg.wait_for_timeout(1500)
    txt = pg.evaluate("document.getElementById('sheet-overlay').innerText")
    rows = pg.evaluate("document.querySelectorAll('#sheet-overlay .backup-item.drive').length")
    check('Restaurer : section « Copie de la semaine » et 6 sauvegardes Drive', 'copie de la semaine' in txt.lower() and rows == 6, (rows, txt[:200]))
    ctx.close()

    # 7) Fond de lancement sombre
    man = json.load(open(os.path.join(REPO, 'manifest.json'), encoding='utf-8'))
    check('manifest : fond de lancement sombre', man.get('background_color') == '#0E0E11', man.get('background_color'))

    br.close()

print(f"{sum(res)} / {len(res)} contrôles OK")
sys.exit(0 if all(res) else 1)
