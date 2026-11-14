"""Build a hash-verified source copy outside OneDrive without changing live dependencies."""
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
parser = argparse.ArgumentParser()
parser.add_argument('--node', required=True)
args = parser.parse_args()
env = os.environ.copy()
env['PATH'] = str(Path(args.node).parent) + os.pathsep + env.get('PATH', '')
env['CI'] = '1'
env['EXPO_NO_TELEMETRY'] = '1'
base = Path(tempfile.gettempdir()).resolve()
fixture = Path(tempfile.mkdtemp(prefix='hypertrophyiq-build-', dir=base)).resolve()
report = {'checked_at': datetime.now(timezone.utc).isoformat(), 'passed': False,
          'live_dependencies_modified': False, 'release_approved': False, 'checks': [], 'source_files': [],
          'export_files': []}
files = [p for folder in ['app', 'src', 'assets', 'scripts'] for p in (mobile/folder).rglob('*') if p.is_file()]
files += [mobile/name for name in ['package.json', 'package-lock.json', 'app.json', 'app.config.js', 'eas.json', 'tsconfig.json', 'metro.config.js']]

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def run(name, command):
    print(f'Checking {name}...', flush=True)
    result = subprocess.run(command, cwd=fixture, env=env, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=600)
    report['checks'].append({'name': name, 'passed': result.returncode == 0, 'output': result.stdout + result.stderr})
    print(f'{name}: {"PASS" if result.returncode == 0 else "FAIL"}', flush=True)
    return result.returncode == 0

try:
    for source in files:
        rel = source.relative_to(mobile)
        dest = fixture/rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, dest)
        if digest(source) != digest(dest):
            raise RuntimeError('Source copy mismatch: ' + str(rel))
        report['source_files'].append({'path': rel.as_posix(), 'sha256': digest(source)})
    report['checks'].append({'name': 'Exact source copy', 'passed': True})
    npm = shutil.which('npm.cmd', path=env['PATH']) or shutil.which('npm', path=env['PATH'])
    if not npm:
        raise RuntimeError('npm not found')
    if run('Isolated locked install', [npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund']):
        if run('Isolated web/iOS/Android exports', [args.node, 'node_modules/expo/bin/cli', 'export', '--platform', 'all', '--output-dir', 'dist']):
            unchanged = all(digest(mobile/row['path']) == row['sha256'] for row in report['source_files'])
            report['checks'].append({'name': 'Live source unchanged during build', 'passed': unchanged})
            if unchanged:
                # Replace only this tool's generated output, so stale bundles cannot survive.
                output_parent = (mobile/'.expo').resolve()
                output = mobile/'.expo/pipeline-build'
                if output.is_symlink() or output.resolve().parent != output_parent:
                    raise RuntimeError('Refusing to replace export outside the generated build directory')
                output_parent.mkdir(parents=True, exist_ok=True)
                if output.exists():
                    shutil.rmtree(output)
                shutil.copytree(fixture/'dist', output)
                report['export_files'] = [
                    {'path': p.relative_to(fixture/'dist').as_posix(), 'sha256': digest(p)}
                    for p in sorted((fixture/'dist').rglob('*')) if p.is_file()
                ]
                matches = all(digest(output/row['path']) == row['sha256'] for row in report['export_files'])
                actual_paths = {p.relative_to(output).as_posix() for p in output.rglob('*') if p.is_file()}
                matches = matches and actual_paths == {row['path'] for row in report['export_files']}
                report['checks'].append({'name': 'Exact exported files and hashes', 'passed': matches})
                report['passed'] = matches
except Exception as error:
    report['checks'].append({'name': 'Isolated validation', 'passed': False, 'error': str(error)})
finally:
    destination = root/'docs/isolated-bundle-validation.json'
    destination.write_text(json.dumps(report, indent=2), encoding='utf-8')
    if fixture.parent != base or not fixture.name.startswith('hypertrophyiq-build-') or fixture.is_symlink():
        raise RuntimeError('Refusing cleanup outside generated temporary build')
    shutil.rmtree(fixture)
    print(f'Report: {destination}', flush=True)
sys.exit(0 if report['passed'] else 1)
