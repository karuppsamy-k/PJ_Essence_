import { OFFER_TYPES } from './types';
import { validateOffer, resolveProductPricingConfig, isOfferCurrentlyActive } from './validateOffer';

/**
 * Resolves authoritative single unit price for a standard item from central pricing rules.
 * @param {Object} item
 * @param {Object} rules
 * @param {Map<string, Object>} [catalogMap] - Optional lookup map for non-perfume specialty products
 */
export function resolveStandardItemUnitPrice(item, rules, catalogMap = null) {
  if (item.isCustom) {
    const customRules = rules.customPerfume || { basePrice: 1299, highIntensityThreshold: 7, highIntensitySurcharge: 200 };
    const intensity = Number(item.customData?.intensity || 5);
    return customRules.basePrice + (intensity > customRules.highIntensityThreshold ? customRules.highIntensitySurcharge : 0);
  }

  const productType = item.type || item.productType || 'PERFUME';
  const sizeHint = (item.sizeId || item.attributes?.size || item.attributes?.volume || '').toLowerCase();

  // Standard Perfume flacons always use centralized 30 ML / 50 ML pricing
  if (productType === 'PERFUME' || sizeHint.includes('30') || sizeHint.includes('50')) {
    const productConfig = resolveProductPricingConfig(item.productId, rules);
    const sizeId = item.sizeId || (sizeHint.includes('50') ? '50ml' : '30ml');
    const matchedSize = productConfig.sizes.find((s) => s.id === sizeId) || productConfig.sizes[0];
    return matchedSize ? Number(matchedSize.price) : 399;
  }

  // Specialty products (Attar / Car Diffuser / Room Mist) resolve via catalog truth or categoryDefaults
  if (catalogMap && catalogMap.has(item.productId)) {
    return Number(catalogMap.get(item.productId).price) || Number(rules.categoryDefaults?.[productType]?.price) || 0;
  }

  return Number(rules.categoryDefaults?.[productType]?.price) || Number(item.unitPrice) || 0;
}

/**
 * Evaluates a single offer configuration directly (used for Admin preview & offer evaluation).
 * @param {Object} offer
 * @param {Array<Object>} cartItems
 * @param {Object} rules
 */
export function calculateOfferPrice(offer, cartItems = [], rules = {}) {
  if (!offer || !isOfferCurrentlyActive(offer)) {
    return {
      subtotal: 0,
      discount: 0,
      total: 0,
      savings: 0,
      freeItems: [],
    };
  }

  const matchingItems = cartItems.filter((i) => i.offerId === offer.id);
  if (matchingItems.length === 0) {
    const qty = Number(offer.quantity) || 1;
    const baseSize = (rules.sizes || []).find((s) => s.id === (offer.size || '30ml'));
    const unitBasePrice = baseSize ? Number(baseSize.price) : 399;
    const subtotal = offer.type === OFFER_TYPES.BUY_X ? Number(offer.price) * qty : Number(offer.price);
    const regularTotal = offer.originalPrice ? Number(offer.originalPrice) : unitBasePrice * qty;
    const savings = offer.savings !== undefined ? Number(offer.savings) : Math.max(0, regularTotal - subtotal);

    return {
      subtotal,
      discount: savings,
      total: subtotal,
      savings,
      freeItems: offer.gift ? [{ size: offer.gift.size || '5 ML', selectable: Boolean(offer.gift.selectable) }] : [],
    };
  }

  return calculateCartTotals(matchingItems, false, rules);
}

/**
 * Centralized cart and checkout pricing engine.
 * Single authoritative source of truth — never trusts client-supplied totals or arbitrary unit prices.
 *
 * @param {Array<Object>} items
 * @param {boolean} [giftWrapping=false]
 * @param {Object} rules
 * @param {Map<string, Object>} [catalogMap]
 * @returns {import('./types').CartCalculationResult}
 */
