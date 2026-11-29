import React, { useState } from 'react';
import { useBrands } from '../../contexts/BrandContext';
import { useApi } from '../../hooks/useApi';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { AuditEntry, Role } from '../../types/api';
import { formatDateTime, humanize } from '../../utils/format';
import { ROLE_LABELS } from '../../data/workflow';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { DataTable } from '../../components/ui/DataTable';
import { BrandTag } from '../../components/ui/BrandTag';
import { inputClass } from '../../utils/styles';

const ACTIONS = [
  // Catalog & Specifications
  'CREATE_PRODUCT',
  'UPDATE_PRODUCT',
  'SOFT_DELETE_PRODUCT',
  'RESTORE_PRODUCT',
  'CREATE_PRODUCT_SPECIFICATION',
  'UPDATE_PRODUCT_SPECIFICATION',
  'DELETE_PRODUCT_SPECIFICATION',
  // Admin Order Editing & Restoration
  'ADMIN_EDIT_ORDER',
  'ADMIN_REPLACE_ORDER_ITEMS',
  'ADMIN_EDIT_ORDER_DETAILS',
  'ADMIN_EDIT_ORDER_FINANCIALS',
  'ADMIN_EDIT_ORDER_WORKFLOW',
  'ADMIN_RESTORE_ORDER',
  'ADMIN_ADD_ORDER_ITEM',
  'ADMIN_UPDATE_ORDER_ITEM',
  'ADMIN_DELETE_ORDER_ITEM',
  'ADMIN_EDIT_ORDER_RESOURCE',
  'ATTACH_ORDER_DOCUMENT',
  'ADMIN_UPDATE_ORDER_DOCUMENT',
  'ADMIN_DELETE_ORDER_DOCUMENT',
  // Billing & Special Discounts
  'ADMIN_APPLY_ORDER_SPECIAL_DISCOUNT',
  'GENERATE_BILL',
  'CANCEL_BILL',
  'GENERATE_INVOICE_FROM_ORDER',
  'CANCEL_INVOICE',
  'CANCEL_PAYMENT',
  // Standard Operations
  'CREATE_ORDER',
  'ORDER_STATUS_TRANSITION',
  'RESERVE_ORDER_STOCK',
  'APPROVE_AND_LOCK_ARTWORK',
  'RECEIVE_STOCK',
  'CREATE',
  'UPDATE',
  'DELETE'
];

export function AuditLogPage() {
  const { scopedBrand } = useBrands();
  const [orderId, setOrderId] = useState('');
  const [action, setAction] = useState('');
  const [fieldName, setFieldName] = useState('');
  const [search, setSearch] = useState('');

  const order = useDebounce(orderId.trim());
  const field = useDebounce(fieldName.trim());
  const query = useDebounce(search.trim());

  const { data, loading, error, reload } = useApi(
    () =>
      api.list<AuditEntry>('/api/core/audit-logs/', {
        order_id: order,
        action,
        field_name: field,
        search: query,
        brand_name: scopedBrand?.name
      }),
    [order, action, field, query, scopedBrand?.name]
  );

  return (
    <div>
      <PageHeader
        title="Audit log"
        description="Who changed what, when — including catalog updates, Admin order edits, post-production item adjustments, and special discounts."
      />
      <Panel flush>
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-4">
          <input
            aria-label="Search audit logs"
            placeholder="Search object, old/new value…"
            className={inputClass}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <input
            aria-label="Order ID"
            placeholder="Filter by Order ID (e.g. ORD-...)"
            className={inputClass}
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
          />
          <input
            aria-label="Field name"
            placeholder="Filter by field (e.g. special_discount_amount)"
            className={inputClass}
            value={fieldName}
            onChange={(e) => setFieldName(e.target.value)}
          />
          <select aria-label="Action" className={inputClass} value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {humanize(a)}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          rows={data}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(e) => e.id}
          emptyTitle="No audit entries match"
          columns={[
            {
              key: 'when',
              header: 'When',
              render: (e) => <span className="whitespace-nowrap text-muted">{formatDateTime(e.timestamp)}</span>
            },
            {
              key: 'who',
              header: 'Who',
              render: (e) => (
                <div>
                  <p className="font-medium">{e.user_name}</p>
                  {e.user_role && <p className="text-xs text-faint">{ROLE_LABELS[e.user_role as Role] ?? e.user_role}</p>}
                </div>
              )
            },
            {
              key: 'what',
              header: 'What',
              render: (e) => {
                const reason = typeof e.details?.reason === 'string' ? e.details.reason : '';
                const via = typeof e.details?.triggered_via === 'string' ? e.details.triggered_via : '';
                return (
                  <div>
                    <p>{humanize(e.action)}</p>
                    <p className="text-xs text-muted">
                      {e.object_repr}
                      {e.field_name ? ` · ${humanize(e.field_name)}` : ''}
                      {via ? ` (via ${via})` : ''}
                    </p>
                    {reason && <p className="mt-0.5 text-xs text-faint">Reason: {reason}</p>}
                  </div>
                );
              }
            },
            {
              key: 'change',
              header: 'Old → New',
              render: (e) =>
                e.field_name ? (
                  <span className="text-sm">
                    <span className="text-faint line-through">{e.old_value ?? '—'}</span> →{' '}
                    <span className="font-medium">{e.new_value ?? '—'}</span>
                  </span>
                ) : (
                  <span className="text-faint">—</span>
                )
            },
            { key: 'order', header: 'Order', render: (e) => <span className="font-mono text-xs">{e.order_id ?? '—'}</span> },
            {
              key: 'brand',
              header: 'Brand',
              render: (e) => (e.brand_name ? <BrandTag name={e.brand_name} /> : <span className="text-faint">—</span>)
            },
            { key: 'ip', header: 'IP', render: (e) => <span className="font-mono text-xs text-faint">{e.ip_address ?? ''}</span> }
          ]}
        />
      </Panel>
    </div>
  );
}
