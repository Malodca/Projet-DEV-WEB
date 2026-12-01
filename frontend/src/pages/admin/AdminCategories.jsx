import AdminCrud from "../../components/AdminCrud";
import { formatDate } from "../../utils/format";

const fields = [
  { name: "name", label: "Nom", required: true },
  { name: "color", label: "Couleur", type: "color", defaultValue: "#4f46e5" },
];

const columns = [
  { key: "name", label: "Nom", sortable: true },
  {
    key: "color",
    label: "Couleur",
    render: (category) => (
      <span className="badge" style={{ background: category.color }}>
        {category.color}
      </span>
    ),
  },
  {
    key: "createdAt",
    label: "Créée le",
    sortable: true,
    render: (category) => formatDate(category.createdAt),
  },
];

export default function AdminCategories() {
  return (
    <AdminCrud
      title="Catégories"
      endpoint="/categories"
      columns={columns}
      fields={fields}
      defaultSort="name"
      searchPlaceholder="Rechercher une catégorie..."
    />
  );
}
