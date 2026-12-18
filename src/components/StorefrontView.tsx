import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HERO_SHOWCASE_IMAGE } from '../data/seedCatalog';
import type { Product, ProductCategory, Vendor } from '../types/marketplace';
import { formatINR, getDiscountPercent } from '../utils/currency';
import { ProductArtwork } from './ProductArtwork';

interface StorefrontViewProps {
  products: Product[];
  vendors: Vendor[];
  selectedVendorId: string;
  onSelectVendorId: (vendorId: string) => void;
  compareIds: string[];
  onToggleCompare: (productId: string) => void;
  onCompareSimilar: (product: Product) => void;
  onOpenCompareModal: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onOpenSellerHub: () => void;
  onOpenAiGuide: (prefill?: string) => void;
}

const CATEGORIES: ProductCategory[] = [
  'All',
  'Groceries & Pickles',
  'Home Appliances',
  'Home Decor',
  'Kitchen & Ceramics',
  'Lighting & Audio',
];

export function StorefrontView({
  products,
  vendors,
  selectedVendorId,
  onSelectVendorId,
  compareIds,
  onToggleCompare,
  onCompareSimilar,
  onOpenCompareModal,
  onAddToCart,
  onOpenSellerHub,
  onOpenAiGuide,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>(
    'featured'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [pdpQuantity, setPdpQuantity] = useState(1);

  const activeProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      if (!product.isActive) return false;
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }
      if (selectedVendorId !== 'all' && product.vendorId !== selectedVendorId) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          product.title.toLowerCase().includes(q) ||
          product.vendorName.toLowerCase().includes(q) ||
          product.category.toLowerCase().includes(q) ||
          product.sku.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [products, selectedCategory, selectedVendorId, searchQuery, sortBy]);

  const totalInventoryUnits = useMemo(
    () => products.reduce((sum, p) => sum + (p.isActive ? p.stock : 0), 0),
    [products]
  );

  const openProductDetail = (product: Product) => {
    setActiveProduct(product);
    setPdpQuantity(1);
  };

  return (
    <div className="mx-auto max-w-[1360px] px-6 pb-24">
      {/* Section 1: Storefront Hero */}
      <section className="pt-8 pb-10">
        <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-stone-200 bg-white lg:grid-cols-12">
          <div className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-5 lg:p-12">
            <div>
              <p className="text-xs font-medium tracking-wide text-stone-500">
                Indian Multi-Vendor Marketplace · Direct INR Rates
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.2rem,3.5vw,3.4rem)] leading-[1.08] font-medium tracking-tight text-[#141413]">
                Pickles, home decor & appliances at honest studio rates.
              </h1>
              <p className="mt-5 max-w-[46ch] text-[15px] leading-relaxed text-stone-600">
                Buy traditional homemade pickles, whole spices, brass decor, and copper-motor kitchen appliances direct from verified Indian studios—compare rates side by side before checkout.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#catalog-grid"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <span>Shop All Products</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => onOpenAiGuide('Compare best value pickles and kettles in INR')}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-[#141413] transition-colors duration-150 hover:bg-stone-100 whitespace-nowrap shrink-0"
              >
                Ask AI Shopping Guide
              </button>
            </div>
          </div>

          <div className="relative min-h-[300px] bg-[#EFECE6] lg:col-span-7">
            <img
              src={HERO_SHOWCASE_IMAGE}
              alt="Curated marketplace objects including stoneware, lamp, and home audio"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover lg:h-full"
            />
          </div>
        </div>

        {/* Full-width 4-column summary strip directly below hero split */}
        <div className="mt-6 grid grid-cols-2 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-4">
            <p className="text-xs text-stone-500">Verified Sellers</p>
            <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#141413]">
              {vendors.length} Indian Studios
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs text-stone-500">Catalog Range</p>
            <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#141413]">
              ₹215 – ₹3,499
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs text-stone-500">Ready Inventory</p>
            <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#141413]">
              {totalInventoryUnits} Units
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs text-stone-500">Rate Comparison</p>
            <button
              type="button"
              onClick={onOpenCompareModal}
              className="mt-1 text-left text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              Compare Seller Rates ({compareIds.length}) →
            </button>
          </div>
        </div>
      </section>

      {/* Section 2: Filter Bar + 3-Column Product Catalog */}
      <section id="catalog-grid" className="pt-6">
        <div className="flex flex-col gap-5 border-b border-stone-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight text-[#141413] sm:text-3xl">
              Marketplace Catalog
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Select up to 4 items with Compare to view INR rates, MRP savings, and warranties side by side.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pickles, mixers, decor..."
                aria-label="Search catalog"
                className="h-10 w-full rounded-lg border border-stone-300 bg-white pr-3 pl-9 text-sm text-[#141413] placeholder:text-stone-400 focus:border-[#1D4ED8] focus:outline-none sm:w-60"
              />
            </div>

            <select
              value={selectedVendorId}
              onChange={(e) => onSelectVendorId(e.target.value)}
              aria-label="Filter by seller"
              className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm text-[#141413] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="all">All Sellers ({vendors.length})</option>
              {vendors.map((vendor) => (
                <option key={vendor._id} value={vendor._id}>
                  {vendor.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')
              }
              aria-label="Sort products"
              className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm text-[#141413] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Rate: Low to High (₹)</option>
              <option value="price_desc">Rate: High to Low (₹)</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Product categories"
          className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-2"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#141413] text-white'
                    : 'bg-stone-200/60 text-stone-700 hover:bg-stone-200 hover:text-[#141413]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {activeProducts.length === 0 ? (
          <div className="mt-10 rounded-xl border border-stone-200 bg-white px-6 py-16 text-center">
            <p className="text-base font-medium text-[#141413]">
              No matching products found
            </p>
            <p className="mt-1 text-sm text-stone-500">
              Try clearing your search query or switching category and seller filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                onSelectVendorId('all');
                setSearchQuery('');
              }}
              className="mt-5 inline-flex min-h-[40px] items-center rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-[#141413] hover:bg-stone-100"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {activeProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const isCompared = compareIds.includes(product._id);
              const discount = getDiscountPercent(product.price, product.mrp);

              return (
                <article
                  key={product._id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-stone-200 bg-white transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => openProductDetail(product)}
                      className="block aspect-[4/3] w-full overflow-hidden bg-[#EFECE6] text-left"
                    >
                      <ProductArtwork
                        title={product.title}
                        imageUrl={product.imageUrl}
                        svgMotif={product.svgMotif}
                      />
                    </button>

                    <div className="p-5">
                      {/* Unboxed clean metadata */}
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                        <span className="truncate font-medium text-stone-700">
                          {product.vendorName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{product.unitLabel}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openProductDetail(product)}
                        className="mt-2 block text-left"
                      >
                        <h3 className="text-base font-semibold text-[#141413] transition-colors group-hover:text-[#1D4ED8]">
                          {product.title}
                        </h3>
                      </button>
                      <p className="mt-1 line-clamp-2 text-sm text-stone-600">
                        {product.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-stone-100 px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-base font-semibold tabular-nums text-[#141413]">
                            {formatINR(product.price)}
                          </span>
                          {product.mrp && product.mrp > product.price && (
                            <span className="font-mono text-xs tabular-nums text-stone-400 line-through">
                              {formatINR(product.mrp)}
                            </span>
                          )}
                          {discount > 0 && (
                            <span className="text-xs font-semibold text-emerald-700">
                              {discount}% off
                            </span>
                          )}
                        </div>
                        <p
                          className={`mt-0.5 text-xs tabular-nums ${
                            outOfStock
                              ? 'font-medium text-red-700'
                              : product.stock <= 5
                                ? 'font-medium text-amber-700'
                                : 'text-stone-500'
                          }`}
                        >
                          {outOfStock
                            ? 'Out of stock'
                            : `${product.stock} left · ${product.warrantyOrShelfLife}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onAddToCart(product, 1)}
                        className={`inline-flex min-h-[40px] items-center rounded-lg px-4 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                          outOfStock
                            ? 'cursor-not-allowed bg-stone-200 text-stone-500'
                            : 'bg-[#141413] text-white hover:bg-[#1D4ED8]'
                        }`}
                      >
                        {outOfStock ? 'Unavailable' : 'Add to Bag'}
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => onToggleCompare(product._id)}
                        className={`inline-flex items-center gap-1.5 font-medium transition-colors ${
                          isCompared
                            ? 'text-[#1D4ED8]'
                            : 'text-stone-600 hover:text-[#141413]'
                        }`}
                      >
                        {isCompared ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isCompared ? 'Added to Compare' : 'Compare Rate'}</span>
                      </button>

                      {product.compareGroup && (
                        <button
                          type="button"
                          onClick={() => onCompareSimilar(product)}
                          className="font-medium text-stone-500 hover:text-[#1D4ED8]"
                        >
                          Compare Similar →
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Studio Directory Preview */}
      <section className="mt-16 border-t border-stone-200 pt-12">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight text-[#141413]">
              Partner Indian Studios & Sellers
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Each studio manages its own INR pricing, inventory, and shipment dispatch independently.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSellerHub}
            className="text-sm font-semibold text-[#1D4ED8] hover:underline"
          >
            Open Seller Hub →
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {vendors.slice(0, 3).map((vendor) => {
            const vendorItemCount = products.filter(
              (p) => p.vendorId === vendor._id && p.isActive
            ).length;
            return (
              <div
                key={vendor._id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span>
                      {vendor.city}, {vendor.country}
                    </span>
                    <span className="font-mono tabular-nums">
                      Rating {vendor.rating.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#141413]">
                    {vendor.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#1D4ED8]">
                    {vendor.specialty}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-stone-600">
                    {vendor.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4 text-xs text-stone-600">
                  <span className="font-mono tabular-nums">
                    {vendorItemCount} listed products
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectVendorId(vendor._id);
                      document
                        .getElementById('catalog-grid')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="font-semibold text-[#141413] hover:text-[#1D4ED8]"
                  >
                    Filter Seller →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sticky Bottom Compare Bar (only shown when user selects items to compare) */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-xl border border-stone-700 bg-[#141413] px-5 py-3 text-xs text-white shadow-xl">
          <span className="font-medium">
            {compareIds.length} {compareIds.length === 1 ? 'item' : 'items'} selected to compare
          </span>
          <button
            type="button"
            onClick={onOpenCompareModal}
            className="rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            Compare Rates Now
          </button>
        </div>
      )}

      {/* Product Detail Modal */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-xl border border-stone-200 bg-white shadow-xl md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveProduct(null)}
              aria-label="Close product detail"
              className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-[4/3] bg-[#EFECE6] md:col-span-6 md:aspect-auto">
              <ProductArtwork
                title={activeProduct.title}
                imageUrl={activeProduct.imageUrl}
                svgMotif={activeProduct.svgMotif}
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                  <span className="font-medium text-[#141413]">
                    {activeProduct.vendorName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProduct.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{activeProduct.sku}</span>
                </div>

                <h2
                  id="pdp-title"
                  className="mt-3 font-display text-2xl font-medium text-[#141413]"
                >
                  {activeProduct.title}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  {activeProduct.subtitle}
                </p>

                <div className="mt-4 flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[#141413]">
                    {formatINR(activeProduct.price)}
                  </span>
                  {activeProduct.mrp && activeProduct.mrp > activeProduct.price && (
                    <>
                      <span className="font-mono text-sm tabular-nums text-stone-400 line-through">
                        {formatINR(activeProduct.mrp)}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">
                        {getDiscountPercent(activeProduct.price, activeProduct.mrp)}% off
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-stone-600">
                  {activeProduct.description}
                </p>

                <dl className="mt-6 space-y-2.5 border-t border-stone-200 pt-4 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Pack / Spec</dt>
                    <dd className="text-right font-medium text-[#141413]">
                      {activeProduct.unitLabel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Warranty / Shelf Life</dt>
                    <dd className="text-right font-medium text-[#141413]">
                      {activeProduct.warrantyOrShelfLife}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Material</dt>
                    <dd className="text-right font-medium text-[#141413]">
                      {activeProduct.material}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Dimensions</dt>
                    <dd className="text-right font-mono tabular-nums text-[#141413]">
                      {activeProduct.dimensions}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Availability</dt>
                    <dd className="text-right font-mono tabular-nums text-[#141413]">
                      {activeProduct.stock > 0
                        ? `${activeProduct.stock} units · ${activeProduct.leadTime}`
                        : 'Out of stock'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 space-y-3 border-t border-stone-200 pt-5">
                {activeProduct.compareGroup && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeProduct;
                      setActiveProduct(null);
                      onCompareSimilar(target);
                    }}
                    className="flex w-full min-h-[38px] items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-stone-50"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span>Compare Rate with Similar Sellers</span>
                  </button>
                )}

                <div className="flex items-center gap-3">
                  <div className="flex h-11 items-center rounded-lg border border-stone-300 bg-white">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setPdpQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-full w-10 items-center justify-center text-stone-700 hover:bg-stone-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center font-mono text-sm tabular-nums text-[#141413]">
                      {pdpQuantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() =>
                        setPdpQuantity((q) =>
                          Math.min(Math.max(1, activeProduct.stock), q + 1)
                        )
                      }
                      className="flex h-full w-10 items-center justify-center text-stone-700 hover:bg-stone-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={activeProduct.stock <= 0}
                    onClick={() => {
                      onAddToCart(activeProduct, pdpQuantity);
                      setActiveProduct(null);
                    }}
                    className="flex-1 min-h-[44px] rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
                  >
                    {activeProduct.stock <= 0
                      ? 'Out of Stock'
                      : `Add to Bag · ${formatINR(activeProduct.price * pdpQuantity)}`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
