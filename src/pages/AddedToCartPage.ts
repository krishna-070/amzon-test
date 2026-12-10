import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { parsePrice } from '@utils/price';

/** Confirmation page shown after "Add to cart" on a product page: /cart/smart-wagon */
export class AddedToCartPage extends BasePage {
  readonly confirmation: Locator;
  readonly subtotal: Locator;
  readonly proceedToBuy: Locator;
  readonly goToCart: Locator;
  readonly freeDeliveryHint: Locator;
  /** Variant of the added item, e.g. "Style Name: Dongle". */
  readonly variations: Locator;
  /** Guest-only "For best experience sign in to your account" message. */
  readonly signInMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.confirmation = page.locator('#NATC_SMART_WAGON_CONF_MSG_SUCCESS');
    this.subtotal = page.locator('#sw-subtotal');
    this.proceedToBuy = page.getByRole('button', { name: /Proceed to Buy \(\d+ items?\)/ }).first();
    this.goToCart = page.getByText('Go to Cart', { exact: true }).filter({ visible: true }).first();
    this.freeDeliveryHint = page
      .locator('#sw-atc-fst-container')
      .getByText(/Add items worth/)
      .first();
    this.variations = page.locator('#sw-all-product-variations');
    this.signInMessage = page.locator('#sw-atc-buy-box-sign-in-message');
  }

  async subtotalValue(): Promise<number> {
    return parsePrice((await this.subtotal.innerText()).replace(/^[^₹]*/, ''));
  }

  /** "Add items worth ₹120.00 for FREE Delivery" → 120 */
  async freeDeliveryShortfall(): Promise<number> {
    return parsePrice(await this.freeDeliveryHint.innerText());
  }
}
