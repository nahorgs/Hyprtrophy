// Real editor handlers with synthetic hooks/fields/alerts and real repositories.
// Focus assertions exercise requested ref targets, not VoiceOver or browser focus.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');
const { createNavigationHarness } = require('./navigation-harness.cjs');

function fixture(platform, storage) {
  const adapter = loadAdapter(storage);
  const w = adapter.api;
  const source = w.startWorkout('2026-10-15');
  const ex = w.addExercise(source, 'Bench press');
  w.addExercise(source, 'Row'); w.saveSet(source, ex.id, { position: 1, reps: 8, loadGrams: null }); w.finishWorkout(source);
  const initial = w.saveRoutineFromWorkout(source, 'Upper body');
  let RoutineEditFailure;
  try { w.updateRoutine(initial.id, 0, {}); } catch (error) { RoutineEditFailure = error.constructor; }
  const slots = [];
  let cursor;
  let tree;
  let pendingEffects;
  let changed;
  let cleanup;
  let guard;
  let fail;
  let writes = 0;
  const prompts = [];
  const responses = [];
  const events = new Map();
  const focused = [];
  const navigated = [];
  const removal = createNavigationHarness(action => navigated.push(action.type));
  const router = { canGoBack: () => true, back: () => removal.navigate({ type: 'BACK' }), replace: path => removal.navigate({ type: 'REPLACE', path }) };
  const react = {
    useCallback: fn => fn,
    useRef(value) { const key = cursor++; return slots[key] ??= { current: value }; },
    useState(value) {
      const key = cursor++;
      if (!(key in slots)) slots[key] = { value: typeof value === 'function' ? value() : value };
      return [slots[key].value, next => {
        const value = typeof next === 'function' ? next(slots[key].value) : next;
        if (!Object.is(value, slots[key].value)) { slots[key].value = value; changed = true; }
      }];
    },
    useEffect(fn, deps) {
      const key = cursor++;
      if (!slots[key] || deps.some((value, i) => !Object.is(value, slots[key].deps[i]))) {
        slots[key] = { deps }; pendingEffects.push(fn);
      }
    },
  };
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/routine-editor.tsx'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, {
    module, exports: module.exports, Map, Set,
    window: { confirm: text => { prompts.push({ text }); return responses.shift() ?? false; },
      addEventListener: (event, fn) => events.set(event, fn), removeEventListener: event => events.delete(event) },
    require(name) {
      if (name === 'react/jsx-runtime') return require(name);
      if (name === 'react') return react;
      if (name === 'react-native') return {
        View: 'View', TextInput: 'TextInput', Platform: { OS: platform }, StyleSheet: { create: value => value },
        Alert: { alert: (title, message, buttons, options) => prompts.push({ title, message, buttons, options }) },
        BackHandler: { addEventListener: () => ({ remove() {} }), exitApp() {} },
      };
      if (name === 'expo-router') return {
        Stack: { Screen: 'Screen' }, useRouter: () => router, usePreventRemove: removal.usePreventRemove,
        useFocusEffect: fn => { cleanup?.(); cleanup = fn(); },
      };
      if (name === './ui') return new Proxy({}, { get: (_, key) => key });
      if (name === './routine-edit-model') return { RoutineEditFailure };
      if (name === './workouts') return {
        readRoutines: () => { if (fail === 'read') throw new Error('Disposable read failure'); return w.readRoutines(); },
        updateRoutine(...args) { writes++; if (fail === 'write') throw new Error('Disposable write failure'); return w.updateRoutine(...args); },
      };
      throw new Error('Unexpected editor dependency: ' + name);
    },
  });
  function nodes(value) {
    if (Array.isArray(value)) return value.flatMap(nodes);
    if (!value?.props) return [];
    return [value, ...nodes(value.props.children)];
  }
  function render() {
    let turns = 0;
    do {
      assert.ok(++turns < 10, 'Editor did not settle');
      removal.beginRender();
      cursor = 0; changed = false; pendingEffects = [];
      tree = module.exports.RoutineEditor({ initial });
      for (const item of nodes(tree)) if (item.type === 'Button' && item.props.accessibilityLabel) {
        assert.ok(item.props.accessibilityLabel.includes(item.props.label), 'Accessible names must include visible action labels');
      }
      for (const item of nodes(tree)) if (item.type === 'Field' && item.props.inputRef) {
        item.props.inputRef.current = { focus: () => focused.push(item.props.label) };
      }
      for (const effect of pendingEffects) effect();
      removal.commit();
    } while (changed);
  }
  function find(type, property, value) {
    const result = nodes(tree).filter(item => item.type === type && item.props[property] === value);
    assert.equal(result.length, 1, `Expected one ${type} with ${property}=${value}`);
    return result[0].props;
  }
  function action(label) { return tree.props.action?.label === label ? tree.props.action : find('Button', 'label', label); }
  render();
  return { w, initial, source, prompts, responses, events, focused, navigated,
    field: label => find('Field', 'label', label),
    enter(label, value) { find('Field', 'label', label).onChangeText(value); render(); },
    press(label) { const button = action(label); assert.ok(!button.disabled); button.onPress(); render(); },
    pressNamed(label) { const button = find('Button', 'accessibilityLabel', label); assert.ok(!button.disabled); button.onPress(); render(); },
    saveTwice() { const button = action('Save changes'); assert.ok(!button.disabled); button.onPress(); button.onPress(); render(); },
    disabled: label => Boolean(action(label).disabled),
    texts: () => nodes(tree).filter(item => item.type === 'Copy').flatMap(item => item.props.children),
    choose(label) { const button = prompts.at(-1).buttons.find(item => item.text === label); assert.ok(button); button.onPress(); render(); },
    fault: value => { fail = value; }, writes: () => writes,
    close() { cleanup?.(); adapter.close(); },
  };
}

