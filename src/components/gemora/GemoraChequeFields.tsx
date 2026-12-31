import React from 'react';
import { CalendarClockIcon } from 'lucide-react';
import { todayISO } from '../../utils/format';
import { Field } from '../ui/Field';
import { inputClass } from '../../utils/styles';

export interface GemoraChequeDraft {
  cheque_number: string;
  bank_name: string;
  branch_name: string;
  account_holder_name: string;
  cheque_date: string;
  available_date: string;
}

export function emptyChequeDraft(): GemoraChequeDraft {
  const today = todayISO(0);
  return {
    cheque_number: '',
    bank_name: '',
    branch_name: '',
    account_holder_name: '',
    cheque_date: today,
    available_date: today
  };
}

export function isChequeDraftValid(c: GemoraChequeDraft): boolean {
  return Boolean(c.cheque_number.trim() && c.bank_name.trim() && c.cheque_date && c.available_date);
}

export function GemoraChequeFields({
  value,
  onChange,
  direction = 'INCOMING'
}: {
  value: GemoraChequeDraft;
  onChange: (next: GemoraChequeDraft) => void;
  direction?: 'INCOMING' | 'OUTGOING';
}) {
  const today = todayISO(0);
  const isPostDated = Boolean(value.available_date && value.available_date > today);
  const set = (k: keyof GemoraChequeDraft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [k]: e.target.value });

  return (
    <div className="space-y-3 rounded-lg border border-line bg-canvas/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink">
          {direction === 'INCOMING' ? 'Incoming cheque details' : 'Outgoing supplier cheque details'}
        </p>
        {isPostDated && (
          <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-medium text-warn">
            <CalendarClockIcon className="h-3 w-3" /> Future-dated (post-dated holding)
          </span>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Cheque number" htmlFor="chq-num" required>
          <input id="chq-num" required className={inputClass} value={value.cheque_number} onChange={set('cheque_number')} />
        </Field>
        <Field label="Bank name" htmlFor="chq-bank" required>
          <input id="chq-bank" required className={inputClass} value={value.bank_name} onChange={set('bank_name')} />
        </Field>
        <Field label="Branch" htmlFor="chq-branch">
          <input id="chq-branch" className={inputClass} value={value.branch_name} onChange={set('branch_name')} />
        </Field>
        <Field label="Account holder name" htmlFor="chq-holder">
          <input id="chq-holder" className={inputClass} value={value.account_holder_name} onChange={set('account_holder_name')} />
        </Field>
        <Field label="Cheque date" htmlFor="chq-date" required>
          <input id="chq-date" type="date" required className={inputClass} value={value.cheque_date} onChange={set('cheque_date')} />
        </Field>
        <Field
          label="Available / clearance date"
          htmlFor="chq-avail"
          required
          hint="Date when funds become available if future-dated."
        >
          <input id="chq-avail" type="date" required className={inputClass} value={value.available_date} onChange={set('available_date')} />
        </Field>
      </div>
    </div>
  );
}
