# Mercato Atelier — Node.js, MongoDB & Socket.io Backend Contract

This frontend is architected to connect directly to your **Node.js + Express + MongoDB (Mongoose) + Socket.io** backend.

Set the following environment variables in `.env` (or configure them live inside **Seller Hub → Backend Sync**):

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## 1. MongoDB (Mongoose) Schemas

### `Vendor` Collection
```js
{
  _id: ObjectId,
  name: String,             // e.g. "Kanso Studio"
  slug: { type: String, unique: true },
  email: { type: String, unique: true, required: true },
  passwordHash: String,
  city: String,
  country: String,
  specialty: String,
  description: String,
  dispatchLeadDays: { type: Number, default: 2 },
  rating: { type: Number, default: 5.0 },
  totalOrders: { type: Number, default: 0 },
  monogram: String,
  accentHex: String,
  joinedYear: Number
}
```

### `Product` Collection
```js
{
  _id: ObjectId,
  sku: { type: String, required: true },
  vendorId: { type: ObjectId, ref: 'Vendor', required: true, index: true },
  vendorName: String,
  title: { type: String, required: true },
  subtitle: String,
  description: String,
  category: {
    type: String,
    enum: ['Groceries & Pickles', 'Home Decor', 'Home Appliances', 'Kitchen & Ceramics', 'Lighting & Audio']
  },
  price: { type: Number, required: true, min: 0 }, // INR (₹)
  mrp: { type: Number, min: 0 },                    // INR (₹)
  unitLabel: String,                               // e.g. "500g Glass Jar" or "750W · 3 Jars"
  warrantyOrShelfLife: String,                     // e.g. "12 Months Shelf Life" or "2 Years Warranty"
  compareGroup: String,                            // e.g. "mango-pickle", "electric-kettle"
  stock: { type: Number, required: true, min: 0 },
  imageUrl: String,
  dimensions: String,
  material: String,
  leadTime: String,
  isActive: { type: Boolean, default: true },
  createdAt: Date,
  updatedAt: Date
}
```

### `Order` Collection (Multi-Vendor Split Fulfillment)
When a buyer checks out with items from multiple sellers, the backend groups line items by `vendorId` into `vendorFulfillments[]` so each seller only manages their own fulfillment slice:

```js
{
  _id: ObjectId,
  orderNumber: { type: String, unique: true }, // e.g. "MA-2026-1043"
  customer: {
    fullName: String,
    email: String,
    phone: String,
    street: String,
    city: String,
    postalCode: String,
    country: String
  },
  vendorFulfillments: [
    {
      _id: ObjectId,
      vendorId: { type: ObjectId, ref: 'Vendor', index: true },
      vendorName: String,
      status: {
        type: String,
        enum: ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'],
        default: 'pending'
      },
      trackingCode: String,
      subtotal: Number,
      items: [
        {
          productId: { type: ObjectId, ref: 'Product' },
          title: String,
          sku: String,
          quantity: Number,
          unitPrice: Number,
          imageUrl: String
        }
      ],
      updatedAt: Date
    }
  ],
  totalAmount: Number,
  paymentMethod: { type: String, enum: ['upi_card', 'cod'] },
  createdAt: Date,
  updatedAt: Date
}
```

---

## 2. REST Endpoints (`/api/*`)

| Method | Path | Auth | Request Body / Behavior | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check | `{ ok: true }` |
| `POST` | `/api/auth/vendor/register` | Public | `{ name, email, password, city, country, specialty, description }` | `{ token, vendor }` |
| `POST` | `/api/auth/vendor/login` | Public | `{ email, password }` | `{ token, vendor }` |
| `GET` | `/api/vendors` | Public | List all active storefronts | `Vendor[]` |
| `GET` | `/api/products` | Public | List active products | `Product[]` |
| `POST` | `/api/products` | Bearer JWT | Create product for authenticated `vendorId`, emit `product:created` | `Product` |
| `PATCH` | `/api/products/:id` | Bearer JWT | Update product (verify ownership `product.vendorId === req.vendorId`), emit `product:updated` | `Product` |
| `DELETE` | `/api/products/:id` | Bearer JWT | Delete product (verify ownership), emit `product:deleted` | `{ ok: true }` |
| `GET` | `/api/orders` | Public / JWT | List orders (or filter by `vendorId` from JWT) | `Order[]` |
| `POST` | `/api/orders` | Public | Atomically decrement `Product.stock` inside MongoDB session, group by `vendorId`, emit `order:created` & `inventory:updated` | `Order` |
| `PATCH` | `/api/orders/:orderId/fulfillments/:fulfillmentId` | Bearer JWT | Update `status` & `trackingCode` (verify `fulfillment.vendorId === req.vendorId`), emit `order:status_updated` | `Order` |

---

## 3. Socket.io Rooms & Events

### Client → Server
- `catalog:join` — Buyer storefront joins global catalog room
- `vendor:join` — `{ vendorId: string }` — Seller Hub joins `vendor:${vendorId}`
- `vendor:leave` — `{ vendorId: string }`
- `order:join` — `{ orderId: string }` — Buyer order tracker joins `order:${orderId}`

### Server → Client Broadcasts
- `product:created` → `Product` (broadcast to `catalog`)
- `product:updated` → `Product` (broadcast to `catalog`)
- `product:deleted` → `{ productId, vendorId }` (broadcast to `catalog`)
- `inventory:updated` → `{ productId, stock }` (broadcast to `catalog`)
- `order:created` → `Order` (emit to each affected `vendor:${vendorId}` room)
- `order:status_updated` → `{ orderId, orderNumber, fulfillmentId, vendorId, status, trackingCode, updatedAt }` (emit to `order:${orderId}` and `vendor:${vendorId}`)
