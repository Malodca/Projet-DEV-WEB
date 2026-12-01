import { useState } from "react";
import Modal from "./Modal";

export default function ConfirmModal({
  open,
  title = "Confirmation",
  message,
  confirmLabel = "Confirmer",
  danger = false,
  onConfirm,
  onCancel,
}) {
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p>{message}</p>
      <div className="modal-actions">
        <button className="btn btn-light" onClick={onCancel} disabled={loading}>
          Annuler
        </button>
        <button
          className={danger ? "btn btn-danger" : "btn"}
          onClick={handleConfirm}
          disabled={loading}
        >
          {loading ? "Patientez..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
