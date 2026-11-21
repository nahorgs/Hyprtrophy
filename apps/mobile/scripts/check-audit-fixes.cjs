// Behavioral regressions against real sources, with disposable stores and platform ports.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');
const { createNavigationHarness } = require('./navigation-harness.cjs');
function load(file, imports = {}, globals = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, Date, Intl, URL, Error, console, __DEV__: true,
    require: name => name in imports ? imports[name] : name === 'react/jsx-runtime' ? require(name) : (() => { throw Error('Unexpected import: ' + name); })(), ...globals });
  return module.exports;
}
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return tree && typeof tree === 'object' ? [tree, ...nodes(tree.props?.children)] : [];
}
const profile = load('src/profile-model.ts');
const oldTZ = process.env.TZ;
for (const zone of ['Pacific/Kiritimati', 'Pacific/Auckland', 'UTC', 'Etc/GMT+12', 'America/Chicago']) {
  process.env.TZ = zone;
  assert.equal(profile.validateProfile({ ...profile.defaultProfile, birthDate: '2000-01-01' }).birthDate, '2000-01-01');
  assert.equal(profile.validateProfile({ ...profile.defaultProfile, birthDate: '2000-02-29' }).birthDate, '2000-02-29');
  assert.throws(() => profile.validateProfile({ ...profile.defaultProfile, birthDate: '2001-02-29' }));
  const d = new Date(), today = [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  assert.equal(profile.validateProfile({ ...profile.defaultProfile, birthDate: today }).birthDate, today);
}
if (oldTZ === undefined) delete process.env.TZ; else process.env.TZ = oldTZ;
let result = { data: undefined, failed: true };
const journal = load('src/journal.tsx', {
  react: { useCallback: f => f }, 'expo-router': {}, 'react-native': { StyleSheet: { create: x => x } }, './calendar': {},
  './ui': { useLocalData: () => result }, './workout-model': {}, './workouts': { localDay: () => '2026-11-13' },
  './account-provider': { useAccount: () => ({ state: { phase: 'signed-out' } }) },
  './health-import-model': { combineActivity: (manual, imported) => manual ? { ...imported, ...manual, source: imported ? 'Manual entry + Apple Health' : 'Manual entry' } : imported ? { ...imported, source: 'Apple Health' } : undefined },
});
for (const data of [undefined, { day: '2026-11-13', macros: { proteinGrams: 55 }, goals: { steps: 8000 } }]) {
  result = { data, failed: true };
  const value = journal.useDailyJournal('2026-11-13');
  assert.equal(value.activity, undefined); assert.equal(value.nutrition, undefined); assert.equal(value.goals, undefined);
}
result = { data: { day: '2026-11-12', macros: { proteinGrams: 55 } }, failed: false };
assert.equal(journal.useDailyJournal('2026-11-13').nutrition, undefined);
result = { data: { day: '2026-11-13' }, failed: false };
let daily = journal.useDailyJournal('2026-11-13');
assert.equal(daily.activity, undefined, 'Today without manual activity has no fabricated readings');
assert.equal(daily.nutrition, undefined, 'Today without manual macros has no fabricated readings');
assert.equal(daily.goals, undefined, 'No sample targets are inserted');
result = { data: { day: '2026-11-13', activity: { steps: 0, activeCalories: 250 },
  macros: { proteinGrams: 80, carbGrams: 100, fatGrams: 40 }, goals: { steps: 8000 } }, failed: false };
daily = journal.useDailyJournal('2026-11-13');
assert.equal(daily.activity.steps, 0, 'A real zero reading remains visible');
assert.equal(daily.activity.source, 'Manual entry');
assert.equal(daily.nutrition.proteinGrams, 80);
assert.equal(daily.nutrition.source, 'Manual entry');
assert.equal(daily.goals.steps, 8000);

// The release-facing Settings surface hides a disabled account entry, and
// describes workout-only export/deletion without implying a full data backup.
let accountPhase = 'unavailable'; let settingSlots = []; let settingCursor = 0; let deletedWorkouts = 0; let erasedDevice = 0;
const settingsReact = { useRef: initial => ({ current: initial }), useCallback: callback => callback, useState(initial) {
  const slot = settingCursor++;
  if (!(slot in settingSlots)) settingSlots[slot] = typeof initial === 'function' ? initial() : initial;
  return [settingSlots[slot], value => { settingSlots[slot] = typeof value === 'function' ? value(settingSlots[slot]) : value; }];
} };
const settingsImports = {
  'react-native-url-polyfill/auto': {},
  react: settingsReact, 'react-native': { Linking: { openURL: async () => {} }, Platform: { OS: 'web' }, Pressable: 'Pressable', Text: 'Text', View: 'View', StyleSheet: { create: x => x } },
  'expo-router': { useRouter: () => ({ navigate() {} }) },
  '../src/icon': { Icon: 'Icon' }, '../src/journal': { useJournalDay: () => ({ day: '2026-10-15' }) },
  '../src/theme': { useTheme: () => ({ preference: 'system', scheme: 'light', error: '', setPreference: () => true }) },
  '../src/ui': { Button: 'Button', Card: 'Card', Copy: 'Copy', Heading: 'Heading', Page: 'Page', Title: 'Title',
    useLocalData: read => ({ data: read(), failed: false, refresh() {} }), usePalette: () => ({}) },
  '../src/workouts': { readWeightUnit: () => 'kg', saveWeightUnit() {}, exportWorkouts: () => ({ sessions: [] }),
    deleteAllWorkouts: () => { deletedWorkouts++; } },
  '../src/workout-sharing': { shareWorkoutExport: async () => {} },
  '../src/preferences': { readDistanceUnit: () => 'mi', saveDistanceUnit() {} },
  '../src/account-provider': { useAccount: () => ({ state: { phase: accountPhase } }) },
  '../src/device-data': { eraseDeviceData() { erasedDevice++; } },
};
const settings = load('app/settings.tsx', settingsImports, { process: { env: {} } });
const settingsNodes = () => { settingCursor = 0; return nodes(settings.default()); };
const buttons = tree => tree.filter(node => node.type === 'Button').map(node => node.props.label);
let settingsTree = settingsNodes();
assert.equal(buttons(settingsTree).some(label => label.startsWith('Account ·')), false, 'Disabled account has no release-facing entry');
assert.ok(settingsTree.some(node => node.type === 'Copy' && String(node.props.children).includes('Manual activity, macros, goals and your profile are not included')));
accountPhase = 'signed-out'; settingsTree = settingsNodes();
assert.ok(buttons(settingsTree).includes('Account · Create or sign in'), 'Configured account entry remains available');
settingsTree.find(node => node.type === 'Button' && node.props.label === 'Delete all workouts').props.onPress();
settingsTree = settingsNodes();
settingsTree.find(node => node.type === 'Button' && node.props.label === 'Permanently delete workouts').props.onPress();
settingsTree = settingsNodes();
assert.equal(deletedWorkouts, 1);
assert.ok(settingsTree.some(node => node.type === 'Copy' && String(node.props.children).includes('Manual activity, routines, macros, goals, your profile and preferences remain')));
settingsTree.find(node => node.type === 'Button' && node.props.label === 'Erase data on this device').props.onPress();
settingsTree = settingsNodes();
assert.equal(erasedDevice, 0, 'First tap only opens the device-data confirmation');
settingsTree.find(node => node.type === 'Button' && node.props.label === 'Permanently erase device data').props.onPress();
assert.equal(erasedDevice, 1);
const configuredSettings = load('app/settings.tsx', settingsImports, { process: { env: {
  EXPO_PUBLIC_PRIVACY_POLICY_URL: 'https://privacy.hypertrophyiq.com/privacy',
  EXPO_PUBLIC_SUPPORT_URL: 'https://example.com/support',
} } });
settingCursor = 0;
const publicButtons = buttons(nodes(configuredSettings.default()));
assert.ok(publicButtons.includes('Privacy policy'), 'Configured public privacy page is reachable from Settings');
assert.ok(!publicButtons.includes('Support'), 'Placeholder support page is hidden');

for (const platform of ['web', 'native-sqlite']) {
  const a = loadAdapter(platform);
  try {
    const w = a.api;
    for (let i=0; i<45; i++) { const id=w.startWorkout(i<30 ? '2026-10-15' : '2026-11-12'); const e=w.addExercise(id,'Bench press'); w.saveSet(id,e.id,{position:1,reps:8,loadGrams:20000}); w.finishWorkout(id); }
    assert.equal(w.completedWorkouts(undefined,{offset:0,limit:20}).length,20);
    assert.equal(w.completedWorkouts(undefined,{offset:40,limit:20}).length,5);
    assert.equal(w.completedWorkoutCount('2026-10-15'),30);
    assert.equal(w.completedWorkouts('2026-10-15',{offset:20,limit:20}).length,10);
    assert.equal(w.trainingStats('2026-10-15').weeks.reduce((n,x)=>n+x.count,0),30,'Historical trend excludes later workouts');
    assert.equal(w.trainingStats('2026-11-13').weeks.reduce((n,x)=>n+x.count,0),15);
    assert.equal(w.trainingStats('2026-10-15').sets,45,'Global lifetime summary retains all dates');
    assert.throws(()=>w.completedWorkouts(undefined,{offset:-1,limit:20}));
    assert.throws(()=>w.completedWorkouts(undefined,{offset:0,limit:10001}));
    if (platform==='web') {
      const id=w.completedWorkouts()[0].id;
      const detached=w.readWorkout(id);detached.exercises[0].name='External mutation';
      assert.equal(w.readWorkout(id).exercises[0].name,'Bench press','Public reads do not expose the private cache');
      const original=a.store.get('hypertrophyiq.preview.workouts.v1');
      w.readWorkout(id);
      const set=a.store.set.bind(a.store); a.store.set=()=>{throw Error('quota');};
      assert.throws(()=>w.addExercise(id,'Must not appear'));
      a.store.set=set;
      assert.equal(w.readWorkout(id).exercises.length,1,'Failed writes cannot contaminate the cached snapshot');
      assert.equal(a.store.get('hypertrophyiq.preview.workouts.v1'),original);
      set('hypertrophyiq.preview.workouts.v1','{broken');
      assert.throws(()=>w.readWorkout(id),'External corruption invalidates the cache');
      assert.equal(a.store.get('hypertrophyiq.preview.workouts.v1'),'{broken');
    }
  } finally { a.close(); }
}

// Execute the actual profile screen and SDK navigation guard, not a source-string check.
function profileFlow(platform) {
  let slots=[], cursor=0, callbacks=[], response=false, saved={...profile.defaultProfile}, fail=false, focus=0;
  const events=new Map(), navigated=[];
  const nav=createNavigationHarness(a=>navigated.push(a));
  const react={useCallback:f=>f,useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];},useRef(initial){const i=cursor++;return slots[i]??={current:initial};}};
  const router={canGoBack:()=>true};
  const native={Platform:{OS:platform},Alert:{alert(_t,_m,buttons){callbacks.push(buttons);}},BackHandler:{addEventListener(){return{remove(){}}}},StyleSheet:{create:x=>x},View:'View',AccessibilityInfo:{setAccessibilityFocus(){}},findNodeHandle:()=>1};
  const expo={useFocusEffect:f=>f(),usePreventRemove:nav.usePreventRemove,useRouter:()=>router};
  const globals={window:{confirm:()=>response,addEventListener:(k,v)=>events.set(k,v),removeEventListener:k=>events.delete(k)},requestAnimationFrame:f=>f()};
  const unsaved=load('src/unsaved-changes.ts',{react,'react-native':native,'expo-router':expo},globals);
  const ui=new Proxy({}, {get(_o,k){if(k==='useLocalData')return()=>({data:saved,failed:false});return k;}});
  const screen=load('app/profile.tsx',{react,'react-native':native,'../src/journal':{useJournalDay:()=>({day:'2026-11-13'})},'../src/profile':{readProfile:()=>saved,saveProfile:v=>{if(fail)throw Error('disk');saved=v;}},'../src/profile-model':profile,'../src/unsaved-changes':unsaved,'../src/ui':ui,'../src/profile-measurements':{BirthDateField:'BirthDateField',MeasurementField:'MeasurementField'}},globals);
  function render(){nav.beginRender();cursor=0;const outer=screen.default();const form=nodes(outer).find(n=>typeof n.type==='function'&&n.type.name==='ProfileForm');return form.type(form.props);}
  const field=t=>nodes(t).find(n=>n.type==='Field'&&n.props.label==='Name');
  const save=t=>nodes(t).find(n=>n.type==='Button'&&n.props.label==='Save profile').props.onPress();
  let tree=render();field(tree).props.inputRef.current={focus(){focus++;}};
  field(tree).props.onChangeText('Changed');tree=render();
  nav.navigate({type:'REPLACE'});
  if(platform!=='web')callbacks.pop().find(b=>b.style==='cancel').onPress();
  tree=render();nav.commit();assert.equal(navigated.length,0);assert.equal(field(tree).props.value,'Changed');
  if(platform==='web'){const e={preventDefault(){this.prevented=true;}};events.get('beforeunload')(e);assert.equal(e.prevented,true);}
  fail=true;save(tree);tree=render();assert.equal(field(tree).props.value,'Changed');assert.equal(saved.name,'Rohan');
  fail=false;save(tree);tree=render();assert.equal(saved.name,'Changed');
  field(tree).props.onChangeText('');tree=render();save(tree);save(render());assert.equal(focus,2);assert.equal(field(render()).props.errorText,'Enter your name.');
  response=true;nav.navigate({type:'REPLACE'});
  if(platform!=='web')callbacks.pop().find(b=>b.style==='destructive').onPress();
  render();nav.commit();assert.equal(navigated.length,1);assert.equal(saved.name,'Changed');
}
for (const os of ['web','ios','android']) profileFlow(os);
console.log('Audit regressions: failed/stale reads, date-only validation in five zones, bounded history and selected-date stats in both adapters, cache failure/corruption preservation, public-page Settings visibility, profile field focus and guarded navigation/save retry passed (synthetic UI).');

