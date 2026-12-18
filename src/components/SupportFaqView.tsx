import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Search,
  Send,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SAMPLE_FAQS, type FaqItem } from '../data/faqData';
import type { CustomerQuery } from '../types/marketplace';

interface SupportFaqViewProps {
  queries: CustomerQuery[];
  onSubmitQuery: (input: {
    name: string;
    email: string;
    orderNumber?: string;
    topic: string;
    question: string;
  }) => void;
  onAskAiGuide: (prefillQuestion?: string) => void;
}

const FAQ_CATEGORIES: Array<'All' | FaqItem['category']> = [
  'All',
  'Ordering & Delivery',
  'Pricing & Payments',
  'Quality & Warranty',
  'Seller Platform',
];

export function SupportFaqView({
  queries,
  onSubmitQuery,
  onAskAiGuide,
}: SupportFaqViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | FaqItem['category']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(SAMPLE_FAQS[0].id);

  // Customer query form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [topic, setTopic] = useState('Product Rate & Availability');
  const [question, setQuestion] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const filteredFaqs = useMemo(() => {
    return SAMPLE_FAQS.filter((faq) => {
      if (selectedCategory !== 'All' && faq.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          faq.question.toLowerCase().includes(q) ||
          faq.answer.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedCategory, searchQuery]);

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitQuery({
      name: name.trim(),
      email: email.trim(),
      orderNumber: orderNumber.trim() || undefined,
      topic,
      question: question.trim(),
    });
    setQuestion('');
    setOrderNumber('');
    setSubmittedNotice(true);
    window.setTimeout(() => setSubmittedNotice(false), 4000);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#141413]">
            Help Center & Customer FAQs
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Browse 10 common marketplace answers, ask our interactive AI Help Guide, or raise a direct support query.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAskAiGuide('How can I compare product rates and place a split-vendor order?')}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>Open Interactive AI Guide</span>
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left 7 columns: 10 Sample FAQs */}
        <section className="lg:col-span-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-[#141413]">
              Frequently Asked Questions ({filteredFaqs.length})
            </h2>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search FAQs..."
                aria-label="Search FAQs"
                className="h-9 w-full rounded-lg border border-stone-300 bg-white pr-3 pl-9 text-xs focus:border-[#1D4ED8] focus:outline-none sm:w-56"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {FAQ_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#141413] text-white'
                      : 'bg-stone-200/70 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="mt-5 divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white">
            {filteredFaqs.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-stone-500">
                No matching FAQs found. Ask our AI Help Guide or submit your question on the right.
              </div>
            ) : (
              filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-stone-50/70"
                    >
                      <div>
                        <p className="text-xs font-medium text-[#1D4ED8]">
                          {faq.category}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#141413]">
                          {faq.question}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-stone-500" />
                      ) : (
                        <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-stone-500" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="border-t border-stone-100 bg-stone-50/50 px-5 py-4 text-sm leading-relaxed text-stone-600">
                        <p>{faq.answer}</p>
                        <button
                          type="button"
                          onClick={() => onAskAiGuide(faq.question)}
                          className="mt-3 text-xs font-semibold text-[#1D4ED8] hover:underline"
                        >
                          Ask AI Guide for more details →
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right 5 columns: Raise a Customer Query Form + Recent Tickets */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-[#141413]">
              Raise a Customer Query
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Need help with an order, bulk pickle pricing, or appliance warranty? Send a query to our marketplace desk.
            </p>

            {submittedNotice && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Query logged. You can also ask the AI Guide for an instant answer.</span>
              </div>
            )}

            <form onSubmit={handleQuerySubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">
                  Your Name
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Priya Nair"
                  className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Email Address
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya@example.in"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Order # (Optional)
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="MA-2026-1041"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">
                  Query Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option>Product Rate & Availability</option>
                  <option>Order Status & Split Delivery</option>
                  <option>Pickle & Grocery Freshness</option>
                  <option>Appliance Warranty & Return</option>
                  <option>Seller Storefront Onboarding</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">
                  Your Question
                </label>
                <textarea
                  required
                  rows={3}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Describe what you need help with..."
                  className="w-full rounded-lg border border-stone-300 p-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="inline-flex flex-1 min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#141413] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Submit Query</span>
                </button>
                {question.trim() && (
                  <button
                    type="button"
                    onClick={() => onAskAiGuide(question.trim())}
                    className="min-h-[42px] rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50"
                  >
                    Ask AI First
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Submitted Customer Queries */}
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <h3 className="text-sm font-semibold text-[#141413]">
              Recent Customer Queries ({queries.length})
            </h3>
            {queries.length === 0 ? (
              <p className="mt-2 text-xs text-stone-500">
                No custom queries raised yet. Questions submitted above appear here with live status.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-stone-100">
                {queries.slice(0, 5).map((q) => (
                  <li key={q._id} className="py-3 text-xs">
                    <div className="flex items-center justify-between gap-2 text-stone-500">
                      <span className="font-semibold text-[#141413]">{q.topic}</span>
                      <span className="font-mono text-[11px] text-[#1D4ED8]">
                        {q.status === 'open' ? 'Submitted' : 'Answered'}
                      </span>
                    </div>
                    <p className="mt-1 text-stone-700">{q.question}</p>
                    <p className="mt-1 text-[11px] text-stone-400">
                      {q.name}
                      {q.orderNumber ? ` · Order ${q.orderNumber}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
