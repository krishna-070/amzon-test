import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { SortOption } from '@data/search.data';

/** Data read from one search result card. Missing values are null. */
export interface ResultCard {
  asin: string;
  title: string;
  price: number | null;
  rating: number | null;
  sponsored: boolean;
  hasAddToCart: boolean;
}

/** One price-range link in the Price filter, e.g. "₹500 - ₹800" → { min: 500, max: 800 }. */
export interface PriceRange {
  label: string;
  min: number;
  max: number;
}

/** Search results page: /s?k=<term> */
export class SearchResultsPage extends BasePage {
  readonly resultCards: Locator;
  readonly resultInfoBar: Locator;
  readonly sortPrompt: Locator;
  readonly sortSelect: Locator;
  readonly brandFilters: Locator;
  readonly priceFilters: Locator;
  readonly reviewFilters: Locator;
  readonly nextPage: Locator;
  readonly previousPage: Locator;
  /** The current page number in the pagination strip (aria-current="page"). */
  readonly selectedPage: Locator;
  readonly addToCartButtons: Locator;

  constructor(page: Page) {
    super(page);
    this.resultCards = page.locator('div[data-component-type="s-search-result"][data-asin]:not([data-asin=""])');
    this.resultInfoBar = page.locator('[data-component-type="s-result-info-bar"]');
    const sortDropdown = page.locator('.a-dropdown-container:has(#s-result-sort-select)');
    this.sortPrompt = sortDropdown.locator('.a-dropdown-prompt');
    this.sortSelect = page.locator('#s-result-sort-select');
    this.brandFilters = page.locator('#brandsRefinements');
    this.priceFilters = page.locator('#priceRefinements');
    this.reviewFilters = page.locator('#reviewsRefinements');
    this.nextPage = page.locator('.s-pagination-next');
    this.previousPage = page.locator('.s-pagination-previous');
    this.selectedPage = page.locator('.s-pagination-strip [aria-current="page"]');
    this.addToCartButtons = this.resultCards.getByRole('button', { name: 'Add to cart', exact: true });
  }

  async open(term: string): Promise<void> {
    await this.goto(`/s?k=${encodeURIComponent(term).replace(/%20/g, '+')}`);
    await this.waitForResults();
  }

  async waitForResults(): Promise<void> {
    await this.assertNotBlocked();
    await expect(this.resultCards.first()).toBeVisible();
  }

  /** Reads every result card on the current page in one browser round-trip. */
  async getCards(): Promise<ResultCard[]> {
    return this.resultCards.evaluateAll((cards) =>
      cards.map((card) => {
        const text = (sel: string) => card.querySelector(sel)?.textContent?.trim() ?? '';
        const priceText = text('.a-price:not(.a-text-price) .a-offscreen');
        const ratingText = text('.a-icon-alt');
        const price = priceText ? Number(priceText.replace(/[^\d.]/g, '')) : null;
        const rating = /out of 5/.test(ratingText) ? Number(ratingText.split(' ')[0]) : null;
        return {
          asin: card.getAttribute('data-asin') ?? '',
          title: text('h2'),
          price: price && !Number.isNaN(price) ? price : null,
          rating: rating && !Number.isNaN(rating) ? rating : null,
          sponsored: !!card.querySelector('.puis-sponsored-label-text') || /\bSponsored\b/.test(card.textContent ?? ''),
          hasAddToCart: [...card.querySelectorAll('button')].some(
            (b) => (b.getAttribute('aria-label') || b.textContent || '').trim() === 'Add to cart'
          ),
        };
      })
    );
  }

  async getOrganicCards(): Promise<ResultCard[]> {
    return (await this.getCards()).filter((c) => !c.sponsored);
  }

  /** First non-sponsored card that shows an "Add to cart" button. */
  firstOrganicCardWithAddToCart(): Locator {
    return this.resultCards
      .filter({ hasNot: this.page.locator('.puis-sponsored-label-text') })
      .filter({ has: this.page.getByRole('button', { name: 'Add to cart', exact: true }) })
      .first();
  }

  /** The non-sponsored card for a product (the same ASIN can also appear as an ad). */
  organicCard(asin: string): Locator {
    return this.resultCards
      .and(this.page.locator(`[data-asin="${asin}"]`))
      .filter({ hasNot: this.page.locator('.puis-sponsored-label-text') })
      .first();
  }

