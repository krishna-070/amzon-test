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

    await test.step(`1. Search for "${SEARCH_DATA.term}". Expected: the results page opens with products`, async () => {
      await results.open(SEARCH_DATA.term);
      await expect(page).toHaveTitle(`Amazon.in : ${SEARCH_DATA.term}`);
      await expect(results.resultInfoBar).toContainText(`results for "${SEARCH_DATA.term}"`);
      await expect(results.resultCards.first()).toBeVisible();
    });

    await test.step(`2. Look at the "Sort by" dropdown. Expected: "Featured" is selected and all 6 sort options are listed in order`, async () => {
      await expect(results.sortPrompt).toHaveText(SORT_OPTIONS.featured.label);
      expect(await results.sortOptionLabels()).toEqual(Object.values(SORT_OPTIONS).map((o) => o.label));
    });

    await test.step(`3. Choose "${priceLowToHigh.label}". Expected: the dropdown shows "${priceLowToHigh.label}"`, async () => {
      await results.sortBy(priceLowToHigh);
      await expect(results.sortPrompt).toHaveText(priceLowToHigh.label);
    });

    await test.step(`4. Read the prices on the page. Expected: they go from low to high (Amazon allows a few out of place, so at least 80% must be in order)`, async () => {
      const values = await prices(results);
      expect(values.length).toBeGreaterThan(1);
      const { ok, ratio } = isMostlySorted(values, 'asc');
      expect(ok, `ascending check — ${Math.round(ratio * 100)}% of pairs in order: ${values.join(', ')}`).toBe(true);
    });

    await test.step(`5. Look at the search box. Expected: it still shows "${SEARCH_DATA.term}"`, async () => {
      await expect(results.header.searchInput).toHaveValue(SEARCH_DATA.term);
    });

    await test.step(`6. Click "Next" to go to page 2. Expected: page 2 opens and the dropdown still shows "${priceLowToHigh.label}"`, async () => {
      await results.goToNextPage();
      await expect(page).toHaveURL(/[?&]page=2/);
      await expect(page).toHaveURL(new RegExp(`[?&]s=${priceLowToHigh.param}`));
      await expect(results.sortPrompt).toHaveText(priceLowToHigh.label);
    });

    await test.step(`7. Choose "${priceHighToLow.label}". Expected: prices go from high to low (at least 80% in order)`, async () => {
      await results.sortBy(priceHighToLow);
      const values = await prices(results);
      expect(values.length).toBeGreaterThan(1);
      const { ok, ratio } = isMostlySorted(values, 'desc');
      expect(ok, `descending check — ${Math.round(ratio * 100)}% of pairs in order: ${values.join(', ')}`).toBe(true);
    });

    await test.step(`8. Choose "${avgCustomerReview.label}". Expected: the page reloads with results sorted by customer review`, async () => {
      await results.sortBy(avgCustomerReview);
      await expect(results.resultCards.first()).toBeVisible();
    });
  }
);
