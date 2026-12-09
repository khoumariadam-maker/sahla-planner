"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ChartLine, ClipboardList, Hand } from "lucide-react";
import { moveAreaAction, saveGoalAction } from "@/app/actions";
import { SubmitButton } from "./client";
import { AREA_COLORS, AREA_ICONS } from "@/lib/area-style";
import type { Goal } from "@/lib/types";
import { EASE_OUT, settle, snap } from "@/lib/motion";

type Opt = { id: string; name: string };

/** Goal form with animated kind tabs (metric / project tasks / by hand). */
export function GoalForm({ goal, areas, areaId, projects, metricNames, quarter, redirect }: {
  goal?: Goal; areas: Opt[]; areaId: string; projects: (Opt & { areaId: string })[]; metricNames: string[]; quarter: { start: string; end: string; label: string }; redirect: string;
}) {
  const [kind, setKind] = useState<Goal["kind"]>(goal?.kind ?? "manual");
  const kinds: { k: Goal["kind"]; label: string; icon: typeof Hand; hint: string }[] = [
    { k: "manual", label: "By hand", icon: Hand, hint: "You press + when you progress (e.g. 12 workouts, 3 exams passed)." },
    { k: "metric", label: "From a metric", icon: ChartLine, hint: "Follows a number you log in Metrics (e.g. buyers, km run, study hours)." },
    { k: "tasks", label: "From a project", icon: ClipboardList, hint: "Progress = tasks done in a project (e.g. a course, the landing page)." },
  ];
  return (
    <form action={saveGoalAction} className="space-y-3">
      {goal && <input type="hidden" name="id" value={goal.id} />}
      <input type="hidden" name="redirect" value={redirect} />
      <input type="hidden" name="kind" value={kind} />
      <input name="title" required defaultValue={goal?.title} placeholder="Goal, e.g. “100 Sahla buyers this quarter”" className="input text-base font-medium" dir="auto" />
      <div className="relative grid grid-cols-3 gap-0.5 rounded-lg bg-black/[.045] p-0.5">
        {kinds.map((x) => (
          <button key={x.k} type="button" onClick={() => setKind(x.k)} className="relative z-10 flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold">
            {kind === x.k && <motion.span layoutId="goal-kind" className="absolute inset-0 -z-10 rounded-md bg-paper shadow-[0_1px_2px_rgba(10,10,10,.08)]" transition={snap} />}
            <x.icon className="h-3.5 w-3.5" /> <span className={kind === x.k ? "text-ink" : "text-muted"}>{x.label}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={kind} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16, ease: EASE_OUT }} className="grid gap-2 sm:grid-cols-3">
          <p className="text-xs text-muted sm:col-span-3">{kinds.find((x) => x.k === kind)!.hint}</p>
          {kind === "metric" && (
            <>
              <input name="metricName" required list="goal-metrics" defaultValue={goal?.metricName} placeholder="Metric name" className="input" />
              <datalist id="goal-metrics">{metricNames.map((n) => <option key={n} value={n} />)}</datalist>
              <select name="metricMode" defaultValue={goal?.metricMode ?? "sum"} className="input">
                <option value="sum">Add up the period</option>
                <option value="latest">Use the latest value</option>
              </select>
            </>
          )}
          {kind === "tasks" && (
            <select name="projectId" required defaultValue={goal?.projectId ?? ""} className="input sm:col-span-2">
              <option value="" disabled>Pick a project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          {kind !== "tasks" && (
            <div className="flex gap-2">
              <input name="target" type="number" step="any" min="0" required defaultValue={goal?.target ?? ""} placeholder="Target" className="input" />
              <input name="unit" defaultValue={goal?.unit} placeholder="unit" className="input w-24" />
            </div>
          )}
          {kind === "manual" && goal && <input name="manualValue" type="number" step="any" defaultValue={goal.manualValue} className="input" aria-label="Current value" />}
        </motion.div>
      </AnimatePresence>
      <div className="grid gap-2 sm:grid-cols-4">
        <select name="areaId" defaultValue={goal?.areaId ?? (areaId !== "all" ? areaId : areas[0]?.id)} className="input" aria-label="Area">
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <input type="date" name="startDate" defaultValue={goal?.startDate ?? quarter.start} className="input" aria-label="Start" />
        <input type="date" name="endDate" defaultValue={goal?.endDate ?? quarter.end} className="input" aria-label="End" />
        <SubmitButton>{goal ? "Save goal" : "Add goal"}</SubmitButton>
      </div>
      <textarea name="why" defaultValue={goal?.why} rows={2} placeholder="Why it matters (optional, it helps on hard days)" className="input" dir="auto" />
    </form>
  );
}

/** Sahla target slider with a live preview. */
export function SahlaTarget({ value }: { value: number }) {
  const [v, setV] = useState(value);
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label className="label" htmlFor="sahlaTarget">Sahla share of weekly focus time</label>
        <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-brand">{v}%</span>
      </div>
      <input id="sahlaTarget" name="sahlaTarget" type="range" min={0} max={100} step={5} value={v} onChange={(e) => setV(Number(e.target.value))} className="w-full accent-[#E10600]" />
      <div className="mt-2 flex h-2 gap-[3px] overflow-hidden rounded-full">
        <motion.div className="h-full rounded-s-full bg-brand" initial={false} animate={{ width: `${v}%` }} transition={settle} />
        <motion.div className="h-full flex-1 rounded-e-full bg-neutral-200" />
      </div>
      <p className="mt-1 flex justify-between text-[11px] text-muted"><span>Sahla</span><span>Everything else</span></p>
    </div>
  );
}

/** Up / down buttons to reorder an area. */
export function AreaMove({ id, first, last }: { id: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const go = (d: -1 | 1) => start(async () => { await moveAreaAction(id, d); router.refresh(); });
  return (
    <div className={`flex flex-col ${pending ? "opacity-50" : ""}`}>
      <motion.button whileTap={{ scale: 0.85 }} transition={snap} type="button" disabled={first} onClick={() => go(-1)} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-20" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></motion.button>
      <motion.button whileTap={{ scale: 0.85 }} transition={snap} type="button" disabled={last} onClick={() => go(1)} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-20" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></motion.button>
    </div>
  );
}

/** Colour swatches + icon picker for an area or habit (radio inputs, animated selection). */
export function Swatches({ name = "color", value }: { name?: string; value?: string }) {
  const [v, setV] = useState(value ?? AREA_COLORS[0]);
  return (
    <div className="flex flex-wrap gap-1.5">
      {AREA_COLORS.map((c) => (
        <label key={c} className="relative cursor-pointer">
          <input type="radio" name={name} value={c} checked={v === c} onChange={() => setV(c)} className="sr-only" />
          <motion.span whileTap={{ scale: 0.88 }} initial={false} animate={{ boxShadow: v === c ? `0 0 0 2px #fff, 0 0 0 4px ${c}` : `0 0 0 0px #fff, 0 0 0 0px ${c}` }} transition={snap} className="block h-6 w-6 rounded-full" style={{ background: c }} />
        </label>
      ))}
    </div>
  );
}
export function IconPicker({ name = "icon", value }: { name?: string; value?: string }) {
  const [v, setV] = useState(value ?? "target");
  return (
    <div className="flex flex-wrap gap-1">
      {Object.entries(AREA_ICONS).map(([k, Icon]) => (
        <label key={k} className="cursor-pointer" title={k}>
          <input type="radio" name={name} value={k} checked={v === k} onChange={() => setV(k)} className="sr-only" />
          <motion.span whileTap={{ scale: 0.88 }} transition={snap} className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-160 ${v === k ? "bg-ink text-white" : "bg-mist text-neutral-500 hover:text-ink"}`}>
            <Icon className="h-4 w-4" />
          </motion.span>
        </label>
      ))}
    </div>
  );
}
