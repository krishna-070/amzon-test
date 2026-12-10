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

    await test.step(`1. Search for "${SEARCH_DATA.term}". Expected: the results page opens with products`, async () => {
      await results.open(SEARCH_DATA.term);
      await expect(page).toHaveTitle(`Amazon.in : ${SEARCH_DATA.term}`);
      await expect(results.resultInfoBar).toContainText(`results for "${SEARCH_DATA.term}"`);
      await expect(results.resultCards.first()).toBeVisible();
    });

    let newTab: ProductPage;
    await test.step(`2. Click the name of the first product that is not an ad. Expected: the product page opens in a new browser tab`, async () => {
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

    await test.step(`3. Compare the new tab with the search result. Expected: the product name and price are the same as on the result card`, async () => {
      await expect(newTab.title).toBeVisible();
      const title = normalize(await newTab.titleText());
      expect(title, 'product title').toContain(normalize(card.title).slice(0, 40));
      expect(await newTab.sellingPriceValue(), 'selling price').toBe(card.price);
    });

    await test.step(`4. Open the test product page "${TEST_PRODUCT.title}". Expected: the page shows this product name`, async () => {
      await productPage.open(TEST_PRODUCT.path);
      await expect(productPage.title).toHaveText(TEST_PRODUCT.title);
    });

    await test.step(`5. Check the product page. Expected: it shows the name, rating, price, M.R.P., discount, delivery, stock status, quantity, "Add to cart", "Buy Now" and "About this item"`, async () => {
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
    await test.step(`6. Compare the price with the M.R.P. Expected: the price is not higher than the M.R.P.`, async () => {
      price = await productPage.sellingPriceValue();
      mrp = await productPage.mrpValue();
      expect(price).toBeLessThanOrEqual(mrp);
    });

    await test.step(`7. Work out the discount from the price and the M.R.P. Expected: it matches the discount % shown on the page (within 1%)`, async () => {
      const expected = Math.round(((mrp - price) / mrp) * 100);
      const shown = await productPage.discountPercent();
      expect(Math.abs(shown - expected), `shown ${shown}% vs calculated ${expected}%`).toBeLessThanOrEqual(1);
    });

    await test.step(`8. Check the quantity and the category path above the title. Expected: quantity is 1 and the path ends with "${TEST_PRODUCT.category}"`, async () => {
      await expect(productPage.quantity).toHaveValue('1');
      // INTENTIONAL FAILURE (demo): the category is "Mice". Change back to TEST_PRODUCT.category to pass.
      expect(await productPage.lastBreadcrumb()).toBe('Keyboards');
    });
  }
);
