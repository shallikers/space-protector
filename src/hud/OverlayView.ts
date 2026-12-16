/**
 * The text over the play window: the score and level in play, the high score
 * on the title screen, the splash, the title menu and its help lines, the
 * messages across the middle, and the theme's name for a moment when it changes.
 *
 * It also tells the input layer where the menu items are, so a tap on one picks it.
 */
import type { Play } from '../game/Play';
import { pad, type Shell } from '../game/Shell';
import type { Settings } from '../game/settings';
import type { TapZone } from '../input/InputLayer';
import type { KeyLayoutName } from '../input/keyLayouts';
import { label, text2d } from '../letters/text2d';
import { THEMES } from '../themes/themes';
import { tuning } from '../tuning';
import { MENU_BOX, MENU_ITEM_GAP, MENU_ITEM_Y, STAGE_H, STAGE_W, WS } from './layout';

const HELP: Readonly<Record<KeyLayoutName, string>> = {
  planetoid: 'A Z climb and dive   SHIFT thrust   SPACE reverse   RETURN fire   TAB smart bomb   ESC home',
  arrows: 'UP DOWN or A Z climb and dive   LEFT RIGHT fly and reverse   SPACE fire   TAB smart bomb   ESC home',
};
const HELP_2 = 'T OR TAP  NEXT THEME   1 2 3 4 SET OFF EXPLOSIONS';

/** The tap zones for the title menu: one band across the menu box for each item. */
export function menuZones(items: number): TapZone[] {
  return Array.from({ length: items }, (_, i) => ({ x: MENU_BOX.x, y: MENU_ITEM_Y - 7 + i * MENU_ITEM_GAP, w: MENU_BOX.w, h: MENU_ITEM_GAP }));
}

export class OverlayView {
  readonly #c: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D, private readonly shell: Shell, private readonly play: Play, private readonly settings: Settings) {
    this.#c = ctx;
  }

  /** The tap zones for this frame: the menu items on the title screen, none elsewhere. */
  tapZones(): TapZone[] {
    return this.shell.mode === 'home' ? menuZones(this.shell.menuItems().length) : [];
  }

  draw(): void {
    const c = this.#c, shell = this.shell, score = this.play.score;
    c.clearRect(0, 0, STAGE_W, STAGE_H);
    c.save();
    c.beginPath();
    c.rect(WS.x, WS.y, WS.w, WS.h);
    c.clip();
    if (shell.mode === 'play' || shell.mode === 'over') {
      text2d(c, pad(score.shown, 6), WS.x + 56, WS.y + 18, 26);
      text2d(c, `LEVEL ${pad(score.level, 2)}`, WS.x + WS.w - 56, WS.y + 20, 22, { anchor: 'end' });
    } else if (shell.mode === 'home') {
      text2d(c, `HIGH ${pad(score.high, 6)}`, WS.x + WS.w - 56, WS.y + 20, 22, { anchor: 'end' });
    }
    if (shell.themeNote > 0) {
      const a = Math.min(1, shell.themeNote * 2);
      c.globalAlpha = a;
      c.fillStyle = 'rgba(8,4,20,.6)';
      c.fillRect(470, WS.y + 52, 340, 26);
      label(c, THEMES[shell.theme].name.toUpperCase(), 640, WS.y + 70, 12, '#FFE08A', 'center');
      c.globalAlpha = 1;
    }
    if (shell.mode === 'splash') {
      const s = tuning.shell.splashTime;
      const a = Math.max(0, Math.min(1, shell.t / 0.6) * Math.min(1, (s - shell.t) / 0.6));
      text2d(c, 'SHALLIGAMES', 640, 250, 44, { anchor: 'middle', alpha: a });
      text2d(c, 'PRESENTS', 640, 316, 26, { anchor: 'middle', alpha: a, face: '#8F5D10', edge: '#3A1606' });
    } else if (shell.mode === 'home') {
      c.fillStyle = 'rgba(8,4,20,.55)';
      c.fillRect(MENU_BOX.x, MENU_BOX.y, MENU_BOX.w, MENU_BOX.h);
      shell.menuItems().forEach((m, i) => {
        const sel = i === shell.menu;
        text2d(c, m, 640, MENU_ITEM_Y + i * MENU_ITEM_GAP, sel ? 26 : 22, { anchor: 'middle', face: sel ? null : '#8F5D10', edge: sel ? '#7A2E0C' : '#3A1606' });
      });
      label(c, HELP[this.settings.values.keyLayout], 640, 520, 13, '#FFE08A', 'center');
      label(c, HELP_2, 640, 542, 11, '#B9A6C4', 'center');
    }
    const msg = shell.message;
    if (msg) {
      const a = Math.min(1, msg.time * 2);
      text2d(c, msg.text, 640, 210, 34, { anchor: 'middle', alpha: a });
      if (msg.sub) text2d(c, msg.sub, 640, 262, 22, { anchor: 'middle', alpha: a });
    }
    c.restore();
  }
}
