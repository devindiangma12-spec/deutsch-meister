/** Lightweight route transition: remounts on navigation, CSS fade/slide. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
