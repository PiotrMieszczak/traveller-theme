import { registerDossierSettings, registerDossierSheet } from "./sheet.mjs";

const ID = "traveller-theme";
const CLASS = "tt-theme";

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
    onChange: (on) => document.body.classList.toggle(CLASS, on)
  });
  document.body.classList.toggle(CLASS, game.settings.get(ID, "enabled"));
});
