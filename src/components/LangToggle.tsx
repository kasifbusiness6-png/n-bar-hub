import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <div className="inline-flex rounded-md border border-border overflow-hidden text-xs">
      <button
        onClick={() => setLang("en")}
        className={`px-2 py-1 ${lang === "en" ? "bg-gold text-gold-foreground" : "bg-transparent"}`}
      >EN</button>
      <button
        onClick={() => setLang("kn")}
        className={`px-2 py-1 ${lang === "kn" ? "bg-gold text-gold-foreground" : "bg-transparent"}`}
      >KN</button>
    </div>
  );
}

export function ThemeButton() {
  // tiny helper
  return null;
}

export { Button };
