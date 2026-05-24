import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { LangToggle } from "@/components/LangToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

function AuthForm({ titleKey }: { titleKey: string }) {
  const { t } = useI18n();
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { toast.error(t("err_signin")); return; }
        await refresh();
        nav({ to: "/" });
      } else {
        if (!fullName.trim()) { toast.error(t("required")); return; }
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
            data: { full_name: fullName, phone },
          },
        });
        if (error) { toast.error(error.message); return; }
        toast.success(t("ok_registered"));
        setMode("signin");
      }
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen gradient-midnight text-white grid place-items-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="flex items-center gap-2">
            <img src="/icon-192.png" alt="" className="h-8 w-8 rounded" width={32} height={32} />
            <span className="font-semibold">{t("app_name")}</span>
          </Link>
          <LangToggle />
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur p-6">
          <h1 className="text-2xl font-bold text-gold">{t(titleKey)}</h1>
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <Label className="text-white/80">{t("auth_full_name")}</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="bg-white/10 border-white/20 text-white" />
                </div>
                <div>
                  <Label className="text-white/80">{t("auth_phone")}</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-white/10 border-white/20 text-white" />
                </div>
              </>
            )}
            <div>
              <Label className="text-white/80">{t("auth_email")}</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-white/10 border-white/20 text-white" />
            </div>
            <div>
              <Label className="text-white/80">{t("auth_password")}</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="bg-white/10 border-white/20 text-white" />
            </div>
            <Button type="submit" disabled={busy} className="w-full bg-gold text-[var(--gold-foreground)] hover:opacity-90">
              {busy ? t("loading") : mode === "signin" ? t("auth_submit_signin") : t("auth_submit_signup")}
            </Button>
          </form>
          <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="mt-4 text-sm text-white/70 hover:text-white">
            {mode === "signin" ? t("auth_no_account") : t("auth_have_account")}
          </button>
          <p className="mt-6 text-xs text-white/50">{t("auth_first_owner_hint")}</p>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/admin-entry-boss")({
  component: () => <AuthForm titleKey="auth_boss_title" />,
});
