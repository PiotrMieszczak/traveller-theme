import { test } from "node:test";
import assert from "node:assert/strict";
import { buildView, chaDm, ehex, skillLevel, check } from "../scripts/sheet-model.mjs";

const cha = (value, current = value) => ({ value, current, dm: chaDm(current), show: true });

// Rhys Venn: END took 4 damage (END is damaged first in MgT2e).
const system = {
  characteristics: { STR: cha(7), DEX: cha(10), END: cha(9, 5), INT: cha(11), EDU: cha(8), SOC: cha(5), PSI: { value: 0, current: 0, dm: -3, show: false } },
  damage: { STR: { value: 0 }, DEX: { value: 0 }, END: { value: 4 } },
  skills: {
    electronics: { trained: true, value: 0, default: "EDU", specialities: { comms: { value: 0 }, sensors: { value: 1, trained: true } } },
    gunner: { trained: true, value: 0, default: "DEX", specialities: { turret: { value: 2, trained: true }, capital: { value: 0, default: "INT" } } },
    guncombat: { trained: true, value: 0, default: "DEX", specialities: { energy: { value: 1, trained: true }, slug: { value: 0 } } },
    streetwise: { trained: true, value: 1, default: "INT" },
    carouse: { trained: false, value: 0, default: "SOC" },
    melee: { trained: false, value: 0, default: "DEX", specialities: { blade: { value: 0 } } },
    profession: { trained: true, value: 0, default: "INT", individual: true, specialities: { belter: { value: 0 }, hydroponics: { value: 1, trained: true } } },
    jackofalltrades: { trained: false, value: 0, default: "INT" },
    telepathy: { trained: false, value: 0, default: "PSI", requires: "PSI" }
  },
  initiative: { value: 1 }, dodge: 1, armour: { protection: 5, name: "Cloth" },
  weightCarried: 5.5, heavyLoad: 12, maxLoad: 24
};
const skills = Object.entries(system.skills).map(([id, s]) => ({ ...s, id, label: id }))
  .sort((a, b) => a.label.localeCompare(b.label));
const weapons = [
  { _id: "w1", name: "Laser Carbine", system: { status: "equipped", tl: 9, weight: 3, weapon: { skill: "guncombat.energy", characteristic: "DEX", range: 150, damage: "4D", magazine: 50, ammo: 38 } } },
  { _id: "w2", name: "Blade", system: { status: "carried", tl: 2, weight: 0.25, weapon: { skill: "melee.blade", characteristic: "DEX", range: 0, damage: "2D" } } }
];
const view = buildView(system, { skills, weapons, armour: [], gear: [], augments: [] }, { open: new Set(["gunner"]) });
const sk = (id) => view.skills.find((s) => s.id === id);

test("characteristic DM follows MgT2e on current value", () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 8, 9, 11, 12, 15].map(chaDm), [-3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 3]);
  assert.equal(view.characteristics.find((c) => c.key === "END").dm, "−1");
});

test("UPP shows current values in eHex", () => {
  assert.equal(view.upp, "7A5B85");
  assert.equal(ehex(18), "J"); // I is skipped
});

test("damage track and totals", () => {
  const end = view.characteristics.find((c) => c.key === "END");
  assert.equal(end.track.filter((b) => b.lost).length, 4);
  assert.equal(view.damageTotal, 4);
  assert.equal(view.characteristics.find((c) => c.key === "INT").track, null);
  assert.ok(!view.characteristics.some((c) => c.key === "PSI"));
});

test("skill checks use the default characteristic", () => {
  assert.equal(sk("streetwise").check, "2D+2");          // 1 + INT +1
  assert.equal(sk("electronics").check, "2D+0");         // 0 + EDU +0
  assert.equal(sk("electronics").specs.find((s) => s.id === "sensors").check, "2D+1");
  assert.equal(sk("gunner").specs.find((s) => s.id === "turret").check, "2D+3");
  assert.equal(sk("gunner").specs.find((s) => s.id === "capital").check, "2D+1"); // INT override
  assert.equal(sk("carouse").check, "2D−4");             // untrained −3 + SOC −1
  assert.equal(sk("carouse").level, null);
  assert.equal(sk("jackofalltrades").check, "");
});

test("specialities: summary, open state, individual skills", () => {
  assert.equal(sk("guncombat").summary, "energy 1");
  assert.equal(sk("gunner").open, true);
  assert.equal(sk("guncombat").open, false);
  assert.equal(skillLevel(system.skills, "profession", "belter"), -3);
  assert.equal(skillLevel(system.skills, "profession", "hydroponics"), 1);
  assert.equal(sk("melee").specs.length, 0); // untrained skills don't expand
});

test("psionic skills hidden without PSI; trained-only filter", () => {
  assert.equal(sk("telepathy"), undefined);
  const t = buildView(system, { skills, weapons: [] }, { trainedOnly: true });
  assert.ok(t.skills.every((s) => s.trained));
});

test("weapon attack check and state", () => {
  const [carbine, blade] = view.weapons;
  assert.equal(carbine.check, "2D+2");                   // Gun Combat (Energy) 1 + DEX +1
  assert.equal(carbine.ammo, "38/50");
  assert.equal(carbine.state.key, "equipped");
  assert.equal(blade.check, "2D−2");                     // untrained −3 + DEX +1
  assert.equal(blade.range, "Melee");
});

test("load and columns", () => {
  assert.equal(view.load.encumbered, false);
  assert.equal(view.load.mark, 50);
  const total = view.columns[0].length + view.columns[1].length;
  assert.equal(total, view.skills.length);
  assert.equal(check(0), "2D+0");
});
