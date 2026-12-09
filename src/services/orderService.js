import {
  getOrderRepository,
  getPaymentProvider,
  getNotificationProvider,
  getProductRepository,
} from '../repositories';
import { ORDER_STATUS } from '../patterns/state-machine/orderStateMachine';
import { pricingService } from './pricingService';

export const orderService = {
  async listOrders(filters) {
    const repo = getOrderRepository();
    return await repo.list(filters);
  },

  async getOrderById(id) {
    const repo = getOrderRepository();
    return await repo.getById(id);
  },

  /**
   * Initializes order after authoritative offer validation and centralized pricing computation.
   * Never trusts frontend prices or totals.
   */
  async createOrder({ items, shippingAddress, giftWrapping = false, customerEmail, customerName, customerPhone, userId }) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Cannot create order without items.');
    }

    const orderRepo = getOrderRepository();
    const productRepo = getProductRepository();
    const paymentProvider = getPaymentProvider();
    const rules = pricingService.getPricingRules();

    // 1. Validate promotional offers & tester selections strictly
    const offerValidation = pricingService.validateOrderOffers(items, rules);
    if (!offerValidation.valid) {
      const reasons = offerValidation.issues.map((i) => i.reason).join(' | ');
      throw new Error(`Offer validation failed: ${reasons}`);
    }

    // 2. Build authoritative catalog map for any specialty items (Attar / Car / Room)
    const { products: allProducts } = await productRepo.list({ limit: 200 });
    const catalogMap = new Map(allProducts.map((p) => [p.id, p]));

    // 3. Authoritative server-side calculation via pricingService
    const totals = pricingService.calculateCartTotals(items, giftWrapping, catalogMap, rules);

    const breakdownByKey = new Map(totals.itemizedBreakdown.map((b) => [b.cartItemId, b]));
    const verifiedItems = items.map((item) => {
      const computed = breakdownByKey.get(item.cartItemId);
      return {
        ...item,
        productName: item.name || item.productName,
        size: computed?.size || item.sizeLabel || item.attributes?.size || '30 ML',
        unitPrice: computed?.effectiveUnitPrice ?? item.unitPrice,
        lineTotal: computed?.lineTotal ?? Math.round(Number(item.unitPrice) * Number(item.quantity)),
        lineSavings: computed?.lineSavings ?? 0,
        offerId: computed?.offerId || item.offerId || null,
        offerTitle: computed?.offerTitle || item.offerTitle || null,
        selectedTester: computed?.selectedTester || item.selectedTester || null,
        selectedTesterId: computed?.selectedTester?.id || item.selectedTesterId || null,
      };
    });

    // 4. Persist order in initial PENDING_PAYMENT state
    const order = await orderRepo.create({
      userId,
      customerEmail,
      customerName,
      customerPhone: customerPhone || shippingAddress?.phone || '',
      items: verifiedItems,
      freeItems: totals.freeItems,
      originalSubtotal: totals.originalSubtotal,
      subtotal: totals.subtotal,
      savings: totals.savings,
      shipping: totals.shippingCost,
      tax: 0,
      discount: totals.discount,
      giftWrapping,
      giftWrappingFee: totals.giftWrappingFee,
      total: totals.total,
      currency: rules.currency?.code || 'INR',
      shippingAddress,
      paymentStatus: 'UNPAID',
      offerValidated: true,
    });

    // 5. Request payment session exclusively with backend-computed order.total
    const paymentSession = await paymentProvider.createCheckoutSession(order);

    return {
      order,
      paymentSession,
    };
  },

  /**
   * Authoritative payment verification (server-side webhook simulation).
   * Transitions order from PENDING_PAYMENT -> PAID only upon verified proof.
   */
  async confirmPayment(orderId, paymentSessionId) {
    const orderRepo = getOrderRepository();
    const paymentProvider = getPaymentProvider();
    const notificationProvider = getNotificationProvider();

    const verification = await paymentProvider.verifyPayment(paymentSessionId);
    if (!verification.verified) {
      throw new Error('Payment authorization failed or declined.');
    }

    const updatedOrder = await orderRepo.updateStatus(
      orderId,
      ORDER_STATUS.PAID,
      `Payment verified via transaction ref: ${verification.transactionId}`
    );

    const whatsappDispatch = await notificationProvider.sendOrderConfirmation(updatedOrder);
    const persistedOrder =
      (await orderRepo.updateNotificationStatus?.(orderId, whatsappDispatch)) || {
        ...updatedOrder,
        whatsappDispatch,
      };
    return persistedOrder;
  },

  /**
   * Transitions order state with validation enforced by the finite state machine.
   */
  async transitionStatus(orderId, targetStatus, note) {
    const orderRepo = getOrderRepository();
    const notificationProvider = getNotificationProvider();
    const updatedOrder = await orderRepo.updateStatus(orderId, targetStatus, note);
    try {
      await notificationProvider.sendStatusUpdate(updatedOrder, targetStatus);
    } catch (e) {}
    return updatedOrder;
  },

  /**
   * Manually triggers or retries OpenWA WhatsApp notification for an existing order.
   */
  async resendWhatsAppNotification(orderId) {
    const orderRepo = getOrderRepository();
    const notificationProvider = getNotificationProvider();
    const order = await orderRepo.getById(orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found.`);
    }
    const whatsappDispatch = await notificationProvider.sendOrderConfirmation(order);
    const updatedOrder =
      (await orderRepo.updateNotificationStatus?.(orderId, whatsappDispatch)) || {
        ...order,
        whatsappDispatch,
      };
    return { order: updatedOrder, whatsappDispatch };
  },

  /**
   * Checks live OpenWA gateway readiness & merchant recipient configuration.
   */
  async getWhatsAppGatewayStatus() {
    const notificationProvider = getNotificationProvider();
    if (typeof notificationProvider.getGatewayStatus === 'function') {
      return await notificationProvider.getGatewayStatus();
    }
    return { gatewayReachable: false, sessionReady: false, isPlaceholder: true };
  },

  /**
   * Dispatches a sample order payload through OpenWA without writing a fake order record.
   */
  async sendTestWhatsAppDispatch(sampleOrder) {
    const notificationProvider = getNotificationProvider();
    return await notificationProvider.sendOrderConfirmation(sampleOrder);
  },

  /**
   * Dispatches a direct WhatsApp message/inquiry via OpenWA to the configured store number.
   */
  async sendDirectWhatsAppMessage({ order, message }) {
    const notificationProvider = getNotificationProvider();
    if (typeof notificationProvider.sendDirectMessage === 'function') {
      return await notificationProvider.sendDirectMessage({ order, message });
    }
    return await notificationProvider.sendOrderConfirmation({
      id: order?.id || `direct_${Date.now()}`,
      customerName: 'Direct Home Inquiry',
      total: 0,
      items: [],
    });
  },
};