async function locks() {
  let held=false;
  const manager={async request(_name,_opts,fn){if(held)return fn(null);held=true;try{return await fn({name:'writer'});}finally{held=false;}}};
  function tab(){const events=new Map(),document={visibilityState:'visible',addEventListener:(k,v)=>events.set(k,v),removeEventListener:k=>events.delete(k)};
    const api=load('src/browser-write-access.web.ts',{}, {navigator:{locks:manager},document,Event,clearInterval(){},window:{addEventListener:(k,v)=>events.set(k,v),removeEventListener:k=>events.delete(k),setInterval:()=>1,dispatchEvent(){}}});
    return {api,hide(){document.visibilityState='hidden';events.get('visibilitychange')();},focus(){document.visibilityState='visible';events.get('focus')();}};}
  const a=tab(),b=tab(),store=new Map();
  const wa=loadAdapter('web',':memory:',{store,writeAccess:a.api}),wb=loadAdapter('web',':memory:',{store,writeAccess:b.api});
  const stopA=a.api.beginBrowserWriteAccess(()=>{}),stopB=b.api.beginBrowserWriteAccess(()=>{});
  try {
    const id=wa.api.startWorkout('2026-10-15');wa.api.addExercise(id,'First tab');
    const original=JSON.stringify([...store]);
    assert.throws(()=>wb.api.addExercise(id,'Blocked tab'));assert.equal(JSON.stringify([...store]),original);
    a.hide();await new Promise(setImmediate);b.focus();
    wb.api.addExercise(id,'Second tab');assert.equal(wb.api.readWorkout(id).exercises.length,2);
    assert.throws(()=>wa.api.addExercise(id,'Lost lock'));
    const key='hypertrophyiq.preview.workouts.v1';
    store.set(key,JSON.stringify([{id:'legacy',day:'2026-10-15',completedAt:null,exercises:[
      {id:'legacy-ex',name:'Bench press',sets:[{position:1,reps:8,loadGrams:12000}]}
    ]}]));
    const originalLegacy=store.get(key);
    const legacySet=wa.api.readWorkout('legacy').exercises[0].sets[0];
    assert.ok(legacySet.id,'Read-only tab can view a legacy set with a stable in-memory ID');
    assert.equal(store.get(key),originalLegacy,'Read-only migration must not change saved bytes');
    assert.throws(()=>wa.api.saveSet('legacy','legacy-ex',{...legacySet,reps:9}));
    assert.equal(store.get(key),originalLegacy,'Rejected edit preserves the original legacy payload');
    b.hide();await new Promise(setImmediate);a.focus();
    wa.api.saveSet('legacy','legacy-ex',{...legacySet,reps:9});
    const savedSet=JSON.parse(store.get(key))[0].exercises[0].sets[0];
    assert.equal(savedSet.id,legacySet.id,'First authorized edit commits the migrated ID');
    assert.equal(savedSet.reps,9);
  } finally {stopA();stopB();wa.close();wb.close();}
  console.log('Browser lock: competing writes fail, lock handoff preserves edits, and read-only legacy reads defer migration until an authorized edit.');
}
locks().catch(error=>{console.error(error);process.exitCode=1;});
