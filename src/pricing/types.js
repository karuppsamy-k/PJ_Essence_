/**
 * PJ ESSENCE — PRICING & OFFER TYPES / CONSTANTS
 * Shared architectural definitions for single sizes, bundles, buy_x deals, and tester gifts.
 */

export const OFFER_TYPES = {
  SINGLE: 'single',
  BUNDLE: 'bundle',
  BUY_X: 'buy_x',
  GIFT: 'gift',
};

export const CURRENCY_CONFIG = {
  code: 'INR',
  symbol: '₹',
  locale: 'en-IN',
};

/**
 * @typedef {Object} PricingGiftConfig
 * @property {string} size - e.g. '5 ML'
 * @property {boolean} selectable - Whether customer can pick a specific perfume tester
 * @property {string} [defaultId] - Default tester product ID
 * @property {string} [title] - Display title for complimentary gift
 */

/**
 * @typedef {Object} PricingOffer
 * @property {string} id
 * @property {'single'|'bundle'|'buy_x'|'gift'} type
 * @property {string} title
 * @property {string} [badge]
 * @property {number} price - For bundle/gift: total package price. For buy_x: per-unit price.
 * @property {number} [quantity] - Required quantity of pieces for the offer
 * @property {string} [size] - Size ID ('30ml' | '50ml')
 * @property {number} [originalPrice]
 * @property {number} [savings]
 * @property {boolean} [enabled]
 * @property {boolean} [featured]
 * @property {string} [startDate] - ISO date string (optional schedule start)
 * @property {string} [endDate] - ISO date string (optional schedule end)
 * @property {string} [tagline]
 * @property {string} [description]
 * @property {PricingGiftConfig} [gift]
 */

/**
 * @typedef {Object} PricingSizeVariant
 * @property {string} id - '30ml' | '50ml'
 * @property {string} size - '30 ML' | '50 ML'
 * @property {number} volumeMl
 * @property {number} price
 * @property {string} [subtitle]
 * @property {string} [description]
 * @property {boolean} [inStock]
 * @property {boolean} [popular]
 */

/**
 * @typedef {Object} CartCalculationResult
 * @property {number} subtotal
 * @property {number} discount
 * @property {number} total
 * @property {number} savings
 * @property {number} shippingCost
 * @property {number} giftWrappingFee
 * @property {Array<Object>} freeItems
 * @property {Array<Object>} itemizedBreakdown
 * @property {Array<Object>} validationIssues
 */
