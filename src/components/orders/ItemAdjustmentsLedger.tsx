import React from 'react';
import type { ItemAdjustmentsSummary, OrderItemAdjustment } from '../../types/api';
import { formatAmount, formatDateTime, formatMoney, formatNumber, toNumber } from '../../utils/format';
import { StatusBadge } from '../ui/StatusBadge';
import { cx } from '../../utils/styles';

interface ItemAdjustmentsLedgerProps {
  summary?: ItemAdjustmentsSummary | null;
  adjustments?: OrderItemAdjustment[];
  addedItems?: OrderItemAdjustment[];
  removedItems?: OrderItemAdjustment[];
  addedToExisting?: OrderItemAdjustment[];
  removedFromExisting?: OrderItemAdjustment[];
  variant?: 'ui' | 'print';
  title?: string;
}

function deriveCategories(
  adjustments: OrderItemAdjustment[] = [],
  addedItems?: OrderItemAdjustment[],
  removedItems?: OrderItemAdjustment[],
  addedToExisting?: OrderItemAdjustment[],
  removedFromExisting?: OrderItemAdjustment[]
) {
  return {
    added: addedItems ?? adjustments.filter((a) => a.adjustment_type === 'ADDED_ITEM'),
    removed: removedItems ?? adjustments.filter((a) => a.adjustment_type === 'REMOVED_ITEM'),
    addedExisting: addedToExisting ?? adjustments.filter((a) => a.adjustment_type === 'ADDED_TO_EXISTING_QTY'),
    removedExisting: removedFromExisting ?? adjustments.filter((a) => a.adjustment_type === 'REMOVED_FROM_EXISTING_QTY')
  };
}

function summarizeFallback(
  cats: ReturnType<typeof deriveCategories>,
  all: OrderItemAdjustment[]
): ItemAdjustmentsSummary {
  const sumQty = (list: OrderItemAdjustment[], key: 'added_quantity' | 'removed_quantity') =>
    list.reduce((s, x) => s + (x[key] ?? Math.abs(x.quantity_delta)), 0);
  const sumAmt = (list: OrderItemAdjustment[]) =>
    list.reduce((s, x) => s + Math.abs(toNumber(x.amount_delta)), 0);
  const netQty = all.reduce((s, x) => s + x.quantity_delta, 0);
  const netAmt = all.reduce((s, x) => s + toNumber(x.amount_delta), 0);
  return {
    has_adjustments: all.length > 0,
    total_adjustment_events: all.length,
    added_later_items_count: cats.added.length,
    added_later_items_quantity: sumQty(cats.added, 'added_quantity'),
    added_later_items_amount: sumAmt(cats.added).toFixed(2),
    removed_later_items_count: cats.removed.length,
    removed_later_items_quantity: sumQty(cats.removed, 'removed_quantity'),
    removed_later_items_amount: sumAmt(cats.removed).toFixed(2),
    added_to_existing_count: cats.addedExisting.length,
    added_to_existing_quantity: sumQty(cats.addedExisting, 'added_quantity'),
    added_to_existing_amount: sumAmt(cats.addedExisting).toFixed(2),
    removed_from_existing_count: cats.removedExisting.length,
    removed_from_existing_quantity: sumQty(cats.removedExisting, 'removed_quantity'),
    removed_from_existing_amount: sumAmt(cats.removedExisting).toFixed(2),
    net_quantity_delta: netQty,
    net_amount_delta: netAmt.toFixed(2),
    adjustments_after_production_count: all.filter((x) => x.after_production_started).length
  };
}

