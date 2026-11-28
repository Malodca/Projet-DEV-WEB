import { useEffect, useState } from "react";
import Pagination from "./Pagination";

export default function DataTable({
  columns,
  fetchData,
  params = {},
  actions,
  toolbar,
  refreshKey = 0,
  pageSize = 10,
  searchable = true,
  searchPlaceholder = "Rechercher...",
  defaultSort = "",
  emptyMessage = "Aucun résultat",
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(defaultSort);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [paramsKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchData({ ...params, page, itemsPerPage: pageSize, q: query, sort })
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, query, sort, paramsKey, refreshKey]);

  function handleSort(column) {
    if (!column.sortable) return;
    const key = column.sortKey || column.key;
    setSort(sort === key ? "-" + key : key);
    setPage(1);
  }

  function sortIcon(column) {
    const key = column.sortKey || column.key;
    if (sort === key) return " ▲";
    if (sort === "-" + key) return " ▼";
    return "";
  }

  const colSpan = columns.length + (actions ? 1 : 0);

  return (
    <div className="datatable">
      {(searchable || toolbar) && (
        <div className="datatable-toolbar">
          {searchable && (
            <input
              type="search"
              className="search"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          )}
          {toolbar}
        </div>
      )}

      {error && <p className="alert alert-error">{error}</p>}

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={column.sortable ? "sortable" : ""}
                  onClick={() => handleSort(column)}
                >
                  {column.label}
                  {column.sortable && sortIcon(column)}
                </th>
              ))}
              {actions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={colSpan} className="empty">
                  Chargement...
                </td>
              </tr>
            )}
            {!loading && data.items.length === 0 && (
              <tr>
                <td colSpan={colSpan} className="empty">
                  {emptyMessage}
                </td>
              </tr>
            )}
            {!loading &&
              data.items.map((item) => (
                <tr key={item.id}>
                  {columns.map((column) => (
                    <td key={column.key}>
                      {column.render ? column.render(item) : item[column.key]}
                    </td>
                  ))}
                  {actions && <td className="actions">{actions(item)}</td>}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <Pagination page={page} total={data.total} pageSize={pageSize} onChange={setPage} />
    </div>
  );
}
