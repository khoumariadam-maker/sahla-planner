import { headers } from "next/headers";
import { requireAuth } from "@/lib/session";
import { storageName } from "@/lib/store";
import { Shell } from "@/components/ui";

export default async function ConnectPage() {
  await requireAuth();
  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "your-app.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/api/mcp`;
  const tokenSet = (process.env.MCP_TOKEN ?? "").length >= 24;
  const cmd = `claude mcp add --transport http --scope user sahla-planner ${url} --header "Authorization: Bearer YOUR_MCP_TOKEN"`;

  return (
    <Shell active="/connect">
      <h1 className="h1 mb-4">Connect Claude</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="h2">Status</h2>
          <p className="text-sm">Storage: <strong>{storageName()}</strong></p>
          <p className="text-sm">
            Claude access (MCP_TOKEN): {tokenSet ? <strong>set ✓</strong> : <strong className="text-brand">not set: add MCP_TOKEN (24+ characters) in Vercel settings</strong>}
          </p>
          <p className="text-sm">Endpoint: <code className="rounded bg-mist px-1">{url}</code></p>
        </section>
        <section className="card space-y-3">
          <h2 className="h2">Add it to Claude Code (once)</h2>
          <p className="text-sm text-muted">In a terminal, replace YOUR_MCP_TOKEN with the token you saved in Vercel:</p>
          <pre className="overflow-x-auto rounded-xl bg-ink p-3 text-xs text-white">{cmd}</pre>
          <p className="text-sm text-muted">
            Then in any Claude Code session: “check my planner”. Claude can read the overview, tasks, plans, log and metrics,
            create and update tasks and plans, and add log entries and metrics. It can’t delete anything.
          </p>
        </section>
      </div>
    </Shell>
  );
}
