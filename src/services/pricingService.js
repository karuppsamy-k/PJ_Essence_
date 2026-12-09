import { INITIAL_PRICING_RULES } from '../pricing/pricingRules';
import {
  calculateCartTotals as computeCartTotals,
  calculateOfferPrice as computeOfferPrice,
  resolveStandardItemUnitPrice,
} from '../pricing/calculatePrice';
import {
  validateOffer as checkOfferValidity,
  validateOrderOffers as checkOrderOffersValidity,
  resolveProductPricingConfig,
  isOfferCurrentlyActive,
} from '../pricing/validateOffer';

const STORAGE_KEY = 'pj_essence_pricing_rules_v2';

class PricingService {
  constructor() {
    this.listeners = new Set();
  }

  /**
   * Retrieves active pricing rules (checking localStorage override first and merging defaults safely).
   */
  getPricingRules() {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          return {
            ...INITIAL_PRICING_RULES,
            ...parsed,
            currency: { ...INITIAL_PRICING_RULES.currency, ...(parsed.currency || {}) },
            shipping: { ...INITIAL_PRICING_RULES.shipping, ...(parsed.shipping || {}) },
            sizes: Array.isArray(parsed.sizes) && parsed.sizes.length > 0 ? parsed.sizes : INITIAL_PRICING_RULES.sizes,
            offers: Array.isArray(parsed.offers) ? parsed.offers : INITIAL_PRICING_RULES.offers,
            availableTesters: Array.isArray(parsed.availableTesters)
              ? parsed.availableTesters
              : INITIAL_PRICING_RULES.availableTesters,
            productOverrides: parsed.productOverrides || {},
          };
        }
      }
    } catch (e) {
      console.warn('Failed to read pricing rules from storage, falling back to defaults:', e);
    }
    return INITIAL_PRICING_RULES;
  }

  /**
   * Updates pricing rules in storage and notifies subscribed components.
   */
  savePricingRules(newRules) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newRules));
      this.notifyListeners(newRules);
      return true;
    } catch (e) {
      console.error('Failed to save pricing rules:', e);
      return false;
    }
  }

  /**
   * Resets rules back to the initial source of truth.
   */
  resetPricingRules() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      this.notifyListeners(INITIAL_PRICING_RULES);
      return INITIAL_PRICING_RULES;
    } catch (e) {
      return INITIAL_PRICING_RULES;
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners(rules) {
    this.listeners.forEach((listener) => {
      try {
        listener(rules);
      } catch (e) {}
    });
  }

  /**
   * Formats numeric rupee price uniformly using centralized currency rules.
   */
  formatPrice(amount) {
    const symbol = this.getPricingRules().currency?.symbol || '₹';
    const num = Math.round((Number(amount) || 0) * 100) / 100;
    return `${symbol}${num.toLocaleString('en-IN')}`;
  }

  /**
   * Resolves complete pricing variants, active offers, starting price, and tester options for a product.
   */
  getProductPricing(productOrId, rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    const productId = typeof productOrId === 'string' ? productOrId : productOrId?.id;
    const productType = typeof productOrId === 'object' ? productOrId?.type : 'PERFUME';

    const config = resolveProductPricingConfig(productId, rules);
    const defaultSize = config.sizes.find((s) => s.id === '30ml') || config.sizes[0];
    const largeSize = config.sizes.find((s) => s.id === '50ml') || config.sizes[1];

    // If product is a non-perfume accessory (Attar / Car Diffuser / Room Mist) and has catalog price
    const isStandardPerfume = !productType || productType === 'PERFUME';
    const categoryFallback = rules.categoryDefaults?.[productType]?.price;
    const startingPrice = isStandardPerfume
      ? defaultSize?.price || 399
      : Number(productOrId?.price) || categoryFallback || defaultSize?.price || 399;

    return {
      productId,
      isStandardPerfume,
      startingPrice,
      sizes: config.sizes,
      defaultSize,
      largeSize,
      offers: config.offers,
      testerEligible: config.testerEligible,
      availableTesters: config.availableTesters,
      shipping: rules.shipping || INITIAL_PRICING_RULES.shipping,
    };
  }

  /**
   * Saves a product-specific pricing/offer override from Admin Product Form.
   */
  saveProductPricingOverride(productId, overrideData) {
    const rules = this.getPricingRules();
    const cleanId = String(productId || '').replace(/^prod_/, '');
    const nextOverrides = {
      ...(rules.productOverrides || {}),
      [cleanId]: overrideData,
    };
    return this.savePricingRules({
      ...rules,
      productOverrides: nextOverrides,
    });
  }

  getSize(sizeId = '30ml', rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return (
      rules.sizes.find((s) => s.id === sizeId || s.size.toLowerCase().includes(sizeId.toLowerCase())) ||
      rules.sizes[0]
    );
  }

  getOffer(offerId, rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return rules.offers.find((o) => o.id === offerId) || null;
  }

  getEnabledOffers(rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return rules.offers.filter((o) => isOfferCurrentlyActive(o));
  }

  getAvailableTesters(rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return (rules.availableTesters || INITIAL_PRICING_RULES.availableTesters).filter(
      (t) => t.inStock !== false
    );
  }

  getCustomPerfumePrice(intensity = 5, rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    const customRules = rules.customPerfume || {
      basePrice: 1299,
      highIntensityThreshold: 7,
      highIntensitySurcharge: 200,
    };
    return (
      customRules.basePrice +
      (Number(intensity) > customRules.highIntensityThreshold ? customRules.highIntensitySurcharge : 0)
    );
  }

  getShippingConfig(rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return rules.shipping || INITIAL_PRICING_RULES.shipping;
  }

  validateOffer(item, rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return checkOfferValidity(item, rules);
  }

  validateOrderOffers(items = [], rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return checkOrderOffersValidity(items, rules);
  }

  calculateOfferPrice(offer, cartItems = [], rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return computeOfferPrice(offer, cartItems, rules);
  }

  resolveUnitPrice(item, catalogMap = null, rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return resolveStandardItemUnitPrice(item, rules, catalogMap);
  }

  calculateCartTotals(items = [], giftWrapping = false, catalogMap = null, rulesOverride = null) {
    const rules = rulesOverride || this.getPricingRules();
    return computeCartTotals(items, giftWrapping, rules, catalogMap);
  }
}

export const pricingService = new PricingService();
