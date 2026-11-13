/** Viewport-relative motion, reversible without timers or scroll-direction state. */
export function cascadeRange(top: number, height: number, viewport: number, reduced = false) {
  if (reduced || ![top, height, viewport].every(Number.isFinite) || height <= 0 || viewport <= 0 || height > viewport * 0.95) return undefined;
  const edge = Math.min(88, viewport * 0.16, (height + viewport) / 4);
  return { inputRange: [top - viewport, top - viewport + edge, top + height - edge, top + height],
    outputRange: [8, 0, 0, -8] };
}
