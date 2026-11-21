// Runs the real web and native storage code against disposable, in-memory stores.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { randomUUID } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');

function loadAdapter(platform, databasePath = ':memory:', options = {}) {
  const cache = new Map();
  const store = options.store ?? new Map();
  const db = new DatabaseSync(databasePath);
  const sqlite = {
    execSync: sql => db.exec(sql),
    runSync: (sql, ...params) => db.prepare(sql).run(...params),
    getFirstSync: (sql, ...params) => db.prepare(sql).get(...params) ?? null,
    getAllSync: (sql, ...params) => db.prepare(sql).all(...params),
    withTransactionSync: action => {
      db.exec('BEGIN');
      try { action(); db.exec('COMMIT'); } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    closeSync: () => db.close(),
  };
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} };
    cache.set(file, module);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    vm.runInNewContext(code, {
      module, exports: module.exports, Date, console, URL,
      window: { crypto: { randomUUID }, localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) } },
      require: name => name === 'expo-sqlite' ? { openDatabaseSync: () => sqlite } :
        name === './browser-write-access' && options.writeAccess ? options.writeAccess : load(path.resolve(path.dirname(file), name + '.ts')),
    }, { filename: file });
    return module.exports;
  }
  return { api: load(path.resolve(__dirname, '../src/workouts' + (platform === 'web' ? '.web' : '') + '.ts')), store, close: () => db.close() };
}

module.exports = { loadAdapter };

