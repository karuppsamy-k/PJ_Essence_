import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Eye, ArrowRight, ShieldCheck, Check, Clock, AlertCircle, MessageCircle, RefreshCw, Send } from 'lucide-react';
import { orderService } from '../../../services/orderService';
import {
  ORDER_STATUS,
  ORDER_STATUS_DETAILS,
  ALLOWED_TRANSITIONS,
  canTransitionOrder
} from '../../../patterns/state-machine/orderStateMachine';

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [transitioningId, setTransitioningId] = useState(null);
  const [sendingWaId, setSendingWaId] = useState(null);
  const [waStatus, setWaStatus] = useState(null);
  const [waLoading, setWaLoading] = useState(false);
  const [testingSheen, setTestingSheen] = useState(false);
  const [waNotice, setWaNotice] = useState('');

  const loadWhatsAppStatus = async () => {
    setWaLoading(true);
    try {
      const status = await orderService.getWhatsAppGatewayStatus();
      setWaStatus(status);
    } catch (e) {
      setWaStatus({ gatewayReachable: false, isPlaceholder: true, note: e.message });
    } finally {
      setWaLoading(false);
    }
  };

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { orders: all } = await orderService.listOrders({
        status: selectedStatus === 'ALL' ? undefined : selectedStatus,
        limit: 50,
      });
      setOrders(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [selectedStatus]);

  useEffect(() => {
    loadWhatsAppStatus();
  }, []);

  const handleTransition = async (orderId, targetStatus) => {
    setTransitioningId(orderId);
    try {
      await orderService.transitionStatus(orderId, targetStatus, `Admin manual transition to ${targetStatus}`);
      await loadOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setTransitioningId(null);
    }
  };

  const handleResendWhatsApp = async (orderId) => {
    setSendingWaId(orderId);
    setWaNotice('');
    try {
      const { whatsappDispatch } = await orderService.resendWhatsAppNotification(orderId);
      await loadOrders();
      if (whatsappDispatch?.delivered) {
        setWaNotice(`Order #${orderId} dispatched to WhatsApp (${whatsappDispatch.recipientPhone}).`);
      } else {
        setWaNotice(`Order #${orderId}: ${whatsappDispatch?.reason || 'WhatsApp notification skipped or gateway offline.'}`);
      }
    } catch (err) {
      setWaNotice(err.message || 'Unable to trigger WhatsApp dispatch.');
    } finally {
      setSendingWaId(null);
    }
  };

  const handleTestSheenOrderAlert = async () => {
    setTestingSheen(true);
    setWaNotice('');
    try {
      const sampleOrder = {
        id: `test_sheen_${Date.now().toString().slice(-4)}`,
        createdAt: new Date().toISOString(),
        orderStatus: 'PAID',
        paymentStatus: 'PAID',
        customerName: 'Aarav Mehta (Sample Client)',
        customerEmail: 'aarav.mehta@example.com',
        customerPhone: '+91 98765 43210',
        currency: 'INR',
        subtotal: 650,
        savings: 0,
        shipping: 0,
        giftWrapping: false,
        total: 650,
        shippingAddress: {
          fullName: 'Aarav Mehta',
          street: '14 Heritage Avenue, Anna Nagar',
          city: 'Chennai',
          state: 'TN',
          zip: '600040',
          country: 'India',
          phone: '+91 98765 43210',
        },
        items: [
          {
            productId: 'prod_sheen',
            productName: 'Sheen',
            size: '50 ML',
            quantity: 1,
            lineTotal: 650,
          },
        ],
      };

      const dispatchRes = await orderService.sendTestWhatsAppDispatch(sampleOrder);
      if (dispatchRes?.delivered) {
        setWaNotice(`Test "Sheen" WhatsApp alert sent to ${dispatchRes.recipientPhone} (chatId: ${dispatchRes.chatId}).`);
      } else {
        setWaNotice(`Test "Sheen" preview (${dispatchRes?.recipientPhone || 'configured number'}): ${dispatchRes?.reason || 'Gateway offline'}`);
      }
    } catch (err) {
      setWaNotice(err.message || 'Failed to run sample WhatsApp test.');
    } finally {
      setTestingSheen(false);
    }
  };

  const statusFilterKeys = ['ALL', ...Object.values(ORDER_STATUS)];

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs uppercase tracking-widest text-bronze font-semibold">Fulfillment Pipeline</span>
        <h1 className="font-serif text-3xl sm:text-4xl text-charcoal font-semibold mt-0.5">Order Commissions Ledger</h1>
        <p className="text-xs text-taupe-dark mt-1">
          Strict state machine validation prevents out-of-order transitions. Payment status requires cryptographic proof.
        </p>
      </div>

      {/* OpenWA WhatsApp Dispatch Monitor */}
      <div className="bg-white rounded-2xl border border-bronze/30 p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-cream-warm border border-bronze/30 flex items-center justify-center flex-shrink-0">
              <MessageCircle className="w-4 h-4 text-burgundy" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-base font-semibold text-charcoal">
                  OpenWA WhatsApp Order Gateway
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    waStatus?.sessionReady && !waStatus?.isPlaceholder
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : waStatus?.gatewayReachable
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-cream-warm text-taupe-dark border-taupe/25'
                  }`}
                >
                  {waStatus?.sessionReady && !waStatus?.isPlaceholder
                    ? 'Active & Ready'
                    : waStatus?.isPlaceholder
                    ? `Dummy Number: ${waStatus?.merchantPhone || 'XXXXXXXXXXXX'}`
                    : waStatus?.gatewayReachable
                    ? 'Gateway Connected (Session Pending)'
                    : 'Gateway Offline'}
                </span>
              </div>
              <p className="text-[11px] text-taupe-dark mt-1">
                Endpoint: <span className="font-mono text-charcoal">{waStatus?.apiUrl || 'http://localhost:2785'}</span>{' '}
                · Receiving Number:{' '}
                <span className="font-mono font-semibold text-burgundy">
                  {waStatus?.merchantPhone || '+919344226400'}
                </span>
                {waStatus && !waStatus.hasApiKey && (
                  <span className="ml-1.5 text-amber-800 font-semibold">
                    (Paste local key from OpenWA/data/.api-key into OPENWA_API_KEY in .env)
                  </span>
                )}
                {waStatus?.note ? ` — ${waStatus.note}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={handleTestSheenOrderAlert}
              disabled={testingSheen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-burgundy text-cream text-[11px] font-semibold hover:bg-burgundy-dark transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {testingSheen ? 'Sending Test...' : "Test 'Sheen' Alert"}
            </button>
            <button
              type="button"
              onClick={loadWhatsAppStatus}
              disabled={waLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bronze/35 text-[11px] font-semibold text-charcoal hover:bg-cream-warm transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${waLoading ? 'animate-spin' : ''}`} />
              Check Gateway
            </button>
          </div>
        </div>

        {waNotice && (
          <div className="p-2.5 rounded-xl bg-cream-warm/80 border border-bronze/25 text-[11px] text-charcoal flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-bronze flex-shrink-0" />
            <span>{waNotice}</span>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 p-2 bg-white rounded-2xl border border-bronze/25 shadow-sm overflow-x-auto">
        {statusFilterKeys.map((statusKey) => (
          <button
            key={statusKey}
            type="button"
            onClick={() => setSelectedStatus(statusKey)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap ${
              selectedStatus === statusKey
                ? 'bg-burgundy text-cream shadow'
                : 'text-charcoal hover:bg-cream-warm'
            }`}
          >
            {statusKey === 'ALL' ? 'All Commissions' : ORDER_STATUS_DETAILS[statusKey]?.label || statusKey}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-bronze/25 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-warm/80 text-taupe-dark uppercase tracking-wider text-[10px] border-b border-taupe/20">
              <tr>
                <th className="p-4">Commission</th>
                <th className="p-4">Client Dossier</th>
                <th className="p-4">Creations</th>
                <th className="p-4">Total</th>
                <th className="p-4">Current Status</th>
                <th className="p-4">Permitted Transitions</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-taupe/10">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-taupe-dark">
                    Synchronizing orders state ledger...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-taupe-dark">
                    No commissions found matching filter.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const currentDetails = ORDER_STATUS_DETAILS[ord.orderStatus] || {};
                  const allowedNextStatuses = ALLOWED_TRANSITIONS[ord.orderStatus] || [];

                  return (
                    <tr key={ord.id} className="hover:bg-cream/30 transition-colors">
                      <td className="p-4 font-serif font-bold text-charcoal">
                        #{ord.id}
                        <span className="block font-sans text-[11px] text-taupe-dark font-normal">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </span>
                      </td>

                      <td className="p-4">
                        <span className="font-semibold text-charcoal block">{ord.customerName}</span>
                        <span className="text-[11px] text-taupe-dark block">{ord.customerEmail}</span>
                        {(ord.customerPhone || ord.shippingAddress?.phone) && (
                          <span className="text-[10px] text-walnut font-mono">
                            {ord.customerPhone || ord.shippingAddress?.phone}
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        <span className="font-medium text-charcoal block">{ord.items?.length} items</span>
                        <span className="text-[11px] text-taupe-dark truncate max-w-xs block">
                          {ord.items?.map(i => i.productName || i.name).join(', ')}
                        </span>
                      </td>

                      <td className="p-4 font-serif font-bold text-burgundy text-sm">
                        ₹{ord.total}
                      </td>

                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${currentDetails.color || 'bg-cream text-charcoal'}`}>
                          {currentDetails.label || ord.orderStatus}
                        </span>
                      </td>

                      {/* State Machine Transition Action Buttons */}
                      <td className="p-4">
                        {allowedNextStatuses.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {allowedNextStatuses.map((nextStatus) => {
                              const nextDetails = ORDER_STATUS_DETAILS[nextStatus];
                              const isCancel = nextStatus === ORDER_STATUS.CANCELLED;

                              return (
                                <button
                                  key={nextStatus}
                                  type="button"
                                  disabled={transitioningId === ord.id}
                                  onClick={() => handleTransition(ord.id, nextStatus)}
                                  className={`px-2.5 py-1 rounded text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                                    isCancel
                                      ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                                      : 'bg-burgundy text-cream hover:bg-burgundy-dark shadow-sm'
                                  }`}
                                >
                                  → {nextDetails?.label || nextStatus}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-[11px] text-taupe-dark italic">
                            Terminal State Reached
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            disabled={sendingWaId === ord.id}
                            onClick={() => handleResendWhatsApp(ord.id)}
                            title={ord.whatsappDispatch?.reason || 'Dispatch order to OpenWA WhatsApp'}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-semibold border transition-colors ${
                              ord.whatsappDispatch?.delivered
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-cream-warm text-walnut border-bronze/35 hover:border-burgundy'
                            }`}
                          >
                            <Send className="w-3 h-3" />
                            {sendingWaId === ord.id
                              ? 'Sending...'
                              : ord.whatsappDispatch?.delivered
                              ? 'WA Sent'
                              : 'Send WA'}
                          </button>
                          <Link
                            to={`/orders/${ord.id}`}
                            className="text-burgundy hover:underline font-semibold"
                            title="View order dossier"
                          >
                            Dossier
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
