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

    await test.step(`1. Open amazon.in. Expected: a delivery location is shown at the top left of the header`, async () => {
      await homePage.open();
      await expect(header.deliveryLocation).toBeVisible();
      startLocation = (await header.deliveryLocation.innerText()).trim();
    });

    await test.step(`2. Click the delivery location. Expected: the "Choose your location" window opens with a pincode box and an "Apply" button`, async () => {
      await dialog.open();
      await expect(dialog.dialog).toContainText(texts.title);
      await expect(dialog.dialog).toContainText(texts.text);
      await expect(dialog.signInButton).toBeVisible();
      await expect(dialog.pincodeInput).toHaveAttribute('aria-label', texts.placeholder);
      await expect(dialog.applyButton).toBeVisible();
    });

    await test.step(`3. Click "Close". Expected: the window closes and the location does not change`, async () => {
      await dialog.closeButton.click();
      await expect(dialog.pincodeInput).toBeHidden();
      await expect(header.deliveryLocation).toHaveText(startLocation);
    });

    await test.step(`4. Open the window again, enter the invalid pincode ${LOCATION_DATA.invalidPincode} and click "Apply". Expected: "${LOCATION_DATA.messages.invalidPincode}" is shown and the location does not change`, async () => {
      await dialog.open();
      await dialog.applyPincode(LOCATION_DATA.invalidPincode);
      await expect(dialog.error).toHaveText(LOCATION_DATA.messages.invalidPincode);
      await expect(dialog.pincodeInput).toBeVisible();
      await expect(header.deliveryLocation).toHaveText(startLocation);
    });

    await test.step(`5. Enter the pincode ${LOCATION_DATA.validPincode} and click "Apply". Expected: the window closes and the header shows "Deliver to ${LOCATION_DATA.validLocation}"`, async () => {
      await dialog.applyPincode(LOCATION_DATA.validPincode);
      await expect(header.deliveryLocation).toContainText('Deliver to', { timeout: 20_000 });
      await expect(header.deliveryLocation).toContainText(LOCATION_DATA.validLocation);
      await expect(dialog.pincodeInput).toBeHidden();
    });

    await test.step(`6. Search for "${SEARCH_DATA.term}". Expected: the header still shows "${LOCATION_DATA.validLocation}"`, async () => {
      await header.search(SEARCH_DATA.term);
      await expect(header.deliveryLocation).toContainText(LOCATION_DATA.validLocation);
    });

    await test.step(`7. Reload the page. Expected: the header still shows "${LOCATION_DATA.validLocation}"`, async () => {
      await page.reload();
      await expect(header.deliveryLocation).toContainText(LOCATION_DATA.validLocation);
    });

    await test.step(`8. Open a product page. Expected: delivery information is shown`, async () => {
      await productPage.open(TEST_PRODUCT.path);
      await expect(productPage.delivery).toBeVisible();
    });
  }
);
