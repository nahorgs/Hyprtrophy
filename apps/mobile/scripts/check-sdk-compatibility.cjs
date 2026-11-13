// Installed SDK alignment and CSS safe-area contracts; not native runtime evidence.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const ts = require('typescript');
const app = require('../package.json');
const expo = require('expo/package.json');
const bundled = require('expo/bundledNativeModules.json');
const fingerprintRequire = createRequire(require.resolve('@expo/fingerprint/package.json'));
const semver = fingerprintRequire('semver');
assert.equal(semver.major(expo.version), 58);
assert.ok(semver.satisfies(process.versions.node, expo.engines.node));
for (const name of Object.keys(app.dependencies)) {
  if (!bundled[name]) continue;
  // Check versions actually resolved by the app, not the manifest ranges alone.
  const version = require(name + '/package.json').version;
  assert.ok(semver.satisfies(version, bundled[name]), name + ' does not match the installed Expo SDK: ' + version);
}
const moduleUnderTest = { exports: {} };
const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/safe-area-model.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
vm.runInNewContext(code, { module: moduleUnderTest, exports: moduleUnderTest.exports });
const { webSafeAreaPadding } = moduleUnderTest.exports;
const padding = webSafeAreaPadding({ padding: 20, paddingBottom: 8 }, ['bottom']);
assert.equal(padding.paddingBottom, 'calc(8px + env(safe-area-inset-bottom, 0px))');
assert.equal(padding.paddingTop, undefined);
assert.equal(webSafeAreaPadding({ paddingHorizontal: 12 }, ['left']).paddingLeft, 'calc(12px + env(safe-area-inset-left, 0px))');
assert.equal(webSafeAreaPadding({ paddingTop: '2%' }, ['top']).paddingTop, 'calc(2% + env(safe-area-inset-top, 0px))');
assert.equal(webSafeAreaPadding({}, ['top']).paddingTop, 'calc(0px + env(safe-area-inset-top, 0px))');
const metro = require('../metro.config');
const blocked = value => metro.resolver.blockList.some(pattern => pattern.test(value));
for (const separator of ['/', '\\']) {
  const location = parts => parts.join(separator);
  for (const folder of ['sdk58-backup-20261112', 'sdk58-trial-20261112', 'clean-install-example']) {
    const base = ['C:', 'app', '.expo', folder];
    assert.ok(blocked(location(base)), 'Metro must exclude disposable install roots');
    assert.ok(blocked(location([...base, 'node_modules', 'react', 'index.js'])));
  }
  assert.equal(blocked(location(['C:', 'app', 'node_modules', 'react', 'index.js'])), false);
  assert.equal(blocked(location(['C:', 'app', '.expo', '.virtual-metro-entry'])), false);
  assert.equal(blocked(location(['C:', 'app', 'src', 'ui.tsx'])), false);
}
console.log('SDK 58 alignment: supported Node, installed native dependency ranges, additive CSS safe-area padding and isolated Metro trees passed.');
