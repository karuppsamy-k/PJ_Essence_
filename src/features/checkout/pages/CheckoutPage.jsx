import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Lock, CreditCard, Check, ArrowRight, Truck, Sparkles, AlertCircle, Tag, Gift, MessageCircle } from 'lucide-react';
import { useCart } from '../../cart/CartContext';
import { useAuth } from '../../auth/AuthContext';
import { orderService } from '../../../services/orderService';
import { pricingService } from '../../../services/pricingService';
import { usePricingRules } from '../../../hooks/usePricingRules';

export function CheckoutPage() {
  const {
    items,
    subtotal,
    originalSubtotal,
    total,
    savings,
    freeItems,
    giftWrapping,
    giftWrappingFee,
    shippingCost,
    validationIssues,
    updateItemTester,
    clearCart,
  } = useCart();
  const pricingRules = usePricingRules();
  const availableTesters = pricingService.getAvailableTesters(pricingRules);
  const symbol = pricingRules.currency?.symbol || '₹';
  const { user } = useAuth();
  const navigate = useNavigate();

  // Form State
  const [formData, setFormData] = useState({
    fullName: user && !user.isGuest ? user.name : 'Lady Genevieve Vance',
    email: user && !user.isGuest ? user.email : 'genevieve.vance@estate.com',
    street: '740 Park Avenue, Apt 14B',
    city: 'New York',
    state: 'NY',
    zip: '10021',
    country: 'United States',
    phone: '+1 (212) 555-0198',
  });

  const [shippingMethod, setShippingMethod] = useState('ground');
  const [step, setStep] = useState(1); // 1: Shipping, 2: Payment, 3: Processing, 4: Confirmed
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  if (items.length === 0 && step !== 4) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-3xl text-charcoal">No Creations to Check Out</h2>
        <p className="text-xs text-taupe-dark">Your fragrance vault is empty. Please add creations before proceeding.</p>
        <Link to="/products" className="inline-block px-6 py-2.5 bg-burgundy text-cream text-xs font-semibold uppercase tracking-widest rounded-lg">
          Browse Creations
        </Link>
      </div>
    );
  }

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCreateOrderAndPay = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. Initialize Order in PENDING_PAYMENT state via service layer
      const { order, paymentSession } = await orderService.createOrder({
        items,
        shippingAddress: {
          fullName: formData.fullName,
          street: formData.street,
          city: formData.city,
          state: formData.state,
          zip: formData.zip,
          country: formData.country,
          phone: formData.phone,
        },
        giftWrapping,
        customerEmail: formData.email,
        customerName: formData.fullName,
        customerPhone: formData.phone,
        userId: user ? user.id : null,
      });

      // 2. Execute authoritative serverless payment verification
      // (Never trust client-side; order transitions to PAID only via verified server proof)
      const confirmedOrder = await orderService.confirmPayment(order.id, paymentSession.sessionId);

      setCreatedOrder(confirmedOrder);
      clearCart();
      setStep(4);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Payment verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Checkout Stepper Bar */}
      <div className="flex items-center justify-center space-x-8 text-xs uppercase tracking-widest font-semibold text-taupe-dark border-b border-taupe/20 pb-6">
        <div className={`flex items-center gap-2 ${step >= 1 ? 'text-burgundy' : ''}`}>
          <span className="w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-bold">1</span>
          <span>Delivery Details</span>
        </div>
        <span className="text-taupe/30">———</span>
        <div className={`flex items-center gap-2 ${step >= 2 ? 'text-burgundy' : ''}`}>
          <span className="w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-bold">2</span>
          <span>Payment Authorization</span>
        </div>
        <span className="text-taupe/30">———</span>
        <div className={`flex items-center gap-2 ${step === 4 ? 'text-burgundy' : ''}`}>
          <span className="w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-bold">3</span>
          <span>Confirmation</span>
        </div>
      </div>

      {step === 4 ? (
        /* ORDER CONFIRMATION SCREEN */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl mx-auto text-center bg-white/90 rounded-3xl border border-bronze/40 p-8 sm:p-14 shadow-2xl space-y-6"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 flex items-center justify-center mx-auto">
            <Check className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-widest text-bronze font-semibold">
              Payment Verified • Order #{createdOrder?.id}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">
              Your Fragrance Commission is Confirmed
            </h1>
            <p className="text-xs sm:text-sm text-taupe-dark max-w-md mx-auto leading-relaxed">
              We have transmitted your recipe to our Grasse atelier. Your order has commenced its official state machine progression.
            </p>
          </div>

          {/* Verified Breakdown & State Machine Receipt */}
          <div className="p-5 rounded-2xl bg-cream-warm/80 border border-bronze/30 text-left text-xs space-y-2.5 max-w-md mx-auto">
            <div className="flex justify-between gap-6 border-b border-bronze/20 pb-2">
              <span className="text-taupe-dark uppercase tracking-wider">Authoritative Status:</span>
              <span className="font-bold text-burgundy uppercase tracking-wider">{createdOrder?.orderStatus}</span>
            </div>

            {createdOrder?.items?.map((ordItem, idx) => (
              <div key={idx} className="flex justify-between gap-4 text-[11px]">
                <span className="text-charcoal font-medium">
                  {ordItem.productName} ({ordItem.size || '30 ML'}) × {ordItem.quantity}
                  {ordItem.offerTitle && (
                    <span className="ml-1.5 text-[9px] uppercase font-bold text-burgundy bg-burgundy/10 px-1.5 py-0.5 rounded">
                      {ordItem.offerTitle}
                    </span>
                  )}
                </span>
                <span className="font-semibold text-charcoal">{symbol}{ordItem.lineTotal}</span>
              </div>
            ))}

            {createdOrder?.freeItems?.map((fi, idx) => (
              <div key={idx} className="flex justify-between gap-4 text-[11px] text-walnut font-medium">
                <span className="flex items-center gap-1">
                  <Gift className="w-3 h-3 text-bronze" />
                  FREE TESTER · {fi.size} {fi.name}
                </span>
                <span className="uppercase font-bold text-burgundy">Free</span>
              </div>
            ))}

            <div className="border-t border-bronze/20 pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-taupe-dark">Subtotal:</span>
                <span className="font-semibold text-charcoal">{symbol}{createdOrder?.subtotal}</span>
              </div>
              {createdOrder?.savings > 0 && (
                <div className="flex justify-between text-burgundy font-medium">
                  <span>Discount / Offer Savings:</span>
                  <span>-{symbol}{createdOrder?.savings}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 font-serif text-base font-bold text-charcoal">
                <span>Total Verified Investment:</span>
                <span className="text-burgundy">{symbol}{createdOrder?.total}</span>
              </div>
            </div>

            {createdOrder?.whatsappDispatch?.delivered && (
              <div className="pt-2 border-t border-bronze/20 flex items-center gap-2 text-[11px] text-emerald-800 font-medium">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
                <span>Atelier order alert dispatched live via OpenWA WhatsApp.</span>
              </div>
            )}
          </div>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to={`/orders/${createdOrder?.id}`}
              className="px-8 py-3.5 bg-burgundy hover:bg-burgundy-dark text-cream text-xs font-semibold uppercase tracking-widest rounded-xl shadow-luxury transition-all"
            >
              Track Live Order Progression →
            </Link>
            <Link
              to="/"
              className="px-8 py-3.5 bg-white border border-taupe/30 hover:border-bronze text-charcoal text-xs font-semibold uppercase tracking-widest rounded-xl transition-all"
            >
              Return Home
            </Link>
          </div>
        </motion.div>
      ) : (
        /* MAIN CHECKOUT FORM & SIDEBAR */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Form Column */}
          <div className="lg:col-span-7 space-y-8">
            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateOrderAndPay} className="space-y-8">
              {/* Delivery Details */}
              <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-bronze/30 p-6 sm:p-8 shadow-sm space-y-4">
                <h3 className="font-serif text-2xl text-charcoal font-semibold border-b border-taupe/15 pb-3">
                  Sanctuary Delivery Address
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                    Street Address &amp; Suite / Residence
                  </label>
                  <input
                    type="text"
                    required
                    name="street"
                    value={formData.street}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      State / Province
                    </label>
                    <input
                      type="text"
                      required
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      required
                      name="zip"
                      value={formData.zip}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      required
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      required
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
                    />
                  </div>
                </div>
              </div>

              {/* Secure Payment Authorization */}
              <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-bronze/30 p-6 sm:p-8 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-taupe/15 pb-3">
                  <h3 className="font-serif text-2xl text-charcoal font-semibold">
                    Payment Gateway (Serverless Verified)
                  </h3>
                  <div className="flex items-center gap-1 text-xs text-emerald-800 font-semibold">
                    <Lock className="w-3.5 h-3.5 text-bronze" /> 256-Bit Encrypted
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-bronze/30 bg-cream/40 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-charcoal flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-bronze" /> Stripe &amp; Private Merchant Simulator
                    </span>
                    <span className="text-[10px] uppercase font-bold text-bronze bg-bronze/10 px-2 py-0.5 rounded">
                      Sandbox Safe
                    </span>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-taupe-dark font-medium mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      disabled
                      value="4242 •••• •••• 4242"
                      className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-white text-xs font-mono text-charcoal"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-taupe-dark font-medium mb-1">
                        Expiry
                      </label>
                      <input
                        type="text"
                        disabled
                        value="12 / 28"
                        className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-white text-xs font-mono text-charcoal"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-taupe-dark font-medium mb-1">
                        CVC
                      </label>
                      <input
                        type="text"
                        disabled
                        value="888"
                        className="w-full px-3.5 py-2 rounded-lg border border-taupe/30 bg-white text-xs font-mono text-charcoal"
                      />
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-taupe-dark leading-relaxed">
                  Upon submission, our backend webhook validates transaction authorization with zero-trust validation before advancing the order state to <strong>PAID</strong>.
                </p>

                <button
                  type="submit"
                  disabled={loading || validationIssues.length > 0}
                  className="w-full py-4 bg-burgundy hover:bg-burgundy-dark text-cream font-semibold uppercase tracking-widest text-xs rounded-xl shadow-luxury-hover flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin text-bronze" />
                      Authorizing Server Verification...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-bronze-light" />
                      Authorize Payment &amp; Place Order • {symbol}{total}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Summary Column */}
          <div className="lg:col-span-5 sticky top-28 space-y-6">
            <div className="bg-white/85 backdrop-blur-md rounded-2xl border border-bronze/35 p-6 shadow-luxury space-y-4">
              <h4 className="font-serif text-xl font-semibold text-charcoal border-b border-taupe/15 pb-3">
                Order Review ({items.length} creations)
              </h4>

              {validationIssues.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>Offer Validation Notice</span>
                  </div>
                  {validationIssues.map((iss, idx) => (
                    <p key={idx} className="text-[11px]">{iss.reason}</p>
                  ))}
                  <Link to="/cart" className="inline-block text-[11px] font-bold underline pt-1">
                    Return to Fragrance Vault to adjust quantity
                  </Link>
                </div>
              )}

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {items.map((item) => {
                  const displayLineTotal = item.lineTotal ?? Math.round(item.unitPrice * item.quantity);
                  const offerConfig = item.offerId ? pricingService.getOffer(item.offerId, pricingRules) : null;
                  const supportsTester = Boolean(offerConfig?.gift || offerConfig?.testerEligible);

                  return (
                    <div key={item.cartItemId} className="py-2.5 border-b border-taupe/10 last:border-none space-y-1.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-3">
                          <img src={item.image} alt={item.name} className="w-12 h-12 rounded-lg object-cover bg-cream-warm flex-shrink-0" />
                          <div>
                            <span className="font-medium text-charcoal block line-clamp-1">{item.name}</span>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="text-taupe-dark text-[11px]">
                                {item.sizeLabel || item.attributes?.size || '30 ML'} · Qty: {item.quantity}
                              </span>
                              {item.offerId && (
                                <span className="text-[10px] uppercase font-bold text-burgundy bg-burgundy/10 px-1.5 py-0.2 rounded border border-burgundy/20">
                                  {item.offerTitle}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          {item.regularTotal > displayLineTotal && (
                            <span className="text-[10px] text-taupe-dark line-through block">
                              {symbol}{item.regularTotal}
                            </span>
                          )}
                          <span className="font-serif font-bold text-charcoal">{symbol}{displayLineTotal}</span>
                        </div>
                      </div>

                      {supportsTester && item.offerValid !== false && (
                        <div className="pl-15 flex items-center gap-2 text-[11px]">
                          <Gift className="w-3.5 h-3.5 text-bronze flex-shrink-0" />
                          <select
                            value={item.selectedTesterId || item.selectedTester?.id || ''}
                            onChange={(e) => {
                              const picked = availableTesters.find((t) => t.id === e.target.value) || null;
                              updateItemTester(item.cartItemId, picked);
                            }}
                            className="flex-1 py-1 px-2 rounded border border-bronze/30 bg-cream-warm/60 text-[11px] font-medium text-charcoal"
                          >
                            <option value="">Choose Free 5 ML Tester (Optional)...</option>
                            {availableTesters.map((t) => (
                              <option key={t.id} value={t.id}>
                                5 ML {t.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-taupe/15 space-y-1.5 text-xs text-taupe-dark">
                {originalSubtotal > subtotal && (
                  <div className="flex justify-between">
                    <span>Catalogue Value</span>
                    <span className="line-through">{symbol}{originalSubtotal}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-charcoal">{symbol}{subtotal}</span>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between text-burgundy font-medium">
                    <span className="flex items-center gap-1">
                      <Tag className="w-3 h-3 text-burgundy" />
                      Offer Savings / Discount
                    </span>
                    <span>-{symbol}{savings}</span>
                  </div>
                )}
                {freeItems && freeItems.map((fi) => (
                  <div key={fi.id} className="flex justify-between text-walnut font-medium">
                    <span className="flex items-center gap-1">
                      <Gift className="w-3 h-3 text-bronze" />
                      FREE TESTER · {fi.size} {fi.name}
                    </span>
                    <span className="text-burgundy font-bold uppercase text-[10px]">Free</span>
                  </div>
                ))}
                {giftWrapping && (
                  <div className="flex justify-between">
                    <span>Velvet Case &amp; Wax Seal</span>
                    <span className="font-semibold text-charcoal">+{symbol}{giftWrappingFee}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>White-Glove Courier</span>
                  <span className="font-semibold text-walnut">
                    {shippingCost === 0 ? 'Complimentary' : `${symbol}${shippingCost}`}
                  </span>
                </div>
                <div className="flex justify-between font-serif text-xl font-bold text-charcoal pt-3 border-t border-taupe/15">
                  <span>Total Due</span>
                  <span className="text-burgundy">{symbol}{total}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
