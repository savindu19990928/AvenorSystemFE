import React, { useMemo, useState } from 'react';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { GemoraCost, GemoraCostCategory, GemoraOrderRequest, GemoraSupplier } from '../../types/gemora';
import { GEMORA_COST_CATEGORIES } from '../../data/gemoraWorkflow';
import { formatDate, formatMoney, toNumber, todayISO } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { SearchInput } from '../../components/ui/SearchInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { cx, inputClass } from '../../utils/styles';

export function GemoraCostsPage() {
  const [category, setCategory] = useState('');
  const [estimated, setEstimated] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<GemoraCost | 'new' | null>(null);
  const q = useDebounce(search.trim());
  const { run } = useAction();

  const { data, loading, error, reload } = useApi(
    () =>
      api.list<GemoraCost>('/api/gemora/costs/', {
        cost_category: category || undefined,
        is_estimated: estimated === '' ? undefined : estimated === 'true',
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        search: q
      }),
    [category, estimated, dateFrom, dateTo, q]
  );

  const summary = useMemo(() => {
    const out = { BUSINESS: { est: 0, act: 0 }, RESOURCES: { est: 0, act: 0 }, PRODUCTION: { est: 0, act: 0 } };
    (data ?? []).forEach((c) => {
      const amt = toNumber(c.amount);
      if (out[c.cost_category]) {
        if (c.is_estimated) out[c.cost_category].est += amt;
        else out[c.cost_category].act += amt;
      }
    });
    return out;
  }, [data]);

  const remove = async (c: GemoraCost) => {
    const res = await run(() => api.del(`/api/gemora/costs/${c.id}/`), 'Cost entry deleted');
    if (res !== undefined) reload();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cost management"
        description="Track estimated and actual Gemora costs across Business, Resources, and Production categories."
        actions={
          <Button variant="primary" icon={PlusIcon} onClick={() => setEditing('new')}>
            Add cost entry
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {GEMORA_COST_CATEGORIES.map((cat) => (
          <Panel key={cat.value}>
            <p className="text-xs font-medium text-muted">{cat.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{formatMoney(summary[cat.value].act)}</p>
            <p className="mt-1 text-xs text-faint">Actual · Est: {formatMoney(summary[cat.value].est)}</p>
          </Panel>
        ))}
      </div>

      <Panel flush>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search title, cost #, reference…" className="min-w-[200px] flex-1" />
          <select aria-label="Category" className={cx(inputClass, 'sm:w-44')} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {GEMORA_COST_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <select aria-label="Type" className={cx(inputClass, 'sm:w-36')} value={estimated} onChange={(e) => setEstimated(e.target.value)}>
            <option value="">Est. &amp; Actual</option>
            <option value="true">Estimated</option>
            <option value="false">Actual</option>
          </select>
          <input type="date" aria-label="From date" className={cx(inputClass, 'w-auto')} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <input type="date" aria-label="To date" className={cx(inputClass, 'w-auto')} value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>

        <DataTable
          rows={data}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(c) => c.id}
          onRowClick={(c) => setEditing(c)}
          emptyTitle="No cost entries recorded"
          columns={[
            { key: 'no', header: 'Cost #', render: (c) => <span className="font-mono text-xs font-medium text-accent">{c.cost_number ?? `GCST-${c.id}`}</span> },
            { key: 'cat', header: 'Category', render: (c) => <StatusBadge status="INFO" label={c.cost_category} /> },
            {
              key: 'title',
              header: 'Title / Link',
              render: (c) => (
                <div>
                  <p className="font-medium text-ink">{c.title}</p>
                  <p className="text-xs text-muted">{[c.request_number, c.supplier_name, c.reference_number].filter(Boolean).join(' · ') || 'General'}</p>
                </div>
              )
            },
            { key: 'kind', header: 'Kind', render: (c) => <StatusBadge status={c.is_estimated ? 'WARNING' : 'ACTIVE'} label={c.is_estimated ? 'Estimated' : 'Actual'} /> },
            { key: 'date', header: 'Date', render: (c) => formatDate(c.cost_date) },
            { key: 'amt', header: 'Amount', align: 'right', render: (c) => <span className="font-semibold tabular-nums">{formatMoney(c.amount)}</span> },
            {
              key: 'act',
              header: '',
              align: 'right',
              render: (c) => (
                <span onClick={(e) => e.stopPropagation()}>
                  <Button size="sm" variant="ghost" icon={Trash2Icon} onClick={() => remove(c)}>
                    Delete
                  </Button>
                </span>
              )
            }
          ]}
        />
      </Panel>

      <CostModal
        open={editing !== null}
        cost={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onDone={() => {
          setEditing(null);
          reload();
        }}
      />
    </div>
  );
}

function CostModal(props: { open: boolean; cost: GemoraCost | null; onClose: () => void; onDone: () => void }) {
  if (!props.open) return null;
  return <CostModalContent key={props.cost?.id ?? 'new'} {...props} />;
}

function CostModalContent({ cost, onClose, onDone }: { open: boolean; cost: GemoraCost | null; onClose: () => void; onDone: () => void }) {
  const requests = useApi(() => api.list<GemoraOrderRequest>('/api/gemora/order-requests/'), []);
  const suppliers = useApi(() => api.list<GemoraSupplier>('/api/gemora/suppliers/'), []);
  const [form, setForm] = useState({
    cost_category: (cost?.cost_category ?? 'BUSINESS') as GemoraCostCategory,
    is_estimated: cost?.is_estimated ?? false,
    title: cost?.title ?? '',
    amount: cost ? String(cost.amount) : '',
    cost_date: cost?.cost_date ?? todayISO(0),
    order_request: cost?.order_request ? String(cost.order_request) : '',
    supplier: cost?.supplier ? String(cost.supplier) : '',
    reference_number: cost?.reference_number ?? '',
    description: cost?.description ?? ''
  });
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      cost_category: form.cost_category,
      is_estimated: form.is_estimated,
      title: form.title.trim(),
      amount: Number(form.amount).toFixed(2),
      cost_date: form.cost_date,
      order_request: form.order_request ? Number(form.order_request) : null,
      supplier: form.supplier ? Number(form.supplier) : null,
      reference_number: form.reference_number.trim(),
      description: form.description.trim()
    };
    const res = cost
      ? await run(() => api.patch(`/api/gemora/costs/${cost.id}/`, payload), 'Cost entry updated')
      : await run(() => api.post('/api/gemora/costs/', payload), 'Cost entry recorded');
    if (res !== undefined) onDone();
  };

  return (
    <Modal open onClose={onClose} size="lg" title={cost ? `Edit ${cost.cost_number ?? 'cost'}` : 'Add Gemora cost entry'} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="gcst-form" loading={pending}>Save</Button></>}>
      <form id="gcst-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="gcst-cat" required>
          <select id="gcst-cat" className={inputClass} value={form.cost_category} onChange={(e) => setForm((f) => ({ ...f, cost_category: e.target.value as GemoraCostCategory }))}>
            {GEMORA_COST_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Date" htmlFor="gcst-date" required>
          <input id="gcst-date" type="date" required className={inputClass} value={form.cost_date} onChange={(e) => setForm((f) => ({ ...f, cost_date: e.target.value }))} />
        </Field>
        <Field label="Title" htmlFor="gcst-title" required className="sm:col-span-2">
          <input id="gcst-title" required placeholder="Showroom rent / Sewing subcontracting / Thread bulk buy" className={inputClass} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
        </Field>
        <Field label="Amount (Rs.)" htmlFor="gcst-amt" required>
          <input id="gcst-amt" type="number" min={0.01} step="0.01" required className={inputClass} value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
        </Field>
        <Field label="Reference" htmlFor="gcst-ref">
          <input id="gcst-ref" className={inputClass} value={form.reference_number} onChange={(e) => setForm((f) => ({ ...f, reference_number: e.target.value }))} />
        </Field>
        <Field label="Order request (optional)" htmlFor="gcst-ord">
          <select id="gcst-ord" className={inputClass} value={form.order_request} onChange={(e) => setForm((f) => ({ ...f, order_request: e.target.value }))}>
            <option value="">None / Overhead</option>
            {(requests.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.request_number} — {r.shop_name}</option>)}
          </select>
        </Field>
        <Field label="Supplier (optional)" htmlFor="gcst-sup">
          <select id="gcst-sup" className={inputClass} value={form.supplier} onChange={(e) => setForm((f) => ({ ...f, supplier: e.target.value }))}>
            <option value="">None</option>
            {(suppliers.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Description" htmlFor="gcst-desc" className="sm:col-span-2">
          <textarea id="gcst-desc" rows={2} className={inputClass} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </Field>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={form.is_estimated} onChange={(e) => setForm((f) => ({ ...f, is_estimated: e.target.checked }))} className="h-4 w-4 accent-[#9a5a06]" />
          This is an <strong>estimated</strong> cost (unchecked = actual incurred cost)
        </label>
      </form>
    </Modal>
  );
}
