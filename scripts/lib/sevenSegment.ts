// Draws house numbers as seven-segment glyphs in SVG, so labels need no installed fonts.
const SEGMENTS: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abdeg',
  '3': 'abcdg',
  '4': 'bcfg',
  '5': 'acdfg',
  '6': 'acdefg',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
  A: 'abcefg',
  B: 'cdefg',
  L: 'def',
  '-': 'g',
};

function segmentLine(segment: string, x: number, y: number, w: number, h: number): string {
  const half = h / 2;
  const lines: Record<string, [number, number, number, number]> = {
    a: [x, y, x + w, y],
    b: [x + w, y, x + w, y + half],
    c: [x + w, y + half, x + w, y + h],
    d: [x, y + h, x + w, y + h],
    e: [x, y + half, x, y + h],
    f: [x, y, x, y + half],
    g: [x, y + half, x + w, y + half],
  };
  const [x1, y1, x2, y2] = lines[segment];
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
}

/** SVG group with `text` centred on (cx, cy). */
export function sevenSegmentText(text: string, cx: number, cy: number, color: string, height = 16): string {
  const w = height * 0.5;
  const gap = height * 0.3;
  const glyphs = text.toUpperCase().split('').filter((c) => SEGMENTS[c]);
  const total = glyphs.length * w + (glyphs.length - 1) * gap;
  const x0 = cx - total / 2;
  const y0 = cy - height / 2;
  const body = glyphs
    .map((c, i) => SEGMENTS[c].split('').map((s) => segmentLine(s, x0 + i * (w + gap), y0, w, height)).join(''))
    .join('');
  const pad = 4;
  return `<rect x="${x0 - pad}" y="${y0 - pad}" width="${total + 2 * pad}" height="${height + 2 * pad}" fill="rgba(0,0,0,0.65)"/><g stroke="${color}" stroke-width="2.5" stroke-linecap="round">${body}</g>`;
}
