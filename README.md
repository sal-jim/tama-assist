# Tama-Assist

A tamagotchi-inspired AI assistant. Hatch your assistant, care for it, and issue commands through the console.

Hatching mirrors Tamaweb's flow: start incubation and wait ~15-30 seconds for the egg to hatch.

## Quick start

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` - start the Vite dev server
- `npm run build` - production build
- `npm run test` - run unit tests
- `npm run lint` - lint the codebase

## CLI bridge (optional)

If you choose `CLI Bridge` in Connections, the app will `POST` to your endpoint with:

```json
{
  "command": "feed and status",
  "profile": { "name": "Nova", "personality": "cyborg", "sprite": "default" },
  "stats": { "hunger": 70, "energy": 60, "mood": 80, "cleanliness": 75, "age": 12, "poopCount": 0, "isAlive": true, "activity": "idle", "activityTicks": 0 },
  "hatchStatus": "hatched"
}
```

Return JSON like:

```json
{ "reply": "Acknowledged", "action": "feed" }
```

Supported fields in responses:

- `reply` (string)
- `action` (`feed`, `play`, `clean`, `rest`, `focus`)
- `rename` (string)
- `personality` (`dragon`, `cyborg`, `secretary`)
- `sprite` (`default`, `black-cat`, `dragon`)

Local commands include: `hatch`, `feed`, `play`, `clean`, `rest`, `focus`, `status`, `rename <name>`, `email`.

## Attribution

Gameplay flow and environment systems are adapted from Tamaweb, licensed under CC BY-NC-SA 4.0. Tamaweb name, branding, and visual assets are not used here and remain with their respective owners. If you redistribute this project, preserve the CC BY-NC-SA terms and attribution.

## Sound effects

This project uses Tamaweb sound effects (with explicit permission) stored under `public/sfx`. The procedural Web Audio tones remain as a fallback if the browser cannot play the files.
