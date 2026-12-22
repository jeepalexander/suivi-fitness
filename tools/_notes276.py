from pathlib import Path
c = Path('CHANGELOG.md').read_text(encoding='utf-8')
d = c.index('## [1.8.276]'); f = c.index('\n---', d)
suite = "\n\n> Reprise des GitHub Releases après v1.5.1 : les versions 1.6.0 à 1.8.275 sont détaillées dans [CHANGELOG.md](https://github.com/jeepalexander/suivi-fitness/blob/main/CHANGELOG.md). À partir de maintenant, chaque passage en production aura sa release alignée sur la version du manifest.\n"
Path('/tmp/notes-1.8.276.md').write_text(c[d:f].strip() + suite, encoding='utf-8')
print('ok')
