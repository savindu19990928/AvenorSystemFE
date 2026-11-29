import React from 'react';
import type { Bill, OrderDetail } from '../../types/api';
import type { BrandIdentity } from '../../types/print';
import { formatAmount, formatLongDate, toNumber } from '../../utils/format';
import { AvenorCommercialLayout } from '../print/commercial/AvenorCommercialLayout';
import { AvenorDocTable, type AvenorDocTableItem, type ExtraTotalRow } from '../print/commercial/AvenorDocTable';
import { ItemAdjustmentsLedger } from '../orders/ItemAdjustmentsLedger';

interface BillDocumentProps {
  bill: Bill;
  order?: OrderDetail | null;
  brand: BrandIdentity;
}

export function BillDocument({ bill, order, brand }: BillDocumentProps) {
  const companyNameCustomer = bill.customer_company || order?.customer_company;
  const person = bill.customer_name || order?.customer_name || '';
  const orderCode = bill.order_code ?? order?.order_id ?? '';
  const isDeposit = bill.is_deposit_only;
  const cancelled = bill.status === 'CANCELLED';
  const depPct = toNumber(bill.deposit_percentage);

  const addedItemIds = new Set((bill.added_items ?? []).map((a) => a.order_item_id).filter(Boolean));
  const qtyAdjustments = [...(bill.added_to_existing_items ?? []), ...(bill.removed_from_existing_items ?? [])];

  const sourceItems = bill.items?.length ? bill.items : order?.items ?? [];
  const items: AvenorDocTableItem[] =
    sourceItems.length > 0
      ? sourceItems.map((i) => {
          const itemAdjs = i.id ? qtyAdjustments.filter((a) => a.order_item_id === i.id) : [];
          const netDelta = itemAdjs.reduce((s, a) => s + a.quantity_delta, 0);
          const anyAfterProd = itemAdjs.some((a) => a.after_production_started);
          const extraNotes: string[] = [];
          if (i.id && addedItemIds.has(i.id)) extraNotes.push('Added later item');
          if (netDelta !== 0) {
            extraNotes.push(
              `Adjusted ${netDelta > 0 ? `+${netDelta}` : netDelta} pcs${anyAfterProd ? ' (after production started)' : ''}`
            );
          }

          return {
            id: i.id,
            product_name: i.product_name,
            description: 'description' in i ? i.description : undefined,
            quantity: i.quantity,
            size: i.size,
            sizes: i.sizes,
            colour: i.colour,
            colours: i.colours,
            fabric_gsm: i.fabric_gsm,
            printing_method: i.printing_method,
            unit_price: i.unit_price,
            total_price: i.total_price,
            details: extraNotes.length ? extraNotes : undefined
          };
        })
      : [
          {
            product_name: isDeposit
              ? `Advance Deposit (${depPct}% Required) for Order ${orderCode || 'on file'}`
              : `Production & Apparel Billing for Order ${orderCode || 'on file'}`,
            quantity: 1,
            unit_price: bill.amount,
            total_price: bill.amount
          }
        ];

  const artwork = toNumber(bill.artwork_charges ?? order?.artwork_charges);
  const delivery = toNumber(bill.delivery_charges ?? order?.delivery_charges);
  const discount = toNumber(bill.discount_amount ?? order?.discount_amount);
  const specialDiscount = toNumber(bill.special_discount_amount ?? order?.special_discount_amount);
  const specialReason = bill.special_discount_reason || order?.special_discount_reason;
  const tax = toNumber(bill.tax_amount ?? order?.tax_amount);
  const totalOrder = toNumber(bill.total_order_amount ?? order?.total_amount ?? bill.amount);
  const paid = toNumber(bill.paid_amount ?? order?.paid_amount);
  const balanceRemaining = toNumber(bill.balance_remaining ?? order?.balance_amount);
  const overpaid = toNumber(bill.overpaid_amount ?? order?.overpaid_amount);

  const subtotal = toNumber(
    bill.subtotal ?? order?.subtotal ?? (isDeposit && bill.total_order_amount ? bill.total_order_amount : bill.amount)
  );

  const extraRows: ExtraTotalRow[] = [
    ...(artwork > 0 ? [{ label: 'Artwork / Design', value: artwork }] : []),
    ...(delivery > 0 ? [{ label: 'Delivery Charges', value: delivery }] : []),
    ...(specialDiscount > 0 ? [{ label: 'Special Discount (Post-Completion)', value: specialDiscount, isDeduct: true }] : []),
    ...(totalOrder > 0 && Math.abs(totalOrder - toNumber(bill.amount)) > 0.01
      ? [{ label: 'Total Order Amount', value: totalOrder }]
      : []),
    ...(paid > 0 ? [{ label: 'Paid to Date', value: paid, isDeduct: true }] : []),
    ...(overpaid > 0 ? [{ label: 'Overpaid Credit', value: overpaid }] : []),
    ...(isDeposit && depPct > 0 ? [{ label: `Deposit Due (${depPct}%)`, value: bill.amount }] : []),
    ...(balanceRemaining > 0
      ? [
          {
            label: isDeposit ? 'Remaining Balance After Deposit' : 'Balance Remaining',
            value: balanceRemaining,
            isDue: true
          }
        ]
      : [])
  ];

  const metaItems = [
    { label: 'BILL NO :', value: bill.bill_number },
    { label: 'DATE :', value: formatLongDate(bill.bill_date) },
    {
      label: 'BILL TYPE :',
      value: isDeposit ? `Advance Deposit (${depPct}%)` : `Commercial Bill ${orderCode ? `(${orderCode})` : ''}`
    }
  ];

  const stamp = cancelled
    ? { label: 'CANCELLED', tone: 'danger' as const }
    : isDeposit
      ? { label: 'DEPOSIT BILL', tone: 'warning' as const }
      : balanceRemaining <= 0 && totalOrder > 0
        ? { label: 'SETTLED', tone: 'ok' as const }
        : undefined;

  const paymentTermsText = isDeposit
    ? `This bill represents the ${depPct}% advance deposit required to confirm the order and commence bulk production.`
    : overpaid > 0
      ? `Account settled cleanly with an overpaid credit of Rs. ${formatAmount(overpaid)} following post-completion discount.`
      : 'Payment due upon agreed commercial payment terms.';

  return (
    <AvenorCommercialLayout
      documentTitle={isDeposit ? 'DEPOSIT BILL' : 'COMMERCIAL BILL'}
      brand={brand}
      metaItems={metaItems}
      customerName={person}
      customerCompany={companyNameCustomer}
      customerPhone={order?.customer_phone}
      customerAddress={order?.delivery_address}
      customerSignatureLabel="Received by Customer"
      stamp={stamp}
      notes={bill.notes}
    >
      <AvenorDocTable
        items={items}
        subtotal={subtotal}
        discount={discount}
        tax={tax}
        grandTotal={bill.amount}
        extraRows={extraRows}
        minRows={5}
        paymentTerms={paymentTermsText}
        deliveryLocation={order?.delivery_address || bill.notes}
      />

      {specialDiscount > 0 && specialReason && (
        <div className="print-avoid-break mt-3 rounded-[2px] border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[10.5px] text-ink">
          <strong className="font-bold uppercase tracking-wider text-emerald-900">
            Post-Completion Special Discount Note:
          </strong>{' '}
          {specialReason} (Total Discount: Rs. {formatAmount(discount + specialDiscount)})
        </div>
      )}

      <ItemAdjustmentsLedger
        variant="print"
        summary={bill.item_adjustments_summary ?? order?.item_adjustments_summary}
        addedItems={bill.added_items}
        removedItems={bill.removed_items}
        addedToExisting={bill.added_to_existing_items}
        removedFromExisting={bill.removed_from_existing_items}
        adjustments={bill.item_adjustments ?? order?.item_adjustments}
      />
    </AvenorCommercialLayout>
  );
}
