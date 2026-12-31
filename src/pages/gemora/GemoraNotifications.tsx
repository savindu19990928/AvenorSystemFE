import React, { useState } from 'react';
import { AlertTriangleIcon, CheckCheckIcon, InfoIcon } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type { GemoraAlertsResponse, GemoraNotification, GemoraNotificationFilter } from '../../types/gemora';
import { GEMORA_NOTIFICATION_FILTERS } from '../../data/gemoraWorkflow';
import { formatDate, formatMoney, timeAgo } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { StateMessage } from '../../components/ui/StateMessage';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Tabs } from '../../components/ui/Tabs';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { cx } from '../../utils/styles';

type ViewTab = 'notifications' | 'alerts';
type ReadFilter = 'unread' | 'all';

export function GemoraNotificationsPage() {
  const [view, setView] = useState<ViewTab>('notifications');
  const [payFilter, setPayFilter] = useState<GemoraNotificationFilter>('all');
  const [readFilter, setReadFilter] = useState<ReadFilter>('unread');
  const { run, pending } = useAction();

  const notifications = useApi(
    () =>
      view === 'notifications'
        ? api.list<GemoraNotification>('/api/gemora/notifications/', {
            filter: payFilter,
            is_read: readFilter === 'unread' ? false : undefined
          })
        : Promise.resolve([]),
    [view, payFilter, readFilter]
  );

  const alerts = useApi(
    () =>
      view === 'alerts'
        ? api.get<GemoraAlertsResponse>('/api/gemora/alerts/', { filter: payFilter })
        : Promise.resolve(null),
    [view, payFilter]
  );

  const markRead = async (id: number) => {
    await run(() => api.post(`/api/gemora/notifications/${id}/mark_as_read/`));
    notifications.reload();
  };

  const markAll = async () => {
    await run(() => api.post('/api/gemora/notifications/mark_all_read/'), 'All Gemora notifications marked as read');
    notifications.reload();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Gemora notifications & live alerts"
        description="Completely isolated from Zevora Custom. Filter by all events, incoming shop payments, or outgoing supplier payments."
        actions={
          view === 'notifications' && (
            <Button icon={CheckCheckIcon} onClick={markAll} loading={pending}>
              Mark all read
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<GemoraNotificationFilter>
          label="Notification filter"
          options={GEMORA_NOTIFICATION_FILTERS}
          value={payFilter}
          onChange={setPayFilter}
        />
      </div>

      <Panel flush>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 pt-2">
          <Tabs<ViewTab>
            tabs={[
              { id: 'notifications', label: 'Notifications' },
              { id: 'alerts', label: 'Live alerts' }
            ]}
            active={view}
            onChange={setView}
          />
          {view === 'notifications' && (
            <div className="flex gap-1 pb-2">
              {(['unread', 'all'] as ReadFilter[]).map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setReadFilter(rf)}
                  className={cx(
                    'rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                    readFilter === rf ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'
                  )}
                >
                  {rf}
                </button>
              ))}
            </div>
          )}
        </div>

        {view === 'notifications' && (
          <>
            {notifications.loading && !notifications.data ? (
              <StateMessage kind="loading" />
            ) : notifications.error ? (
              <StateMessage kind="error" message={notifications.error} onRetry={notifications.reload} />
            ) : !notifications.data || notifications.data.length === 0 ? (
              <StateMessage kind="empty" title="No notifications in this filter" message="Try switching the filter or check live alerts." />
            ) : (
              <ul className="divide-y divide-line">
                {notifications.data.map((n) => (
                  <li key={n.id} className={cx('flex items-start gap-4 px-5 py-4', !n.is_read && 'bg-accent-soft/30')}>
                    <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.is_read ? 'bg-transparent' : 'bg-accent')} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-ink">{n.title}</p>
                        <StatusBadge status={n.severity} />
                        {n.category && <StatusBadge status="INFO" label={n.category} />}
                      </div>
                      <p className="mt-1 text-sm text-muted">{n.message}</p>
                      <p className="mt-1 text-xs text-faint">
                        {timeAgo(n.created_at)}
                        {n.reference_id || n.request_number || n.order_id ? ` · ${n.reference_id ?? n.request_number ?? n.order_id}` : ''}
                      </p>
                    </div>
                    {!n.is_read && (
                      <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>
                        Mark read
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {view === 'alerts' && (
          <>
            {alerts.loading && !alerts.data ? (
              <StateMessage kind="loading" />
            ) : alerts.error ? (
              <StateMessage kind="error" message={alerts.error} onRetry={alerts.reload} />
            ) : !alerts.data || !alerts.data.alerts || alerts.data.alerts.length === 0 ? (
              <StateMessage kind="empty" title="No active live alerts" message="Maturing cheques, overdue stages, delayed supplies, and low stock appear here." />
            ) : (
              <ul className="divide-y divide-line">
                {alerts.data.alerts.map((a, idx) => {
                  const Icon = a.severity === 'INFO' ? InfoIcon : AlertTriangleIcon;
                  return (
                    <li key={idx} className="flex items-start gap-3 px-5 py-3.5">
                      <Icon
                        className={cx(
                          'mt-0.5 h-4 w-4 shrink-0',
                          a.severity === 'CRITICAL' ? 'text-danger' : a.severity === 'WARNING' ? 'text-warn' : 'text-info'
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-ink">{a.title}</p>
                          <StatusBadge status={a.severity} />
                          {a.category && <StatusBadge status="INFO" label={a.category} />}
                        </div>
                        <p className="mt-0.5 text-sm text-muted">{a.message}</p>
                        <p className="mt-1 text-xs text-faint">
                          {a.due_date ? `Due: ${formatDate(a.due_date)}` : ''}
                          {a.amount ? ` · ${formatMoney(a.amount)}` : ''}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
