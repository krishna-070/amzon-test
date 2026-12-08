import { test, expect } from '@fixtures/index';
import { SEARCH_DATA } from '@data/search.data';
import { TEST_PRODUCT } from '@data/product.data';
import { ProductPage } from '@pages/ProductPage';

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

// SDET360 AMZTC-4 · Jira AMZ-5 — steps mirror the test case one to one.
test(
  'Product details page shows correct price, discount and key information',
  { tag: ['@AMZTC-4', '@AMZ-5', '@regression', '@product'] },
  async ({ page, context, searchResultsPage: results, productPage }) => {
    let card = { asin: '', title: '', price: 0 };

    await test.step(`1. Open results for "${SEARCH_DATA.term}"`, async () => {
      await results.open(SEARCH_DATA.term);
      await expect(page).toHaveTitle(`Amazon.in : ${SEARCH_DATA.term}`);
      await expect(results.resultInfoBar).toContainText(`results for "${SEARCH_DATA.term}"`);
      await expect(results.resultCards.first()).toBeVisible();
    });

    let newTab: ProductPage;
    await test.step('2. Note the first non-sponsored result and click its title — opens in a new tab', async () => {
      const first = (await results.getOrganicCards()).find((c) => c.price !== null);
      expect(first, 'a non-sponsored result with a price').toBeDefined();
      card = { asin: first!.asin, title: first!.title, price: first!.price! };
      const [tab] = await Promise.all([
        context.waitForEvent('page'),
        results.organicCard(card.asin).locator('h2').click(),
      ]);
      await tab.waitForLoadState('domcontentloaded');
      newTab = new ProductPage(tab);
      await newTab.assertNotBlocked();
    });

    await test.step('3. New tab — product title and selling price match the result card', async () => {
      await expect(newTab.title).toBeVisible();
      const title = normalize(await newTab.titleText());
      expect(title, 'product title').toContain(normalize(card.title).slice(0, 40));
      expect(await newTab.sellingPriceValue(), 'selling price').toBe(card.price);
    });

    await test.step(`4. Open the test product "${TEST_PRODUCT.title}"`, async () => {
      await productPage.open(TEST_PRODUCT.path);
      await expect(productPage.title).toHaveText(TEST_PRODUCT.title);
    });

    await test.step('5. Page shows title, rating, prices, discount, delivery, stock, quantity, buttons, About this item', async () => {
      for (const element of [
        productPage.title,
        productPage.rating,
        productPage.ratingsCount,
        productPage.sellingPrice,
        productPage.mrp,
        productPage.discount,
        productPage.delivery,
        productPage.availability,
        productPage.addToCartButton,
        productPage.buyNowButton,
        productPage.aboutThisItem,
      ]) {
        await expect(element).toBeAttached();
      }
      await expect(productPage.sellingPrice).toBeVisible();
      await expect(productPage.addToCartButton).toBeVisible();
    });

    let price = 0;
    let mrp = 0;
    await test.step('6. Selling price is lower than or equal to the M.R.P.', async () => {
      price = await productPage.sellingPriceValue();
      mrp = await productPage.mrpValue();
      expect(price).toBeLessThanOrEqual(mrp);
    });

    await test.step('7. Discount % = (M.R.P. − price) ÷ M.R.P. × 100, within ±1%', async () => {
      const expected = Math.round(((mrp - price) / mrp) * 100);
      const shown = await productPage.discountPercent();
      expect(Math.abs(shown - expected), `shown ${shown}% vs calculated ${expected}%`).toBeLessThanOrEqual(1);
    });

    await test.step(`8. Quantity defaults to 1; category path ends with "${TEST_PRODUCT.category}"`, async () => {
      await expect(productPage.quantity).toHaveValue('1');
      // INTENTIONAL FAILURE (demo): the category is "Mice". Change back to TEST_PRODUCT.category to pass.
      expect(await productPage.lastBreadcrumb()).toBe('Keyboards');
    });
  }
);
