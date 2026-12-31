import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDownIcon, ChevronRightIcon, PlusIcon, ShoppingBagIcon, XIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { GemoraProduct, GemoraProductCategory, GemoraProductVariant } from '../../types/gemora';
import { GEMORA_PRODUCT_CATEGORIES, GEMORA_SIZES } from '../../data/gemoraWorkflow';
import { formatMoney, formatNumber, humanize } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { SearchInput } from '../../components/ui/SearchInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { StateMessage } from '../../components/ui/StateMessage';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { BarcodeBadge } from '../../components/gemora/BarcodeBadge';
import { BarcodeLookupBar } from '../../components/gemora/BarcodeLookupBar';
import { cx, inputClass } from '../../utils/styles';

export function GemoraProductsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'PRODUCT_MANAGER');
  const canRequest = hasRole('ADMIN', 'SALES', 'SALESMAN');

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [category, setCategory] = useState('');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [scanned, setScanned] = useState<GemoraProductVariant | null>(null);
  const [productModal, setProductModal] = useState<GemoraProduct | 'new' | null>(null);
  const [variantModal, setVariantModal] = useState<{ product: GemoraProduct; variant?: GemoraProductVariant | null } | null>(null);

  const q = useDebounce(search.trim());
  const { data, loading, error, reload } = useApi(
    () => api.list<GemoraProduct>('/api/gemora/products/', { search: q, category }),
    [q, category]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products & barcodes"
        description="Wholesale products identified by unique style number, size/color variants, and auto-generated EAN-13 barcodes."
        actions={
          canManage && (
            <Button variant="primary" icon={PlusIcon} onClick={() => setProductModal('new')}>
              New product
            </Button>
          )
        }
      />

      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <BarcodeLookupBar onFound={setScanned} className="flex-1" placeholder="Scan or type EAN-13 barcode to inspect stock & price…" />
        </div>
        {scanned && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-accent/30 bg-accent-soft/40 p-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-accent">{scanned.style_number ?? `Product #${scanned.product}`}</span>
                <span className="text-sm font-semibold text-ink">{scanned.product_name}</span>
                <StatusBadge status="ACTIVE" label={`${scanned.size} / ${scanned.color}`} />
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                <BarcodeBadge code={scanned.barcode} compact />
                <span>SKU: <strong className="font-mono text-ink">{scanned.sku}</strong></span>
                <span>Wholesale: <strong className="text-ink">{formatMoney(scanned.effective_price ?? scanned.wholesale_price)}</strong></span>
                <span>Available stock: <strong className="text-ink">{formatNumber(scanned.stock?.available_quantity ?? 0)}</strong></span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {canRequest && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={ShoppingBagIcon}
                  onClick={() => navigate(`/gemora/order-requests?variant=${scanned.id}`)}
                >
                  Request for shop
                </Button>
              )}
              <Button size="sm" variant="ghost" icon={XIcon} onClick={() => setScanned(null)}>
                Dismiss
              </Button>
            </div>
          </div>
        )}
      </Panel>

      <Panel flush>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search style number, product name, fabric, GSM…" className="flex-1" />
          <select aria-label="Category" className={cx(inputClass, 'sm:w-48')} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {GEMORA_PRODUCT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {loading && !data ? (
          <StateMessage kind="loading" />
        ) : error ? (
          <StateMessage kind="error" message={error} onRetry={reload} />
        ) : !data || data.length === 0 ? (
          <StateMessage kind="empty" title="No Gemora products found" message="Add products with style numbers and size/color variants." />
        ) : (
          <ul className="divide-y divide-line">
            {data.map((p) => {
              const isOpen = !!expanded[p.id];
              const variants = p.variants ?? [];
              const totalAvail = variants.reduce((s, v) => s + (v.stock?.available_quantity ?? 0), 0);
              return (
                <li key={p.id}>
                  <div
                    onClick={() => setExpanded((prev) => ({ ...prev, [p.id]: !isOpen }))}
                    className="flex cursor-pointer flex-wrap items-center gap-3 px-4 py-3.5 transition-colors hover:bg-canvas/50"
                  >
                    {isOpen ? <ChevronDownIcon className="h-4 w-4 text-faint" /> : <ChevronRightIcon className="h-4 w-4 text-faint" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-xs font-semibold text-ink">
                          {p.style_number}
                        </span>
                        <p className="text-sm font-semibold text-ink">{p.name}</p>
                        <StatusBadge status={p.has_stock_created ? 'ACTIVE' : 'PENDING'} label={p.has_stock_created ? 'Stock ready' : 'No stock yet'} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {humanize(p.category)}
                        {p.fabric_details ? ` · ${p.fabric_details}` : ''}
                        {p.gsm ? ` · ${p.gsm}` : ''}
                        {` · ${variants.length} variant${variants.length === 1 ? '' : 's'}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums">{formatMoney(p.wholesale_price)}</p>
                      <p className="text-xs text-muted tabular-nums">{formatNumber(totalAvail)} avail.</p>
                    </div>
                    {canManage && (
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button size="sm" onClick={() => setVariantModal({ product: p, variant: null })}>
                          Add variant
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setProductModal(p)}>
                          Edit
                        </Button>
                      </div>
                    )}
                  </div>

                  {isOpen && (
                    <div className="border-t border-line bg-canvas/35 px-4 py-3 sm:px-10">
                      {variants.length === 0 ? (
                        <p className="text-xs text-muted">No size/color variants yet.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-line text-[11px] uppercase tracking-wide text-faint">
                                <th className="py-2 pr-3">Size / Color</th>
                                <th className="py-2 pr-3">SKU</th>
                                <th className="py-2 pr-3">Barcode</th>
                                <th className="py-2 pr-3 text-right">Wholesale</th>
                                <th className="py-2 pr-3 text-right">On hand</th>
                                <th className="py-2 pr-3 text-right">Reserved</th>
                                <th className="py-2 pr-3 text-right">Available</th>
                                {canManage && <th className="py-2" />}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                              {variants.map((v) => (
                                <tr key={v.id}>
                                  <td className="py-2.5 pr-3 font-medium text-ink">
                                    {v.size} / {v.color}
                                  </td>
                                  <td className="py-2.5 pr-3 font-mono text-muted">{v.sku}</td>
                                  <td className="py-2.5 pr-3">
                                    <BarcodeBadge code={v.barcode} />
                                  </td>
                                  <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(v.effective_price ?? p.wholesale_price)}</td>
                                  <td className="py-2.5 pr-3 text-right tabular-nums">{formatNumber(v.stock?.quantity_on_hand ?? 0)}</td>
                                  <td className="py-2.5 pr-3 text-right text-warn tabular-nums">{formatNumber(v.stock?.reserved_quantity ?? 0)}</td>
                                  <td className="py-2.5 pr-3 text-right font-semibold text-accent tabular-nums">
                                    {formatNumber(v.stock?.available_quantity ?? 0)}
                                  </td>
                                  {canManage && (
                                    <td className="py-2.5 text-right">
                                      <Button size="sm" variant="ghost" onClick={() => setVariantModal({ product: p, variant: v })}>
                                        Edit
                                      </Button>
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
      </Panel>

      <GemoraProductModal
        open={productModal !== null}
        product={productModal === 'new' ? null : productModal}
        onClose={() => setProductModal(null)}
        onDone={() => {
          setProductModal(null);
          reload();
        }}
      />

      <GemoraVariantModal
        target={variantModal}
        onClose={() => setVariantModal(null)}
        onDone={() => {
          setVariantModal(null);
          reload();
        }}
      />
    </div>
  );
}

function GemoraProductModal(props: {
  open: boolean;
  product: GemoraProduct | null;
  onClose: () => void;
  onDone: () => void;
}) {
  if (!props.open) return null;
  return <GemoraProductModalContent key={props.product?.id ?? 'new'} {...props} />;
}

function GemoraProductModalContent({
  product,
  onClose,
  onDone
}: {
  open: boolean;
  product: GemoraProduct | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [form, setForm] = useState({
    style_number: product?.style_number ?? '',
    name: product?.name ?? '',
    category: (product?.category ?? 'SHIRT') as GemoraProductCategory,
    fabric_details: product?.fabric_details ?? '',
    gsm: product?.gsm ?? '',
    wholesale_price: product ? String(product.wholesale_price ?? '') : '',
    estimated_unit_cost: product ? String(product.estimated_unit_cost ?? '') : '',
    description: product?.description ?? '',
    is_active: product?.is_active ?? true
  });
  const { run, pending, fieldErrors } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      wholesale_price: Number(form.wholesale_price || 0).toFixed(2),
      estimated_unit_cost: Number(form.estimated_unit_cost || 0).toFixed(2)
    };
    const res = product
      ? await run(() => api.patch(`/api/gemora/products/${product.id}/`, payload), 'Product updated')
      : await run(() => api.post('/api/gemora/products/', payload), 'Product created');
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={product ? `Edit ${product.style_number}` : 'New Gemora product'}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gp-form" loading={pending}>
            {product ? 'Save changes' : 'Create product'}
          </Button>
        </>
      }
    >
      <form id="gp-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Style number" htmlFor="gp-style" required error={fieldErrors.style_number}>
          <input id="gp-style" required placeholder="GM-1001" className={inputClass} value={form.style_number} onChange={(e) => setForm((f) => ({ ...f, style_number: e.target.value }))} />
        </Field>
        <Field label="Product name" htmlFor="gp-name" required error={fieldErrors.name}>
          <input id="gp-name" required className={inputClass} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </Field>
        <Field label="Category" htmlFor="gp-cat">
          <select id="gp-cat" className={inputClass} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as GemoraProductCategory }))}>
            {GEMORA_PRODUCT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="GSM" htmlFor="gp-gsm">
          <input id="gp-gsm" placeholder="180 GSM" className={inputClass} value={form.gsm} onChange={(e) => setForm((f) => ({ ...f, gsm: e.target.value }))} />
        </Field>
        <Field label="Wholesale price (Rs.)" htmlFor="gp-wp" required>
          <input id="gp-wp" type="number" min={0} step="0.01" required className={inputClass} value={form.wholesale_price} onChange={(e) => setForm((f) => ({ ...f, wholesale_price: e.target.value }))} />
        </Field>
        <Field label="Estimated unit cost (Rs.)" htmlFor="gp-cost" required>
          <input id="gp-cost" type="number" min={0} step="0.01" required className={inputClass} value={form.estimated_unit_cost} onChange={(e) => setForm((f) => ({ ...f, estimated_unit_cost: e.target.value }))} />
        </Field>
        <Field label="Fabric details" htmlFor="gp-fab" className="sm:col-span-2">
          <input id="gp-fab" className={inputClass} value={form.fabric_details} onChange={(e) => setForm((f) => ({ ...f, fabric_details: e.target.value }))} />
        </Field>
        <Field label="Description" htmlFor="gp-desc" className="sm:col-span-2">
          <textarea id="gp-desc" rows={2} className={inputClass} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </Field>
      </form>
    </Modal>
  );
}

function GemoraVariantModal(props: {
  target: { product: GemoraProduct; variant?: GemoraProductVariant | null } | null;
  onClose: () => void;
  onDone: () => void;
}) {
  if (!props.target) return null;
  return <GemoraVariantModalContent key={`${props.target.product.id}-${props.target.variant?.id ?? 'new'}`} {...props} target={props.target} />;
}

function GemoraVariantModalContent({
  target,
  onClose,
  onDone
}: {
  target: { product: GemoraProduct; variant?: GemoraProductVariant | null };
  onClose: () => void;
  onDone: () => void;
}) {
  const v = target.variant;
  const [size, setSize] = useState(v?.size ?? 'M');
  const [color, setColor] = useState(v?.color ?? '');
  const [sku, setSku] = useState(v?.sku ?? '');
  const [barcode, setBarcode] = useState(v?.barcode ?? '');
  const [price, setPrice] = useState(v?.wholesale_price ? String(v.wholesale_price) : '');
  const [cost, setCost] = useState(v?.estimated_unit_cost ? String(v.estimated_unit_cost) : '');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      size: size.trim(),
      color: color.trim(),
      ...(sku.trim() ? { sku: sku.trim() } : {}),
      ...(barcode.trim() ? { barcode: barcode.trim() } : {}),
      ...(price ? { wholesale_price: Number(price).toFixed(2) } : {}),
      ...(cost ? { estimated_unit_cost: Number(cost).toFixed(2) } : {})
    };
    const res = target.variant
      ? await run(() => api.patch(`/api/gemora/variants/${target.variant!.id}/`, payload), 'Variant updated')
      : await run(() => api.post(`/api/gemora/products/${target.product.id}/add-variant/`, payload), 'Variant added with barcode');
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={target.variant ? `Edit variant ${target.variant.sku}` : `Add variant to ${target.product.style_number}`}
      description="Leave SKU and Barcode blank to auto-generate unique values (EAN-13 barcode)."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gv-form" loading={pending}>
            {target.variant ? 'Save variant' : 'Add variant'}
          </Button>
        </>
      }
    >
      <form id="gv-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Size" htmlFor="gv-size" required>
          <input id="gv-size" list="gemora-sizes" required className={inputClass} value={size} onChange={(e) => setSize(e.target.value)} />
          <datalist id="gemora-sizes">
            {GEMORA_SIZES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Color" htmlFor="gv-color" required>
          <input id="gv-color" required placeholder="Black" className={inputClass} value={color} onChange={(e) => setColor(e.target.value)} />
        </Field>
        <Field label="SKU (optional)" htmlFor="gv-sku" hint="Auto-generated if empty">
          <input id="gv-sku" className={inputClass} value={sku} onChange={(e) => setSku(e.target.value)} />
        </Field>
        <Field label="Barcode (optional)" htmlFor="gv-bc" hint="Auto-generated EAN-13 if empty">
          <input id="gv-bc" className={inputClass} value={barcode} onChange={(e) => setBarcode(e.target.value)} />
        </Field>
        <Field label="Wholesale price override" htmlFor="gv-pr" hint={`Product default: ${formatMoney(target.product.wholesale_price)}`}>
          <input id="gv-pr" type="number" min={0} step="0.01" className={inputClass} value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Unit cost override" htmlFor="gv-co" hint={`Product default: ${formatMoney(target.product.estimated_unit_cost)}`}>
          <input id="gv-co" type="number" min={0} step="0.01" className={inputClass} value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
