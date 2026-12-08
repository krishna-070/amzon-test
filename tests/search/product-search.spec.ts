import { test, expect } from '@fixtures/index';
import { SEARCH_DATA } from '@data/search.data';

// SDET360 AMZTC-1 · Jira AMZ-2 — steps mirror the test case one to one.
test(
  'Guest product search with suggestions and no-results handling',
  { tag: ['@AMZTC-1', '@AMZ-2', '@smoke', '@search'] },
  async ({ page, homePage, searchResultsPage }) => {
    const { header } = homePage;
    const term = SEARCH_DATA.term;

    await test.step('1. Open amazon.in as a guest — "Hello, sign in" and cart shows 0', async () => {
      await homePage.open();
      await expect(header.accountGreeting).toHaveText(SEARCH_DATA.guestGreeting);
      await expect(header.cartCount).toHaveText('0');
    });

    await test.step('2. Search bar — placeholder, "All Categories" and search button', async () => {
      await expect(header.searchInput).toHaveAttribute('placeholder', SEARCH_DATA.placeholder);
      expect(await header.selectedCategory()).toBe(SEARCH_DATA.defaultCategory);
      await expect(header.searchButton).toBeVisible();
    });

    let firstSuggestion = '';
    await test.step(`3. Type "${term}" — every suggestion starts with "${term}"`, async () => {
      await header.typeSearchTerm(term);
      // Fails if, after the full term is typed, any suggestion does not start with it.
      const suggestions = await header.waitForSuggestionsFor(term);
      expect(suggestions.length, 'number of suggestions').toBeGreaterThan(0);
      for (const s of suggestions) expect(s.toLowerCase(), 'suggestion').toMatch(new RegExp(`^${term}`));
      firstSuggestion = suggestions[0];
    });

    await test.step('4. Click the first suggestion — results open for that suggestion', async () => {
      await header.suggestions.first().click();
      await page.waitForURL((url) => url.pathname === '/s' && url.searchParams.get('k') === firstSuggestion);
      await searchResultsPage.waitForResults();
      await expect(header.searchInput).toHaveValue(firstSuggestion);
    });

    await test.step(`5. Search "${term}" with Enter — title and results bar match the term`, async () => {
      await header.search(term);
      await expect(page).toHaveTitle(`Amazon.in : ${term}`);
      await searchResultsPage.waitForResults();
      await expect(searchResultsPage.resultInfoBar).toContainText(`results for "${term}"`);
    });

    await test.step('6. Result cards show title, ₹ price, rating and Add to cart', async () => {
      const cards = await searchResultsPage.getCards();
      expect(cards.length).toBeGreaterThan(0);
      for (const card of cards) {
        expect(card.title, `title of ${card.asin}`).not.toBe('');
        if (card.price !== null) expect(card.price, `price of ${card.asin}`).toBeGreaterThan(0);
        if (card.rating !== null) {
          expect(card.rating, `rating of ${card.asin}`).toBeGreaterThanOrEqual(0);
          expect(card.rating, `rating of ${card.asin}`).toBeLessThanOrEqual(5);
        }
      }
      await expect(searchResultsPage.addToCartButtons.first()).toBeVisible();
    });

    await test.step(`7. Most non-sponsored titles contain "${SEARCH_DATA.titleKeyword}"`, async () => {
      const organic = await searchResultsPage.getOrganicCards();
      expect(organic.length).toBeGreaterThan(0);
      const relevant = organic.filter((c) => c.title.toLowerCase().includes(SEARCH_DATA.titleKeyword));
      expect(relevant.length / organic.length, 'share of relevant titles').toBeGreaterThanOrEqual(
        SEARCH_DATA.minRelevantRatio
      );
    });

    await test.step(`8. Search "${SEARCH_DATA.noResultsTerm}" — no real results; "No results" message when shown`, async () => {
      await header.search(SEARCH_DATA.noResultsTerm);
      await searchResultsPage.assertNotBlocked();
      // Always true: no non-sponsored result matches a nonsense term.
      expect(await searchResultsPage.getOrganicCards(), 'non-sponsored results').toHaveLength(0);

      // Amazon usually shows the "No results" message, but sometimes fills the page
      // with ads instead. Check the message when it is there; otherwise record a note.
      // The texts are rendered more than once (some copies hidden), so match visible ones.
      const message = page.getByText(SEARCH_DATA.messages.noResults).filter({ visible: true }).first();
      if (await message.isVisible()) {
        await expect(
          page.getByText(SEARCH_DATA.messages.noResultsHint).filter({ visible: true }).first()
        ).toBeVisible();
      } else {
        test.info().annotations.push({
          type: 'note',
          description: 'Amazon showed only sponsored ads instead of the "No results" message',
        });
      }
    });
  }
);
