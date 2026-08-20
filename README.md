# Charlton Athletic Starting XI Builder

A single-page app for picking Charlton Athletic's starting XI and viewing it on a pitch in different formations. React + Vite + Tailwind CSS, client-side only — no backend, all persistence via `localStorage`.

## Running locally

```
npm install
npm run dev
```

## How it works

- **Squad** — squad data loads from [TheSportsDB](https://www.thesportsdb.com/) on first run and is cached in `localStorage` (`charlton-squad-cache`). If the live fetch fails or returns a thin roster, the app falls back to the static squad in `src/data/fallbackSquad.json` so it never breaks. Tap a player to make them a starter; selection is capped per position group based on the current formation.
- **Formation** — pick a formation preset and see the XI laid out on a pitch, with the top reserves for each position shown in smaller text underneath. Save the current lineup with a name.
- **Saved** — reload or delete previously saved lineups (`charlton-saved-lineups` in `localStorage`).

## Project structure

- `src/App.jsx` — view state, squad fetching/caching
- `src/components/SquadListView.jsx` — grouped player list, starter selection
- `src/components/FormationView.jsx` — pitch rendering, formation picker, save
- `src/components/PlayerJersey.jsx` — jersey badge + name + reserve labels
- `src/components/SavedLineupsView.jsx` — saved lineups list/load/delete
- `src/data/fallbackSquad.json` — static backup squad data
- `src/utils/formationLayout.js` — formation string → pitch slot coordinates
- `src/utils/sportsDbApi.js` — fetch + normalize squad data from TheSportsDB
