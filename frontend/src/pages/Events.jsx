import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../api";
import { formatDate } from "../utils/format";

export default function Events() {
  const { user, isAdmin } = useAuth();
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [upcoming, setUpcoming] = useState(true);

  useEffect(() => {
    apiFetch("/categories", { query: { itemsPerPage: 100 } }).then((data) =>
      setCategories(data.items),
    );
  }, []);

  const columns = [
    {
      key: "title",
      label: "Titre",
      sortable: true,
      render: (event) => <Link to={`/events/${event.id}`}>{event.title}</Link>,
    },
    {
      key: "startDate",
      label: "Date",
      sortable: true,
      render: (event) => formatDate(event.startDate),
    },
    {
      key: "category",
      label: "Catégorie",
      render: (event) =>
        event.category ? (
          <span className="badge" style={{ background: event.category.color }}>
            {event.category.name}
          </span>
        ) : (
          "-"
        ),
    },
    {
      key: "venue",
      label: "Lieu",
      render: (event) =>
        event.venue ? `${event.venue.name} (${event.venue.city})` : "-",
    },
    {
      key: "places",
      label: "Places restantes",
      render: (event) =>
        event.remainingPlaces === 0 ? (
          <span className="badge badge-full">Complet</span>
        ) : (
          `${event.remainingPlaces} / ${event.capacity}`
        ),
    },
  ];

  if (isAdmin) {
    columns.push({
      key: "status",
      label: "Statut",
      render: (event) => <StatusBadge status={event.status} />,
    });
  }

  if (user) {
    columns.push({
      key: "me",
      label: "",
      render: (event) =>
        event.myRegistrationId ? (
          <span className="badge badge-success">Inscrit</span>
        ) : null,
    });
  }

  const toolbar = (
    <>
      <select
        value={categoryId}
        onChange={(event) => setCategoryId(event.target.value)}
      >
        <option value="">Toutes les catégories</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={upcoming}
          onChange={(event) => setUpcoming(event.target.checked)}
        />
        À venir uniquement
      </label>
    </>
  );

  return (
    <section>
      <div className="page-header">
        <h1>Événements</h1>
        {isAdmin && (
          <Link to="/admin/events" className="btn">
            Gérer les événements
          </Link>
        )}
      </div>
      <DataTable
        columns={columns}
        fetchData={(query) => apiFetch("/events", { query })}
        params={{ categoryId, upcoming: upcoming ? "true" : "" }}
        toolbar={toolbar}
        defaultSort="startDate"
        searchPlaceholder="Rechercher un événement..."
        emptyMessage="Aucun événement trouvé"
      />
    </section>
  );
}