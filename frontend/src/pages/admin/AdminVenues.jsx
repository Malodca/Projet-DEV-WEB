import AdminCrud from "../../components/AdminCrud";

const fields = [
  { name: "name", label: "Nom", required: true },
  { name: "address", label: "Adresse", required: true },
  { name: "city", label: "Ville", required: true },
  { name: "capacity", label: "Capacité", type: "number", min: 1, required: true },
];

const columns = [
  { key: "name", label: "Nom", sortable: true },
  { key: "address", label: "Adresse" },
  { key: "city", label: "Ville", sortable: true },
  { key: "capacity", label: "Capacité", sortable: true },
];

export default function AdminVenues() {
  return (
    <AdminCrud
      title="Lieux"
      endpoint="/venues"
      columns={columns}
      fields={fields}
      defaultSort="name"
      searchPlaceholder="Rechercher un lieu..."
    />
  );
}
