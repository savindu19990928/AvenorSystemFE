import React, { useEffect, useState } from 'react';
import type { Money } from '../../types/api';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { formatMoney, toNumber } from '../../utils/format';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { cx, inputClass } from '../../utils/styles';

export interface SpecialDiscountTarget {
  type: 'order' | 'bill' | 'invoice';
  id: number;
  label: string;
  currentSpecial?: Money;
  currentReason?: string;
  regularDiscount?: Money;
  subtotal?: Money;
  chargesTotal?: number;
  totalAmount?: Money;
  paidAmount?: Money;
}

interface SpecialDiscountModalProps {
  target: SpecialDiscountTarget | null;
  onClose: () => void;
  onDone: () => void;
}

export function SpecialDiscountModal({ target, onClose, onDone }: SpecialDiscountModalProps) {
  const [mode, setMode] = useState<'add' | 'set'>('set');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const { run, pending, fieldErrors } = useAction();

  useEffect(() => {
    if (!target) return;
    const hasExisting = toNumber(target.currentSpecial) > 0;
    setMode(hasExisting ? 'add' : 'set');
    setAmount('');
    setReason('');
  }, [target]);

  if (!target) return null;

  const currentSpecial = toNumber(target.currentSpecial);
  const regularDiscount = toNumber(target.regularDiscount);
  const entered = toNumber(amount);
  const newSpecial = mode === 'add' ? currentSpecial + entered : entered;

  const grossMinusRegular =
    target.subtotal !== undefined
      ? toNumber(target.subtotal) + (target.chargesTotal ?? 0) - regularDiscount
      : toNumber(target.totalAmount) + currentSpecial;

  const rawProjectedTotal = grossMinusRegular - newSpecial;
  const projectedTotal = Math.max(0, rawProjectedTotal);
  const paid = toNumber(target.paidAmount);
  const projectedBalance = Math.max(0, projectedTotal - paid);
  const projectedOverpaid = Math.max(0, paid - projectedTotal);

  const invalidAmount =
    amount === '' ||
    (mode === 'add' ? entered <= 0 : entered < 0) ||
    rawProjectedTotal < 0;

  const endpoint =
    target.type === 'order'
      ? `/api/orders/orders/${target.id}/special-discount/`
      : target.type === 'bill'
        ? `/api/billing/bills/${target.id}/special-discount/`
        : `/api/billing/invoices/${target.id}/special-discount/`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (invalidAmount) return;

    const payload =
      mode === 'add'
        ? { additional_amount: entered.toFixed(2), mode: 'add', reason: reason.trim() }
        : { amount: entered.toFixed(2), mode: 'set', reason: reason.trim() };

    const res = await run(
      () => api.post(endpoint, payload),
      'Special discount applied & Order / Bills / Invoices synced'
    );
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title={
        currentSpecial > 0
          ? `Additional special discount · ${target.label}`
          : `Grant special discount · ${target.label}`
      }
      description="Available after order completion (Admin only). Automatically synchronizes Order, Invoices, and active Bills."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="special-discount-form" loading={pending} disabled={invalidAmount}>
            Apply discount
          </Button>
        </>
      }
    >
      <form id="special-discount-form" onSubmit={submit} className="space-y-4">
        {currentSpecial > 0 && (
          <div className="rounded-lg border border-line bg-canvas p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Existing special discount</span>
              <span className="font-semibold text-ok tabular-nums">{formatMoney(currentSpecial)}</span>
            </div>
            {target.currentReason && (
              <p className="mt-1 text-muted">Reason history: {target.currentReason}</p>
            )}
          </div>
        )}

        <div>
          <span className="mb-1.5 block text-xs font-medium text-ink">Discount mode</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('add')}
              className={cx(
                'rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                mode === 'add' ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-ink'
              )}
            >
              Add another discount (+ Rs.)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('set');
                if (!amount && currentSpecial > 0) setAmount(String(currentSpecial));
              }}
              className={cx(
                'rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                mode === 'set' ? 'border-accent bg-accent/10 text-accent' : 'border-line text-muted hover:text-ink'
              )}
            >
              Set total special discount
            </button>
          </div>
        </div>

        <Field
          label={mode === 'add' ? 'Additional special discount amount (Rs.)' : 'Total special discount amount (Rs.)'}
          htmlFor="sd-amount"
          required
          error={
            fieldErrors.amount ??
            fieldErrors.additional_amount ??
            fieldErrors.special_discount_amount ??
            (rawProjectedTotal < 0 ? 'Combined discounts exceed total billable amount.' : undefined)
          }
        >
          <input
            id="sd-amount"
            type="number"
            min={mode === 'add' ? '0.01' : '0'}
            step="0.01"
            required
            className={inputClass}
            placeholder={mode === 'add' ? '500.00' : '1500.00'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>

        <Field
          label="Reason"
          htmlFor="sd-reason"
          hint={mode === 'add' ? 'Appended to existing special discount reason' : 'Recorded on Order, Bill & Audit log'}
          error={fieldErrors.reason}
        >
          <input
            id="sd-reason"
            className={inputClass}
            placeholder={
              mode === 'add'
                ? 'e.g. Goodwill packaging adjustment after delivery'
                : 'e.g. Post-completion VIP loyalty concession'
            }
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>

        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-canvas p-3.5 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-muted">Special total</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ok tabular-nums">{formatMoney(newSpecial)}</dd>
          </div>
          <div>
            <dt className="text-muted">All discounts</dt>
            <dd className="mt-0.5 text-sm font-medium tabular-nums">{formatMoney(regularDiscount + newSpecial)}</dd>
          </div>
          <div>
            <dt className="text-muted">New order total</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums">{formatMoney(projectedTotal)}</dd>
          </div>
          <div>
            <dt className="text-muted">{projectedOverpaid > 0 ? 'Overpaid credit' : 'New balance'}</dt>
            <dd
              className={cx(
                'mt-0.5 text-sm font-semibold tabular-nums',
                projectedOverpaid > 0 ? 'text-warn' : projectedBalance === 0 ? 'text-ok' : 'text-ink'
              )}
            >
              {formatMoney(projectedOverpaid > 0 ? projectedOverpaid : projectedBalance)}
            </dd>
          </div>
        </dl>

        {projectedOverpaid > 0 && (
          <p className="text-xs text-warn">
            Paid to date ({formatMoney(paid)}) will exceed the discounted order total by {formatMoney(projectedOverpaid)}. Balance clamps to Rs. 0.00 and overpaid credit is tracked on the Order, Invoice, and Bill.
          </p>
        )}
      </form>
    </Modal>
  );
}
