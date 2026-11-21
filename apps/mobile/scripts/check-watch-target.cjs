const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const plist = require('@expo/plist').default;

const root = path.resolve(__dirname, '..');
const config = JSON.parse(execFileSync(process.execPath, ['node_modules/expo/bin/cli', 'config', '--type', 'public', '--json'], {
  cwd: root, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024,
}));
const extension = config.extra?.eas?.build?.experimental?.ios?.appExtensions?.find(
  item => item.bundleIdentifier === 'com.nahorgs.hypertrophyiq.watch',
);
assert.equal(extension?.targetName, 'HypertrophyIQWatch');
assert.equal(extension?.entitlements?.['com.apple.developer.healthkit'], true);
const target = require(path.join(root, 'targets/watch/expo-target.config.js'));
assert.equal(target.type, 'watch');
assert.equal(target.bundleIdentifier, '.watch');
const info = plist.parse(fs.readFileSync(path.join(root, 'targets/watch/Info.plist'), 'utf8'));
assert.match(info.NSHealthShareUsageDescription, /heart rate/i);
assert.match(info.NSHealthUpdateUsageDescription, /Save workouts/i);
assert.deepEqual(info.WKBackgroundModes, ['workout-processing']);
console.log('Watch target config and HealthKit declarations: PASS');
