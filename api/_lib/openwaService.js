/**
 * OpenWA (https://github.com/rmyndharis/OpenWA) Integration Service
 * Dispatches verified PJ Essence order alerts to the store WhatsApp number.
 * Uses dummy placeholder XXXXXXXXXXXX until replaced in .env / environment variables.
 */

export const DEFAULT_DUMMY_PHONE = 'XXXXXXXXXXXX';
export const DEFAULT_OPENWA_API_URL = 'http://localhost:2785';
export const DEFAULT_COUNTRY_CODE = '91';

function sanitizeApiKey(rawKey) {
  const key = String(rawKey || '').trim();
  if (
    !key ||
    key === 'your_openwa_api_key_here' ||
    key === 'your-api-key-here' ||
    key === 'YOUR_API_KEY'
  ) {
    return '';
  }
  return key;
}

export function resolveOpenWAConfig(env = typeof process !== 'undefined' ? process.env : {}) {
  const apiUrl = String(env.OPENWA_API_URL || DEFAULT_OPENWA_API_URL).trim().replace(/\/+$/, '');
  const apiKey = sanitizeApiKey(env.OPENWA_API_KEY);
  const sessionId = String(env.OPENWA_SESSION_ID || 'auto').trim();
  const connectedPhone = String(env.OPENWA_CONNECTED_PHONE || '').replace(/\D+/g, '');
  const defaultCountryCode = String(env.OPENWA_DEFAULT_COUNTRY_CODE || DEFAULT_COUNTRY_CODE)
    .replace(/\D+/g, '') || DEFAULT_COUNTRY_CODE;
  const merchantPhone = String(
    env.OPENWA_MERCHANT_PHONE || env.OPENWA_WHATSAPP_NUMBER || DEFAULT_DUMMY_PHONE
  ).trim();
  const sendCustomerCopy = String(env.OPENWA_SEND_CUSTOMER_COPY || 'false').toLowerCase() === 'true';
  const notifyOnStatusUpdate =
    String(env.OPENWA_NOTIFY_ON_STATUS_UPDATE || 'false').toLowerCase() === 'true';

  return {
    apiUrl,
    apiKey,
    sessionId,
    connectedPhone,
    defaultCountryCode,
    merchantPhone: merchantPhone || DEFAULT_DUMMY_PHONE,
    sendCustomerCopy,
    notifyOnStatusUpdate,
  };
}

/**
 * Normalizes a phone string or OpenWA JID into { valid, isPlaceholder, digits, chatId, display, reason }.
 * Unprefixed 10-digit (or 0-prefixed 11-digit) numbers automatically receive defaultCountryCode (e.g. 91).
 */
export function normalizeWhatsAppRecipient(rawPhone, defaultCountryCode = DEFAULT_COUNTRY_CODE) {
  const value = String(rawPhone || '').trim();

  if (!value || /x/i.test(value)) {
    return {
      valid: false,
      isPlaceholder: true,
      digits: '',
      chatId: `${DEFAULT_DUMMY_PHONE}@c.us`,
      display: value || DEFAULT_DUMMY_PHONE,
      reason: `WhatsApp recipient is set to placeholder (${value || DEFAULT_DUMMY_PHONE}). Update OPENWA_MERCHANT_PHONE in .env when ready.`,
    };
  }

  // Allow explicit group or user JID (e.g. 120363...@g.us or 9198...@c.us)
  if (/@(c|g)\.us$/i.test(value)) {
    const cleanJid = value.trim();
    return {
      valid: true,
      isPlaceholder: false,
      digits: cleanJid.replace(/@(c|g)\.us$/i, ''),
      chatId: cleanJid,
      display: cleanJid,
      reason: '',
    };
  }

  const hasExplicitPlus = value.startsWith('+');
  let digits = value.replace(/\D+/g, '');

  if (!hasExplicitPlus) {
    if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    const cleanCc = String(defaultCountryCode || '').replace(/\D+/g, '');
    if (digits.length === 10 && cleanCc) {
      digits = `${cleanCc}${digits}`;
    }
  }

  if (digits.length < 7 || digits.length > 15) {
    return {
      valid: false,
      isPlaceholder: false,
      digits,
      chatId: '',
      display: value,
      reason: 'WhatsApp phone number must contain 7 to 15 digits with country code (e.g. 919344226400).',
    };
  }

  return {
    valid: true,
    isPlaceholder: false,
    digits,
    chatId: `${digits}@c.us`,
    display: `+${digits}`,
    reason: '',
  };
}

