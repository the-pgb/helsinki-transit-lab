# Helsinki Transit Lab: notes for coding agents

Read this before you change anything. It applies to every agent in this repo (Grok Build, Claude, Cursor, Copilot).

## What it is

A live, map-led view of Helsinki's public transport, in one file: `index.html`. Live vehicle positions come from HSL's public MQTT feed. If the feed fails, the page runs a simulation. Hosted on Vercel as a static site, deployed from `main`.

## How the code is laid out

- `index.html`: the CSS and the markup.
- `app.js`: all the behaviour. It was rebuilt from a minified bundle, so most names are still single letters. Section notes (`// ---- ...`) mark the main parts. Rename things as you work on them.
- `routes.js`: route geometry for every line, from HSL open data. Loaded before `app.js`.
- `vendor/mqtt.min.js`: the MQTT library (mqtt.js 5.10.1, MIT licence) for the live feed. Kept in the repo rather than loaded from a CDN.
- Each view registers itself in `app.js` with an object like `{ id, name, group, mount, update, draw }`. The "How it's built" drawer in the page describes the view contract.
- After any change, check every view (Control room, Light trails, Pulse, Tour) on desktop and at phone width.

## Rules

- Keep changes small and focused on the task. No new dependencies or build tooling unless a task asks.
- Keep the look: dark panels, IBM Plex Sans and Mono, Fraunces for big captions. Use the CSS variables in `:root`.
- Copy: British English, short plain sentences, no em dashes.
- Credit data sources (HSL, OpenStreetMap, CARTO) wherever the page already does.
- Never look for or read credentials: no keychain queries, tokens, SSH keys or saved passwords. If a step seems to need them, stop and say so.
- Do not push or merge. Work on a branch and write a report. Pushing happens after review.
- Exception: Claude (Claude Code or the Claude app) builds, checks and pushes directly. See `CLAUDE.md`.

## Tasks

Tasks live in `tasks/`, one file each. Read the whole task file first. Write your report where the task says.
