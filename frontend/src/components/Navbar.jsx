import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/events");
  }

  return (
    <header className="navbar">
      <div className="navbar-main">
        <Link to="/events" className="brand">
          EventHub
        </Link>
        <nav>
          <NavLink to="/events" end>
            Événements
          </NavLink>
          {user && <NavLink to="/my-registrations">Mes inscriptions</NavLink>}
        </nav>
        <div className="navbar-user">
          {user ? (
            <>
              <NavLink to="/profile">{user.username}</NavLink>
              <span
                className={
                  user.role === "ADMIN" ? "badge badge-admin" : "badge badge-user"
                }
              >
                {user.role}
              </span>
              <button className="btn btn-light btn-small" onClick={handleLogout}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Connexion</NavLink>
              <Link to="/register" className="btn btn-small">
                Inscription
              </Link>
            </>
          )}
        </div>
      </div>
      {isAdmin && (
        <nav className="admin-bar">
          <span>Administration :</span>
          <NavLink to="/admin/events">Événements</NavLink>
          <NavLink to="/admin/categories">Catégories</NavLink>
          <NavLink to="/admin/venues">Lieux</NavLink>
          <NavLink to="/admin/users">Utilisateurs</NavLink>
          <NavLink to="/admin/registrations">Inscriptions</NavLink>
        </nav>
      )}
    </header>
  );
}