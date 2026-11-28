import { useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "../components/DataTable";
import ConfirmModal from "../components/ConfirmModal";
import { apiFetch } from "../api";
import { formatDate, isPast } from "../utils/format";

export default function MyRegistrations() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [toCancel, setToCancel] = useState(null);
  const [error, setError] = useState("");

  const columns = [
    {
      key: "event",
      label: "Événement",
      render: (registration) => (
        <Link to={`/events/${registration.event.id}`}>
          {registration.event.title}
        </Link>
      ),
    },
    {
      key: "date",
      label: "Date",
      render: (registration) => formatDate(registration.event.startDate),
    },
    {
      key: "venue",
      label: "Lieu",
      render: (registration) =>
        registration.event.venue ? registration.event.venue.city : "-",
    },
    {
      key: "createdAt",
      label: "Inscrit le",
      sortable: true,
      render: (registration) => formatDate(registration.createdAt),
    },
  ];

  async function handleCancel() {
    try {
      await apiFetch(`/registrations/${toCancel.id}`, { method: "DELETE" });
      setError("");
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setError(err.message);
    }
    setToCancel(null);
  }

  return (
    <section>
      <div className="page-header">
        <h1>Mes inscriptions</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <DataTable
        columns={columns}
        fetchData={(query) => apiFetch("/registrations", { query })}
        params={{ mine: "true" }}
        refreshKey={refreshKey}
        searchable={false}
        defaultSort="-createdAt"
        emptyMessage="Vous n'êtes inscrit à aucun événement"
        actions={(registration) =>
          isPast(registration.event.startDate) ? (
            <span className="badge">Passé</span>
          ) : (
            <button
              className="btn btn-danger btn-small"
              onClick={() => setToCancel(registration)}
            >
              Annuler
            </button>
          )
        }
      />

      <ConfirmModal
        open={Boolean(toCancel)}
        danger
        title="Annuler l'inscription"
        message={
          toCancel
            ? `Voulez-vous vraiment annuler votre inscription à « ${toCancel.event.title} » ?`
            : ""
        }
        confirmLabel="Oui, annuler"
        onConfirm={handleCancel}
        onCancel={() => setToCancel(null)}
      />
    </section>
  );
}