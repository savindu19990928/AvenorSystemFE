import React from 'react';
import { CopyIcon } from 'lucide-react';
import { toast } from 'sonner';
import { cx } from '../../utils/styles';

/** Deterministic decorative barcode bars + copyable code value for Gemora product variants. */
export function BarcodeBadge({ code, className, compact = false }: { code?: string | null; className?: string; compact?: boolean }) {
  if (!code) return <span className="text-xs text-faint">—</span>;

  const bars: number[] = [];
  for (let i = 0; i < Math.min(code.length, 14); i++) {
    const c = code.charCodeAt(i);
    bars.push((c % 3) + 1);
    bars.push(((c >> 2) % 2) + 1);
  }

  const copy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard
      ?.writeText(code)
      .then(() => toast.success(`Copied barcode ${code}`))
      .catch(() => undefined);
  };

  let x = 0;
  return (
    <button
      type="button"
      onClick={copy}
      title="Click to copy barcode"
      className={cx(
        'inline-flex items-center gap-2 rounded-md border border-line bg-canvas px-2 py-1 font-mono text-[11px] text-ink transition-colors hover:border-line-strong hover:bg-surface',
        className
      )}
    >
      {!compact && (
        <svg viewBox="0 0 80 18" className="h-3.5 w-12 shrink-0 fill-ink" aria-hidden="true">
          {bars.slice(0, 24).map((w, idx) => {
            const rectX = x;
            x += w + 1;
            return idx % 2 === 0 ? <rect key={idx} x={rectX} y={0} width={w} height={18} /> : null;
          })}
        </svg>
      )}
      <span className="truncate">{code}</span>
      <CopyIcon className="h-3 w-3 shrink-0 text-faint" aria-hidden="true" />
    </button>
  );
}
