import { useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "../../components/DataTable";
import ConfirmModal from "../../components/ConfirmModal";
import Modal from "../../components/Modal"; // AJOUT
import FormBuilder from "../../components/FormBuilder"; // AJOUT
import { apiFetch } from "../../api";
import { formatDate } from "../../utils/format";

// AJOUT : extrait la liste d'une réponse paginée (selon le nom du champ renvoyé par l'API)
function getItems(page) {
  if (Array.isArray(page)) return page;
  return page?.items ?? page?.data ?? page?.rows ?? page?.results ?? [];
}

export default function AdminRegistrations() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false); // AJOUT
  const [userOptions, setUserOptions] = useState([]); // AJOUT
  const [eventOptions, setEventOptions] = useState([]); // AJOUT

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

  // AJOUT : charge les utilisateurs et les événements, puis ouvre la fenêtre
  async function openRegisterForm() {
    try {
      const [usersPage, eventsPage] = await Promise.all([
        apiFetch("/users", { query: { itemsPerPage: 100 } }),
        apiFetch("/events", { query: { itemsPerPage: 100 } }),
      ]);

      setUserOptions(
        getItems(usersPage)
          .map((u) => ({ value: u.id, label: `${u.username} (${u.email})` }))
          .sort((a, b) => a.label.localeCompare(b.label))
      );
      setEventOptions(
        getItems(eventsPage)
          .filter((e) => e.status !== "DRAFT" && e.status !== "CANCELLED")
          .map((e) => ({ value: e.id, label: `${e.title} — ${formatDate(e.startDate)}` }))
      );
      setError("");
      setShowForm(true);
    } catch (err) {
      setError(err.message);
    }
  }

  // AJOUT : inscrit l'utilisateur choisi à l'événement choisi
  async function handleRegister(values) {
    await apiFetch(`/events/${values.eventId}/registrations`, {
      method: "POST",
      body: { userId: values.userId },
    });
    setShowForm(false);
    setRefreshKey((key) => key + 1);
  }

  // AJOUT
  const registerFields = [
    { name: "userId", label: "Utilisateur", type: "select", required: true, options: userOptions },
    { name: "eventId", label: "Événement", type: "select", required: true, options: eventOptions },
  ];

  return (
    <section>
      <div className="page-header">
        <h1>Toutes les inscriptions</h1>
        {/* AJOUT */}
        <button className="btn" onClick={openRegisterForm}>
          + Inscrire un utilisateur
        </button>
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
      {/* AJOUT */}
      <Modal
        open={showForm}
        title="Inscrire un utilisateur"
        onClose={() => setShowForm(false)}
      >
        {showForm && (
          <FormBuilder
            fields={registerFields}
            onSubmit={handleRegister}
            onCancel={() => setShowForm(false)}
            submitLabel="Inscrire"
          />
        )}
      </Modal>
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