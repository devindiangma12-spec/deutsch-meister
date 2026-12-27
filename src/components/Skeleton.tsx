"use client";

/**
 * Skeleton loading screens — shown instead of "Loading…" text on every
 * page (Gaurav, 27 Dec 2026). Blocks mirror the real layout so content
 * swaps in without jumping. Pulse animation lives in globals.css
 * (.skeleton) and is stilled by the global prefers-reduced-motion rule.
 */
function Bar({ w = "100%", h = 20, r = 10, className = "" }: { w?: string; h?: number; r?: number; className?: string }) {
  return <div className={`skeleton ${className}`} style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />;
}

export type SkeletonVariant = "page" | "lesson" | "game" | "cards" | "form" | "lines";

export default function Skeleton({
  variant = "page",
  lines = 3,
  label = "Loading",
}: {
  variant?: SkeletonVariant;
  lines?: number;
  label?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl py-6 sm:py-10" role="status" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}…</span>
      {variant === "lines" && (
        <div className="skeleton-wrap">
          {Array.from({ length: lines }).map((_, i) => (
            <Bar key={i} w={`${92 - i * 14}%`} />
          ))}
        </div>
      )}

      {variant === "page" && (
        <div className="grid gap-4">
          <Bar w="42%" h={34} r={12} />
          <Bar w="68%" h={18} />
          <div className="card grid gap-3">
            <Bar w="55%" h={24} />
            <Bar w="92%" h={16} />
            <Bar w="80%" h={16} />
            <Bar w="180px" h={48} r={16} className="mt-2" />
          </div>
          <div className="card grid gap-3">
            <Bar w="48%" h={24} />
            <Bar w="88%" h={16} />
            <Bar w="74%" h={16} />
          </div>
        </div>
      )}

      {variant === "lesson" && (
        <div className="grid gap-4">
          <div className="flex items-center gap-2">
            <Bar w="96px" h={44} r={999} />
            <Bar w="46%" h={44} r={999} />
          </div>
          <Bar w="34%" h={16} />
          <Bar w="58%" h={38} r={12} />
          <Bar w="72%" h={18} />
          <div className="flex gap-2">
            {["1", "2", "3", "4"].map((k) => (
              <Bar key={k} w="23%" h={40} r={999} />
            ))}
          </div>
          <div className="card grid gap-3">
            <Bar w="86%" h={18} />
            <Bar w="94%" h={18} />
            <Bar w="64%" h={18} />
          </div>
          <div className="card grid gap-3">
            <Bar w="52%" h={24} />
            <Bar w="90%" h={16} />
            <Bar w="78%" h={16} />
            <Bar w="200px" h={52} r={16} className="mt-2" />
          </div>
        </div>
      )}

      {variant === "game" && (
        <div className="grid gap-4">
          <Bar w="96px" h={44} r={999} />
          <div className="card grid gap-3">
            <Bar w="62%" h={28} r={12} />
            <Bar w="84%" h={18} />
            {[0, 1, 2, 3].map((i) => (
              <Bar key={i} h={52} r={18} />
            ))}
            <Bar w="160px" h={48} r={999} className="mx-auto mt-1" />
          </div>
        </div>
      )}

      {variant === "cards" && (
        <div className="grid gap-4">
          <Bar w="46%" h={34} r={12} />
          <Bar w="66%" h={18} />
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card grid gap-3">
                <Bar w="58%" h={22} />
                <Bar w="90%" h={16} />
                <Bar w="72%" h={16} />
              </div>
            ))}
          </div>
        </div>
      )}

      {variant === "form" && (
        <div className="grid gap-4">
          <Bar w="40%" h={34} r={12} />
          <div className="card grid gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="grid gap-2">
                <Bar w="32%" h={16} />
                <Bar h={52} r={14} />
              </div>
            ))}
            <Bar w="180px" h={52} r={16} className="mt-1" />
          </div>
        </div>
      )}
    </div>
  );
}
