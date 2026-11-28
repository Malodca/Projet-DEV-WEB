export default function Pagination({ page, total, pageSize, onChange }) {
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);

  return (
    <div className="pagination">
      <button
        className="btn btn-light btn-small"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Précédent
      </button>
      <span>
        Page {page} / {pageCount} · {total} résultat{total > 1 ? "s" : ""}
      </span>
      <button
        className="btn btn-light btn-small"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        Suivant
      </button>
    </div>
  );
}
