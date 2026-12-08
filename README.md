# Amazon.in UI tests

Playwright + TypeScript tests for [amazon.in](https://www.amazon.in/) guest flows: search,
sort, filters, product page, cart and more. Tests never sign in and never place an order.

Every test maps to one test case in **SDET360** (project AMZ, IDs `AMZTC-<n>`) and one
**Jira** story (`AMZ-<n>`).

## Setup

```bash
npm install
npx playwright install chromium
cp .env.example .env   # optional: every setting has a default
```

## Running

```bash
npm test                                 # all tests, browser window visible
npm run test:headless                    # no browser window (CI, servers)
npm run test:smoke                       # @smoke only
npm run test:regression                  # @regression only
npx playwright test --grep @AMZTC-2      # one SDET360 test case
npx playwright test --grep @AMZ-4        # all tests for one Jira story
npm run report                           # open the last HTML report
```

| Setting (`.env`)  | Default                 | Purpose                                                        |
| ----------------- | ----------------------- | -------------------------------------------------------------- |
| `BASE_URL`        | `https://www.amazon.in` | Site under test                                                |
| `HEADLESS`        | `false`                 | `true` = no browser window                                     |
| `BROWSER_CHANNEL` | (bundled Chromium)      | `msedge` or `chrome` to use an installed browser               |
| `START_MAXIMIZED` | `true`                  | `false` = fixed window of `VIEWPORT_WIDTH` × `VIEWPORT_HEIGHT` |

Reports: `reports/playwright-report` (HTML), `reports/custom-report/index.html` (single-page report) and `reports/allure-results` (Allure, one result per test). Screenshots,
videos and traces are kept for failed tests in `test-results/`.

## Project structure

```
├── src/
│   ├── config/env.ts            # environment settings
│   ├── components/              # shared parts: Header, LocationDialog
│   ├── pages/                   # page objects (all extend BasePage)
│   │   ├── BasePage.ts          # navigation + captcha detection
│   │   ├── HomePage.ts
│   │   ├── SearchResultsPage.ts # result cards, sort, filters, paging
│   │   ├── ProductPage.ts
│   │   ├── AddedToCartPage.ts   # confirmation after Add to cart
│   │   └── CartPage.ts
│   ├── fixtures/index.ts        # page-object fixtures; tests import test/expect from here
│   ├── data/                    # stable test data (terms, labels, messages)
│   └── utils/                   # pure helpers (price parsing, sort checks)
├── tests/
│   ├── search/                  # one spec per SDET360 test case
│   ├── product/
│   ├── cart/
│   └── location/
├── docs/WRITING_TESTS.md        # rules for adding new tests
├── .github/workflows/           # CI: type-check + tests, report as artifact
└── playwright.config.ts
```

## Automated test cases

| SDET360 | Jira  | Spec                                       | Test                                                                   |
| ------- | ----- | ------------------------------------------ | ---------------------------------------------------------------------- |
| AMZTC-1 | AMZ-2 | `tests/search/product-search.spec.ts`      | Guest product search with suggestions and no-results handling          |
| AMZTC-2 | AMZ-3 | `tests/search/sort-results.spec.ts`        | Sort search results by price, rating and keep sort across pages        |
| AMZTC-3 | AMZ-4 | `tests/search/filter-results.spec.ts`      | Filter results by brand, price and rating, and move between pages      |
| AMZTC-4 | AMZ-5 | `tests/product/product-details.spec.ts`    | Product details page shows correct price, discount and key information |
| AMZTC-5 | AMZ-6 | `tests/cart/add-to-cart.spec.ts`           | Guest adds a product to the cart and the subtotal is correct           |
| AMZTC-6 | AMZ-7 | `tests/cart/manage-cart.spec.ts`           | Cart quantity update recalculates subtotal; delete and save for later  |
| AMZTC-8 | AMZ-9 | `tests/location/delivery-location.spec.ts` | Set delivery location with a valid and an invalid pincode              |

## Adding a test

Read [docs/WRITING_TESTS.md](docs/WRITING_TESTS.md) first. In short: one SDET360 case
per test, tagged with its `@AMZTC-<n>` and `@AMZ-<n>` IDs, one `test.step` per
SDET360 step, locators only in page objects, and live values (prices, ratings)
read from the page, never hard-coded.

## Known limits

- Amazon can show a captcha to automated browsers. The tests then fail with a clear
  "Amazon showed a captcha page" message. That's bot protection, not a product bug;
  re-run later or from another network.
- Results, prices and ads change all the time, so the checks are written to tolerate
  that. For example, the price sort check allows a few items out of order, as Amazon
  itself does.
