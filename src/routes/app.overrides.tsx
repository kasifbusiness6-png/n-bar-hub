import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/app/overrides")({ component: Overrides });

function Overrides() {
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [productId, setProductId] = useState("");
  const [adj, setAdj] = useState("");
  const [reason, setReason] = useState("");

  const { data: products } = useQuery({ queryKey: ["products_for_override"], queryFn: async () => (await supabase.from("master_products").select("id,name").eq("archived", false).order("name")).data ?? [] });
  const { data: list } = useQuery({ queryKey: ["overrides"], queryFn: async () => (await supabase.from("stock_overrides").select("*, master_products(name)").order("created_at", { ascending: false }).limit(50)).data ?? [] });

  const save = async () => {
    if (!productId || !adj || !reason) { toast.error(t("required")); return; }
    const { error } = await supabase.from("stock_overrides").insert({
      product_id: productId, adjustment: Number(adj), justification: reason,
      user_id: user!.id, full_name_snapshot: profile!.full_name,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved")); setAdj(""); setReason("");
    qc.invalidateQueries({ queryKey: ["overrides"] });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("override_new")}</h1>
      <div className="mt-6 rounded-xl border border-border bg-card p-5 grid gap-3">
        <Select value={productId} onValueChange={setProductId}><SelectTrigger><SelectValue placeholder={t("product")} /></SelectTrigger>
          <SelectContent>{(products as any[])?.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
        <Input type="number" step="0.5" placeholder={t("adjustment")} value={adj} onChange={e => setAdj(e.target.value)} />
        <Textarea placeholder={t("justification")} value={reason} onChange={e => setReason(e.target.value)} />
        <Button onClick={save} className="bg-gold text-[var(--gold-foreground)] hover:opacity-90">{t("save")}</Button>
      </div>
      <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="px-4 py-2">{t("date")}</th><th className="px-4 py-2">{t("product")}</th><th className="px-4 py-2">{t("adjustment")}</th><th className="px-4 py-2">{t("justification")}</th><th className="px-4 py-2">{t("by")}</th></tr></thead>
          <tbody>
            {(list as any[])?.map(r => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-2">{r.override_date}</td>
                <td className="px-4 py-2">{r.master_products?.name}</td>
                <td className={`px-4 py-2 ${Number(r.adjustment) < 0 ? "text-destructive" : "text-gold"}`}>{Number(r.adjustment) > 0 ? "+" : ""}{Number(r.adjustment)}</td>
                <td className="px-4 py-2 text-muted-foreground">{r.justification}</td>
                <td className="px-4 py-2 text-muted-foreground">{r.full_name_snapshot}</td>
              </tr>
            ))}
            {list && list.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">{t("no_data")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
