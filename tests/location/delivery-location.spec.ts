import { test, expect } from '@fixtures/index';
import { LOCATION_DATA } from '@data/location.data';
import { SEARCH_DATA } from '@data/search.data';
import { TEST_PRODUCT } from '@data/product.data';

// SDET360 AMZTC-8 · Jira AMZ-9 — steps mirror the test case one to one.
// The starting location depends on the network, so no specific city is expected at start.
test(
  'Set delivery location with a valid and an invalid pincode',
  { tag: ['@AMZTC-8', '@AMZ-9', '@regression', '@location'] },
  async ({ page, homePage, locationDialog: dialog, productPage }) => {
    const { header } = homePage;
    const { dialog: texts } = LOCATION_DATA;
    let startLocation = '';

    await test.step('1. Open amazon.in — a delivery location is shown in the header', async () => {
      await homePage.open();
      await expect(header.deliveryLocation).toBeVisible();
      startLocation = (await header.deliveryLocation.innerText()).trim();
    });

    await test.step('2. Click the location — "Choose your location" dialog with text, pincode field, Apply', async () => {
      await dialog.open();
      await expect(dialog.dialog).toContainText(texts.title);
      await expect(dialog.dialog).toContainText(texts.text);
      await expect(dialog.signInButton).toBeVisible();
      await expect(dialog.pincodeInput).toHaveAttribute('aria-label', texts.placeholder);
      await expect(dialog.applyButton).toBeVisible();
    });

    await test.step('3. Click "Close" — dialog closes, location unchanged', async () => {
      await dialog.closeButton.click();
      await expect(dialog.pincodeInput).toBeHidden();
      await expect(header.deliveryLocation).toHaveText(startLocation);
    });

    await test.step(`4. Apply "${LOCATION_DATA.invalidPincode}" — "${LOCATION_DATA.messages.invalidPincode}", dialog stays open`, async () => {
      await dialog.open();
      await dialog.applyPincode(LOCATION_DATA.invalidPincode);
      await expect(dialog.error).toHaveText(LOCATION_DATA.messages.invalidPincode);
      await expect(dialog.pincodeInput).toBeVisible();
      await expect(header.deliveryLocation).toHaveText(startLocation);
    });

    await test.step(`5. Apply "${LOCATION_DATA.validPincode}" — dialog closes, header shows "Deliver to ${LOCATION_DATA.validLocation}"`, async () => {
      await dialog.applyPincode(LOCATION_DATA.validPincode);
      await expect(header.deliveryLocation).toContainText('Deliver to', { timeout: 20_000 });
      await expect(header.deliveryLocation).toContainText(LOCATION_DATA.validLocation);
      await expect(dialog.pincodeInput).toBeHidden();
    });

    await test.step(`6. Search "${SEARCH_DATA.term}" — header still shows ${LOCATION_DATA.validLocation}`, async () => {
      await header.search(SEARCH_DATA.term);
      await expect(header.deliveryLocation).toContainText(LOCATION_DATA.validLocation);
    });

    await test.step('7. Reload — header still shows the new location', async () => {
      await page.reload();
      await expect(header.deliveryLocation).toContainText(LOCATION_DATA.validLocation);
    });

    await test.step('8. Open a product page — a delivery line is shown', async () => {
      await productPage.open(TEST_PRODUCT.path);
      await expect(productPage.delivery).toBeVisible();
    });
  }
);
