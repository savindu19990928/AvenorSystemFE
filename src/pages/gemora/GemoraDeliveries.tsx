import React, { useState } from 'react';
import { FileTextIcon, PlusIcon, TruckIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type { GemoraDelivery, GemoraOrderRequest } from '../../types/gemora';
import { GEMORA_DELIVERY_STATUSES } from '../../data/gemoraWorkflow';
import { formatDate, humanize, todayISO } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Tabs } from '../../components/ui/Tabs';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { GemoraDeliveryNoteModal } from '../../components/gemora/GemoraDeliveryNoteModal';
import { inputClass } from '../../utils/styles';

export function GemoraDeliveriesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'DELIVERY');
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [dispatching, setDispatching] = useState<GemoraDelivery | null>(null);
  const [delivering, setDelivering] = useState<GemoraDelivery | null>(null);
  const [noteId, setNoteId] = useState<number | null>(null);
  const { run, pending } = useAction();

  const { data, loading, error, reload } = useApi(
    () => api.list<GemoraDelivery>('/api/gemora/deliveries/', { status: status || undefined }),
    [status]
  );

  const outForDelivery = async (id: number) => {
    const res = await run(() => api.post(`/api/gemora/deliveries/${id}/out-for-delivery/`), 'Marked out for delivery');
    if (res !== undefined) reload();
  };

  return (
    <div>
      <PageHeader
        title="Gemora deliveries"
        description="Ready → Dispatched → Out for delivery → Delivered. Prints official Gemora delivery notes with style numbers and barcodes."
        actions={
          canManage && (
            <Button variant="primary" icon={PlusIcon} onClick={() => setCreating(true)}>
              Create delivery
            </Button>
          )
        }
      />

      <Panel flush>
        <div className="px-4 pt-1">
          <Tabs
            tabs={[{ id: '', label: 'All' }, ...GEMORA_DELIVERY_STATUSES.map((s) => ({ id: s, label: humanize(s) }))]}
            active={status}
            onChange={setStatus}
          />
        </div>

        <DataTable
          rows={data}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(d) => d.id}
          emptyTitle="No Gemora deliveries"
          columns={[
            { key: 'no', header: 'Delivery #', render: (d) => <span className="font-mono text-xs font-medium text-accent">{d.delivery_number}</span> },
            { key: 'req', header: 'Request #', render: (d) => <span className="font-mono text-xs">{d.request_number ?? `#${d.order_request}`}</span> },
            {
              key: 'shop',
              header: 'Shop / address',
              render: (d) => (
                <div className="max-w-xs">
                  <p className="font-medium">{d.shop_name ?? `Shop #${d.shop}`}</p>
                  <p className="truncate text-xs text-muted">{d.delivery_address || '—'}</p>
                </div>
              )
            },
            {
              key: 'courier',
              header: 'Courier / tracking',
              render: (d) => (d.courier_name ? `${d.courier_name}${d.tracking_number ? ` · ${d.tracking_number}` : ''}` : '—')
            },
            { key: 'eta', header: 'ETA / Delivered', render: (d) => formatDate(d.actual_delivery_date ?? d.estimated_delivery_date) },
            { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.status} label={d.status_display} /> },
            {
              key: 'act',
              header: '',
              align: 'right',
              render: (d) => (
                <div className="flex justify-end gap-1">
                  {canManage && d.status === 'READY' && (
                    <Button size="sm" variant="primary" icon={TruckIcon} onClick={() => setDispatching(d)}>
                      Dispatch
                    </Button>
                  )}
                  {canManage && d.status === 'DISPATCHED' && (
                    <Button size="sm" loading={pending} onClick={() => outForDelivery(d.id)}>
                      Out for delivery
                    </Button>
                  )}
                  {canManage && (d.status === 'DISPATCHED' || d.status === 'OUT_FOR_DELIVERY') && (
                    <Button size="sm" variant="primary" onClick={() => setDelivering(d)}>
                      Delivered
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" icon={FileTextIcon} onClick={() => setNoteId(d.id)}>
                    Note
                  </Button>
                </div>
              )
            }
          ]}
        />
      </Panel>

      <CreateDeliveryModal open={creating} onClose={() => setCreating(false)} onDone={() => { setCreating(false); reload(); }} />
      <DispatchModal delivery={dispatching} onClose={() => setDispatching(null)} onDone={() => { setDispatching(null); reload(); }} />
      <DeliverModal delivery={delivering} onClose={() => setDelivering(null)} onDone={() => { setDelivering(null); reload(); }} />
      <GemoraDeliveryNoteModal deliveryId={noteId} onClose={() => setNoteId(null)} />
    </div>
  );
}

function CreateDeliveryModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const ready = useApi(() => (open ? api.list<GemoraOrderRequest>('/api/gemora/order-requests/', { status: 'READY_FOR_DELIVERY' }) : Promise.resolve([])), [open]);
  const [reqId, setReqId] = useState('');
  const [eta, setEta] = useState(todayISO(2));
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(() => api.post('/api/gemora/deliveries/', { order_request: Number(reqId), estimated_delivery_date: eta, delivery_notes: notes.trim() }), 'Delivery record created');
    if (res !== undefined) onDone();
  };
  return (
    <Modal open={open} onClose={onClose} title="Create Gemora delivery" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gdel-cr" loading={pending} disabled={!reqId}>Create</Button></>}>
      <form id="gdel-cr" onSubmit={submit} className="space-y-4">
        <Field label="Order request (Ready for delivery)" htmlFor="gdel-req" required>
          <select id="gdel-req" required className={inputClass} value={reqId} onChange={(e) => setReqId(e.target.value)}>
            <option value="">Select request…</option>
            {(ready.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.request_number} — {r.shop_name}</option>)}
          </select>
        </Field>
        <Field label="Estimated delivery date" htmlFor="gdel-eta"><input id="gdel-eta" type="date" className={inputClass} value={eta} onChange={(e) => setEta(e.target.value)} /></Field>
        <Field label="Notes" htmlFor="gdel-n"><textarea id="gdel-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

function DispatchModal({ delivery, onClose, onDone }: { delivery: GemoraDelivery | null; onClose: () => void; onDone: () => void }) {
  const [courier, setCourier] = useState('Gemora Fleet');
  const [tracking, setTracking] = useState('');
  const [eta, setEta] = useState(todayISO(1));
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();
  if (!delivery) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(() => api.post(`/api/gemora/deliveries/${delivery.id}/dispatch/`, { courier_name: courier.trim(), tracking_number: tracking.trim(), estimated_delivery_date: eta, delivery_notes: notes.trim() }), 'Delivery dispatched');
    if (res !== undefined) onDone();
  };
  return (
    <Modal open onClose={onClose} title={`Dispatch ${delivery.delivery_number}`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gdel-ds" loading={pending}>Dispatch</Button></>}>
      <form id="gdel-ds" onSubmit={submit} className="space-y-4">
        <Field label="Courier name" htmlFor="gds-c" required><input id="gds-c" required className={inputClass} value={courier} onChange={(e) => setCourier(e.target.value)} /></Field>
        <Field label="Tracking number" htmlFor="gds-t"><input id="gds-t" className={inputClass} value={tracking} onChange={(e) => setTracking(e.target.value)} /></Field>
        <Field label="Estimated delivery date" htmlFor="gds-e"><input id="gds-e" type="date" className={inputClass} value={eta} onChange={(e) => setEta(e.target.value)} /></Field>
        <Field label="Notes" htmlFor="gds-n"><textarea id="gds-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

function DeliverModal({ delivery, onClose, onDone }: { delivery: GemoraDelivery | null; onClose: () => void; onDone: () => void }) {
  const [recipient, setRecipient] = useState('');
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();
  if (!delivery) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(() => api.post(`/api/gemora/deliveries/${delivery.id}/mark-delivered/`, { recipient_name: recipient.trim(), notes: notes.trim() }), 'Delivery confirmed');
    if (res !== undefined) onDone();
  };
  return (
    <Modal open onClose={onClose} title={`Mark delivered — ${delivery.delivery_number}`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gdel-dl" loading={pending}>Confirm delivered</Button></>}>
      <form id="gdel-dl" onSubmit={submit} className="space-y-4">
        <Field label="Recipient name" htmlFor="gdl-r" required><input id="gdl-r" required className={inputClass} value={recipient} onChange={(e) => setRecipient(e.target.value)} /></Field>
        <Field label="Notes" htmlFor="gdl-n"><textarea id="gdl-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}
