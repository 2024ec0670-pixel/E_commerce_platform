import {
  ArrowLeftRight,
  Bot,
  Loader2,
  Send,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AppRoute } from './Navbar';
import type { Product } from '../types/marketplace';
import { formatINR } from '../utils/currency';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedProductIds?: string[];
  suggestedNavigation?: string;
  followUpPrompts?: string[];
  isError?: boolean;
}

interface AiGuideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  prefillPrompt?: string | null;
  onClearPrefill: () => void;
  products: Product[];
  activeRoute: AppRoute;
  cartCount: number;
  onAddToCart: (product: Product, quantity: number) => void;
  onCompareSimilar: (product: Product) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenCompareModal: () => void;
}

const STARTER_PROMPTS = [
  'Compare mango pickle rates across sellers',
  'Best home appliances under ₹2,500',
  'How does multi-vendor split checkout work?',
  'How do I add products in Seller Hub?',
];

export function AiGuideDrawer({
  isOpen,
  onClose,
  prefillPrompt,
  onClearPrefill,
  products,
  activeRoute,
  cartCount,
  onAddToCart,
  onCompareSimilar,
  onNavigate,
  onOpenCompareModal,
}: AiGuideDrawerProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am your Mercato Atelier Guide. Ask me to compare INR rates across sellers, recommend pickles, home decor, or appliances for your budget, or explain how checkout, order tracking, and Seller Hub work.',
      followUpPrompts: STARTER_PROMPTS.slice(0, 3),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: AiChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/ai/guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory
            .filter((m) => !m.isError)
            .map((m) => ({ role: m.role, text: m.text })),
          catalog: products
            .filter((p) => p.isActive)
            .map((p) => ({
              id: p._id,
              title: p.title,
              vendorName: p.vendorName,
              category: p.category,
              price: p.price,
              unitLabel: p.unitLabel,
              stock: p.stock,
              compareGroup: p.compareGroup,
            })),
          activeRoute,
          cartCount,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        recommendedProductIds?: string[];
        suggestedNavigation?: string;
        followUpPrompts?: string[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || `AI Guide error (${response.status})`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Here is what I found for you.',
          recommendedProductIds: data.recommendedProductIds,
          suggestedNavigation: data.suggestedNavigation,
          followUpPrompts: data.followUpPrompts,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'Unable to reach the AI Help Guide right now.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (isOpen && prefillPrompt) {
      const q = prefillPrompt;
      onClearPrefill();
      void sendMessage(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, prefillPrompt]);

  if (!isOpen) return null;

  const handleRouteShortcut = (nav: string) => {
    if (nav === 'compare') {
      onOpenCompareModal();
      return;
    }
    if (
      nav === 'catalog' ||
      nav === 'vendors' ||
      nav === 'orders' ||
      nav === 'support' ||
      nav === 'seller'
    ) {
      onNavigate(nav);
    }
  };

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex h-[min(640px,85vh)] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border border-stone-300 bg-white shadow-2xl sm:right-6 sm:bottom-6"
      role="dialog"
      aria-modal="false"
      aria-label="Interactive AI Shopping and Help Guide"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-stone-200 bg-[#141413] px-5 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <Bot className="h-4 w-4 text-blue-400" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold">Mercato AI Guide</h2>
            <p className="text-[11px] text-stone-300">
              INR rate comparisons, product picks & app help
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Guide"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 hover:bg-stone-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-[#FAF9F7] p-4">
        {messages.map((msg) => {
          const recommended = (msg.recommendedProductIds || [])
            .map((id) => products.find((p) => p._id === id))
            .filter((p): p is Product => Boolean(p));

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#1D4ED8] text-white'
                    : msg.isError
                      ? 'border border-red-200 bg-red-50 text-red-800'
                      : 'border border-stone-200 bg-white text-[#141413]'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
              </div>

              {/* Recommended Product Action Cards */}
              {recommended.length > 0 && (
                <div className="mt-2 w-full max-w-[92%] space-y-2">
                  {recommended.map((prod) => (
                    <div
                      key={prod._id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#141413]">
                          {prod.title}
                        </p>
                        <p className="truncate text-stone-500">
                          {prod.vendorName} ·{' '}
                          <span className="font-mono font-semibold text-[#141413]">
                            {formatINR(prod.price)}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {prod.compareGroup && (
                          <button
                            type="button"
                            onClick={() => onCompareSimilar(prod)}
                            title="Compare similar seller rates"
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 text-stone-600 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={prod.stock <= 0}
                          onClick={() => onAddToCart(prod, 1)}
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-[#141413] px-2.5 font-semibold text-white hover:bg-[#1D4ED8] disabled:bg-stone-200 disabled:text-stone-500"
                        >
                          <ShoppingBag className="h-3 w-3" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Suggested Navigation */}
              {msg.suggestedNavigation &&
                msg.suggestedNavigation !== 'none' && (
                  <button
                    type="button"
                    onClick={() => handleRouteShortcut(msg.suggestedNavigation!)}
                    className="mt-2 rounded-lg border border-[#1D4ED8]/30 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100"
                  >
                    Open {msg.suggestedNavigation} view →
                  </button>
                )}

              {/* Follow-up Quick Prompts */}
              {msg.followUpPrompts && msg.followUpPrompts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {msg.followUpPrompts.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() => void sendMessage(promptText)}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" />
            <span>Checking catalog rates and guide...</span>
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-stone-200 bg-white p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about prices, pickles, appliances, or help..."
          aria-label="Message AI Guide"
          className="h-10 flex-1 rounded-lg border border-stone-300 px-3 text-sm focus:border-[#1D4ED8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1D4ED8] text-white transition-colors hover:bg-blue-800 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
