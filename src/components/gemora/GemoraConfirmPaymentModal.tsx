import React, { useState } from 'react';
import { ShieldCheckIcon } from 'lucide-react';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { formatMoney } from '../../utils/format';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { inputClass } from '../../utils/styles';

interface GemoraConfirmPaymentModalProps {
  open: boolean;
  title: string;
  amount?: string | number | null;
  endpoint: string | null;
  successMessage?: string;
  onClose: () => void;
  onDone: () => void;
}

/**
 * Enforces Gemora's critical accounting rule:
 * Payments & cheques can ONLY be confirmed once money is physically on the account (`money_on_account: true`).
 */
export function GemoraConfirmPaymentModal(props: GemoraConfirmPaymentModalProps) {
  if (!props.open) return null;
  return <GemoraConfirmPaymentModalContent key={`${props.endpoint}-${props.title}`} {...props} />;
}

function GemoraConfirmPaymentModalContent({
  title,
  amount,
  endpoint,
  successMessage = 'Payment confirmed — funds verified on account',
  onClose,
  onDone
}: GemoraConfirmPaymentModalProps) {
  const [moneyOnAccount, setMoneyOnAccount] = useState(false);
  const [bankRef, setBankRef] = useState('');
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!endpoint || !moneyOnAccount) return;
    const res = await run(
      () =>
        api.post(endpoint, {
          money_on_account: true,
          bank_account_reference: bankRef.trim(),
          notes: notes.trim()
        }),
      successMessage
    );
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description="Gemora balances are updated only after funds have physically arrived on the account."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gemora-confirm-pay" loading={pending} disabled={!moneyOnAccount}>
            Confirm money on account
          </Button>
        </>
      }
    >
      <form id="gemora-confirm-pay" onSubmit={submit} className="space-y-4">
        {amount !== undefined && amount !== null && (
          <div className="rounded-lg bg-canvas px-4 py-3">
            <p className="text-xs text-muted">Amount to confirm</p>
            <p className="text-2xl font-semibold text-ink tabular-nums">{formatMoney(amount)}</p>
          </div>
        )}

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-accent/30 bg-accent-soft/40 p-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={moneyOnAccount}
            onChange={(e) => setMoneyOnAccount(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-line accent-[#1f6f5c]"
          />
          <span>
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheckIcon className="h-4 w-4 text-accent" />I confirm the money has arrived on the bank account
            </span>
            <span className="mt-0.5 block text-xs text-muted">
              Required before confirming incoming payments, supplier payments, or clearing cheques.
            </span>
          </span>
        </label>

        <Field label="Bank account reference" htmlFor="cp-ref" hint="Optional deposit slip or statement reference">
          <input id="cp-ref" className={inputClass} value={bankRef} onChange={(e) => setBankRef(e.target.value)} />
        </Field>
        <Field label="Notes" htmlFor="cp-notes">
          <textarea id="cp-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