if (require.main === module) for (const platform of ['web', 'native-sqlite']) {
  const { api: w, store, close } = loadAdapter(platform);
  assert.equal(w.activeWorkout(), null);
  const id = w.startWorkout('2026-10-15');
  assert.equal(w.startWorkout('2026-10-16'), id, 'Only one draft can exist');
  assert.equal(w.finishWorkout(id), false, 'Empty workouts cannot finish');
  assert.throws(() => w.addExercise(id, '  '));
  const exercise = w.addExercise(id, ' Bench press ');
  w.renameExercise(id, exercise.id, 'Paused bench press');
  assert.throws(() => w.renameExercise('wrong-session', exercise.id, 'Wrong'));
  assert.throws(() => w.renameExercise(id, exercise.id, '  '));
  const extra = w.addExercise(id, 'Accidental exercise');
  assert.equal(w.removeEmptyExercise('wrong-session', extra.id), false);
  assert.equal(w.removeEmptyExercise(id, extra.id), true);
  w.saveSet(id, exercise.id, { position: 1, reps: 8, loadGrams: 45359 });
  assert.equal(w.removeEmptyExercise(id, exercise.id), false, 'Saved sets are protected');
  assert.equal(w.finishWorkout(id), true);
  assert.equal(w.deleteSet(id, exercise.id, 1), false, 'Completed workout retains its last set');
  w.saveSet(id, exercise.id, { position: 1, reps: 10, loadGrams: 45359 });
  w.saveSet(id, exercise.id, { position: 2, reps: 6, loadGrams: null });
  assert.equal(w.deleteSet(id, exercise.id, 2), true);
  w.changeWorkoutDay(id, '2026-10-14');
  assert.equal(w.completedWorkouts('2026-10-15').length, 0);
  assert.equal(w.completedWorkouts('2026-10-14')[0].setCount, 1);
  assert.equal(w.readWorkout(id).exercises[0].name, 'Paused bench press');
  assert.equal(w.readWorkout(id).exercises[0].sets[0].reps, 10);
  assert.throws(() => w.changeWorkoutDay(id, '9999-01-01'));
  assert.throws(() => w.startWorkout('2026-02-30'));
  w.saveMacros('2026-10-15', { proteinGrams: 120, carbGrams: 180, fatGrams: 55 });
  assert.equal(w.readMacros('2026-10-15').proteinGrams, 120);
  assert.equal(w.readMacros('2026-10-16'), undefined);
  assert.equal(w.readActivity('2026-10-15'), undefined);
  assert.equal(w.readHealthActivity('11111111-1111-1111-1111-111111111111', '2026-10-15'), undefined);
  if (platform === 'web') assert.throws(() => w.saveHealthActivity({ ownerId: '11111111-1111-1111-1111-111111111111', day: '2026-10-15', readings: { steps: 100 }, importedAt: '2026-10-15T12:00:00Z' }));
  else {
    const health = { ownerId: '11111111-1111-1111-1111-111111111111', day: '2026-10-15', readings: { steps: 100, activeCalories: 30 },
      watch: { heartRateBpm: 107, oxygenPercent: 98 },
      details: { heartRateBpm: { observedAt: '2026-10-15T11:00:00Z', sourceName: 'Apple Watch' } },
      importedAt: '2026-10-15T12:00:00Z' };
    w.saveHealthActivity(health);
    assert.equal(w.readHealthActivity(health.ownerId, health.day).readings.steps, 100);
    assert.equal(w.readHealthActivity(health.ownerId, health.day).watch.oxygenPercent, 98);
    assert.equal(w.readHealthActivity(health.ownerId, health.day).details.heartRateBpm.sourceName, 'Apple Watch');
    assert.equal(w.readRecentHealthActivity(health.ownerId, health.day)[0].watch.heartRateBpm, 107);
    assert.equal(w.readHealthImportStatus(health.ownerId).days, 1);
    assert.equal(w.readHealthImportStatus(health.ownerId).lastCheckedAt, health.importedAt);
    assert.throws(() => w.readRecentHealthActivity(health.ownerId, health.day, 91));
    assert.equal(w.readRecentHealthActivity('22222222-2222-2222-2222-222222222222', health.day).length, 0);
    assert.equal(w.readHealthActivity('22222222-2222-2222-2222-222222222222', health.day), undefined, 'Health data is owner scoped');
    for (const bad of [{ ...health, readings: { steps: -1 } }, { ...health, readings: {}, watch: {} },
      { ...health, watch: { oxygenPercent: 150 } }, { ...health, ownerId: 'bad' }]) {
      assert.throws(() => w.saveHealthActivity(bad));
      assert.equal(w.readHealthActivity(health.ownerId, health.day).readings.steps, 100, 'Invalid import preserves prior snapshot');
    }
    w.saveHealthActivity({ ...health, readings: { steps: 200 } });
    assert.equal(w.readHealthActivity(health.ownerId, health.day).readings.steps, 200, 'Retry replaces only this account and day');
    const otherOwner = '22222222-2222-2222-2222-222222222222';
    w.saveHealthActivity({ ...health, ownerId: otherOwner });
    w.deleteHealthImports(health.ownerId);
    assert.equal(w.readHealthActivity(health.ownerId, health.day), undefined, 'Remove imports clears only this owner');
    assert.equal(w.readHealthActivity(otherOwner, health.day).readings.steps, 100, 'Other account keeps its import');
    w.saveHealthActivity(health);
  }
  w.saveActivity('2026-10-15', { steps: 0, distanceMeters: 1609.344, activeCalories: 270, workoutMinutes: 40 });
  assert.equal(w.readActivity('2026-10-15').distanceMeters, 1609.344);
  assert.equal(w.readActivity('2026-10-16'), undefined, 'Activity is scoped to its day');
  const savedActivity = JSON.stringify(w.readActivity('2026-10-15'));
  for (const bad of [{}, { steps: -1 }, { steps: 1.5 }, { steps: Infinity }, { steps: '4000' }, { source: 'Apple Health' }]) {
    assert.throws(() => w.saveActivity('2026-10-15', bad));
    assert.equal(JSON.stringify(w.readActivity('2026-10-15')), savedActivity, 'Invalid activity cannot overwrite saved readings');
  }
  assert.throws(() => w.saveActivity('2026-02-30', { steps: 5 }));
  assert.throws(() => w.deleteActivity('9999-01-01'));
  assert.equal(JSON.stringify(w.readActivity('2026-10-15')), savedActivity);
  w.deleteActivity('2026-10-15');
  assert.equal(w.readActivity('2026-10-15'), undefined);
  if (platform === 'web') {
    const key = 'hypertrophyiq.preview.activity.2026-10-15';
    store.set(key, '{bad-json');
    assert.throws(() => w.readActivity('2026-10-15'));
    assert.equal(store.get(key), '{bad-json', 'Corrupt activity is left untouched');
    store.delete(key);
  }
  w.saveGoals({ steps: 9000, activeCalories: 600 });
  assert.equal(w.readGoals().steps, 9000);
  assert.equal(w.readGoals().workoutMinutes, undefined, 'Older goals do not acquire an invented training target');
  w.saveGoals({ ...w.readGoals(), workoutMinutes: 45 });
  assert.equal(w.readGoals().workoutMinutes, 45);
  assert.equal(w.readGoals().activeCalories, 600, 'Adding training time preserves other supplied goals');
  w.saveGoals({ ...w.readGoals(), workoutMinutes: 30.5 });
  assert.equal(w.readGoals().workoutMinutes, 30.5, 'Fractional minutes remain valid');
  assert.ok(w.parseSet('0', '100').error);
  assert.ok(w.parseSet('8', '-1').error);
  assert.equal(w.parseSet('8', '').value.loadGrams, null);
  assert.equal(w.parseSet('8', '20', 'kg', '2').value.loadGrams, 20000);
  assert.equal(w.parseSet('8', '20', 'kg', '0').value.rir, 0);
  assert.ok(w.parseSet('8', '20', 'kg', '-1').error);
  assert.ok(w.parseSet('8', '20', 'kg', '1.5').error);
  assert.equal(w.readWeightUnit(), 'lb');
  w.saveWeightUnit('kg');
  assert.equal(w.readWeightUnit(), 'kg');
  assert.throws(() => w.saveWeightUnit('stone'));
  assert.equal(w.readWeightUnit(), 'kg');
  const savedId = w.readWorkout(id).exercises[0].sets[0].id;
  assert.ok(savedId);
  w.saveSet(id, exercise.id, { id: savedId, position: 1, reps: 10, loadGrams: 45359, rir: 2 });
  assert.equal(w.readWorkout(id).exercises[0].sets[0].id, savedId);
  assert.equal(w.readWorkout(id).exercises[0].sets[0].rir, 2);
  assert.throws(() => w.saveSet(id, exercise.id, { id: w.allocateSetId(), position: 1, reps: 11, loadGrams: null }));
  const exportFile = w.exportWorkouts();
  assert.equal(exportFile.schemaVersion, 2);
  assert.equal(exportFile.loadUnit, 'g');
  assert.equal(exportFile.sessions.length, 1);
  assert.equal(exportFile.sessions[0].exercises[0].sets[0].id, savedId);
  assert.ok(!JSON.stringify(exportFile).includes('Apple Health'));
  const before = JSON.stringify(w.readWorkout(id));
  for (const set of [null, {}, { position: 1, reps: 1.5, loadGrams: null },
    { position: 0, reps: 8, loadGrams: null }, { position: 1, reps: 8, loadGrams: -1 },
    { position: 1, reps: '8', loadGrams: null }, { position: 1, reps: Infinity, loadGrams: null },
    { position: 1, reps: 8, loadGrams: Number.MAX_SAFE_INTEGER + 1 },
    { position: 1, reps: 8, loadGrams: null, unexpected: true },
    { position: 1, reps: 8, loadGrams: null, rir: -1 },
    { position: 1, reps: 8, loadGrams: null, rir: 1.5 }]) {
    assert.throws(() => w.saveSet(id, exercise.id, set));
    assert.equal(JSON.stringify(w.readWorkout(id)), before, 'Invalid writes must preserve saved sets');
  }
  for (const macros of [null, [], { proteinGrams: -1 }, { proteinGrams: NaN },
    { proteinGrams: Infinity }, { proteinGrams: '120' }, { unknown: 1 },
    JSON.parse('{"__proto__":{"polluted":true}}')]) {
    assert.throws(() => w.saveMacros('2026-10-15', macros));
    assert.equal(w.readMacros('2026-10-15').proteinGrams, 120);
  }
  for (const goals of [{ steps: 1.5 }, { steps: 0 }, { activeCalories: -1 }, { steps: Infinity },
    { workoutMinutes: 0 }, { workoutMinutes: -1 }, { workoutMinutes: Infinity }, { workoutMinutes: '45' },
    { workoutMinutes: Number.MAX_SAFE_INTEGER + 1 }]) {
    assert.throws(() => w.saveGoals(goals));
    assert.equal(w.readGoals().steps, 9000);
    assert.equal(w.readGoals().workoutMinutes, 30.5, 'Rejected training targets preserve the last saved goals');
  }
  assert.throws(() => w.saveSet('wrong-session', exercise.id, { position: 1, reps: 1, loadGrams: null }));
  if (platform === 'web') {
    const key = 'hypertrophyiq.preview.workouts.v1';
    const original = store.get(key);
    store.set(key, JSON.stringify([{ id: 'legacy', day: '2026-10-15', completedAt: null, exercises: [
      { id: 'legacy-ex', name: 'Bench press', sets: [{ position: 1, reps: 8, loadGrams: 12000 }] },
    ] }]));
    const migrated = w.readWorkout('legacy').exercises[0].sets[0];
    assert.ok(migrated.id);
    assert.equal(migrated.loggedAt, null);
    assert.equal(w.readWorkout('legacy').exercises[0].sets[0].id, migrated.id);
    store.set(key, original);
    const invalidSet = JSON.parse(original);
    invalidSet[0].exercises[0].sets[0].reps = 'spoofed';
    const duplicateSet = JSON.parse(original);
    duplicateSet[0].exercises[0].sets.push(duplicateSet[0].exercises[0].sets[0]);
    const boundaryPayloads = [];
    for (const startedAt of [false, 123, {}, 'not-a-date']) {
      const altered = JSON.parse(original);
      altered[0].startedAt = startedAt;
      boundaryPayloads.push(JSON.stringify(altered));
    }
    for (const scope of ['workout', 'exercise']) {
      const altered = JSON.parse(original);
      const target = scope === 'workout' ? altered[0] : altered[0].exercises[0];
      target.unexpected = { trusted: true };
      boundaryPayloads.push(JSON.stringify(altered));
    }
    for (const payload of [...boundaryPayloads, 'null', '[{}]', '{broken', JSON.stringify(invalidSet), JSON.stringify(duplicateSet), JSON.stringify([
      { id: 'x', day: '2026-10-15', completedAt: null, exercises: [] },
      { id: 'x', day: '2026-10-15', completedAt: null, exercises: [] },
    ]), JSON.stringify([
      { id: 'x', day: '2026-10-15', completedAt: null, exercises: [] },
      { id: 'y', day: '2026-10-15', completedAt: null, exercises: [] },
    ])]) {
      store.set(key, payload);
      assert.throws(() => w.activeWorkout());
      assert.equal(store.get(key), payload, 'Corrupt data must not be silently erased');
    }
    store.set(key, original);
    // Clock/timezone changes must not make previously saved calendar dates unreadable.
    const shiftedDate = JSON.parse(original);
    shiftedDate[0].day = '2099-10-15';
    store.set(key, JSON.stringify(shiftedDate));
    assert.equal(w.readWorkout(id).day, '2099-10-15');
    store.set(key, original);
    const macrosKey = 'hypertrophyiq.preview.macros.2026-10-15';
    const originalMacros = store.get(macrosKey);
    store.set(macrosKey, '{"proteinGrams":"spoofed"}');
    assert.throws(() => w.readMacros('2026-10-15'));
    store.set(macrosKey, originalMacros);
  }
  const draft = w.startWorkout('2026-10-16');
  assert.equal(w.exportWorkouts().sessions.length, 2, 'Exports include the draft');
  assert.ok(draft);
  w.saveActivity('2026-10-15', { steps: 4321, activeCalories: 100 });
  w.deleteAllWorkouts();
  assert.equal(w.activeWorkout(), null);
  assert.equal(w.completedWorkouts().length, 0);
  assert.equal(w.exportWorkouts().sessions.length, 0);
  assert.equal(w.readMacros('2026-10-15').proteinGrams, 120);
  assert.equal(w.readActivity('2026-10-15').steps, 4321, 'Workout-only deletion preserves manual activity');
  assert.equal(w.readGoals().steps, 9000);
  assert.equal(w.readWeightUnit(), 'kg');
  close();
  console.log(platform + ': persistence, editing, date, invalid-write and corruption checks passed');
}
