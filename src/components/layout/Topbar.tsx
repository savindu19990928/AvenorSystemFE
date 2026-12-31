import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BellIcon, LogOutIcon, MenuIcon, SearchIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useBrands } from '../../contexts/BrandContext';
import type { AppNotification, BrandCode } from '../../types/api';
import { api } from '../../utils/api';
import { ROLE_LABELS } from '../../data/workflow';
import { cx } from '../../utils/styles';

const FIXED_BRANDS: { code: BrandCode; label: string }[] = [
  { code: 'ZEVORA_CUSTOM', label: 'Zevora Custom' },
  { code: 'GEMORA', label: 'Gemora' }
];

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, role, isSuperuser, logout } = useAuth();
  const { activeBrandCode, canSwitchBrand, setActiveBrandCode } = useBrands();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [unread, setUnread] = useState(0);

  const isGemora = activeBrandCode === 'GEMORA';
  const notificationsPath = isGemora ? '/gemora/notifications' : '/notifications';

  useEffect(() => {
    let active = true;
    const endpoint = isGemora ? '/api/gemora/notifications/' : '/api/core/notifications/';
    const load = () =>
      api
        .list<AppNotification>(endpoint, { is_read: false })
        .then((list) => {
          if (active) setUnread(list.length);
        })
        .catch(() => {
          if (active) setUnread(0);
        });
    load();
    const t = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [isGemora]);

  const handleSwitchBrand = (code: BrandCode) => {
    if (!canSwitchBrand || code === activeBrandCode) return;
    setActiveBrandCode(code);
    setQuery('');
    navigate(code === 'GEMORA' ? '/gemora' : '/');
  };

  const showSearch = isGemora
    ? true
    : Boolean(role && role !== 'PRODUCT_MANAGER') || isSuperuser;

  const searchPlaceholder = isGemora
    ? role === 'SALESMAN' || role === 'PRODUCT_MANAGER'
      ? 'Search style number, product, or barcode…'
      : 'Find Gemora request, e.g. GMR-2027-000001'
    : 'Find order by ID, e.g. ORD-2026-000125';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (isGemora) {
      if (role === 'SALESMAN' || role === 'PRODUCT_MANAGER') {
        navigate(`/gemora/products?search=${encodeURIComponent(q)}`);
      } else {
        navigate(`/gemora/order-requests?search=${encodeURIComponent(q)}`);
      }
    } else {
      navigate(`/orders?search=${encodeURIComponent(q)}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur lg:px-6">
      <button type="button" onClick={onMenu} className="rounded-md p-1.5 text-muted hover:bg-canvas lg:hidden" aria-label="Open menu">
        <MenuIcon className="h-5 w-5" />
      </button>

      {showSearch && (
        <form onSubmit={submit} className="relative hidden max-w-sm flex-1 sm:block" role="search">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-9 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-sm outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint focus:border-accent focus:bg-surface focus:ring-2 focus:ring-accent/20"
          />
        </form>
      )}

      <div className="ml-auto flex items-center gap-2">
        {canSwitchBrand ? (
          <div className="flex items-center rounded-lg border border-line bg-canvas p-0.5" role="radiogroup" aria-label="Switch brand system">
            {FIXED_BRANDS.map((b) => (
              <button
                key={b.code}
                type="button"
                role="radio"
                aria-checked={activeBrandCode === b.code}
                onClick={() => handleSwitchBrand(b.code)}
                className={cx(
                  'whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150',
                  activeBrandCode === b.code
                    ? b.code === 'GEMORA'
                      ? 'bg-accent text-white shadow-sm'
                      : 'bg-standard text-white shadow-sm'
                    : 'text-muted hover:text-ink'
                )}
              >
                {b.label}
              </button>
            ))}
          </div>
        ) : (
          <span
            className={cx(
              'hidden items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium sm:inline-flex',
              isGemora ? 'bg-accent-soft text-accent' : 'bg-standard-soft text-standard'
            )}
          >
            <span className={cx('h-1.5 w-1.5 rounded-full', isGemora ? 'bg-accent' : 'bg-standard')} aria-hidden="true" />
            {isGemora ? 'Gemora' : 'Zevora Custom'}
          </span>
        )}

        <Link
          to={notificationsPath}
          className="relative rounded-md p-2 text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink"
          aria-label={`Notifications, ${unread} unread`}
        >
          <BellIcon className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>

        <div className="flex items-center gap-2.5 border-l border-line pl-3">
          <div className="hidden text-right leading-tight sm:block">
            <p className="text-sm font-medium text-ink">
              {user ? `${user.first_name} ${user.last_name}`.trim() || user.username : ''}
            </p>
            <p className="text-xs text-muted">
              {isSuperuser ? 'Superuser' : role ? ROLE_LABELS[role] : ''}
            </p>
          </div>
          <button type="button" onClick={logout} className="rounded-md p-2 text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink" aria-label="Sign out">
            <LogOutIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
