/**
 * The entry point: builds the game on the page and starts its frame loop.
 */
import './app/stage.css';
import { type GameSnapshot, SpaceProtector } from './app/SpaceProtector';
import { isTestMode } from './game/testMode';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('The page has no #app element');

const game = new SpaceProtector(root);
game.start();

// A testing aid: browser tests wait for `ready`, and read the game's state through `snapshot`.
// In test mode only, `ram` puts a lander on the ship, so a test can see a ship lost,
// and `extra` gives one more ship and smart bomb, as a new biome does.
const testMode = isTestMode(window.location.search, import.meta.env.DEV);
(window as Window & { spaceProtector?: { ready: boolean; snapshot: () => GameSnapshot; ram?: () => void; extra?: () => void } }).spaceProtector = {
  ready: true,
  snapshot: () => game.snapshot(),
  ...(testMode ? { ram: () => game.testRam(), extra: () => game.testExtra() } : {}),
};
