import { useState } from "react";
import DataTable from "./DataTable";
import ConfirmModal from "./ConfirmModal";
import { apiFetch } from "../api";
import { formatDate } from "../utils/format";

export default function EventParticipants({ eventId, onChange }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [toRemove, setToRemove] = useState(null);
  const [error, setError] = useState("");

  const columns = [
    {
      key: "username",
      label: "Utilisateur",
      render: (registration) => registration.user?.username,
    },
    { key: "email", label: "Email", render: (registration) => registration.user?.email },
    {
      key: "createdAt",
      label: "Inscrit le",
      sortable: true,
      render: (registration) => formatDate(registration.createdAt),
    },
  ];

  async function handleRemove() {
    try {
      await apiFetch(`/registrations/${toRemove.id}`, { method: "DELETE" });
      setError("");
      setRefreshKey((key) => key + 1);
      onChange();
    } catch (err) {
      setError(err.message);
    }
    setToRemove(null);
  }

  return (
    <section className="card">
      <h2>Participants</h2>
      {error && <p className="alert alert-error">{error}</p>}
      <DataTable
        columns={columns}
        fetchData={(query) => apiFetch(`/events/${eventId}/registrations`, { query })}
        refreshKey={refreshKey}
        searchable={false}
        defaultSort="-createdAt"
        emptyMessage="Aucun participant pour le moment"
        actions={(registration) => (
          <button className="btn btn-danger btn-small" onClick={() => setToRemove(registration)}>
            Désinscrire
          </button>
        )}
      />
      <ConfirmModal
        open={toRemove !== null}
        danger
        confirmLabel="Désinscrire"
        message={toRemove ? `Désinscrire ${toRemove.user?.username} de cet événement ?` : ""}
        onConfirm={handleRemove}
        onCancel={() => setToRemove(null)}
      />
    </section>
  );
}
