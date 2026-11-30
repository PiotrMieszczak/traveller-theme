import { buildView, THEMES } from "./sheet-model.mjs";

const ID = "traveller-theme";
const TEMPLATE = `modules/${ID}/templates/dossier.hbs`;
const traveller = () => game.settings.get(ID, "enabled");

export function registerDossierSettings() {
  game.settings.register(ID, "sheetTheme", {
    name: "TT.Sheet.Theme",
    hint: "TT.Sheet.ThemeHint",
    scope: "client",
    config: true,
    type: String,
    choices: Object.fromEntries(THEMES.map((t) => [t, `TT.Theme.${t}`])),
    default: "astro",
    onChange: () => Object.values(ui.windows).filter((w) => w instanceof foundry.appv1.sheets.ActorSheet && w.options.classes.includes("tt-dossier")).forEach((w) => w.render())
  });
}

/**
 * The dossier sheet extends MgT2e's own traveller sheet: getData, rolls (.rollable), the damage
 * dialog (.edit-dmg), item actions (.item-*), drag and drop and form submission all stay the system's.
 * Only the template, a play/edit mode and a few view toggles are ours.
 */
export function registerDossierSheet() {
  const Base = CONFIG.Actor.sheetClasses?.traveller?.["mgt2e.MgT2ActorSheet"]?.cls;
  if (!Base) {
    console.warn(`${ID} | MgT2e traveller sheet not found; dossier sheet not registered.`);
    return;
  }

  class TravellerDossierSheet extends Base {
    static get defaultOptions() {
      return foundry.utils.mergeObject(super.defaultOptions, {
        classes: ["mgt2e", "sheet", "actor", "tt-dossier"],
        width: 840,
        height: 900,
        tabs: [{ navSelector: ".tt-tabs", contentSelector: ".tt-body", initial: "skills" }]
      });
    }

    get template() {
      return this._look ? TEMPLATE : super.template;
    }

    // Each player picks the look (the theme's "enabled" setting). With it off, this sheet is
    // MgT2e's own traveller sheet: its options, template and tabs, untouched.
    _look = true;
    _applyLook() {
      const on = traveller();
      if (on === this._look) return;
      this._look = on;
      const opts = on ? this.constructor.defaultOptions : Base.defaultOptions;
      for (const k of ["classes", "tabs", "width", "height"]) this.options[k] = opts[k];
      Object.assign(this.position, { width: opts.width, height: opts.height });
      this._tabs = this._createTabHandlers();
    }

    render(force, options) {
      this._applyLook();
      return super.render(force, options);
    }

    _edit = false;
    _trainedOnly = false;
    _open = new Set();

    async getData() {
      const context = await super.getData();
      const label = (key) => {
        const s = game.i18n.localize(`MGT2.Skills.${key}`);
        return s.startsWith("MGT2.") ? key : s;
      };
      context.tt = buildView(context.system, {
        skills: context.SKILLS,
        weapons: context.weapons, armour: context.armour, gear: context.gear, augments: context.augments,
        label
      }, { trainedOnly: this._trainedOnly, open: this._open, edit: this._edit && this.isEditable });
      context.tt.theme = game.settings.get(ID, "sheetTheme");
      context.tt.canEdit = this.isEditable;
      return context;
    }

    _getHeaderButtons() {
      const buttons = super._getHeaderButtons();
      if (!this._look) return buttons;
      if (this.isEditable) {
        buttons.unshift({
          label: this._edit ? "TT.Sheet.Play" : "TT.Sheet.Edit",
          class: "tt-mode",
          icon: this._edit ? "fas fa-dice" : "fas fa-pen",
          onclick: () => { this._edit = !this._edit; this.render(true); }
        });
      }
      buttons.unshift({
        label: "TT.Sheet.ThemeShort",
        class: "tt-theme-pick",
        icon: "fas fa-palette",
        onclick: () => {
          const next = THEMES[(THEMES.indexOf(game.settings.get(ID, "sheetTheme")) + 1) % THEMES.length];
          game.settings.set(ID, "sheetTheme", next);
        }
      });
      return buttons;
    }

    async _render(force, options) {
      await super._render(force, options);
      if (!this._look) return;
      // The header is rebuilt only on a full render, so keep the mode button's label honest.
      const mode = this.element?.find?.(".tt-mode");
      if (mode?.length) mode.html(`<i class="${this._edit ? "fas fa-dice" : "fas fa-pen"}"></i>${game.i18n.localize(this._edit ? "TT.Sheet.Play" : "TT.Sheet.Edit")}`);
    }

    activateListeners(html) {
      super.activateListeners(html);
      if (!this._look) return;
      html.find(".tt-spec-toggle").on("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const id = ev.currentTarget.dataset.skill;
        this._open.has(id) ? this._open.delete(id) : this._open.add(id);
        this.render();
      });
      html.find("[data-tt-show]").on("click", (ev) => {
        this._trainedOnly = ev.currentTarget.dataset.ttShow === "trained";
        this.render();
      });
      html.find(".tt-filter").on("input", (ev) => {
        const q = ev.currentTarget.value.trim().toLowerCase();
        html.find(".tt-sk").each((_, row) => {
          const name = row.dataset.name ?? "";
          row.hidden = q !== "" && !name.toLowerCase().includes(q);
        });
      });
    }
  }

  const Actors = foundry.documents.collections.Actors;
  Actors.registerSheet(ID, TravellerDossierSheet, { types: ["traveller"], label: "TT.Sheet.Label", makeDefault: true });
}
