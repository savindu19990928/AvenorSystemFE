import React, { useEffect, useState } from 'react';
import type { OrderDocument } from '../../types/api';
import { api, apiRequest } from '../../utils/api';
import { useAction } from '../../hooks/useAction';
import { DOCUMENT_TYPES } from '../../data/workflow';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { inputClass } from '../../utils/styles';

interface EditOrderDocumentModalProps {
  orderId: number;
  doc: OrderDocument | null;
  onClose: () => void;
  onDone: () => void;
}

export function EditOrderDocumentModal({ orderId, doc, onClose, onDone }: EditOrderDocumentModalProps) {
  const [docType, setDocType] = useState('PURCHASE_ORDER');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const { run, pending, fieldErrors } = useAction();

  useEffect(() => {
    if (!doc) return;
    setDocType(doc.document_type);
    setTitle(doc.title ?? '');
    setNotes(doc.notes ?? '');
    setFile(null);
  }, [doc]);

  if (!doc) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(() => {
      if (file) {
        const fd = new FormData();
        fd.append('document_type', docType);
        fd.append('title', title.trim());
        fd.append('notes', notes.trim());
        fd.append('file', file);
        return apiRequest(`/api/orders/orders/${orderId}/documents/${doc.id}/`, { method: 'PATCH', body: fd });
      }
      return api.patch(`/api/orders/orders/${orderId}/documents/${doc.id}/`, {
        document_type: docType,
        title: title.trim(),
        notes: notes.trim()
      });
    }, 'Document updated');
    if (res !== undefined) onDone();
  };

  return (
    <Modal
      open={!!doc}
      onClose={onClose}
      title="Edit order document"
      description={doc.title}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="edit-doc-form" loading={pending} disabled={!title.trim()}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="edit-doc-form" onSubmit={submit} className="space-y-4">
        <Field label="Document type" htmlFor="ed-type" required error={fieldErrors.document_type}>
          <select id="ed-type" className={inputClass} value={docType} onChange={(e) => setDocType(e.target.value)}>
            {DOCUMENT_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            {!DOCUMENT_TYPES.some((d) => d.value === docType) && <option value={docType}>{docType}</option>}
          </select>
        </Field>
        <Field label="Title" htmlFor="ed-title" required error={fieldErrors.title}>
          <input id="ed-title" required className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Replace file (optional)" htmlFor="ed-file" error={fieldErrors.file}>
          <input
            id="ed-file"
            type="file"
            className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-canvas file:px-3 file:py-2 file:text-sm"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </Field>
        <Field label="Notes" htmlFor="ed-notes" error={fieldErrors.notes}>
          <textarea id="ed-notes" rows={2} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
