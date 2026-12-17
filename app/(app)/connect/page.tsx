import { CopyChip } from "@/components/notifications";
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
      <PageHeader title="Connect Claude" />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card min-w-0">
          <h2 className="h2 mb-3">Status</h2>
          <dl className="divide-y divide-line text-sm">
            <div className="flex justify-between gap-4 py-2 first:pt-0"><dt className="text-muted">Storage</dt><dd className="font-medium">{storageName()}</dd></div>
            <div className="flex justify-between gap-4 py-2"><dt className="text-muted">MCP_TOKEN</dt><dd className={`font-medium ${tokenSet ? "" : "text-brand"}`}>{tokenSet ? "Set" : "Missing"}</dd></div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2 last:pb-0"><dt className="text-muted">Endpoint</dt><dd className="min-w-0 break-all font-mono text-xs">{url}</dd></div>
          </dl>
        </section>
        <section className="card min-w-0">
          <h2 className="h2 mb-3">Claude Code</h2>
          <CopyChip text={cmd} label="Copy setup command" />
          <details className="mt-3"><summary className="cursor-pointer text-sm">Instructions</summary>
          <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-mist p-3 font-mono text-xs text-ink ring-1 ring-inset ring-line">{cmd}</pre>
          <p className="mt-3 text-sm text-muted">Run it once in a terminal, with your token in place of YOUR_MCP_TOKEN.</p></details>
        </section>
      </div>
    </>
  );
}
