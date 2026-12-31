import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { api } from '../../utils/api';
import type {
  GemoraIncomingPayment,
  GemoraOrderRequest,
  GemoraSampleRequest,
  GemoraShop,
  GemoraShopContact
} from '../../types/gemora';
import { formatDate, formatMoney } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { StateMessage } from '../../components/ui/StateMessage';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { ShopFormModal } from './GemoraShops';
import { inputClass } from '../../utils/styles';

type Tab = 'contacts' | 'requests' | 'payments' | 'samples';

export function GemoraShopDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole, role, isSuperuser } = useAuth();
  const canWrite = hasRole('ADMIN', 'SALES');
  const isSalesman = role === 'SALESMAN' && !isSuperuser;
  const canSeeFinance = !isSalesman && hasRole('ADMIN', 'ACCOUNTS', 'SALES');
  const canSeeSamples = !isSalesman && hasRole('ADMIN', 'PRODUCT_MANAGER', 'STORE_KEEPER', 'SALES', 'PRODUCTION', 'DELIVERY');

  const [tab, setTab] = useState<Tab>('contacts');
  const [editOpen, setEditOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', designation: '', phone: '', whatsapp: '', email: '', is_primary: false, notes: '' });
  const { run, pending } = useAction();

  const shop = useApi(() => api.get<GemoraShop>(`/api/gemora/shops/${id}/`), [id]);
  const requests = useApi(
    () => (tab === 'requests' ? api.list<GemoraOrderRequest>(`/api/gemora/shops/${id}/order-requests/`) : Promise.resolve([])),
    [id, tab]
  );
  const payments = useApi(
    () => (tab === 'payments' && canSeeFinance ? api.list<GemoraIncomingPayment>(`/api/gemora/shops/${id}/payments/`) : Promise.resolve([])),
    [id, tab, canSeeFinance]
  );
  const samples = useApi(
    () => (tab === 'samples' && canSeeSamples ? api.list<GemoraSampleRequest>(`/api/gemora/shops/${id}/samples/`) : Promise.resolve([])),
    [id, tab, canSeeSamples]
  );

  const addContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(() => api.post(`/api/gemora/shops/${id}/add-contact/`, contactForm), 'Contact added');
    if (res !== undefined) {
      setContactOpen(false);
      setContactForm({ name: '', designation: '', phone: '', whatsapp: '', email: '', is_primary: false, notes: '' });
      shop.reload();
    }
  };

  const deleteContact = async (c: GemoraShopContact) => {
    const res = await run(() => api.del(`/api/gemora/shop-contacts/${c.id}/`), 'Contact removed');
    if (res !== undefined) shop.reload();
  };

  if (shop.loading && !shop.data) return <StateMessage kind="loading" />;
  if (shop.error || !shop.data) return <StateMessage kind="error" message={shop.error ?? 'Shop not found'} onRetry={shop.reload} />;

  const s = shop.data;
  const tabs: { id: Tab; label: string }[] = [
    { id: 'contacts', label: `Contacts (${s.contacts?.length ?? 0})` },
    { id: 'requests', label: 'Order requests' },
    ...(canSeeFinance ? [{ id: 'payments' as Tab, label: 'Payments & cheques' }] : []),
    ...(canSeeSamples ? [{ id: 'samples' as Tab, label: 'Samples' }] : [])
  ];

  return (
    <div className="space-y-6">
      <Link to="/gemora/shops" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowLeftIcon className="h-3.5 w-3.5" /> Back to shops
      </Link>

      <PageHeader
        title={s.shop_name}
        description={`${s.shop_code}${s.city ? ` · ${s.city}` : ''}${s.district ? `, ${s.district}` : ''}`}
        actions={
          canWrite && (
            <div className="flex gap-2">
              <Button icon={PlusIcon} onClick={() => setContactOpen(true)}>
                Add contact
              </Button>
              <Button variant="primary" onClick={() => setEditOpen(true)}>
                Edit shop
              </Button>
            </div>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel>
          <p className="text-xs text-muted">Total order value</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(s.total_order_value)}</p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted">Confirmed paid</p>
          <p className="mt-1 text-xl font-semibold text-ok tabular-nums">{formatMoney(s.total_confirmed_paid)}</p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted">Pending incoming</p>
          <p className="mt-1 text-xl font-semibold text-warn tabular-nums">{formatMoney(s.total_pending_incoming)}</p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted">Outstanding balance</p>
          <p className="mt-1 text-xl font-semibold text-danger tabular-nums">{formatMoney(s.outstanding_balance)}</p>
        </Panel>
      </div>

      <Panel title="Shop details">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-xs text-muted">Owner</dt><dd className="mt-0.5 font-medium">{s.owner_name || '—'}</dd></div>
          <div><dt className="text-xs text-muted">Primary contact</dt><dd className="mt-0.5 font-medium">{s.contact_person || '—'}</dd></div>
          <div><dt className="text-xs text-muted">Phone</dt><dd className="mt-0.5 font-medium">{s.phone}{s.secondary_phone ? ` / ${s.secondary_phone}` : ''}</dd></div>
          <div><dt className="text-xs text-muted">WhatsApp</dt><dd className="mt-0.5">{s.whatsapp || '—'}</dd></div>
          <div><dt className="text-xs text-muted">Email</dt><dd className="mt-0.5">{s.email || '—'}</dd></div>
          <div><dt className="text-xs text-muted">Credit limit</dt><dd className="mt-0.5 font-medium tabular-nums">{formatMoney(s.credit_limit)}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-muted">Address</dt><dd className="mt-0.5">{s.address || '—'}</dd></div>
        </dl>
        {s.default_payment_stages && s.default_payment_stages.length > 0 && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-xs font-medium text-muted">Default payment stage template</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {s.default_payment_stages.map((st, idx) => (
                <span key={idx} className="rounded-md bg-canvas px-2.5 py-1 text-xs font-medium text-ink">
                  {st.stage_name}: {st.percentage}%
                </span>
              ))}
            </div>
          </div>
        )}
      </Panel>

      <Panel flush>
        <div className="px-5 pt-2">
          <Tabs<Tab> tabs={tabs} active={tab} onChange={setTab} />
        </div>

        {tab === 'contacts' && (
          <DataTable
            rows={s.contacts ?? []}
            getRowKey={(c) => c.id}
            emptyTitle="No extra contact people recorded"
            columns={[
              { key: 'name', header: 'Name', render: (c) => <span className="font-medium">{c.name} {c.is_primary && <span className="ml-1 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent">Primary</span>}</span> },
              { key: 'desig', header: 'Designation', render: (c) => c.designation || '—' },
              { key: 'phone', header: 'Phone', render: (c) => c.phone },
              { key: 'wa', header: 'WhatsApp', render: (c) => c.whatsapp || '—' },
              { key: 'email', header: 'Email', render: (c) => c.email || '—' },
              ...(canWrite
                ? [
                    {
                      key: 'act',
                      header: '',
                      align: 'right' as const,
                      render: (c: GemoraShopContact) => (
                        <Button size="sm" variant="ghost" icon={Trash2Icon} onClick={() => deleteContact(c)}>
                          Remove
                        </Button>
                      )
                    }
                  ]
                : [])
            ]}
          />
        )}

        {tab === 'requests' && (
          <DataTable
            rows={requests.data}
            loading={requests.loading}
            error={requests.error}
            onRetry={requests.reload}
            getRowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/gemora/order-requests/${r.id}`)}
            emptyTitle="No order requests for this shop"
            columns={[
              { key: 'no', header: 'Request #', render: (r) => <span className="font-mono text-xs font-medium">{r.request_number}</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'due', header: 'Delivery due', render: (r) => formatDate(r.expected_delivery_date) },
              { key: 'total', header: 'Total', align: 'right', render: (r) => formatMoney(r.total_amount) },
              { key: 'paid', header: 'Paid (confirmed)', align: 'right', render: (r) => formatMoney(r.paid_amount) },
              { key: 'bal', header: 'Balance', align: 'right', render: (r) => formatMoney(r.balance_amount) }
            ]}
          />
        )}

        {tab === 'payments' && canSeeFinance && (
          <DataTable
            rows={payments.data}
            loading={payments.loading}
            error={payments.error}
            onRetry={payments.reload}
            getRowKey={(p) => p.id}
            emptyTitle="No payments recorded for this shop"
            columns={[
              { key: 'id', header: 'Payment #', render: (p) => <span className="font-mono text-xs font-medium">{p.payment_id ?? `#${p.id}`}</span> },
              { key: 'req', header: 'Request', render: (p) => <span className="font-mono text-xs">{p.request_number ?? '—'}</span> },
              { key: 'method', header: 'Method', render: (p) => p.payment_method },
              { key: 'date', header: 'Date', render: (p) => formatDate(p.payment_date) },
              { key: 'status', header: 'Confirmation', render: (p) => <StatusBadge status={p.confirmation_status} /> },
              { key: 'amt', header: 'Amount', align: 'right', render: (p) => formatMoney(p.amount) }
            ]}
          />
        )}

        {tab === 'samples' && canSeeSamples && (
          <DataTable
            rows={samples.data}
            loading={samples.loading}
            error={samples.error}
            onRetry={samples.reload}
            getRowKey={(sr) => sr.id}
            emptyTitle="No sample requests for this shop"
            columns={[
              { key: 'sample', header: 'Sample', render: (sr) => <span className="font-mono text-xs">{sr.sample_code ?? `#${sr.sample}`}</span> },
              { key: 'prod', header: 'Product', render: (sr) => sr.product_name || '—' },
              { key: 'qty', header: 'Qty', align: 'right', render: (sr) => sr.quantity },
              { key: 'req', header: 'Requested', render: (sr) => (sr.is_requested ? <StatusBadge status="REQUESTED" label="Requested" /> : '—') },
              { key: 'del', header: 'Delivered', render: (sr) => (sr.is_delivered ? <StatusBadge status="DELIVERED" label="Delivered" /> : <span className="text-xs text-faint">Not delivered</span>) },
              { key: 'status', header: 'Status', render: (sr) => <StatusBadge status={sr.status} /> }
            ]}
          />
        )}
      </Panel>

      <ShopFormModal open={editOpen} shop={s} onClose={() => setEditOpen(false)} onDone={() => { setEditOpen(false); shop.reload(); }} />

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Add shop contact person"
        footer={
          <>
            <Button onClick={() => setContactOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="shop-contact-form" loading={pending}>
              Save contact
            </Button>
          </>
        }
      >
        <form id="shop-contact-form" onSubmit={addContact} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="sc-name" required>
            <input id="sc-name" required className={inputClass} value={contactForm.name} onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))} />
          </Field>
          <Field label="Designation" htmlFor="sc-des">
            <input id="sc-des" className={inputClass} value={contactForm.designation} onChange={(e) => setContactForm((f) => ({ ...f, designation: e.target.value }))} />
          </Field>
          <Field label="Phone" htmlFor="sc-ph" required>
            <input id="sc-ph" required className={inputClass} value={contactForm.phone} onChange={(e) => setContactForm((f) => ({ ...f, phone: e.target.value }))} />
          </Field>
          <Field label="WhatsApp" htmlFor="sc-wa">
            <input id="sc-wa" className={inputClass} value={contactForm.whatsapp} onChange={(e) => setContactForm((f) => ({ ...f, whatsapp: e.target.value }))} />
          </Field>
          <Field label="Email" htmlFor="sc-em" className="sm:col-span-2">
            <input id="sc-em" type="email" className={inputClass} value={contactForm.email} onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))} />
          </Field>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={contactForm.is_primary}
              onChange={(e) => setContactForm((f) => ({ ...f, is_primary: e.target.checked }))}
              className="h-4 w-4 rounded border-line accent-[#1f6f5c]"
            />
            Primary contact
          </label>
        </form>
      </Modal>
    </div>
  );
}
