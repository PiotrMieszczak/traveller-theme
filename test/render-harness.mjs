// Renders the dossier template with Foundry's Handlebars inside the Foundry container, for visual checks.
// Run: docker exec foundry node /data/Data/modules/traveller-theme/test/render-harness.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
import { buildView, chaDm } from "../scripts/sheet-model.mjs";

const require = createRequire(import.meta.url);
const Handlebars = require("/home/node/resources/app/node_modules/handlebars");
const MOD = "/data/Data/modules/traveller-theme";
const SYS = "/data/Data/systems/mgt2e";
const lang = {
  ...JSON.parse(fs.readFileSync(`${SYS}/lang/en.json`, "utf8")),
  ...JSON.parse(fs.readFileSync(`${MOD}/lang/en.json`, "utf8"))
};
const localize = (k) => (typeof k === "string" && lang[k]) || k;

Handlebars.registerHelper({
  localize, concat: (...a) => a.slice(0, -1).join(""), eq: (a, b) => a === b, ne: (a, b) => a !== b,
  checked: (v) => (v ? "checked" : ""), isObserver: () => true,
  editor: (content) => new Handlebars.SafeString(`<div class="editor"><div class="editor-content">${content ?? ""}</div></div>`)
});
const read = (p) => fs.readFileSync(p, "utf8");
Handlebars.registerPartial("modules/traveller-theme/templates/dossier-record.hbs", read(`${MOD}/templates/dossier-record.hbs`));
Handlebars.registerPartial("modules/traveller-theme/templates/dossier-state.hbs", read(`${MOD}/templates/dossier-state.hbs`));
Handlebars.registerPartial("systems/mgt2e/templates/actor/parts/actor-terms.html", "<p>(career terms: MgT2e partial)</p>");
Handlebars.registerPartial("systems/mgt2e/templates/actor/parts/actor-settings.html", "<p>(settings: MgT2e partial)</p>");
const template = Handlebars.compile(read(`${MOD}/templates/dossier.hbs`));

// The system's real skill list. Its config reads Foundry's CONST global at import time.
globalThis.CONST ??= new Proxy({}, { get: () => new Proxy({}, { get: () => 0 }) });
const { MGT2 } = await import(`${SYS}/module/helpers/config.mjs`);
const skills = {};
for (const [id, s] of Object.entries(MGT2.SKILLS)) {
  skills[id] = { ...structuredClone(s), id, trained: false, value: 0 };
  for (const sp of Object.values(skills[id].specialities ?? {})) { sp.value = 0; sp.trained = false; }
}
const train = (id, v, specs = {}) => {
  skills[id].trained = true; skills[id].value = v;
  for (const [sid, sv] of Object.entries(specs)) Object.assign(skills[id].specialities[sid], { value: sv, trained: true });
};
train("electronics", 0, { sensors: 1 }); train("gunner", 0, { turret: 2 }); train("guncombat", 0, { energy: 1 });
train("pilot", 0, { spacecraft: 1 }); train("tactics", 0, { naval: 1 });
train("recon", 1); train("streetwise", 1); train("mechanic", 0); train("vaccsuit", 0);

const cha = (value, current = value) => ({ value, current, dm: chaDm(current), show: true });
const system = {
  characteristics: { STR: cha(7), DEX: cha(10), END: cha(9, 5), INT: cha(11), EDU: cha(8), SOC: cha(5), PSI: { value: 0, current: 0, dm: -3, show: false } },
  damage: { STR: { value: 0 }, DEX: { value: 0 }, END: { value: 4 } },
  skills, initiative: { value: 1 }, dodge: 1, armour: { protection: 5, name: "Cloth" },
  weightCarried: 5.5, heavyLoad: 12, maxLoad: 24, player: "Ola",
  sophont: { species: "Human", age: 34, homeworld: "Drinax", profession: "Gunner · Harrier" },
  finance: { cash: "12,400" }, settings: {}
};
const SKILLS = Object.values(skills).map((s) => ({ ...s, label: localize(`MGT2.Skills.${s.id}`) }))
  .sort((a, b) => a.label.localeCompare(b.label));
