import { getAppSession } from "@/server/authorization";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await getAppSession();
  const demoMode = process.env.DEMO_MODE === "true";
  const databaseName = process.env.DATABASE_URL?.startsWith("postgres") ? "PostgreSQL" : "SQLite";
  return <div className="page"><div className="page-header"><div><h1 className="page-title">Settings</h1><p className="page-description">Business-level inventory rules and operational defaults.</p></div></div><div className="detail-grid"><section className="card"><div className="card-header"><h2 className="card-title">Inventory rules</h2></div><div className="card-body definition-grid"><div className="definition"><dt>Business</dt><dd>{session.businessName}</dd></div><div className="definition"><dt>Location</dt><dd>Main inventory</dd></div><div className="definition"><dt>Timezone</dt><dd>Asia/Manila</dd></div><div className="definition"><dt>Default threshold</dt><dd>5 units</dd></div><div className="definition"><dt>Negative stock</dt><dd>Blocked</dd></div><div className="definition"><dt>Movement policy</dt><dd>Append-only</dd></div></div></section><section className="card"><div className="card-header"><h2 className="card-title">Data storage</h2></div><div className="card-body stack"><div className="notice notice-info">{demoMode ? "In-memory demo mode is active. Changes reset with the server." : `${databaseName} persistence is active with Prisma migrations, transactional stock changes, and business-scoped constraints.`}</div><div><strong>Deployment controls</strong><p className="page-description">Use PostgreSQL with automated backups for production, rotate the Auth.js secret, keep migrations in the release process, and send server errors to an error-tracking service.</p></div></div></section></div></div>;
}
