import { ArrowLeftRight, Check, Trash2, X } from 'lucide-react';
import type { Product, Vendor } from '../types/marketplace';
import { formatINR, getDiscountPercent } from '../utils/currency';
import { ProductArtwork } from './ProductArtwork';

interface CompareRatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  compareProducts: Product[];
  allProducts: Product[];
  vendors: Vendor[];
  onRemoveFromCompare: (productId: string) => void;
  onSelectComparePreset: (productIds: string[]) => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function CompareRatesModal({
  isOpen,
  onClose,
  compareProducts,
  allProducts,
  vendors,
  onRemoveFromCompare,
  onSelectComparePreset,
  onAddToCart,
}: CompareRatesModalProps) {
  if (!isOpen) return null;

  const lowestPrice =
    compareProducts.length > 0
      ? Math.min(...compareProducts.map((p) => p.price))
      : 0;

  const presets: Array<{ label: string; group: string }> = [
    { label: 'Pickles (3 Jars)', group: 'mango-pickle' },
    { label: 'Mixer Grinders (2)', group: 'mixer-grinder' },
    { label: 'Electric Kettles (2)', group: 'electric-kettle' },
    { label: 'Home Decor (3)', group: 'home-decor' },
  ];

  const getVendorRating = (vendorId: string) =>
    vendors.find((v) => v._id === vendorId)?.rating ?? 4.8;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Compare product rates across sellers"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <h2 className="font-display text-xl font-medium text-[#141413]">
                Multi-Vendor Rate Comparison
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">
              Compare INR rates, pack specs, warranties, and seller ratings side by side.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close rate comparison"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Preset Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 bg-stone-50/70 px-6 py-3">
          <span className="text-xs font-medium text-stone-500">
            Quick Compare:
          </span>
          {presets.map((preset) => {
            const ids = allProducts
              .filter((p) => p.compareGroup === preset.group && p.isActive)
              .slice(0, 4)
              .map((p) => p._id);
            if (ids.length < 2) return null;
            return (
              <button
                key={preset.group}
                type="button"
                onClick={() => onSelectComparePreset(ids)}
                className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Comparison Table */}
        <div className="flex-1 overflow-auto p-6">
          {compareProducts.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-base font-medium text-[#141413]">
                No products selected for comparison
              </p>
              <p className="mt-1 text-sm text-stone-500">
                Choose a quick comparison preset above or click &ldquo;Compare&rdquo; on any product card in the catalog.
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 align-top">
                  <th className="w-40 py-3 pr-4 text-xs font-medium text-stone-500">
                    Specification
                  </th>
                  {compareProducts.map((product) => {
                    const isBestRate =
                      compareProducts.length > 1 && product.price === lowestPrice;
                    return (
                      <th key={product._id} className="w-56 px-3 pb-4 align-top">
                        <div className="relative overflow-hidden rounded-lg border border-stone-200 bg-[#EFECE6] aspect-[4/3]">
                          <ProductArtwork
                            title={product.title}
                            imageUrl={product.imageUrl}
                            svgMotif={product.svgMotif}
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveFromCompare(product._id)}
                            aria-label={`Remove ${product.title} from comparison`}
                            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-stone-600 shadow-sm hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-3">
                          <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                            <span className="truncate">{product.vendorName}</span>
                            {isBestRate && (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                <Check className="h-3 w-3" />
                                Lowest Rate
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#141413]">
                            {product.title}
                          </p>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                <tr>
                  <td className="py-3 pr-4 font-medium text-stone-500">Rate (INR)</td>
                  {compareProducts.map((product) => {
                    const discount = getDiscountPercent(product.price, product.mrp);
                    return (
                      <td key={product._id} className="px-3 py-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-base font-semibold tabular-nums text-[#141413]">
                            {formatINR(product.price)}
                          </span>
                          {product.mrp && product.mrp > product.price && (
                            <span className="font-mono text-xs tabular-nums text-stone-400 line-through">
                              {formatINR(product.mrp)}
                            </span>
                          )}
                        </div>
                        {discount > 0 && (
                          <p className="mt-0.5 font-medium text-emerald-700">
                            Save {formatINR((product.mrp || 0) - product.price)} ({discount}% off)
                          </p>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-stone-500">Pack / Spec</td>
                  {compareProducts.map((product) => (
                    <td key={product._id} className="px-3 py-3 font-medium text-[#141413]">
                      {product.unitLabel}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-stone-500">
                    Warranty / Shelf Life
                  </td>
                  {compareProducts.map((product) => (
                    <td key={product._id} className="px-3 py-3 text-stone-700">
                      {product.warrantyOrShelfLife}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-stone-500">Seller Rating</td>
                  {compareProducts.map((product) => (
                    <td
                      key={product._id}
                      className="px-3 py-3 font-mono tabular-nums text-[#141413]"
                    >
                      {getVendorRating(product.vendorId).toFixed(1)} / 5.0
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-stone-500">Dispatch</td>
                  {compareProducts.map((product) => (
                    <td key={product._id} className="px-3 py-3 text-stone-700">
                      {product.leadTime}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-stone-500">Material</td>
                  {compareProducts.map((product) => (
                    <td key={product._id} className="px-3 py-3 text-stone-600">
                      {product.material}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-stone-500">Availability</td>
                  {compareProducts.map((product) => (
                    <td
                      key={product._id}
                      className={`px-3 py-3 font-mono tabular-nums ${
                        product.stock > 0 ? 'text-stone-700' : 'font-semibold text-red-700'
                      }`}
                    >
                      {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 pr-4 font-medium text-stone-500">Action</td>
                  {compareProducts.map((product) => (
                    <td key={product._id} className="px-3 py-4">
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => onAddToCart(product, 1)}
                        className="w-full min-h-[38px] rounded-lg bg-[#141413] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
                      >
                        {product.stock <= 0
                          ? 'Unavailable'
                          : `Add · ${formatINR(product.price)}`}
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
