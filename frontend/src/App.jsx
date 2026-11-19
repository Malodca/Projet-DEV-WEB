import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import MyRegistrations from "./pages/MyRegistrations";
import Profile from "./pages/Profile";
import AdminEvents from "./pages/admin/AdminEvents";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminVenues from "./pages/admin/AdminVenues";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminRegistrations from "./pages/admin/AdminRegistrations";

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/events" replace />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-registrations" element={<MyRegistrations />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin/events" element={<AdminEvents />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/venues" element={<AdminVenues />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/registrations" element={<AdminRegistrations />} />
          <Route path="*" element={<p>Page introuvable</p>} />
        </Routes>
      </main>
    </>
  );
}