for (const [platform, storage] of [['web', 'web'], ['ios', 'native-sqlite'], ['android', 'native-sqlite']]) {
  const h = fixture(platform, storage);
  try {
    const source = JSON.stringify(h.w.readWorkout(h.source));
    assert.ok(h.disabled('Save changes'));
    h.enter('Routine name', 'Revised');
    h.pressNamed('Move up, exercise 2, Row');
    assert.equal(h.field('Exercise 1').value, 'Row'); assert.equal(h.focused.at(-1), 'Exercise 1');
    h.press('Add exercise'); assert.equal(h.focused.at(-1), 'Exercise 3');
    h.enter('Exercise 3', 'Lunge');
    h.pressNamed('Remove exercise 2, Bench press');
    assert.equal(h.field('Exercise 2').value, 'Lunge'); assert.equal(h.focused.at(-1), 'Exercise 2');
    h.fault('write'); h.press('Save changes');
    assert.equal(h.w.readRoutines()[0].version, 1); assert.equal(h.field('Routine name').value, 'Revised');
    assert.ok(h.texts().some(text => typeof text === 'string' && text.includes('Try again')));
    h.fault(undefined); const before = h.writes(); h.saveTwice();
    assert.equal(h.writes(), before + 1, 'Repeated save events must commit once');
    assert.equal(h.w.readRoutines()[0].version, 2); assert.ok(h.disabled('Save changes'));
    assert.deepEqual(Array.from(h.w.readRoutines()[0].exercises), ['Row', 'Lunge']);
    assert.equal(JSON.stringify(h.w.readWorkout(h.source)), source);
    h.enter('Exercise 1', ''); h.press('Save changes');
    assert.ok(h.field('Exercise 1').errorText); assert.equal(h.w.readRoutines()[0].version, 2);
    h.press('Cancel changes'); assert.equal(h.field('Exercise 1').value, 'Row'); assert.equal(h.focused.at(-1), 'Routine name');
    h.enter('Routine name', 'Unsaved');
    h.press('Back to workouts');
    if (platform !== 'web') h.choose('Keep editing');
    assert.equal(h.navigated.length, 0); assert.equal(h.field('Routine name').value, 'Unsaved');
    const stored = h.w.readRoutines()[0];
    h.w.updateRoutine(stored.id, stored.version, { name: 'External change', exercises: ['Squat'] });
    h.press('Save changes'); assert.ok(h.disabled('Save changes'));
    assert.equal(h.field('Routine name').value, 'Unsaved');
    assert.equal(h.w.readRoutines()[0].name, 'External change');
    h.fault('read'); h.press('Cancel changes');
    assert.equal(h.field('Routine name').value, 'Unsaved', 'A failed reload must preserve unsaved text');
    assert.ok(h.disabled('Save changes'));
    h.fault(undefined);
    h.press('Reload saved routine');
    if (platform !== 'web') h.choose('Keep editing');
    assert.equal(h.field('Routine name').value, 'Unsaved');
    if (platform === 'web') h.responses.push(true);
    h.press('Reload saved routine');
    if (platform !== 'web') h.choose('Reload');
    assert.equal(h.field('Routine name').value, 'External change'); assert.ok(h.disabled('Save changes'));
    assert.equal(h.field('Exercise 1').value, 'Squat');
    if (platform === 'web') assert.equal(h.events.has('beforeunload'), false);
    h.enter('Routine name', 'Removed elsewhere'); h.w.deleteRoutine(stored.id); h.press('Save changes');
    assert.equal(h.field('Routine name').value, 'Removed elsewhere');
    if (platform === 'web') h.responses.push(true);
    h.press('Reload saved routine'); if (platform !== 'web') h.choose('Reload');
    assert.equal(h.w.readRoutines().length, 0); assert.equal(h.field('Routine name').value, 'Removed elsewhere');
    console.log(platform + ': routine editor reorder/add/remove, focus targets, save retries, duplicate taps, cancel, conflict and reload passed (synthetic UI)');
  } finally { h.close(); }
}
