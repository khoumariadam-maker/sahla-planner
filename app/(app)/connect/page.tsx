import { headers } from "next/headers";
import { requireAuth } from "@/lib/session";
import { storageName } from "@/lib/store";
import { PageHeader } from "@/components/ui";

export default async function ConnectPage() {
  await requireAuth();
  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "your-app.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/api/mcp`;
  const tokenSet = (process.env.MCP_TOKEN ?? "").length >= 24;
  const cmd = `claude mcp add --transport http --scope user sahla-planner ${url} --header "Authorization: Bearer YOUR_MCP_TOKEN"`;

  return (
    <>
      <PageHeader title="Connect Claude" sub="Let Claude Code read and update this planner" />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card min-w-0 space-y-3">
          <h2 className="h2">Status</h2>
          <p className="text-sm">Storage: <strong>{storageName()}</strong></p>
          <p className="text-sm">
            Claude access (MCP_TOKEN): {tokenSet ? <strong>set</strong> : <strong className="text-brand">not set: add MCP_TOKEN (24+ characters) in Vercel settings</strong>}
          </p>
          <p className="text-sm">Endpoint: <code className="break-all rounded bg-mist px-1">{url}</code></p>
        </section>
        <section className="card min-w-0 space-y-3">
          <h2 className="h2">Add it to Claude Code (once)</h2>
          <p className="text-sm text-muted">In a terminal, replace YOUR_MCP_TOKEN with the token you saved in Vercel:</p>
          <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-ink p-3 text-xs text-white">{cmd}</pre>
          <p className="text-sm text-muted">
            Then in any Claude Code session: “check my planner”, “plan my week” or “run my Sunday review”. Claude can read
            everything, create and update tasks, plans, habits and goals, log focus time, metrics and log entries, save your
            weekly review, set task reminders and send a notification to your phone. It can’t delete anything.
          </p>
        </section>
      </div>
    </>
  );
}
