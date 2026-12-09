import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, Gift, ArrowRight, ShieldCheck, Tag, AlertCircle } from 'lucide-react';
import { useCart } from '../CartContext';
import { pricingService } from '../../../services/pricingService';
import { usePricingRules } from '../../../hooks/usePricingRules';

export function CartPage() {
  const {
    items,
    updateQuantity,
    updateItemTester,
    upgradeItemToOffer,
    removeItem,
    subtotal,
    originalSubtotal,
    total,
    savings,
    freeItems,
    itemCount,
    shippingCost,
    giftWrapping,
    setGiftWrapping,
  } = useCart();

  const pricingRules = usePricingRules();
  const availableTesters = pricingService.getAvailableTesters(pricingRules);
  const symbol = pricingRules.currency?.symbol || '₹';
  const configuredWrapFee = pricingRules.shipping?.giftWrappingFee ?? 49;
  const comboOffer = pricingService.getOffer('30ml-combo-3', pricingRules);
  const twoPieceOffer = pricingService.getOffer('two-piece-tester', pricingRules);

  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-cream-warm border border-bronze/30 flex items-center justify-center mx-auto text-bronze">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Your Fragrance Vault is Empty</h1>
        <p className="text-xs sm:text-sm text-taupe-dark max-w-md mx-auto leading-relaxed">
          No creations currently reside in your vault. Formulate a bespoke scent in our atelier or explore our seasonal harvests.
        </p>
        <div className="flex flex-wrap justify-center gap-4 pt-2">
          <Link
            to="/products"
            className="px-8 py-3.5 bg-burgundy hover:bg-burgundy-dark text-cream text-xs font-semibold uppercase tracking-widest rounded-xl shadow-luxury transition-all"
          >
            Explore Catalog
          </Link>
          <Link
            to="/custom-perfume"
            className="px-8 py-3.5 bg-white border border-bronze/40 hover:border-bronze text-charcoal text-xs font-semibold uppercase tracking-widest rounded-xl transition-all"
          >
            Bespoke Atelier
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div>
        <span className="text-xs uppercase tracking-widest text-bronze font-semibold">Your Acquisitions</span>
        <h1 className="font-serif text-3xl sm:text-5xl text-charcoal">Fragrance Vault Portfolio</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Cart Items List */}
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => {
            const displayLineTotal = item.lineTotal ?? Math.round(item.unitPrice * item.quantity);
            const offerConfig = item.offerId ? pricingService.getOffer(item.offerId, pricingRules) : null;
            const supportsTester = Boolean(offerConfig?.gift || offerConfig?.testerEligible);
            const canUpgradeToTwoPiece =
              !item.offerId && item.sizeId === '30ml' && item.quantity === 2 && twoPieceOffer?.enabled;
            const canUpgradeToCombo3 =
              !item.offerId && item.sizeId === '30ml' && item.quantity >= 3 && comboOffer?.enabled;

            return (
              <div
                key={item.cartItemId}
                className="p-6 bg-white/80 backdrop-blur-md rounded-2xl border border-bronze/25 shadow-sm flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between"
              >
                <div className="flex items-start gap-5 flex-1">
                  <img
                    src={item.image || '/assets/products-n/Debonair.png'}
                    alt={item.name}
                    className="w-24 h-24 rounded-xl object-cover bg-cream-warm border border-taupe/20 flex-shrink-0"
                  />

                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-bronze bg-bronze/10 px-2 py-0.5 rounded">
                        {item.isCustom ? 'Bespoke Atelier' : item.sizeLabel || item.type?.replace('_', ' ')}
                      </span>
                      {item.offerId && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-burgundy bg-burgundy/10 px-2 py-0.5 rounded border border-burgundy/20">
                          <Tag className="w-3 h-3 text-burgundy" />
                          <span>{item.offerTitle || 'Promotional Offer'}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-charcoal">
                      {item.name}
                    </h3>

                    {item.customData?.engravedLabel && (
                      <p className="text-xs text-taupe-dark italic">
                        Engraved Crest: "{item.customData.engravedLabel}"
                      </p>
                    )}

                    {item.offerValid === false && (
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-1.5">
                        <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>{item.validationMessage}</span>
                      </div>
                    )}

                    {item.lineSavings > 0 && item.offerValid !== false && (
                      <span className="text-xs text-burgundy font-semibold block">
                        Bundle Savings Applied: {symbol}{item.lineSavings}
                      </span>
                    )}

                    {supportsTester && item.offerValid !== false && (
                      <div className="mt-2 p-2.5 rounded-xl bg-cream-warm/80 border border-bronze/30 text-xs text-charcoal space-y-1.5 max-w-sm">
                        <div className="flex items-center gap-1.5 font-semibold text-walnut">
                          <Gift className="w-3.5 h-3.5 text-burgundy flex-shrink-0" />
                          <span>Free 5 ML Tester Selection:</span>
                        </div>
                        <select
                          value={item.selectedTesterId || item.selectedTester?.id || ''}
                          onChange={(e) => {
                            const picked = availableTesters.find((t) => t.id === e.target.value) || null;
                            updateItemTester(item.cartItemId, picked);
                          }}
                          className="w-full py-1.5 px-2.5 rounded-lg border border-bronze/30 bg-white text-xs font-medium text-charcoal focus:ring-burgundy"
                        >
                          <option value="">Choose your complimentary 5 ML tester...</option>
                          {availableTesters.map((t) => (
                            <option key={t.id} value={t.id}>
                              5 ML {t.name} ({t.notes})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Helpful upgrade nudge if customer incremented standard 30ml bottles */}
                    {canUpgradeToCombo3 && (
                      <button
                        type="button"
                        onClick={() => upgradeItemToOffer(item.cartItemId, comboOffer.id)}
                        className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy bg-burgundy/10 hover:bg-burgundy/15 px-3 py-1 rounded-lg border border-burgundy/25 transition-colors"
                      >
                        <Tag className="w-3 h-3" />
                        <span>Apply {comboOffer.title} ({symbol}{comboOffer.price} • Save {symbol}{comboOffer.savings})</span>
                      </button>
                    )}

                    {canUpgradeToTwoPiece && (
                      <button
                        type="button"
                        onClick={() => upgradeItemToOffer(item.cartItemId, twoPieceOffer.id)}
                        className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy bg-burgundy/10 hover:bg-burgundy/15 px-3 py-1 rounded-lg border border-burgundy/25 transition-colors"
                      >
                        <Gift className="w-3 h-3" />
                        <span>Apply {twoPieceOffer.title} ({symbol}{twoPieceOffer.price} + Free 5 ML Tester)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 pt-4 sm:pt-0 border-t sm:border-none border-taupe/15">
                  <div className="flex items-center border border-taupe/30 rounded-xl bg-white px-2 py-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                      className="p-1 hover:text-burgundy"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold text-charcoal">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                      className="p-1 hover:text-burgundy"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    {item.regularTotal > displayLineTotal && (
                      <span className="text-xs text-taupe-dark line-through block">
                        {symbol}{item.regularTotal}
                      </span>
                    )}
                    <span className="font-serif text-xl font-bold text-burgundy block">
                      {symbol}{displayLineTotal}
                    </span>
                    <span className="text-[11px] text-taupe-dark">
                      {item.quantity} {item.quantity === 1 ? 'piece' : 'pieces'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.cartItemId)}
                    className="p-2 text-taupe hover:text-burgundy transition-colors"
                    title="Remove creation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Gift Packaging Toggle */}
          <label className="flex items-start gap-4 p-5 rounded-2xl border border-bronze/35 bg-white/70 shadow-sm cursor-pointer hover:bg-white transition-colors">
            <input
              type="checkbox"
              checked={giftWrapping}
              onChange={(e) => setGiftWrapping(e.target.checked)}
              className="mt-1 text-burgundy rounded border-taupe/40 focus:ring-burgundy"
            />
            <div className="text-xs flex-1">
              <div className="flex items-center justify-between font-semibold text-charcoal">
                <span className="flex items-center gap-1.5 text-bronze-dark text-sm font-serif">
                  <Gift className="w-4 h-4 text-bronze" /> Add Hand-Stamped Burgundy Velvet Box &amp; Wax Crest
                </span>
                <span className="text-burgundy font-bold">+{symbol}{configuredWrapFee}</span>
              </div>
              <p className="text-xs text-taupe-dark mt-1 leading-relaxed">
                Hand-packed in royal burgundy velvet presentation casing, tied with dark bronze grosgrain ribbon and stamped with molten wax.
              </p>
            </div>
          </label>
        </div>

        {/* Right: Investment Summary */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white/85 backdrop-blur-md rounded-2xl border border-bronze/35 p-6 sm:p-8 shadow-luxury space-y-6">
            <h3 className="font-serif text-2xl text-charcoal font-semibold border-b border-taupe/15 pb-4">
              Vault Summary
            </h3>

            {/* Calculations (100% driven by centralized pricingService) */}
            <div className="space-y-2.5 text-xs text-taupe-dark">
              {originalSubtotal > subtotal && (
                <div className="flex justify-between">
                  <span>Standard Catalogue Value</span>
                  <span className="line-through text-taupe-dark">{symbol}{originalSubtotal}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Subtotal ({itemCount} pieces)</span>
                <span className="font-semibold text-charcoal">{symbol}{subtotal}</span>
              </div>

              {savings > 0 && (
                <div className="flex justify-between text-burgundy font-medium">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-burgundy" />
                    Special Offer Savings
                  </span>
                  <span>-{symbol}{savings}</span>
                </div>
              )}

              {freeItems && freeItems.map((fi) => (
                <div key={fi.id} className="flex justify-between text-walnut font-medium">
                  <span className="flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5 text-bronze" />
                    Free {fi.size} Tester ({fi.name})
                  </span>
                  <span className="text-burgundy font-bold uppercase text-[10px]">Free</span>
                </div>
              ))}

              {giftWrapping && (
                <div className="flex justify-between">
                  <span>Velvet Box &amp; Wax Seal</span>
                  <span className="font-semibold text-charcoal">+{symbol}{configuredWrapFee}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>White-Glove Courier</span>
                <span className="font-semibold text-charcoal">
                  {shippingCost === 0 ? 'Complimentary' : `${symbol}${shippingCost}`}
                </span>
              </div>

              <div className="flex justify-between font-serif text-2xl font-bold text-charcoal pt-4 border-t border-taupe/20">
                <span>Total Investment</span>
                <span className="text-burgundy">{symbol}{total}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-4 bg-burgundy hover:bg-burgundy-dark text-cream font-semibold uppercase tracking-widest text-xs rounded-xl shadow-luxury-hover flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
            >
              <span>Proceed to White-Glove Checkout</span>
              <ArrowRight className="w-4 h-4 text-bronze-light" />
            </button>

            <div className="text-center pt-2">
              <span className="text-[11px] text-taupe-dark flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-bronze" />
                Pricing &amp; Offers Verified by Maison Engine
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
