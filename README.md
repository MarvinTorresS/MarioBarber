# Mario Barber — Appointment Booking

A simple, automated booking platform for a neighborhood barbershop. It replaces
the paper notebook the barber used to track appointments: clients pick an open
slot in seconds, double bookings become impossible, and the barber manages the
day's agenda from any device.

> Status: project bootstrap. See the [roadmap](#roadmap) for what comes next.

## Features (planned)

- **Online booking** — clients see only the slots that are actually free.
- **No overlaps** — the schedule enforces working hours, service durations and
  breaks, so two appointments can never collide.
- **Barber dashboard** — a mobile-first daily view to confirm, move or cancel
  appointments.
- **Themeable UI** — logo, colors, mascot sprite and sounds come from a theme
  manifest, so the look can change without touching application code.

## Tech stack

| Area      | Choice                                     |
| --------- | ------------------------------------------ |
| Framework | Next.js (App Router) + React               |
| Language  | TypeScript (strict)                        |
| Styling   | Tailwind CSS                               |
| Quality   | ESLint, Prettier (+ Tailwind class sorter) |
| Testing   | Vitest                                     |
| CI        | GitHub Actions (lint, typecheck, test)     |

## Project structure

```
src/
  app/
    (public)/booking/      # client-facing booking flow
    (admin)/dashboard/     # barber dashboard
  features/
    booking/               # booking feature (vertical slice)
      domain/              #   entities and business rules, framework-free
      application/         #   use cases
      infrastructure/      #   persistence and external services
      ui/                  #   React components
    schedule/              # working hours and availability (same layers)
  theme/                   # theme contract and loader
  lib/                     # shared utilities
db/migrations/             # database migrations
tests/e2e/                 # end-to-end tests
public/themes/default/     # default theme: manifest, logo, sprite, sounds
```

Each feature follows a layered layout so business rules (for example "two
appointments cannot overlap") live in `domain/` and can be unit-tested without
Next.js or a database.

### Themes

The UI reads its branding from `public/themes/<name>/manifest.json`, selected
with the `NEXT_PUBLIC_THEME` environment variable. A theme only declares what
it changes; everything else falls back to the `default` theme. The `local`
theme folder is git-ignored so private assets can be used locally without
being published.

## Getting started

Requirements: Node.js 20.19 or newer and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

### Scripts

| Command             | Description                       |
| ------------------- | --------------------------------- |
| `npm run dev`       | Start the development server      |
| `npm run build`     | Production build                  |
| `npm start`         | Serve the production build        |
| `npm run lint`      | Lint with ESLint                  |
| `npm run typecheck` | Type-check with `tsc --noEmit`    |
| `npm test`          | Run unit tests with Vitest        |
| `npm run format`    | Format the codebase with Prettier |

## Roadmap

1. **Foundations** — project setup, tooling, CI, folder architecture and the
   theme system.
2. **Scheduling core** — services, working hours, availability calculation and
   overlap prevention, backed by a database.
3. **Barber dashboard** — daily agenda to view, confirm, reschedule and cancel
   appointments from a phone.
4. **Online booking & launch** — public booking flow for clients, notifications
   and production deployment.
