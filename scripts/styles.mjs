// mikr.us's Cloudflare serves .css with a 4-hour browser cache but never caches .mjs, so the module's
// stylesheets are imported from here with the version in the URL: a new release always reaches players.
export const VERSION = "0.2.2";
export const STYLES = ["fonts", "traveller", "mgt2e", "dossier", "chat"];

/** The same @import Foundry writes for module.json styles (layer "modules"), version-stamped. */
export const styleImports = (base) =>
  STYLES.map((s) => `@import "${new URL(`../styles/${s}.css?v=${VERSION}`, base)}" layer(modules);`).join("\n");
