# Helsinki Transit Lab

A live, map-led view of Helsinki's public transport, built as a single HTML file.

- Views: Control room (network clock, delay ridgelines, punctuality league), Light trails, Pulse, plus a cinematic Tour mode.
- Live vehicle positions come from HSL's public high-frequency positioning feed (MQTT over WebSockets). If the feed can't be reached, the page runs a simulation instead.
- Route geometry: HSL open data (HSL lines GeoJSON).
- Street map: CARTO basemaps, © OpenStreetMap contributors, © CARTO.

No build step. Vercel serves the folder as a static site: `index.html`, `app.js`, `routes.js` and `vendor/`.
