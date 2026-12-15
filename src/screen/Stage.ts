/**
 * The stage: a 16:9 area, scaled to fit the window, that holds every layer of the screen.
 *
 * From back to front, the layers are:
 * 1. the panel behind the windows (SVG)
 * 2. the WebGL canvas, which draws the main view, the radar and the console models
 * 3. the panel in front of the windows: the cut corners and bevels (SVG)
 * 4. text laid over the top, such as the scores (HTML)
 *
 * The SVG and HTML layers are drawn in design pixels (1280 by 720) and scaled
 * as a whole, so the layout code never deals with the real window size.
 */
import { Signal } from '../core/signal';
import { STAGE_HEIGHT, STAGE_WIDTH } from './layout';

export class Stage {
  readonly element: HTMLDivElement;
  readonly canvas: HTMLCanvasElement;
  readonly back: HTMLDivElement;
  readonly front: HTMLDivElement;
  readonly text: HTMLDivElement;
  /** Emitted with the new scale when the stage changes size. */
  readonly resized = new Signal<number>();
  /** Real CSS pixels per design pixel. */
  scale = 1;

  constructor(parent: HTMLElement) {
    this.element = document.createElement('div');
    this.element.className = 'stage';
    this.back = Stage.#designLayer('stage-back');
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'game';
    this.canvas.className = 'stage-canvas';
    this.front = Stage.#designLayer('stage-front');
    this.text = Stage.#designLayer('stage-text');
    this.element.append(this.back, this.canvas, this.front, this.text);
    parent.append(this.element);
    window.addEventListener('resize', this.fit);
    this.fit();
  }

  static #designLayer(className: string): HTMLDivElement {
    const layer = document.createElement('div');
    layer.className = `stage-layer ${className}`;
    layer.style.width = `${STAGE_WIDTH}px`;
    layer.style.height = `${STAGE_HEIGHT}px`;
    return layer;
  }

  /** Scales the stage to the largest 16:9 area that fits the window. */
  readonly fit = (): void => {
    this.scale = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
    const width = Math.floor(STAGE_WIDTH * this.scale);
    const height = Math.floor(STAGE_HEIGHT * this.scale);
    this.element.style.width = `${width}px`;
    this.element.style.height = `${height}px`;
    for (const layer of [this.back, this.front, this.text]) layer.style.transform = `scale(${this.scale})`;
    this.resized.emit(this.scale);
  };
}
