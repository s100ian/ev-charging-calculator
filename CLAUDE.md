# CLAUDE.md

## Project Overview

EV Charging Calculator — a React SPA that models electric vehicle charging sessions. Installable as a PWA. Deployed to GitHub Pages at `https://s100ian.github.io/ev-charging-calculator/`.

## Tech Stack

- **React 19** + **TypeScript 6.0** (strict mode)
- **Vite 8** — build tool & dev server
- **Vitest 5** + **@testing-library/react** — unit/component testing (jsdom)
- **Playwright** — E2E testing (Chromium only)
- **ESLint 10** — flat config, no Prettier
- **husky** + **lint-staged** — pre-commit ESLint fix and typecheck when `.ts`/`.tsx` files are staged
- **GitHub Actions** — CI and deployment to GitHub Pages

## Commands

| Command | Description |
|---------|-------------|
| `npm run verify` | **Primary gate:** lint + unit tests with coverage thresholds + build (includes typecheck) |
| `npm run verify:all` | `verify` plus Playwright E2E |
| `npm run dev` | Start dev server with HMR |
| `npm run build` | TypeScript check + Vite build |
| `npm run lint` | ESLint on all files |
| `npm test` | Run Vitest test suite (non-interactive) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:coverage` | Run tests with coverage report (enforces thresholds; also run in CI) |
| `npm run test:e2e` | Run Playwright E2E tests (starts the dev server itself) |
| `npm run preview` | Preview production build |

## Project Structure

```
src/
├── components/       # React functional components
├── context/          # ThemeContext (light/dark following the device), LanguageContext
├── hooks/            # useCars (saved cars), useChargePlan, useChargingResults (derived values)
├── i18n/             # en.ts and bg.ts (all texts and formats), language.ts (detection)
├── utils/            # calculations.ts (charging model), cars.ts, storage.ts, currency.ts, time.ts
├── test/setup.ts     # Vitest setup
├── App.tsx           # Root component — owns all calculator input state
├── App.css           # All application styles (CSS variables for theming)
├── index.css         # Global resets
├── pwa.ts            # Service worker registration, update and install prompts
└── main.tsx          # Entry point
e2e/                  # Playwright specs
scripts/app-version.ts # Build-time version (see Versioning & Deployment)
pwa.config.ts         # Vite plugin that generates the service worker
public/               # Icons and the static manifest.webmanifest
docs/ideas/           # Feature proposals, one file per idea
```

## Code Conventions

- **Components:** `React.FC<Props>` with PascalCase interface names suffixed with `Props`, default exports
- **Quotes:** Double quotes
- **Semicolons:** Yes
- **Indentation:** 2 spaces, except `calculations.ts`, `calculations.test.ts` and `ThemeContext.tsx`, which use 4. Match the file you are editing.
- **Imports:** Named imports from React (`import { useState } from "react"`), relative paths (no aliases)
- **Styling:** Plain CSS with CSS custom properties for theming — no CSS-in-JS, no Tailwind, no SCSS
- **Functions:** Arrow functions preferred for callbacks
- **Tests:** Co-located as `<Name>.test.ts(x)`

## Versioning & Deployment

- Every push to `main` runs CI (`.github/workflows/ci.yml`), deploys to GitHub Pages, and tags the commit `vX.Y.Z`. There is no manual deploy or release command. Runs on `main` queue up; if several commits are waiting, only the newest is deployed and tagged, so version tags can skip numbers.
- The version is computed at build time by `scripts/app-version.ts` and exposed as `__APP_VERSION__` (shown for 3 seconds after five quick taps on the page title, see `AppTitle.tsx`):
  - `MAJOR.MINOR` come from `package.json`
  - `PATCH` = number of first-parent commits since the commit that last changed `"version"` in `package.json`
- To bump major/minor, edit `package.json` (e.g. `1.6.0`); never bump the patch by hand
- Needs full git history; in a shallow clone it falls back to the plain `package.json` version

## Key Architecture Decisions

- Up to 10 cars are saved (`cars` and `selectedCarId` in localStorage). A car holds its name, capacity, consumption, current and target SoC; charging power, tariff and departure time are shared. `useCars` decides which card is shown; `CarCarousel` scrolls to it, and reports a swipe only once it rests
- Two cars cannot have the same name (`isCarNameTaken`: ignores letter case, and includes the default names in every language). A default name comes from the car's `id`, so it does not change when another car is deleted
- Other calculator input state lives in `App.tsx` and is passed down as props; derived values are computed in `src/hooks/`, so add new ones there rather than in `App.tsx`
- The charging model lives in `src/utils/calculations.ts` as pure functions; test new math there directly
- Inputs persist to localStorage on change and restore on mount via `src/utils/storage.ts`. Guard localStorage access with try/catch, since it can throw. The single car of earlier versions (`usableCapacity`, `consumption`, `currentSoC`, `targetSoC`) becomes the first car. Legacy `volts`/`amps` values are still read as a fallback for `chargingPowerKw`.
- Theme follows the device (`prefers-color-scheme`, live) via React Context, setting `data-theme` on `<html>` for CSS variable switching; there is no manual toggle
- The language follows the browser (`navigator.languages`, first of Bulgarian or English, otherwise English) until the user switches it, which is stored as `language`. The globe button switches directly and names the other language; a menu was dropped because there are only two. Components read texts through `useLanguage()`; pure functions take the messages as a parameter. Put every text and number format in `src/i18n/en.ts` and `bg.ts`, never in a component, and never use a displayed text as a key
- Charging calculation models two phases: normal charging up to 99% SoC, then trickle charging at `min(normal power, 1.15 kW)`

## Working Agreements

- Run `npm run verify` before reporting work complete, and `npm run verify:all` when the change affects the UI
- Unit and Playwright tests run once in English and once in Bulgarian. Take expected texts and numbers from `t` (`src/test/language.ts`, or the `t` fixture of `e2e/test.ts`) and render with `src/test/render.tsx`. The exact sentences are checked in `src/i18n/messages.test.ts`
- Test each new behavior, not only the calculations: component tests for display, Playwright for what the user does
- Check visual changes in a browser at phone width (390px), in light and dark mode, and show the user a screenshot
- When the user asks for design ideas or mock-ups, always start separate verifying agents (look and behaviour, wording, feasibility), fix what they find, and only then show the variants with a recommendation
- Open one pull request per feature and watch it until it is merged or closed: subscribe to its activity where the session supports it, fix failing checks and merge conflicts, and answer review comments
- Squash-merge your own pull request, without asking, once every required check has passed on its latest commit and no review comments are open. Never bypass or change the branch rules to do it. Then confirm that the deploy succeeded
- The weekly scheduled task reviews, tests and merges Dependabot's pull requests. Outside that task, never merge them, or pull requests from other people, unless the user asks. Do not merge from a workflow using `GITHUB_TOKEN`, because such merges do not trigger the deploy
- Do not bring back features that were removed on purpose; check `git log` when something seems to be missing. The specs in `docs/ideas/` date from March 2026 and may be out of date
- Dependabot opens weekly PRs for minor and patch updates; major upgrades and `@playwright/test` (pinned to match the cloud sessions' browser) are not covered by it, and neither are `overrides` in `package.json`. A monthly scheduled task checks those and opens pull requests for the updates worth doing
- Never lower the coverage thresholds in `vite.config.ts` to make a change pass
- Claude Code cloud sessions install dependencies through `.claude/hooks/session-start.sh`
