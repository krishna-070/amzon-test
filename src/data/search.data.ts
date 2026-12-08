/**
 * Test data for the search, sort and filter stories (AMZ-2, AMZ-3, AMZ-4).
 * Only stable values live here. Prices, ratings and products change all the
 * time, so tests read them from the page instead of hard-coding them.
 */
export const SEARCH_DATA = {
  term: 'wireless mouse',
  /** Word every relevant result title should contain. */
  titleKeyword: 'mouse',
  noResultsTerm: 'qzxwvplkjh9876zzq',
  placeholder: 'Search Amazon.in',
  defaultCategory: 'All Categories',
  guestGreeting: 'Hello, sign in',
  /** Share of non-sponsored titles that must contain the keyword ("most"). */
  minRelevantRatio: 0.8,
  messages: {
    noResults: 'No results for your search query.',
    noResultsHint: 'Try checking your spelling or use more general terms',
  },
};

export const SORT_OPTIONS = {
  featured: { label: 'Featured', param: 'relevanceblender' },
  priceLowToHigh: { label: 'Price: Low to High', param: 'price-asc-rank' },
  priceHighToLow: { label: 'Price: High to Low', param: 'price-desc-rank' },
  avgCustomerReview: { label: 'Avg. Customer Review', param: 'review-rank' },
  newestArrivals: { label: 'Newest Arrivals', param: 'date-desc-rank' },
  bestSellers: { label: 'Best Sellers', param: 'exact-aware-popularity-rank' },
} as const;

export type SortOption = (typeof SORT_OPTIONS)[keyof typeof SORT_OPTIONS];

// Price range labels are NOT listed here: Amazon recalculates them per result set
// ("Up to ₹500" one time, "Up to ₹900" the next). Tests read them from the page
// with SearchResultsPage.priceRanges().
export const FILTER_DATA = {
  brand: 'HP',
  minRating: { label: '4 Stars & Up', value: 4.0 },
};
