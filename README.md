# Traveller Theme: Astrogation (`traveller-theme`)

A Foundry VTT module that gives the interface a Traveller look: the UI is drawn as a
subsector astrogation chart, with a hex-grid ground, route-line accents and tabular figures.
For Mongoose Traveller 2e it also adds the **Traveller Dossier** character sheet and
restyled roll cards in chat. No build step, no dependencies.

> **Unofficial fan project.** This module is not affiliated with, endorsed by or connected
> to Mongoose Publishing, Far Future Enterprises or the official Traveller game. Traveller
> is a trademark of Far Future Enterprises. The module contains no rules text or artwork
> from the official books.

## Features

- **Astrogation interface.** Restyles the core Foundry UI (sidebar, windows, chat, controls).
  Applies when the Applications and Interface colour schemes are both set to **Dark**.
- **Per-player switch.** Each player turns the look on or off for themselves: the module
  setting, the button in every actor sheet's title bar, or **Alt+T**.
- **Faction colours.** Each player picks a colour palette (backgrounds, panels, lines, text and accents) for the whole interface and the
  Dossier sheet: Astrogation, Free Trader, Imperial Navy, House Drinax, Aslan or Black & White. All text
  colour pairs meet WCAG AA contrast.
- **Traveller Dossier sheet (MgT2e).** A character sheet built on the MgT2e system's own
  traveller sheet, so rolls, damage, items and drag-and-drop keep working. Play and Edit
  modes, a skill filter and a trained-only view.
- **Chat roll cards (MgT2e).** Plain outcome wording and clearer damage on roll messages.
- **Languages:** English and Polish.

## Install

In Foundry, go to **Add-on Modules → Install Module** and paste this manifest URL:

```
https://github.com/PiotrMieszczak/traveller-theme/releases/latest/download/module.json
```

Then enable **Traveller Theme: Astrogation** in your world. To install by hand, unzip
`traveller-theme.zip` from the [latest release](https://github.com/PiotrMieszczak/traveller-theme/releases/latest)
into `Data/modules/traveller-theme`.

Works on Foundry v13 and v14. The Dossier sheet and chat cards need the
[Mongoose Traveller 2e](https://foundryvtt.com/packages/mgt2e) system; the interface
theme works with any system.

## Development

- Unit tests for the sheet model: `node --test test/sheet-model.test.mjs`
- `test/render-harness.mjs` renders the Dossier template with Foundry's Handlebars for visual
  checks. Run it inside the Foundry container.

## License

[MIT](LICENSE): free to use, change and share. The bundled fonts are under the SIL Open
Font License (see `fonts/`).
