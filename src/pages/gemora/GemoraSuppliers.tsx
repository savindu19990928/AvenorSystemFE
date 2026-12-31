import React, { useState } from 'react';
import { CalendarClockIcon, PlusIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type { GemoraResource, GemoraResourceSupply, GemoraResourceType, GemoraSupplier } from '../../types/gemora';
import { GEMORA_RESOURCE_TYPES, GEMORA_SUPPLY_STATUSES } from '../../data/gemoraWorkflow';
import { formatDate, formatMoney, formatNumber, humanize, todayISO } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { cx, inputClass } from '../../utils/styles';

type Tab = 'supplies' | 'resources' | 'suppliers';

export function GemoraSuppliersPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'STORE_KEEPER');
  const [tab, setTab] = useState<Tab>('supplies');
  const [supplyStatus, setSupplyStatus] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [supplierModal, setSupplierModal] = useState<GemoraSupplier | 'new' | null>(null);
  const [resourceModal, setResourceModal] = useState<GemoraResource | 'new' | null>(null);
  const [supplyModalOpen, setSupplyModalOpen] = useState(false);
  const [receiveTarget, setReceiveTarget] = useState<GemoraResourceSupply | null>(null);
  const [delayTarget, setDelayTarget] = useState<GemoraResourceSupply | null>(null);
  const { run, pending } = useAction();

  const upcoming = useApi(() => api.list<GemoraResourceSupply>('/api/gemora/resource-supplies/upcoming-supplies/', { days: 14 }), []);
  const supplies = useApi(
    () => (tab === 'supplies' ? api.list<GemoraResourceSupply>('/api/gemora/resource-supplies/', { status: supplyStatus || undefined }) : Promise.resolve([])),
    [tab, supplyStatus]
  );
  const resources = useApi(
    () =>
      tab === 'resources'
        ? lowStockOnly
          ? api.list<GemoraResource>('/api/gemora/resources/low-stock/')
          : api.list<GemoraResource>('/api/gemora/resources/')
        : Promise.resolve([]),
    [tab, lowStockOnly]
  );
  const suppliers = useApi(() => api.list<GemoraSupplier>('/api/gemora/suppliers/'), []);
  const allResources = useApi(() => api.list<GemoraResource>('/api/gemora/resources/'), []);

  const cancelSupply = async (id: number) => {
    const res = await run(() => api.post(`/api/gemora/resource-supplies/${id}/cancel/`), 'Supply cancelled');
    if (res !== undefined) {
      supplies.reload();
      upcoming.reload();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers, resources & supply dates"
        description="Track Gemora fabric/accessory resources, scheduled vs actual supply dates, payment due dates, and supplier payables."
        actions={
          canManage && (
            <div className="flex flex-wrap gap-2">
              {tab === 'suppliers' && (
                <Button variant="primary" icon={PlusIcon} onClick={() => setSupplierModal('new')}>
                  New supplier
                </Button>
              )}
              {tab === 'resources' && (
                <Button variant="primary" icon={PlusIcon} onClick={() => setResourceModal('new')}>
                  New resource
                </Button>
              )}
              {tab === 'supplies' && (
                <Button variant="primary" icon={CalendarClockIcon} onClick={() => setSupplyModalOpen(true)}>
                  Schedule supply
                </Button>
              )}
            </div>
          )
        }
      />

      {upcoming.data && upcoming.data.length > 0 && (
        <Panel title="Upcoming / delayed supply dates (next 14 days)" flush>
          <ul className="divide-y divide-line">
            {upcoming.data.slice(0, 5).map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-sm">
                <div className="min-w-0">
                  <span className="font-mono text-xs font-medium text-accent">{u.supply_number ?? `#${u.id}`}</span>
                  <span className="mx-2 text-faint">·</span>
                  <span className="font-medium">{u.resource_name}</span>
                  <span className="ml-2 text-xs text-muted">from {u.supplier_name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted">Expected: <strong>{formatDate(u.expected_supply_date)}</strong></span>
                  <StatusBadge status={u.status} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel flush>
        <div className="px-4 pt-2">
          <Tabs<Tab>
            tabs={[
              { id: 'supplies', label: 'Supply dates' },
              { id: 'resources', label: 'Resources' },
              { id: 'suppliers', label: 'Suppliers' }
            ]}
            active={tab}
            onChange={setTab}
          />
        </div>

        {tab === 'supplies' && (
          <>
            <div className="border-b border-line p-4">
              <select aria-label="Supply status" className={cx(inputClass, 'sm:w-48')} value={supplyStatus} onChange={(e) => setSupplyStatus(e.target.value)}>
                <option value="">All statuses</option>
                {GEMORA_SUPPLY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {humanize(s)}
                  </option>
                ))}
              </select>
            </div>
            <DataTable
              rows={supplies.data}
              loading={supplies.loading}
              error={supplies.error}
              onRetry={supplies.reload}
              getRowKey={(s) => s.id}
              emptyTitle="No resource supplies scheduled"
              columns={[
                { key: 'no', header: 'Supply #', render: (s) => <span className="font-mono text-xs font-medium text-accent">{s.supply_number ?? `#${s.id}`}</span> },
                {
                  key: 'res',
                  header: 'Resource / Supplier',
                  render: (s) => (
                    <div>
                      <p className="font-medium">{s.resource_name ?? `Resource #${s.resource}`}</p>
                      <p className="text-xs text-muted">{s.supplier_name ?? `Supplier #${s.supplier}`}</p>
                    </div>
                  )
                },
                { key: 'qty', header: 'Qty', align: 'right', render: (s) => `${formatNumber(Number(s.quantity))} ${s.unit_of_measurement ?? ''}` },
                { key: 'exp', header: 'Expected date', render: (s) => formatDate(s.expected_supply_date) },
                { key: 'actd', header: 'Actual date', render: (s) => (s.actual_supply_date ? formatDate(s.actual_supply_date) : '—') },
                { key: 'due', header: 'Payment due', render: (s) => (s.payment_due_date ? formatDate(s.payment_due_date) : '—') },
                { key: 'total', header: 'Total', align: 'right', render: (s) => formatMoney(s.total_amount) },
                { key: 'status', header: 'Supply / Pay', render: (s) => <div className="flex flex-col gap-1"><StatusBadge status={s.status} /><StatusBadge status={s.payment_status} /></div> },
                ...(canManage
                  ? [
                      {
                        key: 'act',
                        header: '',
                        align: 'right' as const,
                        render: (s: GemoraResourceSupply) =>
                          s.status !== 'RECEIVED' && s.status !== 'CANCELLED' ? (
                            <div className="flex justify-end gap-1">
                              <Button size="sm" variant="primary" onClick={() => setReceiveTarget(s)}>
                                Received
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setDelayTarget(s)}>
                                Delay
                              </Button>
                              <Button size="sm" variant="ghost" loading={pending} onClick={() => cancelSupply(s.id)}>
                                Cancel
                              </Button>
                            </div>
                          ) : null
                      }
                    ]
                  : [])
              ]}
            />
          </>
        )}

        {tab === 'resources' && (
          <>
            <div className="border-b border-line p-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input type="checkbox" checked={lowStockOnly} onChange={(e) => setLowStockOnly(e.target.checked)} className="h-4 w-4 accent-[#b42318]" />
                Low stock only
              </label>
            </div>
            <DataTable
              rows={resources.data}
              loading={resources.loading}
              error={resources.error}
              onRetry={resources.reload}
              getRowKey={(r) => r.id}
              emptyTitle="No Gemora resources defined"
              columns={[
                { key: 'name', header: 'Resource', render: (r) => <span className="font-medium">{r.name}</span> },
                { key: 'type', header: 'Type', render: (r) => humanize(r.resource_type) },
                { key: 'stock', header: 'On hand', align: 'right', render: (r) => `${formatNumber(Number(r.current_stock_quantity))} ${r.unit_of_measurement}` },
                { key: 'reorder', header: 'Reorder at', align: 'right', render: (r) => `${formatNumber(Number(r.reorder_level))} ${r.unit_of_measurement}` },
                { key: 'cost', header: 'Unit cost', align: 'right', render: (r) => formatMoney(r.unit_cost) },
                { key: 'status', header: 'State', render: (r) => <StatusBadge status={r.is_low_stock ? 'WARNING' : 'ACTIVE'} label={r.is_low_stock ? 'Low stock' : 'OK'} /> },
                ...(canManage
                  ? [
                      {
                        key: 'act',
                        header: '',
                        align: 'right' as const,
                        render: (r: GemoraResource) => (
                          <Button size="sm" variant="ghost" onClick={() => setResourceModal(r)}>
                            Edit
                          </Button>
                        )
                      }
                    ]
                  : [])
              ]}
            />
          </>
        )}

        {tab === 'suppliers' && (
          <DataTable
            rows={suppliers.data}
            loading={suppliers.loading}
            error={suppliers.error}
            onRetry={suppliers.reload}
            getRowKey={(s) => s.id}
            emptyTitle="No suppliers yet"
            columns={[
              {
                key: 'name',
                header: 'Supplier',
                render: (s) => (
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="font-mono text-xs text-faint">{s.supplier_code ?? `#${s.id}`}{s.phone ? ` · ${s.phone}` : ''}</p>
                  </div>
                )
              },
              { key: 'cp', header: 'Contact', render: (s) => s.contact_person || '—' },
              { key: 'sup', header: 'Total supplied', align: 'right', render: (s) => formatMoney(s.total_supplied_amount) },
              { key: 'paid', header: 'Confirmed paid', align: 'right', render: (s) => <span className="text-ok">{formatMoney(s.total_paid_confirmed)}</span> },
              { key: 'pend', header: 'Pending payable', align: 'right', render: (s) => <span className="text-warn">{formatMoney(s.total_pending_payable)}</span> },
              { key: 'out', header: 'Outstanding', align: 'right', render: (s) => <span className="font-semibold text-danger">{formatMoney(s.outstanding_payable)}</span> },
              ...(canManage
                ? [
                    {
                      key: 'act',
                      header: '',
                      align: 'right' as const,
                      render: (s: GemoraSupplier) => (
                        <Button size="sm" variant="ghost" onClick={() => setSupplierModal(s)}>
                          Edit
                        </Button>
                      )
                    }
                  ]
                : [])
            ]}
          />
        )}
      </Panel>

      <SupplierModal open={supplierModal !== null} supplier={supplierModal === 'new' ? null : supplierModal} onClose={() => setSupplierModal(null)} onDone={() => { setSupplierModal(null); suppliers.reload(); }} />
      <ResourceModal open={resourceModal !== null} resource={resourceModal === 'new' ? null : resourceModal} suppliers={suppliers.data ?? []} onClose={() => setResourceModal(null)} onDone={() => { setResourceModal(null); resources.reload(); allResources.reload(); }} />
      <ScheduleSupplyModal open={supplyModalOpen} suppliers={suppliers.data ?? []} resources={allResources.data ?? []} onClose={() => setSupplyModalOpen(false)} onDone={() => { setSupplyModalOpen(false); supplies.reload(); upcoming.reload(); }} />
      <ReceiveSupplyModal supply={receiveTarget} onClose={() => setReceiveTarget(null)} onDone={() => { setReceiveTarget(null); supplies.reload(); upcoming.reload(); resources.reload(); }} />
      <DelaySupplyModal supply={delayTarget} onClose={() => setDelayTarget(null)} onDone={() => { setDelayTarget(null); supplies.reload(); upcoming.reload(); }} />
    </div>
  );
}

function SupplierModal(props: { open: boolean; supplier: GemoraSupplier | null; onClose: () => void; onDone: () => void }) {
  if (!props.open) return null;
  return <SupplierModalContent key={props.supplier?.id ?? 'new'} {...props} />;
}

function SupplierModalContent({ supplier, onClose, onDone }: { open: boolean; supplier: GemoraSupplier | null; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(supplier?.name ?? '');
  const [cp, setCp] = useState(supplier?.contact_person ?? '');
  const [phone, setPhone] = useState(supplier?.phone ?? '');
  const [email, setEmail] = useState(supplier?.email ?? '');
  const [address, setAddress] = useState(supplier?.address ?? '');
  const [terms, setTerms] = useState(supplier?.payment_terms ?? '');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name: name.trim(), contact_person: cp.trim(), phone: phone.trim(), email: email.trim(), address: address.trim(), payment_terms: terms.trim() };
    const res = supplier
      ? await run(() => api.patch(`/api/gemora/suppliers/${supplier.id}/`, payload), 'Supplier updated')
      : await run(() => api.post('/api/gemora/suppliers/', payload), 'Supplier created');
    if (res !== undefined) onDone();
  };

  return (
    <Modal open onClose={onClose} title={supplier ? `Edit ${supplier.name}` : 'New supplier'} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gsup-form" loading={pending}>Save</Button></>}>
      <form id="gsup-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Supplier name" htmlFor="gsup-name" required className="sm:col-span-2"><input id="gsup-name" required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Contact person" htmlFor="gsup-cp"><input id="gsup-cp" className={inputClass} value={cp} onChange={(e) => setCp(e.target.value)} /></Field>
        <Field label="Phone" htmlFor="gsup-ph"><input id="gsup-ph" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label="Email" htmlFor="gsup-em"><input id="gsup-em" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Payment terms" htmlFor="gsup-pt"><input id="gsup-pt" placeholder="Net 30 days" className={inputClass} value={terms} onChange={(e) => setTerms(e.target.value)} /></Field>
        <Field label="Address" htmlFor="gsup-ad" className="sm:col-span-2"><input id="gsup-ad" className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

function ResourceModal(props: { open: boolean; resource: GemoraResource | null; suppliers: GemoraSupplier[]; onClose: () => void; onDone: () => void }) {
  if (!props.open) return null;
  return <ResourceModalContent key={props.resource?.id ?? 'new'} {...props} />;
}

function ResourceModalContent({ resource, suppliers, onClose, onDone }: { open: boolean; resource: GemoraResource | null; suppliers: GemoraSupplier[]; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(resource?.name ?? '');
  const [type, setType] = useState<GemoraResourceType>(resource?.resource_type ?? 'FABRIC');
  const [unit, setUnit] = useState(resource?.unit_of_measurement ?? 'kg');
  const [reorder, setReorder] = useState(String(resource?.reorder_level ?? '0'));
  const [cost, setCost] = useState(String(resource?.unit_cost ?? '0'));
  const [supplier, setSupplier] = useState(resource?.supplier ? String(resource.supplier) : '');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      resource_type: type,
      unit_of_measurement: type === 'FABRIC' ? 'kg' : unit.trim(),
      reorder_level: Number(reorder || 0).toFixed(2),
      unit_cost: Number(cost || 0).toFixed(2),
      ...(supplier ? { supplier: Number(supplier) } : {})
    };
    const res = resource
      ? await run(() => api.patch(`/api/gemora/resources/${resource.id}/`, payload), 'Resource updated')
      : await run(() => api.post('/api/gemora/resources/', payload), 'Resource created');
    if (res !== undefined) onDone();
  };

  return (
    <Modal open onClose={onClose} title={resource ? `Edit ${resource.name}` : 'New Gemora resource'} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gres-form" loading={pending}>Save</Button></>}>
      <form id="gres-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Resource name" htmlFor="grs-name" required className="sm:col-span-2"><input id="grs-name" required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Type" htmlFor="grs-type">
          <select id="grs-type" className={inputClass} value={type} onChange={(e) => { const t = e.target.value as GemoraResourceType; setType(t); if (t === 'FABRIC') setUnit('kg'); }}>
            {GEMORA_RESOURCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Unit of measurement" htmlFor="grs-unit" required hint={type === 'FABRIC' ? 'Fabric is always measured in kg' : undefined}>
          <input id="grs-unit" required disabled={type === 'FABRIC'} className={inputClass} value={type === 'FABRIC' ? 'kg' : unit} onChange={(e) => setUnit(e.target.value)} />
        </Field>
        <Field label="Unit cost (Rs.)" htmlFor="grs-cost"><input id="grs-cost" type="number" min={0} step="0.01" className={inputClass} value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
        <Field label="Reorder level" htmlFor="grs-re"><input id="grs-re" type="number" min={0} step="0.01" className={inputClass} value={reorder} onChange={(e) => setReorder(e.target.value)} /></Field>
        <Field label="Preferred supplier" htmlFor="grs-sup" className="sm:col-span-2">
          <select id="grs-sup" className={inputClass} value={supplier} onChange={(e) => setSupplier(e.target.value)}>
            <option value="">None</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  );
}

function ScheduleSupplyModal({ open, suppliers, resources, onClose, onDone }: { open: boolean; suppliers: GemoraSupplier[]; resources: GemoraResource[]; onClose: () => void; onDone: () => void }) {
  const [supplier, setSupplier] = useState('');
  const [resource, setResource] = useState('');
  const [qty, setQty] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [expDate, setExpDate] = useState(todayISO(7));
  const [payDue, setPayDue] = useState(todayISO(30));
  const [ref, setRef] = useState('');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () =>
        api.post('/api/gemora/resource-supplies/', {
          supplier: Number(supplier),
          resource: Number(resource),
          quantity: Number(qty).toFixed(2),
          unit_cost: Number(unitCost).toFixed(2),
          expected_supply_date: expDate,
          payment_due_date: payDue || null,
          reference_number: ref.trim()
        }),
      'Resource supply scheduled'
    );
    if (res !== undefined) {
      setQty('');
      setUnitCost('');
      setRef('');
      onDone();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Schedule resource supply" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gsply-form" loading={pending} disabled={!supplier || !resource || !qty}>Schedule</Button></>}>
      <form id="gsply-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Supplier" htmlFor="gspl-sup" required>
          <select id="gspl-sup" required className={inputClass} value={supplier} onChange={(e) => setSupplier(e.target.value)}>
            <option value="">Select supplier…</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Resource" htmlFor="gspl-res" required>
          <select id="gspl-res" required className={inputClass} value={resource} onChange={(e) => setResource(e.target.value)}>
            <option value="">Select resource…</option>
            {resources.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.unit_of_measurement})</option>)}
          </select>
        </Field>
        <Field label="Quantity" htmlFor="gspl-q" required><input id="gspl-q" type="number" min={0.01} step="0.01" required className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
        <Field label="Unit cost (Rs.)" htmlFor="gspl-c" required><input id="gspl-c" type="number" min={0} step="0.01" required className={inputClass} value={unitCost} onChange={(e) => setUnitCost(e.target.value)} /></Field>
        <Field label="Expected supply date" htmlFor="gspl-ed" required><input id="gspl-ed" type="date" required className={inputClass} value={expDate} onChange={(e) => setExpDate(e.target.value)} /></Field>
        <Field label="Payment due date" htmlFor="gspl-pd"><input id="gspl-pd" type="date" className={inputClass} value={payDue} onChange={(e) => setPayDue(e.target.value)} /></Field>
        <Field label="Reference" htmlFor="gspl-rf" className="sm:col-span-2"><input id="gspl-rf" className={inputClass} value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

