import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/app/products")({ component: Products });

type P = {
  id: string; name: string; buying_price: number; selling_price: number;
  comes_in_crates: boolean; bottles_per_crate: number;
  returnable_empties: boolean; allow_half_bottle: boolean; low_stock_warning: number; archived: boolean;
};

function Products() {
  const { t } = useI18n();
  const { roles } = useAuth();
  const qc = useQueryClient();
  const isOwner = roles.includes("owner");
  const [form, setForm] = useState<Partial<P>>({ comes_in_crates: false, returnable_empties: false, allow_half_bottle: false, bottles_per_crate: 1, low_stock_warning: 0 });

  const { data } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("master_products").select("*").order("name");
      if (error) throw error;
      return data as P[];
    },
  });

  const save = async () => {
    if (!isOwner) return;
    if (!form.name) { toast.error(t("required")); return; }
    const payload = {
      name: form.name!,
      buying_price: Number(form.buying_price || 0),
      selling_price: Number(form.selling_price || 0),
      comes_in_crates: !!form.comes_in_crates,
      bottles_per_crate: Number(form.bottles_per_crate || 1),
      returnable_empties: !!form.returnable_empties,
      allow_half_bottle: !!form.allow_half_bottle,
      low_stock_warning: Number(form.low_stock_warning || 0),
    };
    const { error } = await supabase.from("master_products").insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved"));
    setForm({ comes_in_crates: false, returnable_empties: false, allow_half_bottle: false, bottles_per_crate: 1, low_stock_warning: 0 });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["public_menu"] });
  };

  const toggleArchive = async (p: P) => {
    const { error } = await supabase.from("master_products").update({ archived: !p.archived }).eq("id", p.id);
    if (error) toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["public_menu"] });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav_products")}</h1>
      {isOwner && (
        <div className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-4">{t("add_product")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("product_name")}><Input value={form.name ?? ""} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label={t("buying_price")}><Input type="number" step="0.01" value={form.buying_price ?? ""} onChange={e => setForm({ ...form, buying_price: +e.target.value })} /></Field>
            <Field label={t("selling_price")}><Input type="number" step="0.01" value={form.selling_price ?? ""} onChange={e => setForm({ ...form, selling_price: +e.target.value })} /></Field>
            <Field label={t("bottles_per_crate")}><Input type="number" value={form.bottles_per_crate ?? 1} onChange={e => setForm({ ...form, bottles_per_crate: +e.target.value })} /></Field>
            <Field label={t("low_stock")}><Input type="number" value={form.low_stock_warning ?? 0} onChange={e => setForm({ ...form, low_stock_warning: +e.target.value })} /></Field>
            <ToggleField label={t("comes_in_crates")} checked={!!form.comes_in_crates} onChange={v => setForm({ ...form, comes_in_crates: v })} />
            <ToggleField label={t("returnable_empties")} checked={!!form.returnable_empties} onChange={v => setForm({ ...form, returnable_empties: v })} />
            <ToggleField label={t("allow_half")} checked={!!form.allow_half_bottle} onChange={v => setForm({ ...form, allow_half_bottle: v })} />
          </div>
          <Button onClick={save} className="mt-4 bg-gold text-[var(--gold-foreground)] hover:opacity-90">{t("save")}</Button>
        </div>
      )}
      <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr>
            <th className="px-4 py-2">{t("product_name")}</th>
            <th className="px-4 py-2">{t("buying_price")}</th>
            <th className="px-4 py-2">{t("selling_price")}</th>
            <th className="px-4 py-2">{t("status")}</th>
            {isOwner && <th className="px-4 py-2"></th>}
          </tr></thead>
          <tbody>
            {data?.map(p => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-2">{p.name}</td>
                <td className="px-4 py-2">{Number(p.buying_price).toLocaleString()}</td>
                <td className="px-4 py-2 text-gold">{Number(p.selling_price).toLocaleString()}</td>
                <td className="px-4 py-2">{p.archived ? t("status_archived") : t("status_active")}</td>
                {isOwner && <td className="px-4 py-2 text-right">
                  <button onClick={() => toggleArchive(p)} className="text-xs underline">{p.archived ? t("unarchive") : t("archive")}</button>
                </td>}
              </tr>
            ))}
            {data && data.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">{t("no_data")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label className="text-xs">{label}</Label>{children}</div>;
}
function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <div className="flex items-center justify-between rounded-md border border-border px-3 py-2"><Label className="text-xs">{label}</Label><Switch checked={checked} onCheckedChange={onChange} /></div>;
}
