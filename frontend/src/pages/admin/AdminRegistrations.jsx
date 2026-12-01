import { useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "../../components/DataTable";
import ConfirmModal from "../../components/ConfirmModal";
import { apiFetch } from "../../api";
import { formatDate } from "../../utils/format";

export default function AdminRegistrations() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState("");

  const columns = [
    { key: "user", label: "Utilisateur", render: (registration) => registration.user?.username },
    { key: "email", label: "Email", render: (registration) => registration.user?.email },
    {
      key: "event",
      label: "Événement",
      render: (registration) => (
        <Link to={`/events/${registration.event.id}`}>{registration.event.title}</Link>
      ),
    },
    {
      key: "date",
      label: "Date de l'événement",
      render: (registration) => formatDate(registration.event.startDate),
    },
    {
      key: "createdAt",
      label: "Inscrit le",
      sortable: true,
      render: (registration) => formatDate(registration.createdAt),
    },
  ];

  async function handleDelete() {
    try {
      await apiFetch(`/registrations/${toDelete.id}`, { method: "DELETE" });
      setError("");
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setError(err.message);
    }
    setToDelete(null);
  }

  return (
    <section>
      <div className="page-header">
        <h1>Toutes les inscriptions</h1>
      </div>
      {error && <p className="alert alert-error">{error}</p>}
      <DataTable
        columns={columns}
        fetchData={(query) => apiFetch("/registrations", { query })}
        refreshKey={refreshKey}
        searchable={false}
        defaultSort="-createdAt"
        emptyMessage="Aucune inscription"
        actions={(registration) => (
          <button className="btn btn-danger btn-small" onClick={() => setToDelete(registration)}>
            Supprimer
          </button>
        )}
      />
      <ConfirmModal
        open={toDelete !== null}
        danger
        confirmLabel="Supprimer"
        message={
          toDelete
            ? `Supprimer l'inscription de ${toDelete.user?.username}` +
              ` à « ${toDelete.event.title} » ?`
            : ""
        }
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
