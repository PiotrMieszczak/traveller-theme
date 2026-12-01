import { test } from "node:test";
import assert from "node:assert/strict";
import { sheetColour } from "../scripts/sheet.mjs";

const actor = (colour) => ({ getFlag: (scope, key) => (scope === "traveller-theme" && key === "colour" ? colour : undefined) });

test("a character's saved Dossier colour is used", () => {
  assert.equal(sheetColour(actor("drinax")), "drinax");
  assert.equal(sheetColour(actor("mono")), "mono");
});

test("unset or unknown colours fall back to Astrogation", () => {
  assert.equal(sheetColour(actor(undefined)), "astro");
  assert.equal(sheetColour(actor("pink")), "astro");
  assert.equal(sheetColour(null), "astro");
});
