// Pure view-model for the dossier sheet. No Foundry globals: everything comes in as arguments,
// so it can be unit-tested with plain objects (see test/sheet-model.test.mjs).

export const MAIN_CHARS = ["STR", "DEX", "END", "INT", "EDU", "SOC"];
export const PHYSICAL = ["STR", "DEX", "END"];
export const THEMES = ["astro", "trader", "navy", "drinax", "aslan", "mono"];

/** Characteristic DM as MgT2e computes it (actor.mjs getModifier). */
export function chaDm(value) {
  if (value < 1) return -3;
  if (value < 3) return -2;
  return Math.floor(value / 3) - 2;
}

/** One UPP digit: 0-9 then A-Z, skipping I and O as Traveller's eHex does. */
export function ehex(n) {
  const digits = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return digits[Math.max(0, Math.min(digits.length - 1, Number(n) || 0))];
}

export function signed(n) {
  return n < 0 ? `−${Math.abs(n)}` : `+${n}`;
}

/** "2D+2" / "2D−3" for a total modifier. */
export function check(total) {
  return total === 0 ? "2D+0" : total > 0 ? `2D+${total}` : `2D−${Math.abs(total)}`;
}

/**
 * Skill level exactly as the system's roll uses it (dice-rolls.mjs getSkillValue):
 * untrained is −3, or Jack-of-all-Trades − 3; a trained skill gives its level to every speciality
 * unless the skill is `individual` (Profession), where untrained specialities stay untrained.
 */
export function skillLevel(skills, skillId, specId) {
  const joat = skills.jackofalltrades?.trained ? Number(skills.jackofalltrades.value) - 3 : -3;
  const skill = skills[skillId];
  if (!skill?.trained) return joat;
  if (!specId) return Number(skill.value) || 0;
  const spec = skill.specialities?.[specId];
  if (!spec) return Number(skill.value) || 0;
  if (skill.individual && !spec.trained) return joat;
  return Number(spec.value) || 0;
}

/** Characteristic DM including manual bonuses, as rollSkill adds them. */
function chaTotal(chars, key) {
  const c = chars?.[key];
  if (!c) return 0;
  return (Number(c.dm) || 0) + (Number(c.bonus) || 0);
}

function track(max, current) {
  const boxes = [];
  for (let i = 0; i < max; i++) boxes.push({ lost: i >= current });
  return boxes;
}

const STATE = { equipped: "equipped", carried: "carried", owned: "owned" };

/**
 * @param system   actor.system after the system prepared it
 * @param ctx      { skills: [{id,label,...}] sorted, weapons, armour, gear, augments, label: (key)=>string }
 * @param opts     { trainedOnly, open: Set<skillId>, edit }
 */
