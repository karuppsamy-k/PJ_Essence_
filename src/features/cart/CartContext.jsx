import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { pricingService } from '../../services/pricingService';
import { usePricingRules } from '../../hooks/usePricingRules';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'pj_essence_cart_v2';

export function CartProvider({ children }) {
  const pricingRules = usePricingRules();

  const [rawItems, setRawItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [giftWrapping, setGiftWrapping] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(rawItems));
    } catch (e) {}
  }, [rawItems]);

  const addItem = (product, quantity = 1, customData = null) => {
    setRawItems((currentItems) => {
      const productId = product.productId || product.id;
      const sizeId =
        product.sizeId ||
        ((product.attributes?.size || product.attributes?.volume || '').toLowerCase().includes('50') ? '50ml' : '30ml');
      const testerId = product.selectedTesterId || product.selectedTester?.id || '';

      const itemKey = customData
        ? `custom_${productId}_${JSON.stringify(customData.notes)}`
        : product.offerId
        ? `offer_${productId}_${product.offerId}_${testerId || 'none'}`
        : `${productId}_${product.type === 'PERFUME' || !product.type ? sizeId : 'std'}`;

      const existingIndex = currentItems.findIndex((item) => item.cartItemId === itemKey);

      if (existingIndex > -1) {
        const next = [...currentItems];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + Number(quantity || 1),
        };
        return next;
      }

      const resolvedUnitPrice =
        product.offerId || product.type === 'PERFUME' || !product.type
          ? pricingService.resolveUnitPrice({
              productId,
              type: product.type || 'PERFUME',
              sizeId,
              isCustom: Boolean(customData),
              customData,
              unitPrice: product.price,
            })
          : Number(product.price) || 0;

      const newItem = {
        cartItemId: itemKey,
        productId,
        name: product.name,
        slug: product.slug || '',
        type: product.type || 'PERFUME',
        sizeId: product.type === 'PERFUME' || !product.type || product.sizeId ? sizeId : null,
        unitPrice: resolvedUnitPrice,
        quantity: Number(quantity) || 1,
        image:
          Array.isArray(product.images) && product.images[0]
            ? product.images[0]
            : typeof product.image === 'string'
            ? product.image
            : '',
        isCustom: Boolean(customData),
        customData: customData || null,
        attributes: product.attributes || {},
        offerId: product.offerId || null,
        offerTitle: product.offerTitle || null,
        selectedTesterId: testerId || null,
        selectedTester: product.selectedTester || null,
      };

      return [...currentItems, newItem];
    });

    setIsCartOpen(true);
  };

  const updateQuantity = (cartItemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeItem(cartItemId);
      return;
    }
    setRawItems((current) =>
      current.map((item) =>
        item.cartItemId === cartItemId ? { ...item, quantity: Number(newQuantity) } : item
      )
    );
  };

  const updateItemTester = (cartItemId, tester) => {
    setRawItems((current) =>
      current.map((item) =>
        item.cartItemId === cartItemId
          ? {
              ...item,
              selectedTesterId: tester?.id || null,
              selectedTester: tester || null,
            }
          : item
      )
    );
  };

  const upgradeItemToOffer = (cartItemId, offerId, tester = null) => {
    const offer = pricingService.getOffer(offerId, pricingRules);
    if (!offer) return;

    setRawItems((current) =>
      current.map((item) => {
        if (item.cartItemId !== cartItemId) return item;
        const requiredQty = Math.max(Number(offer.quantity) || 1, Number(item.quantity) || 1);
        const cleanProductName = item.name.replace(/\s+—\s+.*$/, '');
        return {
          ...item,
          name: `${cleanProductName} — ${offer.title}`,
          offerId: offer.id,
          offerTitle: offer.title,
          sizeId: offer.size || item.sizeId || '30ml',
          quantity: requiredQty,
          selectedTesterId: tester?.id || item.selectedTesterId || null,
          selectedTester: tester || item.selectedTester || null,
        };
      })
    );
  };

  const removeItem = (cartItemId) => {
    setRawItems((current) => current.filter((item) => item.cartItemId !== cartItemId));
  };

  const clearCart = () => {
    setRawItems([]);
  };

  // Authoritative calculation via centralized pricing engine
  const totals = useMemo(
    () => pricingService.calculateCartTotals(rawItems, giftWrapping, null, pricingRules),
    [rawItems, giftWrapping, pricingRules]
  );

  // Merge authoritative computed totals onto each cart item for UI consumption
  const items = useMemo(() => {
    const breakdownMap = new Map(totals.itemizedBreakdown.map((b) => [b.cartItemId, b]));
    return rawItems.map((item) => {
      const computed = breakdownMap.get(item.cartItemId);
      if (!computed) return item;
      return {
        ...item,
        unitPrice: computed.effectiveUnitPrice,
        lineTotal: computed.lineTotal,
        regularTotal: computed.regularTotal,
        lineSavings: computed.lineSavings,
        savings: computed.lineSavings,
        offerValid: computed.offerValid,
        validationMessage: computed.validationMessage,
        sizeLabel: computed.size,
      };
    });
  }, [rawItems, totals]);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const freeShippingThreshold = totals.freeShippingThreshold || 0;
  const amountToFreeShipping = freeShippingThreshold > 0 ? Math.max(0, freeShippingThreshold - totals.subtotal) : 0;

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        addToCart: addItem,
        updateQuantity,
        updateItemTester,
        upgradeItemToOffer,
        removeItem,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        subtotal: totals.subtotal,
        originalSubtotal: totals.originalSubtotal,
        total: totals.total,
        discount: totals.discount,
        savings: totals.savings,
        freeItems: totals.freeItems,
        validationIssues: totals.validationIssues,
        itemCount,
        freeShippingThreshold,
        amountToFreeShipping,
        shippingCost: totals.shippingCost,
        giftWrapping,
        setGiftWrapping,
        giftWrappingFee: totals.giftWrappingFee,
        estimatedTax: 0,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
