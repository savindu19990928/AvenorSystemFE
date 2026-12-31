import React from 'react';
import type { GemoraDeliveryNote } from '../../types/gemora';
import type { BrandIdentity } from '../../types/print';
import { formatDateTime, formatNumber } from '../../utils/format';
import { DocumentPaper } from '../print/DocumentPaper';
import { PrintParty } from '../print/PrintParty';
import { PrintSignatures } from '../print/PrintSignatures';

export function GemoraDeliveryNoteDocument({ note, brand }: { note: GemoraDeliveryNote; brand: BrandIdentity }) {
  const shopName = note.shop?.shop_name ?? note.customer?.company_name ?? '';
  const contact = note.shop?.contact_person ?? note.customer?.contact_person ?? '';
  const phone = note.shop?.phone ?? note.customer?.phone ?? '';
  const address = note.shop?.address ?? note.customer?.delivery_address ?? '';
  const city = note.shop?.city ?? '';
  const items = note.items ?? [];
  const totalPieces = note.total_pieces ?? note.total_packages_or_pieces ?? items.reduce((s, i) => s + (i.quantity || 0), 0);

  return (
    <DocumentPaper
      brand={brand}
      title={note.document_title || 'Gemora Delivery Note'}
      number={note.delivery_number}
      meta={[
        { label: 'Request', value: note.request_number ?? note.order_id ?? '—' },
        { label: 'Issued', value: formatDateTime(note.issued_at) },
        { label: 'Courier', value: note.dispatch_details?.courier_name ?? '—' },
        { label: 'Tracking', value: note.dispatch_details?.tracking_number ?? '—' }
      ]}
    >
      <div className="grid grid-cols-2 gap-8">
        <PrintParty
          label="Deliver to shop"
          name={shopName || contact}
          lines={[note.shop?.shop_code ? `Code: ${note.shop.shop_code}` : '', contact, phone, [address, city].filter(Boolean).join(', ')]}
        />
        <PrintParty
          label="Dispatch status"
          name={note.dispatch_details?.status ?? '—'}
          lines={[
            note.dispatch_details?.dispatched_date ? `Dispatched: ${formatDateTime(note.dispatch_details.dispatched_date)}` : '',
            note.dispatch_details?.estimated_delivery_date ? `ETA: ${note.dispatch_details.estimated_delivery_date}` : ''
          ]}
        />
      </div>

      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-y border-line-strong text-[11px] uppercase tracking-wide text-faint">
            <th className="py-2 pr-3">Style #</th>
            <th className="py-2 pr-3">Product</th>
            <th className="py-2 pr-3">Variant</th>
            <th className="py-2 pr-3">Barcode</th>
            <th className="py-2 text-right">Qty</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((item, idx) => (
            <tr key={idx}>
              <td className="py-2 pr-3 font-mono font-medium">{item.style_number ?? '—'}</td>
              <td className="py-2 pr-3">{item.product_name}</td>
              <td className="py-2 pr-3 text-muted">
                {[item.size, item.color ?? item.colour].filter(Boolean).join(' / ') || '—'}
              </td>
              <td className="py-2 pr-3 font-mono text-[11px] text-muted">{item.barcode ?? item.sku ?? '—'}</td>
              <td className="py-2 text-right font-semibold tabular-nums">{formatNumber(item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-end gap-6 text-base font-semibold">
        <span>Total pieces</span>
        <span className="tabular-nums">{formatNumber(totalPieces)}</span>
      </div>

      {(note.delivery_notes || note.special_instructions) && (
        <section>
          <p className="text-[11px] text-faint">Delivery instructions</p>
          <p className="mt-0.5 text-sm">{note.delivery_notes || note.special_instructions}</p>
        </section>
      )}

      <PrintSignatures labels={['Dispatched by (Gemora)', 'Received by shop (name & signature)']} />
    </DocumentPaper>
  );
}
