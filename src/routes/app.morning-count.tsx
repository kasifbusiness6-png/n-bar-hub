import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/app/morning-count")({ component: MorningCount });

type Prod = { id: string; name: string; allow_half_bottle: boolean; low_stock_warning: number };

function MorningCount() {
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [counts, setCounts] = useState<Record<string, string>>({});

  const { data: products } = useQuery({
    queryKey: ["products_active"],
    queryFn: async () => {
      const { data, error } = await supabase.from("master_products").select("id,name,allow_half_bottle,low_stock_warning").eq("archived", false).order("name");
      if (error) throw error;
      return data as Prod[];
    },
  });
  const { data: existing } = useQuery({
    queryKey: ["morning", today],
    queryFn: async () => {
      const { data, error } = await supabase.from("morning_counts").select("product_id,count").eq("count_date", today);
      if (error) throw error;
      return data as { product_id: string; count: number }[];
    },
  });

  const existingMap = new Map(existing?.map(e => [e.product_id, e.count]) ?? []);

  const save = async (p: Prod) => {
    const raw = counts[p.id] ?? "";
    if (raw === "") return;
    const num = Number(raw);
    if (Number.isNaN(num)) { toast.error(t("required")); return; }
    if (!p.allow_half_bottle && num % 1 !== 0) { toast.error(t("required")); return; }
    const { error } = await supabase.from("morning_counts").upsert({
      product_id: p.id, count_date: today, count: num, user_id: user!.id, full_name_snapshot: profile!.full_name,
    }, { onConflict: "product_id,count_date" });
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved"));
    qc.invalidateQueries({ queryKey: ["morning", today] });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("morning_today")}</h1>
      <p className="text-xs text-muted-foreground mt-1">{today}</p>
      <div className="mt-6 grid gap-3">
        {products?.map(p => {
          const has = existingMap.has(p.id);
          const v = counts[p.id] ?? (has ? String(existingMap.get(p.id)) : "");
          const num = Number(v);
          const low = has && num <= p.low_stock_warning;
          return (
            <div key={p.id} className="rounded-lg border border-border bg-card p-3 flex items-center gap-3">
              <div className="flex-1">
                <div className="font-medium">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.allow_half_bottle ? t("allow_half") : ""}</div>
              </div>
              <Input
                type="number" step={p.allow_half_bottle ? "0.5" : "1"}
                value={v} onChange={e => setCounts({ ...counts, [p.id]: e.target.value })}
                className={`w-28 ${low ? "border-destructive" : ""}`}
              />
              <Button onClick={() => save(p)} size="sm" className="bg-gold text-[var(--gold-foreground)] hover:opacity-90">{t("save")}</Button>
            </div>
          );
        })}
        {products && products.length === 0 && <div className="text-muted-foreground">{t("no_data")}</div>}
      </div>
    </div>
  );
}
