// Execute the actual platform adapters with disposable file/share/DOM ports.
// These checks cannot establish the behavior of an installed native share sheet.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { loadAdapter } = require('./check-data.cjs');

function load(name, ports) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', name), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, Date, ...ports });
  return module.exports;
}

function nativeHarness() {
  const files = new Map();
  const folder = 'cache/hypertrophyiq-exports';
  let exists = false;
  let failure;
  let available = true;
  let share = async () => {};
  let write;
  const calls = [];
  function step(name) {
    calls.push(name);
    if (failure === name) { failure = undefined; throw new Error('Disposable ' + name + ' failure'); }
  }
  class Directory {
    constructor(cache, name) {
      step('directory constructor');
      assert.equal(cache, 'cache'); assert.equal(name, 'hypertrophyiq-exports');
      this.uri = folder;
    }
    get exists() { step('directory exists'); return exists; }
    create() { step('directory create'); exists = true; }
    delete() {
      step('directory delete'); exists = false;
      for (const uri of files.keys()) if (uri.startsWith(folder + '/')) files.delete(uri);
    }
  }
  class File {
    constructor(parent, name) { step('file constructor'); this.uri = parent.uri + '/' + name; }
    get exists() { step('file exists'); return files.has(this.uri); }
    create() { step('file create'); files.set(this.uri, ''); }
    write(json) {
      step('file write');
      if (write) return write().then(() => { files.set(this.uri, json); });
      files.set(this.uri, json);
    }
    delete() { step('file delete'); files.delete(this.uri); }
  }
  const api = load('workout-sharing.ts', { require: name => {
    if (name === 'expo-file-system') return { Directory, File, Paths: { cache: 'cache' } };
    assert.equal(name, 'expo-sharing');
    return {
      isAvailableAsync: async () => { step('availability'); return available; },
      shareAsync: async (uri, options) => {
        step('share');
        assert.equal(options.mimeType, 'application/json');
        assert.equal(options.UTI, 'public.json');
        assert.ok(files.has(uri), 'Share must see a written file');
        return share(files.get(uri));
      },
    };
  } });
  return { api, files, calls, folder,
    fail: name => { failure = name; },
    available: value => { available = value; },
    onShare: action => { share = action; },
    onWrite: action => { write = action; },
    stale: () => { exists = true; files.set(folder + '/old.json', 'stale training record'); },
  };
}

function webHarness() {
  const urls = new Map();
  const links = new Set();
  const timers = [];
  const downloads = [];
  let failure;
  let id = 0;
  function step(name) {
    if (failure === name) { failure = undefined; throw new Error('Disposable ' + name + ' failure'); }
  }
  const api = load('workout-sharing.web.ts', {
    Blob,
    URL: {
      createObjectURL: blob => { step('URL create'); const url = 'blob:fixture-' + ++id; urls.set(url, blob); return url; },
      revokeObjectURL: url => { urls.delete(url); },
    },
    setTimeout: (action, delay) => { assert.equal(delay, 1000); timers.push(action); },
    document: {
      body: { appendChild: link => { step('append'); links.add(link); } },
      createElement: tag => {
        step('element create'); assert.equal(tag, 'a');
        return {
          click() { step('click'); downloads.push({ blob: urls.get(this.href), name: this.download }); },
          remove() { step('remove'); links.delete(this); },
        };
      },
    },
  });
  return { api, urls, links, downloads, fail: name => { failure = name; },
    flush: () => { while (timers.length) timers.shift()(); } };
}

