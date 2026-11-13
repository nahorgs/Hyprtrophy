const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const defaults = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(defaults) ? defaults : defaults ? [defaults] : []),
  // Keep rollback/trial installs and temporary npm ci trees out of Metro's
  // crawler and watcher. Preserve .expo's generated virtual entry and types.
  /(?:^|[\\/])\.expo[\\/](?:sdk\d+-(?:backup|trial)-[^\\/]+|clean-install-[^\\/]+)(?:[\\/]|$)/,
];

module.exports = config;
