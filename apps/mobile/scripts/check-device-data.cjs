const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve, sep } = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');

function load(name, imports, extras = {}) {
  const file = resolve(__dirname, '../src/' + name + '.ts');
  const code = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const box = { exports: {} };
  vm.runInNewContext(code, { module: box, exports: box.exports, require: key => {
    if (!(key in imports)) throw new Error('Unexpected import: ' + key);
    return imports[key];
  }, ...extras }, { filename: file });
  return box.exports;
}

const folder = mkdtempSync(join(tmpdir(), 'hypertrophyiq-device-erase-'));
assert.ok(resolve(folder).startsWith(resolve(tmpdir()) + sep));
try {
  const file = join(folder, 'disposable.db');
  const native = loadAdapter('native-sqlite', file);
  native.api.activeWorkout(); // Open and migrate the disposable database.
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys=ON;
    INSERT INTO workout_sessions(id,day,started_at,completed_at) VALUES('w','2026-10-15','2026-10-15T12:00:00Z',NULL);
    INSERT INTO session_exercises(id,workout_id,name,position) VALUES('e','w','Bench press',1);
    INSERT INTO set_logs(exercise_id,position,reps,load_grams) VALUES('e',1,8,40000);
    INSERT INTO workout_routines(id,payload) VALUES('r','{}');
    INSERT INTO daily_activity(day,readings) VALUES('2026-10-15','{}');
    INSERT INTO apple_health_activity(owner_id,day,readings,watch,imported_at) VALUES('11111111-1111-1111-1111-111111111111','2026-10-15','{"steps":100}','{"heartRateBpm":107}','2026-10-15T12:00:00Z');
    INSERT INTO daily_macros(day,readings) VALUES('2026-10-15','{}');
    INSERT INTO daily_goals(id,targets) VALUES(1,'{}');
    INSERT INTO workout_preferences(id,weight_unit) VALUES(1,'lb');`);
  const tables = ['workout_sessions', 'session_exercises', 'set_logs', 'workout_routines',
    'daily_activity', 'apple_health_activity', 'daily_macros', 'daily_goals', 'workout_preferences'];
  const count = table => db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;
  assert.ok(tables.every(table => count(table) === 1));
  db.exec("CREATE TRIGGER reject_erase BEFORE DELETE ON daily_macros BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END;");
  assert.throws(() => native.api.eraseAllTrainingData());
  assert.ok(tables.every(table => count(table) === 1), 'A failed table delete rolls back every table');
  db.exec('DROP TRIGGER reject_erase');
  native.api.eraseAllTrainingData();
  assert.ok(tables.every(table => count(table) === 0), 'All health and workout tables are empty');
  native.api.eraseAllTrainingData(); // Retry is safe.
  db.close(); native.close();
  const reopened = new DatabaseSync(file);
  assert.ok(tables.every(table => reopened.prepare(`SELECT count(*) AS n FROM ${table}`).get().n === 0),
    'Erasure survives close and reopen');
  assert.equal(reopened.prepare('PRAGMA user_version').get().user_version, 6, 'Schema remains usable');
  reopened.close();

  const values = new Map([
    ['hypertrophyiq.profile.v1', 'profile'], ['hypertrophyiq.appearance.v1', 'dark'],
    ['hypertrophyiq.distance-unit.v1', 'mi'],
  ]);
  let sqlErases = 0;
  let failKey = 'hypertrophyiq.profile.v1';
  const device = load('device-data', {
    'expo-sqlite/kv-store': { removeItemSync(key) { if (key === failKey) throw Error('synthetic failure'); values.delete(key); } },
    './appearance-model': { appearanceKey: 'hypertrophyiq.appearance.v1' },
    './distance-model': { distanceUnitKey: 'hypertrophyiq.distance-unit.v1' },
    './profile-model': { profileKey: 'hypertrophyiq.profile.v1' },
    './workouts': { eraseAllTrainingData() { sqlErases++; } },
  });
  assert.throws(() => device.eraseDeviceData());
  assert.equal(sqlErases, 1);
  assert.deepEqual([...values.keys()], ['hypertrophyiq.profile.v1'], 'Other keys are attempted despite one failure');
  failKey = '';
  device.eraseDeviceData();
  assert.equal(values.size, 0);

  const local = new Map([
    ['hypertrophyiq.profile.v1', 'profile'], ['hypertrophyiq.preview.workouts.v1', 'workouts'],
    ['hypertrophyiq.preview.activity.2026-10-15', 'activity'],
    ['hypertrophyiq.preview.macros.2026-10-15', 'macros'],
    ['hypertrophyiq.preview.goals', 'goals'], ['hypertrophyiq.preview.routines.v1', 'routines'],
    ['hypertrophyiq.weight-unit.v1', 'lb'], ['hypertrophyiq.appearance.v1', 'dark'],
    ['hypertrophyiq.distance-unit.v1', 'mi'], ['other-app.data', 'keep'],
    ['hypertrophyiq.preview.activity.bad-key', 'keep'],
  ]);
  let writable = false;
  let failWebKey = 'hypertrophyiq.profile.v1';
  const storage = { get length() { return local.size; }, key(index) { return [...local.keys()][index] ?? null; },
    removeItem(key) { if (key === failWebKey) throw Error('Synthetic storage failure'); local.delete(key); } };
  const web = load('device-data.web', {
    './appearance-model': { appearanceKey: 'hypertrophyiq.appearance.v1' },
    './browser-write-access': { assertBrowserWriteAccess() { if (!writable) throw Error('Another tab owns data'); } },
    './distance-model': { distanceUnitKey: 'hypertrophyiq.distance-unit.v1' },
    './profile-model': { profileKey: 'hypertrophyiq.profile.v1' },
  }, { window: { localStorage: storage, dispatchEvent() {} }, Event: class {}, Array, Set });
  assert.throws(() => web.eraseDeviceData());
  assert.equal(local.size, 11, 'Denied writer access preserves all keys');
  writable = true;
  assert.throws(() => web.eraseDeviceData());
  assert.equal(local.has('hypertrophyiq.profile.v1'), true);
  failWebKey = '';
  web.eraseDeviceData();
  assert.deepEqual([...local.keys()], ['other-app.data'], 'Corrupt app keys are erased; unrelated keys remain');
  web.eraseDeviceData();
  console.log('Device erase: SQLite rollback/retry, native key retry and scoped web removal passed');
} finally {
  assert.ok(resolve(folder).startsWith(resolve(tmpdir()) + sep));
  rmSync(folder, { recursive: true, force: true });
}
