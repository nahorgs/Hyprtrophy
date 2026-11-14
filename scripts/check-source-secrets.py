"""Limited source credential-pattern guard; not a replacement for independent secret scanning."""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
roots = [root / 'apps/mobile/app', root / 'apps/mobile/src', root / 'apps/mobile/scripts', root / 'research', root / 'scripts', root / '.github', root / 'supabase']
patterns = [
    re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
    re.compile(r'\bAKIA[A-Z0-9]{16}\b'),
    re.compile(r'\bgh[pousr]_[A-Za-z0-9]{30,}\b'),
    re.compile(r'\bgithub_pat_[A-Za-z0-9_]{30,}\b'),
    re.compile(r'\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b'),
    re.compile(r'''(?i)(?:client_secret|service_role_key|api_key|password)\s*[:=]\s*['"][A-Za-z0-9_+/=-]{16,}['"]'''),
]
findings = []
files = [p for directory in roots for p in directory.rglob('*')
         if p.is_file() and p.suffix in {'.ts', '.tsx', '.cjs', '.js', '.py', '.ps1', '.cmd', '.json', '.yml', '.yaml', '.sql'} and '__pycache__' not in p.parts]
files += [root / 'apps/mobile' / name for name in ['app.json', 'app.config.js', 'eas.json', 'package.json']]
launcher = root / 'Launch HypertrophyIQ.cmd'
if launcher.is_file():
    files.append(launcher)
for file in files:
    for line_number, line in enumerate(file.read_text(encoding='utf-8').splitlines(), 1):
        if any(pattern.search(line) for pattern in patterns):
            findings.append(f'{file.relative_to(root)}:{line_number}')
if findings:
    print('Possible credentials detected; values suppressed. Review: ' + ', '.join(findings))
else:
    print(f'Source credential-pattern guard: {len(files)} files checked; no matching patterns. This is a limited check.')
sys.exit(1 if findings else 0)
