import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { RefreshCwIcon } from 'lucide-react';
import { toast } from 'sonner';
import { zevoraNavGroups, gemoraNavGroups, canAccess } from '../../data/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { useBrands } from '../../contexts/BrandContext';
import { cx } from '../../utils/styles';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { role, isSuperuser } = useAuth();
  const { activeBrandCode } = useBrands();
  const [appVersion, setAppVersion] = useState<string>('');
  const [checking, setChecking] = useState(false);

  const isGemora = activeBrandCode === 'GEMORA';
  const groups = isGemora ? gemoraNavGroups : zevoraNavGroups;

  useEffect(() => {
    if (window.electron?.getVersion) {
      window.electron.getVersion().then((ver) => setAppVersion(ver)).catch(() => {});
    }
  }, []);

  const handleManualCheck = async () => {
    if (!window.electron?.checkForUpdates) {
      toast.info('Updates are handled automatically in the desktop application.');
      return;
    }
    setChecking(true);
    try {
      const res = await window.electron.checkForUpdates();
      if (res.status === 'dev-mode') {
        toast.info('Auto-update is disabled in development mode.');
      } else if (res.status === 'not-available') {
        toast.success(res.message || 'Current version is up to date.');
      } else if (res.status === 'downloaded') {
        toast.success(res.message || 'Update is ready to install.');
      } else if (res.status === 'downloading' || res.status === 'available') {
        toast.info(res.message || 'New update found. Downloading in the background...');
      } else if (res.status === 'ok') {
        toast.info('Checking for updates...');
      } else if (res.status === 'error') {
        toast.error(`Check failed: ${res.message || 'Unable to check updates'}`);
      }
    } catch {
      toast.error('Failed to check for updates.');
    } finally {
      setTimeout(() => setChecking(false), 2000);
    }
  };

  return (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-white/10 px-5">
        <div
          className={cx(
            'flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white',
            isGemora ? 'bg-accent' : 'bg-standard'
          )}
        >
          {isGemora ? 'G' : 'Z'}
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold">{isGemora ? 'Gemora' : 'Zevora Custom'}</p>
          <p className="truncate text-[11px] text-white/50">
            {isGemora ? 'Wholesale Clothing' : 'Custom Apparel'}
          </p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main">
        {groups.map((group) => {
          const items = group.items.filter((i) => canAccess(i, role, isSuperuser));
          if (items.length === 0) return null;
          return (
            <div key={group.label} className="mb-5">
              <p className="px-2 pb-1.5 text-[11px] font-medium text-white/40">{group.label}</p>
              <ul className="space-y-0.5">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/' || item.to === '/gemora'}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cx(
                          'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors duration-150',
                          isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
                        )
                      }
                    >
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-[11px] text-white/50">
        <div>
          <p className="font-medium text-white/70">Avenor Apparel (Pvt) Ltd</p>
          <p className="text-[10px] text-white/40">{appVersion ? `v${appVersion}` : 'Desktop'}</p>
        </div>
        {window.electron && (
          <button
            type="button"
            onClick={handleManualCheck}
            disabled={checking}
            className="flex items-center gap-1 rounded px-2 py-1 text-[10px] text-white/60 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            title="Check for updates"
          >
            <RefreshCwIcon className={cx('h-3 w-3', checking && 'animate-spin')} />
            <span>{checking ? 'Checking...' : 'Updates'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