function ReceiveSupplyModal({ supply, onClose, onDone }: { supply: GemoraResourceSupply | null; onClose: () => void; onDone: () => void }) {
  const [date, setDate] = useState(todayISO(0));
  const { run, pending } = useAction();
  if (!supply) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(() => api.post(`/api/gemora/resource-supplies/${supply.id}/mark-received/`, { actual_supply_date: date }), 'Supply marked received & stock updated');
    if (res !== undefined) onDone();
  };
  return (
    <Modal open onClose={onClose} title={`Mark received — ${supply.supply_number ?? `#${supply.id}`}`} description="Updates resource stock quantity once." footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="grcv-form" loading={pending}>Mark received</Button></>}>
      <form id="grcv-form" onSubmit={submit}>
        <Field label="Actual supply date" htmlFor="grcv-d" required><input id="grcv-d" type="date" required className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

function DelaySupplyModal({ supply, onClose, onDone }: { supply: GemoraResourceSupply | null; onClose: () => void; onDone: () => void }) {
  const [newDate, setNewDate] = useState(supply?.expected_supply_date ?? todayISO(7));
  const [reason, setReason] = useState('');
  const { run, pending } = useAction();
  if (!supply) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(() => api.post(`/api/gemora/resource-supplies/${supply.id}/mark-delayed/`, { expected_supply_date: newDate, delay_reason: reason.trim() }), 'Supply marked delayed');
    if (res !== undefined) onDone();
  };
  return (
    <Modal open onClose={onClose} title={`Mark delayed — ${supply.supply_number ?? `#${supply.id}`}`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gdly-form" loading={pending}>Save delay</Button></>}>
      <form id="gdly-form" onSubmit={submit} className="space-y-4">
        <Field label="New expected supply date" htmlFor="gdly-d" required><input id="gdly-d" type="date" required className={inputClass} value={newDate} onChange={(e) => setNewDate(e.target.value)} /></Field>
        <Field label="Reason" htmlFor="gdly-r"><textarea id="gdly-r" rows={2} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}
