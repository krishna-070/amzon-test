import { test as base, expect } from '@playwright/test';
import { HomePage } from '@pages/HomePage';
import { SearchResultsPage } from '@pages/SearchResultsPage';

type Pages = {
  homePage: HomePage;
  searchResultsPage: SearchResultsPage;
};

/**
 * Tests import `test` and `expect` from here, never from @playwright/test, so
 * every test gets its page objects ready-made. Add new page objects here.
 */
export const test = base.extend<Pages>({
  homePage: async ({ page }, use) => use(new HomePage(page)),
  searchResultsPage: async ({ page }, use) => use(new SearchResultsPage(page)),
});

export { expect };
