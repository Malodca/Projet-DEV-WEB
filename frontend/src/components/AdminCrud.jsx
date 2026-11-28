import { useState } from "react";
import DataTable from "./DataTable";
import Modal from "./Modal";
import ConfirmModal from "./ConfirmModal";
import FormBuilder from "./FormBuilder";
import { apiFetch } from "../api";

export default function AdminCrud({
  title,
  endpoint,
  columns,
  fields,
  itemLabel = (item) => item.name,
  params,
  toolbar,
  defaultSort,
  searchPlaceholder,
  canCreate = true,
  canDelete = () => true,
  extraActions,
}) {
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  function reload() {
    setRefreshKey((key) => key + 1);
  }

  async function handleSubmit(values) {
    if (editing.id) {
      await apiFetch(`${endpoint}/${editing.id}`, {
        method: "PATCH",
        body: values,
      });
    } else {
      await apiFetch(endpoint, { method: "POST", body: values });
    }
    setEditing(null);
    reload();
  }

  async function handleDelete() {
    try {
      await apiFetch(`${endpoint}/${toDelete.id}`, { method: "DELETE" });
      setError("");
      reload();
    } catch (err) {
      setError(err.message);
    }
    setToDelete(null);
  }

  const formFields =
    typeof fields === "function" ? fields(editing || {}) : fields;

  return (
    <section>
      <div className="page-header">
        <h1>{title}</h1>
        {canCreate && (
          <button className="btn" onClick={() => setEditing({})}>
            + Ajouter
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <DataTable
        columns={columns}
        fetchData={(query) => apiFetch(endpoint, { query })}
        params={params}
        toolbar={toolbar}
        refreshKey={refreshKey}
        defaultSort={defaultSort}
        searchPlaceholder={searchPlaceholder}
        actions={(item) => (
          <>
            {extraActions && extraActions(item)}
            <button
              className="btn btn-light btn-small"
              onClick={() => setEditing(item)}
            >
              Modifier
            </button>
            {canDelete(item) && (
              <button
                className="btn btn-danger btn-small"
                onClick={() => setToDelete(item)}
              >
                Supprimer
              </button>
            )}
          </>
        )}
      />

      <Modal
        open={Boolean(editing)}
        title={editing?.id ? "Modifier" : "Ajouter"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <FormBuilder
            fields={formFields}
            initialValues={editing}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(toDelete)}
        message={toDelete ? `Supprimer « ${itemLabel(toDelete)} » ?` : ""}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}