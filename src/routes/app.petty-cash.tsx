import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/app/petty-cash")({ component: PettyCash });

function PettyCash() {
  const { t } = useI18n();
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");

  const { data: list } = useQuery({
    queryKey: ["petty"],
    queryFn: async () => (await supabase.from("petty_cash").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });

  const save = async () => {
    if (!desc || !amount) { toast.error(t("required")); return; }
    const { error } = await supabase.from("petty_cash").insert({
      description: desc, amount: Number(amount), user_id: user!.id, full_name_snapshot: profile!.full_name,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved")); setDesc(""); setAmount("");
    qc.invalidateQueries({ queryKey: ["petty"] });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("petty_new")}</h1>
      <div className="mt-6 rounded-xl border border-border bg-card p-5 grid gap-3 sm:grid-cols-3">
        <Input placeholder={t("description")} value={desc} onChange={e => setDesc(e.target.value)} className="sm:col-span-2" />
        <Input type="number" step="0.01" placeholder={t("amount")} value={amount} onChange={e => setAmount(e.target.value)} />
        <Button onClick={save} className="sm:col-span-3 bg-gold text-[var(--gold-foreground)] hover:opacity-90">{t("save")}</Button>
      </div>
      <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="px-4 py-2">{t("date")}</th><th className="px-4 py-2">{t("description")}</th><th className="px-4 py-2">{t("amount")}</th><th className="px-4 py-2">{t("by")}</th></tr></thead>
          <tbody>
            {(list as any[])?.map(r => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-2">{r.cash_date}</td>
                <td className="px-4 py-2">{r.description}</td>
                <td className="px-4 py-2 text-gold">{Number(r.amount).toLocaleString()}</td>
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
