import { formatOrderWhatsAppMessage, DEFAULT_DUMMY_PHONE } from '../../../api/_lib/openwaService';

/**
 * Notification Provider Adapter
 */

export class NotificationProvider {
  async sendOrderConfirmation(order) {
    throw new Error('sendOrderConfirmation must be implemented');
  }

  async sendStatusUpdate(order, newStatus) {
    throw new Error('sendStatusUpdate must be implemented');
  }
}

export class MockNotificationProvider extends NotificationProvider {
  async sendOrderConfirmation(order) {
    console.info(`[Notification] Order confirmation dispatched to ${order.customerEmail} for Order #${order.id}`);
    return { success: true, delivered: true, provider: 'mock', deliveredAt: new Date().toISOString() };
  }

  async sendStatusUpdate(order, newStatus) {
    console.info(`[Notification] Status update dispatched to ${order.customerEmail}: Order #${order.id} is now ${newStatus}`);
    return { success: true, delivered: true, provider: 'mock', deliveredAt: new Date().toISOString() };
  }
}

export class WebhookNotificationProvider extends NotificationProvider {
  constructor(endpoint) {
    super();
    this.endpoint = endpoint;
  }

  async sendOrderConfirmation(order) {
    return await fetch(`${this.endpoint}/order-confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
  }

  async sendStatusUpdate(order, newStatus) {
    return await fetch(`${this.endpoint}/order-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: order.id, status: newStatus }),
    });
  }
}

/**
 * OpenWA WhatsApp Notification Provider
 * Delegates order dispatch to /api/orders/whatsapp-notify so OpenWA API keys and target phone
 * stay server-side (handled by Vercel serverless routes or Vite dev middleware).
 */
export class OpenWANotificationProvider extends NotificationProvider {
  constructor({ baseEndpoint = '/api/orders', fetchImpl } = {}) {
    super();
    this.baseEndpoint = baseEndpoint.replace(/\/+$/, '');
    this.fetchImpl = fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  }

  async _dispatchEvent(event, order, customMessage = '') {
    const formattedMessage = customMessage
      ? String(customMessage).trim()
      : formatOrderWhatsAppMessage(order, event);
    const isBrowserlessRelative =
      typeof window === 'undefined' && this.baseEndpoint.startsWith('/');

    if (!this.fetchImpl || isBrowserlessRelative) {
      return {
        success: true,
        delivered: false,
        skipped: true,
        isPlaceholder: true,
        provider: 'openwa',
        event,
        recipientPhone: DEFAULT_DUMMY_PHONE,
        reason: 'WhatsApp dispatch skipped in non-HTTP runtime.',
        formattedMessage,
        checkedAt: new Date().toISOString(),
      };
    }

    try {
      const res = await this.fetchImpl(`${this.baseEndpoint}/whatsapp-notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event, order, message: customMessage || undefined }),
      });

      const contentType = res.headers?.get?.('content-type') || '';
      if (!contentType.includes('application/json')) {
        return {
          success: false,
          delivered: false,
          skipped: true,
          provider: 'openwa',
          event,
          recipientPhone: DEFAULT_DUMMY_PHONE,
          reason: 'OpenWA notification API route not reachable in current environment.',
          formattedMessage,
          checkedAt: new Date().toISOString(),
        };
      }

      const payload = await res.json();
      if (!res.ok) {
        return {
          success: false,
          delivered: false,
          skipped: false,
          provider: 'openwa',
          event,
          recipientPhone: DEFAULT_DUMMY_PHONE,
          reason: payload?.error?.message || `Dispatch failed (${res.status})`,
          formattedMessage,
          checkedAt: new Date().toISOString(),
        };
      }

      return {
        success: true,
        ...payload,
      };
    } catch (err) {
      return {
        success: false,
        delivered: false,
        skipped: false,
        provider: 'openwa',
        event,
        recipientPhone: DEFAULT_DUMMY_PHONE,
        reason: err?.message || 'Unable to connect to OpenWA notification endpoint.',
        formattedMessage,
        checkedAt: new Date().toISOString(),
      };
    }
  }

  async sendOrderConfirmation(order) {
    console.info(`[Notification] Dispatching Order #${order.id} via OpenWA WhatsApp API`);
    return await this._dispatchEvent('ORDER_CONFIRMED', order);
  }

  async sendStatusUpdate(order, newStatus) {
    return await this._dispatchEvent('ORDER_STATUS_UPDATED', {
      ...order,
      orderStatus: newStatus || order.orderStatus,
    });
  }

  async sendDirectMessage({ order, message }) {
    return await this._dispatchEvent('DIRECT_MESSAGE', order, message);
  }

  async getGatewayStatus() {
    if (!this.fetchImpl || (typeof window === 'undefined' && this.baseEndpoint.startsWith('/'))) {
      return {
        provider: 'openwa',
        gatewayReachable: false,
        sessionReady: false,
        isPlaceholder: true,
        merchantPhone: DEFAULT_DUMMY_PHONE,
        note: 'WhatsApp status check unavailable outside HTTP runtime.',
      };
    }

    const res = await this.fetchImpl(`${this.baseEndpoint}/whatsapp-status`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    const contentType = res.headers?.get?.('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('WhatsApp status endpoint did not return JSON.');
    }

    return await res.json();
  }
}