export function buildView(system, ctx, opts = {}) {
  const chars = system.characteristics ?? {};
  const damage = system.damage ?? {};
  const label = ctx.label ?? ((k) => k);

  const characteristics = Object.entries(chars)
    .filter(([key, c]) => c && (MAIN_CHARS.includes(key) || c.show))
    .map(([key, c]) => {
      const max = Number(c.value) || 0;
      const current = Number(c.current ?? c.value) || 0;
      const physical = PHYSICAL.includes(key) && !!system.damage;
      return {
        key, max, current,
        dm: signed(Number(c.dm) || 0),
        lost: max - current,
        hurt: current < max,
        physical,
        track: physical ? track(max, current) : null
      };
    });

  const upp = MAIN_CHARS.map((k) => ehex(chars[k]?.current ?? chars[k]?.value)).join("");
  const damageTotal = PHYSICAL.reduce((sum, k) => sum + (Number(damage[k]?.value) || 0), 0);

  // Skills: every skill the system knows, alphabetical (ctx.skills arrives sorted by label).
  const skills = [];
  for (const s of ctx.skills ?? []) {
    if (s.requires && !chars[s.requires]?.show) continue; // psionics stay hidden without PSI
    if (s.deleted) continue;
    const trained = !!s.trained;
    const specs = Object.entries(s.specialities ?? {}).map(([sid, sp]) => {
      const cha = sp.default || s.default;
      const lvl = skillLevel(system.skills, s.id, sid);
      return {
        id: sid, label: label(sid), cha,
        level: lvl, trained: trained && (s.individual ? !!sp.trained : true),
        raised: trained && (Number(sp.value) > Number(s.value) || !!sp.trained),
        check: check(lvl + chaTotal(chars, cha))
      };
    });
    if (opts.trainedOnly && !trained) continue;
    const lvl = skillLevel(system.skills, s.id);
    const raised = specs.filter((sp) => sp.raised);
    skills.push({
      id: s.id, label: s.label, cha: s.default, trained,
      level: trained ? (Number(s.value) || 0) : null,
      check: s.id === "jackofalltrades" ? "" : check(lvl + chaTotal(chars, s.default)),
      breakdown: `${s.label} ${trained ? s.value : "untrained " + lvl} + ${s.default} ${signed(chaTotal(chars, s.default))}`,
      hasSpecs: trained && specs.length > 0,
      open: trained && specs.length > 0 && !!opts.open?.has(s.id),
      summary: raised.map((sp) => `${sp.label} ${sp.level}`).join(", "),
      specs: trained ? specs : []
    });
  }
  // Two balanced columns, counting open speciality rows.
  const weight = (s) => 1 + (s.open ? s.specs.length : 0);
  const total = skills.reduce((n, s) => n + weight(s), 0);
  const left = [], right = [];
  let run = 0;
  for (const s of skills) {
    (run < total / 2 ? left : right).push(s);
    run += weight(s);
  }

  const itemState = (i, wearLabel) => {
    const st = i.system?.status;
    const key = st === STATE.equipped ? "equipped" : st === STATE.carried ? "carried" : "owned";
    return { key, equipText: wearLabel };
  };

  const weapons = (ctx.weapons ?? []).map((i) => {
    const w = i.system?.weapon ?? {};
    const [sk, sp] = String(w.skill || "").split(".");
    const lvl = sk ? skillLevel(system.skills, sk, sp) : -3;
    const cha = w.characteristic || "DEX";
    const total = lvl + chaTotal(chars, cha) + (Number(w.attackBonus) || 0);
    return {
      id: i._id, name: i.name, img: i.img, tl: i.system?.tl,
      range: Number(w.range) ? `${w.range} m` : "Melee",
      damage: w.damage, ammo: Number(w.magazine) ? `${w.ammo ?? 0}/${w.magazine}` : "–",
      weight: i.system?.weight, traits: w.traits || "",
      skillText: sk ? `${label(sk)}${sp ? ` (${label(sp)})` : ""} ${lvl < 0 ? "untrained " + lvl : lvl}` : "",
      check: check(total), state: itemState(i, "TT.Sheet.Readied")
    };
  });
  const armour = (ctx.armour ?? []).map((i) => ({
    id: i._id, name: i.name, img: i.img, tl: i.system?.tl,
    protection: signed(Number(i.system?.armour?.protection) || 0), rad: i.system?.armour?.rad ?? 0,
    weight: i.system?.weight,
    requires: i.system?.armour?.skill !== "" && i.system?.armour?.skill != null ? `Vacc Suit ${i.system.armour.skill}` : "–",
    lacking: i.cssStyle === "vaccsuit",
    state: itemState(i, "TT.Sheet.Worn")
  }));
  const gear = (ctx.gear ?? []).map((i) => ({
    id: i._id, name: i.name, img: i.img, qty: i.system?.quantity ?? 1, tl: i.system?.tl, weight: i.system?.weight,
    state: itemState(i, "TT.Sheet.Equipped")
  }));
  const augments = (ctx.augments ?? []).map((i) => ({ id: i._id, name: i.name, img: i.img, tl: i.system?.tl }));

  const carried = Math.round((Number(system.weightCarried) || 0) * 100) / 100;
  const heavy = Number(system.heavyLoad) || 0;
  const max = Number(system.maxLoad) || heavy * 2;
  const load = {
    carried, heavy, max,
    pct: max ? Math.min(100, (carried / max) * 100) : 0,
    mark: max ? (heavy / max) * 100 : 50,
    encumbered: heavy > 0 && carried > heavy
  };

  return {
    characteristics, upp, damageTotal,
    armour: { protection: signed(Number(system.armour?.protection) || 0), name: system.armour?.name || "" },
    initiative: signed(Number(system.initiative?.value) || 0),
    dodge: signed(Number(system.dodge) || 0),
    skills, columns: [left, right], trainedOnly: !!opts.trainedOnly,
    weapons, armourItems: armour, gear, augments, load,
    edit: !!opts.edit
  };
}
