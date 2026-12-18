const url = (import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const configured = Boolean(url && key);

async function request(path, options = {}) {
  const response = await fetch(`${url}/rest/v1/checklist_items${path}`, {
    ...options,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...options.headers },
  });
  if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
  return response.status === 204 ? null : response.json().catch(() => null);
}

export const listItems = () => request("?select=*&order=position.asc,created_at.asc");
export const setStatus = (id, status) => request(`?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) });
export const addItem = (item) => request("", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(item) });
export const removeItem = (id) => request(`?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
export const resetStatuses = () => request("?id=neq.__none__", { method: "PATCH", body: JSON.stringify({ status: "pending" }) });
