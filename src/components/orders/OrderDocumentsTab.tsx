import React, { useState } from 'react';
import { FileIcon, PaperclipIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import type { OrderDetail, OrderDocument } from '../../types/api';
import { api, fileUrl } from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import { useAction } from '../../hooks/useAction';
import { DOCUMENT_TYPES } from '../../data/workflow';
import { formatDateTime, humanize } from '../../utils/format';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { DocumentUploadModal } from '../workflow/DocumentUploadModal';
import { EditOrderDocumentModal } from './EditOrderDocumentModal';

export function OrderDocumentsTab({ order, onChanged }: { order: OrderDetail; onChanged: () => void }) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<OrderDocument | null>(null);
  const [deleting, setDeleting] = useState<OrderDocument | null>(null);
  const { run, pending } = useAction();

  const docs = order.documents ?? [];

  const remove = async () => {
    if (!deleting) return;
    const res = await run(
      () => api.del(`/api/orders/orders/${order.id}/documents/${deleting.id}/`),
      'Document removed from order'
    );
    if (res !== undefined) {
      setDeleting(null);
      onChanged();
    }
  };

  return (
    <div className="p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-sm text-muted">
          Quotation, artwork, PO, invoice, receipts and delivery note — all filed under this Order ID.
        </p>
        <Button size="sm" icon={PaperclipIcon} onClick={() => setUploading(true)}>
          Attach
        </Button>
      </div>
      <ul className="grid gap-x-8 sm:grid-cols-2">
        {DOCUMENT_TYPES.map((t) => {
          const matches = docs.filter((d) => d.document_type === t.value);
          return (
            <li key={t.value} className="border-b border-line py-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-ink">{t.label}</span>
                <span className={`text-xs ${matches.length ? 'text-ok' : 'text-faint'}`}>
                  {matches.length ? `${matches.length} attached` : 'Missing'}
                </span>
              </div>
              {matches.map((d) => (
                <div key={d.id} className="mt-1.5 flex items-center justify-between gap-2">
                  <a
                    href={fileUrl(d.file)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-w-0 items-center gap-2 text-sm text-accent hover:underline"
                  >
                    <FileIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{d.title}</span>
                    <span className="shrink-0 text-xs text-faint">
                      {d.uploaded_by_name} · {formatDateTime(d.created_at)}
                    </span>
                  </a>
                  {isAdmin && (
                    <div className="inline-flex shrink-0 items-center gap-0.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={PencilIcon}
                        onClick={() => setEditing(d)}
                        aria-label={`Edit ${d.title}`}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2Icon}
                        onClick={() => setDeleting(d)}
                        aria-label={`Delete ${d.title}`}
                      />
                    </div>
                  )}
                </div>
              ))}
            </li>
          );
        })}
      </ul>
      {docs.some((d) => !DOCUMENT_TYPES.find((t) => t.value === d.document_type)) && (
        <div className="mt-4">
          <p className="text-xs text-muted">Other</p>
          <div className="mt-1 space-y-1">
            {docs
              .filter((d) => !DOCUMENT_TYPES.find((t) => t.value === d.document_type))
              .map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-2">
                  <a
                    href={fileUrl(d.file)}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-sm text-accent hover:underline"
                  >
                    {d.title} ({d.document_type_display ?? humanize(d.document_type)})
                  </a>
                  {isAdmin && (
                    <div className="inline-flex shrink-0 items-center gap-0.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={PencilIcon}
                        onClick={() => setEditing(d)}
                        aria-label={`Edit ${d.title}`}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2Icon}
                        onClick={() => setDeleting(d)}
                        aria-label={`Delete ${d.title}`}
                      />
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      <DocumentUploadModal
        open={uploading}
        orderId={order.id}
        orderCode={order.order_id}
        onClose={() => setUploading(false)}
        onDone={() => {
          setUploading(false);
          onChanged();
        }}
      />

      <EditOrderDocumentModal
        orderId={order.id}
        doc={editing}
        onClose={() => setEditing(null)}
        onDone={() => {
          setEditing(null);
          onChanged();
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        pending={pending}
        danger
        title={deleting ? `Delete "${deleting.title}"?` : 'Delete document'}
        message="This attachment will be permanently removed from the order and logged in the Audit timeline."
        confirmLabel="Delete document"
      />
    </div>
  );
}
