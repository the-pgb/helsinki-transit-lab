# Helsinki Transit Lab: notes for coding agents

Read this before you change anything. It applies to every agent in this repo (Grok Build, Claude, Cursor, Copilot).

## What it is

A live, map-led view of Helsinki's public transport, in one file: `index.html`. Live vehicle positions come from HSL's public MQTT feed. If the feed fails, the page runs a simulation. Hosted on Vercel as a static site, deployed from `main`.

## How the code is laid out

- `index.html` holds the CSS, the markup and all the JavaScript.
- The JavaScript is minified onto one long line. Format a copy to read it. Do not reformat the file in a commit unless a task asks for it.
- Each view registers itself with `registerView({...})`. The "How it's built" drawer in the page describes the view contract.

## Rules

- Keep changes small and focused on the task. No new dependencies or build tooling unless a task asks.
- Keep the look: dark panels, IBM Plex Sans and Mono, Fraunces for big captions. Use the CSS variables in `:root`.
- Copy: British English, short plain sentences, no em dashes.
- Credit data sources (HSL, OpenStreetMap, CARTO) wherever the page already does.
- Never look for or read credentials: no keychain queries, tokens, SSH keys or saved passwords. If a step seems to need them, stop and say so.
- Do not push or merge. Work on a branch and write a report. Pushing happens after review.

## Tasks

Tasks live in `tasks/`, one file each. Read the whole task file first. Write your report where the task says.
