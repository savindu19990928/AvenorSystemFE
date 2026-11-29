import React, { useEffect, useState } from 'react';
import type { OrderDetail } from '../../types/api';
import type { OrderResourceUsage } from '../../types/resources';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { formatMoney, toNumber } from '../../utils/format';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { inputClass } from '../../utils/styles';

interface EditOrderResourceModalProps {
  order: OrderDetail;
  usage: OrderResourceUsage | null;
  onClose: () => void;
  onDone: () => void;
}

export function EditOrderResourceModal({ order, usage, onClose, onDone }: EditOrderResourceModalProps) {
  const [qty, setQty] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [itemId, setItemId] = useState('');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const { run, pending, fieldErrors } = useAction();

  useEffect(() => {
    if (!usage) return;
    setQty(String(usage.quantity_used));
    setUnitCost(String(usage.unit_cost));
    setItemId(usage.order_item ? String(usage.order_item) : '');
    setNotes(usage.notes ?? '');
    setReason('');
  }, [usage]);

  if (!usage) return null;

  const qtyNum = toNumber(qty);
  const costNum = toNumber(unitCost);
  const total = qtyNum * costNum;
  const delta = qtyNum - toNumber(usage.quantity_used);
  const valid = qtyNum > 0 && costNum >= 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const res = await run(
      () =>
        api.patch(`/api/orders/orders/${order.id}/resources/${usage.id}/`, {
          quantity_used: qtyNum.toFixed(2),
          unit_cost: costNum.toFixed(2),
          order_item: itemId ? Number(itemId) : null,
          notes: notes.trim(),
          reason: reason.trim()
        }),
      `${usage.resource_name} updated & stock delta adjusted`
    );
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open={!!usage}
      onClose={onClose}
      title={`Edit material · ${usage.resource_name}`}
      description="Warehouse stock is automatically adjusted for the quantity difference."
      footer={
        <>
          <span className="mr-auto self-center text-sm text-muted">
            Cost <span className="font-semibold tabular-nums text-ink">{formatMoney(total)}</span>
            {delta !== 0 && (
              <span className="ml-2 text-xs text-accent">
                ({delta > 0 ? `+${delta.toFixed(2)} used` : `${Math.abs(delta).toFixed(2)} returned`})
              </span>
            )}
          </span>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="edit-order-resource-form" loading={pending} disabled={!valid}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="edit-order-resource-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={`Quantity used (${usage.unit_of_measurement})`}
            htmlFor="eor-qty"
            required
            error={fieldErrors.quantity_used}
          >
            <input
              id="eor-qty"
              type="number"
              min="0.01"
              step="0.01"
              required
              className={inputClass}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </Field>
          <Field label="Unit cost (Rs.)" htmlFor="eor-cost" required error={fieldErrors.unit_cost}>
            <input
              id="eor-cost"
              type="number"
              min={0}
              step="0.01"
              required
              className={inputClass}
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Applies to line item" htmlFor="eor-item" error={fieldErrors.order_item}>
          <select id="eor-item" className={inputClass} value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">Whole order</option>
            {order.items.filter((i) => i.id).map((i) => (
              <option key={i.id} value={i.id}>
                {i.product_name} · {i.quantity} pcs
              </option>
            ))}
          </select>
        </Field>
        <Field label="Notes" htmlFor="eor-notes" error={fieldErrors.notes}>
          <input id="eor-notes" className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Field label="Audit reason" htmlFor="eor-reason">
          <input
            id="eor-reason"
            className={inputClass}
            placeholder="e.g. Adjusted fabric weight for added shirts"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
