import React from 'react';
import { cx } from '../../utils/styles';

export function isPremium(name?: string | null): boolean {
  const s = (name ?? '').toLowerCase();
  return s.includes('premium') || s.includes('zevora');
}

export function isGemoraBrand(name?: string | null): boolean {
  return (name ?? '').toLowerCase().includes('gemora');
}

export function BrandTag({ name, className }: { name?: string | null; className?: string }) {
  if (!name) return <span className="text-xs text-faint">No brand</span>;
  const gemora = isGemoraBrand(name);
  const label = gemora ? 'Gemora' : name.replace(/ Brand$/, '');
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium',
        gemora ? 'bg-accent-soft text-accent' : 'bg-standard-soft text-standard',
        className
      )}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', gemora ? 'bg-accent' : 'bg-standard')} aria-hidden="true" />
      {label}
    </span>
  );
}
