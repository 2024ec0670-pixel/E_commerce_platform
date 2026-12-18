export interface FaqItem {
  id: string;
  category: 'Ordering & Delivery' | 'Pricing & Payments' | 'Quality & Warranty' | 'Seller Platform';
  question: string;
  answer: string;
}

export const SAMPLE_FAQS: FaqItem[] = [
  {
    id: 'faq_1',
    category: 'Ordering & Delivery',
    question: '1. How does multi-vendor checkout work if I buy pickles and a mixer grinder together?',
    answer:
      'You place a single checkout for your entire bag. Behind the scenes, Mercato Atelier automatically splits your order into separate vendor fulfillments—so Deccan Spice & Pantry packs your pickles while Ganga Home Appliances dispatches your mixer grinder independently.',
  },
  {
    id: 'faq_2',
    category: 'Pricing & Payments',
    question: '2. Are all listed prices in INR inclusive of taxes, and is Cash on Delivery (COD) available?',
    answer:
      'Yes, every product rate is shown in Indian Rupees (₹) inclusive of GST. You can pay via UPI / Card Settlement or choose Cash on Delivery (COD) directly during checkout at zero extra convenience charge.',
  },
  {
    id: 'faq_3',
    category: 'Pricing & Payments',
    question: '3. How can I compare product rates across different sellers before buying?',
    answer:
      'Click "Compare" on any 2 to 4 product cards—or use "Compare Similar" inside a product page—to open the side-by-side Rate Comparison table. You can compare INR price, MRP savings, pack weight or wattage, warranty/shelf life, seller rating, and dispatch speed in one view.',
  },
  {
    id: 'faq_4',
    category: 'Quality & Warranty',
    question: '4. Are homemade pickles and cold-pressed oils sealed safely for transit?',
    answer:
      'Yes. Food and grocery vendors use food-grade glass jars with induction-tamper seals, bubble-sleeve cushioning, and oil-leak barriers. Shelf life is clearly listed on each product card and detail sheet.',
  },
  {
    id: 'faq_5',
    category: 'Quality & Warranty',
    question: '5. How do warranties work for home appliances like mixer grinders and electric kettles?',
    answer:
      'All home appliances carry direct manufacturer or studio warranties (1 to 2 years depending on the seller). Your digital order invoice in Track Orders serves as your valid warranty proof.',
  },
  {
    id: 'faq_6',
    category: 'Ordering & Delivery',
    question: '6. How do I track my order status in real time?',
    answer:
      'Open the "Track Orders" tab and search your order number (for example MA-2026-1041). As each studio updates your order from Pending to Confirmed, Packed, Shipped, or Delivered, your tracker updates live via Socket.io along with courier tracking numbers.',
  },
  {
    id: 'faq_7',
    category: 'Ordering & Delivery',
    question: '7. What if one seller dispatches earlier than another in a split order?',
    answer:
      'Each studio ships as soon as its items are packed, so groceries or in-stock essentials arrive early without waiting for custom decor or heavy appliances from another city.',
  },
  {
    id: 'faq_8',
    category: 'Quality & Warranty',
    question: '8. What is the return or replacement policy for damaged decor or faulty appliances?',
    answer:
      'Appliances and home decor are eligible for a 7-day replacement or refund if damaged in transit or defective on arrival. For perishable grocery items and pickles, unopened or damaged-seal jars receive an instant replacement—raise a ticket below with your order number.',
  },
  {
    id: 'faq_9',
    category: 'Seller Platform',
    question: '9. How can a new seller or local brand join Mercato Atelier to list products?',
    answer:
      'Open "Seller Hub" from the top navigation bar and click "Onboard New Studio". Fill in your studio name, city, specialty, and email to immediately activate your seller catalog and order queue.',
  },
  {
    id: 'faq_10',
    category: 'Seller Platform',
    question: '10. Can I connect my own Node.js, MongoDB, and Socket.io backend to this frontend?',
    answer:
      'Yes. Go to "Seller Hub → Backend Sync" to switch from Local Preview Mode to Remote Server Mode, configure your Express API and Socket.io URLs, test /api/health, and follow the schema contract in BACKEND_CONTRACT.md.',
  },
];
