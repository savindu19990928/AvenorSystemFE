import React from 'react';
import { PlusIcon, Trash2Icon } from 'lucide-react';
import type { GemoraPaymentStageTemplate } from '../../types/gemora';
import { formatMoney } from '../../utils/format';
import { Button } from '../ui/Button';
import { cx, inputClass } from '../../utils/styles';

interface GemoraPaymentStagesEditorProps {
  stages: GemoraPaymentStageTemplate[];
  onChange: (next: GemoraPaymentStageTemplate[]) => void;
  showDueDates?: boolean;
  orderTotal?: number;
  label?: string;
}

export function GemoraPaymentStagesEditor({
  stages,
  onChange,
  showDueDates = false,
  orderTotal,
  label = 'Payment stages'
}: GemoraPaymentStagesEditorProps) {
  const totalPct = stages.reduce((s, st) => s + Number(st.percentage || 0), 0);
  const roundedPct = Math.round(totalPct * 100) / 100;

  const update = (idx: number, patch: Partial<GemoraPaymentStageTemplate>) => {
    onChange(stages.map((st, i) => (i === idx ? { ...st, ...patch } : st)));
  };

  const add = () => {
    const remaining = Math.max(0, 100 - roundedPct);
    onChange([...stages, { stage_name: `Stage ${stages.length + 1}`, percentage: remaining || 0, due_date: '' }]);
  };

  const remove = (idx: number) => {
    onChange(stages.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-ink">{label}</p>
        <div className="flex items-center gap-3">
          {stages.length > 0 && (
            <span className={cx('text-xs font-medium tabular-nums', roundedPct === 100 ? 'text-ok' : 'text-warn')}>
              Total: {roundedPct}%{roundedPct !== 100 ? ' (should equal 100%)' : ''}
            </span>
          )}
          <Button type="button" size="sm" icon={PlusIcon} onClick={add}>
            Add stage
          </Button>
        </div>
      </div>

      {stages.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong px-3 py-2.5 text-xs text-muted">
          No custom stages set. Defaults to the shop&apos;s stage template if configured.
        </p>
      ) : (
        <div className="space-y-2">
          {stages.map((st, idx) => {
            const amt = orderTotal ? (orderTotal * Number(st.percentage || 0)) / 100 : null;
            return (
              <div
                key={idx}
                className={cx(
                  'grid items-center gap-2 rounded-lg border border-line bg-canvas/50 p-2',
                  showDueDates ? 'sm:grid-cols-[1fr_100px_150px_auto_36px]' : 'sm:grid-cols-[1fr_100px_auto_36px]'
                )}
              >
                <input
                  placeholder="Stage name (e.g. Advance 40%)"
                  className={inputClass}
                  value={st.stage_name}
                  onChange={(e) => update(idx, { stage_name: e.target.value })}
                />
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    placeholder="%"
                    className={cx(inputClass, 'pr-7 text-right tabular-nums')}
                    value={st.percentage}
                    onChange={(e) => update(idx, { percentage: e.target.value === '' ? '' : Number(e.target.value) })}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-faint">%</span>
                </div>
                {showDueDates && (
                  <input
                    type="date"
                    className={inputClass}
                    value={st.due_date ?? ''}
                    onChange={(e) => update(idx, { due_date: e.target.value })}
                  />
                )}
                <span className="min-w-[84px] text-right text-xs font-medium text-muted tabular-nums">
                  {amt !== null ? formatMoney(amt) : ''}
                </span>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  aria-label="Remove stage"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-faint hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2Icon className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
