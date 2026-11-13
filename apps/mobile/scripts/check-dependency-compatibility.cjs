// Exercise SDK 58's actual query codec and Fingerprint's overridden matcher/hash path.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const routerRequire = createRequire(require.resolve('expo-router/package.json'));
const fingerprintRequire = createRequire(require.resolve('@expo/fingerprint/package.json'));
const { stringifySearchParams } = routerRequire('./build/utils/queryParams');
const { parseQueryParams, safelyDecodeURIComponent } = routerRequire('./build/fork/getStateFromPath-forks');
const { Minimatch } = fingerprintRequire('minimatch');
const matcher = fingerprintRequire('./build/utils/Path');
const { normalizeOptionsAsync } = fingerprintRequire('./build/Options');
const { createFingerprintFromSourcesAsync } = fingerprintRequire('./build/hash/Hash');

async function check() {
  const params = { day: '2026-11-12', id: 'set_1', note: 'caf\u00e9 day+plus', literal: '%2F' };
  assert.deepEqual({ ...parseQueryParams('/workout?' + stringifySearchParams(params), { name: 'workout' }) }, params);
  assert.deepEqual({ ...parseQueryParams('/?tag=one&tag=two&empty=&flag', { name: 'test' }) },
    { tag: ['one', 'two'], empty: '', flag: '' });
  assert.deepEqual({ ...parseQueryParams('/?' + stringifySearchParams({ tag: ['one', null, undefined], skip: undefined }), { name: 'test' }) },
    { tag: ['one', ''] });
  assert.equal(safelyDecodeURIComponent('caf%C3%A9'), 'caf\u00e9');
  assert.equal(safelyDecodeURIComponent('%C3'), '%C3');
  assert.equal(parseQueryParams('/?note=' + '%FF'.repeat(5000), { name: 'test' }).note.length, 5000);
  const hostile = parseQueryParams('/?__proto__=value&constructor=other', { name: 'test' });
  assert.equal(Object.getPrototypeOf(hostile), null); assert.equal(hostile.__proto__, 'value');
  assert.equal(Object.prototype.polluted, undefined);
  const lock = JSON.parse(fs.readFileSync(path.join(__dirname, '../package-lock.json'), 'utf8'));
  assert.equal(routerRequire('./package.json').dependencies['query-string'], undefined);
  assert.equal(Object.keys(lock.packages).some(name => /(^|\/)node_modules\/(query-string|decode-uri-component)$/.test(name)), false,
    'The vulnerable chain must not remain in the locked dependency tree');

  assert.equal(fingerprintRequire('minimatch/package.json').version, '11.0.8');
  const dot = new Minimatch('**/.expo/**', { dot: true });
  assert.equal(dot.pattern, '**/.expo/**'); assert.equal(dot.negate, false); assert.ok(dot.match('app/.expo/cache.json'));
  const ignores = ['**/.expo/**', '!**/.expo/keep.json'];
  assert.equal(matcher.isIgnoredPath('app/.expo/cache.json', ignores), true);
  assert.equal(matcher.isIgnoredPath('app/.expo/keep.json', ignores), false);
  assert.equal(matcher.isIgnoredPath('../../app/.expo/cache.json', ignores), true);
  assert.equal(matcher.isIgnoredPath('src/workouts.ts', ignores), false);
  assert.equal(matcher.toPosixPath(path.join('app', 'src', 'ui.tsx')), 'app/src/ui.tsx');
  const matches = matcher.buildPathMatchObjects(['build/**', '!build/keep.json']);
  assert.equal(matcher.isIgnoredPathWithMatchObjects('build/generated.json', matches), true);
  assert.equal(matcher.isIgnoredPathWithMatchObjects('build/keep.json', matches), false);
  assert.equal(matcher.buildDirMatchObjects(matches).some(item => item.match('build')), false);

  const base = path.resolve(__dirname, '../.expo'); fs.mkdirSync(base, { recursive: true });
  const fixture = fs.mkdtempSync(path.join(base, 'dependency-fixture-'));
  try {
    fs.mkdirSync(path.join(fixture, 'ignored'));
    fs.writeFileSync(path.join(fixture, 'source.ts'), 'export const value = 1;\n');
    fs.writeFileSync(path.join(fixture, 'ignored/generated.ts'), 'generated one\n');
    const options = await normalizeOptionsAsync(fixture, { ignorePaths: ['ignored/**'], sourceSkips: 0 });
    const sources = [{ type: 'file', filePath: 'source.ts', reasons: ['synthetic'] },
      { type: 'file', filePath: 'ignored/generated.ts', reasons: ['synthetic'] }];
    const first = await createFingerprintFromSourcesAsync(sources, fixture, options);
    assert.ok(first.sources.find(source => source.filePath === 'source.ts').hash);
    assert.equal(first.sources.find(source => source.filePath === 'ignored/generated.ts').hash, null);
    fs.writeFileSync(path.join(fixture, 'ignored/generated.ts'), 'generated two\n');
    assert.equal((await createFingerprintFromSourcesAsync(sources, fixture, options)).hash, first.hash);
    fs.writeFileSync(path.join(fixture, 'source.ts'), 'export const value = 2;\n');
    assert.notEqual((await createFingerprintFromSourcesAsync(sources, fixture, options)).hash, first.hash);
  } finally {
    const target = path.resolve(fixture);
    assert.equal(path.dirname(target), base); assert.ok(path.basename(target).startsWith('dependency-fixture-'));
    fs.rmSync(target, { recursive: true, force: true });
  }
  console.log('SDK 58 compatibility: actual Router query round-trips/malformed values, removed decoder chain, Fingerprint ignore/negation and included/ignored file hashes passed.');
}
check().catch(error => { console.error(error); process.exitCode = 1; });
