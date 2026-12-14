/**
 * The instrument panel round the windows, in the ShalliGames purple.
 *
 * It draws the frame, the cut corners and bevels of the windscreen, the console
 * boxes and their printed labels, and the score readouts. The scores show
 * placeholder zeros: scoring is not part of the screen demo.
 *
 * The readouts use plain text for now. They change to the ShalliGames low-poly
 * letters and number wheels when the shared library arrives.
 */
import { FLIGHT_MODEL_LABELS, type SettingsValues, TOP_BAR_LABELS } from '../game/settings';
import { KEY_LAYOUT_LABELS } from '../input/keyLayouts';
import { type Rect, type ScreenLayout, STAGE_HEIGHT, STAGE_WIDTH, windscreenOutline } from './layout';
import type { Stage } from './Stage';
import { tuning } from '../tuning';

/** A colour from the tuning file, written the way SVG expects. */
const css = (colour: number): string => `#${colour.toString(16).padStart(6, '0')}`;
const PANEL_TOP = css(tuning.colours.panelTop);
const PANEL_BOTTOM = css(tuning.colours.panelBottom);
const LILAC = css(tuning.colours.panelBevel);
const DIM_AMBER = css(tuning.colours.panelLabel);
const BOX_FILL = css(tuning.colours.consoleBoxFill);

const CONTROLS: Readonly<Record<SettingsValues['keyLayout'], string>> = {
  planetoid: 'A / Z climb and dive · Shift thrust · Space reverse · Comma / Full stop fly left and right',
  arrows: 'Up / Down climb and dive · Left / Right fly that way (the opposite key reverses)',
};

export class PanelView {
  readonly #stage: Stage;
  #helpVisible = true;
  #paused = false;

  constructor(stage: Stage) {
    this.#stage = stage;
  }

  set helpVisible(visible: boolean) {
    this.#helpVisible = visible;
    this.#stage.text.querySelector<HTMLElement>('.help')?.toggleAttribute('hidden', !visible);
  }

  get helpVisible(): boolean {
    return this.#helpVisible;
  }

  set paused(paused: boolean) {
    this.#paused = paused;
    this.#stage.text.querySelector<HTMLElement>('.paused')?.toggleAttribute('hidden', !paused);
  }

  /** Redraws the whole panel for a layout and the current settings. */
  render(layout: ScreenLayout, settings: Readonly<SettingsValues>): void {
    this.#stage.back.innerHTML = PanelView.#backSvg(layout);
    this.#stage.front.innerHTML = PanelView.#frontSvg(layout);
    this.#stage.text.innerHTML = PanelView.#text(layout, settings);
    this.#stage.element.dataset['topBar'] = layout.topBar;
    this.helpVisible = this.#helpVisible;
    this.paused = this.#paused;
  }

  /** The panel behind the windows: the purple background and the console boxes. */
  static #backSvg(layout: ScreenLayout): string {
    const boxes = [layout.shipsBox, layout.radarBox, layout.bombsBox, ...(layout.scoreStrip ? PanelView.#stripBoxes(layout.scoreStrip) : [])];
    return `<svg viewBox="0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}" width="${STAGE_WIDTH}" height="${STAGE_HEIGHT}" aria-hidden="true">
      <defs>
        <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${PANEL_TOP}"/><stop offset="1" stop-color="${PANEL_BOTTOM}"/>
        </linearGradient>
      </defs>
      <rect width="${STAGE_WIDTH}" height="${STAGE_HEIGHT}" fill="url(#panel)"/>
      <line x1="0" x2="${STAGE_WIDTH}" y1="${layout.console.y - layout.console.h * 0.06}" y2="${layout.console.y - layout.console.h * 0.06}" stroke="${LILAC}" stroke-opacity="0.35"/>
      ${boxes.map((box) => PanelView.#insetBox(box)).join('')}
      ${PanelView.#label('SHIPS', layout.shipsBox.x + 14, layout.shipsBox.y + 22, 'start')}
      ${PanelView.#label('SMART BOMBS', layout.bombsBox.x + layout.bombsBox.w - 14, layout.bombsBox.y + 22, 'end')}
    </svg>`;
  }

  /** The panel in front of the windscreen: the cut corners, and a bevel round the glass. */
  static #frontSvg(layout: ScreenLayout): string {
    const ws = layout.windscreen;
    const outline = windscreenOutline(ws);
    const glass = outline.map(([x, y]) => `${x},${y}`).join(' ');
    const corners = `M${ws.x},${ws.y}h${ws.w}v${ws.h}h${-ws.w}z M${outline.map(([x, y]) => `${x},${y}`).join(' L')}z`;
    return `<svg viewBox="0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}" width="${STAGE_WIDTH}" height="${STAGE_HEIGHT}" aria-hidden="true">
      <defs>
        <linearGradient id="panelFront" x1="0" y1="0" x2="0" y2="${STAGE_HEIGHT}" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="${PANEL_TOP}"/><stop offset="1" stop-color="${PANEL_BOTTOM}"/>
        </linearGradient>
      </defs>
      <path d="${corners}" fill="url(#panelFront)" fill-rule="evenodd"/>
      <polygon points="${glass}" fill="none" stroke="#05041A" stroke-width="6" stroke-opacity="0.8"/>
      <polygon points="${glass}" fill="none" stroke="${LILAC}" stroke-width="2.5"/>
    </svg>`;
  }

