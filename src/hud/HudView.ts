/**
 * The cockpit frame and the console, drawn on a 2D canvas behind everything:
 * the purple panel, the chamfered frame round the play window, the raised
 * console ledge, and the radar with the plates either side.
 *
 * The radar shows the whole world, centred on the camera: the terrain, an icon
 * for each district, the title letters on the title screen, the men, the
 * invaders and the ship, and the brackets that mark the part on screen.
 */
import type { BackdropView } from '../backdrop/BackdropView';
import { INFRA_Y } from '../backdrop/pen';
import { PINF } from '../backdrop/BackdropView';
import type { Play } from '../game/Play';
import type { Shell } from '../game/Shell';
import { VH, VW, WORLD, type World, wrapX } from '../game/world';
import { tuning } from '../tuning';
import { glyphAt } from '../letters/text2d';
import type { RadarIcon } from '../themes/themes';
import { PLATE_W, RAD_H, RAD_W, RAD_X, RAD_Y, STAGE_H, STAGE_W, WS } from './layout';

const ICON_COLOURS = ['#FFC21F', '#7CFF6B', '#FF86C4', '#5FE8FF', '#D6DBE6'];

/** Draws a bevelled edge round a box, lit from above. */
export function bevel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, b: number): void {
  const P = (pts: ReadonlyArray<readonly [number, number]>, col: string): void => {
    c.fillStyle = col;
    c.beginPath();
    pts.forEach(([a, bb], i) => (i ? c.lineTo(a, bb) : c.moveTo(a, bb)));
    c.fill();
  };
  P([[x - b, y - b], [x + w + b, y - b], [x + w, y], [x, y]], '#0D0618');
  P([[x - b, y - b], [x, y], [x, y + h], [x - b, y + h + b]], '#150A28');
  P([[x - b, y + h + b], [x, y + h], [x + w, y + h], [x + w + b, y + h + b]], '#8F78C4');
  P([[x + w + b, y - b], [x + w + b, y + h + b], [x + w, y + h], [x + w, y]], '#7360A0');
}

function drawIcon(c: CanvasRenderingContext2D, k: RadarIcon, rx: number, ry: number): void {
  switch (k) {
    case 'house':
      c.fillRect(rx - 6, ry - 8, 12, 8);
      c.beginPath();
      c.moveTo(rx - 8, ry - 8);
      c.lineTo(rx, ry - 15);
      c.lineTo(rx + 8, ry - 8);
      c.fill();
      break;
    case 'cross':
      c.fillRect(rx - 2, ry - 12, 4, 12);
      c.fillRect(rx - 9, ry - 16, 18, 3);
      c.fillRect(rx - 1.5, ry - 24, 3, 18);
      break;
    case 'spire':
      c.beginPath();
      c.moveTo(rx, ry - 22);
      c.lineTo(rx + 4, ry - 2);
      c.lineTo(rx - 4, ry - 2);
      c.fill();
      break;
    case 'tee':
      c.fillRect(rx - 1, ry - 20, 2, 20);
      c.fillRect(rx - 8, ry - 21, 16, 2);
      break;
    case 'tree':
      c.beginPath();
      c.arc(rx, ry - 9, 6, 0, Math.PI * 2);
      c.fill();
      c.fillRect(rx - 1, ry - 4, 2, 4);
      break;
    case 'flat':
      c.fillRect(rx - 10, ry - 9, 20, 9);
      break;
    case 'tower':
      c.fillRect(rx - 3, ry - 20, 6, 20);
      c.fillRect(rx - 10, ry - 6, 20, 6);
      break;
    case 'dish':
      c.beginPath();
      c.ellipse(rx, ry - 10, 7, 3, -0.5, Math.PI, 0);
      c.fill();
      c.fillRect(rx - 1, ry - 10, 2, 8);
      break;
    case 'tank':
      c.fillRect(rx - 8, ry - 12, 7, 12);
      c.fillRect(rx + 1, ry - 10, 7, 10);
      break;
    case 'dome':
      c.beginPath();
      c.arc(rx, ry - 2, 7, Math.PI, 0);
      c.fill();
      break;
    case 'saucer':
      c.beginPath();
      c.ellipse(rx, ry - 5, 10, 3, -0.2, 0, Math.PI * 2);
      c.fill();
      break;
  }
}

