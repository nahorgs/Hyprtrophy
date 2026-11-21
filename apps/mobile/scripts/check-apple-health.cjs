const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, imports) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, Date, Error, Number, Object, Array,
    require: name => { if (!(name in imports)) throw Error('Unexpected import: ' + name); return imports[name]; } });
  return module.exports;
}

const owner = '11111111-1111-1111-1111-111111111111';
const model = load('health-import-model.ts', {
  './data-validation': { validateActivity: value => {
    if (!value || !Object.keys(value).length || Object.values(value).some(v => typeof v !== 'number' || !Number.isFinite(v) || v < 0)) throw Error('invalid');
    return value;
  } },
  './workout-model': { isPastOrToday: day => typeof day === 'string' && day >= '2026-10-01' && day <= '2026-10-15' },
});
const valid = { ownerId: owner, day: '2026-10-15', readings: { steps: 1200 }, watch: { heartRateBpm: 107 }, importedAt: '2026-10-15T12:00:00Z' };
assert.equal(model.validateHealthSnapshot(valid).readings.steps, 1200);
for (const bad of [{ ...valid, ownerId: 'other' }, { ...valid, day: '2026-10-16' },
  { ...valid, readings: { steps: -1 } }, { ...valid, watch: { oxygenPercent: 120 } },
  { ...valid, watch: { fabricated: 4 } }, { ...valid, details: { heartRateBpm: { observedAt: 'bad' } } },
  { ...valid, extra: true }]) assert.throws(() => model.validateHealthSnapshot(bad));
assert.equal(model.combineActivity(undefined, { steps: 1200 }).source, 'Apple Health');
assert.equal(model.combineActivity({ steps: 0 }, { steps: 1200, activeCalories: 90 }).source, 'Manual entry + Apple Health');
assert.equal(model.combineActivity({ steps: 0 }, { steps: 1200 }).source, 'Manual entry');
assert.equal(model.combineActivity({ steps: 0 }, { steps: 1200 }).steps, 0);
assert.equal(model.importDays('2026-10-15', 3).join(','), '2026-10-13,2026-10-14,2026-10-15');
assert.throws(() => model.importDays('2026-10-15', 366));
const merged = model.mergeHealthImport(valid, { readings: { steps: 1400 }, watch: { restingHeartRateBpm: 79 }, unavailable: ['blood oxygen'] }, owner, valid.day, valid.importedAt);
assert.equal(merged.readings.steps, 1400);
assert.equal(merged.watch.heartRateBpm, 107, 'Partial refresh retains older field');
assert.equal(merged.watch.restingHeartRateBpm, 79);

