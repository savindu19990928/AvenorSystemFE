import React, { useEffect, useState } from 'react';
import type { OrderDetail, OrderStatus, Quotation, StageName } from '../../types/api';
import type { ProcessConfig } from '../../types/production';
import { api } from '../../utils/api';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { DEFAULT_PROCESS_ORDER, ORDER_PIPELINE } from '../../data/workflow';
import { formatMoney, humanize, toNumber } from '../../utils/format';
import { Modal } from '../ui/Modal';
import { Tabs } from '../ui/Tabs';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { BrandPicker } from '../forms/BrandPicker';
import { CustomerSelect } from '../forms/CustomerSelect';
import { ProcessOrderEditor } from '../production/ProcessOrderEditor';
import { inputClass } from '../../utils/styles';

export type AdminEditTab = 'details' | 'financials' | 'workflow';

interface AdminOrderEditModalProps {
  order: OrderDetail;
  open: boolean;
  initialTab?: AdminEditTab;
  onClose: () => void;
  onDone: () => void;
}

export function AdminOrderEditModal({
  order,
  open,
  initialTab = 'details',
  onClose,
  onDone
}: AdminOrderEditModalProps) {
  const [tab, setTab] = useState<AdminEditTab>(initialTab);
  const { run, pending, fieldErrors } = useAction();

  // Details state
  const [brand, setBrand] = useState<number>(order.brand);
  const [customer, setCustomer] = useState<number | null>(order.customer);
  const [quotationId, setQuotationId] = useState<string>(order.quotation ? String(order.quotation) : '');
  const [expectedDate, setExpectedDate] = useState(order.expected_delivery_date ?? '');
  const [deliveryAddress, setDeliveryAddress] = useState(order.delivery_address ?? '');
  const [printingReq, setPrintingReq] = useState(order.printing_embroidery_requirements ?? '');
  const [specialInstructions, setSpecialInstructions] = useState(order.special_instructions ?? '');

  // Financials state
  const [artworkCharges, setArtworkCharges] = useState('0');
  const [deliveryCharges, setDeliveryCharges] = useState('0');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [specialDiscountAmount, setSpecialDiscountAmount] = useState('0');
  const [specialDiscountReason, setSpecialDiscountReason] = useState('');
  const [taxAmount, setTaxAmount] = useState('0');
  const [depositRequired, setDepositRequired] = useState('0');

  // Workflow state
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [processConfig, setProcessConfig] = useState<ProcessConfig>({
    order: [...DEFAULT_PROCESS_ORDER],
    startFrom: DEFAULT_PROCESS_ORDER[0]
  });

  // Shared audit reason
  const [reason, setReason] = useState('');

  const quotations = useApi(
    () => (open ? api.list<Quotation>('/api/quotations/quotations/', { brand }) : Promise.resolve([] as Quotation[])),
    [open, brand]
  );

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setBrand(order.brand);
    setCustomer(order.customer);
    setQuotationId(order.quotation ? String(order.quotation) : '');
    setExpectedDate(order.expected_delivery_date ?? '');
    setDeliveryAddress(order.delivery_address ?? '');
    setPrintingReq(order.printing_embroidery_requirements ?? '');
    setSpecialInstructions(order.special_instructions ?? '');

    setArtworkCharges(String(order.artwork_charges ?? '0.00'));
    setDeliveryCharges(String(order.delivery_charges ?? '0.00'));
    setDiscountAmount(String(order.discount_amount ?? '0.00'));
    setSpecialDiscountAmount(String(order.special_discount_amount ?? '0.00'));
    setSpecialDiscountReason(order.special_discount_reason ?? '');
    setTaxAmount(String(order.tax_amount ?? '0.00'));
    setDepositRequired(String(order.deposit_required ?? '0.00'));

    const stages = order.production_process_order?.length
      ? order.production_process_order
      : [...DEFAULT_PROCESS_ORDER];
    const startStage: StageName =
      order.start_from_stage && stages.includes(order.start_from_stage)
        ? order.start_from_stage
        : stages[0];
    setStatus(order.status);
    setProcessConfig({ order: stages, startFrom: startStage });
    setReason('');
  }, [open, initialTab, order]);

  const subtotal = toNumber(order.subtotal);
  const rawTotal =
    subtotal +
    toNumber(artworkCharges) +
    toNumber(deliveryCharges) +
    toNumber(taxAmount) -
    toNumber(discountAmount) -
    toNumber(specialDiscountAmount);
  const projectedTotal = Math.max(0, rawTotal);
  const paid = toNumber(order.paid_amount);
  const projectedBalance = Math.max(0, projectedTotal - paid);
  const projectedOverpaid = Math.max(0, paid - projectedTotal);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (tab === 'details') {
      const payload = {
        ...(brand !== order.brand ? { brand } : {}),
        customer,
        quotation: quotationId ? Number(quotationId) : null,
        expected_delivery_date: expectedDate || null,
        delivery_address: deliveryAddress,
        printing_embroidery_requirements: printingReq,
        special_instructions: specialInstructions,
        reason: reason.trim()
      };
      const endpoint =
        brand !== order.brand
          ? `/api/orders/orders/${order.id}/admin-edit/`
          : `/api/orders/orders/${order.id}/edit-details/`;
      const res = await run(() => api.patch(endpoint, payload), 'Order details updated');
      if (res !== undefined) onDone();
      return;
    }

    if (tab === 'financials') {
      const payload: Record<string, unknown> = {
        artwork_charges: toNumber(artworkCharges).toFixed(2),
        delivery_charges: toNumber(deliveryCharges).toFixed(2),
        discount_amount: toNumber(discountAmount).toFixed(2),
        tax_amount: toNumber(taxAmount).toFixed(2),
        deposit_required: toNumber(depositRequired).toFixed(2),
        reason: reason.trim()
      };
      if (order.is_order_completed) {
        payload.special_discount_amount = toNumber(specialDiscountAmount).toFixed(2);
        payload.special_discount_reason = specialDiscountReason.trim();
      }
      const res = await run(
        () => api.patch(`/api/orders/orders/${order.id}/edit-financials/`, payload),
        'Order financials updated & bills synced'
      );
      if (res !== undefined) onDone();
      return;
    }

    const res = await run(
      () =>
        api.patch(`/api/orders/orders/${order.id}/edit-workflow/`, {
          status,
          production_process_order: processConfig.order,
          start_from_stage: processConfig.startFrom,
          reason: reason.trim()
        }),
      'Order workflow updated'
    );
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Admin edit · ${order.order_id}`}
      description="Changes are logged to the Audit log and linked Bills / Invoices stay synchronized."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="admin-order-edit-form"
            loading={pending}
            disabled={
              (tab === 'details' && !customer) ||
              (tab === 'financials' && rawTotal < 0) ||
              (tab === 'workflow' && processConfig.order.length === 0)
            }
          >
            Save changes
          </Button>
        </>
      }
    >
      <div className="mb-4 border-b border-line">
        <Tabs<AdminEditTab>
          tabs={[
            { id: 'details', label: 'Details & brand' },
            { id: 'financials', label: 'Financials' },
            { id: 'workflow', label: 'Workflow & production' }
          ]}
          active={tab}
          onChange={setTab}
        />
      </div>

      <form id="admin-order-edit-form" onSubmit={submit} className="space-y-4">
        {tab === 'details' && (
          <>
            <BrandPicker
              value={brand}
              onChange={(id) => {
                setBrand(id);
                if (id !== brand) setQuotationId('');
              }}
              error={fieldErrors.brand}
            />
            {brand !== order.brand && (
              <p className="text-xs text-warn">
                Note: Changing brand requires existing items to match or be replaced cleanly.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer" htmlFor="ae-cust" required error={fieldErrors.customer}>
                <CustomerSelect id="ae-cust" value={customer} onChange={(c) => setCustomer(c?.id ?? null)} />
              </Field>
              <Field label="Linked quotation" htmlFor="ae-qt" error={fieldErrors.quotation}>
                <select
                  id="ae-qt"
                  className={inputClass}
                  value={quotationId}
                  onChange={(e) => setQuotationId(e.target.value)}
                >
                  <option value="">None / Direct order</option>
                  {(quotations.data ?? []).map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.quotation_number} · {q.customer_company || q.customer_name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Expected delivery date" htmlFor="ae-date" error={fieldErrors.expected_delivery_date}>
                <input
                  id="ae-date"
                  type="date"
                  className={inputClass}
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                />
              </Field>
              <Field label="Delivery address" htmlFor="ae-addr" error={fieldErrors.delivery_address}>
                <input
                  id="ae-addr"
                  className={inputClass}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
              </Field>
              <Field
                label="Printing / embroidery requirements"
                htmlFor="ae-print"
                className="sm:col-span-2"
                error={fieldErrors.printing_embroidery_requirements}
              >
                <textarea
                  id="ae-print"
                  rows={2}
                  className={inputClass}
                  value={printingReq}
                  onChange={(e) => setPrintingReq(e.target.value)}
                />
              </Field>
              <Field
                label="Special instructions"
                htmlFor="ae-instr"
                className="sm:col-span-2"
                error={fieldErrors.special_instructions}
              >
                <textarea
                  id="ae-instr"
                  rows={2}
                  className={inputClass}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                />
              </Field>
            </div>
          </>
        )}

        {tab === 'financials' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Artwork charges (Rs.)" htmlFor="ae-art" error={fieldErrors.artwork_charges}>
                <input
                  id="ae-art"
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClass}
                  value={artworkCharges}
                  onChange={(e) => setArtworkCharges(e.target.value)}
                />
              </Field>
              <Field label="Delivery charges (Rs.)" htmlFor="ae-del" error={fieldErrors.delivery_charges}>
                <input
                  id="ae-del"
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClass}
                  value={deliveryCharges}
                  onChange={(e) => setDeliveryCharges(e.target.value)}
                />
              </Field>
              <Field label="Regular discount (Rs.)" htmlFor="ae-disc" error={fieldErrors.discount_amount}>
                <input
                  id="ae-disc"
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClass}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                />
              </Field>
              <Field label="Tax amount (Rs.)" htmlFor="ae-tax" error={fieldErrors.tax_amount}>
                <input
                  id="ae-tax"
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClass}
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(e.target.value)}
                />
              </Field>
              <Field label="Deposit required (Rs.)" htmlFor="ae-dep" error={fieldErrors.deposit_required}>
                <input
                  id="ae-dep"
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClass}
                  value={depositRequired}
                  onChange={(e) => setDepositRequired(e.target.value)}
                />
              </Field>
              {order.is_order_completed ? (
                <Field
                  label="Special post-completion discount (Rs.)"
                  htmlFor="ae-sdisc"
                  error={fieldErrors.special_discount_amount}
                >
                  <input
                    id="ae-sdisc"
                    type="number"
                    min={0}
                    step="0.01"
                    className={inputClass}
                    value={specialDiscountAmount}
                    onChange={(e) => setSpecialDiscountAmount(e.target.value)}
                  />
                </Field>
              ) : (
                <Field label="Special post-completion discount" hint="Unlocks after order production/delivery completes">
                  <input disabled className={inputClass} value={formatMoney(order.special_discount_amount ?? 0)} />
                </Field>
              )}
              {order.is_order_completed && (
                <Field
                  label="Special discount reason"
                  htmlFor="ae-sdisc-r"
                  className="sm:col-span-2"
                  error={fieldErrors.special_discount_reason}
                >
                  <input
                    id="ae-sdisc-r"
                    className={inputClass}
                    value={specialDiscountReason}
                    onChange={(e) => setSpecialDiscountReason(e.target.value)}
                  />
                </Field>
              )}
            </div>

            {rawTotal < 0 && (
              <p className="text-xs text-danger">Combined discounts exceed subtotal plus charges.</p>
            )}

            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-canvas p-3.5 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-muted">Items subtotal</dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums">{formatMoney(subtotal)}</dd>
              </div>
              <div>
                <dt className="text-muted">Projected total</dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums">{formatMoney(projectedTotal)}</dd>
              </div>
              <div>
                <dt className="text-muted">Paid to date</dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums">{formatMoney(paid)}</dd>
              </div>
              <div>
                <dt className="text-muted">{projectedOverpaid > 0 ? 'Overpaid credit' : 'Projected balance'}</dt>
                <dd className={`mt-0.5 text-sm font-semibold tabular-nums ${projectedOverpaid > 0 ? 'text-warn' : ''}`}>
                  {formatMoney(projectedOverpaid > 0 ? projectedOverpaid : projectedBalance)}
                </dd>
              </div>
            </dl>
          </>
        )}

        {tab === 'workflow' && (
          <>
            <Field label="Order status" htmlFor="ae-status" error={fieldErrors.status}>
              <select
                id="ae-status"
                className={inputClass}
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
              >
                {[...ORDER_PIPELINE, 'CANCELLED'].map((s) => (
                  <option key={s} value={s}>{humanize(s)}</option>
                ))}
              </select>
            </Field>
            <ProcessOrderEditor idPrefix="ae-proc" value={processConfig} onChange={setProcessConfig} />
            {fieldErrors.production_process_order && (
              <p className="text-xs text-danger">{fieldErrors.production_process_order}</p>
            )}
          </>
        )}

        <Field label="Audit reason / note" htmlFor="ae-reason" hint="Optional explanation logged in history">
          <input
            id="ae-reason"
            className={inputClass}
            placeholder="e.g. Updated after customer request"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
