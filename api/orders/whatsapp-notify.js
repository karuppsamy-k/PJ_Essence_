import { dispatchOrderToOpenWA } from '../_lib/openwaService.js';

// Vercel Serverless Function: POST /api/orders/whatsapp-notify
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
    });
  }

  const { order, event = 'ORDER_CONFIRMED', message } = req.body || {};

  if ((!order || !order.id) && !message) {
    return res.status(400).json({
      error: { code: 'INVALID_PAYLOAD', message: 'Order object with id or message text is required' },
    });
  }

  const result = await dispatchOrderToOpenWA({
    order,
    event,
    customMessage: message,
  });
  return res.status(200).json({
    success: true,
    ...result,
  });
}
