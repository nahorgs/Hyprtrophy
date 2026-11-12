const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve, sep } = require('node:path');
const { loadAdapter } = require('./check-data.cjs');

const folder = mkdtempSync(join(tmpdir(), 'hypertrophyiq-routines-'));
try {
  for (const platform of ['web', 'native-sqlite']) {
    const file = join(folder, 'routines.db');
    let adapter = loadAdapter(platform, platform === 'web' ? ':memory:' : file);
    const { api: w, store } = adapter;
    const source = w.startWorkout('2026-10-15');
    const exercise = w.addExercise(source, 'Bench press');
    w.saveSet(source, exercise.id, { position: 1, reps: 8, loadGrams: 40000 });
    assert.throws(() => w.saveRoutineFromWorkout(source, 'Unfinished'));
    w.finishWorkout(source);
    const before = JSON.stringify(w.readWorkout(source));
    assert.throws(() => w.saveRoutineFromWorkout(source, ' '));
    assert.throws(() => w.saveRoutineFromWorkout(source, 'A', 'missing'));
    const routine = w.saveRoutineFromWorkout(source, 'Upper body');
    assert.equal(routine.version, 1);
    assert.equal(routine.exercises[0], 'Bench press');
    assert.equal(JSON.stringify(w.readWorkout(source)), before);
    assert.throws(() => w.startRoutineWorkout('missing', '2026-10-16'));
    assert.equal(w.activeWorkout(), null);

    // A failure part-way through starting must not leave a partial draft.
    let fault;
    let originalSet;
    if (platform === 'web') {
      originalSet = store.set;
      store.set = function (key, value) {
        if (key === 'hypertrophyiq.preview.workouts.v1') throw new Error('Simulated storage full');
        return originalSet.call(this, key, value);
      };
    } else {
      fault = new DatabaseSync(file);
      fault.exec("CREATE TRIGGER failed_routine BEFORE INSERT ON session_exercises BEGIN SELECT RAISE(ABORT,'simulated disk error'); END;");
    }
    assert.throws(() => w.startRoutineWorkout(routine.id, '2026-10-16'));
    assert.equal(w.activeWorkout(), null);
    assert.equal(JSON.stringify(w.readWorkout(source)), before);
    if (platform === 'web') store.set = originalSet;
    else { fault.exec('DROP TRIGGER failed_routine'); fault.close(); }

    const draft = w.startRoutineWorkout(routine.id, '2026-10-16');
    assert.equal(w.startRoutineWorkout(routine.id, '2026-10-16'), draft);
    assert.equal(w.exportWorkouts().sessions.length, 2);
    const session = w.readWorkout(draft);
    assert.equal(w.previousExercise(draft, 'Bench press').sets[0].loadGrams, 40000);
    assert.equal(w.previousExercise(draft, 'Different movement'), null);
    assert.equal(w.previousExercise(source, 'Bench press'), null, 'Do not include the current workout');
    assert.notEqual(session.exercises[0].id, exercise.id);
    assert.equal(session.exercises[0].sets.length, 0, 'Logged performance must never be copied');
    assert.equal(session.template.name, 'Upper body');
    assert.equal(session.template.version, 1);
    w.renameExercise(source, exercise.id, 'Paused bench press');
    const updated = w.saveRoutineFromWorkout(source, 'Upper body revised', routine.id);
    assert.equal(updated.version, 2);
    assert.equal(w.readWorkout(draft).exercises[0].name, 'Bench press');
    assert.equal(w.readWorkout(draft).template.name, 'Upper body');
    assert.equal(w.readWorkout(draft).template.version, 1);
    const draftExercise = session.exercises[0].id;
    w.saveSet(draft, draftExercise, { position: 1, reps: 5, loadGrams: null });
    w.finishWorkout(draft);
    assert.equal(w.previousExercise(source, 'Bench press'), null, 'Later workout dates must not appear as earlier performance');
    const saved = JSON.stringify(w.readWorkout(draft));
    w.deleteRoutine(routine.id);
    assert.equal(w.readRoutines().length, 0);
    assert.equal(JSON.stringify(w.readWorkout(draft)), saved);
    const retained = w.saveRoutineFromWorkout(source, 'Retained routine');
    const exported = w.exportWorkouts();
    assert.equal(exported.schemaVersion, 2);
    assert.equal(exported.routines[0].id, retained.id);
    assert.equal(exported.sessions.find(item => item.id === draft).template.version, 1);

    if (platform === 'web') {
      const key = 'hypertrophyiq.preview.routines.v1';
      const valid = store.get(key);
      for (const payload of ['{broken', 'null', '[{}]', JSON.stringify([{ ...retained, version: 0 }]),
        JSON.stringify([{ ...retained, exercises: [''] }]), JSON.stringify([retained, retained]),
        JSON.stringify([{ ...retained, unknown: true }])]) {
        store.set(key, payload);
        assert.throws(() => w.readRoutines());
        assert.throws(() => w.exportWorkouts());
        assert.equal(store.get(key), payload);
        assert.equal(JSON.stringify(w.readWorkout(draft)), saved);
      }
      store.set(key, valid);
    } else {
      adapter.close();
      adapter = loadAdapter(platform, file);
      assert.equal(adapter.api.readRoutines()[0].id, retained.id);
      assert.equal(JSON.stringify(adapter.api.readWorkout(draft)), saved);
      const db = new DatabaseSync(file);
      const valid = db.prepare('SELECT payload FROM workout_routines WHERE id=?').get(retained.id).payload;
      db.prepare('UPDATE workout_routines SET payload=? WHERE id=?').run('{broken', retained.id);
      assert.throws(() => adapter.api.readRoutines());
      assert.throws(() => adapter.api.exportWorkouts());
      assert.equal(db.prepare('SELECT payload FROM workout_routines WHERE id=?').get(retained.id).payload, '{broken');
      assert.equal(JSON.stringify(adapter.api.readWorkout(draft)), saved);
      db.prepare('UPDATE workout_routines SET payload=? WHERE id=?').run(valid, retained.id);
      db.close();
    }
    adapter.api.deleteAllWorkouts();
    assert.equal(adapter.api.exportWorkouts().sessions.length, 0);
    assert.equal(adapter.api.readRoutines().length, 1, 'Workout-only deletion must preserve routines');
    adapter.close();
    console.log(platform + ': routine snapshots, versions, repeat starts, failure rollback, export and preservation passed');
  }
} finally {
  const target = resolve(folder);
  assert.ok(target.startsWith(resolve(tmpdir()) + sep) && target.includes('hypertrophyiq-routines-'));
  rmSync(target, { recursive: true, force: true });
}
