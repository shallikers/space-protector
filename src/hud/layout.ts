/**
 * Where everything sits on the 1280 by 720 design stage.
 *
 * The play window sits in a frame at the top. The console runs along the
 * bottom, with the radar in the middle, the spare ships on the left and the
 * smart bombs on the right.
 */
import { VH, VW } from '../game/world';
import { tuning } from '../tuning';

export const STAGE_W = 1280;
export const STAGE_H = 720;
/** The play window. */
export const WS = { x: 24, y: 20, w: VW, h: VH } as const;
/** The console's 3D models are drawn on a strip from here down. */
export const CONSOLE_Y = 600;
export const CONSOLE_H = 120;

/** The radar shows the whole world at the same shape as the play window. */
export const RAD_H = 76;
export const RAD_W = Math.round((tuning.view.worldScreens * VW * RAD_H) / VH);
export const RAD_X = Math.round((STAGE_W - RAD_W) / 2);
export const RAD_Y = 620;
/** The plates either side of the radar. */
export const PLATE_W = RAD_X - 46;

/** The title screen menu box, and where each item sits. */
export const MENU_BOX = { x: 190, y: 360, w: 900, h: 196 } as const;
export const MENU_ITEM_Y = 378;
export const MENU_ITEM_GAP = 40;
