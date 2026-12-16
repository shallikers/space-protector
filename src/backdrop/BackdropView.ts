/**
 * The backdrop: a 2D painting behind the 3D play, in two canvas layers.
 *
 * The far layer holds the sky, stars, sky features and sky activity. The far
 * blasts are drawn by WebGL between the two layers, so they rise from behind
 * the back range. The near layer holds the ranges or strips, the sea, the low
 * hills, the five districts and the ground.
 *
 * Switching theme rebuilds the ranges from the same seed, draws the strips once
 * and sets the sky.
 */
import { tuning } from '../tuning';
import { THEMES, type ThemeId, type ThemeLook } from '../themes/themes';
import { LENF, PF, VH, VW, WORLD, rel, relF } from '../game/world';
import { DISTRICTS, type District } from './districts';
import { dataLines, drawSea, holograms, rain, seaExtras, skyFeatures, smokeLayer } from './effects';
import { GB, INFRA_Y, bg, hexA, setInk, setPen } from './pen';
import { ParkMiller, buildRange, type Range } from './range';
import { SkyActs } from './skyActs';
import { STRIPS, drawStrip, makeStrip, type Strip } from './strips';

const P = tuning.parallax;
/** The districts' layer: it scrolls at this share of the camera, and is this long. */
export const PINF = P.districts;
export const LEN_I = WORLD * PINF;

/** A glow of light from an explosion, fading over its life. */
export interface Flash {
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
}

const BACKDROP_SEED = 11;
/** The ranges are first built for the demo's original theme, so the stars and hills always come out the same. */
const FIRST_FAR = { colours: ['#6C6888', '#28243C', '#CFCBE0'], snow: 0.86, height: 110, shape: { harmonics: 40, lowK: 3, rough: 1.05, sharp: 1.45 } } as const;
const FIRST_MID = { colours: ['#5A4479', '#1C132E', '#B9A6C4'], snow: 0, height: 80, shape: { harmonics: 40, lowK: 2, rough: 0.95, sharp: 1.4 } } as const;

function ranges(look: Pick<ThemeLook, 'far' | 'middle'>): { far: Range; mid: Range; rnd: ParkMiller } {
  const rnd = new ParkMiller(BACKDROP_SEED);
  const f = look.far, m = look.middle;
  const far = buildRange(rnd, LENF, GB - 58, f.height, 34, f.colours, f.snow, f.shape);
  const mid = buildRange(rnd, WORLD * P.middle, GB - 42, m.height, 38, m.colours, m.snow, m.shape);
  return { far, mid, rnd };
}

/** A district drawn small for the radar. The picture is drawn at twice its size, for sharpness. `footX` and `footY` are where its origin, the middle of its foot, sits in the picture. */
export interface DistrictPicture {
  canvas: HTMLCanvasElement;
  footX: number;
  footY: number;
}

/** How big the radar's district pictures are drawn, against the districts as they are drawn in the backdrop: twice the size they show at. */
const PICTURE_DRAW = 2 * tuning.radar.pictures;

export class BackdropView {
  readonly #far: CanvasRenderingContext2D;
  readonly #near: CanvasRenderingContext2D;
  readonly #stars: [number, number, number, number][];
  readonly #hills: number[] = [];
  readonly #acts = new SkyActs();
  #look: ThemeLook = THEMES.valley;
  #farRange!: Range;
  #midRange!: Range;
  #districts: readonly District[] = DISTRICTS.valley;
  #strips: { far: Strip | null; back: Strip | null; mid: Strip | null } = { far: null, back: null, mid: null };
  #sky!: CanvasGradient;
  /** The radar's small picture of each district, made when first asked for after a theme change. */
  #pictures: readonly DistrictPicture[] | null = null;

  constructor(far: CanvasRenderingContext2D, near: CanvasRenderingContext2D) {
    this.#far = far;
    this.#near = near;
    // the stars and hills follow on from the first ranges in the random sequence
    const { rnd } = ranges({ far: FIRST_FAR, middle: FIRST_MID });
    this.#stars = Array.from({ length: 230 }, () => [rnd.next() * VW, rnd.next() * 360, rnd.next() < 0.15 ? 2.2 : 1.3, 0.3 + rnd.next() * 0.6]);
    for (let x = 0; x <= LEN_I; x += 136) this.#hills.push(INFRA_Y - rnd.next() * 14);
    this.#hills[this.#hills.length - 1] = this.#hills[0] ?? INFRA_Y;
    this.apply('valley');
  }

