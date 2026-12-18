import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CartItem, CreateOrderInput } from '../types/marketplace';
import { formatINR } from '../utils/currency';
import { ProductArtwork } from './ProductArtwork';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: (input: CreateOrderInput) => Promise<void>;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout'>('bag');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('India');
  const [paymentMethod, setPaymentMethod] = useState<'upi_card' | 'cod'>('upi_card');

  const groupedByVendor = useMemo(() => {
    const groups = new Map<
      string,
      { vendorId: string; vendorName: string; items: CartItem[]; subtotal: number }
    >();
    for (const item of items) {
      const existing = groups.get(item.vendorId);
      if (existing) {
        existing.items.push(item);
        existing.subtotal += item.price * item.quantity;
      } else {
        groups.set(item.vendorId, {
          vendorId: item.vendorId,
          vendorName: item.vendorName,
          items: [item],
          subtotal: item.price * item.quantity,
        });
      }
    }
    return Array.from(groups.values());
  }, [items]);

  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  if (!isOpen) return null;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onCheckout({
        customer: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
        paymentMethod,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
      });
      setStep('bag');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to place order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag and multi-vendor checkout"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-stone-200 bg-[#FAF9F7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-medium text-[#141413]">
              {step === 'bag' ? 'Shopping Bag' : 'Multi-Vendor Checkout'}
            </h2>
            <p className="text-xs text-stone-500">
              {groupedByVendor.length <= 1
                ? 'Direct studio dispatch · Free delivery above ₹499'
                : `Split across ${groupedByVendor.length} independent Indian studios`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-base font-medium text-[#141413]">
                Your bag is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-stone-500">
                Add pickles, groceries, decor, or appliances from any seller to test split-vendor checkout.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-[40px] rounded-lg bg-[#141413] px-5 py-2 text-sm font-medium text-white hover:bg-stone-800"
              >
                Continue Shopping
              </button>
            </div>
          ) : step === 'bag' ? (
            <div className="space-y-6">
              {groupedByVendor.map((group) => (
                <div
                  key={group.vendorId}
                  className="overflow-hidden rounded-xl border border-stone-200 bg-white"
                >
                  <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/70 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-[#141413]">
                      Fulfilled by {group.vendorName}
                    </span>
                    <span className="font-mono tabular-nums text-stone-600">
                      {formatINR(group.subtotal)}
                    </span>
                  </div>

                  <ul className="divide-y divide-stone-100">
                    {group.items.map((item) => (
                      <li key={item.productId} className="flex gap-4 p-4">
                        <div className="h-18 w-20 shrink-0 overflow-hidden rounded-lg bg-[#EFECE6]">
                          <ProductArtwork
                            title={item.title}
                            imageUrl={item.imageUrl}
                            svgMotif={item.svgMotif}
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[#141413]">
                                {item.title}
                              </p>
                              <p className="font-mono text-xs text-stone-500">
                                {item.sku}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId)}
                              aria-label={`Remove ${item.title}`}
                              className="p-1 text-stone-400 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center rounded-md border border-stone-200">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() =>
                                  onUpdateQuantity(item.productId, item.quantity - 1)
                                }
                                className="flex h-7 w-7 items-center justify-center text-stone-600 hover:bg-stone-100"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-7 text-center font-mono text-xs tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() =>
                                  onUpdateQuantity(
                                    item.productId,
                                    Math.min(item.maxStock, item.quantity + 1)
                                  )
                                }
                                className="flex h-7 w-7 items-center justify-center text-stone-600 hover:bg-stone-100"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="font-mono text-sm font-medium tabular-nums text-[#141413]">
                              {formatINR(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <form
              id="checkout-form"
              onSubmit={handleCheckoutSubmit}
              className="space-y-4"
            >
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                  {error}
                </div>
              )}

              <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Recipient & Delivery Address
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Full Name
                    </label>
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Mehta"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Email
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav@example.in"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Phone
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Street Address
                    </label>
                    <input
                      required
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="24 Residency Road, Ashok Nagar"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      City
                    </label>
                    <input
                      required
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      PIN Code
                    </label>
                    <input
                      required
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="560025"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Country
                    </label>
                    <input
                      required
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Payment Method
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi_card')}
                    className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      paymentMethod === 'upi_card'
                        ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    UPI / Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    Cash on Delivery (COD)
                  </button>
                </div>
                <p className="text-xs text-stone-500">
                  Pay {formatINR(totalAmount)} inclusive of GST. Order routes directly to{' '}
                  {groupedByVendor.length}{' '}
                  {groupedByVendor.length === 1 ? 'studio' : 'studios'} upon confirmation.
                </p>
              </div>
            </form>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-6 py-5">
            <div className="mb-4 flex items-center justify-between text-sm">
              <span className="text-stone-600">Total Payable (Incl. GST)</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-[#141413]">
                {formatINR(totalAmount)}
              </span>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full min-h-[44px] rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-[#141413] hover:bg-stone-100"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 min-h-[44px] rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                >
                  {submitting
                    ? 'Submitting Order...'
                    : `Confirm Order · ${formatINR(totalAmount)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
