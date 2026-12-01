import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";
import StatusBadge from "../components/StatusBadge";
import EventParticipants from "../components/EventParticipants";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../api";
import { formatDate, isPast } from "../utils/format";

export default function EventDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const [event, setEvent] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);

  function loadEvent() {
    apiFetch(`/events/${id}`)
      .then((data) => setEvent(data))
      .catch((err) => {
        if (err.status === 404) setNotFound(true);
        else setError(err.message);
      });
  }

  useEffect(() => {
    loadEvent();
  }, [id, user]);

  async function handleRegister() {
    setError("");
    try {
      await apiFetch(`/events/${id}/registrations`, { method: "POST" });
      loadEvent();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancel() {
    setError("");
    try {
      await apiFetch(`/registrations/${event.myRegistrationId}`, { method: "DELETE" });
      loadEvent();
    } catch (err) {
      setError(err.message);
    }
    setConfirmCancel(false);
  }

  if (notFound) {
    return (
      <div className="card">
        <h1>Événement introuvable</h1>
        <Link to="/events">Retour aux événements</Link>
      </div>
    );
  }

  if (!event) return <p>Chargement...</p>;

  const started = isPast(event.startDate);
  const canRegister =
    user &&
    !event.myRegistrationId &&
    event.status === "PUBLISHED" &&
    !started &&
    event.remainingPlaces > 0;

  return (
    <>
      <Link to="/events" className="back-link">
        ← Retour aux événements
      </Link>

      <div className="card">
        <div className="event-badges">
          {event.category && (
            <span className="badge" style={{ background: event.category.color }}>
              {event.category.name}
            </span>
          )}
          {isAdmin && <StatusBadge status={event.status} />}
        </div>
        <h1>{event.title}</h1>
        <p className="event-description">{event.description}</p>

        <ul className="event-infos">
          <li>
            <strong>Début :</strong> {formatDate(event.startDate)}
          </li>
          <li>
            <strong>Fin :</strong> {formatDate(event.endDate)}
          </li>
          <li>
            <strong>Lieu :</strong>{" "}
            {event.venue
              ? `${event.venue.name}, ${event.venue.address}, ${event.venue.city}`
              : "Non défini"}
          </li>
          <li>
            <strong>Places :</strong> {event.registeredCount} inscrit(s) sur {event.capacity},{" "}
            {event.remainingPlaces} restante(s)
          </li>
        </ul>

        {error && <p className="alert alert-error">{error}</p>}

        <div className="event-actions">
          {!user && (
            <Link to="/login" state={{ from: `/events/${id}` }} className="btn">
              Se connecter pour s'inscrire
            </Link>
          )}
          {canRegister && (
            <button className="btn" onClick={handleRegister}>
              S'inscrire
            </button>
          )}
          {event.myRegistrationId && (
            <>
              <span className="badge badge-success">Vous êtes inscrit</span>
              {!started && (
                <button className="btn btn-danger" onClick={() => setConfirmCancel(true)}>
                  Annuler mon inscription
                </button>
              )}
            </>
          )}
          {user && !event.myRegistrationId && event.remainingPlaces === 0 && (
            <span className="badge badge-full">Complet</span>
          )}
          {started && <span className="badge">Événement passé</span>}
          {event.status === "CANCELLED" && (
            <span className="badge badge-cancelled">Événement annulé</span>
          )}
        </div>
      </div>

      {isAdmin && <EventParticipants eventId={id} onChange={loadEvent} />}

      <ConfirmModal
        open={confirmCancel}
        danger
        title="Annuler l'inscription"
        message={`Voulez-vous vraiment annuler votre inscription à « ${event.title} » ?`}
        confirmLabel="Oui, annuler"
        onConfirm={handleCancel}
        onCancel={() => setConfirmCancel(false)}
      />
    </>
  );
}
