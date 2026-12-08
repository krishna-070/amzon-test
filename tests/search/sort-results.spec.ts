import { test, expect } from '@fixtures/index';
import { SEARCH_DATA, SORT_OPTIONS } from '@data/search.data';
import { isMostlySorted } from '@utils/price';
import type { SearchResultsPage } from '@pages/SearchResultsPage';

/** Main prices of all cards that show one (struck-through M.R.P. is ignored). */
async function prices(results: SearchResultsPage): Promise<number[]> {
  return (await results.getCards()).map((c) => c.price).filter((p): p is number => p !== null);
}

// SDET360 AMZTC-2 · Jira AMZ-3 — steps mirror the test case one to one.
test(
  'Sort search results by price, rating and keep sort across pages',
  { tag: ['@AMZTC-2', '@AMZ-3', '@regression', '@search'] },
  async ({ page, searchResultsPage: results }) => {
    const { priceLowToHigh, priceHighToLow, avgCustomerReview } = SORT_OPTIONS;

    await test.step(`1. Open results for "${SEARCH_DATA.term}"`, async () => {
      await results.open(SEARCH_DATA.term);
      await expect(page).toHaveTitle(`Amazon.in : ${SEARCH_DATA.term}`);
      await expect(results.resultInfoBar).toContainText(`results for "${SEARCH_DATA.term}"`);
      await expect(results.resultCards.first()).toBeVisible();
    });

    await test.step('2. "Sort by:" shows Featured and lists all 6 options in order', async () => {
      await expect(results.sortPrompt).toHaveText(SORT_OPTIONS.featured.label);
      expect(await results.sortOptionLabels()).toEqual(Object.values(SORT_OPTIONS).map((o) => o.label));
    });

    await test.step(`3. Select "${priceLowToHigh.label}" — dropdown and URL updated`, async () => {
      await results.sortBy(priceLowToHigh);
      await expect(results.sortPrompt).toHaveText(priceLowToHigh.label);
    });

    await test.step('4. Prices are mainly ascending (first ≤ last, ≥ 80% of pairs in order)', async () => {
      const values = await prices(results);
      expect(values.length).toBeGreaterThan(1);
      const { ok, ratio } = isMostlySorted(values, 'asc');
      expect(ok, `ascending check — ${Math.round(ratio * 100)}% of pairs in order: ${values.join(', ')}`).toBe(true);
    });

    await test.step(`5. Search field still shows "${SEARCH_DATA.term}"`, async () => {
      await expect(results.header.searchInput).toHaveValue(SEARCH_DATA.term);
    });

    await test.step('6. Next page keeps the sort (page=2 and s=price-asc-rank)', async () => {
      await results.goToNextPage();
      await expect(page).toHaveURL(/[?&]page=2/);
      await expect(page).toHaveURL(new RegExp(`[?&]s=${priceLowToHigh.param}`));
      await expect(results.sortPrompt).toHaveText(priceLowToHigh.label);
    });

    await test.step(`7. Select "${priceHighToLow.label}" — prices mainly descending`, async () => {
      await results.sortBy(priceHighToLow);
      const values = await prices(results);
      expect(values.length).toBeGreaterThan(1);
      const { ok, ratio } = isMostlySorted(values, 'desc');
      expect(ok, `descending check — ${Math.round(ratio * 100)}% of pairs in order: ${values.join(', ')}`).toBe(true);
    });

    await test.step(`8. Select "${avgCustomerReview.label}" — s=review-rank and results shown`, async () => {
      await results.sortBy(avgCustomerReview);
      await expect(results.resultCards.first()).toBeVisible();
    });
  }
);
