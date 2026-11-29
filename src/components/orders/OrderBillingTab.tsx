import React, { useState } from 'react';
import {
  BanknoteIcon,
  CheckCheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CoinsIcon,
  FileTextIcon,
  PercentIcon,
  PlayIcon,
  PrinterIcon,
  ReceiptIcon,
  WalletIcon
} from 'lucide-react';
import type { Bill, Invoice, OrderDetail, Payment } from '../../types/api';
import { canConvertInvoice, invoiceDepositAmount, invoiceDepositPercent, type AutoPaymentMode } from '../../utils/billing';
import { ORDER_PIPELINE } from '../../data/workflow';
import { api } from '../../utils/api';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate, formatMoney, humanize, toNumber } from '../../utils/format';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { StateMessage } from '../ui/StateMessage';
import { AutoPaymentModal } from '../workflow/AutoPaymentModal';
import { ConvertInvoiceModal } from '../workflow/ConvertInvoiceModal';
import { PaymentFormModal } from '../workflow/PaymentFormModal';
import { GenerateInvoiceModal } from '../workflow/GenerateInvoiceModal';
import { GenerateBillModal } from '../workflow/GenerateBillModal';
import { ExpenseFormModal } from '../workflow/ExpenseFormModal';
import { InvoicePrintModal } from '../documents/InvoicePrintModal';
import { BillPrintModal } from '../documents/BillPrintModal';
import { ReceiptPrintModal } from '../documents/ReceiptPrintModal';
import { SpecialDiscountModal, type SpecialDiscountTarget } from '../billing/SpecialDiscountModal';
import { ItemAdjustmentsLedger } from './ItemAdjustmentsLedger';