  /** A box set into the panel: dark inside, with a lilac bevel catching the light at the bottom edge. */
  static #insetBox(box: Rect): string {
    const { x, y, w, h } = box;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${BOX_FILL}"/>
      <polyline points="${x},${y + h} ${x},${y} ${x + w},${y}" fill="none" stroke="#04030F" stroke-width="3"/>
      <polyline points="${x},${y + h} ${x + w},${y + h} ${x + w},${y}" fill="none" stroke="${LILAC}" stroke-width="3"/>`;
  }

  /** The score boxes in the panel strip: one at each end. */
  static #stripBoxes(strip: Rect): [Rect, Rect] {
    const w = tuning.panel.scoreBoxWidth;
    return [
      { x: strip.x, y: strip.y, w, h: strip.h },
      { x: strip.x + strip.w - w, y: strip.y, w, h: strip.h },
    ];
  }

  /** A small printed marking on the panel, in dim amber. */
  static #label(text: string, x: number, y: number, anchor: 'start' | 'middle' | 'end'): string {
    return `<text x="${x}" y="${y}" fill="${DIM_AMBER}" text-anchor="${anchor}" class="panel-label">${text}</text>`;
  }

  /** The text over the screen: the scores, the demo help and the pause message. */
  static #text(layout: ScreenLayout, settings: Readonly<SettingsValues>): string {
    const ws = layout.windscreen;
    let scores: string;
    if (layout.scoreStrip) {
      const [left, right] = PanelView.#stripBoxes(layout.scoreStrip);
      const strip = layout.scoreStrip;
      scores = `
        ${PanelView.#readout('SCORE', '000000', left, 'strip-left')}
        <div class="strip-title" style="left:${strip.x}px;top:${strip.y}px;width:${strip.w}px;height:${strip.h}px">SPACE PROTECTOR</div>
        ${PanelView.#readout('HIGH', '000000', right, 'strip-right')}`;
    } else {
      const y = ws.y + 26;
      scores = `
        ${PanelView.#overlayReadout('SCORE', '000000', ws.x + 60, y, 'start')}
        ${PanelView.#overlayReadout('HIGH', '000000', ws.x + ws.w / 2, y, 'middle')}
        ${PanelView.#overlayReadout('LEVEL', '01', ws.x + ws.w - 60, y, 'end')}`;
    }
    const help = `
      <div class="help" style="right:${STAGE_WIDTH - ws.x - ws.w + 46}px;top:${ws.y + ws.h * 0.28}px">
        <div class="help-title">SCREEN DEMO</div>
        <div><kbd>B</kbd> Top bar: ${TOP_BAR_LABELS[settings.topBar]}</div>
        <div><kbd>F</kbd> Flight model: ${FLIGHT_MODEL_LABELS[settings.flightModel]}</div>
        <div><kbd>K</kbd> Keys: ${KEY_LAYOUT_LABELS[settings.keyLayout]}</div>
        <div class="help-controls">${CONTROLS[settings.keyLayout]}</div>
        <div><kbd>Esc</kbd> Pause · <kbd>H</kbd> Hide this</div>
      </div>`;
    const paused = `<div class="paused" style="left:${ws.x}px;top:${ws.y + ws.h / 2 - 30}px;width:${ws.w}px" hidden>PAUSED</div>`;
    return scores + help + paused;
  }

  /** A score laid over the windscreen: a small label with the number below it. */
  static #overlayReadout(label: string, value: string, x: number, y: number, align: 'start' | 'middle' | 'end'): string {
    const shift = align === 'start' ? '0' : align === 'middle' ? '-50%' : '-100%';
    return `<div class="readout readout-${align}" style="left:${x}px;top:${y}px;transform:translateX(${shift})">
      <div class="readout-label">${label}</div><div class="readout-value">${value}</div></div>`;
  }

  /** A score set into its own box in the panel strip. */
  static #readout(label: string, value: string, box: Rect, className: string): string {
    return `<div class="strip-readout ${className}" style="left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px">
      <span class="readout-label">${label}</span><span class="readout-value">${value}</span></div>`;
  }
}
