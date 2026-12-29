# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

SA27 is a two-person trip planner (savings, tasks, itinerary) for the 2027 Cricket World Cup. React 19 + Vite + TypeScript, hosted on Vercel with one function, `api/trip.js`. Read [docs/SCOPE.md](docs/SCOPE.md) before adding features: it lists what is in and out of scope, the money rules, and the sources behind the starter data.

## Commands

```sh
npm run dev                      # dev server
npm run build                    # type-check (tsc --noEmit), then build to dist/
npm test                         # all tests, single run
npm test -- -t "merge keeps"     # tests whose name matches
npx tsc --noEmit                 # type-check only
```

There is no linter. `src/sync.test.ts` also covers money, dates and starter data.

## Architecture

**State.** A `Trip` is five collections (`people`, `entries`, `tasks`, `stops`, `costs`), each a map of id to record. `src/store.ts` holds the current trip, saves it to `localStorage` and owns every write: change data through `put`, `remove`, `restore` or `mergeIn`. `put` stamps `updatedAt`, which merging depends on. Pages receive `trip` as a prop from `src/main.tsx`.

**Sync.** `src/live.ts` pulls the shared trip, merges it, and sends back anything the server lacks: after each edit, every 15 seconds and when the app returns to view. `api/trip.js` stores one JSON document in Upstash Redis behind `TRIP_CODE` and refuses a save based on an old `rev`, so the client pulls and merges again. The server never merges or validates records. `npm run dev` has no server and stays local. `merge` in `src/sync.ts` keeps the latest edit of each record, and must give the same result in either order.

- Deletes are soft (`deleted: true`), otherwise a merge would bring the record back. Read collections through `live()` when deleted records should not count.
- A task has one owner. A job for both people is two tasks, so ticks never collide in a merge.

**Validation.** `readTrip` checks all data from the server, backup files and `localStorage` against `SHAPES` in `src/sync.ts`. When adding a field to a record in `src/model.ts`, add it to `SHAPES` too, or it is dropped on load. Make it `optional`, or trips saved before the change are rejected: the app then starts from the seed and keeps the old data only under a `sa27:trip:damaged-*` key.

**Seed.** Starter records in `src/seed.ts` have fixed ids and `updatedAt: 0`. `writeTrip` leaves these untouched records out, and `readTrip` merges them back in from the seed. As a result:

- Editing seed content changes existing trips wherever the user has not edited that record.
- Seed ids must stay stable. Give a new stop an unused id, and never reuse a retired one, or users' saved edits attach to the wrong stop.
- Tests require seed costs to add up to the budget and match stops to agree with `INDIA_MATCHES`.

**Routing.** Pages use hash routes, and Vite's `base` is `./`, so the build works from a sub-path. Until both people have names, the app shows `Setup` instead of the pages.

**Ticket watch.** `.github/workflows/ticket-watch.yml` runs `scripts/ticket-watch.mjs` every 3 hours and force-pushes `tickets.json` to the `ticket-data` branch. `src/TicketWatch.tsx` fetches that file from GitHub. The script imports `src/tickets.ts` directly through Node's type stripping, so keep that file free of enums and imports. API keys live only in GitHub secrets, never in the app.

## Conventions

- Amounts are whole rupees. Parse typed amounts with `parseAmount` and display them with `inr`.
- Dates are `YYYY-MM-DD` strings and are formatted in UTC. Use the helpers in `src/dates.ts`.
- A trip payment reduces money in hand but still counts towards the budget. `standing()` in `src/money.ts` owns this calculation.
- The phone layout is the primary one, with a single breakpoint at 760px in `src/styles.css`. Check changes at 320px and 390px wide as well as on desktop.
- The theme is dark only. Use the colour tokens in `:root`: gold is for actions and matches, `--a` and `--b` are for the two people.
- Use `Pair` from `src/ui.tsx` for per-person panels. Desktop shows both and phones show one with a switch, so each child must be a `.lane` with `data-person`.
- `public/icon-*.png` are renders of `public/icon.svg`. Regenerate them when the SVG changes.
