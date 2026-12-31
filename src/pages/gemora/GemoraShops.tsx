import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { useDebounce } from '../../hooks/useDebounce';
import { api } from '../../utils/api';
import type { GemoraPaymentStageTemplate, GemoraShop } from '../../types/gemora';
import { formatMoney, toNumber } from '../../utils/format';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { SearchInput } from '../../components/ui/SearchInput';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { GemoraPaymentStagesEditor } from '../../components/gemora/GemoraPaymentStagesEditor';
import { cx, inputClass } from '../../utils/styles';

const emptyShop = {
  shop_name: '',
  owner_name: '',
  contact_person: '',
  phone: '',
  secondary_phone: '',
  whatsapp: '',
  email: '',
  address: '',
  city: '',
  district: '',
  postal_code: '',
  business_registration_no: '',
  tax_number: '',
  credit_limit: '0',
  notes: '',
  is_active: true
};

export function GemoraShopsPage() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canWrite = hasRole('ADMIN', 'SALES');
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [activeOnly, setActiveOnly] = useState<'all' | 'true' | 'false'>('true');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GemoraShop | null>(null);
  const q = useDebounce(search.trim());
  const cityQ = useDebounce(city.trim());

  const { data, loading, error, reload } = useApi(
    () =>
      api.list<GemoraShop>('/api/gemora/shops/', {
        search: q,
        city: cityQ,
        is_active: activeOnly === 'all' ? undefined : activeOnly === 'true'
      }),
    [q, cityQ, activeOnly]
  );

  return (
    <div>
      <PageHeader
        title="Shops"
        description="Wholesale buyer shops, contact details, credit limits, and shop-specific default payment stages."
        actions={
          canWrite && (
            <Button
              variant="primary"
              icon={PlusIcon}
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              New shop
            </Button>
          )
        }
      />

      <Panel flush>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search shop code, name, owner, phone, email…" className="flex-1" />
          <input
            placeholder="Filter city"
            aria-label="Filter city"
            className={cx(inputClass, 'sm:w-44')}
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <select
            aria-label="Active status"
            className={cx(inputClass, 'sm:w-36')}
            value={activeOnly}
            onChange={(e) => setActiveOnly(e.target.value as 'all' | 'true' | 'false')}
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
            <option value="all">All shops</option>
          </select>
        </div>

        <DataTable
          rows={data}
          loading={loading}
          error={error}
          onRetry={reload}
          getRowKey={(s) => s.id}
          onRowClick={(s) => navigate(`/gemora/shops/${s.id}`)}
          emptyTitle="No shops yet"
          emptyMessage="Add wholesale shops to track contacts, samples, order requests, and stage payments."
          columns={[
            {
              key: 'shop',
              header: 'Shop',
              render: (s) => (
                <div>
                  <p className="font-medium text-ink">{s.shop_name}</p>
                  <p className="font-mono text-xs text-faint">
                    {s.shop_code}
                    {s.city ? ` · ${s.city}` : ''}
                  </p>
                </div>
              )
            },
            {
              key: 'contact',
              header: 'Contact',
              render: (s) => (
                <div>
                  <p className="text-sm">{s.contact_person || s.owner_name || '—'}</p>
                  <p className="text-xs text-muted">{s.phone}</p>
                </div>
              )
            },
            { key: 'orders', header: 'Order value', align: 'right', render: (s) => formatMoney(s.total_order_value) },
            { key: 'paid', header: 'Confirmed paid', align: 'right', render: (s) => <span className="text-ok">{formatMoney(s.total_confirmed_paid)}</span> },
            { key: 'pending', header: 'Pending incoming', align: 'right', render: (s) => <span className="text-warn">{formatMoney(s.total_pending_incoming)}</span> },
            {
              key: 'bal',
              header: 'Outstanding',
              align: 'right',
              render: (s) => (
                <span className={cx('font-semibold', toNumber(s.outstanding_balance) > 0 ? 'text-danger' : 'text-muted')}>
                  {formatMoney(s.outstanding_balance)}
                </span>
              )
            },
            { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.is_active ? 'ACTIVE' : 'CANCELLED'} label={s.is_active ? 'Active' : 'Inactive'} /> },
            ...(canWrite
              ? [
                  {
                    key: 'act',
                    header: '',
                    align: 'right' as const,
                    render: (s: GemoraShop) => (
                      <span onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(s);
                            setModalOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                      </span>
                    )
                  }
                ]
              : [])
          ]}
        />
      </Panel>

      <ShopFormModal
        open={modalOpen}
        shop={editing}
        onClose={() => setModalOpen(false)}
        onDone={() => {
          setModalOpen(false);
          reload();
        }}
      />
    </div>
  );
}

export function ShopFormModal(props: {
  open: boolean;
  shop: GemoraShop | null;
  onClose: () => void;
  onDone: () => void;
}) {
  if (!props.open) return null;
  return <ShopFormModalContent key={props.shop?.id ?? 'new'} {...props} />;
}

