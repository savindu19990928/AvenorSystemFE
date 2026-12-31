import React, { useMemo, useState } from 'react';
import { TrendingDownIcon, TrendingUpIcon } from 'lucide-react';
import { useBrands } from '../../contexts/BrandContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../utils/api';
import type {
  GemoraCostIncomeProfitReport,
  GemoraGenericReport,
  GemoraGrowthReport,
  GemoraPaymentsReport
} from '../../types/gemora';
import { GEMORA_GROWTH_GRANULARITIES, GEMORA_REPORT_PERIODS } from '../../data/gemoraWorkflow';
import { gemoraCostProfitSpec, gemoraGrowthSpec, gemoraPaymentsSpec } from '../../utils/gemoraReports';
import { formatMoney, formatNumber, humanize, toNumber } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { StateMessage } from '../../components/ui/StateMessage';
import { ReportExportActions } from '../../components/print/ReportExportActions';
import { cx, inputClass } from '../../utils/styles';

type Tab = 'payments' | 'cip' | 'growth' | 'stock' | 'suppliers' | 'prod';

export function GemoraReportsPage() {
  const { gemoraBrand } = useBrands();
  const [tab, setTab] = useState<Tab>('payments');
  const [period, setPeriod] = useState('this_month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [granularity, setGranularity] = useState('monthly');
  const [compareFrom, setCompareFrom] = useState('');
  const [compareTo, setCompareTo] = useState('');

  const dateInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const periodQuery = useMemo(() => {
    if (dateInvalid) return {};
    if (dateFrom || dateTo) return { date_from: dateFrom || undefined, date_to: dateTo || undefined };
    if (period === 'custom') return {};
    return { period };
  }, [period, dateFrom, dateTo, dateInvalid]);

  const scopeLabel = useMemo(() => {
    if (dateFrom || dateTo) return `${dateFrom || '…'} to ${dateTo || '…'}`;
    return GEMORA_REPORT_PERIODS.find((p) => p.value === period)?.label ?? period;
  }, [period, dateFrom, dateTo]);

  const payments = useApi(
    () => (tab === 'payments' && !dateInvalid ? api.get<GemoraPaymentsReport>('/api/gemora/reports/payments/', periodQuery) : Promise.resolve(null)),
    [tab, periodQuery, dateInvalid]
  );
  const cip = useApi(
    () => (tab === 'cip' && !dateInvalid ? api.get<GemoraCostIncomeProfitReport>('/api/gemora/reports/cost-income-profit/', periodQuery) : Promise.resolve(null)),
    [tab, periodQuery, dateInvalid]
  );
  const growth = useApi(
    () =>
      tab === 'growth' && !dateInvalid
        ? api.get<GemoraGrowthReport>('/api/gemora/reports/growth/', {
            ...periodQuery,
            granularity,
            compare_from: compareFrom || undefined,
            compare_to: compareTo || undefined
          })
        : Promise.resolve(null),
    [tab, periodQuery, granularity, compareFrom, compareTo, dateInvalid]
  );
  const stockRep = useApi(
    () => (tab === 'stock' && !dateInvalid ? api.get<GemoraGenericReport>('/api/gemora/reports/stock-and-cutting/', periodQuery) : Promise.resolve(null)),
    [tab, periodQuery, dateInvalid]
  );
  const suppliersRep = useApi(
    () => (tab === 'suppliers' && !dateInvalid ? api.get<GemoraGenericReport>('/api/gemora/reports/suppliers-and-supplies/', periodQuery) : Promise.resolve(null)),
    [tab, periodQuery, dateInvalid]
  );
  const prodRep = useApi(
    () => (tab === 'prod' && !dateInvalid ? api.get<GemoraGenericReport>('/api/gemora/reports/production-and-delivery/', periodQuery) : Promise.resolve(null)),
    [tab, periodQuery, dateInvalid]
  );

  const exportSpec =
    tab === 'payments' && payments.data
      ? gemoraPaymentsSpec(payments.data, scopeLabel)
      : tab === 'cip' && cip.data
      ? gemoraCostProfitSpec(cip.data, scopeLabel)
      : tab === 'growth' && growth.data
      ? gemoraGrowthSpec(growth.data, scopeLabel)
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gemora reports"
        description="Strictly isolated wholesale reports supporting any custom time period (date from / date to) or preset range."
        actions={exportSpec ? <ReportExportActions spec={exportSpec} brandId={gemoraBrand?.id} /> : undefined}
      />

      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="gr-period" className="mb-1 block text-xs font-medium text-muted">Preset period</label>
            <select id="gr-period" className={cx(inputClass, 'w-44')} value={period} onChange={(e) => { setPeriod(e.target.value); if (e.target.value !== 'custom') { setDateFrom(''); setDateTo(''); } }}>
              {GEMORA_REPORT_PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="gr-from" className="mb-1 block text-xs font-medium text-muted">From date</label>
            <input id="gr-from" type="date" className={cx(inputClass, 'w-auto')} value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPeriod('custom'); }} />
          </div>
          <div>
            <label htmlFor="gr-to" className="mb-1 block text-xs font-medium text-muted">To date</label>
            <input id="gr-to" type="date" className={cx(inputClass, 'w-auto')} value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPeriod('custom'); }} />
          </div>
          {tab === 'growth' && (
            <>
              <div>
                <label htmlFor="gr-gran" className="mb-1 block text-xs font-medium text-muted">Granularity</label>
                <select id="gr-gran" className={cx(inputClass, 'w-36')} value={granularity} onChange={(e) => setGranularity(e.target.value)}>
                  {GEMORA_GROWTH_GRANULARITIES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="gr-cf" className="mb-1 block text-xs font-medium text-muted">Compare from</label>
                <input id="gr-cf" type="date" className={cx(inputClass, 'w-auto')} value={compareFrom} onChange={(e) => setCompareFrom(e.target.value)} />
              </div>
              <div>
                <label htmlFor="gr-ct" className="mb-1 block text-xs font-medium text-muted">Compare to</label>
                <input id="gr-ct" type="date" className={cx(inputClass, 'w-auto')} value={compareTo} onChange={(e) => setCompareTo(e.target.value)} />
              </div>
            </>
          )}
        </div>
        {dateInvalid && <p className="mt-2 text-xs font-medium text-danger">From date must be on or before To date.</p>}
      </Panel>

      <Tabs<Tab>
        tabs={[
          { id: 'payments', label: 'Payments' },
          { id: 'cip', label: 'Cost, income & profit' },
          { id: 'growth', label: 'Growth' },
          { id: 'stock', label: 'Stock & cutting' },
          { id: 'suppliers', label: 'Suppliers & supplies' },
          { id: 'prod', label: 'Production & delivery' }
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'payments' && <PaymentsTab data={payments.data} loading={payments.loading} error={payments.error} reload={payments.reload} />}
      {tab === 'cip' && <CipTab data={cip.data} loading={cip.loading} error={cip.error} reload={cip.reload} />}
      {tab === 'growth' && <GrowthTab data={growth.data} loading={growth.loading} error={growth.error} reload={growth.reload} />}
      {tab === 'stock' && <GenericReportTab title="Stock & Extra Cutting Report" data={stockRep.data} loading={stockRep.loading} error={stockRep.error} reload={stockRep.reload} />}
      {tab === 'suppliers' && <GenericReportTab title="Suppliers & Supplies Report" data={suppliersRep.data} loading={suppliersRep.loading} error={suppliersRep.error} reload={suppliersRep.reload} />}
      {tab === 'prod' && <GenericReportTab title="Production & Delivery Report" data={prodRep.data} loading={prodRep.loading} error={prodRep.error} reload={prodRep.reload} />}
    </div>
  );
}

