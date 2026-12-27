"""Espace réservé du Drive (drive.appdata), à app.moncarnetdesalle.fr seulement : autorisations demandées,
reprise des sauvegardes du dossier visible (copiées, rien d'effacé), envois, nettoyage, copie de la semaine,
déconnexion ; l'ancienne adresse ne change pas. Adresses et Google Drive simulés (aucun accès au réseau)."""
import json, mimetypes, re, sys
from urllib.parse import parse_qs, unquote, urlparse
from harness import REPO, newpage, sync_playwright

ANCIENNE = 'https://jeepalexander.github.io/suivi-fitness/'
NOUVELLE = 'https://app.moncarnetdesalle.fr/'
APPDATA = 'https://www.googleapis.com/auth/drive.appdata'
FICHIER = 'https://www.googleapis.com/auth/drive.file'
FOLDER = 'application/vnd.google-apps.folder'
res = []


def ok(n, c, extra=''):
    res.append(bool(c)); print(('OK   ' if c else 'FAIL ') + n, '' if c else str(extra)[:400])


class Drive:
    """Deux espaces : « drive » (visible) et « appDataFolder » (réservé, sans corbeille)."""
    def __init__(self):
        self.files, self.n, self.log, self.echec_envoi = {}, 0, [], 0

    def add(self, fid, name, parent, space, mod, body='', mime='application/json', props=None):
        self.files[fid] = dict(id=fid, name=name, parent=parent, space=space, modifiedTime=mod, body=body,
                               mimeType=mime, appProperties=props, trashed=False)

    def of(self, space):
        return [f for f in self.files.values() if f['space'] == space and not f['trashed'] and f['mimeType'] != FOLDER]

    def handle(self, route):
        r = route.request; u = urlparse(r.url); q = parse_qs(u.query); m = r.method
        out = lambda st, b: route.fulfill(status=st, content_type='application/json', body=b if isinstance(b, str) else json.dumps(b))
        self.log.append((m, unquote(r.url)))
        if u.path == '/drive/v3/about':
            return out(200, {'user': {'emailAddress': 'jean@example.com'}})
        if u.path == '/upload/drive/v3/files':
            if self.echec_envoi:
                self.echec_envoi -= 1; return out(503, {'error': {}})
            parts = r.post_data_buffer.decode('utf-8').split('\r\n\r\n')
            meta = json.loads(parts[1].split('\r\n--')[0]); body = parts[2].split('\r\n--')[0]
            self.n += 1; fid = 'N%d' % self.n; parent = meta['parents'][0]
            self.add(fid, meta['name'], parent, 'appDataFolder' if parent == 'appDataFolder' else 'drive',
                     meta.get('modifiedTime', '2026-12-26T10:00:%02d.000Z' % self.n), body, props=meta.get('appProperties'))
            return out(200, {'id': fid, 'name': meta['name']})
        fid = u.path.rsplit('/files', 1)[1].strip('/')
        if fid:
            f = self.files.get(fid.split('/')[0])
            if not f:
                return out(404, {'error': {}})
            if m == 'DELETE':
                del self.files[fid]; return route.fulfill(status=204, body='')
            if m == 'PATCH':
                if f['space'] == 'appDataFolder':
                    return out(403, {'error': {'errors': [{'reason': 'notSupportedForAppDataFolderFiles'}]}})
                f.update(json.loads(r.post_data or '{}')); return out(200, {'id': fid})
            return out(200, f['body'])
        query = q.get('q', [''])[0]; space = q.get('spaces', ['drive'])[0]
        lst = [f for f in self.files.values() if f['space'] == space and not f['trashed']]
        par = re.search(r"'([^']+)' in parents", query)
        if par:
            lst = [f for f in lst if f['parent'] == par.group(1)]
        if FOLDER in query:
            lst = [f for f in lst if f['mimeType'] == FOLDER]
        if "name='copie-de-la-semaine.json'" in query:
            lst = [f for f in lst if f['name'] == 'copie-de-la-semaine.json']
        elif "name contains 'fitness-backup-'" in query:
            lst = [f for f in lst if f['name'].startswith('fitness-backup-') or f['name'] == 'sauvegarde_complete.json']
        lst.sort(key=lambda f: f['modifiedTime'], reverse=True)
        return out(200, {'files': [{k: f[k] for k in ('id', 'name', 'modifiedTime', 'appProperties') if f[k]} for f in lst]})


