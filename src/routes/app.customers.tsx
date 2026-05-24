import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth, isOwnerOrBoss } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/app/customers")({ component: Customers });

function Customers() {
  const { t } = useI18n();
  const { user, roles } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const admin = isOwnerOrBoss(roles);

  const { data } = useQuery({ queryKey: ["customers_all"], queryFn: async () => (await supabase.from("customers").select("*").order("name")).data ?? [] });

  const save = async () => {
    if (!name) { toast.error(t("required")); return; }
    const { error } = await supabase.from("customers").insert({ name, phone, created_by: user?.id });
    if (error) { toast.error(error.message); return; }
    toast.success(t("saved")); setName(""); setPhone("");
    qc.invalidateQueries({ queryKey: ["customers_all"] });
    qc.invalidateQueries({ queryKey: ["customers_active"] });
  };

  const toggleArchive = async (id: string, archived: boolean) => {
    const { error } = await supabase.from("customers").update({ archived: !archived }).eq("id", id);
    if (error) toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["customers_all"] });
    qc.invalidateQueries({ queryKey: ["customers_active"] });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav_customers")}</h1>
      <div className="mt-6 rounded-xl border border-border bg-card p-5 grid gap-3 sm:grid-cols-3">
        <Input placeholder={t("customer")} value={name} onChange={e => setName(e.target.value)} />
        <Input placeholder={t("auth_phone")} value={phone} onChange={e => setPhone(e.target.value)} />
        <Button onClick={save} className="bg-gold text-[var(--gold-foreground)] hover:opacity-90">{t("add")}</Button>
      </div>
      <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="px-4 py-2">{t("customer")}</th><th className="px-4 py-2">{t("auth_phone")}</th><th className="px-4 py-2">{t("status")}</th>{admin && <th></th>}</tr></thead>
          <tbody>
            {(data as any[])?.map(c => (
              <tr key={c.id} className="border-t border-border">
                <td className="px-4 py-2">{c.name}</td>
                <td className="px-4 py-2 text-muted-foreground">{c.phone || "—"}</td>
                <td className="px-4 py-2">{c.archived ? t("status_archived") : t("status_active")}</td>
                {admin && <td className="px-4 py-2 text-right"><button onClick={() => toggleArchive(c.id, c.archived)} className="text-xs underline">{c.archived ? t("unarchive") : t("archive")}</button></td>}
              </tr>
            ))}
            {data && data.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">{t("no_data")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
