# SA27 trip board

A two-person planner for the 2027 Cricket World Cup in South Africa. It tracks savings against a budget of ₹1,75,000 each, pending tasks and the day-by-day itinerary.

The trip is one JSON document in a shared database, so every device shows the same board. Each device also keeps a copy, and changes made offline are sent later.

## Run it

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Tests money, merge, ticket news and starter data |
| `npm run build` | Type-checks, then builds to `dist/` |
| `npm run preview` | Serves the build locally |

`npm run dev` has no server, so it keeps changes in that browser only.

## On a phone

The layout is built for phones first and widens for desktop. Once the app is hosted over HTTPS, open it on the phone and choose **Add to Home Screen** to run it full screen with its own icon. It still needs a connection to open.

On iPhone, the Home Screen app asks for the trip code again, because it keeps its own storage, separate from Safari.

## Ticket watch

Every 3 hours a GitHub Action searches for ticket news with Tavily and has Gemini read the results. It publishes the answer to the `ticket-data` branch, which the board shows. It sends a phone notification when a sale date is announced, within a day of that date, and when tickets open.

To set it up:

1. Get free API keys from [Tavily](https://app.tavily.com) and [Google AI Studio](https://aistudio.google.com/apikey). Leave billing off in Google AI Studio to stay on its free tier.
2. Install the [ntfy](https://ntfy.sh) app on both phones and subscribe to the same long, random topic name. Anyone who knows the name can read and send messages, so do not write it in this repo.
3. In the GitHub repo, open **Settings > Secrets and variables > Actions** and add `TAVILY_API_KEY`, `GEMINI_API_KEY` and `NTFY_TOPIC`.
4. Open **Actions > Ticket watch > Run workflow**. Both phones should get a test notification.

Scheduled runs work only from the default branch and can start late. GitHub turns them off after 60 days without repo activity in a public repo. The board warns you when the last check is over 12 hours old.

The repo must stay public, because the board reads the result from GitHub without signing in.

## Shared trip

Host the app on Vercel, then set this up once:

1. In the Vercel project, open **Storage**, create an **Upstash for Redis** database on the free plan and connect it to the project. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` itself.
2. In **Settings > Environment Variables**, add `TRIP_CODE` with a random value of at least 12 characters. `openssl rand -hex 8` makes one.
3. Redeploy, open the app and enter the code. Each device asks for it once.

Anyone with the code can read and change the trip. To lock everyone out, change `TRIP_CODE` and redeploy.

Changes are sent straight away, and open devices check for new ones every 15 seconds. The latest edit of each item wins. Tap the status in the top corner to download or restore a backup.

## Code map

| File | Owns |
|---|---|
| `src/model.ts` | Record types |
| `src/seed.ts` | Starter costs, itinerary and India's fixtures |
| `src/money.ts` | Balance rules and rupee parsing |
| `src/sync.ts` | Validation and merge |
| `src/live.ts` | Automatic sync with the server |
| `api/trip.js` | The server: checks the trip code and stores the trip |
| `src/store.ts` | Saved state and every write |
| `src/BigMatch.tsx` | Match posters, countdown and replays on the board |
| `scripts/ticket-watch.mjs` | The ticket check that GitHub Actions runs |
| `src/pages/` | One file per page |

See [docs/SCOPE.md](docs/SCOPE.md) for what the app covers and why.
