import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { VERSION, STYLES, styleImports } from "../scripts/styles.mjs";

test("the cache-busting version matches module.json", () => {
  assert.equal(VERSION, JSON.parse(fs.readFileSync(new URL("../module.json", import.meta.url))).version);
});

test("every stylesheet exists and is imported version-stamped into the modules layer", () => {
  const css = styleImports("https://host/modules/traveller-theme/scripts/main.mjs");
  for (const s of STYLES) {
    assert.ok(fs.existsSync(new URL(`../styles/${s}.css`, import.meta.url)), s);
    assert.ok(css.includes(`@import "https://host/modules/traveller-theme/styles/${s}.css?v=${VERSION}" layer(modules);`), s);
  }
});
