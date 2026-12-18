export type ProductCategory =
  | 'All'
  | 'Groceries & Pickles'
  | 'Home Decor'
  | 'Home Appliances'
  | 'Kitchen & Ceramics'
  | 'Lighting & Audio';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type ConnectionMode = 'local' | 'remote';

export type SocketConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error';

export type SvgMotif =
  | 'carafe'
  | 'lamp'
  | 'headphones'
  | 'vessel'
  | 'throw'
  | 'stand'
  | 'tray'
  | 'speakers'
  | 'pickle'
  | 'grocery'
  | 'appliance'
  | 'kettle'
  | 'iron';

export interface Vendor {
  _id: string;
  name: string;
  slug: string;
  city: string;
  country: string;
  specialty: string;
  description: string;
  dispatchLeadDays: number;
  rating: number;
  totalOrders: number;
  monogram: string;
  accentHex: string;
  joinedYear: number;
}

export interface Product {
  _id: string;
  sku: string;
  vendorId: string;
  vendorName: string;
  title: string;
  subtitle: string;
  description: string;
  category: Exclude<ProductCategory, 'All'>;
  price: number;
  mrp?: number;
  unitLabel: string;
  warrantyOrShelfLife: string;
  compareGroup?: string;
  stock: number;
  imageUrl?: string;
  svgMotif?: SvgMotif;
  dimensions: string;
  material: string;
  leadTime: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  vendorId: string;
  vendorName: string;
  title: string;
  sku: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  svgMotif?: SvgMotif;
  maxStock: number;
}

export interface OrderLineItem {
  productId: string;
  title: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
}

export interface VendorFulfillment {
  _id: string;
  vendorId: string;
  vendorName: string;
  status: OrderStatus;
  trackingCode?: string;
  subtotal: number;
  items: OrderLineItem[];
  updatedAt: string;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customer: ShippingAddress;
  vendorFulfillments: VendorFulfillment[];
  totalAmount: number;
  paymentMethod: 'upi_card' | 'cod';
  createdAt: string;
  updatedAt: string;
}

export interface CustomerQuery {
  _id: string;
  name: string;
  email: string;
  orderNumber?: string;
  topic: string;
  question: string;
  status: 'open' | 'answered';
  createdAt: string;
}

export interface CreateProductInput {
  vendorId: string;
  title: string;
  subtitle: string;
  description: string;
  category: Exclude<ProductCategory, 'All'>;
  price: number;
  mrp?: number;
  unitLabel: string;
  warrantyOrShelfLife: string;
  compareGroup?: string;
  stock: number;
  sku: string;
  dimensions: string;
  material: string;
  leadTime: string;
  imageUrl?: string;
  svgMotif?: SvgMotif;
}

export interface UpdateProductInput {
  title?: string;
  subtitle?: string;
  description?: string;
  category?: Exclude<ProductCategory, 'All'>;
  price?: number;
  mrp?: number;
  unitLabel?: string;
  warrantyOrShelfLife?: string;
  stock?: number;
  dimensions?: string;
  material?: string;
  leadTime?: string;
  isActive?: boolean;
}

export interface CreateOrderInput {
  customer: ShippingAddress;
  paymentMethod: 'upi_card' | 'cod';
  items: Array<{
    productId: string;
    quantity: number;
  }>;
}

export interface UpdateFulfillmentInput {
  orderId: string;
  fulfillmentId: string;
  vendorId: string;
  status: OrderStatus;
  trackingCode?: string;
}

export interface BackendConfig {
  mode: ConnectionMode;
  apiUrl: string;
  socketUrl: string;
  authToken?: string;
}

export interface RealtimeEventMap {
  'product:created': Product;
  'product:updated': Product;
  'product:deleted': { productId: string; vendorId: string };
  'inventory:updated': { productId: string; stock: number };
  'order:created': Order;
  'order:status_updated': {
    orderId: string;
    orderNumber: string;
    fulfillmentId: string;
    vendorId: string;
    status: OrderStatus;
    trackingCode?: string;
    updatedAt: string;
  };
}
