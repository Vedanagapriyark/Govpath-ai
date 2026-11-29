import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { TranslationStrings } from '../lib/i18n.ts';
import type { AuthUser } from '../types.ts';

export type ActivePage =
  | 'landing'
  | 'dashboard'
  | 'saved'
  | 'exam-detail'
  | 'profile'
  | 'admin'
  | 'onboarding';

interface TopNavProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  user: AuthUser | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  t: TranslationStrings;
}

export function TopNav({ activePage, onNavigate, user, onOpenAuth, t }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: ActivePage; label: string }> = [
    { id: 'landing', label: t.navHome },
    { id: 'dashboard', label: t.navDiscover },
    { id: 'saved', label: t.navSaved },
    ...(user ? [{ id: 'profile' as ActivePage, label: t.navProfile }] : []),
    ...(user?.role === 'admin' ? [{ id: 'admin' as ActivePage, label: t.navAdmin }] : []),
  ];

  const handleNav = (page: ActivePage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#F4DDD0] bg-[#FFF8F4]/95 backdrop-blur-sm dark:border-[#302622] dark:bg-[#161211]/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav(user ? 'dashboard' : 'landing')}
          className="font-display shrink-0 cursor-pointer whitespace-nowrap text-xl font-semibold tracking-tight text-[#241C19] transition-colors hover:text-[#C85A40] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4654A] dark:text-[#FAF1EC] dark:hover:text-[#F08B71]"
        >
          GovPath AI
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive =
              activePage === item.id || (activePage === 'exam-detail' && item.id === 'dashboard');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4654A] ${
                  isActive
                    ? 'border-[#D4654A] text-[#241C19] dark:border-[#F08B71] dark:text-[#FAF1EC]'
                    : 'border-transparent text-[#6E5E58] hover:border-[#ECCAC0] hover:text-[#241C19] dark:text-[#B8A7A0] dark:hover:border-[#4A3B35] dark:hover:text-[#FAF1EC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={() => handleNav(activePage === 'dashboard' ? 'profile' : 'dashboard')}
              className="hidden shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#D4654A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#BD5238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4654A] focus-visible:ring-offset-2 dark:bg-[#D4654A] dark:hover:bg-[#E3775C] dark:focus-visible:ring-offset-[#161211] md:inline-flex"
            >
              {activePage === 'dashboard' ? t.navProfile : t.openDashboard}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#D4654A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#BD5238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4654A] focus-visible:ring-offset-2 dark:bg-[#D4654A] dark:hover:bg-[#E3775C] dark:focus-visible:ring-offset-[#161211] md:inline-flex"
            >
              {t.signIn}
            </button>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#F4DDD0] text-[#241C19] hover:bg-[#FDEEE5] dark:border-[#362B27] dark:text-[#FAF1EC] dark:hover:bg-[#241D1A] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#F4DDD0] bg-[#FFF8F4] px-4 py-4 dark:border-[#302622] dark:bg-[#161211] md:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  activePage === item.id
                    ? 'bg-[#FDEEE5] text-[#C85A40] dark:bg-[#27201D] dark:text-[#F08B71]'
                    : 'text-[#241C19] hover:bg-[#FDEEE5] dark:text-[#FAF1EC] dark:hover:bg-[#241D1A]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2">
              {user ? (
                <button
                  type="button"
                  onClick={() => handleNav('profile')}
                  className="w-full cursor-pointer rounded-lg bg-[#D4654A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#BD5238]"
                >
                  {user.name} · {t.navProfile}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="w-full cursor-pointer rounded-lg bg-[#D4654A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#BD5238]"
                >
                  {t.signIn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
