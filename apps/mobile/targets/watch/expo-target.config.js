/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'watch',
  name: 'HypertrophyIQWatch',
  displayName: 'HypertrophyIQ',
  bundleIdentifier: '.watch',
  deploymentTarget: '10.0',
  frameworks: ['HealthKit', 'SwiftUI'],
  entitlements: { 'com.apple.developer.healthkit': true },
};
