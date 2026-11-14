export function assertBrowserWriteAccess() { /* SQLite serializes native writes. */ }
export function beginBrowserWriteAccess(_changed: (message: string) => void) { return () => {}; }
