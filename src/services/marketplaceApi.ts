import { SEED_ORDERS, SEED_PRODUCTS, SEED_VENDORS } from '../data/seedCatalog';
import type {
  BackendConfig,
  CreateOrderInput,
  CreateProductInput,
  CustomerQuery,
  Order,
  Product,
  UpdateFulfillmentInput,
  UpdateProductInput,
  Vendor,
  VendorFulfillment,
} from '../types/marketplace';
import { socketService } from './socketService';

const STORAGE_KEYS = {
  PRODUCTS: 'mercato_products_v2_inr',
  ORDERS: 'mercato_orders_v2_inr',
  VENDORS: 'mercato_vendors_v2_inr',
  QUERIES: 'mercato_customer_queries_v1',
  CONFIG: 'mercato_backend_config_v1',
};

const envApiUrl = import.meta.env.VITE_API_URL as string | undefined;
const envSocketUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;

export function getStoredBackendConfig(): BackendConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (raw) {
      return JSON.parse(raw) as BackendConfig;
    }
  } catch {
    // ignore storage errors
  }

  return {
    mode: envApiUrl ? 'remote' : 'local',
    apiUrl: envApiUrl || 'http://localhost:5000/api',
    socketUrl: envSocketUrl || 'http://localhost:5000',
    authToken: '',
  };
}

export function saveBackendConfig(config: BackendConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

function readLocalStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  } catch {
    return fallback;
  }
}

function writeLocalStore<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

