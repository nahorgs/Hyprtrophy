const assert = require('node:assert/strict');
const { loadAdapter } = require('./check-data.cjs');

for (const platform of ['web', 'native-sqlite']) {
  const { api: w, store, close } = loadAdapter(platform);
  const plain = value => JSON.parse(JSON.stringify(value));
  const record = (day, name, sets = [{ position: 1, reps: 8, loadGrams: 20000 }]) => {
    const id = w.startWorkout(day);
    const exercise = w.addExercise(id, name);
    for (const set of sets) w.saveSet(id, exercise.id, set);
    assert.equal(w.finishWorkout(id), true);
    return { id, exercise };
  };
  assert.deepEqual(plain(w.loggedExerciseNames()), []);
  assert.deepEqual(plain(w.exerciseHistory('Bench press')), []);
  const first = record('2026-10-15', 'Bench press', [
    { position: 3, reps: 5, loadGrams: 0, rir: 0 },
    { position: 1, reps: 8, loadGrams: null, rir: null },
  ]);
  w.addExercise(first.id, 'No sets');
  const duplicate = w.addExercise(first.id, 'Bench press');
  w.saveSet(first.id, duplicate.id, { position: 1, reps: 6, loadGrams: 23000, rir: 2 });
  record('2026-10-14', 'bench press');
  record('2026-10-13', 'Paused bench press');
  const second = record('2026-10-20', 'Bench press');
  const draft = w.startWorkout('2026-10-21');
  const unfinished = w.addExercise(draft, 'Draft only');
  w.saveSet(draft, unfinished.id, { position: 1, reps: 8, loadGrams: 50000 });
  const draftBench = w.addExercise(draft, 'Bench press');
  w.saveSet(draft, draftBench.id, { position: 1, reps: 99, loadGrams: 90000 });

  const storedRecords = () => { const { exportedAt, ...records } = w.exportWorkouts(); return JSON.stringify(records); };
  const before = storedRecords();
  assert.deepEqual(plain(w.loggedExerciseNames()), ['Bench press', 'Paused bench press', 'bench press']);
  let history = w.exerciseHistory('  Bench press  ');
  assert.equal(history.length, 3, 'Keep each recorded exercise entry, including duplicate names within a workout');
  assert.equal(history[0].workoutId, second.id, 'Order by workout day, not creation time');
  assert.equal(history[1].exerciseId, first.exercise.id, 'Preserve exercise order within the same workout');
  assert.equal(history[2].exerciseId, duplicate.id);
  assert.deepEqual(plain(history[1].sets.map(set => set.position)), [1, 3]);
  assert.equal(history[1].sets[0].loadGrams, null, 'Unknown load stays unknown');
  assert.equal(history[1].sets[1].loadGrams, 0, 'Explicit zero is a recorded load');
  assert.equal(history[1].sets[1].rir, 0, 'RIR zero must not become missing');
  assert.equal(w.exerciseHistory('bench press').length, 1, 'Exact names have distinct histories');
  assert.equal(w.exerciseHistory('Bench').length, 0, 'Substring search must not combine different exercises');
  assert.equal(w.exerciseHistory("' OR 1=1 --").length, 0, 'Names are bound data, never SQL');
  assert.equal(w.exerciseHistory('<script>alert(1)</script>').length, 0);
  for (const name of ['', ' ', 'x'.repeat(61), null, 3]) assert.throws(() => w.exerciseHistory(name));
  assert.equal(storedRecords(), before, 'History reads and rejected inputs cannot alter any saved records');
  history[0].sets[0].reps = 999;
  assert.equal(w.exerciseHistory('Bench press')[0].sets[0].reps, 8, 'Returned entries cannot mutate storage');

  w.saveSet(second.id, w.readWorkout(second.id).exercises[0].id, { position: 1, reps: 10, loadGrams: 22000 });
  assert.equal(w.exerciseHistory('Bench press')[0].sets[0].reps, 10, 'History reflects edits');
  w.changeWorkoutDay(second.id, '2026-10-12');
  assert.equal(w.exerciseHistory('Bench press')[0].workoutId, first.id, 'Date corrections reorder history');
  w.renameExercise(second.id, w.readWorkout(second.id).exercises[0].id, 'Revised bench');
  assert.equal(w.exerciseHistory('Bench press').length, 2, 'Renaming moves the entry to its actual saved name');
  assert.equal(w.exerciseHistory('Revised bench').length, 1);
  w.discardDraft(draft);
  for (let day = 1; day <= 12; day++) record('2026-09-' + String(day).padStart(2, '0'), 'Many entries');
  history = w.exerciseHistory('Many entries');
  assert.equal(history.length, 10, 'Bound rendered detail reads');
  assert.equal(history[0].day, '2026-09-12');
  assert.equal(history[9].day, '2026-09-03');

  if (platform === 'web') {
    const key = 'hypertrophyiq.preview.workouts.v1';
    const valid = store.get(key);
    for (const damaged of ['{', '[{"id":"malformed"}]']) {
      store.set(key, damaged);
      assert.throws(() => w.loggedExerciseNames());
      assert.throws(() => w.exerciseHistory('Bench press'));
      assert.equal(store.get(key), damaged, 'A read failure must not reset corrupted records');
    }
    store.set(key, valid);
    assert.equal(w.exerciseHistory('Bench press').length, 2, 'Retry after storage recovery returns records');
  }
  w.deleteAllWorkouts();
  assert.deepEqual(plain(w.loggedExerciseNames()), []);
  assert.deepEqual(plain(w.exerciseHistory('Bench press')), [], 'Deleted records must not survive in a history cache');
  close();
  console.log(platform + ': exercise history, exact-name identity, missing values, bounds, edits, and preservation passed');
}
