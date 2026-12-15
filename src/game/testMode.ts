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
