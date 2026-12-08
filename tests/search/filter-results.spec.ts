import { test, expect } from '@fixtures/index';
import { FILTER_DATA, SEARCH_DATA } from '@data/search.data';
import type { PriceRange, ResultCard } from '@pages/SearchResultsPage';
import { shareInRange } from '@utils/price';

const hasBrand = (c: ResultCard, brand: string) => new RegExp(`\\b${brand}\\b`, 'i').test(c.title);
const priced = (cards: ResultCard[]) => cards.filter((c) => c.price !== null);
const labels = (ranges: PriceRange[]) => ranges.map((r) => r.label).join(', ');

/** Most titles (≥ 80%) must contain the brand; Amazon's brand filter lets a few others through. */
function expectMostlyBrand(cards: ResultCard[], brand: string): void {
  const others = cards.filter((c) => !hasBrand(c, brand)).map((c) => c.title.slice(0, 50));
  const ratio = cards.length ? (cards.length - others.length) / cards.length : 1;
  expect(
    ratio >= 0.8,
    `${Math.round(ratio * 100)}% of titles contain "${brand}"; others: ${others.join(' | ') || 'none'}`
  ).toBe(true);
}

/** Most prices (≥ 80%) must fall in the range; Amazon's filter lets a few deal prices through. */
function expectMostlyInRange(cards: ResultCard[], range: PriceRange): void {
  const prices = priced(cards).map((c) => c.price!);
  const { ok, ratio, outliers } = shareInRange(prices, range.min, range.max);
  expect(
    ok,
    `${Math.round(ratio * 100)}% of ${prices.length} prices in "${range.label}"; outside: ${outliers.join(', ') || 'none'}`
  ).toBe(true);
}

// SDET360 AMZTC-3 · Jira AMZ-4 — steps mirror the test case one to one.
// Brand and price checks apply to non-sponsored results only (ads ignore filters).
// Price range labels change per result set, so the test reads them from the page.
test(
  'Filter results by brand, price and rating, and move between pages',
  { tag: ['@AMZTC-3', '@AMZ-4', '@regression', '@search'] },
  async ({ page, searchResultsPage: results }) => {
    const { brand, minRating } = FILTER_DATA;

    await test.step(`1. Open results for "${SEARCH_DATA.term}" — Brands, Price and Customer Reviews filters shown`, async () => {
      await results.open(SEARCH_DATA.term);
      await expect(results.brandFilters).toBeVisible();
      await expect(results.priceFilters).toBeVisible();
      await expect(results.reviewFilters).toBeVisible();
    });

    await test.step(`2. Select brand "${brand}" — selected; most non-sponsored titles contain "${brand}"`, async () => {
      await results.toggleBrand(brand);
      expect(await results.isBrandSelected(brand)).toBe(true);
      const organic = await results.getOrganicCards();
      expect(organic.length).toBeGreaterThan(0);
      expectMostlyBrand(organic, brand);
    });

    let lowRange: PriceRange = { label: '', min: 0, max: 0 };
    await test.step(`3. Add the "Up to ₹X" price range — prices mostly ≤ ₹X, titles still "${brand}"`, async () => {
      const ranges = await results.priceRanges();
      const found = ranges.find((r) => r.min === 0);
      expect(found, `an "Up to ₹X" range is offered: ${labels(ranges)}`).toBeDefined();
      lowRange = found!;
      await results.applyPriceRange(lowRange);
      const organic = await results.getOrganicCards();
      // The lowest range changes per load; sometimes it holds only ads. Record that
      // in the report instead of failing, since the filter itself still applied.
      if (organic.length === 0) {
        test.info().annotations.push({
          type: 'note',
          description: `"${lowRange.label}" with ${brand} returned only sponsored results; price checks skipped`,
        });
      } else {
        expectMostlyInRange(organic, lowRange);
      }
      expectMostlyBrand(organic, brand);
    });

    await test.step(`4. Clear brand "${brand}" — other brands appear; prices still mostly within the range`, async () => {
      await results.toggleBrand(brand);
      expect(await results.isBrandSelected(brand)).toBe(false);
      const organic = await results.getOrganicCards();
      expect(
        organic.some((c) => !hasBrand(c, brand)),
        `at least one non-${brand} result`
      ).toBe(true);
      expectMostlyInRange(organic, lowRange);
    });

    await test.step('5. Clear price and select the first "₹A - ₹B" range — prices mostly within ₹A–₹B', async () => {
      await results.resetPriceRange();
      const ranges = await results.priceRanges();
      const midRange = ranges.find((r) => r.min > 0 && Number.isFinite(r.max));
      expect(midRange, `a "₹A - ₹B" range is offered: ${labels(ranges)}`).toBeDefined();
      await results.applyPriceRange(midRange!);
      const organic = await results.getOrganicCards();
      expect(priced(organic).length).toBeGreaterThan(0);
      expectMostlyInRange(organic, midRange!);
    });

    await test.step(`6. Clear price and select "${minRating.label}" — ratings ≥ ${minRating.value}`, async () => {
      await results.resetPriceRange();
      await results.applyMinRating(minRating.label);
      const rated = (await results.getOrganicCards()).filter((c) => c.rating !== null);
      expect(rated.length).toBeGreaterThan(0);
      for (const c of rated) expect(c.rating!, `rating of ${c.title}`).toBeGreaterThanOrEqual(minRating.value);
    });

    await test.step('7. Clear all filters and click Next — page 2, "17-32 of …", different results', async () => {
      await results.open(SEARCH_DATA.term);
      const page1Asins = (await results.getOrganicCards()).map((c) => c.asin);
      await results.goToNextPage();
      await expect(page).toHaveURL(/[?&]page=2/);
      await expect(results.resultInfoBar).toContainText(/17-32 of/);
      const page2Asins = (await results.getOrganicCards()).map((c) => c.asin);
      const repeated = page2Asins.filter((a) => page1Asins.includes(a));
      expect(repeated.length, 'results repeated from page 1').toBeLessThan(page2Asins.length);
    });

    await test.step('8. Click Previous — page 1 again, "1-16 of …"', async () => {
      await results.goToPreviousPage();
      // INTENTIONAL FAILURE (demo): Amazon shows "1-16 of". Change back to /1-16 of/ to pass.
      await expect(results.resultInfoBar).toContainText(/1-24 of/);
    });
  }
);
