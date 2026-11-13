// Real summary component and repositories, with synthetic hooks and UI ports.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');
const labelModule = { exports: {} };
vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/label-case.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { module: labelModule, exports: labelModule.exports });

for (const platform of ['web', 'native-sqlite']) {
  const a = loadAdapter(platform);
  try {
    const w = a.api;
    const record = (day, name, loadGrams) => {
      const id = w.startWorkout(day); const ex = w.addExercise(id, name);
      w.saveSet(id, ex.id, { position: 1, reps: 5, loadGrams }); w.finishWorkout(id);
    };
    record('2026-10-20', 'Row', 0); record('2026-10-21', 'Row', null);
    record('2026-08-20', 'Row', 20000); record('2026-10-20', 'Missing load', null);
    const before = JSON.stringify(w.exportWorkouts().sessions);
    let selected = { name: 'Row', day: '2026-10-31' };
    let days = 28;
    let tree;
    let hold = false;
    let failed = false;
    let last;
    let reads = 0;
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/exercise-progress.tsx'), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const ui = {
      Button: 'Button', Copy: 'Copy', Heading: 'Heading', usePalette: () => ({ text: '#171717', muted: '#646464' }),
      useLocalData(read) {
        if (!failed && !hold) { last = read(); reads++; }
        return { data: last, failed, refresh() { failed = false; hold = false; } };
      },
    };
    vm.runInNewContext(code, { module, exports: module.exports, Intl,
      require(name) {
        if (name === 'react/jsx-runtime') return require(name);
        if (name === 'react') return { useCallback: fn => fn, useState: () => [days, value => { days = value; }] };
        if (name === 'react-native') return { Text: 'Text', View: 'View', StyleSheet: { create: value => value } };
        if (name === './ui') return ui;
        if (name === './workouts') return w;
        if (name === './label-case') return labelModule.exports;
        throw new Error('Unexpected summary dependency: ' + name);
      },
    });
    function render() { tree = module.exports.ExerciseProgressSummary(selected); }
    function nodes(value) {
      if (Array.isArray(value)) return value.flatMap(nodes);
      if (!value?.props) return [];
      return [value, ...nodes(value.props.children)];
    }
    function texts() {
      return nodes(tree).filter(node => node.type === 'Copy').map(node =>
        Array.isArray(node.props.children) ? node.props.children.join('') : String(node.props.children));
    }
    function value(label) {
      const item = nodes(tree).find(node => typeof node.type === 'function' && node.props.label === label);
      return item?.props.value;
    }
    function button(label) {
      const found = nodes(tree).filter(node => node.type === 'Button' && node.props.label === label);
      assert.equal(found.length, 1); return found[0].props;
    }
    function press(label) { button(label).onPress(); render(); }
    w.saveWeightUnit('kg'); render();
    assert.equal(value('Highest logged load'), '0 kg'); assert.equal(value('Recorded volume'), '0 kg × reps');
    assert.equal(value('Saved sets'), '2'); assert.ok(texts().some(text => text.includes('1 of 2 sets have a recorded load')));
    assert.ok(button('28 days').selected); assert.ok(!button('84 days').selected);
    for (const node of nodes(tree)) if (node.type === 'Button' && node.props.accessibilityLabel) {
      assert.ok(node.props.accessibilityLabel.includes(node.props.label));
    }
    hold = true; press('84 days');
    assert.equal(value('Saved sets'), undefined, 'Old values must not be relabeled as the new range');
    assert.ok(texts().includes('Opening exercise progress…'));
    hold = false; render();
    assert.equal(value('Saved sets'), '3'); assert.equal(value('Highest logged load'), '20 kg');
    assert.equal(value('Recorded volume'), '100 kg × reps'); assert.ok(button('84 days').selected);
    w.saveWeightUnit('lb'); render();
    assert.ok(value('Highest logged load').endsWith(' lb')); assert.ok(value('Recorded volume').endsWith(' lb × reps'));
    assert.equal(w.exerciseProgress('Row', selected.day, 84).totals.highestLoadGrams, 20000, 'Display conversion must not rewrite canonical loads');
    failed = true; render(); assert.equal(value('Saved sets'), undefined);
    assert.ok(texts().some(text => text.includes('Saved workouts are unchanged')));
    const attempts = reads; press('Retry exercise progress'); assert.ok(reads > attempts); assert.equal(value('Saved sets'), '3');
    hold = true; selected = { name: 'Row', day: '2026-07-31' }; render();
    assert.equal(value('Saved sets'), undefined, 'Old values must not be relabeled as a new end date');
    hold = false; render(); assert.equal(value('Highest logged load'), undefined);
    assert.ok(texts().some(text => text.startsWith('No saved sets for this exercise')));
    selected = { name: 'Missing load', day: '2026-10-31' }; render();
    assert.equal(value('Highest logged load'), 'Not recorded'); assert.equal(value('Recorded volume'), 'Not recorded');
    assert.equal(value('Recorded reps'), '5');
    assert.equal(JSON.stringify(w.exportWorkouts().sessions), before, 'Summary interactions must leave workouts untouched');
    console.log(platform + ': summary range/date freshness, units, empty/missing/zero states, error retry and read-only UI passed (synthetic hooks)');
  } finally { a.close(); }
}
