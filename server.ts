import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface GuideCatalogItem {
  id: string;
  title: string;
  vendorName: string;
  category: string;
  price: number;
  unitLabel: string;
  stock: number;
  compareGroup?: string;
}

interface GuideChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'mercato-atelier-web' });
  });

  app.post('/api/ai/guide', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const {
      message,
      history = [],
      catalog = [],
      activeRoute = 'catalog',
      cartCount = 0,
    } = req.body as {
      message?: string;
      history?: GuideCatalogItem[] | GuideChatMessage[];
      catalog?: GuideCatalogItem[];
      activeRoute?: string;
      cartCount?: number;
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'A non-empty message is required.' });
      return;
    }

    const compactCatalog = Array.isArray(catalog)
      ? catalog.slice(0, 40).map((item) => ({
          id: item.id,
          title: item.title,
          seller: item.vendorName,
          category: item.category,
          priceINR: item.price,
          packOrSpec: item.unitLabel,
          stock: item.stock,
          compareGroup: item.compareGroup || null,
        }))
      : [];

    const conversationLines = Array.isArray(history)
      ? (history as GuideChatMessage[])
          .slice(-8)
          .map(
            (m) =>
              `${m.role === 'assistant' ? 'Guide' : 'User'}: ${String(m.text || '').slice(0, 500)}`
          )
          .join('\n')
      : '';

    const systemInstruction = `You are the Mercato Atelier Interactive Shopping & Platform Guide.
All prices in this multi-vendor Indian marketplace are in Indian Rupees (INR / ₹).
Your job is to help buyers and sellers efficiently:
1. Recommend groceries, pickles, food staples, home decor, home appliances, and kitchenware at reasonable INR rates from the live catalog below.
2. Compare product rates across different sellers (highlighting price in ₹, pack size/warranty, stock, and per-unit value) when asked to compare or find the best deal.
3. Explain clearly how to use every feature in the app:
   - Catalog & Filters: Search by name/SKU, filter by category or seller studio.
   - Compare Rates: Click "Compare" on 2–4 products (or "Compare Similar" on any item) to view side-by-side INR price, unit rate, warranty/weight, seller rating, and dispatch time.
   - Multi-Vendor Bag & Split Checkout: Adding items from multiple sellers automatically splits one checkout into independent seller dispatches (supports UPI/Card or Cash on Delivery).
   - Track Orders: Live fulfillment pipeline (pending -> confirmed -> packed -> shipped -> delivered) synced via Socket.io.
   - Help & FAQs: 10 common FAQs + Raise a Customer Query form.
   - Seller Hub: Switch studios or onboard a new studio, add/edit/delete products, update stock, manage vendor orders, or connect your Node.js + MongoDB + Socket.io backend.
Keep answers friendly, practical, concise (under 140 words unless comparing several items), and cite real ₹ prices and product IDs from the catalog JSON only.`;

    const prompt = `Current user tab: ${activeRoute}
Items currently in bag: ${cartCount}
Live Marketplace Catalog (INR):
${JSON.stringify(compactCatalog)}

Recent conversation:
${conversationLines || '(New conversation)'}

User message: ${message.trim()}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Helpful, conversational guide answer in plain text with INR (₹) pricing details.',
              },
              recommendedProductIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Up to 3 matching product IDs from the catalog if relevant to show quick buy/compare cards.',
              },
              suggestedNavigation: {
                type: Type.STRING,
                description:
                  'Optional app section to suggest: catalog, compare, vendors, orders, support, seller, or none.',
              },
              followUpPrompts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-3 short next questions the user might want to ask.',
              },
            },
            required: ['reply', 'recommendedProductIds', 'followUpPrompts'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        reply?: string;
        recommendedProductIds?: string[];
        suggestedNavigation?: string;
        followUpPrompts?: string[];
      };

      res.json({
        reply: parsed.reply || 'I am here to help you shop, compare INR rates, or manage seller orders.',
        recommendedProductIds: Array.isArray(parsed.recommendedProductIds)
          ? parsed.recommendedProductIds.slice(0, 3)
          : [],
        suggestedNavigation: parsed.suggestedNavigation || 'none',
        followUpPrompts: Array.isArray(parsed.followUpPrompts)
          ? parsed.followUpPrompts.slice(0, 3)
          : [],
      });
    } catch (err) {
      const errMessage =
        err instanceof Error ? err.message : 'Failed to reach AI Help Guide';
      res.status(502).json({ error: errMessage });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mercato Atelier server running on http://localhost:${PORT}`);
  });
}

void createServer();
