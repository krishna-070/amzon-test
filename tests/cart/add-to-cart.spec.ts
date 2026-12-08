import { test, expect } from '@fixtures/index';
import { SEARCH_DATA } from '@data/search.data';
import { CART_DATA, TEST_PRODUCT } from '@data/product.data';

// SDET360 AMZTC-5 · Jira AMZ-6 — steps mirror the test case one to one.
// Stops at the cart: never clicks Proceed to Buy, Proceed to checkout or Buy Now.
test(
  'Guest adds a product to the cart and the subtotal is correct',
  { tag: ['@AMZTC-5', '@AMZ-6', '@smoke', '@cart'] },
  async ({ page, productPage, addedToCartPage: added, cartPage, searchResultsPage: results }) => {
    const { header } = productPage;
    let price = 0;

    await test.step('1. Open the test product as a guest — cart shows 0', async () => {
      await productPage.open(TEST_PRODUCT.path);
      await expect(header.cartCount).toHaveText('0');
    });

    await test.step('2. Note the price and click "Add to cart" — "Added to cart" page opens', async () => {
      price = await productPage.sellingPriceValue();
      await productPage.addToCart();
      await expect(page).toHaveURL(/\/cart\/smart-wagon/);
      await expect(added.confirmation).toHaveText(CART_DATA.messages.addedToCart);
    });

    await test.step('3. Cart subtotal = price; "Proceed to Buy (1 item)" and "Go to Cart"; cart shows 1', async () => {
      expect(await added.subtotalValue()).toBe(price);
      await expect(added.proceedToBuy).toHaveAccessibleName(/Proceed to Buy \(1 item\)/);
      await expect(added.goToCart).toBeVisible();
      await expect(header.cartCount).toHaveText('1');
    });

    await test.step(`4. Under ₹${CART_DATA.freeDeliveryThreshold}: free-delivery hint shows the missing amount`, async () => {
      if (price < CART_DATA.freeDeliveryThreshold && (await added.freeDeliveryHint.isVisible())) {
        expect(await added.freeDeliveryShortfall()).toBeCloseTo(CART_DATA.freeDeliveryThreshold - price, 2);
      } else {
        test.info().annotations.push({ type: 'note', description: 'No free-delivery hint shown for this price' });
      }
    });

    await test.step('5. Empty the cart, add quantity 2 — subtotal = 2 × price, cart shows 2', async () => {
      await cartPage.empty();
      await productPage.open(TEST_PRODUCT.path);
      await productPage.setQuantity(2);
      await productPage.addToCart();
      await expect(added.confirmation).toHaveText(CART_DATA.messages.addedToCart);
      expect(await added.subtotalValue()).toBe(2 * price);
      await expect(header.cartCount).toHaveText('2');
    });

    await test.step('6. Empty the cart, "Add to cart" on a result card — stays on results, "1 in cart"', async () => {
      await cartPage.empty();
      await results.open(SEARCH_DATA.term);
      // First non-sponsored card that has an "Add to cart" button (buttons appear shortly after load).
      // Pin the card by ASIN: once clicked it no longer has "Add to cart", so the filter would move on.
      const asin = (await results.firstOrganicCardWithAddToCart().getAttribute('data-asin'))!;
      const card = results.organicCard(asin);
      await card.getByRole('button', { name: 'Add to cart', exact: true }).click();
      await expect(card.getByText('1 in cart').first()).toBeVisible();
      await expect(page).toHaveURL(/\/s\?/);
      await expect(header.cartCount).toHaveText('1');
    });

    await test.step('7. No checkout or sign-in page was opened', async () => {
      await expect(page).not.toHaveURL(/signin|checkout|buy/i);
    });
  }
);
