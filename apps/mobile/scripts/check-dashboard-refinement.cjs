const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');
function load(file, imports = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, Intl,
    require: name => name in imports ? imports[name] : require(name) });
  return module.exports;
}
const { labelCase } = load('label-case.ts');
assert.equal(labelCase('energy burned'), 'Energy Burned');
assert.equal(labelCase('calories consumed'), 'Calories Consumed');
assert.equal(labelCase('Sign in with Apple'), 'Sign In With Apple');
assert.equal(labelCase('Load (kg)'), 'Load (kg)');
assert.equal(labelCase('8 kg'), '8 kg');
assert.equal(labelCase('MyFitnessPal'), 'MyFitnessPal');
const { caloriesFromMacros, calorieGoalProgress } = load('health-model.ts');
assert.equal(caloriesFromMacros({ proteinGrams: 118, carbGrams: 172, fatGrams: 54 }), 1646);
assert.equal(caloriesFromMacros({ proteinGrams: 0, carbGrams: 0, fatGrams: 0 }), 0);
assert.equal(caloriesFromMacros({ proteinGrams: 118 }), undefined);
assert.equal(caloriesFromMacros({ proteinGrams: Number.MAX_SAFE_INTEGER, carbGrams: 0, fatGrams: 0 }), undefined);
assert.equal(calorieGoalProgress(1646, 2000).remaining, 354);
assert.equal(calorieGoalProgress(1646, 2000).percentage, 82);
assert.equal(calorieGoalProgress(2400, 2000).remaining, -400);
assert.equal(calorieGoalProgress(undefined, 2000).remaining, undefined);
assert.equal(calorieGoalProgress(0, 2000).percentage, 0);
for (const goal of [undefined, 0, -1, Infinity, NaN, '2000']) assert.equal(calorieGoalProgress(1000, goal).goal, undefined);
assert.equal(calorieGoalProgress(1000, Number.MIN_VALUE).percentage, undefined, 'Do not render infinite percentages');
const { GoalProgress } = load('goal-progress.tsx', {
  'react-native': { StyleSheet: { create: value => value }, View: 'View' },
  './ui': { usePalette: () => ({ track: '#DDDDDD' }) },
});
const fill = (value, goal) => GoalProgress({ value, goal, color: '#800000' }).props.children.props.style[1].width;
assert.equal(fill(1000, 2000), '50%');
assert.equal(fill(2400, 2000), '100%');
assert.equal(fill(undefined, 2000), '0%');
assert.equal(fill(1000, undefined), '0%');
const { cascadeRange } = load('scroll-cascade-model.ts');
const range = cascadeRange(700, 144, 600);
assert.ok(range.inputRange.every((point, index, points) => index === 0 || point > points[index - 1]));
assert.equal(range.outputRange[0], 8);
assert.equal(range.outputRange[3], -8);
assert.equal(cascadeRange(700, 144, 600, true), undefined);
assert.equal(cascadeRange(0, 1000, 600), undefined, 'Do not translate a long form as one giant block');
for (const bad of [NaN, Infinity]) assert.equal(cascadeRange(bad, 100, 600), undefined);
function position(scroll) {
  const { inputRange: x, outputRange: y } = range;
  if (scroll <= x[0]) return y[0];
  for (let i = 1; i < x.length; i++) if (scroll <= x[i]) return y[i - 1] + (y[i] - y[i - 1]) * (scroll - x[i - 1]) / (x[i] - x[i - 1]);
  return y.at(-1);
}
const offsets = [0, 100, 140, 180, 450, 810, 850];
assert.deepEqual(offsets.map(position), offsets.slice().reverse().map(position).reverse(), 'Scroll reversal has no sticky direction/timer state');
for (const platform of ['web', 'native-sqlite']) {
  const adapter = loadAdapter(platform);
  try {
    const w = adapter.api;
    const id = w.startWorkout('2026-10-15');
    const exercise = w.addExercise(id, 'paused bench PRESS');
    w.saveSet(id, exercise.id, { position: 1, reps: 8, loadGrams: 20000 });
    const workout = JSON.stringify(w.readWorkout(id));
    w.saveGoals({ steps: 8000 });
    assert.equal(w.readGoals().caloriesConsumed, undefined, 'Older goals do not gain an invented calorie target');
    w.saveGoals({ ...w.readGoals(), caloriesConsumed: 2100 });
    assert.equal(w.readGoals().caloriesConsumed, 2100);
    assert.equal(w.readGoals().steps, 8000);
    const saved = JSON.stringify(w.readGoals());
    for (const value of [0, -1, Infinity, NaN, '2100', Number.MAX_SAFE_INTEGER + 1]) {
      assert.throws(() => w.saveGoals({ steps: 8000, caloriesConsumed: value }));
      assert.equal(JSON.stringify(w.readGoals()), saved);
    }
    w.saveGoals({ steps: 8000 });
    assert.equal(w.readGoals().caloriesConsumed, undefined, 'Clearing the optional calorie target is supported');
    assert.equal(JSON.stringify(w.readWorkout(id)), workout, 'Goal changes never rewrite user exercise names or sets');
    assert.throws(() => w.saveMacros('2026-10-15', { caloriesConsumed: 2100 }), 'Goal-only field stays out of recorded macro totals');
  } finally { adapter.close(); }
}
console.log('Dashboard refinement: calorie target validation/preservation in both adapters, unknown/zero/above-goal progress, label units and reversible/reduced-motion cascade bounds passed.');

