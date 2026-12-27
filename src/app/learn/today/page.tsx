import { redirect } from "next/navigation";

/**
 * Old Today's-flow links land on the Dashboard. The daily-flow section
 * itself was removed 2026-12-28 (Dev: kind of useless).
 */
export default function Page() {
  redirect("/dashboard");
}
