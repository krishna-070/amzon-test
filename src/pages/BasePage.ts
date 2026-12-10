import { expect, Page } from '@playwright/test';
import { Header } from '@components/Header';

/** Common behaviour for all Amazon pages. Every page object extends this. */
export abstract class BasePage {
  readonly header: Header;

  constructor(protected readonly page: Page) {
    this.header = new Header(page);
  }

  /** Opens a path relative to BASE_URL and fails clearly if Amazon blocks the run. */
  protected async goto(path: string): Promise<void> {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
    await this.assertNotBlocked();
  }

  /**
   * Amazon sometimes answers automated browsers with a captcha page. Fail with a
   * readable message instead of a confusing "element not found" later on.
   */
  async assertNotBlocked(): Promise<void> {
    const captcha = this.page.locator('form[action*="validateCaptcha"]');
    // Wait until either the normal Amazon header or a block page is on screen, so the
    // checks below don't run on a page that is still loading.
    await this.page
      .locator('#navbar')
      .or(captcha)
      .or(this.page.getByText("It's rush hour and traffic is piling up on that page"))
      .first()
      .waitFor({ timeout: 30_000 })
      .catch(() => {});
    await expect(
      captcha,
      'Amazon showed a bot-check page (a captcha or a "Continue shopping" button) instead of the site. ' +
        'This is bot protection, not an app bug. Re-run later or from another network.'
    ).toHaveCount(0);
    await expect(
      this.page.getByText('Click the button below to continue shopping'),
      'Amazon showed its "Continue shopping" bot-check page instead of the site. ' +
        'This is bot protection, not an app bug. Re-run later or from another network.'
    ).toHaveCount(0);
    await expect(
      this.page.getByText("It's rush hour and traffic is piling up on that page"),
      'Amazon showed its "Oops! It\'s rush hour" throttling page. This is rate limiting, not an app bug. Re-run later.'
    ).toHaveCount(0);
  }
}
