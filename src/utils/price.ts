/** Converts Amazon price text such as "₹1,299" or "₹379.00" to a number (1299, 379). */
export function parsePrice(text: string): number {
  const match = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`No price found in "${text}"`);
  return Number(match[1]);
}

/** Converts "4.2 out of 5 stars" to 4.2. */
export function parseRating(text: string): number {
  const match = text.match(/(\d(?:\.\d)?)\s*out of 5/);
  if (!match) throw new Error(`No rating found in "${text}"`);
  return Number(match[1]);
}

/**
 * Amazon's price filter matches on a price that can differ from the deal price
 * shown on the card (a ₹456 item can appear under "₹500 - ₹1,100"). So a filter
 * counts as working when at least `minRatio` of the prices fall inside the range.
 */
export function shareInRange(
  prices: number[],
  min: number,
  max: number,
  minRatio = 0.8
): { ok: boolean; ratio: number; outliers: number[] } {
  if (prices.length === 0) return { ok: false, ratio: 0, outliers: [] };
  const outliers = prices.filter((p) => p < min || p > max);
  const ratio = (prices.length - outliers.length) / prices.length;
  return { ok: ratio >= minRatio, ratio, outliers };
}

/**
 * Amazon's price sort is not strictly ordered (a few items can be out of place),
 * so a list counts as sorted when the first value does not break the direction
 * against the last one and at least `minRatio` of neighbouring pairs are in order.
 */
export function isMostlySorted(
  values: number[],
  direction: 'asc' | 'desc',
  minRatio = 0.8
): { ok: boolean; ratio: number } {
  if (values.length < 2) return { ok: true, ratio: 1 };
  const inOrder = (a: number, b: number) => (direction === 'asc' ? a <= b : a >= b);
  let good = 0;
  for (let i = 1; i < values.length; i++) if (inOrder(values[i - 1], values[i])) good++;
  const ratio = good / (values.length - 1);
  const endsOk = inOrder(values[0], values[values.length - 1]);
  return { ok: endsOk && ratio >= minRatio, ratio };
}
