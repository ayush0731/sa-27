# SA27 trip board

A two-person planner for the 2027 Cricket World Cup in South Africa. It tracks savings against a budget of ₹1,75,000 each, pending tasks and the day-by-day itinerary.

There is no backend. Each browser keeps its own copy of the trip.

## Run it

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Tests money, merge, sync links and starter data |
| `npm run build` | Type-checks, then builds to `dist/` |
| `npm run preview` | Serves the build locally |

`dist/` works on any static host, including a sub-path. Both people must open the app from the same hosted address, because a sync link points back to the address it was made on.

## Sync

Press **Sync**, send the link, and open it on the other phone. The app merges both copies and keeps the latest edit of each item. Changes travel one way per link, so send one back to finish a two-way sync.

The link contains the whole trip, including savings. The data sits after the `#`, so the web host never receives it, but anyone with the link can read it.

Clearing browser data erases that browser's copy. Download a backup from the Sync window now and then.

## Code map

| File | Owns |
|---|---|
| `src/model.ts` | Record types |
| `src/seed.ts` | Starter tasks, costs, itinerary and India's fixtures |
| `src/money.ts` | Balance rules and rupee parsing |
| `src/sync.ts` | Validation, merge and share links |
| `src/store.ts` | Saved state and every write |
| `src/pages/` | One file per page |

See [docs/SCOPE.md](docs/SCOPE.md) for what the app covers and why.
