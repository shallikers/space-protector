/**
 * The screen layout: where each window and instrument sits on the 16:9 stage.
 *
 * Everything is measured in design pixels on a 1280 by 720 stage. The stage is
 * scaled to fit the window, so these are proportions rather than real pixels.
 *
 * The layout follows the Elite-style mockups: a windscreen on top and a console
 * of instruments below it. The top bar style moves the scores either over the
 * windscreen or into their own strip above it.
 *
 * The radar is kept in proportion with the windscreen. It shows the whole world,
 * five screens wide, at the same scale as the main view. So its brackets, which
 * mark the part of the world on screen, have exactly the windscreen's shape.
 */
import type { TopBarStyle } from '../game/settings';
import { tuning } from '../tuning';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ScreenLayout {
  topBar: TopBarStyle;
  /** The main window. */
  windscreen: Rect;
  /** The strip above the windscreen, when the scores have their own panel. */
  scoreStrip: Rect | null;
  /** The console of instruments below the windscreen. */
  console: Rect;
  shipsBox: Rect;
  radarBox: Rect;
  /** The radar's drawing area, inside its box. */
  radar: Rect;
  bombsBox: Rect;
  /** The windscreen's width divided by its height. */
  viewAspect: number;
}

export function computeLayout(topBar: TopBarStyle, panel = tuning.panel, screens = tuning.world.screens): ScreenLayout {
  const f = panel.frame;
  const width = STAGE_WIDTH - 2 * f;

  const console: Rect = { x: f, y: STAGE_HEIGHT - f - panel.consoleHeight, w: width, h: panel.consoleHeight };
  const scoreStrip: Rect | null = topBar === 'panel' ? { x: f, y: f / 2, w: width, h: panel.topBarHeight } : null;
  const top = scoreStrip ? scoreStrip.y + scoreStrip.h + f / 2 : f;
  const bottom = console.y - panel.consoleGap;
  const windscreen: Rect = { x: f, y: top, w: width, h: bottom - top };
  const viewAspect = windscreen.w / windscreen.h;

  // The radar's shape is fixed by the world: five view-shapes side by side.
  // It is as tall as the console allows, unless that would make it too wide.
  const radarShape = screens * viewAspect;
  const maxRadarHeight = panel.consoleHeight - 2 * panel.boxPadding;
  const maxRadarWidth = width - 2 * panel.minSideBox - 2 * panel.consoleGap - 2 * panel.boxPadding;
  const radarWidth = Math.min(maxRadarHeight * radarShape, maxRadarWidth);
  const radarHeight = radarWidth / radarShape;

  const radarBoxWidth = radarWidth + 2 * panel.boxPadding;
  const sideWidth = (width - radarBoxWidth - 2 * panel.consoleGap) / 2;
  const shipsBox: Rect = { x: f, y: console.y, w: sideWidth, h: console.h };
  const radarBox: Rect = { x: f + sideWidth + panel.consoleGap, y: console.y, w: radarBoxWidth, h: console.h };
  const bombsBox: Rect = { x: radarBox.x + radarBox.w + panel.consoleGap, y: console.y, w: sideWidth, h: console.h };
  const radar: Rect = {
    x: radarBox.x + panel.boxPadding,
    y: radarBox.y + (radarBox.h - radarHeight) / 2,
    w: radarWidth,
    h: radarHeight,
  };

  return { topBar, windscreen, scoreStrip, console, shipsBox, radarBox, radar, bombsBox, viewAspect };
}

/** The windscreen's outline, with cut corners, as a list of points. */
export function windscreenOutline(rect: Rect, chamfer = tuning.panel.chamfer): Array<[number, number]> {
  const { x, y, w, h } = rect;
  const c = chamfer;
  return [
    [x + c, y],
    [x + w - c, y],
    [x + w, y + c],
    [x + w, y + h - c],
    [x + w - c, y + h],
    [x + c, y + h],
    [x, y + h - c],
    [x, y + c],
  ];
}