const fixtureBase = path.resolve(__dirname, '../.expo');
fs.mkdirSync(fixtureBase, { recursive: true });
const fixture = fs.mkdtempSync(path.join(fixtureBase, 'calorie-goal-'));
let persisted;
try {
  const database = path.join(fixture, 'goals.sqlite');
  persisted = loadAdapter('native-sqlite', database);
  persisted.api.saveGoals({ steps: 8500, caloriesConsumed: 2350 });
  persisted.close(); persisted = undefined;
  persisted = loadAdapter('native-sqlite', database);
  assert.equal(persisted.api.readGoals().caloriesConsumed, 2350, 'Calorie target survives closing/reopening the real SQLite file');
  assert.equal(persisted.api.readGoals().steps, 8500);
} finally {
  persisted?.close();
  if (path.dirname(fs.realpathSync(fixture)) !== fs.realpathSync(fixtureBase) || fs.lstatSync(fixture).isSymbolicLink()) throw new Error('Refusing cleanup outside generated fixture');
  fs.rmSync(fixture, { recursive: true });
}

// Execute the real goal editor with synthetic UI ports; no live user records.
const scopes = { activity: [], editor: [], nutrition: [] };
let scope = 'activity'; let cursor = 0;
const react = { useEffect() {}, createRef: () => ({ current: null }), useRef(initial) { return react.useState(() => ({ current: initial }))[0]; }, useState(initial) {
  const state = scopes[scope]; const slot = cursor++;
  if (!(slot in state)) state[slot] = typeof initial === 'function' ? initial() : initial;
  return [state[slot], value => { state[slot] = typeof value === 'function' ? value(state[slot]) : value; }];
} };
const { ActivityPanel, NutritionPanel } = load('imported-metrics.tsx', {
  './app-modal': { AppModal: 'Modal' },
  react,
  'react-native': { View: 'View', Text: 'Text', Pressable: 'Pressable', Modal: 'Modal', ScrollView: 'ScrollView', KeyboardAvoidingView: 'KeyboardAvoidingView',
    Platform: { OS: 'web' }, StyleSheet: { create: value => value }, useWindowDimensions: () => ({ width: 390, fontScale: 1 }) },
  './health-model': { caloriesFromMacros, calorieGoalProgress }, './label-case': { labelCase },
  './icon': { Icon: 'Icon' }, './scroll-cascade': { Cascade: 'Cascade' }, './goal-progress': { GoalProgress: 'GoalProgress' },
  './metric-visuals': { GoalRing: 'GoalRing' },
  './glass': { GlassSheen: 'GlassSheen', useGlass: () => ({}) },
  './motion': { useReducedMotion: () => true },
  './distance': { useDistanceReading: () => ({ text: 'Unrecorded', spoken: 'Unrecorded', unit: 'mi' }), DistancePreferenceError: 'DistancePreferenceError' },
  './distance-model': { metersPerMile: 1609.344 },
  './ui': { Button: 'Button', Field: 'Field', Heading: 'Heading', Copy: 'Copy', Card: 'Card', IconBadge: 'IconBadge', usePalette: () => ({}) },
});
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  return [tree, ...nodes(tree.props?.children)];
}
let failSave = true; let saved;
scope = 'activity'; cursor = 0;
const panel = ActivityPanel({ goals: { steps: 8000 }, initialDetail: 'goals', onSaveGoals: value => {
  if (failSave) throw new Error('Storage full'); saved = value;
} });
const editor = nodes(panel).find(node => typeof node.type === 'function' && node.type.name === 'MetricsEditor');
assert.ok(editor);
function renderEditor() { scope = 'editor'; cursor = 0; return editor.type(editor.props); }
function field(tree) { return nodes(tree).find(node => node.type === 'Field' && node.props.label === 'Calorie Target (kcal)'); }
function save(tree) { nodes(tree).find(node => node.type === 'Button' && node.props.label === 'Save goals').props.onPress(); }
let tree = renderEditor(); let errorFocusCount = 0;
field(tree).props.inputRef.current = { focus: () => errorFocusCount++ };
field(tree).props.onChangeText('0'); tree = renderEditor(); save(tree);
assert.match(field(renderEditor()).props.errorText, /positive target/, 'Invalid target is associated with its named field for focus and announcement');
save(renderEditor());
assert.equal(errorFocusCount, 2, 'Every invalid submission returns focus to the named field, including identical retries');
tree = renderEditor(); field(tree).props.onChangeText('2200'); tree = renderEditor(); save(tree);
tree = renderEditor(); assert.equal(field(tree).props.value, '2200', 'Failed save retains typed calorie target');
assert.ok(nodes(tree).some(node => node.type === 'Copy' && node.props.alert && String(node.props.children).includes('retry')));
assert.equal(saved, undefined);
failSave = false; save(tree);
assert.equal(saved.caloriesConsumed, 2200);
assert.equal(saved.steps, 8000);
scope = 'activity'; cursor = 0;
const unavailable = ActivityPanel({ initialDetail: 'goals', goalsUnavailable: true, onSaveGoals() { throw new Error('Must not save unreadable goals'); } });
assert.equal(nodes(unavailable).some(node => typeof node.type === 'function' && node.type.name === 'MetricsEditor'), false);
assert.ok(nodes(unavailable).some(node => node.type === 'Button' && node.props.disabled));
scopes.activity.length = 0;
scopes.manual = [];
let failActivitySave = true; let recorded; let removed = 0;
const activityProps = {
  manualActivity: { steps: 4000, distanceMeters: 1609.344 }, activity: { steps: 4000, distanceMeters: 1609.344, source: 'Manual entry' },
  onSaveGoals() {}, onSaveActivity(value) { if (failActivitySave) throw Error('Disk full'); recorded = value; },
  onDeleteActivity() { removed++; },
};
scope = 'activity'; cursor = 0;
let activityTree = ActivityPanel(activityProps);
nodes(activityTree).find(node => node.type === 'Button' && node.props.label === 'Edit activity').props.onPress();
scope = 'activity'; cursor = 0; activityTree = ActivityPanel(activityProps);
const manualEditor = nodes(activityTree).find(node => typeof node.type === 'function' && node.type.name === 'ActivityEditor');
assert.ok(manualEditor, 'Manual activity editor opens with saved readings');
function renderManual() { scope = 'manual'; cursor = 0; return manualEditor.type(manualEditor.props); }
function manualField(tree, label) { return nodes(tree).find(node => node.type === 'Field' && node.props.label === label); }
function manualAction(tree, label) { nodes(tree).find(node => node.type === 'Button' && node.props.label === label).props.onPress(); }
let manualTree = renderManual();
assert.equal(manualField(manualTree, 'Distance (mi)').props.value, '1');
let stepsFocus = 0;
manualField(manualTree, 'Steps').props.inputRef.current = { focus: () => stepsFocus++ };
manualField(manualTree, 'Steps').props.onChangeText('1.5');
manualAction(renderManual(), 'Save activity');
assert.match(manualField(renderManual(), 'Steps').props.errorText, /whole number/);
assert.equal(stepsFocus, 1);
manualField(renderManual(), 'Steps').props.onChangeText('4500');
manualAction(renderManual(), 'Save activity');
assert.equal(recorded, undefined);
assert.equal(manualField(renderManual(), 'Steps').props.value, '4500', 'Failed write keeps editor draft');
failActivitySave = false;
manualAction(renderManual(), 'Save activity');
assert.equal(recorded.steps, 4500);
assert.equal(recorded.distanceMeters, 1609.344, 'Unchanged displayed distance keeps exact stored meters');
manualAction(renderManual(), 'Remove manual entry');
assert.equal(removed, 0, 'Removal requires an explicit second action');
manualAction(renderManual(), 'Remove activity');
assert.equal(removed, 1);
console.log('Calorie target persisted SQLite reopen and goal-editor invalid/write-failure/retry paths passed.');