let available = true, failing = '', energy = [{ value: 100 }, { value: 0 }], workouts = [
  { start: '2026-10-15T10:00:00', end: '2026-10-15T10:30:00' },
  { start: '2026-10-15T10:15:00', end: '2026-10-15T10:30:00' },
];
const bridge = {
  Constants: { Permissions: Object.fromEntries(['Steps', 'DistanceWalkingRunning', 'ActiveEnergyBurned', 'Workout', 'HeartRate', 'RestingHeartRate', 'WalkingHeartRateAverage', 'HeartRateVariability', 'SleepAnalysis', 'AppleStandTime', 'AppleExerciseTime', 'FlightsClimbed', 'OxygenSaturation'].map(key => [key, key])) },
  isAvailable(callback) { callback(null, available); },
  initHealthKit(options, callback) { assert.equal(options.permissions.write.length, 0); callback(failing === 'permission' ? 'denied' : null); },
  getStepCount(_options, callback) { callback(failing === 'steps' ? 'error' : null, { value: 1200 }); },
  getDistanceWalkingRunning(_options, callback) { callback(null, { value: 1000 }); },
  getActiveEnergyBurned(_options, callback) { callback(null, energy); },
  getSamples(options, callback) { assert.equal(options.limit, 2001); callback(null, workouts); },
  getHeartRateSamples(_options, callback) { callback(null, watchEmpty ? [] : [{ value: 107, endDate: '2026-10-15T14:00:00Z', sourceName: 'Apple Watch' }]); },
  getRestingHeartRateSamples(_options, callback) { callback(null, watchEmpty ? [] : [{ value: 79, end: '2026-10-15T08:00:00Z' }]); },
  getWalkingHeartRateAverage(_options, callback) { callback(null, watchEmpty ? [] : [{ value: 109, endDate: '2026-10-15T09:00:00Z' }]); },
  getHeartRateVariabilitySamples(_options, callback) { callback(null, watchEmpty ? [] : [{ value: 0.029, end: '2026-10-15T08:00:00Z' }]); },
  getSleepSamples(_options, callback) { callback(null, watchEmpty ? [] : [
    { value: 'INBED', startDate: '2026-10-14T23:00:00', endDate: '2026-10-15T07:00:00' },
    { value: 'CORE', startDate: '2026-10-15T00:00:00', endDate: '2026-10-15T02:00:00' },
    { value: 'ASLEEP', startDate: '2026-10-15T01:00:00', endDate: '2026-10-15T03:00:00' },
  ]); },
  getAppleStandTime(options, callback) { assert.equal(options.unit, 'minute', 'Native default is seconds'); callback(null, watchEmpty ? [] : [{ value: 131 }]); },
  getAppleExerciseTime(options, callback) { assert.equal(options.unit, 'minute'); callback(null, watchEmpty ? [] : [{ value: 6 }]); },
  getFlightsClimbed(_options, callback) { callback(null, { value: watchEmpty ? 0 : 6 }); },
  getOxygenSaturationSamples(_options, callback) { callback(null, watchEmpty ? [] : [{ value: 0.98, end: '2026-10-15T15:00:00Z' }]); },
};
let watchEmpty = false;
const adapter = load('apple-health.ios.ts', {
  'react-native-health': { __esModule: true, default: bridge },
  './data-validation': { validateActivity: value => model.validateHealthSnapshot({ ...valid, readings: value }).readings },
  './health-import-model': model,
  './workout-model': { dayDate: day => new Date(day + 'T12:00:00'), isPastOrToday: day => day === '2026-10-15' },
});
const runner = load('health-import-runner.ts', { './health-import-model': model });
(async () => {
  const result = await adapter.importAppleHealthDay('2026-10-15');
  assert.equal(result.readings.steps, 1200);
  assert.equal(result.readings.distanceMeters, 1000);
  assert.equal(result.readings.activeCalories, 100);
  assert.equal(result.readings.workoutMinutes, 30);
  assert.equal(result.watch.heartRateBpm, 107);
  assert.equal(result.details.heartRateBpm.sourceName, 'Apple Watch');
  assert.equal(result.details.heartRateBpm.observedAt, '2026-10-15T14:00:00.000Z');
  assert.equal(result.watch.restingHeartRateBpm, 79);
  assert.equal(result.watch.walkingHeartRateBpm, 109);
  assert.equal(result.watch.hrvMs, 29);
  assert.equal(result.watch.sleepMinutes, 180, 'Overlapping sleep stages counted once; in-bed excluded');
  assert.equal(result.watch.standMinutes, 131);
  assert.equal(result.watch.exerciseMinutes, 6);
  assert.equal(result.watch.flightsClimbed, 6);
  assert.equal(result.watch.oxygenPercent, 98);
  energy = [];
  workouts = [];
  bridge.getStepCount = (_options, callback) => callback(null, { value: 0 });
  bridge.getDistanceWalkingRunning = (_options, callback) => callback(null, { value: 0 });
  const watchOnly = await adapter.importAppleHealthDay('2026-10-15');
  assert.deepEqual(Object.keys(watchOnly.readings), [], 'Watch readings can be imported without activity samples');
  assert.equal(watchOnly.watch.heartRateBpm, 107);
  bridge.getStepCount = (_options, callback) => callback(failing === 'steps' ? 'error' : null, { value: 1200 });
  bridge.getDistanceWalkingRunning = (_options, callback) => callback(null, { value: 1000 });
  energy = [{ value: 100 }];
  workouts = [{ start: '2026-10-15T10:00:00', end: '2026-10-15T10:30:00' }];
  available = false;
  await assert.rejects(adapter.importAppleHealthDay('2026-10-15'), /unavailable/);
  available = true;
  failing = 'permission';
  await assert.rejects(adapter.importAppleHealthDay('2026-10-15'), /access/);
  failing = 'steps';
  const partialRead = await adapter.importAppleHealthDay('2026-10-15');
  assert.equal(partialRead.readings.steps, undefined);
  assert.ok(partialRead.unavailable.includes('steps'));
  failing = '';
  energy = [{ value: -1 }];
  await assert.rejects(adapter.importAppleHealthDay('2026-10-15'), /invalid reading/);
  energy = [];
  workouts = [];
  watchEmpty = true;
  bridge.getStepCount = (_options, callback) => callback(null, { value: 0 });
  bridge.getDistanceWalkingRunning = (_options, callback) => callback(null, { value: 0 });
  await assert.rejects(adapter.importAppleHealthDay('2026-10-15'), /no readings/);
  assert.equal((await adapter.importAppleHealthDay('2026-10-15').catch(() => null)), null, 'Empty retry remains empty');
  const saved = new Map();
  let checked = 0, connected = 0, reads = 0;
  const ports = {
    async connect() { connected++; },
    async read(day) { reads++; if (day === '2026-10-14') throw Error('Apple Health returned no readings for this date.');
      return { readings: { steps: 100 }, watch: { heartRateBpm: 105 }, details: {}, unavailable: [] }; },
    existing(_owner, day) { return saved.get(day); },
    save(snapshot) { saved.set(snapshot.day, snapshot); },
    shouldStop() { return false; },
    onProgress(progress) { checked = progress.checked; },
    now() { return '2026-10-15T12:00:00Z'; },
  };
  const history = await runner.runHealthImport(owner, valid.day, 3, ports);
  assert.equal(history.saved, 2); assert.equal(history.noData, 1); assert.equal(checked, 3);
  assert.equal(connected, 1, 'History authorizes once');
  const retried = await runner.runHealthImport(owner, valid.day, 3, ports);
  assert.equal(retried.skipped, 2, 'Saved days are skipped on resume');
  assert.equal(reads, 4, 'Only missing day was reread');
  let stop = false;
  const paused = await runner.runHealthImport(owner, valid.day, 3, { ...ports, existing() { return undefined; },
    onProgress() { stop = true; }, shouldStop() { return stop; } });
  assert.equal(paused.stopped, true); assert.equal(paused.checked, 1);
  console.log('Apple Health: populated, empty, invalid, permission, unavailable and retry boundaries passed (synthetic native bridge).');
})().catch(error => { console.error(error); process.exitCode = 1; });
