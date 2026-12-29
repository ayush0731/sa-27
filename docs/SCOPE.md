# Scope

## Goal

Get two people from India to South Africa for the 2027 Cricket World Cup on ₹1,75,000 each. At any moment the app should answer three questions: how much do we have, what is pending, and where are we each day?

## In scope

**Board**
- The latest ticket news, checked every 3 hours, with a phone notification when it changes. The app never buys tickets.
- A poster for each India match in the plan, with a live countdown. Some have a short replay of a past match.
- Days left until the first itinerary day.
- Each person's total against their budget, the gap, and the monthly saving needed to close it.
- Each person's next tasks, and the first itinerary stops.

**Money**
- Each person enters what they have, then adds or takes out money.
- Trip payments are recorded separately and linked to a cost, such as flights.
- History per person. Deletes can be undone.
- An editable cost plan showing planned and paid amounts.

**Pending**
- One list per person, sorted by due date, with late tasks marked.
- A task for both people creates one copy each.

**Itinerary**
- Stops grouped by day: matches, travel, stays and sights. Each can be marked booked.
- India's five group matches, which can be added to the plan.

**Sync and backup**
- Share link that merges two phones, plus a backup file.

## Money rules

- In hand = added − taken out − paid for trip.
- Covered = in hand + paid for trip. Paying for a flight does not move you further from the target.
- Still needed = budget − covered, never below zero.
- Nobody can take out or pay more than they have in hand.

## Starter data

Everything here can be edited in the app, except the fixture list in `src/seed.ts`.

| Data | Basis |
|---|---|
| India's group fixtures | Two published lists that agreed, checked 29 December 2026 |
| Ticket sales | ICC: Phase 1 ballot closed 21 November 2026. Phase 2 is due in early 2027, with no exact date yet |
| ETA, about R500 | Travel agency sites, not an official page. Confirm at eta.dha.gov.za |
| Cost plan | Rough estimates that add up to ₹1,75,000. Not quotes |
| Itinerary, 2 to 12 October | A suggested draft covering Australia and Pakistan. Depends on getting tickets |

The trip ends on 12 October, so the draft skips India's matches in Centurion (14 October), Bloemfontein (17 October) and Victoria Falls (24 October). All three add days and cost, and Victoria Falls is in Zimbabwe, which has its own entry rules.

## Out of scope

- Accounts, a server and live sync. Two phones update only when a link is opened.
- Bank connections, currency conversion and splitting shared bills.
- Booking flights, stays or tickets.

## Worth adding later

- Offline support, so the itinerary opens without data in South Africa.
- A small hosted database, if sending links becomes a chore.
