import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type {
  GemoraOrderRequest,
  GemoraPaymentStageTemplate,
  GemoraProduct,
  GemoraProductVariant,
  GemoraShop
} from '../../types/gemora';
import {
  GEMORA_DEFAULT_PROCESS_ORDER,
  GEMORA_ORDER_REQUEST_STATUSES,
  GEMORA_PRODUCTION_STAGES
} from '../../data/gemoraWorkflow';
import { formatDate, formatMoney, formatNumber, humanize, todayISO } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { SearchInput } from '../../components/ui/SearchInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { BarcodeLookupBar } from '../../components/gemora/BarcodeLookupBar';
import { GemoraPaymentStagesEditor } from '../../components/gemora/GemoraPaymentStagesEditor';
import { cx, inputClass } from '../../utils/styles';

interface DraftReqItem {
  product: string;
  variant: string;
  quantity: string;
  unit_price: string;
}

export function GemoraOrderRequestsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hasRole, role, isSuperuser } = useAuth();
  const isSalesman = role === 'SALESMAN' && !isSuperuser;
  const canCreate = hasRole('ADMIN', 'SALES', 'SALESMAN');

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [createOpen, setCreateOpen] = useState(Boolean(params.get('variant')));
  const q = useDebounce(search.trim());

  const { data, loading, error, reload } = useApi(
    () => api.list<GemoraOrderRequest>('/api/gemora/order-requests/', { search: q, status: status || undefined }),
    [q, status]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shop order requests"
        description={
          isSalesman
            ? 'Showing only requests submitted by you. Submitting a request automatically reserves matching stock.'
            : 'Requests reserve stock on creation. Admin approval initializes production, followed by delivery.'
        }
        actions={
          canCreate && (
            <Button variant="primary" icon={PlusIcon} onClick={() => setCreateOpen(true)}>
              New shop request
            </Button>
          )
        }
      />

      <Panel flush>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search request #, shop name…" className="flex-1" />
          <select aria-label="Status" className={cx(inputClass, 'sm:w-52')} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {GEMORA_ORDER_REQUEST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          rows={data}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/gemora/order-requests/${r.id}`)}
          emptyTitle="No order requests yet"
          columns={[
            { key: 'no', header: 'Request #', render: (r) => <span className="font-mono text-xs font-medium text-accent">{r.request_number}</span> },
            { key: 'shop', header: 'Shop', render: (r) => <span className="font-medium">{r.shop_name ?? `Shop #${r.shop}`}</span> },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'due', header: 'Expected delivery', render: (r) => formatDate(r.expected_delivery_date) },
            { key: 'by', header: 'Requested by', render: (r) => r.created_by_name || '—' },
            { key: 'total', header: 'Total', align: 'right', render: (r) => formatMoney(r.total_amount) },
            { key: 'paid', header: 'Confirmed paid', align: 'right', render: (r) => <span className="text-ok">{formatMoney(r.paid_amount)}</span> },
            { key: 'bal', header: 'Balance', align: 'right', render: (r) => formatMoney(r.balance_amount) }
          ]}
        />
      </Panel>

      <CreateOrderRequestModal
        open={createOpen}
        initialVariantId={params.get('variant')}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setCreateOpen(false);
          reload();
          navigate(`/gemora/order-requests/${created.id}`);
        }}
      />
    </div>
  );
}

function CreateOrderRequestModal(props: {
  open: boolean;
  initialVariantId?: string | null;
  onClose: () => void;
  onCreated: (r: GemoraOrderRequest) => void;
}) {
  if (!props.open) return null;
  return <CreateOrderRequestModalContent key={props.initialVariantId ?? 'new'} {...props} />;
}

