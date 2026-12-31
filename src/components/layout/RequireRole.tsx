import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { LockIcon } from 'lucide-react';
import type { BrandCode, Role } from '../../types/api';
import { useAuth } from '../../contexts/AuthContext';
import { useBrands } from '../../contexts/BrandContext';
import { ROLE_LABELS } from '../../data/workflow';

interface RequireRoleProps {
  roles?: Role[];
  brand?: BrandCode;
  children: React.ReactNode;
}

export function RequireRole({ roles, brand, children }: RequireRoleProps) {
  const { role, isSuperuser, canAccessBrand, accessibleBrands, hasRole } = useAuth();
  const { activeBrandCode, setActiveBrandCode } = useBrands();

  useEffect(() => {
    if (brand && isSuperuser && activeBrandCode !== brand) {
      setActiveBrandCode(brand);
    }
  }, [brand, isSuperuser, activeBrandCode, setActiveBrandCode]);

  if (brand && !canAccessBrand(brand)) {
    const home = accessibleBrands[0] === 'GEMORA' ? '/gemora' : '/';
    return <Navigate to={home} replace />;
  }

  if (isSuperuser || !roles || hasRole(...roles)) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <LockIcon className="h-6 w-6 text-faint" aria-hidden="true" />
      <h1 className="mt-3 text-base font-semibold text-ink">This area isn't part of your role</h1>
      <p className="mt-1 max-w-sm text-sm text-muted">
        Available to {roles.map((r) => ROLE_LABELS[r]).join(', ')}. Ask an admin if you need access.
      </p>
      {role && <p className="mt-2 text-xs text-faint">Signed in as {ROLE_LABELS[role]}</p>}
    </div>
  );
}
