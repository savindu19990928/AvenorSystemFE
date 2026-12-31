import React, { useState } from 'react';
import { AlertTriangleIcon } from 'lucide-react';
import type { GemoraExtraCutting, GemoraProductionStage } from '../../types/gemora';
import { api } from '../../utils/api';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { formatNumber } from '../../utils/format';
import { stageLabel } from '../../utils/production';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { cx, inputClass } from '../../utils/styles';

export function GemoraAddExtraCuttingModal({
  stage,
  onClose,
  onDone
}: {
  stage: GemoraProductionStage | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [qtys, setQtys] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();

  const { data, loading, error, reload } = useApi(
    () => (stage ? api.list<GemoraExtraCutting>('/api/gemora/extra-cuttings/') : Promise.resolve([])),
    [stage?.id]
  );

  if (!stage) return null;

  const available = (data ?? []).filter((b) => b.quantity_available > 0 && b.status !== 'SCRAPPED');
  const missingLimit =
    stage.missing_quantity !== undefined && stage.missing_quantity !== null && stage.is_missing_restricted
      ? stage.missing_quantity
      : null;

  const picks = available
    .map((item) => ({ item, quantity: Math.floor(Number(qtys[item.id] || 0)) }))
    .filter((p) => p.quantity > 0);
  const total = picks.reduce((s, p) => s + p.quantity, 0);
  const exceeds = missingLimit !== null && total > missingLimit;
  const valid = picks.length > 0 && !exceeds && picks.every((p) => p.quantity <= p.item.quantity_available);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const payload =
      picks.length === 1
        ? { extra_cutting_id: picks[0].item.id, quantity: picks[0].quantity, notes: notes.trim() }
        : {
            allocations: picks.map((p) => ({ extra_cutting_id: p.item.id, quantity: p.quantity })),
            notes: notes.trim()
          };
    const res = await run(
      () => api.post(`/api/gemora/production-stages/${stage.id}/add-extra-cutting/`, payload),
      `Added ${formatNumber(total)} extra cutting pieces to ${stageLabel(stage.stage_name)}`
    );
    if (res !== undefined) {
      setQtys({});
      setNotes('');
      onDone();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Pull extra cutting into ${stage.stage_name_display ?? stageLabel(stage.stage_name)}`}
      description="Allocate available Gemora extra cutting batches into this production stage."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gemora-add-xcut" loading={pending} disabled={!valid}>
            Add {total > 0 ? formatNumber(total) : ''} pieces
          </Button>
        </>
      }
    >
      <form id="gemora-add-xcut" onSubmit={submit} className="space-y-4">
        {missingLimit !== null && (
          <div className="flex items-start gap-2 rounded-lg border border-warn/40 bg-warn-soft/50 px-3 py-2 text-xs text-warn">
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Missing-quantity restriction active: you may pull up to <strong>{formatNumber(missingLimit)}</strong> pieces.
            </span>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-muted">Loading extra cutting batches…</p>
        ) : error ? (
          <p className="text-sm text-danger">
            {error}{' '}
            <button type="button" className="underline" onClick={reload}>
              Retry
            </button>
          </p>
        ) : available.length === 0 ? (
          <p className="rounded-lg bg-canvas px-3 py-3 text-xs text-muted">No extra cutting stock available.</p>
        ) : (
          <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {available.map((b) => (
              <li key={b.id} className={cx('flex items-center gap-3 px-3 py-2.5', Number(qtys[b.id] || 0) > 0 && 'bg-accent-soft/40')}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    <span className="mr-1.5 font-mono text-xs text-accent">{b.batch_id ?? b.cutting_batch_id ?? `#${b.id}`}</span>
                    {b.product_name ?? `Product #${b.product}`}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {[b.style_number, b.size, b.color, b.stage_completed].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="whitespace-nowrap text-xs text-muted tabular-nums">
                  {formatNumber(b.quantity_available)} avail.
                </span>
                <input
                  type="number"
                  min={0}
                  max={b.quantity_available}
                  className={cx(inputClass, 'w-20 py-1.5 text-right tabular-nums')}
                  placeholder="0"
                  value={qtys[b.id] ?? ''}
                  onChange={(e) => setQtys((prev) => ({ ...prev, [b.id]: e.target.value }))}
                />
              </li>
            ))}
          </ul>
        )}

        {exceeds && (
          <p className="text-xs font-medium text-danger">
            Selected {formatNumber(total)} exceeds allowed missing count ({formatNumber(missingLimit ?? 0)}).
          </p>
        )}

        <Field label="Notes" htmlFor="gxc-notes">
          <textarea id="gxc-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
