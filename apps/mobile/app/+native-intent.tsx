import { safeNavigationPath } from '../src/navigation-input';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return safeNavigationPath(path);
}
