import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileTextIcon, PercentIcon, PrinterIcon, SearchIcon } from 'lucide-react';
import { useBrands } from '../../contexts/BrandContext';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { Bill, OrderDetail } from '../../types/api';
import { formatDate, formatMoney, toNumber } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { BrandTag } from '../../components/ui/BrandTag';
import { Tabs } from '../../components/ui/Tabs';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { BillPrintModal } from '../../components/documents/BillPrintModal';
import { GenerateBillModal } from '../../components/workflow/GenerateBillModal';
import { SpecialDiscountModal, type SpecialDiscountTarget } from '../../components/billing/SpecialDiscountModal';
import { toast } from 'sonner';
import { inputClass } from '../../utils/styles';

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'ISSUED', label: 'Issued' },
  { id: 'CANCELLED', label: 'Cancelled' }
];

export function BillsPage() {
  const navigate = useNavigate();
  const { scope } = useBrands();
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const canManage = hasRole('ADMIN', 'ACCOUNTS');

  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim());

  const [generating, setGenerating] = useState(false);
  const [printing, setPrinting] = useState<Bill | null>(null);
  const [cancelling, setCancelling] = useState<Bill | null>(null);
  const [discountTarget, setDiscountTarget] = useState<SpecialDiscountTarget | null>(null);
  const { run, pending } = useAction();

  const { data, loading, error, reload } = useApi(
    () => api.list<Bill>('/api/billing/bills/', { status, brand: scope, search: debounced }),
    [status, scope, debounced]
  );

  const openBillDiscount = async (bill: Bill) => {
    if (!bill.order) return;
    const order = await run(() => api.get<OrderDetail>(`/api/orders/orders/${bill.order}/`));
    if (!order) return;
    if (!order.is_order_completed) {
      toast.error(`Order ${order.order_id} is not completed yet (${order.status}). Special discount unlocks after completion.`);
      return;
    }
    setDiscountTarget({
      type: 'bill',
      id: bill.id,
      label: bill.bill_number,
      currentSpecial: bill.special_discount_amount,
      currentReason: bill.special_discount_reason,
      regularDiscount: bill.discount_amount,
      subtotal: bill.subtotal ?? order.subtotal,
      chargesTotal: toNumber(bill.artwork_charges) + toNumber(bill.delivery_charges) + toNumber(bill.tax_amount),
      totalAmount: bill.total_order_amount ?? bill.amount,
      paidAmount: bill.paid_amount
    });
  };

  const cancelBill = async (reason: string) => {
    if (!cancelling) return;
    const res = await run(
      () => api.post(`/api/billing/bills/${cancelling.id}/cancel/`, { reason }),
      'Bill marked as cancelled'
    );
    if (res !== undefined) {
      setCancelling(null);
      reload();
    }
  };

  return (
    <div>
      <PageHeader
        title="Bills"
        description="Official commercial and deposit bills synced with order item adjustments, post-production count updates, and special discounts."
        actions={
          canManage ? (
            <Button variant="primary" icon={FileTextIcon} onClick={() => setGenerating(true)}>
              Generate bill
            </Button>
          ) : undefined
        }
      />

      <Panel flush>
        <div className="flex flex-col gap-3 border-b border-line px-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <Tabs tabs={FILTERS} active={status} onChange={setStatus} />
          <div className="relative mb-2 sm:mb-0 sm:w-72">
            <SearchIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-faint" />
            <input
              aria-label="Search bills"
              className={`${inputClass} pl-9`}
              placeholder="Bill #, Order #, Invoice #, Customer…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <DataTable
          rows={data}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(b) => b.bill_number}
          onRowClick={(b) => b.order && navigate(`/orders/${b.order}`)}
          rowClassName={(b) => (b.status === 'CANCELLED' ? 'opacity-60' : '')}
          emptyTitle="No bills found"
          columns={[
            {
              key: 'no',
              header: 'Bill #',
              render: (b) => (
                <div>
                  <span className="font-mono text-xs font-medium">{b.bill_number}</span>
                  {b.is_deposit_only ? (
                    <p className="text-[11px] text-warn">Deposit {toNumber(b.deposit_percentage)}%</p>
                  ) : (
                    <p className="text-[11px] text-muted">Full bill</p>
                  )}
                </div>
              )
            },
            { key: 'order', header: 'Order', render: (b) => <span className="font-mono text-xs">{b.order_code ?? '—'}</span> },
            { key: 'cust', header: 'Customer', render: (b) => b.customer_company || b.customer_name || '—' },
            { key: 'brand', header: 'Brand', render: (b) => (b.brand_name ? <BrandTag name={b.brand_name} /> : '—') },
            { key: 'date', header: 'Date', render: (b) => formatDate(b.bill_date) },
            {
              key: 'adj',
              header: 'Adjustments',
              render: (b) => {
                const s = b.item_adjustments_summary;
                if (!s?.has_adjustments) return <span className="text-xs text-faint">None</span>;
                const added = (s.added_later_items_quantity ?? 0) + (s.added_to_existing_quantity ?? 0);
                const removed = (s.removed_later_items_quantity ?? 0) + (s.removed_from_existing_quantity ?? 0);
                return (
                  <div className="text-xs tabular-nums">
                    <span className="font-medium text-warn">
                      {added > 0 ? `+${added}` : ''}
                      {added > 0 && removed > 0 ? ' / ' : ''}
                      {removed > 0 ? `−${removed}` : ''} pcs
                    </span>
                    {s.adjustments_after_production_count > 0 && (
                      <p className="text-[11px] text-muted">{s.adjustments_after_production_count} post-prod</p>
                    )}
                  </div>
                );
              }
            },
            {
              key: 'status',
              header: 'Status',
              render: (b) => <StatusBadge status={b.status ?? 'ISSUED'} />
            },
            {
              key: 'amt',
              header: 'Billed / Total',
              align: 'right',
              render: (b) => (
                <div className="whitespace-nowrap">
                  <p className="font-medium tabular-nums">{formatMoney(b.amount)}</p>
                  {b.total_order_amount && (
                    <p className="text-xs text-muted tabular-nums">of {formatMoney(b.total_order_amount)}</p>
                  )}
                  {toNumber(b.special_discount_amount) > 0 && (
                    <p className="text-xs text-ok tabular-nums">−{formatMoney(b.special_discount_amount)} special</p>
                  )}
                </div>
              )
            },
            {
              key: 'bal',
              header: 'Balance',
              align: 'right',
              render: (b) => (
                <div className="whitespace-nowrap">
                  <span className={toNumber(b.balance_remaining) > 0 && b.status !== 'CANCELLED' ? 'font-medium tabular-nums' : 'text-muted tabular-nums'}>
                    {formatMoney(b.balance_remaining ?? 0)}
                  </span>
                  {toNumber(b.overpaid_amount) > 0 && (
                    <p className="text-xs text-warn tabular-nums">Overpaid {formatMoney(b.overpaid_amount)}</p>
                  )}
                </div>
              )
            },
            {
              key: 'actions',
              header: '',
              align: 'right',
              render: (b) => (
                <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  {isAdmin && b.order && b.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={PercentIcon}
                      loading={pending}
                      title="Grant post-completion special discount"
                      onClick={() => openBillDiscount(b)}
                    />
                  )}
                  <Button size="sm" variant="ghost" icon={PrinterIcon} onClick={() => setPrinting(b)}>
                    View
                  </Button>
                  {isAdmin && b.status !== 'CANCELLED' && (
                    <Button size="sm" variant="ghost" onClick={() => setCancelling(b)}>
                      Cancel
                    </Button>
                  )}
                </div>
              )
            }
          ]}
        />
      </Panel>

      <BillPrintModal bill={printing} onClose={() => setPrinting(null)} />
      <GenerateBillModal
        open={generating}
        onClose={() => setGenerating(false)}
        onDone={() => {
          setGenerating(false);
          reload();
        }}
      />
      <SpecialDiscountModal
        target={discountTarget}
        onClose={() => setDiscountTarget(null)}
        onDone={() => {
          setDiscountTarget(null);
          reload();
        }}
      />
      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        onConfirm={cancelBill}
        pending={pending}
        danger
        title={`Cancel ${cancelling?.bill_number ?? 'bill'}?`}
        message="The bill is marked Cancelled and kept for audit records."
        confirmLabel="Mark cancelled"
        reasonLabel="Reason"
      />
    </div>
  );
}