function PaymentsTab({ data, loading, error, reload }: { data: GemoraPaymentsReport | null; loading: boolean; error: string | null; reload: () => void }) {
  if (loading && !data) return <StateMessage kind="loading" />;
  if (error || !data) return <StateMessage kind="error" message={error ?? 'No report data'} onRetry={reload} />;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Panel><p className="text-xs text-muted">Arrived incoming payments</p><p className="mt-1 text-2xl font-semibold text-ok tabular-nums">{formatMoney(s.arrived_incoming_total)}</p><p className="mt-1 text-xs text-faint">{data.arrived_incoming_payments?.count ?? 0} confirmed</p></Panel>
        <Panel><p className="text-xs text-muted">Pending incoming payments</p><p className="mt-1 text-2xl font-semibold text-warn tabular-nums">{formatMoney(s.pending_incoming_total)}</p><p className="mt-1 text-xs text-faint">Unconfirmed: {formatMoney(data.pending_incoming_payments?.unconfirmed_recorded_payments_total ?? 0)}</p></Panel>
        <Panel><p className="text-xs text-muted">Outgoing payments (paid)</p><p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{formatMoney(s.outgoing_payments_total)}</p><p className="mt-1 text-xs text-faint">Direct costs: {formatMoney(data.outgoing_payments?.direct_cost_entries_total ?? 0)}</p></Panel>
        <Panel><p className="text-xs text-muted">Pending outgoing payments</p><p className="mt-1 text-2xl font-semibold text-danger tabular-nums">{formatMoney(s.pending_outgoing_total)}</p><p className="mt-1 text-xs text-faint">Unpaid supplies: {formatMoney(data.pending_outgoing_payments?.unrecorded_supply_balance_total ?? 0)}</p></Panel>
        <Panel><p className="text-xs text-muted">Net arrived cash flow</p><p className={cx('mt-1 text-2xl font-semibold tabular-nums', toNumber(s.net_arrived_cash_flow) < 0 ? 'text-danger' : 'text-ok')}>{formatMoney(s.net_arrived_cash_flow)}</p></Panel>
        <Panel><p className="text-xs text-muted">Projected net cash flow</p><p className={cx('mt-1 text-2xl font-semibold tabular-nums', toNumber(s.projected_net_cash_flow) < 0 ? 'text-danger' : 'text-accent')}>{formatMoney(s.projected_net_cash_flow)}</p></Panel>
      </div>

      {data.arrived_incoming_payments?.by_method && (
        <Panel title="Arrived incoming by payment method">
          <div className="flex flex-wrap gap-6 text-sm">
            {Object.entries(data.arrived_incoming_payments.by_method).map(([m, amt]) => (
              <div key={m}>
                <p className="text-xs text-muted">{humanize(m)}</p>
                <p className="font-semibold tabular-nums">{formatMoney(amt)}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

function CipTab({ data, loading, error, reload }: { data: GemoraCostIncomeProfitReport | null; loading: boolean; error: string | null; reload: () => void }) {
  if (loading && !data) return <StateMessage kind="loading" />;
  if (error || !data) return <StateMessage kind="error" message={error ?? 'No report data'} onRetry={reload} />;

  const rows = (data.orders_breakdown ?? []).map((row, idx) => ({ ...row, _key: String(row.request_number ?? idx) }));
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Panel><p className="text-xs text-muted">Estimated income</p><p className="mt-1 text-2xl font-semibold tabular-nums">{formatMoney(data.income.estimated_income)}</p></Panel>
        <Panel><p className="text-xs text-muted">Actual arrived income</p><p className="mt-1 text-2xl font-semibold text-ok tabular-nums">{formatMoney(data.income.actual_arrived_income)}</p></Panel>
        <Panel><p className="text-xs text-muted">Pending income</p><p className="mt-1 text-2xl font-semibold text-warn tabular-nums">{formatMoney(data.income.pending_income)}</p></Panel>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Estimated vs actual costs">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-faint">
                <th className="py-2">Category</th>
                <th className="py-2 text-right">Estimated</th>
                <th className="py-2 text-right">Actual</th>
                <th className="py-2 text-right">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr><td className="py-2">Business cost</td><td className="py-2 text-right tabular-nums">{formatMoney(data.estimated_costs.business_cost)}</td><td className="py-2 text-right tabular-nums">{formatMoney(data.actual_costs.business_cost)}</td><td className="py-2 text-right tabular-nums text-muted">{formatMoney(data.variances?.business_cost_variance ?? 0)}</td></tr>
              <tr><td className="py-2">Resources cost</td><td className="py-2 text-right tabular-nums">{formatMoney(data.estimated_costs.resources_cost)}</td><td className="py-2 text-right tabular-nums">{formatMoney(data.actual_costs.resources_cost)}</td><td className="py-2 text-right tabular-nums text-muted">{formatMoney(data.variances?.resources_cost_variance ?? 0)}</td></tr>
              <tr><td className="py-2">Production cost</td><td className="py-2 text-right tabular-nums">{formatMoney(data.estimated_costs.production_cost)}</td><td className="py-2 text-right tabular-nums">{formatMoney(data.actual_costs.production_cost)}</td><td className="py-2 text-right tabular-nums text-muted">{formatMoney(data.variances?.production_cost_variance ?? 0)}</td></tr>
              <tr><td className="py-2">Order items est. cost</td><td className="py-2 text-right tabular-nums">{formatMoney(data.estimated_costs.order_items_estimated_cost)}</td><td className="py-2 text-right text-faint">—</td><td className="py-2 text-right text-faint">—</td></tr>
              <tr className="font-semibold"><td className="py-2">Total</td><td className="py-2 text-right tabular-nums">{formatMoney(data.estimated_costs.total_estimated_cost)}</td><td className="py-2 text-right tabular-nums">{formatMoney(data.actual_costs.total_actual_cost)}</td><td className="py-2 text-right tabular-nums">{formatMoney(data.variances?.total_cost_variance ?? 0)}</td></tr>
            </tbody>
          </table>
        </Panel>

        <Panel title="Profit summary">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-line pb-3">
              <div><p className="text-xs text-muted">Estimated profit</p><p className="text-xl font-semibold tabular-nums">{formatMoney(data.profit.estimated_profit)}</p></div>
              <span className="text-sm font-medium text-accent">{data.profit.estimated_profit_margin_percent.toFixed(1)}% margin</span>
            </div>
            <div className="flex items-baseline justify-between border-b border-line pb-3">
              <div><p className="text-xs text-muted">Actual accrual profit</p><p className="text-xl font-semibold tabular-nums">{formatMoney(data.profit.actual_accrual_profit)}</p></div>
              <span className="text-sm font-medium text-ok">{data.profit.actual_accrual_margin_percent.toFixed(1)}% margin</span>
            </div>
            <div className="flex items-baseline justify-between">
              <div><p className="text-xs text-muted">Actual cash profit</p><p className="text-xl font-semibold tabular-nums">{formatMoney(data.profit.actual_cash_profit)}</p></div>
              <span className="text-sm font-medium text-ink">{data.profit.actual_cash_margin_percent.toFixed(1)}% margin</span>
            </div>
          </div>
        </Panel>
      </div>

      {rows.length > 0 && (
        <Panel title="Per-order breakdown" flush>
          <DataTable
            rows={rows}
            getRowKey={(r) => String(r._key)}
            columns={Object.keys(rows[0]).filter((k) => k !== '_key').slice(0, 7).map((k) => ({
              key: k,
              header: humanize(k),
              render: (r: Record<string, unknown>) => {
                const v = r[k];
                return typeof v === 'number' ? formatNumber(v) : String(v ?? '—');
              }
            }))}
          />
        </Panel>
      )}
    </div>
  );
}

function GrowthTab({ data, loading, error, reload }: { data: GemoraGrowthReport | null; loading: boolean; error: string | null; reload: () => void }) {
  if (loading && !data) return <StateMessage kind="loading" />;
  if (error || !data) return <StateMessage kind="error" message={error ?? 'No report data'} onRetry={reload} />;

  const pcts = Object.entries(data.growth_percentages ?? {});
  const series = data.time_series ?? [];
  const topShops = data.top_shops ?? [];
  const topProducts = data.top_products_by_style ?? [];
  const topSalesmen = data.top_salesmen ?? [];

  return (
    <div className="space-y-6">
      {pcts.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pcts.map(([key, val]) => {
            const up = (val ?? 0) >= 0;
            const Icon = up ? TrendingUpIcon : TrendingDownIcon;
            return (
              <Panel key={key}>
                <p className="text-xs text-muted">{humanize(key)}</p>
                <p className={cx('mt-1 flex items-center gap-1.5 text-2xl font-semibold tabular-nums', val === null ? 'text-faint' : up ? 'text-ok' : 'text-danger')}>
                  {val !== null && <Icon className="h-5 w-5" />}
                  {val === null ? '—' : `${val.toFixed(1)}%`}
                </p>
              </Panel>
            );
          })}
        </div>
      )}

      {series.length > 0 && (
        <Panel title="Time-series trend" flush>
          <DataTable
            rows={series.map((r, idx) => ({ ...r, _key: String(r.period ?? idx) }))}
            getRowKey={(r) => String(r._key)}
            columns={Object.keys(series[0]).slice(0, 7).map((k) => ({
              key: k,
              header: humanize(k),
              render: (r: Record<string, unknown>) => String(r[k] ?? '—')
            }))}
          />
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <MiniLeaderboard title="Top shops" rows={topShops} />
        <MiniLeaderboard title="Top products (by style #)" rows={topProducts} />
        <MiniLeaderboard title="Top salesmen" rows={topSalesmen} />
      </div>
    </div>
  );
}

function MiniLeaderboard({ title, rows }: { title: string; rows: Record<string, unknown>[] }) {
  return (
    <Panel title={title} flush>
      {rows.length === 0 ? (
        <p className="px-5 py-6 text-xs text-muted">No records in this period.</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {rows.slice(0, 6).map((r, idx) => {
            const label = String(r.shop_name ?? r.style_number ?? r.product_name ?? r.salesman ?? r.username ?? `#${idx + 1}`);
            const sub = r.product_name && r.style_number ? String(r.product_name) : undefined;
            const val = r.total_revenue ?? r.revenue ?? r.total_order_value ?? r.orders_count ?? '';
            return (
              <li key={idx} className="flex items-center justify-between gap-2 px-5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{label}</p>
                  {sub && <p className="truncate text-xs text-muted">{sub}</p>}
                </div>
                <span className="shrink-0 font-semibold tabular-nums">{String(val)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function GenericReportTab({
  title,
  data,
  loading,
  error,
  reload
}: {
  title: string;
  data: GemoraGenericReport | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}) {
  if (loading && !data) return <StateMessage kind="loading" />;
  if (error || !data) return <StateMessage kind="error" message={error ?? 'No report data'} onRetry={reload} />;

  const scalarEntries = Object.entries(data).filter(
    ([k, v]) => !['brand', 'report_name', 'period_filter'].includes(k) && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
  );
  const objectEntries = Object.entries(data).filter(
    ([k, v]) => !['brand', 'report_name', 'period_filter'].includes(k) && v && typeof v === 'object'
  );

  return (
    <div className="space-y-6">
      {scalarEntries.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {scalarEntries.map(([k, v]) => (
            <Panel key={k}>
              <p className="text-xs text-muted">{humanize(k)}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{String(v)}</p>
            </Panel>
          ))}
        </div>
      )}

      {objectEntries.map(([k, v]) => {
        if (Array.isArray(v)) {
          if (v.length === 0) return null;
          const first = v[0] as Record<string, unknown>;
          return (
            <Panel key={k} title={humanize(k)} flush>
              <DataTable
                rows={(v as Record<string, unknown>[]).map((row, idx) => ({ ...row, _key: idx }))}
                getRowKey={(row) => Number(row._key)}
                columns={Object.keys(first).slice(0, 7).map((col) => ({
                  key: col,
                  header: humanize(col),
                  render: (row: Record<string, unknown>) => String(row[col] ?? '—')
                }))}
              />
            </Panel>
          );
        }
        const dict = v as Record<string, unknown>;
        return (
          <Panel key={k} title={humanize(k) || title}>
            <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(dict).map(([subK, subV]) => (
                <div key={subK}>
                  <dt className="text-xs text-muted">{humanize(subK)}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">
                    {typeof subV === 'object' && subV !== null ? JSON.stringify(subV) : String(subV ?? '—')}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>
        );
      })}
    </div>
  );
}
