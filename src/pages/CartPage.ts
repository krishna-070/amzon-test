import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { parsePrice } from '@utils/price';

/** Shopping cart page: /gp/cart/view.html */
export class CartPage extends BasePage {
  readonly activeCart: Locator;
  readonly savedForLater: Locator;
  readonly subtotalLabel: Locator;
  readonly subtotalAmount: Locator;

  constructor(page: Page) {
    super(page);
    this.activeCart = page.locator('#sc-active-cart');
    this.savedForLater = page.locator('#sc-saved-cart');
    this.subtotalLabel = page.locator('#sc-subtotal-label-buybox');
    this.subtotalAmount = page.locator('#sc-subtotal-amount-buybox');
  }

  async open(): Promise<void> {
    await this.goto('/gp/cart/view.html');
  }

  /** A product row in the active cart. */
  item(asin: string): Locator {
    return this.activeCart.locator(`.sc-list-item[data-asin="${asin}"]`);
  }

  /** A product row in the "Saved for later" section. */
  savedItem(asin: string): Locator {
    return this.savedForLater.locator(`.sc-list-item[data-asin="${asin}"]`);
  }

  async itemTitle(asin: string): Promise<string> {
    return (await this.item(asin).locator('.sc-product-title .a-truncate-full').first().textContent())?.trim() ?? '';
  }

  async itemPrice(asin: string): Promise<number> {
    // The screen-reader copy of the price ("₹379.00") is the cleanest to parse.
    const price = this.item(asin).locator('.apex-price-to-pay-value .a-offscreen, .sc-product-price').first();
    return parsePrice((await price.textContent()) ?? '');
  }

  /** The quantity stepper announces itself as "Quantity is <n>". */
  quantity(asin: string): Locator {
    return this.item(asin).getByRole('group', { name: /Quantity is \d+/ });
  }

  async expectQuantity(asin: string, qty: number): Promise<void> {
    await expect(this.quantity(asin)).toHaveAccessibleName(`Quantity is ${qty}`);
  }

  async increaseQuantity(asin: string): Promise<void> {
    await this.item(asin)
      .getByRole('button', { name: /^Increase quantity by one/ })
      .click();
  }

  async decreaseQuantity(asin: string): Promise<void> {
    await this.item(asin)
      .getByRole('button', { name: /^Decrease quantity by one/ })
      .click();
  }

  async deleteItem(asin: string): Promise<void> {
    await this.item(asin).locator('input[value="Delete"]').click();
  }

  async saveForLater(asin: string): Promise<void> {
    await this.item(asin).locator('input[value="Save for later"]').click();
  }

  async moveToCart(asin: string): Promise<void> {
    await this.savedItem(asin).locator('input[value="Move to cart"]').first().click();
  }

  async subtotalValue(): Promise<number> {
    return parsePrice(await this.subtotalAmount.innerText());
  }

  /** Waits until the subtotal reads "Subtotal (<n> item(s)): ₹<amount>". */
  async expectSubtotal(items: number, amount: number): Promise<void> {
    await expect(this.subtotalLabel).toContainText(`Subtotal (${items} item${items === 1 ? '' : 's'})`);
    await expect.poll(() => this.subtotalValue(), { message: 'cart subtotal' }).toBe(amount);
  }

  /** Removes everything from the active cart (test setup helper). */
  async empty(): Promise<void> {
    await this.open();
    const deletes = this.activeCart.locator('input[value="Delete"]');
    while ((await deletes.count()) > 0) {
      const before = await deletes.count();
      await deletes.first().click();
      await expect(deletes).toHaveCount(before - 1);
    }
  }
}
