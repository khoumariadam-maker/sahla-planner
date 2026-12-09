/** Remounts on every navigation, so each page rises in once (CSS only: it runs before JavaScript loads). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
