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

## On a phone

The layout is built for phones first and widens for desktop. Once the app is hosted over HTTPS, open it on the phone and choose **Add to Home Screen** to run it full screen with its own icon. It still needs a connection to open.

On iPhone, add it to the Home Screen before entering anything, because the Home Screen app keeps its own data, separate from Safari.

## Ticket watch

Every 3 hours a GitHub Action searches for ticket news with Tavily and has Gemini read the results. It publishes the answer to the `ticket-data` branch, which the board shows. It sends a phone notification when a sale date is announced, within a day of that date, and when tickets open.

To set it up:

1. Get free API keys from [Tavily](https://app.tavily.com) and [Google AI Studio](https://aistudio.google.com/apikey). Leave billing off in Google AI Studio to stay on its free tier.
2. Install the [ntfy](https://ntfy.sh) app on both phones and subscribe to the same long, random topic name. Anyone who knows the name can read and send messages, so do not write it in this repo.
3. In the GitHub repo, open **Settings > Secrets and variables > Actions** and add `TAVILY_API_KEY`, `GEMINI_API_KEY` and `NTFY_TOPIC`.
4. Open **Actions > Ticket watch > Run workflow**. Both phones should get a test notification.

Scheduled runs work only from the default branch and can start late. GitHub turns them off after 60 days without repo activity in a public repo. The board warns you when the last check is over 12 hours old.

The repo must stay public, because the board reads the result from GitHub without signing in.

## Sync

Press **Sync**, send the link, and open it on the other phone. The app merges both copies and keeps the latest edit of each item. Changes travel one way per link, so send one back to finish a two-way sync.

The link contains the whole trip, including savings. The data sits after the `#`, so the web host never receives it, but anyone with the link can read it.

Clearing browser data erases that browser's copy. Download a backup from the Sync window now and then.

## Code map

| File | Owns |
|---|---|
| `src/model.ts` | Record types |
| `src/seed.ts` | Starter costs, itinerary and India's fixtures |
| `src/money.ts` | Balance rules and rupee parsing |
| `src/sync.ts` | Validation, merge and share links |
| `src/store.ts` | Saved state and every write |
| `src/BigMatch.tsx` | Match posters, countdown and replays on the board |
| `scripts/ticket-watch.mjs` | The ticket check that GitHub Actions runs |
| `src/pages/` | One file per page |

See [docs/SCOPE.md](docs/SCOPE.md) for what the app covers and why.
