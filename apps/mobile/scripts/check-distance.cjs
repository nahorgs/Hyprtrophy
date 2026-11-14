const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, imports = {}, globals = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, require: name => {
    if (name === './browser-write-access') return { assertBrowserWriteAccess() {} };
    if (!(name in imports)) throw new Error('Unexpected import: ' + name);
    return imports[name];
  }, ...globals });
  return module.exports;
}

const model = load('distance-model.ts');
assert.equal(model.parseDistanceUnit(null), 'mi', 'Missing preference defaults to miles without a write');
assert.equal(model.distanceReading(1609.344, 'mi').text, '1 mi traveled');
assert.equal(model.distanceReading(1000, 'km').text, '1 km traveled');
assert.equal(model.distanceReading(4930, 'km').text, '4.93 km traveled');
assert.equal(model.distanceReading(4930, 'mi').text, '3.06 mi traveled');
assert.equal(model.distanceReading(0, 'mi').text, '0 mi traveled');
assert.equal(model.distanceReading(0, 'km').text, '0 km traveled');
for (const meters of [undefined, null, -1, NaN, Infinity, '1000', {}])
  assert.equal(model.distanceReading(meters, 'km').text, 'Distance not recorded');
assert.match(model.distanceReading(1000).text, /Loading/);
assert.match(model.distanceReading(1000, 'km').spoken, /kilometers/);
assert.match(model.distanceReading(1000, 'mi').spoken, /miles/);
const meters = 4930.123456;
for (let i = 0; i < 100; i++) { model.distanceReading(meters, 'mi'); model.distanceReading(meters, 'km'); }
assert.equal(meters, 4930.123456, 'Unit changes never round or overwrite canonical meters');

for (const file of ['preferences.web.ts', 'preferences.ts']) {
  const data = new Map([['workouts', 'saved sets'], ['profile', 'saved profile'], ['hypertrophyiq.appearance.v1', 'dark']]);
  let failWrite = false;
  let failRead = false;
  const storage = {
    getItem: key => { if (failRead) throw new Error('Read failure'); return data.get(key) ?? null; },
    setItem: (key, value) => { if (failWrite) throw new Error('Storage full'); data.set(key, value); },
  };
  const imports = { './appearance-model': load('appearance-model.ts'), './distance-model': model,
    'expo-sqlite/kv-store': { __esModule: true, default: { getItemSync: storage.getItem, setItemSync: storage.setItem } } };
  const globals = { window: { localStorage: storage } };
  const adapter = load(file, imports, globals);
  assert.equal(adapter.readDistanceUnit(), 'mi');
  assert.equal(data.size, 3);
  adapter.saveDistanceUnit('km');
  assert.equal(load(file, imports, globals).readDistanceUnit(), 'km', 'Preference survives adapter reopening');
  adapter.saveDistanceUnit('mi');
  assert.equal(adapter.readDistanceUnit(), 'mi');
  const before = JSON.stringify([...data]);
  for (const unit of ['', 'miles', 'KM', 'm', null, undefined, 0, {}, 'x'.repeat(5000)]) {
    assert.throws(() => adapter.saveDistanceUnit(unit));
    assert.equal(JSON.stringify([...data]), before);
  }
  failWrite = true;
  assert.throws(() => adapter.saveDistanceUnit('km'));
  assert.equal(JSON.stringify([...data]), before, 'Failed save preserves the old unit and unrelated records');
  failWrite = false;
  failRead = true;
  assert.throws(() => adapter.readDistanceUnit());
  failRead = false;
  data.set(model.distanceUnitKey, 'corrupt preference');
  assert.throws(() => adapter.readDistanceUnit());
  assert.equal(data.get(model.distanceUnitKey), 'corrupt preference', 'Corrupt preference is not silently reset');
  data.set(model.distanceUnitKey, 'km');
  assert.equal(adapter.readDistanceUnit(), 'km', 'Retry can recover');
  assert.equal(adapter.readAppearance(), 'dark', 'Distance and appearance preferences remain independent');
  assert.equal(data.get('workouts'), 'saved sets');
  assert.equal(data.get('profile'), 'saved profile');
}
console.log('Distance: conversion, zero/missing readings, both preference adapters, reopen, corruption, and failed-write preservation passed.');
