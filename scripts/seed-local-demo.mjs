// Dev-only: seeds a local backend (http://localhost:3001) with a team, categories and demo users
// so the v2 screens have data. Usage: node scripts/seed-local-demo.mjs
// Never run against a shared or production server.
const BASE = process.env.SEED_API ?? "http://localhost:3001/api";
const ADMIN = { email: process.env.SEED_ADMIN_EMAIL ?? "admin@example.com", password: process.env.SEED_ADMIN_PASSWORD ?? "LocalAdmin" };

async function call(jar, method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(jar.cookie ? { Cookie: jar.cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = res.headers.getSetCookie?.() ?? [];
  if (set.length) jar.cookie = set.map((c) => c.split(";")[0]).join("; ");
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${json.message}`);
  return json.data;
}

const admin = {};
await call(admin, "POST", "/auth/web/login", ADMIN);

const dept = 1;
const teams = await call(admin, "GET", `/departments/${dept}/teams`);
let net = teams.find((t) => t.name === "Network");
net ??= await call(admin, "POST", `/departments/${dept}/teams`, { name: "Network" });
await call(admin, "PUT", `/departments/${dept}/triage-team`, { teamId: net.id });

const settings = (await call(admin, "GET", `/departments/${dept}`)).settings ?? {};
await call(admin, "PUT", `/departments/${dept}/settings`, {
  ...settings,
  submission: { selfService: true, onBehalf: false },
});

const tree = await call(admin, "GET", `/departments/${dept}/taxonomy`).catch(() => null);
const existing = JSON.stringify(tree ?? {});
if (!existing.includes('"WiFi"')) {
  const network = await call(admin, "POST", `/departments/${dept}/taxonomy/nodes`, { parentId: null, name: "Network", isSelectable: true });
  const wifi = await call(admin, "POST", `/departments/${dept}/taxonomy/nodes`, { parentId: network.id, name: "WiFi", isSelectable: true });
  await call(admin, "PUT", `/taxonomy-nodes/${network.id}/team`, { teamId: net.id });
  await call(admin, "POST", `/departments/${dept}/form-fields`, { nodeId: wifi.id, label: "Building", type: "select", required: true, options: [{ label: "SEECS" }, { label: "NBS" }] });
  await call(admin, "POST", `/departments/${dept}/form-fields`, { nodeId: wifi.id, label: "Outage since", type: "date", required: false });
  await call(admin, "POST", `/departments/${dept}/form-fields`, { nodeId: wifi.id, label: "Whole floor affected", type: "yes_no", required: false });
}

const roles = await call(admin, "GET", `/roles?departmentId=${dept}`);
const role = (n) => roles.find((r) => r.name === n).id;
const loc = (await call(admin, "GET", "/auth/locations")).locations[0].id;

async function person(firstName, lastName, email, phone, grant) {
  const found = await call(admin, "GET", `/users/lookup?email=${encodeURIComponent(email)}`).catch(() => null);
  if (found?.id ?? found?.items?.length) { console.log(`exists: ${email}`); return null; }
  const out = await call(admin, "POST", "/users", { firstName, lastName, phone, email, locationId: loc, login: true, ...(grant ? { initialGrant: grant } : {}) });
  console.log(`${email}  password: ${out.temporaryPassword}`);
  return out;
}
await person("Demo", "Requester", "demo.requester1@example.com", "03001111111");
await person("Demo", "Manager", "demo.manager@example.com", "03002222222", { roleId: role("Manager"), teamId: net.id });
await person("Demo", "Worker", "demo.worker1@example.com", "03003333333", { roleId: role("Worker"), teamId: net.id });
await person("Demo", "Worker", "demo.worker2@example.com", "03004444444", { roleId: role("Worker"), teamId: net.id });
console.log("done");
