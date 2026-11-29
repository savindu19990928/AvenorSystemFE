import React, { useEffect, useState } from 'react';
import type { LineItem, OrderDetail, Product } from '../../types/api';
import { api } from '../../utils/api';
import { useApi } from '../../hooks/useApi';
import { useAction } from '../../hooks/useAction';
import { formatMoney } from '../../utils/format';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { SizeToggleGroup } from '../forms/SizeToggleGroup';
import { ColourTagsInput } from '../forms/ColourTagsInput';
import { inputClass } from '../../utils/styles';

interface OrderItemModalProps {
  order: OrderDetail;
  open: boolean;
  item?: LineItem | null;
  onClose: () => void;
  onDone: () => void;
}

export function OrderItemModal({ order, open, item, onClose, onDone }: OrderItemModalProps) {
  const [productId, setProductId] = useState<string>('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [sizes, setSizes] = useState<string[]>([]);
  const [colours, setColours] = useState<string[]>([]);
  const [fabricGsm, setFabricGsm] = useState('');
  const [printingMethod, setPrintingMethod] = useState('');
  const [reason, setReason] = useState('');

  const { run, pending, fieldErrors } = useAction();

  const products = useApi(
    () => (open ? api.list<Product>('/api/catalog/products/', { brand: order.brand }) : Promise.resolve([] as Product[])),
    [open, order.brand]
  );

  useEffect(() => {
    if (!open) return;
    if (item) {
      setProductId(String(item.product));
      setQuantity(String(item.quantity));
      setUnitPrice(String(item.unit_price));
      setSizes(item.sizes?.length ? item.sizes : item.size ? item.size.split(',').map((s) => s.trim()).filter(Boolean) : []);
      setColours(item.colours?.length ? item.colours : item.colour ? item.colour.split(',').map((c) => c.trim()).filter(Boolean) : []);
      setFabricGsm(item.fabric_gsm ?? '');
      setPrintingMethod(item.printing_method ?? '');
      setReason('');
    } else {
      setProductId('');
      setQuantity('1');
      setUnitPrice('');
      setSizes([]);
      setColours([]);
      setFabricGsm('');
      setPrintingMethod('');
      setReason('');
    }
  }, [open, item]);

  const pickProduct = (idStr: string) => {
    setProductId(idStr);
    const p = products.data?.find((x) => x.id === Number(idStr));
    if (p) {
      if (!item || !unitPrice) setUnitPrice(String(Number(p.base_price)));
      if (!fabricGsm || !item) setFabricGsm(p.default_gsm ?? '');
    }
  };

  const qtyNum = Number(quantity || 0);
  const priceNum = Number(unitPrice || 0);
  const lineTotal = qtyNum * priceNum;
  const delta = item ? qtyNum - item.quantity : qtyNum;
  const valid =
    !!productId &&
    qtyNum >= 1 &&
    unitPrice !== '' &&
    priceNum >= 0 &&
    sizes.length > 0 &&
    colours.length > 0 &&
    !!printingMethod.trim();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const payload = {
      product: Number(productId),
      quantity: qtyNum,
      sizes,
      colours,
      fabric_gsm: fabricGsm.trim(),
      printing_method: printingMethod.trim(),
      unit_price: priceNum.toFixed(2),
      reason: reason.trim()
    };

    const res = item?.id
      ? await run(
          () => api.patch(`/api/orders/orders/${order.id}/items/${item.id}/`, payload),
          'Order item updated & bill ledger synced'
        )
      : await run(
          () => api.post(`/api/orders/orders/${order.id}/items/`, payload),
          'Line item added to order'
        );

    if (res !== undefined) onDone();
  };

  const selectableProducts = (products.data ?? []).filter((p) => p.is_active || p.id === Number(productId));

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={item ? `Edit line item · ${item.product_name}` : `Add line item to ${order.order_id}`}
      description={
        order.has_started_production
          ? 'Production has already started — additions or quantity changes will be recorded on the Order & Bill adjustment ledger.'
          : 'Only products from this order’s brand can be selected.'
      }
      footer={
        <>
          <span className="mr-auto self-center text-sm text-muted">
            Line total <span className="font-semibold tabular-nums text-ink">{formatMoney(lineTotal)}</span>
            {item && delta !== 0 && (
              <span className="ml-2 text-xs text-accent">({delta > 0 ? `+${delta}` : delta} pcs)</span>
            )}
          </span>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="admin-order-item-form" loading={pending} disabled={!valid}>
            {item ? 'Save item' : 'Add item'}
          </Button>
        </>
      }
    >
      <form id="admin-order-item-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Product" htmlFor="oi-product" required className="sm:col-span-2" error={fieldErrors.product}>
            <select
              id="oi-product"
              required
              className={inputClass}
              value={productId}
              disabled={products.loading}
              onChange={(e) => pickProduct(e.target.value)}
            >
              <option value="">{products.loading ? 'Loading products…' : 'Select product'}</option>
              {selectableProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code}){!p.is_active ? ' [Inactive]' : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Quantity" htmlFor="oi-qty" required error={fieldErrors.quantity}>
            <input
              id="oi-qty"
              type="number"
              min={1}
              required
              className={inputClass}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Unit price (Rs.)" htmlFor="oi-price" required error={fieldErrors.unit_price}>
            <input
              id="oi-price"
              type="number"
              min={0}
              step="0.01"
              required
              className={inputClass}
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
            />
          </Field>
          <Field label="Fabric GSM" htmlFor="oi-gsm" error={fieldErrors.fabric_gsm}>
            <input
              id="oi-gsm"
              className={inputClass}
              placeholder="220 GSM"
              value={fabricGsm}
              onChange={(e) => setFabricGsm(e.target.value)}
            />
          </Field>
          <Field label="Printing method" htmlFor="oi-print" required error={fieldErrors.printing_method}>
            <input
              id="oi-print"
              required
              className={inputClass}
              placeholder="Screen Print"
              value={printingMethod}
              onChange={(e) => setPrintingMethod(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Sizes" required error={fieldErrors.sizes ?? fieldErrors.size}>
          <SizeToggleGroup value={sizes} onChange={setSizes} />
        </Field>

        <Field label="Colours" htmlFor="oi-colours" required error={fieldErrors.colours ?? fieldErrors.colour}>
          <ColourTagsInput id="oi-colours" value={colours} onChange={setColours} />
        </Field>

        <Field label="Reason for addition / change" htmlFor="oi-reason" hint="Appears in the Bill adjustment breakdown & Audit log">
          <input
            id="oi-reason"
            className={inputClass}
            placeholder={item ? 'e.g. Customer added 2 extra shirts after production started' : 'e.g. Customer requested extra line item'}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
