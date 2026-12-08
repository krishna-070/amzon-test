/**
 * Fixed test product used by the product-page and cart tests (AMZ-5, AMZ-6, AMZ-7).
 * Its price, rating and stock change, so tests read those from the page.
 */
export const TEST_PRODUCT = {
  asin: 'B0DXNTYWHV',
  path: '/dp/B0DXNTYWHV',
  title: 'HP M190 Wireless Mouse (AB3C6AA)',
  /** Last part of the category path shown above the title. */
  category: 'Mice',
};

export const CART_DATA = {
  /** Orders below this get a "Add items worth ₹X for FREE Delivery" hint. */
  freeDeliveryThreshold: 499,
  messages: {
    addedToCart: 'Added to cart',
    removed: 'was removed from Shopping Cart.',
    savedForLater: 'has been moved to Save For Later.',
    emptyCart: 'Your Amazon Cart is empty',
  },
};
