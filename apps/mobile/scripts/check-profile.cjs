const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, imports = {}, extra = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, require: name => {
    if (name === './browser-write-access') return { assertBrowserWriteAccess() {} };
    if (!(name in imports)) throw new Error('Unexpected import: ' + name);
    return imports[name];
  }, ...extra });
  return module.exports;
}
const model = load('profile-model.ts', {}, { __DEV__: true });
const productionModel = load('profile-model.ts', {}, { __DEV__: false });
assert.equal(model.parseProfile(null).name, 'Rohan', 'Development starter remains available');
assert.equal(productionModel.parseProfile(null).name, '', 'Production first run has no person-specific seed');
assert.equal(productionModel.profileGreeting('', 9), 'Good morning!');
assert.equal(productionModel.parseProfile(JSON.stringify({ ...model.defaultProfile, name: 'Rohan' })).name, 'Rohan',
  'Existing saved profiles are not changed by the release default');
for (const [hour, word] of [[0,'evening'],[4,'evening'],[5,'morning'],[11,'morning'],[12,'afternoon'],[16,'afternoon'],[17,'evening'],[23,'evening']])
  assert.equal(model.profileGreeting('Rohan', hour), 'Good ' + word + ', Rohan!');
assert.equal(model.displayBirthDate('1995-06-15'), '15-06-1995');
assert.equal(model.displayBirthDate(''), 'DD-MM-YYYY');
assert.equal(model.canonicalMeasurement(70, 'ft-in'), '177.8');
assert.equal(model.canonicalMeasurement(165, 'lb'), '74.84');
assert.equal(model.displayMeasurement('177.8', 'ft-in'), '5 ft 10 in');
assert.equal(model.measurementParts('83.91', 'lb').whole, '185');
assert.equal(model.measurementParts('83.91', 'lb').part, '0');
assert.equal(model.measurementParts('177.79', 'ft-in').part, '10');
const legacy = { ...model.defaultProfile, heightCm: '175.55', weightKg: '75.25' };
delete legacy.heightUnit; delete legacy.bodyWeightUnit;
const upgraded = model.parseProfile(JSON.stringify(legacy));
assert.equal(upgraded.heightUnit, 'cm'); assert.equal(upgraded.bodyWeightUnit, 'kg');
const switched = model.validateProfile({ ...upgraded, heightUnit: 'ft-in', bodyWeightUnit: 'lb' });
assert.equal(switched.heightCm, '175.55'); assert.equal(switched.weightKg, '75.25');
for (const file of ['profile.web.ts', 'profile.ts']) {
  const data = new Map(); let fail = false;
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => {
    if (fail) throw new Error('Write failure'); data.set(key, value);
  } };
  const imports = { './profile-model': model, 'expo-sqlite/kv-store': { __esModule: true, default: { getItemSync: storage.getItem, setItemSync: storage.setItem } } };
  const extra = { window: { localStorage: storage } };
  const adapter = load(file, imports, extra);
  const profile = { ...adapter.readProfile(), name: 'Rohan', heightCm: '175.5', weightKg: '75', daysPerWeek: '4', goal: 'Get stronger', birthDate: '1995-06-15' };
  assert.equal(data.size, 0); // starter profile does not silently write data
  adapter.saveProfile(profile);
  const original = data.get(model.profileKey);
  assert.equal(load(file, imports, extra).readProfile().heightCm, '175.5');
  for (const patch of [{ name: '' }, { name: 'x'.repeat(61) }, { name: 'R\u0000' }, { weightKg: 'Infinity' }, { heightCm: '-1' },
    { daysPerWeek: '8' }, { birthDate: '2025-02-30' }, { birthDate: '2999-01-01' }, { goal: 'unknown' }, { version: 2 }, { heightUnit: 'yard' }, { bodyWeightUnit: 'stone' }]) {
    assert.throws(() => adapter.saveProfile({ ...profile, ...patch }));
    assert.equal(data.get(model.profileKey), original);
  }
  fail = true;
  assert.throws(() => adapter.saveProfile({ ...profile, name: 'Changed' }));
  assert.equal(data.get(model.profileKey), original); fail = false;
  data.set(model.profileKey, '{broken');
  assert.throws(() => adapter.readProfile());
  assert.equal(data.get(model.profileKey), '{broken');
}
console.log('Profile: both adapters preserve saved data through invalid writes and storage failures; reload, corruption and greeting boundaries passed.');
