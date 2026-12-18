import { Bot, CheckCircle2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AiGuideDrawer } from './components/AiGuideDrawer';
import { CartDrawer } from './components/CartDrawer';
import { CompareRatesModal } from './components/CompareRatesModal';
import { Navbar, type AppRoute } from './components/Navbar';
import { OrderTrackingView } from './components/OrderTrackingView';
import { SellerHubView, type RealtimeLogEntry } from './components/SellerHubView';
import { StorefrontView } from './components/StorefrontView';
import { SupportFaqView } from './components/SupportFaqView';
import { VendorsDirectoryView } from './components/VendorsDirectoryView';
import {
  getStoredBackendConfig,
  marketplaceApi,
  saveBackendConfig,
} from './services/marketplaceApi';
import { socketService } from './services/socketService';
import type {
  BackendConfig,
  CartItem,
  CreateOrderInput,
  CreateProductInput,
  CustomerQuery,
  Order,
  Product,
  SocketConnectionStatus,
  UpdateFulfillmentInput,
  UpdateProductInput,
  Vendor,
} from './types/marketplace';
import { formatINR } from './utils/currency';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('catalog');
  const [backendConfig, setBackendConfig] = useState<BackendConfig>(() =>
    getStoredBackendConfig()
  );
  const [socketStatus, setSocketStatus] = useState<SocketConnectionStatus>(() =>
    socketService.getStatus()
  );

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [queries, setQueries] = useState<CustomerQuery[]>(() =>
    marketplaceApi.getCustomerQueries()
  );
  const [activeVendorId, setActiveVendorId] = useState<string>('vnd_deccan');
  const [catalogVendorFilter, setCatalogVendorFilter] = useState<string>('all');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Rate comparison state
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Interactive AI Guide Chatbot state
  const [isAiGuideOpen, setIsAiGuideOpen] = useState(false);
  const [aiPrefillPrompt, setAiPrefillPrompt] = useState<string | null>(null);

  const [highlightedOrderNumber, setHighlightedOrderNumber] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [eventLog, setEventLog] = useState<RealtimeLogEntry[]>([]);

  const pushToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const appendLog = useCallback((event: string, summary: string) => {
    setEventLog((prev) => [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        event,
        summary,
        timestamp: new Date().toISOString(),
      },
      ...prev.slice(0, 29),
    ]);
  }, []);

  const loadMarketplaceData = useCallback(
    async (config: BackendConfig) => {
      setLoading(true);
      try {
        const [vList, pList, oList] = await Promise.all([
          marketplaceApi.getVendors(config),
          marketplaceApi.getProducts(config),
          marketplaceApi.getOrders(config),
        ]);
        setVendors(vList);
        setProducts(pList);
        setOrders(oList);
        if (vList.length > 0) {
          setActiveVendorId((current) =>
            vList.some((v) => v._id === current) ? current : vList[0]._id
          );
        }
      } catch (err) {
        pushToast(
          err instanceof Error
            ? err.message
            : 'Failed to load marketplace data from server.'
        );
      } finally {
        setLoading(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    socketService.connect(
      backendConfig.mode,
      backendConfig.socketUrl,
      backendConfig.authToken
    );

    const unsubStatus = socketService.onStatusChange(setSocketStatus);

    const unsubProductCreated = socketService.on('product:created', (product) => {
      setProducts((prev) => {
        if (prev.some((p) => p._id === product._id)) return prev;
        return [product, ...prev];
      });
      appendLog('product:created', `${product.title} (${product.sku})`);
    });

    const unsubProductUpdated = socketService.on('product:updated', (product) => {
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? product : p))
      );
      appendLog(
        'product:updated',
        `${product.title} · ${formatINR(product.price)} · ${product.stock} units`
      );
    });

    const unsubProductDeleted = socketService.on(
      'product:deleted',
      ({ productId }) => {
        setProducts((prev) => prev.filter((p) => p._id !== productId));
        appendLog('product:deleted', `Removed SKU ${productId}`);
      }
    );

    const unsubInventory = socketService.on(
      'inventory:updated',
      ({ productId, stock }) => {
        setProducts((prev) =>
          prev.map((p) => (p._id === productId ? { ...p, stock } : p))
        );
        appendLog('inventory:updated', `${productId} → ${stock} units`);
      }
    );

    const unsubOrderCreated = socketService.on('order:created', (order) => {
      setOrders((prev) => {
        if (prev.some((o) => o._id === order._id)) return prev;
        return [order, ...prev];
      });
      appendLog(
        'order:created',
        `${order.orderNumber} · ${formatINR(order.totalAmount)}`
      );
    });

    const unsubOrderStatus = socketService.on(
      'order:status_updated',
      ({ orderId, orderNumber, fulfillmentId, status, trackingCode, updatedAt }) => {
        setOrders((prev) =>
          prev.map((o) =>
            o._id === orderId
              ? {
                  ...o,
                  updatedAt,
                  vendorFulfillments: o.vendorFulfillments.map((f) =>
                    f._id === fulfillmentId
                      ? {
                          ...f,
                          status,
                          trackingCode: trackingCode ?? f.trackingCode,
                          updatedAt,
                        }
                      : f
                  ),
                }
              : o
          )
        );
        appendLog('order:status_updated', `${orderNumber} → ${status}`);
      }
    );

    void loadMarketplaceData(backendConfig);

    return () => {
      unsubStatus();
      unsubProductCreated();
      unsubProductUpdated();
      unsubProductDeleted();
      unsubInventory();
      unsubOrderCreated();
      unsubOrderStatus();
    };
  }, [backendConfig, appendLog, loadMarketplaceData]);

  useEffect(() => {
    if (!activeVendorId) return;
    socketService.joinVendorRoom(activeVendorId);
    return () => {
      socketService.leaveVendorRoom(activeVendorId);
    };
  }, [activeVendorId]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const compareProducts = useMemo(
    () =>
      compareIds
        .map((id) => products.find((p) => p._id === id))
        .filter((p): p is Product => Boolean(p)),
    [compareIds, products]
  );

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 4) {
        pushToast('You can compare up to 4 products at a time');
        return prev;
      }
      return [...prev, productId];
    });
  };

  const handleCompareSimilar = (product: Product) => {
    const similar = products
      .filter(
        (p) =>
          p.isActive &&
          ((product.compareGroup && p.compareGroup === product.compareGroup) ||
            p.category === product.category)
      )
      .slice(0, 4)
      .map((p) => p._id);

    setCompareIds(similar.length > 0 ? similar : [product._id]);
    setIsCompareOpen(true);
  };

  const handleAddToCart = (product: Product, quantity: number) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product._id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((item) =>
          item.productId === product._id
            ? { ...item, quantity: nextQty, maxStock: product.stock }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          vendorId: product.vendorId,
          vendorName: product.vendorName,
          title: product.title,
          sku: product.sku,
          price: product.price,
          quantity: Math.min(product.stock, quantity),
          imageUrl: product.imageUrl,
          svgMotif: product.svgMotif,
          maxStock: product.stock,
        },
      ];
    });
    pushToast(`Added ${product.title} to your bag`);
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleCheckout = async (input: CreateOrderInput) => {
    const order = await marketplaceApi.createOrder(backendConfig, input);
    setOrders((prev) => {
      if (prev.some((o) => o._id === order._id)) return prev;
      return [order, ...prev];
    });
    if (backendConfig.mode === 'remote') {
      const refreshedProducts = await marketplaceApi.getProducts(backendConfig);
      setProducts(refreshedProducts);
    }
    socketService.joinOrderRoom(order._id);
    setCart([]);
    setIsCartOpen(false);
    setHighlightedOrderNumber(order.orderNumber);
    setRoute('orders');
    pushToast(`Order ${order.orderNumber} confirmed`);
  };

  const handleCreateProduct = async (input: CreateProductInput) => {
    const created = await marketplaceApi.createProduct(backendConfig, input);
    setProducts((prev) => {
      if (prev.some((p) => p._id === created._id)) return prev;
      return [created, ...prev];
    });
    pushToast(`Published ${created.title}`);
  };

  const handleUpdateProduct = async (
    productId: string,
    input: UpdateProductInput
  ) => {
    const updated = await marketplaceApi.updateProduct(
      backendConfig,
      productId,
      input
    );
    setProducts((prev) =>
      prev.map((p) => (p._id === updated._id ? updated : p))
    );
  };

  const handleDeleteProduct = async (productId: string, vendorId: string) => {
    await marketplaceApi.deleteProduct(backendConfig, productId, vendorId);
    setProducts((prev) => prev.filter((p) => p._id !== productId));
    pushToast('Listing removed');
  };

  const handleUpdateFulfillment = async (input: UpdateFulfillmentInput) => {
    const updatedOrder = await marketplaceApi.updateFulfillmentStatus(
      backendConfig,
      input
    );
    setOrders((prev) =>
      prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o))
    );
    pushToast(`Order ${updatedOrder.orderNumber} marked ${input.status}`);
  };

  const handleRegisterVendor = async (payload: {
    name: string;
    city: string;
    country: string;
    specialty: string;
    description: string;
    email: string;
    password: string;
  }) => {
    const { token, vendor } = await marketplaceApi.registerVendor(
      backendConfig,
      payload
    );
    setVendors((prev) => [...prev, vendor]);
    setActiveVendorId(vendor._id);
    if (backendConfig.mode === 'remote' && token) {
      const nextCfg = { ...backendConfig, authToken: token };
      saveBackendConfig(nextCfg);
      setBackendConfig(nextCfg);
    }
    pushToast(`Studio ${vendor.name} onboarded`);
  };

  const handleSaveBackendConfig = (next: BackendConfig) => {
    saveBackendConfig(next);
    setBackendConfig(next);
    pushToast(
      next.mode === 'remote'
        ? 'Switched to Remote Node.js + Socket.io mode'
        : 'Switched to Local Cross-Tab Preview mode'
    );
  };

  const handleResetDemoData = () => {
    marketplaceApi.resetLocalDemoData();
    void loadMarketplaceData(backendConfig);
    pushToast('Reset local preview catalog and orders');
  };

  const handleSubmitCustomerQuery = (input: {
    name: string;
    email: string;
    orderNumber?: string;
    topic: string;
    question: string;
  }) => {
    const created = marketplaceApi.submitCustomerQuery(input);
    setQueries((prev) => [created, ...prev]);
    pushToast('Customer query submitted');
  };

  const handleOpenAiGuide = (prefill?: string) => {
    if (prefill) {
      setAiPrefillPrompt(prefill);
    }
    setIsAiGuideOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#141413]">
      <Navbar
        activeRoute={route}
        onNavigate={setRoute}
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {loading ? (
        <div className="mx-auto max-w-[1360px] px-6 py-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-xl border border-stone-200 bg-white"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          {route === 'catalog' && (
            <StorefrontView
              products={products}
              vendors={vendors}
              selectedVendorId={catalogVendorFilter}
              onSelectVendorId={setCatalogVendorFilter}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
              onCompareSimilar={handleCompareSimilar}
              onOpenCompareModal={() => setIsCompareOpen(true)}
              onAddToCart={handleAddToCart}
              onOpenSellerHub={() => setRoute('seller')}
              onOpenAiGuide={handleOpenAiGuide}
            />
          )}

          {route === 'vendors' && (
            <VendorsDirectoryView
              vendors={vendors}
              products={products}
              orders={orders}
              onInspectVendorCatalog={(vendorId) => {
                setCatalogVendorFilter(vendorId);
                setRoute('catalog');
              }}
              onOpenSellerAsVendor={(vendorId) => {
                setActiveVendorId(vendorId);
                setRoute('seller');
              }}
            />
          )}

          {route === 'orders' && (
            <OrderTrackingView
              orders={orders}
              highlightedOrderNumber={highlightedOrderNumber}
            />
          )}

          {route === 'support' && (
            <SupportFaqView
              queries={queries}
              onSubmitQuery={handleSubmitCustomerQuery}
              onAskAiGuide={handleOpenAiGuide}
            />
          )}

          {route === 'seller' && (
            <SellerHubView
              vendors={vendors}
              activeVendorId={activeVendorId}
              onSelectVendor={setActiveVendorId}
              products={products}
              orders={orders}
              backendConfig={backendConfig}
              socketStatus={socketStatus}
              eventLog={eventLog}
              onCreateProduct={handleCreateProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onUpdateFulfillment={handleUpdateFulfillment}
              onRegisterVendor={handleRegisterVendor}
              onSaveBackendConfig={handleSaveBackendConfig}
              onTestBackendHealth={(url) => marketplaceApi.checkHealth(url)}
              onResetDemoData={handleResetDemoData}
            />
          )}
        </>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-stone-500 sm:flex-row sm:items-center">
          <p>© 2026 Mercato Atelier. Multi-Vendor Indian Marketplace (INR).</p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setRoute('catalog')}
              className="hover:text-[#141413]"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="hover:text-[#141413]"
            >
              Compare Rates
            </button>
            <button
              type="button"
              onClick={() => setRoute('vendors')}
              className="hover:text-[#141413]"
            >
              Studios
            </button>
            <button
              type="button"
              onClick={() => setRoute('orders')}
              className="hover:text-[#141413]"
            >
              Track Orders
            </button>
            <button
              type="button"
              onClick={() => setRoute('support')}
              className="hover:text-[#141413]"
            >
              Help & FAQs
            </button>
            <button
              type="button"
              onClick={() => setRoute('seller')}
              className="hover:text-[#141413]"
            >
              Seller Hub
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={handleCheckout}
      />

      <CompareRatesModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        compareProducts={compareProducts}
        allProducts={products}
        vendors={vendors}
        onRemoveFromCompare={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onSelectComparePreset={(ids) => setCompareIds(ids)}
        onAddToCart={handleAddToCart}
      />

      {/* Interactive AI Help Guide Floating Launcher */}
      {!isAiGuideOpen && (
        <button
          type="button"
          onClick={() => setIsAiGuideOpen(true)}
          className="fixed right-6 bottom-6 z-40 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-xs font-semibold text-white shadow-xl transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#1D4ED8]"
        >
          <Bot className="h-4 w-4 text-blue-300" aria-hidden="true" />
          <span>AI Help Guide</span>
        </button>
      )}

      <AiGuideDrawer
        isOpen={isAiGuideOpen}
        onClose={() => setIsAiGuideOpen(false)}
        prefillPrompt={aiPrefillPrompt}
        onClearPrefill={() => setAiPrefillPrompt(null)}
        products={products}
        activeRoute={route}
        cartCount={cartCount}
        onAddToCart={handleAddToCart}
        onCompareSimilar={handleCompareSimilar}
        onNavigate={setRoute}
        onOpenCompareModal={() => setIsCompareOpen(true)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-6 z-50 flex items-center gap-2.5 rounded-lg border border-stone-800 bg-[#141413] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="ml-1 text-stone-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
