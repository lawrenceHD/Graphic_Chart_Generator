const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu;

/** `#rrggbb` or `#rgb` to the 0..1 channels of the Figma API; null for anything else. */
export function hexToRgb(hex: string): RGB | null {
  if (!HEX.test(hex)) return null;
  const digits = hex.length === 4 ? hex.slice(1).replace(/./gu, (d) => d + d) : hex.slice(1);
  const channel = (index: number): number =>
    Number.parseInt(digits.slice(index, index + 2), 16) / 255;
  return { r: channel(0), g: channel(2), b: channel(4) };
}
