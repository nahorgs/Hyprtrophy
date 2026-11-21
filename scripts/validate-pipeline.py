"""Repeatable local checks. Passing these never implies TestFlight or RAG release approval."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import os
import shutil
from datetime import datetime, timezone

root = Path(__file__).resolve().parents[1]
mobile = root / 'apps' / 'mobile'
parser = argparse.ArgumentParser()
parser.add_argument('--node', default='node')
parser.add_argument('--bundles', action='store_true', help='Also compile web/iOS/Android bundles')
parser.add_argument('--security', action='store_true', help='Also query live npm advisories; blocks for high/critical findings')
parser.add_argument('--clean-install', action='store_true', help='Verify the lockfile in a disposable folder; lifecycle scripts disabled')
parser.add_argument('--isolated-bundles', action='store_true', help='Build a hash-verified locked copy outside the synchronized workspace')
args = parser.parse_args()
checks = [
    ('TypeScript', [args.node, 'node_modules/typescript/bin/tsc', '--noEmit'], mobile),
    ('Workout adapters', [args.node, 'scripts/check-data.cjs'], mobile),
    ('Device data erase and rollback', [args.node, 'scripts/check-device-data.cjs'], mobile),
    ('Apple Health import boundaries', [args.node, 'scripts/check-apple-health.cjs'], mobile),
    ('Apple Watch target configuration', [args.node, 'scripts/check-watch-target.cjs'], mobile),
    ('Workout editor navigation and failure recovery', [args.node, 'scripts/check-workout-editor.cjs'], mobile),
    ('Routine snapshots and atomic start', [args.node, 'scripts/check-routines.cjs'], mobile),
    ('Routine editing, conflicts and snapshot preservation', [args.node, 'scripts/check-routine-editing.cjs'], mobile),
    ('Routine editor recovery and accessible action paths', [args.node, 'scripts/check-routine-editor.cjs'], mobile),
    ('Workout export fidelity and sharing recovery', [args.node, 'scripts/check-workout-sharing.cjs'], mobile),
    ('Exercise history and record preservation', [args.node, 'scripts/check-exercise-history.cjs'], mobile),
    ('Exercise progress calculations and read-only boundaries', [args.node, 'scripts/check-exercise-progress.cjs'], mobile),
    ('Exercise progress range, unit and recovery states', [args.node, 'scripts/check-exercise-progress-ui.cjs'], mobile),
    ('Profile adapters and validation', [args.node, 'scripts/check-profile.cjs'], mobile),
    ('Application audit regressions', [args.node, 'scripts/check-audit-fixes.cjs'], mobile),
    ('Distance units and preference preservation', [args.node, 'scripts/check-distance.cjs'], mobile),
    ('Dashboard calorie targets and scroll cascade', [args.node, 'scripts/check-dashboard-refinement.cjs'], mobile),
    ('Apple and email account lifecycle and native adapter', [args.node, 'scripts/check-account.cjs'], mobile),
    ('Account deletion keep-or-erase confirmation', [args.node, 'scripts/check-account-choice.cjs'], mobile),
    ('Supabase SDK authentication boundary', [args.node, 'scripts/check-account-backend.cjs'], mobile),
    ('Account deletion authorization and Apple revocation boundary', [args.node, 'scripts/check-account-deletion.cjs'], mobile),
    ('SQLite migration and rollback', [args.node, 'scripts/check-migrations.cjs'], mobile),
    ('External navigation input guards', [args.node, 'scripts/check-navigation.cjs'], mobile),
    ('Routing and fingerprint dependency compatibility', [args.node, 'scripts/check-dependency-compatibility.cjs'], mobile),
    ('SDK dependency alignment and safe-area compatibility', [args.node, 'scripts/check-sdk-compatibility.cjs'], mobile),
    ('Store release configuration guard', [args.node, 'scripts/check-release-config.cjs'], mobile),
    ('Source credential-pattern guard', [sys.executable, '-B', 'scripts/check-source-secrets.py'], root),
    ('Pending content review and app isolation', [sys.executable, '-B', 'scripts/check-content-review.py'], root),
    ('Evidence integrity tests', [sys.executable, '-B', '-m', 'unittest', 'discover', '-s', 'research/tests', '-v'], root),
    ('Synthetic RAG smoke evaluation', [sys.executable, '-B', '-m', 'research.evaluate', '--demo'], root),
]
if args.security:
    checks.append(('Dependency advisories', [shutil.which('npm.cmd') or shutil.which('npm') or 'npm', 'audit', '--audit-level=high'], mobile))
if args.clean_install:
    checks.append(('Isolated locked dependency install', [sys.executable, '-B', 'scripts/check-clean-install.py', '--node', args.node], root))
if args.isolated_bundles:
    checks.append(('Platform bundles (isolated source copy)', [sys.executable, '-B', 'scripts/check-isolated-bundles.py', '--node', args.node], root))
elif args.bundles:
    checks.append(('Platform bundles', [args.node, 'node_modules/expo/bin/cli', 'export', '--platform', 'all', '--output-dir', '.expo/pipeline-build'], mobile))
results = []
check_env = os.environ.copy()
if args.bundles:
    # Hermes is a child executable; Windows sandbox TEMP may be unwritable to it.
    # Keep intermediate source/bytecode inside the ignored project build directory.
    build_temp = mobile / '.expo' / 'pipeline-temp'
    build_temp.mkdir(parents=True, exist_ok=True)
    for variable in ('TEMP', 'TMP', 'TMPDIR'):
        check_env[variable] = str(build_temp)
node_path = Path(args.node)
if node_path.is_absolute():
    check_env['PATH'] = str(node_path.parent) + os.pathsep + check_env.get('PATH', '')
for name, command, cwd in checks:
    print(f'Checking {name}...', flush=True)
    try:
        run = subprocess.run(command, cwd=cwd, env=check_env, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=600)
        result = {'name': name, 'passed': run.returncode == 0, 'exit_code': run.returncode, 'output': run.stdout + run.stderr}
    except (OSError, subprocess.TimeoutExpired) as error:
        result = {'name': name, 'passed': False, 'error': str(error)}
    results.append(result)
    print(f'{name}: {"PASS" if result["passed"] else "FAIL"}', flush=True)
report = {
    'checked_at': datetime.now(timezone.utc).isoformat(),
    'checks': results,
    'local_checks_passed': all(item['passed'] for item in results),
    'release_approved': False,
    'external_gates_not_verified': ['Physical iPhone offline/restart test', 'Apple signing and internal TestFlight installation', 'Apple/email Supabase provider setup, confirmation delivery and signed-device account lifecycle', 'Password recovery delivery and signed-device reset', 'Live email account deletion and Apple authorization exchange/token revocation', 'Independent scientific review', 'Frozen representative RAG release evaluation', 'External TestFlight review', 'Native assistive-technology and accessibility review', 'Storage protection and backup/restore review', 'Independent security review for remote features'],
}
destination = root / 'docs' / 'local-validation.json'
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(report, indent=2), encoding='utf-8')
print(f'Report: {destination}')
sys.exit(0 if report['local_checks_passed'] else 1)
