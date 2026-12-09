import React, { useState, useEffect } from 'react';
import {
  Tag,
  Sparkles,
  Check,
  RotateCcw,
  Save,
  Gift,
  ShieldCheck,
  Eye,
  Layers,
  Plus,
  Trash2,
  Star,
  Calendar,
} from 'lucide-react';
import { pricingService } from '../../../services/pricingService';
import { ProductPricingSelector } from '../../../components/shared/ProductPricingSelector';
import { OFFER_TYPES } from '../../../pricing/types';

export function AdminOffersPage() {
  const [rules, setRules] = useState(() => pricingService.getPricingRules());
  const [selectedPreviewOfferId, setSelectedPreviewOfferId] = useState('30ml-combo-3');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [showNewOfferForm, setShowNewOfferForm] = useState(false);
  const [newOfferDraft, setNewOfferDraft] = useState({
    title: 'Weekend Maison Trio',
    type: OFFER_TYPES.BUNDLE,
    size: '30ml',
    price: 999,
    quantity: 3,
    originalPrice: 1197,
    savings: 198,
    badge: 'LIMITED EDITION',
    tagline: 'Curated Weekend Selection',
    description: 'Three 30 ML bottles crafted with complimentary concierge wrap.',
    testerEligible: false,
    featured: true,
    enabled: true,
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    return pricingService.subscribe((updated) => {
      setRules(updated);
    });
  }, []);

  const handleSizePriceChange = (sizeId, newPrice) => {
    const parsedPrice = Math.max(0, Number(newPrice) || 0);
    const updatedSizes = rules.sizes.map((s) =>
      s.id === sizeId ? { ...s, price: parsedPrice } : s
    );

    // Keep bundle originalPrice & savings synced if base 30ml price changes
    const updatedOffers = rules.offers.map((o) => {
      if (o.type === OFFER_TYPES.BUNDLE && (o.size || '30ml') === sizeId) {
        const qty = Number(o.quantity) || 3;
        const orig = parsedPrice * qty;
        return {
          ...o,
          originalPrice: orig,
          savings: Math.max(0, orig - Number(o.price)),
        };
      }
      return o;
    });

    setRules({ ...rules, sizes: updatedSizes, offers: updatedOffers });
  };

  const handleOfferChange = (offerId, field, value) => {
    const updatedOffers = rules.offers.map((o) => {
      if (o.id !== offerId) return o;
      const updated = { ...o, [field]: value };

      if (updated.type === OFFER_TYPES.BUNDLE && (field === 'price' || field === 'quantity' || field === 'size')) {
        const baseSize = rules.sizes.find((s) => s.id === (updated.size || '30ml'));
        const unitPrice = baseSize ? Number(baseSize.price) : 399;
        const originalPrice = unitPrice * (Number(updated.quantity) || 1);
        updated.originalPrice = originalPrice;
        updated.savings = Math.max(0, originalPrice - (Number(updated.price) || 0));
      }

      if (field === 'testerEligible') {
        updated.gift = value
          ? updated.gift || { size: '5 ML', selectable: true, title: 'Free 5 ML Tester' }
          : undefined;
      }

      return updated;
    });
    setRules({ ...rules, offers: updatedOffers });
  };

  const handleToggleOffer = (offerId, key = 'enabled') => {
    const updatedOffers = rules.offers.map((o) =>
      o.id === offerId ? { ...o, [key]: !o[key] } : o
    );
    setRules({ ...rules, offers: updatedOffers });
  };

  const handleCreateOffer = (e) => {
    e.preventDefault();
    const id = `offer_${Date.now()}`;
    const created = {
      id,
      type: newOfferDraft.type,
      size: newOfferDraft.size,
      title: newOfferDraft.title.trim() || 'Special Offer',
      badge: newOfferDraft.badge.trim() || 'SPECIAL OFFER',
      price: Number(newOfferDraft.price) || 0,
      quantity: Math.max(1, Number(newOfferDraft.quantity) || 1),
      originalPrice: Number(newOfferDraft.originalPrice) || null,
      savings: Math.max(0, Number(newOfferDraft.savings) || 0),
      enabled: newOfferDraft.enabled,
      featured: newOfferDraft.featured,
      startDate: newOfferDraft.startDate,
      endDate: newOfferDraft.endDate,
      tagline: newOfferDraft.tagline,
      description: newOfferDraft.description,
      testerEligible: Boolean(newOfferDraft.testerEligible),
      gift: newOfferDraft.testerEligible
        ? { size: '5 ML', selectable: true, title: 'Free 5 ML Tester' }
        : undefined,
      isCustomAdminOffer: true,
    };

    setRules({
      ...rules,
      offers: [...rules.offers, created],
    });
    setSelectedPreviewOfferId(id);
    setShowNewOfferForm(false);
  };

  const handleDeleteOffer = (offerId) => {
    setRules({
      ...rules,
      offers: rules.offers.filter((o) => o.id !== offerId),
    });
  };

  const handleToggleTester = (testerId) => {
    const updatedTesters = rules.availableTesters.map((t) =>
      t.id === testerId ? { ...t, inStock: !(t.inStock !== false) } : t
    );
    setRules({ ...rules, availableTesters: updatedTesters });
  };

  const handleSave = () => {
    pricingService.savePricingRules(rules);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleReset = () => {
    if (window.confirm('Reset all pricing and promotional offers to official Maison defaults?')) {
      const defaults = pricingService.resetPricingRules();
      setRules(defaults);
      setResetSuccess(true);
      setTimeout(() => setResetSuccess(false), 3000);
    }
  };

  const previewProduct = {
    id: 'debonair',
    name: 'Debonair',
    slug: 'debonair',
    type: 'PERFUME',
    image: '/assets/products-n/Debonair.png',
  };

  const inspectedOffer =
    rules.offers?.find((o) => o.id === selectedPreviewOfferId) || rules.offers?.[0] || null;
  const symbol = rules.currency?.symbol || '₹';

  return (
    <div className="space-y-8 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-taupe/20">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-bronze font-bold">
            <Tag className="w-4 h-4 text-burgundy" />
            <span>Maison Revenue Management</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal font-semibold mt-1">
            Pricing &amp; Promotional Offers Engine
          </h1>
          <p className="text-xs sm:text-sm text-taupe-dark mt-1">
            Configure base 30 ML &amp; 50 ML pricing, bespoke bundles, Buy 2 deals, schedules, and 5 ML tester availability with live customer preview.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl border border-taupe/30 hover:border-burgundy text-charcoal hover:text-burgundy text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 bg-white shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy-dark text-cream text-xs font-semibold uppercase tracking-widest transition-all shadow-luxury flex items-center gap-2"
          >
            <Save className="w-4 h-4 text-bronze-light" />
            <span>Save &amp; Publish Rules</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {savedSuccess && (
        <div className="p-4 rounded-xl bg-cream-warm border border-bronze text-walnut text-xs flex items-center justify-between shadow-xs">
          <span className="flex items-center gap-2 font-semibold">
            <Check className="w-4 h-4 text-burgundy" />
            Pricing rules and promotional offers published across Storefront, Cart, Checkout &amp; Payment verification.
          </span>
          <span className="text-[10px] uppercase tracking-wider text-burgundy font-bold">Live</span>
        </div>
      )}

      {resetSuccess && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-2 shadow-xs font-semibold">
          <RotateCcw className="w-4 h-4 text-amber-700" />
          Restored official Maison pricing rules and default offers.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Rule Configuration (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Base Flacon Sizes */}
          <div className="p-6 rounded-2xl bg-white border border-bronze/30 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-taupe/15 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-burgundy" />
                <h3 className="font-serif text-lg font-semibold text-charcoal">
                  Standard Flacon Base Prices
                </h3>
              </div>
              <span className="text-[10px] uppercase font-bold text-bronze bg-bronze/10 px-2 py-0.5 rounded">
                Global Baseline
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {rules.sizes?.map((size) => (
                <div
                  key={size.id}
                  className="p-4 rounded-xl border border-taupe/20 bg-cream/30 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-base font-bold text-charcoal">
                      {size.size}
                    </span>
                    <span className="text-[10px] text-taupe-dark uppercase font-semibold">
                      {size.subtitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-serif font-bold text-burgundy">{symbol}</span>
                    <input
                      type="number"
                      min="0"
                      value={size.price}
                      onChange={(e) => handleSizePriceChange(size.id, e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-taupe/30 bg-white font-mono text-sm font-semibold text-charcoal focus:ring-burgundy"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Promotional Offers Management */}
          <div className="p-6 rounded-2xl bg-white border border-bronze/30 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-taupe/15 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-bronze" />
                <h3 className="font-serif text-lg font-semibold text-charcoal">
                  Promotional Offers &amp; Bundles
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewOfferForm(!showNewOfferForm)}
                className="px-3 py-1.5 rounded-lg bg-burgundy text-cream text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 hover:bg-burgundy-dark transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showNewOfferForm ? 'Close Form' : 'Add Offer'}</span>
              </button>
            </div>

            {/* Add New Offer Drawer */}
            {showNewOfferForm && (
              <form
                onSubmit={handleCreateOffer}
                className="p-4 rounded-xl bg-cream-warm/80 border border-bronze/40 space-y-3 text-xs"
              >
                <h4 className="font-serif text-base font-bold text-charcoal">Create New Offer</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase text-taupe-dark font-medium mb-1">Offer Title *</label>
                    <input
                      type="text"
                      required
                      value={newOfferDraft.title}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, title: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-taupe/30 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-taupe-dark font-medium mb-1">Offer Type</label>
                    <select
                      value={newOfferDraft.type}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, type: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-taupe/30 bg-white"
                    >
                      <option value={OFFER_TYPES.BUNDLE}>Bundle</option>
                      <option value={OFFER_TYPES.BUY_X}>Buy X (Per Bottle)</option>
                      <option value={OFFER_TYPES.GIFT}>Gift + Tester</option>
                      <option value={OFFER_TYPES.SINGLE}>Single Promo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-taupe-dark font-medium mb-1">Bottle Size</label>
                    <select
                      value={newOfferDraft.size}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, size: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-taupe/30 bg-white"
                    >
                      <option value="30ml">30 ML</option>
                      <option value="50ml">50 ML</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase text-taupe-dark font-medium mb-1">Price ({symbol})</label>
                    <input
                      type="number"
                      required
                      value={newOfferDraft.price}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, price: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-taupe/30 bg-white font-mono font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-taupe-dark font-medium mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={newOfferDraft.quantity}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, quantity: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-taupe/30 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-taupe-dark font-medium mb-1">Savings ({symbol})</label>
                    <input
                      type="number"
                      min="0"
                      value={newOfferDraft.savings}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, savings: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-taupe/30 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-taupe-dark font-medium mb-1">Badge Label</label>
                    <input
                      type="text"
                      value={newOfferDraft.badge}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, badge: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-taupe/30 bg-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newOfferDraft.testerEligible}
                      onChange={(e) => setNewOfferDraft({ ...newOfferDraft, testerEligible: e.target.checked })}
                      className="rounded text-burgundy focus:ring-burgundy"
                    />
                    <span className="font-medium text-charcoal">Include Free 5 ML Tester Selection</span>
                  </label>

                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-burgundy text-cream rounded-lg text-[11px] font-bold uppercase tracking-wider hover:bg-burgundy-dark"
                  >
                    Create Offer
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {rules.offers?.map((offer) => (
                <div
                  key={offer.id}
                  onClick={() => setSelectedPreviewOfferId(offer.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    selectedPreviewOfferId === offer.id
                      ? 'border-burgundy ring-1 ring-burgundy/30 bg-cream-light/50 shadow-sm'
                      : offer.enabled
                      ? 'border-bronze/35 bg-white hover:border-bronze'
                      : 'border-taupe/20 bg-gray-50 opacity-65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          value={offer.title}
                          onChange={(e) => handleOfferChange(offer.id, 'title', e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          className="font-serif text-base font-bold text-charcoal bg-transparent border-b border-transparent hover:border-bronze/40 focus:border-burgundy focus:outline-none px-0.5 py-0"
                        />
                        <input
                          type="text"
                          value={offer.badge || ''}
                          onChange={(e) => handleOfferChange(offer.id, 'badge', e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[10px] uppercase tracking-wider font-bold text-burgundy bg-burgundy/10 px-2 py-0.5 rounded border border-burgundy/20 w-36"
                        />
                      </div>
                      <p className="text-[11px] text-taupe-dark">{offer.description}</p>
                    </div>

                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleToggleOffer(offer.id, 'featured')}
                        title="Mark Featured"
                        className={`p-1.5 rounded-lg border transition-colors ${
                          offer.featured
                            ? 'bg-bronze/20 border-bronze text-bronze-dark'
                            : 'bg-white border-taupe/25 text-taupe-dark'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${offer.featured ? 'fill-bronze' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleOffer(offer.id, 'enabled')}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
                          offer.enabled
                            ? 'bg-burgundy text-cream'
                            : 'bg-taupe/25 text-taupe-dark'
                        }`}
                      >
                        {offer.enabled ? 'Enabled' : 'Disabled'}
                      </button>

                      {offer.isCustomAdminOffer && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOffer(offer.id)}
                          className="p-1.5 text-taupe hover:text-rose-700"
                          title="Delete custom offer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Detailed Offer Inputs */}
                  <div
                    className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-taupe/15 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-taupe-dark font-medium mb-1">
                        {offer.type === OFFER_TYPES.BUY_X ? `Price / Bottle (${symbol})` : `Selling Price (${symbol})`}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={offer.price}
                        onChange={(e) => handleOfferChange(offer.id, 'price', Number(e.target.value) || 0)}
                        className="w-full px-2.5 py-1 rounded border border-taupe/30 bg-white font-mono text-xs font-semibold text-charcoal"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-taupe-dark font-medium mb-1">
                        Req. Quantity
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={offer.quantity || 1}
                        onChange={(e) => handleOfferChange(offer.id, 'quantity', Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-2.5 py-1 rounded border border-taupe/30 bg-white font-mono text-xs font-semibold text-charcoal"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-taupe-dark font-medium mb-1">
                        Savings ({symbol})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={offer.savings || 0}
                        onChange={(e) => handleOfferChange(offer.id, 'savings', Number(e.target.value) || 0)}
                        className="w-full px-2.5 py-1 rounded border border-taupe/30 bg-white font-mono text-xs font-semibold text-burgundy"
                      />
                    </div>

                    <div className="flex flex-col justify-end">
                      <label className="flex items-center gap-1.5 cursor-pointer py-1">
                        <input
                          type="checkbox"
                          checked={Boolean(offer.gift || offer.testerEligible)}
                          onChange={(e) => handleOfferChange(offer.id, 'testerEligible', e.target.checked)}
                          className="rounded text-burgundy focus:ring-burgundy"
                        />
                        <span className="text-[11px] font-medium text-charcoal">+ Free 5 ML Tester</span>
                      </label>
                    </div>
                  </div>

                  {/* Schedule Window */}
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-2.5 border-t border-taupe/10 text-[11px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-bronze flex-shrink-0" />
                      <span className="text-taupe-dark">Starts:</span>
                      <input
                        type="date"
                        value={offer.startDate || ''}
                        onChange={(e) => handleOfferChange(offer.id, 'startDate', e.target.value)}
                        className="px-2 py-0.5 rounded border border-taupe/25 bg-white text-[11px]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-bronze flex-shrink-0" />
                      <span className="text-taupe-dark">Ends:</span>
                      <input
                        type="date"
                        value={offer.endDate || ''}
                        onChange={(e) => handleOfferChange(offer.id, 'endDate', e.target.value)}
                        className="px-2 py-0.5 rounded border border-taupe/25 bg-white text-[11px]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Complimentary 5ml Testers Selection */}
          <div className="p-6 rounded-2xl bg-white border border-bronze/30 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-taupe/15 pb-3">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-burgundy" />
                <h3 className="font-serif text-lg font-semibold text-charcoal">
                  5 ML Complimentary Tester Availability
                </h3>
              </div>
              <span className="text-[10px] uppercase font-bold text-burgundy bg-burgundy/10 px-2 py-0.5 rounded">
                Eligible for Tester Gifts
              </span>
            </div>

            <p className="text-xs text-taupe-dark">
              Toggle which fragrances customers can pick as their complimentary 5 ML tester when purchasing eligible offers.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {rules.availableTesters?.map((tester) => {
                const isAvailable = tester.inStock !== false;
                return (
                  <button
                    key={tester.id}
                    type="button"
                    onClick={() => handleToggleTester(tester.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      isAvailable
                        ? 'border-bronze/40 bg-cream-warm/70 text-charcoal'
                        : 'border-taupe/20 bg-gray-50 text-taupe-dark opacity-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-xs font-bold truncate">{tester.name}</span>
                      {isAvailable ? (
                        <Check className="w-3.5 h-3.5 text-burgundy" />
                      ) : (
                        <span className="text-[9px] uppercase font-bold text-rose-600">Off</span>
                      )}
                    </div>
                    <span className="text-[10px] text-taupe-dark block truncate mt-0.5">
                      {tester.identity || tester.notes}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Customer Offer Preview (#44) */}
        <div className="lg:col-span-5 sticky top-24 space-y-5">
          {/* Inspected Offer Card Diff Preview */}
          {inspectedOffer && (
            <div className="p-5 rounded-2xl bg-white border border-bronze/40 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-taupe/15 pb-2.5">
                <span className="text-[10px] uppercase tracking-widest font-bold text-bronze-dark">
                  Selected Offer Preview
                </span>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                    inspectedOffer.enabled ? 'bg-burgundy text-cream' : 'bg-taupe/30 text-charcoal'
                  }`}
                >
                  {inspectedOffer.enabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-cream border border-bronze/35 text-center space-y-1.5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-walnut font-bold block">
                  {inspectedOffer.tagline || inspectedOffer.badge}
                </span>
                <h4 className="font-serif text-2xl font-bold text-charcoal">
                  {inspectedOffer.title}
                </h4>
                <div className="font-serif text-3xl font-bold text-bronze-dark">
                  {symbol}{inspectedOffer.price}
                  {inspectedOffer.type === OFFER_TYPES.BUY_X && (
                    <span className="text-xs uppercase text-walnut ml-1 font-sans font-bold">each</span>
                  )}
                </div>
                {inspectedOffer.savings > 0 && (
                  <span className="inline-block text-xs font-bold text-burgundy">
                    Save {symbol}{inspectedOffer.savings}
                  </span>
                )}
                {(inspectedOffer.gift || inspectedOffer.testerEligible) && (
                  <span className="block text-xs font-semibold text-burgundy">
                    + Free 5 ML Tester · Choose your tester
                  </span>
                )}
                <div className="pt-2">
                  <span className="inline-block px-5 py-2 rounded-lg bg-burgundy text-cream text-[10px] font-bold uppercase tracking-widest">
                    Add Combo / Offer
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Complete Interactive Component Preview */}
          <div className="p-5 rounded-2xl bg-cream-warm border border-bronze/40 shadow-luxury space-y-4">
            <div className="flex items-center justify-between border-b border-bronze/25 pb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-burgundy" />
                <h3 className="font-serif text-base font-bold text-charcoal">
                  Live Storefront Interactive Preview
                </h3>
              </div>
              <span className="text-[9px] uppercase tracking-wider font-bold text-burgundy bg-burgundy/10 px-2 py-0.5 rounded-full">
                Live Unsaved Draft
              </span>
            </div>

            <p className="text-[11px] text-taupe-dark leading-relaxed">
              Updates instantly as you edit sizes, offers, and tester stock on the left—matching the exact customer experience.
            </p>

            <div className="pt-1">
              <ProductPricingSelector
                product={previewProduct}
                rulesOverride={rules}
                previewMode={true}
              />
            </div>

            <div className="pt-3 border-t border-bronze/20 text-[11px] text-taupe-dark flex items-center justify-between">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-bronze-dark" />
                Validation Engine Synced
              </span>
              <span>{rules.availableTesters?.filter((t) => t.inStock !== false).length || 0} Testers Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
