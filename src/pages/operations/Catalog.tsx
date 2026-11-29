import React, { useMemo, useState } from 'react';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useBrands } from '../../contexts/BrandContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { Product, ProductDetail, ProductSpecification } from '../../types/api';
import { PRODUCT_TYPES } from '../../data/workflow';
import { formatMoney, humanize, toNumber } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { SearchInput } from '../../components/ui/SearchInput';
import { StateMessage } from '../../components/ui/StateMessage';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { isPremium } from '../../components/ui/BrandTag';
import { ProductFormModal } from '../../components/catalog/ProductFormModal';
import { SpecFormModal } from '../../components/catalog/SpecFormModal';
import { cx, inputClass } from '../../utils/styles';

interface CatalogPayload {
  products: Product[];
  deletedIds: Set<number>;
}

export function CatalogPage() {
  const { hasRole } = useAuth();
  const { brands, scope } = useBrands();
  const canManageCatalog = hasRole('ADMIN', 'PRODUCT_MANAGER');

  const [search, setSearch] = useState('');
  const [productType, setProductType] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [includeDeleted, setIncludeDeleted] = useState(false);

  const [productModal, setProductModal] = useState<'new' | Product | null>(null);
  const [specModal, setSpecModal] = useState<{ product: Product; spec?: ProductSpecification | null } | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deletingSpec, setDeletingSpec] = useState<{ product: Product; spec: ProductSpecification } | null>(null);

  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [specsByProduct, setSpecsByProduct] = useState<Record<number, ProductSpecification[]>>({});
  const [loadingSpecs, setLoadingSpecs] = useState<Record<number, boolean>>({});

  const q = useDebounce(search.trim().toLowerCase());
  const { run, pending } = useAction();

  const { data, loading, error, reload } = useApi<CatalogPayload>(async () => {
    const active = await api.list<Product>('/api/catalog/products/');
    if (canManageCatalog && includeDeleted) {
      const all = await api.list<Product>('/api/catalog/products/', { include_deleted: 'true' });
      const activeSet = new Set(active.map((p) => p.id));
      const deletedIds = new Set(all.filter((p) => !activeSet.has(p.id)).map((p) => p.id));
      return { products: all, deletedIds };
    }
    return { products: active, deletedIds: new Set<number>() };
  }, [canManageCatalog, includeDeleted]);

  const allSpecs = useApi(
    () => api.list<ProductSpecification>('/api/catalog/specifications/', { product__brand: scope }),
    [scope]
  );

  const specsGrouped = useMemo(() => {
    const map: Record<number, ProductSpecification[]> = {};
    (allSpecs.data ?? []).forEach((s) => {
      if (!map[s.product]) map[s.product] = [];
      map[s.product].push(s);
    });
    return { ...map, ...specsByProduct };
  }, [allSpecs.data, specsByProduct]);

  const loadProductSpecs = async (productId: number, force = false) => {
    if (!force && specsByProduct[productId]) return;
    setLoadingSpecs((prev) => ({ ...prev, [productId]: true }));
    try {
      const detail = await api.get<ProductDetail>(
        `/api/catalog/products/${productId}/`,
        canManageCatalog && includeDeleted ? { include_deleted: 'true' } : undefined
      );
      setSpecsByProduct((prev) => ({ ...prev, [productId]: detail.specifications ?? [] }));
    } catch {
      // ignore fallback — list query will still show cached specs if present
    } finally {
      setLoadingSpecs((prev) => ({ ...prev, [productId]: false }));
    }
  };

  const toggleExpand = (productId: number) => {
    const next = !expanded[productId];
    setExpanded((prev) => ({ ...prev, [productId]: next }));
    if (next) void loadProductSpecs(productId);
  };

  const refreshAll = async (productId?: number) => {
    reload();
    allSpecs.reload();
    if (productId) {
      await loadProductSpecs(productId, true);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    const res = await run(
      () => api.del(`/api/catalog/products/${deletingProduct.id}/`),
      `${deletingProduct.name} moved to deleted products`
    );
    if (res !== undefined) {
      setDeletingProduct(null);
      await refreshAll();
    }
  };

  const handleRestoreProduct = async (product: Product) => {
    const res = await run(
      () => api.post(`/api/catalog/products/${product.id}/restore/`),
      `${product.name} restored`
    );
    if (res !== undefined) {
      await refreshAll(product.id);
    }
  };

  const handleDeleteSpec = async () => {
    if (!deletingSpec) return;
    const { product, spec } = deletingSpec;
    const res = await run(
      () => api.del(`/api/catalog/products/${product.id}/specifications/${spec.id}/`),
      `Specification ${spec.sku} deleted`
    );
    if (res !== undefined) {
      setDeletingSpec(null);
      await refreshAll(product.id);
    }
  };

  const visibleBrands = brands.filter((b) => !scope || b.id === scope);
  const deletedIds = useMemo(() => data?.deletedIds ?? new Set<number>(), [data]);

  const filteredProducts = useMemo(() => {
    const productsList = data?.products ?? [];
    return productsList.filter((p) => {
      if (productType && p.product_type !== productType) return false;
      if (activeFilter === 'active' && (!p.is_active || deletedIds.has(p.id))) return false;
      if (activeFilter === 'inactive' && p.is_active) return false;
      if (activeFilter === 'deleted' && !deletedIds.has(p.id)) return false;
      if (!q) return true;
      const specs = specsGrouped[p.id] ?? [];
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.default_gsm ?? '').toLowerCase().includes(q) ||
        (p.fabric_composition ?? '').toLowerCase().includes(q) ||
        specs.some(
          (s) =>
            s.sku.toLowerCase().includes(q) ||
            s.colour.toLowerCase().includes(q) ||
            s.size.toLowerCase().includes(q)
        )
      );
    });
  }, [data, productType, activeFilter, q, deletedIds, specsGrouped]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product catalogue"
        description="Each brand keeps its own products, variant specifications (XS–7XL, colour, GSM, SKU) and base prices."
        actions={
          canManageCatalog && (
            <Button variant="primary" icon={PlusIcon} onClick={() => setProductModal('new')}>
              New product
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search product name, code, GSM, fabric or SKU"
          className="flex-1"
        />
        <select
          aria-label="Product type"
          className={`${inputClass} lg:w-44`}
          value={productType}
          onChange={(e) => setProductType(e.target.value)}
        >
          <option value="">All types</option>
          {PRODUCT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <select
          aria-label="Product status"
          className={`${inputClass} lg:w-40`}
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          {canManageCatalog && includeDeleted && <option value="deleted">Deleted</option>}
        </select>
        {canManageCatalog && (
          <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-sm text-muted">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line accent-[#1f6f5c]"
              checked={includeDeleted}
              onChange={(e) => {
                setIncludeDeleted(e.target.checked);
                if (!e.target.checked && activeFilter === 'deleted') setActiveFilter('');
              }}
            />
            Show deleted
          </label>
        )}
      </div>

      {loading && !data ? (
        <StateMessage kind="loading" />
      ) : error ? (
        <StateMessage kind="error" message={error} onRetry={reload} />
      ) : (
        <div className={cx('grid gap-6', visibleBrands.length > 1 && 'lg:grid-cols-2')}>
          {visibleBrands.map((b) => {
            const products = filteredProducts.filter((p) => p.brand === b.id);
            const premium = isPremium(b.name);
            return (
              <section key={b.id} className="rounded-xl border border-line bg-surface">
                <header
                  className={cx(
                    'flex items-center justify-between rounded-t-xl border-b px-5 py-4',
                    premium ? 'border-premium/20 bg-premium-soft' : 'border-standard/20 bg-standard-soft'
                  )}
                >
                  <div>
                    <h2 className={cx('text-base font-semibold', premium ? 'text-premium' : 'text-standard')}>{b.name}</h2>
                    <p className="text-xs text-muted">{b.positioning}</p>
                  </div>
                  <span className="text-xs font-medium text-muted tabular-nums">
                    {products.length} product{products.length === 1 ? '' : 's'}
                  </span>
                </header>

                {products.length === 0 ? (
                  <StateMessage kind="empty" title="No products match" />
                ) : (
                  <ul className="divide-y divide-line">
                    {products.map((p) => {
                      const isDeleted = deletedIds.has(p.id);
                      const isOpen = !!expanded[p.id];
                      const specs = specsGrouped[p.id] ?? [];
                      return (
                        <li key={p.id} className={cx('px-5 py-4', isDeleted && 'bg-canvas/70 opacity-75')}>
                          <div className="flex items-start gap-4">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-medium text-ink">{p.name}</p>
                                {isDeleted ? (
                                  <StatusBadge status="DELETED" label="Deleted" />
                                ) : !p.is_active ? (
                                  <span className="rounded bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-faint">Inactive</span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 font-mono text-xs text-faint">{p.code}</p>
                              <p className="mt-1 text-sm text-muted">
                                {[humanize(p.product_type), p.default_gsm, p.fabric_composition].filter(Boolean).join(' · ')}
                              </p>
                              {p.description && <p className="mt-1 text-xs text-faint">{p.description}</p>}

                              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(p.id)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-accent"
                                >
                                  {isOpen ? (
                                    <ChevronDownIcon className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronRightIcon className="h-3.5 w-3.5" />
                                  )}
                                  Specifications ({specs.length})
                                </button>
                                {canManageCatalog && !isDeleted && (
                                  <button
                                    type="button"
                                    onClick={() => setSpecModal({ product: p, spec: null })}
                                    className="text-xs font-medium text-accent hover:underline"
                                  >
                                    + Add specification
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 text-right">
                              <p className="text-sm font-semibold tabular-nums">{formatMoney(p.base_price)}</p>
                              <p className="text-[11px] text-faint">base / pc</p>
                              {canManageCatalog && (
                                <div className="mt-2 flex items-center justify-end gap-1">
                                  {isDeleted ? (
                                    <Button
                                      size="sm"
                                      icon={RotateCcwIcon}
                                      loading={pending}
                                      onClick={() => handleRestoreProduct(p)}
                                    >
                                      Restore
                                    </Button>
                                  ) : (
                                    <>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        icon={PencilIcon}
                                        onClick={() => setProductModal(p)}
                                        aria-label={`Edit ${p.name}`}
                                        title="Edit product"
                                      />
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        icon={Trash2Icon}
                                        onClick={() => setDeletingProduct(p)}
                                        aria-label={`Delete ${p.name}`}
                                        title="Soft-delete product"
                                      />
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {isOpen && (
                            <div className="mt-3 rounded-lg border border-line bg-canvas/50 p-3">
                              {loadingSpecs[p.id] && specs.length === 0 ? (
                                <p className="text-xs text-muted">Loading specifications…</p>
                              ) : specs.length === 0 ? (
                                <p className="text-xs text-muted">No specifications recorded for this product yet.</p>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs">
                                    <thead className="border-b border-line text-left text-faint">
                                      <tr>
                                        <th className="py-1.5 pr-3 font-medium">SKU</th>
                                        <th className="py-1.5 pr-3 font-medium">Size</th>
                                        <th className="py-1.5 pr-3 font-medium">Colour</th>
                                        <th className="py-1.5 pr-3 font-medium">GSM</th>
                                        <th className="py-1.5 pr-3 text-right font-medium">Surcharge</th>
                                        <th className="py-1.5 text-right font-medium">Variant price</th>
                                        {canManageCatalog && !isDeleted && <th className="w-16 py-1.5 text-right font-medium">Actions</th>}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line/60">
                                      {specs.map((s) => (
                                        <tr key={s.id}>
                                          <td className="py-1.5 pr-3 font-mono text-ink">{s.sku}</td>
                                          <td className="py-1.5 pr-3 font-medium">{s.size}</td>
                                          <td className="py-1.5 pr-3 text-muted">{s.colour}</td>
                                          <td className="py-1.5 pr-3 text-muted">{s.gsm || p.default_gsm || '—'}</td>
                                          <td className="py-1.5 pr-3 text-right tabular-nums text-muted">
                                            {toNumber(s.additional_price) > 0 ? `+${formatMoney(s.additional_price)}` : '—'}
                                          </td>
                                          <td className="py-1.5 text-right font-medium tabular-nums">
                                            {formatMoney(toNumber(p.base_price) + toNumber(s.additional_price))}
                                          </td>
                                          {canManageCatalog && !isDeleted && (
                                            <td className="py-1.5 text-right">
                                              <div className="inline-flex items-center gap-1">
                                                <button
                                                  type="button"
                                                  onClick={() => setSpecModal({ product: p, spec: s })}
                                                  className="rounded p-1 text-muted hover:bg-surface hover:text-ink"
                                                  aria-label={`Edit specification ${s.sku}`}
                                                  title="Edit specification"
                                                >
                                                  <PencilIcon className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setDeletingSpec({ product: p, spec: s })}
                                                  className="rounded p-1 text-muted hover:bg-surface hover:text-danger"
                                                  aria-label={`Delete specification ${s.sku}`}
                                                  title="Delete specification"
                                                >
                                                  <Trash2Icon className="h-3.5 w-3.5" />
                                                </button>
                                              </div>
                                            </td>
                                          )}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <ProductFormModal
        open={productModal !== null}
        product={productModal === 'new' ? null : productModal}
        defaultBrand={scope}
        onClose={() => setProductModal(null)}
        onDone={() => {
          const editedId = productModal && productModal !== 'new' ? productModal.id : undefined;
          setProductModal(null);
          void refreshAll(editedId);
        }}
      />

      <SpecFormModal
        product={specModal?.product ?? null}
        spec={specModal?.spec ?? null}
        onClose={() => setSpecModal(null)}
        onDone={() => {
          const pid = specModal?.product.id;
          setSpecModal(null);
          if (pid) setExpanded((prev) => ({ ...prev, [pid]: true }));
          void refreshAll(pid);
        }}
      />

      <ConfirmDialog
        open={!!deletingProduct}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleDeleteProduct}
        pending={pending}
        danger
        title={`Delete ${deletingProduct?.name ?? ''}?`}
        message="This soft-deletes the product so it no longer appears for new quotations or orders, while preserving existing order history. You can restore it anytime using 'Show deleted'."
        confirmLabel="Delete product"
      />

      <ConfirmDialog
        open={!!deletingSpec}
        onClose={() => setDeletingSpec(null)}
        onConfirm={handleDeleteSpec}
        pending={pending}
        danger
        title={`Delete specification ${deletingSpec?.spec.sku ?? ''}?`}
        message={`This permanently removes ${deletingSpec?.spec.colour ?? ''} / ${deletingSpec?.spec.size ?? ''} from ${deletingSpec?.product.name ?? ''}.`}
        confirmLabel="Delete specification"
      />
    </div>
  );
}
