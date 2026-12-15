/**
 * The stage: a 1280 by 720 design surface, scaled to fit any screen and centred.
 *
 * It is a stack of canvases, back to front:
 *   hud   the cockpit frame, console and radar (2D)
 *   bg    the far backdrop: sky, stars and sky activity (2D)
 *   far   the far blasts behind the back range (WebGL)
 *   bgn   the near backdrop: ranges, sea, districts and ground (2D)
 *   gl    the play: ship, invaders, men, letters and blasts (WebGL)
 *   con   the console's 3D models (WebGL)
 *   ovl   the text over everything (2D)
 * The play window's canvases are clipped to the frame's cut corners.
 */
import type { PointerSurface } from '../input/InputLayer';
import { CONSOLE_H, CONSOLE_Y, STAGE_H, STAGE_W, WS } from '../hud/layout';

export interface StageCanvases {
  hud: HTMLCanvasElement;
  bg: HTMLCanvasElement;
  far: HTMLCanvasElement;
  bgn: HTMLCanvasElement;
  gl: HTMLCanvasElement;
  con: HTMLCanvasElement;
  ovl: HTMLCanvasElement;
}

export class Stage implements PointerSurface {
  readonly element: HTMLDivElement;
  readonly canvases: StageCanvases;

  constructor(root: HTMLElement) {
    const stage = document.createElement('div');
    stage.id = 'stage';
    stage.setAttribute('role', 'application');
    stage.setAttribute('aria-label', 'Space Protector. Use the keyboard to play. Tap the menu to choose, or tap elsewhere for the next theme.');
    root.append(stage);
    this.element = stage;
    const make = (id: string, w: number, h: number): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.id = id;
      c.width = w;
      c.height = h;
      stage.append(c);
      return c;
    };
    this.canvases = {
      hud: make('hud', STAGE_W, STAGE_H),
      bg: make('bg', WS.w, WS.h),
      far: make('far', WS.w, WS.h),
      bgn: make('bgn', WS.w, WS.h),
      gl: make('gl', WS.w, WS.h),
      con: make('con', STAGE_W, CONSOLE_H),
      ovl: make('ovl', STAGE_W, STAGE_H),
    };
    this.canvases.con.style.top = `${CONSOLE_Y}px`;
    this.fit();
    window.addEventListener('resize', () => this.fit());
  }

  /** The scale that fits the stage inside the window. */
  get scale(): number {
    return Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  }

  fit(): void {
    this.element.style.transform = `scale(${this.scale}) translate(-50%,-50%)`;
  }

  /** Turns a point on the page into design pixels on the stage. */
  toDesign(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.element.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * STAGE_W, y: ((clientY - r.top) / r.height) * STAGE_H };
  }

  /** Shows a message in place of the game, when the 3D view cannot start. */
  fail(message: string): void {
    const note = document.createElement('div');
    note.id = 'fail';
    note.textContent = message;
    this.element.append(note);
  }
}
