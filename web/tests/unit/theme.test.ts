import { contrastRatio, palette, textPairs } from '../../src/theme/tokens';

describe('palette (FR-016)', () => {
  it('uses the five chosen colours', () => {
    expect(Object.values(palette)).toEqual(['#DA7F51', '#EBC8BC', '#EBE7DF', '#849367', '#11260B']);
  });
  it.each(textPairs)('text %s on %s meets WCAG AA (4.5:1)', (fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it('does not put white text on terracotta or sage', () => {
    expect(contrastRatio('#FFFFFF', palette.terracotta)).toBeLessThan(4.5);
    expect(contrastRatio('#FFFFFF', palette.sage)).toBeLessThan(4.5);
  });
});
