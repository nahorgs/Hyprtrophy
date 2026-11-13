export type SafeEdge = 'top' | 'right' | 'bottom' | 'left';

// Router 58 publishes zero web insets; CSS environment values own web spacing.
export function webSafeAreaPadding(style: Record<string, unknown>, edges: readonly SafeEdge[]) {
  const result: Record<string, string> = {};
  for (const edge of edges) {
    const property = 'padding' + edge[0].toUpperCase() + edge.slice(1);
    const axis = edge === 'top' || edge === 'bottom' ? 'paddingVertical' : 'paddingHorizontal';
    const base = style[property] ?? style[axis] ?? style.padding ?? 0;
    const padding = typeof base === 'number' ? base + 'px' : String(base);
    result[property] = `calc(${padding} + env(safe-area-inset-${edge}, 0px))`;
  }
  return result;
}