async function requestJson<T>(
  config: BackendConfig,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const base = config.apiUrl.replace(/\/+$/, '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (config.authToken) {
    headers.Authorization = `Bearer ${config.authToken}`;
  }

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string; error?: string };
      message = errBody.message || errBody.error || message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const marketplaceApi = {
  async checkHealth(apiUrl: string): Promise<{ ok: boolean; message: string }> {
    const base = apiUrl.replace(/\/+$/, '');
    const res = await fetch(`${base}/health`, { method: 'GET' });
    if (!res.ok) {
      throw new Error(`Backend responded with status ${res.status}`);
    }
    return { ok: true, message: 'Express & MongoDB API reachable' };
  },

  async loginVendor(
    config: BackendConfig,
    email: string,
    password: string
  ): Promise<{ token: string; vendor: Vendor }> {
    if (config.mode === 'remote') {
      return requestJson<{ token: string; vendor: Vendor }>(config, '/auth/vendor/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    }

    const vendors = readLocalStore<Vendor[]>(STORAGE_KEYS.VENDORS, SEED_VENDORS);
    const match =
      vendors.find((v) => v.slug === email.split('@')[0]) || vendors[0];
    return {
      token: `local-jwt-${match._id}`,
      vendor: match,
    };
  },

  async registerVendor(
    config: BackendConfig,
    payload: {
      name: string;
      city: string;
      country: string;
      specialty: string;
      description: string;
      email: string;
      password: string;
    }
  ): Promise<{ token: string; vendor: Vendor }> {
    if (config.mode === 'remote') {
      return requestJson<{ token: string; vendor: Vendor }>(
        config,
        '/auth/vendor/register',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
    }

    const vendors = readLocalStore<Vendor[]>(STORAGE_KEYS.VENDORS, SEED_VENDORS);
    const slug = payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const monogram = payload.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');

    const newVendor: Vendor = {
      _id: `vnd_${Date.now()}`,
      name: payload.name,
      slug,
      city: payload.city,
      country: payload.country,
      specialty: payload.specialty,
      description: payload.description,
      dispatchLeadDays: 2,
      rating: 5.0,
      totalOrders: 0,
      monogram: monogram || 'ST',
      accentHex: '#1D4ED8',
      joinedYear: new Date().getFullYear(),
    };

    const next = [...vendors, newVendor];
    writeLocalStore(STORAGE_KEYS.VENDORS, next);
    return {
      token: `local-jwt-${newVendor._id}`,
      vendor: newVendor,
    };
  },

  async getVendors(config: BackendConfig): Promise<Vendor[]> {
    if (config.mode === 'remote') {
      return requestJson<Vendor[]>(config, '/vendors');
    }
    return readLocalStore<Vendor[]>(STORAGE_KEYS.VENDORS, SEED_VENDORS);
  },

  async getProducts(config: BackendConfig): Promise<Product[]> {
    if (config.mode === 'remote') {
      return requestJson<Product[]>(config, '/products');
    }
    return readLocalStore<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
  },

  async createProduct(
    config: BackendConfig,
    input: CreateProductInput
  ): Promise<Product> {
    if (config.mode === 'remote') {
      return requestJson<Product>(config, '/products', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    }

    const vendors = readLocalStore<Vendor[]>(STORAGE_KEYS.VENDORS, SEED_VENDORS);
    const vendor = vendors.find((v) => v._id === input.vendorId);
    const now = new Date().toISOString();
    const created: Product = {
      _id: `prd_${Date.now()}`,
      sku: input.sku.toUpperCase(),
      vendorId: input.vendorId,
      vendorName: vendor?.name || 'Independent Studio',
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      category: input.category,
      price: Number(input.price),
      mrp: input.mrp ? Number(input.mrp) : undefined,
      unitLabel: input.unitLabel || '1 Unit',
      warrantyOrShelfLife: input.warrantyOrShelfLife || 'Standard Quality',
      compareGroup: input.compareGroup,
      stock: Number(input.stock),
      imageUrl: input.imageUrl || undefined,
      svgMotif: input.svgMotif || 'tray',
      dimensions: input.dimensions,
      material: input.material,
      leadTime: input.leadTime || 'Dispatches in 48h',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const existing = readLocalStore<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    writeLocalStore(STORAGE_KEYS.PRODUCTS, [created, ...existing]);
    socketService.broadcastLocal('product:created', created);
    return created;
  },

  async updateProduct(
    config: BackendConfig,
    productId: string,
    input: UpdateProductInput
  ): Promise<Product> {
    if (config.mode === 'remote') {
      return requestJson<Product>(config, `/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    }

    const existing = readLocalStore<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    const index = existing.findIndex((p) => p._id === productId);
    if (index === -1) {
      throw new Error('Product not found');
    }

    const updated: Product = {
      ...existing[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    const next = [...existing];
    next[index] = updated;
    writeLocalStore(STORAGE_KEYS.PRODUCTS, next);
    socketService.broadcastLocal('product:updated', updated);
    return updated;
  },

  async deleteProduct(
    config: BackendConfig,
    productId: string,
    vendorId: string
  ): Promise<void> {
    if (config.mode === 'remote') {
      await requestJson<{ ok: boolean }>(config, `/products/${productId}`, {
        method: 'DELETE',
      });
      return;
    }

    const existing = readLocalStore<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    const next = existing.filter((p) => p._id !== productId);
    writeLocalStore(STORAGE_KEYS.PRODUCTS, next);
    socketService.broadcastLocal('product:deleted', { productId, vendorId });
  },

  async getOrders(config: BackendConfig): Promise<Order[]> {
    if (config.mode === 'remote') {
      return requestJson<Order[]>(config, '/orders');
    }
    return readLocalStore<Order[]>(STORAGE_KEYS.ORDERS, SEED_ORDERS);
  },

  async createOrder(
    config: BackendConfig,
    input: CreateOrderInput
  ): Promise<Order> {
    if (config.mode === 'remote') {
      return requestJson<Order>(config, '/orders', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    }

    const products = readLocalStore<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    const existingOrders = readLocalStore<Order[]>(STORAGE_KEYS.ORDERS, SEED_ORDERS);

    const groupedByVendor = new Map<string, VendorFulfillment>();
    const updatedProducts = [...products];

    for (const line of input.items) {
      const prodIndex = updatedProducts.findIndex((p) => p._id === line.productId);
      if (prodIndex === -1) {
        throw new Error('One of the items in your bag is no longer available.');
      }
      const product = updatedProducts[prodIndex];
      if (product.stock < line.quantity) {
        throw new Error(`Insufficient stock for ${product.title} (${product.stock} remaining).`);
      }

      const nextStock = product.stock - line.quantity;
      updatedProducts[prodIndex] = {
        ...product,
        stock: nextStock,
        updatedAt: new Date().toISOString(),
      };

      const existingGroup = groupedByVendor.get(product.vendorId);
      const lineItem = {
        productId: product._id,
        title: product.title,
        sku: product.sku,
        quantity: line.quantity,
        unitPrice: product.price,
        imageUrl: product.imageUrl,
      };

      if (existingGroup) {
        existingGroup.items.push(lineItem);
        existingGroup.subtotal += product.price * line.quantity;
      } else {
        groupedByVendor.set(product.vendorId, {
          _id: `ful_${Date.now()}_${product.vendorId.slice(-4)}`,
          vendorId: product.vendorId,
          vendorName: product.vendorName,
          status: 'pending',
          subtotal: product.price * line.quantity,
          items: [lineItem],
          updatedAt: new Date().toISOString(),
        });
      }
    }

    const vendorFulfillments = Array.from(groupedByVendor.values());
    const totalAmount = vendorFulfillments.reduce((sum, g) => sum + g.subtotal, 0);
    const now = new Date().toISOString();
    const orderNumber = `MA-2026-${1043 + existingOrders.length}`;

    const newOrder: Order = {
      _id: `ord_${Date.now()}`,
      orderNumber,
      customer: input.customer,
      vendorFulfillments,
      totalAmount,
      paymentMethod: input.paymentMethod,
      createdAt: now,
      updatedAt: now,
    };

    writeLocalStore(STORAGE_KEYS.PRODUCTS, updatedProducts);
    writeLocalStore(STORAGE_KEYS.ORDERS, [newOrder, ...existingOrders]);

    for (const line of input.items) {
      const p = updatedProducts.find((item) => item._id === line.productId);
      if (p) {
        socketService.broadcastLocal('inventory:updated', {
          productId: p._id,
          stock: p.stock,
        });
      }
    }
    socketService.broadcastLocal('order:created', newOrder);

    return newOrder;
  },

  async updateFulfillmentStatus(
    config: BackendConfig,
    input: UpdateFulfillmentInput
  ): Promise<Order> {
    if (config.mode === 'remote') {
      return requestJson<Order>(
        config,
        `/orders/${input.orderId}/fulfillments/${input.fulfillmentId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: input.status,
            trackingCode: input.trackingCode,
          }),
        }
      );
    }

    const orders = readLocalStore<Order[]>(STORAGE_KEYS.ORDERS, SEED_ORDERS);
    const orderIndex = orders.findIndex((o) => o._id === input.orderId);
    if (orderIndex === -1) {
      throw new Error('Order not found');
    }

    const now = new Date().toISOString();
    const targetOrder = orders[orderIndex];
    const nextFulfillments = targetOrder.vendorFulfillments.map((f) =>
      f._id === input.fulfillmentId
        ? {
            ...f,
            status: input.status,
            trackingCode: input.trackingCode ?? f.trackingCode,
            updatedAt: now,
          }
        : f
    );

    const updatedOrder: Order = {
      ...targetOrder,
      vendorFulfillments: nextFulfillments,
      updatedAt: now,
    };

    const nextOrders = [...orders];
    nextOrders[orderIndex] = updatedOrder;
    writeLocalStore(STORAGE_KEYS.ORDERS, nextOrders);

    socketService.broadcastLocal('order:status_updated', {
      orderId: updatedOrder._id,
      orderNumber: updatedOrder.orderNumber,
      fulfillmentId: input.fulfillmentId,
      vendorId: input.vendorId,
      status: input.status,
      trackingCode: input.trackingCode,
      updatedAt: now,
    });

    return updatedOrder;
  },

  getCustomerQueries(): CustomerQuery[] {
    return readLocalStore<CustomerQuery[]>(STORAGE_KEYS.QUERIES, []);
  },

  submitCustomerQuery(
    input: Omit<CustomerQuery, '_id' | 'status' | 'createdAt'>
  ): CustomerQuery {
    const existing = readLocalStore<CustomerQuery[]>(STORAGE_KEYS.QUERIES, []);
    const created: CustomerQuery = {
      _id: `qry_${Date.now()}`,
      ...input,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    writeLocalStore(STORAGE_KEYS.QUERIES, [created, ...existing]);
    return created;
  },

  resetLocalDemoData(): void {
    writeLocalStore(STORAGE_KEYS.VENDORS, SEED_VENDORS);
    writeLocalStore(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    writeLocalStore(STORAGE_KEYS.ORDERS, SEED_ORDERS);
  },
};