function ExpandedBillBreakdown({ bill }: { bill: Bill }) {
  const { data, loading, error, reload } = useApi(
    () => (bill.id ? api.get<Bill>(`/api/billing/bills/${bill.id}/`) : Promise.resolve(bill)),
    [bill.id, bill.amount, bill.special_discount_amount, bill.balance_remaining]
  );

  if (loading && !data) return <div className="p-4"><StateMessage kind="loading" title="Fetching bill breakdown…" /></div>;
  if (error) return <div className="p-4"><StateMessage kind="error" message={error} onRetry={reload} /></div>;

  const b = data ?? bill;
  const specDisc = toNumber(b.special_discount_amount);
  const regDisc = toNumber(b.discount_amount);
  const overpaid = toNumber(b.overpaid_amount);

  return (
    <div className="space-y-4 border-t border-line bg-canvas/50 p-4">
      <div className="grid gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded bg-surface p-2.5 border border-line">
          <p className="text-muted">Subtotal</p>
          <p className="mt-0.5 font-semibold tabular-nums">{formatMoney(b.subtotal ?? b.total_order_amount ?? b.amount)}</p>
        </div>
        <div className="rounded bg-surface p-2.5 border border-line">
          <p className="text-muted">Regular discount</p>
          <p className="mt-0.5 font-medium tabular-nums">−{formatMoney(regDisc)}</p>
        </div>
        <div className="rounded bg-surface p-2.5 border border-line">
          <p className="text-muted">Special discount</p>
          <p className={`mt-0.5 font-semibold tabular-nums ${specDisc > 0 ? 'text-ok' : 'text-muted'}`}>
            −{formatMoney(specDisc)}
          </p>
        </div>
        <div className="rounded bg-surface p-2.5 border border-line">
          <p className="text-muted">Order total</p>
          <p className="mt-0.5 font-semibold tabular-nums">{formatMoney(b.total_order_amount ?? b.amount)}</p>
        </div>
        <div className="rounded bg-surface p-2.5 border border-line">
          <p className="text-muted">Paid to date</p>
          <p className="mt-0.5 font-medium tabular-nums">{formatMoney(b.paid_amount ?? 0)}</p>
        </div>
        <div className="rounded bg-surface p-2.5 border border-line">
          <p className="text-muted">{overpaid > 0 ? 'Overpaid credit' : 'Balance remaining'}</p>
          <p className={`mt-0.5 font-semibold tabular-nums ${overpaid > 0 ? 'text-warn' : toNumber(b.balance_remaining) > 0 ? 'text-danger' : 'text-ok'}`}>
            {formatMoney(overpaid > 0 ? overpaid : b.balance_remaining ?? 0)}
          </p>
        </div>
      </div>

      {b.special_discount_reason && (
        <p className="text-xs text-muted">
          <span className="font-medium text-ink">Special discount reason:</span> {b.special_discount_reason}
        </p>
      )}

      {b.items && b.items.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full text-xs">
            <thead className="border-b border-line bg-canvas/70 text-faint">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Billed item</th>
                <th className="px-3 py-2 text-left font-medium">Variant</th>
                <th className="px-3 py-2 text-right font-medium">Qty</th>
                <th className="px-3 py-2 text-right font-medium">Unit</th>
                <th className="px-3 py-2 text-right font-medium">Line total</th>
              </tr>
            </thead>
            <tbody>
              {b.items.map((item, idx) => (
                <tr key={item.id ?? idx} className="border-b border-line/60 last:border-0">
                  <td className="px-3 py-2 font-medium text-ink">{item.product_name}</td>
                  <td className="px-3 py-2 text-muted">
                    {[item.colours?.join(', ') || item.colour, item.sizes?.join(', ') || item.size, item.fabric_gsm, item.printing_method]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{item.quantity}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(item.unit_price)}</td>
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{formatMoney(item.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {b.item_adjustments_summary?.has_adjustments ? (
        <ItemAdjustmentsLedger
          title="Bill adjustment ledger (fetched from bill)"
          summary={b.item_adjustments_summary}
          addedItems={b.added_items}
          removedItems={b.removed_items}
          addedToExisting={b.added_to_existing_items}
          removedFromExisting={b.removed_from_existing_items}
          adjustments={b.item_adjustments}
        />
      ) : (
        <p className="text-xs text-muted">No post-creation item adjustments on this bill.</p>
      )}
    </div>
  );
}

export function OrderBillingTab({ order, onChanged }: { order: OrderDetail; onChanged: () => void }) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const canAct = hasRole('ADMIN', 'ACCOUNTS');
  const canReadBilling = hasRole('ADMIN', 'ACCOUNTS', 'SALES');

  const [paying, setPaying] = useState(false);
  const [invoicing, setInvoicing] = useState(false);
  const [billing, setBilling] = useState(false);
  const [expensing, setExpensing] = useState(false);
  const [cancellingInvoice, setCancellingInvoice] = useState<Invoice | null>(null);
  const [cancellingBill, setCancellingBill] = useState<Bill | null>(null);
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);
  const [printBill, setPrintBill] = useState<Bill | null>(null);
  const [expandedBillId, setExpandedBillId] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [autoMode, setAutoMode] = useState<AutoPaymentMode | null>(null);
  const [converting, setConverting] = useState<Invoice | null>(null);
  const [discountTarget, setDiscountTarget] = useState<SpecialDiscountTarget | null>(null);
  const { run, pending } = useAction();

  const invoiceList = useApi(
    () =>
      canReadBilling
        ? api
            .list<Invoice>('/api/billing/invoices/', { order: order.id })
            .then((l) => l.filter((i) => i.order === order.id || i.order_code === order.order_id))
        : Promise.resolve([] as Invoice[]),
    [order.id, canReadBilling]
  );

  const billList = useApi(
    () =>
      canReadBilling
        ? api
            .list<Bill>('/api/billing/bills/', { order: order.id })
            .then((l) => l.filter((b) => b.order === order.id || b.order_code === order.order_id))
        : Promise.resolve([] as Bill[]),
    [order.id, canReadBilling]
  );

  const bills = billList.data ?? [];
  const invoices = invoiceList.data?.length ? invoiceList.data : order.invoices ?? [];
  const payments = order.payments ?? [];
  const profit = order.profit_summary;
  const depositPaid = payments.filter((p) => p.payment_type === 'DEPOSIT').reduce((s, p) => s + toNumber(p.amount), 0);

  const refresh = () => {
    invoiceList.reload();
    billList.reload();
    onChanged();
  };

  const cancelInvoice = async (reason: string) => {
    if (!cancellingInvoice?.id) return;
    const res = await run(
      () => api.post(`/api/billing/invoices/${cancellingInvoice.id}/cancel/`, { reason }),
      'Invoice marked as cancelled'
    );
    if (res !== undefined) {
      setCancellingInvoice(null);
      refresh();
    }
  };

  const cancelBill = async (reason: string) => {
    if (!cancellingBill?.id) return;
    const res = await run(
      () => api.post(`/api/billing/bills/${cancellingBill.id}/cancel/`, { reason }),
      'Bill marked as cancelled'
    );
    if (res !== undefined) {
      setCancellingBill(null);
      refresh();
    }
  };

  const ref = {
    id: order.id,
    order_id: order.order_id,
    balance_amount: order.balance_amount,
    total_amount: order.total_amount,
    deposit_required: order.deposit_required
  };

  const stage = ORDER_PIPELINE.indexOf(order.status);
  const closed = order.status === 'CANCELLED' || order.status === 'ORDER_CLOSED';
  const canDeposit = hasRole('ADMIN', 'SALES', 'ACCOUNTS') && !closed && stage >= 0 && stage < ORDER_PIPELINE.indexOf('DEPOSIT_RECEIVED');
  const canComplete = canAct && !closed && !canDeposit && order.status !== 'PAYMENT_COMPLETED' && toNumber(order.balance_amount) > 0;
  const canSpecialDiscount = isAdmin && !!order.is_order_completed && order.status !== 'CANCELLED';

  const openOrderDiscount = () => {
    setDiscountTarget({
      type: 'order',
      id: order.id,
      label: order.order_id,
      currentSpecial: order.special_discount_amount,
      currentReason: order.special_discount_reason,
      regularDiscount: order.discount_amount,
      subtotal: order.subtotal,
      chargesTotal: toNumber(order.artwork_charges) + toNumber(order.delivery_charges) + toNumber(order.tax_amount),
      totalAmount: order.total_amount,
      paidAmount: order.paid_amount
    });
  };

  return (
    <div className="space-y-6 p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-canvas p-4">
          <p className="text-xs text-muted">Deposit</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {formatMoney(depositPaid)}{' '}
            <span className="text-sm font-normal text-muted">of {formatMoney(order.deposit_required)}</span>
          </p>
        </div>
        <div className="rounded-lg bg-canvas p-4">
          <p className="text-xs text-muted">Paid to date</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{formatMoney(order.paid_amount)}</p>
        </div>
        <div className="rounded-lg bg-canvas p-4">
          <p className="text-xs text-muted">{toNumber(order.overpaid_amount) > 0 ? 'Overpaid credit' : 'Balance due'}</p>
          {toNumber(order.overpaid_amount) > 0 ? (
            <p className="mt-1 text-lg font-semibold tabular-nums text-warn">
              {formatMoney(order.overpaid_amount)}{' '}
              <span className="text-xs font-normal text-ok">(Balance Rs. 0.00)</span>
            </p>
          ) : (
            <p className={`mt-1 text-lg font-semibold tabular-nums ${toNumber(order.balance_amount) > 0 ? 'text-danger' : 'text-ok'}`}>
              {formatMoney(order.balance_amount)}
            </p>
          )}
        </div>
      </div>

      {toNumber(order.special_discount_amount) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ok/30 bg-ok-soft px-4 py-2.5 text-sm">
          <div>
            <span className="font-medium text-ok">
              Special post-completion discount: −{formatMoney(order.special_discount_amount)}
            </span>
            {order.special_discount_reason && (
              <span className="ml-2 text-xs text-muted">({order.special_discount_reason})</span>
            )}
          </div>
          {canSpecialDiscount && (
            <Button size="sm" icon={PercentIcon} onClick={openOrderDiscount}>
              Add another special discount
            </Button>
          )}
        </div>
      )}

      {(canAct || canDeposit || canSpecialDiscount) && (
        <div className="flex flex-wrap gap-2">
          {canDeposit && (
            <Button variant="primary" icon={BanknoteIcon} onClick={() => setAutoMode('deposit')}>
              Record deposit
            </Button>
          )}
          {canComplete && (
            <Button variant="primary" icon={CheckCheckIcon} onClick={() => setAutoMode('complete')}>
              Mark payment completed
            </Button>
          )}
          {canAct && (
            <>
              <Button variant={canDeposit || canComplete ? undefined : 'primary'} icon={WalletIcon} onClick={() => setPaying(true)}>
                {canDeposit || canComplete ? 'Part payment' : 'Record payment'}
              </Button>
              <Button icon={ReceiptIcon} onClick={() => setInvoicing(true)}>
                Generate invoice
              </Button>
              {order.status !== 'CANCELLED' && (
                <Button icon={FileTextIcon} onClick={() => setBilling(true)}>
                  Generate bill
                </Button>
              )}
              <Button icon={CoinsIcon} onClick={() => setExpensing(true)}>
                Add expense
              </Button>
            </>
          )}
          {canSpecialDiscount && toNumber(order.special_discount_amount) === 0 && (
            <Button icon={PercentIcon} onClick={openOrderDiscount}>
              Special discount
            </Button>
          )}
        </div>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold">Invoices</h3>
        {invoices.length === 0 ? (
          <p className="text-sm text-muted">No invoice generated yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {invoices.map((i) => (
              <li key={i.invoice_number} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="font-mono text-xs font-medium">{i.invoice_number}</span>
                <StatusBadge status={i.status} />
                <span className="text-muted">{i.due_date ? `Due ${formatDate(i.due_date)}` : ''}</span>
                <span className="text-xs text-muted">
                  {invoiceDepositPercent(i)}% deposit · {formatMoney(invoiceDepositAmount(i))}
                </span>
                {toNumber(i.special_discount_amount) > 0 && (
                  <span className="rounded bg-ok-soft px-1.5 py-0.5 text-xs font-medium text-ok tabular-nums">
                    −{formatMoney(i.special_discount_amount)} special
                  </span>
                )}
                {toNumber(i.overpaid_amount) > 0 && (
                  <span className="rounded bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn tabular-nums">
                    Overpaid {formatMoney(i.overpaid_amount)}
                  </span>
                )}
                <span className="ml-auto tabular-nums">
                  {formatMoney(i.total_amount)} <span className="text-muted">· bal {formatMoney(i.balance_amount)}</span>
                </span>
                {canAct && canConvertInvoice(i) && (
                  <Button size="sm" variant="primary" icon={PlayIcon} onClick={() => setConverting(i)}>
                    Deposit paid
                  </Button>
                )}
                {canSpecialDiscount && i.id && i.status !== 'CANCELLED' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={PercentIcon}
                    onClick={() =>
                      setDiscountTarget({
                        type: 'invoice',
                        id: i.id!,
                        label: i.invoice_number,
                        currentSpecial: i.special_discount_amount,
                        currentReason: i.special_discount_reason,
                        regularDiscount: i.discount_amount,
                        subtotal: i.subtotal,
                        chargesTotal: toNumber(order.artwork_charges) + toNumber(i.delivery_fee) + toNumber(i.tax_amount),
                        totalAmount: i.total_amount,
                        paidAmount: i.paid_amount
                      })
                    }
                  >
                    Special discount
                  </Button>
                )}
                <Button size="sm" variant="ghost" icon={PrinterIcon} onClick={() => setPrintInvoice(i)}>
                  Print
                </Button>
                {canAct && i.id && i.status !== 'CANCELLED' && (
                  <Button size="sm" variant="ghost" onClick={() => setCancellingInvoice(i)}>
                    Cancel
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Bills</h3>
          {canAct && order.status !== 'CANCELLED' && bills.length === 0 && (
            <Button size="sm" icon={FileTextIcon} onClick={() => setBilling(true)}>
              Generate bill
            </Button>
          )}
        </div>
        {bills.length === 0 ? (
          <p className="text-sm text-muted">
            No bill generated yet. Bills include full line items, post-creation item adjustments, and discounts.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {bills.map((b) => {
              const adjSum = b.item_adjustments_summary;
              const isExpanded = expandedBillId === b.id;
              const addedQty = (adjSum?.added_later_items_quantity ?? 0) + (adjSum?.added_to_existing_quantity ?? 0);
              const removedQty = (adjSum?.removed_later_items_quantity ?? 0) + (adjSum?.removed_from_existing_quantity ?? 0);

              return (
                <li key={b.bill_number} className={b.status === 'CANCELLED' ? 'opacity-65' : ''}>
                  <div className="flex flex-wrap items-center gap-2.5 px-4 py-3 text-sm">
                    <span className="font-mono text-xs font-medium">{b.bill_number}</span>
                    {b.status && <StatusBadge status={b.status} />}
                    {b.is_deposit_only ? (
                      <span className="rounded bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn">
                        Deposit only{b.deposit_percentage ? ` · ${toNumber(b.deposit_percentage)}%` : ''}
                      </span>
                    ) : (
                      <span className="rounded bg-canvas px-1.5 py-0.5 text-xs text-muted">Full bill</span>
                    )}
                    {b.bill_date && <span className="text-muted">{formatDate(b.bill_date)}</span>}
                    {adjSum?.has_adjustments && (
                      <span className="rounded bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn tabular-nums">
                        Adj: {addedQty > 0 ? `+${addedQty}` : ''}{addedQty > 0 && removedQty > 0 ? ' / ' : ''}{removedQty > 0 ? `−${removedQty}` : ''} pcs
                        {adjSum.adjustments_after_production_count > 0 ? ` · ${adjSum.adjustments_after_production_count} post-prod` : ''}
                      </span>
                    )}
                    {toNumber(b.special_discount_amount) > 0 && (
                      <span className="rounded bg-ok-soft px-1.5 py-0.5 text-xs font-medium text-ok tabular-nums">
                        −{formatMoney(b.special_discount_amount)} special
                      </span>
                    )}
                    {toNumber(b.overpaid_amount) > 0 && (
                      <span className="rounded bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn tabular-nums">
                        Overpaid {formatMoney(b.overpaid_amount)}
                      </span>
                    )}

                    <span className="ml-auto text-right">
                      <span className="font-medium tabular-nums">{formatMoney(b.amount)}</span>
                      {b.total_order_amount && (
                        <span className="block text-xs text-muted tabular-nums">
                          order {formatMoney(b.total_order_amount)} · {formatMoney(b.balance_remaining)} due
                        </span>
                      )}
                    </span>

                    <div className="flex flex-wrap items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={isExpanded ? ChevronUpIcon : ChevronDownIcon}
                        onClick={() => setExpandedBillId(isExpanded ? null : b.id)}
                      >
                        {isExpanded ? 'Hide ledger' : 'Ledger'}
                      </Button>
                      <Button size="sm" variant="ghost" icon={PrinterIcon} onClick={() => setPrintBill(b)}>
                        View / Print
                      </Button>
                      {canSpecialDiscount && b.status !== 'CANCELLED' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={PercentIcon}
                          onClick={() =>
                            setDiscountTarget({
                              type: 'bill',
                              id: b.id,
                              label: b.bill_number,
                              currentSpecial: b.special_discount_amount,
                              currentReason: b.special_discount_reason,
                              regularDiscount: b.discount_amount,
                              subtotal: b.subtotal,
                              chargesTotal: toNumber(b.artwork_charges) + toNumber(b.delivery_charges) + toNumber(b.tax_amount),
                              totalAmount: b.total_order_amount ?? b.amount,
                              paidAmount: b.paid_amount
                            })
                          }
                        >
                          Special discount
                        </Button>
                      )}
                      {isAdmin && b.status !== 'CANCELLED' && (
                        <Button size="sm" variant="ghost" onClick={() => setCancellingBill(b)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                  {isExpanded && <ExpandedBillBreakdown bill={b} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Payments</h3>
        {payments.length === 0 ? (
          <p className="text-sm text-muted">No payments recorded.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {payments.map((p) => (
              <li key={p.payment_id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="font-mono text-xs">{p.payment_id}</span>
                <span className="rounded bg-canvas px-1.5 py-0.5 text-xs text-muted">
                  {p.payment_type_display ?? humanize(p.payment_type)}
                </span>
                <span className="text-muted">{p.payment_method_display ?? humanize(p.payment_method)}</span>
                <span className="ml-auto font-medium tabular-nums">{formatMoney(p.amount)}</span>
                <Button size="sm" variant="ghost" icon={PrinterIcon} onClick={() => setReceipt(p)}>
                  Receipt
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {profit && hasRole('ADMIN', 'ACCOUNTS') && (
        <section className="rounded-lg border border-line p-4">
          <h3 className="text-sm font-semibold">Profit</h3>
          <p className="mt-0.5 text-xs text-muted">
            Revenue − t-shirt, printing, labour, packaging, delivery and other costs ({profit.expense_count} expenses)
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-2 text-sm">
            <div>
              <p className="text-xs text-muted">Revenue</p>
              <p className="tabular-nums">{formatMoney(profit.revenue)}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Expenses</p>
              <p className="tabular-nums">−{formatMoney(profit.total_expenses)}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Estimated profit</p>
              <p className="text-lg font-semibold tabular-nums text-ok">{formatMoney(profit.estimated_profit)}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Margin</p>
              <p className="font-medium tabular-nums">{profit.profit_margin_percent}%</p>
            </div>
          </div>
        </section>
      )}

      <PaymentFormModal
        open={paying}
        order={ref}
        defaultType={depositPaid < toNumber(order.deposit_required) ? 'DEPOSIT' : 'BALANCE'}
        onClose={() => setPaying(false)}
        onDone={() => {
          setPaying(false);
          refresh();
        }}
      />
      <AutoPaymentModal
        mode={autoMode}
        order={ref}
        onClose={() => setAutoMode(null)}
        onDone={() => {
          setAutoMode(null);
          refresh();
        }}
      />
      <GenerateInvoiceModal
        open={invoicing}
        order={ref}
        onClose={() => setInvoicing(false)}
        onDone={() => {
          setInvoicing(false);
          refresh();
        }}
      />
      <GenerateBillModal
        open={billing}
        order={order}
        invoices={invoices}
        onClose={() => setBilling(false)}
        onDone={(created) => {
          setBilling(false);
          if (created?.id) setExpandedBillId(created.id);
          refresh();
        }}
      />
      <ConvertInvoiceModal
        invoice={converting}
        onClose={() => setConverting(null)}
        onDone={() => {
          setConverting(null);
          refresh();
        }}
      />
      <ExpenseFormModal
        open={expensing}
        order={ref}
        onClose={() => setExpensing(false)}
        onDone={() => {
          setExpensing(false);
          refresh();
        }}
      />
      <SpecialDiscountModal
        target={discountTarget}
        onClose={() => setDiscountTarget(null)}
        onDone={() => {
          setDiscountTarget(null);
          refresh();
        }}
      />
      <InvoicePrintModal invoice={printInvoice} onClose={() => setPrintInvoice(null)} />
      <BillPrintModal bill={printBill} onClose={() => setPrintBill(null)} />
      <ReceiptPrintModal payment={receipt} order={order} onClose={() => setReceipt(null)} />
      <ConfirmDialog
        open={!!cancellingInvoice}
        onClose={() => setCancellingInvoice(null)}
        onConfirm={cancelInvoice}
        pending={pending}
        danger
        title={`Cancel ${cancellingInvoice?.invoice_number ?? 'invoice'}?`}
        message="The invoice is kept on record and marked Cancelled — it is never deleted."
        confirmLabel="Mark cancelled"
        reasonLabel="Reason"
        reasonRequired
      />
      <ConfirmDialog
        open={!!cancellingBill}
        onClose={() => setCancellingBill(null)}
        onConfirm={cancelBill}
        pending={pending}
        danger
        title={`Cancel ${cancellingBill?.bill_number ?? 'bill'}?`}
        message="The bill will be marked Cancelled for audit compliance."
        confirmLabel="Mark cancelled"
        reasonLabel="Reason"
      />
    </div>
  );
}
