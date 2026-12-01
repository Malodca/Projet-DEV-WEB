import { useState } from "react";

function toInputValue(field, value) {
  if (value === undefined || value === null) return "";
  if (field.type === "datetime-local") {
    const date = new Date(value);
    if (isNaN(date)) return "";
    const pad = (number) => String(number).padStart(2, "0");
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    return `${day}T${time}`;
  }
  return value;
}

function toApiValue(field, value) {
  if (value === "") {
    if (field.type === "select" || field.type === "number" || field.type === "datetime-local")
      return null;
    return "";
  }
  if (field.type === "number") return Number(value);
  if (field.type === "datetime-local") return new Date(value).toISOString();
  return value;
}

export default function FormBuilder({
  fields,
  initialValues = {},
  onSubmit,
  submitLabel = "Enregistrer",
  onCancel,
}) {
  const [values, setValues] = useState(() => {
    const start = {};
    fields.forEach((field) => {
      start[field.name] = toInputValue(field, initialValues[field.name] ?? field.defaultValue);
    });
    return start;
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((oldValues) => ({ ...oldValues, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const data = {};
    fields.forEach((field) => {
      if (field.optional && values[field.name] === "") return;
      data[field.name] = toApiValue(field, values[field.name]);
    });

    setSubmitting(true);
    setErrors({});
    setMessage("");
    try {
      await onSubmit(data);
    } catch (error) {
      setErrors(error.errors || {});
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function renderInput(field) {
    const props = {
      id: field.name,
      name: field.name,
      value: values[field.name],
      onChange: handleChange,
      required: field.required,
      placeholder: field.placeholder,
    };

    if (field.type === "textarea") {
      return <textarea rows={4} {...props} />;
    }

    if (field.type === "select") {
      return (
        <select {...props}>
          <option value="">-- Choisir --</option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    return <input type={field.type || "text"} min={field.min} {...props} />;
  }

  const otherErrors = Object.keys(errors)
    .filter((key) => !fields.some((field) => field.name === key))
    .flatMap((key) => errors[key]);

  return (
    <form className="form" onSubmit={handleSubmit}>
      {message && (
        <div className="alert alert-error">
          {message}
          {otherErrors.map((error) => (
            <div key={error}>{error}</div>
          ))}
        </div>
      )}

      {fields.map((field) => (
        <div className="form-field" key={field.name}>
          <label htmlFor={field.name}>
            {field.label}
            {field.required && " *"}
          </label>
          {renderInput(field)}
          {errors[field.name]?.map((error) => (
            <span className="field-error" key={error}>
              {error}
            </span>
          ))}
        </div>
      ))}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-light" onClick={onCancel}>
            Annuler
          </button>
        )}
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? "Envoi..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