function getCurrencySymbol(currency) {
  if (!currency || currency === 'INR') return '₹';
  if (currency === 'USD') return '$';
  if (currency === 'EUR') return '€';
  return `${currency} `;
}

/**
 * Formats an order dossier into an executive WhatsApp alert for PJ Essence fulfillment.
 */
export function formatOrderWhatsAppMessage(order, event = 'ORDER_CONFIRMED') {
  if (!order) {
    return 'PJ Essence notification received without order payload.';
  }

  const symbol = getCurrencySymbol(order.currency);
  const addr = order.shippingAddress || {};
  const addressParts = [addr.street, addr.city, addr.state, addr.zip, addr.country]
    .filter(Boolean)
    .join(', ');
  const customerPhone =
    order.customerPhone || addr.phone || 'Not provided';

  const headerLine =
    event === 'ORDER_STATUS_UPDATED'
      ? `*PJ ESSENCE ORDER UPDATE — ${order.orderStatus || 'UPDATED'}*`
      : '*NEW PJ ESSENCE ORDER RECEIVED*';

  const lines = [
    headerLine,
    `*Order ID:* #${order.id}`,
    `*Status:* ${order.orderStatus || 'PAID'} (${order.paymentStatus || 'PAID'})`,
    `*Placed:* ${order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN') : new Date().toLocaleString('en-IN')}`,
    '',
    '*Customer Details:*',
    `• Name: ${order.customerName || addr.fullName || 'Guest Client'}`,
    `• Email: ${order.customerEmail || 'Not provided'}`,
    `• Phone: ${customerPhone}`,
    `• Address: ${addressParts || 'Not provided'}`,
    '',
    '*Items Ordered:*',
  ];

  const items = Array.isArray(order.items) ? order.items : [];
  items.forEach((item, idx) => {
    const title = item.productName || item.name || 'PJ Essence Creation';
    const size = item.size || item.sizeLabel || item.attributes?.size || 'Standard';
    const qty = Number(item.quantity || 1);
    const lineTotal = item.lineTotal ?? Math.round(Number(item.unitPrice || 0) * qty);
    lines.push(`${idx + 1}. ${title} (${size}) × ${qty} — ${symbol}${lineTotal}`);
    if (item.offerTitle) {
      lines.push(`   ↳ Offer: ${item.offerTitle}`);
    }
    if (item.selectedTester?.name) {
      lines.push(`   ↳ 5 ML Free Tester: ${item.selectedTester.name}`);
    }
    if (item.isCustom && item.customData?.notes) {
      const noteText = Object.values(item.customData.notes).filter(Boolean).join(', ');
      if (noteText) {
        lines.push(`   ↳ Bespoke Notes: ${noteText}`);
      }
    }
  });

  if (Array.isArray(order.freeItems) && order.freeItems.length > 0) {
    lines.push('', '*Complimentary Gift / Testers:*');
    order.freeItems.forEach((gift) => {
      lines.push(`• ${gift.size || '5 ML'} ${gift.name} (FREE)`);
    });
  }

  lines.push(
    '',
    '*Payment Summary:*',
    `• Subtotal: ${symbol}${order.subtotal ?? 0}`
  );

  if (Number(order.savings) > 0) {
    lines.push(`• Offer Savings: -${symbol}${order.savings}`);
  }
  if (order.giftWrapping) {
    lines.push(`• Velvet Box & Wax Seal: +${symbol}${order.giftWrappingFee ?? 49}`);
  }
  const shippingCost = Number(order.shipping ?? 0);
  lines.push(
    `• Shipping: ${shippingCost === 0 ? 'Complimentary' : `${symbol}${shippingCost}`}`,
    `• *Total Verified: ${symbol}${order.total ?? 0} (${order.currency || 'INR'})*`
  );

  return lines.join('\n');
}

function buildOpenWAHeaders(apiKey) {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }
  return headers;
}

