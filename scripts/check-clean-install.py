"""Verify the npm lockfile in an isolated folder without touching the live install."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
mobile = root / 'apps/mobile'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--node', default='node')
args = parser.parse_args()
env = os.environ.copy()
node = Path(args.node)
if node.is_absolute():
    env['PATH'] = str(node.parent) + os.pathsep + env.get('PATH', '')
npm = shutil.which('npm.cmd', path=env['PATH']) or shutil.which('npm', path=env['PATH'])
if not npm:
    parser.error('npm is required for the isolated locked-install check')

base = (mobile / '.expo').resolve()
base.mkdir(parents=True, exist_ok=True)
fixture = Path(tempfile.mkdtemp(prefix='clean-install-', dir=base)).resolve()
report = {
    'checked_at': datetime.now(timezone.utc).isoformat(),
    'passed': False,
    'lifecycle_scripts_enabled': False,
    'live_install_modified': False,
    'release_approved': False,
    'checks': [],
}
names = ('package.json', 'package-lock.json')
originals = {name: (mobile / name).read_bytes() for name in names}

def run(name, command):
    print(f'Checking {name}...', flush=True)
    result = subprocess.run(command, cwd=fixture, env=env, capture_output=True,
                            text=True, encoding='utf-8', errors='replace', timeout=600)
    report['checks'].append({'name': name, 'passed': result.returncode == 0,
                             'exit_code': result.returncode, 'output': result.stdout + result.stderr})
    if result.returncode:
        raise RuntimeError(f'{name} failed; see docs/clean-install-validation.json')

try:
    for name, content in originals.items():
        (fixture / name).write_bytes(content)
    run('Isolated locked install (lifecycle scripts disabled)', [npm, 'ci', '--ignore-scripts',
        '--no-audit', '--no-fund', '--fetch-retries=0', '--fetch-timeout=30000'])
    # npm ls fails for invalid, missing or extraneous dependencies.
    run('Installed dependency tree', [npm, 'ls', '--all', '--omit=optional'])
    for name, content in originals.items():
        if (mobile / name).read_bytes() != content or (fixture / name).read_bytes() != content:
            raise RuntimeError('Manifest or lockfile changed during the check')
    report['manifest_sha256'] = {name: hashlib.sha256(content).hexdigest() for name, content in originals.items()}
    report['passed'] = True
except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
    report['error'] = str(error)
finally:
    # Cleanup is confined to this generated folder. Never delete live node_modules.
    if fixture.parent != base or not fixture.name.startswith('clean-install-') or fixture.is_symlink():
        report['passed'] = False
        report['cleanup_error'] = 'Refusing cleanup outside the generated fixture'
    else:
        try:
            shutil.rmtree(fixture)
        except OSError as error:
            report['passed'] = False
            report['cleanup_error'] = str(error)
    destination = root / 'docs/clean-install-validation.json'
    destination.write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(f'Isolated locked install: {"PASS" if report["passed"] else "FAIL"}. Report: {destination}', flush=True)
sys.exit(0 if report['passed'] else 1)
