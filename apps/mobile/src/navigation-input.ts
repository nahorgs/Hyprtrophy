// An external route is data, not authority to perform an action.
// Reject malformed encoding before the router's query decoder is reached.
export function safeNavigationPath(input: unknown) {
  if (typeof input !== 'string' || input.length > 4096 || /[\u0000-\u001f\u007f\\]/.test(input)) return '/';
  try {
    decodeURIComponent(input);
    const url = new URL(input, 'hypertrophyiq://app');
    if (!['hypertrophyiq:', 'exp:', 'exps:'].includes(url.protocol)) return '/';
    let path = url.pathname;
    if (url.protocol === 'hypertrophyiq:' && url.host !== 'app') path = '/' + url.host + path;
    if (path.includes('/--/')) path = path.slice(path.indexOf('/--/') + 3);
    if (!['/', '/activity', '/nutrition', '/history', '/workout', '/routine', '/settings', '/profile', '/account'].includes(path)) return '/';
    for (const [key, value] of url.searchParams) {
      if (key === 'id' && /^[a-zA-Z0-9_-]{1,128}$/.test(value)) continue;
      if (key === 'day' && /^\d{4}-\d{2}-\d{2}$/.test(value)) continue;
      if (key === 'edit' && value === 'macros') continue;
      if (key === 'metric' && ['steps', 'calories', 'time', 'goals'].includes(value)) continue;
      return '/';
    }
    return path + url.search;
  } catch { return '/'; }
}
