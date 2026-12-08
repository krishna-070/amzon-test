import { expect, Locator, Page } from '@playwright/test';

/**
 * Amazon top header, shared by every page: search bar, account link, cart icon
 * and delivery location. Pages expose it as `page.header`.
 */
export class Header {
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly categoryDropdown: Locator;
  /** Autocomplete suggestions shown under the search field while typing. */
  readonly suggestions: Locator;
  readonly accountGreeting: Locator;
  readonly cartCount: Locator;
  readonly deliveryLocation: Locator;

  constructor(private readonly page: Page) {
    this.searchInput = page.locator('#twotabsearchtextbox');
    this.searchButton = page.locator('#nav-search-submit-button');
    this.categoryDropdown = page.locator('#searchDropdownBox');
    this.suggestions = page.locator('.s-suggestion[role="button"]');
    this.accountGreeting = page.locator('#nav-link-accountList-nav-line-1');
    this.cartCount = page.locator('#nav-cart-count');
    this.deliveryLocation = page.locator('#glow-ingress-block');
  }

  /** Text of the option currently selected in the category dropdown. */
  async selectedCategory(): Promise<string> {
    return (await this.categoryDropdown.locator('option:checked').innerText()).trim();
  }

  /** Types slowly so Amazon's autocomplete fires, without submitting. */
  async typeSearchTerm(term: string): Promise<void> {
    await this.searchInput.clear();
    await this.searchInput.pressSequentially(term, { delay: 80 });
  }

  /** Types the term, presses Enter and waits until the results page for that term loads. */
  async search(term: string): Promise<void> {
    // A previous search may still be loading; typing into it would be lost.
    await this.page.waitForLoadState('domcontentloaded');
    await this.searchInput.fill(term);
    await expect(this.searchInput).toHaveValue(term);
    await this.searchInput.press('Enter');
    await this.page.waitForURL((url) => url.searchParams.get('k') === term);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async suggestionTexts(): Promise<string[]> {
    return (await this.suggestions.allInnerTexts()).map((t) => t.trim()).filter(Boolean);
  }

  /**
   * Suggestions update as each letter is typed, so the first list seen can still
   * belong to a shorter prefix ("wireless mo" → "wireless monitor"). Wait until the
   * list matches the full term before reading it.
   */
  async waitForSuggestionsFor(term: string): Promise<string[]> {
    const prefix = term.toLowerCase();
    await expect
      .poll(
        async () => {
          const list = await this.suggestionTexts();
          return list.length > 0 && list.every((s) => s.toLowerCase().startsWith(prefix));
        },
        { message: `suggestions for "${term}"` }
      )
      .toBe(true);
    return this.suggestionTexts();
  }
}
