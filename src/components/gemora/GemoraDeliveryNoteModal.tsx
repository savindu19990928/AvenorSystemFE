import React from 'react';
import type { GemoraDeliveryNote } from '../../types/gemora';
import type { BrandIdentity } from '../../types/print';
import { api } from '../../utils/api';
import { useApi } from '../../hooks/useApi';
import { gemoraLogo } from '../../data/brandLogos';
import { DocumentViewer } from '../print/DocumentViewer';
import { GemoraDeliveryNoteDocument } from './GemoraDeliveryNoteDocument';

export function GemoraDeliveryNoteModal({ deliveryId, onClose }: { deliveryId: number | null; onClose: () => void }) {
  const { data, loading, error, reload } = useApi(
    () => (deliveryId ? api.get<GemoraDeliveryNote>(`/api/gemora/deliveries/${deliveryId}/delivery-note/`) : Promise.resolve(null)),
    [deliveryId]
  );

  const rawCompany = data?.brand?.company?.trim();
  const company =
    !rawCompany || /^avenor\s*\(pvt\)\s*ltd$/i.test(rawCompany)
      ? 'Avenor Apparel (Pvt) Ltd'
      : rawCompany;

  const brand: BrandIdentity = {
    name: data?.brand?.name || 'Gemora',
    company,
    positioning: data?.brand?.positioning || 'Wholesale Clothing Brand',
    tone: 'standard',
    code: 'GEMORA',
    logo: gemoraLogo
  };

  return (
    <DocumentViewer
      open={deliveryId !== null}
      onClose={onClose}
      title={data ? `Gemora delivery note ${data.delivery_number}` : 'Gemora delivery note'}
      filename={`gemora-delivery-note-${data?.delivery_number ?? deliveryId}`}
      loading={loading && !data}
      error={error}
      onRetry={reload}
    >
      {data && <GemoraDeliveryNoteDocument note={data} brand={brand} />}
    </DocumentViewer>
  );
}