function ShopFormModalContent({
  shop,
  onClose,
  onDone
}: {
  open: boolean;
  shop: GemoraShop | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [form, setForm] = useState(
    shop
      ? {
          shop_name: shop.shop_name ?? '',
          owner_name: shop.owner_name ?? '',
          contact_person: shop.contact_person ?? '',
          phone: shop.phone ?? '',
          secondary_phone: shop.secondary_phone ?? '',
          whatsapp: shop.whatsapp ?? '',
          email: shop.email ?? '',
          address: shop.address ?? '',
          city: shop.city ?? '',
          district: shop.district ?? '',
          postal_code: shop.postal_code ?? '',
          business_registration_no: shop.business_registration_no ?? '',
          tax_number: shop.tax_number ?? '',
          credit_limit: String(shop.credit_limit ?? '0'),
          notes: shop.notes ?? '',
          is_active: shop.is_active
        }
      : emptyShop
  );
  const [stages, setStages] = useState<GemoraPaymentStageTemplate[]>(shop?.default_payment_stages ?? []);
  const { run, pending, fieldErrors } = useAction();

  const set = (k: Exclude<keyof typeof emptyShop, 'is_active'>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      credit_limit: Number(form.credit_limit || 0).toFixed(2),
      default_payment_stages: stages
        .filter((s) => s.stage_name.trim())
        .map((s) => ({ stage_name: s.stage_name.trim(), percentage: Number(s.percentage || 0) }))
    };
    const res = shop
      ? await run(() => api.patch(`/api/gemora/shops/${shop.id}/`, payload), 'Shop updated')
      : await run(() => api.post('/api/gemora/shops/', payload), 'Shop created');
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={shop ? `Edit ${shop.shop_name}` : 'New wholesale shop'}
      description="Configure contact details, credit limit, and optional per-shop payment stages."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="gemora-shop-form" loading={pending}>
            {shop ? 'Save changes' : 'Create shop'}
          </Button>
        </>
      }
    >
      <form id="gemora-shop-form" onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Shop name" htmlFor="sh-name" required error={fieldErrors.shop_name}>
            <input id="sh-name" required className={inputClass} value={form.shop_name} onChange={set('shop_name')} />
          </Field>
          <Field label="Owner name" htmlFor="sh-owner">
            <input id="sh-owner" className={inputClass} value={form.owner_name} onChange={set('owner_name')} />
          </Field>
          <Field label="Contact person" htmlFor="sh-cp">
            <input id="sh-cp" className={inputClass} value={form.contact_person} onChange={set('contact_person')} />
          </Field>
          <Field label="Phone" htmlFor="sh-phone" required error={fieldErrors.phone}>
            <input id="sh-phone" required className={inputClass} value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="Secondary phone" htmlFor="sh-phone2">
            <input id="sh-phone2" className={inputClass} value={form.secondary_phone} onChange={set('secondary_phone')} />
          </Field>
          <Field label="WhatsApp" htmlFor="sh-wa">
            <input id="sh-wa" className={inputClass} value={form.whatsapp} onChange={set('whatsapp')} />
          </Field>
          <Field label="Email" htmlFor="sh-email" error={fieldErrors.email}>
            <input id="sh-email" type="email" className={inputClass} value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Credit limit (Rs.)" htmlFor="sh-credit">
            <input id="sh-credit" type="number" min={0} step="0.01" className={inputClass} value={form.credit_limit} onChange={set('credit_limit')} />
          </Field>
          <Field label="Address" htmlFor="sh-addr" className="sm:col-span-2">
            <input id="sh-addr" className={inputClass} value={form.address} onChange={set('address')} />
          </Field>
          <Field label="City" htmlFor="sh-city">
            <input id="sh-city" className={inputClass} value={form.city} onChange={set('city')} />
          </Field>
          <Field label="District" htmlFor="sh-dist">
            <input id="sh-dist" className={inputClass} value={form.district} onChange={set('district')} />
          </Field>
          <Field label="Business registration no." htmlFor="sh-br">
            <input id="sh-br" className={inputClass} value={form.business_registration_no} onChange={set('business_registration_no')} />
          </Field>
          <Field label="Tax number" htmlFor="sh-tax">
            <input id="sh-tax" className={inputClass} value={form.tax_number} onChange={set('tax_number')} />
          </Field>
          <Field label="Notes" htmlFor="sh-notes" className="sm:col-span-2">
            <textarea id="sh-notes" rows={2} className={inputClass} value={form.notes} onChange={set('notes')} />
          </Field>
        </div>

        <GemoraPaymentStagesEditor
          label="Default payment stage template (auto-copied to this shop's new orders)"
          stages={stages}
          onChange={setStages}
        />

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
            className="h-4 w-4 rounded border-line accent-[#1f6f5c]"
          />
          Active shop
        </label>
      </form>
    </Modal>
  );
}