export function ItemAdjustmentsLedger({
  summary,
  adjustments = [],
  addedItems,
  removedItems,
  addedToExisting,
  removedFromExisting,
  variant = 'ui',
  title = 'Post-order item adjustments'
}: ItemAdjustmentsLedgerProps) {
  const cats = deriveCategories(adjustments, addedItems, removedItems, addedToExisting, removedFromExisting);
  const combined =
    adjustments.length > 0
      ? adjustments
      : [...cats.added, ...cats.addedExisting, ...cats.removedExisting, ...cats.removed];

  const effSummary = summary ?? summarizeFallback(cats, combined);

  const hasAny =
    effSummary.has_adjustments ||
    cats.added.length > 0 ||
    cats.removed.length > 0 ||
    cats.addedExisting.length > 0 ||
    cats.removedExisting.length > 0;

  if (!hasAny) return null;

  const sections: {
    key: string;
    label: string;
    toneClass: string;
    rows: OrderItemAdjustment[];
  }[] = [
    {
      key: 'added-items',
      label: `Added later items (${cats.added.length})`,
      toneClass: 'text-ok',
      rows: cats.added
    },
    {
      key: 'added-existing',
      label: `Added to existing item counts (${cats.addedExisting.length})`,
      toneClass: 'text-ok',
      rows: cats.addedExisting
    },
    {
      key: 'removed-existing',
      label: `Removed from existing item counts (${cats.removedExisting.length})`,
      toneClass: 'text-warn',
      rows: cats.removedExisting
    },
    {
      key: 'removed-items',
      label: `Removed later items (${cats.removed.length})`,
      toneClass: 'text-danger',
      rows: cats.removed
    }
  ].filter((s) => s.rows.length > 0);

  if (variant === 'print') {
    return (
      <section className="print-avoid-break mt-3 rounded-[2px] border border-[#d2dbe8] bg-[#f8fbfe] p-3 text-[10.5px] text-ink">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d2dbe8] pb-1.5">
          <p className="font-extrabold uppercase tracking-wider text-[#0a1d44] text-[10.5px]">
            Post-Creation Item Adjustments &amp; Count Changes
          </p>
          <p className="text-[10px] font-semibold text-[#0a1d44] tabular-nums">
            Net qty: {effSummary.net_quantity_delta >= 0 ? `+${effSummary.net_quantity_delta}` : effSummary.net_quantity_delta} pcs
            {' · '}
            Net amount: {toNumber(effSummary.net_amount_delta) >= 0 ? '+' : '−'}Rs.{' '}
            {formatAmount(Math.abs(toNumber(effSummary.net_amount_delta)))}
            {effSummary.adjustments_after_production_count > 0 &&
              ` · ${effSummary.adjustments_after_production_count} after production started`}
          </p>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[9.5px] text-muted sm:grid-cols-4">
          <span>
            Added items: <strong className="text-ink">+{effSummary.added_later_items_quantity} pcs</strong> (Rs.{' '}
            {formatAmount(effSummary.added_later_items_amount)})
          </span>
          <span>
            Added to existing: <strong className="text-ink">+{effSummary.added_to_existing_quantity} pcs</strong> (Rs.{' '}
            {formatAmount(effSummary.added_to_existing_amount)})
          </span>
          <span>
            Removed from existing: <strong className="text-ink">−{effSummary.removed_from_existing_quantity} pcs</strong> (Rs.{' '}
            {formatAmount(effSummary.removed_from_existing_amount)})
          </span>
          <span>
            Removed items: <strong className="text-ink">−{effSummary.removed_later_items_quantity} pcs</strong> (Rs.{' '}
            {formatAmount(effSummary.removed_later_items_amount)})
          </span>
        </div>

        <div className="mt-2 space-y-2">
          {sections.map((sec) => (
            <div key={sec.key}>
              <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#0a1d44]">{sec.label}</p>
              <table className="mt-1 w-full border-collapse text-[10px]">
                <tbody>
                  {sec.rows.map((a, i) => {
                    const spec = [a.colour, a.size, a.fabric_gsm, a.printing_method].filter(Boolean).join(' · ');
                    const amt = toNumber(a.amount_delta);
                    return (
                      <tr key={a.id ?? `${sec.key}-${i}`} className="border-b border-[#d2dbe8]/70 last:border-0">
                        <td className="py-1 pr-2 font-medium text-ink">
                          {a.product_name}
                          {spec && <span className="font-normal text-muted"> ({spec})</span>}
                          {a.after_production_started && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1 py-0.2 text-[8.5px] font-bold uppercase text-amber-900">
                              After Production
                            </span>
                          )}
                          {a.reason && <span className="block text-[9.5px] text-muted">Reason: {a.reason}</span>}
                        </td>
                        <td className="py-1 pr-2 text-right whitespace-nowrap tabular-nums">
                          {a.previous_quantity} → <strong>{a.new_quantity}</strong> pcs (
                          {a.quantity_delta >= 0 ? `+${a.quantity_delta}` : a.quantity_delta})
                        </td>
                        <td className="py-1 text-right font-bold whitespace-nowrap tabular-nums text-[#0a1d44]">
                          {amt >= 0 ? '+' : '−'}Rs. {formatAmount(Math.abs(amt))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-line bg-surface p-4" aria-label={title}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <p className="text-xs text-muted">
            Tracks items added or removed later and quantity adjustments after order creation. Synced automatically to active Bills.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={cx(
              'rounded-full px-2.5 py-1 font-medium tabular-nums',
              effSummary.net_quantity_delta >= 0 ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger'
            )}
          >
            Net {effSummary.net_quantity_delta >= 0 ? `+${effSummary.net_quantity_delta}` : effSummary.net_quantity_delta} pcs
          </span>
          <span className="rounded-full border border-line bg-canvas px-2.5 py-1 font-medium tabular-nums">
            {toNumber(effSummary.net_amount_delta) >= 0 ? '+' : '−'}
            {formatMoney(Math.abs(toNumber(effSummary.net_amount_delta)))}
          </span>
          {effSummary.adjustments_after_production_count > 0 && (
            <span className="rounded-full bg-warn-soft px-2.5 py-1 font-medium text-warn">
              {effSummary.adjustments_after_production_count} post-production
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-canvas p-3 text-xs">
          <p className="text-muted">Added later items</p>
          <p className="mt-1 text-sm font-semibold text-ok tabular-nums">
            +{formatNumber(effSummary.added_later_items_quantity)} pcs
          </p>
          <p className="text-muted tabular-nums">
            {effSummary.added_later_items_count} item(s) · +{formatMoney(effSummary.added_later_items_amount)}
          </p>
        </div>
        <div className="rounded-lg bg-canvas p-3 text-xs">
          <p className="text-muted">Added to existing items</p>
          <p className="mt-1 text-sm font-semibold text-ok tabular-nums">
            +{formatNumber(effSummary.added_to_existing_quantity)} pcs
          </p>
          <p className="text-muted tabular-nums">
            {effSummary.added_to_existing_count} edit(s) · +{formatMoney(effSummary.added_to_existing_amount)}
          </p>
        </div>
        <div className="rounded-lg bg-canvas p-3 text-xs">
          <p className="text-muted">Removed from existing</p>
          <p className="mt-1 text-sm font-semibold text-warn tabular-nums">
            −{formatNumber(effSummary.removed_from_existing_quantity)} pcs
          </p>
          <p className="text-muted tabular-nums">
            {effSummary.removed_from_existing_count} edit(s) · −{formatMoney(effSummary.removed_from_existing_amount)}
          </p>
        </div>
        <div className="rounded-lg bg-canvas p-3 text-xs">
          <p className="text-muted">Removed later items</p>
          <p className="mt-1 text-sm font-semibold text-danger tabular-nums">
            −{formatNumber(effSummary.removed_later_items_quantity)} pcs
          </p>
          <p className="text-muted tabular-nums">
            {effSummary.removed_later_items_count} item(s) · −{formatMoney(effSummary.removed_later_items_amount)}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {sections.map((sec) => (
          <div key={sec.key} className="overflow-hidden rounded-lg border border-line">
            <div className="border-b border-line bg-canvas/70 px-3 py-1.5 text-xs font-semibold text-ink">
              <span className={sec.toneClass}>{sec.label}</span>
            </div>
            <ul className="divide-y divide-line/70">
              {sec.rows.map((a, idx) => {
                const amt = toNumber(a.amount_delta);
                return (
                  <li key={a.id ?? idx} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm text-ink">{a.product_name}</span>
                        <StatusBadge status={a.adjustment_type} label={a.adjustment_type_display} />
                        {a.after_production_started && (
                          <span className="rounded bg-warn-soft px-1.5 py-0.5 text-[11px] font-medium text-warn">
                            After production started ({a.order_status_at_change})
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-muted">
                        {[a.colour, a.size, a.fabric_gsm, a.printing_method].filter(Boolean).join(' · ') || '—'}
                        {a.reason && <span className="text-ink"> — {a.reason}</span>}
                      </p>
                      <p className="mt-0.5 text-[11px] text-faint">
                        {a.changed_by_name ? `By ${a.changed_by_name} · ` : ''}
                        {formatDateTime(a.created_at)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-sm font-medium text-ink">
                        {formatNumber(a.previous_quantity)} → {formatNumber(a.new_quantity)}{' '}
                        <span className={a.quantity_delta >= 0 ? 'text-ok' : 'text-danger'}>
                          ({a.quantity_delta >= 0 ? `+${a.quantity_delta}` : a.quantity_delta})
                        </span>
                      </p>
                      <p className={amt >= 0 ? 'text-muted' : 'text-danger'}>
                        {amt >= 0 ? '+' : '−'}
                        {formatMoney(Math.abs(amt))}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
