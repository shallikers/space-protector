/**
 * The ShalliGames letters drawn flat on a 2D canvas: a gold face over a dark
 * amber edge, offset to look raised. Used for the scores, the menu and messages,
 * and for the adverts in the Rain City backdrop.
 */
import { GLYPH_HEIGHT, GLYPHS } from './glyphs';

let paths: Map<string, Path2D> | null = null;

/** The letter outlines as canvas paths, built once when first needed. y is flipped, as the canvas counts down. */
function glyphPath(ch: string): Path2D | undefined {
  if (!paths) {
    paths = new Map();
    for (const [key, parts] of Object.entries(GLYPHS)) {
      const path = new Path2D();
      for (const part of parts) {
        for (const ring of [part.o, ...part.h]) {
          ring.forEach(([x, y], i) => (i ? path.lineTo(x, GLYPH_HEIGHT - y) : path.moveTo(x, GLYPH_HEIGHT - y)));
          path.closePath();
        }
      }
      paths.set(key, path);
    }
  }
  return paths.get(ch);
}

export interface TextStyle {
  anchor?: 'start' | 'middle' | 'end';
  /** The face colour. Without one, the face is the gold gradient. */
  face?: string | null;
  edge?: string;
  alpha?: number;
}

/** The gold gradient on a letter face. */
function goldGradient(ctx: CanvasRenderingContext2D, y: number, h: number): CanvasGradient {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#FFE08A');
  grad.addColorStop(0.5, '#FFC21F');
  grad.addColorStop(1, '#E09A10');
  return grad;
}

/** The width a string takes at a letter height. */
export function textWidth(str: string, h: number): number {
  const s = h / GLYPH_HEIGHT;
  return str.length * 1.28 * s - 0.28 * s;
}

/** Draws a string with its top at y, h tall. Returns its width. */
export function text2d(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, h: number, style: TextStyle = {}): number {
  const { anchor = 'start', face = null, edge = '#7A2E0C', alpha = 1 } = style;
  const s = h / GLYPH_HEIGHT;
  const advance = 1.28 * s;
  const w = textWidth(str, h);
  if (anchor === 'middle') x -= w / 2;
  else if (anchor === 'end') x -= w;
  ctx.save();
  ctx.globalAlpha = alpha;
  const gold = goldGradient(ctx, y, h);
  for (let i = 0; i < str.length; i++) {
    const p = glyphPath(str[i] ?? ' ');
    if (!p) continue;
    ctx.save();
    ctx.translate(x + i * advance + h * 0.035, y + h * 0.035);
    ctx.scale(s, s);
    ctx.fillStyle = edge;
    ctx.fill(p, 'evenodd');
    ctx.restore();
    ctx.save();
    ctx.translate(x + i * advance, y);
    ctx.scale(s, s);
    ctx.fillStyle = face ?? gold;
    ctx.fill(p, 'evenodd');
    ctx.restore();
  }
  ctx.restore();
  return w;
}

/** Draws one letter centred on cx, with its top at y. Used for the title letters on the radar. */
export function glyphAt(ctx: CanvasRenderingContext2D, ch: string, cx: number, y: number, h: number): void {
  const s = h / GLYPH_HEIGHT;
  const p = glyphPath(ch);
  if (!p) return;
  ctx.save();
  ctx.translate(cx - s * 0.5 + h * 0.035, y + h * 0.035);
  ctx.scale(s, s);
  ctx.fillStyle = '#7A2E0C';
  ctx.fill(p, 'evenodd');
  ctx.restore();
  ctx.save();
  ctx.translate(cx - s * 0.5, y);
  ctx.scale(s, s);
  ctx.fillStyle = goldGradient(ctx, y, h);
  ctx.fill(p, 'evenodd');
  ctx.restore();
}

/** A small printed label in Chakra Petch, as on the demo's help lines. */
export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size = 12, colour = '#C9A24A', align: CanvasTextAlign = 'left'): void {
  ctx.font = `700 ${size}px 'Chakra Petch', 'Arial Narrow', sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.letterSpacing = '3px';
  ctx.fillText(text, x, y);
  ctx.letterSpacing = '0px';
}
