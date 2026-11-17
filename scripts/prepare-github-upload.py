"""Create a reviewed upload copy without changing the working app or its data."""
from pathlib import Path
from zipfile import ZipFile
import argparse
import hashlib
import json
import re

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--name', default='HypertrophyIQ', help='New review-copy folder name, inside github-upload')
args = parser.parse_args()
if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,79}', args.name):
    raise SystemExit('Invalid upload folder name')
target = root / 'github-upload' / args.name
if target.exists():
    raise SystemExit('Upload copy already exists; inspect it rather than overwrite it.')
target.mkdir(parents=True)

patterns = [
    re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
    re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b'),
    re.compile(r'\bAKIA[A-Z0-9]{16}\b'),
    re.compile(r'\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b'),
    re.compile(r'''(?i)(?:client_secret|service_role_key|api_key|password)\s*[:=]\s*['"][A-Za-z0-9_+/=-]{16,}['"]'''),
]
manifest = []
def write(relative, data):
    p = target / relative
    if not p.resolve().is_relative_to(target.resolve()):
        raise ValueError('Unsafe archive path')
    if p.suffix.lower() == '.png' and not data.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('Invalid PNG asset: ' + str(relative))
    if p.suffix.lower() in {'.jpg', '.jpeg'} and not data.startswith(b'\xff\xd8\xff'):
        raise ValueError('Invalid JPEG asset: ' + str(relative))
    if p.suffix.lower() not in {'.ttf', '.png', '.jpg', '.jpeg'}:
        text = data.decode('utf-8-sig')
        # Redact workstation paths, while retaining technical content and filenames.
        for home in ['<local-user-home>', r'<local-user-home>']:
            text = text.replace(home, '<local-user-home>')
        text = text.replace(r'<local-user-home>', '<local-user-home>')
        if any(pattern.search(text) for pattern in patterns):
            raise ValueError('Possible credential in ' + str(relative) + '; values suppressed')
        if re.search(r'(?i)[A-Z0-9._%+-]+@(?:gmail|live|outlook|hotmail)\.com', text):
            raise ValueError('Personal email requires review: ' + str(relative))
        data = text.encode('utf-8')
    p.parent.mkdir(parents=True, exist_ok=True)
    if p.exists():
        if p.read_bytes() == data:
            return
        raise ValueError('Conflicting reviewed content: ' + str(relative))
    p.write_bytes(data)
    manifest.append({'file': p.relative_to(target).as_posix(), 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)})

for name in ['AGENTS.md', 'PRODUCT.md', 'DESIGN.md', 'Launch HypertrophyIQ.cmd']:
    write(Path(name), (root / name).read_bytes())
design_tokens = Path('.impeccable/design.json')
if (root / design_tokens).is_file():
    write(design_tokens, (root / design_tokens).read_bytes())
workflow = Path('.github/workflows/validate.yml')
if (root / workflow).is_file():
    write(workflow, (root / workflow).read_bytes())
for folder, suffixes in [('docs', {'.md', '.json', '.patch'}), ('scripts', {'.py', '.ps1'}), ('research', {'.py', '.md', '.json', '.sha256'}), ('supabase', {'.sql', '.toml', '.ts'})]:
    for p in sorted((root / folder).rglob('*')):
        if p.is_file() and p.suffix in suffixes and '__pycache__' not in p.parts:
            write(p.relative_to(root), p.read_bytes())
mobile = root / 'apps/mobile'
for name in ['package.json', 'package-lock.json', 'app.json', 'eas.json', 'tsconfig.json', 'README.md', '.gitignore', '.env.example']:
    write(Path('apps/mobile') / name, (mobile / name).read_bytes())
for name in ['app.config.js', 'metro.config.js', 'metro.config.cjs', 'babel.config.js', 'babel.config.cjs']:
    if (mobile / name).is_file():
        write(Path('apps/mobile') / name, (mobile / name).read_bytes())
for folder in ['app', 'src', 'scripts']:
    for p in sorted((mobile / folder).rglob('*')):
        if p.is_file() and p.suffix in {'.ts', '.tsx', '.js', '.cjs'}:
            write(p.relative_to(root), p.read_bytes())
for p in sorted((mobile / 'assets/fonts').iterdir()):
    if p.is_file() and p.suffix in {'.ttf', '.txt'}:
        write(p.relative_to(root), p.read_bytes())
for p in sorted((mobile / 'assets/images').glob('*.png')):
    write(p.relative_to(root), p.read_bytes())
