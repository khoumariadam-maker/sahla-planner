import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { getSettings, listDocs, listProjects, listTasks } from "@/lib/data";
import { SAHLA } from "@/lib/types";
import { logoutAction } from "@/app/actions";
import { Providers } from "@/components/providers";
import { AreaChips, AreaSwitcher, MobileNav, SideNav } from "@/components/nav";
import { CommandPalette, PaletteButton } from "@/components/palette";
import { MiniTimer } from "@/components/timer";

function Logo() {
  return (
    <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-[17px] font-black text-white shadow-sm">
      S<span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand" />
    </span>
  );
}

/** The app shell: stays mounted between pages (timer, palette and nav animations keep running). */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  const [{ id: areaId, areas }, settings, projects, openTasks, docs] = await Promise.all([
    currentArea(), getSettings(), listProjects(), listTasks({ openOnly: true }), listDocs(),
  ]);
  const areaOpts = areas.map((a) => ({ id: a.id, name: a.name, color: a.color, icon: a.icon }));
  const areaScoped = areaId === "all" ? openTasks : openTasks.filter((t) => t.areaId === areaId);

  return (
    <Providers focusMinutes={settings.focusMinutes} breakMinutes={settings.breakMinutes} defaultArea={areaId === "all" ? SAHLA : areaId}>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto border-r border-line bg-paper/90 px-3 py-4 backdrop-blur lg:flex">
          <Link href="/" className="mb-4 flex items-center gap-2.5 px-2">
            <Logo />
            <span className="leading-tight">
              <span className="block text-[15px] font-black tracking-tight">{settings.name ? `${settings.name}’s planner` : "Sahla"}</span>
              <span className="block text-[11px] font-medium text-muted">Life planner · Sahla first</span>
            </span>
          </Link>
          <PaletteButton className="mb-4" />
          <div className="mb-4">
            <p className="label px-3">Areas</p>
            <AreaSwitcher areas={areaOpts} current={areaId} />
          </div>
          <SideNav openTasks={areaScoped.length} />
          <div className="mt-auto space-y-2 px-1 pt-4">
            <p className="px-2 text-[11px] text-neutral-400"><span className="kbd">N</span> new task · <span className="kbd">/</span> search</p>
            <form action={logoutAction}>
              <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted transition hover:bg-mist hover:text-ink">
                <LogOut className="h-3.5 w-3.5" /> Log out
              </button>
            </form>
          </div>
        </aside>

        <header className="sticky top-0 z-30 border-b border-line bg-paper/90 px-4 pb-2 pt-2.5 backdrop-blur lg:hidden">
          <div className="mb-2 flex items-center gap-3">
            <Link href="/"><Logo /></Link>
            <PaletteButton className="flex-1" />
            <form action={logoutAction}>
              <button aria-label="Log out" className="rounded-lg p-2 text-muted hover:bg-mist"><LogOut className="h-4 w-4" /></button>
            </form>
          </div>
          <AreaChips areas={areaOpts} current={areaId} />
        </header>

        <main className="px-4 pb-32 pt-5 lg:ml-64 lg:px-8 lg:pb-12 lg:pt-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>

        <MobileNav />
        <MiniTimer areas={areaOpts} />
        <CommandPalette
          projects={projects.map((p) => ({ id: p.id, name: p.name }))}
          tasks={openTasks.slice(0, 300).map((t) => ({ id: t.id, title: t.title }))}
          docs={docs.map((d) => ({ id: d.id, title: d.title }))}
          areaId={areaId}
        />
      </div>
    </Providers>
  );
}
