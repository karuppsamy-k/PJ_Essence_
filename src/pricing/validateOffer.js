import { OFFER_TYPES } from './types';

/**
 * Checks whether an offer is active given its enabled flag and optional schedule window.
 * @param {Object} offer
 * @param {Date} [now=new Date()]
 * @returns {boolean}
 */
export function isOfferCurrentlyActive(offer, now = new Date()) {
  if (!offer || offer.enabled === false) return false;

  if (offer.startDate) {
    const start = new Date(offer.startDate);
    if (!Number.isNaN(start.getTime()) && now < start) {
      return false;
    }
  }

  if (offer.endDate) {
    const end = new Date(offer.endDate);
    // Include entire end date up to 23:59:59 if date-only string provided
    if (offer.endDate.length <= 10) {
      end.setHours(23, 59, 59, 999);
    }
    if (!Number.isNaN(end.getTime()) && now > end) {
      return false;
    }
  }

  return true;
}

/**
 * Resolves size variants and offers for a specific product (applying product-level overrides if present).
 * @param {string} productId
 * @param {Object} rules
 */
export function resolveProductPricingConfig(productId, rules) {
  const cleanId = String(productId || '').replace(/^prod_/, '');
  const override =
    rules.productOverrides?.[productId] ||
    rules.productOverrides?.[cleanId] ||
    rules.productOverrides?.[`prod_${cleanId}`] ||
    null;

  const sizes = (rules.sizes || []).map((size) => {
    if (override?.sizePrices && override.sizePrices[size.id] !== undefined) {
      return {
        ...size,
        price: Number(override.sizePrices[size.id]),
      };
    }
    return size;
  });

  const offers = (rules.offers || []).filter((offer) => {
    if (!isOfferCurrentlyActive(offer)) return false;
    if (override?.disabledOfferIds?.includes(offer.id)) return false;
    return true;
  });

  return {
    sizes,
    offers,
    testerEligible: override?.testerEligible !== false,
    availableTesters: (rules.availableTesters || []).filter((t) => t.inStock !== false),
  };
}

/**
 * Authoritatively validates a cart line item against configured business rules.
 * Checks offer availability, schedule, required bottle quantity, and 5 ML tester stock.
 * @param {Object} item
 * @param {Object} rules
 * @returns {{ valid: boolean, offer?: Object, reason?: string, tester?: Object|null }}
 */
export function validateOffer(item, rules) {
  if (!item || !item.offerId) {
    return { valid: true, offer: null, tester: null };
  }

  const productConfig = resolveProductPricingConfig(item.productId, rules);
  const rawOffer = (rules.offers || []).find((o) => o.id === item.offerId);

  if (!rawOffer) {
    return { valid: false, reason: 'Selected promotional offer does not exist.' };
  }

  if (!isOfferCurrentlyActive(rawOffer)) {
    return { valid: false, reason: `Offer "${rawOffer.title}" is currently inactive or expired.` };
  }

  if (!productConfig.offers.some((o) => o.id === rawOffer.id)) {
    return { valid: false, reason: `Offer "${rawOffer.title}" is not eligible for this fragrance.` };
  }

  const qty = Math.max(0, Number(item.quantity) || 0);
  const requiredQty = Math.max(1, Number(rawOffer.quantity) || 1);

  if (qty < requiredQty) {
    return {
      valid: false,
      offer: rawOffer,
      reason: `${rawOffer.title} requires at least ${requiredQty} ${rawOffer.size ? rawOffer.size.toUpperCase() + ' ' : ''}pieces (currently ${qty}).`,
    };
  }

  // Validate 5 ML Tester eligibility if offer awards a gift
  let validatedTester = null;
  if (rawOffer.gift || rawOffer.testerEligible) {
    const testerId = item.selectedTesterId || item.selectedTester?.id || null;
    if (testerId) {
      const found = (rules.availableTesters || []).find(
        (t) => t.id === testerId || t.productId === testerId
      );
      if (!found) {
        return {
          valid: false,
          offer: rawOffer,
          reason: 'Selected complimentary 5 ML tester is invalid.',
        };
      }
      if (found.inStock === false) {
        return {
          valid: false,
          offer: rawOffer,
          reason: `5 ML Tester "${found.name}" is currently out of stock. Please choose another tester.`,
        };
      }
      validatedTester = found;
    }
  }

  // Ensure BUY_X and BUNDLE sizes match expected variant
  if (rawOffer.type === OFFER_TYPES.BUNDLE && rawOffer.id === '30ml-combo-3' && qty < 3) {
    return {
      valid: false,
      offer: rawOffer,
      reason: '3 × 30 ML combo requires at least 3 bottles.',
    };
  }

  if (rawOffer.type === OFFER_TYPES.BUY_X && rawOffer.id === '50ml-buy-2' && qty < 2) {
    return {
      valid: false,
      offer: rawOffer,
      reason: 'Buy 2 (50 ML) special offer requires at least 2 bottles.',
    };
  }

  if (rawOffer.type === OFFER_TYPES.GIFT && rawOffer.id === 'two-piece-tester' && qty < 2) {
    return {
      valid: false,
      offer: rawOffer,
      reason: '2 Pieces offer requires at least 2 bottles.',
    };
  }

  return {
    valid: true,
    offer: rawOffer,
    tester: validatedTester,
  };
}

/**
 * Validates all offers inside an order payload prior to payment / order confirmation.
 */
export function validateOrderOffers(items = [], rules) {
  const issues = [];

  items.forEach((item) => {
    if (item.offerId) {
      const check = validateOffer(item, rules);
      if (!check.valid) {
        issues.push({
          cartItemId: item.cartItemId,
          productId: item.productId,
          productName: item.name || item.productName,
          offerId: item.offerId,
          reason: check.reason,
        });
      }
    }
  });

  return {
    valid: issues.length === 0,
    issues,
  };
}
