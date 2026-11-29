import React, { useEffect, useState } from 'react';
import type { Product } from '../../types/api';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { PRODUCT_TYPES } from '../../data/workflow';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { BrandPicker } from '../forms/BrandPicker';
import { inputClass } from '../../utils/styles';

interface ProductFormState {
  name: string;
  code: string;
  product_type: string;
  default_gsm: string;
  fabric_composition: string;
  base_price: string;
  description: string;
  is_active: boolean;
}

const empty: ProductFormState = {
  name: '',
  code: '',
  product_type: 'TSHIRT',
  default_gsm: '',
  fabric_composition: '',
  base_price: '',
  description: '',
  is_active: true
};

interface ProductFormModalProps {
  open: boolean;
  product?: Product | null;
  onClose: () => void;
  onDone: () => void;
  defaultBrand?: number | null;
}

export function ProductFormModal({ open, product, onClose, onDone, defaultBrand }: ProductFormModalProps) {
  const [brand, setBrand] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormState>(empty);
  const { run, pending, fieldErrors } = useAction();

  useEffect(() => {
    if (!open) return;
    if (product) {
      setBrand(product.brand);
      setForm({
        name: product.name,
        code: product.code,
        product_type: product.product_type,
        default_gsm: product.default_gsm ?? '',
        fabric_composition: product.fabric_composition ?? '',
        base_price: String(product.base_price ?? ''),
        description: product.description ?? '',
        is_active: product.is_active
      });
    } else {
      setBrand(defaultBrand ?? null);
      setForm(empty);
    }
  }, [open, product, defaultBrand]);

  const set = (k: Exclude<keyof ProductFormState, 'is_active'>) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      brand,
      name: form.name.trim(),
      code: form.code.trim(),
      product_type: form.product_type,
      default_gsm: form.default_gsm.trim(),
      fabric_composition: form.fabric_composition.trim(),
      base_price: Number(form.base_price).toFixed(2),
      description: form.description.trim(),
      is_active: form.is_active
    };
    const res = product
      ? await run(() => api.patch<Product>(`/api/catalog/products/${product.id}/`, payload), 'Product updated')
      : await run(() => api.post<Product>('/api/catalog/products/', payload), 'Product added to catalogue');
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={product ? `Edit ${product.name}` : 'New product'}
      description="Products belong to exactly one brand and can't be mixed across brands."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="product-form"
            loading={pending}
            disabled={!brand || !form.name.trim() || !form.code.trim() || !form.default_gsm.trim() || form.base_price === ''}
          >
            {product ? 'Save changes' : 'Add product'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} className="space-y-5">
        <BrandPicker value={brand} onChange={setBrand} error={fieldErrors.brand} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="p-name" required error={fieldErrors.name}>
            <input id="p-name" required className={inputClass} value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Product code" htmlFor="p-code" required error={fieldErrors.code}>
            <input id="p-code" required className={inputClass} placeholder="PREM-TSHIRT-220" value={form.code} onChange={set('code')} />
          </Field>
          <Field label="Type" htmlFor="p-type" error={fieldErrors.product_type}>
            <select id="p-type" className={inputClass} value={form.product_type} onChange={set('product_type')}>
              {PRODUCT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Default GSM" htmlFor="p-gsm" required error={fieldErrors.default_gsm}>
            <input id="p-gsm" required className={inputClass} placeholder="220 GSM" value={form.default_gsm} onChange={set('default_gsm')} />
          </Field>
          <Field label="Fabric composition" htmlFor="p-fab" error={fieldErrors.fabric_composition}>
            <input id="p-fab" className={inputClass} placeholder="100% Combed Cotton" value={form.fabric_composition} onChange={set('fabric_composition')} />
          </Field>
          <Field label="Base price (Rs.)" htmlFor="p-price" required error={fieldErrors.base_price}>
            <input id="p-price" type="number" min={0} step="0.01" required className={inputClass} value={form.base_price} onChange={set('base_price')} />
          </Field>
          <Field label="Description" htmlFor="p-desc" className="sm:col-span-2" error={fieldErrors.description}>
            <textarea id="p-desc" rows={2} className={inputClass} value={form.description} onChange={set('description')} />
          </Field>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-line accent-[#1f6f5c]"
            checked={form.is_active}
            onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
          />
          Active in catalogue (selectable on quotations &amp; orders)
        </label>
      </form>
    </Modal>
  );
}