async function check() {
  // Constructor and filesystem faults must release the module's duplicate guard.
  for (const fault of ['directory constructor', 'directory exists', 'directory delete', 'directory create',
    'file constructor', 'file create', 'file write', 'file exists', 'file delete', 'availability', 'share']) {
    const h = nativeHarness();
    h.stale(); h.fail(fault);
    await assert.rejects(h.api.shareWorkoutExport('{"fixture":true}'));
    await h.api.shareWorkoutExport('{"retry":true}');
    assert.equal(h.files.size, 0, fault + ': retry must clean export files');
  }
  const unavailable = nativeHarness();
  unavailable.available(false);
  await assert.rejects(unavailable.api.shareWorkoutExport('{}'));
  unavailable.available(true);
  await unavailable.api.shareWorkoutExport('{}');

  const writing = nativeHarness();
  let resolveWrite;
  let enteredWrite;
  const writeStarted = new Promise(resolve => { enteredWrite = resolve; });
  writing.onWrite(() => new Promise(resolve => { resolveWrite = resolve; enteredWrite(); }));
  const exporting = writing.api.shareWorkoutExport('{"async":true}');
  await writeStarted;
  assert.equal(writing.calls.includes('share'), false, 'Share must await SDK 58 File.write');
  await writing.api.cleanupWorkoutExports();
  assert.equal(writing.files.size, 1, 'Startup cleanup must not delete a pending write');
  await assert.rejects(writing.api.shareWorkoutExport('{}'), /already open/);
  resolveWrite(); await exporting;
  assert.equal(writing.calls.filter(name => name === 'share').length, 1);
  assert.equal(writing.files.size, 0);
  const rejectedWrite = nativeHarness();
  rejectedWrite.onWrite(() => Promise.reject(new Error('Disposable async write failure')));
  await assert.rejects(rejectedWrite.api.shareWorkoutExport('{}'));
  assert.equal(rejectedWrite.calls.includes('share'), false); assert.equal(rejectedWrite.files.size, 0);
  rejectedWrite.onWrite(undefined); await rejectedWrite.api.shareWorkoutExport('{}');

  // Startup cleanup removes only the owned export cache, never unrelated files.
  const stale = nativeHarness();
  stale.stale(); stale.files.set('cache/unrelated.json', 'keep');
  stale.fail('directory delete');
  await assert.rejects(stale.api.cleanupWorkoutExports());
  assert.ok(stale.files.has(stale.folder + '/old.json'));
  await stale.api.cleanupWorkoutExports();
  assert.equal(stale.files.size, 1); assert.equal(stale.files.get('cache/unrelated.json'), 'keep');

  const active = nativeHarness();
  let finish;
  let entered;
  const opened = new Promise(resolve => { entered = resolve; });
  active.onShare(() => new Promise(resolve => { finish = resolve; entered(); }));
  const pending = active.api.shareWorkoutExport('{"active":true}');
  await opened;
  assert.equal(typeof finish, 'function');
  await active.api.cleanupWorkoutExports();
  assert.equal(active.files.size, 1, 'Launch cleanup must not delete a file while sharing');
  await assert.rejects(active.api.shareWorkoutExport('{}'), /already open/);
  finish(); await pending;
  assert.equal(active.files.size, 0);

  for (const fault of ['URL create', 'element create', 'append', 'click', 'remove']) {
    const h = webHarness(); h.fail(fault);
    await assert.rejects(h.api.shareWorkoutExport('{}'));
    h.flush();
    assert.equal(h.urls.size, 0, fault + ': object URL must be revoked');
    await h.api.shareWorkoutExport('{"retry":true}'); h.flush();
    assert.equal(h.urls.size, 0);
  }

  // Export bytes match persisted sessions, drafts, routines and historical snapshots.
  // Neither exporting nor a failed share may mutate either storage adapter.
  for (const platform of ['web', 'native-sqlite']) {
    const a = loadAdapter(platform);
    try {
      const w = a.api;
      const done = w.startWorkout('2026-10-15');
      const exercise = w.addExercise(done, 'Row & press');
      w.saveSet(done, exercise.id, { position: 1, reps: 8, loadGrams: 0, rir: 0 });
      w.finishWorkout(done);
      const routine = w.saveRoutineFromWorkout(done, 'Personal routine');
      const draft = w.startRoutineWorkout(routine.id, '2026-10-16');
      w.saveSet(draft, w.readWorkout(draft).exercises[0].id, { position: 1, reps: 5, loadGrams: null, rir: null });
      const before = JSON.stringify([w.readWorkout(done), w.readWorkout(draft), w.readRoutines()]);
      const json = JSON.stringify(w.exportWorkouts(), null, 2);
      const exported = JSON.parse(json);
      assert.deepEqual(Object.keys(exported).sort(), ['exportedAt', 'loadUnit', 'routines', 'schemaVersion', 'sessions']);
      assert.equal(exported.schemaVersion, 2); assert.equal(exported.loadUnit, 'g');
      assert.equal(JSON.stringify(exported.sessions), JSON.stringify([w.readWorkout(done), w.readWorkout(draft)]));
      assert.equal(JSON.stringify(exported.routines), JSON.stringify(w.readRoutines()));
      const native = nativeHarness();
      native.onShare(bytes => { assert.equal(bytes, json); });
      await native.api.shareWorkoutExport(json);
      native.fail('share'); await assert.rejects(native.api.shareWorkoutExport(json));
      assert.equal(native.files.size, 0);
      const web = webHarness();
      await web.api.shareWorkoutExport(json);
      assert.equal(web.downloads[0].name, 'hypertrophyiq-workouts.json');
      assert.equal(await web.downloads[0].blob.text(), json);
      assert.equal(web.downloads[0].blob.type, 'application/json');
      assert.equal(web.links.size, 0); web.flush(); assert.equal(web.urls.size, 0);
      assert.equal(JSON.stringify([w.readWorkout(done), w.readWorkout(draft), w.readRoutines()]), before);
      console.log(platform + ': exact export bytes, draft/snapshot preservation and failed-share recovery passed');
    } finally { a.close(); }
  }
  console.log('Sharing adapters: constructor/storage/share/DOM failures, retries, duplicate guard and scoped cleanup passed (synthetic ports).');
}

check().catch(error => { console.error(error); process.exitCode = 1; });
