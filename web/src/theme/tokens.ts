// The user's palette (FR-016) and the roles it plays (research §8).
export const palette = {
  terracotta: '#DA7F51',
  blush: '#EBC8BC',
  offWhite: '#EBE7DF',
  sage: '#849367',
  forest: '#11260B',
} as const;

export const roles = {
  background: palette.offWhite,
  text: palette.forest,
  primary: palette.terracotta,
  onPrimary: palette.forest,
  accent: palette.sage,
  onAccent: palette.forest,
  surface: palette.blush,
  outline: palette.forest,
} as const;

/** Text/background pairs the site uses, which must meet WCAG AA for normal text (4.5:1). */
export const textPairs: [fg: string, bg: string][] = [
  [roles.text, roles.background],
  [roles.text, roles.surface],
  [roles.onPrimary, roles.primary],
  [roles.onAccent, roles.accent],
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
