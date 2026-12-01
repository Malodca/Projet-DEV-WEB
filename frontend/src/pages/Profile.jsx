import { useState } from "react";
import FormBuilder from "../components/FormBuilder";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../api";

const fields = [
  { name: "username", label: "Nom d'utilisateur", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  {
    name: "password",
    label: "Nouveau mot de passe (laisser vide pour ne pas changer)",
    type: "password",
    optional: true,
  },
  {
    name: "currentPassword",
    label: "Mot de passe actuel (obligatoire pour changer de mot de passe)",
    type: "password",
    optional: true,
  },
];

export default function Profile() {
  const { user, setUser } = useAuth();
  const [success, setSuccess] = useState("");
  const [formKey, setFormKey] = useState(0);

  async function handleSubmit(values) {
    setSuccess("");
    const updatedUser = await apiFetch(`/users/${user.id}`, { method: "PATCH", body: values });
    setUser(updatedUser);
    setSuccess("Profil mis à jour");
    setFormKey((key) => key + 1);
  }

  return (
    <div className="card auth-card">
      <h1>Mon profil</h1>
      <p>
        Rôle : <strong>{user.role}</strong>
      </p>
      {success && <p className="alert alert-success">{success}</p>}
      <FormBuilder key={formKey} fields={fields} initialValues={user} onSubmit={handleSubmit} />
    </div>
  );
}
