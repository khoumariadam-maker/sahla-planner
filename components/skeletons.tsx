/** Page outlines shown instantly while a page loads (the loading.tsx files). Same shapes as the real pages. */

const Bar = ({ w = "100%", h = 12, className = "" }: { w?: string | number; h?: number; className?: string }) => (
  <span className={`skeleton block rounded-md ${className}`} style={{ width: w, height: h }} />
);

export function SkeletonHeader({ sub = true, action = false }: { sub?: boolean; action?: boolean }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-3">
      <div className="space-y-2.5">
        {sub && <Bar w={140} h={12} />}
        <Bar w={220} h={30} className="rounded-lg" />
      </div>
      {action && <Bar w={110} h={36} className="rounded-xl" />}
    </div>
  );
}

export function SkeletonRows({ n = 4 }: { n?: number }) {
  return (
    <div>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex min-h-[40px] items-center gap-3 py-1.5">
          <span className="skeleton h-5 w-5 shrink-0 rounded-full" />
          <Bar w={`${[62, 48, 70, 40, 56, 66][i % 6]}%`} h={11} />
          <Bar w={56} h={10} className="ms-auto hidden sm:block" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard({ rows = 3, className = "", title = true }: { rows?: number; className?: string; title?: boolean }) {
  return (
    <div className={`card ${className}`}>
      {title && <Bar w={120} h={13} className="mb-4" />}
      <SkeletonRows n={rows} />
    </div>
  );
}

const QuickAddBar = () => <span className="skeleton mb-6 block h-[46px] w-full rounded-xl" />;

export function SkeletonPage({ kind = "generic" }: { kind?: "generic" | "dashboard" | "today" | "tasks" | "habits" | "goals" }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="sk">
      {kind === "dashboard" && (
        <>
          <SkeletonHeader action />
          <Bar h={4} className="-mt-3 mb-8 rounded-full" />
          <QuickAddBar />
          <span className="skeleton mb-6 block h-[86px] w-full rounded-2xl" />
          <div className="grid gap-5 lg:grid-cols-3">
            <SkeletonCard rows={6} className="lg:col-span-2" />
            <div className="card flex flex-col items-center gap-4"><Bar w={110} h={13} /><span className="skeleton h-36 w-36 rounded-full" /></div>
          </div>
        </>
      )}
      {kind === "today" && (
        <>
          <SkeletonHeader />
          <Bar h={4} className="-mt-1 mb-6 rounded-full" />
          <QuickAddBar />
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2"><SkeletonCard rows={3} /><SkeletonCard rows={2} /><SkeletonCard rows={3} /></div>
            <div className="space-y-5"><SkeletonCard rows={4} /><div className="card flex justify-center"><span className="skeleton h-36 w-36 rounded-full" /></div></div>
          </div>
        </>
      )}
      {kind === "tasks" && (
        <>
          <SkeletonHeader />
          <QuickAddBar />
          <div className="mb-6 flex gap-2"><Bar w={300} h={34} className="rounded-lg" /><Bar w="100%" h={34} className="rounded-xl" /></div>
          <div className="space-y-5"><SkeletonCard rows={2} /><SkeletonCard rows={5} /><SkeletonCard rows={3} /></div>
        </>
      )}
      {kind === "habits" && (
        <>
          <SkeletonHeader action sub={false} />
          <span className="skeleton mb-6 block h-[104px] w-full rounded-2xl" />
          <div className="grid gap-5 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <span key={i} className="skeleton block h-[250px] rounded-2xl" />)}</div>
        </>
      )}
      {kind === "goals" && (
        <>
          <SkeletonHeader action />
          <div className="grid gap-5 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <span key={i} className="skeleton block h-[200px] rounded-2xl" />)}</div>
        </>
      )}
      {kind === "generic" && (
        <>
          <SkeletonHeader />
          <div className="space-y-5"><SkeletonCard rows={3} /><SkeletonCard rows={4} /></div>
        </>
      )}
    </div>
  );
}
