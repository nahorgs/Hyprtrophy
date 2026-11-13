// The real screen handlers and Router removal algorithm, with synthetic hooks/UI.
// This does not render React Native or prove native gestures/accessibility.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');

const { createNavigationHarness } = require('./navigation-harness.cjs');

function fixture(platform, storage) {
  const a = loadAdapter(storage);
  const w = a.api;
  const id = w.startWorkout('2026-10-15');
  const exercise = w.addExercise(id, 'Bench press');
  w.saveSet(id, exercise.id, { position: 1, reps: 8, loadGrams: 40000, rir: 0 });
  const slots = [];
  let cursor = 0;
  let tree;
  let cleanup;
  let guard;
  let fail;
  let canBack = true;
  let hardware;
  let exits = 0;
  const events = new Map();
  const prompts = [];
  const responses = [];
  const navigated = [];
  const removal = createNavigationHarness(action => navigated.push(action));
  function navigate(action) { removal.navigate(action); }
  const router = {
    canGoBack: () => canBack,
    back: () => navigate({ type: 'GO_BACK' }),
    replace: target => navigate({ type: 'REPLACE', payload: { target } }),
  };
  const react = {
    useCallback: action => action,
    useRef(initial) { const n = cursor++; return slots[n] ??= { current: initial }; },
    useState(initial) {
      const n = cursor++;
      if (!(n in slots)) slots[n] = initial;
      return [slots[n], value => { slots[n] = typeof value === 'function' ? value(slots[n]) : value; }];
    },
  };
  const ports = new Proxy(w, { get(target, key) {
    const value = target[key];
    if (typeof value !== 'function') return value;
    return (...args) => { if (fail === key) throw new Error('Disposable storage failure'); return value(...args); };
  } });
  const ui = new Proxy({}, { get(_target, name) {
    if (name === 'useLocalData') return read => {
      try { return { data: read(), failed: false, refresh() {} }; }
      catch { return { data: undefined, failed: true, refresh() {} }; }
    };
    if (name === 'usePalette') return () => ({});
    return name;
  } });
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../app/workout.tsx'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(source, {
    module, exports: module.exports,
    window: {
      confirm: message => { prompts.push({ message }); return responses.shift() ?? false; },
      addEventListener: (name, action) => events.set(name, action),
      removeEventListener: name => events.delete(name),
    },
    require(name) {
      if (name === 'react/jsx-runtime') return require(name);
      if (name === 'react') return react;
      if (name === 'react-native') return {
        Platform: { OS: platform }, View: 'View', StyleSheet: { create: value => value },
        useWindowDimensions: () => ({ fontScale: 1 }),
        Alert: { alert: (title, message, buttons, options) => prompts.push({ title, message, buttons, options }) },
        BackHandler: {
          addEventListener(_name, action) { hardware = action; return { remove() { hardware = undefined; } }; },
          exitApp() { exits++; },
        },
      };
      if (name === 'expo-router') return {
        Stack: { Screen: 'Screen' }, useRouter: () => router, usePreventRemove: removal.usePreventRemove,
        useLocalSearchParams: () => ({ id }), useFocusEffect: action => { cleanup?.(); cleanup = action(); },
      };
      if (name === '../src/workouts') return ports;
      if (name === '../src/workout-model') return {
        weightText: (grams, unit) => grams === null ? '' : String(Math.round(grams / (unit === 'kg' ? 1000 : 453.59237) * 100) / 100),
      };
      if (name === '../src/ui') return ui;
      if (name === '../src/calendar') return { CalendarControl: 'CalendarControl' };
      if (name === '../src/previous-exercise') return { PreviousSets: 'PreviousSets' };
      throw new Error('Unexpected screen dependency: ' + name);
    },
  });
  function render() {
    removal.beginRender();
    cursor = 0;
    const editor = module.exports.default();
    tree = editor.type(editor.props);
    removal.commit();
  }
  function nodes(value) {
    if (Array.isArray(value)) return value.flatMap(nodes);
    if (!value || typeof value !== 'object' || !value.props) return [];
    return [value, ...nodes(value.props.children)];
  }
  function find(type, key, value) {
    const matches = nodes(tree).filter(node => node.type === type && node.props[key] === value);
    assert.equal(matches.length, 1, `Expected one ${type} with ${key}=${value}`);
    return matches[0].props;
  }
  render();
  return {
    w, id, exercise, events, prompts, responses, navigated, navigate,
    field: label => find('Field', 'label', label),
    enter(label, value) { find('Field', 'label', label).onChangeText(value); render(); },
    press(label) {
      const props = tree.props.action?.label === label ? tree.props.action : find('Button', 'label', label);
      assert.ok(!props.disabled, label + ' must be enabled'); props.onPress(); render();
    },
    editSet() { find('ActionRow', 'title', 'Set 1').onPress(); render(); },
    texts: () => nodes(tree).filter(node => node.type === 'Copy').map(node => node.props.children).flat(),
    fault: name => { fail = name; },
    canBack: value => { canBack = value; },
    hardware: () => hardware?.(),
    exits: () => exits,
    choose(label) {
      const prompt = prompts.at(-1);
      const button = prompt.buttons.find(item => item.text === label);
      assert.ok(button); button.onPress(); render();
    },
    dismiss() { prompts.at(-1).options.onDismiss(); render(); },
    close() { cleanup?.(); a.close(); },
  };
}