function CreateOrderRequestModalContent({
  initialVariantId,
  onClose,
  onCreated
}: {
  open: boolean;
  initialVariantId?: string | null;
  onClose: () => void;
  onCreated: (r: GemoraOrderRequest) => void;
}) {
  const shops = useApi(() => api.list<GemoraShop>('/api/gemora/shops/', { is_active: true }), []);
  const products = useApi(() => api.list<GemoraProduct>('/api/gemora/products/', { is_active: true }), []);

  const [shopId, setShopId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(todayISO(14));
  const [discount, setDiscount] = useState('0');
  const [tax, setTax] = useState('0');
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DraftReqItem[]>([{ product: '', variant: '', quantity: '1', unit_price: '' }]);
  const [stages, setStages] = useState<GemoraPaymentStageTemplate[]>([]);
  const [processOrder, setProcessOrder] = useState<string[]>([...GEMORA_DEFAULT_PROCESS_ORDER]);
  const { run, pending } = useAction();

  useEffect(() => {
    if (!initialVariantId) return;
    let active = true;
    api
      .get<GemoraProductVariant>(`/api/gemora/variants/${initialVariantId}/`)
      .then((v) => {
        if (!active) return;
        setItems([
          {
            product: String(v.product),
            variant: String(v.id),
            quantity: '1',
            unit_price: String(v.effective_price ?? v.wholesale_price ?? '')
          }
        ]);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initialVariantId]);

  const onShopChange = (id: string) => {
    setShopId(id);
    const sh = (shops.data ?? []).find((s) => String(s.id) === id);
    if (sh?.default_payment_stages?.length) {
      setStages(sh.default_payment_stages.map((st) => ({ ...st, due_date: st.due_date ?? '' })));
    }
  };

  const onBarcodeFound = (v: GemoraProductVariant) => {
    setItems((prev) => {
      const cleaned = prev.length === 1 && !prev[0].product ? [] : prev;
      return [
        ...cleaned,
        {
          product: String(v.product),
          variant: String(v.id),
          quantity: '1',
          unit_price: String(v.effective_price ?? v.wholesale_price ?? '')
        }
      ];
    });
  };

  const estimatedTotal = useMemo(() => {
    const sub = items.reduce((sum, it) => {
      const p = (products.data ?? []).find((x) => String(x.id) === it.product);
      const v = p?.variants?.find((x) => String(x.id) === it.variant);
      const price = Number(it.unit_price || v?.effective_price || p?.wholesale_price || 0);
      return sum + price * Number(it.quantity || 0);
    }, 0);
    return Math.max(0, sub - Number(discount || 0) + Number(tax || 0) + Number(deliveryFee || 0));
  }, [items, products.data, discount, tax, deliveryFee]);

  const toggleStage = (val: string) => {
    setProcessOrder((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const valid =
    Boolean(shopId) &&
    items.length > 0 &&
    items.every((i) => i.product && Number(i.quantity) >= 1) &&
    processOrder.length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const payload = {
      shop: Number(shopId),
      expected_delivery_date: deliveryDate,
      production_process_order: processOrder,
      discount_amount: Number(discount || 0).toFixed(2),
      tax_amount: Number(tax || 0).toFixed(2),
      delivery_charges: Number(deliveryFee || 0).toFixed(2),
      notes: notes.trim(),
      items: items.map((i) => ({
        product: Number(i.product),
        ...(i.variant ? { variant: Number(i.variant) } : {}),
        quantity: Number(i.quantity),
        ...(i.unit_price ? { unit_price: Number(i.unit_price).toFixed(2) } : {})
      })),
      ...(stages.length > 0
        ? {
            payment_stages: stages
              .filter((s) => s.stage_name.trim())
              .map((s) => ({
                stage_name: s.stage_name.trim(),
                percentage: Number(s.percentage || 0),
                ...(s.due_date ? { due_date: s.due_date } : {})
              }))
          }
        : {})
    };
    const res = await run(
      () => api.post<GemoraOrderRequest>('/api/gemora/order-requests/', payload),
      'Order request submitted & matching stock reserved'
    );
    if (res) onCreated(res);
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title="New wholesale shop order request"
      description="Matching finished stock is automatically reserved when this request is submitted."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gmr-create" loading={pending} disabled={!valid}>
            Submit &amp; reserve stock · {formatMoney(estimatedTotal)}
          </Button>
        </>
      }
    >
      <form id="gmr-create" onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Shop" htmlFor="gmr-shop" required>
            <select id="gmr-shop" required className={inputClass} value={shopId} onChange={(e) => onShopChange(e.target.value)}>
              <option value="">Select shop…</option>
              {(shops.data ?? []).map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.shop_code} — {sh.shop_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Expected delivery date" htmlFor="gmr-date" required>
            <input id="gmr-date" type="date" required className={inputClass} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
          </Field>
        </div>

        <BarcodeLookupBar onFound={onBarcodeFound} placeholder="Scan variant barcode to quickly add a line item…" />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink">Requested items</p>
            <Button type="button" size="sm" icon={PlusIcon} onClick={() => setItems((prev) => [...prev, { product: '', variant: '', quantity: '1', unit_price: '' }])}>
              Add item
            </Button>
          </div>
          {items.map((it, idx) => {
            const p = (products.data ?? []).find((x) => String(x.id) === it.product);
            return (
              <div key={idx} className="grid items-center gap-2 rounded-lg border border-line bg-canvas/40 p-2 sm:grid-cols-[1.2fr_1.2fr_90px_110px_36px]">
                <select
                  required
                  aria-label="Product"
                  className={inputClass}
                  value={it.product}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, product: pid, variant: '' } : row)));
                  }}
                >
                  <option value="">Product (style #)…</option>
                  {(products.data ?? []).map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.style_number} — {prod.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Variant"
                  className={inputClass}
                  value={it.variant}
                  disabled={!p}
                  onChange={(e) => setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, variant: e.target.value } : row)))}
                >
                  <option value="">Any variant (auto-allocate)</option>
                  {(p?.variants ?? []).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.size}/{v.color} ({formatNumber(v.stock?.available_quantity ?? 0)} avail.)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  aria-label="Quantity"
                  placeholder="Qty"
                  className={cx(inputClass, 'text-right tabular-nums')}
                  value={it.quantity}
                  onChange={(e) => setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, quantity: e.target.value } : row)))}
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  aria-label="Unit price override"
                  placeholder={p ? String(p.wholesale_price) : 'Price'}
                  className={cx(inputClass, 'text-right tabular-nums')}
                  value={it.unit_price}
                  onChange={(e) => setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, unit_price: e.target.value } : row)))}
                />
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-faint hover:bg-danger-soft hover:text-danger disabled:opacity-30"
                >
                  <Trash2Icon className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-ink">Production workflow stages (runs after Admin approval)</p>
          <div className="flex flex-wrap gap-2">
            {GEMORA_PRODUCTION_STAGES.map((st) => {
              const active = processOrder.includes(st.value);
              return (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => toggleStage(st.value)}
                  className={cx(
                    'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                    active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-muted hover:text-ink'
                  )}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        <GemoraPaymentStagesEditor
          label="Custom payment stages (auto-loaded from shop template if set)"
          stages={stages}
          onChange={setStages}
          showDueDates
          orderTotal={estimatedTotal}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Discount (Rs.)" htmlFor="gmr-disc"><input id="gmr-disc" type="number" min={0} step="0.01" className={inputClass} value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
          <Field label="Tax (Rs.)" htmlFor="gmr-tax"><input id="gmr-tax" type="number" min={0} step="0.01" className={inputClass} value={tax} onChange={(e) => setTax(e.target.value)} /></Field>
          <Field label="Delivery fee (Rs.)" htmlFor="gmr-del"><input id="gmr-del" type="number" min={0} step="0.01" className={inputClass} value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} /></Field>
        </div>

        <Field label="Notes" htmlFor="gmr-notes">
          <textarea id="gmr-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
