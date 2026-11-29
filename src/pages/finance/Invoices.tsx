import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PercentIcon, PlayIcon, ReceiptIcon } from 'lucide-react';
import { useBrands } from '../../contexts/BrandContext';
import { useAuth } from '../../contexts/AuthContext';
import { canConvertInvoice, invoiceDepositAmount, invoiceDepositPercent } from '../../utils/billing';
import { ConvertInvoiceModal } from '../../components/workflow/ConvertInvoiceModal';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type { Invoice, OrderDetail } from '../../types/api';
import { formatDate, formatMoney, toNumber } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { BrandTag } from '../../components/ui/BrandTag';
import { Tabs } from '../../components/ui/Tabs';
import { GenerateInvoiceModal } from '../../components/workflow/GenerateInvoiceModal';
import { InvoicePrintModal } from '../../components/documents/InvoicePrintModal';
import { RowPrintButton } from '../../components/print/RowPrintButton';
import { ReportExportActions } from '../../components/print/ReportExportActions';
import { SpecialDiscountModal, type SpecialDiscountTarget } from '../../components/billing/SpecialDiscountModal';
import { toast } from 'sonner';
import { invoicesReport } from '../../utils/reports';

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'UNPAID', label: 'Unpaid' },
  { id: 'PARTIALLY_PAID', label: 'Partially paid' },
  { id: 'PAID', label: 'Paid' },
  { id: 'OVERDUE', label: 'Overdue' },
  { id: 'CANCELLED', label: 'Cancelled' }
];