export function calculateCartTotals(items = [], giftWrapping = false, rules = {}, catalogMap = null) {
  let subtotal = 0;
  let originalSubtotal = 0;
  let totalSavings = 0;
  const freeItems = [];
  const itemizedBreakdown = [];
  const validationIssues = [];

  items.forEach((item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const productConfig = resolveProductPricingConfig(item.productId, rules);

    if (item.offerId) {
      const validation = validateOffer(item, rules);
      const offer = validation.offer || (rules.offers || []).find((o) => o.id === item.offerId);

      if (validation.valid && offer) {
        const sizeId = offer.size || '30ml';
        const baseSize = productConfig.sizes.find((s) => s.id === sizeId) || productConfig.sizes[0];
        const baseUnitPrice = baseSize ? Number(baseSize.price) : 399;
        const requiredQty = Math.max(1, Number(offer.quantity) || 1);

        let lineTotal = 0;
        let lineRegularTotal = qty * baseUnitPrice;
        let lineSavings = 0;
        let effectiveUnitLabel = '';

        if (offer.type === OFFER_TYPES.BUNDLE) {
          const fullBundles = Math.floor(qty / requiredQty);
          const extraUnits = qty % requiredQty;
          lineTotal = (fullBundles * Number(offer.price)) + (extraUnits * baseUnitPrice);

          // Respect configured originalPrice * bundles or calculate directly from base price
          const bundleRegular = offer.originalPrice ? Number(offer.originalPrice) : baseUnitPrice * requiredQty;
          lineRegularTotal = (fullBundles * bundleRegular) + (extraUnits * baseUnitPrice);
          lineSavings = Math.max(0, lineRegularTotal - lineTotal);
          effectiveUnitLabel = `${fullBundles} × (${offer.title}) — ₹${offer.price}`;
        } else if (offer.type === OFFER_TYPES.BUY_X) {
          const perBottleOfferPrice = Number(offer.price);
          lineTotal = qty * perBottleOfferPrice;
          lineRegularTotal = qty * baseUnitPrice;
          lineSavings = Math.max(0, lineRegularTotal - lineTotal);
          effectiveUnitLabel = `${qty} × ${baseSize?.size || '50 ML'} @ ₹${perBottleOfferPrice} each`;
        } else if (offer.type === OFFER_TYPES.GIFT) {
          const fullSets = Math.floor(qty / requiredQty);
          const extraUnits = qty % requiredQty;
          lineTotal = (fullSets * Number(offer.price)) + (extraUnits * baseUnitPrice);
          lineRegularTotal = lineTotal;
          lineSavings = (Number(offer.savings) || 0) * fullSets;
          effectiveUnitLabel = `${fullSets} × (${offer.title}) — ₹${offer.price}`;

          if (offer.gift || offer.testerEligible) {
            const pickedTester = validation.tester || null;
            freeItems.push({
              id: `free_tester_${item.cartItemId}_${pickedTester?.id || 'pending'}`,
              testerId: pickedTester?.id || null,
              productId: pickedTester?.productId || null,
              name: pickedTester ? pickedTester.name : 'Select Your 5 ML Tester',
              size: offer.gift?.size || '5 ML',
              quantity: fullSets,
              price: 0,
              selectable: Boolean(offer.gift?.selectable),
              isSelected: Boolean(pickedTester),
              parentItemId: item.cartItemId,
              parentProductName: item.name,
            });
          }
        } else {
          // Single or custom offer type
          lineTotal = qty * Number(offer.price);
          lineRegularTotal = qty * baseUnitPrice;
          lineSavings = Number(offer.savings || 0) * qty;
          effectiveUnitLabel = `${offer.title} — ₹${offer.price}`;
        }

        subtotal += lineTotal;
        originalSubtotal += lineRegularTotal;
        totalSavings += lineSavings;

        itemizedBreakdown.push({
          cartItemId: item.cartItemId,
          productId: item.productId,
          name: item.name,
          quantity: qty,
          size: baseSize?.size || '30 ML',
          offerId: offer.id,
          offerTitle: offer.title,
          offerValid: true,
          regularTotal: lineRegularTotal,
          lineTotal,
          lineSavings,
          effectiveUnitPrice: Math.round((lineTotal / qty) * 100) / 100,
          label: effectiveUnitLabel,
          selectedTester: validation.tester || null,
        });
        return;
      }

      // Offer requirements unmet (e.g. reduced qty from 3 to 2 or 2 to 1 in cart) -> revert safely
      validationIssues.push({
        cartItemId: item.cartItemId,
        offerId: item.offerId,
        reason: validation.reason || 'Offer requirements not met',
        requiredQuantity: offer?.quantity || null,
      });

      const fallbackSizeId = offer?.size || item.sizeId || '30ml';
      const fallbackUnitPrice = resolveStandardItemUnitPrice({ ...item, sizeId: fallbackSizeId }, rules, catalogMap);
      const fallbackLineTotal = fallbackUnitPrice * qty;

      subtotal += fallbackLineTotal;
      originalSubtotal += fallbackLineTotal;

      itemizedBreakdown.push({
        cartItemId: item.cartItemId,
        productId: item.productId,
        name: item.name,
        quantity: qty,
        size: fallbackSizeId === '50ml' ? '50 ML' : '30 ML',
        offerId: item.offerId,
        offerTitle: offer?.title || 'Offer Unavailable',
        offerValid: false,
        validationMessage: validation.reason,
        regularTotal: fallbackLineTotal,
        lineTotal: fallbackLineTotal,
        lineSavings: 0,
        effectiveUnitPrice: fallbackUnitPrice,
        selectedTester: null,
      });
      return;
    }

    // Standard single-bottle or specialty item
    const authoritativeUnitPrice = resolveStandardItemUnitPrice(item, rules, catalogMap);
    const lineTotal = authoritativeUnitPrice * qty;

    subtotal += lineTotal;
    originalSubtotal += lineTotal;

    const sizeLabel = item.isCustom
      ? '50 ML Bespoke'
      : item.sizeId === '50ml' || (item.attributes?.size || '').toLowerCase().includes('50')
      ? '50 ML'
      : (item.type === 'PERFUME' || !item.type)
      ? '30 ML'
      : item.attributes?.size || item.attributes?.volume || 'Signature';

    itemizedBreakdown.push({
      cartItemId: item.cartItemId,
      productId: item.productId,
      name: item.name,
      quantity: qty,
      size: sizeLabel,
      offerId: null,
      offerTitle: null,
      offerValid: true,
      regularTotal: lineTotal,
      lineTotal,
      lineSavings: 0,
      effectiveUnitPrice: authoritativeUnitPrice,
      selectedTester: null,
    });
  });

  const shippingConfig = rules.shipping || { freeThreshold: 0, standardFee: 0, giftWrappingFee: 49 };
  const freeShippingThreshold = Number(shippingConfig.freeThreshold || 0);
  const shippingCost =
    subtotal === 0 || freeShippingThreshold === 0 || subtotal >= freeShippingThreshold
      ? 0
      : Number(shippingConfig.standardFee || 0);

  const giftWrappingFee = giftWrapping ? Number(shippingConfig.giftWrappingFee ?? 49) : 0;
  const total = Math.max(0, subtotal + shippingCost + giftWrappingFee);

  return {
    subtotal,
    originalSubtotal,
    discount: totalSavings,
    savings: totalSavings,
    shippingCost,
    freeShippingThreshold,
    giftWrappingFee,
    total,
    freeItems,
    itemizedBreakdown,
    validationIssues,
  };
}
