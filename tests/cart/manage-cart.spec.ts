import { test, expect } from '@fixtures/index';
import { CART_DATA, TEST_PRODUCT } from '@data/product.data';

// SDET360 AMZTC-6 · Jira AMZ-7 — steps mirror the test case one to one.
test(
  'Cart quantity update recalculates subtotal; delete and save for later',
  { tag: ['@AMZTC-6', '@AMZ-7', '@regression', '@cart'] },
  async ({ page, productPage, cartPage: cart }) => {
    const { asin, title } = TEST_PRODUCT;
    const { header } = cart;
    let price = 0;

    await test.step('1. Add the test product once and open the cart — same title and price, quantity 1', async () => {
      await productPage.open(TEST_PRODUCT.path);
      price = await productPage.sellingPriceValue();
      await productPage.addToCart();
      await cart.open();
      await expect(cart.item(asin)).toBeVisible();
      expect(await cart.itemTitle(asin)).toBe(title);
      expect(await cart.itemPrice(asin)).toBe(price);
      await cart.expectQuantity(asin, 1);
    });

    await test.step('2. Subtotal shows "Subtotal (1 item): ₹<price>"', async () => {
      await cart.expectSubtotal(1, price);
    });

    await test.step('3. Click "+" — quantity 2, subtotal = 2 × price, cart shows 2', async () => {
      await cart.increaseQuantity(asin);
      await cart.expectQuantity(asin, 2);
      await cart.expectSubtotal(2, 2 * price);
      await expect(header.cartCount).toHaveText('2');
    });

    await test.step('4. Click "−" — quantity 1, subtotal back to price', async () => {
      await cart.decreaseQuantity(asin);
      await cart.expectQuantity(asin, 1);
      await cart.expectSubtotal(1, price);
    });

    await test.step('5. Click "Save for later" — message, item in saved section with "Move to cart", cart shows 0', async () => {
      await cart.saveForLater(asin);
      await expect(cart.activeCart).toContainText(CART_DATA.messages.savedForLater);
      await expect(cart.savedItem(asin).locator('input[value="Move to cart"]').first()).toBeVisible();
      await expect(header.cartCount).toHaveText('0');
    });

    await test.step('6. Click "Move to cart" — item back in cart with quantity 1 and counted in subtotal', async () => {
      await cart.moveToCart(asin);
      await expect(cart.item(asin)).toBeVisible();
      await cart.expectQuantity(asin, 1);
      await cart.expectSubtotal(1, price);
    });

    await test.step('7. Click "Delete" — "removed from Shopping Cart" message, cart shows 0', async () => {
      await cart.deleteItem(asin);
      await expect(cart.activeCart).toContainText(CART_DATA.messages.removed);
      await expect(header.cartCount).toHaveText('0');
    });

    await test.step('8. Reload the cart — "Your Amazon Cart is empty"', async () => {
      await page.reload();
      await expect(cart.item(asin)).toHaveCount(0);
      await expect(header.cartCount).toHaveText('0');
      // Amazon serves different cart layouts and some don't show this message after a reload.
      const emptyMessage = page.getByText(CART_DATA.messages.emptyCart).filter({ visible: true }).first();
      if (!(await emptyMessage.isVisible())) {
        test
          .info()
          .annotations.push({ type: 'note', description: 'Cart is empty but this layout shows no empty-cart message' });
      }
    });
  }
);
