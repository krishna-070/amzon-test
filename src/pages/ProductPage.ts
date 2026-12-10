import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { parsePrice } from '@utils/price';

/** Product details page: /dp/<ASIN> */
export class ProductPage extends BasePage {
  readonly title: Locator;
  readonly rating: Locator;
  readonly ratingsCount: Locator;
  readonly sellingPrice: Locator;
  readonly mrp: Locator;
  readonly discount: Locator;
  readonly delivery: Locator;
  readonly availability: Locator;
  readonly quantity: Locator;
  /** Visible value of Amazon's custom quantity dropdown, e.g. "1". */
  readonly selectedQuantity: Locator;
  /** Selected variant line(s), e.g. "Style Name: Dongle". Absent for products without variants. */
  readonly selectedVariant: Locator;
  readonly addToCartButton: Locator;
  readonly buyNowButton: Locator;
  readonly aboutThisItem: Locator;
  readonly breadcrumbs: Locator;

  constructor(page: Page) {
    super(page);
    const priceBlock = page.locator('#corePriceDisplay_desktop_feature_div');
    this.title = page.locator('#productTitle').first();
    this.rating = page.locator('#acrPopover').first();
    this.ratingsCount = page.locator('#acrCustomerReviewText').first();
    this.sellingPrice = priceBlock.locator('.priceToPay .a-price-whole').first();
    this.mrp = priceBlock.locator('.basisPrice .a-offscreen').first();
    this.discount = priceBlock.locator('.savingsPercentage').first();
    this.delivery = page.locator('#mir-layout-DELIVERY_BLOCK').first();
    this.availability = page.locator('#availability').first();
    this.quantity = page.locator('#quantity').first();
    this.selectedQuantity = page.locator('#selectQuantity .a-dropdown-prompt').first();
    this.selectedVariant = page.locator('[id^="inline-twister-dim-title-"]');
    this.addToCartButton = page.locator('#add-to-cart-button').first();
    this.buyNowButton = page.locator('#buy-now-button').first();
    this.aboutThisItem = page.getByRole('heading', { name: 'About this item' }).first();
    this.breadcrumbs = page.locator('#wayfinding-breadcrumbs_feature_div').first();
  }

  async open(path: string): Promise<void> {
    await this.goto(path);
  }

  async titleText(): Promise<string> {
    return (await this.title.innerText()).trim();
  }

  async sellingPriceValue(): Promise<number> {
    return parsePrice(await this.sellingPrice.innerText());
  }

  async mrpValue(): Promise<number> {
    return parsePrice((await this.mrp.textContent()) ?? '');
  }

  /** "-62%" → 62 */
  async discountPercent(): Promise<number> {
    return Math.abs(parsePrice(await this.discount.innerText()));
  }

  /** Last part of the category path, e.g. "Mice". */
  async lastBreadcrumb(): Promise<string> {
    const parts = (await this.breadcrumbs.innerText())
      .split('›')
      .map((p) => p.trim())
      .filter(Boolean);
    return parts[parts.length - 1] ?? '';
  }

  /** The quantity dropdown is a hidden native select behind Amazon's custom dropdown. */
  async setQuantity(qty: number): Promise<void> {
    await this.quantity.selectOption(String(qty), { force: true });
  }

  /** Clicks Add to cart and waits for Amazon's cart confirmation page. */
  async addToCart(): Promise<void> {
    await this.addToCartButton.click();
    await this.page.waitForURL(/\/cart\//);
  }
}
