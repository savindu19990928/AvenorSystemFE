import React, { useState } from 'react';
import { CalendarClockIcon, ShieldCheckIcon } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { GemoraCheque } from '../../types/gemora';
import { GEMORA_CHEQUE_STATUSES } from '../../data/gemoraWorkflow';
import { formatDate, formatMoney, humanize } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { SearchInput } from '../../components/ui/SearchInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { GemoraConfirmPaymentModal } from '../../components/gemora/GemoraConfirmPaymentModal';
import { cx, inputClass } from '../../utils/styles';

export function GemoraChequesPage() {
  const [direction, setDirection] = useState('');
  const [status, setStatus] = useState('');
  const [postDatedOnly, setPostDatedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [clearTarget, setClearTarget] = useState<GemoraCheque | null>(null);
  const [bounceTarget, setBounceTarget] = useState<GemoraCheque | null>(null);
  const [bounceReason, setBounceReason] = useState('');
  const q = useDebounce(search.trim());
  const { run, pending } = useAction();

  const upcoming = useApi(() => api.list<GemoraCheque>('/api/gemora/cheques/upcoming/', { days: 7 }), []);
  const cheques = useApi(
    () =>
      api.list<GemoraCheque>('/api/gemora/cheques/', {
        direction: direction || undefined,
        status: status || undefined,
        is_post_dated: postDatedOnly ? true : undefined,
        search: q
      }),
    [direction, status, postDatedOnly, q]
  );

  const deposit = async (id: number) => {
    const res = await run(() => api.post(`/api/gemora/cheques/${id}/deposit/`), 'Cheque marked deposited');
    if (res !== undefined) {
      cheques.reload();
      upcoming.reload();
    }
  };

  const bounce = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bounceTarget) return;
    const res = await run(
      () => api.post(`/api/gemora/cheques/${bounceTarget.id}/mark-bounced/`, { reason: bounceReason.trim() }),
      'Cheque & linked payment marked BOUNCED'
    );
    if (res !== undefined) {
      setBounceTarget(null);
      setBounceReason('');
      cheques.reload();
      upcoming.reload();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cheque management"
        description="Track incoming and outgoing cheques, future-dated available dates (post-dated holding), deposits, clearance (money on account), and bounces."
      />

      {upcoming.data && upcoming.data.length > 0 && (
        <Panel title="Maturing / due cheques (next 7 days)" flush>
          <ul className="divide-y divide-line">
            {upcoming.data.slice(0, 6).map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <CalendarClockIcon className="h-4 w-4 text-warn" />
                  <StatusBadge status={c.direction} />
                  <span className="font-mono text-xs font-medium">#{c.cheque_number}</span>
                  <span className="text-muted">{c.bank_name} · {c.shop_name || c.supplier_name || ''}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted">Available: <strong>{formatDate(c.available_date)}</strong></span>
                  <span className="font-semibold tabular-nums">{formatMoney(c.amount)}</span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel flush>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search cheque #, bank, shop, supplier…" className="min-w-[200px] flex-1" />
          <select aria-label="Direction" className={cx(inputClass, 'sm:w-36')} value={direction} onChange={(e) => setDirection(e.target.value)}>
            <option value="">All directions</option>
            <option value="INCOMING">Incoming</option>
            <option value="OUTGOING">Outgoing</option>
          </select>
          <select aria-label="Status" className={cx(inputClass, 'sm:w-52')} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {GEMORA_CHEQUE_STATUSES.map((s) => (
              <option key={s} value={s}>{humanize(s)}</option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-xs font-medium text-ink">
            <input type="checkbox" checked={postDatedOnly} onChange={(e) => setPostDatedOnly(e.target.checked)} className="h-4 w-4 accent-[#9a5a06]" />
            Post-dated only
          </label>
        </div>

        <DataTable
          rows={cheques.data}
          loading={cheques.loading}
          error={cheques.error}
          onRetry={cheques.reload}
          getRowKey={(c) => c.id}
          emptyTitle="No cheques found"
          columns={[
            {
              key: 'num',
              header: 'Cheque / Bank',
              render: (c) => (
                <div>
                  <p className="font-mono text-xs font-semibold text-ink">#{c.cheque_number}</p>
                  <p className="text-xs text-muted">{c.bank_name}{c.branch_name ? ` (${c.branch_name})` : ''}</p>
                </div>
              )
            },
            { key: 'dir', header: 'Direction', render: (c) => <StatusBadge status={c.direction} /> },
            { key: 'party', header: 'Shop / Supplier', render: (c) => c.shop_name || c.supplier_name || '—' },
            {
              key: 'dates',
              header: 'Available date',
              render: (c) => (
                <div>
                  <p className="font-medium">{formatDate(c.available_date)}</p>
                  {c.is_post_dated && <span className="text-[10px] font-medium text-warn">Future-dated</span>}
                </div>
              )
            },
            { key: 'amt', header: 'Amount', align: 'right', render: (c) => <span className="font-semibold tabular-nums">{formatMoney(c.amount)}</span> },
            { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            {
              key: 'act',
              header: '',
              align: 'right',
              render: (c) => {
                const open = !['CLEARED', 'BOUNCED', 'CANCELLED'].includes(c.status);
                if (!open) return null;
                return (
                  <div className="flex justify-end gap-1">
                    {(c.status === 'RECEIVED_OR_ISSUED' || c.status === 'POST_DATED_HOLDING') && (
                      <Button size="sm" variant="ghost" loading={pending} onClick={() => deposit(c.id)}>
                        Deposit
                      </Button>
                    )}
                    <Button size="sm" variant="primary" icon={ShieldCheckIcon} onClick={() => setClearTarget(c)}>
                      Clear
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setBounceTarget(c)}>
                      Bounce
                    </Button>
                  </div>
                );
              }
            }
          ]}
        />
      </Panel>

      <GemoraConfirmPaymentModal
        open={clearTarget !== null}
        title={`Mark cheque #${clearTarget?.cheque_number ?? ''} cleared`}
        amount={clearTarget?.amount}
        endpoint={clearTarget ? `/api/gemora/cheques/${clearTarget.id}/mark-cleared/` : null}
        successMessage="Cheque cleared & linked payment confirmed"
        onClose={() => setClearTarget(null)}
        onDone={() => {
          setClearTarget(null);
          cheques.reload();
          upcoming.reload();
        }}
      />

      <Modal open={bounceTarget !== null} onClose={() => setBounceTarget(null)} title={`Mark cheque #${bounceTarget?.cheque_number ?? ''} bounced`} footer={<><Button onClick={() => setBounceTarget(null)}>Cancel</Button><Button variant="danger" type="submit" form="gchq-b" loading={pending}>Mark bounced</Button></>}>
        <form id="gchq-b" onSubmit={bounce}>
          <Field label="Reason" htmlFor="gchq-br" required>
            <textarea id="gchq-br" required rows={2} className={inputClass} placeholder="Insufficient funds" value={bounceReason} onChange={(e) => setBounceReason(e.target.value)} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
