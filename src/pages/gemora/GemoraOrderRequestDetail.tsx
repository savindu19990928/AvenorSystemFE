import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftIcon, CheckCircle2Icon, XCircleIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type { GemoraOrderRequest, GemoraPaymentStageTemplate, GemoraResource } from '../../types/gemora';
import { formatDate, formatMoney, formatNumber, toNumber } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { StateMessage } from '../../components/ui/StateMessage';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { BarcodeBadge } from '../../components/gemora/BarcodeBadge';
import { GemoraPaymentStagesEditor } from '../../components/gemora/GemoraPaymentStagesEditor';
import { inputClass } from '../../utils/styles';

export function GemoraOrderRequestDetailPage() {
  const { id } = useParams();
  const { hasRole, isSuperuser, role } = useAuth();
  const isSalesman = role === 'SALESMAN' && !isSuperuser;
  const canApprove = isSuperuser || role === 'ADMIN';
  const canEditStages = hasRole('ADMIN', 'ACCOUNTS');
  const canAllocResource = hasRole('ADMIN', 'PRODUCTION');

  const [reasonModal, setReasonModal] = useState<'reject' | 'cancel' | null>(null);
  const [reason, setReason] = useState('');
  const [stagesOpen, setStagesOpen] = useState(false);
  const [stageDraft, setStageDraft] = useState<GemoraPaymentStageTemplate[]>([]);
  const [resOpen, setResOpen] = useState(false);
  const [resId, setResId] = useState('');
  const [resQty, setResQty] = useState('');
  const [resNotes, setResNotes] = useState('');
  const { run, pending } = useAction();

  const req = useApi(() => api.get<GemoraOrderRequest>(`/api/gemora/order-requests/${id}/`), [id]);
  const resources = useApi(
    () => (resOpen && canAllocResource ? api.list<GemoraResource>('/api/gemora/resources/') : Promise.resolve([])),
    [resOpen, canAllocResource]
  );

  if (req.loading && !req.data) return <StateMessage kind="loading" />;
  if (req.error || !req.data) return <StateMessage kind="error" message={req.error ?? 'Order request not found'} onRetry={req.reload} />;

  const r = req.data;

  const approve = async () => {
    const res = await run(
      () => api.post(`/api/gemora/order-requests/${r.id}/approve/`),
      'Request approved & production job initialized'
    );
    if (res !== undefined) req.reload();
  };

  const submitReason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonModal) return;
    const res = await run(
      () => api.post(`/api/gemora/order-requests/${r.id}/${reasonModal}/`, { reason: reason.trim() }),
      reasonModal === 'reject' ? 'Request rejected & stock released' : 'Request cancelled & stock released'
    );
    if (res !== undefined) {
      setReasonModal(null);
      setReason('');
      req.reload();
    }
  };

  const saveStages = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () =>
        api.post(`/api/gemora/order-requests/${r.id}/set-payment-stages/`, {
          stages: stageDraft.map((s) => ({
            stage_name: s.stage_name.trim(),
            percentage: Number(s.percentage || 0),
            ...(s.due_date ? { due_date: s.due_date } : {})
          }))
        }),
      'Payment stages updated'
    );
    if (res !== undefined) {
      setStagesOpen(false);
      req.reload();
    }
  };

  const allocateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () =>
        api.post(`/api/gemora/order-requests/${r.id}/allocate-resource/`, {
          resource: Number(resId),
          quantity: Number(resQty),
          notes: resNotes.trim()
        }),
      'Resource allocated to order'
    );
    if (res !== undefined) {
      setResOpen(false);
      setResId('');
      setResQty('');
      setResNotes('');
      req.reload();
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/gemora/order-requests" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowLeftIcon className="h-3.5 w-3.5" /> Back to order requests
      </Link>

      <PageHeader
        title={r.request_number}
        description={`${r.shop_name ?? `Shop #${r.shop}`} · Due ${formatDate(r.expected_delivery_date)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={r.status} />
            {canApprove && r.status === 'PENDING_APPROVAL' && (
              <>
                <Button variant="primary" icon={CheckCircle2Icon} loading={pending} onClick={approve}>
                  Approve &amp; start production
                </Button>
                <Button variant="danger" icon={XCircleIcon} onClick={() => setReasonModal('reject')}>
                  Reject
                </Button>
              </>
            )}
            {canApprove && !['CANCELLED', 'REJECTED', 'COMPLETED'].includes(r.status) && (
              <Button onClick={() => setReasonModal('cancel')}>Cancel request</Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel><p className="text-xs text-muted">Total value</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(r.total_amount)}</p></Panel>
        <Panel><p className="text-xs text-muted">Confirmed paid</p><p className="mt-1 text-xl font-semibold text-ok tabular-nums">{formatMoney(r.paid_amount)}</p></Panel>
        <Panel><p className="text-xs text-muted">Pending confirmation</p><p className="mt-1 text-xl font-semibold text-warn tabular-nums">{formatMoney(r.pending_confirmation_amount ?? 0)}</p></Panel>
        <Panel><p className="text-xs text-muted">Balance remaining</p><p className="mt-1 text-xl font-semibold text-danger tabular-nums">{formatMoney(r.balance_amount)}</p></Panel>
      </div>

      <Panel title="Requested items" flush>
        <DataTable
          rows={(r.items ?? []).map((item, idx) => ({ ...item, _rowKey: item.id ?? idx }))}
          getRowKey={(i) => i._rowKey}
          emptyTitle="No items"
          columns={[
            {
              key: 'item',
              header: 'Product / Style',
              render: (i) => (
                <div>
                  <p className="font-medium">
                    {i.style_number ? <span className="mr-1.5 font-mono text-xs text-accent">{i.style_number}</span> : null}
                    {i.product_name ?? `Product #${i.product}`}
                  </p>
                  <p className="text-xs text-muted">{[i.size, i.color, i.variant_sku].filter(Boolean).join(' · ') || 'Any variant'}</p>
                </div>
              )
            },
            { key: 'bc', header: 'Barcode', render: (i) => <BarcodeBadge code={i.variant_barcode} compact /> },
            { key: 'qty', header: 'Qty', align: 'right', render: (i) => formatNumber(i.quantity) },
            { key: 'unit', header: 'Unit price', align: 'right', render: (i) => formatMoney(i.unit_price) },
            { key: 'tot', header: 'Line total', align: 'right', render: (i) => formatMoney(i.total_price) }
          ]}
        />
      </Panel>

      {r.stock_reservations && r.stock_reservations.length > 0 && (
        <Panel title="Reserved stock" flush>
          <DataTable
            rows={r.stock_reservations}
            getRowKey={(sr) => sr.id}
            columns={[
              { key: 'sku', header: 'Variant', render: (sr) => <span>{[sr.style_number, sr.size, sr.color, sr.variant_sku].filter(Boolean).join(' · ') || `#${sr.stock}`}</span> },
              { key: 'qty', header: 'Qty', align: 'right', render: (sr) => formatNumber(sr.quantity) },
              { key: 'status', header: 'Status', render: (sr) => <StatusBadge status={sr.status} /> }
            ]}
          />
        </Panel>
      )}

      {!isSalesman && (
        <Panel
          title="Payment stages"
          flush
          actions={
            canEditStages && (
              <Button
                size="sm"
                onClick={() => {
                  setStageDraft(
                    (r.payment_stages ?? []).map((st) => ({
                      stage_name: st.stage_name,
                      percentage: Number(st.percentage),
                      due_date: st.due_date ?? ''
                    }))
                  );
                  setStagesOpen(true);
                }}
              >
                Edit stages
              </Button>
            )
          }
        >
          <DataTable
            rows={r.payment_stages ?? []}
            getRowKey={(st) => st.id}
            emptyTitle="No payment stages defined"
            columns={[
              { key: 'no', header: '#', render: (st) => st.stage_number },
              { key: 'name', header: 'Stage', render: (st) => <span className="font-medium">{st.stage_name}</span> },
              { key: 'pct', header: '%', align: 'right', render: (st) => `${st.percentage}%` },
              { key: 'exp', header: 'Expected', align: 'right', render: (st) => formatMoney(st.expected_amount) },
              { key: 'paid', header: 'Confirmed paid', align: 'right', render: (st) => <span className="text-ok">{formatMoney(st.paid_amount)}</span> },
              { key: 'due', header: 'Due date', render: (st) => formatDate(st.due_date) },
              { key: 'status', header: 'Status', render: (st) => <StatusBadge status={st.status} /> }
            ]}
          />
        </Panel>
      )}

      {!isSalesman && (
        <div className="grid gap-6 md:grid-cols-2">
          <Panel
            title="Production & delivery"
            actions={
              <div className="flex gap-3 text-xs font-medium">
                <Link to="/gemora/production" className="text-accent hover:underline">Production →</Link>
                <Link to="/gemora/deliveries" className="text-accent hover:underline">Deliveries →</Link>
              </div>
            }
          >
            <p className="text-sm text-muted">
              Production job:{' '}
              <strong className="text-ink">{r.production_job ? r.production_job.status : 'Not started yet (awaiting approval)'}</strong>
            </p>
            <p className="mt-2 text-sm text-muted">
              Deliveries: <strong className="text-ink">{r.deliveries?.length ?? 0}</strong>
            </p>
          </Panel>

          <Panel
            title="Resource allocations"
            actions={canAllocResource && <Button size="sm" onClick={() => setResOpen(true)}>Allocate resource</Button>}
          >
            {r.resource_allocations && r.resource_allocations.length > 0 ? (
              <ul className="space-y-1.5 text-sm">
                {r.resource_allocations.map((a) => (
                  <li key={a.id} className="flex justify-between">
                    <span>{a.resource_name}</span>
                    <span className="tabular-nums text-muted">{formatNumber(Number(a.quantity_used))} {a.unit_of_measurement ?? ''}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No raw resources allocated yet.</p>
            )}
          </Panel>
        </div>
      )}

      <Modal
        open={reasonModal !== null}
        onClose={() => setReasonModal(null)}
        title={reasonModal === 'reject' ? 'Reject order request' : 'Cancel order request'}
        description="Reserved stock will be automatically released back to available stock."
        footer={
          <>
            <Button onClick={() => setReasonModal(null)}>Close</Button>
            <Button variant="danger" type="submit" form="gmr-rsn" loading={pending}>
              Confirm {reasonModal}
            </Button>
          </>
        }
      >
        <form id="gmr-rsn" onSubmit={submitReason}>
          <Field label="Reason" htmlFor="gmr-rsn-in" required>
            <textarea id="gmr-rsn-in" required rows={3} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </form>
      </Modal>

      <Modal
        open={stagesOpen}
        onClose={() => setStagesOpen(false)}
        size="lg"
        title="Edit payment stages"
        description="Replaces unpaid stage schedule for this order request."
        footer={
          <>
            <Button onClick={() => setStagesOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="gmr-stg" loading={pending}>
              Save stages
            </Button>
          </>
        }
      >
        <form id="gmr-stg" onSubmit={saveStages}>
          <GemoraPaymentStagesEditor stages={stageDraft} onChange={setStageDraft} showDueDates orderTotal={toNumber(r.total_amount)} />
        </form>
      </Modal>

      <Modal
        open={resOpen}
        onClose={() => setResOpen(false)}
        title="Allocate resource to order"
        footer={
          <>
            <Button onClick={() => setResOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="gmr-res" loading={pending} disabled={!resId || !resQty}>
              Allocate
            </Button>
          </>
        }
      >
        <form id="gmr-res" onSubmit={allocateResource} className="space-y-4">
          <Field label="Resource" htmlFor="gmr-res-sel" required>
            <select id="gmr-res-sel" required className={inputClass} value={resId} onChange={(e) => setResId(e.target.value)}>
              <option value="">Select resource…</option>
              {(resources.data ?? []).map((rs) => (
                <option key={rs.id} value={rs.id}>
                  {rs.name} ({formatNumber(Number(rs.current_stock_quantity))} {rs.unit_of_measurement} avail.)
                </option>
              ))}
            </select>
          </Field>
          <Field label="Quantity" htmlFor="gmr-res-q" required>
            <input id="gmr-res-q" type="number" min={0.01} step="0.01" required className={inputClass} value={resQty} onChange={(e) => setResQty(e.target.value)} />
          </Field>
          <Field label="Notes" htmlFor="gmr-res-n">
            <textarea id="gmr-res-n" rows={2} className={inputClass} value={resNotes} onChange={(e) => setResNotes(e.target.value)} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
