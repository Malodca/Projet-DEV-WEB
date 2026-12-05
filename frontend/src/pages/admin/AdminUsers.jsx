import { useState } from "react";
import AdminCrud from "../../components/AdminCrud";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/format";

const roleOptions = [
  { value: "USER", label: "Utilisateur" },
  { value: "ADMIN", label: "Administrateur" },
];

const fields = (item) => [
  { name: "username", label: "Nom d'utilisateur", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  {
    name: "role",
    label: "Rôle",
    type: "select",
    required: true,
    options: roleOptions,
    defaultValue: "USER",
  },
  item.id
    ? {
        name: "password",
        label: "Nouveau mot de passe (optionnel)",
        type: "password",
        optional: true,
      }
    : { name: "password", label: "Mot de passe", type: "password", required: true },
];

export default function AdminUsers() {
  const { user } = useAuth();
  const [role, setRole] = useState("");

  const formFields = (item) =>
    item.id === user.id ? fields(item).filter((field) => field.name !== "role") : fields(item);

  const columns = [
    { key: "username", label: "Nom d'utilisateur", sortable: true },
    { key: "email", label: "Email", sortable: true },
    {
      key: "role",
      label: "Rôle",
      sortable: true,
      render: (item) => (
        <span className={item.role === "ADMIN" ? "badge badge-admin" : "badge badge-user"}>
          {item.role}
        </span>
      ),
    },
    {
      key: "createdAt",
      label: "Inscrit le",
      sortable: true,
      render: (item) => formatDate(item.createdAt),
    },
  ];

  const toolbar = (
    <select value={role} onChange={(event) => setRole(event.target.value)}>
      <option value="">Tous les rôles</option>
      {roleOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );

  return (
    <AdminCrud
      title="Utilisateurs"
      endpoint="/users"
      columns={columns}
      fields={formFields}
      itemLabel={(item) => item.username}
      params={{ role }}
      toolbar={toolbar}
      defaultSort="username"
      searchPlaceholder="Rechercher par nom ou email..."
      canDelete={(item) => item.id !== user.id}
    />
  );
}