export function InvoicesPage() {
  const navigate = useNavigate();
  const { scope } = useBrands();
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const [status, setStatus] = useState('');
  const [generating, setGenerating] = useState(false);
  const { data, loading, error, reload } = useApi(
    () => api.list<Invoice>('/api/billing/invoices/', { status, brand: scope }),
    [status, scope]
  );
  const [printing, setPrinting] = useState<Invoice | null>(null);
  const [converting, setConverting] = useState<Invoice | null>(null);
  const [discountTarget, setDiscountTarget] = useState<SpecialDiscountTarget | null>(null);
  const { run, pending } = useAction();

  const canConvert = hasRole('ADMIN', 'ACCOUNTS');
  const outstanding = (data ?? []).filter((i) => i.status !== 'CANCELLED').reduce((s, i) => s + toNumber(i.balance_amount), 0);
  const spec = useMemo(
    () => (data ? invoicesReport(data, FILTERS.find((f) => f.id === status)?.label ?? 'All') : null),
    [data, status]
  );

  const openInvoiceDiscount = async (inv: Invoice) => {
    if (!inv.id || !inv.order) return;
    const order = await run(() => api.get<OrderDetail>(`/api/orders/orders/${inv.order}/`));
    if (!order) return;
    if (!order.is_order_completed) {
      toast.error(`Order ${order.order_id} is not completed yet (${order.status}). Special discount unlocks after completion.`);
      return;
    }
    setDiscountTarget({
      type: 'invoice',
      id: inv.id,
      label: inv.invoice_number,
      currentSpecial: inv.special_discount_amount,
      currentReason: inv.special_discount_reason,
      regularDiscount: inv.discount_amount,
      subtotal: inv.subtotal ?? order.subtotal,
      chargesTotal: toNumber(order.artwork_charges) + toNumber(inv.delivery_fee) + toNumber(inv.tax_amount),
      totalAmount: inv.total_amount,
      paidAmount: inv.paid_amount
    });
  };

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Generated from orders with a deposit share. Once the deposit is paid, start the order — the payment and a deposit-only bill are recorded automatically."
        actions={
          <>
            <ReportExportActions spec={spec} brandId={scope} />
            <Button variant="primary" icon={ReceiptIcon} onClick={() => setGenerating(true)}>
              Generate invoice
            </Button>
          </>
        }
      >
        {data && (
          <p className="mt-3 text-sm text-muted">
            Outstanding in this view: <span className="font-semibold text-ink tabular-nums">{formatMoney(outstanding)}</span>
          </p>
        )}
      </PageHeader>
      <Panel flush>
        <div className="px-4 pt-1">
          <Tabs tabs={FILTERS} active={status} onChange={setStatus} />
        </div>
        <DataTable
          rows={data}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(i) => i.invoice_number}
          onRowClick={(i) => i.order && navigate(`/orders/${i.order}`)}
          rowClassName={(i) => (i.status === 'CANCELLED' ? 'opacity-60' : '')}
          emptyTitle="No invoices"
          columns={[
            { key: 'no', header: 'Invoice', render: (i) => <span className="font-mono text-xs font-medium">{i.invoice_number}</span> },
            { key: 'order', header: 'Order', render: (i) => <span className="font-mono text-xs">{i.order_code}</span> },
            { key: 'cust', header: 'Customer', render: (i) => i.customer_company || i.customer_name },
            { key: 'brand', header: 'Brand', render: (i) => <BrandTag name={i.brand_name} /> },
            {
              key: 'date',
              header: 'Issued / due',
              render: (i) => (
                <span className="whitespace-nowrap text-muted">
                  {formatDate(i.invoice_date)} → {formatDate(i.due_date)}
                </span>
              )
            },
            { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
            {
              key: 'deposit',
              header: 'Deposit',
              align: 'right',
              render: (i) => (
                <div className="whitespace-nowrap">
                  <p className="tabular-nums">{formatMoney(invoiceDepositAmount(i))}</p>
                  <p className="text-xs text-muted">{invoiceDepositPercent(i)}% to start</p>
                </div>
              )
            },
            {
              key: 'total',
              header: 'Total',
              align: 'right',
              render: (i) => (
                <div className="whitespace-nowrap">
                  <p className="tabular-nums">{formatMoney(i.total_amount)}</p>
                  {toNumber(i.special_discount_amount) > 0 && (
                    <p className="text-xs text-ok tabular-nums">−{formatMoney(i.special_discount_amount)} special</p>
                  )}
                </div>
              )
            },
            {
              key: 'bal',
              header: 'Balance',
              align: 'right',
              render: (i) => (
                <div className="whitespace-nowrap">
                  <span className={toNumber(i.balance_amount) > 0 && i.status !== 'CANCELLED' ? 'font-medium tabular-nums' : 'text-muted tabular-nums'}>
                    {formatMoney(i.balance_amount)}
                  </span>
                  {toNumber(i.overpaid_amount) > 0 && (
                    <p className="text-xs text-warn tabular-nums">Overpaid {formatMoney(i.overpaid_amount)}</p>
                  )}
                </div>
              )
            },
            {
              key: 'print',
              header: '',
              align: 'right',
              render: (i) => (
                <div className="flex items-center justify-end gap-1">
                  {canConvert && canConvertInvoice(i) && (
                    <Button
                      size="sm"
                      icon={PlayIcon}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConverting(i);
                      }}
                    >
                      Deposit paid
                    </Button>
                  )}
                  {isAdmin && i.id && i.order && i.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={PercentIcon}
                      loading={pending}
                      title="Grant post-completion special discount"
                      onClick={(e) => {
                        e.stopPropagation();
                        openInvoiceDiscount(i);
                      }}
                    />
                  )}
                  <RowPrintButton label={`Print ${i.invoice_number}`} onClick={() => setPrinting(i)} />
                </div>
              )
            }
          ]}
        />
      </Panel>
      <InvoicePrintModal invoice={printing} onClose={() => setPrinting(null)} />
      <ConvertInvoiceModal
        invoice={converting}
        onClose={() => setConverting(null)}
        onDone={() => {
          const orderId = converting?.order;
          setConverting(null);
          if (orderId) navigate(`/orders/${orderId}`);
          else reload();
        }}
      />
      <GenerateInvoiceModal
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
    </div>
  );
}
