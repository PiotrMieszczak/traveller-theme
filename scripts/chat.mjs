// Reorganises MgT2e's roll cards into a readable layout: the result first, then how it was made.
// MgT2e builds its cards as flat runs of <b>, text and <br>, so CSS alone cannot lay them out.
// Nodes are moved, never cloned, so the system's listeners (damage button, drag to apply) keep working.

const OUTCOME = { rollCritical: "crit", rollSuccess: "hit", rollMarginal: "marginal", rollFailure: "miss" };
const clean = (s) => String(s ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

/** Effect bands. Rules tiers are ≤−6 / −5…−2 / −1 / 0 / 1…5 / 6+; 1…5 is split so a big margin reads as one. */
function tier(effect) {
  if (effect >= 6) return "exceptional";
  if (effect >= 3) return "solid";
  if (effect >= 1) return "success";
  if (effect === 0) return "scraped";
  if (effect === -1) return "near";
  if (effect >= -5) return "failure";
  return "disaster";
}

function outcomeOf(span) {
  for (const [cls, key] of Object.entries(OUTCOME)) if (span?.classList.contains(cls)) return key;
  return null;
}

/** Big total, outcome word and effect, and the formula underneath. Returns the outcome key. */
function buildHero(totalSpan, { formula = "", chainText = "" } = {}) {
  const effSpan = totalSpan.nextElementSibling?.matches("span[class*='roll'], span.effectRoll") ? totalSpan.nextElementSibling : null;
  const outcome = outcomeOf(effSpan);
  const hero = el("div", "tt-hero");
  const total = el("span", "tt-total", clean(totalSpan.textContent));
  total.title = totalSpan.title || "";
  hero.append(total);
  const words = el("span", "tt-verdict");
  if (effSpan) {
    // "Hit (+1)" / "Average Success [+2]" -> word and effect apart
    const m = clean(effSpan.textContent).match(/^(.*?)\s*[([]\s*([+−-]?\d+)\s*[)\]]$/);
    const word = el("b", "tt-word", m ? m[1] : clean(effSpan.textContent));
    if (m && effSpan.classList.contains("effectRoll")) {
      // Skill checks: say how it went in plain words; the rules tier stays in the tooltip.
      word.title = m[1];
      word.textContent = game.i18n.localize(`TT.Outcome.${tier(parseInt(m[2].replace("−", "-"), 10))}`);
    }
    words.append(word);
    if (m) words.append(el("span", "tt-effect", `Effect ${m[2].replace("-", "−")}`));
  }
  if (chainText) words.append(el("span", "tt-chain", chainText));
  if (formula) words.append(el("span", "tt-formula", formula));
  hero.append(words);
  totalSpan.replaceWith(hero);
  effSpan?.remove();
  return outcome;
}

/** Text runs and <br>s after `node` up to the next element, as one string; removes them. */
function takeText(node) {
  let out = "";
  let n = node.nextSibling;
  while (n && (n.nodeType === Node.TEXT_NODE || n.nodeName === "BR")) {
    const next = n.nextSibling;
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent;
    n.remove();
    n = next;
  }
  return clean(out);
}

function restyleAttack(card) {
  const content = card.querySelector(":scope > .message-content");
  if (!content) return;
  // "AUTOPISTOL @ 10m": the range as a chip, so it isn't set in capitals with the name
  const h2 = card.querySelector(":scope > h2");
  const at = clean(h2?.textContent).match(/^(.*?)\s*@\s*(.+)$/);
  if (at) h2.replaceChildren(at[1], " ", el("span", "tt-range", at[2]));
  // Stats block: thumbnails, then "<b>Label:</b> value<br>" lines.
  const stats = content.querySelector(":scope > div:not(.damage-message)");
  if (stats) {
    const faces = el("div", "tt-faces");
    stats.querySelectorAll(":scope > img").forEach((img) => faces.append(img));
    const dl = el("dl", "tt-stats");
    for (const b of [...stats.querySelectorAll(":scope > b")]) {
      const value = takeText(b);
      const extra = b.nextElementSibling?.matches("span.boon, span.bane") ? b.nextElementSibling : null;
      dl.append(el("dt", null, clean(b.textContent).replace(/:$/, "")));
      const dd = el("dd", null, value);
      if (extra) dd.append(extra);
      dl.append(dd);
      b.remove();
    }
    const leftovers = [...stats.children].filter((n) => n.nodeName !== "BR"); // e.g. a skill-description
    stats.replaceChildren(faces, dl, ...leftovers);
    stats.classList.add("tt-head");
  }
  // Attack roll line.
  const label = content.querySelector(":scope > b");
  const formula = label ? takeText(label) : "";
  label?.remove();
  const totalSpan = content.querySelector(":scope > span.skill-roll");
  if (totalSpan) card.dataset.ttOutcome = buildHero(totalSpan, { formula }) ?? "";
  // Leftover text (the optional dice breakdown) and stray breaks.
  for (const n of [...content.childNodes]) {
    if (n.nodeName === "BR") n.remove();
    else if (n.nodeType === Node.TEXT_NODE && clean(n.textContent)) n.replaceWith(el("p", "tt-note", clean(n.textContent)));
  }
  // Damage button: "Damage 6 + 1 (7) / AP 2" -> label, total, how it was made.
  const btn = content.querySelector("button.damage-button");
  if (btn) {
    const s = clean(btn.textContent).replace(/^\S+\s+/, ""); // drop the "Damage" word
    const paren = s.match(/\((\d+)\)/);
    const total = paren ? paren[1] : (s.match(/\d+/) ?? [""])[0];
    const detail = clean(s.replace(/\(\d+\)/, "").replace(new RegExp(`^${total}(?!\\s*[+x×])`), "")).replace(/^\/\s*/, "");
    btn.replaceChildren(el("span", "tt-dmg-k", game.i18n.localize("TT.Chat.Damage")), el("span", "tt-dmg-v", total));
    if (detail) btn.append(el("span", "tt-dmg-x", detail.replace(/ x /g, " × ")));
  }
}

/** Skill cards: the template version (.skill-box) and the older inline one (.skill-message). */
function restyleSkill(card) {
  const totalSpan = card.querySelector("span.skill-roll");
  if (!totalSpan) return;
  // getEffectLabel: <span effectRoll>…</span><br/>Chain bonus +n
  const eff = totalSpan.nextElementSibling;
  let chainText = "";
  if (eff?.classList.contains("effectRoll")) chainText = takeText(eff);
  card.dataset.ttOutcome = buildHero(totalSpan, { chainText }) ?? "";
  card.querySelectorAll(".message-content > br").forEach((br) => br.remove());
}

/** The card's own <h2> repeats the speaker the message header already shows. */
function dropRepeatedName(li, card) {
  const sender = clean(li.querySelector(".message-sender")?.textContent).toLowerCase();
  const h2 = card.querySelector(":scope > h2");
  if (sender && h2 && clean(h2.textContent).toLowerCase() === sender) h2.classList.add("tt-repeat");
}

export function registerChatCards(isEnabled) {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!isEnabled() || !(html instanceof HTMLElement)) return;
    try {
      for (const card of html.querySelectorAll(".attack-message")) { restyleAttack(card); card.classList.add("tt-card"); }
      for (const card of html.querySelectorAll(".skill-message, .mgt2e-chat-message.skill-box")) { restyleSkill(card); card.classList.add("tt-card"); }
      for (const card of html.querySelectorAll(".mgt2e-chat-message")) { dropRepeatedName(html, card); card.classList.add("tt-card"); }
    } catch (err) {
      console.warn("traveller-theme | chat card left as MgT2e drew it", err);
    }
  });
}
