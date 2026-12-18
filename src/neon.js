const baseUrl = (import.meta.env.VITE_NEON_DATA_API_URL || "").replace(/\/$/, "");
const apiKey = import.meta.env.VITE_NEON_DATA_API_KEY || "";
export const configured = Boolean(baseUrl);

function headers(extra = {}) {
  const base = { "Content-Type": "application/json", ...extra };
  if (apiKey) { base.apikey = apiKey; base.Authorization = `Bearer ${apiKey}`; }
  return base;
}

async function check(response) {
  if (!response.ok) throw new Error(`Neon ${response.status}: ${await response.text().catch(() => "")}`);
  return response;
}

export async function loadRemoteState() {
  const response = await check(await fetch(`${baseUrl}/checklist_state?id=eq.main&select=data`, { headers: headers() }));
  const rows = await response.json();
  return rows[0]?.data || null;
}

export async function saveRemoteState(data) {
  await check(await fetch(`${baseUrl}/checklist_state?on_conflict=id`, {
    method: "POST",
    headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify({ id: "main", data, updated_at: new Date().toISOString() }),
  }));
}
