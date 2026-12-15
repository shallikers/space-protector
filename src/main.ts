/**
 * The entry point: starts the screen demo.
 *
 * The demo shows the game screen only: the framed 16:9 screen, the windscreen
 * and instruments, the five-screen world and the ship with the real controls.
 */
import { Settings } from './game/settings';
import { type DemoSnapshot, ScreenDemo } from './screen/ScreenDemo';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('The page has no #app element');

const demo = new ScreenDemo(root, Settings.fromQuery(window.location.search));
demo.start();

// A testing aid: browser tests wait for `ready`, and read the demo's state through `snapshot`.
(window as Window & { spaceProtector?: { ready: boolean; snapshot: () => DemoSnapshot } }).spaceProtector = {
  ready: true,
  snapshot: () => demo.snapshot(),
};
