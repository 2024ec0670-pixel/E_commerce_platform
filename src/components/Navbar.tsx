import { ShoppingBag } from 'lucide-react';

export type AppRoute = 'catalog' | 'vendors' | 'orders' | 'support' | 'seller';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Navbar({
  activeRoute,
  onNavigate,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  const links: Array<{ id: AppRoute; label: string }> = [
    { id: 'catalog', label: 'Catalog' },
    { id: 'vendors', label: 'Studios' },
    { id: 'orders', label: 'Track Orders' },
    { id: 'support', label: 'Help & FAQs' },
    { id: 'seller', label: 'Seller Hub' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#FAF9F7]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="font-display text-xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          Mercato Atelier
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-stone-600"
        >
          {links.map((link) => {
            const isActive = activeRoute === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${
                  isActive
                    ? 'text-[#141413] font-semibold'
                    : 'text-stone-600 hover:text-[#141413]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#141413]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#141413] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-stone-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Bag</span>
            <span className="tabular-nums text-stone-300">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Compact mobile/tablet navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="flex lg:hidden items-center justify-between gap-2 overflow-x-auto border-t border-stone-200 px-4 py-2 text-xs font-medium text-stone-600"
      >
        {links.map((link) => {
          const isActive = activeRoute === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onNavigate(link.id)}
              className={`min-h-[36px] px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-stone-200/80 text-[#141413] font-semibold'
                  : 'text-stone-600 hover:text-[#141413]'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
