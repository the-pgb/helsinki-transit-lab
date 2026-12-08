# Review pass: bugs, UI polish and quick wins

## What this is

A read-only review of Helsinki Transit Lab. Do not change any code. Write findings only.

A second reviewer is doing the same pass separately. The owner will compare both lists, so be specific and honest. Say how sure you are about each finding.

## The project

A live, map-led view of Helsinki's public transport in one file, `index.html`. Views: Control room, Light trails, Pulse, plus a Tour mode. Live vehicle positions come from HSL's MQTT feed (`wss://mqtt.hsl.fi`). If the feed fails, the page runs a simulation. Map tiles come from CARTO or OpenStreetMap. Hosted on Vercel as a static site. No build step.

Note: almost all the JavaScript sits on one very long, minified line inside `index.html`. Reading it may need a formatter (for example `npx prettier --parser babel`). Do not commit a formatted copy.

## What to look for

1. **Bugs.** Things that are broken or likely to break: errors, bad states, the live feed dropping, the switch to simulation, mobile layout, resizing, the URL hash, Tour mode, keyboard use.
2. **UI polish.** Spacing, alignment, type, colour, copy, inconsistent styles, things that look unfinished, especially on a phone.
3. **Quick wins.** Small changes, under about an hour each, that make it clearly better: accessibility, performance, resilience, clarity.
4. **Bigger issues.** Flag them in a short separate list. Do not design solutions.

Skip pure style opinions about the code itself unless they cause real problems.

## How to check

- Serve the folder locally (for example `npx serve .`) and open it in a browser if you can. Try desktop and a narrow phone width.
- If the live feed is not reachable, test the simulation and say so.
- Do not change files other than your report. Do not commit or push. Never look for credentials.

## Report

Write `tasks/review-grok.md`. For each finding:

- **Title**: a few words.
- **Type**: Bug, Polish, Quick win or Bigger issue.
- **Where**: the area of the UI, and the code location if you found it.
- **What happens**: one or two sentences.
- **Suggested fix**: one or two sentences.
- **Effort**: S (under 1 hour), M (half a day) or L (more).
- **Confidence**: High, Medium or Low, and whether you saw it happen or read it in the code.

Order by importance. Write in plain British English, short sentences, no em dashes.
