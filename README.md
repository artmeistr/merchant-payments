# Merchant payments

A dashboard for a store that takes online payments: volume by day, a payment list with filters, partial refunds and CSV export. All data is made up.

![Overview](docs/overview.png)

**Live demo:** https://merchant-payments-five.vercel.app

**Stack:** Next.js 16 (App Router), React 19, TypeScript, TanStack Query, Zod, Vitest, Playwright. Plain CSS.

Sign in with `demo@example.com` and `demo-payments`.

## Run it

```bash
npm install
cp .env.example .env.local   # then set SESSION_SECRET, e.g. with: openssl rand -hex 32
npm run dev
```

## Check it

```bash
npm run lint
npm run typecheck
npm test                 # unit tests
npx playwright install chromium
npm run build && npm run test:e2e
```

The browser tests run against the production build, on a desktop and a phone screen. GitHub Actions runs the same steps on every push.

## Decisions worth a look

- **Money is stored as whole cents.** `src/lib/money.ts` parses and formats it, so sums never pick up rounding errors.
- **Filters live in the URL.** A link reproduces the exact view, and the back button works. Invalid values fall back to defaults (`src/lib/payments.ts`).
- **The first page comes from the server, later ones from the API.** The list is there on load, and changing a filter doesn't re-render the whole page.
- **Every page, action and API route checks the session itself.** Access doesn't depend on a layout having run. The cookie is signed with HMAC-SHA256.
- **CSV export defuses formulas.** A customer named `=1+1` stays text in a spreadsheet.
- **Business rules are plain functions** in `src/lib`, tested without a browser or a server.

## Limits

Data is kept in memory. Refunds are lost on restart, and on a serverless host they may not be visible to every instance. `src/server/store.ts` is the one file to replace with a database.
