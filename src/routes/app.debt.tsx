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

export const Route = createFileRoute("/app/debt")({ component: Debt });

function Debt() {
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("");

  const { data: customers } = useQuery({ queryKey: ["customers_active"], queryFn: async () => (await supabase.from("customers").select("id,name").eq("archived", false).order("name")).data ?? [] });
  const { data: products } = useQuery({ queryKey: ["products_active_p"], queryFn: async () => (await supabase.from("master_products").select("id,name,selling_price,allow_half_bottle").eq("archived", false).order("name")).data ?? [] });
  const { data: list } = useQuery({ queryKey: ["debts"], queryFn: async () => (await supabase.from("debt_ledger").select("*, customers(name), master_products(name)").order("created_at", { ascending: false }).limit(50)).data ?? [] });

  const save = async () => {
    if (!customerId || !productId || !qty) { toast.error(t("required")); return; }
    const prod = (products as any[])?.find(p => p.id === productId);
    const quantity = Number(qty);
    const amount = quantity * Number(prod?.selling_price ?? 0);
    const { error } = await supabase.from("debt_ledger").insert({
      customer_id: customerId, product_id: productId, quantity, amount,
      user_id: user!.id, full_name_snapshot: profile!.full_name,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved")); setQty("");
    qc.invalidateQueries({ queryKey: ["debts"] });
  };

  const settle = async (id: string) => {
    const { error } = await supabase.from("debt_ledger").update({ settled: true, settled_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["debts"] });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("debt_new")}</h1>
      <div className="mt-6 rounded-xl border border-border bg-card p-5 grid gap-3 sm:grid-cols-4">
        <Select value={customerId} onValueChange={setCustomerId}><SelectTrigger><SelectValue placeholder={t("customer")} /></SelectTrigger>
          <SelectContent>{(customers as any[])?.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select>
        <Select value={productId} onValueChange={setProductId}><SelectTrigger><SelectValue placeholder={t("product")} /></SelectTrigger>
          <SelectContent>{(products as any[])?.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
        <Input type="number" step="0.5" placeholder={t("quantity")} value={qty} onChange={e => setQty(e.target.value)} />
        <Button onClick={save} className="bg-gold text-[var(--gold-foreground)] hover:opacity-90">{t("save")}</Button>
      </div>
      <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="px-4 py-2">{t("date")}</th><th className="px-4 py-2">{t("customer")}</th><th className="px-4 py-2">{t("product")}</th><th className="px-4 py-2">{t("quantity")}</th><th className="px-4 py-2">{t("amount")}</th><th className="px-4 py-2">{t("status")}</th><th className="px-4 py-2"></th></tr></thead>
          <tbody>
            {(list as any[])?.map(r => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-2">{r.debt_date}</td>
                <td className="px-4 py-2">{r.customers?.name}</td>
                <td className="px-4 py-2">{r.master_products?.name}</td>
                <td className="px-4 py-2">{Number(r.quantity)}</td>
                <td className="px-4 py-2 text-gold">{Number(r.amount).toLocaleString()}</td>
                <td className="px-4 py-2">{r.settled ? t("settled") : "—"}</td>
                <td className="px-4 py-2 text-right">{!r.settled && <button onClick={() => settle(r.id)} className="text-xs underline">{t("mark_settled")}</button>}</td>
              </tr>
            ))}
            {list && list.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">{t("no_data")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
