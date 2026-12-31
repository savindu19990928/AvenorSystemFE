import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangleIcon, ArrowRightIcon, CheckCircle2Icon, InfoIcon, PlusIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../utils/api';
import type {
  GemoraAlertsResponse,
  GemoraDashboardReport,
  GemoraNotificationFilter,
  GemoraOrderRequest,
  GemoraProductVariant,
  GemoraStock
} from '../../types/gemora';
import { GEMORA_NOTIFICATION_FILTERS } from '../../data/gemoraWorkflow';
import { formatDate, formatMoney, formatNumber, humanize } from '../../utils/format';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { StateMessage } from '../../components/ui/StateMessage';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { BarcodeLookupBar } from '../../components/gemora/BarcodeLookupBar';
import { cx } from '../../utils/styles';

export function GemoraDashboard() {
  const navigate = useNavigate();
  const { user, role, isSuperuser, hasRole } = useAuth();
  const isSalesman = role === 'SALESMAN' && !isSuperuser;
  const isExec = isSuperuser || hasRole('ADMIN', 'ACCOUNTS');

  const [alertFilter, setAlertFilter] = useState<GemoraNotificationFilter>('all');
  const [scanned, setScanned] = useState<GemoraProductVariant | null>(null);

  const dash = useApi(
    () => (isExec ? api.get<GemoraDashboardReport>('/api/gemora/reports/dashboard/') : Promise.resolve(null)),
    [isExec]
  );
  const alerts = useApi(
    () => api.get<GemoraAlertsResponse>('/api/gemora/alerts/', { filter: alertFilter }),
    [alertFilter]
  );
  const requests = useApi(
    () => api.list<GemoraOrderRequest>('/api/gemora/order-requests/'),
    []
  );
  const stocks = useApi(
    () => (isSalesman ? api.list<GemoraStock>('/api/gemora/stocks/') : Promise.resolve([])),
    [isSalesman]
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const d = dash.data;
  const statusMap = d?.orders_by_status ?? {};

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{formatDate(new Date().toISOString())} · Gemora Wholesale</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
            {greeting}{user?.first_name ? `, ${user.first_name}` : ''}
          </h1>
        </div>
        {(isSalesman || hasRole('ADMIN', 'SALES')) && (
          <Button variant="primary" icon={PlusIcon} onClick={() => navigate('/gemora/order-requests')}>
            New shop request
          </Button>
        )}
      </header>

      {isSalesman && (
        <Panel title="Quick barcode lookup" description="Scan a garment variant barcode to check live availability and submit a shop request.">
          <BarcodeLookupBar onFound={setScanned} />
          {scanned && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent-soft/40 px-4 py-3 text-sm">
              <div>
                <span className="font-mono text-xs font-semibold text-accent">{scanned.style_number}</span>{' '}
                <strong>{scanned.product_name}</strong> ({scanned.size} / {scanned.color}) ·{' '}
                <span className="text-muted">Available: <strong>{formatNumber(scanned.stock?.available_quantity ?? 0)}</strong></span>
              </div>
              <Button size="sm" variant="primary" onClick={() => navigate(`/gemora/order-requests?variant=${scanned.id}`)}>
                Request for shop
              </Button>
            </div>
          )}
        </Panel>
      )}

      {isExec && d && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Panel><p className="text-xs text-muted">Arrived income</p><p className="mt-1 text-2xl font-semibold text-ok tabular-nums">{formatMoney(d.arrived_income ?? d.total_arrived_income ?? 0)}</p></Panel>
          <Panel><p className="text-xs text-muted">Pending incoming</p><p className="mt-1 text-2xl font-semibold text-warn tabular-nums">{formatMoney(d.pending_incoming ?? d.total_pending_incoming ?? 0)}</p></Panel>
          <Panel><p className="text-xs text-muted">Pending outgoing</p><p className="mt-1 text-2xl font-semibold text-danger tabular-nums">{formatMoney(d.pending_outgoing ?? d.total_pending_outgoing ?? 0)}</p></Panel>
          <Panel><p className="text-xs text-muted">Actual cash profit</p><p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{formatMoney(d.actual_cash_profit ?? d.estimated_profit ?? 0)}</p></Panel>
          <Panel><p className="text-xs text-muted">Wholesale shops</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(d.total_shops ?? 0)}</p></Panel>
          <Panel><p className="text-xs text-muted">Orders / units</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(d.total_orders ?? d.total_order_requests ?? 0)} / {formatNumber(d.total_units ?? 0)}</p></Panel>
          <Panel><p className="text-xs text-muted">Low stock variants</p><p className="mt-1 text-xl font-semibold text-warn tabular-nums">{formatNumber(d.low_stock_count ?? 0)}</p></Panel>
          <Panel><p className="text-xs text-muted">Samples / active deliveries</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(d.pending_sample_requests ?? 0)} / {formatNumber(d.active_deliveries ?? 0)}</p></Panel>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          title="Live alerts"
          description="Cheques, overdue stages, supplies, and stock"
          className="xl:col-span-2"
          flush
          actions={
            <SegmentedControl<GemoraNotificationFilter>
              label="Filter alerts"
              options={GEMORA_NOTIFICATION_FILTERS}
              value={alertFilter}
              onChange={setAlertFilter}
            />
          }
        >
          {alerts.loading && !alerts.data ? (
            <StateMessage kind="loading" />
          ) : alerts.error ? (
            <StateMessage kind="error" message={alerts.error} onRetry={alerts.reload} />
          ) : !alerts.data || alerts.data.alerts.length === 0 ? (
            <div className="flex items-center gap-3 px-5 py-8 text-sm text-muted">
              <CheckCircle2Icon className="h-5 w-5 text-ok" />
              All clear in this filter.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {alerts.data.alerts.slice(0, 8).map((a, idx) => {
                const Icon = a.severity === 'INFO' ? InfoIcon : AlertTriangleIcon;
                return (
                  <li key={idx} className="flex items-start gap-3 px-5 py-3">
                    <Icon className={cx('mt-0.5 h-4 w-4 shrink-0', a.severity === 'CRITICAL' ? 'text-danger' : a.severity === 'WARNING' ? 'text-warn' : 'text-info')} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{a.title}</p>
                      <p className="text-xs text-muted">{a.message}</p>
                    </div>
                    {a.amount && <span className="text-xs font-semibold tabular-nums">{formatMoney(a.amount)}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {isExec && (
          <Panel title="Orders by status" actions={<Link to="/gemora/reports" className="text-xs font-medium text-accent hover:underline">Full reports →</Link>}>
            {Object.keys(statusMap).length === 0 ? (
              <p className="text-sm text-muted">No orders recorded yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {Object.entries(statusMap).map(([st, cnt]) => (
                  <li key={st} className="flex items-center justify-between">
                    <span className="text-muted">{humanize(st)}</span>
                    <span className="font-semibold tabular-nums">{formatNumber(cnt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {isSalesman && (
          <Panel title="Stock snapshot" actions={<Link to="/gemora/stock" className="text-xs font-medium text-accent hover:underline">View all →</Link>}>
            <p className="text-3xl font-semibold tabular-nums text-ink">
              {formatNumber((stocks.data ?? []).reduce((s, x) => s + (x.available_quantity ?? 0), 0))}
            </p>
            <p className="mt-1 text-xs text-muted">Total available units across {(stocks.data ?? []).length} variants</p>
          </Panel>
        )}
      </div>

      <Panel
        title={isSalesman ? 'My submitted shop requests' : 'Recent shop order requests'}
        flush
        actions={
          <Link to="/gemora/order-requests" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
            All requests <ArrowRightIcon className="h-3 w-3" />
          </Link>
        }
      >
        <DataTable
          rows={requests.data ? requests.data.slice(0, 8) : null}
          loading={requests.loading}
          error={requests.error}
          onRetry={requests.reload}
          getRowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/gemora/order-requests/${r.id}`)}
          emptyTitle="No order requests yet"
          columns={[
            { key: 'no', header: 'Request #', render: (r) => <span className="font-mono text-xs font-medium text-accent">{r.request_number}</span> },
            { key: 'shop', header: 'Shop', render: (r) => r.shop_name ?? `Shop #${r.shop}` },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'due', header: 'Delivery due', render: (r) => formatDate(r.expected_delivery_date) },
            { key: 'total', header: 'Total', align: 'right', render: (r) => formatMoney(r.total_amount) }
          ]}
        />
      </Panel>
    </div>
  );
}
