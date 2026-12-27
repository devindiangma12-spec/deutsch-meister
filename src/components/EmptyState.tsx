"use client";
import Link from "next/link";
import Icon from "@/components/Icon";

/** Shared empty state: icon, what is empty, what to do next. */
export default function EmptyState({ icon = "book", title, text, actionLabel, actionHref, onAction, compact = false }: {
  icon?: string; title: string; text?: string;
  actionLabel?: string; actionHref?: string; onAction?: () => void; compact?: boolean;
}) {
  return (
    <div className={`card text-center ${compact ? "px-4 py-5" : "px-5 py-8"}`}>
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <p className="display text-lg font-extrabold sm:text-xl">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm font-semibold text-ink/60">{text}</p>}
      {actionLabel && actionHref && (
        <Link href={actionHref} className="btn-primary mt-4 inline-flex min-h-[44px] px-5 py-2 text-sm">{actionLabel}</Link>
      )}
      {actionLabel && onAction && (
        <button onClick={onAction} className="btn-primary mt-4 min-h-[44px] px-5 py-2 text-sm">{actionLabel}</button>
      )}
    </div>
  );
}