export class HudView {
  readonly #c: CanvasRenderingContext2D;
  readonly #panel: CanvasGradient;
  #pulseT = 1;
  /** The radar's red flash when the ship is lost, counting down. */
  #lostFlash = 0;

  constructor(ctx: CanvasRenderingContext2D, private readonly world: World, private readonly play: Play, private readonly shell: Shell, private readonly backdrop: BackdropView) {
    this.#c = ctx;
    const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    g.addColorStop(0, '#2A0F4A');
    g.addColorStop(1, '#0A0B2E');
    this.#panel = g;
    play.bomb.detonated.connect(() => {
      this.#pulseT = 0;
    });
    play.shipLost.connect(() => {
      this.#lostFlash = tuning.danger.radarFlash;
    });
  }

  draw(realDt: number): void {
    const c = this.#c;
    c.clearRect(0, 0, STAGE_W, STAGE_H);
    c.fillStyle = this.#panel;
    c.fillRect(0, 0, STAGE_W, STAGE_H);
    const { x, y, w, h } = WS;
    c.fillStyle = '#0D0618';
    c.beginPath();
    const frame = [[x + 28, y - 10], [x + w - 28, y - 10], [x + w + 10, y + 28], [x + w + 10, y + h - 28], [x + w - 28, y + h + 10], [x + 28, y + h + 10], [x - 10, y + h - 28], [x - 10, y + 28]] as const;
    frame.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.fill();
    c.strokeStyle = '#8F78C4';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 10, y + 28);
    c.lineTo(x + 28, y - 10);
    c.lineTo(x + w - 28, y - 10);
    c.lineTo(x + w + 10, y + 28);
    c.stroke();
    // the console: a clearly raised ledge with a lit top edge and a shadow on the screen frame
    const sh = c.createLinearGradient(0, 596, 0, 612);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = sh;
    c.fillRect(0, 590, STAGE_W, 14);
    c.fillStyle = '#3A2466';
    c.fillRect(0, 604, STAGE_W, 8);
    c.fillStyle = '#B9A6E8';
    c.fillRect(0, 603, STAGE_W, 2);
    const front = c.createLinearGradient(0, 612, 0, 720);
    front.addColorStop(0, '#24124A');
    front.addColorStop(1, '#100A26');
    c.fillStyle = front;
    c.fillRect(0, 612, STAGE_W, 108);
    c.fillStyle = '#05030C';
    c.fillRect(0, 716, STAGE_W, 4);
    bevel(c, RAD_X, RAD_Y, RAD_W, RAD_H, 7);
    this.#radar(realDt);
    for (const px of [24, RAD_X + RAD_W + 22]) {
      bevel(c, px, RAD_Y, PLATE_W, RAD_H, 5);
      c.fillStyle = '#0A0B2E';
      c.fillRect(px, RAD_Y, PLATE_W, RAD_H);
    }
  }

  /** The radar's x for a world position: the camera sits in the middle. */
  radarX(x: number): number {
    return RAD_X + (wrapX(x - this.world.camX + WORLD / 2) / WORLD) * RAD_W;
  }

  #radar(realDt: number): void {
    const c = this.#c, look = this.backdrop.look, play = this.play, mode = this.shell.mode, camX = this.world.camX;
    const sx = (x: number): number => this.radarX(x);
    const sy = (y: number): number => RAD_Y + RAD_H / 2 - (y / VH) * RAD_H;
    c.save();
    c.beginPath();
    c.rect(RAD_X, RAD_Y, RAD_W, RAD_H);
    c.clip();
    c.fillStyle = '#06081C';
    c.fillRect(RAD_X, RAD_Y, RAD_W, RAD_H);
    c.beginPath();
    c.moveTo(RAD_X, RAD_Y + RAD_H);
    for (let i = 0; i <= 140; i++) {
      const wx = camX - WORLD / 2 + (i / 140) * WORLD;
      const hy = this.backdrop.hillAt(wx * PINF);
      c.lineTo(RAD_X + (i / 140) * RAD_W, RAD_Y + RAD_H - 4 - (INFRA_Y - hy) * 0.35 - 4);
    }
    c.lineTo(RAD_X + RAD_W, RAD_Y + RAD_H);
    c.closePath();
    c.globalAlpha = 0.16;
    c.fillStyle = look.radar;
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = look.radar;
    c.lineWidth = 1.2;
    c.stroke();
    look.icons.forEach((icon, d) => {
      c.fillStyle = ICON_COLOURS[d] ?? '#FFFFFF';
      c.globalAlpha = 0.75;
      drawIcon(c, icon, sx((d + 0.5) * VW), RAD_Y + RAD_H - 8);
      c.globalAlpha = 1;
    });
    // On the title screen the radar shows the game's name, fixed in place. It does not scroll with the world.
    if (mode === 'home' || mode === 'splash') for (const t of this.shell.title) glyphAt(c, t.ch, RAD_X + (t.x / WORLD) * RAD_W, RAD_Y + (RAD_H - 26) / 2, 26);
    c.fillStyle = '#FFE08A';
    // Men on the ground sit on the bottom row. A man parachuting in shows at his height.
    for (const m of play.men) {
      if (!m.alive) continue;
      // On the ground, along the radar's foot. In the air, at his height, kept inside the radar.
      const ground = m.onGround || m.state === 'targeted' || m.state === 'beamed';
      c.fillRect(sx(m.x) - 1.5, ground ? RAD_Y + RAD_H - 5 : Math.max(RAD_Y + 1, sy(m.y) - 1.5), 3, 3);
    }
    c.fillStyle = '#7CFF6B';
    for (const l of play.landers) if (l.alive && !l.mutant) c.fillRect(sx(l.hitX) - 2, sy(l.y) - 2, 4, 4);
    c.fillStyle = '#B45CFF';
    for (const l of play.landers) if (l.alive && l.mutant) c.fillRect(sx(l.hitX) - 2, sy(l.y) - 2, 4, 4);
    c.fillStyle = '#FF3A3A';
    for (const e of play.eggs) if (e.alive) c.fillRect(sx(e.x) - 3, sy(e.y) - 3, 6, 6);
    c.fillStyle = '#FF6A9A';
    for (const d of play.swarm.darts) if (d.alive) c.fillRect(sx(d.x) - 1.5, sy(d.y) - 1.5, 3, 3);
    if (mode === 'play' && play.ship.alive) {
      c.fillStyle = '#FFFFFF';
      c.fillRect(sx(play.ship.x) - 3, sy(play.ship.y) - 3, 6, 6);
    }
    c.strokeStyle = '#5FE8FF';
    c.lineWidth = 2;
    for (const [bx, sg] of [[RAD_X + RAD_W / 2 - RAD_W / 10, 1], [RAD_X + RAD_W / 2 + RAD_W / 10, -1]] as const) {
      c.beginPath();
      c.moveTo(bx + 8 * sg, RAD_Y + 4);
      c.lineTo(bx, RAD_Y + 4);
      c.lineTo(bx, RAD_Y + RAD_H - 4);
      c.lineTo(bx + 8 * sg, RAD_Y + RAD_H - 4);
      c.stroke();
    }
    if (this.#pulseT < 1) {
      this.#pulseT += realDt / 0.8;
      const r = this.#pulseT * RAD_W * 0.6;
      c.strokeStyle = `rgba(255,210,138,${1 - this.#pulseT})`;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(RAD_X + RAD_W / 2, RAD_Y + RAD_H / 2, r, r * 0.3, 0, 0, Math.PI * 2);
      c.stroke();
    }
    if (this.#lostFlash > 0) {
      // A red flash that strobes as it fades.
      this.#lostFlash = Math.max(0, this.#lostFlash - realDt);
      const k = this.#lostFlash / tuning.danger.radarFlash;
      c.fillStyle = `rgba(255,60,60,${(0.15 + 0.35 * (Math.sin(this.#lostFlash * tuning.danger.radarStrobe) > 0 ? 1 : 0.3)) * k})`;
      c.fillRect(RAD_X, RAD_Y, RAD_W, RAD_H);
    }
    c.restore();
  }
}
