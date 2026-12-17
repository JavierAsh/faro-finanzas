import { Eye, ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatReceiptSize, getReceipt, type StoredReceiptRecord } from '../lib/receipts';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

interface ReceiptAttachmentProps {
  transactionId?: string;
  hasExistingReceipt?: boolean;
  pendingFile: File | null;
  removedExisting: boolean;
  onSelectFile: (file: File) => void;
  onRemove: () => void;
}

export function ReceiptAttachment({
  transactionId,
  hasExistingReceipt,
  pendingFile,
  removedExisting,
  onSelectFile,
  onRemove,
}: ReceiptAttachmentProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [stored, setStored] = useState<StoredReceiptRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    let active = true;
    if (!transactionId || !hasExistingReceipt || removedExisting || pendingFile) {
      setStored(null);
      return;
    }
    void getReceipt(transactionId).then((rec) => {
      if (active) setStored(rec);
    });
    return () => {
      active = false;
    };
  }, [transactionId, hasExistingReceipt, removedExisting, pendingFile]);

  useEffect(() => {
    const sourceBlob = pendingFile ?? stored?.blob ?? null;
    if (!sourceBlob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(sourceBlob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [pendingFile, stored]);

  const hasPreview = Boolean(pendingFile || (hasExistingReceipt && !removedExisting && stored));
  const sizeLabel = pendingFile
    ? formatReceiptSize(pendingFile.size)
    : stored
      ? formatReceiptSize(stored.size)
      : null;

  return (
    <div className="rounded-2xl border border-border bg-surface-2/80 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-extrabold text-text">Comprobante de pago (opcional)</div>
          <p className="mt-0.5 text-[11px] font-medium text-muted">
            Se comprime y guarda solo en este dispositivo (\$0 en la nube).
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelectFile(file);
            e.target.value = '';
          }}
        />

        {!hasPreview ? (
          <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
            <ImagePlus className="size-4 text-primary" aria-hidden="true" />
            Adjuntar foto
          </Button>
        ) : (
          <div className="flex items-center gap-1.5">
            {previewUrl && (
              <Button variant="soft" size="sm" onClick={() => setZoomOpen(true)}>
                <Eye className="size-3.5" aria-hidden="true" />
                Ver
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
              Cambiar
            </Button>
            <Button
              variant="danger-soft"
              size="icon-sm"
              aria-label="Quitar comprobante"
              onClick={onRemove}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      {hasPreview && previewUrl && (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-surface p-2">
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Ampliar comprobante"
            className="focus-ring size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-border bg-surface-2"
          >
            <img
              src={previewUrl}
              alt="Comprobante adjunto"
              className="h-full w-full object-cover"
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-text">
              {pendingFile ? pendingFile.name : 'Comprobante guardado localmente'}
            </div>
            {sizeLabel && (
              <div className="mt-0.5 text-[11px] font-semibold text-muted">{sizeLabel}</div>
            )}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(zoomOpen && previewUrl)}
        onClose={() => setZoomOpen(false)}
        title="Comprobante de pago"
        subtitle={sizeLabel || 'Guardado localmente en este dispositivo'}
        size="md"
      >
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Comprobante de pago"
            className="mx-auto max-h-[75dvh] w-auto rounded-xl object-contain"
          />
        )}
      </Modal>
    </div>
  );
}
