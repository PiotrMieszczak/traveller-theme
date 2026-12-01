import { registerDossierSheet, addSheetColourField } from "./sheet.mjs";
import { registerChatCards } from "./chat.mjs";
import { styleImports } from "./styles.mjs";

const ID = "traveller-theme";

document.head.append(Object.assign(document.createElement("style"), { textContent: styleImports(import.meta.url) }));
const CLASS = "tt-theme";
const enabled = () => game.settings.get(ID, "enabled");
const toggle = () => game.settings.set(ID, "enabled", !enabled());

/** Switch the interface theme for this player: the interface by CSS, chat cards by re-render. Sheets are not touched. */
function applyLook(on) {
  document.body.classList.toggle(CLASS, on);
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

// The Dossier's colour is chosen per character in the ⚙ Sheet dialog, next to the sheet itself.
Hooks.on("renderDocumentSheetConfig", addSheetColourField);
