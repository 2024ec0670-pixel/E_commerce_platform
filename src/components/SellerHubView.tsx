import {
  Box,
  CheckCircle2,
  ClipboardList,
  Database,
  Edit3,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  BackendConfig,
  CreateProductInput,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  SocketConnectionStatus,
  SvgMotif,
  UpdateFulfillmentInput,
  UpdateProductInput,
  Vendor,
} from '../types/marketplace';
import { formatINR } from '../utils/currency';
import { ProductArtwork } from './ProductArtwork';

export interface RealtimeLogEntry {
  id: string;
  event: string;
  summary: string;
  timestamp: string;
}

interface SellerHubViewProps {
  vendors: Vendor[];
  activeVendorId: string;
  onSelectVendor: (vendorId: string) => void;
  products: Product[];
  orders: Order[];
  backendConfig: BackendConfig;
  socketStatus: SocketConnectionStatus;
  eventLog: RealtimeLogEntry[];
  onCreateProduct: (input: CreateProductInput) => Promise<void>;
  onUpdateProduct: (productId: string, input: UpdateProductInput) => Promise<void>;
  onDeleteProduct: (productId: string, vendorId: string) => Promise<void>;
  onUpdateFulfillment: (input: UpdateFulfillmentInput) => Promise<void>;
  onRegisterVendor: (payload: {
    name: string;
    city: string;
    country: string;
    specialty: string;
    description: string;
    email: string;
    password: string;
  }) => Promise<void>;
  onSaveBackendConfig: (next: BackendConfig) => void;
  onTestBackendHealth: (apiUrl: string) => Promise<{ ok: boolean; message: string }>;
  onResetDemoData: () => void;
}

type SellerSection = 'overview' | 'products' | 'orders' | 'backend';

