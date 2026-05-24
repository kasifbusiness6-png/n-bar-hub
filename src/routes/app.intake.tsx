import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/app/intake")({ component: Intake });

function Intake() {
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");

  const { data: products } = useQuery({
    queryKey: ["products_active_mini"],
    queryFn: async () => (await supabase.from("master_products").select("id,name,allow_half_bottle").eq("archived", false).order("name")).data ?? [],
  });
  const { data: list } = useQuery({
    queryKey: ["intake_recent"],
    queryFn: async () => (await supabase.from("stock_intake").select("*, master_products(name)").order("created_at", { ascending: false }).limit(30)).data ?? [],
  });

  const save = async () => {
    if (!productId || !qty) { toast.error(t("required")); return; }
    const { error } = await supabase.from("stock_intake").insert({
      product_id: productId, quantity: Number(qty), note, user_id: user!.id, full_name_snapshot: profile!.full_name,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved"));
    setQty(""); setNote("");
    qc.invalidateQueries({ queryKey: ["intake_recent"] });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("intake_new")}</h1>
      <div className="mt-6 rounded-xl border border-border bg-card p-5 grid gap-3 sm:grid-cols-4">
        <Select value={productId} onValueChange={setProductId}>
          <SelectTrigger className="sm:col-span-2"><SelectValue placeholder={t("product")} /></SelectTrigger>
          <SelectContent>{products?.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
        </Select>
        <Input type="number" step="0.5" placeholder={t("quantity")} value={qty} onChange={e => setQty(e.target.value)} />
        <Input placeholder={t("description")} value={note} onChange={e => setNote(e.target.value)} />
        <Button onClick={save} className="sm:col-span-4 bg-gold text-[var(--gold-foreground)] hover:opacity-90">{t("save")}</Button>
      </div>
      <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="px-4 py-2">{t("date")}</th><th className="px-4 py-2">{t("product")}</th><th className="px-4 py-2">{t("quantity")}</th><th className="px-4 py-2">{t("by")}</th></tr></thead>
          <tbody>
            {(list as any[])?.map(r => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-2">{r.intake_date}</td>
                <td className="px-4 py-2">{r.master_products?.name}</td>
                <td className="px-4 py-2">{Number(r.quantity)}</td>
                <td className="px-4 py-2 text-muted-foreground">{r.full_name_snapshot}</td>
              </tr>
            ))}
            {list && list.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">{t("no_data")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
