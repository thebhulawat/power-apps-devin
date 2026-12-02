/** Minimal WorkOS REST client for the deploy scripts. */
export async function workos(path, { method = "GET", body } = {}) {
  const key = process.env.WORKOS_API_KEY;
  if (!key) throw new Error("WORKOS_API_KEY is not set.");
  const res = await fetch(`https://api.workos.com${path}`, {
    method,
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`WorkOS ${method} ${path} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

export async function listAll(path) {
  const out = [];
  let after;
  do {
    const sep = path.includes("?") ? "&" : "?";
    const page = await workos(`${path}${sep}limit=100${after ? `&after=${after}` : ""}`);
    out.push(...page.data);
    after = page.list_metadata?.after;
  } while (after);
  return out;
}
