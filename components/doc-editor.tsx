"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Columns2, Eye, PenLine } from "lucide-react";
import { saveDocAction } from "@/app/actions";
import { renderMarkdown } from "@/lib/markdown";
import { SubmitButton } from "./client";
import type { Doc } from "@/lib/types";

type View = "write" | "split" | "preview";

/** Markdown editor with live preview and Ctrl/Cmd+S to save. */
export function DocEditor({ doc, projects, projectId, areas, areaId }: { doc?: Doc; projects: { id: string; name: string }[]; projectId?: string | null; areas: { id: string; name: string }[]; areaId?: string }) {
  const [body, setBody] = useState(doc?.body ?? "");
  const [view, setView] = useState<View>("write");
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const chooseView = () => setView(v => v === "preview" ? v : media.matches ? "split" : "write");
    chooseView();
    media.addEventListener("change", chooseView);
    return () => media.removeEventListener("change", chooseView);
  }, []);
  const form = useRef<HTMLFormElement>(null);
  const html = useMemo(() => renderMarkdown(body), [body]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); form.current?.requestSubmit(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const views: { v: View; label: string; icon: typeof Eye; cls?: string }[] = [
    { v: "write", label: "Write", icon: PenLine },
    { v: "split", label: "Split", icon: Columns2, cls: "hidden lg:flex" },
    { v: "preview", label: "Preview", icon: Eye },
  ];

  return (
    <form ref={form} action={saveDocAction} className="card space-y-3">
      {doc && <input type="hidden" name="id" value={doc.id} />}
      <input name="title" defaultValue={doc?.title} required placeholder="Title" className="input border-0 px-0 text-xl font-bold tracking-[-0.02em] shadow-none focus:shadow-none" dir="auto" />
      <div className="flex flex-wrap items-center gap-2">
        <select name="areaId" defaultValue={doc?.areaId ?? (areaId && areaId !== "all" ? areaId : areas[0]?.id)} className="input w-auto max-w-full" aria-label="Area">
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select name="projectId" defaultValue={doc?.projectId ?? projectId ?? ""} className="input w-auto max-w-full">
          <option value="">No project</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="ms-auto flex gap-1 rounded-lg bg-black/[.045] p-1">
          {views.map((x) => (
            <button key={x.v} type="button" onClick={() => setView(x.v)}
              className={`items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${x.cls ?? "flex"} ${view === x.v ? "bg-paper text-ink shadow-[0_1px_2px_rgba(10,10,10,.08)]" : "text-muted hover:text-ink"}`}>
              <x.icon className="h-3.5 w-3.5" /> {x.label}
            </button>
          ))}
        </div>
      </div>
      <input type="hidden" name="body" value={body} />
      <div className={`grid gap-4 ${view === "split" ? "lg:grid-cols-2" : ""}`}>
        {view !== "preview" && (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={26}
            placeholder={"# Plan\n\n- [ ] first step\n- [ ] second step\n\n| Day | What |\n|---|---|\n| 1 | … |"}
            className="input min-h-[420px] resize-y font-mono text-xs leading-relaxed"
            dir="auto"
          />
        )}
        {view !== "write" && (
          <div className="min-h-[420px] overflow-auto rounded-xl border border-line bg-[#fcfcfc] p-4">
            {body.trim() ? <div className="md" dangerouslySetInnerHTML={{ __html: html }} /> : <p className="text-sm text-neutral-400">Preview appears here.</p>}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton>Save</SubmitButton>
        <span className="hidden text-xs text-muted lg:inline"><span className="kbd">Ctrl</span> + <span className="kbd">S</span></span>
      </div>
    </form>
  );
}
