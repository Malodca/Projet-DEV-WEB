const labels = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publié",
  CANCELLED: "Annulé",
};
export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{labels[status] || status}</span>;
}