async function fetchWithTimeout(fetchImpl, url, options = {}, timeoutMs = 8000) {
  const attemptFetch = async (targetUrl) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetchImpl(targetUrl, {
        ...options,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    return await attemptFetch(url);
  } catch (err) {
    // On Windows/Docker setups Node fetch may resolve localhost to ::1 while Docker binds 127.0.0.1 (or vice-versa).
    if (err?.name !== 'AbortError') {
      const altUrl = url.includes('://localhost:')
        ? url.replace('://localhost:', '://127.0.0.1:')
        : url.includes('://127.0.0.1:')
        ? url.replace('://127.0.0.1:', '://localhost:')
        : null;
      if (altUrl) {
        return await attemptFetch(altUrl);
      }
    }
    throw err;
  }
}

/**
 * Discovers the active OpenWA session (status: ready/working/connected) or uses configured sessionId.
 * Supports full UUIDs, truncated dashboard UUID prefixes (e.g. "42862c9b-ab8"), or connectedPhone matching.
 */
export async function resolveOpenWASession(config, fetchImpl = fetch, { matchPrefix = '' } = {}) {
  if (!matchPrefix && config.sessionId && config.sessionId.toLowerCase() !== 'auto') {
    return { ok: true, sessionId: config.sessionId };
  }

  const res = await fetchWithTimeout(
    fetchImpl,
    `${config.apiUrl}/api/sessions`,
    {
      method: 'GET',
      headers: buildOpenWAHeaders(config.apiKey),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `OpenWA authentication failed (${res.status}). Copy your API key from OpenWA logs or OpenWA/data/.api-key and set OPENWA_API_KEY in .env.`
      );
    }
    throw new Error(`OpenWA sessions lookup failed (${res.status}): ${errText || res.statusText}`);
  }

  const payload = await res.json();
  const sessions = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.sessions)
    ? payload.sessions
    : Array.isArray(payload?.items)
    ? payload.items
    : [];

  const readyStatuses = new Set(['ready', 'working', 'connected', 'authenticated']);
  const isSessionReady = (s) => readyStatuses.has(String(s?.status || '').toLowerCase());
  const normalizedTarget = String(matchPrefix || '').trim().toLowerCase();
  const phoneSuffix = config.connectedPhone ? config.connectedPhone.slice(-10) : '';

  const matchesSession = (s) => {
    const sid = String(s?.id || s?.sessionId || '').toLowerCase();
    const sname = String(s?.name || '').toLowerCase();
    const sphone = String(s?.phone || '').replace(/\D+/g, '');
    if (normalizedTarget && (sid === normalizedTarget || sname === normalizedTarget || sid.startsWith(normalizedTarget))) {
      return true;
    }
    if (phoneSuffix && sphone && sphone.endsWith(phoneSuffix)) {
      return true;
    }
    return false;
  };

  const readySession =
    sessions.find((s) => isSessionReady(s) && matchesSession(s)) ||
    sessions.find((s) => isSessionReady(s));
  const resolvedSessionId = readySession?.id || readySession?.sessionId || readySession?.name;

  if (!resolvedSessionId) {
    const availableSummary = sessions.length
      ? sessions.map((s) => `${s.name || s.id}:${s.status}`).join(', ')
      : 'no sessions created yet';
    return {
      ok: false,
      sessions,
      reason: `No active ready OpenWA session found (${availableSummary}). Scan the WhatsApp QR code in the OpenWA dashboard (http://localhost:2886 or http://localhost:2785).`,
    };
  }

  return {
    ok: true,
    sessionId: resolvedSessionId,
    sessionName: readySession.name || resolvedSessionId,
    sessions,
  };
}

/**
 * Sends a single text message via OpenWA POST /api/sessions/{sessionId}/messages/send-text.
 */
export async function sendOpenWATextMessage({ config, sessionId, chatId, text, fetchImpl = fetch }) {
  const endpoint = `${config.apiUrl}/api/sessions/${encodeURIComponent(sessionId)}/messages/send-text`;
  const res = await fetchWithTimeout(fetchImpl, endpoint, {
    method: 'POST',
    headers: buildOpenWAHeaders(config.apiKey),
    body: JSON.stringify({ chatId, text }),
  });

  const rawBody = await res.text().catch(() => '');
  let parsed = null;
  try {
    parsed = rawBody ? JSON.parse(rawBody) : null;
  } catch (e) {}

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      const authErr = new Error(
        `OpenWA authentication failed (${res.status}). Copy your API key from OpenWA logs or OpenWA/data/.api-key and set OPENWA_API_KEY in .env.`
      );
      authErr.statusCode = res.status;
      throw authErr;
    }
    const errMessage = parsed?.message || parsed?.error?.message || rawBody || res.statusText;
    const apiErr = new Error(`OpenWA API error (${res.status}): ${errMessage}`);
    apiErr.statusCode = res.status;
    throw apiErr;
  }

  return {
    status: res.status,
    data: parsed,
    messageId: parsed?.id || parsed?.data?.id || parsed?.messageId || null,
  };
}

