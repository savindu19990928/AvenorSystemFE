import React, { useEffect, useMemo, useState } from 'react';
import type { Bill, Invoice, OrderDetail } from '../../types/api';
import { api } from '../../utils/api';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { DEFAULT_DEPOSIT_PERCENT } from '../../data/workflow';
import { formatMoney, toNumber } from '../../utils/format';
import { isValidPercent } from '../../utils/billing';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { OrderSelect } from '../forms/OrderSelect';
import { inputClass } from '../../utils/styles';

interface GenerateBillModalProps {
  open: boolean;
  order?: OrderDetail | null;
  invoices?: Invoice[];
  onClose: () => void;
  onDone: (bill?: Bill) => void;
}

export function GenerateBillModal({ open, order, invoices = [], onClose, onDone }: GenerateBillModalProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(order?.id ?? null);
  const [selectedOrderCode, setSelectedOrderCode] = useState<string>(order?.order_id ?? '');
  const [invoiceId, setInvoiceId] = useState<string>('');
  const [isDepositOnly, setIsDepositOnly] = useState(false);
  const [depositPct, setDepositPct] = useState(String(DEFAULT_DEPOSIT_PERCENT));
  const [amountOverride, setAmountOverride] = useState('');
  const [billDate, setBillDate] = useState('');
  const [notes, setNotes] = useState('');
  const { run, pending, fieldErrors } = useAction();

  const fetchedOrder = useApi(
    () => (!order && open && selectedOrderId ? api.get<OrderDetail>(`/api/orders/orders/${selectedOrderId}/`) : Promise.resolve(null)),
    [open, order, selectedOrderId]
  );

  const effOrder = order ?? fetchedOrder.data;
  const effInvoices = useMemo(
    () => (invoices.length ? invoices : effOrder?.invoices ?? []).filter((i) => i.status !== 'CANCELLED' && i.id),
    [invoices, effOrder]
  );

  useEffect(() => {
    if (!open) return;
    setSelectedOrderId(order?.id ?? null);
    setSelectedOrderCode(order?.order_id ?? '');
    setIsDepositOnly(false);
    setAmountOverride('');
    setBillDate(new Date().toISOString().slice(0, 10));
    setNotes('');
  }, [open, order]);

  useEffect(() => {
    if (!open || !effOrder) return;
    const latest = effInvoices[0];
    setInvoiceId(latest?.id ? String(latest.id) : '');
    setDepositPct(latest?.deposit_percentage ? String(toNumber(latest.deposit_percentage)) : String(DEFAULT_DEPOSIT_PERCENT));
  }, [open, effOrder, effInvoices]);

  const totalOrder = toNumber(effOrder?.total_amount);
  const paid = toNumber(effOrder?.paid_amount);
  const balance = toNumber(effOrder?.balance_amount);
  const pct = toNumber(depositPct);
  const defaultCalculated = isDepositOnly
    ? (totalOrder * pct) / 100
    : paid > 0 && balance > 0
      ? balance
      : totalOrder;
  const effectiveAmount = amountOverride.trim() !== '' ? toNumber(amountOverride) : defaultCalculated;

  const valid =
    !!selectedOrderCode &&
    (!isDepositOnly || isValidPercent(depositPct)) &&
    (amountOverride.trim() === '' || toNumber(amountOverride) >= 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const payload: Record<string, unknown> = {
      order_id: selectedOrderCode,
      is_deposit_only: isDepositOnly
    };
    if (invoiceId) payload.invoice_id = Number(invoiceId);
    if (isDepositOnly) payload.deposit_percentage = Number(depositPct).toFixed(2);
    if (amountOverride.trim() !== '') payload.amount = toNumber(amountOverride).toFixed(2);
    if (billDate) payload.bill_date = billDate;
    if (notes.trim()) payload.notes = notes.trim();

    const res = await run(
      () => api.post<Bill>('/api/billing/bills/generate-from-order/', payload),
      'Bill generated with item adjustment breakdown'
    );
    if (res !== undefined) onDone(res);
  };

  const adjCount = effOrder?.item_adjustments_summary?.total_adjustment_events ?? 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={effOrder ? `Generate bill · ${effOrder.order_id}` : 'Generate bill'}
      description="Creates an official Bill snapshot containing current line items, post-creation item adjustments, and discounts."
      footer={
        <>
          <span className="mr-auto self-center text-sm text-muted">
            Billed amount <span className="font-semibold tabular-nums text-ink">{formatMoney(effectiveAmount)}</span>
          </span>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="generate-bill-form" loading={pending} disabled={!valid}>
            Generate bill
          </Button>
        </>
      }
    >
      <form id="generate-bill-form" onSubmit={submit} className="space-y-4">
        {!order && (
          <Field label="Order" htmlFor="gb-order" required error={fieldErrors.order_id}>
            <OrderSelect
              id="gb-order"
              value={selectedOrderId}
              onChange={(o) => {
                setSelectedOrderId(o?.id ?? null);
                setSelectedOrderCode(o?.order_id ?? '');
                setInvoiceId('');
              }}
            />
          </Field>
        )}

        {effOrder && (
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-canvas p-3 text-xs sm:grid-cols-4">
            <div>
              <p className="text-muted">Order total</p>
              <p className="mt-0.5 font-semibold tabular-nums">{formatMoney(effOrder.total_amount)}</p>
            </div>
            <div>
              <p className="text-muted">Paid</p>
              <p className="mt-0.5 font-medium tabular-nums">{formatMoney(effOrder.paid_amount)}</p>
            </div>
            <div>
              <p className="text-muted">Balance</p>
              <p className="mt-0.5 font-medium tabular-nums">{formatMoney(effOrder.balance_amount)}</p>
            </div>
            <div>
              <p className="text-muted">Item adjustments</p>
              <p className="mt-0.5 font-medium tabular-nums">{adjCount} logged</p>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bill type" htmlFor="gb-type">
            <select
              id="gb-type"
              className={inputClass}
              value={isDepositOnly ? 'deposit' : 'standard'}
              onChange={(e) => setIsDepositOnly(e.target.value === 'deposit')}
            >
              <option value="standard">Standard / Final Bill</option>
              <option value="deposit">Deposit-Only Bill</option>
            </select>
          </Field>

          <Field label="Linked invoice" htmlFor="gb-inv" error={fieldErrors.invoice_id}>
            <select id="gb-inv" className={inputClass} value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
              <option value="">None (Order direct)</option>
              {effInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.invoice_number} ({inv.status})
                </option>
              ))}
            </select>
          </Field>

          {isDepositOnly && (
            <Field label="Deposit percentage (%)" htmlFor="gb-pct" error={fieldErrors.deposit_percentage}>
              <input
                id="gb-pct"
                type="number"
                min={0}
                max={100}
                step="0.01"
                className={inputClass}
                value={depositPct}
                onChange={(e) => setDepositPct(e.target.value)}
              />
            </Field>
          )}

          <Field label="Bill date" htmlFor="gb-date" error={fieldErrors.bill_date}>
            <input id="gb-date" type="date" className={inputClass} value={billDate} onChange={(e) => setBillDate(e.target.value)} />
          </Field>

          <Field
            label="Custom billed amount (optional)"
            htmlFor="gb-amt"
            hint={`Leave blank to auto-bill ${formatMoney(defaultCalculated)}`}
            error={fieldErrors.amount}
          >
            <input
              id="gb-amt"
              type="number"
              min={0}
              step="0.01"
              className={inputClass}
              placeholder={defaultCalculated.toFixed(2)}
              value={amountOverride}
              onChange={(e) => setAmountOverride(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Bill notes" htmlFor="gb-notes" error={fieldErrors.notes}>
          <textarea
            id="gb-notes"
            rows={2}
            className={inputClass}
            placeholder="e.g. Final balance bill including post-production shirt additions"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
