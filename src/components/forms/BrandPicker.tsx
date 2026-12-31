import React, { useEffect } from 'react';
import { CheckIcon } from 'lucide-react';
import { useBrands } from '../../contexts/BrandContext';
import { cx } from '../../utils/styles';

interface BrandPickerProps {
  value: number | null;
  onChange: (id: number) => void;
  disabled?: boolean;
  error?: string;
}

/**
 * Zevora Custom brand picker — strictly isolated from Gemora.
 * Automatically binds to the fixed Zevora Custom brand ID.
 */
export function BrandPicker({ value, onChange, disabled, error }: BrandPickerProps) {
  const { zevoraBrand } = useBrands();

  useEffect(() => {
    if (zevoraBrand && value !== zevoraBrand.id) {
      onChange(zevoraBrand.id);
    }
  }, [zevoraBrand, value, onChange]);

  return (
    <fieldset>
      <legend className="text-xs font-medium text-ink">
        Brand<span className="ml-0.5 text-danger">*</span>
      </legend>
      <div className="mt-1.5 grid grid-cols-1 gap-2">
        {!zevoraBrand ? (
          <p className="text-sm text-faint">Loading Zevora Custom…</p>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(zevoraBrand.id)}
            aria-pressed
            className={cx(
              'flex items-start gap-3 rounded-lg border border-standard bg-standard-soft px-3 py-2.5 text-left transition-[border-color,background-color] duration-150 disabled:cursor-not-allowed disabled:opacity-60'
            )}
          >
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-standard bg-standard text-white">
              <CheckIcon className="h-3 w-3" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-medium text-ink">{zevoraBrand.name}</span>
              <span className="block text-xs text-muted">
                {zevoraBrand.positioning || 'Custom & Promotional Apparel Manufacturing'} (strictly isolated from Gemora)
              </span>
            </span>
          </button>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </fieldset>
  );
}