/**
 * High-level orchestrator for dispatching a PJ Essence order to the merchant WhatsApp via OpenWA.
 */
export async function dispatchOrderToOpenWA(
  { order, event = 'ORDER_CONFIRMED', customMessage, recipientOverride },
  { env, fetchImpl = fetch } = {}
) {
  const config = resolveOpenWAConfig(env);
  const formattedMessage = customMessage
    ? String(customMessage).trim()
    : formatOrderWhatsAppMessage(order, event);

  if (event === 'ORDER_STATUS_UPDATED' && !config.notifyOnStatusUpdate) {
    return {
      delivered: false,
      skipped: true,
      provider: 'openwa',
      event,
      recipientPhone: config.merchantPhone,
      reason: 'Status update WhatsApp alerts disabled (OPENWA_NOTIFY_ON_STATUS_UPDATE=false).',
      formattedMessage,
      checkedAt: new Date().toISOString(),
    };
  }

  const recipient = normalizeWhatsAppRecipient(
    recipientOverride || config.merchantPhone,
    config.defaultCountryCode
  );
  if (!recipient.valid) {
    return {
      delivered: false,
      skipped: true,
      isPlaceholder: recipient.isPlaceholder,
      provider: 'openwa',
      event,
      recipientPhone: recipient.display,
      chatId: recipient.chatId,
      reason: recipient.reason,
      formattedMessage,
      checkedAt: new Date().toISOString(),
    };
  }

  try {
    const sessionRes = await resolveOpenWASession(config, fetchImpl);
    if (!sessionRes.ok) {
      return {
        delivered: false,
        skipped: false,
        provider: 'openwa',
        event,
        recipientPhone: recipient.display,
        chatId: recipient.chatId,
        reason: sessionRes.reason,
        formattedMessage,
        checkedAt: new Date().toISOString(),
      };
    }

    let activeSessionId = sessionRes.sessionId;
    let sendRes;
    try {
      sendRes = await sendOpenWATextMessage({
        config,
        sessionId: activeSessionId,
        chatId: recipient.chatId,
        text: formattedMessage,
        fetchImpl,
      });
    } catch (sendErr) {
      // Handle truncated dashboard UUID prefixes (e.g. "42862c9b-ab8") by resolving the full UUID via /api/sessions
      if (
        config.sessionId &&
        config.sessionId.toLowerCase() !== 'auto' &&
        (sendErr?.statusCode === 400 || sendErr?.statusCode === 404)
      ) {
        const discovered = await resolveOpenWASession(config, fetchImpl, {
          matchPrefix: config.sessionId,
        });
        if (!discovered.ok) {
          throw new Error(discovered.reason);
        }
        activeSessionId = discovered.sessionId;
        sendRes = await sendOpenWATextMessage({
          config,
          sessionId: activeSessionId,
          chatId: recipient.chatId,
          text: formattedMessage,
          fetchImpl,
        });
      } else {
        throw sendErr;
      }
    }

    let customerCopy = null;
    const customerPhoneRaw = order?.customerPhone || order?.shippingAddress?.phone;
    if (event === 'ORDER_CONFIRMED' && config.sendCustomerCopy && customerPhoneRaw) {
      const customerRecipient = normalizeWhatsAppRecipient(
        customerPhoneRaw,
        config.defaultCountryCode
      );
      if (customerRecipient.valid && customerRecipient.chatId !== recipient.chatId) {
        try {
          const customerRes = await sendOpenWATextMessage({
            config,
            sessionId: activeSessionId,
            chatId: customerRecipient.chatId,
            text: `Thank you for ordering from *PJ Essence*!\n\n${formattedMessage}`,
            fetchImpl,
          });
          customerCopy = { delivered: true, chatId: customerRecipient.chatId, messageId: customerRes.messageId };
        } catch (copyErr) {
          customerCopy = { delivered: false, chatId: customerRecipient.chatId, reason: copyErr?.message || 'Customer copy failed' };
        }
      }
    }

    return {
      delivered: true,
      skipped: false,
      isPlaceholder: false,
      provider: 'openwa',
      event,
      sessionId: activeSessionId,
      recipientPhone: recipient.display,
      chatId: recipient.chatId,
      messageId: sendRes.messageId,
      responseStatus: sendRes.status,
      customerCopy,
      formattedMessage,
      deliveredAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      delivered: false,
      skipped: false,
      isPlaceholder: false,
      provider: 'openwa',
      event,
      recipientPhone: recipient.display,
      chatId: recipient.chatId,
      reason: err?.name === 'AbortError'
        ? `OpenWA gateway timed out at ${config.apiUrl}. Ensure OpenWA (npm run dev) is running.`
        : err?.message || `Failed to reach OpenWA gateway at ${config.apiUrl}.`,
      formattedMessage,
      checkedAt: new Date().toISOString(),
    };
  }
}

