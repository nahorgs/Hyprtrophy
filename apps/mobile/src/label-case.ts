const units = new Set(['kg', 'lb', 'cm', 'ft', 'in', 'mi', 'km', 'min', 'kcal', 'g', 'mm', 'm']);

/** Authored UI labels only. Never use this to normalize stored user names. */
export function labelCase(label: string): string {
  return label.replace(/\p{L}[\p{L}\p{N}]*/gu, (word, offset: number) => {
    const unit = units.has(word) && (label.trim() === word || label[offset - 1] === '(' ||
      /\d\s*$/.test(label.slice(0, offset)) || /^[\w\s/]+$/.test(label) && label.includes('/'));
    return unit ? word : word.charAt(0).toLocaleUpperCase() + word.slice(1);
  });
}
