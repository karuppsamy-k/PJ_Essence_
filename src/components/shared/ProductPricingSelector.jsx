import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles, Gift, ShoppingBag, ShieldCheck } from 'lucide-react';
import { pricingService } from '../../services/pricingService';
import { useCart } from '../../features/cart/CartContext';
import { usePricingRules } from '../../hooks/usePricingRules';
import { OFFER_TYPES } from '../../pricing/types';

export function ProductPricingSelector({
  product,
  onAdded,
  rulesOverride = null,
  previewMode = false,
  compact = false,
  className = '',
}) {
  const { addItem } = useCart();
  const activeRules = usePricingRules(rulesOverride);

  const productPricing = useMemo(
    () => pricingService.getProductPricing(product, activeRules),
    [product, activeRules]
  );

  const sizes = productPricing.sizes || [];
  const offers = productPricing.offers || [];
  const availableTesters = productPricing.availableTesters || [];

  // Unified selection: { kind: 'size' | 'offer', id: string }
  const [selection, setSelection] = useState({ kind: 'size', id: sizes[0]?.id || '30ml' });
  const [selectedTesterId, setSelectedTesterId] = useState('');
  const [addedAnimation, setAddedAnimation] = useState(false);

  const selectedSize =
    selection.kind === 'size'
      ? sizes.find((s) => s.id === selection.id) || sizes[0]
      : null;

  const selectedOffer =
    selection.kind === 'offer'
      ? offers.find((o) => o.id === selection.id) || offers[0]
      : null;

  const currentTester = availableTesters.find((t) => t.id === selectedTesterId) || null;
  const isGiftOfferSelected = Boolean(
    selectedOffer && (selectedOffer.gift || selectedOffer.testerEligible) && productPricing.testerEligible
  );

  const formatRupees = (val) => {
    const symbol = activeRules.currency?.symbol || '₹';
    return `${symbol}${(Number(val) || 0).toLocaleString('en-IN')}`;
  };

  // Compute display total & CTA label dynamically from pricing config
  const ctaDetails = useMemo(() => {
    if (selectedOffer) {
      const qty = Math.max(1, Number(selectedOffer.quantity) || 1);
      const total =
        selectedOffer.type === OFFER_TYPES.BUY_X
          ? Number(selectedOffer.price) * qty
          : Number(selectedOffer.price);

      const actionLabel =
        selectedOffer.type === OFFER_TYPES.BUNDLE
          ? `Add Combo (${selectedOffer.title}) • ${formatRupees(total)}`
          : selectedOffer.type === OFFER_TYPES.BUY_X
          ? `Acquire ${qty} Bottles • ${formatRupees(total)}`
          : `Acquire ${selectedOffer.title} + Free ${selectedOffer.gift?.size || '5 ML'} Tester • ${formatRupees(total)}`;

      return { total, actionLabel };
    }

    const sizeObj = selectedSize || sizes[0];
    return {
      total: sizeObj ? Number(sizeObj.price) : 0,
      actionLabel: sizeObj ? `Acquire ${sizeObj.size} • ${formatRupees(sizeObj.price)}` : 'Acquire Flacon',
    };
  }, [selectedOffer, selectedSize, sizes, activeRules]);

  const handleAcquire = () => {
    if (!product) return;

    if (previewMode) {
      setAddedAnimation(true);
      setTimeout(() => setAddedAnimation(false), 1800);
      return;
    }

    if (selectedOffer) {
      const qty = Math.max(1, Number(selectedOffer.quantity) || 1);
      const hasGift = Boolean(selectedOffer.gift || selectedOffer.testerEligible);

      addItem(
        {
          id: product.id,
          productId: product.id,
          name: `${product.name} — ${selectedOffer.title}`,
          slug: product.slug || product.id,
          type: product.type || 'PERFUME',
          sizeId: selectedOffer.size || '30ml',
          price: Number(selectedOffer.price),
          images: product.images || [product.image],
          offerId: selectedOffer.id,
          offerTitle: selectedOffer.title,
          selectedTesterId: hasGift && currentTester ? currentTester.id : null,
          selectedTester: hasGift && currentTester ? currentTester : null,
          attributes: {
            size: selectedOffer.size === '50ml' ? '50 ML' : '30 ML',
            offerBadge: selectedOffer.badge,
            isBundle: true,
            bundleQuantity: qty,
            freeGift:
              hasGift && currentTester
                ? `${selectedOffer.gift?.size || '5 ML'} Tester (${currentTester.name})`
                : hasGift
                ? `${selectedOffer.gift?.size || '5 ML'} Tester (Selectable in Vault)`
                : null,
          },
        },
        qty,
        null
      );
    } else if (selectedSize) {
      addItem(
        {
          id: product.id,
          productId: product.id,
          name: product.name,
          slug: product.slug || product.id,
          type: product.type || 'PERFUME',
          sizeId: selectedSize.id,
          price: Number(selectedSize.price),
          images: product.images || [product.image],
          attributes: {
            size: selectedSize.size,
            volume: selectedSize.size,
          },
        },
        1,
        null
      );
    }

    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 2200);
    if (onAdded) onAdded();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* ROW 1: SIGNATURE SIZES (30 ML & 50 ML) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] uppercase tracking-[0.22em] text-walnut font-bold">
            Select Flacon Format
          </span>
          <span className="text-[10px] uppercase tracking-wider text-taupe-dark">
            Extrait de Parfum
          </span>
        </div>

        <div className={`grid grid-cols-2 gap-3 ${compact ? 'gap-2.5' : 'gap-3.5'}`}>
          {sizes.map((s) => {
            const isSelected = selection.kind === 'size' && selection.id === s.id;
            const buy2Hint =
              s.id === '50ml' ? offers.find((o) => o.id === '50ml-buy-2') : null;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelection({ kind: 'size', id: s.id })}
                className={`relative p-4 rounded-2xl border text-center transition-all flex flex-col items-center justify-center ${
                  isSelected
                    ? 'bg-cream-light border-burgundy ring-1 ring-burgundy shadow-luxury'
                    : 'bg-cream/60 border-bronze/30 hover:border-bronze hover:bg-cream-light'
                }`}
              >
                <span className="font-serif text-lg sm:text-xl font-semibold text-walnut tracking-wider">
                  {s.size}
                </span>

                <span className="font-serif text-2xl sm:text-3xl font-bold text-bronze-dark mt-1">
                  {formatRupees(s.price)}
                </span>

                <div className="w-12 h-[1px] bg-bronze/40 my-2" />

                <span className="text-[10px] uppercase tracking-[0.18em] text-taupe-dark font-semibold">
                  {s.subtitle || 'Signature Size'}
                </span>

                {buy2Hint && (
                  <span className="mt-1.5 text-[9px] uppercase tracking-widest font-bold text-burgundy bg-burgundy/10 px-2 py-0.5 rounded border border-burgundy/20">
                    {buy2Hint.title} · {buy2Hint.badge}
                  </span>
                )}

                {isSelected && (
                  <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-burgundy text-cream flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ROW 2: BESPOKE COMBINATIONS & SPECIAL OFFERS */}
      {offers.length > 0 && (
        <div className="pt-2 border-t border-bronze/25 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.22em] text-walnut font-bold flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-bronze" />
              <span>Atelier Special Offers</span>
            </span>
            <span className="text-[10px] text-taupe-dark uppercase tracking-wider">
              Select for Best Value
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {offers.map((offer) => {
              const isSelected = selection.kind === 'offer' && selection.id === offer.id;
              const isBuyX = offer.type === OFFER_TYPES.BUY_X;
              const isBundle = offer.type === OFFER_TYPES.BUNDLE;
              const isGift = Boolean(offer.gift || offer.testerEligible);

              // Calculate dynamic savings based on current size price if bundle
              const matchedBaseSize = sizes.find((s) => s.id === (offer.size || '30ml')) || sizes[0];
              const computedOriginal = isBundle && matchedBaseSize && offer.quantity
                ? matchedBaseSize.price * Number(offer.quantity)
                : offer.originalPrice;
              const computedSavings =
                offer.savings !== undefined && Number(offer.savings) > 0
                  ? isBundle && computedOriginal
                    ? Math.max(0, computedOriginal - Number(offer.price))
                    : Number(offer.savings)
                  : isBundle && computedOriginal
                  ? Math.max(0, computedOriginal - Number(offer.price))
                  : 0;

              return (
                <button
                  key={offer.id}
                  type="button"
                  onClick={() => setSelection({ kind: 'offer', id: offer.id })}
                  className={`p-3.5 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                    isSelected
                      ? 'bg-cream-light border-burgundy ring-1 ring-burgundy shadow-luxury'
                      : 'bg-cream/60 border-bronze/30 hover:border-bronze hover:bg-cream-light'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[9px] uppercase tracking-[0.16em] font-bold text-burgundy bg-burgundy/10 px-2 py-0.5 rounded border border-burgundy/20">
                        {offer.tagline || offer.badge || 'Special Offer'}
                      </span>
                      {offer.featured && (
                        <span className="text-[8px] uppercase tracking-widest text-bronze-dark font-bold">
                          Featured
                        </span>
                      )}
                    </div>

                    <h4 className="font-serif text-base font-bold text-walnut leading-tight">
                      {offer.title}
                    </h4>

                    <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-serif text-xl font-bold text-bronze-dark">
                        {formatRupees(offer.price)}
                      </span>
                      {isBuyX && (
                        <span className="text-[10px] uppercase tracking-wider text-walnut font-bold">
                          EACH
                        </span>
                      )}
                      {isBundle && computedOriginal > Number(offer.price) && (
                        <span className="text-[11px] text-taupe-dark line-through">
                          {formatRupees(computedOriginal)}
                        </span>
                      )}
                    </div>

                    {computedSavings > 0 && (
                      <span className="inline-block mt-1 text-[10px] uppercase tracking-wider font-bold text-burgundy">
                        Save {formatRupees(computedSavings)}
                      </span>
                    )}

                    {isBuyX && (
                      <p className="text-[10px] text-taupe-dark mt-1 leading-snug">
                        {offer.size?.toUpperCase() || '50 ML'} · {offer.badge || 'SPECIAL OFFER'} ({formatRupees(Number(offer.price) * (Number(offer.quantity) || 2))} total for {offer.quantity || 2})
                      </p>
                    )}

                    {isGift && (
                      <p className="text-[10px] text-burgundy font-semibold mt-1 flex items-center gap-1">
                        <Gift className="w-3 h-3 text-bronze" />
                        <span>{offer.badge || `+ FREE ${offer.gift?.size || '5 ML'} TESTER`}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-bronze/20 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-walnut">
                    <span>{isSelected ? 'Selected' : 'Choose Offer'}</span>
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-burgundy text-cream flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ROW 3: OPTIONAL 5 ML TESTER SELECTION INTERFACE (#40) */}
      <AnimatePresence>
        {isGiftOfferSelected && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 rounded-2xl bg-cream-light border border-bronze/35 shadow-sm space-y-2.5 overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-burgundy" />
                <span className="text-xs uppercase tracking-wider font-bold text-walnut">
                  + Free {selectedOffer?.gift?.size || '5 ML'} Tester · Choose Your Tester
                </span>
              </div>
              <span className="text-[10px] uppercase font-bold text-bronze-dark bg-bronze/15 px-2 py-0.5 rounded border border-bronze/25">
                Complimentary
              </span>
            </div>

            <p className="text-[11px] text-taupe-dark leading-relaxed">
              Select a complimentary {selectedOffer?.gift?.size || '5 ML'} scent from the maison, or leave unselected to choose later in your bag:
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {availableTesters.map((t) => {
                const isPicked = selectedTesterId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTesterId(isPicked ? '' : t.id)}
                    className={`p-2 rounded-xl text-left border transition-all flex flex-col justify-between ${
                      isPicked
                        ? 'bg-cream-warm border-burgundy ring-1 ring-burgundy shadow-sm'
                        : 'bg-white/80 border-bronze/20 hover:border-bronze hover:bg-cream'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-serif text-xs font-bold text-charcoal">{t.name}</span>
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          isPicked ? 'bg-burgundy border-burgundy text-cream' : 'border-taupe'
                        }`}
                      >
                        {isPicked && <Check className="w-2.5 h-2.5" />}
                      </span>
                    </div>
                    <span className="text-[9px] text-taupe-dark truncate block">{t.notes}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-1 flex items-center justify-between text-[11px] text-walnut font-medium">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-bronze" />
                {currentTester ? (
                  <span>
                    Selected Tester: <strong className="text-burgundy">{selectedOffer?.gift?.size || '5 ML'} {currentTester.name}</strong>
                  </span>
                ) : (
                  <span className="text-taupe-dark italic">No specific tester picked yet (optional)</span>
                )}
              </span>
              {currentTester && (
                <button
                  type="button"
                  onClick={() => setSelectedTesterId('')}
                  className="text-[10px] uppercase tracking-wider text-taupe-dark hover:text-burgundy underline"
                >
                  Clear
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PRIMARY ACTION BUTTON */}
      <button
        type="button"
        onClick={handleAcquire}
        className="w-full py-3.5 sm:py-4 bg-burgundy hover:bg-burgundy-dark text-cream font-semibold uppercase tracking-widest text-xs rounded-xl shadow-luxury-hover flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-0.5 active:translate-y-0 group"
      >
        {addedAnimation ? (
          <>
            <Check className="w-4 h-4 text-bronze-light" />
            <span>{previewMode ? 'Preview Add Confirmed' : 'Added to Fragrance Vault'}</span>
          </>
        ) : (
          <>
            <ShoppingBag className="w-4 h-4 text-bronze-light group-hover:scale-110 transition-transform" />
            <span>{ctaDetails.actionLabel}</span>
          </>
        )}
      </button>

      {/* ASSURANCE NOTE */}
      <div className="flex items-center justify-center gap-3 text-[11px] text-taupe-dark pt-0.5">
        <span className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-bronze-dark" />
          <span>{productPricing.shipping?.announcementText || 'Complimentary White-Glove Shipping'}</span>
        </span>
        <span>•</span>
        <span>Extrait Concentration</span>
      </div>
    </div>
  );
}
