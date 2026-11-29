import React, { useEffect, useState } from 'react';
import type { LineItem, OrderDetail } from '../../types/api';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { formatMoney, itemVariant, toNumber } from '../../utils/format';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { cx, inputClass } from '../../utils/styles';

type AdjustMode = 'add' | 'remove' | 'set';

interface AdjustItemQuantityModalProps {
  order: OrderDetail;
  item: LineItem | null;
  onClose: () => void;
  onDone: () => void;
}

export function AdjustItemQuantityModal({ order, item, onClose, onDone }: AdjustItemQuantityModalProps) {
  const [mode, setMode] = useState<AdjustMode>('add');
  const [count, setCount] = useState('1');
  const [reason, setReason] = useState('');
  const { run, pending, fieldErrors } = useAction();

  useEffect(() => {
    if (!item) return;
    setMode('add');
    setCount('1');
    setReason('');
  }, [item]);

  if (!item || !item.id) return null;

  const currentQty = item.quantity;
  const val = Math.max(0, Math.floor(Number(count || 0)));
  const newQty =
    mode === 'add'
      ? currentQty + val
      : mode === 'remove'
        ? currentQty - val
        : val;
  const delta = newQty - currentQty;
  const amountDelta = delta * toNumber(item.unit_price);

  const invalidRemove = mode === 'remove' && (val < 1 || newQty < 1);
  const invalidAdd = mode === 'add' && val < 1;
  const invalidSet = mode === 'set' && (val < 1 || val === currentQty);
  const disabled = !item.id || invalidRemove || invalidAdd || invalidSet;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || !item.id) return;
    const payload =
      mode === 'add'
        ? { add_quantity: val, reason: reason.trim() }
        : mode === 'remove'
          ? { remove_quantity: val, reason: reason.trim() }
          : { quantity: val, reason: reason.trim() };

    const res = await run(
      () => api.post(`/api/orders/orders/${order.id}/items/${item.id}/adjust-quantity/`, payload),
      `Item count updated (${currentQty} → ${newQty})`
    );
    if (res !== undefined) onDone();
  };

  const { sizes, colours } = itemVariant(item);

  return (
    <Modal
      open={!!item}
      onClose={onClose}
      title="Adjust line item count"
      description={`${item.product_name} (${[colours, sizes].filter(Boolean).join(' · ') || 'Variant'}) · Current qty: ${currentQty}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="adjust-qty-form" loading={pending} disabled={disabled}>
            Apply adjustment
          </Button>
        </>
      }
    >
      <form id="adjust-qty-form" onSubmit={submit} className="space-y-4">
        {order.has_started_production && (
          <div className="rounded-lg border border-warn/30 bg-warn-soft px-3.5 py-2.5 text-xs text-warn">
            Production has already started ({order.status}). This change will be tracked on the Order &amp; Bill ledger as a post-production adjustment.
          </div>
        )}

        <div>
          <span className="mb-1.5 block text-xs font-medium text-ink">Adjustment type</span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'add', label: 'Add (+)' },
                { id: 'remove', label: 'Remove (−)' },
                { id: 'set', label: 'Set exact' }
              ] as { id: AdjustMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMode(opt.id);
                  setCount(opt.id === 'set' ? String(currentQty) : '1');
                }}
                className={cx(
                  'rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                  mode === opt.id ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-ink'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <Field
          label={mode === 'add' ? 'Pieces to add' : mode === 'remove' ? 'Pieces to remove' : 'New total quantity'}
          htmlFor="adj-count"
          required
          error={
            fieldErrors.add_quantity ??
            fieldErrors.remove_quantity ??
            fieldErrors.quantity ??
            (invalidRemove && newQty < 1 ? 'Quantity cannot drop below 1 (use Delete button to remove the entire line item).' : undefined)
          }
        >
          <input
            id="adj-count"
            type="number"
            min={1}
            className={inputClass}
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-3 gap-3 rounded-lg bg-canvas p-3 text-xs">
          <div>
            <p className="text-muted">Previous qty</p>
            <p className="mt-0.5 text-sm font-medium tabular-nums">{currentQty} pcs</p>
          </div>
          <div>
            <p className="text-muted">New qty</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums">
              {newQty} pcs{' '}
              {delta !== 0 && (
                <span className={delta > 0 ? 'text-ok' : 'text-danger'}>({delta > 0 ? `+${delta}` : delta})</span>
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="text-muted">Amount change</p>
            <p className={cx('mt-0.5 text-sm font-semibold tabular-nums', amountDelta >= 0 ? 'text-ink' : 'text-danger')}>
              {amountDelta >= 0 ? '+' : '−'}
              {formatMoney(Math.abs(amountDelta))}
            </p>
          </div>
        </div>

        <Field label="Reason" htmlFor="adj-reason" hint="Displayed in Bills and the Audit timeline">
          <input
            id="adj-reason"
            className={inputClass}
            placeholder={
              mode === 'add'
                ? 'e.g. Customer requested 2 extra shirts after production started'
                : 'e.g. Customer reduced size quantity'
            }
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
