import React, { useState } from 'react';
import { PlusIcon, ShieldCheckIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type {
  GemoraIncomingPayment,
  GemoraOrderRequest,
  GemoraPaymentStage,
  GemoraResourceSupply,
  GemoraSupplier,
  GemoraSupplierPayment
} from '../../types/gemora';
import { GEMORA_PAYMENT_METHODS } from '../../data/gemoraWorkflow';
import { formatDate, formatMoney, todayISO } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import {
  emptyChequeDraft,
  GemoraChequeFields,
  isChequeDraftValid
} from '../../components/gemora/GemoraChequeFields';
import { GemoraConfirmPaymentModal } from '../../components/gemora/GemoraConfirmPaymentModal';
import { cx, inputClass } from '../../utils/styles';

type Tab = 'incoming' | 'supplier' | 'stages';

export function GemoraPaymentsPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'ACCOUNTS');
  const [tab, setTab] = useState<Tab>('incoming');
  const [statusFilter, setStatusFilter] = useState('');
  const [inModalOpen, setInModalOpen] = useState(false);
  const [supModalOpen, setSupModalOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<{ title: string; amount: string; endpoint: string } | null>(null);
  const [reasonTarget, setReasonTarget] = useState<{ title: string; endpoint: string } | null>(null);
  const [reason, setReason] = useState('');
  const { run, pending } = useAction();

  const incoming = useApi(
    () => (tab === 'incoming' ? api.list<GemoraIncomingPayment>('/api/gemora/incoming-payments/', { confirmation_status: statusFilter || undefined }) : Promise.resolve([])),
    [tab, statusFilter]
  );
  const supplierPayments = useApi(
    () => (tab === 'supplier' && canManage ? api.list<GemoraSupplierPayment>('/api/gemora/supplier-payments/', { confirmation_status: statusFilter || undefined }) : Promise.resolve([])),
    [tab, statusFilter, canManage]
  );
  const stages = useApi(
    () => (tab === 'stages' ? api.list<GemoraPaymentStage>('/api/gemora/payment-stages/') : Promise.resolve([])),
    [tab]
  );

  const tabs: { id: Tab; label: string }[] = [
    { id: 'incoming', label: 'Incoming shop payments' },
    ...(canManage ? [{ id: 'supplier' as Tab, label: 'Outgoing supplier payments' }] : []),
    { id: 'stages', label: 'Payment stages' }
  ];

  const submitReason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonTarget) return;
    const res = await run(() => api.post(reasonTarget.endpoint, { reason: reason.trim() }), 'Payment status updated');
    if (res !== undefined) {
      setReasonTarget(null);
      setReason('');
      incoming.reload();
      supplierPayments.reload();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments & stages"
        description="Every incoming and supplier payment starts as PENDING. Balances update only after explicit money-on-account confirmation."
        actions={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <Button icon={PlusIcon} onClick={() => setSupModalOpen(true)}>
                Record supplier payment
              </Button>
              <Button variant="primary" icon={PlusIcon} onClick={() => setInModalOpen(true)}>
                Record incoming payment
              </Button>
            </div>
          )
        }
      />

      <Panel flush>
        <div className="px-4 pt-2">
          <Tabs<Tab> tabs={tabs} active={tab} onChange={setTab} />
        </div>

        {(tab === 'incoming' || tab === 'supplier') && (
          <div className="border-b border-line p-4">
            <select aria-label="Confirmation status" className={cx(inputClass, 'sm:w-48')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="PENDING">Pending confirmation</option>
              <option value="CONFIRMED">Confirmed (on account)</option>
              <option value="BOUNCED">Bounced</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        )}

        {tab === 'incoming' && (
          <DataTable
            rows={incoming.data}
            loading={incoming.loading}
            error={incoming.error}
            onRetry={incoming.reload}
            getRowKey={(p) => p.id}
            emptyTitle="No incoming shop payments"
            columns={[
              { key: 'id', header: 'Payment #', render: (p) => <span className="font-mono text-xs font-medium text-accent">{p.payment_id ?? `GINP-${p.id}`}</span> },
              {
                key: 'shop',
                header: 'Shop / Request',
                render: (p) => (
                  <div>
                    <p className="font-medium">{p.shop_name ?? '—'}</p>
                    <p className="font-mono text-xs text-muted">{p.request_number ?? `#${p.order_request}`}{p.stage_name ? ` · ${p.stage_name}` : ''}</p>
                  </div>
                )
              },
              { key: 'method', header: 'Method', render: (p) => <span>{p.payment_method}{p.cheque_number ? <span className="block font-mono text-[11px] text-muted">CHQ #{p.cheque_number}</span> : null}</span> },
              { key: 'date', header: 'Date', render: (p) => formatDate(p.payment_date) },
              { key: 'amt', header: 'Amount', align: 'right', render: (p) => <span className="font-semibold tabular-nums">{formatMoney(p.amount)}</span> },
              {
                key: 'conf',
                header: 'Status',
                render: (p) => (
                  <div className="flex flex-col gap-1">
                    <StatusBadge status={p.confirmation_status} />
                    {p.is_money_on_account && <span className="text-[10px] font-medium text-ok">Money on account</span>}
                  </div>
                )
              },
              ...(canManage
                ? [
                    {
                      key: 'act',
                      header: '',
                      align: 'right' as const,
                      render: (p: GemoraIncomingPayment) =>
                        p.confirmation_status === 'PENDING' ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="primary"
                              icon={ShieldCheckIcon}
                              onClick={() =>
                                setConfirmTarget({
                                  title: `Confirm incoming payment ${p.payment_id ?? `#${p.id}`}`,
                                  amount: p.amount,
                                  endpoint: `/api/gemora/incoming-payments/${p.id}/confirm/`
                                })
                              }
                            >
                              Confirm
                            </Button>
                            {p.payment_method === 'CHEQUE' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setReasonTarget({ title: 'Mark incoming payment bounced', endpoint: `/api/gemora/incoming-payments/${p.id}/mark-bounced/` })}
                              >
                                Bounce
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setReasonTarget({ title: 'Cancel incoming payment', endpoint: `/api/gemora/incoming-payments/${p.id}/cancel/` })}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : null
                    }
                  ]
                : [])
            ]}
          />
        )}

        {tab === 'supplier' && canManage && (
          <DataTable
            rows={supplierPayments.data}
            loading={supplierPayments.loading}
            error={supplierPayments.error}
            onRetry={supplierPayments.reload}
            getRowKey={(p) => p.id}
            emptyTitle="No outgoing supplier payments"
            columns={[
              { key: 'id', header: 'Payment #', render: (p) => <span className="font-mono text-xs font-medium text-accent">{p.payment_id ?? `GOUT-${p.id}`}</span> },
              {
                key: 'sup',
                header: 'Supplier / Supply',
                render: (p) => (
                  <div>
                    <p className="font-medium">{p.supplier_name ?? `Supplier #${p.supplier}`}</p>
                    <p className="font-mono text-xs text-muted">{p.supply_number ?? 'General payment'}</p>
                  </div>
                )
              },
              { key: 'method', header: 'Method', render: (p) => p.payment_method },
              { key: 'due', header: 'Due / Date', render: (p) => formatDate(p.due_date ?? p.payment_date) },
              { key: 'amt', header: 'Amount', align: 'right', render: (p) => <span className="font-semibold tabular-nums">{formatMoney(p.amount)}</span> },
              {
                key: 'conf',
                header: 'Status',
                render: (p) => (
                  <div className="flex flex-col gap-1">
                    <StatusBadge status={p.confirmation_status} />
                    {p.is_money_on_account && <span className="text-[10px] font-medium text-ok">Cleared on account</span>}
                  </div>
                )
              },
              {
                key: 'act',
                header: '',
                align: 'right',
                render: (p) =>
                  p.confirmation_status === 'PENDING' ? (
                    <div className="flex justify-end gap-1">
                      <Button
                        size="sm"
                        variant="primary"
                        icon={ShieldCheckIcon}
                        onClick={() =>
                          setConfirmTarget({
                            title: `Confirm supplier payment ${p.payment_id ?? `#${p.id}`}`,
                            amount: p.amount,
                            endpoint: `/api/gemora/supplier-payments/${p.id}/confirm/`
                          })
                        }
                      >
                        Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setReasonTarget({ title: 'Cancel supplier payment', endpoint: `/api/gemora/supplier-payments/${p.id}/cancel/` })}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : null
              }
            ]}
          />
        )}

        {tab === 'stages' && (
          <DataTable
            rows={stages.data}
            loading={stages.loading}
            error={stages.error}
            onRetry={stages.reload}
            getRowKey={(s) => s.id}
            emptyTitle="No payment stages configured yet"
            columns={[
              { key: 'req', header: 'Request #', render: (s) => <span className="font-mono text-xs font-medium">{s.request_number ?? `#${s.order_request}`}</span> },
              { key: 'shop', header: 'Shop', render: (s) => s.shop_name || '—' },
              { key: 'stage', header: 'Stage', render: (s) => <span>#{s.stage_number} {s.stage_name} ({s.percentage}%)</span> },
              { key: 'exp', header: 'Expected', align: 'right', render: (s) => formatMoney(s.expected_amount) },
              { key: 'paid', header: 'Confirmed paid', align: 'right', render: (s) => <span className="text-ok">{formatMoney(s.paid_amount)}</span> },
              { key: 'pend', header: 'Pending', align: 'right', render: (s) => <span className="text-warn">{formatMoney(s.pending_amount ?? 0)}</span> },
              { key: 'due', header: 'Due date', render: (s) => formatDate(s.due_date) },
              { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> }
            ]}
          />
        )}
      </Panel>

      <RecordIncomingModal open={inModalOpen} onClose={() => setInModalOpen(false)} onDone={() => { setInModalOpen(false); incoming.reload(); stages.reload(); }} />
      <RecordSupplierPaymentModal open={supModalOpen} onClose={() => setSupModalOpen(false)} onDone={() => { setSupModalOpen(false); supplierPayments.reload(); }} />

      <GemoraConfirmPaymentModal
        open={confirmTarget !== null}
        title={confirmTarget?.title ?? 'Confirm payment'}
        amount={confirmTarget?.amount}
        endpoint={confirmTarget?.endpoint ?? null}
        onClose={() => setConfirmTarget(null)}
        onDone={() => {
          setConfirmTarget(null);
          incoming.reload();
          supplierPayments.reload();
          stages.reload();
        }}
      />

      <Modal
        open={reasonTarget !== null}
        onClose={() => setReasonTarget(null)}
        title={reasonTarget?.title ?? 'Update payment'}
        footer={
          <>
            <Button onClick={() => setReasonTarget(null)}>Close</Button>
            <Button variant="danger" type="submit" form="gpay-rsn" loading={pending}>
              Confirm
            </Button>
          </>
        }
      >
        <form id="gpay-rsn" onSubmit={submitReason}>
          <Field label="Reason" htmlFor="gpay-r" required>
            <textarea id="gpay-r" required rows={2} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}

function RecordIncomingModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const requests = useApi(() => (open ? api.list<GemoraOrderRequest>('/api/gemora/order-requests/') : Promise.resolve([])), [open]);
  const [reqId, setReqId] = useState('');
  const [stageId, setStageId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [ref, setRef] = useState('');
  const [date, setDate] = useState(todayISO(0));
  const [notes, setNotes] = useState('');
  const [cheque, setCheque] = useState(emptyChequeDraft());
  const { run, pending } = useAction();

  const selectedReq = (requests.data ?? []).find((r) => String(r.id) === reqId);
  const stages = selectedReq?.payment_stages ?? [];
  const valid = Boolean(reqId && Number(amount) > 0 && (method !== 'CHEQUE' || isChequeDraftValid(cheque)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const res = await run(
      () =>
        api.post('/api/gemora/incoming-payments/', {
          order_request: Number(reqId),
          ...(stageId ? { payment_stage: Number(stageId) } : {}),
          amount: Number(amount).toFixed(2),
          payment_method: method,
          reference_number: ref.trim(),
          payment_date: date,
          notes: notes.trim(),
          ...(method === 'CHEQUE' ? { cheque_details: cheque } : {})
        }),
      'Incoming payment recorded as PENDING (confirm after money arrives)'
    );
    if (res !== undefined) {
      setReqId('');
      setStageId('');
      setAmount('');
      setRef('');
      setNotes('');
      setCheque(emptyChequeDraft());
      onDone();
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title="Record incoming shop payment" description="Always saved as PENDING until funds are confirmed on the bank account." footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gin-form" loading={pending} disabled={!valid}>Save pending payment</Button></>}>
      <form id="gin-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Order request" htmlFor="gin-req" required className="sm:col-span-2">
            <select id="gin-req" required className={inputClass} value={reqId} onChange={(e) => { setReqId(e.target.value); setStageId(''); }}>
              <option value="">Select order request…</option>
              {(requests.data ?? []).map((r) => (
                <option key={r.id} value={r.id}>{r.request_number} — {r.shop_name} (Bal: {formatMoney(r.balance_amount)})</option>
              ))}
            </select>
          </Field>
          <Field label="Payment stage (optional)" htmlFor="gin-st">
            <select id="gin-st" className={inputClass} value={stageId} onChange={(e) => setStageId(e.target.value)}>
              <option value="">Auto / general</option>
              {stages.map((s) => <option key={s.id} value={s.id}>#{s.stage_number} {s.stage_name} ({formatMoney(s.expected_amount)})</option>)}
            </select>
          </Field>
          <Field label="Amount (Rs.)" htmlFor="gin-amt" required><input id="gin-amt" type="number" min={0.01} step="0.01" required className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Payment method" htmlFor="gin-m">
            <select id="gin-m" className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>
              {GEMORA_PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </Field>
          <Field label="Payment date" htmlFor="gin-d"><input id="gin-d" type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Reference number" htmlFor="gin-ref" className="sm:col-span-2"><input id="gin-ref" className={inputClass} value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        </div>
        {method === 'CHEQUE' && <GemoraChequeFields value={cheque} onChange={setCheque} direction="INCOMING" />}
        <Field label="Notes" htmlFor="gin-n"><textarea id="gin-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

function RecordSupplierPaymentModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const suppliers = useApi(() => (open ? api.list<GemoraSupplier>('/api/gemora/suppliers/') : Promise.resolve([])), [open]);
  const supplies = useApi(() => (open ? api.list<GemoraResourceSupply>('/api/gemora/resource-supplies/') : Promise.resolve([])), [open]);
  const [supplierId, setSupplierId] = useState('');
  const [supplyId, setSupplyId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [dueDate, setDueDate] = useState(todayISO(0));
  const [ref, setRef] = useState('');
  const [notes, setNotes] = useState('');
  const [cheque, setCheque] = useState(emptyChequeDraft());
  const { run, pending } = useAction();

  const filteredSupplies = (supplies.data ?? []).filter((s) => !supplierId || String(s.supplier) === supplierId);
  const valid = Boolean(supplierId && Number(amount) > 0 && (method !== 'CHEQUE' || isChequeDraftValid(cheque)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const res = await run(
      () =>
        api.post('/api/gemora/supplier-payments/', {
          supplier: Number(supplierId),
          ...(supplyId ? { resource_supply: Number(supplyId) } : {}),
          amount: Number(amount).toFixed(2),
          payment_method: method,
          due_date: dueDate || null,
          reference_number: ref.trim(),
          notes: notes.trim(),
          ...(method === 'CHEQUE' ? { cheque_details: cheque } : {})
        }),
      'Supplier payment recorded as PENDING'
    );
    if (res !== undefined) {
      setSupplierId('');
      setSupplyId('');
      setAmount('');
      setRef('');
      setNotes('');
      setCheque(emptyChequeDraft());
      onDone();
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title="Record outgoing supplier payment" description="Saved as PENDING until cleared/confirmed on account." footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gout-form" loading={pending} disabled={!valid}>Save pending payment</Button></>}>
      <form id="gout-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Supplier" htmlFor="gout-sup" required>
            <select id="gout-sup" required className={inputClass} value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setSupplyId(''); }}>
              <option value="">Select supplier…</option>
              {(suppliers.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Resource supply (optional)" htmlFor="gout-sp">
            <select id="gout-sp" className={inputClass} value={supplyId} onChange={(e) => setSupplyId(e.target.value)}>
              <option value="">General payable</option>
              {filteredSupplies.map((sp) => <option key={sp.id} value={sp.id}>{sp.supply_number} — {sp.resource_name}</option>)}
            </select>
          </Field>
          <Field label="Amount (Rs.)" htmlFor="gout-amt" required><input id="gout-amt" type="number" min={0.01} step="0.01" required className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Method" htmlFor="gout-m">
            <select id="gout-m" className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>
              {GEMORA_PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </Field>
          <Field label="Due date" htmlFor="gout-d"><input id="gout-d" type="date" className={inputClass} value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
          <Field label="Reference" htmlFor="gout-ref"><input id="gout-ref" className={inputClass} value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        </div>
        {method === 'CHEQUE' && <GemoraChequeFields value={cheque} onChange={setCheque} direction="OUTGOING" />}
        <Field label="Notes" htmlFor="gout-n"><textarea id="gout-n" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}
