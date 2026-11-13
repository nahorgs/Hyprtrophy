const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const moduleUnderTest = { exports: {} };
const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/navigation-input.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
vm.runInNewContext(code, { module: moduleUnderTest, exports: moduleUnderTest.exports, URL });
const { safeNavigationPath: safe } = moduleUnderTest.exports;
assert.equal(safe('hypertrophyiq://workout?id=abc_123'), '/workout?id=abc_123');
assert.equal(safe('hypertrophyiq://routine?id=abc_123'), '/routine?id=abc_123');
assert.equal(safe('/nutrition?day=2026-10-15&edit=macros'), '/nutrition?day=2026-10-15&edit=macros');
assert.equal(safe('/profile'), '/profile');
assert.equal(safe('hypertrophyiq://account'), '/account');
assert.equal(safe('exp://127.0.0.1:8081/--/history'), '/history');
for (const input of [null, 'https://attacker.example/workout?id=x', 'javascript:alert(1)',
  '/workout?id=%C3', '/workout?id=%zz', '/workout?id=' + '%FF'.repeat(20000),
  '/settings?delete=true', '/routine?id=../secret', '/routine?id=abc&version=999', '/workout?id=x&unexpected=y', '/settings#\nmalicious',
  '//evil.example/settings', '/workout?id=../secret', '/account?access_token=untrusted', '/account?code=untrusted']) assert.equal(safe(input), '/');
console.log('Navigation: supported links retained; malformed, oversized, external and action-like inputs rejected.');
