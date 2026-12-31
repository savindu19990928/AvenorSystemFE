import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Brand, BrandCode } from '../types/api';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';

interface BrandContextValue {
  brands: Brand[];
  zevoraBrand: Brand | null;
  gemoraBrand: Brand | null;
  activeBrandCode: BrandCode;
  activeBrand: Brand | null;
  canSwitchBrand: boolean;
  setActiveBrandCode: (code: BrandCode) => void;
  /** Backwards-compatible ID scope strictly locked to Zevora Custom (never Gemora). */
  scope: number | null;
  setScope: (id: number | null) => void;
  scopedBrand: Brand | null;
  brandById: (id?: number | null) => Brand | undefined;
}

const STORAGE_KEY = 'avenor.activeBrandCode';
const BrandContext = createContext<BrandContextValue | null>(null);

function isGemora(brand: Brand): boolean {
  return brand.code?.toUpperCase() === 'GEMORA' || brand.name.toLowerCase().includes('gemora');
}

function isZevora(brand: Brand): boolean {
  return brand.code?.toUpperCase() === 'ZEVORA_CUSTOM' || brand.name.toLowerCase().includes('zevora');
}

export function BrandProvider({ children }: { children: React.ReactNode }) {
  const { isSuperuser, accessibleBrands } = useAuth();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [preferredCode, setPreferredCode] = useState<BrandCode>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'GEMORA' || stored === 'ZEVORA_CUSTOM' ? stored : 'ZEVORA_CUSTOM';
  });

  useEffect(() => {
    let active = true;
    api
      .list<Brand>('/api/core/brands/')
      .then((list) => {
        if (!active) return;
        setBrands(list.filter((b) => b.is_active !== false));
      })
      .catch(() => {
        if (active) setBrands([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeBrandCode: BrandCode = isSuperuser
    ? preferredCode
    : (accessibleBrands[0] ?? 'ZEVORA_CUSTOM');

  const setActiveBrandCode = useCallback(
    (code: BrandCode) => {
      if (!isSuperuser) return;
      setPreferredCode(code);
      localStorage.setItem(STORAGE_KEY, code);
    },
    [isSuperuser]
  );

  const zevoraBrand = useMemo(() => brands.find(isZevora) ?? null, [brands]);
  const gemoraBrand = useMemo(() => brands.find(isGemora) ?? null, [brands]);
  const activeBrand = activeBrandCode === 'GEMORA' ? gemoraBrand : zevoraBrand;

  const value = useMemo<BrandContextValue>(
    () => ({
      brands,
      zevoraBrand,
      gemoraBrand,
      activeBrandCode,
      activeBrand,
      canSwitchBrand: isSuperuser,
      setActiveBrandCode,
      scope: activeBrandCode === 'ZEVORA_CUSTOM' ? (zevoraBrand?.id ?? null) : null,
      setScope: () => undefined,
      scopedBrand: activeBrand,
      brandById: (id) => brands.find((b) => b.id === id)
    }),
    [brands, zevoraBrand, gemoraBrand, activeBrandCode, activeBrand, isSuperuser, setActiveBrandCode]
  );

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export function useBrands(): BrandContextValue {
  const ctx = useContext(BrandContext);
  if (!ctx) throw new Error('useBrands must be used within BrandProvider');
  return ctx;
}
