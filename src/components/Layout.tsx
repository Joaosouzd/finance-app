import { ReactNode } from 'react';
import {
  Home,
  TrendingUp,
  Calendar,
  Menu,
  Plus,
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
  onCreateTransaction: () => void;
}

const navigation = [
  { name: 'Transações', id: 'transactions', icon: TrendingUp },
  { name: 'Dashboard', id: 'dashboard', icon: Home },
  { name: 'Prazos', id: 'deadlines', icon: Calendar },
  { name: 'Mais', id: 'settings', icon: Menu },
];

const mobileNavigation = [
  navigation[0],
  navigation[1],
  { name: 'Nova transação', id: 'new-transaction', icon: Plus },
  navigation[2],
  navigation[3],
];

export const Layout = ({ children, currentPage, onNavigate, onCreateTransaction }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 bg-white shadow-lg md:block">
        <div className="flex h-full flex-col">
          <div className="flex h-28 items-center justify-center">
            <img src="/simpl-wordmark.png" alt="Simpl" className="max-h-20 w-32 translate-y-[13px] object-contain" />
          </div>

          <nav aria-label="Navegação principal" className="flex-1 space-y-1 px-4 py-6">
            {navigation.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-r-2 border-primary-500 bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <item.icon className="mr-3 h-5 w-5" aria-hidden="true" />
                  {item.name}
                </button>
              );
            })}
          </nav>

        </div>
      </aside>

      <div className="min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-64">
        <main className="min-w-0 px-3 py-3 sm:px-5 sm:py-5 lg:px-6 lg:py-6">{children}</main>
      </div>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-gray-200 bg-white md:hidden"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        {mobileNavigation.map((item) => {
          if (item.id === 'new-transaction') {
            return (
              <button
                key={item.id}
                type="button"
                onClick={onCreateTransaction}
                aria-label="Nova transação"
                title="Nova transação"
                className="flex min-w-0 items-center justify-center px-1 py-1"
              >
                <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary-500 text-white shadow-lg ring-4 ring-white transition-transform hover:scale-105 active:scale-95">
                  <Plus className="h-6 w-6" aria-hidden="true" />
                </span>
              </button>
            );
          }
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] leading-tight transition-colors ${
                isActive ? 'text-primary-700' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="w-full truncate text-center">{item.name}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
