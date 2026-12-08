import { BasePage } from './BasePage';

/** Amazon.in home page. Most interaction happens through the shared header. */
export class HomePage extends BasePage {
  async open(): Promise<void> {
    await this.goto('/');
  }
}
