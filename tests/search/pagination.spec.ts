import { test, expect } from '@fixtures/index';
import { SEARCH_DATA } from '@data/search.data';

// SDET360 AMZTC-12 — steps mirror the test case one to one.
test(
  'Click Next pagination link - opens page 2 with correct URL and results',
  { tag: ['@AMZTC-12', '@regression', '@search'] },
  async ({ page, searchResultsPage: results }) => {
    await test.step(`1. Open results for "${SEARCH_DATA.term}" — Previous disabled, page 1 active, Next available`, async () => {
      await results.open(SEARCH_DATA.term);
      await expect(page).not.toHaveURL(/[?&]page=/);
      await expect(results.previousPage).toHaveAttribute('aria-disabled', 'true');
      await expect(results.selectedPage).toHaveText('1');
      await expect(results.nextPage).toBeVisible();
      await expect(results.nextPage).not.toHaveAttribute('aria-disabled', 'true');
    });

    let page1Range = { from: 0, to: 0 };
    let page1Asins: string[] = [];
    await test.step('2. Record the non-sponsored product ASINs on page 1', async () => {
      page1Range = await results.resultRange();
      expect(page1Range.from, 'first result number on page 1').toBe(1);
      page1Asins = (await results.getOrganicCards()).map((c) => c.asin);
      expect(page1Asins.length, 'non-sponsored results on page 1').toBeGreaterThan(0);
    });

    await test.step('3. Click Next — page=2 in URL, Previous enabled, page 2 active', async () => {
      await results.goToNextPage();
      await expect(page).toHaveURL(/[?&]page=2(&|$)/);
      await expect(results.previousPage).not.toHaveAttribute('aria-disabled', 'true');
      // On page 1 Previous is a plain <span>; once enabled it becomes a link.
      await expect(results.previousPage).toHaveAttribute('href');
      await expect(results.selectedPage).toHaveText('2');
    });

    await test.step('4. Results bar shows the page 2 range ("17-32 of …" for 16 per page)', async () => {
      const pageSize = page1Range.to;
      const page2Range = await results.resultRange();
      expect(page2Range, `page 2 range after 1-${pageSize} on page 1`).toEqual({
        from: pageSize + 1,
        to: pageSize * 2,
      });
    });

    await test.step('5. Page 2 non-sponsored results differ from page 1 — no overlap', async () => {
      const page2Asins = (await results.getOrganicCards()).map((c) => c.asin);
      expect(page2Asins.length, 'non-sponsored results on page 2').toBeGreaterThan(0);
      const repeated = page2Asins.filter((a) => page1Asins.includes(a));
      expect(repeated, 'non-sponsored ASINs shown on both page 1 and page 2').toEqual([]);
    });
  }
);
