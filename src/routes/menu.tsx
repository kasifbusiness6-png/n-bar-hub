import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { LangToggle } from "@/components/LangToggle";

export const Route = createFileRoute("/menu")({
  head: () => ({ meta: [{ title: "Menu — N-Bar Hub" }, { name: "description", content: "Our menu and prices." }] }),
  component: MenuPage,
});

function MenuPage() {
  const { t } = useI18n();
  const { data, isLoading } = useQuery({
    queryKey: ["public_menu"],
    queryFn: async () => {
      const { data, error } = await supabase.from("public_menu").select("*");
      if (error) throw error;
      return data as { id: string; name: string; selling_price: number }[];
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <img src="/icon-192.png" alt="" className="h-7 w-7 rounded" width={28} height={28} />
          <span className="font-semibold">{t("app_name")}</span>
        </Link>
        <LangToggle />
      </header>
      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-3xl font-bold text-foreground">{t("menu_title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("menu_subtitle")}</p>
        <div className="mt-8 divide-y divide-border rounded-lg border border-border bg-card">
          {isLoading && <div className="p-6 text-muted-foreground">{t("loading")}</div>}
          {data && data.length === 0 && <div className="p-6 text-muted-foreground">{t("no_data")}</div>}
          {data?.map((p) => (
            <div key={p.id} className="flex items-center justify-between px-5 py-3">
              <span className="text-foreground">{p.name}</span>
              <span className="font-semibold text-gold">{Number(p.selling_price).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
