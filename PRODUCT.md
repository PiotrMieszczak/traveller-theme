# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Foundry VTT module: plain CSS plus a small ES module (no build step), matching the author's other modules (Party Quest Log, Synced Music).

## Users

A Polish home group playing the Mongoose Traveller 2e campaign *Pirates of Drinax* in Foundry VTT. The GM runs the world (scenes, journals, chat, combat). Players work through their character sheets, the chat log and journals during a session, often for hours on end.

## Product Purpose

Give the whole Foundry interface a Traveller identity, so the table feels like it's working a starship and not a fantasy tabletop. Success means the group switches it on and keeps it on: the UI reads as Traveller at a glance, and nothing gets harder to read or use.

## Operating Context

- Foundry VTT **v14** (server reports 14.370) running on a remote VPS. The theme must also load on v13.
- Game system: **Mongoose Traveller 2e** (`mgt2e`, v0.23.x). Its sheets are scoped `.mgt2e.sheet` and use Mongoose's own orange/grey house style with Anton and Roboto fonts.
- Other modules in the world: Party Quest Log, Synced Music, Dice So Nice, Popout, Global Progress Clocks, Forien's Quest Log.
- Long sessions on laptops and desktops; chat and sheets are read constantly.
- The Foundry UI and MgT2e run in **English**; all interface copy is English (localised through Foundry, with Polish as a second language file).

## Capabilities and Constraints

- Scope: the core UI (sidebar, chat, scene controls, players, hotbar, window frames, journals, buttons, inputs) **and** the MgT2e character, NPC and ship sheets.
- Each user can turn it on or off for themselves (a client setting). Turning it off must leave stock Foundry untouched.
- Must not break the canvas, the ProseMirror editor or system sheet behaviour. Must survive minor system updates: prefer Foundry's and the system's CSS variables over deep selectors.
- Fonts must be bundled locally with licences that allow redistribution (no CDN).

## Brand Commitments

- Traveller setting (Third Imperium, Trojan Reach). No official Mongoose or Far Future logos or trade dress; the theme evokes the genre without imitating either brand.
- No militaristic or imperial insignia used as decoration.

## Evidence on Hand

- Foundry core CSS structure and variables, read from the live server (v14.370).
- MgT2e system CSS (`css/mgt2.css` and the others) and sheet templates, read from the live server.

## Product Principles

1. Legibility first: a three-hour session must not tire the eyes.
2. Theme through variables; reach for selectors only where a variable doesn't exist.
3. Off means off: no leftover styling when the setting is disabled.
4. Genre, not brand.

## Accessibility & Inclusion

WCAG AA contrast for body text and controls. Respect `prefers-reduced-motion` and `prefers-reduced-transparency`.
