import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/sales-report")({ component: SalesReport });

function SalesReport() {
  const { t } = useI18n();
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const { data } = useQuery({
    queryKey: ["sales_report", today],
    queryFn: async () => {
      const [products, ym, tm, intake, petty, debts, overrides] = await Promise.all([
        supabase.from("master_products").select("id,name,buying_price,selling_price").eq("archived", false),
        supabase.from("morning_counts").select("product_id,count").eq("count_date", yesterday),
        supabase.from("morning_counts").select("product_id,count").eq("count_date", today),
        supabase.from("stock_intake").select("product_id,quantity").eq("intake_date", today),
        supabase.from("petty_cash").select("amount").eq("cash_date", today),
        supabase.from("debt_ledger").select("amount").eq("debt_date", today).eq("settled", false),
        supabase.from("stock_overrides").select("product_id,adjustment").eq("override_date", today),
      ]);
      const ymMap = new Map((ym.data ?? []).map((r: any) => [r.product_id, Number(r.count)]));
      const tmMap = new Map((tm.data ?? []).map((r: any) => [r.product_id, Number(r.count)]));
      const inMap = new Map<string, number>();
      (intake.data ?? []).forEach((r: any) => inMap.set(r.product_id, (inMap.get(r.product_id) ?? 0) + Number(r.quantity)));
      const ovMap = new Map<string, number>();
      (overrides.data ?? []).forEach((r: any) => ovMap.set(r.product_id, (ovMap.get(r.product_id) ?? 0) + Number(r.adjustment)));

      const rows = (products.data ?? []).map((p: any) => {
        const y = ymMap.get(p.id) ?? 0;
        const tval = tmMap.has(p.id) ? tmMap.get(p.id)! : y;
        const inq = inMap.get(p.id) ?? 0;
        const ov = ovMap.get(p.id) ?? 0;
        const sold = Math.max(0, y + inq + ov - tval);
        const revenue = sold * Number(p.selling_price);
        const profit = sold * (Number(p.selling_price) - Number(p.buying_price));
        return { id: p.id, name: p.name, sold, revenue, profit };
      });
      const revenueTotal = rows.reduce((s, r) => s + r.revenue, 0);
      const profitTotal = rows.reduce((s, r) => s + r.profit, 0);
      const pettyTotal = (petty.data ?? []).reduce((s, r: any) => s + Number(r.amount), 0);
      const debtTotal = (debts.data ?? []).reduce((s, r: any) => s + Number(r.amount), 0);
      const netCash = revenueTotal - pettyTotal - debtTotal;
      return { rows, revenueTotal, profitTotal, pettyTotal, debtTotal, netCash };
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("sales_title")}</h1>
      <p className="text-xs text-muted-foreground mt-1">{t("sales_formula")}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t("revenue")} value={data?.revenueTotal} />
        <Stat label={t("profit")} value={data?.profitTotal} />
        <Stat label={t("petty_total")} value={data?.pettyTotal} negative />
        <Stat label={t("debt_total")} value={data?.debtTotal} negative />
      </div>
      <div className="mt-4 rounded-xl border border-gold bg-card p-5">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{t("net_cash")}</div>
        <div className="mt-1 text-3xl font-bold text-gold">{data?.netCash?.toLocaleString() ?? "—"}</div>
      </div>
      <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="px-4 py-2">{t("product")}</th><th className="px-4 py-2">{t("units_sold")}</th><th className="px-4 py-2">{t("revenue")}</th><th className="px-4 py-2">{t("profit")}</th></tr></thead>
          <tbody>
            {data?.rows.map(r => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-2">{r.name}</td>
                <td className="px-4 py-2">{r.sold}</td>
                <td className="px-4 py-2">{r.revenue.toLocaleString()}</td>
                <td className="px-4 py-2 text-gold">{r.profit.toLocaleString()}</td>
              </tr>
            ))}
            {data && data.rows.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">{t("no_data")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value, negative }: { label: string; value?: number; negative?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={`mt-2 text-2xl font-bold ${negative ? "text-destructive" : "text-foreground"}`}>{value?.toLocaleString() ?? "—"}</div>
    </div>
  );
}
