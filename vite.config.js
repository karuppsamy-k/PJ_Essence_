import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { dispatchOrderToOpenWA, inspectOpenWAStatus } from './api/_lib/openwaService.js';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function attachOpenWAMiddlewares(middlewares, mode, baseEnv) {
  middlewares.use('/api/orders/whatsapp-status', async (req, res) => {
    if (req.method !== 'GET') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } }));
      return;
    }
    try {
      const runtimeEnv = loadEnv(mode || 'development', process.cwd(), '');
      const status = await inspectOpenWAStatus({ env: { ...baseEnv, ...runtimeEnv } });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(status));
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: { code: 'OPENWA_STATUS_ERROR', message: err.message } }));
    }
  });

  middlewares.use('/api/orders/whatsapp-notify', async (req, res) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } }));
      return;
    }
    try {
      const body = await readJsonBody(req);
      const { order, event = 'ORDER_CONFIRMED', message } = body || {};
      if ((!order || !order.id) && !message) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: { code: 'INVALID_PAYLOAD', message: 'Order object with id or message text is required' } }));
        return;
      }
      const runtimeEnv = loadEnv(mode || 'development', process.cwd(), '');
      const result = await dispatchOrderToOpenWA(
        { order, event, customMessage: message },
        { env: { ...baseEnv, ...runtimeEnv } }
      );
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: true, ...result }));
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: { code: 'OPENWA_NOTIFY_ERROR', message: err.message } }));
    }
  });
}

function openwaLocalApiPlugin(env) {
  return {
    name: 'openwa-local-api',
    configureServer(server) {
      attachOpenWAMiddlewares(server.middlewares, server.config.mode, env);
    },
    configurePreviewServer(server) {
      attachOpenWAMiddlewares(server.middlewares, 'production', env);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), openwaLocalApiPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
    },
  };
});
