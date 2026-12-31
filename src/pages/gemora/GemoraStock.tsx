import React, { useState } from 'react';
import { AlertTriangleIcon, PlusIcon, ScissorsIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type {
  GemoraExtraCutting,
  GemoraProduct,
  GemoraProductVariant,
  GemoraStock,
  GemoraStockMovement,
  GemoraStockReservation
} from '../../types/gemora';
import { formatDateTime, formatMoney, formatNumber } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { SearchInput } from '../../components/ui/SearchInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { BarcodeBadge } from '../../components/gemora/BarcodeBadge';
import { cx, inputClass } from '../../utils/styles';

type Tab = 'stock' | 'extra-cutting' | 'reservations' | 'movements';

export function GemoraStockPage() {
  const { hasRole, role, isSuperuser } = useAuth();
  const isSalesman = role === 'SALESMAN' && !isSuperuser;
  const canManageStock = hasRole('ADMIN', 'STORE_KEEPER');
  const canSeeExtraCutting = !isSalesman && hasRole('ADMIN', 'STORE_KEEPER', 'PRODUCTION', 'PRODUCT_MANAGER', 'ACCOUNTS');
  const canManageExtraCutting = hasRole('ADMIN', 'STORE_KEEPER', 'PRODUCTION');

  const [tab, setTab] = useState<Tab>('stock');
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [resStatus, setResStatus] = useState('');
  const [createStockOpen, setCreateStockOpen] = useState(false);
  const [stockAction, setStockAction] = useState<{ stock: GemoraStock; mode: 'receive' | 'adjust' | 'damage' } | null>(null);
  const [createXcutOpen, setCreateXcutOpen] = useState(false);
  const [xcutAction, setXcutAction] = useState<{ batch: GemoraExtraCutting; mode: 'allocate' | 'convert' | 'damage' } | null>(null);
  const q = useDebounce(search.trim());

  const stocks = useApi(
    () =>
      tab === 'stock'
        ? lowOnly
          ? api.list<GemoraStock>('/api/gemora/stocks/low-stock/')
          : api.list<GemoraStock>('/api/gemora/stocks/', { search: q })
        : Promise.resolve([]),
    [tab, lowOnly, q]
  );

  const extraCuttings = useApi(
    () => (tab === 'extra-cutting' && canSeeExtraCutting ? api.list<GemoraExtraCutting>('/api/gemora/extra-cuttings/') : Promise.resolve([])),
    [tab, canSeeExtraCutting]
  );

  const reservations = useApi(
    () => (tab === 'reservations' ? api.list<GemoraStockReservation>('/api/gemora/stock-reservations/', { status: resStatus || undefined }) : Promise.resolve([])),
    [tab, resStatus]
  );

  const movements = useApi(
    () => (tab === 'movements' ? api.list<GemoraStockMovement>('/api/gemora/stock-movements/') : Promise.resolve([])),
    [tab]
  );

  const tabs: { id: Tab; label: string }[] = [
    { id: 'stock', label: 'Finished stock' },
    ...(canSeeExtraCutting ? [{ id: 'extra-cutting' as Tab, label: 'Extra cutting' }] : []),
    { id: 'reservations', label: 'Reservations' },
    { id: 'movements', label: 'Movements' }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stock & extra cutting"
        description={
          isSalesman
            ? 'Read-only live variant stock and reservations.'
            : 'Manage variant-level finished stock, reservations, movements, and separate extra cutting batches.'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {canManageExtraCutting && tab === 'extra-cutting' && (
              <Button variant="primary" icon={ScissorsIcon} onClick={() => setCreateXcutOpen(true)}>
                Record extra cutting
              </Button>
            )}
            {canManageStock && tab === 'stock' && (
              <Button variant="primary" icon={PlusIcon} onClick={() => setCreateStockOpen(true)}>
                Add stock record
              </Button>
            )}
          </div>
        }
      />

      <Panel flush>
        <div className="px-4 pt-2">
          <Tabs<Tab> tabs={tabs} active={tab} onChange={setTab} />
        </div>

        {tab === 'stock' && (
          <>
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
              <SearchInput value={search} onChange={setSearch} placeholder="Search style number, product, SKU, barcode…" className="flex-1" />
              <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={lowOnly}
                  onChange={(e) => setLowOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-[#b42318]"
                />
                <AlertTriangleIcon className="h-3.5 w-3.5 text-warn" /> Low stock only
              </label>
            </div>
            <DataTable
              rows={stocks.data}
              loading={stocks.loading}
              error={stocks.error}
              onRetry={stocks.reload}
              getRowKey={(s) => s.id}
              emptyTitle="No finished stock records"
              emptyMessage="Create stock for a variant before creating product samples."
              columns={[
                {
                  key: 'item',
                  header: 'Product / Variant',
                  render: (s) => (
                    <div>
                      <p className="font-medium text-ink">
                        {s.style_number ? <span className="mr-1.5 font-mono text-xs text-accent">{s.style_number}</span> : null}
                        {s.product_name ?? `Variant #${s.variant}`}
                      </p>
                      <p className="text-xs text-muted">
                        {[s.variant_size, s.variant_color, s.variant_sku, s.warehouse_location].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  )
                },
                { key: 'barcode', header: 'Barcode', render: (s) => <BarcodeBadge code={s.variant_barcode} compact /> },
                { key: 'onhand', header: 'On hand', align: 'right', render: (s) => formatNumber(s.quantity_on_hand) },
                { key: 'res', header: 'Reserved', align: 'right', render: (s) => <span className="text-warn">{formatNumber(s.reserved_quantity)}</span> },
                {
                  key: 'avail',
                  header: 'Available',
                  align: 'right',
                  render: (s) => (
                    <span className={cx('font-semibold', s.is_low_stock ? 'text-danger' : 'text-accent')}>
                      {formatNumber(s.available_quantity)}
                    </span>
                  )
                },
                { key: 'cost', header: 'Unit cost', align: 'right', render: (s) => formatMoney(s.unit_cost) },
                {
                  key: 'state',
                  header: 'State',
                  render: (s) => (
                    <StatusBadge
                      status={s.is_low_stock ? 'WARNING' : 'ACTIVE'}
                      label={s.is_low_stock ? `Low (≤${s.reorder_level})` : 'Healthy'}
                    />
                  )
                },
                ...(canManageStock
                  ? [
                      {
                        key: 'act',
                        header: '',
                        align: 'right' as const,
                        render: (s: GemoraStock) => (
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="ghost" onClick={() => setStockAction({ stock: s, mode: 'receive' })}>
                              Receive
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setStockAction({ stock: s, mode: 'adjust' })}>
                              Adjust
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setStockAction({ stock: s, mode: 'damage' })}>
                              Damage
                            </Button>
                          </div>
                        )
                      }
                    ]
                  : [])
              ]}
            />
          </>
        )}

        {tab === 'extra-cutting' && canSeeExtraCutting && (
          <DataTable
            rows={extraCuttings.data}
            loading={extraCuttings.loading}
            error={extraCuttings.error}
            onRetry={extraCuttings.reload}
            getRowKey={(b) => b.id}
            emptyTitle="No extra cutting batches"
            emptyMessage="Surplus net pieces from production or manual extra cuts appear here."
            columns={[
              { key: 'batch', header: 'Batch ID', render: (b) => <span className="font-mono text-xs font-medium text-accent">{b.batch_id ?? b.cutting_batch_id ?? `XCUT-${b.id}`}</span> },
              {
                key: 'prod',
                header: 'Product / Spec',
                render: (b) => (
                  <div>
                    <p className="font-medium text-ink">{b.product_name ?? `Product #${b.product}`}</p>
                    <p className="text-xs text-muted">{[b.style_number, b.size, b.color, b.stage_completed].filter(Boolean).join(' · ')}</p>
                  </div>
                )
              },
              { key: 'cut', header: 'Cut', align: 'right', render: (b) => formatNumber(b.quantity_cut) },
              { key: 'used', header: 'Used', align: 'right', render: (b) => formatNumber(b.quantity_used ?? 0) },
              { key: 'dmg', header: 'Damaged', align: 'right', render: (b) => formatNumber(b.quantity_damaged ?? 0) },
              { key: 'avail', header: 'Available', align: 'right', render: (b) => <span className="font-semibold text-accent">{formatNumber(b.quantity_available)}</span> },
              { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
              ...(canManageExtraCutting
                ? [
                    {
                      key: 'act',
                      header: '',
                      align: 'right' as const,
                      render: (b: GemoraExtraCutting) =>
                        b.quantity_available > 0 ? (
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="ghost" onClick={() => setXcutAction({ batch: b, mode: 'convert' })}>
                              To stock
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setXcutAction({ batch: b, mode: 'allocate' })}>
                              Allocate
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setXcutAction({ batch: b, mode: 'damage' })}>
                              Damage
                            </Button>
                          </div>
                        ) : null
                    }
                  ]
                : [])
            ]}
          />
        )}

        {tab === 'reservations' && (
          <>
            <div className="border-b border-line p-4">
              <select aria-label="Reservation status" className={cx(inputClass, 'sm:w-48')} value={resStatus} onChange={(e) => setResStatus(e.target.value)}>
                <option value="">All statuses</option>
                <option value="RESERVED">Reserved</option>
                <option value="ISSUED">Issued</option>
                <option value="RELEASED">Released</option>
              </select>
            </div>
            <DataTable
              rows={reservations.data}
              loading={reservations.loading}
              error={reservations.error}
              onRetry={reservations.reload}
              getRowKey={(r) => r.id}
              emptyTitle="No stock reservations"
              columns={[
                { key: 'req', header: 'Order request', render: (r) => <span className="font-mono text-xs font-medium">{r.request_number ?? `#${r.order_request}`}</span> },
                { key: 'sku', header: 'Variant', render: (r) => <span>{[r.style_number, r.product_name, r.size, r.color, r.variant_sku].filter(Boolean).join(' · ') || '—'}</span> },
                { key: 'qty', header: 'Qty', align: 'right', render: (r) => formatNumber(r.quantity) },
                { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
                { key: 'date', header: 'Created', render: (r) => formatDateTime(r.created_at) }
              ]}
            />
          </>
        )}

        {tab === 'movements' && (
          <DataTable
            rows={movements.data}
            loading={movements.loading}
            error={movements.error}
            onRetry={movements.reload}
            getRowKey={(m) => m.id}
            emptyTitle="No stock movements recorded"
            columns={[
              { key: 'when', header: 'When', render: (m) => formatDateTime(m.timestamp ?? m.created_at) },
              { key: 'sku', header: 'SKU / Product', render: (m) => <span>{m.variant_sku || m.product_name || '—'}</span> },
              { key: 'type', header: 'Type', render: (m) => <StatusBadge status={m.movement_type} label={m.movement_type_display} /> },
              { key: 'qty', header: 'Qty', align: 'right', render: (m) => formatNumber(m.quantity) },
              { key: 'ref', header: 'Reference', render: (m) => m.reference || m.request_number || '—' },
              { key: 'by', header: 'By', render: (m) => m.logged_by_name || '—' },
              { key: 'notes', header: 'Notes', render: (m) => <span className="text-xs text-muted">{m.notes || '—'}</span> }
            ]}
          />
        )}
      </Panel>

      <CreateStockModal open={createStockOpen} onClose={() => setCreateStockOpen(false)} onDone={() => { setCreateStockOpen(false); stocks.reload(); }} />
      <StockActionModal target={stockAction} onClose={() => setStockAction(null)} onDone={() => { setStockAction(null); stocks.reload(); }} />
      <CreateExtraCuttingModal open={createXcutOpen} onClose={() => setCreateXcutOpen(false)} onDone={() => { setCreateXcutOpen(false); extraCuttings.reload(); }} />
      <ExtraCuttingActionModal target={xcutAction} onClose={() => setXcutAction(null)} onDone={() => { setXcutAction(null); extraCuttings.reload(); stocks.reload(); }} />
    </div>
  );
}

function CreateStockModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const variants = useApi(() => (open ? api.list<GemoraProductVariant>('/api/gemora/variants/') : Promise.resolve([])), [open]);
  const [variant, setVariant] = useState('');
  const [qty, setQty] = useState('0');
  const [reorder, setReorder] = useState('10');
  const [cost, setCost] = useState('');
  const [loc, setLoc] = useState('');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () =>
        api.post('/api/gemora/stocks/', {
          variant: Number(variant),
          quantity_on_hand: Number(qty || 0),
          reorder_level: Number(reorder || 0),
          ...(cost ? { unit_cost: Number(cost).toFixed(2) } : {}),
          warehouse_location: loc.trim()
        }),
      'Stock record created'
    );
    if (res !== undefined) {
      setVariant('');
      setQty('0');
      setCost('');
      setLoc('');
      onDone();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create finished stock record"
      description="Select a product variant to initialize its finished stock. Once created, samples can be added for this product."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gst-create" loading={pending} disabled={!variant}>
            Create stock
          </Button>
        </>
      }
    >
      <form id="gst-create" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Variant" htmlFor="gst-var" required className="sm:col-span-2">
          <select id="gst-var" required className={inputClass} value={variant} onChange={(e) => setVariant(e.target.value)}>
            <option value="">Select variant…</option>
            {(variants.data ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {[v.style_number, v.product_name, `${v.size}/${v.color}`, v.sku].filter(Boolean).join(' — ')}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Opening quantity" htmlFor="gst-qty" required>
          <input id="gst-qty" type="number" min={0} required className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label="Reorder level" htmlFor="gst-ro">
          <input id="gst-ro" type="number" min={0} className={inputClass} value={reorder} onChange={(e) => setReorder(e.target.value)} />
        </Field>
        <Field label="Unit cost (Rs.)" htmlFor="gst-cost">
          <input id="gst-cost" type="number" min={0} step="0.01" className={inputClass} value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
        <Field label="Warehouse location" htmlFor="gst-loc">
          <input id="gst-loc" placeholder="Rack A-2" className={inputClass} value={loc} onChange={(e) => setLoc(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function StockActionModal({
  target,
  onClose,
  onDone
}: {
  target: { stock: GemoraStock; mode: 'receive' | 'adjust' | 'damage' } | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');
  const [ref, setRef] = useState('');
  const [text, setText] = useState('');
  const { run, pending } = useAction();

  if (!target) return null;
  const { stock, mode } = target;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(qty || 0);
    const endpoint =
      mode === 'receive'
        ? `/api/gemora/stocks/${stock.id}/receive-stock/`
        : mode === 'adjust'
        ? `/api/gemora/stocks/${stock.id}/adjust-stock/`
        : `/api/gemora/stocks/${stock.id}/report-damaged/`;
    const body =
      mode === 'receive'
        ? { quantity: n, ...(cost ? { unit_cost: Number(cost).toFixed(2) } : {}), reference: ref.trim(), notes: text.trim() }
        : mode === 'adjust'
        ? { quantity: n, reference: ref.trim(), notes: text.trim() }
        : { quantity: n, reason: text.trim() };
    const res = await run(() => api.post(endpoint, body), 'Stock updated');
    if (res !== undefined) {
      setQty('');
      setCost('');
      setRef('');
      setText('');
      onDone();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'receive' ? 'Receive stock' : mode === 'adjust' ? 'Adjust stock (signed delta)' : 'Report damaged stock'}
      description={`${stock.product_name ?? ''} ${stock.variant_sku ? `(${stock.variant_sku})` : ''}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gst-act" loading={pending}>
            Save
          </Button>
        </>
      }
    >
      <form id="gst-act" onSubmit={submit} className="space-y-4">
        <Field label={mode === 'adjust' ? 'Quantity delta (e.g. -5 or +10)' : 'Quantity'} htmlFor="gsa-qty" required>
          <input id="gsa-qty" type="number" required min={mode === 'adjust' ? undefined : 1} className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        {mode === 'receive' && (
          <Field label="Unit cost (optional)" htmlFor="gsa-cost">
            <input id="gsa-cost" type="number" min={0} step="0.01" className={inputClass} value={cost} onChange={(e) => setCost(e.target.value)} />
          </Field>
        )}
        {mode !== 'damage' && (
          <Field label="Reference" htmlFor="gsa-ref">
            <input id="gsa-ref" className={inputClass} value={ref} onChange={(e) => setRef(e.target.value)} />
          </Field>
        )}
        <Field label={mode === 'damage' ? 'Reason' : 'Notes'} htmlFor="gsa-txt" required={mode === 'damage'}>
          <textarea id="gsa-txt" rows={2} required={mode === 'damage'} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function CreateExtraCuttingModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const products = useApi(() => (open ? api.list<GemoraProduct>('/api/gemora/products/') : Promise.resolve([])), [open]);
  const [product, setProduct] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [stage, setStage] = useState('CUTTING');
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () =>
        api.post('/api/gemora/extra-cuttings/', {
          product: Number(product),
          size: size.trim(),
          color: color.trim(),
          stage_completed: stage,
          quantity_cut: Number(qty || 0),
          ...(cost ? { estimated_cost: Number(cost).toFixed(2) } : {}),
          notes: notes.trim()
        }),
      'Extra cutting batch recorded'
    );
    if (res !== undefined) {
      setProduct('');
      setQty('');
      setCost('');
      setNotes('');
      onDone();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record extra cutting batch"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gxc-create" loading={pending} disabled={!product || !qty}>
            Save batch
          </Button>
        </>
      }
    >
      <form id="gxc-create" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Product" htmlFor="gxc-prod" required className="sm:col-span-2">
          <select id="gxc-prod" required className={inputClass} value={product} onChange={(e) => setProduct(e.target.value)}>
            <option value="">Select product…</option>
            {(products.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.style_number} — {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Size" htmlFor="gxc-size">
          <input id="gxc-size" className={inputClass} value={size} onChange={(e) => setSize(e.target.value)} />
        </Field>
        <Field label="Color" htmlFor="gxc-col">
          <input id="gxc-col" className={inputClass} value={color} onChange={(e) => setColor(e.target.value)} />
        </Field>
        <Field label="Quantity cut" htmlFor="gxc-qty" required>
          <input id="gxc-qty" type="number" min={1} required className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label="Estimated cost (Rs.)" htmlFor="gxc-cost">
          <input id="gxc-cost" type="number" min={0} step="0.01" className={inputClass} value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
        <Field label="Stage completed" htmlFor="gxc-stage" className="sm:col-span-2">
          <input id="gxc-stage" className={inputClass} value={stage} onChange={(e) => setStage(e.target.value)} />
        </Field>
        <Field label="Notes" htmlFor="gxc-n" className="sm:col-span-2">
          <textarea id="gxc-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function ExtraCuttingActionModal({
  target,
  onClose,
  onDone
}: {
  target: { batch: GemoraExtraCutting; mode: 'allocate' | 'convert' | 'damage' } | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const variants = useApi(() => (target?.mode === 'convert' ? api.list<GemoraProductVariant>('/api/gemora/variants/', { product: target.batch.product }) : Promise.resolve([])), [target]);
  const [qty, setQty] = useState('');
  const [variant, setVariant] = useState('');
  const [stage, setStage] = useState('SEWING');
  const [text, setText] = useState('');
  const { run, pending } = useAction();

  if (!target) return null;
  const { batch, mode } = target;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint =
      mode === 'convert'
        ? `/api/gemora/extra-cuttings/${batch.id}/convert-to-stock/`
        : mode === 'allocate'
        ? `/api/gemora/extra-cuttings/${batch.id}/allocate-to-production/`
        : `/api/gemora/extra-cuttings/${batch.id}/mark-damaged/`;
    const body =
      mode === 'convert'
        ? { quantity: Number(qty), variant: Number(variant), notes: text.trim() }
        : mode === 'allocate'
        ? { quantity: Number(qty), target_stage: stage, notes: text.trim() }
        : { quantity: Number(qty), reason: text.trim() };
    const res = await run(() => api.post(endpoint, body), 'Extra cutting batch updated');
    if (res !== undefined) {
      setQty('');
      setVariant('');
      setText('');
      onDone();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'convert' ? 'Convert extra cutting to finished stock' : mode === 'allocate' ? 'Allocate to production' : 'Mark damaged'}
      description={`Batch ${batch.batch_id ?? batch.cutting_batch_id ?? `#${batch.id}`} · ${formatNumber(batch.quantity_available)} available`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gxa-form" loading={pending}>
            Confirm
          </Button>
        </>
      }
    >
      <form id="gxa-form" onSubmit={submit} className="space-y-4">
        <Field label="Quantity" htmlFor="gxa-qty" required>
          <input id="gxa-qty" type="number" min={1} max={batch.quantity_available} required className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        {mode === 'convert' && (
          <Field label="Target variant" htmlFor="gxa-var" required>
            <select id="gxa-var" required className={inputClass} value={variant} onChange={(e) => setVariant(e.target.value)}>
              <option value="">Select variant…</option>
              {(variants.data ?? []).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.size} / {v.color} — {v.sku}
                </option>
              ))}
            </select>
          </Field>
        )}
        {mode === 'allocate' && (
          <Field label="Target production stage" htmlFor="gxa-st">
            <input id="gxa-st" className={inputClass} value={stage} onChange={(e) => setStage(e.target.value)} />
          </Field>
        )}
        <Field label={mode === 'damage' ? 'Reason' : 'Notes'} htmlFor="gxa-txt" required={mode === 'damage'}>
          <textarea id="gxa-txt" rows={2} required={mode === 'damage'} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
