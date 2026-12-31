import type {
  GemoraCostIncomeProfitReport,
  GemoraGrowthReport,
  GemoraPaymentsReport
} from '../types/gemora';
import type { ReportSpec } from '../types/print';
import { formatMoney, formatNumber, humanize, toNumber } from './format';

export function gemoraPaymentsSpec(data: GemoraPaymentsReport, scopeLabel: string): ReportSpec {
  const s = data.summary;
  return {
    title: 'Gemora Payments Report',
    subtitle: scopeLabel,
    filename: 'gemora-payments-report',
    summary: [
      { label: 'Arrived incoming', value: formatMoney(s.arrived_incoming_total) },
      { label: 'Pending incoming', value: formatMoney(s.pending_incoming_total) },
      { label: 'Outgoing paid', value: formatMoney(s.outgoing_payments_total) },
      { label: 'Pending outgoing', value: formatMoney(s.pending_outgoing_total) },
      { label: 'Net arrived cash flow', value: formatMoney(s.net_arrived_cash_flow) },
      { label: 'Projected net cash flow', value: formatMoney(s.projected_net_cash_flow) }
    ],
    sections: [
      {
        title: 'Cash flow breakdown',
        columns: [
          { header: 'Bucket' },
          { header: 'Detail' },
          { header: 'Amount', format: 'money' }
        ],
        rows: [
          ['Arrived incoming', `${data.arrived_incoming_payments?.count ?? 0} confirmed`, toNumber(s.arrived_incoming_total)],
          ['Pending incoming (unconfirmed)', 'Awaiting money on account', toNumber(data.pending_incoming_payments?.unconfirmed_recorded_payments_total ?? 0)],
          ['Pending incoming (unrecorded)', 'Open order balances', toNumber(data.pending_incoming_payments?.unrecorded_order_balance_total ?? 0)],
          ['Outgoing (supplier paid)', 'Confirmed supplier payouts', toNumber(data.outgoing_payments?.confirmed_supplier_payments_total ?? 0)],
          ['Outgoing (direct costs)', 'Actual cost entries', toNumber(data.outgoing_payments?.direct_cost_entries_total ?? 0)],
          ['Pending outgoing (unconfirmed)', 'Awaiting clearance', toNumber(data.pending_outgoing_payments?.unconfirmed_supplier_payments_total ?? 0)],
          ['Pending outgoing (supplies)', 'Unpaid supply balances', toNumber(data.pending_outgoing_payments?.unrecorded_supply_balance_total ?? 0)]
        ]
      }
    ]
  };
}

export function gemoraCostProfitSpec(data: GemoraCostIncomeProfitReport, scopeLabel: string): ReportSpec {
  const rows = (data.orders_breakdown ?? []).map((row) => [
    String(row.request_number ?? row.order_id ?? '—'),
    String(row.shop_name ?? row.shop ?? '—'),
    toNumber(String(row.estimated_income ?? row.total_amount ?? 0)),
    toNumber(String(row.actual_arrived_income ?? row.paid_amount ?? 0)),
    toNumber(String(row.total_estimated_cost ?? row.estimated_cost ?? 0)),
    toNumber(String(row.total_actual_cost ?? row.actual_cost ?? 0))
  ]);
  return {
    title: 'Gemora Cost, Income & Profit Report',
    subtitle: scopeLabel,
    filename: 'gemora-cost-income-profit-report',
    summary: [
      { label: 'Estimated income', value: formatMoney(data.income.estimated_income) },
      { label: 'Arrived income', value: formatMoney(data.income.actual_arrived_income) },
      { label: 'Total estimated cost', value: formatMoney(data.estimated_costs.total_estimated_cost) },
      { label: 'Total actual cost', value: formatMoney(data.actual_costs.total_actual_cost) },
      { label: 'Estimated profit', value: `${formatMoney(data.profit.estimated_profit)} (${data.profit.estimated_profit_margin_percent.toFixed(1)}%)` },
      { label: 'Actual cash profit', value: `${formatMoney(data.profit.actual_cash_profit)} (${data.profit.actual_cash_margin_percent.toFixed(1)}%)` }
    ],
    sections: [
      {
        title: 'Estimated vs actual costs',
        columns: [
          { header: 'Category' },
          { header: 'Estimated', format: 'money' },
          { header: 'Actual', format: 'money' }
        ],
        rows: [
          ['Business cost', toNumber(data.estimated_costs.business_cost), toNumber(data.actual_costs.business_cost)],
          ['Resources cost', toNumber(data.estimated_costs.resources_cost), toNumber(data.actual_costs.resources_cost)],
          ['Production cost', toNumber(data.estimated_costs.production_cost), toNumber(data.actual_costs.production_cost)],
          ['Order items est. cost', toNumber(data.estimated_costs.order_items_estimated_cost), null],
          ['Total', toNumber(data.estimated_costs.total_estimated_cost), toNumber(data.actual_costs.total_actual_cost)]
        ]
      },
      {
        title: 'Per-order breakdown',
        columns: [
          { header: 'Request #' },
          { header: 'Shop' },
          { header: 'Est. Income', format: 'money' },
          { header: 'Arrived Income', format: 'money' },
          { header: 'Est. Cost', format: 'money' },
          { header: 'Actual Cost', format: 'money' }
        ],
        rows,
        emptyText: 'No orders in this period.'
      }
    ]
  };
}

export function gemoraGrowthSpec(data: GemoraGrowthReport, scopeLabel: string): ReportSpec {
  const series = data.time_series ?? [];
  const sampleKeys = series.length > 0 ? Object.keys(series[0]).slice(0, 6) : ['period', 'orders_count', 'revenue'];
  return {
    title: 'Gemora Growth Report',
    subtitle: scopeLabel,
    filename: 'gemora-growth-report',
    summary: Object.entries(data.growth_percentages ?? {}).map(([k, v]) => ({
      label: humanize(k),
      value: v === null || v === undefined ? '—' : `${v.toFixed(1)}%`
    })),
    sections: [
      {
        title: 'Time series',
        columns: sampleKeys.map((k) => ({ header: humanize(k) })),
        rows: series.map((r) =>
          sampleKeys.map((k) => {
            const v = r[k];
            if (typeof v === 'number') return formatNumber(v);
            return String(v ?? '—');
          })
        ),
        emptyText: 'No time-series data in this period.'
      }
    ]
  };
}
