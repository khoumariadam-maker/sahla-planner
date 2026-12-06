import { Check, Eye, EyeOff, Lock, Plus } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getSettings, listAreas } from "@/lib/data";
import { AREA_ICONS } from "@/lib/area-style";
import { PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/client";
import { AreaMove, IconPicker, SahlaTarget, Swatches } from "@/components/forms-client";
import { saveAreaAction, saveSettingsAction } from "@/app/actions";
import { SAHLA } from "@/lib/types";

export default async function SettingsPage({ searchParams }: { searchParams: { saved?: string; area?: string } }) {
  await requireAuth();
  const [s, areas] = await Promise.all([getSettings(), listAreas({ includeHidden: true })]);
  const others = areas.filter((a) => a.id !== SAHLA);
  const editing = searchParams.area ? areas.find((a) => a.id === searchParams.area) : null;

  return (
    <>
      <PageHeader title="Settings" sub="Your areas, your Sahla target, your timer">
        {searchParams.saved && <span className="chip animate-scale-in bg-ink py-1 text-xs text-white"><Check className="h-3.5 w-3.5" /> Saved</span>}
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-2">
        <form action={saveSettingsAction} className="card space-y-5 animate-fade-up">
          <h2 className="h2">Planner</h2>
          <div>
            <label className="label" htmlFor="name">Your first name (for the greeting)</label>
            <input id="name" name="name" defaultValue={s.name} className="input" placeholder="e.g. Adam" />
          </div>
          <SahlaTarget value={s.sahlaTarget} />
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="focusMinutes">Focus (min)</label>
              <input id="focusMinutes" name="focusMinutes" type="number" min={5} max={180} defaultValue={s.focusMinutes} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="breakMinutes">Break (min)</label>
              <input id="breakMinutes" name="breakMinutes" type="number" min={1} max={60} defaultValue={s.breakMinutes} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="weekStartsOn">Week starts</label>
              <select id="weekStartsOn" name="weekStartsOn" defaultValue={s.weekStartsOn} className="input">
                <option value={0}>Sunday</option>
                <option value={1}>Monday</option>
                <option value={6}>Saturday</option>
              </select>
            </div>
          </div>
          <SubmitButton>Save</SubmitButton>
        </form>

        <section className="card animate-fade-up" style={{ animationDelay: "80ms" }}>
          <h2 className="h2 mb-3">Areas</h2>
          <ul className="space-y-2">
            {areas.map((a) => {
              const Icon = AREA_ICONS[a.icon];
              const idx = others.findIndex((x) => x.id === a.id);
              return (
                <li key={a.id} className={`flex items-center gap-3 rounded-xl border border-line p-2.5 transition ${a.hidden ? "opacity-50" : ""}`}>
                  {a.id === SAHLA ? <Lock className="h-4 w-4 text-neutral-300" /> : <AreaMove id={a.id} first={idx === 0} last={idx === others.length - 1} />}
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ background: a.color }}>{Icon && <Icon className="h-4 w-4" />}</span>
                  <span className="flex-1 font-semibold">{a.name}{a.id === SAHLA && <span className="ms-2 chip bg-brand/10 text-brand">always first</span>}</span>
                  <a href={`/settings?area=${a.id}`} className="btn-ghost py-1 text-xs">Edit</a>
                  {a.id !== SAHLA && (
                    <form action={saveAreaAction}>
                      <input type="hidden" name="id" value={a.id} /><input type="hidden" name="name" value={a.name} />
                      <input type="hidden" name="icon" value={a.icon} /><input type="hidden" name="color" value={a.color} />
                      <input type="hidden" name="hidden" value={a.hidden ? "0" : "1"} />
                      <button className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-ink" aria-label={a.hidden ? "Show" : "Hide"} title={a.hidden ? "Show" : "Hide (data is kept)"}>
                        {a.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>

          <form action={saveAreaAction} className="mt-5 space-y-3 rounded-2xl bg-mist/60 p-4 animate-scale-in" key={editing?.id ?? "new"}>
            <h3 className="flex items-center gap-1.5 text-sm font-bold">{editing ? `Edit “${editing.name}”` : <><Plus className="h-4 w-4" /> New area</>}</h3>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            {editing && <input type="hidden" name="hidden" value={editing.hidden ? "1" : "0"} />}
            <input name="name" required defaultValue={editing?.name} placeholder="e.g. Faith, Finance, Family" className="input" />
            <Swatches value={editing?.color} />
            <IconPicker value={editing?.icon ?? "sparkles"} />
            <div className="flex gap-2">
              <SubmitButton>{editing ? "Save area" : "Add area"}</SubmitButton>
              {editing && <a href="/settings" className="btn-ghost">Cancel</a>}
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
