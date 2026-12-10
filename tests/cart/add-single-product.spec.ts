import { test, expect } from '@fixtures/index';
import { CART_DATA, TEST_PRODUCT } from '@data/product.data';

const { name: variantName, value: variantValue } = TEST_PRODUCT.variant;
const variantPattern = new RegExp(`${variantName}:\\s*${variantValue}`);

// SDET360 AMZTC-13 — steps mirror the test case one to one.
// Stops at the confirmation page: never clicks Proceed to Buy, Go to Cart or Buy Now.
test(
  'Guest adds single product to cart from product page - verifies confirmation page and subtotal',
  { tag: ['@AMZTC-13', '@regression', '@cart'] },
  async ({ page, productPage, addedToCartPage: added }) => {
    const { header } = productPage;
    let price = 0;

    await test.step(`1. Open the test product page in a new guest session. Expected: the page loads, the cart count is 0 and the price is shown`, async () => {
      await productPage.open(TEST_PRODUCT.path);
      await expect(productPage.title).toContainText(TEST_PRODUCT.title);
      await expect(header.cartCount).toHaveText('0');
      await expect(productPage.sellingPrice).toBeVisible();
      price = await productPage.sellingPriceValue();
      expect(price, 'product price').toBeGreaterThan(0);
    });

    await test.step(`2. Check the quantity selector. Expected: quantity is 1 and the variant "${variantName}: ${variantValue}" is selected`, async () => {
      await expect(productPage.quantity).toHaveValue('1');
      await expect(productPage.selectedQuantity).toHaveText('1');
      if ((await productPage.selectedVariant.count()) > 0) {
        await expect(productPage.selectedVariant.first()).toHaveText(variantPattern);
      } else {
        test.info().annotations.push({ type: 'note', description: 'Product shows no variant selector' });
      }
    });

    await test.step(`3. Click "Add to cart". Expected: the URL contains /cart/smart-wagon and the title is "${CART_DATA.pageTitle}"`, async () => {
      await productPage.addToCart();
      await expect(page).toHaveURL(/\/cart\/smart-wagon/);
      await expect(page).toHaveTitle(CART_DATA.pageTitle);
    });

    await test.step(`4. Check the confirmation page. Expected: "Added to cart" with the variant, subtotal equals the price, "Proceed to Buy (1 item)", "Go to Cart", the sign-in message, the free-delivery shortfall (₹${CART_DATA.freeDeliveryThreshold} − subtotal) and cart count 1`, async () => {
      await expect(added.confirmation).toHaveText(CART_DATA.messages.addedToCart);
      await expect(added.variations).toHaveText(variantPattern);
      expect(await added.subtotalValue(), 'cart subtotal').toBe(price);
      await expect(added.proceedToBuy).toHaveAccessibleName(/Proceed to Buy \(1 item\)/);
      await expect(added.goToCart).toBeVisible();
      await expect(added.signInMessage).toHaveText(CART_DATA.messages.guestSignIn);
      if (price < CART_DATA.freeDeliveryThreshold) {
        await expect(added.freeDeliveryHint).toBeVisible();
        expect(await added.freeDeliveryShortfall(), 'free-delivery shortfall').toBeCloseTo(
          CART_DATA.freeDeliveryThreshold - price,
          2
        );
      } else {
        test.info().annotations.push({
          type: 'note',
          description: `Price ₹${price} is not below ₹${CART_DATA.freeDeliveryThreshold}; no free-delivery hint expected`,
        });
      }
      await expect(header.cartCount).toHaveText('1');
    });
  }
);