const PRODUCT_CATEGORIES: Array<Exclude<ProductCategory, 'All'>> = [
  'Groceries & Pickles',
  'Home Appliances',
  'Home Decor',
  'Kitchen & Ceramics',
  'Lighting & Audio',
];

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export function SellerHubView({
  vendors,
  activeVendorId,
  onSelectVendor,
  products,
  orders,
  backendConfig,
  socketStatus,
  eventLog,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateFulfillment,
  onRegisterVendor,
  onSaveBackendConfig,
  onTestBackendHealth,
  onResetDemoData,
}: SellerHubViewProps) {
  const [section, setSection] = useState<SellerSection>('products');
  const [productSearch, setProductSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] =
    useState<Exclude<ProductCategory, 'All'>>('Groceries & Pickles');
  const [formPrice, setFormPrice] = useState('249');
  const [formMrp, setFormMrp] = useState('299');
  const [formUnitLabel, setFormUnitLabel] = useState('500g Glass Jar');
  const [formWarranty, setFormWarranty] = useState('12 Months Shelf Life');
  const [formStock, setFormStock] = useState('20');
  const [formSku, setFormSku] = useState('');
  const [formMaterial, setFormMaterial] = useState('Food-Grade Glass Jar');
  const [formDimensions, setFormDimensions] = useState('90 × 90 × 135 mm');
  const [formLeadTime, setFormLeadTime] = useState('Dispatches in 24h');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formSvgMotif, setFormSvgMotif] = useState<SvgMotif>('pickle');
  const [savingProduct, setSavingProduct] = useState(false);

  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [vndName, setVndName] = useState('');
  const [vndCity, setVndCity] = useState('');
  const [vndCountry, setVndCountry] = useState('India');
  const [vndSpecialty, setVndSpecialty] = useState('');
  const [vndDescription, setVndDescription] = useState('');
  const [vndEmail, setVndEmail] = useState('');
  const [vndPassword, setVndPassword] = useState('');
  const [registeringVendor, setRegisteringVendor] = useState(false);

  const [modeDraft, setModeDraft] = useState(backendConfig.mode);
  const [apiUrlDraft, setApiUrlDraft] = useState(backendConfig.apiUrl);
  const [socketUrlDraft, setSocketUrlDraft] = useState(backendConfig.socketUrl);
  const [tokenDraft, setTokenDraft] = useState(backendConfig.authToken || '');
  const [healthFeedback, setHealthFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  const activeVendor = useMemo(
    () => vendors.find((v) => v._id === activeVendorId) || vendors[0],
    [vendors, activeVendorId]
  );

  const vendorProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.vendorId !== activeVendor?._id) return false;
      if (productSearch.trim()) {
        const q = productSearch.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, activeVendor, productSearch]);

  const vendorOrders = useMemo(() => {
    if (!activeVendor) return [];
    const list: Array<{
      order: Order;
      fulfillment: Order['vendorFulfillments'][number];
    }> = [];

    for (const order of orders) {
      for (const fulfillment of order.vendorFulfillments) {
        if (fulfillment.vendorId === activeVendor._id) {
          if (
            orderStatusFilter === 'all' ||
            fulfillment.status === orderStatusFilter
          ) {
            list.push({ order, fulfillment });
          }
        }
      }
    }
    return list;
  }, [orders, activeVendor, orderStatusFilter]);

  const metrics = useMemo(() => {
    if (!activeVendor) {
      return { revenue: 0, openOrders: 0, lowStock: 0, totalSkus: 0 };
    }
    const allVendorFulfillments = orders.flatMap((o) =>
      o.vendorFulfillments.filter((f) => f.vendorId === activeVendor._id)
    );
    const revenue = allVendorFulfillments
      .filter((f) => f.status !== 'cancelled')
      .reduce((sum, f) => sum + f.subtotal, 0);
    const openOrders = allVendorFulfillments.filter(
      (f) => f.status === 'pending' || f.status === 'confirmed' || f.status === 'packed'
    ).length;
    const allSkus = products.filter((p) => p.vendorId === activeVendor._id);
    const lowStock = allSkus.filter((p) => p.stock <= 5).length;
    return {
      revenue,
      openOrders,
      lowStock,
      totalSkus: allSkus.length,
    };
  }, [activeVendor, orders, products]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormTitle('');
    setFormSubtitle('');
    setFormDescription('');
    setFormCategory('Groceries & Pickles');
    setFormPrice('249');
    setFormMrp('299');
    setFormUnitLabel('500g Glass Jar');
    setFormWarranty('12 Months Shelf Life');
    setFormStock('20');
    setFormSku(
      `${activeVendor?.monogram || 'SKU'}-${Math.floor(100 + Math.random() * 899)}`
    );
    setFormMaterial('Food-Grade Glass Jar');
    setFormDimensions('90 × 90 × 135 mm');
    setFormLeadTime('Dispatches in 24h');
    setFormImageUrl('');
    setFormSvgMotif('pickle');
    setIsProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormTitle(product.title);
    setFormSubtitle(product.subtitle);
    setFormDescription(product.description);
    setFormCategory(product.category);
    setFormPrice(String(product.price));
    setFormMrp(product.mrp ? String(product.mrp) : '');
    setFormUnitLabel(product.unitLabel);
    setFormWarranty(product.warrantyOrShelfLife);
    setFormStock(String(product.stock));
    setFormSku(product.sku);
    setFormMaterial(product.material);
    setFormDimensions(product.dimensions);
    setFormLeadTime(product.leadTime);
    setFormImageUrl(product.imageUrl || '');
    setFormSvgMotif(product.svgMotif || 'tray');
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVendor) return;
    setSavingProduct(true);
    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct._id, {
          title: formTitle.trim(),
          subtitle: formSubtitle.trim(),
          description: formDescription.trim(),
          category: formCategory,
          price: Number(formPrice),
          mrp: formMrp ? Number(formMrp) : undefined,
          unitLabel: formUnitLabel.trim(),
          warrantyOrShelfLife: formWarranty.trim(),
          stock: Math.max(0, Number(formStock)),
          dimensions: formDimensions.trim(),
          material: formMaterial.trim(),
          leadTime: formLeadTime.trim(),
        });
      } else {
        await onCreateProduct({
          vendorId: activeVendor._id,
          title: formTitle.trim(),
          subtitle: formSubtitle.trim(),
          description: formDescription.trim(),
          category: formCategory,
          price: Number(formPrice),
          mrp: formMrp ? Number(formMrp) : undefined,
          unitLabel: formUnitLabel.trim(),
          warrantyOrShelfLife: formWarranty.trim(),
          stock: Math.max(0, Number(formStock)),
          sku: formSku.trim(),
          dimensions: formDimensions.trim(),
          material: formMaterial.trim(),
          leadTime: formLeadTime.trim(),
          imageUrl: formImageUrl.trim() || undefined,
          svgMotif: formSvgMotif,
        });
      }
      setIsProductModalOpen(false);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleRegisterVendorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisteringVendor(true);
    try {
      await onRegisterVendor({
        name: vndName.trim(),
        city: vndCity.trim(),
        country: vndCountry.trim(),
        specialty: vndSpecialty.trim(),
        description: vndDescription.trim(),
        email: vndEmail.trim(),
        password: vndPassword,
      });
      setIsVendorModalOpen(false);
      setVndName('');
      setVndCity('');
      setVndCountry('India');
      setVndSpecialty('');
      setVndDescription('');
      setVndEmail('');
      setVndPassword('');
    } finally {
      setRegisteringVendor(false);
    }
  };

  const navItems: Array<{
    id: SellerSection;
    label: string;
    Icon: typeof LayoutDashboard;
  }> = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'products', label: 'Products & Stock', Icon: Box },
    { id: 'orders', label: 'Vendor Orders', Icon: ClipboardList },
    { id: 'backend', label: 'Backend Sync', Icon: Database },
  ];

  return (
    <div className="mx-auto flex max-w-[1360px] flex-col gap-8 px-6 py-8 pb-20 lg:flex-row">
      {/* Left Sidebar (260px) */}
      <aside className="w-full shrink-0 lg:w-[260px]">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <label
            htmlFor="seller-account-select"
            className="block text-xs font-medium text-stone-500"
          >
            Active Seller Account
          </label>
          <select
            id="seller-account-select"
            value={activeVendor?._id || ''}
            onChange={(e) => onSelectVendor(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-[#141413] focus:border-[#1D4ED8] focus:outline-none"
          >
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name} ({v.city})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsVendorModalOpen(true)}
            className="mt-2.5 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Onboard New Studio</span>
          </button>

          <nav aria-label="Seller workspace navigation" className="mt-5 space-y-1 border-t border-stone-100 pt-4">
            {navItems.map(({ id, label, Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#141413] text-white'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-[#141413]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {id === 'orders' && metrics.openOrders > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-stone-300' : 'text-[#1D4ED8]'
                      }`}
                    >
                      {metrics.openOrders}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-5 border-t border-stone-100 pt-4 text-xs">
            <div className="flex items-center justify-between text-stone-500">
              <span>Sync Transport</span>
              <span className="font-mono text-[11px] font-medium text-[#141413]">
                {backendConfig.mode === 'remote' ? 'Socket.io' : 'Local Bus'}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-stone-500">
              <span>State</span>
              <span
                className={`font-medium ${
                  socketStatus === 'connected'
                    ? 'text-emerald-700'
                    : socketStatus === 'error'
                      ? 'text-red-700'
                      : 'text-amber-700'
                }`}
              >
                {socketStatus === 'connected'
                  ? 'Connected'
                  : socketStatus === 'connecting'
                    ? 'Connecting...'
                    : socketStatus === 'error'
                      ? 'Unreachable'
                      : 'Disconnected'}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace Viewport */}
      <main className="min-w-0 flex-1">
        <div className="flex flex-col gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-stone-500">
              Seller Hub / {activeVendor?.name}
            </p>
            <h1 className="mt-1 font-display text-2xl font-medium text-[#141413]">
              {section === 'overview' && 'Studio Operations Overview'}
              {section === 'products' && 'Catalog & INR Inventory Ledger'}
              {section === 'orders' && 'Incoming Order Fulfillments'}
              {section === 'backend' && 'Node.js, MongoDB & Socket.io Sync'}
            </h1>
          </div>

          {section === 'products' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Product</span>
            </button>
          )}
        </div>

        {/* OVERVIEW SECTION */}
        {section === 'overview' && (
          <div className="mt-6 space-y-8">
            <div className="grid grid-cols-2 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="p-5">
                <p className="text-xs text-stone-500">Gross Studio Revenue</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#141413]">
                  {formatINR(metrics.revenue)}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-stone-500">Active Fulfillments</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#141413]">
                  {metrics.openOrders}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-stone-500">Published SKUs</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#141413]">
                  {metrics.totalSkus}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-stone-500">Low Stock Alerts (≤5)</p>
                <p
                  className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                    metrics.lowStock > 0 ? 'text-amber-700' : 'text-[#141413]'
                  }`}
                >
                  {metrics.lowStock}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white">
              <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
                <h2 className="text-sm font-semibold text-[#141413]">
                  Recent Real-Time Event Activity
                </h2>
                <span className="text-xs text-stone-500">
                  Live storefront & order mutations
                </span>
              </div>
              {eventLog.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-stone-500">
                  No socket events captured yet in this session. Create a product, adjust stock, or place an order to watch live broadcasts.
                </div>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {eventLog.slice(0, 8).map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-[#1D4ED8]">
                          {entry.event}
                        </span>
                        <span className="text-stone-700">{entry.summary}</span>
                      </div>
                      <span className="font-mono tabular-nums text-stone-400">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS & INVENTORY SECTION */}
        {section === 'products' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filter studio SKUs..."
                  className="h-10 w-full rounded-lg border border-stone-300 bg-white pr-3 pl-9 text-sm focus:border-[#1D4ED8] focus:outline-none sm:w-72"
                />
              </div>
              <p className="text-xs text-stone-500">
                INR rates and stock changes broadcast immediately to the buyer storefront.
              </p>
            </div>

            {vendorProducts.length === 0 ? (
              <div className="rounded-xl border border-stone-200 bg-white px-6 py-16 text-center">
                <p className="text-base font-medium text-[#141413]">
                  No products listed for {activeVendor?.name}
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  Publish your first listing to make it immediately purchasable in the catalog.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add First Product</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50/70 text-xs font-medium text-stone-500">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Rate (INR)</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-4 py-3">Listing</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {vendorProducts.map((product) => (
                      <tr
                        key={product._id}
                        className="transition-colors hover:bg-stone-50/70"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-12 shrink-0 overflow-hidden rounded bg-[#EFECE6]">
                              <ProductArtwork
                                title={product.title}
                                imageUrl={product.imageUrl}
                                svgMotif={product.svgMotif}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#141413]">
                                {product.title}
                              </p>
                              <p className="truncate text-xs text-stone-500">
                                {product.unitLabel} · {product.leadTime}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-stone-600">
                          {product.sku}
                        </td>
                        <td className="px-4 py-3 text-xs text-stone-600">
                          {product.category}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#141413]">
                          {formatINR(product.price)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Decrease stock for ${product.title}`}
                              onClick={() =>
                                void onUpdateProduct(product._id, {
                                  stock: Math.max(0, product.stock - 1),
                                })
                              }
                              className="flex h-7 w-7 items-center justify-center rounded border border-stone-200 text-xs text-stone-600 hover:bg-stone-100"
                            >
                              -
                            </button>
                            <span
                              className={`w-8 text-center font-mono text-xs font-semibold tabular-nums ${
                                product.stock === 0
                                  ? 'text-red-700'
                                  : product.stock <= 5
                                    ? 'text-amber-700'
                                    : 'text-[#141413]'
                              }`}
                            >
                              {product.stock}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase stock for ${product.title}`}
                              onClick={() =>
                                void onUpdateProduct(product._id, {
                                  stock: product.stock + 1,
                                })
                              }
                              className="flex h-7 w-7 items-center justify-center rounded border border-stone-200 text-xs text-stone-600 hover:bg-stone-100"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateProduct(product._id, {
                                isActive: !product.isActive,
                              })
                            }
                            className={`font-medium ${
                              product.isActive
                                ? 'text-emerald-700'
                                : 'text-stone-400'
                            }`}
                          >
                            {product.isActive ? 'Published' : 'Hidden'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              aria-label={`Edit ${product.title}`}
                              className="p-1.5 text-stone-500 hover:text-[#1D4ED8]"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onDeleteProduct(product._id, product.vendorId)
                              }
                              aria-label={`Delete ${product.title}`}
                              className="p-1.5 text-stone-500 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ORDERS FULFILLMENT SECTION */}
        {section === 'orders' && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {['all', ...ORDER_STATUSES].map((status) => {
                  const active = orderStatusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderStatusFilter(status)}
                      className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap ${
                        active
                          ? 'bg-[#141413] text-white'
                          : 'bg-stone-200/70 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            {vendorOrders.length === 0 ? (
              <div className="rounded-xl border border-stone-200 bg-white px-6 py-16 text-center">
                <p className="text-base font-medium text-[#141413]">
                  No incoming orders matching this filter
                </p>
                <p className="mt-1 text-sm text-stone-500">
                  When a buyer checks out items from {activeVendor?.name}, their split fulfillment ticket arrives here in real time.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {vendorOrders.map(({ order, fulfillment }) => {
                  const trackingVal =
                    trackingDrafts[fulfillment._id] ??
                    fulfillment.trackingCode ??
                    '';
                  return (
                    <article
                      key={fulfillment._id}
                      className="rounded-xl border border-stone-200 bg-white p-6"
                    >
                      <div className="flex flex-col gap-4 border-b border-stone-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                            <span className="font-mono font-semibold text-[#141413]">
                              {order.orderNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{order.customer.fullName}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {order.customer.street}, {order.customer.city},{' '}
                              {order.customer.country}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-stone-500">
                            Contact: {order.customer.email} · {order.customer.phone} ·{' '}
                            {order.paymentMethod === 'cod'
                              ? 'Cash on Delivery'
                              : 'UPI / Card Paid'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="text"
                            value={trackingVal}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [fulfillment._id]: e.target.value,
                              }))
                            }
                            placeholder="Courier tracking code"
                            aria-label="Courier tracking code"
                            className="h-9 w-44 rounded-lg border border-stone-300 px-3 font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                          />
                          <select
                            value={fulfillment.status}
                            aria-label={`Update order status for ${order.orderNumber}`}
                            onChange={(e) =>
                              void onUpdateFulfillment({
                                orderId: order._id,
                                fulfillmentId: fulfillment._id,
                                vendorId: fulfillment.vendorId,
                                status: e.target.value as OrderStatus,
                                trackingCode: trackingVal.trim() || undefined,
                              })
                            }
                            className="h-9 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold capitalize text-[#141413] focus:border-[#1D4ED8] focus:outline-none"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <ul className="space-y-1.5 text-sm">
                          {fulfillment.items.map((item) => (
                            <li
                              key={`${fulfillment._id}_${item.productId}`}
                              className="flex items-center gap-3"
                            >
                              <span className="font-mono text-xs tabular-nums text-stone-500">
                                {item.quantity}×
                              </span>
                              <span className="font-medium text-[#141413]">
                                {item.title}
                              </span>
                              <span className="font-mono text-xs text-stone-400">
                                {item.sku}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="text-right">
                          <p className="text-xs text-stone-500">Studio Payout</p>
                          <p className="font-mono text-base font-semibold tabular-nums text-[#141413]">
                            {formatINR(fulfillment.subtotal)}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* BACKEND SYNC COORDINATION SECTION */}
        {section === 'backend' && (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <h2 className="text-base font-semibold text-[#141413]">
                API & Socket.io Server Configuration
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                Use Local Preview Mode while developing, or connect directly to your Node.js + Express + MongoDB + Socket.io server built in Antigravity.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setModeDraft('local')}
                  className={`rounded-lg border p-4 text-left transition-colors ${
                    modeDraft === 'local'
                      ? 'border-[#1D4ED8] bg-blue-50/70'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#141413]">
                    Local Cross-Tab Preview Mode
                  </p>
                  <p className="mt-1 text-xs text-stone-600">
                    Persists in browser storage and syncs live across open tabs via BroadcastChannel.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setModeDraft('remote')}
                  className={`rounded-lg border p-4 text-left transition-colors ${
                    modeDraft === 'remote'
                      ? 'border-[#1D4ED8] bg-blue-50/70'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#141413]">
                    Remote Node.js + MongoDB + Socket.io
                  </p>
                  <p className="mt-1 text-xs text-stone-600">
                    Sends REST requests to your Express routes and subscribes to Socket.io rooms.
                  </p>
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Express API Base URL
                  </label>
                  <input
                    type="url"
                    value={apiUrlDraft}
                    onChange={(e) => setApiUrlDraft(e.target.value)}
                    placeholder="http://localhost:5000/api"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Socket.io Server URL
                  </label>
                  <input
                    type="url"
                    value={socketUrlDraft}
                    onChange={(e) => setSocketUrlDraft(e.target.value)}
                    placeholder="http://localhost:5000"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Vendor JWT Bearer Token (Optional)
                  </label>
                  <input
                    type="text"
                    value={tokenDraft}
                    onChange={(e) => setTokenDraft(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              {healthFeedback && (
                <div
                  className={`mt-4 flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs ${
                    healthFeedback.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{healthFeedback.message}</span>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveBackendConfig({
                        mode: modeDraft,
                        apiUrl: apiUrlDraft.trim(),
                        socketUrl: socketUrlDraft.trim(),
                        authToken: tokenDraft.trim(),
                      })
                    }
                    className="min-h-[40px] rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Apply Connection Settings
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setHealthFeedback(null);
                      try {
                        const res = await onTestBackendHealth(apiUrlDraft);
                        setHealthFeedback(res);
                      } catch (err) {
                        setHealthFeedback({
                          ok: false,
                          message:
                            err instanceof Error
                              ? err.message
                              : 'Unable to reach /health endpoint',
                        });
                      }
                    }}
                    className="min-h-[40px] rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-stone-100"
                  >
                    Test /api/health
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Reset Local Seed Data</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={editingProduct ? 'Edit product' : 'Create product'}
          onClick={() => setIsProductModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-stone-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 className="font-display text-xl font-medium text-[#141413]">
                {editingProduct ? 'Edit Product' : `New Listing · ${activeVendor?.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Product Title
                  </label>
                  <input
                    required
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Homemade Mango Avakaya Pickle"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Subtitle
                  </label>
                  <input
                    required
                    type="text"
                    value={formSubtitle}
                    onChange={(e) => setFormSubtitle(e.target.value)}
                    placeholder="Sun-cured raw mango with cold-pressed sesame oil"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) =>
                      setFormCategory(
                        e.target.value as Exclude<ProductCategory, 'All'>
                      )
                    }
                    className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    SKU
                  </label>
                  <input
                    required
                    disabled={Boolean(editingProduct)}
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm uppercase disabled:bg-stone-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Selling Rate (INR ₹)
                  </label>
                  <input
                    required
                    min="1"
                    step="1"
                    type="number"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    MRP (INR ₹, Optional)
                  </label>
                  <input
                    min="0"
                    step="1"
                    type="number"
                    value={formMrp}
                    onChange={(e) => setFormMrp(e.target.value)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Pack / Spec Label
                  </label>
                  <input
                    required
                    type="text"
                    value={formUnitLabel}
                    onChange={(e) => setFormUnitLabel(e.target.value)}
                    placeholder="500g Glass Jar or 750W · 3 Jars"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Warranty / Shelf Life
                  </label>
                  <input
                    required
                    type="text"
                    value={formWarranty}
                    onChange={(e) => setFormWarranty(e.target.value)}
                    placeholder="12 Months Shelf Life or 2 Yr Warranty"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Stock Units
                  </label>
                  <input
                    required
                    min="0"
                    type="number"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Material
                  </label>
                  <input
                    required
                    type="text"
                    value={formMaterial}
                    onChange={(e) => setFormMaterial(e.target.value)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Dimensions
                  </label>
                  <input
                    required
                    type="text"
                    value={formDimensions}
                    onChange={(e) => setFormDimensions(e.target.value)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                {!editingProduct && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-600">
                        Dispatch Lead Time
                      </label>
                      <input
                        type="text"
                        value={formLeadTime}
                        onChange={(e) => setFormLeadTime(e.target.value)}
                        className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-600">
                        Illustration Plate
                      </label>
                      <select
                        value={formSvgMotif}
                        onChange={(e) =>
                          setFormSvgMotif(e.target.value as SvgMotif)
                        }
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                      >
                        <option value="pickle">Pickle Jar</option>
                        <option value="grocery">Grocery / Oil Bottle</option>
                        <option value="appliance">Mixer / Grinder</option>
                        <option value="kettle">Electric Kettle</option>
                        <option value="iron">Steam Iron</option>
                        <option value="tray">Stone / Brass Decor</option>
                        <option value="stand">Serving Tray</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-stone-600">
                        Image URL (Optional)
                      </label>
                      <input
                        type="text"
                        value={formImageUrl}
                        onChange={(e) => setFormImageUrl(e.target.value)}
                        placeholder="/src/assets/images/..."
                        className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </>
                )}
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Describe ingredients, wattage, craftsmanship, or specifications..."
                    className="w-full rounded-lg border border-stone-300 p-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-stone-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="min-h-[40px] rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-[#141413] hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="min-h-[40px] rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {savingProduct
                    ? 'Saving...'
                    : editingProduct
                      ? 'Save Changes'
                      : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ONBOARD NEW STUDIO MODAL */}
      {isVendorModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Onboard new studio"
          onClick={() => setIsVendorModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-stone-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 className="font-display text-xl font-medium text-[#141413]">
                Register Independent Studio
              </h2>
              <button
                type="button"
                onClick={() => setIsVendorModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterVendorSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Studio Name
                  </label>
                  <input
                    required
                    type="text"
                    value={vndName}
                    onChange={(e) => setVndName(e.target.value)}
                    placeholder="Malnad Pantry & Pickles"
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
                    value={vndCity}
                    onChange={(e) => setVndCity(e.target.value)}
                    placeholder="Mysuru"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Country
                  </label>
                  <input
                    required
                    type="text"
                    value={vndCountry}
                    onChange={(e) => setVndCountry(e.target.value)}
                    placeholder="India"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Specialty
                  </label>
                  <input
                    required
                    type="text"
                    value={vndSpecialty}
                    onChange={(e) => setVndSpecialty(e.target.value)}
                    placeholder="Homemade Pickles & Organic Groceries"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Studio Email
                  </label>
                  <input
                    required
                    type="email"
                    value={vndEmail}
                    onChange={(e) => setVndEmail(e.target.value)}
                    placeholder="seller@example.in"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Password
                  </label>
                  <input
                    required
                    type="password"
                    value={vndPassword}
                    onChange={(e) => setVndPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Studio Bio
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={vndDescription}
                    onChange={(e) => setVndDescription(e.target.value)}
                    placeholder="Small-batch studio offering..."
                    className="w-full rounded-lg border border-stone-300 p-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-stone-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsVendorModalOpen(false)}
                  className="min-h-[40px] rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-[#141413] hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registeringVendor}
                  className="min-h-[40px] rounded-lg bg-[#141413] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  {registeringVendor ? 'Creating...' : 'Create Studio Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
