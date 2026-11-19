import { Link, NavLink } from "react-router-dom";
export default function Navbar() {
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
<NavLink to="/my-registrations">Mes inscriptions</NavLink>
<NavLink to="/admin/events">Admin</NavLink>
</nav>
<div className="navbar-user">
<NavLink to="/login">Connexion</NavLink>
<Link to="/register" className="btn btn-small">
Inscription
</Link>
</div>
</div>
</header>
);
}