/**
 * Inspects OpenWA configuration and live gateway/session readiness for Admin diagnostics.
 */
export async function inspectOpenWAStatus({ env, fetchImpl = fetch } = {}) {
  const config = resolveOpenWAConfig(env);
  const recipient = normalizeWhatsAppRecipient(config.merchantPhone, config.defaultCountryCode);

  const statusReport = {
    provider: 'openwa',
    apiUrl: config.apiUrl,
    hasApiKey: Boolean(config.apiKey),
    configuredSessionId: config.sessionId,
    merchantPhone: recipient.display,
    isPlaceholder: recipient.isPlaceholder,
    phoneValid: recipient.valid,
    chatId: recipient.chatId || `${DEFAULT_DUMMY_PHONE}@c.us`,
    gatewayReachable: false,
    sessionReady: false,
    activeSessionId: null,
    sessions: [],
    note: recipient.reason || 'Merchant WhatsApp number configured.',
  };

  try {
    let directResolved = false;
    if (config.sessionId && config.sessionId.toLowerCase() !== 'auto') {
      const res = await fetchWithTimeout(
        fetchImpl,
        `${config.apiUrl}/api/sessions/${encodeURIComponent(config.sessionId)}`,
        {
          method: 'GET',
          headers: buildOpenWAHeaders(config.apiKey),
        }
      );
      if (res.ok) {
        const sessionPayload = await res.json();
        const session = sessionPayload?.data || sessionPayload;
        const readyStatuses = new Set(['ready', 'working', 'connected', 'authenticated']);
        const isReady = readyStatuses.has(String(session?.status || '').toLowerCase());
        statusReport.gatewayReachable = true;
        statusReport.sessions = session ? [{
          id: session.id || config.sessionId,
          name: session.name || config.sessionId,
          status: session.status || 'unknown',
          phone: session.phone || null,
        }] : [];
        statusReport.sessionReady = isReady;
        statusReport.activeSessionId = isReady ? (session.id || config.sessionId) : null;
        if (!isReady) {
          statusReport.note = `OpenWA session ${config.sessionId} status is "${session?.status || 'unknown'}" (expected ready).`;
        } else if (!recipient.isPlaceholder && recipient.valid) {
          statusReport.note = `OpenWA session ${config.sessionId} is ready. Orders dispatch to ${recipient.display}.`;
        }
        directResolved = true;
      } else if (res.status !== 400 && res.status !== 404) {
        const errText = await res.text().catch(() => '');
        throw new Error(`OpenWA session check failed (${res.status}): ${errText || res.statusText}`);
      }
    }

    if (!directResolved) {
      const prefixTarget =
        config.sessionId && config.sessionId.toLowerCase() !== 'auto' ? config.sessionId : '';
      const sessionRes = await resolveOpenWASession(config, fetchImpl, { matchPrefix: prefixTarget });
      statusReport.gatewayReachable = true;
      statusReport.sessions = Array.isArray(sessionRes.sessions)
        ? sessionRes.sessions.map((s) => ({
            id: s.id,
            name: s.name,
            status: s.status,
            phone: s.phone || null,
          }))
        : [];

      if (sessionRes.ok) {
        statusReport.sessionReady = true;
        statusReport.activeSessionId = sessionRes.sessionId;
        if (!recipient.isPlaceholder && recipient.valid) {
          statusReport.note = `OpenWA session ${sessionRes.sessionId} is ready. Orders dispatch to ${recipient.display}.`;
        }
      } else {
        statusReport.note = sessionRes.reason;
      }
    }
  } catch (err) {
    statusReport.gatewayReachable = false;
    statusReport.gatewayError = err?.message || `Unable to connect to ${config.apiUrl}`;
    if (recipient.isPlaceholder) {
      statusReport.note = `${recipient.reason} Also ensure OpenWA is running at ${config.apiUrl}.`;
    } else {
      statusReport.note = `OpenWA gateway offline at ${config.apiUrl} (${statusReport.gatewayError}).`;
    }
  }

  return statusReport;
}
