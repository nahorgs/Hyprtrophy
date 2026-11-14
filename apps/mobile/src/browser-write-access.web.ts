let owned = false;
let release: (() => void) | undefined;
let requesting = false;
let users = 0;
let generation = 0;
const listeners = new Set<(message: string) => void>();
let message = 'Preparing safe editing…';
function publish(value: string) { message = value; for (const listener of listeners) listener(value); }

export function assertBrowserWriteAccess() {
  if (!owned) throw new Error('Editing is active in another tab, or safe editing is unavailable. Return to this tab and retry.');
}

// Hold a browser-managed exclusive lock across synchronous localStorage writes.
// Only the visible tab can acquire it. Closing/crashing the tab releases the lock.
export function beginBrowserWriteAccess(changed: (message: string) => void) {
  users++; listeners.add(changed); changed(message);
  const cycle = generation;
  const acquire = () => {
    if (owned || requesting || document.visibilityState === 'hidden') return;
    if (!navigator.locks) { publish('This browser cannot coordinate safe editing. Use a current browser; saved data remains readable.'); return; }
    requesting = true;
    void navigator.locks.request('hypertrophyiq-local-writer-v1', { ifAvailable: true }, async lock => {
      requesting = false;
      if (cycle !== generation || !users || document.visibilityState === 'hidden') return;
      if (!lock) { publish('Another tab is editing. Close it or switch away from it, then return here to retry. Saved data remains readable.'); return; }
      owned = true; publish(''); window.dispatchEvent(new Event('hypertrophyiq-data-changed'));
      await new Promise<void>(resolve => { release = resolve; });
      owned = false; release = undefined;
    }).catch(() => { requesting = false; owned = false; publish('Safe editing could not start. Saved data is unchanged. Reload this tab to retry.'); });
  };
  const visibility = () => {
    if (document.visibilityState === 'hidden') { owned = false; release?.(); publish('Return to this tab to edit.'); }
    else acquire();
  };
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('focus', acquire);
  const timer = window.setInterval(acquire, 1500);
  acquire();
  return () => {
    listeners.delete(changed); users--; document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('focus', acquire); clearInterval(timer);
    if (!users) { generation++; owned = false; release?.(); }
  };
}
