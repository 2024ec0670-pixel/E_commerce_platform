import { CheckCircle2, Clock, Package, Search, Truck, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Order, OrderStatus } from '../types/marketplace';
import { formatINR } from '../utils/currency';

interface OrderTrackingViewProps {
  orders: Order[];
  highlightedOrderNumber?: string | null;
}

const STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; Icon: typeof Clock }
> = {
  pending: {
    label: 'Awaiting Studio Confirmation',
    colorClass: 'text-amber-700',
    Icon: Clock,
  },
  confirmed: {
    label: 'Confirmed by Studio',
    colorClass: 'text-[#1D4ED8]',
    Icon: CheckCircle2,
  },
  packed: {
    label: 'Packed for Courier',
    colorClass: 'text-[#1D4ED8]',
    Icon: Package,
  },
  shipped: {
    label: 'In Transit',
    colorClass: 'text-emerald-700',
    Icon: Truck,
  },
  delivered: {
    label: 'Delivered',
    colorClass: 'text-emerald-800',
    Icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    colorClass: 'text-red-700',
    Icon: XCircle,
  },
};

const PIPELINE: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

export function OrderTrackingView({
  orders,
  highlightedOrderNumber,
}: OrderTrackingViewProps) {
  const [query, setQuery] = useState(highlightedOrderNumber || '');

  const filteredOrders = useMemo(() => {
    if (!query.trim()) return orders;
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.email.toLowerCase().includes(q)
    );
  }, [orders, query]);

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-10 pb-20">
      <div className="flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#141413]">
            Order Fulfillment Tracker
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Multi-vendor orders split into independent studio dispatches and update live via Socket.io.
          </p>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order # or customer name..."
            aria-label="Search orders"
            className="h-10 w-full rounded-lg border border-stone-300 bg-white pr-3 pl-9 text-sm text-[#141413] placeholder:text-stone-400 focus:border-[#1D4ED8] focus:outline-none sm:w-72"
          />
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="mt-10 rounded-xl border border-stone-200 bg-white px-6 py-16 text-center">
          <p className="text-base font-medium text-[#141413]">No orders found</p>
          <p className="mt-1 text-sm text-stone-500">
            Place a multi-vendor order from the catalog or clear your search filter.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {filteredOrders.map((order) => (
            <article
              key={order._id}
              className="overflow-hidden rounded-xl border border-stone-200 bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-stone-50/70 px-6 py-4">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-mono font-semibold tabular-nums text-[#141413]">
                    {order.orderNumber}
                  </span>
                  <span className="text-stone-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-stone-700">
                    {order.customer.fullName}
                  </span>
                  <span className="text-stone-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-stone-500">
                    {order.customer.city}, {order.customer.country}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-stone-500">
                  <span>
                    {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI / Card Paid'}
                  </span>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#141413]">
                    {formatINR(order.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-stone-200">
                {order.vendorFulfillments.map((fulfillment) => {
                  const meta = STATUS_META[fulfillment.status];
                  const StatusIcon = meta.Icon;
                  const stageIndex = PIPELINE.indexOf(fulfillment.status);

                  return (
                    <div key={fulfillment._id} className="p-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-stone-500">
                            <span className="font-semibold text-[#141413]">
                              {fulfillment.vendorName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatINR(fulfillment.subtotal)}
                            </span>
                            {fulfillment.trackingCode && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-[#141413]">
                                  Tracking: {fulfillment.trackingCode}
                                </span>
                              </>
                            )}
                          </div>
                          <div
                            className={`mt-1.5 flex items-center gap-1.5 text-sm font-semibold ${meta.colorClass}`}
                          >
                            <StatusIcon className="h-4 w-4" aria-hidden="true" />
                            <span>{meta.label}</span>
                          </div>
                        </div>

                        {fulfillment.status !== 'cancelled' && (
                          <div className="flex items-center gap-1.5">
                            {PIPELINE.map((stage, idx) => {
                              const reached = idx <= stageIndex;
                              return (
                                <div key={stage} className="flex items-center gap-1.5">
                                  <div
                                    title={stage}
                                    className={`h-2 w-8 rounded-full transition-colors ${
                                      reached ? 'bg-[#1D4ED8]' : 'bg-stone-200'
                                    }`}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <ul className="mt-4 space-y-2 border-t border-stone-100 pt-4">
                        {fulfillment.items.map((item) => (
                          <li
                            key={`${fulfillment._id}_${item.productId}`}
                            className="flex items-center justify-between text-sm"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs tabular-nums text-stone-500">
                                {item.quantity}×
                              </span>
                              <span className="font-medium text-[#141413]">
                                {item.title}
                              </span>
                              <span className="hidden font-mono text-xs text-stone-400 sm:inline">
                                {item.sku}
                              </span>
                            </div>
                            <span className="font-mono text-sm tabular-nums text-stone-700">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
