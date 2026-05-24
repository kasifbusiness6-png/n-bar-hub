import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/app/dashboard")({ component: Dashboard });

function Dashboard() {
  const { t } = useI18n();
  const { profile, roles } = useAuth();
  const { data: stats } = useQuery({
    queryKey: ["dash_stats"],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const [products, customers, todayCounts, todayPetty] = await Promise.all([
        supabase.from("master_products").select("id", { count: "exact", head: true }).eq("archived", false),
        supabase.from("customers").select("id", { count: "exact", head: true }).eq("archived", false),
        supabase.from("morning_counts").select("id", { count: "exact", head: true }).eq("count_date", today),
        supabase.from("petty_cash").select("amount").eq("cash_date", today),
      ]);
      const pettyTotal = (todayPetty.data ?? []).reduce((s, r) => s + Number(r.amount), 0);
      return { products: products.count ?? 0, customers: customers.count ?? 0, counts: todayCounts.count ?? 0, pettyTotal };
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">{t("nav_dashboard")}</h1>
      <p className="text-sm text-muted-foreground mt-1">{profile?.full_name} — {roles.map(r => t(`role_${r}`)).join(", ")}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card label={t("nav_products")} value={stats?.products ?? "—"} />
        <Card label={t("nav_customers")} value={stats?.customers ?? "—"} />
        <Card label={t("morning_today")} value={stats?.counts ?? "—"} />
        <Card label={t("petty_total")} value={stats?.pettyTotal?.toLocaleString() ?? "—"} />
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 text-3xl font-bold text-gold">{value}</div>
    </div>
  );
}
