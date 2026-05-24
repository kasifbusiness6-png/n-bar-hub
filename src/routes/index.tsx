import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LangToggle } from "@/components/LangToggle";
import { useTheme } from "@/lib/theme";
import { Moon, Sun } from "lucide-react";

export const Route = createFileRoute("/")({ component: Index });

function Index() {
  const { user, profile, loading } = useAuth();
  const { t } = useI18n();
  const { theme, toggle } = useTheme();

  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground">{t("loading")}</div>;
  if (user && profile?.status === "active") return <Navigate to="/app/dashboard" />;

  return (
    <div className="min-h-screen gradient-midnight text-white">
      <header className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2">
          <img src="/icon-192.png" alt="" className="h-8 w-8 rounded" width={32} height={32} />
          <span className="font-semibold tracking-tight">{t("app_name")}</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={toggle} className="rounded-md border border-white/20 p-1.5">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <LangToggle />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="text-5xl font-bold tracking-tight">
          <span className="text-gold">N-Bar</span> Hub
        </h1>
        <p className="mt-4 text-white/70">{t("tagline")}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link to="/menu" className="rounded-md bg-gold px-5 py-2.5 font-medium text-[var(--gold-foreground)]">
            {t("nav_menu")}
          </Link>
          {user && profile && profile.status !== "active" && (
            <div className="rounded-md border border-white/20 px-5 py-2.5 text-sm">
              {profile.status === "pending" ? t("auth_pending_body") : t("auth_archived")}
            </div>
          )}
        </div>
        <p className="mt-16 text-xs text-white/40">{t("auth_first_owner_hint")}</p>
      </main>
    </div>
  );
}
