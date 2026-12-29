import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title = 'ખાતરી કરો',
  message,
  confirmLabel = 'હા, ખાતરી છે',
  cancelLabel = 'રદ કરો',
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex gap-3 items-center">
        <div
          className={`kpi-icon ${danger ? 'danger' : 'amber'}`}
          style={{ width: 46, height: 46 }}
        >
          <AlertTriangle size={22} />
        </div>
        <p style={{ fontSize: '0.94rem', lineHeight: 1.5 }}>{message}</p>
      </div>
    </Modal>
  );
}
