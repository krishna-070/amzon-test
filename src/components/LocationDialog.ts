import { Locator, Page } from '@playwright/test';

/** "Choose your location" dialog, opened from the delivery location in the header. */
export class LocationDialog {
  readonly dialog: Locator;
  readonly pincodeInput: Locator;
  readonly applyButton: Locator;
  readonly closeButton: Locator;
  readonly signInButton: Locator;
  readonly error: Locator;
  readonly opener: Locator;

  constructor(private readonly page: Page) {
    this.opener = page.locator('#nav-global-location-popover-link');
    this.dialog = page.locator('.a-popover').filter({ hasText: 'Choose your location' }).filter({ visible: true });
    this.pincodeInput = page.locator('#GLUXZipUpdateInput');
    this.applyButton = page.locator('#GLUXZipUpdate input');
    this.closeButton = this.dialog.getByRole('button', { name: 'Close' });
    this.signInButton = this.dialog.getByText('Sign in to see your addresses');
    this.error = page.locator('#GLUXZipError');
  }

  /** Right after closing, the first click can be ignored while the popover resets; retry once. */
  async open(): Promise<void> {
    await this.opener.click();
    try {
      await this.pincodeInput.waitFor({ state: 'visible', timeout: 5_000 });
    } catch {
      await this.opener.click();
      await this.pincodeInput.waitFor({ state: 'visible' });
    }
  }

  async applyPincode(pincode: string): Promise<void> {
    await this.pincodeInput.fill(pincode);
    await this.applyButton.click();
  }
}