const { greetingPeriod, profileGreeting } = load('profile-model.ts');
for (let hour = 0; hour < 24; hour++) {
  const period = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : 'evening';
  assert.equal(greetingPeriod(hour), period);
  assert.equal(profileGreeting('mAc', hour), 'Good ' + period + ', mAc!');
}
for (const hour of [-1, 24, NaN, Infinity]) assert.equal(greetingPeriod(hour), 'afternoon');
let theme = 'light';
const { GreetingSymbol } = load('greeting-symbol.tsx', {
  'react-native': { View: 'View' },
  'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path' },
  './profile-model': { greetingPeriod }, './theme': { useTheme: () => ({ scheme: theme }) },
});
for (theme of ['light', 'dark']) {
  const shapes = new Set();
  for (const hour of [7, 14, 20]) {
    const glyph = GreetingSymbol({ hour });
    assert.equal(glyph.props['aria-hidden'], true, 'Time symbol stays decorative');
    const shape = glyph.props.children.props.children.props;
    shapes.add(shape.d);
    const red = parseInt(shape.stroke.slice(1, 3), 16), blue = parseInt(shape.stroke.slice(5, 7), 16);
    assert.ok(hour === 20 ? blue > red : red > blue, 'Moon is cool and suns are warm');
  }
  assert.equal(shapes.size, 3, 'Sunrise, full sun and crescent have distinct shapes');
}
function renderNutrition(props) { scope = 'nutrition'; cursor = 0; return NutritionPanel(props); }
const nutritionProps = { goals: { caloriesConsumed: 2000 }, nutrition: { proteinGrams: 118, carbGrams: 172, fatGrams: 54 } };
scopes.nutrition = [];
const home = renderNutrition(nutritionProps);
assert.equal(nodes(home).some(node => node.type === 'Button' && ['Details', 'Edit Target', 'Set Target'].includes(node.props.label)), false);
assert.ok(nodes(home).some(node => node.type === 'GoalRing' && node.props.value === 1646), 'Home retains the calculated calorie progress ring');
scopes.nutrition = []; let openedTarget = false;
const nutritionPage = renderNutrition({ ...nutritionProps, onSaveMacros() {}, onOpenGoals() { openedTarget = true; } });
nodes(nutritionPage).find(node => node.type === 'Button' && node.props.label === 'Edit Target').props.onPress();
assert.equal(openedTarget, true);
nodes(nutritionPage).find(node => node.type === 'Button' && node.props.label === 'Details').props.onPress();
assert.ok(nodes(renderNutrition({ ...nutritionProps, onSaveMacros() {} })).some(node => typeof node.type === 'function' && node.type.name === 'MetricsEditor'));
console.log('Greeting periods/symbol colors and Home-versus-Nutrition action placement passed.');
