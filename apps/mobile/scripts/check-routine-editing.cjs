// Real storage adapters and disposable disk databases; never application storage.
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const { loadAdapter } = require('./check-data.cjs');

const base = path.resolve(__dirname, '../.expo');
fs.mkdirSync(base, { recursive: true });
const folder = fs.mkdtempSync(path.join(base, 'routine-edits-'));
try {
  for (const platform of ['web', 'native-sqlite']) {
    const file = path.join(folder, 'edits.db');
    let adapter = loadAdapter(platform, platform === 'web' ? ':memory:' : file);
    let fault;
    try {
      const w = adapter.api;
      const source = w.startWorkout('2026-10-15');
      const bench = w.addExercise(source, 'Bench press');
      w.addExercise(source, 'Dumbbell row');
      w.saveSet(source, bench.id, { position: 1, reps: 8, loadGrams: 0, rir: 0 });
      w.finishWorkout(source);
      const routine = w.saveRoutineFromWorkout(source, 'Upper body');
      const other = w.saveRoutineFromWorkout(source, 'Separate routine');
      const draft = w.startRoutineWorkout(routine.id, '2026-10-16');
      const history = JSON.stringify([w.readWorkout(source), w.readWorkout(draft)]);
      const originalRoutines = JSON.stringify(w.readRoutines());
      const invalid = [null, [], {}, { name: ' ', exercises: ['Row'] }, { name: 'x'.repeat(61), exercises: ['Row'] },
        { name: 'Name\n', exercises: ['Row'] }, { name: 'Name', exercises: [] }, { name: 'Name', exercises: [' '] },
        { name: 'Name', exercises: [42] }, { name: 'Name', exercises: Array(2) },
        { name: 'Name', exercises: ['Row\u0000'] }, { name: 'Name', exercises: Array(101).fill('Row') },
        { name: 'Name', exercises: ['Row'], version: 999 }, { name: 'Name', exercises: ['Row'], id: other.id }];
      for (const input of invalid) {
        assert.throws(() => w.updateRoutine(routine.id, 1, input));
        assert.equal(JSON.stringify(w.readRoutines()), originalRoutines);
        assert.equal(JSON.stringify([w.readWorkout(source), w.readWorkout(draft)]), history);
      }
      for (const version of [null, '1', 0, -1, NaN, Infinity, 2]) {
        assert.throws(() => w.updateRoutine(routine.id, version, { name: 'Changed', exercises: ['Row'] }));
        assert.equal(JSON.stringify(w.readRoutines()), originalRoutines);
      }
      assert.throws(() => w.updateRoutine('missing', 1, { name: 'Changed', exercises: ['Row'] }));
      const input = { name: ' Upper body revised ', exercises: [' Lat pulldown ', 'Paused bench press', 'Lat pulldown'] };
      const inputBefore = JSON.stringify(input);
      let originalSet;
      if (platform === 'web') {
        originalSet = adapter.store.set;
        adapter.store.set = function (key, value) {
          if (key === 'hypertrophyiq.preview.routines.v1') throw new Error('Disposable quota failure');
          return originalSet.call(this, key, value);
        };
      } else {
        fault = new DatabaseSync(file);
        fault.exec("CREATE TRIGGER failed_edit BEFORE UPDATE ON workout_routines BEGIN SELECT RAISE(ABORT,'disposable write failure'); END;");
      }
      assert.throws(() => w.updateRoutine(routine.id, 1, input));
      assert.equal(JSON.stringify(w.readRoutines()), originalRoutines, 'Failed edit must keep all routine records');
      assert.equal(JSON.stringify([w.readWorkout(source), w.readWorkout(draft)]), history);
      // A no-op does not need a write or increment the revision, even during a fault.
      assert.equal(w.updateRoutine(routine.id, 1, { name: routine.name, exercises: routine.exercises }).version, 1);
      if (platform === 'web') adapter.store.set = originalSet;
      else { fault.exec('DROP TRIGGER failed_edit'); fault.close(); fault = undefined; }
      const revised = w.updateRoutine(routine.id, 1, input);
      assert.equal(revised.id, routine.id); assert.equal(revised.version, 2);
      assert.equal(revised.name, 'Upper body revised');
      assert.deepEqual(Array.from(revised.exercises), ['Lat pulldown', 'Paused bench press', 'Lat pulldown']);
      assert.equal(JSON.stringify(input), inputBefore, 'Input must not be mutated');
      assert.equal(JSON.stringify([w.readWorkout(source), w.readWorkout(draft)]), history);
      assert.equal(JSON.stringify(w.readRoutines().find(item => item.id === other.id)), JSON.stringify(other));
      const saved = JSON.stringify(w.readRoutines());
      assert.throws(() => w.updateRoutine(routine.id, 1, { name: 'Stale editor', exercises: ['Old row'] }),
        error => error.kind === 'conflict');
      assert.equal(JSON.stringify(w.readRoutines()), saved);
      assert.equal(w.updateRoutine(routine.id, 2, { name: revised.name, exercises: revised.exercises }).version, 2);
      // Existing draft retains v1; only a newly started session receives v2.
      const old = w.readWorkout(draft);
      w.saveSet(draft, old.exercises[0].id, { position: 1, reps: 5, loadGrams: null }); w.finishWorkout(draft);
      const newId = w.startRoutineWorkout(routine.id, '2026-10-17');
      const next = w.readWorkout(newId);
      assert.equal(next.template.version, 2); assert.equal(next.template.name, revised.name);
      assert.deepEqual(Array.from(next.exercises, exercise => exercise.name), Array.from(revised.exercises));
      assert.ok(next.exercises.every(exercise => exercise.sets.length === 0));
      assert.equal(w.readWorkout(draft).template.version, 1);
      const json = JSON.stringify(w.exportWorkouts());
      assert.equal(JSON.parse(json).routines.find(item => item.id === routine.id).version, 2);
      const records = JSON.stringify([w.readRoutines(), w.readWorkout(source), w.readWorkout(draft), w.readWorkout(newId)]);
      if (platform === 'web') {
        const persisted = new Map(adapter.store);
        adapter.close(); adapter = loadAdapter(platform);
        for (const [key, value] of persisted) adapter.store.set(key, value);
      } else { adapter.close(); adapter = loadAdapter(platform, file); }
      assert.equal(JSON.stringify([adapter.api.readRoutines(), adapter.api.readWorkout(source),
        adapter.api.readWorkout(draft), adapter.api.readWorkout(newId)]), records);
      adapter.api.deleteRoutine(routine.id);
      assert.throws(() => adapter.api.updateRoutine(routine.id, 2, input), error => error.kind === 'conflict');
      assert.equal(adapter.api.readRoutines().length, 1, 'Deleted routines must not be recreated by stale editors');
      assert.equal(adapter.api.readWorkout(newId).template.version, 2);
      console.log(platform + ': versioned routine edits, invalid writes, failed-write retry, stale/deleted rejection, snapshots and reopen passed');
    } finally { fault?.close(); adapter.close(); }
  }
} finally {
  const target = path.resolve(folder);
  assert.equal(path.dirname(target), base);
  assert.ok(path.basename(target).startsWith('routine-edits-'));
  fs.rmSync(target, { recursive: true, force: true });
}
