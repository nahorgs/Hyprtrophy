const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const file = path.resolve(__dirname, '../app/account.tsx');
const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
} }).outputText;
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return tree && typeof tree === 'object' ? [tree, ...nodes(tree.props?.children)] : [];
}
function fixture(provider = 'email') {
  const slots = [];
  let cursor = 0;
  let prompt;
  const calls = [];
  const mocks = {
    react: { useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], next => { slots[index] = next; }];
    }, useEffect() {} },
    'react-native': { ActivityIndicator: 'ActivityIndicator', Alert: { alert(...args) { prompt = args; } },
      Platform: { OS: 'ios' }, StyleSheet: { create: value => value }, Text: 'Text', TextInput: 'TextInput', View: 'View' },
    'expo-router': { useRouter: () => ({ canGoBack: () => false, replace() {} }) },
    '../src/account-provider': { useAccount: () => ({ state: { phase: 'signed-in', provider, user: { email: 'test@example.test' } },
      deleteAccount(...args) { calls.push(args); }, signOut() {} }) },
    '../src/apple-account-button': { AppleAccountButton: 'AppleAccountButton' },
    '../src/ui': { Button: 'Button', Card: 'Card', Copy: 'Copy', Heading: 'Heading', Page: 'Page', Title: 'Title',
      usePalette: () => ({ text: '#111', background: '#fff', edge: '#777', muted: '#666', accent: '#800000' }) },
  };
  const box = { exports: {} };
  vm.runInNewContext(code, { module: box, exports: box.exports, process: { env: {} },
    require: name => name === 'react/jsx-runtime' ? require(name) : mocks[name] ?? (() => { throw Error('Unexpected import: ' + name); })(),
  }, { filename: file });
  const render = () => { cursor = 0; return nodes(box.exports.default()); };
  const button = (tree, label) => tree.find(node => node.type === 'Button' && node.props.label === label);
  return { render, button, calls, get prompt() { return prompt; } };
}

let f = fixture();
f.button(f.render(), 'Delete account').props.onPress();
let tree = f.render();
assert.equal(f.button(tree, 'Keep data on this device').props.selected, true);
assert.equal(f.button(tree, 'Erase data on this device').props.selected, false);
f.button(tree, 'Permanently delete account').props.onPress();
assert.equal(f.calls.length, 0, 'Opening the native confirmation cannot delete anything');
assert.ok(f.prompt[1].includes('device data will stay'));
f.prompt[2][0].onPress?.();
assert.equal(f.calls.length, 0, 'Cancel preserves account and local data');
f.prompt[2][1].onPress();
assert.equal(f.calls[0][1], false, 'Keep is the default');

f = fixture();
f.button(f.render(), 'Delete account').props.onPress();
tree = f.render();
f.button(tree, 'Erase data on this device').props.onPress();
tree = f.render();
assert.equal(f.button(tree, 'Erase data on this device').props.selected, true);
f.button(tree, 'Permanently delete account').props.onPress();
assert.ok(f.prompt[1].includes('data saved in this app'));
assert.equal(f.calls.length, 0);
f.prompt[2][1].onPress();
assert.equal(f.calls[0][1], true, 'The explicit erase choice reaches the service');

f = fixture('apple');
f.button(f.render(), 'Delete account').props.onPress();
tree = f.render();
assert.equal(tree.some(node => node.type === 'TextInput'), false, 'Apple deletion does not ask for an app password');
f.button(tree, 'Continue with Apple to delete').props.onPress();
assert.equal(f.prompt[2][1].text, 'Continue with Apple');
f.prompt[2][1].onPress();
assert.deepEqual(f.calls[0], ['', false], 'Apple deletion continues through native reauthentication with keep-data default');
console.log('Account deletion UI: keep default, erase selection and destructive confirmation passed');
