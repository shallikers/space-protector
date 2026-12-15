/**
 * The entry point: builds the game on the page and starts its frame loop.
 */
import './app/stage.css';
import { type GameSnapshot, SpaceProtector } from './app/SpaceProtector';
import { testHooksAllowed } from './game/testMode';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('The page has no #app element');

const game = new SpaceProtector(root);
game.start();

// A testing aid: browser tests wait for `ready`, and read the game's state through `snapshot`.
// For the browser tests only: `ram` puts a lander on the ship, so a test can see a ship lost,
// `missile` launches a missile at the ship, `abduct` puts a lander over a man, `rescue` shoots it so the ship can catch him, `mutant` sets a mutant on the ship, and `extra` gives one more ship and smart bomb, as a new biome does. The published game has none of these.
const testMode = testHooksAllowed(window.location.search, import.meta.env.DEV, import.meta.env.MODE);
(window as Window & { spaceProtector?: { ready: boolean; snapshot: () => GameSnapshot; ram?: () => void; missile?: () => void; abduct?: () => void; rescue?: () => void; mutant?: () => void; extra?: () => void } }).spaceProtector = {
  ready: true,
  snapshot: () => game.snapshot(),
  ...(testMode ? { ram: () => game.testRam(), missile: () => game.testMissile(), abduct: () => game.testAbduct(), rescue: () => game.testRescue(), mutant: () => game.testMutant(), extra: () => game.testExtra() } : {}),
};