for p in sorted((mobile / 'assets/images').glob('*.jpg')):
    write(p.relative_to(root), p.read_bytes())
for p in sorted((mobile / 'docs').glob('*.md')):
    write(p.relative_to(root), p.read_bytes())
write(Path('UI references/README.md'), (root / 'UI references/README.md').read_bytes())

# Keep the evidence dashboard with the reviewed documentation snapshot.
progress_dashboard = root / 'work/visualizations/hypertrophyiq-progress.html'
if progress_dashboard.is_file():
    write(Path('docs/hypertrophyiq-progress.html'), progress_dashboard.read_bytes())

# Recover complete Markdown specifications from the archive without executing it.
with ZipFile(root / 'HypertrophyIQ-Documentation-v2.zip') as archive:
    for entry in archive.infolist():
        path = Path(entry.filename)
        prefix = 'hypertrophyiq-docs/content/'
        if entry.filename.startswith(prefix) and path.suffix == '.md':
            write(Path('docs/plans') / entry.filename[len(prefix):], archive.read(entry))

write(Path('.gitignore'), b'''node_modules/
.expo/
dist/
build/
coverage/
__pycache__/
*.pyc
.agents/
.codex/
.openai/
.env
.env.*
!.env.example
*.db
*.db-*
*.sqlite*
*.pem
*.key
*.p12
*.p8
*.mobileprovision
credentials.json
*workout-export*.json
*.log
.DS_Store
Thumbs.db
''')
write(Path('.gitattributes'), b'* -text\n')
write(Path('README.md'), b'''# HypertrophyIQ

Local-first Expo fitness app: workout logging, activity and macro goals, progress history and an editable profile. HypertrophyIQ is a working repository name and can be renamed independently of the application identity.

## Start

Use Node 24. From `apps/mobile`, run `npm ci`, then `npm run live:app`. In another terminal run `npm run live:viewer` and open http://127.0.0.1:8101/. On Windows, after installing dependencies, double-click `Launch HypertrophyIQ.cmd` to start both services and open the viewer.

## Documentation

- PRODUCT.md and DESIGN.md: product and interface direction.
- docs/plans/: complete iPhone and RAG Markdown specifications, including earlier references.
- docs/PIPELINE-STATUS.md: verification and release gates.
- docs/SECURITY-ACCESSIBILITY.md: implementation requirements.
- apps/mobile/README.md and research/README.md: development and evidence-prototype instructions.

## Status

This is a development snapshot, not a release. Daily readings come from manual records; live health and nutrition imports are not connected. Version-one accounts are required but remain disabled until the real backend, deletion and device gates pass. The research corpus is synthetic. Native-device, signing, accessibility and independent review gates remain open. See docs/PIPELINE-STATUS.md and timestamped validation reports for current results and pending checks; an earlier passing report does not validate later edits. Installed dependencies and generated bundles are excluded, while the lockfile and audit evidence are retained.

No live account credentials or personal workout/profile records belong in Git. See UPLOAD-REVIEW.md for exclusions.
''')
write(Path('UPLOAD-REVIEW.md'), b'''# Upload review

Prepared as a separate copy; original working files and user data remain untouched.

Included: app and research source, Supabase migration/policy tests, release config, tests, package lockfile, active generated workout JPEG and retained source PNG, public font assets/licenses, architecture/security/design/execution documentation, redacted validation reports, and complete Markdown planning documents recovered from the documentation archive.

Excluded: node_modules, generated builds, caches, local databases/exports, agent/plugin configuration, screenshot captures, raw prompt history, original Office containers and ZIP, hosting configuration, and the archived legacy website runtime/vendor scripts pending separate review. Markdown planning content is retained. Workstation home paths in included text are redacted. Development's named starter profile and synthetic test fixtures remain in source; production first run has a blank name, and browser/native profile values are not copied.

Checks: credential-pattern and personal-email scans of candidate text, path containment for archive entries, staged file manifest, and review of app source/configuration. These limited checks do not prove the absence of every secret or vulnerability. Use the timestamped live dependency audit for current advisory status.

Target: private nahorgs/HypertrophyIQ; repository creation and push require verified access to that account. No deployment or signing is requested.
''')
write(Path('UPLOAD-MANIFEST.json'), (json.dumps(manifest, indent=2) + '\n').encode())
print('Prepared', len(manifest), 'reviewed files in', target.relative_to(root).as_posix() + '. No remote upload performed.')
