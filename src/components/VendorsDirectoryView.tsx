import { ArrowUpRight, MapPin } from 'lucide-react';
import type { Order, Product, Vendor } from '../types/marketplace';

interface VendorsDirectoryViewProps {
  vendors: Vendor[];
  products: Product[];
  orders: Order[];
  onInspectVendorCatalog: (vendorId: string) => void;
  onOpenSellerAsVendor: (vendorId: string) => void;
}

export function VendorsDirectoryView({
  vendors,
  products,
  orders,
  onInspectVendorCatalog,
  onOpenSellerAsVendor,
}: VendorsDirectoryViewProps) {
  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 pb-20">
      <div className="border-b border-stone-200 pb-6">
        <h1 className="font-display text-3xl font-medium tracking-tight text-[#141413]">
          Independent Studios & Sellers
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-stone-600">
          Every studio operates an autonomous storefront, catalog, and real-time fulfillment pipeline on Mercato Atelier.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {vendors.map((vendor) => {
          const vendorProducts = products.filter((p) => p.vendorId === vendor._id);
          const totalUnits = vendorProducts.reduce((sum, p) => sum + p.stock, 0);
          const vendorFulfillments = orders.flatMap((o) =>
            o.vendorFulfillments.filter((f) => f.vendorId === vendor._id)
          );

          return (
            <article
              key={vendor._id}
              className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-7"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#141413] font-mono text-sm font-semibold text-white">
                    {vendor.monogram}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-stone-500">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {vendor.city}, {vendor.country}
                    </span>
                  </div>
                </div>

                <h2 className="mt-5 font-display text-2xl font-medium text-[#141413]">
                  {vendor.name}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#1D4ED8]">
                  {vendor.specialty}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-stone-600">
                  {vendor.description}
                </p>

                <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-stone-100 pt-5 text-xs">
                  <div>
                    <dt className="text-stone-500">SKUs</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#141413]">
                      {vendorProducts.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-500">Inventory</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#141413]">
                      {totalUnits} units
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-500">Orders</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#141413]">
                      {vendorFulfillments.length}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-stone-100 pt-5">
                <button
                  type="button"
                  onClick={() => onInspectVendorCatalog(vendor._id)}
                  className="flex-1 min-h-[40px] rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-[#141413] hover:bg-stone-100 whitespace-nowrap"
                >
                  View Catalog
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSellerAsVendor(vendor._id)}
                  className="inline-flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#141413] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  <span>Seller Portal</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
