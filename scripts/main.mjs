import { registerDossierSettings, registerDossierSheet } from "./sheet.mjs";
import { registerChatCards } from "./chat.mjs";

const ID = "traveller-theme";
const CLASS = "tt-theme";
const enabled = () => game.settings.get(ID, "enabled");
const toggle = () => game.settings.set(ID, "enabled", !enabled());

/** Apply the player's look everywhere at once: interface, open actor sheets, chat cards. */
function applyLook(on) {
  document.body.classList.toggle(CLASS, on);
  for (const app of Object.values(ui.windows)) {
    // Reopen rather than repaint: the title bar (and the dossier's window options) are built only on open.
    if (app instanceof foundry.appv1.sheets.ActorSheet) app.close().then(() => app.render(true));
  }
  for (const li of document.querySelectorAll("#chat .chat-message[data-message-id]")) {
    const message = game.messages.get(li.dataset.messageId);
    if (message) ui.chat.updateMessage(message);
  }
}

// The system registers its sheets in its own init hook; ours goes in once it has run.
Hooks.once("setup", () => {
  if (game.system.id === "mgt2e") registerDossierSheet();
});

Hooks.once("init", () => {
  if (game.system.id === "mgt2e") {
    registerDossierSettings();
    foundry.applications.handlebars.loadTemplates([`modules/${ID}/templates/dossier-record.hbs`, `modules/${ID}/templates/dossier-state.hbs`]);
  }
  game.settings.register(ID, "enabled", {
    name: "TT.Setting.name",
    hint: "TT.Setting.hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: applyLook
  });
  game.keybindings.register(ID, "toggleLook", {
    name: "TT.Look.Toggle",
    editable: [{ key: "KeyT", modifiers: ["Alt"] }],
    onDown: () => { toggle(); return true; }
  });
  document.body.classList.toggle(CLASS, enabled());
  if (game.system.id === "mgt2e") registerChatCards(enabled);
});

// Every actor sheet (character, NPC, ship) gets the switch in its title bar.
Hooks.on("getActorSheetHeaderButtons", (app, buttons) => {
  const on = enabled();
  buttons.unshift({
    label: on ? "TT.Look.Official" : "TT.Look.Traveller",
    class: "tt-look",
    icon: on ? "fas fa-book" : "fas fa-satellite",
    onclick: toggle
  });
});
