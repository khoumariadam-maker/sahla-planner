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
import { NewTaskButton, NewTaskSheet } from "@/components/new-task";

function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-[10px] bg-ink font-black text-white" style={{ width: size, height: size, fontSize: size * 0.5 }}>
      S<span className="absolute rounded-full bg-brand" style={{ right: size * 0.16, top: size * 0.16, width: size * 0.15, height: size * 0.15 }} />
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
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-line bg-mist px-3 pb-4 pt-5 lg:flex">
          <Link href="/" className="mb-5 flex items-center gap-2.5 rounded-lg px-1.5">
            <Logo />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[14px] font-bold tracking-[-0.01em]">{settings.name ? `${settings.name}’s planner` : "Sahla Planner"}</span>
            </span>
          </Link>
          <NewTaskButton className="mb-2" />
          <PaletteButton className="mb-5" />
          <div className="mb-4">
            <p className="label px-2.5">Areas</p>
            <AreaSwitcher areas={areaOpts} current={areaId} />
          </div>
          <SideNav openTasks={areaScoped.length} />
          <div className="mt-auto pt-5">
            <form action={logoutAction}>
              <button className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-neutral-500 transition-colors duration-160 hover:bg-black/[.035] hover:text-ink">
                <LogOut className="h-4 w-4" /> Log out
              </button>
            </form>
          </div>
        </aside>

        <header className="sticky top-0 z-30 border-b border-line bg-paper/85 px-4 pb-2 pt-2.5 backdrop-blur-md lg:hidden">
          <div className="mb-2 flex items-center gap-3">
            <Link href="/" aria-label="Dashboard"><Logo size={30} /></Link>
            <PaletteButton className="flex-1" compact />
            <form action={logoutAction}>
              <button aria-label="Log out" className="icon-btn p-2"><LogOut className="h-4 w-4" /></button>
            </form>
          </div>
          <AreaChips areas={areaOpts} current={areaId} />
        </header>

        <main className="px-4 pb-32 pt-6 lg:ml-60 lg:px-10 lg:pb-16 lg:pt-10">
          <div className="mx-auto max-w-[1120px]">{children}</div>
        </main>

        <MobileNav />
        <MiniTimer areas={areaOpts} />
        <NewTaskSheet projects={projects.map((p) => ({ id: p.id, name: p.name, areaId: p.areaId }))} areas={areaOpts} areaId={areaId} />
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
