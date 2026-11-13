const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');

const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name).exports;
  const module = { exports: {} }; cache.set(name, module);
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', name + '.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, Date, Set,
    require: dependency => load(dependency.replace('./', '')) });
  return module.exports;
}
const model = load('exercise-progress-model');
if (process.argv.includes('--timezone-case')) {
  console.log(JSON.stringify([model.progressRange('2026-11-01', 28), model.progressRange('2024-03-01', 28)]));
  process.exit(0);
}
const plain = value => JSON.parse(JSON.stringify(value));
assert.deepEqual(plain(model.progressRange('2026-10-31', 28)), { startDay: '2026-10-04', endDay: '2026-10-31', days: 28 });
assert.equal(model.progressRange('2026-10-31', 84).startDay, '2026-08-09');
for (const timezone of ['UTC', 'America/Chicago', 'Pacific/Auckland']) {
  const result = spawnSync(process.execPath, [__filename, '--timezone-case'], { env: { ...process.env, TZ: timezone }, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [
    { startDay: '2026-10-05', endDay: '2026-11-01', days: 28 },
    { startDay: '2024-02-03', endDay: '2024-03-01', days: 28 },
  ], 'Calendar windows must not shift with DST or process timezone');
}
assert.throws(() => model.summarizeExerciseProgress('Row', '2026-10-31', 28, Array(model.MAX_PROGRESS_SETS + 1)));
for (const row of [null, { workoutId: 'x', day: '2026-10-00', position: 1, reps: 1, loadGrams: null },
  { workoutId: 'x', day: '2026-10-10', position: 1, reps: 0, loadGrams: null }]) {
  assert.throws(() => model.summarizeExerciseProgress('Row', '2026-10-31', 28, [row]));
}

const base = path.resolve(__dirname, '../.expo'); fs.mkdirSync(base, { recursive: true });
const folder = fs.mkdtempSync(path.join(base, 'exercise-progress-'));
try {
  for (const platform of ['web', 'native-sqlite']) {
    const file = path.join(folder, 'progress.db');
    const a = loadAdapter(platform, platform === 'web' ? ':memory:' : file);
    let fault;
    try {
      const w = a.api;
      const record = (day, name, sets = [{ position: 1, reps: 8, loadGrams: 20000 }]) => {
        const id = w.startWorkout(day); const exercise = w.addExercise(id, name);
        for (const set of sets) w.saveSet(id, exercise.id, set);
        w.finishWorkout(id); return { id, exercise };
      };
      const empty = w.exerciseProgress('Bench press', '2026-10-31', 28);
      assert.equal(empty.totals.sets, 0); assert.equal(empty.totals.highestLoadGrams, null);
      assert.equal(empty.totals.recordedVolumeGrams, null); assert.equal(empty.weeks.length, 4);
      record('2026-08-08', 'Bench press'); // Outside both ranges.
      record('2026-10-03', 'Bench press'); // Only the 84-day range.
      const first = record('2026-10-04', 'Bench press', [
        { position: 1, reps: 5, loadGrams: 0 }, { position: 2, reps: 8, loadGrams: null }, { position: 3, reps: 6, loadGrams: 20000 },
      ]);
      const duplicate = w.addExercise(first.id, 'Bench press');
      w.saveSet(first.id, duplicate.id, { position: 1, reps: 4, loadGrams: 10000 });
      record('2026-10-11', 'Bench press', [{ position: 1, reps: 5, loadGrams: 30000 }]);
      const last = record('2026-10-31', 'Bench press', [{ position: 1, reps: 2, loadGrams: 50000 }]);
      record('2026-11-01', 'Bench press', [{ position: 1, reps: 1, loadGrams: 90000 }]);
      record('2026-10-20', 'bench press'); record('2026-10-20', 'Paused bench press');
      record('2026-10-20', 'Missing load', [{ position: 1, reps: 5, loadGrams: null }]);
      record('2026-10-20', 'Explicit zero', [{ position: 1, reps: 5, loadGrams: 0 }]);
      for (let day = 1; day <= 14; day++) record('2026-10-' + String(day).padStart(2, '0'), 'Many entries');
      const draft = w.startWorkout('2026-10-30');
      const pending = w.addExercise(draft, 'Bench press');
      w.saveSet(draft, pending.id, { position: 1, reps: 99, loadGrams: 1000000 });
      const snapshot = () => { const { exportedAt, ...stored } = w.exportWorkouts(); return JSON.stringify(stored); };
      const before = snapshot();
      const stats = w.exerciseProgress('  Bench press ', '2026-10-31', 28);
      assert.deepEqual(plain(stats.totals), { workouts: 3, sets: 6, totalReps: 30, recordedLoadSets: 5,
        highestLoadGrams: 50000, recordedVolumeGrams: 410000 });
      assert.deepEqual(plain(stats.weeks.map(week => week.sets)), [4, 1, 0, 1]);
      assert.equal(stats.weeks[0].workouts, 1, 'Duplicate exercise occurrences count one workout');
      assert.equal(w.exerciseProgress('Bench press', '2026-10-31', 84).totals.workouts, 4);
      assert.equal(w.exerciseProgress('Bench press', '2026-10-10', 28).totals.workouts, 2, 'Past selected dates exclude later sessions');
      assert.equal(w.exerciseProgress('bench press', '2026-10-31').totals.sets, 1);
      assert.equal(w.exerciseProgress('Bench', '2026-10-31').totals.sets, 0);
      assert.equal(w.exerciseProgress("' OR 1=1 --", '2026-10-31').totals.sets, 0);
      const missing = w.exerciseProgress('Missing load', '2026-10-31').totals;
      assert.equal(missing.recordedVolumeGrams, null); assert.equal(missing.highestLoadGrams, null); assert.equal(missing.recordedLoadSets, 0);
      const zero = w.exerciseProgress('Explicit zero', '2026-10-31').totals;
      assert.equal(zero.recordedVolumeGrams, 0); assert.equal(zero.highestLoadGrams, 0); assert.equal(zero.recordedLoadSets, 1);
      assert.equal(w.exerciseHistory('Many entries').length, 10);
      assert.equal(w.exerciseProgress('Many entries', '2026-10-14').totals.sets, 14, 'Summaries must not inherit the ten-entry display cap');
      for (const [name, day, days] of [[null, '2026-10-31', 28], ['', '2026-10-31', 28], ['x', '2026-02-31', 28],
        ['x', '2099-01-01', 28], ['x', '2026-10-31', '28'], ['x', '2026-10-31', 7], ['x', null, 28]]) {
        assert.throws(() => w.exerciseProgress(name, day, days));
      }
      assert.equal(snapshot(), before, 'Progress reads and invalid queries cannot change records');
      stats.totals.sets = 999; assert.equal(w.exerciseProgress('Bench press', '2026-10-31').totals.sets, 6);
      w.saveSet(last.id, last.exercise.id, { position: 1, reps: 3, loadGrams: 60000 });
      assert.equal(w.exerciseProgress('Bench press', '2026-10-31').totals.recordedVolumeGrams, 490000);
      w.renameExercise(last.id, last.exercise.id, 'Renamed');
      assert.equal(w.exerciseProgress('Bench press', '2026-10-31').totals.sets, 5);
      w.changeWorkoutDay(last.id, '2026-09-01');
      assert.equal(w.exerciseProgress('Renamed', '2026-10-31').totals.sets, 0);
      if (platform === 'web') {
        const key = 'hypertrophyiq.preview.workouts.v1'; const valid = a.store.get(key);
        a.store.set(key, '{damaged'); assert.throws(() => w.exerciseProgress('Bench press', '2026-10-31'));
        assert.equal(a.store.get(key), '{damaged'); a.store.set(key, valid);
      } else {
        fault = new DatabaseSync(file);
        fault.prepare('UPDATE set_logs SET reps=1.5 WHERE exercise_id=? AND position=1').run(first.exercise.id);
        assert.throws(() => w.exerciseProgress('Bench press', '2026-10-31'));
        assert.equal(fault.prepare('SELECT reps FROM set_logs WHERE exercise_id=? AND position=1').get(first.exercise.id).reps, 1.5);
        fault.prepare('UPDATE set_logs SET reps=5 WHERE exercise_id=? AND position=1').run(first.exercise.id);
        fault.close(); fault = undefined;
      }
      assert.equal(w.exerciseProgress('Bench press', '2026-10-31').totals.sets, 5, 'Retry after repaired disposable storage recovers');
      w.discardDraft(draft);
      record('2026-10-20', 'Large totals', [
        { position: 1, reps: Number.MAX_SAFE_INTEGER, loadGrams: 2 }, { position: 2, reps: 1, loadGrams: 0 },
      ]);
      const large = w.exerciseProgress('Large totals', '2026-10-31').totals;
      assert.equal(large.totalReps, null); assert.equal(large.recordedVolumeGrams, null); assert.equal(large.highestLoadGrams, 2);
      w.deleteAllWorkouts(); assert.equal(w.exerciseProgress('Bench press', '2026-10-31').totals.sets, 0);
      console.log(platform + ': progress ranges, exact names, all entries, missing/zero coverage, volume, overflow, corrections and read-only preservation passed');
    } finally { fault?.close(); a.close(); }
  }
} finally {
  const target = path.resolve(folder); assert.equal(path.dirname(target), base); assert.ok(path.basename(target).startsWith('exercise-progress-'));
  fs.rmSync(target, { recursive: true, force: true });
}
console.log('Progress model: DST/timezone/leap-day windows, malformed rows and bounded reads passed.');
