const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export class ApiError extends Error {
  constructor(status, data) {
    super(data?.message || "Une erreur est survenue");
    this.status = status;
    this.errors = data?.errors || {};
  }
}

export async function apiFetch(path, { method = "GET", body, query } = {}) {
  const token = localStorage.getItem("token");
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;

  let url = API_URL + path;
  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value);
      }
    });
    if (params.toString()) url += "?" + params.toString();
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("logout"));
    }
    throw new ApiError(response.status, data);
  }

  return data;
}
