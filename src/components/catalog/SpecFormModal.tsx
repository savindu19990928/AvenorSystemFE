import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { Product, ProductSpecification } from '../../types/api';
import { api } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { SIZES } from '../../data/workflow';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { inputClass } from '../../utils/styles';

interface SpecFormModalProps {
  product: Product | null;
  spec?: ProductSpecification | null;
  onClose: () => void;
  onDone: () => void;
}

export function SpecFormModal({ product, spec, onClose, onDone }: SpecFormModalProps) {
  const [size, setSize] = useState('M');
  const [colour, setColour] = useState('');
  const [gsm, setGsm] = useState('');
  const [extra, setExtra] = useState('0');
  const [sku, setSku] = useState('');
  const { run, pending, fieldErrors } = useAction();

  useEffect(() => {
    if (!product) return;
    if (spec) {
      setSize(spec.size);
      setColour(spec.colour);
      setGsm(spec.gsm ?? product.default_gsm ?? '');
      setExtra(String(spec.additional_price ?? '0'));
      setSku(spec.sku ?? '');
    } else {
      setSize('M');
      setColour('');
      setGsm(product.default_gsm ?? '');
      setExtra('0');
      setSku('');
    }
  }, [product, spec]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const payload = {
      size,
      colour: colour.trim(),
      gsm: gsm.trim(),
      additional_price: Number(extra || 0).toFixed(2),
      sku: sku.trim()
    };

    const res = spec
      ? await run<ProductSpecification>(
          () => api.patch<ProductSpecification>(`/api/catalog/products/${product.id}/specifications/${spec.id}/`, payload)
        )
      : await run<ProductSpecification>(
          () => api.post<ProductSpecification>(`/api/catalog/products/${product.id}/specifications/`, payload)
        );

    if (res !== undefined) {
      toast.success(
        spec
          ? `Specification updated${res?.sku ? ` (${res.sku})` : ''}`
          : res?.sku
            ? `SKU ${res.sku} created`
            : 'Variant added'
      );
      onDone();
    }
  };

  return (
    <Modal
      open={!!product}
      onClose={onClose}
      title={spec ? 'Edit product specification' : 'Add size / colour variant'}
      description={
        product
          ? `${product.name} (${product.code}) — Leave SKU blank to auto-generate${spec ? ' or regenerate' : ''}.`
          : undefined
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="spec-form" loading={pending} disabled={!colour.trim()}>
            {spec ? 'Save changes' : 'Add variant'}
          </Button>
        </>
      }
    >
      <form id="spec-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Size" htmlFor="sp-size" error={fieldErrors.size}>
          <select id="sp-size" className={inputClass} value={size} onChange={(e) => setSize(e.target.value)}>
            {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            {spec && !SIZES.includes(spec.size) && <option value={spec.size}>{spec.size}</option>}
          </select>
        </Field>
        <Field label="Colour" htmlFor="sp-colour" required error={fieldErrors.colour}>
          <input id="sp-colour" required className={inputClass} placeholder="e.g. Jet Black" value={colour} onChange={(e) => setColour(e.target.value)} />
        </Field>
        <Field label="GSM" htmlFor="sp-gsm" error={fieldErrors.gsm}>
          <input id="sp-gsm" className={inputClass} placeholder={product?.default_gsm || '220 GSM'} value={gsm} onChange={(e) => setGsm(e.target.value)} />
        </Field>
        <Field label="Additional price (Rs.)" htmlFor="sp-extra" error={fieldErrors.additional_price}>
          <input id="sp-extra" type="number" min={0} step="0.01" className={inputClass} value={extra} onChange={(e) => setExtra(e.target.value)} />
        </Field>
        <Field
          label="SKU"
          htmlFor="sp-sku"
          className="sm:col-span-2"
          hint="Optional custom SKU. Clear or leave empty to auto-generate CODE-COLOUR-SIZE."
          error={fieldErrors.sku}
        >
          <input
            id="sp-sku"
            className={`${inputClass} font-mono`}
            placeholder="Auto-generated if left blank"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
