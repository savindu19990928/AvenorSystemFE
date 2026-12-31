import React, { useState } from 'react';
import { PackageCheckIcon, PlusIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type { GemoraProduct, GemoraSample, GemoraSampleRequest, GemoraShop } from '../../types/gemora';
import { GEMORA_SAMPLE_REQUEST_STATUSES } from '../../data/gemoraWorkflow';
import { formatDateTime, formatNumber, humanize } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { cx, inputClass } from '../../utils/styles';

type Tab = 'requests' | 'samples';

export function GemoraSamplesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'PRODUCT_MANAGER', 'STORE_KEEPER', 'SALES');
  const [tab, setTab] = useState<Tab>('requests');
  const [statusFilter, setStatusFilter] = useState('');
  const [deliveredFilter, setDeliveredFilter] = useState('');
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [delivering, setDelivering] = useState<GemoraSampleRequest | null>(null);
  const [returning, setReturning] = useState<GemoraSampleRequest | null>(null);
  const { run, pending } = useAction();

  const samples = useApi(() => api.list<GemoraSample>('/api/gemora/samples/'), []);
  const requests = useApi(
    () =>
      api.list<GemoraSampleRequest>('/api/gemora/sample-requests/', {
        status: statusFilter || undefined,
        is_delivered: deliveredFilter === '' ? undefined : deliveredFilter === 'true'
      }),
    [statusFilter, deliveredFilter]
  );

  const approveReq = async (id: number) => {
    const res = await run(() => api.post(`/api/gemora/sample-requests/${id}/approve/`), 'Sample request approved');
    if (res !== undefined) requests.reload();
  };

  const cancelReq = async (id: number) => {
    const res = await run(() => api.post(`/api/gemora/sample-requests/${id}/cancel/`), 'Sample request cancelled & stock restored');
    if (res !== undefined) {
      requests.reload();
      samples.reload();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sample management"
        description="Samples can only be created after stock exists for the product. Track shop-requested and delivered samples."
        actions={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <Button icon={PlusIcon} onClick={() => setSampleModalOpen(true)}>
                Create sample
              </Button>
              <Button variant="primary" icon={PackageCheckIcon} onClick={() => setRequestModalOpen(true)}>
                Shop sample request
              </Button>
            </div>
          )
        }
      />

      <Panel flush>
        <div className="px-4 pt-2">
          <Tabs<Tab>
            tabs={[
              { id: 'requests', label: 'Shop requests & deliveries' },
              { id: 'samples', label: 'Product samples' }
            ]}
            active={tab}
            onChange={setTab}
          />
        </div>

        {tab === 'requests' && (
          <>
            <div className="flex flex-wrap gap-3 border-b border-line p-4">
              <select aria-label="Status" className={cx(inputClass, 'sm:w-44')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {GEMORA_SAMPLE_REQUEST_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {humanize(s)}
                  </option>
                ))}
              </select>
              <select aria-label="Delivery state" className={cx(inputClass, 'sm:w-48')} value={deliveredFilter} onChange={(e) => setDeliveredFilter(e.target.value)}>
                <option value="">All delivery states</option>
                <option value="true">Delivered only</option>
                <option value="false">Not delivered yet</option>
              </select>
            </div>
            <DataTable
              rows={requests.data}
              loading={requests.loading}
              error={requests.error}
              onRetry={requests.reload}
              getRowKey={(r) => r.id}
              emptyTitle="No sample requests recorded"
              columns={[
                {
                  key: 'sample',
                  header: 'Sample / Product',
                  render: (r) => (
                    <div>
                      <p className="font-mono text-xs font-medium text-accent">{r.sample_code ?? `Sample #${r.sample}`}</p>
                      <p className="text-xs text-muted">{[r.style_number, r.product_name, r.size, r.color].filter(Boolean).join(' · ') || '—'}</p>
                    </div>
                  )
                },
                { key: 'shop', header: 'Shop', render: (r) => <span className="font-medium">{r.shop_name ?? `Shop #${r.shop}`}</span> },
                { key: 'qty', header: 'Qty', align: 'right', render: (r) => formatNumber(r.quantity) },
                { key: 'req', header: 'Requested', render: (r) => (r.is_requested ? <StatusBadge status="REQUESTED" label="Requested" /> : '—') },
                {
                  key: 'del',
                  header: 'Delivered',
                  render: (r) =>
                    r.is_delivered ? (
                      <div>
                        <StatusBadge status="DELIVERED" label="Delivered" />
                        {r.received_by_name && <p className="mt-0.5 text-[11px] text-faint">By {r.received_by_name}</p>}
                      </div>
                    ) : (
                      <span className="text-xs text-faint">Pending delivery</span>
                    )
                },
                { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
                ...(canManage
                  ? [
                      {
                        key: 'act',
                        header: '',
                        align: 'right' as const,
                        render: (r: GemoraSampleRequest) => (
                          <div className="flex justify-end gap-1">
                            {r.status === 'REQUESTED' && (
                              <Button size="sm" variant="ghost" loading={pending} onClick={() => approveReq(r.id)}>
                                Approve
                              </Button>
                            )}
                            {(r.status === 'REQUESTED' || r.status === 'APPROVED') && !r.is_delivered && (
                              <Button size="sm" variant="primary" onClick={() => setDelivering(r)}>
                                Mark delivered
                              </Button>
                            )}
                            {r.is_delivered && r.status !== 'RETURNED' && (
                              <Button size="sm" variant="ghost" onClick={() => setReturning(r)}>
                                Return
                              </Button>
                            )}
                            {!r.is_delivered && r.status !== 'CANCELLED' && (
                              <Button size="sm" variant="ghost" loading={pending} onClick={() => cancelReq(r.id)}>
                                Cancel
                              </Button>
                            )}
                          </div>
                        )
                      }
                    ]
                  : [])
              ]}
            />
          </>
        )}

        {tab === 'samples' && (
          <DataTable
            rows={samples.data}
            loading={samples.loading}
            error={samples.error}
            onRetry={samples.reload}
            getRowKey={(s) => s.id}
            emptyTitle="No samples created yet"
            emptyMessage="Create finished stock first before registering product samples."
            columns={[
              { key: 'code', header: 'Sample code', render: (s) => <span className="font-mono text-xs font-medium text-accent">{s.sample_code}</span> },
              {
                key: 'prod',
                header: 'Product / Variant',
                render: (s) => (
                  <div>
                    <p className="font-medium text-ink">{s.product_name ?? `Product #${s.product}`}</p>
                    <p className="text-xs text-muted">{[s.style_number, s.size, s.color, s.variant_sku].filter(Boolean).join(' · ') || 'All variants'}</p>
                  </div>
                )
              },
              { key: 'created', header: 'Created qty', align: 'right', render: (s) => formatNumber(s.quantity_created) },
              { key: 'avail', header: 'Available qty', align: 'right', render: (s) => <span className="font-semibold text-accent">{formatNumber(s.quantity_available)}</span> },
              { key: 'when', header: 'Created at', render: (s) => formatDateTime(s.created_at) },
              { key: 'notes', header: 'Notes', render: (s) => <span className="text-xs text-muted">{s.notes || '—'}</span> }
            ]}
          />
        )}
      </Panel>

      <CreateSampleModal
        open={sampleModalOpen}
        onClose={() => setSampleModalOpen(false)}
        onDone={() => {
          setSampleModalOpen(false);
          samples.reload();
        }}
      />
      <CreateSampleRequestModal
        open={requestModalOpen}
        samples={samples.data ?? []}
        onClose={() => setRequestModalOpen(false)}
        onDone={() => {
          setRequestModalOpen(false);
          samples.reload();
          requests.reload();
        }}
      />
      <DeliverSampleModal
        req={delivering}
        onClose={() => setDelivering(null)}
        onDone={() => {
          setDelivering(null);
          requests.reload();
        }}
      />
      <ReturnSampleModal
        req={returning}
        onClose={() => setReturning(null)}
        onDone={() => {
          setReturning(null);
          requests.reload();
          samples.reload();
        }}
      />
    </div>
  );
}

function CreateSampleModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const products = useApi(() => (open ? api.list<GemoraProduct>('/api/gemora/products/') : Promise.resolve([])), [open]);
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [qty, setQty] = useState('5');
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();

  const selectedProduct = (products.data ?? []).find((p) => String(p.id) === productId);
  const noStock = Boolean(selectedProduct && !selectedProduct.has_stock_created);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || noStock) return;
    const n = Number(qty || 1);
    const res = await run(
      () =>
        api.post('/api/gemora/samples/', {
          product: selectedProduct.id,
          ...(variantId ? { variant: Number(variantId) } : {}),
          quantity_created: n,
          quantity_available: n,
          notes: notes.trim()
        }),
      'Product sample created'
    );
    if (res !== undefined) {
      setProductId('');
      setVariantId('');
      setQty('5');
      setNotes('');
      onDone();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create product sample"
      description="Strict rule: a sample can only be created after stock exists for that product."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gsmp-form" loading={pending} disabled={!selectedProduct || noStock}>
            Create sample
          </Button>
        </>
      }
    >
      <form id="gsmp-form" onSubmit={submit} className="space-y-4">
        <Field label="Product" htmlFor="gsmp-prod" required>
          <select
            id="gsmp-prod"
            required
            className={inputClass}
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              setVariantId('');
            }}
          >
            <option value="">Select product…</option>
            {(products.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.style_number} — {p.name} {p.has_stock_created ? '(Stock ready)' : '(No stock yet)'}
              </option>
            ))}
          </select>
        </Field>
        {noStock && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
            This product has no finished stock yet. Add stock in Stock &amp; Cutting before creating samples.
          </p>
        )}
        <Field label="Variant (optional)" htmlFor="gsmp-var">
          <select id="gsmp-var" className={inputClass} value={variantId} onChange={(e) => setVariantId(e.target.value)} disabled={!selectedProduct}>
            <option value="">Product-level sample</option>
            {(selectedProduct?.variants ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.size} / {v.color} — {v.sku}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Quantity created" htmlFor="gsmp-qty" required>
          <input id="gsmp-qty" type="number" min={1} required className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label="Notes" htmlFor="gsmp-n">
          <textarea id="gsmp-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function CreateSampleRequestModal({
  open,
  samples,
  onClose,
  onDone
}: {
  open: boolean;
  samples: GemoraSample[];
  onClose: () => void;
  onDone: () => void;
}) {
  const shops = useApi(() => (open ? api.list<GemoraShop>('/api/gemora/shops/') : Promise.resolve([])), [open]);
  const [sampleId, setSampleId] = useState('');
  const [shopId, setShopId] = useState('');
  const [qty, setQty] = useState('1');
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () =>
        api.post('/api/gemora/sample-requests/', {
          sample: Number(sampleId),
          shop: Number(shopId),
          quantity: Number(qty || 1),
          notes: notes.trim()
        }),
      'Shop sample request marked'
    );
    if (res !== undefined) {
      setSampleId('');
      setShopId('');
      setQty('1');
      setNotes('');
      onDone();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record shop sample request"
      description="Marks sample as requested for the shop and deducts from available sample count."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gsr-form" loading={pending} disabled={!sampleId || !shopId}>
            Submit request
          </Button>
        </>
      }
    >
      <form id="gsr-form" onSubmit={submit} className="space-y-4">
        <Field label="Sample" htmlFor="gsr-sample" required>
          <select id="gsr-sample" required className={inputClass} value={sampleId} onChange={(e) => setSampleId(e.target.value)}>
            <option value="">Select sample…</option>
            {samples
              .filter((s) => s.quantity_available > 0)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sample_code} — {s.product_name ?? `Product #${s.product}`} ({s.quantity_available} avail.)
                </option>
              ))}
          </select>
        </Field>
        <Field label="Shop" htmlFor="gsr-shop" required>
          <select id="gsr-shop" required className={inputClass} value={shopId} onChange={(e) => setShopId(e.target.value)}>
            <option value="">Select shop…</option>
            {(shops.data ?? []).map((sh) => (
              <option key={sh.id} value={sh.id}>
                {sh.shop_code} — {sh.shop_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Quantity" htmlFor="gsr-qty" required>
          <input id="gsr-qty" type="number" min={1} required className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label="Notes" htmlFor="gsr-n">
          <textarea id="gsr-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function DeliverSampleModal({ req, onClose, onDone }: { req: GemoraSampleRequest | null; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();

  if (!req) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () => api.post(`/api/gemora/sample-requests/${req.id}/mark-delivered/`, { received_by_name: name.trim(), delivery_notes: notes.trim() }),
      'Sample marked as delivered'
    );
    if (res !== undefined) {
      setName('');
      setNotes('');
      onDone();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Mark sample delivered — ${req.shop_name ?? ''}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gsd-form" loading={pending}>
            Confirm delivered
          </Button>
        </>
      }
    >
      <form id="gsd-form" onSubmit={submit} className="space-y-4">
        <Field label="Received by (name)" htmlFor="gsd-name" required>
          <input id="gsd-name" required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Delivery notes" htmlFor="gsd-notes">
          <textarea id="gsd-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function ReturnSampleModal({ req, onClose, onDone }: { req: GemoraSampleRequest | null; onClose: () => void; onDone: () => void }) {
  const [feedback, setFeedback] = useState('');
  const { run, pending } = useAction();

  if (!req) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () => api.post(`/api/gemora/sample-requests/${req.id}/mark-returned/`, { shop_feedback: feedback.trim() }),
      'Sample returned & restored to available pool'
    );
    if (res !== undefined) {
      setFeedback('');
      onDone();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Return sample — ${req.shop_name ?? ''}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gsrt-form" loading={pending}>
            Mark returned
          </Button>
        </>
      }
    >
      <form id="gsrt-form" onSubmit={submit} className="space-y-4">
        <Field label="Shop feedback" htmlFor="gsrt-fb">
          <textarea id="gsrt-fb" rows={3} className={inputClass} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