for (const [platform, storage] of [['web', 'web'], ['ios', 'native-sqlite'], ['android', 'native-sqlite']]) {
  const h = fixture(platform, storage);
  try {
    h.editSet(); h.enter('Reps', '10'); h.enter('Weight (lb), optional', '95'); h.enter('RIR, optional', '2');
    const before = JSON.stringify(h.w.readWorkout(h.id));
    h.enter('Reps', '0'); h.press('Save set');
    assert.ok(h.field('Reps').errorText.includes('whole number greater than zero'));
    assert.equal(JSON.stringify(h.w.readWorkout(h.id)), before);
    h.enter('Reps', '10');
    const blocked = { type: 'POP', payload: { count: 1 } };
    h.navigate(blocked);
    assert.equal(h.navigated.length, 0, 'Unsaved edits must block stack removal');
    if (platform !== 'web') {
      h.navigate(blocked);
      assert.equal(h.prompts.length, 1, 'Repeated navigation must not stack alerts');
      h.dismiss();
      h.navigate(blocked);
      assert.equal(h.prompts.length, 2, 'Dismissing an alert must allow another navigation request');
      h.choose('Cancel');
    }
    assert.equal(h.field('Reps').value, '10');
    assert.equal(h.field('Weight (lb), optional').value, '95');
    assert.equal(JSON.stringify(h.w.readWorkout(h.id)), before);
    h.fault('saveSet'); h.press('Save set');
    assert.ok(h.texts().some(text => typeof text === 'string' && text.includes('ready to retry')));
    assert.equal(h.field('RIR, optional').value, '2');
    assert.equal(JSON.stringify(h.w.readWorkout(h.id)), before);
    h.fault(undefined); h.press('Save set');
    assert.equal(h.w.readWorkout(h.id).exercises[0].sets.length, 1);
    assert.equal(h.w.readWorkout(h.id).exercises[0].sets[0].reps, 10);
    h.fault('finishWorkout'); h.press('Finish workout');
    assert.equal(h.navigated.length, 0); assert.equal(h.w.readWorkout(h.id).completedAt, null);
    h.fault(undefined);
    if (platform === 'web') assert.equal(h.events.has('beforeunload'), false, 'Saved input no longer blocks reload');
    h.editSet();
    if (platform === 'web') {
      let prevented = false;
      const event = { preventDefault() { prevented = true; } };
      h.events.get('beforeunload')(event); assert.ok(prevented); assert.equal(event.returnValue, '');
      h.responses.push(true);
    }
    h.press('Back');
    if (platform !== 'web') h.choose('Leave');
    assert.equal(h.navigated.length, 1, 'Confirmed back must dispatch once without another prompt');
    assert.equal(h.navigated[0].type, 'GO_BACK');
    assert.equal(h.w.readWorkout(h.id).exercises[0].sets[0].reps, 10);
  } finally { h.close(); }

  const discard = fixture(platform, storage);
  try {
    discard.press('Add exercise'); discard.enter('Exercise name', 'Unsaved exercise');
    discard.fault('discardDraft');
    if (platform === 'web') discard.responses.push(true);
    discard.press('Discard draft');
    if (platform !== 'web') discard.choose('Discard workout');
    assert.ok(discard.w.readWorkout(discard.id)); assert.equal(discard.navigated.length, 0);
    assert.equal(discard.field('Exercise name').value, 'Unsaved exercise');
    discard.fault(undefined);
    if (platform === 'web') discard.responses.push(true);
    const before = discard.prompts.length;
    discard.press('Discard draft');
    if (platform !== 'web') discard.choose('Discard workout');
    assert.equal(discard.prompts.length, before + 1, 'Committed discard must not ask a second leave question');
    assert.equal(discard.w.readWorkout(discard.id), null); assert.equal(discard.navigated.length, 1);
  } finally { discard.close(); }

  if (platform === 'android') {
    const root = fixture(platform, storage);
    try {
      root.editSet(); root.canBack(false);
      assert.equal(root.hardware(), true); assert.equal(root.exits(), 0);
      root.choose('Cancel'); assert.equal(root.exits(), 0);
      root.hardware(); root.choose('Leave'); assert.equal(root.exits(), 1);
      assert.ok(root.w.readWorkout(root.id));
      root.canBack(true); assert.equal(root.hardware(), false, 'Stack back must be handled by the removal guard');
    } finally { root.close(); }
  }
  console.log(platform + ': cancelled navigation, unchanged-action replay, save/finish/discard failures and input preservation passed (synthetic UI).');
}
