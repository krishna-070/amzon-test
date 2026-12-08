import { test as base, expect } from '@playwright/test';
import { HomePage } from '@pages/HomePage';
import { SearchResultsPage } from '@pages/SearchResultsPage';
import { ProductPage } from '@pages/ProductPage';
import { AddedToCartPage } from '@pages/AddedToCartPage';
import { CartPage } from '@pages/CartPage';
import { LocationDialog } from '@components/LocationDialog';

type Pages = {
  homePage: HomePage;
  searchResultsPage: SearchResultsPage;
  productPage: ProductPage;
  addedToCartPage: AddedToCartPage;
  cartPage: CartPage;
  locationDialog: LocationDialog;
};

/**
 * Tests import `test` and `expect` from here, never from @playwright/test, so
 * every test gets its page objects ready-made. Add new page objects here.
 */
export const test = base.extend<Pages>({
  homePage: async ({ page }, use) => use(new HomePage(page)),
  searchResultsPage: async ({ page }, use) => use(new SearchResultsPage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  addedToCartPage: async ({ page }, use) => use(new AddedToCartPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  locationDialog: async ({ page }, use) => use(new LocationDialog(page)),
});

export { expect };
