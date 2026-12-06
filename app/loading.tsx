export default function Loading() {
  return (
    <div className="min-h-screen px-4 pt-5 lg:ml-60 lg:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl animate-fade-in space-y-5">
        <div className="skeleton h-9 w-56" />
        <div className="skeleton h-12 w-full" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-24" />)}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="skeleton h-72 lg:col-span-2" />
          <div className="skeleton h-72" />
        </div>
      </div>
    </div>
  );
}
