import React, { useState } from 'react';
import { PencilIcon, PlusIcon, SlidersHorizontalIcon, Trash2Icon } from 'lucide-react';
import type { LineItem, OrderDetail } from '../../types/api';
import { useAuth } from '../../contexts/AuthContext';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import { formatMoney, formatNumber, itemVariant, toNumber } from '../../utils/format';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { OrderItemModal } from './OrderItemModal';
import { AdjustItemQuantityModal } from './AdjustItemQuantityModal';
import { ItemAdjustmentsLedger } from './ItemAdjustmentsLedger';
import type { AdminEditTab } from './AdminOrderEditModal';

interface OrderOverviewTabProps {
  order: OrderDetail;
  onChanged?: () => void;
  onAdminEdit?: (tab: AdminEditTab) => void;
}

export function OrderOverviewTab({ order, onChanged, onAdminEdit }: OrderOverviewTabProps) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const closed = order.status === 'CANCELLED';
  const canEditItems = isAdmin && !closed;

  const [addingItem, setAddingItem] = useState(false);
  const [editingItem, setEditingItem] = useState<LineItem | null>(null);
  const [adjustingItem, setAdjustingItem] = useState<LineItem | null>(null);
  const [removingItem, setRemovingItem] = useState<LineItem | null>(null);
  const { run, pending } = useAction();

  const qty = order.items.reduce((s, i) => s + i.quantity, 0);
  const adjustments = order.item_adjustments ?? [];

  const removeItem = async (reason: string) => {
    if (!removingItem?.id) return;
    const res = await run(
      () => api.del(`/api/orders/orders/${order.id}/items/${removingItem.id}/`, reason ? { reason } : undefined),
      'Line item removed & bills synced'
    );
    if (res !== undefined) {
      setRemovingItem(null);
      onChanged?.();
    }
  };

  return (
    <div className="space-y-6 p-5">
      {canEditItems && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-canvas px-3.5 py-2.5 text-xs">
          <p className="text-muted">
            {order.has_started_production
              ? 'Production has started — added items, removals, and count updates are tracked in the post-production adjustment ledger & synced to Bills.'
              : 'Admin mode: add, edit, adjust counts, or remove order line items directly.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {onAdminEdit && (
              <Button size="sm" variant="ghost" icon={PencilIcon} onClick={() => onAdminEdit('details')}>
                Edit details
              </Button>
            )}
            <Button size="sm" variant="primary" icon={PlusIcon} onClick={() => setAddingItem(true)}>
              Add line item
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs text-faint">
            <tr>
              <th className="min-w-[220px] py-2 pr-3 font-medium">Product</th>
              <th className="py-2 pr-3 font-medium">Colours</th>
              <th className="py-2 pr-3 font-medium">Sizes</th>
              <th className="py-2 pr-3 font-medium">Fabric</th>
              <th className="py-2 pr-3 font-medium">Printing</th>
              <th className="py-2 pr-3 text-right font-medium">Qty</th>
              <th className="py-2 pr-3 text-right font-medium">Unit</th>
              <th className="py-2 text-right font-medium">Total</th>
              {canEditItems && (
                <th className="py-2 pl-3 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {order.items.map((i, idx) => {
              const itemAdjs = i.id ? adjustments.filter((a) => a.order_item_id === i.id || a.order_item === i.id) : [];
              const netCountDelta = itemAdjs
                .filter((a) => a.adjustment_type === 'ADDED_TO_EXISTING_QTY' || a.adjustment_type === 'REMOVED_FROM_EXISTING_QTY')
                .reduce((s, a) => s + a.quantity_delta, 0);
              const wasAddedLater = itemAdjs.some((a) => a.adjustment_type === 'ADDED_ITEM');
              const postProdAdjusted = itemAdjs.some((a) => a.after_production_started);

              return (
                <tr key={i.id ?? idx} className="border-b border-line/70 align-top">
                  <td className="py-2.5 pr-3 font-medium">
                    <span>{i.product_name}</span>
                    {(wasAddedLater || netCountDelta !== 0) && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {wasAddedLater && (
                          <span className="rounded bg-ok-soft px-1.5 py-0.5 text-[11px] font-medium text-ok">
                            Added later
                          </span>
                        )}
                        {netCountDelta !== 0 && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                              netCountDelta > 0 ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn'
                            }`}
                          >
                            {netCountDelta > 0 ? `+${netCountDelta}` : netCountDelta} count{postProdAdjusted ? ' (post-prod)' : ''}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{itemVariant(i).colours || '—'}</td>
                  <td className="py-2.5 pr-3 text-muted">{itemVariant(i).sizes || '—'}</td>
                  <td className="py-2.5 pr-3 text-muted">{i.fabric_gsm || '—'}</td>
                  <td className="py-2.5 pr-3 text-muted">{i.printing_method || '—'}</td>
                  <td className="py-2.5 pr-3 text-right font-medium tabular-nums">{formatNumber(i.quantity)}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{formatMoney(i.unit_price)}</td>
                  <td className="py-2.5 text-right tabular-nums">{formatMoney(i.total_price)}</td>
                  {canEditItems && (
                    <td className="py-2 pl-3 text-right">
                      {i.id && (
                        <div className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={SlidersHorizontalIcon}
                            onClick={() => setAdjustingItem(i)}
                            title="Add or remove pieces on this item"
                          >
                            Qty
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={PencilIcon}
                            onClick={() => setEditingItem(i)}
                            aria-label={`Edit ${i.product_name}`}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={Trash2Icon}
                            onClick={() => setRemovingItem(i)}
                            aria-label={`Remove ${i.product_name}`}
                          />
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} className="py-2.5 text-xs text-muted">
                {order.items.length} line{order.items.length === 1 ? '' : 's'}
              </td>
              <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{formatNumber(qty)}</td>
              <td colSpan={canEditItems ? 3 : 2} />
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 text-sm">
          {order.printing_embroidery_requirements && (
            <div>
              <p className="text-xs text-muted">Printing / embroidery requirements</p>
              <p className="mt-0.5">{order.printing_embroidery_requirements}</p>
            </div>
          )}
          {order.special_instructions && (
            <div>
              <p className="text-xs text-muted">Special instructions</p>
              <p className="mt-0.5">{order.special_instructions}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-muted">Stock reservations</p>
            {order.stock_reservations?.length ? (
              <ul className="mt-1 space-y-1">
                {order.stock_reservations.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs">{r.inventory_sku}</span>
                    <span className="flex items-center gap-2 tabular-nums">
                      {formatNumber(r.quantity)} <StatusBadge status={r.status} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-0.5 text-faint">No blanks reserved yet.</p>
            )}
          </div>
        </div>

        <dl className="space-y-1.5 rounded-lg bg-canvas p-4 text-sm">
          {canEditItems && onAdminEdit && (
            <div className="mb-1 flex items-center justify-between border-b border-line pb-1.5">
              <span className="text-xs font-medium text-muted">Order pricing summary</span>
              <Button size="sm" variant="ghost" icon={PencilIcon} onClick={() => onAdminEdit('financials')}>
                Edit financials
              </Button>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Artwork charges</dt>
            <dd className="tabular-nums">{formatMoney(order.artwork_charges)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd className="tabular-nums">{formatMoney(order.delivery_charges)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Discount</dt>
            <dd className="tabular-nums">−{formatMoney(order.discount_amount)}</dd>
          </div>
          {toNumber(order.special_discount_amount) > 0 && (
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between text-ok">
                <dt>Special discount (post-completion)</dt>
                <dd className="font-medium tabular-nums">−{formatMoney(order.special_discount_amount)}</dd>
              </div>
              {order.special_discount_reason && (
                <p className="text-right text-[11px] text-muted">{order.special_discount_reason}</p>
              )}
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">Tax</dt>
            <dd className="tabular-nums">{formatMoney(order.tax_amount)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-1.5 font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(order.total_amount)}</dd>
          </div>
          {toNumber(order.overpaid_amount) > 0 && (
            <div className="flex justify-between text-warn">
              <dt>Overpaid credit</dt>
              <dd className="font-medium tabular-nums">{formatMoney(order.overpaid_amount)}</dd>
            </div>
          )}
        </dl>
      </div>

      <ItemAdjustmentsLedger summary={order.item_adjustments_summary} adjustments={adjustments} />

      <OrderItemModal
        order={order}
        open={addingItem || !!editingItem}
        item={editingItem}
        onClose={() => {
          setAddingItem(false);
          setEditingItem(null);
        }}
        onDone={() => {
          setAddingItem(false);
          setEditingItem(null);
          onChanged?.();
        }}
      />

      <AdjustItemQuantityModal
        order={order}
        item={adjustingItem}
        onClose={() => setAdjustingItem(null)}
        onDone={() => {
          setAdjustingItem(null);
          onChanged?.();
        }}
      />

      <ConfirmDialog
        open={!!removingItem}
        onClose={() => setRemovingItem(null)}
        onConfirm={removeItem}
        pending={pending}
        danger
        title={removingItem ? `Remove ${removingItem.product_name}?` : 'Remove line item'}
        message={
          removingItem
            ? `${removingItem.quantity} pcs (${formatMoney(removingItem.total_price)}) will be removed from ${order.order_id} and logged as a Removed Later Item on active Bills.`
            : ''
        }
        confirmLabel="Remove item"
        reasonLabel="Reason for removal (shown on bill)"
      />
    </div>
  );
}
