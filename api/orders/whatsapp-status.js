import { inspectOpenWAStatus } from '../_lib/openwaService.js';

// Vercel Serverless Function: GET /api/orders/whatsapp-status
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
    });
  }

  const status = await inspectOpenWAStatus();
  return res.status(200).json(status);
}
