import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth, type AppRole } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/app/users")({ component: UsersPage });

type Prof = { id: string; user_id: string; full_name: string; phone: string | null; status: "pending" | "active" | "archived" };
type RoleRow = { user_id: string; role: AppRole };

function UsersPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["users_all"],
    queryFn: async () => {
      const [p, r] = await Promise.all([
        supabase.from("profiles").select("id,user_id,full_name,phone,status").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id,role"),
      ]);
      if (p.error) throw p.error;
      if (r.error) throw r.error;
      const rolesByUser = new Map<string, AppRole[]>();
      (r.data as RoleRow[]).forEach(x => {
        const a = rolesByUser.get(x.user_id) ?? [];
        a.push(x.role); rolesByUser.set(x.user_id, a);
      });
      return { profiles: p.data as Prof[], rolesByUser };
    },
  });

  const assign = async (uid: string, role: AppRole) => {
    const { error } = await supabase.from("user_roles").insert({ user_id: uid, role, assigned_by: user?.id });
    if (error) { toast.error(error.message); return; }
    // also activate them
    await supabase.from("profiles").update({ status: "active" }).eq("user_id", uid);
    toast.success(t("saved"));
    qc.invalidateQueries({ queryKey: ["users_all"] });
  };

  const removeRole = async (uid: string, role: AppRole) => {
    const { error } = await supabase.from("user_roles").delete().eq("user_id", uid).eq("role", role);
    if (error) toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["users_all"] });
  };

  const setStatus = async (uid: string, status: Prof["status"]) => {
    const { error } = await supabase.from("profiles").update({ status, archived_at: status === "archived" ? new Date().toISOString() : null }).eq("user_id", uid);
    if (error) toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["users_all"] });
  };

  if (!data) return <div>{t("loading")}</div>;
  const pending = data.profiles.filter(p => p.status === "pending");
  const active = data.profiles.filter(p => p.status === "active");
  const archived = data.profiles.filter(p => p.status === "archived");

  const Row = ({ p }: { p: Prof }) => {
    const userRoles = data.rolesByUser.get(p.user_id) ?? [];
    return (
      <tr className="border-t border-border">
        <td className="px-4 py-2">{p.full_name}</td>
        <td className="px-4 py-2 text-muted-foreground text-xs">{p.phone ?? "—"}</td>
        <td className="px-4 py-2">{userRoles.map(r => t(`role_${r}`)).join(", ") || "—"}</td>
        <td className="px-4 py-2 text-right space-x-1">
          {(["worker", "boss"] as AppRole[]).filter(r => !userRoles.includes(r)).map(r => (
            <button key={r} onClick={() => assign(p.user_id, r)} className="text-xs rounded border border-border px-2 py-1">+ {t(`role_${r}`)}</button>
          ))}
          {userRoles.filter(r => r !== "owner").map(r => (
            <button key={r} onClick={() => removeRole(p.user_id, r)} className="text-xs rounded border border-destructive text-destructive px-2 py-1">− {t(`role_${r}`)}</button>
          ))}
          {p.status === "active" && !userRoles.includes("owner") && (
            <button onClick={() => setStatus(p.user_id, "archived")} className="text-xs rounded border border-destructive text-destructive px-2 py-1">{t("archive")}</button>
          )}
          {p.status === "archived" && (
            <button onClick={() => setStatus(p.user_id, "active")} className="text-xs rounded border border-border px-2 py-1">{t("unarchive")}</button>
          )}
        </td>
      </tr>
    );
  };

  const Table = ({ title, rows }: { title: string; rows: Prof[] }) => (
    <div className="mt-6 rounded-xl border border-border bg-card overflow-x-auto">
      <div className="px-4 py-3 font-semibold border-b border-border">{title} <span className="text-xs text-muted-foreground">({rows.length})</span></div>
      <table className="w-full text-sm">
        <tbody>{rows.length === 0 ? <tr><td className="px-4 py-4 text-muted-foreground">{t("no_data")}</td></tr> : rows.map(p => <Row key={p.id} p={p} />)}</tbody>
      </table>
    </div>
  );

  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav_users")}</h1>
      <Table title={t("users_pending")} rows={pending} />
      <Table title={t("users_active")} rows={active} />
      <Table title={t("users_archived")} rows={archived} />
    </div>
  );
}
