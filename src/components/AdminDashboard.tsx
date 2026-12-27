"use client";
import { useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import type { AdminData, AdminUserRow } from "@/lib/admin";

/**
 * Admin dashboard UI (Dev, 2026-12-25). Data arrives from the server
 * page after the admin check — this component never fetches user data
 * itself, so there is nothing here for a non-admin to unlock.
 * English UI, red/white/light-blue, table scrolls sideways on mobile.
 */

type SortKey = "joined" | "xp" | "lessons" | "active" | "name";

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
  });
}

function fmtActive(iso: string | null): string {
  if (!iso) return "—";
  const days = Math.floor((Date.now() - +new Date(iso)) / 864e5);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return fmtDate(iso);
}

function unitLabel(r: AdminUserRow): string {
  if (r.courseComplete) return "Course complete ";
  return r.unitNumber === 0 ? "Pre-A1 · Start here" : `Unit ${r.unitNumber} · ${r.unitTitle}`;
}

export default function AdminDashboard({ data }: { data: AdminData }) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(id);
  }, [query]);
  const [sort, setSort] = useState<SortKey>("joined");
  const s = data.stats;

  const users = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const filtered = q
      ? data.users.filter(
          (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
        )
      : [...data.users];
    const by: Record<SortKey, (a: AdminUserRow, b: AdminUserRow) => number> = {
      joined: (a, b) => +new Date(b.joinedAt) - +new Date(a.joinedAt),
      xp: (a, b) => b.xp - a.xp,
      lessons: (a, b) => b.lessonsDone - a.lessonsDone,
      active: (a, b) => +new Date(b.lastActiveAt ?? 0) - +new Date(a.lastActiveAt ?? 0),
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return filtered.sort(by[sort]);
  }, [data.users, debouncedQuery, sort]);

  const tiles = [
    { icon: "users", num: s.totalUsers, label: "Total users", sub: `${s.active7d} active in 7 days` },
    { icon: "new", num: s.newToday, label: "New today", sub: `${s.new7d} in last 7 days` },
    { icon: "flag-de", num: s.germanUsers, label: "German learners", sub: "main language" },
    { icon: "flag-fr", num: s.frenchUsers, label: "French learners", sub: s.notChosenUsers ? `+ ${s.notChosenUsers} not chosen yet` : "main language" },
    { icon: "books", num: s.totalLessonsCompleted, label: "Lessons completed", sub: ` ${s.lessonsCompletedDe} · ${s.lessonsCompletedFr}` },
    { icon: "route", num: s.totalLessonsPerLanguage, label: "Lessons per language", sub: "Pre-A1 → C2 · Units 1–48" },
  ];

  const maxSignup = Math.max(1, ...data.signupsByDay.map((d) => d.count));
  const maxLevel = Math.max(1, ...data.levelDistribution.map((d) => d.count));

  return (
    <div className="py-8 sm:py-10">
      <p className="eyebrow"><Icon name="key" /> Admin only</p>
      <h1 className="display mb-1 text-[1.65rem] font-extrabold leading-tight sm:text-4xl">
        DeuFra <span className="text-brand">Admin</span>
      </h1>
      <p className="mb-8 text-ink/60">
        Who joined, what they are learning, and how far they have reached.
        Updated {new Date(data.generatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST.
      </p>

      {/* Stat tiles */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <div key={t.label} className="card card-tint !p-4 text-center">
            <p className="text-xl" aria-hidden="true"><Icon name={t.icon} className="h-6 w-6" /></p>
            <p className="stat-num mt-1">{t.num.toLocaleString("en-IN")}</p>
            <p className="stat-label">{t.label}</p>
            <p className="mt-1 text-xs font-semibold text-ink/45">{t.sub}</p>
          </div>
        ))}
      </div>

      <div className="mb-8 grid gap-4 lg:grid-cols-2">
        {/* Signups, last 14 days */}
        <section className="card">
          <h2 className="section-title !text-xl">Signups — last 14 days</h2>
          <p className="mb-5 text-sm font-semibold text-ink/50">New accounts per day (IST)</p>
          <div className="flex h-36 items-end gap-1.5" role="img"
            aria-label={`Signups per day: ${data.signupsByDay.map((d) => `${d.label}: ${d.count}`).join(", ")}`}>
            {data.signupsByDay.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5" title={`${d.label}: ${d.count} signup${d.count === 1 ? "" : "s"}`}>
                <span className="text-[0.65rem] font-extrabold text-ink/55">{d.count || ""}</span>
                <div
                  className="w-full rounded-t-lg bg-sky-500"
                  style={{ height: `${Math.max(4, (d.count / maxSignup) * 96)}px` }}
                />
                <span className="whitespace-nowrap text-[0.6rem] font-bold text-ink/40">
                  {d.label.split(" ")[0]}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Level distribution */}
        <section className="card">
          <h2 className="section-title !text-xl">Where learners are</h2>
          <p className="mb-5 text-sm font-semibold text-ink/50">
            Users by current level (main language)
          </p>
          <ul className="space-y-2.5">
            {data.levelDistribution.map((d) => (
              <li key={d.level} className="flex items-center gap-3">
                <span className="w-14 shrink-0 text-sm font-extrabold">{d.level}</span>
                <span className="progress flex-1">
                  <div style={{ width: `${(d.count / maxLevel) * 100}%` }} />
                </span>
                <span className="w-10 shrink-0 text-right text-sm font-bold text-ink/60">
                  {d.count}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* User table */}
      <section className="card !p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-5 pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="section-title !text-xl">All users ({users.length})</h2>
            <p className="text-sm font-semibold text-ink/50">
              Level/unit and lessons are for each user&apos;s main language.
            </p>
          </div>
          <input
            className="input !w-52 !py-2 text-sm"
            placeholder="Search name or email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search users by name or email"
          />
          <select
            className="input !w-auto !py-2 text-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort users"
          >
            <option value="joined">Newest first</option>
            <option value="active">Recently active</option>
            <option value="lessons">Most lessons</option>
            <option value="xp">Most XP</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead>
              <tr className="border-y-2 border-ink/[0.07] bg-sky-50 text-xs uppercase tracking-wide text-ink/50">
                <th className="px-5 py-3 font-extrabold">User</th>
                <th className="px-3 py-3 font-extrabold">Joined</th>
                <th className="px-3 py-3 font-extrabold">Language</th>
                <th className="px-3 py-3 font-extrabold">Level · Unit reached</th>
                <th className="px-3 py-3 font-extrabold">Lessons</th>
                <th className="px-3 py-3 font-extrabold">XP</th>
                <th className="px-3 py-3 font-extrabold">Streak</th>
                <th className="px-5 py-3 font-extrabold">Last active</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-ink/[0.05] align-top hover:bg-red-50/40">
                  <td className="px-5 py-3">
                    <p className="font-extrabold">{u.name || "—"}</p>
                    <p className="text-xs font-semibold text-ink/50">{u.email}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-semibold text-ink/70">
                    {fmtDate(u.joinedAt)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-bold">
                    {u.mainLanguage === "de" ? " German"
                      : u.mainLanguage === "fr" ? " French"
                      : <span className="text-ink/45">Not chosen</span>}
                  </td>
                  <td className="px-3 py-3">
                    <span className="chip !px-2.5 !py-0.5 !text-xs">{u.level}</span>
                    <p className="mt-1 max-w-[14rem] text-xs font-semibold text-ink/55">
                      {unitLabel(u)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <p className="font-extrabold">{u.lessonsDone}<span className="text-ink/40">/{u.totalLessons}</span></p>
                    <p className="text-xs font-semibold text-ink/45">
                      <Icon name="flag-de" /> {u.de.lessonsDone} · <Icon name="flag-fr" /> {u.fr.lessonsDone}
                      <span className="block"><Icon name="crown" /> {(u.mainLanguage === "fr" ? u.fr : u.de).bossPassed} boss · <Icon name="star" /> {(u.mainLanguage === "fr" ? u.fr : u.de).masteryPct}% mastery · <Icon name="refresh" /> {(u.mainLanguage === "fr" ? u.fr : u.de).reviewDue} review due · {(u.mainLanguage === "fr" ? u.fr : u.de).reviewMastered} mastered</span>
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <p className="font-extrabold">{u.xp.toLocaleString("en-IN")}</p>
                    <p className="text-xs font-semibold text-ink/45">
                      <Icon name="flag-de" /> {u.de.xp} · <Icon name="flag-fr" /> {u.fr.xp}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-bold">
                    {u.streak > 0 ? ` ${u.streak}` : "—"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-semibold text-ink/70">
                    {fmtActive(u.lastActiveAt)}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center font-semibold text-ink/50">
                    No users match “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
