import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FactoryIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type { ProductionStage } from '../../types/api';
import type { GemoraOrderRequest, GemoraProductionJob, GemoraProductionStage } from '../../types/gemora';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { StateMessage } from '../../components/ui/StateMessage';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Tabs } from '../../components/ui/Tabs';
import { StageTrack } from '../../components/production/StageTrack';
import { GemoraStageActionModal } from '../../components/gemora/GemoraStageActionModal';
import { GemoraAddExtraCuttingModal } from '../../components/gemora/GemoraAddExtraCuttingModal';
import { inputClass } from '../../utils/styles';

type Filter = 'active' | 'COMPLETED' | 'all';

export function GemoraProductionPage() {
  const { hasRole } = useAuth();
  const canAct = hasRole('ADMIN', 'PRODUCTION');
  const [filter, setFilter] = useState<Filter>('active');
  const [initOpen, setInitOpen] = useState(false);
  const [initReqId, setInitReqId] = useState('');
  const [stageModal, setStageModal] = useState<{ s: GemoraProductionStage; next: GemoraProductionStage | null; mode: 'start' | 'complete' } | null>(null);
  const [extraModal, setExtraModal] = useState<GemoraProductionStage | null>(null);
  const { run, pending } = useAction();

  const { data, loading, error, reload } = useApi(() => api.list<GemoraProductionJob>('/api/gemora/production-jobs/'), []);
  const approvedReqs = useApi(
    () => (initOpen ? api.list<GemoraOrderRequest>('/api/gemora/order-requests/', { status: 'APPROVED' }) : Promise.resolve([])),
    [initOpen]
  );

  const jobs = (data ?? []).filter((j) =>
    filter === 'all' ? true : filter === 'COMPLETED' ? j.status === 'COMPLETED' : j.status !== 'COMPLETED'
  );

  const initialize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initReqId) return;
    const res = await run(
      () => api.post('/api/gemora/production-jobs/initialize/', { order_request_id: Number(initReqId) }),
      'Gemora production job initialized'
    );
    if (res !== undefined) {
      setInitOpen(false);
      setInitReqId('');
      reload();
    }
  };

  return (
    <div>
      <PageHeader
        title="Gemora production floor"
        description="Same configurable stage workflow as Zevora Custom. Surplus net output routes into Gemora extra cutting stock; completing the final stage prepares delivery."
        actions={
          canAct && (
            <Button variant="primary" icon={FactoryIcon} onClick={() => setInitOpen(true)}>
              Start job
            </Button>
          )
        }
      />
      <div className="mb-4">
        <Tabs<Filter>
          tabs={[
            { id: 'active', label: 'In progress' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'all', label: 'All' }
          ]}
          active={filter}
          onChange={setFilter}
        />
      </div>

      {loading && !data ? (
        <StateMessage kind="loading" />
      ) : error ? (
        <StateMessage kind="error" message={error} onRetry={reload} />
      ) : jobs.length === 0 ? (
        <Panel>
          <StateMessage kind="empty" title="No Gemora production jobs" message="Approve a shop order request to initialize its production job." />
        </Panel>
      ) : (
        <div className="space-y-4">
          {jobs.map((j) => {
            const rawStages = j.stages ?? [];
            const mappedStages: ProductionStage[] = rawStages.map((s) => ({
              id: s.id,
              production_job: s.production_job,
              stage_name: s.stage_name,
              stage_name_display: s.stage_name_display,
              sequence_order: s.sequence_order,
              target_quantity: s.target_quantity,
              input_quantity: s.input_quantity,
              completed_quantity: s.completed_quantity,
              extra_quantity: s.extra_quantity,
              extra_pieces: s.extra_pieces ?? s.extra_quantity,
              damaged_quantity: s.damaged_quantity,
              damaged_reason: s.damaged_reason,
              quantity_to_inventory: s.quantity_to_inventory,
              quantity_to_next_stage: s.quantity_to_next_stage,
              missing_quantity: s.missing_quantity,
              status: s.status,
              assigned_staff_name: s.assigned_staff_name,
              start_time: s.start_time,
              completion_time: s.completion_time,
              notes: s.notes
            }));
            const findRaw = (ps: ProductionStage | null) => (ps ? rawStages.find((x) => x.id === ps.id) ?? null : null);

            return (
              <Panel
                key={j.id}
                title={j.request_number ?? j.job_number ?? `Job #${j.id}`}
                description={j.shop_name}
                actions={
                  <div className="flex items-center gap-2">
                    <StatusBadge status={j.status} />
                    {j.order_request && (
                      <Link to={`/gemora/order-requests/${j.order_request}`} className="text-xs font-medium text-accent hover:underline">
                        Open request
                      </Link>
                    )}
                  </div>
                }
              >
                <StageTrack
                  stages={mappedStages}
                  canAct={canAct}
                  onStart={(s) => {
                    const raw = findRaw(s);
                    if (raw) setStageModal({ s: raw, next: null, mode: 'start' });
                  }}
                  onComplete={(s, next) => {
                    const raw = findRaw(s);
                    if (raw) setStageModal({ s: raw, next: findRaw(next), mode: 'complete' });
                  }}
                  onAddWip={(s) => {
                    const raw = findRaw(s);
                    if (raw) setExtraModal(raw);
                  }}
                />
              </Panel>
            );
          })}
        </div>
      )}

      <Modal
        open={initOpen}
        onClose={() => setInitOpen(false)}
        title="Initialize Gemora production job"
        footer={
          <>
            <Button onClick={() => setInitOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="gpj-init" loading={pending} disabled={!initReqId}>
              Create job
            </Button>
          </>
        }
      >
        <form id="gpj-init" onSubmit={initialize}>
          <Field label="Approved order request" htmlFor="gpj-req" required>
            <select id="gpj-req" required className={inputClass} value={initReqId} onChange={(e) => setInitReqId(e.target.value)}>
              <option value="">Select approved request…</option>
              {(approvedReqs.data ?? []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.request_number} — {r.shop_name}
                </option>
              ))}
            </select>
          </Field>
        </form>
      </Modal>

      <GemoraStageActionModal
        stage={stageModal?.s ?? null}
        next={stageModal?.next ?? null}
        mode={stageModal?.mode ?? 'start'}
        onClose={() => setStageModal(null)}
        onDone={() => {
          setStageModal(null);
          reload();
        }}
      />

      <GemoraAddExtraCuttingModal
        stage={extraModal}
        onClose={() => setExtraModal(null)}
        onDone={() => {
          setExtraModal(null);
          reload();
        }}
      />
    </div>
  );
}