  // ---- Sorting ----

  async sortOptionLabels(): Promise<string[]> {
    return (await this.sortSelect.locator('option').allTextContents()).map((t) => t.trim());
  }

  /** Opens the "Sort by:" dropdown and picks an option; waits for the reload. */
  async sortBy(option: SortOption): Promise<void> {
    await this.sortPrompt.click();
    const link = this.page.locator('a.a-dropdown-link').filter({ hasText: option.label }).filter({ visible: true });
    await this.clickAndWaitForNavigation(link.first());
    await expect(this.page).toHaveURL(new RegExp(`[?&]s=${option.param}`));
  }

  // ---- Filters ----

  brandFilter(brand: string): Locator {
    return this.brandFilters.locator('li').filter({ has: this.page.getByText(brand, { exact: true }) });
  }

  /** Clicking a brand toggles it: selects it, or clears it when already selected. */
  async toggleBrand(brand: string): Promise<void> {
    await this.clickAndWaitForNavigation(this.brandFilter(brand).locator('a').first());
  }

  /** An applied brand's link reads "Remove the filter <brand> to expand results". */
  async isBrandSelected(brand: string): Promise<boolean> {
    return (
      (await this.brandFilters.locator(`a[aria-label="Remove the filter ${brand} to expand results"]`).count()) > 0
    );
  }

  /**
   * Price range links currently offered, parsed into numbers. Amazon recalculates
   * these per result set ("Up to ₹500" on one load, "Up to ₹900" on another), so
   * tests pick from this list instead of hard-coding a label.
   */
  async priceRanges(): Promise<PriceRange[]> {
    const labels = (await this.priceFilters.locator('a').allInnerTexts()).map((t) => t.trim());
    const num = (s: string) => Number(s.replace(/[^\d]/g, ''));
    const ranges: PriceRange[] = [];
    for (const label of labels) {
      let m: RegExpMatchArray | null;
      if ((m = label.match(/^Up to (₹[\d,]+)$/))) ranges.push({ label, min: 0, max: num(m[1]) });
      else if ((m = label.match(/^(₹[\d,]+)\s*-\s*(₹[\d,]+)$/))) ranges.push({ label, min: num(m[1]), max: num(m[2]) });
      else if ((m = label.match(/^Over (₹[\d,]+)$/))) ranges.push({ label, min: num(m[1]), max: Infinity });
    }
    return ranges;
  }

  async applyPriceRange(range: PriceRange): Promise<void> {
    await this.clickAndWaitForNavigation(this.priceFilters.locator('a').filter({ hasText: range.label }).first());
  }

  async applyMinRating(label: string): Promise<void> {
    await this.clickAndWaitForNavigation(this.reviewFilters.locator(`a[aria-label*="${label}"]`).first());
  }

  /**
   * Clicks "Reset price range". Some page layouts don't show that link; then the
   * search is reopened for the same term, which clears the price filter too.
   */
  async resetPriceRange(): Promise<void> {
    const reset = this.priceFilters.getByRole('link', { name: 'Reset price range' });
    if (await reset.isVisible()) {
      await this.clickAndWaitForNavigation(reset);
    } else {
      await this.open(new URL(this.page.url()).searchParams.get('k') ?? '');
    }
  }

  // ---- Pagination ----

  async goToNextPage(): Promise<void> {
    await this.clickAndWaitForNavigation(this.nextPage);
  }

  async goToPreviousPage(): Promise<void> {
    await this.clickAndWaitForNavigation(this.previousPage);
  }

  /** Result range from the results bar, e.g. "17-32 of over 20,000 results" → { from: 17, to: 32 }. */
  async resultRange(): Promise<{ from: number; to: number }> {
    await expect(this.resultInfoBar).toContainText(/\d+-\d+ of/);
    const text = (await this.resultInfoBar.textContent()) ?? '';
    const match = text.replace(/,/g, '').match(/(\d+)-(\d+) of/);
    if (!match) throw new Error(`No result range found in results bar "${text}"`);
    return { from: Number(match[1]), to: Number(match[2]) };
  }

  // ---- Helpers ----

  /** Amazon reloads the whole page for sort, filter and paging links. */
  private async clickAndWaitForNavigation(target: Locator): Promise<void> {
    const before = this.page.url();
    await target.click();
    await this.page.waitForURL((url) => url.href !== before);
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitForResults();
  }
}