def servir(ctx, base):
    racine = urlparse(base).path

    def rep(route):
        chemin = unquote(urlparse(route.request.url).path)[len(racine):] or 'index.html'
        f = REPO / chemin
        if not f.is_file():
            route.fulfill(status=404, body=''); return
        route.fulfill(status=200, body=f.read_bytes(), content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    ctx.route(base + '**', rep)


def ouvrir(br, base, drive, seed=True):
    ctx, pg, errs = newpage(br, seed=seed)
    servir(ctx, base)
    ctx.route('https://www.googleapis.com/**', drive.handle)
    ctx.route('https://accounts.google.com/**', lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
    pg.goto(base); pg.wait_for_timeout(700)
    return ctx, pg, errs


def autorisation(pg):
    """Adresse de connexion que l'app ouvrirait : scope et include_granted_scopes."""
    url = pg.evaluate("() => { let u; const o = window.openGoogleAuth; window.openGoogleAuth = x => { u = x; }; connectDriveByRedirect(); window.openGoogleAuth = o; return u; }")
    q = parse_qs(urlparse(url).query)
    return sorted(q['scope'][0].split()), q['include_granted_scopes'][0]


def jeton(pg, scope):
    pg.evaluate("(s) => { setDriveToken({ access_token: 'T', expires_in: 3600, scope: s }); localStorage.setItem(DRIVE_WANTED_KEY, '1'); }", scope)


def dossier_visible(d, etat):
    d.add('F1', 'MON CARNET DE SALLE', 'root', 'drive', '2026-11-01T10:00:00.000Z', mime=FOLDER)
    for i in range(1, 8):   # 7 sauvegardes : les 5 plus récentes sont reprises
        d.add('V%d' % i, 'fitness-backup-2026-12-%02d-10-00-00.json' % i, 'F1', 'drive', '2026-12-%02dT10:00:00.000Z' % i, etat, props={'seances': '3'})
    d.add('WK', 'copie-de-la-semaine.json', 'F1', 'drive', '2026-12-05T10:00:00.000Z', etat, props={'semaine': '2000-01-03', 'source': '2026-12-02T10:00:00.000Z'})


with sync_playwright() as p:
    br = p.chromium.launch()

    # Ancienne adresse : rien ne change
    d = Drive()
    ctx, pg, errs = ouvrir(br, ANCIENNE, d)
    ok('ancienne adresse : autorisation inchangée', autorisation(pg) == ([FICHIER], 'true'), autorisation(pg))
    ok('ancienne adresse : texte inchangé', 'dossier « MON CARNET DE SALLE »' in pg.evaluate("document.getElementById('drive-hint').textContent"))
    etat = pg.evaluate("JSON.stringify(state)")
    n_seances = len(json.loads(etat)['history'])
    ctx.close()

    d = Drive(); dossier_visible(d, etat)
    visibles = json.dumps(d.files, sort_keys=True)
    ctx, pg, errs = ouvrir(br, NOUVELLE, d)
    s = autorisation(pg)
    ok('nouvelle adresse, avant reprise : espace réservé + lecture du dossier', s == (sorted([APPDATA, FICHIER]), 'false'), s)
    pg.evaluate("updateDriveUI()")
    hint = pg.evaluate("document.getElementById('drive-hint').textContent")
    ok('nouvelle adresse : sa phrase dans la carte Drive', hint.startswith('Chaque séance validée se sauvegarde sur ton Drive dans un espace invisible'), hint)

    # Envoi impossible pendant la reprise : reprise à refaire, rien de perdu
    jeton(pg, APPDATA + ' ' + FICHIER)
    d.echec_envoi = 1
    r = pg.evaluate("async () => (await syncDriveBackup()).reason")
    ok('reprise interrompue : signalée et à refaire', r == 'error' and pg.evaluate("!driveRepriseDone()"), r)

    pg.evaluate("clearDriveError()")
    r = pg.evaluate("""async () => { let r = await syncDriveBackup();
        for (let i = 0; i < 100 && (driveSyncing || r.reason === 'busy'); i++) { await new Promise(x => setTimeout(x, 100)); if (!driveSyncing) r = await syncDriveBackup(); }
        return r.ok || r.reason; }""")
    hid = d.of('appDataFolder')
    noms = sorted(f['name'] for f in hid)
    attendu = ['copie-de-la-semaine.json'] + ['fitness-backup-2026-12-%02d-10-00-00.json' % i for i in range(3, 8)]
    ok('reprise : 5 dernières et copie de la semaine dans l’espace réservé', r is True and noms[:1] == attendu[:1] and set(attendu[2:]) <= set(noms), (r, noms))
    ok('reprise : dates et nombre de séances gardés', any(f['modifiedTime'] == '2026-12-07T10:00:00.000Z' and f['appProperties'].get('seances') == '3' for f in hid))
    ok('dossier visible intact (rien d’effacé ni modifié)', json.dumps({k: v for k, v in d.files.items() if v['space'] == 'drive'}, sort_keys=True) == visibles)
    ok('reprise notée faite', pg.evaluate("driveRepriseDone()"))
    s = autorisation(pg)
    ok('ensuite : espace réservé seul demandé', s == ([APPDATA], 'false'), s)

    # Nouvelle sauvegarde : dans l'espace réservé, 5 gardées, les autres supprimées (pas de corbeille)
    pg.evaluate("async () => { state.weights.push({ date: '2026-12-25', weight: 70 }); await syncDriveBackup(); }")
    hid = d.of('appDataFolder')
    ok('envoi : 5 sauvegardes et 1 copie de la semaine', len([f for f in hid if f['name'].startswith('fitness-')]) == 5 and len([f for f in hid if f['name'].startswith('copie')]) == 1, sorted(f['name'] for f in hid))
    ok('aucune mise à la corbeille dans l’espace réservé', not any(m == 'PATCH' for m, u in d.log))

    # Fenêtre « Restaurer »
    pg.evaluate("async () => { await restoreFromDrive(); }"); pg.wait_for_timeout(300)
    n = pg.locator('.backup-item.drive').count()
    ok('« Restaurer » liste les sauvegardes de l’espace réservé', n == 6, n)
    pg.evaluate("hideDriveBackupList()")

    # Déconnexion : autorisation non retirée chez Google, puis reconnexion à l'espace réservé seul
    revoque = pg.evaluate("""() => { let n = 0; window.google = { accounts: { oauth2: { revoke: () => n++, initTokenClient: () => ({}) } } };
        disconnectGoogleDrive(); return new Promise(r => setTimeout(() => r(n), 200)); }""")
    ok('déconnexion : autorisation gardée chez Google', revoque == 0, revoque)
    ok('après déconnexion : toujours l’espace réservé seul', autorisation(pg)[0] == [APPDATA])
    ok('aucune erreur JavaScript', not [e for e in errs if '503' not in e], errs)
    ctx.close()

    # Autre téléphone, vide : retrouve les sauvegardes et ne les écrase pas
    ctx, pg, errs = ouvrir(br, NOUVELLE, d, seed=False)
    avant = sorted(d.files)
    jeton(pg, APPDATA + ' ' + FICHIER)
    r = pg.evaluate("async () => (await syncDriveBackup()).reason")
    ok('téléphone vide : sauvegardes protégées', r == 'conflict' and sorted(d.files) == avant, r)
    vus, reponse = [], [False]
    pg.on('dialog', lambda x: (vus.append(x.message), x.accept() if reponse[0] or x.type == 'alert' else x.dismiss()))
    pg.wait_for_timeout(500)
    ok('sans connexion demandée : rien n’est proposé', not vus, vus)
    pg.evaluate("async () => { driveOfferPending = true; await offerDriveRecovery(); }")
    ok('après connexion : proposition, « Plus tard » ne touche à rien',
       len(vus) == 1 and vus[0].startswith('Retrouver tes 62 séances ?'.replace('62', str(n_seances))) and pg.evaluate("state.history.length") == 0, vus)
    reponse[0] = True; vus.clear()
    pg.evaluate("async () => { driveOfferPending = true; await offerDriveRecovery(); }"); pg.wait_for_timeout(500)
    n = pg.evaluate("state.history.length")
    ok('« Restaurer » : séances reprises en un appui', n == n_seances and not any('Restaurer la sauvegarde du' in v for v in vus), (n, vus))
    ok('après reprise : plus de blocage', pg.evaluate("!getDriveConflict()"))
    ctx.close()

    # Case « espace réservé » décochée chez Google : pas de connexion
    ctx, pg, errs = ouvrir(br, NOUVELLE, Drive())
    pg.evaluate("localStorage.setItem(DRIVE_OAUTH_STATE_KEY, 'abc')")
    r = pg.evaluate("(s) => { history.replaceState(null, '', '#access_token=T&expires_in=3600&state=abc&scope=' + encodeURIComponent(s)); return [handleDriveRedirectReturn(), !!getDriveToken()]; }", FICHIER)
    ok('espace réservé refusé : non connecté', r == ['error', False], r)
    ctx.close()
    br.close()

print(f'\n{sum(res)}/{len(res)}')
sys.exit(0 if all(res) else 1)
