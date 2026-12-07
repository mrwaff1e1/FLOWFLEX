import { User } from 'lucide-react';

export type AppView = 'home' | 'search' | 'targets';

interface HeaderProps {
  activeView: AppView;
  targetCount: number;
  userDisplayName: string | null;
  isSignedIn: boolean;
  onNavigate: (view: AppView) => void;
  onOpenAccount: () => void;
}

export function Header({
  activeView,
  targetCount,
  userDisplayName,
  isSignedIn,
  onNavigate,
  onOpenAccount,
}: HeaderProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'home', label: 'Home page' },
    { id: 'search', label: 'Model search' },
    {
      id: 'targets',
      label: targetCount > 0 ? `Targeted models (${targetCount})` : 'Targeted models',
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-black/95 border-b border-white/15">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-neutral-300 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Flow Flex
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                  isActive
                    ? 'text-white border-white'
                    : 'text-neutral-400 border-transparent hover:text-white hover:border-white/35'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={isSignedIn ? `Account: ${userDisplayName ?? 'Signed in'}` : 'Account'}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium bg-white text-black hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="max-w-[110px] truncate">
              {isSignedIn ? (userDisplayName || 'Account') : 'Account'}
            </span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-white/10 px-4 flex items-center justify-between gap-2"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`py-2.5 text-xs font-medium whitespace-nowrap transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                isActive
                  ? 'text-white border-white'
                  : 'text-neutral-400 border-transparent hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
