import { createFileRoute, Outlet, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useAuth, isOwnerOrBoss } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LangToggle } from "@/components/LangToggle";
import { useTheme } from "@/lib/theme";
import { LogOut, Moon, Sun } from "lucide-react";

export const Route = createFileRoute("/app")({ component: AppLayout });

function AppLayout() {
  const { user, profile, roles, loading, signOut } = useAuth();
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();

  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground">{t("loading")}</div>;
  if (!user) return <Navigate to="/" />;
  if (!profile || profile.status === "pending") {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="max-w-md text-center rounded-xl border border-border bg-card p-8">
          <h2 className="text-xl font-semibold">{t("auth_pending_title")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("auth_pending_body")}</p>
          <button onClick={() => signOut()} className="mt-6 rounded-md border border-border px-4 py-2 text-sm">{t("nav_logout")}</button>
        </div>
      </div>
    );
  }
  if (profile.status === "archived") {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="max-w-md text-center rounded-xl border border-destructive bg-card p-8">
          <p className="text-destructive">{t("auth_archived")}</p>
          <button onClick={() => signOut()} className="mt-6 rounded-md border border-border px-4 py-2 text-sm">{t("nav_logout")}</button>
        </div>
      </div>
    );
  }

  const isAdmin = isOwnerOrBoss(roles);
  const isOwner = roles.includes("owner");

  const navItems = [
    { to: "/app/dashboard", label: t("nav_dashboard") },
    { to: "/app/morning-count", label: t("nav_morning") },
    { to: "/app/intake", label: t("nav_intake") },
    { to: "/app/debt", label: t("nav_debt") },
    { to: "/app/petty-cash", label: t("nav_petty") },
    { to: "/app/customers", label: t("nav_customers") },
    { to: "/app/sales-report", label: t("nav_sales") },
    ...(isAdmin ? [
      { to: "/app/users", label: t("nav_users") },
      { to: "/app/overrides", label: t("nav_overrides") },
    ] : []),
    ...(isOwner ? [{ to: "/app/products", label: t("nav_products") }] : []),
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/app/dashboard" className="flex items-center gap-2">
            <img src="/icon-192.png" alt="" className="h-7 w-7 rounded" width={28} height={28} />
            <span className="font-semibold">{t("app_name")}</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden md:inline text-xs text-muted-foreground">{profile.full_name} · {roles.map(r => t(`role_${r}`)).join(", ")}</span>
            <button onClick={toggle} className="rounded-md border border-border p-1.5">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <LangToggle />
            <button onClick={async () => { await signOut(); nav({ to: "/" }); }} className="rounded-md border border-border p-1.5" title={t("nav_logout")}>
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 text-sm">
          {navItems.map(it => (
            <Link key={it.to} to={it.to} className="whitespace-nowrap rounded-md px-3 py-1.5 hover:bg-muted [&.active]:bg-gold [&.active]:text-[var(--gold-foreground)]" activeProps={{ className: "active" }}>
              {it.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="flex-1 px-4 py-6 max-w-6xl w-full mx-auto"><Outlet /></main>
    </div>
  );
}
