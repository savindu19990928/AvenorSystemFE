import React, { useState } from 'react';
import { BarcodeIcon, SearchIcon } from 'lucide-react';
import { api, errorMessage } from '../../utils/api';
import type { GemoraProductVariant } from '../../types/gemora';
import { Button } from '../ui/Button';
import { cx, inputClass } from '../../utils/styles';

interface BarcodeLookupBarProps {
  onFound: (variant: GemoraProductVariant) => void;
  placeholder?: string;
  className?: string;
}

export function BarcodeLookupBar({
  onFound,
  placeholder = 'Scan or type variant barcode…',
  className
}: BarcodeLookupBarProps) {
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const code = barcode.trim();
    if (!code) return;
    setLoading(true);
    setError(null);
    try {
      const variant = await api.get<GemoraProductVariant>('/api/gemora/variants/by-barcode/', { barcode: code });
      onFound(variant);
      setBarcode('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={className}>
      <form onSubmit={lookup} className="flex items-center gap-2">
        <div className="relative flex-1">
          <BarcodeIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <input
            value={barcode}
            onChange={(e) => {
              setBarcode(e.target.value);
              if (error) setError(null);
            }}
            placeholder={placeholder}
            aria-label="Variant barcode lookup"
            className={cx(inputClass, 'pl-9 font-mono text-xs')}
          />
        </div>
        <Button type="submit" icon={SearchIcon} loading={loading} disabled={!barcode.trim()}>
          Lookup
        </Button>
      </form>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
