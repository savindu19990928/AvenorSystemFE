import React, { useState } from 'react';
import type { GemoraProductionStage } from '../../types/gemora';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { useAuth } from '../../contexts/AuthContext';
import { formatNumber } from '../../utils/format';
import { semiFinishedCount, stageLabel } from '../../utils/production';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { cx, inputClass } from '../../utils/styles';

interface GemoraStageActionModalProps {
  stage: GemoraProductionStage | null;
  next?: GemoraProductionStage | null;
  mode: 'start' | 'complete';
  onClose: () => void;
  onDone: () => void;
}

export function GemoraStageActionModal(props: GemoraStageActionModalProps) {
  if (!props.stage) return null;
  return <GemoraStageActionModalContent key={`${props.stage.id}-${props.mode}`} {...props} stage={props.stage} />;
}

function GemoraStageActionModalContent({
  stage,
  next = null,
  mode,
  onClose,
  onDone
}: GemoraStageActionModalProps & { stage: GemoraProductionStage }) {
  const { user } = useAuth();
  const [completed, setCompleted] = useState(String(stage.target_quantity ?? ''));
  const [extra, setExtra] = useState('0');
  const [damaged, setDamaged] = useState('0');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const { run, pending } = useAction();

  const name = stage ? (stage.stage_name_display ?? stageLabel(stage.stage_name)) : '';
  const nextName = next ? (next.stage_name_display ?? stageLabel(next.stage_name)) : null;

  const toInt = (v: string) => Math.max(0, Math.floor(Number(v || 0)));
  const good = toInt(completed);
  const extraN = toInt(extra);
  const damagedN = toInt(damaged);
  const netExtra = semiFinishedCount(extraN, damagedN);
  const damageBeyondExtra = Math.max(0, damagedN - extraN);
  const needsReason = damagedN > 0;
  const target = stage?.target_quantity ?? 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stage?.id) return;
    const res =
      mode === 'start'
        ? await run(
            () => api.post(`/api/gemora/production-stages/${stage.id}/start/`, { staff_id: user?.id, notes }),
            `${name} started`
          )
        : await run(
            () =>
              api.post(`/api/gemora/production-stages/${stage.id}/complete/`, {
                completed_quantity: good,
                extra_quantity: extraN,
                extra_pieces: extraN,
                damaged_quantity: damagedN,
                damaged_reason: reason,
                quantity_to_inventory: netExtra,
                quantity_to_next_stage: good,
                notes
              }),
            netExtra > 0
              ? `${name} completed · ${formatNumber(netExtra)} stored in extra cutting stock`
              : `${name} completed`
          );
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open={!!stage}
      onClose={onClose}
      size={mode === 'complete' ? 'lg' : undefined}
      title={mode === 'start' ? `Start ${name}` : `Complete ${name}`}
      description={
        mode === 'start'
          ? stage?.stage_name === 'CUTTING'
            ? 'Starting cutting issues reserved stock from Gemora Finished Stock.'
            : `Assigned to ${user?.username ?? 'you'}.`
          : nextName
          ? `${formatNumber(target)} needed. Order pieces move to ${nextName}; net extras go to Gemora Extra Cutting Stock.`
          : `${formatNumber(target)} needed. Completing this final stage marks the order READY FOR DELIVERY.`
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="gemora-stage-form"
            loading={pending}
            disabled={mode === 'complete' && (completed === '' || (needsReason && !reason.trim()))}
          >
            {mode === 'start' ? 'Start stage' : 'Record completion'}
          </Button>
        </>
      }
    >
      <form id="gemora-stage-form" onSubmit={submit} className="space-y-4">
        {mode === 'complete' && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Completed quantity" htmlFor="gsg-done" hint={target ? `${formatNumber(target)} needed` : undefined} required>
                <input id="gsg-done" type="number" min={0} required className={inputClass} value={completed} onChange={(e) => setCompleted(e.target.value)} />
              </Field>
              <Field label="Extra quantity" htmlFor="gsg-extra" hint="Beyond target">
                <input id="gsg-extra" type="number" min={0} className={inputClass} value={extra} onChange={(e) => setExtra(e.target.value)} />
              </Field>
              <Field label="Damaged quantity" htmlFor="gsg-dmg">
                <input id="gsg-dmg" type="number" min={0} className={inputClass} value={damaged} onChange={(e) => setDamaged(e.target.value)} />
              </Field>
            </div>
            {needsReason && (
              <Field label="Damage reason" htmlFor="gsg-reason" required>
                <input id="gsg-reason" required className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
            )}
            {(extraN > 0 || damagedN > 0) && (
              <div className="rounded-lg border border-line px-3 py-2.5 text-sm">
                <p className="text-xs font-medium text-muted">Net extra cutting stock</p>
                <p className="mt-1 tabular-nums">
                  {formatNumber(extraN)} extra − {formatNumber(damagedN)} damaged ={' '}
                  <span className={cx('font-semibold', netExtra > 0 ? 'text-accent' : 'text-muted')}>
                    {formatNumber(netExtra)} saved to extra cutting
                  </span>
                </p>
                {damageBeyondExtra > 0 && (
                  <p className="mt-1.5 text-xs text-warn">
                    Damage exceeds extras by {formatNumber(damageBeyondExtra)}. Next stage will be restricted to fetching up to {formatNumber(damageBeyondExtra)} extra cutting pieces.
                  </p>
                )}
              </div>
            )}
          </>
        )}
        <Field label="Notes" htmlFor="gsg-notes">
          <textarea id="gsg-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