  /**
   * Each district drawn once, small, for the radar: the same picture as in the
   * backdrop, still, and cropped to what is drawn. Made again after a theme change.
   */
  districtPictures(): readonly DistrictPicture[] {
    if (this.#pictures) return this.#pictures;
    const scale = P.districtScale * this.#look.scale * P.foreground * PICTURE_DRAW;
    this.#pictures = this.#districts.map((district) => {
      // Drawn on a roomy canvas first, then cropped to the parts that were drawn.
      const w = Math.ceil(VW * 1.6 * scale), h = Math.ceil(VH * scale);
      const work = document.createElement('canvas');
      work.width = w;
      work.height = h;
      const ctx = work.getContext('2d', { willReadFrequently: true });
      if (!ctx) return { canvas: work, footX: 0, footY: 0 };
      const keep = setPen(ctx);
      ctx.translate(w / 2, h - 2);
      ctx.scale(scale, scale);
      setInk(null);
      district(0);
      setPen(keep);
      const data = ctx.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if ((data[(y * w + x) * 4 + 3] ?? 0) < 24) continue;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
      if (x1 < 0) return { canvas: work, footX: w / 2, footY: h - 2 };
      const canvas = document.createElement('canvas');
      canvas.width = x1 - x0 + 1;
      canvas.height = y1 - y0 + 1;
      canvas.getContext('2d')?.drawImage(work, -x0, -y0);
      return { canvas, footX: w / 2 - x0, footY: h - 2 - y0 };
    });
    return this.#pictures;
  }

  get look(): ThemeLook {
    return this.#look;
  }

  /** The height of the low hills at a place on the districts' layer. The radar draws its terrain from this. */
  hillAt(u: number): number {
    const wx = ((u % LEN_I) + LEN_I) % LEN_I, i = Math.floor(wx / 136), t = (wx - i * 136) / 136;
    const a = this.#hills[i] ?? INFRA_Y, b = this.#hills[Math.min(i + 1, this.#hills.length - 1)] ?? INFRA_Y;
    return a + (b - a) * (0.5 - Math.cos(t * Math.PI) / 2);
  }

  /** Switches theme: the ranges rebuilt from the same seed, the strips drawn once, the districts and sky set. */
  apply(id: ThemeId): void {
    const look = THEMES[id];
    this.#look = look;
    const { far, mid } = ranges(look);
    this.#farRange = far;
    this.#midRange = mid;
    this.#districts = DISTRICTS[id];
    this.#pictures = null;
    const strip = (name: ThemeLook['farStrip'], len: number): Strip | null => {
      if (!name) return null;
      const paint = STRIPS[name];
      return makeStrip(len, (l) => paint(l, look));
    };
    this.#strips = { far: strip(look.farStrip, LENF), back: strip(look.backStrip, WORLD * P.back), mid: strip(look.middleStrip, WORLD * P.middle) };
    const sky = this.#far.createLinearGradient(0, 0, 0, VH);
    sky.addColorStop(0, look.sky[0]);
    sky.addColorStop(0.62, look.sky[1]);
    sky.addColorStop(1, look.sky[2]);
    this.#sky = sky;
    this.#acts.reset();
  }

  /** Draws both layers for the camera at `cam` and time `t`, with the glows of near and far explosions. */
  draw(cam: number, t: number, flashes: readonly Flash[], farFlashes: readonly Flash[], shake: readonly [number, number]): void {
    const look = this.#look;
    const glow = (list: readonly Flash[], toX: (x: number) => number, mode: GlobalCompositeOperation = 'lighter', gain = 1): void => {
      bg.globalCompositeOperation = mode;
      for (const f of list) {
        const x = toX(f.x) + VW / 2, y = VH / 2 - f.y, a = f.life / f.max;
        const gr = bg.createRadialGradient(x, y, 0, x, y, f.r);
        gr.addColorStop(0, `rgba(255,190,120,${0.55 * a * gain})`);
        gr.addColorStop(0.5, `rgba(255,79,168,${0.18 * a * gain})`);
        gr.addColorStop(1, 'rgba(255,79,168,0)');
        bg.fillStyle = gr;
        bg.fillRect(x - f.r, y - f.r, f.r * 2, f.r * 2);
      }
      bg.globalCompositeOperation = 'source-over';
    };
    const farX = (x: number): number => relF(x, cam), nearX = (x: number): number => rel(x, cam);

    // far layer: sky, stars, sky features and activity, and the light of far explosions in the sky
    setPen(this.#far);
    bg.save();
    bg.translate(shake[0], -shake[1]);
    bg.fillStyle = this.#sky;
    bg.fillRect(-20, -20, VW + 40, VH + 40);
    const so = (cam * P.stars) % VW; // a world's worth of stars is exactly one view wide
    for (const [sx, sy, size, bright] of this.#stars) {
      bg.fillStyle = `rgba(221,232,255,${bright * look.stars})`;
      bg.fillRect((((sx - so) % VW) + VW) % VW, sy, size, size);
    }
    skyFeatures(look, cam);
    this.#acts.update(look.acts, cam, t);
    this.#acts.draw(cam, t);
    glow(farFlashes, farX);
    bg.restore();

    // near layer, drawn over the far explosions. The far blasts tint the back range.
    setPen(this.#near);
    bg.clearRect(0, 0, VW, VH);
    bg.save();
    bg.translate(shake[0], -shake[1]);
    if (this.#strips.far) drawStrip(this.#strips.far, cam, PF, GB - 58);
    else this.#layer(this.#farRange, cam, PF);
    glow(farFlashes, farX, 'source-atop', 0.55);
    if (this.#strips.back) drawStrip(this.#strips.back, cam, P.back, look.backBase ?? GB - 50);
    if (look.holograms) holograms(cam, t);
    if (look.smoke) smokeLayer(cam, t);
    if (look.dataLines) dataLines(cam, t);
    if (look.middleKind === 'sea') {
      drawSea(look, cam, t);
      seaExtras(look, this.#strips.back, cam, t);
    } else if (this.#strips.mid) drawStrip(this.#strips.mid, cam, P.middle, GB - 42);
    else this.#layer(this.#midRange, cam, P.middle);
    glow(flashes, nearX);
    const ic = cam * PINF;
    if (look.hills) {
      bg.fillStyle = look.hills;
      bg.beginPath();
      bg.moveTo(-20, VH + 20);
      for (let x = -20; x <= VW + 20; x += 8) bg.lineTo(x, this.hillAt(ic + x - VW / 2));
      bg.lineTo(VW + 20, VH + 20);
      bg.closePath();
      bg.fill();
    }
    const scale = P.districtScale * look.scale * P.foreground;
    this.#districts.forEach((district, d) => {
      const u = (d + 0.5) * VW * PINF;
      const sx = ((((u - ic) % LEN_I) + LEN_I * 1.5) % LEN_I) - LEN_I / 2 + VW / 2;
      if (sx < -VW * 0.4 || sx > VW * 1.4) return;
      bg.save();
      bg.translate(sx, INFRA_Y + 4);
      bg.scale(scale, scale);
      setInk(null);
      district(t);
      bg.restore();
    });
    // a quiet band where the men walk
    const qb = bg.createLinearGradient(0, GB - 40, 0, GB);
    qb.addColorStop(0, hexA(look.ground, 0));
    qb.addColorStop(1, hexA(look.ground, 0.6));
    bg.fillStyle = qb;
    bg.fillRect(-20, GB - 40, VW + 40, 40);
    bg.fillStyle = look.ground;
    bg.fillRect(-20, GB, VW + 40, VH - GB + 20);
    bg.fillStyle = look.lip;
    bg.fillRect(-20, GB, VW + 40, 2);
    if (look.rain) rain(t, `rgba(190,200,220,${look.rain})`);
    bg.restore();
  }

  /** Draws a range's faces, scrolled for parallax p, at its three copies. */
  #layer(range: Range, cam: number, p: number): void {
    const off = (((cam * p) % range.len) + range.len) % range.len;
    for (const k of [-1, 0, 1]) {
      const dx = -off + k * range.len;
      if (dx > VW || dx + range.len < 0) continue;
      for (const f of range.faces) {
        bg.fillStyle = f.c;
        bg.strokeStyle = f.c;
        bg.lineWidth = 0.7;
        bg.beginPath();
        f.p.forEach((q, i) => (i ? bg.lineTo((q[0] ?? 0) + dx, q[1] ?? 0) : bg.moveTo((q[0] ?? 0) + dx, q[1] ?? 0)));
        bg.closePath();
        bg.fill();
        bg.stroke();
      }
    }
  }
}
