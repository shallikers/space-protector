/**
 * Test mode: things only the developer and the tests see, never the player.
 *
 * A run is in test mode on the dev server, or when the address has `?test`,
 * for example `index.html?test`. The published game has neither, so the
 * player never sees test-only extras such as the theme name.
 */
export function isTestMode(query: string, devServer: boolean): boolean {
  return devServer || new URLSearchParams(query).has('test');
}

/**
 * The browser tests' hooks, such as ramming the ship, can change the game, so
 * they need more than test mode. They exist only on the dev server and in the
 * light gate's own build, and even there only with `?test` in the address.
 * The published game is built without them.
 */
export function testHooksAllowed(query: string, devServer: boolean, buildMode: string): boolean {
  return new URLSearchParams(query).has('test') && (devServer || buildMode === 'lightgate');
}