const item = (id, name, type, status, sys) => ({ _id: id, name, type, img: "", system: { status, quantity: 1, ...sys } });
const weapons = [
  item("w1", "Laser Carbine", "weapon", "equipped", { tl: 9, weight: 3, weapon: { skill: "guncombat.energy", characteristic: "DEX", range: 150, damage: "4D", magazine: 50, ammo: 38, traits: "Zero-G" } }),
  item("w2", "Autopistol", "weapon", "carried", { tl: 6, weight: 1, weapon: { skill: "guncombat.slug", characteristic: "DEX", range: 10, damage: "3D-3", magazine: 15, ammo: 15 } }),
  item("w3", "Blade", "weapon", "carried", { tl: 2, weight: 0.25, weapon: { skill: "melee.blade", characteristic: "DEX", range: 0, damage: "2D" } })
];
const armour = [
  item("a1", "Cloth", "armour", "equipped", { tl: 10, weight: 1, armour: { protection: 5, rad: 0, skill: "" } }),
  item("a2", "Vacc Suit", "armour", "owned", { tl: 12, weight: 8, armour: { protection: 8, rad: 60, skill: 0 } })
];
const gear = [item("g1", "Medikit", "item", "carried", { tl: 8, weight: 1 }), item("g2", "Mechanical toolkit", "item", "owned", { tl: 8, weight: 12 })];
const label = (k) => { const s = localize(`MGT2.Skills.${k}`); return s.startsWith("MGT2.") ? k : s; };

const page = (body, theme) => `<!DOCTYPE html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/fonts/fontawesome/css/all.min.css"><link rel="stylesheet" href="/css/foundry2.css">
<style>${["mgt2", "mgt2e", "chat", "items"].map((f) => `@import url("/systems/mgt2e/css/${f}.css") layer(system);`).join("")}
${["fonts", "traveller", "mgt2e", "dossier"].map((f) => `@import url("/modules/traveller-theme/styles/${f}.css") layer(modules);`).join("")}
body{background:#1a1d24;overflow:hidden}.window-app{position:absolute;left:0;top:0;width:840px;height:900px}</style></head>
<body class="vtt game system-mgt2e theme-dark tt-theme tt-faction-${theme}"><div class="app window-app mgt2e sheet actor tt-dossier">
<header class="window-header flexrow"><h4 class="window-title">Rhys Venn</h4><a class="header-button"><i class="fas fa-palette"></i>Theme</a><a class="header-button"><i class="fas fa-pen"></i>Edit</a><a class="header-button"><i class="fas fa-times"></i>Close</a></header>
<section class="window-content">${body}</section></div></body></html>`;

const variants = [
  ["skills", "astro", false, ["gunner", "electronics"]],
  ["gear", "trader", false, []],
  ["skills", "navy", true, ["gunner"]],
  ["finance", "drinax", false, []]
];
fs.mkdirSync(`${MOD}/test/out`, { recursive: true });
for (const [tab, theme, edit, open] of variants) {
  const tt = buildView(system, { skills: SKILLS, weapons, armour, gear, augments: [], label }, { open: new Set(open), edit });
  tt.canEdit = true;
  let html = template({ actor: { name: "Rhys Venn", img: "icons/svg/mystery-man.svg", _id: "x" }, system, tt, cssClass: "editable", editable: true, enrichedDescription: "<p>Former Imperial Navy gunner, now aboard the Harrier.</p>", enrichedFinanceDescription: "" });
  html = html.replaceAll(`data-tab="${tab}"`, `data-tab="${tab}" data-active="1"`).replace(/class="([^"]*)"([^>]*data-active="1")/g, 'class="$1 active"$2');
  fs.writeFileSync(`${MOD}/test/out/${tab}-${theme}${edit ? "-edit" : ""}.html`, page(html, theme));
}
console.log("rendered", fs.readdirSync(`${MOD}/test/out`).join(", "));
