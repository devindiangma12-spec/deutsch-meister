import { redirect } from "next/navigation";

/**
 * Today's flow now lives on the Dashboard (Dev, 2026-12-25) — one home
 * screen, no duplicate page. Old links/bookmarks land on the Dashboard.
 */
export default function Page() {
  redirect("/dashboard");
}
