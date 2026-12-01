import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminCrud from "../../components/AdminCrud";
import StatusBadge from "../../components/StatusBadge";
import { apiFetch } from "../../api";
import { formatDate } from "../../utils/format";

const statusOptions = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "PUBLISHED", label: "Publié" },
  { value: "CANCELLED", label: "Annulé" },
];

export default function AdminEvents() {
  const [categories, setCategories] = useState([]);
  const [venues, setVenues] = useState([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    apiFetch("/categories", { query: { itemsPerPage: 100 } }).then((data) =>
      setCategories(data.items),
    );
    apiFetch("/venues", { query: { itemsPerPage: 100 } }).then((data) => setVenues(data.items));
  }, []);

  const fields = [
    { name: "title", label: "Titre", required: true },
    { name: "description", label: "Description", type: "textarea" },
    { name: "startDate", label: "Début", type: "datetime-local", required: true },
    { name: "endDate", label: "Fin", type: "datetime-local", required: true },
    { name: "capacity", label: "Nombre de places", type: "number", min: 1, required: true },
    {
      name: "status",
      label: "Statut",
      type: "select",
      required: true,
      defaultValue: "DRAFT",
      options: statusOptions,
    },
    {
      name: "categoryId",
      label: "Catégorie",
      type: "select",
      options: categories.map((category) => ({ value: category.id, label: category.name })),
    },
    {
      name: "venueId",
      label: "Lieu",
      type: "select",
      options: venues.map((venue) => ({ value: venue.id, label: `${venue.name} (${venue.city})` })),
    },
  ];

  const columns = [
    { key: "title", label: "Titre", sortable: true },
    {
      key: "startDate",
      label: "Début",
      sortable: true,
      render: (event) => formatDate(event.startDate),
    },
    { key: "category", label: "Catégorie", render: (event) => event.category?.name || "-" },
    { key: "venue", label: "Lieu", render: (event) => event.venue?.name || "-" },
    {
      key: "capacity",
      label: "Inscrits",
      sortable: true,
      render: (event) => `${event.registeredCount} / ${event.capacity}`,
    },
    { key: "status", label: "Statut", render: (event) => <StatusBadge status={event.status} /> },
  ];

  const toolbar = (
    <select value={status} onChange={(event) => setStatus(event.target.value)}>
      <option value="">Tous les statuts</option>
      {statusOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );

  return (
    <AdminCrud
      title="Gestion des événements"
      endpoint="/events"
      columns={columns}
      fields={fields}
      itemLabel={(event) => event.title}
      params={{ status }}
      toolbar={toolbar}
      defaultSort="-startDate"
      searchPlaceholder="Rechercher un événement..."
      extraActions={(event) => (
        <Link to={`/events/${event.id}`} className="btn btn-light btn-small">
          Voir
        </Link>
      )}
    />
  );
}
