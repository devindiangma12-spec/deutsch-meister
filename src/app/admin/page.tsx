import Link from "next/link";
import Icon from "@/components/Icon";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { requireAdmin, adminData } from "@/lib/admin";
import AdminDashboard from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — DeuFra", robots: { index: false, follow: false } };

/**
 * /admin — admin ONLY (Dev, 2026-12-25), checked on the server before
 * any data is read: guests go to login, logged-in non-admins get an
 * access-denied page with no user data. /api/admin/users enforces the
 * same rule with a real 403.
 */
export default async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const admin = await requireAdmin();
  if (!admin) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="text-5xl" aria-hidden="true"><Icon name="key" /> </p>
        <h1 className="display mb-2 mt-4 text-3xl font-extrabold">Admin only</h1>
        <p className="mb-8 font-semibold text-ink/60">
          This page is only for the DeuFra admin account. You are logged in
          as {user.email}.
        </p>
        <Link href="/dashboard" className="btn-primary">Back to my dashboard</Link>
      </div>
    );
  }
  const data = await adminData();
  return <AdminDashboard data={data} />;
}
