// Execute the installed SDK 58 hook with synthetic context/effect/navigation ports.
// Queued dispatches run only after the test screen has committed its new state.
const fs = require('node:fs');
const vm = require('node:vm');

exports.createNavigationHarness = function (onNavigate) {
  let prevented = false;
  let listener;
  const cleanups = [];
  const queued = [];
  const context = {};
  const preloaded = {};
  const setter = (_id, value) => { prevented = value; };
  const navigation = {
    addListener(name, action) {
      if (name !== 'removePrevented') throw new Error('Unexpected removal event');
      listener = action; return () => { listener = undefined; };
    },
    dispatch(action) { queued.push(action); },
  };
  function effect(action) { const cleanup = action(); if (cleanup) cleanups.push(cleanup); }
  const react = { useId: () => 'synthetic-route', use: value => value === context ? setter : value === preloaded ? false : undefined,
    useEffect: effect, useCallback: action => action };
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('expo-router/build/react-navigation/core/usePreventRemove'), 'utf8'), {
    module, exports: module.exports, process: { env: { NODE_ENV: 'production' } },
    require(name) {
      if (name === 'react') return react;
      if (name.endsWith('/removalPrevention')) return { ScreenRemovalPreventionSetterContext: context };
      if (name.endsWith('/useLatestCallback')) return action => action;
      if (name.endsWith('/IsPreloadedContext')) return { IsPreloadedContext: preloaded };
      if (name.endsWith('/useClientLayoutEffect')) return { useClientLayoutEffect: effect };
      if (name.endsWith('/useNavigation')) return { useNavigation: () => navigation };
      if (name.endsWith('/usePreventBeforeUnload')) return { usePreventBeforeUnload: () => () => {} };
      throw new Error('Unexpected SDK navigation dependency: ' + name);
    },
  });
  function navigate(action) {
    if (prevented) listener?.({ data: { action } }); else onNavigate(action);
  }
  return {
    usePreventRemove: module.exports.usePreventRemove,
    beginRender() { for (const cleanup of cleanups.splice(0).reverse()) cleanup(); },
    commit() { for (const action of queued.splice(0)) navigate(action); },
    navigate,
  };
};
