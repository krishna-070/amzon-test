# Writing tests

Rules for adding a test to this repo. Following them keeps every script in the same
shape, linked to its SDET360 test case and Jira story.

## 1. One SDET360 test case = one Playwright test

- File: `tests/<feature>/<short-name>.spec.ts`, for example `tests/cart/add-to-cart.spec.ts`.
- Test title: the SDET360 test case title, word for word.
- Tags, in this order:
  - the SDET360 ID, for example `@AMZTC-5`
  - the Jira story, for example `@AMZ-6`
  - the suite, `@smoke` or `@regression`, taken from the case's Test Category
  - the feature area, for example `@cart`
- Each SDET360 step is one `test.step`, numbered and worded like the step:
  `'3. Click "+" — quantity 2, subtotal doubles'`.
- Put a comment above the test: `// SDET360 AMZTC-5 · Jira AMZ-6 — steps mirror the test case one to one.`

```ts
import { test, expect } from '@fixtures/index';

// SDET360 AMZTC-5 · Jira AMZ-6 — steps mirror the test case one to one.
test(
  'Guest adds a product to the cart and the subtotal is correct',
  { tag: ['@AMZTC-5', '@AMZ-6', '@smoke', '@cart'] },
  async ({ productPage, cartPage }) => {
    await test.step('1. Open the product page as a guest — cart shows 0', async () => {
      // ...
    });
  }
);
```

## 2. Where code goes

| Folder                  | Put here                                                          | Never put here                                  |
| ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| `tests/`                | Test flow and assertions, one spec per SDET360 case               | Locators, raw selectors, hard-coded test data   |
| `src/pages/`            | One class per page (extends `BasePage`) with locators and actions | Assertions about business rules                 |
| `src/components/`       | Parts shared by many pages (for example `Header`)                 | Page-specific elements                          |
| `src/fixtures/index.ts` | A fixture for every page object                                   | Test logic                                      |
| `src/data/`             | Stable test data: search terms, labels, messages                  | Prices, ratings or product lists (these change) |
| `src/utils/`            | Pure helpers: price parsing, sort checks                          | Anything that touches `page`                    |
| `src/config/env.ts`     | Environment settings (read from `.env`)                           | Secrets committed to git                        |

To add a page: create `src/pages/CartPage.ts` extending `BasePage`, register it in
`src/fixtures/index.ts`, then use it as a fixture in tests.

## 3. Amazon-specific rules

Amazon is a live third-party site. These rules keep tests correct and stable.

- **Read live values, don't hard-code them.** Prices, ratings, stock, deals and even
  the price filter ranges change between page loads. Read them from the page at
  run time and compare against that (see `SearchResultsPage.priceRanges()`).
- **Ignore sponsored results** for relevance, brand and price checks. Use
  `getOrganicCards()`.
- **Price sort is not strict.** Use `isMostlySorted()` from `src/utils/price.ts`,
  not an exact order check.
- **Normal search results open in a new tab.** Wait for the new page:
  `const [product] = await Promise.all([context.waitForEvent('page'), link.click()]);`
- **Never place an order.** Don't click "Proceed to Buy", "Proceed to checkout" or
  "Buy Now", and don't sign in.
- **Captcha = environment problem.** `BasePage.goto()` and `assertNotBlocked()`
  fail with a clear message when Amazon shows a captcha. Re-run later; don't add
  workarounds to bypass it.
- **No fixed waits.** Use web-first assertions (`await expect(locator)…`) and the
  page-object helpers, which already wait for Amazon's full-page reloads. Don't use
  `page.waitForTimeout`.

## 4. Locators

Prefer, in this order:

1. Role and accessible name: `getByRole('button', { name: 'Add to cart' })`
2. Amazon's stable IDs and data attributes: `#twotabsearchtextbox`,
   `[data-component-type="s-search-result"]`
3. Visible text: `getByText('Reset price range')`

Avoid long CSS chains and generated class names (such as `a-autoid-0`); they change.

## 5. Before you commit

```bash
npm run typecheck
npx playwright test --grep @AMZTC-<n>   # your new test passes
npm run format
```
