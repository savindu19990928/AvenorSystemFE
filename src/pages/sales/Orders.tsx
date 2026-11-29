import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PlusIcon, RotateCcwIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useBrands } from '../../contexts/BrandContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { Order } from '../../types/api';
import { formatDate, formatMoney, humanize, toNumber } from '../../utils/format';
import { ORDER_PIPELINE } from '../../data/workflow';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { BrandTag } from '../../components/ui/BrandTag';
import { SearchInput } from '../../components/ui/SearchInput';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { OrderFormModal } from '../../components/orders/OrderFormModal';
import { inputClass } from '../../utils/styles';

interface OrdersListPayload {
  orders: Order[];
  deletedIds: Set<number>;
}

export function Orders() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const { scope } = useBrands();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState<Order | null>(null);
  const q = useDebounce(search);
  const { run, pending } = useAction();

  useEffect(() => {
    setSearch(params.get('search') ?? '');
    setStatus(params.get('status') ?? '');
  }, [params]);

  const { data, loading, error, reload } = useApi<OrdersListPayload>(async () => {
    const query = { brand: scope, status, search: q };
    const active = await api.list<Order>('/api/orders/orders/', query);
    if (isAdmin && includeDeleted) {
      const all = await api.list<Order>('/api/orders/orders/', { ...query, include_deleted: 'true' });
      const activeSet = new Set(active.map((o) => o.id));
      const deletedIds = new Set(all.filter((o) => !activeSet.has(o.id)).map((o) => o.id));
      return { orders: all, deletedIds };
    }
    return { orders: active, deletedIds: new Set<number>() };
  }, [scope, status, q, isAdmin, includeDeleted]);

  const ordersList = data?.orders ?? null;
  const deletedIds = useMemo(() => data?.deletedIds ?? new Set<number>(), [data]);

  useEffect(() => {
    if (
      q &&
      ordersList &&
      ordersList.length === 1 &&
      ordersList[0].order_id.toLowerCase() === q.toLowerCase() &&
      !deletedIds.has(ordersList[0].id)
    ) {
      navigate(`/orders/${ordersList[0].id}`, { replace: true });
    }
  }, [ordersList, q, navigate, deletedIds]);

  const changeStatus = (value: string) => {
    setStatus(value);
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next, { replace: true });
  };

  const restoreOrder = async (reason: string) => {
    if (!restoring) return;
    const res = await run(
      () => api.post(`/api/orders/orders/${restoring.id}/restore/`, reason ? { reason } : {}),
      `Order ${restoring.order_id} restored`
    );
    if (res !== undefined) {
      setRestoring(null);
      reload();
    }
  };

  return (
    <div>
      <PageHeader
        title="Orders"
        description="The central record. Artwork, stock, production, delivery, invoices, payments and profit all link to the Order ID."
        actions={hasRole('ADMIN', 'SALES') && <Button variant="primary" icon={PlusIcon} onClick={() => setCreating(true)}>New order</Button>}
      />

      <Panel flush>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search order ID, customer, company or address" className="flex-1" />
          <select aria-label="Status" className={`${inputClass} sm:w-56`} value={status} onChange={(e) => changeStatus(e.target.value)}>
            <option value="">All statuses</option>
            {[...ORDER_PIPELINE, 'CANCELLED'].map((s) => (
              <option key={s} value={s}>{humanize(s)}</option>
            ))}
          </select>
          {isAdmin && (
            <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-sm text-muted">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line accent-[#1f6f5c]"
                checked={includeDeleted}
                onChange={(e) => setIncludeDeleted(e.target.checked)}
              />
              Show deleted
            </label>
          )}
        </div>
        <DataTable
          rows={ordersList}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(o) => o.id}
          rowClassName={(o) => deletedIds.has(o.id) ? 'bg-canvas/70 opacity-70' : ''}
          onRowClick={(o) => {
            if (deletedIds.has(o.id)) {
              setRestoring(o);
            } else {
              navigate(`/orders/${o.id}`);
            }
          }}
          emptyTitle={q || status ? 'No orders match' : 'No orders yet'}
          emptyMessage={q || status ? 'Try a different search or status.' : 'Orders are created from approved quotations or directly.'}
          columns={[
            {
              key: 'id',
              header: 'Order ID',
              render: (o) => (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-medium">{o.order_id}</span>
                  {deletedIds.has(o.id) && <StatusBadge status="DELETED" label="Deleted" />}
                </div>
              )
            },
            {
              key: 'customer',
              header: 'Customer',
              render: (o) => (
                <div>
                  <p className="font-medium">{o.customer_company || o.customer_name}</p>
                  <p className="text-xs text-muted">{o.customer_name}</p>
                </div>
              )
            },
            { key: 'brand', header: 'Brand', render: (o) => <BrandTag name={o.brand_name} /> },
            { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            { key: 'due', header: 'Delivery due', render: (o) => <span className="whitespace-nowrap">{formatDate(o.expected_delivery_date)}</span> },
            {
              key: 'total',
              header: 'Total',
              align: 'right',
              render: (o) => (
                <div>
                  <p className="tabular-nums">{formatMoney(o.total_amount)}</p>
                  {toNumber(o.special_discount_amount) > 0 && (
                    <p className="text-[11px] text-ok">Special disc. −{formatMoney(o.special_discount_amount)}</p>
                  )}
                </div>
              )
            },
            {
              key: 'bal',
              header: 'Balance',
              align: 'right',
              render: (o) => (
                <div>
                  <span className={toNumber(o.balance_amount) > 0 ? 'text-ink' : 'text-muted'}>{formatMoney(o.balance_amount)}</span>
                  {toNumber(o.overpaid_amount) > 0 && (
                    <p className="text-[11px] text-warn">Overpaid {formatMoney(o.overpaid_amount)}</p>
                  )}
                </div>
              )
            },
            ...(isAdmin && includeDeleted
              ? [
                  {
                    key: 'restore',
                    header: '',
                    align: 'right' as const,
                    render: (o: Order) =>
                      deletedIds.has(o.id) ? (
                        <span onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" icon={RotateCcwIcon} onClick={() => setRestoring(o)}>Restore</Button>
                        </span>
                      ) : null
                  }
                ]
              : [])
          ]}
        />
      </Panel>

      <OrderFormModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(o) => {
          setCreating(false);
          navigate(`/orders/${o.id}`);
        }}
      />

      <ConfirmDialog
        open={!!restoring}
        onClose={() => setRestoring(null)}
        onConfirm={restoreOrder}
        pending={pending}
        title={`Restore ${restoring?.order_id ?? ''}?`}
        message="This restores the soft-deleted order so all workflows, items, and billing records become active again."
        confirmLabel="Restore order"
        reasonLabel="Reason for restore (optional)"
      />
    </div>
  );
}
